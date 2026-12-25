import { getOrderByFunc } from '@/lib/tables'
import { ReceiptSchema, ReceiptValues, UNKNOWN_MERCHANT } from '@/lib/receipt'
import type { DBTransaction, DBType } from '@/server/db'
import { purchases, receipts } from '@/server/db/schema'
import { trpcBadRequestError, trpcNotFoundError } from '@/trpc/shared'
import { TableStateSchema } from '@/types/table-types'
import { SQL, and, asc, count, desc, eq, inArray, like, sql } from 'drizzle-orm'
import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'

import { explainAiError } from '@/server/openai'
import { cents, readReceiptPhoto } from '@/server/read-receipt'
import { TRPCError } from '@trpc/server'
import { randomUUID } from 'crypto'

async function findOwnReceipt(
  ctx: { db: DBType; auth: { userId: string } },
  receiptId: string
) {
  const receipt = await ctx.db.query.receipts.findFirst({
    where: and(
      eq(receipts.id, receiptId),
      eq(receipts.userId, ctx.auth.userId)
    ),
  })
  if (!receipt) throw trpcNotFoundError("Couldn't find receipt")
  return receipt
}

async function readPhoto(imageUrl: string) {
  const read = await readReceiptPhoto(imageUrl).catch((error) => {
    console.error('Could not read a receipt', error)
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: explainAiError(error),
    })
  })

  if (!read.merchant && read.purchases.length === 0) {
    throw trpcBadRequestError(
      "That photo doesn't look like a receipt. You can still fill it in yourself."
    )
  }

  return read
}

/**
 * Runs in a transaction: a failure halfway must not cost anyone their items.
 * Returns the time of the change, which also serves as the receipt's version.
 */
async function saveReceipt(
  tx: DBTransaction,
  receiptId: string,
  { merchant, description, purchases: items }: ReceiptValues
) {
  // the column holds whole seconds
  const updatedAt = new Date(Math.floor(Date.now() / 1000) * 1000)
  await tx
    .update(receipts)
    .set({ merchant: merchant || UNKNOWN_MERCHANT, description, updatedAt })
    .where(eq(receipts.id, receiptId))

  await tx.delete(purchases).where(eq(purchases.receiptId, receiptId))

  if (items.length > 0) {
    // Items are always saved together, so ids that share a start and end in
    // the line number keep them in the order of the receipt.
    const batch = randomUUID().slice(0, 31)
    await tx.insert(purchases).values(
      items.map((item, line) => ({
        id: `${batch}-${String(line).padStart(4, '0')}`,
        receiptId,
        ...item,
      }))
    )
  }

  return updatedAt
}

/** Read a receipt and hold on to it, so two saves cannot cross. */
async function lockReceipt(tx: DBTransaction, receiptId: string) {
  const [receipt] = await tx
    .select()
    .from(receipts)
    .where(eq(receipts.id, receiptId))
    .for('update')
  if (!receipt) throw trpcNotFoundError("Couldn't find receipt")
  return receipt
}

