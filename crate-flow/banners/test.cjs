const assert=require("node:assert/strict")
const vm=require("node:vm")
const fs=require("node:fs")
const scope={ai:"INR",rs:x=>x/100,ti:100,qe:Number,validExpiry89:c=>Number.isFinite(c.expiry)}
for(const f of ["manager.js","studio.js"])vm.runInNewContext(fs.readFileSync(__dirname+"/"+f,"utf8"),scope)
const card=(id,brand,expiry)=>({id,brand,expiry,status:"active",code:"sample",value:10000})
const cards=[card(1,"Amazon",12),card(2,"amazon",3),card(3,"Nykaa",6),card(4,"Zepto",-1),card(5,"Swiggy",8),{...card(6,"Uber",1),status:"used"}]
const line=(round,hi=false)=>Array.from(scope.lineup106(cards,20815,round,hi))
for(let r=-3;r<=5;r++){
 const list=line(r)
 assert.deepEqual(list.map(x=>x.card.id),[2,3,5])
 for(const x of list)assert.equal([x.classic,x.studio,x.moment!=null].filter(Boolean).length,1)
 assert.equal(list[1].style,"classic")
}
assert.deepEqual(line(0).map(x=>x.style),["classic","classic","moments"])
assert.deepEqual(line(1,true).map(x=>x.style),["classic","classic","classic"])
assert.equal(scope.lineup106([],20815).length,0)
assert.equal(new Set([0,1,2].map(r=>line(r)[0].style)).size,3)
console.log("Automatic rotation, eligibility, ordering and language checks passed")
