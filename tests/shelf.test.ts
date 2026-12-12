import test from 'node:test'
import assert from 'node:assert/strict'
import { addedLabel, groupByDate, groupByStore, pageOf, pinnedFirst } from '../src/lib/shelf.ts'
import type { GiftCard } from '../src/types.ts'

function card(index: number, brand = 'Amazon'): GiftCard {
  return {
    id: `c${index}`,
    brand,
    code: `CODE${index}`,
    pin: '',
    value: 100,
    originalValue: 100,
    expiry: '2027-02-28',
    category: 'Shopping',
    note: '',
    image: null,
    status: 'active',
    addedAt: '2026-12-01T00:00:00.000Z',
  }
}

test('a hundred cards from one store become one group with a count', () => {
  const hundred = Array.from({ length: 100 }, (_, index) => card(index))
  const groups = groupByStore(hundred)
  assert.equal(groups.length, 1)
  assert.equal(groups[0].store, 'Amazon')
  assert.equal(groups[0].cards.length, 100)
})

test('stores are ordered by how many cards they hold', () => {
  const groups = groupByStore([
    ...Array.from({ length: 2 }, (_, index) => card(index, 'Swiggy')),
    ...Array.from({ length: 5 }, (_, index) => card(index, 'Amazon')),
  ])
  assert.deepEqual(
    groups.map((group) => [group.store, group.cards.length]),
    [
      ['Amazon', 5],
      ['Swiggy', 2],
    ],
  )
})

test('every card lands in exactly one group', () => {
  const cards = [card(1, 'Amazon'), card(2, 'Amazon'), card(3, 'Nykaa'), card(4, '  ')]
  const groups = groupByStore(cards)
  const total = groups.reduce((sum, group) => sum + group.cards.length, 0)
  assert.equal(total, cards.length)
  assert.ok(groups.some((group) => group.store === 'Unknown store'))
})

test('paging shows a page and reports what is left', () => {
  const hundred = Array.from({ length: 100 }, (_, index) => card(index))
  const first = pageOf(hundred, 24)
  assert.equal(first.shown.length, 24)
  assert.equal(first.hidden, 76)
  assert.equal(pageOf(hundred, 120).hidden, 0)
  assert.equal(pageOf(hundred, 0).shown.length, 1)
})

/** A card added at a UTC moment, so the groups below are readable at a glance. */
function addedAt(iso: string, id = iso): GiftCard {
  return { ...card(0), id, addedAt: iso }
}

test('cards are grouped by when they were added, newest group first', () => {
  const now = new Date('2026-12-08T12:00:00.000Z')
  const groups = groupByDate(
    [
      addedAt('2026-12-08T09:00:00.000Z', 'today'),
      addedAt('2026-12-07T21:00:00.000Z', 'yesterday'),
      addedAt('2026-12-04T10:00:00.000Z', 'week'),
      addedAt('2026-11-20T10:00:00.000Z', 'month'),
      addedAt('2026-10-11T10:00:00.000Z', 'october'),
      addedAt('2026-10-20T10:00:00.000Z', 'october-late'),
    ],
    now,
  )
  assert.deepEqual(
    groups.map((group) => group.label),
    ['Today', 'Yesterday', 'Earlier this week', 'Earlier this month', 'October 2026'],
  )
  // Newest first inside a month too.
  assert.deepEqual(
    groups[4].cards.map((entry) => entry.id),
    ['october-late', 'october'],
  )
})

test('every card keeps exactly one date group', () => {
  const now = new Date('2026-12-08T12:00:00.000Z')
  const cards = [
    addedAt('2026-12-08T09:00:00.000Z', 'a'),
    addedAt('2026-11-08T09:00:00.000Z', 'b'),
    addedAt('2026-11-02T09:00:00.000Z', 'c'),
  ]
  const groups = groupByDate(cards, now)
  assert.equal(groups.reduce((total, group) => total + group.cards.length, 0), cards.length)
})

test('the drawer says when a card was added, with the time of day', () => {
  const now = new Date('2026-12-08T18:30:00.000Z')
  assert.match(addedLabel('2026-12-08T09:00:00.000Z', now), /^Added today, \d{1,2}:\d{2}/)
  assert.match(addedLabel('2026-12-07T09:00:00.000Z', now), /^Added yesterday, \d{1,2}:\d{2}/)
  assert.match(addedLabel('2026-10-11T09:00:00.000Z', now), /^Added 11 Oct 2026, \d{1,2}:\d{2}/)
  assert.equal(addedLabel('not a date', now), 'Added on an unknown date')
})

test('pinned cards float to the top and keep their order on both sides', () => {
  const cards = [
    addedAt('2026-12-08T09:00:00.000Z', 'a'),
    { ...addedAt('2026-12-07T09:00:00.000Z', 'b'), pinned: true },
    addedAt('2026-12-06T09:00:00.000Z', 'c'),
    { ...addedAt('2026-12-05T09:00:00.000Z', 'd'), pinned: true },
  ]
  assert.deepEqual(
    pinnedFirst(cards).map((card) => card.id),
    ['b', 'd', 'a', 'c'],
  )
})

test('an unpinned shelf comes back untouched', () => {
  const cards = [addedAt('2026-12-08T09:00:00.000Z', 'a'), addedAt('2026-12-07T09:00:00.000Z', 'b')]
  assert.equal(pinnedFirst(cards), cards)
})
