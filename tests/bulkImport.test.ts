import test from 'node:test'
import assert from 'node:assert/strict'
import { cardsFromRows, importTotal, parseAnyDate, parseAmount, parseBulkText, rowToCard } from '../src/lib/bulkImport.ts'

test('reads the labelled block format, keys case-insensitive', () => {
  const text = `BRAND: Amazon
CODE: ABCD 1234 EFGH
PIN: 4821
VALUE: ₹1,000
EXPIRY: 12 Dec 2027
NOTES: birthday gift

brand: Swiggy
code: 6000-1704-1938
pin: 990011
balance: Rs 500
expiry: 2026-12-31`

  const { rows, format } = parseBulkText(text)
  assert.equal(format, 'keys')
  assert.equal(rows.length, 2)

  assert.equal(rows[0].brand, 'Amazon')
  assert.equal(rows[0].code, 'ABCD1234EFGH')
  assert.equal(rows[0].pin, '4821')
  assert.equal(rows[0].value, 1000)
  assert.equal(rows[0].balance, 1000)
  assert.equal(rows[0].expiry, '2027-12-12')
  assert.equal(rows[0].notes, 'birthday gift')

  assert.equal(rows[1].brand, 'Swiggy')
  assert.equal(rows[1].code, '600017041938')
  assert.equal(rows[1].pin, '990011')
  assert.equal(rows[1].balance, 500)
  assert.equal(rows[1].expiry, '2026-12-31')
})

test('a value ending in ? is kept but flagged for review', () => {
  const { rows } = parseBulkText('BRAND: Nykaa\nCODE: NYKA1234X\nVALUE: 750?\nEXPIRY: Jan 2027?')
  assert.equal(rows.length, 1)
  assert.equal(rows[0].value, 750)
  assert.deepEqual(rows[0].review.sort(), ['expiry', 'value'])
  assert.equal(rows[0].expiry, '2027-01-01')
})

test('messy pasted prose still yields a card', () => {
  const text = `Hey, here is the voucher I could not use.
Amazon Pay gift card worth ₹1,500, valid till 12/12/26.
Card number 7FGH 1234 JKLM 8890 and PIN 4321.
Please use it soon.`
  const { rows } = parseBulkText(text)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].brand, 'Amazon')
  assert.equal(rows[0].code, '7FGH1234JKLM8890')
  assert.equal(rows[0].pin, '4321')
  assert.equal(rows[0].value, 1500)
  assert.equal(rows[0].expiry, '2026-12-12')
})

test('duplicate codes are flagged against the vault and inside the batch', () => {
  const text = `BRAND: Myntra
CODE: 6001220256898445

BRAND: Myntra
CODE: 6001220256898445

BRAND: Ajio
CODE: AJIO99001122`
  const { rows } = parseBulkText(text, ['6001220256898445'])
  assert.equal(rows.length, 3)
  assert.equal(rows[0].duplicate, true)
  assert.equal(rows[1].duplicate, true)
  assert.equal(rows[2].duplicate, false)
})

test('json arrays and card objects import too', () => {
  const array = JSON.stringify([{ brand: 'Flipkart', code: 'FK 1111 2222', value: '₹250', expiry: '12/12/26' }])
  const fromArray = parseBulkText(array)
  assert.equal(fromArray.format, 'json')
  assert.equal(fromArray.rows[0].brand, 'Flipkart')
  assert.equal(fromArray.rows[0].value, 250)

  const wrapped = JSON.stringify({ cards: [{ name: 'Croma', code: 'CROMA1234', balance: 3000, expiry: '2027-03-01' }] })
  const fromObject = parseBulkText(wrapped)
  assert.equal(fromObject.rows[0].brand, 'Croma')
  assert.equal(fromObject.rows[0].balance, 3000)
})

test('type and category words map to the app vocabularies', () => {
  const { rows } = parseBulkText('BRAND: Domino\nTYPE: coupon\nCATEGORY: food\nCODE: DOM12345678')
  assert.equal(rows[0].type, 'coupon')
  assert.equal(rows[0].category, 'Food')
})

test('category falls back to the brand when the text gives none', () => {
  const { rows } = parseBulkText('BRAND: BookMyShow\nCODE: BMS1234567890')
  assert.equal(rows[0].category, 'Entertainment')
})

test('amounts and dates read every shape people paste', () => {
  assert.equal(parseAmount('₹1,000'), 1000)
  assert.equal(parseAmount('Rs. 4,500'), 4500)
  assert.equal(parseAmount('INR 250 only'), 250)
  assert.equal(parseAmount('1.500,50'), 1500.5)
  assert.equal(parseAnyDate('12 Dec 2026'), '2026-12-12')
  assert.equal(parseAnyDate('12/12/26'), '2026-12-12')
  assert.equal(parseAnyDate('2026-12-12'), '2026-12-12')
  assert.equal(parseAnyDate('valid till 12 December 2027'), '2027-12-12')
  assert.equal(parseAnyDate('expires Dec 31, 2026'), '2026-12-31')
  assert.equal(parseAnyDate('someday'), '')
})

test('rows become vault cards with balance and original value', () => {
  const { rows } = parseBulkText(`BRAND: Starbucks
CODE: STAR 1111 2222
VALUE: 1000
BALANCE: 400
EXPIRY: 12/12/26

BRAND: Tata CLiQ
CODE: TATA99998888
VALUE: 500
EXPIRY: 01/02/27`)
  const cards = cardsFromRows(rows)
  assert.equal(cards.length, 2)
  assert.equal(cards[0].originalValue, 100_000)
  assert.equal(cards[0].value, 40_000)
  assert.equal(cards[0].status, 'active')
  assert.equal(cards[1].value, 50_000)
  assert.equal(cards[1].originalValue, 50_000)
  assert.equal(importTotal(rows), 900)
})

test('an empty balance closes the card as used', () => {
  const card = rowToCard({
    id: 'x',
    brand: 'Blinkit',
    store: '',
    type: 'giftcard',
    category: 'Food',
    code: 'BLK12345678',
    pin: '',
    value: 0,
    balance: 0,
    expiry: '2027-01-01',
    notes: '',
    review: [],
    source: 'keys',
    duplicate: false,
  })
  assert.equal(card.status, 'used')
})

test('text with no card at all reports nothing rather than junk', () => {
  const { rows, skipped } = parseBulkText('Hello!\n\nThanks for the help.')
  assert.equal(rows.length, 0)
  assert.equal(skipped, 2)
  assert.equal(parseBulkText('   ').format, 'empty')
})

test('a csv table with named headers imports without the mapping screen', () => {
  const text = `brand,code,pin,balance,expiry,category
Croma,CROMA12345678,4321,3000,2027-03-01,Shopping
Lenskart,LENS55556666,7788,1200,2027-04-02,Beauty`
  const { rows } = parseBulkText(text)
  assert.equal(rows.length, 2)
  assert.equal(rows[0].brand, 'Croma')
  assert.equal(rows[0].balance, 3000)
  assert.equal(rows[1].category, 'Beauty')
})
