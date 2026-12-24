import { getOrderByFunc } from '@/lib/tables'
import { ReceiptSchema, ReceiptValues, UNKNOWN_MERCHANT } from '@/lib/receipt'
import type { DBTransaction, DBType } from '@/server/db'
import { purchases, receipts } from '@/server/db/schema'
import { trpcBadRequestError, trpcNotFoundError } from '@/trpc/shared'
import { TableStateSchema } from '@/types/table-types'
import { SQL, and, asc, count, desc, eq, like } from 'drizzle-orm'
import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'

import { explainAiError } from '@/server/openai'
import { readReceiptPhoto } from '@/server/read-receipt'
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

/** Runs in a transaction: a failure halfway must not cost anyone their items. */
async function saveReceipt(
  tx: DBTransaction,
  receiptId: string,
  { merchant, description, purchases: items }: ReceiptValues
) {
  await tx
    .update(receipts)
    .set({
      merchant: merchant || UNKNOWN_MERCHANT,
      description,
      // MySQL leaves this alone when only the items changed
      updatedAt: new Date(),
    })
    .where(eq(receipts.id, receiptId))

  await tx.delete(purchases).where(eq(purchases.receiptId, receiptId))

  if (items.length > 0) {
    await tx
      .insert(purchases)
      .values(items.map((item) => ({ id: randomUUID(), receiptId, ...item })))
  }
}

export const receiptsRouter = createTRPCRouter({
  getReceipts: protectedProcedure
    .input(TableStateSchema)
    .query(async ({ input, ctx }) => {
      const orderBy = getOrderByFunc(receipts, {
        sortByColumnOptions: ['createdAt', 'updatedAt', 'merchant'],
        defaultSortColumn: 'updatedAt',
        input,
      })

      // Same direction as the sort, so the index can serve both. Without it, a
      // receipt could show up on two pages.
      const settleTies = input.sortDirection === 'asc' ? asc : desc

      const w: SQL[] = [eq(receipts.userId, ctx.auth.userId)]

      if (input.query) {
        w.push(like(receipts.merchant, `%${input.query}%`))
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

      return { items, total: total?.count ?? 0 }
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
   * Read the photo of a receipt that was just uploaded, and save what it says.
   * Anything typed in the meantime wins.
   */
  fillNewReceipt: protectedProcedure
    .input(z.object({ receiptId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const receipt = await findOwnReceipt(ctx, input.receiptId)
      const data = await readPhoto(receipt.imageUrl)

      return ctx.db.transaction(async (tx) => {
        const now = await tx.query.receipts.findFirst({
          where: eq(receipts.id, receipt.id),
          with: { purchases: true },
        })
        if (now?.merchant !== UNKNOWN_MERCHANT || now.purchases.length > 0)
          return { filled: false }
        await saveReceipt(tx, receipt.id, data)
        return { filled: true }
      })
    }),
  updateReceipt: protectedProcedure
    .input(z.object({ data: ReceiptSchema, receiptId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const receipt = await findOwnReceipt(ctx, input.receiptId)
      await ctx.db.transaction((tx) => saveReceipt(tx, receipt.id, input.data))
      return { success: true }
    }),
})
