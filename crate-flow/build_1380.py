import os, re, shutil, struct, subprocess, zipfile
from pathlib import Path

SCRATCH = Path(os.environ["SCRATCH"])
SRC_APK = SCRATCH / "apk-1.3.78" / "CardCrate-Core-1.3.78.apk"
ASSETS80 = Path(os.environ.get("ASSETS80", str(SCRATCH / "assets-1.3.80")))
OUT_DIR = SCRATCH / "apk-1.3.80"
OUT_DIR.mkdir(parents=True, exist_ok=True)
UNSIGNED = OUT_DIR / "CardCrate-Core-1.3.80-unsigned.apk"
ALIGNED = OUT_DIR / "CardCrate-Core-1.3.80-aligned.apk"
PATCHED_ASSETS = OUT_DIR / "assets"

z = zipfile.ZipFile(SRC_APK)
js_path = "assets/assets/index-Dyx7zvkd.js"
js = z.read(js_path).decode("utf-8")
flow_css = z.read("assets/flow.css").decode("utf-8")

def sub(old, new, label):
    global js
    cnt = js.count(old)
    assert cnt == 1, f"[{label}] expected 1 hit, got {cnt}: {old[:120]}"
    js = js.replace(old, new, 1)
    print(f"OK JS patch: {label}")

# ============================================================================
# ALL v1.3.79 VERIFIED FIXES
# ============================================================================

# 1. Version bump -> 1.3.80
sub('Gd="1.3.78"', 'Gd="1.3.80"', "version Gd -> 1.3.80")

# 2. Global Escape handler for ALL dialogs in topmost-first order (uses Qt, not Po!)
sub(
    'k.useEffect(()=>{if(!Ht&&ke===null&&!Xe&&!T&&!Ze&&z===null)return;const N=R=>{R.key==="Escape"&&(Ht?Q(!1):ke!==null?he(null):Xe?Ke(!1):T?ye(!1):Ze?Ne():It.current())};return window.addEventListener("keydown",N),()=>window.removeEventListener("keydown",N)},[Ht,ke,Xe,T,Ze,z]);',
    'k.useEffect(()=>{if(!Ht&&!Ot&&!xe&&!P&&!We&&!Qt&&ke===null&&!Xe&&!T&&!Ze&&z===null)return;const N=R=>{R.key==="Escape"&&(Ht?Q(!1):Ot?Ut(null):xe?ve(null):P?ne(!1):We?ha(!1):Qt?Et(null):ke!==null?he(null):Xe?Ke(!1):T?ye(!1):Ze?Ne():It.current())};return window.addEventListener("keydown",N),()=>window.removeEventListener("keydown",N)},[Ht,Ot,xe,P,We,Qt,ke,Xe,T,Ze,z]);',
    "global Escape handler all dialogs",
)

# 3. CardDrawer Escape layering (don't close drawer underneath Edit/Lock/CSV/Palette/Filters)
sub(
    'function Ne(T){if(T.key==="Escape"){if(fe){T.stopPropagation(),L(!1);return}if(de){T.stopPropagation(),Ce(!1);return}o()}}',
    'function Ne(T){if(T.key==="Escape"){if(document.querySelector(".sheet,.palette,.filter-sheet,.pw80-wrap"))return;if(fe){T.stopPropagation(),L(!1);return}if(de){T.stopPropagation(),Ce(!1);return}o()}}',
    "CardDrawer Escape layering",
)

# 4. CardDrawer usedPercent math (count originalValue - value when spends[] is empty)
sub(
    'H=E.reduce((Ne,T)=>Ne+T.amount,0),se=r.originalValue>0?Math.min(100,H/r.originalValue*100):0,ee=p7(Math.min(H,r.originalValue),r.originalValue)',
    'H=E.reduce((Ne,T)=>Ne+T.amount,0),_u79=Math.max(H,Math.max(0,r.originalValue-r.value)),se=r.originalValue>0?Math.min(100,_u79/r.originalValue*100):0,ee=p7(Math.min(_u79,r.originalValue),r.originalValue)',
    "CardDrawer usedPercent math",
)
sub('style:{width:`${Math.max(2,se)}%`}', 'style:{width:`${se>0?Math.max(2,se):0}%`}', "CardDrawer 0% bar width")

# 5. CardDrawer no-expiry label (fix Infinityd left!)
sub(
    'const Ve=Be?`Expired ${ke}`:`Exp ${ke} · ${De===0?"today":`${De}d left`}`;',
    'const Ve=Be?`Expired ${ke}`:!r.expiry||r.noExpiry||!Number.isFinite(De)?"No expiry":`Exp ${ke} · ${De===0?"today":`${De}d left`}`;',
    "CardDrawer no-expiry label",
)

