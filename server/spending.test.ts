import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CATEGORIES, budgetColumn } from '@/lib/categories'
import type { Budget } from './db/schema'

process.env.SKIP_ENV_VALIDATION = '1'
process.env.DATABASE_URL = 'mysql://user:password@example.com/receipts'

const load = () => import('./spending')

const budgetOf = (amount: number) =>
  Object.fromEntries(
    CATEGORIES.map((c) => [budgetColumn(c), amount])
  ) as unknown as Budget

test('puts spending next to the budget for every category', async () => {
  const { compareMonth } = await load()
  const month = compareMonth(budgetOf(100), [
    { category: 'health_and_beauty', total: '21.78' },
    { category: 'groceries', total: 6.98 },
  ])
  const of = (name: string) => month.categories.find((c) => c.category === name)

  assert.equal(month.categories.length, CATEGORIES.length)
  assert.deepEqual(of('health_and_beauty'), {
    category: 'health_and_beauty',
    spent: 21.78,
    budget: 100,
  })
  assert.equal(of('travel')?.spent, 0)
  assert.equal(month.spent, 28.76)
  assert.equal(month.budget, 1600)
})

test('items without a category count as "other"', async () => {
  const { compareMonth } = await load()
  const month = compareMonth(budgetOf(0), [
    { category: null, total: '5' },
    { category: 'other', total: '2.5' },
  ])
  assert.equal(month.categories.at(-1)?.spent, 7.5)
})

test('rounds away the noise of stored decimals', async () => {
  const { compareMonth } = await load()
  const month = compareMonth(budgetOf(0), [
    { category: 'groceries', total: 55.22999978065491 },
  ])
  assert.equal(month.spent, 55.23)
})

test('a month runs from its first day up to the next month', async () => {
  const { monthAround } = await load()
  const { start, end } = monthAround(new Date('2026-12-31T23:59:59Z'))
  assert.equal(start.toISOString(), '2026-12-01T00:00:00.000Z')
  assert.equal(end.toISOString(), '2027-01-01T00:00:00.000Z')
})
