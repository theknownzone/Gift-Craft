import test from 'node:test'
import assert from 'node:assert/strict'
import {
  checkScanFields,
  normalizeCode,
  scanNote,
  scanVerdict,
  stateMark,
  verifyCounts,
} from '../src/lib/scanCheck.ts'
import type { ScanFields } from '../src/lib/scanCheck.ts'

const TODAY = new Date(2026, 11, 10)

function fields(overrides: Partial<ScanFields> = {}): ScanFields {
  return {
    brand: 'Zomato',
    code: '420017884361',
    pin: '4821',
    value: '750',
    expiry: '2027-03-31',
    fieldConf: { brand: 0.9, code: 0.9, pin: 0.9, value: 0.9, expiry: 0.9 },
    ...overrides,
  }
}

const FIELD_KEYS = ['brand', 'code', 'pin', 'value', 'expiry'] as const

function stateOf(overrides: Partial<ScanFields>, key?: string, today: Date = TODAY): string {
  const wanted = key ?? FIELD_KEYS.find((name) => name in overrides)
  const entry = checkScanFields(fields(overrides), today).find((item) => item.key === wanted)
  assert.ok(entry, `${wanted} has a check`)
  return entry.state
}

test('a cleanly read row passes every field', () => {
  const checks = checkScanFields(fields(), TODAY)
  assert.deepEqual(
    checks.map((item) => item.state),
    ['ok', 'ok', 'ok', 'ok', 'ok'],
  )
  assert.equal(scanVerdict(checks), 'ok')
  assert.equal(scanNote(checks), 'Every field read cleanly')
})

test('a short code is missing, never rounded up to a guess', () => {
  assert.equal(stateOf({ code: '42001' }), 'missing')
  assert.match(scanNote(checkScanFields(fields({ code: '42001' }), TODAY)), /Code: Only 5 characters/)
})

test('a code read below the loose threshold asks for a second look', () => {
  assert.equal(stateOf({ fieldConf: { code: 0.31 } }, 'code'), 'check')
  assert.equal(stateOf({ fieldConf: { code: 0.55 } }, 'code'), 'ok')
})

test('a past expiry is flagged but a future one is not', () => {
  assert.equal(stateOf({ expiry: '2026-12-09' }), 'check')
  assert.equal(stateOf({ expiry: '2026-12-10' }), 'ok')
  assert.equal(stateOf({ expiry: '2031-01-01' }), 'check')
  assert.equal(stateOf({ expiry: '' }), 'missing')
})

test('a missing PIN is reported without failing the row', () => {
  const checks = checkScanFields(fields({ pin: '' }), TODAY)
  const pin = checks.find((item) => item.key === 'pin')
  assert.equal(pin?.state, 'missing')
  assert.match(pin?.note ?? '', /add it only if this voucher has one/)
  assert.equal(scanVerdict(checks), 'ok')
})

test('a PIN with letters or an odd length is worth a check', () => {
  assert.equal(stateOf({ pin: '48A1' }), 'check')
  assert.equal(stateOf({ pin: '123' }), 'check')
  assert.equal(stateOf({ pin: '123456' }), 'ok')
})

test('no balance read stays missing, and a huge one is questioned', () => {
  assert.equal(stateOf({ value: '' }), 'missing')
  assert.equal(stateOf({ value: '0' }), 'missing')
  assert.equal(stateOf({ value: '250000' }), 'check')
})

test('a missing company, code or balance fails the row even when the rest is fine', () => {
  assert.equal(scanVerdict(checkScanFields(fields({ brand: '' }), TODAY)), 'missing')
  assert.equal(scanVerdict(checkScanFields(fields({ code: '' }), TODAY)), 'missing')
  // A blank balance used to pass, and the row then saved a ₹0 voucher.
  assert.equal(scanVerdict(checkScanFields(fields({ value: '' }), TODAY)), 'missing')
})

test('a transaction line is kept but never invented', () => {
  assert.equal(checkScanFields(fields(), TODAY).some((item) => item.key === 'txn'), false)
  const withTxn = checkScanFields(fields({ txn: 'TXN 99120' }), TODAY)
  assert.equal(withTxn.find((item) => item.key === 'txn')?.state, 'ok')
})

test('summary counts use the same three states as the chips', () => {
  const counts = verifyCounts([
    { checks: checkScanFields(fields(), TODAY) },
    { checks: checkScanFields(fields({ fieldConf: { code: 0.2 } }), TODAY) },
    { checks: checkScanFields(fields({ code: '' }), TODAY) },
  ])
  assert.deepEqual(counts, { clean: 1, check: 1, missing: 1, total: 3 })
  assert.deepEqual([stateMark('ok'), stateMark('check'), stateMark('missing')], ['✓', '!', '–'])
})

test('codes are compared without punctuation or case', () => {
  assert.equal(normalizeCode('4200-1788 4361'), '420017884361')
  assert.equal(normalizeCode('ab-12'), 'AB12')
})
