import test from 'node:test'
import assert from 'node:assert/strict'
import { logSpend, nextToUse, spentOn, spentTotal, spendsOf, undoSpend } from '../src/lib/spend.ts'
import type { GiftCard } from '../src/types.ts'

const NOW = new Date(2027, 0, 10, 12, 0, 0)

function card(overrides: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'c1',
    brand: 'Amazon',
    code: 'CODE1',
    pin: '',
    value: 500,
    originalValue: 500,
    expiry: '2027-03-31',
    category: 'Shopping',
    note: '',
    image: null,
    status: 'active',
    addedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  }
}

test('logging a spend drops the balance and keeps a receipt', () => {
  const next = logSpend(card(), 200, NOW)
  assert.equal(next.value, 300)
  assert.equal(next.status, 'active')
  assert.equal(next.spends?.length, 1)
  assert.equal(next.spends?.[0].amount, 200)
  assert.equal(spentOn(next), 200)
})

test('the newest spend sits at the top of the log', () => {
  const first = logSpend(card(), 100, NOW)
  const second = logSpend(first, 50, new Date(NOW.getTime() + 1000))
  assert.deepEqual(
    spendsOf(second).map((spend) => spend.amount),
    [50, 100],
  )
  assert.equal(second.value, 350)
})

test('a spend bigger than the balance is clamped and closes the card', () => {
  const next = logSpend(card(), 900, NOW)
  assert.equal(next.value, 0)
  assert.equal(next.status, 'used')
  assert.equal(next.spends?.[0].amount, 500)
})

test('zero, negative, empty and junk amounts change nothing', () => {
  const original = card()
  for (const amount of [0, -20, Number.NaN, Number('')]) {
    assert.equal(logSpend(original, amount, NOW), original)
  }
  assert.equal(spendsOf(original).length, 0)
})

test('a card with nothing left takes no more spends', () => {
  const empty = card({ value: 0 })
  assert.equal(logSpend(empty, 100, NOW), empty)
})

test('spentTotal adds every receipt across the vault', () => {
  const a = logSpend(card(), 100, NOW)
  const b = logSpend(card({ id: 'c2', brand: 'Swiggy' }), 250, NOW)
  const untouched = card({ id: 'c3' })
  assert.equal(spentTotal([a, b, untouched]), 350)
})

test('nextToUse picks the card that expires soonest', () => {
  const soon = card({ id: 'soon', expiry: '2027-01-15' })
  const later = card({ id: 'later', expiry: '2027-02-20' })
  assert.equal(nextToUse([later, soon], NOW)?.id, 'soon')
})

test('nextToUse skips used, empty and expired cards', () => {
  const cards = [
    card({ id: 'used', status: 'used', expiry: '2027-01-12' }),
    card({ id: 'empty', value: 0, expiry: '2027-01-13' }),
    card({ id: 'expired', expiry: '2027-01-01' }),
    card({ id: 'live', expiry: '2027-04-01' }),
  ]
  assert.equal(nextToUse(cards, NOW)?.id, 'live')
  assert.equal(nextToUse([], NOW), null)
})

test('a tie on expiry goes to the bigger balance', () => {
  const small = card({ id: 'small', value: 200, expiry: '2027-02-01' })
  const big = card({ id: 'big', value: 800, expiry: '2027-02-01' })
  assert.equal(nextToUse([small, big], NOW)?.id, 'big')
})

test('undoSpend puts exactly that entry back and reopens a card closed at zero', () => {
  const live = card({ id: 'live', value: 100, originalValue: 100 })
  const first = logSpend(live, 60, NOW, 'lunch')
  const second = logSpend(first, 40, NOW, 'coffee')
  assert.equal(second.value, 0)
  assert.equal(second.status, 'used')

  const one = undoSpend(second, second.spends[0].id)
  assert.equal(one.value, 40)
  assert.equal(one.status, 'active')
  assert.equal(spentOn(one), 60)

  const all = undoSpend(one, one.spends[0].id)
  assert.equal(all.value, 100)
  assert.equal(spentOn(all), 0)
  assert.deepEqual(spendsOf(all), [])
})

test('undoSpend leaves every other card and an unknown id untouched', () => {
  const spent = logSpend(card({ id: 'a' }), 25, NOW)
  const other = card({ id: 'b' })
  assert.equal(undoSpend(spent, 'spend-nope'), spent)
  assert.equal(undoSpend(other, 'spend-nope'), other)
})
