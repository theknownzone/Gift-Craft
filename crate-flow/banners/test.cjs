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
vm.runInNewContext(fs.readFileSync(__dirname+"/motion.js","utf8"),scope)
scope.reduced91=()=>false
scope.document={documentElement:{dataset:{}}}
const offsets=[]
const stage={animate(){},querySelectorAll:()=>Array(4).fill({animate:(_,opts)=>offsets.push(opts.delay)})}
scope.entrance106(stage,1)
assert.deepEqual(offsets,[65,137,209])
scope.document.documentElement.dataset.lite86="yes"
assert.equal(scope.entrance106(stage,1).length,0)
scope.document.documentElement.dataset.lite86="no"
scope.reduced91=()=>true
assert.equal(scope.entrance106(stage,1).length,0)
scope.palette106={"room.webp":["red","green","blue"]}
const tokens=new Map()
const clear=scope.tint106({style:{setProperty:(k,v)=>tokens.set(k,v),removeProperty:k=>tokens.delete(k)}},'url("/studio94/room.webp")')
assert.equal(tokens.size,3)
clear()
assert.equal(tokens.size,0)
console.log("Kinetic timing, motion preferences and gradient cleanup passed")
const dragTokens=new Map()
const art={dataset:{},style:{setProperty:(k,v)=>dragTokens.set(k,v),removeProperty:k=>dragTokens.delete(k)}}
for(const dx of [-500,-90,90,500]){
 const ref={current:{dx,width:360,art}}
 scope.draw107(ref.current)
 const pull=Number(dragTokens.get("--pull107"))
 assert.equal(Math.sign(pull),Math.sign(dx))
 assert.ok(Math.abs(pull)<=1)
 scope.reset107(ref)
 assert.equal(ref.current,null)
 assert.equal(dragTokens.size,0)
 assert.equal(art.dataset.drag107,undefined)
}
console.log("Directional drag, travel limits and cancellation passed")
vm.runInNewContext(fs.readFileSync(__dirname+"/pass.js","utf8"),scope)
scope.n={jsx:(tag,p)=>({...p,tag}),jsxs:(tag,p)=>({...p,tag})}
for(const [brand,key] of [["Croma","tech"],["Nykaa","beauty"],["MakeMyTrip","trip"]]){
 const pass=scope.pass107({key,items:["a","b","c","d"]},brand,"₹3,000",false)
 assert.equal(pass.children.length,5)
 assert.equal(pass.children[0].className,"ticket107")
 assert.equal(pass.children.filter(x=>x.tag==="img").length,4)
 const tree=JSON.stringify(pass)
 assert.doesNotMatch(tree,/fan107|stub107|edge107|orbit107|bars107|sprinkle42/)
 assert.equal(tree.split("₹3,000").length,2)
}
console.log("One voucher and four assets per merchant passed")
for (const [brand,key,style] of [["Croma","tech","alloy107"],["Nykaa","beauty","rose107"]]){
 const result=scope.pass107({key,items:["a","b","c","d"]},brand,"₹5,000",false)
 assert.ok(result.className.includes("comic107")&&result.className.includes(style))
 const face=result.children[0].children[0]
 assert.equal(face.className,"metal107")
 assert.equal(face.children[0].className,"shine107")
 assert.ok(JSON.stringify(face).includes("/brand/"+brand.toLowerCase()+".png"))
}
console.log("Comic background selection, metallic face and brand marks passed")
vm.runInNewContext(fs.readFileSync(__dirname+"/greeting.js","utf8"),scope)
for(const [hour,title,next] of [[0,"night",5],[4,"night",5],[5,"morning",12],[11,"morning",12],[12,"afternoon",17],[16,"afternoon",17],[17,"evening",21],[20,"evening",21],[21,"night",24],[23,"night",24]]){
 const date=new Date(2026,11,31,hour,59)
 const copy=scope.greeting108(date,false)
 assert.equal(copy.title,"Good "+title)
 assert.equal(copy.next,next)
 for(const hi of [true,false]){
  const lines=Array.from({length:7},(_,i)=>scope.greeting108(new Date(2026,11,31+i,hour),hi).line)
  assert.equal(new Set(lines).size,7)
  assert.ok(lines.every(x=>x&&(/[ऀ-ॿ]/.test(x)===hi)))
 }
}
console.log("Local time boundaries, language and day changes passed")
vm.runInNewContext(fs.readFileSync(__dirname+"/notes109.js","utf8"),scope)
const news109="Home has a daily line in English or Hindi. Greetings change at 5 am, noon, 5 pm and 9 pm on your phone."
const meta109="\n### Verification\n- **Size:** 47 MB\n- Schemes: v2 and v3"
assert.deepEqual(Array.from(scope.highlights109("- "+news109+"\n- Search: faster results\n- Search: faster results"+meta109,false)),[news109,"Search: faster results"])
assert.deepEqual(Array.from(scope.highlights109("- Size: 45 MB\n- Schemes: v3\n- Fixed tap handling",false)),["Fixed tap handling"])
assert.match(scope.highlights109(meta109,true)[0],/अपडेट/)
console.log("Long notes, punctuation, verification metadata and fallback passed")