# 6. CardDrawer Given to outside active check
sub(
    'children:[n.jsx(ty,{size:16})," Gift this forward"]}),r.givenTo&&n.jsxs("p",{className:"drawer__hint",children:["Given to ",r.givenTo,"."]})]})]})]})]}),Fe&&n.jsx("footer",{className:"use41"',
    'children:[n.jsx(ty,{size:16})," Gift this forward"]})]}),r.givenTo&&n.jsxs("p",{className:"drawer__hint",children:["Given to ",r.givenTo,"."]})]})]})]}),Fe&&n.jsx("footer",{className:"use41"',
    "CardDrawer Given to visible after gifting",
)

# 7. CardDrawer extension email: mask code in preview + copyText fallback
sub(
    'async function it(){try{await navigator.clipboard.writeText(Ze),we(!0),window.setTimeout(()=>we(!1),2e3)}catch{G("Clipboard was blocked — select the text below and copy it.")}}',
    'async function it(){await wm(Ze)?(we(!0),window.setTimeout(()=>we(!1),2e3)):G("Clipboard was blocked — copy from the card above.")}',
    "CardDrawer copyEmail fallback",
)
sub(
    'n.jsx("pre",{className:"drawer__email",children:Ze})',
    'n.jsx("pre",{className:"drawer__email",children:Ze.replaceAll(Eo(r.code),r.code.length>4?"•••• "+r.code.slice(-4):"••••")})',
    "CardDrawer mask code in email preview",
)

# 8. inputMode="decimal" on money inputs (keep numeric on PIN!)
for old, new, label in [
    ('id:"value",name:"value",type:"number",min:"1",step:"1",inputMode:"numeric"',
     'id:"value",name:"value",type:"number",min:"0.01",step:"0.01",inputMode:"decimal"', "AddCard value inputMode"),
    ('className:"scan-input",value:T.value,placeholder:"₹",inputMode:"numeric"',
     'className:"scan-input",value:T.value,placeholder:"₹",inputMode:"decimal"', "Scan value inputMode"),
    ('label",children:"Balance"}),n.jsx("input",{className:"field",inputMode:"numeric",value:z',
     'label",children:"Balance"}),n.jsx("input",{className:"field",inputMode:"decimal",value:z', "Edit balance inputMode"),
    ('children:"Original value"}),n.jsx("input",{className:"field",inputMode:"numeric",value:I',
     'children:"Original value"}),n.jsx("input",{className:"field",inputMode:"decimal",value:I', "Edit original inputMode"),
    ('id:"bill-amount",inputMode:"numeric",value:h',
     'id:"bill-amount",inputMode:"decimal",value:h', "Planner bill inputMode"),
]:
    sub(old, new, label)

# 9. Update checker: only light up Home badge once APK asset is confirmed
sub(
    'if(Ly(tag,l)<=0)return {kind:"current",version:l};\n hint75(tag);\n const v=tag.replace(/^v/i,""), names=["CardCrate-Core-"+v+".apk","CardCrate-"+v+".apk"];\n const asset=names.map(name=>o.assets?.find(a=>a.name===name&&a.size>0&&a.browser_download_url==="https://github.com/"+Bu+"/releases/download/"+tag+"/"+name)).find(Boolean);\n if(!asset)return error(latest75+" is published. Its Android download isn\'t ready yet. Please retry later.");\n return {kind:"available",release:By({...o,assets:[asset]})}',
    'if(Ly(tag,l)<=0)return {kind:"current",version:l};\n const v=tag.replace(/^v/i,""), names=["CardCrate-Core-"+v+".apk","CardCrate-"+v+".apk"];\n const asset=names.map(name=>o.assets?.find(a=>a.name===name&&a.size>0&&a.browser_download_url==="https://github.com/"+Bu+"/releases/download/"+tag+"/"+name)).find(Boolean);\n if(!asset)return error(tag+" is published. Its Android download isn\'t ready yet. Please retry later.");\n hint75(tag);\n return {kind:"available",release:By({...o,assets:[asset]})}',
    "updater hint75 after asset check",
)

# 10. Dynamic CSV currency header
sub(
    '["Company","Code","PIN","Balance (INR)","Original (INR)","Spent (INR)","Expires","Category","Status","Note","Added"]',
    '["Company","Code","PIN",`Balance (${ai})`,`Original (${ai})`,`Spent (${ai})`,"Expires","Category","Status","Note","Added"]',
    "CSV dynamic currency header",
)

# 11. Distinct Beauty color vs Shopping pink
sub('Shopping:"#FF9CC4",Travel:"#4FE3FF",Beauty:"#FFB6E1"', 'Shopping:"#FF9CC4",Travel:"#4FE3FF",Beauty:"#E07BE0"', "Beauty donut color")

