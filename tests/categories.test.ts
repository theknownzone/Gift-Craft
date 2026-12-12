import test from 'node:test'
import assert from 'node:assert/strict'
import { BAND_META, bandCardCounts, bandLine, categoryBands, folderCategory } from '../src/lib/categories.ts'
import { brandFolders } from '../src/lib/folders.ts'
import type { GiftCard } from '../src/types.ts'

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

test('a folder files under the category most of its vouchers carry', () => {
  const folders = brandFolders([
    card({ id: 'a', brand: 'Myntra', category: 'Shopping' }),
    card({ id: 'b', brand: 'Myntra', category: 'Shopping' }),
    card({ id: 'c', brand: 'Myntra', category: 'Beauty' }),
  ])
  assert.equal(folderCategory(folders[0]), 'Shopping')
})

test('a tied folder goes to the category worth more money', () => {
  const folders = brandFolders([
    card({ id: 'a', brand: 'Amazon', category: 'Food', value: 200 }),
    card({ id: 'b', brand: 'Amazon', category: 'Shopping', value: 900 }),
  ])
  assert.equal(folderCategory(folders[0]), 'Shopping')
})

test('a brand whose vouchers are all lapsed still gets a band', () => {
  const folders = brandFolders([
    card({ id: 'a', brand: 'Starbucks', category: 'Food', expiry: inDays(-3) }),
  ])
  const bands = categoryBands(folders)
  assert.equal(bands.length, 1)
  assert.equal(bands[0].key, 'Food')
  assert.equal(bands[0].liveCards, 0)
})

test('bands keep the fixed order and skip the empty ones', () => {
  const folders = brandFolders([
    card({ id: 'a', brand: 'BookMyShow', category: 'Entertainment' }),
    card({ id: 'b', brand: 'Zomato', category: 'Food' }),
    card({ id: 'c', brand: 'Myntra', category: 'Shopping' }),
  ])
  const keys = categoryBands(folders).map((band) => band.key)
  assert.deepEqual(keys, ['Food', 'Shopping', 'Entertainment'])
  assert.deepEqual(
    keys,
    BAND_META.map((meta) => meta.key).filter((key) => keys.includes(key)),
  )
})

test('fashion, groceries and electronics get their own folders', () => {
  const folders = brandFolders([
    card({ id: 'a', brand: 'Myntra', category: 'Fashion' }),
    card({ id: 'b', brand: 'BigBasket', category: 'Groceries' }),
    card({ id: 'c', brand: 'Croma', category: 'Electronics' }),
    card({ id: 'd', brand: 'Zomato', category: 'Food' }),
  ])
  const keys = categoryBands(folders).map((band) => band.key)
  assert.deepEqual(keys, ['Food', 'Fashion', 'Groceries', 'Electronics'])
})

test('a merchant appears in exactly one band', () => {
  const folders = brandFolders([
    card({ id: 'a', brand: 'Swiggy', category: 'Food' }),
    card({ id: 'b', brand: 'Swiggy', category: 'Shopping' }),
    card({ id: 'c', brand: 'Zomato', category: 'Food' }),
  ])
  const seen = categoryBands(folders).flatMap((band) => band.folders.map((folder) => folder.key))
  assert.equal(seen.length, new Set(seen).size)
  assert.equal(seen.length, folders.length)
})

test('band totals add up to the shelf', () => {
  const folders = brandFolders([
    card({ id: 'a', brand: 'Zomato', category: 'Food', value: 300 }),
    card({ id: 'b', brand: 'Zomato', category: 'Food', value: 700 }),
    card({ id: 'c', brand: 'Myntra', category: 'Shopping', value: 1000 }),
  ])
  const bands = categoryBands(folders)
  assert.equal(bands.reduce((total, band) => total + band.balance, 0), 2000)
  assert.equal(bands.reduce((total, band) => total + band.cardCount, 0), 3)
  assert.equal(bands.reduce((total, band) => total + band.liveCards, 0), 3)
})

test('the band line reads folders and vouchers in plain words', () => {
  const folders = brandFolders([
    card({ id: 'a', brand: 'Zomato', category: 'Food' }),
    card({ id: 'b', brand: 'Swiggy', category: 'Food' }),
  ])
  const [food] = categoryBands(folders)
  assert.equal(bandLine(food), '2 folders · 2 vouchers')
})

test('an unknown category joins Other instead of disappearing', () => {
  const folders = brandFolders([
    { ...card({ id: 'a', brand: 'Some Shop' }), category: 'Pets' as GiftCard['category'] },
  ])
  const bands = categoryBands(folders)
  assert.equal(bands.length, 1)
  assert.equal(bands[0].key, 'Other')
  assert.equal(bands[0].folders[0].brand, 'Some Shop')
})

test('category menu counts never inherit the band on screen', () => {
  /* The reported bug: Travel open showed "Everything 2" and Shopping open
     showed "Everything 9", because Every row borrowed the visible list. */
  const folders = brandFolders([
    ...Array.from({ length: 9 }, (_, i) =>
      card({ id: `s${i}`, brand: i < 5 ? 'Myntra' : 'Flipkart', category: 'Shopping' })),
    ...Array.from({ length: 2 }, (_, i) =>
      card({ id: `t${i}`, brand: 'MakeMyTrip', category: 'Travel' })),
  ])
  const counts = bandCardCounts(folders, () => true)
  assert.equal(counts.all, 11)
  assert.equal(counts.byCategory.get('Shopping'), 9)
  assert.equal(counts.byCategory.get('Travel'), 2)
})

test('category counts respect the active search and status filters', () => {
  const folders = brandFolders([
    card({ id: 'a', brand: 'Zomato', category: 'Food' }),
    card({ id: 'b', brand: 'Swiggy', category: 'Food', status: 'used' }),
    card({ id: 'c', brand: 'MakeMyTrip', category: 'Travel' }),
  ])
  const live = (entry: GiftCard) => entry.status === 'active'
  const counts = bandCardCounts(folders, live)
  assert.equal(counts.all, 2)
  assert.equal(counts.byCategory.get('Food'), 1)
  assert.equal(counts.byCategory.get('Travel'), 1)

  const zonato = bandCardCounts(folders, (entry) => entry.brand === 'Zomato')
  assert.equal(zonato.all, 1)
  assert.equal(zonato.byCategory.get('Travel'), undefined)
})

test('category counts fold an unknown category into Other', () => {
  const folders = brandFolders([
    { ...card({ id: 'a', brand: 'Some Shop' }), category: 'Pets' as GiftCard['category'] },
    card({ id: 'b', brand: 'Zomato', category: 'Food' }),
  ])
  const counts = bandCardCounts(folders, () => true)
  assert.equal(counts.all, 2)
  assert.equal(counts.byCategory.get('Other'), 1)
  assert.equal(counts.byCategory.get('Food'), 1)
})
