import test from 'node:test'
import assert from 'node:assert/strict'
import { cardsToText } from '../src/lib/backup.ts'
import type { GiftCard } from '../src/types.ts'

function card(over: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'a1',
    brand: 'Amazon',
    code: 'ABCDEFGHIJKLMNOP',
    pin: '',
    value: 150_000,
    originalValue: 200_000,
    expiry: '2027-08-12',
    category: 'Shopping',
    note: '',
    image: null,
    status: 'active',
    addedAt: '2026-12-01',
    ...over,
  }
}

test('text sheet keeps every code whole, once, and never re-grouped', () => {
  const text = cardsToText([card()], new Date('2026-12-08T00:00:00Z'))
  assert.match(text, /^\s+ABCDEFGHIJKLMNOP\s*$/m)
  assert.equal(text.match(/ABCDEFGHIJKLMNOP/g)?.length, 1)
  assert.doesNotMatch(text, /ABCDE-FGHIJ/) // never re-grouped, so a paste works
  assert.match(text, /Amazon/)
  assert.match(text, /Saved 2026-12-08 · 1 card/)
})

test('text sheet groups cards by store with balance and expiry', () => {
  const text = cardsToText([
    card(),
    card({ id: 'a2', brand: 'Flipkart', code: 'ZZZZ1111', pin: '4821', status: 'used' }),
  ])
  assert.equal(text.match(/ZZZZ1111/g)?.length, 1)
  assert.match(text, /2 cards/)
  assert.match(text, /Amazon — 1 card[\s\S]*Flipkart — 1 card/)
  assert.match(text, /Flipkart[\s\S]*ZZZZ1111   PIN 4821[\s\S]*· used/)
  assert.match(text, /₹1,500 of ₹2,000 · expires 12 Aug 2027/)
})

test('text sheet notes the empty shelf instead of a blank file', () => {
  const text = cardsToText([])
  assert.match(text, /0 cards/)
  assert.match(text, /No cards on the shelf yet/)
})
