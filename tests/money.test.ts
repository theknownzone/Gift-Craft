import test from 'node:test'
import assert from 'node:assert/strict'
import { PAISE, fromPaise, isPositiveAmount, limitDecimals, parseAmount, shareText, toPaise } from '../src/lib/money.ts'
import { logSpend, undoSpend } from '../src/lib/spend.ts'
import { money } from '../src/lib/cards.ts'
import type { GiftCard } from '../src/types.ts'

function card(overrides: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'c1',
    brand: 'Zomato',
    code: '0042-ZOM',
    pin: '0042',
    value: 12_500,
    originalValue: 12_500,
    expiry: '2027-03-31',
    category: 'Food',
    note: '',
    image: null,
    status: 'active',
    addedAt: '2026-12-01T00:00:00.000Z',
    spends: [],
    moneyUnit: 'paise',
    ...overrides,
  }
}

test('an amount typed with paise keeps its paise', () => {
  assert.equal(parseAmount('25.50'), 2550)
  assert.equal(parseAmount('25.5'), 2550)
  assert.equal(parseAmount('₹1,250.50'), 125_050)
  assert.equal(parseAmount('125'), 12_500)
  assert.equal(parseAmount('0.05'), 5)
})

test('invalid amounts are refused instead of being reshaped', () => {
  assert.equal(parseAmount(''), null)
  assert.equal(parseAmount('.'), null)
  assert.equal(parseAmount('25.505'), null)
  assert.equal(parseAmount('-25'), null)
  assert.equal(parseAmount('12abc'), null)
  assert.equal(isPositiveAmount('0'), false)
  assert.equal(isPositiveAmount('-1'), false)
  assert.equal(isPositiveAmount('0.01'), true)
})

test('typing keeps two decimals and drops the rest', () => {
  assert.equal(limitDecimals('25.5'), '25.5')
  assert.equal(limitDecimals('25.505'), '25.50')
  assert.equal(limitDecimals('2.5.5'), '2.55')
  assert.equal(limitDecimals('₹ 1 2'), '12')
})

test('₹125 minus ₹25.50 leaves ₹99.50 and exactly 20.4% used', () => {
  const spent = parseAmount('25.50')
  assert.equal(spent, 2550)
  const next = logSpend(card(), spent ?? 0)
  assert.equal(next.value, 9950)
  assert.equal(next.spends?.[0].amount, 2550)
  assert.equal(money(next.value), '₹99.50')
  assert.equal(money(2550), '₹25.50')
  assert.equal(money(12_500), '₹125')
  assert.equal(shareText(2550, 12_500), '20.4%')
})

test('a spend never goes below zero and a double tap is two real spends', () => {
  const once = logSpend(card({ value: 5000, originalValue: 5000 }), 3000)
  assert.equal(once.value, 2000)
  const over = logSpend(once, 9000)
  assert.equal(over.value, 0)
  assert.equal(over.status, 'used')
  assert.equal(over.spends?.[0].amount, 2000)
  const twice = logSpend(logSpend(card({ value: 5000 }), 1000), 1000)
  assert.equal(twice.value, 3000)
  assert.equal(twice.spends?.length, 2)
})

test('undo puts the exact paise back and reopens a closed card', () => {
  const spent = logSpend(card({ value: 3000, originalValue: 3000 }), 3000)
  assert.equal(spent.status, 'used')
  const back = undoSpend(spent, spent.spends?.[0].id ?? '')
  assert.equal(back.value, 3000)
  assert.equal(back.status, 'active')
  assert.equal(back.spends?.length, 0)
})

test('zero and negative spends change nothing', () => {
  const untouched = card()
  assert.equal(logSpend(untouched, 0), untouched)
  assert.equal(logSpend(untouched, -500), untouched)
})

test('paise survive a save and reload through integer arithmetic', () => {
  const typed = parseAmount('25.50') ?? 0
  assert.equal(typed, toPaise(25.5))
  assert.equal(fromPaise(typed), 25.5)
  assert.equal(Math.abs(typed - 25.5 * PAISE) < 0.0000001, true)
})
