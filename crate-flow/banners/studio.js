function selectStudio94(card,week){
 if(!card||card.status!=="active"||!card.code||card.amountUnknown||!Number.isFinite(card.value)||card.value<=0||card.value>9999999)return null;
 const left=card.noExpiry?null:validExpiry89(card)?qe(card.expiry):NaN;
 if(left!==null&&(!Number.isFinite(left)||left<0))return null;
 const name=String(card.brand).toLowerCase().replace(/[^a-z0-9]/g,"").replace(/(?:egiftcard|giftcard|voucher)$/,"");
 const choices=new Map([["amazon","amazon"],["amazonpay","amazon"],["amazonin","amazon"],["flipkart","flip"],["myntra","myntra"],["swiggy","feast"],["uber","uber"],["bookmyshow","cinema"],["blinkit","sunrise"],["googleplay","play"],["googleplaystore","play"],["playstore","play"],["starbucks","coffee"],["zepto","zepto"],["zomato","rail"]]);
 let key=choices.get(name);
 if(!key)return null;
 if(week%2)key=key==="flip"?"unbox":key==="amazon"?"parcel":key;
 if(ai!=="INR")return null;
 const amountText=rs(card.value).toLocaleString("en-IN",{maximumFractionDigits:2});
 if(amountText.length>10||Math.round(Number(amountText.replace(/,/g,""))*ti)!==card.value)return null;
 return {key,amountText,expiryText:left===null?"No expiry":left===0?"Ends today":left===1?"1 day left":left<=999?left+" days left":card.expiry,urgent:left===0};
}
function Studio94({info}){
 const still=useStill106()
 const ref=k.useRef(null);
 k.useLayoutEffect(()=>{
 const host=ref.current,stage=host.closest(".showcase__stage"),button=stage?.querySelector("button.showcase__go");
 if(!button)return;
 delete host.nextElementSibling.dataset.failed
 const hero=host.closest(".hero42"),root=host.closest(".cached64")||hero;
 let ended=false,af=0,view=false,paint,prev=0,sec=0,pending=false,slow=0;
 const lite=still;
 const make=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
 const visible=()=>!ended&&view&&!document.hidden&&!root.hasAttribute("inert")&&!hero.classList.contains("silk-hidden");
 const stop=()=>{cancelAnimationFrame(af);af=0;prev=0};
 function tick(now){
 af=0;if(!visible()||!paint)return;
 if(document.documentElement.classList.contains("nav69")){prev=0;af=requestAnimationFrame(tick);return}
 if(prev&&now-prev<(slow>5?47:30)){af=requestAnimationFrame(tick);return}
 if(prev&&now-prev>45)slow++;
 if(prev)sec=Math.min(7,sec+Math.min(110,now-prev)/(sec<2.8?690:965));
 prev=now;
 try{paint(sec)}catch{host.nextElementSibling.dataset.failed="yes";clean();return}
 if(sec<7)af=requestAnimationFrame(tick)
 }
 function resume(){
 if(!visible()){stop();return}
 if(!pending){pending=true;load().catch(()=>{if(!ended){host.nextElementSibling.dataset.failed="yes";clean()}})}
 else if(!af&&paint&&!lite&&sec<7)af=requestAnimationFrame(tick)
 }
 async function load(){
 const {mod,images}=await assets110(info.key)
 if(ended)return
 // Draw at physical screen density. Cap the moving surface independently of the source.
 const limited=document.documentElement.dataset.lite86==="yes"||navigator.deviceMemory<=2
 const w=Math.min(limited?1080:1920, Math.max(720,Math.ceil(stage.clientWidth*devicePixelRatio/3)*3))
 const canvas=make(w,w*2/3),surface=document.createElement("div");surface.className="screen94";surface.dataset.scene111=info.key;surface.append(canvas);
 paint=mod.mount({...info,daypart:info.daypart||story112(info.key,new Date().getHours(),0,0).daypart,lettering:lettering112(info.copy)},canvas,images,make,surface);

 host.append(surface);
 sec=lite?6.4:info.key==="feast"?0:0.5;paint(sec);
 delete host.nextElementSibling.dataset.failed;host.dataset.ready="yes";stage.setAttribute("data-studio94","yes");
 if(visible()&&!lite)af=requestAnimationFrame(tick)
 }
 const observer=new IntersectionObserver(([entry])=>{view=entry.isIntersecting;resume()});
 const state=new MutationObserver(resume);
 function clean(){
 ended=true;stop();observer.disconnect();state.disconnect();document.removeEventListener("visibilitychange",resume);
 stage.removeAttribute("data-studio94");delete host.dataset.ready;host.querySelector(".screen94")?.remove();paint=null
 }
 view=host.getBoundingClientRect().top<innerHeight;resume();
 observer.observe(host);state.observe(root,{attributes:true,attributeFilter:["inert"]});state.observe(hero,{attributes:true,attributeFilter:["class"]});
 document.addEventListener("visibilitychange",resume);
 return clean
 },[info.key,info.amountText,info.expiryText,info.daypart,info.midnight,JSON.stringify(info.copy),still]);
 return n.jsx("div",{className:"studio94","aria-hidden":true,ref})
}
function StudioSlot94({card,day}){
 const info=selectStudio94(card,Math.floor((day+3)/7));
 return info?n.jsx(Studio94,{info},info.key):null
}

// Reuse decoded assets only. Each instance owns its canvas, time and voucher.
const ready110=new Map()
function assets110(name){
 let entry=ready110.get(name)
 if(!entry){
  entry=import("/studio94/"+name+".js").then(async mod=>{
   const images={}
   await Promise.all(mod.keys.map(async key=>{
    const img=new Image()
    img.src="/studio94/"+name+"-"+key+".webp"
    await img.decode()
    images[key]=img
   }))
   return {mod,images}
  })
  entry.catch(()=>{if(ready110.get(name)===entry)ready110.delete(name)})
 }
 ready110.delete(name)
 ready110.set(name,entry)
 const limit=navigator.deviceMemory<=4||document.documentElement.dataset.lite86==="yes"?2:3
 while(ready110.size>limit)ready110.delete(ready110.keys().next().value)
 return entry
}

// Only replace the painted word inside its existing reveal, tilt and colour layers.
function lettering112(copy={}){
 const measured=new Map()
 return (ctx,brand,key,x,y,color)=>{
  const word=copy[key]
  if(!word)return false
  const serif=brand!=="uber"&&brand!=="zepto"
  const compact=brand==="feast"
  const width=compact?228:brand==="zepto"?389:brand==="uber"?418:415
  const height=compact?68:brand==="zepto"?80:93
  ctx.save()
  ctx.font=serif?'italic bold 112px Georgia, serif':'900 112px Gabarito, sans-serif'
  ctx.textAlign="center";ctx.textBaseline="alphabetic"
  const text=brand==="zepto"?word.toUpperCase():word
  let metrics=measured.get(text)
  if(!metrics){
   const m=ctx.measureText(text),w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight||m.width
   const h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent||105
   const sy=Math.min(height/h,width/w*1.42,1.2)
   metrics=[Math.min(width/w,sy*1.16),sy,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2||0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2||34]
   measured.set(text,metrics)
  }
  ctx.translate(x,y);ctx.scale(metrics[0],metrics[1]);ctx.fillStyle=color
  ctx.fillText(text,metrics[2],metrics[3]);ctx.restore()
  return true
 }
}
