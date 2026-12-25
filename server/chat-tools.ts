import { CATEGORIES, Category } from '@/lib/categories'
import { and, desc, eq, getTableColumns, isNull, or } from 'drizzle-orm'
import type { ChatCompletionTool } from 'openai/resources'
import { z } from 'zod'
import { db } from './db'
import { purchases, receipts } from './db/schema'
import { getMonth } from './spending'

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
    "Get this month's budget for a category, and how much of it is left",
    { category }
  ),
  describe(
    'get_monthly_spend',
    'Get the amount the user has spent on a category this month',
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

async function getCategoryMonth(userId: string, category: Category) {
  const { categories } = await getMonth(userId)
  const month = categories.find((c) => c.category === category)
  if (!month) throw new Error(`No numbers for ${category}`)
  return month
}

/** Run one tool the model asked for, always limited to this user's data. */
export async function runChatTool(userId: string, name: string, json: string) {
  const args: unknown = JSON.parse(json)

  switch (name) {
    case 'get_monthly_budget': {
      const { category } = CategorySchema.parse(args)
      const { spent, budget } = await getCategoryMonth(userId, category)
      return { category, budget, spent, left: Math.round((budget - spent) * 100) / 100 }
    }
    case 'get_monthly_spend': {
      const { category } = CategorySchema.parse(args)
      const { spent } = await getCategoryMonth(userId, category)
      return { category, spent }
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
        .where(
          // items without a category count as "other", as in the totals
          category === 'other'
            ? or(eq(purchases.category, category), isNull(purchases.category))
            : eq(purchases.category, category)
        )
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