# 12. Consistent widescreen electronics artwork
sub(
    'Croma:"croma78",Dell:"croma",HP:"croma",Lenovo:"croma",Asus:"croma",Acer:"croma"',
    'Croma:"croma78",Dell:"croma78",HP:"croma78",Lenovo:"croma78",Asus:"croma78",Acer:"croma78"',
    "Electronics croma78 consistency",
)

# 13. Croma demo card attribution
sub(
    'o===8&&(m.receivedFrom="Flipkart SuperCoins")',
    'o===6&&(m.receivedFrom="Rhea"),o===8&&(m.receivedFrom="Flipkart SuperCoins")',
    "Croma demo card receivedFrom",
)

# 14. edge78 perf: skip hidden folder-grid canvases
sub(
    'if(!img.src.includes("/covers/")||!bg?.classList.contains("edge78")||!img.naturalWidth||!img.clientWidth||!img.clientHeight)return;',
    'if(!img.src.includes("/covers/")||img.closest(".folder-grid")||!bg?.classList.contains("edge78")||!img.naturalWidth||!img.clientWidth||!img.clientHeight)return;',
    "edge78 skip hidden folder-grid",
)

# 15. Hindi wording fix
sub('"health.noteRisk":"एक हफ़्ते में खत्म हो जाएगा"', '"health.noteRisk":"का बैलेंस एक हफ़्ते में खत्म हो जाएगा"', "Hindi health.noteRisk")

# ============================================================================
# NEW IN v1.3.80: ZOMATO CHRISTMAS EXPRESS + SANTA SEARCH + MASKED PW + DOTS
# ============================================================================

# 16. Replace express52 with the gorgeous Zomato Christmas Express train-window banner!
old_express_start = js.index("function express52(card,hi,film){")
old_express_end = js.index("function roof58(c){", old_express_start)
new_express = '''function express52(card,hi,film){
 const value=Ee(card.value), days=qe(card.expiry)
 const label=days>=0&&days<7?expiryLabel(days,hi):(hi?"गिफ़्ट कार्ड":"GIFT CARD")
 return n.jsxs("div",{className:"express52 xmas80",inert:film,role:"img","aria-label":card.brand+" "+value+" "+label,children:[
  n.jsx("img",{className:"xmas80__bg",src:"/props/xmas-zomato-80.webp",alt:"",decoding:"async",draggable:false}),
  n.jsx("div",{className:"xmas80__vignette","aria-hidden":true}),
  n.jsx("div",{className:"xmas80__snow","aria-hidden":true,children:Array.from({length:12},(_,i)=>n.jsx("i",{style:{"--x":(i*8.3+4)+"%","--d":-(i*1.1)+"s","--t":(4.5+i%4*1.1)+"s"}},i))}),
  n.jsxs("div",{className:"xmas80__copy",children:[
   n.jsx("span",{className:"xmas80__brand",children:"zomato"}),
   n.jsx("small",{className:"xmas80__tag",children:hi?"क्रिसमस एक्सप्रेस":"CHRISTMAS EXPRESS"}),
   n.jsx("strong",{className:"xmas80__amt",children:value}),
   n.jsx("b",{className:"xmas80__due",children:label})
  ]})
 ]},"express"+card.id)
}
'''
sub(js[old_express_start:old_express_end], new_express, "Zomato Christmas Express banner (express52)")

# 17. Search bar: add cute transparent Santa hat + subtle snow drift elements inside counter__find
sub(
    'search:n.jsx("div",{className:"counter__find",children:n.jsxs("form",{className:"home-search counter__search wallet-glow"',
    'search:n.jsxs("div",{className:"counter__find xmas80-search-wrap",children:[n.jsx("div",{className:"xmas80-snowline","aria-hidden":true,children:Array.from({length:14},(_,i)=>n.jsx("i",{style:{"--sx":(i*7.1+2)+"%","--sd":-(i*0.65)+"s","--ss":(2+(i%3))+"px"}},i))}),n.jsx("img",{className:"xmas80-hat",src:"/props/santa-hat-80.webp",alt:"","aria-hidden":true,draggable:false}),n.jsxs("form",{className:"home-search counter__search wallet-glow xmas80-search"',
    "Santa hat + snow search wrapper open",
)
sub(
    'children:n.jsx("span",{"aria-hidden":"true",children:"×"})})]})})}),!fe&&O.length>0',
    'children:n.jsx("span",{"aria-hidden":"true",children:"×"})})]})]})}),!fe&&O.length>0',
    "Santa hat + snow search wrapper close",
)

