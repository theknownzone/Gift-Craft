import test from 'node:test'
import assert from 'node:assert/strict'
import { brandFolders, folderClock, folderLine, sortFolders, topBrands } from '../src/lib/folders.ts'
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

test('each brand gets its own folder, case and spacing folded together', () => {
  const folders = brandFolders([
    card({ id: 'a', brand: 'Swiggy' }),
    card({ id: 'b', brand: ' swiggy ' }),
    card({ id: 'c', brand: 'Zomato' }),
  ])
  assert.equal(folders.length, 2)
  const swiggy = folders.find((folder) => folder.key === 'swiggy')
  assert.equal(swiggy?.count, 2)
  assert.equal(swiggy?.cards.length, 2)
})

test('a folder is worth its live balance only', () => {
  const [folder] = brandFolders([
    card({ id: 'a', value: 1000 }),
    card({ id: 'b', value: 500, status: 'used' }),
  ])
  assert.equal(folder.balance, 1000)
  assert.equal(folder.liveCards, 1)
  assert.equal(folderLine(folder), '2 vouchers · 1 usable')
})

test('the clock reads the soonest live card, and says when everything lapsed', () => {
  const [soon] = brandFolders([
    card({ id: 'a', expiry: inDays(12) }),
    card({ id: 'b', expiry: inDays(2) }),
    card({ id: 'c', expiry: inDays(-4), status: 'used' }),
  ])
  assert.equal(soon.soonest, 2)
  assert.equal(folderClock(soon), '2 days left')

  const [lapsed] = brandFolders([
    card({ id: 'x', expiry: inDays(-3) }),
    card({ id: 'y', expiry: inDays(-1) }),
  ])
  assert.equal(lapsed.expired, 2)
  assert.equal(folderClock(lapsed), '2 vouchers have lapsed')

  const [today] = brandFolders([card({ id: 't', expiry: inDays(0) })])
  assert.equal(folderClock(today), 'Last day today')

  const [undated] = brandFolders([card({ id: 'u', expiry: '' })])
  assert.equal(folderClock(undated), 'No expiry saved')
})

test('folders are ordered by what they are worth, then by count and name', () => {
  const folders = sortFolders(
    brandFolders([
      card({ id: 'a', brand: 'Amazon', value: 200 }),
      card({ id: 'b', brand: 'Zomato', value: 900 }),
      card({ id: 'c', brand: 'Swiggy', value: 900 }),
      card({ id: 'd', brand: 'Swiggy', value: 0, status: 'used' }),
    ]),
    'balance',
  )
  assert.deepEqual(
    folders.map((folder) => folder.brand),
    ['Swiggy', 'Zomato', 'Amazon'],
  )
})

test('default order puts usable folders first by nearest expiry, lapsed last', () => {
  const folders = sortFolders(
    brandFolders([
      // Croma is worth the most, but its voucher runs for months.
      card({ id: 'a', brand: 'Croma', value: 5000, expiry: inDays(179) }),
      card({ id: 'z', brand: 'Zomato', value: 300, expiry: inDays(2) }),
      card({ id: 'x', brand: 'Flipkart', expiry: inDays(-3) }),
    ]),
    'expiry',
  )
  assert.deepEqual(
    folders.map((folder) => folder.brand),
    ['Zomato', 'Croma', 'Flipkart'],
  )
})

test('a lapsed-only folder reads as lapsed, never as usable', () => {
  const [folder] = brandFolders([card({ id: 'f', brand: 'Flipkart', expiry: inDays(-3) })])
  assert.equal(folderLine(folder), '1 voucher · all used or lapsed')
  assert.equal(folderClock(folder), '1 voucher has lapsed')
})

test('used-only brands are folders too, but never on the podium', () => {
  const folders = brandFolders([
    card({ id: 'a', brand: 'Nykaa', status: 'used' }),
    card({ id: 'b', brand: 'Swiggy', value: 300 }),
  ])
  assert.equal(folders.length, 2)
  assert.deepEqual(
    topBrands(folders).map((folder) => folder.brand),
    ['Swiggy'],
  )
  const nykaa = folders.find((folder) => folder.brand === 'Nykaa')
  assert.ok(nykaa)
  assert.equal(folderLine(nykaa), '1 voucher · all used or lapsed')
  assert.equal(folderClock(nykaa), 'Nothing to spend')
})

test('top brands returns at most three, biggest balance first', () => {
  const folders = brandFolders([
    card({ id: 'a', brand: 'A', value: 10 }),
    card({ id: 'b', brand: 'B', value: 30 }),
    card({ id: 'c', brand: 'C', value: 20 }),
    card({ id: 'd', brand: 'D', value: 40 }),
  ])
  assert.deepEqual(
    topBrands(folders).map((folder) => folder.brand),
    ['D', 'B', 'C'],
  )
  assert.equal(topBrands(folders, 2).length, 2)
})
