import test from 'node:test'
import assert from 'node:assert/strict'
import { detectValue, extractCards, paidTotal } from '../src/lib/extract.ts'
import type { TextLine } from '../src/lib/extract.ts'
import { draftToCard, readDate, readMoney } from '../src/lib/voucherImport.ts'

/**
 * Three order pages reproduced the same fault in the field: the amount that was
 * *paid* for the order was read as the first voucher's balance, and the second
 * panel was left blank or short. The fixtures below use the real layouts —
 * a full-width payment header above two voucher panels — with synthetic codes.
 */
function twoUp(banner: string, brand: string, worth: string, gutter = 20): TextLine[] {
  const lines: TextLine[] = [
    { text: 'Magicpin', x0: 20, x1: 200, y0: 8, y1: 34 },
    { text: banner, x0: 20, x1: 760, y0: 40, y1: 70 },
  ]
  const width = 370
  for (let column = 0; column < 2; column += 1) {
    const x0 = 30 + column * width
    const x1 = x0 + width - gutter
    const rows = [
      brand,
      `Gift Voucher worth ${worth}`,
      'Valid till 31 Dec 2027',
      'Code',
      `ZMTO${column}0${column}1${column}2${column}3${column}4`,
      'Pin',
      `001234567890123${column}`,
    ]
    rows.forEach((text, row) => lines.push({ text, x0, x1, y0: 80 + row * 40, y1: 108 + row * 40 }))
  }
  return lines
}

const textOf = (lines: TextLine[]) => lines.map((line) => line.text).join('\n')

test('two ₹750 Zomato vouchers under a ₹1500 payment both read 750', () => {
  const lines = twoUp('₹1500 paid successfully', 'Zomato', '₹750')
  const cards = extractCards(textOf(lines), 0.9, lines)
  assert.equal(cards.length, 2)
  assert.deepEqual(
    cards.map((card) => card.value?.value),
    ['750', '750'],
  )
  assert.deepEqual(
    cards.map((card) => card.code?.value),
    ['ZMTO0001020304', 'ZMTO1011121314'],
  )
})

test('two ₹100 BookMyShow vouchers under a ₹200 payment both read 100', () => {
  const lines = twoUp('₹200 paid successfully', 'BookMyShow', '₹100')
  const cards = extractCards(textOf(lines), 0.9, lines)
  assert.equal(cards.length, 2)
  assert.deepEqual(
    cards.map((card) => card.value?.value),
    ['100', '100'],
  )
})

test('two ₹3750 Amazon vouchers under a ₹7500 payment both read 3750', () => {
  const lines = twoUp('₹7,500 paid successfully', 'Amazon', '₹3,750')
  const cards = extractCards(textOf(lines), 0.9, lines)
  assert.equal(cards.length, 2)
  assert.deepEqual(
    cards.map((card) => card.value?.value),
    ['3750', '3750'],
  )
})

test('a panel whose amount was cut off is filled from the order total, and flagged', () => {
  const lines = twoUp('₹7,500 paid successfully', 'Amazon', '₹3,750').filter(
    (line) => !(line.x0 === 30 && line.text.includes('3,750')),
  )
  const cards = extractCards(textOf(lines), 0.9, lines)
  assert.equal(cards.length, 2)
  assert.equal(paidTotal(textOf(lines)), 7500)
  assert.equal(cards[0].value?.value, '3750')
  assert.equal(cards[0].value?.suspect, true, 'the derived figure is flagged, never silent')
  assert.equal(cards[0].value?.confidence, 0.5)
})

test('two vouchers stacked one above the other split into two cards', () => {
  const lines: TextLine[] = []
  for (let panel = 0; panel < 2; panel += 1) {
    const top = 40 + panel * 400
    const rows = [
      `Voucher ${panel + 1} of 2`,
      'Nykaa',
      'Gift Voucher worth ₹500',
      'Valid till 31 Dec 2027',
      'Code',
      `NYKA${panel}000${panel}`,
      'Pin',
      `009876543210123${panel}`,
    ]
    rows.forEach((text, row) =>
      lines.push({ text, x0: 40, x1: 700, y0: top + row * 40, y1: top + 28 + row * 40 }),
    )
  }
  const cards = extractCards(textOf(lines), 0.9, lines)
  assert.equal(cards.length, 2)
  assert.deepEqual(
    cards.map((card) => card.value?.value),
    ['500', '500'],
  )
})

test('an order total is never a balance on its own', () => {
  assert.equal(detectValue('₹1500 paid successfully'), null)
  assert.equal(detectValue('Order total ₹200\nCashback ₹50'), null)
  assert.equal(detectValue('Gift Voucher worth ₹100\nSaved ₹50 with this order')?.value, '100')
})

test('a ₹750 voucher is stored as 75,000 paise, never 7,500,000', () => {
  const card = draftToCard(
    {
      brand: 'Zomato',
      code: 'ZMTO1234',
      pin: '0012',
      value: 750,
      balance: 750,
      expiry: '2027-12-31',
      noExpiry: false,
      category: 'Food',
      notes: '',
      itemType: 'giftcard',
      source: 'text',
      amountMissing: false,
    } as never,
    'batch-1',
  )
  assert.equal(card.value, 75_000)
  assert.equal(readMoney('₹1,234.50'), 1234.5)
})

test('06/06/27 is not reported as an ambiguous date', () => {
  const same = readDate('Expires on 06/06/27')
  assert.equal(same?.iso, '2027-06-06')
  assert.equal(same?.ambiguous, '')
  const real = readDate('Expires on 05/06/27')
  assert.ok(real?.ambiguous, 'two different readings still warn')
  const clear = readDate('Expires on 13/10/27')
  assert.equal(clear?.ambiguous, '')
})
