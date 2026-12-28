function useDeck102(cards,day,root,disabled,hi){
 const week=Math.floor((day+3)/7)
 const festive=day>=Date.UTC(2026,11,26)/86400000&&day<Date.UTC(2027,0,6)/86400000
 const period=week+":"+festive
 const slides=k.useMemo(()=>{
  const main=festive?null:pickWeekly95(cards,day).card
  const seen=new Set(main?[main.brand.toLowerCase()]:[])
  const result=[null]
  for(const card of cards){
   if(card.status!=="active"||!card.code||!(card.value>0)||!card.brand||(!card.noExpiry&&(!validExpiry89(card)||qe(card.expiry)<0)))continue
   const brand=card.brand.toLowerCase()
   if(seen.has(brand))continue
   seen.add(brand)
   const art=[/coffee|starbucks|barista/,/amazon|flipkart|myntra|ajio/,/zomato|swiggy|domino|kfc/,/movie|bookmyshow|pvr|inox/,/ola|uber|rapido/,/zepto|blinkit|instamart/,/irctc|ixigo|train/].findIndex(re=>re.test(brand))
   result.push({id:card.id,card,art:art<0?7:art})
   if(result.length===7)break
  }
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
function Slide102({item,hi}){
 const c=item.card
 return n.jsxs("div",{className:"art102",children:[
  n.jsx("img",{src:"/props/deck102-"+item.art+".webp",alt:"",decoding:"async"}),
  n.jsxs("div",{children:[
   n.jsx("small",{children:c?(hi?"मेरा वाउचर":"MY VOUCHER"):"CARD CRATE"}),
   n.jsx("strong",{children:c?c.brand:(hi?"आपका शेल्फ़":"Your shelf")}),
   n.jsx("span",{children:c?Ee(c.value):(hi?"वाउचर एक ही जगह":"Your vouchers in one place")})
  ]})
 ]})
}
