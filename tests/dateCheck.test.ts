import assert from 'node:assert/strict'
import test from 'node:test'
import { dateTokens, voteExpiry } from '../src/lib/dateCheck.ts'

test('a magnified reread corrects the day the page read got wrong', () => {
  // The page said 18/10/27; both magnified reads say 13/10/27.
  const vote = voteExpiry(['2027-10-18', '2027-10-13', '2027-10-13'])
  assert.equal(vote.value, '2027-10-13')
  assert.equal(vote.disagree, true, 'two readings of the day still need a person')
})

test('a genuine 18/10/27 is never rewritten to 13', () => {
  const vote = voteExpiry(['2027-10-18', '2027-10-18', '2027-10-18'])
  assert.equal(vote.value, '2027-10-18')
  assert.equal(vote.disagree, false)
})

test('one crop agrees with the page: clean, first read kept', () => {
  const vote = voteExpiry(['2027-11-02', '2027-11-02'])
  assert.equal(vote.value, '2027-11-02')
  assert.equal(vote.disagree, false)
})

test('a crop that reads nothing proves nothing', () => {
  const vote = voteExpiry(['2027-10-18', null])
  assert.equal(vote.value, '2027-10-18')
  assert.equal(vote.disagree, false)
})

test('readings that split evenly keep the first read and flag it', () => {
  const vote = voteExpiry(['2027-10-18', '2027-10-13', '2027-10-18', '2027-10-13'])
  assert.equal(vote.value, '2027-10-18')
  assert.equal(vote.disagree, true)
})

test('a day crossed with before and after readings is listed once each', () => {
  const vote = voteExpiry(['2027-10-13', '2027-10-18', '2027-10-13'])
  assert.deepEqual(vote.seen, ['2027-10-13', '2027-10-18'])
})

test('the printed forms of a date cover the separators the reader meets', () => {
  const tokens = dateTokens('2027-10-13')
  for (const expected of ['13/10/2027', '13/10/27', '13-10-27', '13.10.27']) {
    assert.ok(tokens.includes(expected), expected)
  }
})
