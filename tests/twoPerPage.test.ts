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

/**
 * Pasted Magicpin-style text prints each field on its own line and repeats the
 * merchant, so a cut at the "Code" word used to hand the second voucher's
 * expiry to the first and turn a "Use code …" advert into a third voucher.
 */
const panel = (code: string, pin: string, worth = '750') =>
  `BookMyShow
Gift Voucher worth Rs. ${worth}
Expires on 06/06/27
Code
${code}
Pin
${pin}`

test('separate-line codes and PINs under a payment header give exactly two ₹750 vouchers', () => {
  const text = `Payment of ₹1500 has been successfully processed
Transaction ID: TXN9821SUCCESSFULLY

${panel('TESTAA1234', '001234567890123')}

${panel('TESTBB5678', '009876543210987')}
`
  const cards = extractCards(text)
  assert.equal(cards.length, 2, 'a payment header is not a voucher')
  assert.deepEqual(
    cards.map((card) => card.code?.value),
    ['TESTAA1234', 'TESTBB5678'],
  )
  assert.deepEqual(
    cards.map((card) => card.pin?.value),
    ['001234567890123', '009876543210987'],
    'PINs keep their leading zeros and their own panel',
  )
  assert.deepEqual(
    cards.map((card) => card.value?.value),
    ['750', '750'],
  )
  assert.equal(cards.reduce((sum, card) => sum + Number(card.value?.value), 0), 1500)
  assert.deepEqual(
    cards.map((card) => card.expiry?.value),
    ['2027-06-06', '2027-06-06'],
    'the second voucher keeps the expiry printed above its own code',
  )
  for (const card of cards) {
    assert.equal(Boolean(card.conflicts?.some((conflict) => conflict.field === 'pin')), false)
  }
})

test('a "Use code" promotion never becomes a voucher', () => {
  const text = `${panel('TESTAA1234', '001234567890123')}

${panel('TESTBB5678', '009876543210987')}

Use code SUCCESSFULLY20 to get 20% cashback on your next order`
  const cards = extractCards(text)
  assert.equal(cards.length, 2)
  assert.equal(
    cards.some((card) => /success/i.test(card.code?.value ?? '')),
    false,
    'the advert word is not a code',
  )
  assert.deepEqual(
    cards.map((card) => card.value?.value),
    ['750', '750'],
  )
})

test('two ₹3,750 vouchers stay ₹3,750 each and ₹7,500 in total', () => {
  const text = `${panel('BMSAA3750', '001111111111111', '3750')}

${panel('BMSBB3750', '002222222222222', '3750')}
`
  const cards = extractCards(text)
  assert.equal(cards.length, 2)
  assert.deepEqual(
    cards.map((card) => card.value?.value),
    ['3750', '3750'],
  )
  assert.equal(cards.reduce((sum, card) => sum + Number(card.value?.value), 0), 7500)
})

test('a visible "Pin" label with no number is flagged for review, not saved as Ready', () => {
  const card = extractCards(`BookMyShow
Gift Voucher worth Rs. 750
Expires on 06/06/27
Code
TESTAA1234
Pin
`)[0]
  assert.equal(card.pin, null)
  assert.ok(
    card.conflicts?.some((conflict) => conflict.field === 'pin'),
    'the unresolved explicit PIN is reported',
  )
})
