function selectStudio94(card,day){
 if(!card||card.status!=="active"||!card.code||card.amountUnknown||!Number.isFinite(card.value)||card.value<=0||card.value>9999999)return null;
 const left=card.noExpiry?null:validExpiry89(card)?qe(card.expiry):NaN;
 if(left!==null&&(!Number.isFinite(left)||left<0))return null;
 const name=String(card.brand).toLowerCase().replace(/[^a-z0-9]/g,"").replace(/(?:egiftcard|giftcard|voucher)$/,"");
 const choices=new Map([["amazon","amazon"],["amazonpay","amazon"],["amazonin","amazon"],["flipkart","flip"],["myntra","myntra"],["swiggy","feast"],["uber","uber"],["bookmyshow","cinema"],["blinkit","sunrise"],["googleplay","play"],["googleplaystore","play"],["playstore","play"],["starbucks","coffee"],["zepto","zepto"],["zomato","rail"]]);
 let key=choices.get(name);
 if(!key)return null;
 if(day%2)key=key==="flip"?"unbox":key==="amazon"?"parcel":key;
 const amountText=card.value.toLocaleString("en-IN",{maximumFractionDigits:2});
 if(amountText.length>10||Number(amountText.replace(/,/g,""))!==card.value)return null;
 return {key,amountText,expiryText:left===null?"No expiry":left===0?"Ends today":left===1?"1 day left":left<=999?left+" days left":card.expiry,urgent:left===0};
}
function Studio94({info}){
 const ref=k.useRef(null);
 k.useLayoutEffect(()=>{
 const host=ref.current,stage=host.closest(".showcase__stage"),button=stage?.querySelector("button.showcase__go");
 if(!button)return;
 const hero=host.closest(".hero42"),root=host.closest(".cached64")||hero;
 let ended=false,af=0,view=true,paint,prev=0,sec=0,pending=false,slow=0;
 const lite=reduced91()||matchMedia("(prefers-reduced-motion: reduce)").matches;
 const make=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
 const visible=()=>!ended&&view&&!document.hidden&&!root.hasAttribute("inert")&&!hero.classList.contains("silk-hidden");
 const stop=()=>{cancelAnimationFrame(af);af=0;prev=0};
 function tick(now){
 af=0;if(!visible()||!paint)return;
 if(document.documentElement.classList.contains("nav69")){prev=0;af=requestAnimationFrame(tick);return}
 if(prev&&now-prev<(slow>5?32:15)){af=requestAnimationFrame(tick);return}
 if(prev&&now-prev>45)slow++;
 if(prev)sec=Math.min(7,sec+Math.min(70,now-prev)/1000);
 prev=now;
 try{paint(sec)}catch{clean();return}
 if(sec<7)af=requestAnimationFrame(tick)
 }
 function resume(){
 if(!visible()){stop();return}
 if(!pending){pending=true;load().catch(clean)}
 else if(!af&&paint&&!lite&&sec<7)af=requestAnimationFrame(tick)
 }
 async function load(){
 const mod=await import("/studio94/"+info.key+".js");
 if(ended)return;
 const images={};
 await Promise.all(mod.keys.map(async key=>{
 const img=new Image();img.src="/studio94/"+info.key+"-"+key+".webp";await img.decode();images[key]=img
 }));
 if(ended)return;
 const w=Math.min(navigator.hardwareConcurrency<=4?660:960,Math.max(480,Math.ceil(stage.clientWidth*devicePixelRatio/3)*3));
 const canvas=make(w,w*2/3),surface=document.createElement("div");surface.className="screen94";surface.append(canvas);
 const light=host.closest(".app")?.dataset.sky86;
 paint=mod.mount({...info,daypart:light&&light!=="auto"?light:time86()},canvas,images,make,surface);
 host.replaceChildren(surface);
 sec=lite?6.4:0;paint(sec);
 host.dataset.ready="yes";stage.setAttribute("data-studio94","yes");
 if(visible()&&!lite)af=requestAnimationFrame(tick)
 }
 const observer=new IntersectionObserver(([entry])=>{view=entry.isIntersecting;resume()});
 const state=new MutationObserver(resume);
 function clean(){
 ended=true;stop();observer.disconnect();state.disconnect();document.removeEventListener("visibilitychange",resume);
 stage.removeAttribute("data-studio94");delete host.dataset.ready;host.replaceChildren();paint=null
 }
 observer.observe(host);state.observe(root,{attributes:true,attributeFilter:["inert"]});state.observe(hero,{attributes:true,attributeFilter:["class"]});
 document.addEventListener("visibilitychange",resume);
 return clean
 },[info.key,info.amountText,info.expiryText]);
 return n.jsx("div",{className:"studio94","aria-hidden":true,ref})
}
function StudioSlot94({card,day}){
 const info=selectStudio94(card,day);
 return info?n.jsx(Studio94,{info},info.key):null
}
