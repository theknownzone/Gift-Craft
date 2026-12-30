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
assert.deepEqual(line(0).map(x=>x.style),["classic","classic","studio"])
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
const later=[card(7,"Starbucks",19),card(8,"Swiggy",21),card(9,"Uber",18),card(10,"Zomato",1)]
for(const [hour,pick] of [[6,7],[13,8],[18,9],[23,8]]){
 const deck=scope.lineup106(later,20815,0,false,hour)
 assert.equal(deck[0].card.id,10)
 assert.equal(deck[1].card.id,pick)
 assert.equal(deck.find(x=>x.card.id===8).studio.key,"feast")
}
scope.getComputedStyle=()=>({backgroundImage:"linear-gradient(red,blue)"})
const host={style:{removeProperty(){}},dataset:{},querySelector:sel=>sel===".showcase__stage"?{firstElementChild:{classList:{contains:()=>false}}}:null}
const ref={current:null}
for(let i=0;i<3;i++){
 let moved=false
 scope.leave106(host,1,ref,()=>moved=true)
 assert.ok(moved)
 scope.reveal106(host,{studio:{key:"feast"}},ref)()
 assert.equal(ref.current,null)
}
console.log("Time-aware ranking, Swiggy, instant moves and reduced motion cleanup passed")
const weeklyClear=tintForTest()
function tintForTest(){
 const clear=scope.tint106({style:{setProperty:(k,v)=>tokens.set(k,v),removeProperty:k=>tokens.delete(k)}},"none",["#173","#163","#183"])
 assert.equal(tokens.get("--edgeL106"),"#173")
 return clear
}
weeklyClear()
assert.equal(tokens.size,0)
vm.runInNewContext(fs.readFileSync(__dirname+"/reels110.js","utf8"),scope)
for(const count of [0,1,3]){
 const deck=line(0).slice(0,count)
 const first=deck[0],eligible=new Set(deck.map(x=>x.card))
 scope.addReels110(deck,-1,Date.UTC(2026,11,29)/86400000)
 if(count)assert.equal(deck[0],first)
 assert.equal(deck.filter(x=>x.reel==="globe").length,1)
 assert.equal(deck.filter(x=>x.reel==="holly").length,Number(count>0))
 assert.equal(deck.filter(x=>x.reel==="gold").length,Number(count>1))
 for(const x of deck.filter(x=>x.reel&&x.card))assert.ok(eligible.has(x.card))
}
console.log("New campaigns preserve priority and use eligible cards only")
for(const [x,y,t,expected] of [[3,1,15,false],[27,1,40,true],[27,1,160,false],[50,66,45,false],[-80,4,700,true],[70,0,0,true],[0,0,23,false]]){
 assert.equal(scope.commit110(x,y,t,360),expected)
}
console.log("Tap, quick flick, slow drag and vertical gesture tests passed")
const starts=[0,1,5,10,12,15,18,21],expected=["Night","Night","Breakfast","Brunch","Lunch","Chai","Dinner","Night"]
starts.forEach((h,i)=>assert.equal(scope.express112(h,false),expected[i]+" Express"))
for(const h of Array.from({length:24},(_,i)=>i)){
 assert.match(scope.express112(h,true),/[ऀ-ॿ]/)
 for(let round=-2;round<=3;round++){
  for(const key of ["cinema","coffee","uber","feast","zepto"]){
   const story=scope.story112(key,h,20815,round)
   const text=JSON.stringify([story.copy,story.words])
   assert.equal(story.midnight,h===0)
   if(h!==0)assert.doesNotMatch(text,/midnight/i)
   if(h<12||h>=18)assert.doesNotMatch(text,/matinee/i)
   if(h<10||h>=12)assert.doesNotMatch(text,/brunch/i)
   if(key!=="feast")assert.equal(story.words.length,2)
  }
 }
}
for(const [m,d,on] of [[11,14,false],[11,15,true],[0,5,true],[0,6,false],[6,4,false]]){
 const list=line(0)
 scope.addReels110(list,0,Date.UTC(2026,m,d)/86400000)
 assert.equal(list.some(x=>x.reel==="holly"),on)
}
for(const [days,label] of [[0,"Ends today"],[1,"Ends tomorrow"],[2,""]]){
 const c=card(1,"Nykaa",days)
 assert.equal(scope.ending112(c,false),label)
 assert.equal(scope.ending112({...c,noExpiry:true},false),"")
 const pass=scope.pass107({key:"beauty",items:[]},"Nykaa","₹500",false,c)
 assert.ok(JSON.stringify(pass).includes(label||"YOUR BEAUTY EDIT"))
}
console.log("Local headlines, expiry overrides, languages and seasonal cutoffs passed")
