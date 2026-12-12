import test from 'node:test'
import assert from 'node:assert/strict'
import { cardMatches, isEmptyQuery, parseQuery } from '../src/lib/query.ts'
import type { GiftCard } from '../src/types.ts'

function inDays(days: number): string {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

function card(overrides: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'c1',
    brand: 'Zomato',
    code: 'ZOMA1234',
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

test('an empty query matches everything and reports itself empty', () => {
  assert.equal(isEmptyQuery(parseQuery('   ')), true)
  assert.equal(cardMatches(card(), parseQuery('')), true)
})

test('free words still search every field', () => {
  const query = parseQuery('pizza')
  assert.equal(cardMatches(card({ note: 'Pizza night' }), query), true)
  assert.equal(cardMatches(card({ brand: 'Amazon' }), query), false)
})

test('value bounds read rupees and commas', () => {
  assert.equal(cardMatches(card({ value: 750 }), parseQuery('value>500')), true)
  assert.equal(cardMatches(card({ value: 500 }), parseQuery('value>500')), false)
  assert.equal(cardMatches(card({ value: 500 }), parseQuery('value>=500')), true)
  assert.equal(cardMatches(card({ value: 1200 }), parseQuery('value<1,000')), false)
  assert.equal(cardMatches(card({ value: 1000 }), parseQuery('value=₹1,000')), true)
})

test('expiry bounds count days from today and drop undated cards', () => {
  const soon = parseQuery('exp<7')
  assert.equal(cardMatches(card({ expiry: inDays(3) }), soon), true)
  assert.equal(cardMatches(card({ expiry: inDays(9) }), soon), false)
  assert.equal(cardMatches(card({ expiry: '' }), soon), false)
  assert.equal(cardMatches(card({ expiry: inDays(30) }), parseQuery('exp>7')), true)
  assert.equal(cardMatches(card({ expiry: inDays(3) }), parseQuery('exp>7')), false)
})

test('PIN filters split cards that carry a PIN from those that do not', () => {
  assert.equal(cardMatches(card({ pin: '4821' }), parseQuery('has:pin')), true)
  assert.equal(cardMatches(card({ pin: '' }), parseQuery('has:pin')), false)
  assert.equal(cardMatches(card({ pin: '' }), parseQuery('no:pin')), true)
  assert.equal(cardMatches(card({ pin: '4821' }), parseQuery('pin:no')), false)
})

test('store filters look at the brand and where the card came from', () => {
  assert.equal(cardMatches(card({ brand: 'Zomato' }), parseQuery('store:zoma')), true)
  assert.equal(cardMatches(card({ receivedFrom: 'Swiggy' }), parseQuery('brand:swiggy')), true)
  assert.equal(cardMatches(card({ brand: 'Amazon' }), parseQuery('store:zomato')), false)
})

test('unknown words with a colon stay plain search text', () => {
  const query = parseQuery('note:pizza')
  assert.equal(query.text, 'note:pizza')
  assert.equal(query.store, undefined)
})

test('operators combine with free words in one query', () => {
  const query = parseQuery('zomato value>300 has:pin exp<40')
  assert.equal(cardMatches(card({ brand: 'Zomato', value: 500, pin: '1', expiry: inDays(10) }), query), true)
  assert.equal(cardMatches(card({ brand: 'Zomato', value: 500, pin: '', expiry: inDays(10) }), query), false)
  assert.equal(cardMatches(card({ brand: 'Swiggy', value: 900, pin: '1', expiry: inDays(10) }), query), false)
})
