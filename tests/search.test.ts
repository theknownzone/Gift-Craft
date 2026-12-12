import test from 'node:test'
import assert from 'node:assert/strict'
import { buildIndex, remove, searchCards, upsert } from '../src/lib/search.ts'
import type { GiftCard } from '../src/types.ts'

function card(over: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'a1',
    brand: 'Amazon',
    code: 'AMZN-4F2K-9QDX-71LP',
    value: 2500,
    originalValue: 3000,
    expiry: '2026-12-14',
    category: 'Shopping',
    note: '',
    image: null,
    status: 'active',
    addedAt: '2026-12-01',
    ...over,
  }
}

test('a misspelt brand still finds the card', () => {
  const index = buildIndex([card(), card({ id: 'b1', brand: 'Zomato', code: 'ZMTO-6H8J' })])
  assert.deepEqual(
    searchCards(index, 'amazn').map((hit) => hit.id),
    ['a1'],
  )
})

test('a code pasted from the middle of the voucher finds the card', () => {
  const index = buildIndex([card(), card({ id: 'b1', brand: 'Zomato', code: 'ZMTO-6H8J' })])
  assert.deepEqual(
    searchCards(index, '9qdx').map((hit) => hit.id),
    ['a1'],
  )
})

test('the brand match outranks a card that only mentions it in the note', () => {
  const index = buildIndex([
    card({ id: 'note', brand: 'Flipkart', note: 'bought with amazon balance' }),
    card({ id: 'brand', brand: 'Amazon' }),
  ])
  assert.deepEqual(
    searchCards(index, 'amazon').map((hit) => hit.id),
    ['brand', 'note'],
  )
})

test('every word of the query has to match, and an empty query ranks nothing', () => {
  const index = buildIndex([card(), card({ id: 'b1', brand: 'Zomato', category: 'Food' })])
  assert.deepEqual(searchCards(index, 'amazon shopping').map((hit) => hit.id), ['a1'])
  assert.deepEqual(searchCards(index, 'amazon travel'), [])
  assert.deepEqual(searchCards(index, '   '), [])
})

test('re-indexing a card is idempotent and removal cleans up', () => {
  const index = buildIndex([card()])
  upsert(index, card())
  upsert(index, card())
  assert.equal(index.postings.get('amazon')?.size, 1)
  upsert(index, card({ brand: 'Croma' }))
  assert.equal(index.postings.get('amazon'), undefined)
  assert.deepEqual(searchCards(index, 'croma').map((hit) => hit.id), ['a1'])
  remove(index, 'a1')
  assert.deepEqual(searchCards(index, 'croma'), [])
  assert.equal(index.cards.size, 0)
})
