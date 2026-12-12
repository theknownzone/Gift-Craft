import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  categoryFor,
  detectBrand,
  detectCode,
  detectExpiry,
  detectPin,
  detectTopic,
  detectValue,
  extractCard,
  extractCards,
  isoOf,
} from '../src/lib/extract.ts'

const NOW = Date.UTC(2026, 11, 8)

test('brand detection reads the card header, not just any word', () => {
  assert.equal(detectBrand('amazon pay gift card balance ₹500')?.value, 'Amazon')
  assert.equal(detectBrand('Your Flipkart Gift Card is ready')?.value, 'Flipkart')
  assert.equal(detectBrand('swiggy money wallet')?.value, 'Swiggy')
  assert.equal(detectBrand('BookMyShow e-voucher')?.value, 'BookMyShow')
})

test('longer aliases win over shorter ones', () => {
  assert.equal(detectBrand('Prime Video membership code')?.value, 'Prime Video')
  assert.equal(detectBrand('Google Play recharge')?.value, 'Google Play')
})

test('brand detection survives one dropped or swapped letter', () => {
  const hit = detectBrand('Amaozn pay voucher')
  assert.equal(hit?.value, 'Amazon')
  assert.ok((hit?.confidence ?? 1) < 0.7)
})

test('unknown text has no brand', () => {
  assert.equal(detectBrand('Delivery by tomorrow, total 1299'), null)
})

test('codes split into fours are joined, label words are not swallowed', () => {
  const text = 'Claim code: AMZN 4F2K 9QDX 71LP\nValid till 31/12/2026'
  assert.equal(detectCode(text)?.value, 'AMZN4F2K9QDX71LP')
})

test('dashed vouchers keep every character', () => {
  const text = 'Voucher Code FK-9K2M-77AB-1XZ2\nExpiry 05/2027'
  assert.equal(detectCode(text)?.value, 'FK9K2M77AB1XZ2')
})

test('numeric PIN blocks of sixteen digits are codes', () => {
  assert.equal(detectCode('PIN 8123 4567 9012 3456')?.value, '8123456790123456')
})

test('order numbers are not offered as codes', () => {
  assert.equal(detectCode('Order #A1234567 confirmed\nDelivery by 12/12/2026'), null)
})

test('short labels and dates are not codes', () => {
  assert.equal(detectCode('Valid till 31/12/2026. Gift card.'), null)
})

test('rupee amounts parse with either symbol position', () => {
  assert.equal(detectValue('Balance ₹2,500.00')?.value, '2500')
  assert.equal(detectValue('Worth Rs.1,000 only')?.value, '1000')
  assert.equal(detectValue('Amount: 750')?.value, '750')
})

test('dates in day-first Indian format', () => {
  assert.equal(detectExpiry('Valid till 31/12/2026', NOW)?.value, '2026-12-31')
  assert.equal(detectExpiry('Expires 12 Mar 2027', NOW)?.value, '2027-03-12')
})

test('month-only expiry lands on the last day of that month', () => {
  assert.equal(detectExpiry('Expiry: 05/2027', NOW)?.value, '2027-05-31')
  assert.equal(detectExpiry('Valid through Feb 2028', NOW)?.value, '2028-02-29')
})

test('a PIN is read next to its label, never from the code itself', () => {
  assert.equal(detectPin('Code: AMZN 4F2K 9QDX 71LP\nPIN: 4821')?.value, '4821')
  assert.equal(detectPin('Gift card PIN 4 8 2 1')?.value, '4821')
  assert.equal(detectPin('Security code\n7731')?.value, '7731')
  assert.equal(detectPin('Code: AMZN 4F2K 9QDX 71LP'), null)
  assert.equal(detectPin('Balance ₹4821'), null)
})

test('past dates are ignored', () => {
  assert.equal(detectExpiry('Issued 01/02/2024', NOW), null)
})

test('short years and app-style dates are read, not dropped', () => {
  assert.equal(detectExpiry('Expires 28 Feb 27', NOW)?.value, '2027-02-28')
  assert.equal(detectExpiry('Valid till 2027-02-28', NOW)?.value, '2027-02-28')
  assert.equal(detectExpiry('Valid Till: 02/27', NOW)?.value, '2027-02-28')
  assert.equal(detectExpiry('Valid till 28-02-27', NOW)?.value, '2027-02-28')
  assert.equal(detectExpiry('Valid till 28.02.2027', NOW)?.value, '2027-02-28')
})

test('a date is stored as the day printed on the card, in every timezone', () => {
  const script = `
    const { detectExpiry } = await import('${new URL('../src/lib/extract.ts', import.meta.url).href}')
    console.log(detectExpiry('Valid till 01 Mar 2027', ${NOW})?.value)
  `
  for (const zone of ['Asia/Kolkata', 'America/Los_Angeles', 'UTC', 'Pacific/Kiritimati']) {
    const out = execFileSync(process.execPath, ['-e', script], {
      env: { ...process.env, TZ: zone },
      encoding: 'utf8',
    }).trim()
    assert.equal(out, '2027-03-01', `expiry shifted in ${zone}`)
  }
})

