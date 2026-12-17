import test from 'node:test'
import assert from 'node:assert/strict'
import {pulse,usable} from '../src/lib/pulse.ts'
import { isoIn } from '../src/lib/cards.ts'
import type { GiftCard } from '../src/types.ts'

function card(overrides: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'c1',
    brand: 'Amazon',
    code: 'AMZN4F2K',
    pin: '',
    value: 500,
    originalValue: 500,
    expiry: isoIn(20),
    category: 'Shopping',
    note: '',
    image: null,
    status: 'active',
    addedAt: isoIn(-10),
    spends: [],
    ...overrides,
  }
}
test('shopping excludes spent, lapsed and unrelated cards and puts no date last',()=>{
  const cards=[card({expiry:''}),card({expiry:isoIn(-1)}),card({brand:'Other'}),card({status:'used'}),card({status:'archived'}),card({expiry:isoIn(0)})]
  assert.deepEqual(usable(cards,'AMAZ'),[cards[5],cards[0]])
})
test('local leap month includes actual spends, discounts only from priced vouchers',()=>{
  const spends=['2024-02-29','2024-01-29','2024-02-29T04:00:00'].map(at=>({id:at,amount:31,at,note:''}))
  const result=pulse([card({spends,paid:451}),card(),card({paid:999})],new Date(2024,1,29,18))
  assert.equal(result.days.length,29)
  assert.equal(result.days[28],62)
  assert.equal(result.discount,49)
  assert.equal(result.priced,1)
})
