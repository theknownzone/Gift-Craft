import test from 'node:test'
import assert from 'node:assert/strict'
import { forgetRecent, pushRecent, readRecent } from '../src/lib/recent.ts'

test('a new search lands on top and older ones keep their order', () => {
  assert.deepEqual(pushRecent(['zomato', 'swiggy'], 'nykaa'), ['nykaa', 'zomato', 'swiggy'])
})

test('a repeated search moves to the top instead of appearing twice', () => {
  assert.deepEqual(pushRecent(['zomato', 'swiggy'], 'Swiggy'), ['Swiggy', 'zomato'])
})

test('spacing is folded and very short queries are ignored', () => {
  assert.deepEqual(pushRecent(['swiggy'], '  myntra   coupon '), ['myntra coupon', 'swiggy'])
  assert.deepEqual(pushRecent(['swiggy'], ' s '), ['swiggy'])
  assert.deepEqual(pushRecent(['swiggy'], '   '), ['swiggy'])
})

test('the list is capped at five by default', () => {
  const list = ['a1', 'b2', 'c3', 'd4', 'e5'].reduce<string[]>((acc, item) => pushRecent(acc, item), [])
  assert.deepEqual(list, ['e5', 'd4', 'c3', 'b2', 'a1'])
  assert.deepEqual(pushRecent(list, 'f6'), ['f6', 'e5', 'd4', 'c3', 'b2'])
})

test('the stored list survives a good file and shrugs off a bad one', () => {
  assert.deepEqual(readRecent('["swiggy","nykaa"]'), ['swiggy', 'nykaa'])
  assert.deepEqual(readRecent('not json'), [])
  assert.deepEqual(readRecent('{"a":1}'), [])
  assert.deepEqual(readRecent('[1,"ok",null,"x"]'), ['ok'])
  assert.deepEqual(readRecent(null), [])
})

test('forgetting one search leaves the rest alone', () => {
  assert.deepEqual(forgetRecent(['swiggy', 'nykaa'], 'Nykaa'), ['swiggy'])
})