test('a local date is formatted without a UTC shift', () => {
  assert.equal(isoOf(new Date(2027, 2, 1)), '2027-03-01')
  assert.equal(isoOf(new Date(2026, 11, 31)), '2026-12-31')
})

test('an OCR-mangled rupee sign still yields the balance', () => {
  const text = 'amazonpay\n%2,500.00\nAVAILABLE BALANCE\nCLAIM CODE\nAMZN 4F2K 9QDX 71LP'
  assert.equal(detectValue(text)?.value, '2500')
})

test('a label never borrows a number from the next line', () => {
  const text = 'AVAILABLE\nBALANCE\nCLAIM\nCODE\nAMZN 4F2K'
  assert.equal(detectValue(text), null)
})

test('categories follow the brand', () => {
  assert.equal(categoryFor('Swiggy'), 'Food')
  assert.equal(categoryFor('Myntra'), 'Fashion')
  assert.equal(categoryFor('Blinkit'), 'Groceries')
  assert.equal(categoryFor('Croma'), 'Electronics')
  assert.equal(categoryFor('Netflix'), 'Entertainment')
  assert.equal(categoryFor(null), 'Other')
})

test('a PIN stacked under its label is read (Play Store style cards)', () => {
  assert.equal(detectPin('Code\nPIN\nABCD1234EFGH5678\n1234')?.value, '1234')
  assert.equal(detectPin('Code\nPIN\n\n   4821   ')?.value, '4821')
})

test('a PIN the reader mangled is still read', () => {
  assert.equal(detectPin('Gift card\nPlN: 4821')?.value, '4821')
  assert.equal(detectPin('Gift card\nP1N 4821')?.value, '4821')
  assert.equal(detectPin('Gift card\nP I N 4 8 2 1')?.value, '4821')
  assert.equal(detectPin('Gift card\nPIN No. 4821')?.value, '4821')
  assert.equal(detectPin('Gift card\nPIN Code: 9912')?.value, '9912')
  assert.equal(detectPin('Gift card\nSecurity code 7761')?.value, '7761')
})

test('a PIN printed before its label is read', () => {
  assert.equal(detectPin('4821 PIN')?.value, '4821')
})

test('the PIN is never the voucher code itself', () => {
  const code = { value: '8123456790123456', confidence: 1 }
  const text = 'Google Play Gift Card\nCode 8123 4567 9012 3456\nPIN 4821'
  assert.equal(detectPin(text, code)?.value, '4821')
  assert.equal(detectPin('Voucher\nPIN\n8123456790123456', code), null)
})

test('a bare number without a PIN label is not a PIN', () => {
  assert.equal(detectPin('Gift card\n4821'), null)
})

test('a PIN that sits above its label or beside an unlabelled code is still filled in', () => {
  const blinkit = { value: '7100962166006230', confidence: 1 }
  // Code printed, PIN just under it with no label the reader could see.
  assert.equal(detectPin('Blinkit Gift Card\n7100 9621 6600 6230\n4821', blinkit)?.value, '4821')
  // Value first, label under it.
  assert.equal(detectPin('Blinkit\n4921\nPIN', blinkit)?.value, '4921')
  // Labels the reader mangles or shortens.
  assert.equal(detectPin('Gift card\nP!N: 7712')?.value, '7712')
  assert.equal(detectPin('Gift card\nCVV 9134')?.value, '9134')
})

test('a balance or date near the code is never mistaken for the PIN', () => {  const blinkit = { value: '7100962166006230', confidence: 1 }
  assert.equal(detectPin('Blinkit\n7100962166006230\n₹500', blinkit), null)
  assert.equal(detectPin('Blinkit\n7100962166006230\nValid till 25/05/2027', blinkit), null)
})

test('an unknown shop still lands on the right shelf', () => {
  assert.equal(detectTopic('Free Fire top up - 2200 diamonds', null), 'Gaming')
  assert.equal(detectTopic('Play Store gift card', null), 'Apps')
  assert.equal(detectTopic('gift card', 'Steam'), 'Gaming')
  assert.equal(detectTopic('gift card', null), 'Other')
})

test('gaming and app cards have their own shelves', () => {
  assert.equal(categoryFor('Google Play'), 'Apps')
  assert.equal(categoryFor('Steam'), 'Gaming')
  assert.equal(categoryFor('PlayStation'), 'Gaming')
})

test('the balance is the rupee figure, not a number on the line above it', () => {
  const text = 'Google Play\nGift Card\nCode\nPLYR 4K2M 9XQ7 T3WD\nPIN\n4821\nRs 1000\n'
  const card = extractCard(text)
  assert.equal(card.pin?.value, '4821')
  assert.equal(card.value?.value, '1000')
})

