import { test } from 'node:test'
import assert from 'node:assert/strict'
import { artwork } from '../src/lib/daily.ts'
test('Week of four banner layouts, each with four different props',()=>{
 const week=new Set()
 for(let day=0;day<7;day++)for(let slot=0;slot<4;slot++){
  const layout=artwork(day,slot,'')
  week.add(JSON.stringify(layout))
  assert.equal(new Set(layout.items).size,4)
  assert.ok(!layout.items.includes('rice'))
 }
 assert.equal(week.size,28)
 for(const brand of ['Zomato','Swiggy'])assert.ok(artwork(2,3,brand).items.includes('noodles'))
})