export const receiptsRouter = createTRPCRouter({
  getReceipts: protectedProcedure
    .input(TableStateSchema)
    .query(async ({ input, ctx }) => {
      const orderBy = getOrderByFunc(receipts, {
        sortByColumnOptions: ['createdAt', 'updatedAt', 'merchant'],
        defaultSortColumn: 'createdAt',
        input,
      })

      // Same direction as the sort, so the index can serve both. Without it, a
      // receipt could show up on two pages.
      const settleTies = input.sortDirection === 'asc' ? asc : desc

      const w: SQL[] = [eq(receipts.userId, ctx.auth.userId)]

      if (input.query) {
        w.push(
          // % and _ mean something to the database, but not to people
          like(receipts.merchant, `%${input.query.replace(/[\\%_]/g, '\\$&')}%`)
        )
      }

      const [items, [total]] = await Promise.all([
        ctx.db
          .select()
          .from(receipts)
          .where(and(...w))
          .orderBy(orderBy, settleTies(receipts.id))
          .limit(input.pageSize)
          .offset((input.page - 1) * input.pageSize),
        ctx.db
          .select({ count: count() })
          .from(receipts)
          .where(and(...w)),
      ])

      // what each receipt on this page adds up to
      const sums = items.length
        ? await ctx.db
            .select({
              receiptId: purchases.receiptId,
              amount: sql<string>`sum(${purchases.price} * ${purchases.quantity})`,
            })
            .from(purchases)
            .where(
              inArray(
                purchases.receiptId,
                items.map((r) => r.id)
              )
            )
            .groupBy(purchases.receiptId)
        : []
      const amounts = new Map(sums.map((s) => [s.receiptId, Number(s.amount)]))

      return {
        items: items.map((r) => ({ ...r, amount: amounts.get(r.id) ?? null })),
        total: total?.count ?? 0,
      }
    }),
  getReceiptById: protectedProcedure
    .input(
      z.object({
        receiptId: z.string(),
      })
    )
    .query(async ({ input, ctx }) => {
      const item = await ctx.db.query.receipts.findFirst({
        where: and(
          eq(receipts.id, input.receiptId),
          eq(receipts.userId, ctx.auth.userId)
        ),
        with: {
          purchases: true,
        },
      })

      if (!item) {
        throw trpcNotFoundError("Couldn't find receipt")
      }

      // the order they have on the receipt, see saveReceipt
      item.purchases.sort((a, b) => (a.id < b.id ? -1 : 1))
      // MySQL returns a stored 1.49 as 1.4900000095367432 here
      for (const p of item.purchases) p.price = cents(p.price)

      return item
    }),
  hardDeleteReceipt: protectedProcedure
    .input(
      z.object({
        receiptId: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const receipt = await findOwnReceipt(ctx, input.receiptId)
      await ctx.db.transaction(async (tx) => {
        // same order as a save, so the two cannot block each other
        await lockReceipt(tx, receipt.id)
        await tx.delete(purchases).where(eq(purchases.receiptId, receipt.id))
        await tx.delete(receipts).where(eq(receipts.id, receipt.id))
      })

      return { success: true }
    }),
  /** Read the photo for the form. Nothing is saved until the person saves. */
  extractReceiptData: protectedProcedure
    .input(z.object({ receiptId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const receipt = await findOwnReceipt(ctx, input.receiptId)
      return readPhoto(receipt.imageUrl)
    }),
  /**
   * Save what a new photo says, right after the upload. Does nothing once
   * someone has typed something themselves.
   */
  fillNewReceipt: protectedProcedure
    .input(z.object({ data: ReceiptSchema, receiptId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const { id } = await findOwnReceipt(ctx, input.receiptId)

      return ctx.db.transaction(async (tx) => {
        const receipt = await lockReceipt(tx, id)
        const items = await tx.$count(purchases, eq(purchases.receiptId, id))
        const isNew =
          receipt.merchant === UNKNOWN_MERCHANT &&
          !receipt.description &&
          items === 0
        if (isNew) await saveReceipt(tx, id, input.data)
        return { filled: isNew }
      })
    }),
  updateReceipt: protectedProcedure
    .input(
      z.object({
        data: ReceiptSchema,
        receiptId: z.string(),
        /** `updatedAt` of the receipt these changes were made to */
        version: z.date(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id } = await findOwnReceipt(ctx, input.receiptId)

      const version = await ctx.db.transaction(async (tx) => {
        const receipt = await lockReceipt(tx, id)
        if (receipt.updatedAt.getTime() !== input.version.getTime()) {
          throw new TRPCError({
            code: 'CONFLICT',
            message:
              'This receipt has changed since you opened it. Reload the page to see the latest version, then make your changes again.',
          })
        }
        return saveReceipt(tx, id, input.data)
      })

      return { version }
    }),
})
