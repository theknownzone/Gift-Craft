import test from 'node:test'
import assert from 'node:assert/strict'
import { categoryBreakdown, monthlySeries, nextToSpend, totals } from '../src/lib/insights.ts'
import { isoIn } from '../src/lib/cards.ts'
import type { GiftCard } from '../src/types.ts'

function card(overrides: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'c1',
    brand: 'Amazon',
    code: 'AMZN4F2K',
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

test('totals split received into live, used, wasted and saved', () => {
  const cards = [
    card({ id: 'live', value: 700, originalValue: 1000, spends: [{ id: 's', amount: 300, at: `${isoIn(-2)}T10:00:00`, note: '' }] }),
    card({ id: 'lapsed', value: 400, originalValue: 400, expiry: isoIn(-3) }),
    card({ id: 'closed', value: 0, originalValue: 600, status: 'used' }),
  ]
  const result = totals(cards)
  assert.equal(result.received, 2000)
  assert.equal(result.outstanding, 700)
  assert.equal(result.wasted, 400)
  assert.equal(result.used, 300)
  assert.equal(result.saved, 300)
  assert.equal(result.lapsedCards, 1)
  assert.equal(result.liveCards, 1)
})

test('a spend inside the final week counts as rescued', () => {
  const cards = [
    card({
      id: 'urgent',
      expiry: isoIn(2),
      value: 200,
      originalValue: 500,
      spends: [{ id: 's1', amount: 300, at: `${isoIn(-3)}T09:00:00`, note: 'lunch' }],
    }),
  ]
  const result = totals(cards)
  assert.equal(result.rescued, 300)
  assert.equal(result.rescuedCount, 1)
  assert.equal(result.saved, 300)
})

test('a spend after the expiry date is not counted as saved', () => {
  const cards = [
    card({
      expiry: isoIn(-10),
      value: 0,
      originalValue: 500,
      status: 'used',
      spends: [{ id: 's', amount: 500, at: `${isoIn(-2)}T09:00:00`, note: '' }],
    }),
  ]
  assert.equal(totals(cards).saved, 0)
  assert.equal(totals(cards).rescued, 0)
})

test('monthly series has six points and attributes arrivals and spend', () => {
  const now = new Date('2026-05-15T00:00:00')
  const cards = [
    card({ addedAt: '2026-05-02', originalValue: 900, value: 400, spends: [{ id: 's', amount: 500, at: '2026-04-11T10:00:00', note: '' }] }),
  ]
  const series = monthlySeries(cards, 6, now)
  assert.equal(series.length, 6)
  assert.equal(series.at(-1)?.label, 'May')
  assert.equal(series.at(-1)?.received, 900)
  assert.equal(series.at(-2)?.used, 500)
})

test('category breakdown ignores used and lapsed cards', () => {
  const slices = categoryBreakdown([
    card({ id: 'a', category: 'Food', value: 300 }),
    card({ id: 'b', category: 'Food', value: 100 }),
    card({ id: 'c', category: 'Travel', value: 600 }),
    card({ id: 'd', category: 'Travel', value: 999, status: 'used' }),
    card({ id: 'e', category: 'Gaming', value: 50, expiry: isoIn(-1) }),
  ])
  assert.equal(slices[0].category, 'Travel')
  assert.equal(slices[0].value, 600)
  assert.equal(slices[1].value, 400)
  assert.ok(Math.abs(slices[1].share - 0.4) < 1e-9)
})

test('next to spend is the soonest live card', () => {
  const soon = card({ id: 'soon', expiry: isoIn(2) })
  const later = card({ id: 'later', expiry: isoIn(40) })
  const lapsed = card({ id: 'lapsed', expiry: isoIn(-1) })
  assert.equal(nextToSpend([later, lapsed, soon])?.id, 'soon')
  assert.equal(nextToSpend([lapsed]), null)
})
