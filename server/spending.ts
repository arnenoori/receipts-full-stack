import { CATEGORIES, Category, budgetColumn } from '@/lib/categories'
import { and, eq, gte, lt, sql } from 'drizzle-orm'
import { db } from './db'
import { Budget, budgets, purchases, receipts } from './db/schema'

export type CategoryMonth = {
  category: Category
  spent: number
  budget: number
}

// "|| 0" turns a stray minus zero into a plain one
const cents = (amount: number) => Math.round(amount * 100) / 100 || 0

/** The first moment of this month and of the next one. Months run on UTC. */
export function monthAround(now: Date) {
  const year = now.getUTCFullYear()
  const month = now.getUTCMonth()
  return {
    start: new Date(Date.UTC(year, month, 1)),
    end: new Date(Date.UTC(year, month + 1, 1)),
  }
}

/** Put what was spent next to what was planned, one line per category. */
export function compareMonth(
  budget: Budget,
  totals: { category: Category | null; total: number | string | null }[]
) {
  const spent = new Map<Category, number>()
  for (const { category, total } of totals) {
    // an item saved without a category still cost money
    const key = category ?? 'other'
    spent.set(key, (spent.get(key) ?? 0) + Number(total ?? 0))
  }

  const categories: CategoryMonth[] = CATEGORIES.map((category) => ({
    category,
    spent: cents(spent.get(category) ?? 0),
    budget: cents(budget[budgetColumn(category)]),
  }))

  return {
    categories,
    spent: cents(categories.reduce((sum, c) => sum + c.spent, 0)),
    budget: cents(categories.reduce((sum, c) => sum + c.budget, 0)),
  }
}

async function getBudget(userId: string) {
  const find = () =>
    db.query.budgets.findFirst({ where: eq(budgets.userId, userId) })

  const found = await find()
  if (found) return found

  // First visit: start from the default amounts. Two requests can get here at
  // once, so the second insert has to be harmless.
  await db
    .insert(budgets)
    .values({ userId })
    .onDuplicateKeyUpdate({ set: { userId } })
  const created = await find()
  if (!created) throw new Error('Could not create a budget')
  return created
}

/**
 * This month's spending next to the budget. The budget page and the chat both
 * use this, so they can never disagree. A receipt counts in the month it was
 * added.
 */
export async function getMonth(userId: string, now = new Date()) {
  const { start, end } = monthAround(now)

  const [budget, totals] = await Promise.all([
    getBudget(userId),
    db
      .select({
        category: purchases.category,
        total: sql<string>`sum(${purchases.price} * ${purchases.quantity})`,
      })
      .from(purchases)
      .innerJoin(receipts, eq(purchases.receiptId, receipts.id))
      .where(
        and(
          eq(receipts.userId, userId),
          gte(receipts.createdAt, start),
          lt(receipts.createdAt, end)
        )
      )
      .groupBy(purchases.category),
  ])

  return { start, end, ...compareMonth(budget, totals) }
}
