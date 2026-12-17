import assert from 'node:assert/strict'
import test from 'node:test'
import { FLIP_ROWS, FLIP_WIDTH, glyphColumns, layoutFlip } from '../src/lib/flipFont.ts'

test('every glyph is five columns wide and nothing pokes past seven rows', () => {
  for (const char of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-!?·/') {
    const columns = glyphColumns(char)
    assert.equal(columns.length, FLIP_WIDTH, `${char} width`)
    for (const bits of columns) {
      assert.ok(bits >= 0 && bits < 1 << FLIP_ROWS, `${char} rows ${bits}`)
    }
  }
})

test('layout width follows the text: five per letter, one between', () => {
  assert.equal(layoutFlip('CARD').length, 4 * FLIP_WIDTH + 3)
  assert.equal(layoutFlip('CRATE').length, 5 * FLIP_WIDTH + 4)
  assert.equal(layoutFlip('SCAN').length, 4 * FLIP_WIDTH + 3)
  assert.equal(layoutFlip('DONE').length, 4 * FLIP_WIDTH + 3)
})

test('a word space is one blank column and unknown characters fall back to blank', () => {
  const columns = layoutFlip('A B')
  assert.equal(columns.length, 5 + 1 + 1 + 1 + 5)
  assert.equal(columns[6], 0)
  assert.deepEqual(glyphColumns('~'), [0, 0, 0, 0, 0])
})

test('lower case renders as the capital glyph', () => {
  assert.deepEqual(glyphColumns('a'), glyphColumns('A'))
})

test('a letter has lit dots — the board is never blank by accident', () => {
  const lit = glyphColumns('C').filter((bits) => bits !== 0)
  assert.ok(lit.length > 0)
})

