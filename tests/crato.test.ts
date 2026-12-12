import assert from 'node:assert/strict'
import test from 'node:test'
import {
  CRATO_H,
  CRATO_W,
  cratoFrame,
  cratoLabel,
  cratoTone,
  litDots,
} from '../src/lib/crato.ts'
import type { CratoExpression } from '../src/lib/crato.ts'

const EXPRESSIONS: CratoExpression[] = [
  'sleeping',
  'idle',
  'curious',
  'scanning',
  'excited',
  'saved',
  'duplicate',
  'expiring',
  'celebrate',
  'empty',
  'failed',
  'love',
  'question',
  'wink',
]

test('the matrix is 48 x 24 and every expression draws a readable face', () => {
  assert.equal(CRATO_W, 48)
  assert.equal(CRATO_H, 24)
  for (const expression of EXPRESSIONS) {
    const frame = cratoFrame(expression, { time: 0 })
    assert.equal(frame.length, CRATO_W * CRATO_H, `${expression} fills the matrix`)
    assert.ok(litDots(frame) > 35, `${expression} has a face, got ${litDots(frame)} dots`)
    assert.ok(litDots(frame) < 500, `${expression} stays a face, not a wall of light`)
    assert.ok(cratoLabel(expression).length > 4)
    assert.ok(cratoTone(expression))
  }
})

test('no two expressions render the same dots', () => {
  const seen = new Map<string, CratoExpression>()
  for (const expression of EXPRESSIONS) {
    const key = Array.from(cratoFrame(expression, { time: 0 })).join(',')
    const previous = seen.get(key)
    assert.equal(previous, undefined, `${expression} duplicates ${previous}`)
    seen.set(key, expression)
  }
})

test('a blink closes both eyes into lit strokes and reopens them', () => {
  const open = litDots(cratoFrame('idle'))
  const shut = litDots(cratoFrame('idle', { blink: 1 }))
  assert.ok(shut < open, `closed eyes light fewer dots (${shut} vs ${open})`)
  const half = litDots(cratoFrame('idle', { blink: 0.3 }))
  assert.equal(half, open, 'a partial blink has not closed the eye yet')
})

test('sleeping is dimmer than idle and carries drifting z dots', () => {
  const sum = (frame: Uint8Array) => frame.reduce((total, value) => total + value, 0)
  assert.ok(sum(cratoFrame('sleeping', { time: 0 })) < sum(cratoFrame('idle', { time: 0 })))
  const early = cratoFrame('sleeping', { time: 0 })
  const later = cratoFrame('sleeping', { time: 1200 })
  assert.notDeepEqual(Array.from(early), Array.from(later), 'the zzz drift over time')
})

test('the scanning face sweeps a beam instead of sitting still', () => {
  const rowOf = (frame: Uint8Array) => {
    let best = 0
    let bestRow = -1
    for (let y = 0; y < CRATO_H; y += 1) {
      let total = 0
      for (let x = 0; x < CRATO_W; x += 1) total += frame[y * CRATO_W + x]
      if (total > best) {
        best = total
        bestRow = y
      }
    }
    return bestRow
  }
  const rows = [0, 240, 480, 720].map((time) => rowOf(cratoFrame('scanning', { time })))
  assert.ok(new Set(rows).size > 1, `beam moved: ${rows.join(', ')}`)
})

test('a detected count is drawn as dots in the badge corner', () => {
  const bare = cratoFrame('excited', { time: 0 })
  const two = cratoFrame('excited', { time: 0, count: 2 })
  assert.notDeepEqual(Array.from(bare), Array.from(two))
  let badge = 0
  for (let y = 19; y < CRATO_H; y += 1) {
    for (let x = 36; x < CRATO_W; x += 1) if (two[y * CRATO_W + x] > 0) badge += 1
  }
  assert.ok(badge >= 5, `digit dots present, got ${badge}`)
})

test('gaze shifts the pupils without moving the eye sockets', () => {
  const left = cratoFrame('idle', { gaze: -1 })
  const right = cratoFrame('idle', { gaze: 1 })
  const at = (frame: Uint8Array, x: number, y: number) => frame[y * CRATO_W + x]
  assert.notDeepEqual(Array.from(left), Array.from(right))
  assert.equal(at(left, 16, 11), at(right, 16, 11), 'the socket centre stays part of the eye')
})
