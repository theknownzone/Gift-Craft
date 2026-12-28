function useDeck102(cards,day,root,disabled,hi){
 const week=Math.floor((day+3)/7)
 const festive=day>=Date.UTC(2026,11,26)/86400000&&day<Date.UTC(2027,0,6)/86400000
 const period=week+":"+festive
 const prefs=useLayout106()
 const slides=k.useMemo(()=>{
  const list=lineup106(cards,day,prefs)
  if(festive)list.push(null)
  list.push({id:"shelf",summary:0})
  if(list.some(x=>x?.card))list.push({id:"balance",summary:1})
  list.push({id:"weekly",weekly:pickWeekly95([],day)})
  return list
 },[cards,day,festive,prefs])
 k.useEffect(()=>{
  const preview=e=>set({id:e.detail,period,manual:true})
  window.addEventListener("crate-preview",preview)
  return ()=>window.removeEventListener("crate-preview",preview)
 },[period])
 const [pick,set]=k.useState(null),gesture=k.useRef(null),block=k.useRef(0)
 const index=pick?.period===period?Math.max(0,slides.findIndex(s=>(s?.id??"season")===pick.id)):0
 const move=k.useCallback((step,manual=true)=>{
  if(manual)lr("category104")
  const next=slides[(index+step+slides.length)%slides.length]
  set({id:next?.id??"season",period,manual})
 },[slides,index,period])
 k.useEffect(()=>{
  if(disabled||prefs.delay===0)return
  const el=root.current,media=matchMedia("(prefers-reduced-motion: reduce)")
  if(!el)return
  let timer
  const sync=()=>{
   clearTimeout(timer)
   if(document.hidden||media.matches||document.documentElement.dataset.motion==="reduced"||el.closest("[inert],.main--veiled")||el.matches(".silk-hidden,.offstage"))return
   timer=setTimeout(()=>{
    if(gesture.current||el.querySelector("input:focus,button:focus-visible")||document.querySelector("dialog[open],[aria-modal=true]")){sync();return}
    move(1,false)
   },Math.max(pick?.manual?10000:0,slides[index]?.moment!=null?7600:0,(prefs.delay||7)*1000))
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
 },[disabled,move,pick,root,slides,index,prefs.delay])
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
 return {item:slides[index],index,events,controls,wide:slides.some(x=>x?.studio||x?.moment!=null)}
}