test('a code and PIN the reader glued together are split, not stored as one code', () => {
  const card = extractCard('Flipkart Gift Card\n6000 1704 1938 7040 4821\nBalance ₹2000')
  assert.equal(card.code?.value, '6000170419387040')
  assert.equal(card.pin?.value, '4821')
})

test('a plain sixteen-digit code is left whole and gets no invented PIN', () => {
  const card = extractCard('Flipkart Gift Card\n6000 1704 1938 7040\nBalance ₹2000')
  assert.equal(card.code?.value, '6000170419387040')
  assert.equal(card.pin, null)
})

test('the transaction id printed on a voucher page is kept', () => {
  const card = extractCard('Txn ID: 319635151\nBookMyShow\nGift Voucher worth Rs. 100\nCode\n8C6ZZHJRDX')
  assert.equal(card.txn?.value, '319635151')
})

test('a sixteen-digit PIN printed under its label is read, not mistaken for a code', () => {  // Real BookMyShow voucher page: label line, blank line, then the value.
  const text = [
    'BookMyShow',
    'Gift Voucher worth Rs. 100',
    'Expires on 31/05/27 @',
    '',
    'Code',
    '',
    '8C6ZZHJRDX                                    @',
    '',
    'Pin',
    '',
    '1003610026264751',
  ].join('\n')
  const card = extractCard(text)
  assert.equal(card.code?.value, '8C6ZZHJRDX')
  assert.equal(card.pin?.value, '1003610026264751')
})

test('a voucher page whose PIN line ends with a copy icon still fills the PIN', () => {  // The exact text the reader returns for a real Myntra voucher screenshot:
  // the copy icon beside each value comes back as a trailing glyph.
  const text = [
    'Voucher 1/1',
    '®) Myntra',
    'Gift Voucher worth Rs. 1000',
    'Expires on 28/04/27 @',
    'Code',
    '6001220256898445                                    e',
    'Pin',
    '174822                                              e',
    'Redeem now on Myntra (4',
  ].join('\n')
  const card = extractCard(text)
  assert.equal(card.brand?.value, 'Myntra')
  assert.equal(card.code?.value, '6001220256898445')
  assert.equal(card.pin?.value, '174822')
  assert.equal(card.expiry?.value, '2027-04-28')
})

test('two vouchers printed side by side keep their own code and PIN', () => {  // Real Blinkit page from MagicPin: Voucher 1/2 and 2/2 in two columns,
  // so the reader returns both values on one line.
  const text = [
    'Voucher 1/2',
    'Blinkit                                                     Blinkit',
    'Gift Voucher worth Rs. 500                         2500         Gift Voucher worth Rs. 500                         500',
    'Expires on 06/05/27 @                                        Expires on 06/05/27 @',
    'Code                                                        Code',
    '7100973700931577                    (® 7100744392460674                  eo',
    'Pin                                                           Pin',
    '245381                                          @® 426361                                          eo',
  ].join('\n')
  const card = extractCard(text)
  assert.equal(card.brand?.value, 'Blinkit')
  // Left column, not the two PINs glued into "245381426361".
  assert.equal(card.code?.value, '7100973700931577')
  assert.equal(card.pin?.value, '245381')
  assert.equal(card.value?.value, '500')
  assert.equal(card.expiry?.value, '2027-05-06')
})

test('the second column of a side-by-side page reads its own PIN', () => {
  const text = [
    'Pin                                                           Pin',
    '245381                                          @® 426361                                          eo',
  ].join('\n')
  // Same labels on one line: the left label takes the left value.
  assert.equal(detectPin(text)?.value, '245381')
  // And a value line with an amount is never read as a PIN.
  assert.equal(detectPin('Pin\n₹500                                              426361'), null)
})

test('one screenshot with two vouchers side by side gives two cards', () => {
  const text = [
    'Voucher 1/2',
    'Blinkit                                                     Blinkit',
    'Gift Voucher worth Rs. 500                         2500         Gift Voucher worth Rs. 500                         500',
    'Expires on 06/05/27 @                                        Expires on 06/05/27 @',
    'Code                                                        Code',
    '7100973700931577                    (® 7100744392460674                  eo',
    'Pin                                                           Pin',
    '245381                                          @® 426361                                          eo',
  ].join('\n')
  const cards = extractCards(text)
  assert.equal(cards.length, 2)
  assert.equal(cards[0].code?.value, '7100973700931577')
  assert.equal(cards[0].pin?.value, '245381')
  assert.equal(cards[1].code?.value, '7100744392460674')
  assert.equal(cards[1].pin?.value, '426361')
})

test('a single voucher stays one card, even with two labels on one row', () => {
  assert.equal(extractCards('Myntra\nCode\n6001220256898445\nPin\n174822').length, 1)
  assert.equal(extractCards('Blinkit\nCode              Pin\n7100973700931577  245381').length, 1)
})
