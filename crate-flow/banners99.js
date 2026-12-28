function pick93(cards,day,events){
 const menu=[
 ["Coffee break","कॉफ़ी ब्रेक",/starbucks|cafe coffee|third wave|barista|blue tokai/i],
 ["Unbox a little joy","कुछ ख़ास खोलें",/amazon|flipkart|myntra|ajio|nykaa|croma/i],
 ["Dinner under the stars","छत पर डिनर",/zomato|swiggy|behrouz|biryani/i],
 ["Movie night","फ़िल्म की शाम",/bookmyshow|district|pvr|inox|cinepolis/i],
 ["City after dark","रात का सफ़र",/uber|ola rides|rapido|blusmart/i],
 ["Snack run","कुछ चटपटा",/blinkit|zepto|instamart|bigbasket/i],
 ["Chai by the window","सफ़र और चाय",/zomato|irctc|ixigo|makemytrip/i],
 ["A fresh start","नई शुरुआत",null]
 ];
 const date=new Date(day*86400000).toISOString().slice(0,10);
 const week=Math.floor((day+3)/7),weekday=(day+3)%7;
 const alternate=[
  ["First sip","पहली चुस्की"],["A little treat","ख़ुद के लिए"],["Rooftop flavours","छत पर दावत"],["Lights down","शो का समय"],["Your ride home","घर का सफ़र"],["Midnight bites","आधी रात का नाश्ता"],["The window seat","खिड़की वाली सीट"]
 ];
 const more=[
  ["A slow morning","सुकून की सुबह"],["Special delivery","ख़ास तोहफ़ा"],["Dinner is served","खाना तैयार है"],["Roll the credits","सिनेमा का जादू"],["After hours","शाम का सफ़र"],["Stock the fridge","स्नैक्स की बारी"],["One more chai","एक और चाय"]
 ];
 const event=events.find(e=>e.start<=date&&date<=e.end);
 const i=event?.scene??weekday;
 const match=menu[i][2];
 const [title,hi]=[menu,alternate,more][week%3][i]||menu[i];
 let card=null,nearest=Infinity;
 for(const c of cards){
  if(!match||c.status!=="active"||!c.code||!(c.value>0)||!match.test(c.brand)||/instamart/i.test(c.brand)&&i===2)continue;
  const days=c.noExpiry?999999:validExpiry89(c)?qe(c.expiry):NaN;
  if(days>=0&&days<nearest){nearest=days;card=c}
 }
 return {i,card,title:event?.title||title,hi:event?.hi||hi,style:event?.style??(week+weekday)%3,art:event?.art,day};
}
function Daily93({scene,hi,count}){
 const c=scene.card;
 const src="/props/day93-"+scene.i+".webp";
 const [light,setLight]=k.useState(time86);
 k.useEffect(()=>{
  function sync(){if(!document.hidden)setLight(time86())}
  const id=setInterval(sync,60000);
  document.addEventListener("visibilitychange",sync);
  return ()=>{clearInterval(id);document.removeEventListener("visibilitychange",sync)};
 },[]);
 const day=c&&!c.noExpiry?qe(c.expiry):null;
 const words=hi?scene.hi:scene.title;
 const sub=c?(day!==null&&day<=7?expiryLabel(day,hi):(hi?"उपलब्ध":"Available")):count?(hi?"मेरी शेल्फ़":"My shelf"):(hi?"पहला वाउचर जोड़ें":"Save your first card");
 const lite=reduced91()||navigator.connection?.saveData||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=3;
 return n.jsxs("div",{className:"daily93", "data-brand94":c?/^zomato/i.test(c.brand)?"zomato":"other":undefined,"data-look":scene.style,"data-light":light,"data-lite":lite?"yes":"no",children:[
  n.jsx("img",{alt:"",decoding:"async",src,onLoad:e=>{const img=e.currentTarget;img.style.setProperty("--fade94",Math.min(66,Math.max(28,100-50*img.naturalWidth/img.naturalHeight))+"%")},onError:e=>{if(e.currentTarget.src.startsWith("data:"))e.currentTarget.src="/props/day93-"+scene.i+".webp"}}),
  n.jsxs("div",{className:"copy93",children:[
   n.jsx("small",{children:c?c.brand:hi?"आज का पल":"TODAY’S EDIT"}),
   n.jsx("strong",{className:c?"amount93":"",children:c?Ee(c.value):words}),
   n.jsx("span",{children:c&&!(day!==null&&day<=7)?words:sub})
  ]})
 ]});
}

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
 const ref=k.useRef(null);
 k.useLayoutEffect(()=>{
 const host=ref.current,stage=host.closest(".showcase__stage"),button=stage?.querySelector("button.showcase__go");
 if(!button)return;
 const hero=host.closest(".hero42"),root=host.closest(".cached64")||hero;
 let ended=false,af=0,view=false,paint,prev=0,sec=0,pending=false,slow=0;
 const lite=reduced91();
 const make=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
 const visible=()=>!ended&&view&&!document.hidden&&!root.hasAttribute("inert")&&!hero.classList.contains("silk-hidden");
 const stop=()=>{cancelAnimationFrame(af);af=0;prev=0};
 function tick(now){
 af=0;if(!visible()||!paint)return;
 if(document.documentElement.classList.contains("nav69")){prev=0;af=requestAnimationFrame(tick);return}
 if(prev&&now-prev<(slow>5?47:30)){af=requestAnimationFrame(tick);return}
 if(prev&&now-prev>45)slow++;
 if(prev)sec=Math.min(7,sec+Math.min(90,now-prev)/640);
 prev=now;
 try{paint(sec)}catch{clean();return}
 if(sec<7)af=requestAnimationFrame(tick)
 }
 function resume(){
 if(!visible()){stop();return}
 if(!pending){pending=true;load().catch(()=>{if(!ended)clean()})}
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
 const w=Math.min(navigator.hardwareConcurrency<=4||document.documentElement.dataset.lite86==="yes"?720:1080,Math.max(540,Math.ceil(stage.clientWidth*devicePixelRatio/3)*3));
 const canvas=make(w,w*2/3),surface=document.createElement("div");surface.className="screen94";surface.append(canvas);
 const light=host.closest(".app")?.dataset.sky86;
 paint=mod.mount({...info,daypart:light&&light!=="auto"?light:time86()},canvas,images,make,surface);
 if(images.room){const backdrop=images.room.cloneNode();backdrop.alt="";surface.prepend(backdrop)}
 host.append(surface);
 sec=lite?6.4:0.5;paint(sec);
 host.dataset.ready="yes";stage.setAttribute("data-studio94","yes");
 if(visible()&&!lite)af=requestAnimationFrame(tick)
 }
 const observer=new IntersectionObserver(([entry])=>{view=entry.isIntersecting;resume()});
 const state=new MutationObserver(resume);
 function clean(){
 ended=true;stop();observer.disconnect();state.disconnect();document.removeEventListener("visibilitychange",resume);
 stage.removeAttribute("data-studio94");delete host.dataset.ready;host.querySelector(".screen94")?.remove();paint=null
 }
 observer.observe(host);state.observe(root,{attributes:true,attributeFilter:["inert"]});state.observe(hero,{attributes:true,attributeFilter:["class"]});
 document.addEventListener("visibilitychange",resume);
 return clean
 },[info.key,info.amountText,info.expiryText]);
 return n.jsx("div",{className:"studio94","aria-hidden":true,ref})
}
function StudioSlot94({card,day}){
 const info=selectStudio94(card,Math.floor((day+3)/7));
 return info?n.jsx(Studio94,{info},info.key):null
}
