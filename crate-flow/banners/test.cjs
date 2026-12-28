const assert=require("node:assert/strict")
const vm=require("node:vm")
const fs=require("node:fs")
const scope={ai:"INR",rs:x=>x/100,ti:100,qe:Number,validExpiry89:c=>Number.isFinite(c.expiry)}
for(const f of ["manager.js","studio.js"])vm.runInNewContext(fs.readFileSync(__dirname+"/"+f,"utf8"),scope)
const card=(id,brand,expiry)=>({id,brand,expiry,status:"active",code:"sample",value:10000})
const cards=[card(1,"Amazon",12),card(2,"amazon",3),card(3,"Nykaa",6),card(4,"Zepto",-1),card(5,"Swiggy",8),{...card(6,"Uber",1),status:"used"}]
const line=prefs=>Array.from(scope.lineup106(cards,20815,prefs))
assert.deepEqual(line({}).map(x=>x.card.id),[2,3,5])
assert.deepEqual(line({order:["brand:5","brand:2"]}).map(x=>x.card.id),[5,2,3])
assert.deepEqual(line({style:"moments",look:{"brand:2":"studio"}}).map(x=>x.style),["studio","classic","moments"])
assert.equal(line({style:"studio"}).filter(x=>x.classic&&x.studio).length,0)
assert.equal(scope.lineup106([],20815,{}).length,0)
console.log("Banner lineup checks passed")