# 18. Showcase carousel: when len48 > 6 show a compact "1 / 12" pill indicator instead of vanishing!
sub(
    'n.jsx("div",{className:"showcase__dots",inert:feature33,children:len48<=6?plan43.order.map(P=>n.jsx("button",{"aria-label":O[P-3]?.brand||ae[P]?.title||ae[3].title,"aria-pressed":P===slot48,onClick:()=>_(P)},P)):null})',
    'n.jsx("div",{className:"showcase__dots",inert:feature33,children:len48<=6?plan43.order.map(P=>n.jsx("button",{"aria-label":O[P-3]?.brand||ae[P]?.title||ae[3].title,"aria-pressed":P===slot48,onClick:()=>_(P)},P)):n.jsxs("div",{className:"dots80",children:[n.jsx("button",{type:"button","aria-label":"Previous slide",onClick:()=>_(plan43.order[(Math.max(0,plan43.order.indexOf(slot48))+len48-1)%len48]),children:"‹"}),n.jsx("span",{children:(Math.max(0,plan43.order.indexOf(slot48))+1)+" / "+len48}),n.jsx("button",{type:"button","aria-label":"Next slide",onClick:()=>_(plan43.order[(Math.max(0,plan43.order.indexOf(slot48))+1)%len48]),children:"›"})]})})',
    "Showcase compact counter when 7+ cards",
)

# 19. In-app masked password modal replacing plaintext window.prompt() for encrypted backup!
pw_helper = '''function pwPrompt80(title,minLen){
 return new Promise(resolve=>{
  const old=document.querySelector(".pw80-wrap");if(old)old.remove();
  const wrap=document.createElement("div");wrap.className="pw80-wrap";wrap.setAttribute("role","dialog");wrap.setAttribute("aria-modal","true");wrap.setAttribute("aria-label",title);
  wrap.innerHTML='<div class="pw80-card"><p class="pw80-eyebrow">ENCRYPTED BACKUP</p><h3 class="pw80-title"></h3><div class="pw80-row"><input class="pw80-input" type="password" autocomplete="new-password" placeholder="Enter password"><button type="button" class="pw80-eye" aria-label="Show password">Show</button></div><p class="pw80-err" role="alert"></p><div class="pw80-acts"><button type="button" class="btn pw80-cancel">Cancel</button><button type="button" class="btn btn--primary pw80-ok">Continue</button></div></div>';
  wrap.querySelector(".pw80-title").textContent=title;
  const inp=wrap.querySelector(".pw80-input"),err=wrap.querySelector(".pw80-err"),eye=wrap.querySelector(".pw80-eye");
  const close=val=>{document.removeEventListener("keydown",onKey,true);wrap.remove();resolve(val)};
  const submit=()=>{const v=inp.value;if(!v)return err.textContent="Enter a password.";if(minLen&&v.length<minLen)return err.textContent="Use at least "+minLen+" characters.";close(v)};
  const onKey=e=>{if(e.key==="Escape"){e.stopImmediatePropagation();e.preventDefault();close(null)}else if(e.key==="Enter"){e.preventDefault();submit()}};
  eye.onclick=()=>{const show=inp.type==="password";inp.type=show?"text":"password";eye.textContent=show?"Hide":"Show";eye.setAttribute("aria-label",show?"Hide password":"Show password")};
  wrap.querySelector(".pw80-cancel").onclick=()=>close(null);
  wrap.querySelector(".pw80-ok").onclick=submit;
  wrap.onmousedown=e=>{if(e.target===wrap)close(null)};
  document.addEventListener("keydown",onKey,true);
  document.body.appendChild(wrap);
  setTimeout(()=>inp.focus(),30);
 });
}
'''
sub('async function wr(){const N=window.prompt("Choose a password for this backup file (at least 6 characters):");if(!N)return;',
    pw_helper + 'async function wr(){const N=await pwPrompt80("Choose a backup password (min 6 characters)",6);if(!N)return;',
    "encrypted export masked password modal")
sub('if(Cg(R)){const gt=window.prompt("Password for this backup:");if(!gt)return;W=await Eg(R,gt)}',
    'if(Cg(R)){const gt=await pwPrompt80("Enter password to restore backup",0);if(!gt)return;W=await Eg(R,gt)}',
    "encrypted restore masked password modal")
sub('onBiometric:()=>La().catch(()=>window.alert("The vault could not be read. Please retry."))',
    'onBiometric:()=>La().catch(()=>Re("The vault could not be read. Please retry.","error"))',
    "biometric error toast instead of window.alert")

