import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseTableState } from './table-types'

test('reads the table state from the address', () => {
  const state = {
    query: 'costco',
    sortBy: 'merchant',
    sortDirection: 'asc',
  }
  assert.deepEqual(parseTableState({ ...state, page: '3', pageSize: '20' }), {
    ...state,
    page: 3,
    pageSize: 20,
  })
})

test('falls back to defaults instead of failing on nonsense', () => {
  const defaults = { page: 1, pageSize: 10, sortDirection: 'desc' }
  assert.deepEqual(parseTableState({}), defaults)
  for (const page of ['abc', '0', '-2', '1.5'])
    assert.equal(parseTableState({ page }).page, 1)
  for (const pageSize of ['1e30', '101', '0'])
    assert.equal(parseTableState({ pageSize }).pageSize, 10)
  assert.equal(parseTableState({ sortDirection: 'up' }).sortDirection, 'desc')
})

test('a setting typed twice counts once, the same on the server and in the browser', () => {
  const inBrowser = new URLSearchParams(
    'query=Costco&query=Target&pageSize=5&pageSize=20&page=2&page=x'
  )
  const onServer = {
    query: ['Costco', 'Target'],
    pageSize: ['5', '20'],
    page: ['2', 'x'],
  }
  const state = parseTableState(inBrowser)
  assert.deepEqual(state, parseTableState(onServer))
  assert.deepEqual(state, {
    query: 'Costco',
    pageSize: 5,
    page: 2,
    sortDirection: 'desc',
  })
})
