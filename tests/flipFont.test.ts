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

test('the opening film is one 8-9 s timeline: beats rise, stages cover it, one cue per beat', async () => {
  const { INTRO_CARDS, INTRO_CUES, INTRO_DURATION, INTRO_HANDOFF, INTRO_STAGES, introCountAt, stageAt } =
    await import('../src/lib/intro.ts')

  assert.ok(INTRO_DURATION >= 8000 && INTRO_DURATION <= 9000, 'the film is eight to nine seconds')
  assert.equal(INTRO_STAGES[0], 0)
  for (let index = 1; index < INTRO_STAGES.length; index += 1) {
    assert.ok(INTRO_STAGES[index] > INTRO_STAGES[index - 1], `stage ${index} starts after ${index - 1}`)
  }
  assert.ok(INTRO_STAGES[INTRO_STAGES.length - 1] < INTRO_DURATION, 'the lockup beat starts inside the film')
  assert.ok(INTRO_HANDOFF > INTRO_STAGES[INTRO_STAGES.length - 1] && INTRO_HANDOFF < INTRO_DURATION)

  assert.equal(stageAt(0), 0)
  assert.equal(stageAt(1199), 0)
  assert.equal(stageAt(1200), 1)
  assert.equal(stageAt(2799), 1)
  assert.equal(stageAt(2800), 2)
  assert.equal(stageAt(4800), 3)
  assert.equal(stageAt(6300), 4)
  assert.equal(stageAt(7500), 5)
  assert.equal(stageAt(20_000), 5)

  INTRO_CUES.forEach((cue) => {
    assert.ok(cue.at >= 0 && cue.at < INTRO_DURATION, `cue ${cue.cue} sits inside the film`)
  })
  assert.equal(INTRO_CUES[0].cue, 'power', 'the LED wakes first')
  assert.equal(INTRO_CUES[INTRO_CUES.length - 1].cue, 'logo', 'the mark lands last')
  const close = INTRO_CUES.find((cue) => cue.cue === 'close')?.at ?? -1
  assert.ok(Math.abs(close - INTRO_STAGES[4]) <= 120, 'the lids click on the close beat')
  for (let index = 1; index < INTRO_CUES.length; index += 1) {
    assert.ok(INTRO_CUES[index].at > INTRO_CUES[index - 1].at, 'cues never fire out of order')
  }

  assert.equal(INTRO_CARDS.length, 2, 'the film demonstrates two vouchers, never wallet data')
  const landings = INTRO_CUES.filter((cue) => cue.cue === 'land')
  assert.deepEqual(landings.map((cue) => cue.at), INTRO_CARDS.map((card) => card.at))
  assert.equal(introCountAt(0), 0)
  assert.equal(introCountAt(INTRO_CARDS[0].at - 1), 0)
  assert.equal(introCountAt(INTRO_CARDS[0].at), 1)
  assert.equal(introCountAt(INTRO_CARDS[1].at), 2)
})