# 20. Clean remaining Hindi labels in Calendar & CardDrawer expiry/status
sub(
    'n.jsxs("strong",{children:[x.toLocaleString("en-IN",{month:"long"})," spend · ",m==null?Ee(h.reduce((y,S)=>y+S,0)):"Day "+(m+1)+" · "+Ee((d=h[m])!=null?d:0)]}),n.jsx("p",{children:"Logged spends only · Tap a date for the amount"})',
    'n.jsxs("strong",{children:[x.toLocaleString(document.documentElement.lang==="hi"?"hi-IN":"en-IN",{month:"long"}),document.documentElement.lang==="hi"?" खर्च · ":" spend · ",m==null?Ee(h.reduce((y,S)=>y+S,0)):(document.documentElement.lang==="hi"?"दिन ":"Day ")+(m+1)+" · "+Ee((d=h[m])!=null?d:0)]}),n.jsx("p",{children:document.documentElement.lang==="hi"?"सिर्फ़ दर्ज खर्च · राशि देखने के लिए तारीख़ चुनें":"Logged spends only · Tap a date for the amount"})',
    "Hindi Calendar spend header",
)

# 21. Use Zomato Christmas Express on props69 preload & disable old train52 bright cartoon
sub(
    'if(train52(card))return ["express53"]',
    'if(train52(card))return ["xmas-zomato-80"]',
    "props69 preload xmas-zomato-80",
)

