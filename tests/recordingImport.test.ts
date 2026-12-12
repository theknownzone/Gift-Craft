import assert from 'node:assert/strict'
import test from 'node:test'
import {
  candidatesToText,
  classifyFrame,
  codeKey,
  foldAmbiguous,
  frameSignature,
  hamming,
  meanDiff,
  mergeHits,
  planFrameTimes,
  sameCodeReading,
  uncertaintyNotes,
} from '../src/lib/recordingImport.ts'

/** A flat page with a dark block where a voucher's text would sit. */
function page(blockTop: number, blockHeight = 120, width = 240, height = 480): Uint8Array {
  const rgba = new Uint8Array(width * height * 4).fill(240)
  for (let y = blockTop; y < Math.min(height, blockTop + blockHeight); y += 1) {
    for (let x = 40; x < width - 40; x += 1) {
      const at = (y * width + x) * 4
      rgba[at] = 20
      rgba[at + 1] = 20
      rgba[at + 2] = 20
    }
  }
  return rgba
}

test('frame plan respects the gap and the cap', () => {
  const times = planFrameTimes(9)
  assert.equal(times.length, 27)
  assert.equal(times[0], 0.05)
  for (let i = 1; i < times.length; i += 1) {
    assert.ok(times[i] - times[i - 1] >= 0.34 - 1e-9)
  }
  assert.ok(times.length <= 40)
  assert.equal(planFrameTimes(60).length, 40)
  assert.deepEqual(planFrameTimes(0), [0])
  assert.deepEqual(planFrameTimes(Number.POSITIVE_INFINITY), [0])
})

test('a repeated frame is skipped, a scrolled page is not', () => {
  const first = frameSignature(page(60), 240, 480)
  const same = frameSignature(page(60), 240, 480)
  const scrolled = frameSignature(page(220), 240, 480)
  assert.equal(classifyFrame(first, null), 'keep')
  assert.equal(classifyFrame(same, first), 'repeat')
  assert.equal(classifyFrame(scrolled, first), 'keep')
  assert.ok(meanDiff(first, scrolled) > 1)
})

test('a flat or smeared frame is dropped as blurry', () => {
  const flat = frameSignature(new Uint8Array(240 * 480 * 4).fill(240), 240, 480)
  assert.ok(flat.sharp < 1)
  assert.equal(classifyFrame(flat, null), 'blurry')
})

test('hash distance is a bit count, not a float', () => {
  assert.equal(hamming(0n, 0n), 0)
  assert.equal(hamming(0b1011n, 0b0010n), 2)
  const a = frameSignature(page(60), 240, 480)
  const b = frameSignature(page(60), 240, 480)
  assert.equal(hamming(a.hash, b.hash), 0)
})

test('codes keep their leading zeroes', () => {
  assert.equal(codeKey('00a7-k2m9pq'), '00A7K2M9PQ')
  assert.equal(codeKey('0042'), '0042')
  assert.equal(foldAmbiguous('OO0A7K2M9PQ'), foldAmbiguous('00OA7K2M9PQ'))
})

test('confusable glyphs only merge when another field agrees', () => {
  const clean = { time: 1, confidence: 0.9, code: '00A7K2M9PQ', brand: 'Zomato', pin: '0042', balance: '350' }
  const misread = { time: 2, confidence: 0.7, code: 'OOA7K2M9PQ', brand: 'Zomato', pin: '0042', balance: '350' }
  const stranger = { time: 3, confidence: 0.6, code: 'OOA7K2M9PQ', brand: 'Blinkit', pin: '9999', balance: '500' }
  assert.ok(sameCodeReading(clean.code, misread.code))
  const merged = mergeHits([clean, misread, stranger])
  assert.equal(merged.length, 2)
  const zomato = merged.find((row) => row.brand === 'Zomato')
  assert.ok(zomato)
  assert.equal(zomato.code, '00A7K2M9PQ')
  assert.deepEqual(zomato.frames, [1, 2])
  assert.ok(zomato.uncertain.includes('code'))
})

test('a doubled glyph from OCR still joins the same voucher', () => {
  const clean = { time: 1, confidence: 0.9, code: '00A7K2M9PQ', brand: 'Zomato', pin: '0042', balance: '350' }
  const doubled = { time: 7, confidence: 0.7, code: '00O0A7K2M9PQ', brand: 'Zomato', pin: '0042', balance: '350' }
  const other = { time: 4, confidence: 0.9, code: '00A7K2M9PR', brand: 'Zomato', pin: '0042', balance: '350' }
  assert.ok(sameCodeReading(clean.code, doubled.code))
  assert.ok(!sameCodeReading(clean.code, other.code))
  const merged = mergeHits([clean, doubled, { ...other, balance: undefined }])
  assert.equal(merged.length, 2)
})

test('two different vouchers are never merged', () => {
  const a = { time: 1, confidence: 0.9, code: '00A7K2M9PQ', brand: 'Zomato', pin: '0042', balance: '350' }
  const b = { time: 4, confidence: 0.9, code: '8842BQ12XR', brand: 'Blinkit', pin: '0017', balance: '500' }
  const merged = mergeHits([a, b])
  assert.equal(merged.length, 2)
  assert.equal(merged[0].code, '00A7K2M9PQ')
  assert.equal(merged[1].code, '8842BQ12XR')
})

test('a field seen on one frame is flagged, never invented', () => {
  const partial = { time: 0.5, confidence: 0.8, code: '00A7K2M9PQ', brand: 'Zomato' }
  const full = {
    time: 6.8,
    confidence: 0.9,
    code: '00A7K2M9PQ',
    brand: 'Zomato',
    pin: '0042',
    balance: '350',
    expiry: '2027-01-05',
  }
  const [candidate] = mergeHits([partial, full])
  assert.equal(candidate.pin, '0042')
  assert.equal(candidate.expiry, '2027-01-05')
  // Each of these was printed on only one of the two frames.
  assert.ok(candidate.uncertain.includes('pin'))
  assert.ok(candidate.uncertain.includes('balance'))
  assert.ok(candidate.uncertain.includes('expiry'))
  const notes = uncertaintyNotes(candidate)
  assert.ok(notes.some((note) => note.includes('PIN read on one frame')))

  const bare = mergeHits([{ time: 1, confidence: 0.8, code: '0042ZZ12' }])[0]
  assert.equal(bare.brand, undefined)
  assert.equal(bare.expiry, undefined)
  assert.ok(uncertaintyNotes(bare).some((note) => note.includes('Merchant not read')))
})

test('the review text keeps leading zeroes and one block per voucher', () => {
  const [a, b] = mergeHits([
    { time: 1, confidence: 0.9, code: '00A7K2M9PQ', brand: 'Zomato', pin: '0042', balance: '350' },
    { time: 4, confidence: 0.9, code: '8842BQ12XR', brand: 'Blinkit', pin: '0017', balance: '500' },
  ])
  const text = candidatesToText([a, b])
  assert.match(text, /Code: 00A7K2M9PQ/)
  assert.match(text, /PIN: 0042/)
  assert.match(text, /Code: 8842BQ12XR/)
  assert.equal(text.split('\n\n').length, 2)
})
