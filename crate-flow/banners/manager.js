// Shared preferences contain only display choices and opaque local card IDs.
const bannerKey106="card-crate.home.layout.1"
function read106(){
 try{return JSON.parse(localStorage.getItem(bannerKey106))||{}}catch{return {}}
}
let layout106=read106()
function useLayout106(){
 const [prefs,set]=k.useState(layout106)
 k.useEffect(()=>{
  const sync=()=>set(layout106)
  window.addEventListener("crate-layout",sync)
  sync()
  return ()=>window.removeEventListener("crate-layout",sync)
 },[])
 return prefs
}
function save106(prefs){
 layout106=prefs
 try{localStorage.setItem(bannerKey106,JSON.stringify(prefs))}catch{}
 window.dispatchEvent(new Event("crate-layout"))
}
function lineup106(cards,day,prefs){
 const week=Math.floor((day+3)/7),seen=new Set(),list=[]
 const order=new Map((Array.isArray(prefs.order)?prefs.order:[]).map((id,i)=>[id,i]))
 const eligible=[]
 for(const card of cards){
  if(card.status!=="active"||!card.code||card.amountUnknown||!Number.isFinite(card.value)||card.value<=0||!card.brand)continue
  const days=card.noExpiry?Infinity:validExpiry89(card)?qe(card.expiry):-1
  if(days>=0)eligible.push({card,days})
 }
 eligible.sort((a,b)=>a.days-b.days)
 for(const {card} of eligible){
  const name=card.brand.trim().toLowerCase().replace(/[\s_-]+/g,"")
  if(!name||seen.has(name))continue
  seen.add(name)
  const id="brand:"+card.id,info=selectStudio94(card,week)
  const styles={classic:{classic:true}}
  if(info){
   styles.studio={studio:info}
   const alt=selectStudio94(card,week+1)
   if(alt&&alt.key!==info.key)styles.extra={studio:alt}
   const moment=["coffee","flip","feast","cinema","uber","zepto","rail"].indexOf(info.key==="unbox"?"flip":info.key)
   if(moment>=0&&(moment!==6||Number.isInteger(rs(card.value))))styles.moments={moment,info}
  }
  const choice=prefs.look?.[id]||prefs.style
  const style=Object.hasOwn(styles,choice)?choice:"classic"
  list.push({id,card,styles:Object.keys(styles),style,...styles[style]})
 }
 list.sort((a,b)=>(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity))
 return list
}
function BannerSettings106({cards,hi,sound,home}){
 const [open,toggle]=k.useState(false),prefs=useLayout106()
 const day=Math.floor((Date.now()+19800000)/86400000)
 const rows=k.useMemo(()=>open?lineup106(cards,day,prefs):[],[cards,day,open,prefs])
 const tr=(en,h)=>hi?h:en
 const patch=x=>save106({...prefs,...x})
 const button=(label,fn,disabled=false,title=label)=>n.jsx("button",{type:"button",onClick:fn,disabled,"aria-label":title,children:label},title)
 const select=(name,value,choices,onChange)=>n.jsx("select",{"aria-label":name,value,onChange:e=>onChange(e.target.value),children:choices.map(([key,label])=>n.jsx("option",{value:key,children:label},key))})
 function shift(i,d){
  const order=rows.map(x=>x.id)
  ;[order[i],order[i+d]]=[order[i+d],order[i]]
  patch({order})
 }
 const styles={classic:"Classic",studio:"Studio",extra:"Studio II",moments:"Moments"}
 const heading=tr("Banner manager","बैनर मैनेजर")
 return n.jsxs("section",{className:"bm106",children:[
  n.jsxs("button",{type:"button",className:"bm106head","aria-expanded":open,onClick:()=>toggle(!open),children:[
   n.jsx("img",{src:"/props/tickets.webp",alt:""}),n.jsxs("span",{children:[heading,n.jsx("small",{children:tr("Style, order & sound previews","डिज़ाइन, क्रम और आवाज़")})]}),open?"−":"＋"
  ]}),
  open&&n.jsxs("div",{className:"bm106body",children:[
   n.jsxs("div",{children:[tr("Auto rotation","अपने आप बदलें"),select("Interval",prefs.delay??7,[[0,tr("Off","बंद")],[7,"7 s"],[10,"10 s"],[15,"15 s"]],v=>patch({delay:+v}))]}),
   n.jsxs("div",{children:[tr("Default style","मुख्य डिज़ाइन"),select("Style",prefs.style||"classic",Object.entries(styles).filter(([x])=>x!=="extra"),style=>patch({style,look:{}}))]}),
   n.jsx("p",{children:tr("One banner per brand. Classic fills in where a style is unavailable.","हर ब्रांड का एक बैनर। बाकी के लिए Classic दिखेगा।")}),
   rows.map(({id,card,style,styles:available},i)=>n.jsxs("article",{children:[
    n.jsxs("div",{children:[n.jsx("strong",{children:(i+1)+". "+card.brand}),button("↑",()=>shift(i,-1),!i,card.brand+" up"),button("↓",()=>shift(i,1),i===rows.length-1,card.brand+" down")]}),
    n.jsxs("div",{children:[select(card.brand,style,available.map(x=>[x,styles[x]]),v=>patch({look:{...prefs.look,[id]:v}})),button(tr("Show on Home","होम पर देखें"),()=>{window.dispatchEvent(new CustomEvent("crate-preview",{detail:id}));home()})]})
   ]},id)),
   !rows.length&&n.jsx("p",{children:tr("Add an active voucher to choose its banner.","बैनर चुनने के लिए सक्रिय वाउचर जोड़ें।")}),
   n.jsx("strong",{children:sound?tr("Tap to hear","सुनने के लिए दबाएँ"):tr("Turn on Sound in Settings to preview","सेटिंग्स में आवाज़ चालू करें")}),
   n.jsx("footer",{children:[["tab",tr("Tab","टैब")],["category104",tr("Swipe · Category","स्वाइप · कैटेगरी")],["saved33",tr("Saved","सेव")],["used33",tr("Used","इस्तेमाल")]].map(([key,label])=>button("▶ "+label,()=>lr(key),!sound))}),
   button(tr("Reset banner settings","बैनर सेटिंग रीसेट करें"),()=>save106({}))
  ]})
 ]})
}
