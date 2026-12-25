import { InsertBudgetSchema, budgets } from '@/server/db/schema'
import { getMonth } from '@/server/spending'
import { eq } from 'drizzle-orm'
import { createTRPCRouter, protectedProcedure } from '../trpc'

export const budgetsRouter = createTRPCRouter({
  getMonth: protectedProcedure.query(({ ctx }) => getMonth(ctx.auth.userId)),
  updateBudget: protectedProcedure
    .input(
      InsertBudgetSchema.omit({ userId: true, createdAt: true, updatedAt: true })
    )
    .mutation(async ({ input, ctx }) => {
      await ctx.db
        .update(budgets)
        .set(input)
        .where(eq(budgets.userId, ctx.auth.userId))

      return {
        success: true,
      }
    }),
})
