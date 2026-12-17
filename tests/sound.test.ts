import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clips } from '../src/lib/soundMap.ts'
import { feedback, setSenses, zipStart, zipMove, zipHold, zipFinish } from '../src/lib/feedback.ts'

test('audio frame offsets point to distinct, audible, unclipped PCM segments', () => {
  const wav = readFileSync('public/crate-sfx-v2.wav')
  assert.equal(wav.readUInt32LE(24),44100)
  assert.equal(wav.readUInt16LE(22),1)
  assert.equal(wav.readUInt16LE(34),16)
  let previous = 0
  for (const [start,length] of Object.values(clips)) {
    assert.ok(start >= previous)
    previous = start + length
    assert.ok(44 + previous*2 <= wav.length)
    let peak = 0
    for (let i=start;i<previous;i++) peak = Math.max(peak,Math.abs(wav.readInt16LE(44+2*i)))
    assert.ok(peak > 1000 && peak < 9000)
  }
})
test('muted or unavailable audio never blocks the reveal gesture', () => {
  for (const sound of [false,true]) {
    setSenses({ sound })
    feedback('success')
    zipStart()
    zipMove(74,16)
    zipHold()
    zipFinish()
  }
})
