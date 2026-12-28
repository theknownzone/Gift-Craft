function sectionVisible101(){
 const el=document.getElementById("set-updates")
 return el?.open&&!el.closest("[inert]")
}

function FirstAlerts101({hi,save}){
 const dialog=k.useRef(null),busy=k.useRef(false),live=k.useRef(false)
 const [expiry,chooseExpiry]=k.useState(true),[updates,chooseUpdates]=k.useState(false)
 const [state,setState]=k.useState("choose")
 const api=window.CardCrateUpdates
 const t=(en,hindi)=>hi?hindi:en
 const waiting=state==="wait",blocked=state==="blocked"
 const allowed=()=> (!expiry||Js())&&(!updates||api?.alertsAllowed?.())
 k.useLayoutEffect(()=>{
  const el=dialog.current
  live.current=true
  el.showModal()
  return ()=>{live.current=false;el.close()}
 },[])
 function commit(){
  api?.setAlerts?.(updates)
  window.dispatchEvent(new Event("crate-alert-choice"))
  save({notifications:expiry})
 }
 k.useEffect(()=>{
  if(!blocked)return
  const resume=()=>{if(allowed())commit()}
  window.addEventListener("crate-resume",resume)
  window.addEventListener("focus",resume)
  return ()=>{window.removeEventListener("crate-resume",resume);window.removeEventListener("focus",resume)}
 },[blocked,expiry,updates])
 function later(){
  if(busy.current)return
  api?.setAlerts?.(false)
  window.dispatchEvent(new Event("crate-alert-choice"))
  save({notifications:false})
 }
 async function confirm(){
  if(busy.current)return
  if(!expiry&&!updates)return later()
  if(blocked&&!allowed()&&api?.alertSettings){api.alertSettings();return}
  busy.current=true
  setState("wait")
  try{
   if(!allowed())await W4()
   if(!live.current)return
   if(allowed())commit()
   else setState("blocked")
  }catch{if(live.current)setState("blocked")}
  finally{busy.current=false}
 }
 function option(label,sub,on,change){
  return n.jsxs("button",{type:"button",className:"opt101",role:"switch","aria-checked":on,disabled:waiting,onClick:()=>{change(!on);setState("choose")},children:[
   n.jsxs("span",{children:[n.jsx("strong",{children:label}),n.jsx("small",{children:sub})]}),
   n.jsx("i",{"aria-hidden":true})
  ]})
 }
 return n.jsxs("dialog",{className:"alert101",ref:dialog,"aria-labelledby":"title101",onCancel:e=>{e.preventDefault();later()},children:[
  n.jsxs("div",{className:"mast101",children:[
   n.jsx("span",{children:"CARD CRATE"}),
   n.jsx("svg",{width:36,height:36,viewBox:"0 0 32 32",fill:"none","aria-hidden":true,children:n.jsx("path",{d:"M7 15a9 9 0 0 1 18 0c0 5 3 5 3 8H4c0-3 3-3 3-8ZM13 26a3.5 3.5 0 0 0 6 0M16 3v3",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round"})})
  ]}),
  n.jsx("h2",{id:"title101",children:t("Choose your alerts","अपनी सूचनाएँ चुनें")}),
  n.jsx("p",{children:t("Change these anytime in Settings.","सेटिंग्स में कभी भी बदल सकते हैं।")}),
  option(t("Voucher expiry","वाउचर की आखिरी तारीख"),t("7, 3 and 1 day before, plus the expiry day.","7, 3 और 1 दिन पहले और आखिरी दिन।"),expiry,chooseExpiry),
  api?.setAlerts&&option(t("App updates","ऐप अपडेट"),t("Once per new version. You choose when to install.","हर नए वर्ज़न पर एक बार। इंस्टॉल आपके हाथ में है।"),updates,chooseUpdates),
  n.jsx("p",{role:"status",children:blocked?t("Notifications are off. Allow them in Android settings or continue without alerts.","Android सेटिंग्स में सूचनाएँ चालू करें या बिना सूचनाओं के आगे बढ़ें।"):t("Expiry alerts show a count. Voucher codes stay private.","सूचना में सिर्फ़ गिनती दिखेगी, वाउचर कोड नहीं।")}),
  n.jsx("button",{className:"yes101",type:"button",disabled:waiting,onClick:confirm,children:waiting?t("Waiting for Android…","अनुमति का इंतज़ार…"):blocked?t("Open Android settings","Android सेटिंग्स खोलें"):expiry||updates?t("Enable selected alerts","चुनी हुई सूचनाएँ चालू करें"):t("Continue without alerts","बिना सूचनाओं के आगे बढ़ें")}),
  n.jsx("button",{type:"button",disabled:waiting,className:"later101",onClick:later,children:t("Not now","अभी नहीं")})
 ]})
}
