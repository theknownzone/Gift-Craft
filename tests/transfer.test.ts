import test from 'node:test'
import assert from 'node:assert/strict'
import {
  guessMapping,
  looksEncrypted,
  makeEncryptedBackup,
  mapCsvRows,
  parseCsv,
  parseEncryptedBackup,
} from '../src/lib/transfer.ts'
import { normalizeCard } from '../src/lib/cards.ts'
import { quickDigest } from '../src/lib/crypto.ts'
import type { GiftCard } from '../src/types.ts'

test('csv parsing keeps quoted commas and escaped quotes', () => {
  const rows = parseCsv('brand,code,value\n"Amazon, India","A""B1",500\nSwiggy,SWG1,250\n')
  assert.deepEqual(rows[0], ['brand', 'code', 'value'])
  assert.deepEqual(rows[1], ['Amazon, India', 'A"B1', '500'])
  assert.equal(rows[2][0], 'Swiggy')
})

test('column guessing finds the usual gift-card headers', () => {
  const mapping = guessMapping(['Merchant Name', 'Voucher Code', 'PIN', 'Balance', 'Expiry Date'])
  assert.equal(mapping.brand, 0)
  assert.equal(mapping.code, 1)
  assert.equal(mapping.pin, 2)
  assert.equal(mapping.value, 3)
  assert.equal(mapping.expiry, 4)
})

test('rows map to cards with money, expiry and category read', () => {
  const rows = [
    ['brand', 'code', 'value', 'expiry', 'category', 'notes'],
    ['Croma', 'crm-1234', '₹1,500', '31/03/2027', 'Shopping', 'TV'],
    ['', 'skip-me', '200', '', '', ''],
  ]
  const cards = mapCsvRows(rows, guessMapping(rows[0]))
  assert.equal(cards.length, 1)
  assert.equal(cards[0].brand, 'Croma')
  assert.equal(cards[0].code, 'CRM1234')
  assert.equal(cards[0].value, 150_000)
  assert.equal(cards[0].expiry, '2027-03-31')
  assert.equal(cards[0].category, 'Shopping')
  assert.equal(cards[0].note, 'TV')
})

test('mapping without brand or code refuses loudly', () => {
  assert.throws(() => mapCsvRows([['a', 'b']], { value: 0 }), /brand and which holds the code/)
})

test('an old saved card migrates to the new shape without losing anything', () => {
  const legacy = {
    id: 'old-1',
    brand: 'Amazon',
    code: 'amzn 4f2k',
    value: 500,
    originalValue: 1000,
    expiry: '2027-01-01',
    category: 'Shopping',
    note: 'gift',
    image: null,
    status: 'used',
    addedAt: '2026-01-01',
  } as unknown as GiftCard
  const card = normalizeCard(legacy)
  assert.equal(card.code, 'AMZN4F2K')
  assert.equal(card.status, 'used')
  assert.equal(card.itemType, 'giftcard')
  assert.equal(card.barcodeFormat, 'code128')
  assert.deepEqual(card.tags, [])
  assert.deepEqual(card.spends, [])
  assert.equal(card.receivedFrom, '')
})

test('archived is preserved and negative values are clamped', () => {
  const card = normalizeCard({
    id: 'a',
    brand: 'Zomato',
    code: 'Z1',
    pin: ' 1234 ',
    value: -50,
    originalValue: 200,
    expiry: '',
    category: 'Food',
    note: '',
    image: null,
    status: 'archived',
    addedAt: '',
    spends: [{ id: 's', amount: 50, at: '2026-05-01T10:00:00', note: '' }],
  })
  assert.equal(card.status, 'archived')
  assert.equal(card.value, 0)
  assert.equal(card.originalValue, 20_000)
  assert.equal(card.pin, '1234')
  assert.equal(card.spends?.length, 1)
})

test('an encrypted backup only opens with its password', async () => {
  const cards = [
    normalizeCard({
      id: 'x',
      brand: 'Amazon',
      code: 'ABC123',
      value: 500,
      originalValue: 500,
      expiry: '2027-01-01',
      category: 'Shopping',
      note: '',
      image: null,
      status: 'active',
      addedAt: '2026-05-01',
      spends: [],
    }),
  ]
  const body = await makeEncryptedBackup(cards, 'hunter2s')
  assert.ok(looksEncrypted(body))
  assert.ok(!body.includes('ABC123'), 'the code must not appear in clear text')
  const opened = await parseEncryptedBackup(body, 'hunter2s')
  assert.equal(opened[0].code, 'ABC123')
  await assert.rejects(() => parseEncryptedBackup(body, 'wrong-password'))
})

test('the insecure-context digest is stable and PIN dependent', () => {
  assert.equal(quickDigest('salt:2468'), quickDigest('salt:2468'))
  assert.notEqual(quickDigest('salt:2468'), quickDigest('salt:2469'))
})
