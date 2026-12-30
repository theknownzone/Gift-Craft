// Keep the first priority slot and bind every price to a real eligible voucher.
function addReels110(list,round,day=Math.floor(Date.now()/86400000)){
 const cards=list.map(x=>x.card)
 const insert=(at,reel,tones,card)=>list.splice(at,0,{id:"event:"+reel,reel,tones,card,alt:(day+round)%2!==0})
 insert(1,"globe",["#082661","#104791","#153478"])
 if(!cards.length)return
 const choose=pool=>pool[((round%pool.length)+pool.length)%pool.length]
 const meals=cards.filter(c=>/swiggy|zomato|pizza|domino|burger|starbucks/i.test(c.brand))
 const holiday=choose(meals.length?meals:cards)
 const date=new Date(day*86400000),month=date.getUTCMonth(),d=date.getUTCDate()
 const winter=(month===11&&d>=15)||(month===0&&d<=5)
 if(winter)insert(3,"holly",["#074622","#095523","#166732"],holiday)
 const others=winter?cards.filter(c=>c!==holiday):cards
 if(cards.length>1&&others.length)insert(5,"gold",["#180f39","#280e56","#521aa0"],choose(others))
}
function reel110(item,hi){
 const cls="reel110 "+item.reel+"110"
 const el=(tag,className,children,style)=>n.jsx(tag,{className,children,style})
 const div=(name,...children)=>el("div",name,children)
 const spark=div("stars110",...Array.from({length:8},(_,i)=>n.jsx("i",{style:{"--i":i},"aria-hidden":true},i)))
 const lite=typeof document!=="undefined"&&document.documentElement.dataset.lite86==="yes"
 const parcel=(color)=>lite?null:div("orbit110 "+color,div("cube110",...Array.from({length:6},(_,i)=>n.jsx("i",{},i))))
 const particles=(kind,count)=>lite?null:n.jsxs("div",{className:kind,"aria-hidden":true,
  children:Array.from({length:count},(_,i)=>n.jsx("i",{style:{
   "--i":i,"--drift":(i%2?1:-1)*(12+i*11%30)+"px",
   "--px":(5+i*37%91)+"%","--phase":-(i*419%2700)+"ms",
   "--arc":(i%2?1:-1)*(18+i*19%30)+"cqw","--rise":-(12+i*7%19)+"cqw"
  }},i))})
 if(item.reel==="globe")return div(cls,el("div","ice110"),
  n.jsx("svg",{className:"arc111",viewBox:"0 0 540 360",children:[
   n.jsx("defs",{children:n.jsx("path",{id:"wishArc111",d:"M96 190 A172 172 0 0 1 434 190"})}),
   n.jsx("text",{textAnchor:"middle",children:n.jsx("textPath",{href:"#wishArc111",startOffset:"50%",children:item.alt?(hi?"आपका अगला तोहफ़ा":"What’s on your wish list?"):(hi?"आपके गिफ़्ट कार्ड":"Your cards, all in one place")})})
  ]}),div("orb110",parcel("plum110"),parcel("ruby110"),particles("flurry110",14),div("glint110"),div("rim110")),
  div("fire110"),div("fire110 far110"),particles("flakes110",10),spark)
 const cash=Ee(item.card.value)
 const name=item.card.brand.trim()
 const value=el("strong","amount110",cash,{"--fit":Math.min(item.reel==="gold"?9:13,(item.reel==="gold"?65:77)/Array.from(cash).length)+"cqw"})
 const brand=el("b","merchant110",name,{"--fit":Math.min(5,Math.max(2.8,75/Array.from(name).length))+"cqw"})
 if(item.reel==="gold")return div(cls,spark,el("div","headline110",ending112(item.card,hi)||(item.alt?(hi?"आपकी पसंद":"Make it yours"):(hi?"आपका गिफ़्ट कार्ड":"Your gift card"))),
  div("stack110",div("foil110 rear110"),div("foil110 face110",div("etch110"),div("crest110"),brand,value,div("gleam110"),div("reflection110")),div("foil110 rear110")))
 const lid=()=>div("lid110",el("i","loop110"))
 const gift=side=>div("gift110 "+side,lid())
 return div(cls,div("rays110"),spark,div("lights110",...Array.from({length:17},(_,i)=>n.jsx("i",{style:{"--i":i}},i))),
  gift("left110"),gift("right110"),gift("edge110"),gift("mini110"),
  div("surprise110",div("box110"),lid()),particles("burst110",14),div("deal110",brand,value,ending112(item.card,hi)?el("small","end112",ending112(item.card,hi)):null))
}
