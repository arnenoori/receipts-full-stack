import { getOrderByFunc } from '@/lib/tables'
import {
  ReceiptExtractionSchema,
  purchases,
  receipts,
} from '@/server/db/schema'
import { trpcBadRequestError, trpcNotFoundError } from '@/trpc/shared'
import { TableStateSchema } from '@/types/table-types'
import { SQL, and, countDistinct, eq, getTableColumns, like } from 'drizzle-orm'
import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'

import { explainAiError } from '@/server/openai'
import { readReceiptPhoto } from '@/server/read-receipt'
import { TRPCError } from '@trpc/server'
import { randomUUID } from 'crypto'

export const receiptsRouter = createTRPCRouter({
  getReceipts: protectedProcedure
    .input(TableStateSchema)
    .query(async ({ input, ctx }) => {
      const orderBy = getOrderByFunc(receipts, {
        sortByColumnOptions: ['createdAt', 'updatedAt', 'merchant'],
        defaultSortColumn: 'updatedAt',
        input,
      })

      const w: SQL[] = [eq(receipts.userId, ctx.auth.userId)]

      if (input.query) {
        w.push(like(receipts.merchant, `%${input.query}%`))
      }

      const items = await ctx.db
        .select({
          ...getTableColumns(receipts),
        })
        .from(receipts)
        .where(and(...w))
        .orderBy(orderBy)
        .limit(input.pageSize)
        .offset((input.page - 1) * input.pageSize)

      const total = await ctx.db
        .select({
          count: countDistinct(receipts.id),
        })
        .from(receipts)
        .where(and(...w))

      return {
        items,
        total: total[0] ? total[0].count : 0,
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

      return item
    }),
  hardDeleteReceipt: protectedProcedure
    .input(
      z.object({
        receiptId: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await ctx.db
        .delete(receipts)
        .where(
          and(
            eq(receipts.id, input.receiptId),
            eq(receipts.userId, ctx.auth.userId)
          )
        )

      return { successs: true }
    }),
  extractReceiptData: protectedProcedure
    .input(
      z.object({
        receiptId: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const found = await ctx.db.query.receipts.findFirst({
        where: and(
          eq(receipts.id, input.receiptId),
          eq(receipts.userId, ctx.auth.userId)
        ),
      })

      if (!found) {
        throw trpcNotFoundError("Couldn't find receipt")
      }

      const read = await readReceiptPhoto(found.imageUrl).catch((error) => {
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
    }),
  updateReceipt: protectedProcedure
    .input(
      z.object({
        data: ReceiptExtractionSchema,
        receiptId: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const found = await ctx.db.query.receipts.findFirst({
        where: and(
          eq(receipts.id, input.receiptId),
          eq(receipts.userId, ctx.auth.userId)
        ),
      })

      if (!found) {
        throw trpcNotFoundError("Couldn't find receipt")
      }

      await ctx.db
        .update(receipts)
        .set({
          merchant: input.data.merchant ?? 'Unknown Merchant',
          description: input.data.description,
        })
        .where(
          and(
            eq(receipts.id, input.receiptId),
            eq(receipts.userId, ctx.auth.userId)
          )
        )

      // delete all purchases
      await ctx.db
        .delete(purchases)
        .where(eq(purchases.receiptId, input.receiptId))

      // insert new purchases
      await ctx.db.insert(purchases).values(
        input.data.purchases.map((purchase) => ({
          id: randomUUID(),
          receiptId: input.receiptId,
          price: purchase.price,
          category: purchase.category,
          item: purchase.item,
          quantity: purchase.quantity,
        }))
      )

      return { success: true }
    }),
  getMyReceipts: protectedProcedure.query(async ({ ctx }) => {
    const data = await ctx.db.query.receipts.findMany({
      where: eq(receipts.userId, ctx.auth.userId),
      with: {
        purchases: true,
      },
    })

    return data
  }),

})

