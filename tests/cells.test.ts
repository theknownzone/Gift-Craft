import test from 'node:test'
import assert from 'node:assert/strict'
import { groupByCell } from '../src/lib/cells.ts'
import type { Category, GiftCard } from '../src/types.ts'

function inDays(days: number): string {
  const at = new Date()
  at.setDate(at.getDate() + days)
  const month = String(at.getMonth() + 1).padStart(2, '0')
  const day = String(at.getDate()).padStart(2, '0')
  return `${at.getFullYear()}-${month}-${day}`
}

function card(overrides: Partial<GiftCard> & { id: string }): GiftCard {
  return {
    brand: 'Swiggy',
    code: `CODE-${overrides.id}`,
    pin: '',
    value: 500,
    originalValue: 500,
    expiry: inDays(30),
    category: 'Food',
    note: '',
    image: null,
    status: 'active',
    addedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  }
}

test('every category gets its own cell', () => {
  const cells = groupByCell([
    card({ id: 'a', category: 'Food' as Category }),
    card({ id: 'b', category: 'Entertainment' as Category, brand: 'BookMyShow' }),
    card({ id: 'c', category: 'Beauty' as Category, brand: 'Nykaa' }),
    card({ id: 'd', category: 'Food' as Category, brand: 'Zomato' }),
  ])
  assert.deepEqual(
    cells.map((cell) => [cell.category, cell.cards.length]),
    [
      ['Food', 2],
      ['Beauty', 1],
      ['Entertainment', 1],
    ],
  )
})

test('a cell is ordered by the soonest card inside it, not by size', () => {
  const cells = groupByCell([
    card({ id: 'big', category: 'Shopping', value: 9000, expiry: inDays(200) }),
    card({ id: 'dinner', category: 'Food', value: 300, expiry: inDays(2) }),
    card({ id: 'movie', category: 'Entertainment', value: 400, expiry: inDays(40) }),
  ])
  assert.deepEqual(
    cells.map((cell) => [cell.category, cell.soonest]),
    [
      ['Food', 2],
      ['Entertainment', 40],
      ['Shopping', 200],
    ],
  )
})

test('used and expired cards do not pull a cell to the top', () => {
  const cells = groupByCell([
    card({ id: 'old', category: 'Beauty', status: 'used', expiry: inDays(4) }),
    card({ id: 'gone', category: 'Beauty', expiry: inDays(-3) }),
    card({ id: 'fresh', category: 'Gaming', expiry: inDays(12) }),
  ])
  assert.equal(cells[0].category, 'Gaming')
  assert.equal(cells[0].soonest, 12)
  assert.equal(cells[1].soonest, Number.POSITIVE_INFINITY)
})

test('the cell total counts live balance only, and live cards are counted apart', () => {
  const [cell] = groupByCell([
    card({ id: 'live', value: 750 }),
    card({ id: 'spent', value: 250, status: 'used' }),
    card({ id: 'lapsed', value: 400, expiry: inDays(-1) }),
  ])
  assert.equal(cell.total, 750)
  assert.equal(cell.live, 1)
  assert.equal(cell.cards.length, 3)
})

test('an empty vault has no cells', () => {
  assert.deepEqual(groupByCell([]), [])
})

test('a tie on expiry goes to the cell holding more money', () => {
  const cells = groupByCell([
    card({ id: 'small', category: 'Travel', value: 200, expiry: inDays(9) }),
    card({ id: 'large', category: 'Apps', value: 2000, expiry: inDays(9) }),
  ])
  assert.deepEqual(
    cells.map((cell) => cell.category),
    ['Apps', 'Travel'],
  )
})
