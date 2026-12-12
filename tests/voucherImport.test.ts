import test from 'node:test'
import assert from 'node:assert/strict'
import type { GiftCard } from '../src/types.ts'
import {
  classify,
  draftToCard,
  maskCode,
  parseVoucherText,
  readDate,
  readMoney,
  amountLooksUncertain,
  summarize,
} from '../src/lib/voucherImport.ts'

const block = (index: number, overrides: Record<string, string> = {}) => {
  const fields: Record<string, string> = {
    Brand: ['Zomato', 'Amazon', 'Myntra', 'Croma', 'Swiggy'][index % 5],
    'Voucher code': `VCHR-${String(1000 + index)}-${String(700 + index)}`,
    PIN: String(1000 + index).slice(-4),
    Amount: `₹${100 + index * 10}`,
    'Valid till': '31 Dec 2027',
    ...overrides,
  }
  return Object.entries(fields)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n')
}

const buildFifty = () => {
  const complete = Array.from({ length: 40 }, (_, index) => block(index))
  const repeats = Array.from({ length: 5 }, (_, index) => block(index))
  const ambiguous = [
    block(100, { 'Voucher code': '', PIN: '4455' }),
    block(101, { 'Valid till': '05/06/26' }),
    block(102, { Amount: '' }),
    block(103, { Brand: '' }),
    block(104, { 'Valid till': 'sometime in March' }),
  ]
  return [...complete, ...repeats, ...ambiguous].join('\n\n')
}

const savedFrom = (rows: ReturnType<typeof parseVoucherText>['rows']): GiftCard[] =>
  rows.map((row) => draftToCard(row, 'batch-1'))

test('50 entries read as 40 ready, 5 repeats and 5 for review', () => {
  const batch = parseVoucherText(buildFifty())
  assert.equal(batch.rows.length, 50)
  const counts = summarize(classify(batch.rows, []))
  assert.equal(counts.ready, 40)
  assert.equal(counts.duplicate, 5)
  assert.equal(counts.review, 5)
})

test('re-importing the same list adds nothing and overwrites no spend history', () => {
  const first = classify(parseVoucherText(buildFifty()).rows, [])
  const saved = savedFrom(first.filter((row) => row.status === 'ready'))
  assert.equal(saved.length, 40)
  const counts = summarize(classify(parseVoucherText(buildFifty()).rows, saved))
  assert.equal(counts.ready, 0)
  assert.equal(counts.duplicate, 45)
  assert.equal(counts.review, 5)
})

test('leading zeroes, hyphens and printed case are kept', () => {
  const [row] = parseVoucherText(
    'Brand: MakeMyTrip\nCode: 0012-abcd-99\nPIN: 0457\nAmount: ₹750\nExpiry: 12 Dec 2027',
  ).rows
  assert.equal(row.code, '0012-abcd-99')
  assert.equal(row.pin, '0457')
  assert.equal(row.codeNormalized, '0012ABCD99')
  assert.equal(row.value, 750)
  const card = draftToCard(row, 'b')
  assert.equal(card.code, '0012-abcd-99')
  assert.equal(card.pin, '0457')
  assert.equal(card.codeRaw, '0012-abcd-99')
})

test('an order id beside a voucher code is never used as the code', () => {
  const [row] = parseVoucherText('Brand: Amazon\nOrder ID: 403-9918273-2219044\nCode: AMZ9K2L4\nAmount: ₹1000').rows
  assert.equal(row.code, 'AMZ9K2L4')
  assert.equal(row.pin, '')
})

test('letters O and I are never swapped for digits', () => {
  const [row] = parseVoucherText('Brand: Nykaa\nVoucher code: NYK-O0I1-2026\nAmount: ₹300').rows
  assert.equal(row.code, 'NYK-O0I1-2026')
})

test('a missing expiry stays unknown while "no expiry" is recorded', () => {
  const missing = parseVoucherText('Brand: Croma\nCode: CR0MA7788\nAmount: ₹500').rows[0]
  assert.equal(missing.expiry, '')
  assert.equal(missing.noExpiry, false)

  const never = parseVoucherText('Brand: Croma\nCode: CR0MA7789\nAmount: ₹500\nValid till: no expiry').rows[0]
  assert.equal(never.noExpiry, true)
  assert.deepEqual(never.problems, [])
})

test('an ambiguous date is flagged instead of guessed silently', () => {
  const [row] = parseVoucherText('Brand: Westside\nCode: WEST4421\nAmount: ₹900\nExpiry: 05/06/26').rows
  assert.equal(row.status, 'review')
  assert.match(row.problems.join(' '), /could be/)
})

test('Magicpin is the source, the shop is the merchant', () => {
  const [row] = parseVoucherText('Brand: Zomato\nSource: Magicpin\nVoucher code: ZOM778811\nPIN: 7788\nAmount: ₹300').rows
  const card = draftToCard(row, 'b1')
  assert.equal(card.brand, 'Zomato')
  assert.equal(card.source, 'Magicpin')
  assert.equal(card.itemType, 'voucher')
})

test('same brand and amount with different codes stay two cards', () => {
  const text = [block(1, { 'Voucher code': 'AAA11122' }), block(1, { 'Voucher code': 'BBB33344' })].join('\n\n')
  const rows = classify(parseVoucherText(text).rows, [])
  assert.deepEqual(
    rows.map((row) => row.status),
    ['ready', 'ready'],
  )
})

