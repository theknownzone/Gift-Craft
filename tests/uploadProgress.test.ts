import test from 'node:test'
import assert from 'node:assert/strict'
import { UPLOAD_HOLD_MS, fileSizeLabel, uploadPercent } from '../src/lib/uploadProgress.ts'

test('the upload bar starts visible, never at zero', () => {
  assert.equal(uploadPercent(0), 4)
  assert.equal(uploadPercent(-50), 4)
})

test('the upload bar climbs with time but stops short of done', () => {
  assert.ok(uploadPercent(UPLOAD_HOLD_MS / 2) > 40)
  assert.ok(uploadPercent(UPLOAD_HOLD_MS / 2) < 60)
  assert.equal(uploadPercent(UPLOAD_HOLD_MS), 92)
  assert.equal(uploadPercent(UPLOAD_HOLD_MS * 20), 92)
})

test('a missing or broken elapsed time does not draw a NaN bar', () => {
  assert.equal(uploadPercent(Number.NaN), 4)
  assert.equal(uploadPercent(Number.POSITIVE_INFINITY), 92)
})

test('file sizes read the way a file manager shows them', () => {
  assert.equal(fileSizeLabel(0), '0 B')
  assert.equal(fileSizeLabel(842), '842 B')
  assert.equal(fileSizeLabel(97.45 * 1024), '97.5 KB')
  assert.equal(fileSizeLabel(2_400_000), '2344 KB')
  assert.equal(fileSizeLabel(-4), '0 B')
})
