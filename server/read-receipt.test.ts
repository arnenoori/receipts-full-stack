import assert from 'node:assert/strict'
import { test } from 'node:test'

process.env.SKIP_ENV_VALIDATION = '1'
process.env.OPENAI_API_KEY = 'placeholder'

const item = { item: 'Oat milk', price: 3.49, quantity: 2, category: 'groceries' }

test('keeps the price of one item and its quantity', async () => {
  const { parseReceiptAnswer } = await import('./read-receipt')
  const read = parseReceiptAnswer(
    JSON.stringify({ merchant: 'Costco', description: null, purchases: [item] })
  )
  assert.deepEqual(read, {
    merchant: 'Costco',
    description: undefined,
    purchases: [item],
  })
})

test('turns weighed goods into one item at the full price', async () => {
  const { parseReceiptAnswer } = await import('./read-receipt')
  const read = parseReceiptAnswer(
    JSON.stringify({
      merchant: null,
      description: null,
      purchases: [{ ...item, price: 3.99, quantity: 1.32 }],
    })
  )
  assert.deepEqual(read.purchases, [{ ...item, price: 5.27, quantity: 1 }])
})

test('an unknown category becomes "other", other nonsense is refused', async () => {
  const { parseReceiptAnswer } = await import('./read-receipt')
  const answer = (purchase: object) =>
    JSON.stringify({ merchant: null, description: null, purchases: [purchase] })
  assert.equal(
    parseReceiptAnswer(answer({ ...item, category: 'snacks' })).purchases[0]
      ?.category,
    'other'
  )
  assert.equal(
    parseReceiptAnswer(answer({ ...item, quantity: 0 })).purchases[0]?.quantity,
    1
  )
  assert.throws(() => parseReceiptAnswer(answer({ ...item, price: 'free' })))
  assert.throws(() => parseReceiptAnswer(''))
})
