import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clips } from '../src/lib/soundMap.ts'
import { feedback, setSenses, zipStart, zipMove, zipHold, zipFinish } from '../src/lib/feedback.ts'

test('audio frame offsets point to distinct, audible, unclipped PCM segments', () => {
  const wav = readFileSync('public/crate-sfx-v4.wav')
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
test('zip movement and cancellation never vibrate before a confirmed reveal', () => {
  const nav = globalThis.navigator
  const original = Object.getOwnPropertyDescriptor(nav,'vibrate')
  let calls = 0
  Object.defineProperty(nav,'vibrate',{configurable:true,value:()=>{calls++;return true}})
  try {
    setSenses({sound:false,haptics:true})
    zipStart()
    zipMove(2,8)
    zipMove(74,16)
    zipHold()
    zipFinish()
    assert.equal(calls,0)
  } finally {
    if (original) Object.defineProperty(nav,'vibrate',original)
    else Reflect.deleteProperty(nav,'vibrate')
    setSenses({sound:true})
  }
})
