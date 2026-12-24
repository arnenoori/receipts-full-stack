import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatMoney, parseMoney } from './utils'

test('reads amounts the way people type them', () => {
  assert.equal(parseMoney('40.5'), 40.5)
  assert.equal(parseMoney('$1,250.50'), 1250.5)
  assert.equal(parseMoney('40.'), 40)
  assert.equal(parseMoney(' '), 0)
  for (const wrong of ['abc', '-5', '1.2.3', '.', '1e9', '9999999'])
    assert.equal(parseMoney(wrong), null, wrong)
})

test('writes amounts with cents and a real minus sign', () => {
  assert.equal(formatMoney(1250.5), '$1,250.50')
  assert.equal(formatMoney(-65.95), '−$65.95')
})
