import test from 'node:test'
import assert from 'node:assert/strict'
import {
  brandColor,
  daysUntil,
  expiryLabel,
  groupCode,
  isoIn,
  loadCards,
  money,
  monogram,
  normalizeCard,
  normalizeCode,
  seedCards,
  STORAGE_KEY,
  urgencyOf,
} from '../src/lib/cards.ts'
import { brandPalette, paletteStyle } from '../src/lib/brandPalette.ts'
import type { GiftCard } from '../src/types.ts'

function card(overrides: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 't1',
    brand: 'Amazon',
    code: 'AMZN4F2K9QDX71LP',
    value: 2500,
    originalValue: 3000,
    expiry: isoIn(20),
    category: 'Shopping',
    note: '',
    image: null,
    status: 'active',
    addedAt: isoIn(-5),
    ...overrides,
  }
}

test('codes are normalised and grouped in fours', () => {
  assert.equal(normalizeCode('amzn-4f2k 9qdx_71lp'), 'AMZN4F2K9QDX71LP')
  assert.equal(groupCode('AMZN4F2K9QDX71LP'), 'AMZN 4F2K 9QDX 71LP')
  assert.equal(groupCode('abc'), 'ABC')
  assert.equal(groupCode(''), '')
})

test('money formats paise as Indian rupees, keeping paise when there are any', () => {
  assert.equal(money(1_625_000), '₹16,250')
  assert.equal(money(50_000), '₹500')
  assert.equal(money(9950), '₹99.50')
})

test('day offsets are relative to today and stable', () => {
  assert.equal(daysUntil(isoIn(0)), 0)
  assert.equal(daysUntil(isoIn(7)), 7)
  assert.equal(daysUntil(isoIn(-3)), -3)
})

test('urgency escalates as expiry approaches', () => {
  assert.equal(urgencyOf(card({ expiry: isoIn(30) })), 'watch')
  assert.equal(urgencyOf(card({ expiry: isoIn(7) })), 'soon')
  assert.equal(urgencyOf(card({ expiry: isoIn(-1) })), 'expired')
  assert.equal(urgencyOf(card({ status: 'used' })), 'used')
  assert.equal(urgencyOf(card({ expiry: isoIn(120) })), 'fine')
})

test('expiry labels describe the state', () => {
  assert.equal(expiryLabel(card({ expiry: isoIn(5) })), '5 days left')
  assert.equal(expiryLabel(card({ expiry: isoIn(1) })), '1 day left')
  assert.equal(expiryLabel(card({ expiry: isoIn(0) })), 'Expires today')
  assert.equal(expiryLabel(card({ status: 'used' })), 'Used')
  assert.match(expiryLabel(card({ expiry: isoIn(-2) })), /^Expired 2d ago$/)
})

test('brand colours are deterministic and case-insensitive', () => {
  assert.equal(brandColor('Amazon'), '#e68600')
  assert.equal(brandColor('amazon'), brandColor('Amazon'))
  assert.match(brandColor('Some Local Shop'), /^#[0-9A-F]{6}$/)
})

test('seed codes are stored normalised and redeemable', () => {
  const shelf = seedCards()
  // 12 since the demo vault gained the two Nykaa vouchers the Beauty folder
  // needs to show two distinguishable tickets.
  assert.equal(shelf.length, 12)
  for (const item of shelf) {
    assert.match(item.code, /^[A-Z0-9]+$/)
  }
  assert.equal(shelf.find((item) => item.brand === 'Amazon')?.code, 'AMZN4F2K9QDX71LP')
  assert.equal(shelf.find((item) => item.brand === 'Amazon')?.pin, '4100')
  assert.equal(shelf.find((item) => item.brand === 'Zomato')?.pin, '')
  assert.equal(groupCode('AMZN-4F2K-9QDX-71LP'), groupCode('AMZN4F2K9QDX71LP'))
})

test('monograms use initials, falling back to two letters', () => {
  assert.equal(monogram('BookMyShow'), 'BO')
  assert.equal(monogram('Croma'), 'CR')
  assert.equal(monogram('Big Bazaar'), 'BB')
})

test('a saved vault with one broken row still opens', () => {
  const store = new Map<string, string>()
  const fake = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  }
  ;(globalThis as unknown as { localStorage: typeof fake }).localStorage = fake

  store.set(
    STORAGE_KEY,
    JSON.stringify([
      { brand: 'Croma', code: 'crm a 9q4l', value: '500', expiry: '2027-06-06', category: 'Shopping' },
      { broken: true },
    ]),
  )

  const shelf = loadCards()
  assert.equal(shelf.length, 1)
  assert.equal(shelf[0].code, 'CRMA9Q4L')
  assert.equal(shelf[0].value, 50_000)
})

test('normalizing keeps a pin and defaults old cards to unpinned', () => {
  assert.equal(normalizeCard({ ...card(), pinned: true }).pinned, true)
  assert.equal(normalizeCard(card()).pinned, false)
})

test('a vault that is not a list is refused instead of blanking the app', () => {
  const store = new Map<string, string>()
  const fake = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  }
  ;(globalThis as unknown as { localStorage: typeof fake }).localStorage = fake
  store.set(STORAGE_KEY, '{"cards": "nope"}')

  assert.throws(() => loadCards(), /not a list/)
})

test('every merchant gets one deterministic two-corner light palette', () => {
  const named = [
    'MakeMyTrip',
    'Amazon',
    'Flipkart',
    'Zomato',
    'Swiggy',
    'Nykaa',
    'Myntra',
    'Croma',
    'BookMyShow',
    'Zepto',
    'Starbucks',
    'Blinkit',
  ]
  const signatures = named.map((brand) => {
    const pair = brandPalette(brand)
    assert.match(pair.a, /^(#[0-9a-f]{6}|hsl\()/i, `${brand} corner A must be a colour`)
    assert.match(pair.b, /^(#[0-9a-f]{6}|hsl\()/i, `${brand} corner B must be a colour`)
    assert.notEqual(pair.a, pair.b, `${brand} needs two different lights`)
    return `${pair.a}/${pair.b}`
  })
  assert.equal(new Set(signatures).size, named.length, 'no two merchants may share a pair')

  const sky = brandPalette('MakeMyTrip')
  assert.equal(sky.a, '#3aa4ec')
  assert.equal(sky.b, '#31d6e6')
})

test('an unknown merchant gets a stable palette of its own', () => {
  const first = brandPalette('Local Sweet Shop')
  assert.deepEqual(brandPalette('Local Sweet Shop'), first, 'same name, same lights')
  assert.notDeepEqual(brandPalette('Corner Chemist'), first, 'different names must differ')
  assert.deepEqual(brandPalette('  '), brandPalette(''), 'blank brands share the safe default')
  const styles = paletteStyle('Zepto') as Record<string, string>
  assert.equal(styles['--corner-a'], brandPalette('Zepto').a)
  assert.equal(styles['--corner-b'], brandPalette('Zepto').b)
})
