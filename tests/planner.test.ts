import test from 'node:test'
import assert from 'node:assert/strict'
import { suggestForBill, weeklyPlan } from '../src/lib/planner.ts'
import { isoIn } from '../src/lib/cards.ts'
import type { GiftCard } from '../src/types.ts'

function card(overrides: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'c1',
    brand: 'Amazon',
    code: 'AMZN',
    pin: '',
    value: 500,
    originalValue: 500,
    expiry: isoIn(20),
    category: 'Shopping',
    note: '',
    image: null,
    status: 'active',
    addedAt: isoIn(-10),
    spends: [],
    ...overrides,
  }
}

test('the soonest card that covers the bill is suggested first', () => {
  const plan = suggestForBill(
    [
      card({ id: 'later', expiry: isoIn(30), value: 2000 }),
      card({ id: 'soon', expiry: isoIn(2), value: 800 }),
    ],
    500,
  )
  assert.equal(plan.picks[0].card.id, 'soon')
  assert.equal(plan.picks[0].use, 500)
  assert.equal(plan.short, 0)
  assert.equal(plan.covered, 500)
})

test('a big bill is split across cards and reports the shortfall', () => {
  const plan = suggestForBill(
    [card({ id: 'a', value: 300, expiry: isoIn(1) }), card({ id: 'b', value: 400, expiry: isoIn(3) })],
    1000,
  )
  assert.deepEqual(
    plan.picks.map((pick) => [pick.card.id, pick.use]),
    [
      ['a', 300],
      ['b', 400],
    ],
  )
  assert.equal(plan.covered, 700)
  assert.equal(plan.short, 300)
})

test('used, expired and empty cards are never suggested', () => {
  const plan = suggestForBill(
    [
      card({ id: 'used', status: 'used' }),
      card({ id: 'expired', expiry: isoIn(-2) }),
      card({ id: 'empty', value: 0 }),
    ],
    200,
  )
  assert.equal(plan.picks.length, 0)
  assert.equal(plan.short, 200)
})

test('weekly plan buckets at-risk value onto its expiry day', () => {
  const plan = weeklyPlan([
    card({ id: 'today', value: 200, expiry: isoIn(0) }),
    card({ id: 'day3', value: 500, expiry: isoIn(3) }),
    card({ id: 'far', value: 900, expiry: isoIn(40) }),
    card({ id: 'lapsed', value: 100, expiry: isoIn(-2) }),
  ])
  assert.equal(plan.days.length, 7)
  assert.equal(plan.days[0].weekday, 'Today')
  assert.equal(plan.days[0].amount, 200)
  assert.equal(plan.days[3].amount, 500)
  assert.equal(plan.total, 700)
  assert.equal(plan.overdue, 100)
  assert.equal(plan.days[3].cards[0].id, 'day3')
})