test('a printed list with the label run into its value keeps the real code, not the merchant name', () => {
  const text = [
    'Zomato',
    'Gift card ₹750',
    'Code ZOMA1111AAAA',
    'PIN 4321',
    'Expires 31 Jan 2027',
    '',
    'Zomato',
    'Gift card ₹750',
    'Code ZOMA2222BBBB',
    'PIN 8765',
    'Expires 28 Feb 2027',
  ].join('\n')
  const rows = classify(parseVoucherText(text).rows, [])
  assert.deepEqual(rows.map((row) => row.status), ['ready', 'ready'])
  assert.deepEqual(rows.map((row) => row.code), ['ZOMA1111AAAA', 'ZOMA2222BBBB'])
  assert.deepEqual(rows.map((row) => row.pin), ['4321', '8765'])
  assert.deepEqual(rows.map((row) => row.value), [750, 750])
  assert.equal(rows[0].codeNormalized === rows[1].codeNormalized, false)
})

test('a saved card with a different PIN becomes a conflict', () => {
  const text = 'Brand: Flipkart\nCode: FLP778899\nPIN: 1111\nAmount: ₹500'
  const saved = savedFrom(classify(parseVoucherText(text).rows, []))
  const [row] = classify(parseVoucherText('Brand: Flipkart\nCode: FLP778899\nPIN: 2222\nAmount: ₹500').rows, saved)
  assert.equal(row.status, 'conflict')
  assert.equal(row.matchId, saved[0].id)
})

test('a headed CSV table is read by column', () => {
  const batch = parseVoucherText(
    'Merchant,Voucher Code,PIN,Amount,Expiry\nZomato,ZOM123456,4321,500,31 Dec 2027\nAmazon,AMZ987654,8765,1000,2027-06-30',
  )
  assert.equal(batch.sourceLabel, 'table')
  assert.equal(batch.rows.length, 2)
  assert.equal(batch.rows[0].brand, 'Zomato')
  assert.equal(batch.rows[1].expiry, '2027-06-30')
  assert.equal(batch.rows[1].value, 1000)
})

test('a numbered list without blank lines still splits per entry', () => {
  const batch = parseVoucherText(
    '1. Brand: Zomato Code: ZOM552211 PIN: 1234 Amount: ₹200\n2. Brand: Amazon Code: AMZ334455 Amount: ₹300',
  )
  assert.equal(batch.rows.length, 2)
  assert.equal(batch.rows[0].code, 'ZOM552211')
  assert.equal(batch.rows[1].code, 'AMZ334455')
})

test('dates and amounts read in every shape people paste', () => {
  assert.equal(readDate('2027-12-12')?.iso, '2027-12-12')
  assert.equal(readDate('12 Dec 2027')?.iso, '2027-12-12')
  assert.equal(readDate('12/12/27')?.iso, '2027-12-12')
  assert.equal(readDate('31-01-27')?.iso, '2027-01-31')
  assert.equal(readMoney('₹1,250'), 1250)
  assert.equal(readMoney('Rs. 499.50'), 499.5)
  assert.equal(readMoney('ask the shop'), 0)
})

test('an amount with a letter stuck to it goes to review, never silently to digits', () => {
  const batch = parseVoucherText(
    'Brand: Amazon\nCode: AMZ778812\nPIN: 9012\nAmount: 1,00O\nValid till: 24 Dec 2026',
  )
  const [row] = batch.rows
  assert.equal(row.value, 100)
  assert.equal(row.status, 'review')
  assert.ok(row.problems.some((problem) => problem.includes('not certain')))
  assert.equal(amountLooksUncertain('₹1,000'), false)
  assert.equal(amountLooksUncertain('Rs. 499.50 only'), false)
  assert.equal(amountLooksUncertain('1,00O'), true)
})

test('list codes are masked to the ends', () => {
  assert.equal(maskCode('ZOM-0912-7781'), 'ZO••••••81')
  assert.equal(maskCode('1234'), '••••')
})

test('a Code: label beats a code guess from the heading', () => {
  const batch = parseVoucherText(`Zomato voucher
Code: ZOM-TEST-000A
Amount: ₹400
Expiry: 30/06/2028

Zomato voucher
Code: ZOM-TEST-000B
Amount: ₹250
Expiry: 15/09/2028`)
  assert.equal(batch.rows.length, 2)
  assert.equal(batch.rows[0].code, 'ZOM-TEST-000A')
  assert.equal(batch.rows[1].code, 'ZOM-TEST-000B')
  const counts = summarize(classify(batch.rows, []))
  assert.equal(counts.ready, 2)
  assert.equal(counts.duplicate, 0)
})

test('batch twins and wallet duplicates get distinct reasons', () => {
  const first = parseVoucherText(`Brand: Zomato
Code: ZOM-TWIN-01
Amount: ₹300
Expiry: 30/06/2028`)
  const saved = savedFrom(classify(first.rows, []))
  const pasted = parseVoucherText(`Brand: Zomato
Code: ZOM-TWIN-01
Amount: ₹300
Expiry: 30/06/2028

Brand: Zomato
Code: ZOM-TWIN-01
Amount: ₹300
Expiry: 30/06/2028`)
  const rows = classify(pasted.rows, saved)
  const kinds = rows.filter((row) => row.status === 'duplicate').map((row) => row.dupKind).sort()
  assert.deepEqual(kinds, ['batch', 'wallet'])
})

test('an empty label never swallows the labelled line below it', () => {
  const batch = parseVoucherText(`Brand: Myntra
Voucher code: MYN-BLANK-01
PIN: 0102
Amount:
Valid till: 31 Dec 2027`)
  const [row] = batch.rows
  assert.equal(row.value, 0)
  assert.notEqual(row.status, 'ready')
  assert.ok(row.problems.some((problem) => problem.includes('amount')))
  assert.equal(row.expiry, '2027-12-31')
})