# ============================================================================
# CSS (v1.3.79 fixes + v1.3.80 Christmas Theme + Search Bar + Modal + Counter)
# ============================================================================
extra_css = """
/* === 1.3.79 fixes === */
html body .sheet{z-index:170!important}
html body .sheet-wrap{z-index:165!important}
html body .palette{z-index:180!important}
html body .app .main{padding-bottom:calc(112px + env(safe-area-inset-bottom))!important}
@media(min-width:900px){
  html body .app .main{padding-bottom:36px!important}
  html body .app .page--home,
  html body .app .page--settings,
  html body .app .page--insights{max-width:980px;margin-inline:auto;width:100%}
  html body .app .quick-bands button,
  html body .app .category-strip button{flex:0 0 auto!important;min-width:92px!important;max-width:140px!important}
  html body .app .home__aside .health{grid-template-columns:auto minmax(0,1fr)!important;gap:12px!important}
  html body .app .home__aside .health__figures{grid-column:1 / -1!important;flex-wrap:wrap!important;gap:14px!important}
  html body .app .home__aside .health__cta{grid-column:1 / -1!important;justify-content:center!important}
  html body .app .insights__grid>.panel--chart{align-self:start}
}
@media(max-width:700px){
  html body .app .main{scrollbar-width:none;-ms-overflow-style:none}
  html body .app .main::-webkit-scrollbar{display:none}
}
html body .app .silk-hero > small,
html body .app .silk-hero > h2,
html body .app .silk-hero > strong,
html body .app .silk-hero > .silk-open{position:relative;z-index:2}
html body .app .silk-hero > i{z-index:1!important;pointer-events:none}
html[data-theme="dark"] .category-strip button:disabled,
html[data-theme="dark"] .strip-arrow:disabled{opacity:.55!important}
body .detail41 .vdet__cover:has(img[src$="/croma78.webp"]){height:auto;aspect-ratio:1921/819}

/* === 1.3.80 Christmas Garland Header === */
body .app[data-page=home]:has(.showcase .express52.xmas80) .topbar{
  background:url(/props/xmas-garland-80.webp) center top/cover no-repeat,#07191C!important;
  border-bottom:0!important;box-shadow:none!important;
}
body .app[data-page=home]:has(.showcase .express52.xmas80) .topbar:after{display:none!important}
body .app[data-page=home]:has(.showcase .express52.xmas80) .topbar :is(button,.icon-btn){
  background:rgba(7,25,28,.62)!important;border:1px solid rgba(255,235,205,.32)!important;
  backdrop-filter:blur(6px);color:#fff!important;
}
/* Clean dark winter background behind Zomato Christmas Express (no blurry mirror flip!) */
.hero42:has(.express52.xmas80){
  --sky68:none!important;
  --deep:#07191C!important;
  --cap:#07191C!important;
  --rimlight:#b9e6f2!important;
  background:linear-gradient(180deg,#07191C 0%,#0b2126 52%,#0c171b 100%)!important;
}
.hero42:has(.express52.xmas80) .counter__find::before{background:none!important;display:none!important}
.hero42:has(.express52.xmas80) .counter__find::after{background:linear-gradient(#07191C 20%,transparent)!important}
/* Also keep all other banners' 3D prop images crisp with zero box/shadow artifacts */
.hero42 .campaign42 .art42,
.hero42 .story47 .art42,
.hero42 .showcase__art img{background:transparent!important;box-shadow:none!important}

/* === 1.3.80 Zomato Christmas Express Banner === */
.express52.xmas80{
  position:absolute;inset:0;overflow:hidden;border-radius:0;
  background:#07191C;display:grid;place-items:center;
}
.express52.xmas80 .xmas80__bg{
  position:absolute;inset:0;width:100%;height:100%;
  object-fit:cover;object-position:center 55%;
  pointer-events:none;user-select:none;
}
.express52.xmas80 .xmas80__vignette{
  position:absolute;inset:0;pointer-events:none;
  background:
    radial-gradient(ellipse 46% 52% at 50% 42%,rgba(4,16,24,.56),transparent 82%),
    linear-gradient(180deg,rgba(7,25,28,.62) 0%,transparent 22%,transparent 76%,rgba(8,12,14,.55) 100%);
}
.express52.xmas80 .xmas80__copy{
  position:relative;z-index:3;display:flex;flex-direction:column;align-items:center;
  gap:clamp(2px,.8cqw,4px);margin-top:-13%;text-align:center;padding-inline:16px;
}
.express52.xmas80 .xmas80__brand{
  display:inline-flex;align-items:center;justify-content:center;
  padding:2px 14px 3px;border-radius:999px;
  background:linear-gradient(180deg,#f04653,#c91f30);
  border:1px solid rgba(255,215,218,.48);
  box-shadow:0 3px 10px rgba(0,0,0,.38);
  color:#fff;font:800 clamp(14px,4.3cqw,20px)/1.12 "Plus Jakarta Sans",system-ui,sans-serif;
  font-style:italic;letter-spacing:-.04em;text-transform:lowercase;
}
.express52.xmas80 .xmas80__tag{
  margin-top:2px;color:#ffe69a;
  font:800 clamp(9.5px,2.7cqw,12.5px)/1.2 Gabarito,system-ui,sans-serif;
  letter-spacing:.14em;text-transform:uppercase;
  text-shadow:0 1px 6px rgba(0,0,0,.78);
}
.express52.xmas80 .xmas80__amt{
  color:#fffdf8;
  font:900 clamp(30px,10.2cqw,48px)/1.02 Gabarito,system-ui,sans-serif;
  font-variant-numeric:tabular-nums;letter-spacing:-.03em;
  text-shadow:0 3px 16px rgba(0,0,0,.72),0 1px 0 rgba(0,0,0,.4);
}
.express52.xmas80 .xmas80__due{
  color:#fff8ea;background:rgba(7,22,28,.58);border:1px solid rgba(255,255,255,.22);
  padding:2px 10px;border-radius:999px;
  font:700 clamp(10.5px,2.9cqw,13px)/1.25 "Plus Jakarta Sans",system-ui,sans-serif;
  text-shadow:0 1px 3px rgba(0,0,0,.5);
}
.express52.xmas80 .xmas80__snow{position:absolute;inset:0;pointer-events:none;z-index:2;overflow:hidden}
.express52.xmas80 .xmas80__snow i{
  position:absolute;top:-8px;left:var(--x);width:4px;height:4px;border-radius:50%;
  background:rgba(255,255,255,.78);box-shadow:0 0 6px rgba(255,255,255,.55);opacity:0;
}
@media(prefers-reduced-motion:no-preference){
  html:not([data-motion=reduced]) .hero42:not(.offstage,.silk-hidden) .xmas80__snow i{
    animation:xmasFall80 var(--t) var(--d) linear infinite;
  }
  @keyframes xmasFall80{
    0%{transform:translate3d(0,0,0);opacity:0}
    12%{opacity:.85}
    88%{opacity:.65}
    100%{transform:translate3d(12px,240px,0);opacity:0}
  }
}

/* === 1.3.80 Cozy Christmas Search Bar (Santa hat + Snow drift + Frost rim) === */
html body .app header.showcase .counter__find.xmas80-search-wrap{
  position:relative!important;overflow:visible!important;
  padding-top:14px!important;z-index:8!important;
}
.xmas80-hat{
  position:absolute;left:-6px;top:-8px;width:44px;height:auto;aspect-ratio:220/179;
  pointer-events:none;z-index:12;transform:rotate(-8deg);
  filter:drop-shadow(0 3px 6px rgba(0,0,0,.45));
  user-select:none;
}
.xmas80-snowline{
  position:absolute;inset:-6px 0 auto;height:28px;pointer-events:none;z-index:1;overflow:hidden;
}
.xmas80-snowline i{
  position:absolute;left:var(--sx);top:4px;width:var(--ss);height:var(--ss);
  border-radius:50%;background:rgba(255,255,255,.75);
}
@media(prefers-reduced-motion:no-preference){
  html:not([data-motion=reduced]) .xmas80-snowline i{
    animation:snowDrift80 3.2s var(--sd) ease-in-out infinite;
  }
  @keyframes snowDrift80{
    0%,100%{opacity:.2;transform:translateY(0)}
    50%{opacity:.88;transform:translateY(8px)}
  }
}
/* Snow drift sitting smoothly across the top rim of the search bar */
html body .app header.showcase .home-search.wallet-glow.xmas80-search::before{
  content:"";position:absolute;left:10px;right:10px;top:-7px;height:11px;
  pointer-events:none;z-index:10;
  background:center bottom/100% 100% no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 360 14' preserveAspectRatio='none'%3E%3Cpath d='M0 14 C18 7,34 10,54 7 C78 3,98 9,122 6 C148 2,172 8,198 5 C224 2,248 9,276 6 C302 3,332 8,360 14 Z' fill='%23eef6ff'/%3E%3Cpath d='M0 14 C18 9,34 11,54 9 C78 6,98 11,122 8 C148 5,172 10,198 7 C224 5,248 11,276 8 C302 6,332 10,360 14 Z' fill='%23ffffff' opacity='.92'/%3E%3C/svg%3E");
  filter:drop-shadow(0 1px 2px rgba(10,30,45,.28));
}
html body .app header.showcase[data-slide] .home-search.wallet-glow.xmas80-search{
  border-radius:18px!important;
  box-shadow:0 6px 20px rgba(0,0,0,.38),0 0 0 1px rgba(215,238,255,.32)!important;
}
html body .app header.showcase[data-slide] .wallet-glow.xmas80-search input#home-search{
  border-radius:17px!important;
  background:
    radial-gradient(ellipse 30% 120% at 96% 50%,rgba(220,240,255,.16),transparent 65%),
    linear-gradient(180deg,#080d12,#05080b)!important;
  color:#fff!important;padding-left:48px!important;padding-right:54px!important;
}
html body .app header.showcase[data-slide] .wallet-glow.xmas80-search .wg-edge{
  border-radius:18px!important;inset:-1.5px!important;
  background:linear-gradient(105deg,#e6f4ff,rgba(145,205,240,.58) 38%,rgba(255,255,255,.22) 68%,#d9f0ff)!important;
}
html body .app header.showcase[data-slide] .wallet-glow.xmas80-search .wg-filter{
  border-radius:12px!important;
  background:linear-gradient(160deg,#1a2232,#0e1420)!important;
  border:1px solid rgba(190,220,255,.3)!important;
}

/* === 1.3.80 Compact Carousel Counter (for 7+ vouchers) === */
html body .app #main header.hero42.showcase[data-cinema=no][data-slide][data-product] .showcase__stage:has(.dots80) button.showcase__go{
  bottom:36px!important;
}
html body .app #main header.hero42.showcase .showcase__dots:has(.dots80){
  bottom:6px!important;top:auto!important;
  display:flex!important;justify-content:center!important;align-items:center!important;
  height:24px!important;margin:0!important;padding:0!important;
}
.dots80{
  display:inline-flex;align-items:center;gap:6px;
  padding:2px 6px;border-radius:999px;
  background:rgba(7,16,22,.64);border:1px solid rgba(255,255,255,.25);
  color:#fff;font:700 11px/1 "Geist Mono",monospace;
  backdrop-filter:blur(6px);pointer-events:auto;
}
.dots80 button{
  width:20px!important;height:20px!important;min-width:20px!important;padding:0!important;
  border:0!important;border-radius:50%!important;background:rgba(255,255,255,.14)!important;
  color:#fff!important;font:700 14px/1 system-ui!important;display:grid;place-items:center;cursor:pointer;
}
.dots80 span{padding-inline:3px;font-variant-numeric:tabular-nums;white-space:nowrap}

/* === 1.3.80 In-app Masked Password Modal === */
.pw80-wrap{
  position:fixed;inset:0;z-index:260;display:grid;place-items:center;padding:20px;
  background:rgba(6,10,16,.66);backdrop-filter:blur(4px);
}
.pw80-card{
  width:100%;max-width:360px;padding:20px;border-radius:18px;
  border:2px solid var(--ink,#17110f);background:var(--card,#fffdfb);color:var(--ink,#17110f);
  box-shadow:6px 6px 0 var(--ink,#17110f);
}
.pw80-eyebrow{margin:0 0 6px;font:700 10px/1 "Geist Mono",monospace;letter-spacing:.14em;opacity:.72}
.pw80-title{margin:0 0 12px;font:800 18px/1.25 Gabarito,system-ui,sans-serif}
.pw80-row{display:flex;gap:8px;align-items:center}
.pw80-input{
  flex:1;min-width:0;height:44px;padding:0 12px;border-radius:12px;
  border:2px solid var(--ink,#17110f);background:var(--paper,#fff);color:var(--ink,#17110f);
  font:600 15px "Plus Jakarta Sans",system-ui,sans-serif;
}
.pw80-eye{
  height:44px;padding:0 12px;border-radius:12px;border:2px solid var(--ink,#17110f);
  background:var(--paper-2,#f4ebe3);color:var(--ink,#17110f);font:700 12px system-ui;cursor:pointer;
}
.pw80-err{min-height:18px;margin:8px 0 0;color:#d62f4b;font:600 12.5px system-ui}
.pw80-acts{display:flex;justify-content:flex-end;gap:8px;margin-top:10px}
"""
flow_css = flow_css + extra_css

