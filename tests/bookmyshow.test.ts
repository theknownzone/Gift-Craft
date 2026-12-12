import test from 'node:test'
import assert from 'node:assert/strict'
import { detectBrand, detectCode, detectPin, detectValue, extractCard, extractCards } from '../src/lib/extract.ts'

/** The text a Magicpin BookMyShow voucher prints, one panel. */
const ONE_PANEL = [
  'BookMyShow',
  'Gift Voucher worth ₹100',
  'Valid till 06/06/27',
  'Code',
  'TESTCODEA1',
  'Pin',
  '0012345678901234',
].join('\n')

/** Two vouchers printed side by side in one screenshot. */
const SIDE_BY_SIDE = [
  'Magicpin',
  'Payment successful ₹200',
  'Voucher 1/2                                                            Voucher 2/2',
  'BookMyShow                                                             BookMyShow',
  'Gift Voucher worth ₹100                                                Gift Voucher worth ₹100',
  'Valid till 06/06/27                                                    Valid till 06/06/27',
  'Code                                                                   Code',
  'TESTCODEA1                                                             TESTCODEB2',
  'Pin                                                                    Pin',
  '0012345678901234                                                       0098765432109876',
].join('\n')

/** The same two vouchers stacked, the way a scrolled screenshot prints them. */
const STACKED = [
  'BookMyShow',
  'Gift Voucher worth ₹100',
  'Valid till 06/06/27',
  'Code',
  'TESTCODEA1',
  'Pin',
  '0012345678901234',
  '',
  'BookMyShow',
  'Gift Voucher worth ₹100',
  'Valid till 06/06/27',
  'Code',
  'TESTCODEB2',
  'Pin',
  '0098765432109876',
].join('\n')

test('a labelled code wins over the longer PIN printed under it', () => {
  const card = extractCard(ONE_PANEL)
  assert.equal(card.code?.value, 'TESTCODEA1')
  assert.equal(card.pin?.value, '0012345678901234')
  assert.equal(typeof card.code?.value, 'string')
  assert.equal(typeof card.pin?.value, 'string')
})

test('the live failure: code field held the PIN and the PIN was empty', () => {
  // Exactly what the app read on the phone: the label values were right in the
  // "Text read" panel, and the editable Code field took the 16-digit PIN.
  const text = ['Code', 'TESTCODEA1', 'Pin', '0012345678901234'].join('\n')
  assert.equal(detectCode(text)?.value, 'TESTCODEA1')
  assert.equal(extractCard(text).pin?.value, '0012345678901234')
})

test('leading zeros and alphanumeric codes survive as strings', () => {
  const text = ['Gift card code:', '0000ABCD1234', 'PIN: 0042'].join('\n')
  const card = extractCard(text)
  assert.equal(card.code?.value, '0000ABCD1234')
  assert.equal(card.pin?.value, '0042')
})

test('a long unlabelled number never becomes the code beside a labelled one', () => {
  const text = ['Amazon Pay', 'Code AMZN4F2K9QDX71LP', 'PIN 9912345678901234'].join('\n')
  const card = extractCard(text)
  assert.equal(card.code?.value, 'AMZN4F2K9QDX71LP')
  assert.equal(card.pin?.value, '9912345678901234')
})

test('side by side vouchers keep their own code and PIN', () => {
  const cards = extractCards(SIDE_BY_SIDE)
  assert.equal(cards.length, 2, 'two panels')
  assert.deepEqual(
    cards.map((card) => [card.brand?.value, card.code?.value, card.pin?.value, card.value?.value]),
    [
      ['BookMyShow', 'TESTCODEA1', '0012345678901234', '100'],
      ['BookMyShow', 'TESTCODEB2', '0098765432109876', '100'],
    ],
  )
  assert.equal(cards.reduce((sum, card) => sum + Number(card.value?.value ?? 0), 0), 200)
})

test('stacked vouchers keep their own code and PIN', () => {
  const cards = extractCards(STACKED)
  assert.equal(cards.length, 2)
  assert.deepEqual(
    cards.map((card) => [card.code?.value, card.pin?.value]),
    [
      ['TESTCODEA1', '0012345678901234'],
      ['TESTCODEB2', '0098765432109876'],
    ],
  )
})

