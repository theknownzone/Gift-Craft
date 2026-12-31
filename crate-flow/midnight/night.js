// Same IST day index used by the Home deck. No network clock or per-frame JS.
function night117(day){return day>=Date.UTC(2026,11,31)/86400000&&day<Date.UTC(2027,0,6)/86400000}
function Sparks117({brand=""}){
 const tint=/nykaa|zepto/i.test(brand)?"#ff92df":/flipkart|croma|makemytrip/i.test(brand)?"#8deaff":/blinkit|swiggy/i.test(brand)?"#ffe069":"#ffbb85"
 return n.jsx("div",{className:"sparks117"+(brand?" side117":""),"aria-hidden":true,style:{"--t117":tint},
 children:[0,1,2].map(j=>n.jsx("svg",{viewBox:"0 0 120 120",fill:"none",children:Array.from({length:32},(_,i)=>{
   const angle=i*Math.PI/16,dx=Math.cos(angle),dy=Math.sin(angle),outer=36+(i*17%21)
   return n.jsx("path",{d:"M"+(60+dx*13)+" "+(60+dy*13)+" L"+(60+dx*outer)+" "+(60+dy*outer),stroke:i%3?"currentColor":"#fff4c6",strokeWidth:i%2?.8:1.5,strokeDasharray:i%3?"19 3 5 3 1":"2 3",strokeLinecap:"round"},i)
 })},j))})
}
function Gift117(){
 return n.jsxs("div",{className:"gift117","aria-hidden":true,children:[
  n.jsx("i",{className:"base117"}),n.jsx("i",{className:"light117"}),
  ...["violet","rose","amber"].map(c=>n.jsx("i",{className:"ticket117 "+c},c)),
  n.jsx("i",{className:"front117"}),n.jsx("i",{className:"lid117"}),
  ...[0,1,2,3,4].map(i=>n.jsx("b",{className:"star117",children:"✦"},i))]})
}
function YearTitle117(){
 return n.jsx("div",{className:"gold117","aria-label":"2027",children:[..."2027"].map((d,i)=>n.jsx("span",{children:d},i))})
}
function Night117({hi}){
 const el=k.useRef(null),clock=k.useRef(null)
 const [newYear,set]=k.useState(()=>Date.now()>=Date.UTC(2026,11,31,18,30))
 k.useEffect(()=>{
  const node=el.current
  let timer,visible=true
  function tick(){
   clearTimeout(timer)
   const paused=document.hidden||!visible||node.closest("[inert],.offstage,.silk-hidden,.main--veiled")||document.querySelector("dialog[open]")
   node.toggleAttribute("data-stop",!!paused)
   if(paused)return
   const ms=Date.UTC(2026,11,31,18,30)-Date.now()
   if(ms<=0){set(true);return}
   if(clock.current)clock.current.textContent=yearText87(Date.now(),hi).split("  ").pop()
   timer=setTimeout(tick,ms%1000+30)
  }
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;tick()})
  observer.observe(node)
  const events=new MutationObserver(tick)
  for(const parent of [node.closest("header"),node.closest(".cached64"),node.closest("main")])if(parent)events.observe(parent,{attributes:true,attributeFilter:["class","inert"]})
  document.addEventListener("visibilitychange",tick);window.addEventListener("focus",tick)
  tick()
  return ()=>{clearTimeout(timer);observer.disconnect();events.disconnect();document.removeEventListener("visibilitychange",tick);window.removeEventListener("focus",tick)}
 },[hi])
 return n.jsxs("div",{className:"night117",ref:el,children:[
   n.jsx(Sparks117,{}),n.jsx("div",{className:"horizon117"}),n.jsx(Gift117,{},String(newYear)),
   n.jsxs("div",{className:"copy117",children:[
    n.jsx("div",{className:"strap117",children:newYear?(hi?"नया साल मुबारक":"HAPPY NEW YEAR"):(hi?"स्वागत है":"HELLO,")}),
    n.jsx(YearTitle117,{}),
    newYear?n.jsx("div",{className:"wish117",children:hi?"एक नई शुरुआत":"Unbox the year ahead."}):
    n.jsx("div",{role:"timer",ref:clock,className:"timer117",children:yearText87(Date.now(),hi).split("  ").pop()})
   ]})]})
}
function stats117(cards){
 let received=0,spent=0,lapsed=0
 const brands=new Map()
 for(const c of cards){
   if(c.addedAt?.startsWith("2026-")){
    received+=c.originalValue||0
    brands.set(c.brand,(brands.get(c.brand)||0)+1)
   }
   for(const tx of c.spends||[]){
    const at=Date.parse(tx.at)
    if(Number.isFinite(at)&&new Date(at+19800000).getUTCFullYear()===2026)spent+=tx.amount
   }
   if(!c.noExpiry&&c.expiry?.startsWith("2026-")&&qe(c.expiry)<0&&c.status!=="used")lapsed+=c.value||0
 }
 return [Ee(received),Ee(spent),[...brands].sort((a,b)=>b[1]-a[1])[0]?.[0]||"—",Ee(lapsed)]
}
function Recap117({cards,hi,close}){
 const ref=k.useRef(null),[status,update]=k.useState("")
 const labels=hi?["जोड़े गए वाउचर","दर्ज किया खर्च","सबसे ज़्यादा जोड़ा","एक्सपायर बैलेंस"]:["Value added","Spending logged","Most added brand","Expired balance"]
 const values=k.useMemo(()=>stats117(cards),[cards])
 k.useLayoutEffect(()=>{
   const d=ref.current;d.showModal()
   return ()=>{d.close();window.dispatchEvent(new Event("focus"))}
 },[])
 async function share(){
  const text=["Card Crate · 2026",...values.map((v,i)=>labels[i]+" · "+v)].join("\n")
  try{
    if(navigator.share)await navigator.share({title:"Card Crate 2026",text})
    else{await navigator.clipboard.writeText(text);update(hi?"कॉपी हो गया":"Summary copied")}
  }catch(e){if(e.name!=="AbortError")update(hi?"शेयर नहीं हो सका":"Sharing unavailable")}
 }
 return n.jsxs("dialog",{className:"recap117",ref,"aria-label":hi?"मेरी 2026 की झलक":"My 2026 recap",onCancel:e=>{e.preventDefault();close()},children:[
  n.jsx("button",{type:"button",className:"exit117",onClick:close,"aria-label":hi?"बंद करें":"Close recap",children:"×"}),
  n.jsxs("div",{className:"mini117",children:[n.jsx(Sparks117,{}),n.jsx(Gift117,{}),n.jsx("div",{children:"CARD CRATE"}),n.jsx("strong",{children:"2026"}),n.jsx("div",{children:hi?"मेरी झलक":"My wallet recap"})]}),
  n.jsx("div",{className:"grid117",children:labels.map((label,i)=>n.jsxs("div",{children:[n.jsx("small",{children:label}),n.jsx("strong",{children:values[i]})]},i))}),
  n.jsx("p",{role:"status",children:status||(hi?"इस वॉलेट के रिकॉर्ड से। कोड और PIN निजी रहेंगे।":"Based on saved records. Codes and PINs stay private.")}),
  n.jsx("button",{type:"button",className:"share117",onClick:share,children:hi?"सारांश शेयर करें":"Share summary"})]})
}