# ============================================================================
# Extract & write patched assets (for browser verification)
# ============================================================================
if PATCHED_ASSETS.exists():
    shutil.rmtree(PATCHED_ASSETS)
for info in z.infolist():
    if info.filename.startswith("assets/"):
        target = PATCHED_ASSETS / info.filename[len("assets/"):]
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(z.read(info))

REMOVED = {
    "assets/props/greens.webp",
    "assets/props/noodles.webp",
    "assets/props/dollars.webp",
    "assets/props/pen55-OFL.txt",
    "assets/props/express53.webp",
}
for rem in REMOVED:
    p = PATCHED_ASSETS / rem[len("assets/"):]
    if p.exists():
        p.unlink()

# Copy new Christmas assets
new_files = {}
for fn in ["xmas-zomato-80.webp", "xmas-garland-80.webp", "santa-hat-80.webp"]:
    src = ASSETS80 / fn
    assert src.exists(), f"Missing {src}"
    dst = PATCHED_ASSETS / "props" / fn
    dst.write_bytes(src.read_bytes())
    new_files[f"assets/props/{fn}"] = src.read_bytes()

# Copy alpha-cleaned 3D props (studio0..8, layer0..7, fx15, fx25)
replacements = {}
for f in sorted((ASSETS80 / "props").glob("*.webp")):
    b = f.read_bytes()
    (PATCHED_ASSETS / "props" / f.name).write_bytes(b)
    replacements[f"assets/props/{f.name}"] = b
