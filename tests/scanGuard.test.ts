import assert from 'node:assert/strict'
import test from 'node:test'
import { reviewedRows113 } from '../src/lib/scanGuard.js'
import { normalizeCode } from '../src/lib/scanCheck.ts'

function row(code:string) {
  return {code,status:'ready',fromImage113:true,fieldConf:{code:1},include:true,
    duplicate:false,repeat:false,notice113:'',token113:'',confirmed113:''}
}
function review(rows:ReturnType<typeof row>[],codes:string[]=[]){
  return reviewedRows113(rows,new Set(codes),normalizeCode)
}
test('photo lookalikes require consent even after select all and never rewrite code',()=>{
  for(const code of ['AQ9BO2ILS5Z8','AQ9B02ILS5Z8','QWERTYU1','QWERTYUI','QWERTYUL','QWERTYUS','QWERTYUB','QWERTYUZ']){
    const [a]=review([row(code)])
    assert.equal(a.code,code)
    assert.equal(a.include,false)
    assert.equal(review([{...a,include:true}])[0].include,false)
    const b={...a,include:true,confirmed113:a.token113}
    assert.ok(review([b])[0].include)
    assert.equal(review([{...b,code:code+'7'}])[0].include,false)
  }
})
test('similarity warns but only exact codes are duplicates',()=>{
 const [a,b,c]=review([row('12345670'),row('1234567O'),row('1234567O')])
 assert.ok(a.notice113&&b.notice113&&c.repeat)
 assert.ok(!a.include&&!b.include&&!c.include)
 assert.equal(b.duplicate,false)
 assert.ok(review([row('12345670')],['1234567O'])[0].notice113)
 const checked={...a,confirmed113:a.token113,include:true}
 assert.equal(review([checked],['12345670'])[0].include,false)
})
test('normal numeric vouchers keep leading zeros and low confidence requires review',()=>{
 const a=row('0012345600')
 assert.ok(review([a])[0].include)
 assert.equal(review([a])[0].code,a.code)
 assert.ok(!review([{...a,fieldConf:{code:.4}}])[0].include)
 assert.ok(review([{...row('ZMT9XK72BC34'),fromImage113:false}])[0].include)
})
test('an OCR insertion or omission warns without replacing or discarding a code',()=>{
 for(const [a,b] of [['AQ9B02ILS5Z8','AQ9BO02ILS5Z8'],['0012345678','001245678']]){
  for(const [x,y] of [[a,b],[b,a]]){
   const [r]=review([row(x)],[y])
   assert.match(r.notice113,/Similar to another/)
   assert.equal(r.code,x)
   assert.ok(!r.include&&!r.duplicate)
   assert.ok(review([{...r,include:true,confirmed113:r.token113}],[y])[0].include)
  }
  assert.ok(review([row(a),row(b)]).every(r=>!r.include))
 }
 assert.ok(review([row('0012345678')],['987654321'])[0].include)
})
