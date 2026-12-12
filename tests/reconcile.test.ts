import test from 'node:test'
import assert from 'node:assert/strict'
import { totals } from '../src/lib/insights.ts'
import { claimFull, closeUnknown } from '../src/lib/spend.ts'
import type { GiftCard } from '../src/types.ts'

function card(over: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'c1',
    brand: 'Zomato',
    code: 'AAAABBBB',
    pin: '',
    value: 100_000,
    originalValue: 100_000,
    expiry: '2027-06-30',
    category: 'Food',
    note: '',
    image: null,
    status: 'active',
    addedAt: '2026-11-01T00:00:00.000Z',
    spends: [],
    moneyUnit: 'paise',
    ...over,
  }
}

/**
 * The wallet that did not add up: ₹35,725 received, ₹2,025 used, ₹3,000 lapsed,
 * ₹29,700 usable — ₹1,000 short. The gap was a card whose balance had been
 * edited to zero without a spend behind it, and nothing ever named that money.
 */
test('the ₹1,000 that went missing is a named adjustment, not a hole', () => {
  const edited = card({ id: 'flat', brand: 'Myntra', value: 0, originalValue: 100_000 })
  const wallet = totals([edited])
  assert.equal(wallet.received, 100_000)
  assert.equal(wallet.adjusted, 100_000)
  assert.equal(wallet.received, wallet.used + wallet.wasted + wallet.outstanding + wallet.adjusted)
})

test('the tested wallet reconciles to the paisa', () => {
  const received = 3_572_500
  const spent = 202_500
  const lapsed = 300_000
  const usable = 2_970_000
  const edited = card({ id: 'gap', value: 0, originalValue: 100_000 })
  const spentCard = card({
    id: 'spent',
    value: 0,
    originalValue: 202_500,
    status: 'used',
    spends: [{ id: 's1', amount: 202_500, at: '2026-12-01T00:00:00.000Z', note: '' }],
  })
  const lapsedCard = card({ id: 'old', value: 300_000, originalValue: 300_000, expiry: '2026-01-01' })
  const live = card({ id: 'live', value: usable, originalValue: usable })
  const wallet = totals([edited, spentCard, lapsedCard, live])

  assert.equal(wallet.received, received)
  assert.equal(wallet.used, spent)
  assert.equal(wallet.wasted, lapsed)
  assert.equal(wallet.outstanding, usable)
  assert.equal(wallet.adjusted, 100_000)
  assert.equal(
    wallet.received,
    wallet.used + wallet.wasted + wallet.outstanding + wallet.adjusted,
    'received must equal spent + lapsed + usable + adjusted',
  )
})

test('a full claim records the remainder once and leaves nothing adrift', () => {
  const before = card({ value: 100_000, originalValue: 100_000 })
  const claimed = claimFull(before, new Date('2026-12-10T10:00:00.000Z'))
  assert.equal(claimed.status, 'used')
  assert.equal(claimed.value, 0)
  assert.equal(claimed.spends?.length, 1)
  assert.equal(claimed.spends?.[0].amount, 100_000)
  assert.equal(claimed.closeKind, 'claim')

  const wallet = totals([claimed])
  assert.equal(wallet.received, 100_000)
  assert.equal(wallet.used, 100_000)
  assert.equal(wallet.adjusted, 0)
})

test('closing without knowing the amount is kept apart from confirmed spending', () => {
  const closed = closeUnknown(card({ value: 250_00, originalValue: 250_00 }))
  assert.equal(closed.status, 'used')
  assert.equal(closed.closeKind, 'unknown')
  assert.equal(closed.spends?.length, 0)

  const wallet = totals([closed])
  assert.equal(wallet.used, 250_00, 'the closed balance is not confirmed spend')
  assert.equal(wallet.unknownClosed, 250_00)
  assert.equal(wallet.received, wallet.used + wallet.wasted + wallet.outstanding + wallet.adjusted)
})
