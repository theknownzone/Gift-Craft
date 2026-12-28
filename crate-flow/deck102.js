function useDeck102(cards,day,root,disabled,hi){
 const week=Math.floor((day+3)/7)
 const festive=day>=Date.UTC(2026,11,26)/86400000&&day<Date.UTC(2027,0,6)/86400000
 const period=week+":"+festive
 const slides=k.useMemo(()=>{
  const seen=new Set(),studio=[],moments=[],packs=[],alternates=[]
  for(const card of cards){
   if(card.status!=="active"||!card.code||card.amountUnknown||!Number.isFinite(card.value)||card.value<=0||!card.brand||(!card.noExpiry&&(!validExpiry89(card)||qe(card.expiry)<0)))continue
   const brand=card.brand.trim().toLowerCase()
   if(!brand||seen.has(brand))continue
   seen.add(brand)
   packs.push({id:"pack:"+card.id,card,pack:pack102(card)})
   const info=selectStudio94(card,week)
   if(!info)continue
   studio.push({id:"studio:"+card.id,card,studio:info})
   const other=selectStudio94(card,week+1)
   if(other&&other.key!==info.key)alternates.push({id:"alternate:"+card.id,card,studio:other})
   const scene=["coffee","flip","feast","cinema","uber","zepto","rail"].indexOf(info.key==="unbox"?"flip":info.key)
   if(scene>=0&&(scene!==6||Number.isInteger(rs(card.value)))){
    moments.push({id:"moment:"+card.id,card,moment:scene,info})
   }
  }
  // Offset the collections so the same brand does not fill adjacent slides.
  if(packs.length>1)packs.push(packs.shift())
  if(moments.length>2)moments.push(...moments.splice(0,2))
  const result=[null]
  if(studio.length)result.push(studio.shift())
  if(packs.length)result.push(packs.shift())
  if(moments.length)result.push(moments.shift())
  if(festive)result.push({id:"weekly",weekly:pickWeekly95(cards,day)})
  if(seen.size)result.push({id:"balance",summary:1})
  if(cards.some(due102))result.push({id:"due",summary:2})
  for(let i=0;i<Math.max(studio.length,packs.length,moments.length);i++){
   for(const group of [studio,packs,moments])if(group[i])result.push(group[i])
  }
  result.push(...alternates)
  if(result.length===1)result.push({id:"overview",pack:pack102(null)})
  for(let i=2;i<result.length;i++){
   const id=result[i]?.card?.id
   if(!id||result[i-1]?.card?.id!==id)continue
   const j=result.findIndex((slide,k)=>k>i&&slide?.card?.id!==id)
   if(j>i)[result[i],result[j]]=[result[j],result[i]]
  }
  return result
 },[cards,day,festive,week])
 const [pick,set]=k.useState(null),gesture=k.useRef(null),block=k.useRef(0)
 const index=pick?.period===period?Math.max(0,slides.findIndex(s=>s?.id===pick.id)):0
 const move=k.useCallback((step,manual=true)=>{
  const next=slides[(index+step+slides.length)%slides.length]
  set({id:next?.id,period,manual})
 },[slides,index,period])
 k.useEffect(()=>{
  if(disabled)return
  const el=root.current,media=matchMedia("(prefers-reduced-motion: reduce)")
  if(!el)return
  let timer
  const sync=()=>{
   clearTimeout(timer)
   if(document.hidden||media.matches||document.documentElement.dataset.motion==="reduced"||el.closest("[inert],.main--veiled")||el.matches(".silk-hidden,.offstage"))return
   timer=setTimeout(()=>{
    if(gesture.current||el.querySelector("input:focus,button:focus-visible")||document.querySelector("dialog[open],[aria-modal=true]")){sync();return}
    move(1,false)
   },pick?.manual?10000:slides[index]?.moment!=null?7600:6500)
  }
  const observer=new MutationObserver(sync)
  observer.observe(el,{attributes:true,attributeFilter:["class"]})
  observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-motion"]})
  const panel=el.closest(".cached64")
  if(panel)observer.observe(panel,{attributes:true,attributeFilter:["inert"]})
  document.addEventListener("visibilitychange",sync)
  media.addEventListener("change",sync)
  sync()
  return ()=>{clearTimeout(timer);observer.disconnect();document.removeEventListener("visibilitychange",sync);media.removeEventListener("change",sync)}
 },[disabled,move,pick,root,slides,index])
 if(disabled)return {}
 const events={
  onPointerDown:e=>{block.current=0;gesture.current=e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY}:null},
  onPointerCancel:()=>{gesture.current=null},onPointerLeave:e=>{if(e.pointerType==="mouse")gesture.current=null},
  onPointerUp:e=>{
   const p=gesture.current;gesture.current=null
   if(!p||p.id!==e.pointerId)return
   const dx=e.clientX-p.x,dy=e.clientY-p.y
   if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.6){
    block.current=performance.now()+400
    move(dx<0?1:-1)
   }
  },
  onClickCapture:e=>{if(e.detail&&performance.now()<block.current){e.preventDefault();e.stopPropagation()}},
  onKeyDown:e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1)}}
 }
 const controls=[-1,1].map(step=>n.jsx("button",{type:"button",className:"step102","data-dir":step,
  "aria-label":(hi?(step<0?"पिछला बैनर":"अगला बैनर"):(step<0?"Previous banner":"Next banner"))+" · "+(index+1)+"/"+slides.length,
  onClick:()=>move(step),children:step<0?"‹":"›"},step))
 return {item:slides[index],index,events,controls}
}
function due102(c){
 if(c.status!=="active"||!c.code||!(c.value>0)||c.noExpiry||!validExpiry89(c))return false
 const days=qe(c.expiry)
 return days>=0&&days<7
}
function pack102(card){
 if(/starbucks|barista|coffee/i.test(card?.brand||""))return {items:["hd15","coins","fx18","hd13"],mid:"#256851",deep:"#041e18"}
 return merchantScene(card)||{items:["crate","tickets","coins","wallet"],mid:"#68368e",deep:"#1c102f"}
}
function sceneSrc102(i){return "/moments/"+(i===6?"rail.jpg":i+".webp")}
function Moment102({item}){
 const ref=k.useRef(null)
 const {moment,info,card}=item
 k.useLayoutEffect(()=>{
  let closed=false,stop
  const root=ref.current,src=sceneSrc102(moment),image=new Image()
  image.src=src
  Promise.all([import("/moments/index.js"),image.decode()]).then(([mod])=>{
   if(closed)return
   const amount="₹"+(moment===6?String(rs(card.value)):info.amountText)
   stop=mod.play94(root,mod.movie94(moment,card.brand,amount,info.expiryText.toUpperCase(),src),reduced91())
   root.dataset.loaded="yes"
  }).catch(()=>{if(!closed)root.replaceChildren()})
  return ()=>{closed=true;stop?.()}
 },[moment,card.brand,card.value,info.amountText,info.expiryText])
 return n.jsx("div",{className:"moment102",ref,"aria-hidden":true})
}
function cover102(item){
 if(!item)return
 if(item.summary)return item.summary===1?"linear-gradient(#182e57,#0c132b)":"linear-gradient(#741e47,#350a23)"
 if(item.weekly)return "linear-gradient("+item.weekly.top+","+item.weekly.bot+")"
 if(item.pack)return "radial-gradient(ellipse at 50% 42%,"+item.pack.mid+","+item.pack.deep+" 80%)"
 const key=item.studio?.key
 if(key==="rail")return "linear-gradient(#49181b,#271015)"
 const src=key?"/studio94/"+key+"-room.webp":sceneSrc102(item.moment)
 return 'linear-gradient(#0c0816d9,transparent 38%),url("'+src+'") center top/cover no-repeat'
}
function Props102({icons}){
 return n.jsx("div",{className:"props102","aria-hidden":true,children:icons.map((icon,i)=>n.jsx("img",{alt:"",src:"/props/"+icon+".webp"},i))})
}
function Week102({info,hi}){
 return n.jsxs(k.Fragment,{children:[
  n.jsx(Weekly95,{info,hi}),
  n.jsx(Props102,{icons:[["hd1","hd15","fx18","hd2"],["hd5","hd6","hd11","hd10"],["hd4","fx21","fx23","hd17"],["hd8","hd9","tickets","hd7"]][info.theme]})
 ]})
}
function Slide102({item,hi,copy,count}){
 if(item.weekly)return n.jsx(Week102,{info:item.weekly,hi})
 if(item.summary){
  const due=item.summary===2
  return n.jsxs("div",{className:"summary102","data-due":due,children:[
   n.jsx(Props102,{icons:due?["hd16","bell","hd13","tickets"]:["cash","wallet","hd12","coins"]}),
   n.jsxs("div",{className:"pass102",children:[
    n.jsx("small",{children:copy.tag}),
    n.jsx("strong",{children:copy.label}),
    n.jsx("span",{children:due?(hi?count+" वाउचर की अंतिम तारीख":count+(count===1?" card expiring":" cards expiring")):copy.title})
   ]})
  ]})
 }
 const c=item.card
 return n.jsxs(k.Fragment,{children:[
  item.studio?n.jsx(Studio94,{info:item.studio},item.studio.key):null,
  item.moment!=null?n.jsx(Moment102,{item}):null,
  n.jsxs("div",{className:"pack102",children:[
   item.pack?n.jsx(Props102,{icons:item.pack.items}):null,
   n.jsxs("div",{className:"copy102",children:[
    n.jsx("small",{children:c?c.brand:"CARD CRATE"}),
    n.jsx("strong",{children:c?Ee(c.value):(hi?"आपका शेल्फ़":"Your shelf")}),
    n.jsx("span",{children:c?(c.noExpiry?(hi?"कोई एक्सपायरी नहीं":"No expiry"):expiryLabel(qe(c.expiry),hi)):(hi?"वाउचर एक ही जगह":"Your vouchers in one place")})
   ]})
  ]})
 ]})
}
