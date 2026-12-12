import test from 'node:test'
import assert from 'node:assert/strict'
import { isoIn } from '../src/lib/cards.ts'
import { weekAhead } from '../src/lib/week.ts'
import type { GiftCard } from '../src/types.ts'

function card(overrides: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'c1',
    brand: 'Amazon',
    code: 'AMZN4F2K',
    pin: '',
    value: 500,
    originalValue: 500,
    expiry: isoIn(3),
    category: 'Shopping',
    note: '',
    image: null,
    status: 'active',
    addedAt: isoIn(-10),
    spends: [],
    ...overrides,
  }
}

test('the week measures against usable money, not every card that is not used', () => {
  const cards = [
    card({ id: 'due', value: 3_000, expiry: isoIn(2) }),
    card({ id: 'later', value: 11_500, expiry: isoIn(40) }),
    card({ id: 'soon', value: 2_000, expiry: isoIn(5) }),
    // The ₹3,000 that used to inflate the ₹16,500 wallet into ₹18,000.
    card({ id: 'lapsed', value: 3_000, expiry: isoIn(-1) }),
    card({ id: 'spent', value: 0, originalValue: 750, status: 'used' }),
    card({ id: 'filed', value: 1_500, status: 'archived' }),
  ]
  const week = weekAhead(cards, new Date(`${isoIn(0)}T09:00:00`))
  assert.equal(week.usableBalance, 16_500)
  assert.equal(week.dueBalance, 5_000)
  assert.equal(week.due, 2)
  assert.equal(week.share, 5_000 / 16_500)
})

test('lapsed and archived balances never reach the denominator', () => {
  const week = weekAhead(
    [
      card({ id: 'live', value: 500, expiry: isoIn(20) }),
      card({ id: 'lapsed', value: 9_000, expiry: isoIn(-2) }),
      card({ id: 'filed', value: 4_000, status: 'archived' }),
    ],
    new Date(`${isoIn(0)}T09:00:00`),
  )
  assert.equal(week.usableBalance, 500)
  assert.equal(week.dueBalance, 0)
  assert.equal(week.share, 0)
})

test('the window is today through day six, and a lapsed card never counts as due', () => {
  const week = weekAhead(
    [
      card({ id: 'today', value: 100, expiry: isoIn(0) }),
      card({ id: 'sixth', value: 200, expiry: isoIn(6) }),
      card({ id: 'seventh', value: 400, expiry: isoIn(7) }),
      card({ id: 'yesterday', value: 800, expiry: isoIn(-1) }),
    ],
    new Date(`${isoIn(0)}T09:00:00`),
  )
  assert.equal(week.due, 2)
  assert.equal(week.dueBalance, 300)
  assert.equal(week.days[0].today, true)
  assert.equal(week.days[0].value, 100)
  assert.equal(week.days[6].value, 200)
  assert.deepEqual(
    week.days.map((day) => day.key),
    [0, 1, 2, 3, 4, 5, 6].map((offset) => isoIn(offset)),
  )
})

test('two vouchers on one day are counted separately and summed', () => {
  const week = weekAhead(
    [
      card({ id: 'a', brand: 'Zomato', value: 750, expiry: isoIn(4) }),
      card({ id: 'b', brand: 'BookMyShow', value: 100, expiry: isoIn(4) }),
    ],
    new Date(`${isoIn(0)}T09:00:00`),
  )
  const day = week.days[4]
  assert.equal(day.cards.length, 2)
  assert.equal(day.value, 850)
  assert.equal(week.share, 1)
})

test('two Amazon vouchers on the same date stay two rows and total ₹5,000', () => {
  const week = weekAhead(
    [
      card({ id: 'amz-a', brand: 'Amazon', value: 2_500, code: 'AMZN0001', expiry: isoIn(2) }),
      card({ id: 'amz-b', brand: 'Amazon', value: 2_500, code: 'AMZN0002', expiry: isoIn(2) }),
    ],
    new Date(`${isoIn(0)}T09:00:00`),
  )
  const day = week.days[2]
  assert.equal(day.cards.length, 2)
  assert.deepEqual(
    day.cards.map((entry) => entry.code),
    ['AMZN0001', 'AMZN0002'],
  )
  assert.equal(day.value, 5_000)
  assert.equal(week.due, 2)
  assert.equal(week.dueBalance, 5_000)
})
