import test from 'node:test'
import assert from 'node:assert/strict'
import { detectExpiry, extractCards, paidTotal } from '../src/lib/extract.ts'

/**
 * Amazon prints two gift cards on one page under a single "paid successfully"
 * header. The header's own line was once read as a voucher balance, and a panel
 * whose figure sat above its code was left blank and could be saved as ₹0.
 */
const amazon = (header: string, first: string, second: string) => [
  header,
  'Amazon',
  'Gift Card',
  first,
  'Code',
  'AMZN1111AAAA',
  'PIN',
  '123456789012345',
  'Amazon',
  'Gift Card',
  second,
  'Code',
  'AMZN2222BBBB',
  'PIN',
  '210987654321098',
].join('\n')

const values = (text: string) => extractCards(text).map((card) => card.value?.value)

test('two ₹3,750 Amazon vouchers read as two balances, not the order total', () => {
  const text = amazon('₹7,500 paid successfully', '₹3,750', '₹3,750')
  const cards = extractCards(text)
  assert.equal(cards.length, 2)
  assert.deepEqual(values(text), ['3750', '3750'])
  assert.equal(cards.reduce((sum, card) => sum + Number(card.value?.value ?? 0), 0), 7500)
  assert.equal(cards[0].brand?.value, 'Amazon')
  assert.equal(cards[1].brand?.value, 'Amazon')
  assert.equal(cards[0].code?.value, 'AMZN1111AAAA')
  assert.equal(cards[1].code?.value, 'AMZN2222BBBB')
})

test('a paid header split over two lines still carries the order total', () => {
  const text = amazon('₹7,500\npaid successfully', '₹3,750', '₹3,750')
  assert.equal(paidTotal(text), 7500)
  assert.deepEqual(values(text), ['3750', '3750'])
})

test('comma separated amounts keep their face value', () => {
  assert.deepEqual(values(amazon('₹7,500 paid successfully', '₹3,750.00', '₹ 3750')), ['3750', '3750'])
})

test('unequal stacked vouchers keep their own figure, never their neighbour’s', () => {
  const text = [
    '₹4,500 paid successfully',
    'Amazon',
    'Gift Card',
    '₹3,750',
    'Code',
    'AMZN1111AAAA',
    'PIN',
    '123456789012345',
    'Nykaa',
    'Gift Card',
    '₹750.00',
    'Code',
    'NYKA2222BBBB',
    'PIN',
    '210987654321098',
  ].join('\n')
  const cards = extractCards(text)
  assert.deepEqual(
    cards.map((card) => [card.code?.value, card.value?.value]),
    [
      ['AMZN1111AAAA', '3750'],
      ['NYKA2222BBBB', '750'],
    ],
  )
})

test('a panel with no readable amount stays empty and is flagged, never ₹0', () => {
  const text = [
    '₹7,500 paid successfully',
    'Amazon',
    'Gift Card',
    'Code',
    'AMZN1111AAAA',
    'PIN',
    '123456789012345',
    'Amazon',
    'Gift Card',
    '₹3,750',
    'Code',
    'AMZN2222BBBB',
    'PIN',
    '210987654321098',
  ].join('\n')
  const cards = extractCards(text)
  assert.equal(cards.length, 2)
  assert.equal(cards[0].value?.value, '3750')
  assert.equal(cards[0].value?.suspect, true, 'an amount taken from the order total needs review')
  assert.equal(cards[1].value?.value, '3750')

  const unknown = extractCards(text.replace('₹7,500 paid successfully\n', ''))
  assert.equal(unknown[0].value, null, 'no figure at all must stay empty')
  assert.notEqual(unknown[0].value?.value, '0')
})

test('a code printed under its label raises no unreadable-code warning', () => {
  const text = [
    'BookMyShow',
    'Gift Voucher worth ₹750',
    'Code',
    'BMS7K4L9Q',
    'PIN',
    '0000000000001234',
  ].join('\n')
  const card = extractCards(text)[0]
  assert.equal(card.code?.value, 'BMS7K4L9Q')
  assert.equal(card.pin?.value, '0000000000001234')
  assert.deepEqual(card.conflicts ?? [], [])
})

test('a legitimate 15-digit PIN survives as a string', () => {
  const card = extractCards(amazon('₹7,500 paid successfully', '₹3,750', '₹3,750'))[0]
  assert.equal(card.pin?.value, '123456789012345')
  assert.equal(typeof card.pin?.value, 'string')
})

test('the payment date under the panels never becomes a voucher expiry', () => {
  const text = [
    'Your Orders',
    'Amazon',
    'Balance ₹3,750',
    'Code AMZN4K7Q92LD8XPT',
    'PIN 0042',
    'Expires 12 Mar 2027',
    'Amazon',
    'Balance ₹3,750',
    'Code AMZN8W2M61CJ5RQN',
    'PIN 0118',
    'Expires 12 Mar 2027',
    '₹7,500 paid successfully',
    'Paid with UPI • 11 Dec 2026',
  ].join('\n')
  const cards = extractCards(text)
  assert.equal(cards.length, 2)
  for (const card of cards) {
    assert.notEqual(card.expiry?.value, '2026-12-11')
    assert.equal(card.value?.value, '3750')
  }
})

test('detectExpiry ignores the order date and keeps the printed validity', () => {
  const expiry = detectExpiry('Gift card\nPaid with UPI • 11 Dec 2026\nExpires 12 Mar 2027')
  assert.equal(expiry?.value, '2027-03-12')
})
