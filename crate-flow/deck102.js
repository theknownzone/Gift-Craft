function useDeck102(cards,day,root,disabled,hi){
 const week=Math.floor((day+3)/7)
 const festive=day>=Date.UTC(2026,11,26)/86400000&&day<Date.UTC(2027,0,6)/86400000
 const period=week+":"+festive
 const slides=k.useMemo(()=>{
  const seen=new Set()
  const animated=[],regular=[]
  for(const card of cards){
   if(card.status!=="active"||!card.code||!(card.value>0)||!card.brand||(!card.noExpiry&&(!validExpiry89(card)||qe(card.expiry)<0)))continue
   const brand=card.brand.toLowerCase()
   if(seen.has(brand))continue
   seen.add(brand)
   const art=[/coffee|starbucks|barista/,/amazon|flipkart|myntra|ajio/,/zomato|swiggy|domino|kfc/,/movie|bookmyshow|pvr|inox/,/ola|uber|rapido/,/zepto|blinkit|instamart/,/irctc|ixigo|train/].findIndex(re=>re.test(brand))
   const studio=selectStudio94(card,week)
   const group=studio?animated:regular
   group.push({id:card.id,card,studio,art:art<0?7:art})
  }
  const result=[null]
  if(festive)result.push({id:"weekly",weekly:pickWeekly95(cards,day)})
  if(animated.length||regular.length)result.push({id:"balance",summary:1})
  if(cards.some(due102))result.push({id:"due",summary:2})
  result.push(...animated,...regular.slice(0,6))
  if(result.length===1)result.push({id:"overview",art:[2,1,5,3][week%4]})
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
   },pick?.manual?10000:6500)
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
 },[disabled,move,pick,root])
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
function cover102(item){
 if(!item)return
 if(item.summary)return item.summary===1?"linear-gradient(#182e57,#0c132b)":"linear-gradient(#741e47,#350a23)"
 if(item.weekly)return "linear-gradient("+item.weekly.top+","+item.weekly.bot+")"
 const key=item.studio?.key
 if(key==="rail")return "linear-gradient(#49181b,#271015)"
 const src=key?"/studio94/"+key+"-room.webp":"/props/deck102-"+item.art+".webp"
 return 'linear-gradient(#0c0816d9,transparent 38%),url("'+src+'") center top/cover no-repeat'
}
function Props102({icons}){
 return n.jsx("div",{className:"props102","aria-hidden":true,children:icons.map((icon,i)=>n.jsx("img",{alt:"",src:"/props/"+icon+".webp"},i))})
}
function Week102({info,hi}){
 return n.jsxs(k.Fragment,{children:[
  n.jsx(Weekly95,{info,hi}),
  n.jsx(Props102,{icons:[["hd1","hd2"],["hd5","hd10"],["hd4","hd17"],["hd8","hd7"]][info.theme]})
 ]})
}
function Slide102({item,hi,copy,count}){
 if(item.weekly)return n.jsx(Week102,{info:item.weekly,hi})
 if(item.summary){
  const due=item.summary===2
  return n.jsxs("div",{className:"summary102","data-due":due,children:[
   n.jsx(Props102,{icons:due?["hd16","tickets"]:["cash","coins"]}),
   n.jsxs("div",{className:"pass102",children:[
    n.jsx("small",{children:copy.tag}),
    n.jsx("strong",{children:copy.label}),
    n.jsx("span",{children:due?(hi?count+" वाउचर की अंतिम तारीख":count+(count===1?" card expiring":" cards expiring")):copy.title})
   ]})
  ]})
 }
 const c=item.card
 return n.jsxs(n.Fragment,{children:[
  item.studio?n.jsx(Studio94,{info:item.studio},item.studio.key):null,
  n.jsxs("div",{className:"art102",children:[
    n.jsx("img",{src:"/props/deck102-"+item.art+".webp",alt:"",decoding:"async"}),
    n.jsxs("div",{children:[
     n.jsx("small",{children:c?(hi?"मेरा वाउचर":"MY VOUCHER"):"CARD CRATE"}),
     n.jsx("strong",{children:c?c.brand:(hi?"आपका शेल्फ़":"Your shelf")}),
     n.jsx("span",{children:c?Ee(c.value):(hi?"वाउचर एक ही जगह":"Your vouchers in one place")})
    ]})
   ]})
  ]})
}
