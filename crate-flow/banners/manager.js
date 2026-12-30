function lineup106(cards,day,round=0,hi=false,hour=new Date().getHours()){
 const week=Math.floor((day+3)/7),seen=new Set(),list=[]
 const eligible=[]
 for(const card of cards){
  if(card.status!=="active"||!card.code||card.amountUnknown||!Number.isFinite(card.value)||card.value<=0||!card.brand)continue
  const days=card.noExpiry?Infinity:validExpiry89(card)?qe(card.expiry):-1
  if(days>=0)eligible.push({card,days})
 }
 const relevant=hour<5||hour>=21?["bookmyshow","swiggy"]:hour<12?["starbucks","blinkit","zepto"]:hour<17?["swiggy","zomato"]:["uber","bookmyshow","swiggy"]
 const rank=x=>Number(!relevant.includes(x.card.brand.trim().toLowerCase()))
 eligible.sort((a,b)=>(Math.min(a.days,b.days)<=7?0:rank(a)-rank(b))||a.days-b.days)
 for(const {card} of eligible){
  const name=card.brand.trim().toLowerCase().replace(/[\s_-]+/g,"")
  if(!name||seen.has(name))continue
  seen.add(name)
  const id="brand:"+card.id,info=selectStudio94(card,week)
  const styles={classic:{classic:true}}
  if(info&&!hi){
   styles.studio={studio:info}
   const alt=selectStudio94(card,week+1)
   if(alt&&alt.key!==info.key)styles.extra={studio:alt}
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