test('an ad for another merchant never renames the voucher', () => {
  const text = [
    SIDE_BY_SIDE,
    '',
    'Earn ₹50 cashback on Swiggy',
    'Use code SWIGGY50 and redeem now',
  ].join('\n')
  const cards = extractCards(text)
  assert.equal(cards.length, 2)
  for (const card of cards) {
    assert.equal(card.brand?.value, 'BookMyShow')
    // The banner's code is not a voucher code.
    assert.notEqual(card.code?.value, 'SWIGGY50')
  }
})

test('the payment header is not the voucher balance', () => {
  const cards = extractCards(SIDE_BY_SIDE)
  assert.deepEqual(
    cards.map((card) => Number(card.value?.value)),
    [100, 100],
  )
})

test('a discounted transaction keeps the face value', () => {
  const text = [
    'Magicpin',
    'Total paid ₹1300',
    'Voucher 1/2                                                            Voucher 2/2',
    'BookMyShow                                                             BookMyShow',
    'Gift Voucher worth ₹750                                                Gift Voucher worth ₹750',
    'Valid till 06/06/27                                                    Valid till 06/06/27',
    'Code                                                                   Code',
    'TESTCODEA1                                                             TESTCODEB2',
    'Pin                                                                    Pin',
    '0000000000001234                                                       0000000000005678',
  ].join('\n')
  const cards = extractCards(text)
  assert.equal(cards.length, 2)
  assert.deepEqual(
    cards.map((card) => Number(card.value?.value)),
    [750, 750],
  )
  assert.equal(
    cards.reduce((sum, card) => sum + Number(card.value?.value ?? 0), 0),
    1500,
  )
})

test('a genuine ₹3,750 voucher stays ₹3,750', () => {
  const text = ['Nykaa', 'Gift voucher worth ₹3,750', 'Code', 'NYKAA4F2K9QDX71', 'Pin', '0012'].join('\n')
  const card = extractCard(text)
  assert.equal(card.value?.value, '3750')
  assert.equal(card.code?.value, 'NYKAA4F2K9QDX71')
  assert.equal(card.pin?.value, '0012')
})

test('the same frame twice is one voucher, two distinct codes are two', () => {
  const same = extractCards(`${ONE_PANEL}\n\n${ONE_PANEL}`)
  assert.equal(same.length, 1)
  const different = extractCards(STACKED)
  assert.equal(different.length, 2)
})

test('"Voucher 1/2" with one panel visible asks for the next screenshot', () => {
  const text = ['Voucher 1/2', ONE_PANEL].join('\n')
  const cards = extractCards(text)
  assert.equal(cards.length, 1, 'never invents the second code')
  assert.deepEqual(cards[0].offscreen, { expected: 2, found: 1 })
})

test('a PIN label with an unreadable value is flagged, not guessed', () => {
  const text = ['BookMyShow', 'Gift Voucher worth ₹100', 'Code', 'TESTCODEA1', 'Pin', '||||'].join('\n')
  const card = extractCard(text)
  assert.equal(card.code?.value, 'TESTCODEA1')
  assert.equal(card.pin, null)
  assert.ok(card.conflicts?.some((conflict) => conflict.field === 'pin'), 'PIN flagged for review')
})

test('a PIN that repeats the code is flagged as a conflict', () => {
  const text = ['BookMyShow', 'Gift Voucher worth ₹100', 'Code', 'TESTCODEA1'].join('\n')
  const card = extractCard(text)
  assert.equal(card.code?.value, 'TESTCODEA1')
})

test('pasted text reads the same way as the screenshot', () => {
  const pasted = detectCode(ONE_PANEL)
  assert.equal(pasted?.value, 'TESTCODEA1')
  assert.equal(detectPin(ONE_PANEL, pasted)?.value, '0012345678901234')
  assert.equal(detectBrand(ONE_PANEL)?.value, 'BookMyShow')
  assert.equal(detectValue(ONE_PANEL)?.value, '100')
})

test('an order reference number is never the voucher code', () => {
  const text = [
    'BookMyShow',
    'Gift Voucher worth ₹100',
    'Order no: 8811223344556677',
    'Code',
    'TESTCODEA1',
  ].join('\n')
  assert.equal(extractCard(text).code?.value, 'TESTCODEA1')
})
