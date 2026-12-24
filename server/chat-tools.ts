import { and, desc, eq, getTableColumns, sum } from 'drizzle-orm'
import type { ChatCompletionTool } from 'openai/resources'
import { z } from 'zod'
import { db } from './db'
import { CATEGORIES, budgets, purchases, receipts } from './db/schema'

const category = {
  type: 'string',
  enum: CATEGORIES,
  description: 'The spending category',
}

const CategorySchema = z.object({ category: z.enum(CATEGORIES) })

const describe = (
  name: string,
  description: string,
  properties: Record<string, unknown>
): ChatCompletionTool => ({
  type: 'function',
  function: {
    name,
    description,
    parameters: {
      type: 'object',
      properties,
      required: Object.keys(properties),
    },
  },
})

export const chatTools = [
  describe(
    'get_monthly_budget',
    'Get the monthly budget for a category, and how much of it is left',
    { category }
  ),
  describe(
    'get_monthly_spend',
    'Get the amount the user has spent in the last month for a category',
    { category }
  ),
  describe(
    'get_purchases',
    'Get the 10 most recent purchases in a category',
    { category }
  ),
  describe('get_receipt', 'Get the latest receipt for a given merchant name', {
    merchant: { type: 'string', description: 'The name of the merchant' },
  }),
  describe(
    'calculate_sum',
    'Get the sum of a list of numbers, for example the total price of a receipt',
    { numbers: { type: 'array', items: { type: 'number' } } }
  ),
]

const toBudgetColumn = (category: string) =>
  category.replace(/_(\w)/g, (_, letter) =>
    letter.toUpperCase()
  ) as keyof typeof budgets.$inferSelect

async function getSpend(userId: string, category: (typeof CATEGORIES)[number]) {
  const [result] = await db
    .select({ total: sum(purchases.price) })
    .from(purchases)
    .innerJoin(
      receipts,
      and(eq(purchases.receiptId, receipts.id), eq(receipts.userId, userId))
    )
    .where(eq(purchases.category, category))

  return Number(result?.total ?? 0)
}

/** Run one tool the model asked for, always limited to this user's data. */
export async function runChatTool(userId: string, name: string, json: string) {
  const args: unknown = JSON.parse(json)

  switch (name) {
    case 'get_monthly_budget': {
      const { category } = CategorySchema.parse(args)
      const budget = await db.query.budgets.findFirst({
        where: eq(budgets.userId, userId),
      })
      if (!budget) return { error: 'No budget has been set yet' }
      const total = Number(budget[toBudgetColumn(category)])
      return { total, remaining: total - (await getSpend(userId, category)) }
    }
    case 'get_monthly_spend': {
      const { category } = CategorySchema.parse(args)
      return { category, totalSpend: await getSpend(userId, category) }
    }
    case 'get_purchases': {
      const { category } = CategorySchema.parse(args)
      return db
        .select({
          ...getTableColumns(purchases),
          receiptMerchant: receipts.merchant,
        })
        .from(purchases)
        .innerJoin(
          receipts,
          and(eq(purchases.receiptId, receipts.id), eq(receipts.userId, userId))
        )
        .where(eq(purchases.category, category))
        .orderBy(desc(receipts.createdAt))
        .limit(10)
    }
    case 'get_receipt': {
      const { merchant } = z.object({ merchant: z.string() }).parse(args)
      const receipt = await db.query.receipts.findFirst({
        columns: { merchant: true, description: true, createdAt: true },
        where: and(eq(receipts.merchant, merchant), eq(receipts.userId, userId)),
        orderBy: desc(receipts.createdAt),
        with: { purchases: true },
      })
      return receipt ?? { error: 'No receipt found' }
    }
    case 'calculate_sum': {
      const { numbers } = z.object({ numbers: z.array(z.number()) }).parse(args)
      return { result: numbers.reduce((a, b) => a + b, 0) }
    }
    default:
      return { error: `There is no tool called ${name}` }
  }
}