print(f"OK: Bundled 3 new Christmas assets + {len(replacements)} alpha-cleaned 3D props")

(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js").write_text(js, encoding="utf-8")
(PATCHED_ASSETS / "flow.css").write_text(flow_css, encoding="utf-8")

# Syntax check!
chk = subprocess.run(["node", "--check", str(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js")], capture_output=True, text=True)
assert chk.returncode == 0, f"JS syntax check FAILED:\n{chk.stderr}"
print("OK: node --check passed on v1.3.80 JS!")

# Patch AndroidManifest.xml (versionCode 82 -> 84, versionName 1.3.78 -> 1.3.80)
manifest = bytearray(z.read("AndroidManifest.xml"))
def u(i): return struct.unpack_from("<I", manifest, i)[0]
def h(i): return struct.unpack_from("<H", manifest, i)[0]
def sname(i):
    a = 8 + u(28) + u(36 + 4 * i)
    return manifest[a + 2 : a + 2 + 2 * h(a)].decode("utf-16le")

i = 8
bumped = False
while i < len(manifest):
    if h(i) == 258 and sname(u(i + 20)) == "manifest":
        for j in range(h(i + 28)):
            a = i + 16 + h(i + 24) + j * h(i + 26)
            if sname(u(a + 4)) == "versionCode":
                old_vc = u(a + 16)
                struct.pack_into("<I", manifest, a + 16, old_vc + 2)
                print(f"OK: versionCode {old_vc} -> {old_vc + 2}")
                bumped = True
    i += u(i + 4)
assert bumped, "versionCode not found!"
old_vn = "1.3.78".encode("utf-16le")
new_vn = "1.3.80".encode("utf-16le")
assert old_vn in manifest and len(old_vn) == len(new_vn)
manifest = bytes(manifest).replace(old_vn, new_vn)
print("OK: versionName 1.3.78 -> 1.3.80")

# Rebuild unsigned APK
with zipfile.ZipFile(UNSIGNED, "w") as out:
    for info in z.infolist():
        f = info.filename
        if f in REMOVED:
            continue
        if re.match(r"META-INF/(MANIFEST\.MF|[^/]+\.(SF|RSA|DSA|EC))$", f):
            continue
        if f == "AndroidManifest.xml":
            d = manifest
        elif f == js_path:
            d = js.encode("utf-8")
        elif f == "assets/flow.css":
            d = flow_css.encode("utf-8")
        elif f in replacements:
            d = replacements[f]
        else:
            d = z.read(info)
        info.extra = b""
        out.writestr(info, d)
    for f, d in new_files.items():
        zi = zipfile.ZipInfo(f)
        zi.compress_type = zipfile.ZIP_STORED
        out.writestr(zi, d)

if ALIGNED.exists():
    ALIGNED.unlink()
za = subprocess.run(["/opt/android-sdk/build-tools/35.0.0/zipalign", "-p", "4", str(UNSIGNED), str(ALIGNED)], capture_output=True, text=True)
assert za.returncode == 0, f"zipalign failed:\n{za.stderr}"
print(f"OK: zipalign passed -> {ALIGNED} ({ALIGNED.stat().st_size / 1024 / 1024:.2f} MB)")
