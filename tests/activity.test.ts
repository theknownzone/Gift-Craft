import test from 'node:test'
import assert from 'node:assert/strict'
import { recentActivity } from '../src/lib/activity.ts'
import type { GiftCard } from '../src/types.ts'

const DAY = 86_400_000
const isoIn = (days: number) => {
  const at = new Date(Date.now() + days * DAY)
  const month = `${at.getMonth() + 1}`.padStart(2, '0')
  const day = `${at.getDate()}`.padStart(2, '0')
  return `${at.getFullYear()}-${month}-${day}`
}

function card(overrides: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'c1',
    brand: 'Amazon',
    code: 'CODE1',
    pin: '',
    value: 500,
    originalValue: 500,
    expiry: isoIn(30),
    category: 'Shopping',
    note: '',
    image: null,
    status: 'active',
    addedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

test('money logged off a card shows as a spend line', () => {
  const withSpend = card({
    spends: [{ id: 's1', amount: 25_000, at: '2026-12-08T10:00:00.000Z', note: '' }],
  })
  const [first] = recentActivity([withSpend])
  assert.equal(first.kind, 'spend')
  assert.equal(first.title, '₹250 spent on Amazon')
})

test('the newest event comes first and the limit is respected', () => {
  const older = card({ id: 'a', brand: 'Old', addedAt: '2026-01-01T00:00:00.000Z' })
  const newer = card({ id: 'b', brand: 'New', addedAt: '2026-12-01T00:00:00.000Z' })
  const rows = recentActivity([older, newer], 1)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].title, 'New added')
})

test('cards running out sit above plain additions, soonest first', () => {
  const rows = recentActivity(
    [
      card({ id: 'added', brand: 'Recent', addedAt: new Date().toISOString() }),
      card({ id: 'later', brand: 'Later', expiry: isoIn(9) }),
      card({ id: 'sooner', brand: 'Sooner', expiry: isoIn(2) }),
    ],
    3,
  )
  assert.deepEqual(
    rows.map((row) => row.title),
    ['Sooner expires in 2 days', 'Later expires in 9 days', 'Recent added'],
  )
})

test('cards expiring within a fortnight appear, with a readable day count', () => {
  const rows = recentActivity([card({ brand: 'Zomato', expiry: isoIn(3) })], 6)
  const expiring = rows.find((row) => row.kind === 'expiring')
  assert.ok(expiring)
  assert.equal(expiring.title, 'Zomato expires in 3 days')
})

test('a card expiring today says so', () => {
  const rows = recentActivity([card({ expiry: isoIn(0), brand: 'Blinkit' })], 6)
  assert.equal(rows.find((row) => row.kind === 'expiring')?.title, 'Blinkit expires today')
})

test('used, expired and far-off cards raise no expiry line', () => {
  const rows = recentActivity(
    [
      card({ id: 'used', status: 'used', expiry: isoIn(1) }),
      card({ id: 'expired', expiry: isoIn(-2) }),
      card({ id: 'far', expiry: isoIn(60) }),
    ],
    10,
  )
  assert.equal(rows.filter((row) => row.kind === 'expiring').length, 0)
})

test('an empty vault has no activity', () => {
  assert.deepEqual(recentActivity([]), [])
})
