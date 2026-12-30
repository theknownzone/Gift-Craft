function lineup106(cards,day,round=0,hi=false,hour=new Date().getHours()){
 const week=Math.floor((day+3)/7),seen=new Set(),list=[]
 const eligible=[]
 for(const card of cards){
  if(card.status!=="active"||!card.code||card.amountUnknown||!Number.isFinite(card.value)||card.value<=0||!card.brand)continue
  const days=card.noExpiry?Infinity:validExpiry89(card)?qe(card.expiry):-1
  if(days>=0)eligible.push({card,days})
 }
 const relevant=hour<5||hour>=21?["bookmyshow","swiggy","zepto"]:hour<12?["starbucks","blinkit","zepto"]:hour<15?["swiggy","zomato"]:hour<18?["starbucks","zepto","blinkit"]:["uber","bookmyshow","swiggy"]
 const rank=x=>Number(!relevant.includes(x.card.brand.trim().toLowerCase()))
 eligible.sort((a,b)=>(Math.min(a.days,b.days)<=7?0:rank(a)-rank(b))||a.days-b.days)
 for(const {card} of eligible){
  const name=card.brand.trim().toLowerCase().replace(/[\s_-]+/g,"")
  if(!name||seen.has(name))continue
  seen.add(name)
  const id="brand:"+card.id,info=selectStudio94(card,week)
  const styles={classic:{classic:true}}
  if(info&&!hi){
   Object.assign(info,story112(info.key,hour,day,round))
   styles.studio={studio:info}
   const alt=selectStudio94(card,week+1)
   if(alt&&alt.key!==info.key)styles.extra={studio:{...alt,...story112(alt.key,hour,day,round)}}
   const moment=["coffee","flip","feast","cinema","uber","zepto","rail"].indexOf(info.key==="unbox"?"flip":info.key)
   if(moment>=0&&(moment!==6||Number.isInteger(rs(card.value))))styles.moments={moment,info}
  }
  // Begin with the original campaign. Stagger the other designs and
  // rotate on subsequent passes, without changing the order of brands.
  const keys=Object.keys(styles)
  const offset=list.length%keys.length
  const style=styles.studio&&info.key==="feast"?"studio":keys[((offset+round)%keys.length+keys.length)%keys.length]
  list.push({id,card,style,...styles[style]})
 }
 return list
}
function clock106(){
 let worker,token=0,alarm,fire,deadline
 function fallback(){
  worker?.terminate();worker=null
  if(fire)alarm=setTimeout(fire,Math.max(0,deadline-performance.now()))
 }
 try{
  worker=new Worker("/banners/clock.js")
  worker.onmessage=e=>{if(e.data===token)fire?.()}
  worker.onerror=e=>{e.preventDefault();fallback()}
 }catch{fallback()}
 function stop(){
  fire=null;clearTimeout(alarm);token++
  worker?.postMessage({token,delay:0})
 }
 return {stop,start(callback,delay){
  stop()
  deadline=performance.now()+delay
  fire=()=>{stop();callback()}
  if(worker)worker.postMessage({token,delay})
  else fallback()
 },close(){stop();worker?.terminate()}}
}
function preload106(slide){
 if(!slide||document.hidden||navigator.connection?.saveData||reduced91()||document.documentElement.dataset.lite86==="yes")return
 let image
 const id=setTimeout(()=>{
  if(document.hidden)return
  const key=slide.studio?.key
  if(key){assets110(key).catch(()=>{});return}
  if(slide.moment!=null)import("/moments/index.js").catch(()=>{})
  const src=key&&key!=="rail"?"/studio94/"+key+"-room.webp":slide.moment!=null?sceneSrc102(slide.moment):null
  if(src){image=new Image();image.src=src;image.decode().catch(()=>{})}
 },180)
 return ()=>{clearTimeout(id);image=null}
}
// Repaint a mounted scene at its resting frame if the user changes motion settings.
function useStill106(){
 const [still,setStill]=k.useState(reduced91)
 k.useEffect(()=>{
  const media=matchMedia("(prefers-reduced-motion: reduce)")
  const sync=()=>setStill(reduced91())
  const observer=new MutationObserver(sync)
  observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-motion"]})
  media.addEventListener("change",sync)
  sync()
  return ()=>{observer.disconnect();media.removeEventListener("change",sync)}
 },[])
 return still
}

// Use wall time for words even when the user pins a different sky.
function slot112(h){
 return h<5||h>=21?5:h<10?0:h<12?1:h<15?2:h<18?3:4
}
function express112(h,hi){
 return (hi?["नाश्ता एक्सप्रेस","ब्रंच एक्सप्रेस","लंच एक्सप्रेस","चाय एक्सप्रेस","डिनर एक्सप्रेस","नाइट एक्सप्रेस"]:
 ["Breakfast Express","Brunch Express","Lunch Express","Chai Express","Dinner Express","Night Express"])[slot112(h)]
}
function story112(key,h,day,round){
 const i=slot112(h),alt=(day+round)%2!==0
 const choose=(a,b)=>alt&&b?b:a
 const lines={
  feast:["Breakfast","Brunch","Lunch","Snack","Dinner","Late Night"],
  cinema:["Today?","Today?","Matinee?","Matinee?","Tonight?","Late Show?"],
  coffee:["First Sip","Coffee Break","Midday Brew","Coffee Break","Slow Sips","Late Brew"],
  uber:["Early Ride","Next Stop","City Ride","Next Stop","City Lights","Night Ride"],
  zepto:["Morning","Extra","Lunch","Extra","Evening",h===0?"Midnight":"Late Night"]
 }
 const moments={
  coffee:["FIRST/SIP","BREW/BREAK","MIDDAY/BREW","COFFEE/BREAK","SLOW/SIPS","LATE/BREW"],
  cinema:["PICK A/SHOW","MOVIE/PLANS","BIG SCREEN/MATINEE","PICK A/SHOW","MOVIE/NIGHT","LATE/SHOW"],
  uber:["EARLY/RIDE","NEXT/STOP","CITY/RIDE","ON THE/MOVE","CITY/LIGHTS","NIGHT/RIDE"],
  zepto:["SNACK/BREAK","SNACK/TIME","LUNCH/CRUNCH","SNACK/BREAK","EVENING/CRUNCH",h===0?"MIDNIGHT/CRUNCH":"LATE/BITES"]
 }
 const text=lines[key]?.[i]
 let words=moments[key]?.[i]
 if(alt&&words&&h!==0)words=({coffee:"TAKE A/BREAK",cinema:"WHAT’S/ON?",uber:"WHERE/TO?",zepto:"SNACK/STASH"})[key]||words
 const copy={}
 if(key==="feast")copy.time=choose(text,["Morning","Brunch","Midday","Afternoon","Evening","Late Night"][i])
 if(key==="cinema")copy.bottom=choose(text,"Plans?")
 if(key==="zepto")copy.night=h===0?text:choose(text,"Extra")
 if(key==="coffee"||key==="uber"){
  const [top,bottom]=choose(text,key==="coffee"?"Coffee Break":"Next Stop").split(" ")
  copy.top=top;copy.bottom=bottom
 }
 return {copy,words:words?.split("/"),midnight:h===0,daypart:h<5||h>=21?"night":h<12?"morning":h<17?"afternoon":"evening"}
}
function ending112(card,hi){
 if(!card||card.noExpiry||!validExpiry89(card))return ""
 const d=qe(card.expiry)
 return d===0?(hi?"आज आखिरी दिन":"Ends today"):d===1?(hi?"कल आखिरी दिन":"Ends tomorrow"):""
}
