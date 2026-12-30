function useDeck102(cards,day,root,disabled,hi){
 const week=Math.floor((day+3)/7)
 const festive=day>=Date.UTC(2026,11,26)/86400000&&day<Date.UTC(2027,0,6)/86400000
 const period=week+":"+festive
 const [pick,set]=k.useState(null),gesture=k.useRef(null),block=k.useRef(0)
 const round=pick?.period===period?pick.round:0
 const clock=k.useRef(null),turn=k.useRef(null)
 k.useEffect(()=>{
  clock.current=clock106()
  return ()=>{reset107(gesture);clock.current.close();turn.current?.cancel()}
 },[])
 const [hour,setHour]=k.useState(()=>new Date().getHours())
 k.useEffect(()=>{
  let alarm
  function refresh(){
   clearTimeout(alarm)
   if(document.hidden)return
   const now=new Date(),next=new Date(now)
   setHour(now.getHours())
   next.setHours(now.getHours()+1,0,0,100)
   alarm=setTimeout(refresh,Math.max(100,next-now))
  }
  refresh()
  window.addEventListener("focus",refresh)
  document.addEventListener("visibilitychange",refresh)
  return ()=>{clearTimeout(alarm);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh)}
 },[])
 const slides=k.useMemo(()=>{
  const list=lineup106(cards,day,round,hi,hour)
  addReels110(list,round,day)
  if(festive&&list.length)list.push(null)
  list.push({id:"shelf",summary:0})
  if(list.some(x=>x?.card))list.push({id:"balance",summary:1})
  list.push({id:"weekly",weekly:pickWeekly95([],day)})
  return list
 },[cards,day,festive,round,hi,hour])
 const index=pick?.period===period?Math.max(0,slides.findIndex(s=>(s?.id??"season")===pick.id)):0
 const item=slides[index]
 k.useLayoutEffect(()=>{
  reset107(gesture)
  const host=root.current
  if(!host||disabled){turn.current?.cancel();return}
  return reveal106(host,item,turn)
 },[index,round,disabled,item?.style,item?.id,root])
 k.useEffect(()=>{
  if(disabled)return
  const ahead=preload106(slides[(index+1)%slides.length])
  const back=navigator.deviceMemory<=4?null:preload106(slides[(index+slides.length-1)%slides.length])
  return ()=>{ahead?.();back?.()}
 },[slides,index,disabled])
 const move=k.useCallback((step,manual=true)=>{
  const host=root.current
  if(!host||turn.current||disabled||document.hidden)return
  if(manual){
   try{Mv("swipe")}catch{}
   try{swipe107()}catch{}
  }
  const pos=index+step
  const next=slides[(pos+slides.length)%slides.length]
  const nextRound=round+(pos<0?-1:pos>=slides.length?1:0)
  const target={id:next?.id??"season",period,manual,round:nextRound}
  leave106(host,step,turn,()=>set(target))
 },[slides,index,period,round,root,disabled])
 k.useEffect(()=>{
  if(disabled)return
  const el=root.current,media=matchMedia("(prefers-reduced-motion: reduce)")
  if(!el)return
  const timer=clock.current
  const sync=()=>{
   timer.stop()
   if(document.hidden||media.matches||el.closest("[inert]")||el.matches(".silk-hidden,.offstage"))reset107(gesture)
   if(document.hidden||media.matches||document.documentElement.dataset.motion==="reduced"||el.closest("[inert],.main--veiled")||el.matches(".silk-hidden,.offstage"))return
   timer.start(()=>{
    if(gesture.current||el.querySelector("input:focus,button:focus-visible")||document.querySelector("dialog[open],[aria-modal=true]")){sync();return}
    move(1,false)
   },Math.max(pick?.manual?10000:0,slides[index]?.moment!=null?7600:0,7000))
  }
  const observer=new MutationObserver(sync)
  observer.observe(el,{attributes:true,attributeFilter:["class"]})
  observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-motion"]})
  const panel=el.closest(".cached64")
  if(panel)observer.observe(panel,{attributes:true,attributeFilter:["inert"]})
  document.addEventListener("visibilitychange",sync)
  media.addEventListener("change",sync)
  sync()
  return ()=>{timer.stop();observer.disconnect();document.removeEventListener("visibilitychange",sync);media.removeEventListener("change",sync)}
 },[disabled,move,pick,root,slides,index])
 if(disabled)return {}
 const events={
  onPointerDown:e=>{
   if(!e.isPrimary||e.button!==0||turn.current)return
   reset107(gesture)
   block.current=0
   const stage=e.currentTarget
   gesture.current={started:e.timeStamp,id:e.pointerId,x:e.clientX,y:e.clientY,stage,width:stage.clientWidth,art:stage.querySelector(".pass107")||stage.firstElementChild}
  },
  onPointerMove:e=>{
   const p=gesture.current
   if(!p||p.id!==e.pointerId)return
   const dx=e.clientX-p.x,dy=e.clientY-p.y
   if(!p.locked){
    if(Math.max(Math.abs(dx),Math.abs(dy))<7)return
    if(Math.abs(dx)<Math.abs(dy)*1.3){reset107(gesture);return}
    p.locked=true
    if(p.stage.setPointerCapture){
     try{p.stage.setPointerCapture(p.id)}catch{}
    }
   }
   if(!p.art||reduced91()||document.documentElement.dataset.lite86==="yes")return
   p.dx=dx
   if(!p.frame)p.frame=requestAnimationFrame(()=>{p.frame=0;draw107(p)})
  },
  onPointerCancel:()=>reset107(gesture),
  onLostPointerCapture:e=>{if(gesture.current?.id===e.pointerId&&e.target===e.currentTarget)reset107(gesture)},
  onPointerUp:e=>{
   const p=gesture.current
   if(!p||p.id!==e.pointerId)return
   const dx=e.clientX-p.x,dy=e.clientY-p.y
   if(p.locked||Math.abs(dx)>40)block.current=performance.now()+400
   if(commit110(dx,dy,e.timeStamp-p.started,p.width)&&!turn.current&&!document.hidden){
    block.current=performance.now()+400
    reset107(gesture)
    move(dx<0?1:-1)
   }else reset107(gesture)
  },
  onClickCapture:e=>{if(e.detail&&performance.now()<block.current){e.preventDefault();e.stopPropagation()}},
  onKeyDown:e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1)}}
 }
 const controls=[-1,1].map(step=>n.jsx("button",{type:"button",className:"step102","data-dir":step,
  "aria-label":(hi?(step<0?"पिछला बैनर":"अगला बैनर"):(step<0?"Previous banner":"Next banner"))+" · "+(index+1)+"/"+slides.length,
  onClick:()=>move(step),children:step<0?"‹":"›"},step))
 return {item:slides[index],index,events,controls}
}
