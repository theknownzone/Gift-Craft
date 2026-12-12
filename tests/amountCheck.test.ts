import test from 'node:test'
import assert from 'node:assert/strict'
import { digitsOf, reconcileAmount } from '../src/lib/amountCheck.ts'
import { detectValue } from '../src/lib/extract.ts'

/**
 * The live failure: a side-by-side screenshot read "Amount: 3750" for a ₹750
 * voucher because the rupee sign was read as a 3. The second read of the same
 * amount line says 750, and the shape of the disagreement is what decides.
 */
test('a rupee sign read as a digit resolves to the amount under it', () => {
  const reading = reconcileAmount('3750', '750')
  assert.equal(reading.value, '750')
  assert.equal(reading.uncertain, true)
  assert.equal(reading.reason, 'glued-glyph')
})

test('a genuine ₹3,750 read twice stays ₹3,750', () => {
  const reading = reconcileAmount('₹3,750', '₹3,750')
  assert.equal(reading.value, '3750')
  assert.equal(reading.uncertain, false)
  assert.equal(reading.reason, 'agree')
})

test('decimals survive both reads', () => {
  assert.equal(digitsOf('₹1,250.75'), '1250.75')
  assert.deepEqual(reconcileAmount('₹1,250.75', '1,250.75'), {
    value: '1250.75',
    uncertain: false,
    reason: 'agree',
  })
  assert.equal(reconcileAmount('1250.75', '250.75').value, '250.75')
})

test('a zero balance is a reading, a missing one is not', () => {
  assert.equal(reconcileAmount('₹0', '0').value, '0')
  assert.equal(reconcileAmount(null, null).value, null)
  assert.equal(reconcileAmount('', '').reason, 'none')
})

test('a disagreement that is not a glued digit keeps the first read and asks', () => {
  const reading = reconcileAmount('750', '570')
  assert.equal(reading.value, '750')
  assert.equal(reading.uncertain, true)
  assert.equal(reading.reason, 'disagree')
})

test('text left by the reader keeps the rupee reading when both are present', () => {
  const text = 'Zomato\nGold voucher\nAmount: 3750\n₹750 available\nCode 1234 5678 9012 3456'
  const value = detectValue(text)
  assert.ok(value, 'an amount should be found')
  assert.equal(value?.value, '750')
})
