import os, re, shutil, struct, subprocess, zipfile
from pathlib import Path
from PIL import Image

SCRATCH = Path(os.environ["SCRATCH"])
SRC_APK = SCRATCH / "apk-1.3.78" / "CardCrate-Core-1.3.78.apk"
ASSETS80 = Path(os.environ.get("ASSETS80", str(SCRATCH / "assets-1.3.80")))
DHUN_CACHE = Path(os.environ.get("DHUN_CACHE", str(SCRATCH / "assets-1.3.82" / "dhun65")))
OUT_DIR = SCRATCH / "apk-1.3.94"
OUT_DIR.mkdir(parents=True, exist_ok=True)
UNSIGNED = OUT_DIR / "CardCrate-Core-1.3.94-unsigned.apk"
ALIGNED = OUT_DIR / "CardCrate-Core-1.3.94-aligned.apk"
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
# ALL v1.3.79–v1.3.81 VERIFIED FIXES
# ============================================================================
sub('Gd="1.3.78"', 'Gd="1.3.94"', "version Gd -> 1.3.94")

sub(
    'k.useEffect(()=>{if(!Ht&&ke===null&&!Xe&&!T&&!Ze&&z===null)return;const N=R=>{R.key==="Escape"&&(Ht?Q(!1):ke!==null?he(null):Xe?Ke(!1):T?ye(!1):Ze?Ne():It.current())};return window.addEventListener("keydown",N),()=>window.removeEventListener("keydown",N)},[Ht,ke,Xe,T,Ze,z]);',
    'k.useEffect(()=>{if(!Ht&&!Ot&&!xe&&!P&&!We&&!Qt&&ke===null&&!Xe&&!T&&!Ze&&z===null)return;const N=R=>{R.key==="Escape"&&(Ht?Q(!1):Ot?Ut(null):xe?ve(null):P?ne(!1):We?ha(!1):Qt?Et(null):ke!==null?he(null):Xe?Ke(!1):T?ye(!1):Ze?Ne():It.current())};return window.addEventListener("keydown",N),()=>window.removeEventListener("keydown",N)},[Ht,Ot,xe,P,We,Qt,ke,Xe,T,Ze,z]);',
    "global Escape handler all dialogs",
)

sub(
    'function Ne(T){if(T.key==="Escape"){if(fe){T.stopPropagation(),L(!1);return}if(de){T.stopPropagation(),Ce(!1);return}o()}}',
    'function Ne(T){if(T.key==="Escape"){if(document.querySelector(".sheet,.palette,.filter-sheet,.pw80-wrap"))return;if(fe){T.stopPropagation(),L(!1);return}if(de){T.stopPropagation(),Ce(!1);return}o()}}',
    "CardDrawer Escape layering",
)

sub(
    'H=E.reduce((Ne,T)=>Ne+T.amount,0),se=r.originalValue>0?Math.min(100,H/r.originalValue*100):0,ee=p7(Math.min(H,r.originalValue),r.originalValue)',
    'H=E.reduce((Ne,T)=>Ne+T.amount,0),_u79=Math.max(H,Math.max(0,r.originalValue-r.value)),se=r.originalValue>0?Math.min(100,_u79/r.originalValue*100):0,ee=p7(Math.min(_u79,r.originalValue),r.originalValue)',
    "CardDrawer usedPercent math",
)
sub('style:{width:`${Math.max(2,se)}%`}', 'style:{width:`${se>0?Math.max(2,se):0}%`}', "CardDrawer 0% bar width")

sub(
    'const Ve=Be?`Expired ${ke}`:`Exp ${ke} · ${De===0?"today":`${De}d left`}`;',
    'const Ve=Be?`Expired ${ke}`:!r.expiry||r.noExpiry||!Number.isFinite(De)?"No expiry":`Exp ${ke} · ${De===0?"today":`${De}d left`}`;',
    "CardDrawer no-expiry label",
)

sub(
    'children:[n.jsx(ty,{size:16})," Gift this forward"]}),r.givenTo&&n.jsxs("p",{className:"drawer__hint",children:["Given to ",r.givenTo,"."]})]})]})]})]}),Fe&&n.jsx("footer",{className:"use41"',
    'children:[n.jsx(ty,{size:16})," Gift this forward"]})]}),r.givenTo&&n.jsxs("p",{className:"drawer__hint",children:["Given to ",r.givenTo,"."]})]})]})]}),Fe&&n.jsx("footer",{className:"use41"',
    "CardDrawer Given to visible after gifting",
)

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

sub(
    'if(Ly(tag,l)<=0)return {kind:"current",version:l};\n hint75(tag);\n const v=tag.replace(/^v/i,""), names=["CardCrate-Core-"+v+".apk","CardCrate-"+v+".apk"];\n const asset=names.map(name=>o.assets?.find(a=>a.name===name&&a.size>0&&a.browser_download_url==="https://github.com/"+Bu+"/releases/download/"+tag+"/"+name)).find(Boolean);\n if(!asset)return error(latest75+" is published. Its Android download isn\'t ready yet. Please retry later.");\n return {kind:"available",release:By({...o,assets:[asset]})}',
    'if(Ly(tag,l)<=0)return {kind:"current",version:l};\n const v=tag.replace(/^v/i,""), names=["CardCrate-Core-"+v+".apk","CardCrate-"+v+".apk"];\n const asset=names.map(name=>o.assets?.find(a=>a.name===name&&a.size>0&&a.browser_download_url==="https://github.com/"+Bu+"/releases/download/"+tag+"/"+name)).find(Boolean);\n if(!asset)return error(tag+" is published. Its Android download isn\'t ready yet. Please retry later.");\n hint75(tag);\n return {kind:"available",release:By({...o,assets:[asset]})}',
    "updater hint75 after asset check",
)

sub(
    '["Company","Code","PIN","Balance (INR)","Original (INR)","Spent (INR)","Expires","Category","Status","Note","Added"]',
    '["Company","Code","PIN",`Balance (${ai})`,`Original (${ai})`,`Spent (${ai})`,"Expires","Category","Status","Note","Added"]',
    "CSV dynamic currency header",
)

sub('Shopping:"#FF9CC4",Travel:"#4FE3FF",Beauty:"#FFB6E1"', 'Shopping:"#FF9CC4",Travel:"#4FE3FF",Beauty:"#E07BE0"', "Beauty donut color")

sub(
    'Croma:"croma78",Dell:"croma",HP:"croma",Lenovo:"croma",Asus:"croma",Acer:"croma"',
    'Croma:"croma78",Dell:"croma78",HP:"croma78",Lenovo:"croma78",Asus:"croma78",Acer:"croma78"',
    "Electronics croma78 consistency",
)

sub(
    'o===8&&(m.receivedFrom="Flipkart SuperCoins")',
    'o===6&&(m.receivedFrom="Rhea"),o===8&&(m.receivedFrom="Flipkart SuperCoins")',
    "Croma demo card receivedFrom",
)

sub(
    'if(!img.src.includes("/covers/")||!bg?.classList.contains("edge78")||!img.naturalWidth||!img.clientWidth||!img.clientHeight)return;',
    'if(!img.src.includes("/covers/")||img.closest(".folder-grid")||!bg?.classList.contains("edge78")||!img.naturalWidth||!img.clientWidth||!img.clientHeight)return;',
    "edge78 skip hidden folder-grid",
)

sub('"health.noteRisk":"एक हफ़्ते में खत्म हो जाएगा"', '"health.noteRisk":"का बैलेंस एक हफ़्ते में खत्म हो जाएगा"', "Hindi health.noteRisk")

# NEW IN v1.3.88: IN-APP CONFIRM MODAL (all 5 window.confirm) +
#                 INSIGHTS MONTHLY SERIES CLOSED-CARD FIX + 13 MB LIGHTER APK!
# ============================================================================
pw_and_confirm = '''function pwPrompt80(title,minLen){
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
function confirm82(title,body,okLabel,danger){
 return new Promise(resolve=>{
  const old=document.querySelector(".pw80-wrap");if(old)old.remove();
  const wrap=document.createElement("div");wrap.className="pw80-wrap";wrap.setAttribute("role","alertdialog");wrap.setAttribute("aria-modal","true");wrap.setAttribute("aria-label",title);
  wrap.innerHTML='<div class="pw80-card"><p class="pw80-eyebrow">'+(danger?'PLEASE CONFIRM':'CARD CRATE')+'</p><h3 class="pw80-title"></h3><p class="pw80-body"></p><div class="pw80-acts"><button type="button" class="btn pw80-cancel">Cancel</button><button type="button" class="btn '+(danger?'btn--danger':'btn--primary')+' pw80-ok"></button></div></div>';
  wrap.querySelector(".pw80-title").textContent=title;
  wrap.querySelector(".pw80-body").textContent=body;
  const okBtn=wrap.querySelector(".pw80-ok");okBtn.textContent=okLabel||"Confirm";
  const close=val=>{document.removeEventListener("keydown",onKey,true);wrap.remove();resolve(val)};
  const onKey=e=>{if(e.key==="Escape"){e.stopImmediatePropagation();e.preventDefault();close(false)}else if(e.key==="Enter"){e.preventDefault();close(true)}};
  wrap.querySelector(".pw80-cancel").onclick=()=>close(false);
  okBtn.onclick=()=>close(true);
  wrap.onmousedown=e=>{if(e.target===wrap)close(false)};
  document.addEventListener("keydown",onKey,true);
  document.body.appendChild(wrap);
  setTimeout(()=>okBtn.focus(),30);
 });
}
'''
sub('async function wr(){const N=window.prompt("Choose a password for this backup file (at least 6 characters):");if(!N)return;',
    pw_and_confirm + 'async function wr(){const N=await pwPrompt80("Choose a backup password (min 6 characters)",6);if(!N)return;',
    "pwPrompt80 + confirm82 helpers & encrypted export")
sub('if(Cg(R)){const gt=window.prompt("Password for this backup:");if(!gt)return;W=await Eg(R,gt)}',
    'if(Cg(R)){const gt=await pwPrompt80("Enter password to restore backup",0);if(!gt)return;W=await Eg(R,gt)}',
    "encrypted restore masked password modal")
sub('onBiometric:()=>La().catch(()=>window.alert("The vault could not be read. Please retry."))',
    'onBiometric:()=>La().catch(()=>Re("The vault could not be read. Please retry.","error"))',
    "biometric error toast")

# Replace ALL 5 window.confirm() calls with in-app confirm82()!
sub(
    'async function _r(){if(window.confirm("Remove the lock? Codes will be stored readable on this device again.")){',
    'async function _r(){if(await confirm82("Remove app lock?","Codes will be stored readable on this device again.","Remove lock",true)){',
    "confirm82 [1] remove lock",
)
sub(
    'async function Nl(){var N;window.confirm("Reset the vault? Every card and setting is deleted — there is no recovery.")&&(',
    'async function Nl(){var N;await confirm82("Reset the vault?","Every card and setting is deleted — there is no recovery.","Reset vault",true)&&(',
    "confirm82 [2] reset vault",
)
sub(
    'Ju=k.useCallback(()=>{const N=pt.current.filter(kl).length;!N||!window.confirm("Remove "+N+" demo vouchers? Your other vouchers will stay in the vault.")||(b(R=>R.filter(W=>!kl(W))),f(R=>({...R,demoLoaded:!1})),Re("Demo vouchers removed","ok"))},[kl,Re])',
    'Ju=k.useCallback(async()=>{const N=pt.current.filter(kl).length;!N||!await confirm82("Remove "+N+" demo vouchers?","Your other vouchers will stay safe in the vault.","Remove demos",false)||(b(R=>R.filter(W=>!kl(W))),f(R=>({...R,demoLoaded:!1})),Re("Demo vouchers removed","ok"))},[kl,Re])',
    "confirm82 [3] remove demo vouchers",
)
sub(
    'window.confirm("Add "+je.length+" sample vouchers? They count toward your displayed balance. Remove them anytime in Settings.")&&(f(Se=>({...Se,demoLoaded:!0,onboarded:!0})),Sa(!1),ht("home"),b(Se=>[...je,...Se]),Ye("success"),Re("Demo vouchers added","ok","Remove them in Settings"))},[ht,Re])',
    'void confirm82("Add "+je.length+" sample vouchers?","They count toward your displayed balance. You can remove them anytime in Settings.","Add demos",false).then(ok=>{ok&&(f(Se=>({...Se,demoLoaded:!0,onboarded:!0})),Sa(!1),ht("home"),b(Se=>[...je,...Se]),Ye("success"),Re("Demo vouchers added","ok","Remove them in Settings"))})},[ht,Re])',
    "confirm82 [4] add demo vouchers",
)
sub(
    'async function kr(){var N;window.confirm("Delete every card, setting and the sealed vault on this device?")&&(',
    'async function kr(){var N;await confirm82("Delete everything?","Every card, setting and the sealed vault on this device will be permanently removed.","Delete all",true)&&(',
    "confirm82 [5] clear all data",
)

# Insights monthlySeries(): include closed/used cards with remaining value (matches totals().used!)
sub(
    'for(const b of(o=f.spends)!=null?o:[]){const x=(b.at||"").slice(0,7),p=h.get(x);p&&(p.used+=b.amount)}}return d}',
    'for(const b of(o=f.spends)!=null?o:[]){const x=(b.at||"").slice(0,7),p=h.get(x);p&&(p.used+=b.amount)}f.status==="used"&&f.value>0&&m&&(m.used+=f.value)}return d}',
    "Insights monthlySeries include closed/used value",
)

# Verify ZERO window.confirm / window.prompt / window.alert left in bundle!
for banned in ["window.confirm(", "window.prompt(", "window.alert("]:
    assert banned not in js, f"Found leftover {banned}!"
print("OK: Zero native confirm/prompt/alert calls left!")

# ============================================================================
# CSS (exact v1.3.81 zero-lag CSS + .pw80-body)
# ============================================================================
extra_css = """
/* === 1.3.79–1.3.88 fixes === */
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

/* Zero-lag "View voucher" button */
html body .app #main header.hero42.showcase[data-cinema=no][data-slide][data-product] .showcase__stage button.showcase__go{
  white-space:nowrap!important;min-width:max-content!important;
  padding:4px 5px 4px 13px!important;gap:7px!important;
  bottom:7%!important;
}
html body .app #main .hero42[data-cinema=no] .showcase__stage button.showcase__go span{
  flex:0 0 auto!important;position:relative!important;
}

html body .app .topbar,
html body .app .topbar :is(button,.icon-btn),
html body .app .dock{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}

/* In-app Password & Confirm modals (zero blur lag!) */
.pw80-wrap{
  position:fixed;inset:0;z-index:260;display:grid;place-items:center;padding:20px;
  background:rgba(6,10,16,.76);
}
.pw80-card{
  width:100%;max-width:360px;padding:20px;border-radius:18px;
  border:2px solid var(--ink,#17110f);background:var(--card,#fffdfb);color:var(--ink,#17110f);
  box-shadow:6px 6px 0 var(--ink,#17110f);
}
.pw80-eyebrow{margin:0 0 6px;font:700 10px/1 "Geist Mono",monospace;letter-spacing:.14em;opacity:.72}
.pw80-title{margin:0 0 10px;font:800 18px/1.25 Gabarito,system-ui,sans-serif}
.pw80-body{margin:0 0 14px;font:500 14px/1.45 "Plus Jakarta Sans",system-ui,sans-serif;color:var(--ink-soft,inherit);opacity:.88}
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
winter = Path(__file__).parent/'winter84'
flow_css += extra_css + (winter/'winter.css').read_text()
sub('const brand=b===3&&card\n if(brand&&id61(card))', 'const brand=b===3&&card\n if(brand&&!film&&train52(card)&&holiday83(day))return n.jsx(Express83,{card,hi},card.id)\n if(brand&&id61(card))','express')
sub('p.getDate()<=25;return k.useEffect','p.getDate()<=25,winter83=holiday83(S),express83=winter83&&!d&&!feature33&&b===3&&z&&train52(z),cap83=express83?"#06383b":be;return k.useEffect','season')
sub('P.style.setProperty("--cap",feature33?"#191332":be)','P.style.setProperty("--cap",feature33?"#191332":cap83)','header')
sub('ne.tint(feature33?"#191332":be)','ne.tint(feature33?"#191332":cap83)','status bar')
sub('[be,ze,fe,S,b,feature33]','[cap83,ze,fe,S,b,feature33]','sync')
sub('"data-express":b===3&&train52(z)?"yes":"no",','','drop duplicate data-express')
sub('style:{"--paperTone":merch','"data-express":express83?"yes":undefined,"data-winter":winter83?"yes":undefined,style:{"--paperTone":merch','season state')
sub('lang:r?"hi":"en",children:[o,!d&&n.jsxs("div",{className:"showcase__stage"', 'lang:r?"hi":"en",children:[winter83&&!d&&n.jsx("div",{className:"flakes83","aria-hidden":true}),o,!d&&n.jsxs("div",{className:"showcase__stage"', 'snow')
a=js.index('r.release.notes.split(')
b=js.index('.map((x,i)=>n.jsx("li"',a)
sub(js[a:b],'summary83(r.release,m)','short notes')
sub('const positions=new Map(order.map((id,i)',"""if(holiday83(day)){
 const index=list.findIndex(train52)
 if(index>=0){
  const second=list.length+3
  list.push({...list[index],rail84:true})
  const at=order.indexOf(index+3)
  order.splice((at+Math.floor((order.length+1)/2))%(order.length+1),0,second)
 }
}
 const positions=new Map(order.map((id,i)""",'space two Zomato scenes')
sub('train52(card)&&holiday83(day)','train52(card)&&!card.rail84&&holiday83(day)','train scene')
sub('b===3&&z&&train52(z),cap83','b===3&&z&&!z.rail84&&train52(z),cap83','train background')
sub('search:n.jsx("div",{className:"counter__find",children:n.jsxs("form"', 'search:n.jsxs("div",{className:"counter__find",children:[n.jsx("span",{className:"drift84","aria-hidden":true,children:[0,1,2,3,4].map(i=>n.jsx("i",{},i))}),n.jsxs("form"', 'snow cap')
sub('children:n.jsx("span",{"aria-hidden":"true",children:"×"})})]})})}),!fe&&O.length>0','children:n.jsx("span",{"aria-hidden":"true",children:"×"})})]})]})}),!fe&&O.length>0','search closure')
sub('summary83(r.release,m).map((x,i)=>n.jsx("li",{children:x},i))','summary83(r.release,m).map((x,i)=>n.jsxs("li",{children:[n.jsx("span",{"aria-hidden":true,children:icon84(x)}),n.jsx("span",{children:x})]},i))','release icons')
sub('},850)\n  return()=>{clearTimeout(timer);if(task','},children?.type===Oy?1250:children?.type===Gy?740:175)\n  return()=>{clearTimeout(timer);if(task','stagger tab preparation')
sub('warm64:j==="home"&&!x&&!Rt&&!Lt&&!h.privacyMode&&m.length>0','warm64:j==="home"&&!x&&!Rt&&!Lt&&!h.privacyMode&&m.length<100','prepare empty shelf too')
sub('if(je&&Je!==N)requestAnimationFrame(()=>{if(br.current===N){Mv("tab");lr("tab")}});','if(je&&Je!==N)requestAnimationFrame(()=>{setTimeout(()=>{if(br.current===N){Mv("tab");lr("tab")}},0)});','defer feedback work until paint')
sub('const W=((N=window.requestIdleCallback)!=null?N:(je=>window.setTimeout(je,300)))(()=>r2(),{timeout:750});return()=>{typeof W=="number"&&window.cancelIdleCallback&&window.cancelIdleCallback(W)}', """let job;const timer=setTimeout(()=>{if(document.hidden||ka.length)return
 if(window.requestIdleCallback)job=window.requestIdleCallback(()=>{if(!document.hidden)r2()},{timeout:1800})
 else r2()},4200);return()=>{clearTimeout(timer);if(job!=null)window.cancelIdleCallback?.(job)}""",'warm scanner outside launch')
sub('className:"dock__scan",onClick:()=>{show(true);','className:"dock__scan",onPointerDown:()=>{if(!ka.length)r2()},onClick:()=>{show(true);','start OCR on scan intent')
nav_start=js.index('if(je&&Je!==N&&(Je==="home"||N==="home")){')
nav_end=js.index('if(je&&Je!==N)requestAnimationFrame',nav_start)
sub(js[nav_start:nav_end],'','avoid global restyle during navigation')
js+='\n'+(winter/'winter.js').read_text()



# ============================================================================
# NEW IN v1.3.94: BACKUP REMINDER NUDGE + CUSTOM EXPIRY PRESETS/MORNING SLOT
#                 + SMART AUTO-ARCHIVE (USED & EXPIRED) WITH UNDO
# ============================================================================

# A. Settings defaults (opt-in auto-archive so nothing hides silently; backup nudge default 14d)
sub(
    'notifications:!1,demoLoaded:!1,onboarded:!1,unboxed:!1};',
    'notifications:!1,demoLoaded:!1,onboarded:!1,unboxed:!1,backupReminderDays:14,autoArchiveUsedDays:0,autoArchiveExpiredDays:0};',
    'v1.3.94 settings defaults',
)

# B. Track usedAt date on card sanitizer + all 4 transitions to status:"used"
sub(
    r'addedAt:/^\d{4}-\d{2}-\d{2}$/.test((r=o.addedAt)!=null?r:"")?o.addedAt:new Date().toISOString().slice(0,10),spends:',
    r'addedAt:/^\d{4}-\d{2}-\d{2}$/.test((r=o.addedAt)!=null?r:"")?o.addedAt:new Date().toISOString().slice(0,10),usedAt:/^\d{4}-\d{2}-\d{2}$/.test(o.usedAt||"")?o.usedAt:void 0,spends:',
    'preserve usedAt in card sanitizer',
)
sub(
    'status:f===0?"used":l.status,spends:[v,...qo(l)]}',
    'status:f===0?"used":l.status,usedAt:f===0?(na(r)):l.usedAt,spends:[v,...qo(l)]}',
    'stamp usedAt on spend reaching 0',
)
sub(
    'status:"used",closeKind:"claim"}}',
    'status:"used",closeKind:"claim",usedAt:na(i)}}',
    'stamp usedAt on claim in full',
)
sub(
    'status:"used",closeKind:"unknown"}}',
    'status:"used",closeKind:"unknown",usedAt:na()}}',
    'stamp usedAt on close unknown',
)
sub(
    'givenTo:R,status:"used",note:`${je.note}${je.note?" · ":""}given to ${R}`.trim()}',
    'givenTo:R,status:"used",usedAt:na(),note:`${je.note}${je.note?" · ":""}given to ${R}`.trim()}',
    'stamp usedAt on gift forward',
)

# C. Record successful encrypted & plain backups; clear on reset/clear-all
sub(
    'Re(window.CrateExport?"Encrypted backup saved":"Encrypted download started","ok","Needs the password to restore")',
    'recordBackup89(pt.current.filter(c=>!kl(c)).length,"encrypted"),Re(window.CrateExport?"Encrypted backup saved":"Encrypted download started","ok","Needs the password to restore")',
    'record encrypted backup timestamp',
)
sub(
    'Re(window.CrateExport?"Backup saved":"Backup download started","ok",`${pt.current.length} cards`)',
    'recordBackup89(pt.current.filter(c=>!kl(c)).length,"plain"),Re(window.CrateExport?"Backup saved":"Backup download started","ok",`${pt.current.length} cards`)',
    'record plain backup timestamp',
)
sub(
    'await Am(),Pp(),Nt(null),la.current=null,Oe(null),b([]),Vt(!1),f({...ns}),Re("Vault reset")',
    'await Am(),Pp(),clearBackup89(),Nt(null),la.current=null,Oe(null),b([]),Vt(!1),f({...ns}),Re("Vault reset")',
    'clear backup89 on reset vault',
)
sub(
    'await Am(),Pp(),Nt(null),la.current=null,Oe(null),Vt(!1),b([]),f({...ns,onboarded:!0}),Re("Everything cleared")',
    'await Am(),Pp(),clearBackup89(),Nt(null),la.current=null,Oe(null),Vt(!1),b([]),f({...ns,onboarded:!0}),Re("Everything cleared")',
    'clear backup89 on clear all data',
)

# D. Auto-archive helper effect inside App (placed AFTER kl so zero TDZ & valid const list!)
auto_arch_js = (
    'archiveNow89=k.useCallback((targets)=>{'
    'if(!targets.length)return;'
    'const chosen=new Set(targets),undo=new Map();'
    'b(R=>archiveRows89(R,chosen,undo));'
    'Re(targets.length===1?"1 card archived":targets.length+" cards archived","ok","Find in Shelf → Archived",()=>{b(R=>R.map(c=>undo.get(c)||c))})'
    '},[Re]),'
    '_archEff89=k.useEffect(()=>{'
    'if(x||at||!Bn.current)return;'
    'const elig=eligibleArchive89(m,kl,h.autoArchiveUsedDays,h.autoArchiveExpiredDays);'
    'let cancelled=false;'
    'archiveGrace89(elig,()=>cancelled).then(ready=>{if(!cancelled&&ready.length)archiveNow89(ready)}).catch(()=>{});'
    'return ()=>{cancelled=true}'
    '},[x,at,m,kl,h.autoArchiveUsedDays,h.autoArchiveExpiredDays,archiveNow89]),'
)
sub(
    'Sl=k.useMemo(()=>m.filter(kl).length,[m,kl]),Ju=k.useCallback(',
    'Sl=k.useMemo(()=>m.filter(kl).length,[m,kl]),' + auto_arch_js + 'Ju=k.useCallback(',
    'auto-archive effect & undoable archiveNow89 (post-kl)',
)

# E. Pass cards, isDemo, onSaveBackup, onArchiveNow to Home (_y) and Settings (Gy)
sub(
    'onGoInsights:()=>ht("insights"),onLoadDemo:ys,bands:Ca,onGoBand:N=>{ht("shelf"),O("all"),pe(""),cn(N)}}),[gr,m,di,Le,h.language,x,et,bt,ia,sn,Un,ht,ys,Ca,cn])',
    'onGoInsights:()=>ht("insights"),onLoadDemo:ys,bands:Ca,onGoBand:N=>{ht("shelf"),O("all"),pe(""),cn(N)},backupReminderDays:h.backupReminderDays,isDemo89:kl,onSaveBackup89:()=>{wr()}}),[gr,m,di,Le,h.language,h.backupReminderDays,x,et,bt,ia,sn,Un,ht,ys,Ca,cn,kl])',
    'pass backup89 props to Home',
)
sub(
    'onLoadDemo:z,demoCount:ae,onRemoveDemo:I,onClearData:G,onReplayOnboarding:me,onReplayIntro:pe})',
    'onLoadDemo:z,demoCount:ae,onRemoveDemo:I,onClearData:G,onReplayOnboarding:me,onReplayIntro:pe,cards89:cards89,isDemo89:isDemo89,onArchiveNow89:onArchiveNow89})',
    'Gy accept v1.3.94 props',
)
sub(
    'n.jsx(Gy,{demoCount:Sl,onRemoveDemo:Ju,settings:h,',
    'n.jsx(Gy,{cards89:m,isDemo89:kl,onArchiveNow89:archiveNow89,demoCount:Sl,onRemoveDemo:Ju,settings:h,',
    'App pass v1.3.94 props to Gy',
)

# F. Render BackupNudge89 cleanly on Home above Next 7 Days panel
sub(
    'onLoadDemo:V,bands:O,onGoBand:z}){',
    'onLoadDemo:V,bands:O,onGoBand:z,backupReminderDays:brd89=14,isDemo89:demo89=()=>!1,onSaveBackup89:saveBk89}){',
    '_y accept v1.3.94 props',
)
sub(
    'n.jsxs("div",{className:"panel weekPanel",hidden:fe||!!G,',
    '!fe&&!G&&n.jsx(BackupNudge89,{cards:i,isDemo:demo89,intervalDays:brd89,hi:d==="hi",onSave:saveBk89}),n.jsxs("div",{className:"panel weekPanel",hidden:fe||!!G,',
    'render BackupNudge89 on Home',
)

# G. Render RemindEnhance89 + Housekeep89 inside Settings -> Reminders (set-remind)
sub(
    '· "):"Reminders are off.":"Choose at least one day to receive reminders."]})]}),n.jsxs(Fs,{id:"set-privacy",',
    '· "):"Reminders are off.":"Choose at least one day to receive reminders."]}),n.jsx(RemindEnhance89,{settings:l,cards:cards89,onChange:r,hi:Z}),n.jsx(Housekeep89,{settings:l,cards:cards89,isDemo:isDemo89,onChange:r,onArchiveNow:onArchiveNow89,hi:Z})]}),n.jsxs(Fs,{id:"set-privacy",',
    'render RemindEnhance89 & Housekeep89 in set-remind',
)

# H. Render BackupHealth89 inside Settings -> Import & backup (set-data)
sub(
    'id:"set-data",title:i("settings.privacyData"),icon:n.jsx(No,{size:22}),blurb:Z?"बैकअप, इम्पोर्ट और एक्सपोर्ट":"Restore, import and export vouchers",children:n.jsxs("div",{className:"data-rows",children:[',
    'id:"set-data",title:i("settings.privacyData"),icon:n.jsx(No,{size:22}),blurb:Z?"बैकअप, इम्पोर्ट और एक्सपोर्ट":"Restore, import and export vouchers",children:n.jsxs(k.Fragment,{children:[n.jsx(BackupHealth89,{settings:l,cards:cards89,isDemo:isDemo89,onChange:r,onBackupEncrypted:j,hi:Z}),n.jsxs("div",{className:"data-rows",children:[',
    'open BackupHealth89 wrapper in set-data',
)
sub(
    'children:i("data.importCsvHint")})]}),n.jsx(ea,{size:16})]})]})}),n.jsx(Fs,{id:"set-learn",',
    'children:i("data.importCsvHint")})]}),n.jsx(ea,{size:16})]})]})]})}),n.jsx(Fs,{id:"set-learn",',
    'close BackupHealth89 wrapper in set-data',
)

# I. Append pure JS helpers & components
js += r"""
/* === v1.3.94 Backup Nudge, Expiry Presets & Auto-Archive === */
const BK_KEY89="cc.backup89";
function readBackup89(){
 try{const r=JSON.parse(localStorage.getItem(BK_KEY89)||"null");return r&&typeof r==="object"?r:null}catch{return null}
}
function recordBackup89(count,kind){
 try{localStorage.setItem(BK_KEY89,JSON.stringify({at:Date.now(),count:Number(count)||0,kind:kind||"encrypted",snoozeUntil:0}))}catch{}
 try{window.dispatchEvent(new Event("cc-backup89"))}catch{}
}
function snoozeBackup89(days=3){
 const cur=readBackup89()||{at:0,count:0,kind:null};
 cur.snoozeUntil=Date.now()+days*86400000;
 try{localStorage.setItem(BK_KEY89,JSON.stringify(cur))}catch{}
 try{window.dispatchEvent(new Event("cc-backup89"))}catch{}
}
function clearBackup89(){
 try{localStorage.removeItem("cc.archiveWait89");localStorage.removeItem(BK_KEY89)}catch{}
 try{window.dispatchEvent(new Event("cc-backup89"))}catch{}
}
function useBackup89(){
 const [st,setSt]=k.useState(readBackup89);
 k.useEffect(()=>{
  const sync=()=>setSt(readBackup89());
  window.addEventListener("cc-backup89",sync);
  window.addEventListener("storage",sync);
  return()=>{window.removeEventListener("cc-backup89",sync);window.removeEventListener("storage",sync)};
 },[]);
 return st;
}
function backupStatus89(cards,isDemo,bk,intervalDays){
 const real=(cards||[]).filter(c=>!(isDemo&&isDemo(c)));
 const n=real.length;
 if(!n)return{level:"empty",realCount:0,daysSince:null,newCards:0,needsNudge:!1,snoozed:!1,kind:null,hasBk:!1,overdue:!1};
 const now=Date.now();
 const snoozed=!!(bk&&bk.snoozeUntil>now);
 const hasBk=!!(bk&&bk.at>0);
 const daysSince=hasBk?Math.max(0,Math.floor((now-bk.at)/86400000)):null;
 const newCards=hasBk?Math.max(0,n-(Number(bk.count)||0)):n;
 const overdue=hasBk&&intervalDays>0&&daysSince>=intervalDays;
 const needsNudge=intervalDays>0&&(!hasBk||overdue||newCards>0);
 const level=!hasBk?"warn":overdue||newCards>0||bk.kind==="plain"?"warn":"ok";
 return{level,realCount:n,daysSince,newCards,needsNudge,snoozed,kind:bk?.kind||null,hasBk,overdue};
}
function BackupNudge89({cards,isDemo,intervalDays,hi,onSave}){
 const bk=useBackup89();
 const s=backupStatus89(cards,isDemo,bk,intervalDays==null?14:Number(intervalDays));
 if(!s.needsNudge||s.snoozed||!s.realCount)return null;
 let title,sub;
 if(!s.hasBk){
  title=hi?"वॉल्ट का बैकअप नहीं लिया":"No backup yet";
  sub=hi?s.realCount+" वाउचर सुरक्षित करने के लिए एन्क्रिप्टेड बैकअप सेव करें।":"Protect "+s.realCount+" voucher"+(s.realCount===1?"":"s")+" with an encrypted backup.";
 }else if(s.overdue){
  title=hi?"बैकअप "+s.daysSince+" दिन पुराना है":"Last backup "+s.daysSince+"d ago";
  sub=s.newCards>0?(hi?s.newCards+" नए वाउचर जुड़े हैं — अभी सेव करें।":"+"+s.newCards+" new voucher"+(s.newCards===1?"":"s")+" unsaved."):(hi?"डेटा सुरक्षित रखने के लिए नया बैकअप लें।":"Save a fresh encrypted copy.");
 }else{
  title=hi?s.newCards+" नए वाउचर का बैकअप बाकी":"+"+s.newCards+" new voucher"+(s.newCards===1?"":"s")+" since backup";
  sub=hi?"पिछला बैकअप "+s.daysSince+" दिन पहले लिया था।":"Last backup saved "+(s.daysSince===0?"today":s.daysSince+"d ago")+".";
 }
 return n.jsxs("aside",{className:"nudge89",role:"region","aria-label":hi?"बैकअप रिमाइंडर":"Backup reminder",children:[
  n.jsxs("div",{className:"nudge89__body",children:[
   n.jsx("span",{className:"nudge89__dot","aria-hidden":true}),
   n.jsxs("div",{children:[n.jsx("strong",{children:title}),n.jsx("p",{children:sub})]})
  ]}),
  n.jsxs("div",{className:"nudge89__acts",children:[
   n.jsx("button",{type:"button",className:"btn btn--primary nudge89__save",onClick:()=>onSave&&onSave(),children:hi?"अभी सेव करें":"Save now"}),
   n.jsx("button",{type:"button",className:"btn nudge89__later",onClick:()=>snoozeBackup89(3),children:hi?"बाद में":"Later"})
  ]})
 ]});
}
function BackupHealth89({settings,cards,isDemo,onChange,onBackupEncrypted,hi}){
 const bk=useBackup89();
 const iv=settings.backupReminderDays==null?14:Number(settings.backupReminderDays);
 const s=backupStatus89(cards,isDemo,bk,iv);
 let line;
 if(!s.realCount)line=hi?"सिर्फ़ डेमो या खाली वॉल्ट — असली वाउचर जुड़ते ही ट्रैक होगा।":"No real vouchers yet — backup tracking starts automatically.";
 else if(!s.hasBk)line=hi?"अभी तक कोई बैकअप नहीं · "+s.realCount+" वाउचर असुरक्षित":"No backup yet · "+s.realCount+" voucher"+(s.realCount===1?"":"s")+" unprotected";
 else line=(s.daysSince===0?(hi?"आज सेव किया":"Saved today"):(s.daysSince+"d ago"))+" · "+(s.kind==="encrypted"?(hi?"एन्क्रिप्टेड":"Encrypted"):(hi?"प्लेन JSON":"Plain JSON"))+(s.newCards>0?(" · +"+s.newCards+" new"):(hi?" · बदलाव के बाद फिर सेव करें":" · Back up again after edits"));
 return n.jsxs("div",{className:"bkhealth89",children:[
  n.jsxs("div",{className:"bkhealth89__top",children:[
   n.jsx("span",{className:"bkhealth89__dot is-"+(s.realCount?s.level:"empty"),"aria-hidden":true}),
   n.jsxs("div",{className:"bkhealth89__txt",children:[
    n.jsx("strong",{children:hi?"बैकअप स्थिति":"Backup health"}),
    n.jsx("span",{children:line})
   ]})
  ]}),
  n.jsxs("div",{className:"bkhealth89__row",children:[
   n.jsx("span",{className:"bkhealth89__lbl",children:hi?"रिमाइंडर अंतराल":"Nudge interval"}),
   n.jsx("div",{className:"chip-grid bkhealth89__chips",children:[7,14,30,0].map(d=>n.jsx("button",{type:"button",className:"chip"+(iv===d?" is-on":""),"aria-pressed":iv===d,onClick:()=>onChange({backupReminderDays:d}),children:d===0?(hi?"बंद":"Off"):d+"d"},d))})
  ]}),
  s.realCount>0&&s.level==="warn"&&n.jsx("button",{type:"button",className:"btn btn--primary bkhealth89__cta",onClick:()=>onBackupEncrypted&&onBackupEncrypted(),children:hi?"एन्क्रिप्टेड बैकअप लें":"Save encrypted backup"})
 ]});
}
function validExpiry89(c){
 if(!c||c.noExpiry||!/^\d{4}-\d{2}-\d{2}$/.test(c.expiry))return false;
 const d=new Date(c.expiry+"T12:00:00Z");
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===c.expiry;
}
function permission89(){
 try{
  if(window.CrateAlerts)return window.CrateAlerts.allowed()===true;
  if(typeof Notification!=="undefined")return Notification.permission==="granted";
 }catch{}
 return null;
}
function reminderPreview89(settings,cards,permission,hi){
 if(!settings.notifications)return hi?"रिमाइंडर बंद हैं। पहले इन्हें चालू करें।":"Reminders are off. Turn them on to receive alerts.";
 const days=[...new Set(Array.isArray(settings.reminderDays)?settings.reminderDays:[])].filter(d=>Number.isInteger(d)&&d>=0&&d<=365);
 if(!days.length)return hi?"अलर्ट के दिन चुनें।":"Choose reminder days to receive expiry alerts.";
 if(permission!==true)return permission===false?(hi?"फ़ोन सेटिंग में नोटिफ़िकेशन की अनुमति दें।":"Allow notifications in phone settings."):(hi?"अनुमति जाँचने के लिए टेस्ट अलर्ट भेजें।":"Send a test alert to check notification access.");
 const dates=new Set();
 for(const c of cards||[]){
  if(!validExpiry89(c)||c.status!=="active"||!(c.value>0||c.amountUnknown===true))continue;
  const left=qe(c.expiry);
  if(!Number.isInteger(left)||left<0)continue;
  for(const day of days)if(left>=day)dates.add(left-day);
 }
 if(!dates.size)return hi?"अभी कोई अलर्ट तय नहीं है।":"No upcoming expiry reminders.";
 let first=Infinity,count=0;
 for(const d of dates){first=Math.min(first,d);if(d<7)count++}
 const when=first===0?(hi?"आज":"today"):first===1?(hi?"कल":"tomorrow"):(hi?first+" दिन बाद":"in "+first+" days");
 return hi?"रिमाइंडर की तारीख़ · "+when+" · अगले 7 दिनों में "+count+" दिन":"Reminder date · "+when+" · "+count+" reminder day"+(count===1?"":"s")+" in next 7 days";
}
function RemindEnhance89({settings,cards,onChange,hi}){
 const ne=Array.isArray(settings.reminderDays)?settings.reminderDays:[];
 const eq=(a,b)=>a.length===b.length&&[...a].sort((x,y)=>y-x).every((v,i)=>v===b[i]);
 const presets=[
  {id:"early",label:hi?"जल्दी":"Early",days:[14,7,3,1,0]},
  {id:"bal",label:hi?"संतुलित":"Balanced",days:[7,3,1,0]},
  {id:"min",label:hi?"कम":"Minimal",days:[3,1,0]},
  {id:"off",label:hi?"बंद":"Off",days:[]}
 ];
 const qFrom=settings.quietHours?.from??22,qTo=settings.quietHours?.to??7;
 const [,refresh]=k.useState(0);
 k.useEffect(()=>{
  const update=()=>refresh(v=>v+1);
  window.addEventListener("focus",update);
  document.addEventListener("visibilitychange",update);
  return ()=>{window.removeEventListener("focus",update);document.removeEventListener("visibilitychange",update)};
 },[]);
 const preview=reminderPreview89(settings,cards,settings.notifications?permission89():null,hi);
 return n.jsxs("div",{className:"rem89",children:[
  n.jsxs("div",{className:"rem89__row",children:[
   n.jsx("span",{className:"rem89__lbl",children:hi?"क्विक प्रीसेट":"Quick presets"}),
   n.jsx("div",{className:"chip-grid",children:presets.map(p=>n.jsx("button",{type:"button",className:"chip"+(eq(ne,p.days)?" is-on":""),"aria-pressed":eq(ne,p.days),onClick:()=>onChange({reminderDays:p.days}),children:p.label},p.id))})
  ]}),
  n.jsxs("div",{className:"rem89__row",children:[
   n.jsx("span",{className:"rem89__lbl",children:hi?"शांत समय खत्म":"Quiet hours end"}),
   n.jsx("div",{className:"chip-grid",children:[7,9,10].map(hr=>n.jsx("button",{type:"button",className:"chip"+(qTo===hr?" is-on":""),"aria-pressed":qTo===hr,onClick:()=>onChange({quietHours:{from:qFrom,to:hr}}),children:hr+" AM"},hr))})
  ]}),
  n.jsx("p",{className:"rem89__preview",role:"status",children:preview})
 ]});
}
function archiveRows89(rows,chosen,undo){
 return rows.map(c=>{
  if(!chosen.has(c))return c;
  const archived={...c,status:"archived"};
  undo.set(archived,c);
  return archived;
 });
}
async function archiveGrace89(cards,cancelled){
 const key="cc.archiveWait89";
 if(!cards.length){localStorage.removeItem(key);return []}
 const old=JSON.parse(localStorage.getItem(key)||"{}")||{};
 const now=Date.now(),pending={},ready=[];
 const enc=new TextEncoder();
 const hashes=await Promise.all(cards.map(async c=>{
  const bytes=enc.encode(JSON.stringify([c.id,c.status,c.addedAt,c.status==="used"?c.usedAt:c.expiry]));
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("");
 }));
 if(cancelled())return [];
 hashes.forEach((id,i)=>{
  const since=old[id];
  if(Number.isSafeInteger(since)&&since>0&&since<=now){
   if(now-since>=86400000)ready.push(cards[i]);
   else pending[id]=since;
  }else pending[id]=now;
 });
 localStorage.setItem(key,JSON.stringify(pending));
 return ready;
}
function eligibleArchive89(cards,isDemo,usedDays,expDays){
 const ids=new Set(),duplicates=new Set();
 for(const c of cards||[]){
  if(!c)continue;
  if(ids.has(c.id))duplicates.add(c.id);
  ids.add(c.id);
 }
 return (cards||[]).filter(c=>{
  if(!c||!c.id||duplicates.has(c.id)||(isDemo&&isDemo(c)))return false;
  const used=c.status==="used";
  const days=used?usedDays:expDays;
  if(!(used?[7,14,30]:[7,30]).includes(days))return false;
  if(!used&&(c.status!=="active"||!validExpiry89(c)))return false;
  if(!validExpiry89({expiry:c.addedAt}))return false;
  if(used&&!validExpiry89({expiry:c.usedAt}))return false;
  const added=qe(c.addedAt),event=qe(used?c.usedAt:c.expiry);
  return Number.isInteger(added)&&Number.isInteger(event)&&added<=-days&&event<=-days;
 });
}
function Housekeep89({settings,cards,isDemo,onChange,onArchiveNow,hi}){
 const uDays=[7,14,30].includes(settings.autoArchiveUsedDays)?settings.autoArchiveUsedDays:0;
 const eDays=[7,30].includes(settings.autoArchiveExpiredDays)?settings.autoArchiveExpiredDays:0;
 const elig=k.useMemo(()=>eligibleArchive89(cards,isDemo,uDays,eDays),[cards,isDemo,uDays,eDays]);
 return n.jsxs("div",{className:"hk89",children:[
  n.jsx("p",{className:"hk89__title",children:hi?"ऑटो-आर्काइव (शेल्फ़ साफ़ रखें)":"Auto-archive (keep Shelf clean)"}),
  n.jsxs("div",{className:"rem89__row",children:[
   n.jsx("span",{className:"rem89__lbl",children:hi?"इस्तेमाल हो चुके कार्ड":"Used cards"}),
   n.jsx("div",{className:"chip-grid",children:[0,7,14,30].map(d=>n.jsx("button",{type:"button",className:"chip"+(uDays===d?" is-on":""),"aria-pressed":uDays===d,onClick:()=>onChange({autoArchiveUsedDays:d}),children:d===0?(hi?"बंद":"Off"):d+"d"},d))})
  ]}),
  n.jsxs("div",{className:"rem89__row",children:[
   n.jsx("span",{className:"rem89__lbl",children:hi?"एक्सपायर हो चुके कार्ड":"Expired cards"}),
   n.jsx("div",{className:"chip-grid",children:[0,7,30].map(d=>n.jsx("button",{type:"button",className:"chip"+(eDays===d?" is-on":""),"aria-pressed":eDays===d,onClick:()=>onChange({autoArchiveExpiredDays:d}),children:d===0?(hi?"बंद":"Off"):d+"d"},d))})
  ]}),
  n.jsx("p",{className:"hk89__note",children:(uDays||eDays)?(elig.length?(elig.length+" "+(hi?"कार्ड आर्काइव के लिए तैयार":"voucher"+(elig.length===1?"":"s")+" ready to archive")):(hi?"सभी पुराने कार्ड पहले से साफ़ हैं।":"Shelf is clean — nothing eligible yet.")):(hi?"बंद है · डेमो कार्ड कभी ऑटो-आर्काइव नहीं होते।":"Off · Demo vouchers are never auto-archived.")}),
  (uDays||eDays)?n.jsx("p",{className:"hk89__note",children:hi?"अपने आप आर्काइव होने से पहले कम से कम 24 घंटे मिलेंगे। अभी आर्काइव करने पर इंतज़ार नहीं होगा।":"Automatic moves wait at least 24 hours after eligibility is detected. Archive now skips the wait."}):null,
  elig.length>0&&n.jsx("button",{type:"button",className:"btn hk89__btn",onClick:()=>onArchiveNow&&onArchiveNow(elig),children:hi?"अभी आर्काइव करें ("+elig.length+")":"Archive "+elig.length+" now"})
 ]});
}
"""

flow_css += '\n/* === v1.3.94 Backup Nudge, Expiry Presets & Auto-Archive (zero blur, zero lag) === */\n.nudge89{margin:10px 14px 2px;padding:12px 13px;border-radius:16px;border:1.5px solid color-mix(in srgb,#d98218 45%,var(--rim));background:color-mix(in srgb,#f5a623 11%,var(--card));display:flex;flex-direction:column;gap:10px}\n.nudge89__body{display:flex;align-items:flex-start;gap:10px;min-width:0}\n.nudge89__dot,.bkhealth89__dot{flex:0 0 10px;width:10px;height:10px;border-radius:50%;margin-top:5px;background:#d98218}\n.bkhealth89__dot.is-ok{background:#1c9c6b}\n.bkhealth89__dot.is-empty{background:color-mix(in srgb,var(--ink) 35%,transparent)}\n.nudge89__body strong{display:block;font-size:14px;line-height:1.25;color:var(--ink)}\n.nudge89__body p{margin:2px 0 0;font-size:12.5px;line-height:1.35;color:var(--ink-soft,var(--ink));opacity:.85}\n.nudge89__acts{display:flex;gap:8px;align-items:center}\n.nudge89__save{min-height:36px!important;padding:0 14px!important;font-size:13px!important;flex:1 1 auto}\n.nudge89__later{min-height:36px!important;padding:0 14px!important;font-size:13px!important}\n.bkhealth89,.rem89,.hk89{margin:10px 0;padding:12px;border-radius:14px;border:1px solid color-mix(in srgb,currentColor 14%,transparent);background:color-mix(in srgb,currentColor 4%,transparent);display:flex;flex-direction:column;gap:10px}\n.bkhealth89__top{display:flex;align-items:flex-start;gap:10px}\n.bkhealth89__txt{display:flex;flex-direction:column;gap:2px;min-width:0}\n.bkhealth89__txt strong,.hk89__title{margin:0;font-size:13.5px;font-weight:750;color:var(--ink)}\n.bkhealth89__txt span,.rem89__preview,.hk89__note{margin:0;font-size:12.5px;line-height:1.35;opacity:.82}\n.bkhealth89__row,.rem89__row{display:flex;flex-direction:column;gap:6px}\n.bkhealth89__lbl,.rem89__lbl{font-size:12px;font-weight:700;opacity:.75;letter-spacing:.02em}\n.bkhealth89 .chip-grid,.rem89 .chip-grid,.hk89 .chip-grid{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;gap:6px!important;width:100%!important}\n.bkhealth89 .chip-grid .chip,.rem89 .chip-grid .chip,.hk89 .chip-grid .chip{flex:1 1 0!important;width:auto!important;min-width:0!important;min-height:36px!important;padding:0 6px!important;font-size:12px!important;white-space:nowrap!important;justify-content:center!important}\n.bkhealth89__cta,.hk89__btn{min-height:38px!important;font-size:13px!important;align-self:flex-start}\n'

# Extract & write patched assets
if PATCHED_ASSETS.exists():
    shutil.rmtree(PATCHED_ASSETS)
for info in z.infolist():
    if info.filename.startswith("assets/"):
        target = PATCHED_ASSETS / info.filename[len("assets/"):]
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(z.read(info))

# Only strictly zero-reference files removed! (express53.webp, jaipur54, dawn, valley, pen55 KEPT!)
REMOVED = {
    "assets/props/greens.webp",
    "assets/props/noodles.webp",
    "assets/props/dollars.webp",
    "assets/props/pen55-OFL.txt",
}
for rem in REMOVED:
    p = PATCHED_ASSETS / rem[len("assets/"):]
    if p.exists():
        p.unlink()

new_files = {}
for path in winter.glob('*.webp'):
    key = 'props/'+path.name
    if 'assets/'+key in z.namelist(): raise ValueError(key)
    new_files['assets/'+key] = path.read_bytes()
    (PATCHED_ASSETS/key).write_bytes(path.read_bytes())

# Copy 19 alpha-cleaned 3D props
replacements = {}
for f in sorted((ASSETS80 / "props").glob("*.webp")):
    b = f.read_bytes()
    (PATCHED_ASSETS / "props" / f.name).write_bytes(b)
    replacements[f"assets/props/{f.name}"] = b


sub('br.current=j,vs.current!==null&&(Wi(vs.current),vs.current=null)','br.current=j,vs.current!==null&&((vs.current!==0||yr.current._left85!==0)&&Wi(vs.current),vs.current=null)','avoid redundant layout on top-to-top tab changes')
sub('yr.current[Je]=wo(),vs.current=', 'yr.current._left85=yr.current[Je]=wo(),vs.current=', 'track previous scroll')
sub('if(Math.hypot(e.clientX-p[0],e.clientY-p[1])<20)go()', 'if(Math.hypot(e.clientX-p[0],e.clientY-p[1])<20){const root=document.documentElement;clearTimeout(root._resume85);root.classList.add("nav69");root._resume85=setTimeout(()=>root.classList.remove("nav69"),180);go()}','keep animation work out of repeated touch navigation')


sub('if(train52(card))return ["express53"]','if(train52(card))return [!card.rail84&&holiday83(day)?"express83":"express53"]','preload actual train')
sub('const P=window.setInterval(()=>{if(blocked()','''const ready85=()=>!L._pending85||L._pending85.slot!==plan43.next(slot48)||L._pending85.done||performance.now()-L._pending85.start>3000;
 const P=window.setInterval(()=>{if(document.documentElement.classList.contains("nav69")||!ready85()||blocked()''','wait for artwork')
sub('x(plan43.next(slot48))','''k.startTransition(()=>x(plan43.next(slot48)))''','defer automatic rotation behind user input')
sub('const j=k.useRef(null);k.useEffect(()=>{const L=j.current;if(!L)return;return watch41(L)}','''const j=k.useRef(null);k.useLayoutEffect(()=>{
 const L=j.current,stage=L?.querySelector(".showcase__stage")
 if(!stage?.animate||L.closest("[inert]")||L.classList.contains("silk-hidden")||document.documentElement.dataset.motion==="reduced"||matchMedia("(prefers-reduced-motion: reduce)").matches)return
 const enter=stage.animate([{opacity:.68},{opacity:1}],{duration:175,easing:"ease-out"})
 return ()=>enter.cancel()
},[slot48]);k.useEffect(()=>{const L=j.current;if(!L)return;return watch41(L)}''','single compositor reveal')
sub('for(const Ce of props69(S,upcoming48,O[upcoming48-3])){\n const Z=new Image;Z.decoding="async";Z.src="/props/"+Ce+".webp";Z.decode().catch(()=>{})\n }', '''{
 const holder=j.current;
 if(holder._pending85?.slot===upcoming48&&holder._pending85.plan===plan43)return;
 const batch=holder._pending85={slot:upcoming48,plan:plan43,start:performance.now(),images:[],done:false};
 Promise.allSettled([...new Set(props69(S,upcoming48,O[upcoming48-3]))].map(Ce=>{
 const Z=new Image;batch.images.push(Z);Z.decoding="async";Z.src="/props/"+Ce+".webp";return Z.decode()
 })).then(()=>batch.done=true)
}''','retain upcoming images')
flow_css+="""
html body .app .page>:is(.cc-focus,.insights__grid,.insights__bottom,.pulse,.weekPanel,.cc-ending){content-visibility:auto;contain-intrinsic-block-size:auto 340px}
html body .app .hero42[data-winter] .flakes83{mask-image:none;opacity:.66;contain:paint}
html body .app .hero42[data-winter] .flakes83:before{opacity:.73}
@media(prefers-reduced-motion:no-preference){
 html:not([data-motion=reduced]):not(.nav69) .hero42:not(.silk-hidden) .showcase__stage{will-change:opacity}
}

"""


sub('const last=k.useRef(null), active=mode==="visible"','const last=k.useRef(null),visited86=k.useRef(false),active=mode==="visible";k.useLayoutEffect(()=>{if(active)visited86.current=true},[active])',"remember first open")
sub('className:"cached64",inert:!active','className:"cached64"+(!active&&warm64&&!visited86.current&&children?.props?.className==="page page--shelf"?" prepare86":""),inert:!active',"warm only before first visit")
js+= "\n"+'const skies86=["auto","morning","sunset","night"]\nfunction time86(){\n const h=new Date().getHours()\n return h<6||h>=20?"night":h<16?"morning":"sunset"\n}\nfunction Daylight86({hi,visible}){\n const [mode,choose]=k.useState(()=>{try{return skies86.find(v=>v===localStorage.getItem("cc.light86"))||"auto"}catch{return "auto"}})\n const [hour,tick]=k.useState(time86)\n const sky=mode==="auto"?hour:mode\n const names=hi?["ऑटो","सुबह","शाम","रात"]:["Auto","Morning","Sunset","Night"]\n const idx=skies86.indexOf(mode)\n const [pulse,show]=k.useState(0)\n k.useEffect(()=>{\n  const refresh=()=>tick(time86())\n  const id=setInterval(refresh,60000)\n  document.addEventListener("visibilitychange",refresh)\n  return ()=>{clearInterval(id);document.removeEventListener("visibilitychange",refresh)}\n },[])\n k.useLayoutEffect(()=>{\n  const app=document.querySelector(".app")\n  if(!app)return\n  app.dataset.sky86=sky\n  const cap={morning:"#155765",sunset:"#642639",night:"#111936"}[sky]\n  app.style.setProperty("--sky86",cap)\n  const id=requestAnimationFrame(()=>{if(app.dataset.page==="home")window.CrateChrome?.tint?.(cap)})\n  return ()=>{cancelAnimationFrame(id);delete app.dataset.sky86;app.style.removeProperty("--sky86")}\n },[sky])\n k.useEffect(()=>{\n  if(!pulse)return\n  const id=setTimeout(()=>show(0),1450)\n  return ()=>clearTimeout(id)\n },[pulse])\n const label=names[idx]+(idx===0?" · "+names[skies86.indexOf(sky)]:"")\n if(!visible)return null\n return n.jsxs(k.Fragment,{children:[\n n.jsx("button",{className:"skySwitch86",type:"button","aria-label":(hi?"बैनर की रोशनी ":"Banner lighting ")+label+" → "+names[(idx+1)%4],onClick:()=>{\n  const next=skies86[(idx+1)%4]\n  try{localStorage.setItem("cc.light86",next)}catch{}\n  choose(next);show(performance.now())\n },children:n.jsx("span",{children:n.jsx("b",{children:names[idx]})})}),\n pulse>0&&n.jsxs("div",{className:"snowChange86",role:"status",children:[\n (()=>{const _t=new Date();return holiday83(Math.floor(Date.UTC(_t.getFullYear(),_t.getMonth(),_t.getDate())/86400000))})()&&n.jsx("div",{className:"crystal86",children:n.jsx("i",{})}),n.jsx("strong",{children:label})]},pulse)]})\n}\nfunction speed86(){\n let last=0,slow=0,count=0,frame=0\n const root=document.documentElement\n if(navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2)root.dataset.lite86="yes"\n function check(t){\n  if(document.hidden||root.dataset.lite86||!document.querySelector(\'.app[data-page="home"] .hero42:not(.silk-hidden)\'))return\n  if(last&&t-last>28)slow++\n  last=t\n  if(++count>=28){if(slow>=7)root.dataset.lite86="yes";return}\n  frame=requestAnimationFrame(check)\n }\n const delay=setTimeout(()=>{frame=requestAnimationFrame(check)},340)\n return ()=>{clearTimeout(delay);cancelAnimationFrame(frame)}\n}\nfunction reveal86(stage){\n const title=stage.querySelector(\'.type79,.copy42,.front61,.front53,.board59,.sign58\')\n if(!title)return\n const motion=[]\n const shoot=(node,frames,duration,delay)=>motion.push(node.animate(frames,{duration,delay,easing:"cubic-bezier(.18,.72,.21,1)",fill:"backwards"}))\n const lite=document.documentElement.dataset.lite86\n const root=stage.firstElementChild\n if(!root)return\n const cinema=root.matches(\'.cinema61,.live61\'), grocery=root.matches(\'.bolt61,.fresh61\'), rail=root.matches(\'.express52,.train79\')\n const angle=cinema?\'-7deg\':grocery?\'4deg\':rail?\'0deg\':\'-2deg\'\n const dist=lite?4:cinema?15:grocery?9:11\n Array.from(title.children).filter(x=>x.matches(\'strong,span,b,small,div\')).slice(0,4).forEach((e,i)=>{\n  shoot(e,[{translate:(grocery?\'-9px 0\':\'0 \'+dist+\'px\'),rotate:angle,opacity:0},{translate:\'0 0\',rotate:\'0deg\',opacity:1}],lite?165:340,lite?0:65+i*52)\n })\n if(!lite){\n  stage.querySelectorAll(\'.art42,.set61,.pan62,.scenery53\').forEach((e,i)=>{\n   const product=e.matches(\'.art42\')\n   const x=product?(i%2?18:-18):0\n   shoot(e,[{translate:x+\'px \'+(product?10:0)+\'px\',scale:product?\'.88\':\'1.055\',opacity:product?0:.82},{translate:\'0 0\',scale:\'1\',opacity:1}],product?410:630,product?i*52:0)\n  })\n }\n return ()=>motion.forEach(a=>a.cancel())\n}\n'
flow_css+='.app[data-sky86=morning]{--glow86:#ffe5a5;--air86:#329dba;--flash86:#a9edff}\n.app[data-sky86=sunset]{--glow86:#ffb35d;--air86:#c94268;--flash86:#ff9056}\n.app[data-sky86=night]{--glow86:#b8cffd;--air86:#37419b;--flash86:#8390ff}\nhtml body .app[data-page=home][data-sky86] .topbar{background:linear-gradient(var(--sky86),color-mix(in srgb,var(--sky86) 78%,var(--air86)))!important}\nhtml body .app[data-sky86]{background-image:radial-gradient(ellipse 85% 60% at 0 40%,color-mix(in srgb,var(--air86) 21%,transparent),transparent),radial-gradient(ellipse 70% 55% at 100% 80%,color-mix(in srgb,var(--flash86) 16%,transparent),transparent)!important}\n.app[data-sky86] .skyWash86{position:absolute;inset:0;pointer-events:none;z-index:4;background:linear-gradient(color-mix(in srgb,var(--sky86) 78%,var(--air86)),transparent 32%),radial-gradient(ellipse 60% 88% at 0 23%,color-mix(in srgb,var(--glow86) 40%,transparent),transparent 80%),radial-gradient(ellipse 45% 80% at 100% 56%,color-mix(in srgb,var(--air86) 37%,transparent),transparent)}\nhtml body .app .skySwitch86{display:flex;align-items:center;justify-content:center;min-width:44px;height:40px;border:1px solid #ffffff55;background:#06122544;color:white;border-radius:15px;padding:0 8px;cursor:pointer;touch-action:manipulation}\n.skySwitch86 span{display:flex;align-items:center;gap:5px;font-size:12px;font-weight:700}\n.skySwitch86 span:before{content:"";width:17px;height:17px;border:1px solid #ffffff45;border-radius:50%;background:radial-gradient(circle at 52% 55%,#fffed9 0 17%,transparent 23%),linear-gradient(var(--air86),var(--glow86) 68%,var(--sky86) 69%)}\n[data-sky86=night] .skySwitch86 span:before{background:radial-gradient(circle at 60% 34%,#19234a 34%,transparent 36%),radial-gradient(circle at 44% 47%,#fff9cb 40%,#19234a 43%)}\n@media(max-width:410px){.topbar__actions:has(.release-pill) .skySwitch86 b{display:none}}\n@media(max-width:370px){.skySwitch86 b{display:none}.app[data-sky86] .topbar__actions{gap:4px!important}.app[data-sky86] .topbar__brand{font-size:13px!important;padding-inline:6px!important}}\n.app .snowChange86{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:14px;pointer-events:none;background:radial-gradient(ellipse closest-side,#061121ab,#07132477);animation:show86 1.42s both;z-index:100}\n.snowChange86 strong{font-size:14px;color:#fff;background:#071329de;padding:8px 18px;border-radius:30px}\n.crystal86{position:relative;width:160px;height:160px;border-radius:50%;border:1px solid #fffa;background:linear-gradient(140deg,#ffffff45,transparent 44%,#0003),url(/props/express83.webp) center 44%/auto 116%,#102635;box-shadow:inset 6px 4px 9px #ffffff8c,inset -9px -13px 15px #041d3dda,0 17px 32px #02041166;animation:glass86 1.42s both}\n.crystal86:before{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(ellipse 18% 9% at 30% 14%,#fff9,transparent),radial-gradient(circle at 49% 48%,transparent 57%,#b2f1ff88 68%,#fff9 70%);z-index:1}\n.crystal86:after{content:"";position:absolute;bottom:-3px;left:16%;width:68%;height:13%;border-radius:40% 40% 17% 17%;background:linear-gradient(110deg,#804714,#ffe49a 21%,#976029 43%,#512812 75%,#ffdb89);box-shadow:inset 0 3px 1px #ffe696,inset 0 -3px 1px #4c210a;z-index:2}\n.crystal86 i{display:block;position:absolute;inset:0;overflow:hidden;border-radius:50%}\n.crystal86 i:after{content:"";position:absolute;inset:-64px -12px 0;background:radial-gradient(circle at 22% 38%,#ffffffe6 1px,transparent 2px),radial-gradient(circle at 80% 76%,#fffe 1px,transparent 1.7px);background-size:37px 39px,49px 47px;animation:snow86 1.42s linear both}\n@keyframes show86{0%,100%{opacity:0}17%,76%{opacity:1}}\n@keyframes snow86{to{transform:translate3d(10px,62px,0)}}\n@keyframes glass86{0%{transform:translateY(15px) scale(.83)}26%,74%{transform:none}100%{transform:scale(1.13)}}\nhtml[data-lite86] .flakes83:after,html[data-lite86] .light61,html[data-lite86] .air60 .near60{display:none!important}\nhtml[data-lite86] .crystal86,html[data-motion=reduced] .snowChange86 *,html[data-motion=reduced] .snowChange86{animation:none!important}\n@media(prefers-reduced-motion:reduce){.snowChange86,.snowChange86 *,.snowChange86 i:after{animation:none!important}}\nhtml body .app[data-sky86]{background-size:100% 100%!important;background-repeat:no-repeat!important}\nhtml body .app[data-page=home][data-sky86] .topbar{background:linear-gradient(var(--sky86),color-mix(in srgb,var(--sky86) 78%,var(--air86)))!important}\n.crystal86 i{background:linear-gradient(to bottom,color-mix(in srgb,var(--air86) 58%,transparent),transparent 85%),radial-gradient(ellipse at 74% 30%,color-mix(in srgb,var(--glow86) 42%,transparent),transparent 55%)}\n@media(prefers-reduced-motion:reduce){.snowChange86 .crystal86{display:none}}\nhtml[data-motion=reduced] .snowChange86 .crystal86{display:none}\nhtml body .app[data-sky86] #main .hero42[data-slide]{--cap:color-mix(in srgb,var(--sky86) 78%,var(--air86))!important}\nhtml body .app[data-page=home][data-sky86] .topbar{box-shadow:none!important;border-bottom:0!important}\nhtml body .app[data-sky86] .hero42 .skyWash86{inset:0!important;z-index:6!important}\nhtml.nav69 .app .cached64:not([inert]) .page :is(.card,.folder46,.quick-bands,.dock__link,.counter,.stat-cards,.hero42){transition:none!important;animation-play-state:paused!important}\nhtml[data-motion=reduced] .snowChange86{background:none}\n@media(prefers-reduced-motion:reduce){.snowChange86{background:none}}\nhtml body .app .cached64.prepare86[inert]{display:block!important;position:absolute;inset:0 0 auto;height:0;overflow:hidden;visibility:hidden;contain:layout paint;pointer-events:none}\n.prepare86 *{animation-play-state:paused!important}\nhtml body .app[data-sky86] #main header.hero42[data-slide] .counter__find:after{background:linear-gradient(var(--cap) 8%,transparent)!important}\n'
sub('const root=document.documentElement;clearTimeout(root._resume85);root.classList.add("nav69");root._resume85=setTimeout(()=>root.classList.remove("nav69"),180);go()', 'go();const root=document.documentElement;clearTimeout(root._resume85);if(!root.classList.contains("nav69"))root.classList.add("nav69");root._resume85=setTimeout(()=>root.classList.remove("nav69"),210)','measure scroll before style changes')
sub('className:"topbar__actions",children:[C&&','className:"topbar__actions",children:[n.jsx(Daylight86,{hi:h.language==="hi",visible:j==="home"&&!ps}),C&&','lighting control')
sub('children:[winter83&&!d&&n.jsx("div",{className:"flakes83"', 'children:[!feature33&&n.jsx("div",{className:"skyWash86","aria-hidden":true}),winter83&&!d&&n.jsx("div",{className:"flakes83"', 'ambient light')
sub('ne.tint(feature33?"#191332":cap83)','ne.tint(feature33?"#191332":(P.closest(".app")?.style.getPropertyValue("--sky86")||cap83))','adaptive tint')
sub('const enter=stage.animate([{opacity:.68},{opacity:1}],{duration:175,easing:"ease-out"})','const stop=reveal86(stage);const enter=stage.animate([{opacity:.78},{opacity:1}],{duration:165,easing:"ease-out"})','kinetic entry')
sub('return ()=>enter.cancel()', 'return ()=>{stop?.();enter.cancel()}','animation cleanup')
sub('},[slot48]);k.useEffect(()=>{const L=j.current;if(!L)return;return watch41(L)}','},[slot48]);k.useEffect(speed86,[slot48]);k.useEffect(()=>{const L=j.current;if(!L)return;return watch41(L)}','adaptive motion')


sub('const positions=new Map(order.map','const gala=day>=Date.UTC(2026,11,26)/86400000&&day<Date.UTC(2027,0,6)/86400000?list.length+4:null;if(gala!==null)order.splice(due?1:0,0,gala);const positions=new Map(order.map','keep urgent card first')
sub('return {list,due,total,order,positions,next}', 'return {list,due,total,order,positions,next,gala}', 'unique holiday slot')
sub('I=ae[b],G=', 'year87=slot48===plan43.gala&&!feature33&&!d,I=year87?ae[0]:ae[b],G=', 'existing shelf and add action')
sub('...new Set(props69(S,upcoming48,O[upcoming48-3]))','...new Set(upcoming48===plan43.gala?["year87"]:props69(S,upcoming48,O[upcoming48-3]))','decode year art')
sub('children:[campaign42(b,I,','children:[year87?n.jsx(Year87,{hi:r}):campaign42(b,I,','seasonal banner')
sub('"data-slot":slot48','"data-year87":year87?"yes":undefined,"data-slot":slot48','holiday palette')
sub('"aria-label":O[P-3]?.brand','"aria-label":P===plan43.gala?"2027":O[P-3]?.brand','label')
js+="\n"+'function yearText87(now,hi){\n const left=Math.ceil((new Date(2027,0,1)-now)/1000)\n if(left<=0)return hi?"नव वर्ष की शुभकामनाएँ":"Happy New Year!"\n const pad=v=>String(v).padStart(2,\'0\')\n return [Math.floor(left/86400)+(hi?\' दिन\':\'d\'),[pad(Math.floor(left/3600)%24),pad(Math.floor(left/60)%60),pad(left%60)].join(\':\')].join(\'  \')\n}\nfunction Year87({hi}){\n const ref=k.useRef(null)\n k.useEffect(()=>{\n  const el=ref.current,hero=el.closest(\'.hero42\'),panel=hero.closest(\'.cached64\')\n  let timer\n  function refresh(){\n   clearTimeout(timer)\n   if(document.hidden||hero.matches(\'.silk-hidden,.offstage\')||panel?.inert)return\n   const now=Date.now(),label=yearText87(now,hi)\n   if(el.textContent!==label)el.textContent=label\n   if(now<+new Date(2027,0,1))timer=setTimeout(refresh,1010-now%1000)\n  }\n  const mo=new MutationObserver(refresh)\n  mo.observe(hero,{attributes:true,attributeFilter:[\'class\']})\n  if(panel)mo.observe(panel,{attributes:true,attributeFilter:[\'inert\']})\n  document.addEventListener(\'visibilitychange\',refresh);refresh()\n  return ()=>{clearTimeout(timer);mo.disconnect();document.removeEventListener(\'visibilitychange\',refresh)}\n },[hi])\n return n.jsxs(\'div\',{className:\'gala87\',children:[\n n.jsx(\'div\',{className:\'foil87\',\'aria-hidden\':true}),\n n.jsxs("div",{className:"lens87","aria-hidden":true,children:[n.jsx("b",{}),n.jsx("b",{}),n.jsx("b",{})]}),\n n.jsx(\'span\',{className:\'title87\',children:hi?\'नया साल 2027\':\'New Year 2027\'}),\n n.jsx(\'strong\',{role:\'timer\',ref,children:yearText87(Date.now(),hi)}),\n ...Array.from({length:4},(_,i)=>n.jsx(\'i\',{\'aria-hidden\':true,style:{left:[6,17,83,94][i]+\'%\',animationDelay:-i*.95+\'s\'}},i))\n ]})\n}\n'
flow_css+='html body .app[data-sky86] #main header.hero42[data-year87][data-slide]{background:linear-gradient(var(--cap),#26030a 27%,#130104)!important}\nhtml body .app .hero42[data-year87] .skyWash86{height:27%;overflow:hidden}\nhtml body .app #main .hero42[data-year87] .showcase__stage{background:#210307!important;overflow:hidden}\n.hero42[data-year87] .showcase__stage:before,.hero42[data-year87] .showcase__stage:after{display:none!important}\n.gala87{position:absolute;inset:0;overflow:hidden;pointer-events:none;isolation:isolate;container-type:inline-size;background:#210307}\n.foil87{position:absolute;inset:0;background:linear-gradient(#210307,transparent 9%),url(\'/props/year87.webp\') center/100% auto no-repeat}\n.title87{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}\n.gala87 strong{position:absolute;inset:51% 17% auto;display:block;text-align:center;color:#ffdf96;font:750 5.45cqw/1.15 Gabarito,system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:pre;letter-spacing:.01em;text-shadow:0 2px 8px #000}\n.hero42[lang=hi] .gala87 strong{font-size:4.65cqw}\nhtml body .app #main .hero42[data-year87] .showcase__stage button.showcase__go{background:linear-gradient(#fff7d8,#f4c975)!important;color:#401209!important;bottom:9%!important;box-shadow:0 3px 8px #05000180,inset 0 1px #fff!important}\nhtml body .app #main .hero42[data-year87] .showcase__stage button.showcase__go span{background:#9e1723!important;color:#fff!important}\n@keyframes gleam87{from{transform:translateX(-140%) skew(-21deg)}to{transform:translateX(380%) skew(-21deg)}}\n@keyframes rise87{0%,100%{opacity:0}20%,65%{opacity:.9}100%{transform:translate(8px,-38cqw)}}\n@keyframes arrive87{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}\n@media(prefers-reduced-motion:no-preference){\n html:not([data-motion=reduced]):not([data-lite86]) .foil87:after{content:\'\';position:absolute;top:13%;height:35%;width:26%;background:linear-gradient(90deg,transparent,#ffe6ab38,transparent);animation:gleam87 1.35s .3s both}\n html:not([data-motion=reduced]):not([data-lite86]) .gala87 i{position:absolute;bottom:5%;width:2px;height:2px;border-radius:50%;background:#fff2aa;box-shadow:0 0 5px #ffad3b;animation:rise87 4.5s infinite linear}\n html:not([data-motion=reduced]) .gala87 strong{animation:arrive87 .32s .12s both}\n}\n:is(.offstage,.silk-hidden,[inert],html.nav69) .gala87 :is(i,strong),:is(.offstage,.silk-hidden,[inert],html.nav69) .foil87:after{animation-play-state:paused!important}\nhtml body .app[data-page=home] #main header.hero42[data-year87=yes][data-cinema=no][data-slide][data-product] .showcase__stage button.showcase__go{bottom:13%!important;background:linear-gradient(#fff9e8,#ffd281)!important;color:#48180d!important}\nhtml body .app #main header.hero42[data-year87] .showcase__dots{display:none!important}\n/* The focal plane stays on the year and timer. Only near-field highlights move. */\n.gala87 .lens87{position:absolute;inset:0;overflow:hidden;pointer-events:none}\n.gala87 .lens87 b{position:absolute;display:block;border-radius:50%;width:5cqw;aspect-ratio:1;background:radial-gradient(ellipse at 30% 17%,#fffde4 4%,#ffd879 16%,#94500a 38%,#4e2006 57%,#fabe44 74%,#602509);box-shadow:inset 0 0 2px #ffce89;filter:blur(1.25px);left:-1%;top:22%}\n.gala87 .lens87 b:nth-child(2){left:auto;right:5%;top:27%;width:3.9cqw;background:radial-gradient(ellipse at 29% 23%,#fff9df,#fd6154 12%,#bf0f1a 34%,#53000b 67%,#ee7e68);filter:blur(1px)}\n.gala87 .lens87 b:nth-child(3){top:auto;bottom:-4%;left:12%;width:9cqw;filter:blur(2.6px)}\n.gala87 .foil87:before{content:"";position:absolute;inset:0;background:inherit;filter:blur(1.6px);mask-image:radial-gradient(ellipse 15% 60% at left 65%,black 8%,transparent 95%),radial-gradient(ellipse 26% 29% at 92% 99%,black 12%,transparent 100%);pointer-events:none}\nhtml body .gala87 strong{inset:51% auto auto 50%;transform:translateX(-50%);background:linear-gradient(157deg,#dd1e23,#a30613 75%);border-radius:1.5cqw;padding:.85cqw 3cqw 1cqw;color:#fffaf2;box-shadow:inset 0 1px #ff999777,0 2px 6px #20000088;letter-spacing:.02em;font-size:5.35cqw;line-height:1.1;animation-name:count87}\n@keyframes count87{from{opacity:0;transform:translate(-50%,5px)}to{opacity:1;transform:translate(-50%,0)}}\n@keyframes pass87{0%{transform:translate3d(-8cqw,-6cqw,0) scale(1.45);opacity:0}13%{opacity:1}29%{transform:translate3d(1cqw,0,0) scale(1)}100%{transform:translate3d(3cqw,3cqw,0) scale(.85)}}\n@keyframes drift87{0%{transform:translate3d(9cqw,-5cqw,0) scale(1.7)}24%{transform:translate3d(0,0,0)}100%{transform:translate3d(-4cqw,2cqw,0) scale(.8)}}\n@keyframes glint87{0%{transform:translate3d(-16cqw,6cqw,0)}30%{transform:translate3d(6cqw,-3cqw,0)}100%{transform:translate3d(14cqw,-5cqw,0)}}\n@media(prefers-reduced-motion:no-preference){\n html:not([data-motion=reduced]):not([data-lite86]) .lens87 b{animation:pass87 5.5s ease-out both}\n html:not([data-motion=reduced]):not([data-lite86]) .lens87 b:nth-child(2){animation-name:drift87}\n html:not([data-motion=reduced]):not([data-lite86]) .lens87 b:nth-child(3){animation-name:glint87}\n}\n:is(.offstage,.silk-hidden,[inert],html.nav69) .lens87 b{animation-play-state:paused!important}\nhtml[data-lite86] .gala87 .foil87:before,html[data-lite86] .lens87 b:nth-child(3){display:none}\nhtml body .app #main .gala87 strong{inset:51% 0 auto!important;width:max-content;max-width:65%;margin-inline:auto;transform:none!important;animation-name:arrive87!important}\n@media(prefers-reduced-motion:no-preference){\n html:not([data-motion=reduced]):not([data-lite86]) .lens87 b:before{content:"";position:absolute;inset:0 -130% 0 -20%;border-radius:80%;background:linear-gradient(90deg,#ffd27782,transparent);transform-origin:left;transform:rotate(-14deg);animation:trail87 .82s ease-out both}\n .lens87 b:first-child:before,.lens87 b:last-child:before{scale:-1 1}\n}\n@keyframes trail87{0%{opacity:.86}100%{opacity:0}}\n'
flow_css += '\n/* === 1.3.88 bug & perf polish === */\n.gala87 .lens87 b{\n  filter:none!important;\n  box-shadow:none!important;\n  background:radial-gradient(circle at 34% 26%,#fffde4 0%,#ffd879 26%,rgba(250,190,68,.55) 54%,rgba(148,80,10,0) 76%)!important;\n}\n.gala87 .lens87 b:nth-child(2){\n  filter:none!important;\n  background:radial-gradient(circle at 34% 26%,#fff9df 0%,#fd6154 24%,rgba(191,15,26,.55) 54%,rgba(83,0,11,0) 76%)!important;\n}\n.gala87 .lens87 b:nth-child(3){\n  filter:none!important;\n  background:radial-gradient(circle at 36% 28%,#fff6cf 0%,rgba(250,190,68,.42) 48%,rgba(96,37,9,0) 78%)!important;\n}\n.gala87 .foil87:before{display:none!important;content:none!important}\n.gala87 .lens87{z-index:1}\n.gala87 i{z-index:1!important;box-shadow:none!important}\nhtml[data-lite86] .gala87 i{display:none!important}\nhtml body .app #main .gala87 strong{z-index:3!important}\nhtml[data-lite86] .drift84 i{animation:none!important;transform:scaleY(.75)}\n/* Keep Zomato Express flip card visible immediately (no blank initial frames) */\n@keyframes land53{\n  0%{transform:translate3d(0,-18%,0) rotate(-9deg) scale(.92);opacity:1}\n  60%{transform:translate3d(0,3%,0) rotate(-7deg) scale(1.03);opacity:1}\n  100%{transform:rotate(-6deg);opacity:1}\n}\n.flip53{animation:land53 .38s cubic-bezier(.18,.72,.21,1) both!important}\n.flip53{z-index:2;transform-style:preserve-3d!important}\n.fare53{filter:none!important;-webkit-backface-visibility:hidden!important;backface-visibility:hidden!important}\n/* Prevent awkward wrap/truncation on narrow Settings App updates tile */\nhtml body .app .settings-list .settings-group:not([open])#set-updates .settings-group__title{\n  white-space:normal!important;overflow-wrap:normal!important;\n}\nhtml body .app .settings-list .settings-group:not([open])#set-updates .settings-group__blurb{\n  white-space:normal!important;overflow:visible!important;text-overflow:unset!important;\n  display:block!important;line-height:1.35!important;\n}\n@media(max-width:420px){\n  html body .app .settings-list .settings-group:not([open])#set-updates{\n    grid-column:1/-1!important;\n  }\n  html body .app .settings-list .settings-group:not([open])#set-updates summary{\n    min-height:auto!important;padding:15px 14px!important;align-items:center!important;\n  }\n}\n'
p87=Path(__file__).parent/'year87.webp'
new_files['assets/props/year87.webp']=p87.read_bytes()
(PATCHED_ASSETS/'props/year87.webp').write_bytes(p87.read_bytes())

# Remove faint square alpha mats on static banner cutouts before packaging.
from io import BytesIO
def normalize_alpha(raw):
    im=Image.open(BytesIO(raw))
    if im.mode!='RGBA' or im.is_animated: return raw
    a=im.getchannel('A')
    w,h=im.size
    corners=[a.getpixel((x,y)) for x in (0,w-1) for y in (0,h-1)]
    if min(corners)>140: return raw
    floor=min(108,max(16,max(corners)+14))
    lut=[max(0,min(255,round((v-floor)*255/(242-floor)))) for v in range(256)]
    a=a.point(lut)
    im.putalpha(a)
    buf=BytesIO()
    im.save(buf,'WEBP',quality=95,method=5)
    return buf.getvalue()
for key in z.namelist():
    if re.fullmatch(r'assets/props/(?:layer|studio|fx)\d+\.webp',key):
        raw=replacements.get(key) or z.read(key)
        fixed=normalize_alpha(raw)
        if fixed!=raw:
            replacements[key]=fixed
            (PATCHED_ASSETS/key[7:]).write_bytes(fixed)

# Optimize all 49 oversized dhun65 frames (1728x3072 -> 720x1280 WebP q=74, saves ~13.3 MB!)
dhun_repl = {}
dhun_before = dhun_after = 0
for info in z.infolist():
    if info.filename.startswith("assets/dhun65/") and info.filename.endswith(".webp"):
        fname = info.filename.split("/")[-1]
        raw = z.read(info)
        dhun_before += len(raw)
        cached = DHUN_CACHE / fname
        if cached.exists():
            opt = cached.read_bytes()
        else:
            from io import BytesIO
            im = Image.open(BytesIO(raw)).convert("RGB").resize((720, 1280), Image.Resampling.LANCZOS)
            buf = BytesIO()
            im.save(buf, "WEBP", quality=74, method=4)
            opt = buf.getvalue()
        dhun_after += len(opt)
        dhun_repl[info.filename] = opt
        (PATCHED_ASSETS / "dhun65" / fname).write_bytes(opt)
print(f"OK: Optimized {len(dhun_repl)} dhun65 frames: {dhun_before/1024/1024:.2f} MB -> {dhun_after/1024/1024:.2f} MB")


# Core quick actions
sub('if(ok&&used)lr("used33")','if(ok&&used){lr("used33");feedback91(document.documentElement.lang==="hi")}','stamp confirmed saves')
sub('className:O,style:{...Fu(l.brand),"--i":i}', 'className:O,"data-pin91":l.status==="active"?l.id:void 0,style:{...Fu(l.brand),"--i":i}', 'hold cover to pin')
sub('day36=useDay36(),m=k.useMemo(()=>raw36.slice(),[raw36,day36])','day36=useDay36(),[refresh91,bump91]=k.useReducer(v=>v+1,0),m=k.useMemo(()=>raw36.slice(),[raw36,day36,refresh91])','refresh derived wallet data')
sub('gs=k.useCallback(N=>{b(R=>R.filter(W=>W.id!==N.id))','quickActions91=useQuick91(j,x||Rt||at||h.privacyMode,Ko,pt,Re,h.language==="hi",bump91),gs=k.useCallback(N=>{b(R=>R.filter(W=>W.id!==N.id))','gesture lifecycle')
sub('!fe&&!G&&n.jsx(BackupNudge89,','!fe&&!G&&n.jsx(Quick91,{cards:i,demo:demo89,open:S,hi:d==="hi"}),!fe&&!G&&n.jsx(BackupNudge89,','quick access')
sub('return cards.filter(c=>c.id!==exclude&&c.status==="active"','const skip91=quick91(cards,()=>false);const shown91=new Set([skip91.best,...skip91.pins]);return cards.filter(c=>!shown91.has(c)&&c.id!==exclude&&c.status==="active"','avoid duplicate suggestions')
sub('setTimeout(()=>set(n=>n===4?20:n),220)','setTimeout(()=>k.startTransition(()=>set(n=>n===4?10:n)),320)','smaller deferred shelf batches')
sub('onClick:()=>set(x=>x+20),children:"Show more','onClick:()=>k.startTransition(()=>set(x=>x+12)),children:"Show more','interruptible load more')
sub('children?.type===Oy?1250:children?.type===Gy?740:175','children?.type===Oy?1100:children?.type===Gy?540:95','warm shelf first')
sub('if(document.documentElement.classList.contains("nav69")||!ready85()', 'if(document.hidden||document.documentElement.classList.contains("cc91-away")||document.documentElement.classList.contains("nav69")||!ready85()', 'skip inactive hero')
sub('n.jsx(ko,{value:r.outstanding})','n.jsx(Balance91,{value:r.outstanding})','roll amount on wallet change')
sub('ccFeatured,{exclude:ne?.id,cards:i,open:S','ccFeatured,{demo91:demo89,exclude:ne?.id,cards:i,open:S','align demo filter')
sub('function ccFeatured({cards,open,hi,browse,exclude})','function ccFeatured({cards,open,hi,browse,exclude,demo91=()=>false})','pass demo filter')
sub('const skip91=quick91(cards,()=>false)','const skip91=quick91(cards,demo91)','avoid hiding demo vouchers')
js+="\n;"+r"""function reduced91(){
 return document.documentElement.dataset.motion==="reduced"||matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function feedback91(hi){
 if(document.hidden)return;
 const stamp=document.createElement("span");
 stamp.className="cc91-stamp";
 stamp.textContent=hi?"इस्तेमाल हुआ":"✓ USED";
 document.body.append(stamp);
 const hold={opacity:1,transform:"translateX(-50%) rotate(-6deg)"};
 const a=stamp.animate(reduced91()?[{opacity:1},{opacity:1},{opacity:0}]:[
  {opacity:0,transform:"translateX(-50%) scale(1.22) rotate(-10deg)"},{...hold,offset:.16},{...hold,offset:.75},{...hold,opacity:0}
 ],{duration:790,easing:"ease-out"});
 a.onfinish=a.oncancel=()=>stamp.remove();
}
function gestures91(refresh,pin){
 const main=document.getElementById("main");
 if(!main)return;
 const pull=document.createElement("div");
 pull.className="cc91-pull";pull.setAttribute("aria-hidden","true");
 pull.innerHTML='<svg viewBox="0 0 360 96" width="100%" height="96" fill="none"><defs><linearGradient id="fil92"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path stroke="url(#fil92)" stroke-width=".7"/><path stroke="url(#fil92)" stroke-width=".5" opacity=".4"/></svg><b><svg width="36" height="32" viewBox="0 0 36 32"><path fill="currentColor" opacity=".45" d="M4 8Q4 4 8 4H27V7H9Q7 7 7 10V24Q4 24 4 21Z"/><path fill="currentColor" fill-rule="evenodd" d="M9 12Q9 9 12 9H30Q33 9 33 12V16Q28 18 33 21V25Q33 28 30 28H12Q9 28 9 25V21Q14 18 9 16ZM26 15A6 6 0 1 0 26 22L23 20A3 3 0 1 1 23 17Z"/></svg></b><em></em>';
 document.body.append(pull);
 const [wave,echo]=pull.querySelectorAll("path"),mark=pull.querySelector("b"),flash=pull.querySelector("em");
 let start,timer,frame,dist=0,blocked,until=0,page,top=0,amount=0,armed=false,quiet=false;
 const ac=new AbortController();
 function listen(el,name,fn,passive=true){
  el.addEventListener(name,fn,{capture:true,passive,signal:ac.signal});
 }
 function clear(){
  clearTimeout(timer);cancelAnimationFrame(frame);frame=0;start=null;dist=0;
 }
 function cancel(){
  clear();amount=0;armed=false;pull.style.opacity="0";
  if(page)page.style.removeProperty("translate");
  page=null;
 }
 function begin(e){
  cancel();page=e.target.closest(".page");quiet=reduced91();
  top=Math.max(0,Math.min(120,page.getBoundingClientRect().top));
  pull.style.top=top+"px";
 }
 function paint(h,p,shine,fade){
  amount=h;pull.style.opacity=String(fade);
  if(!page)return;
  if(!quiet)page.style.translate="0 "+h+"px";
  const y=quiet?46:h-1,x=180+Math.sin(p*3.14)*2;
  const peak=y-(quiet?0:Math.min(32,h*.47)*p);
  const d="M0 "+y+" Q110 "+y+" 138 "+(y-2*p)+" C174 "+y+" 160 "+peak+" "+x+" "+peak+" S186 "+y+" 222 "+(y-2*p)+" Q250 "+y+" 360 "+y;
  wave.setAttribute("d",d);echo.setAttribute("d",d);echo.setAttribute("transform","translate(0 "+(-4*p)+")");
  const mid=quiet?24:h*.47;
  mark.style.transform="translate(-50%,"+(mid-16)+"px) scale("+(quiet?1:.68+.32*p)+","+(quiet?1:.65+.48*p)+")";
  mark.style.opacity=String(.56+.44*p);
  flash.style.transform="translate(-50%,"+mid+"px) scaleX("+shine+")";
  flash.style.opacity=String(shine);
 }
 function draw(){
  frame=0;
  const h=92*(1-Math.exp(-dist/88));
  armed=dist>=88;
  paint(h,Math.min(1,dist/88),armed?.28:0,Math.min(1,dist/46));
 }
 function finish(){
  if(start?.row||!page)return cancel();
  cancelAnimationFrame(frame);draw();
  const fire=armed&&wo()<=0,from=amount,t=performance.now();
  clear();
  if(fire)refresh();
  if(quiet||from<4)return cancel();
  function settle(now){
   const u=Math.max(0,(now-t)/(fire?530:170));
   if(u>=1)return cancel();
   const s=fire?Math.max(0,(u-.28)/.72):u;
   const h=from*(1-s*s*(3-2*s))+(fire?5*Math.sin(u*Math.PI*3)*(1-u):0);
   paint(Math.max(0,h),fire?1-.66*u:from/92*(1-u),fire?Math.pow(Math.sin(Math.PI*u),3):0,Math.min(1,(1-u)*4,from/28));
   frame=requestAnimationFrame(settle);
  }
  frame=requestAnimationFrame(settle);
 }
 listen(main,"pointerdown",e=>{
  cancel();blocked=null;
  if(!e.isPrimary||e.button!==0||e.target.closest('input,textarea,select,[contenteditable],.zip,[role=slider],[inert],[role=dialog]'))return;
  const row=e.target.closest("[data-pin91]");
  if(row&&!e.target.closest(".vtk__cover"))return;
  if(!row&&(e.pointerType==="touch"||wo()>0||!e.target.closest(".page")||e.target.closest("button,a,.hero42")))return;
  if(!row)begin(e);
  start={x:e.clientX,y:e.clientY,id:e.pointerId,row};
  if(row)timer=setTimeout(()=>{
   if(!row.isConnected||row.closest("[inert]"))return;
   blocked=row;until=performance.now()+850;cancel();pin(row.dataset.pin91);
  },540);
 });
 listen(main,"pointermove",e=>{
  if(!start||start.touch||start.id!==e.pointerId)return;
  const x=Math.abs(e.clientX-start.x),y=e.clientY-start.y;
  if(start.row){if(x+Math.abs(y)>12)cancel();return}
  if(y< -5||x>Math.max(10,y*.65))return cancel();
  dist=Math.max(0,y);if(!frame)frame=requestAnimationFrame(draw);
 });
 listen(main,"pointerup",e=>{
  if(!start||start.touch||start.id!==e.pointerId)return;
  finish();
 });
 listen(main,"click",e=>{
  if(blocked&&performance.now()<until&&blocked.contains(e.target)){
   e.preventDefault();e.stopImmediatePropagation();blocked=null;
  }
 },false);
 listen(main,"contextmenu",e=>{if(e.target.closest("[data-pin91]"))e.preventDefault()},false);
 listen(main,"pointercancel",()=>{if(start&&!start.touch)cancel()});
 listen(main,"touchstart",e=>{
  if(e.touches.length!==1)return cancel();
  if(start?.row||wo()>0||!e.target.closest(".page")||e.target.closest("input,textarea,select,[contenteditable],button:not(.showcase__stage),a,[role=dialog],[inert],.vtk__cover,.belt,.zip,[role=slider]"))return;
  begin(e);
  const t=e.touches[0];start={x:t.clientX,y:t.clientY,touch:true};
 });
 listen(main,"touchmove",e=>{
  if(!start?.touch)return;
  const t=e.touches[0],y=t.clientY-start.y;
  if(e.touches.length!==1||wo()>0||y< -4||Math.abs(t.clientX-start.x)>Math.max(9,y*.6))return cancel();
  dist=Math.max(0,y);if(!frame)frame=requestAnimationFrame(draw);
 });
 listen(main,"touchend",()=>{
  if(!start?.touch)return;
  finish();
 });
 listen(main,"touchcancel",cancel);
 listen(window,"blur",cancel);
 return ()=>{ac.abort();cancel();pull.remove()};
}
function quick91(cards,demo){
 let best=null,left=8;
 const pins=[];
 for(const c of cards){
  if(c.status!=="active"||(!c.amountUnknown&&!(c.value>0))||demo(c))continue;
  const days=c.noExpiry?Infinity:validExpiry89(c)?qe(c.expiry):NaN;
  if(!(days>=0))continue;
  if(days<left){best=c;left=days}
  if(c.pinned)pins.push(c);
 }
 return {best,left,pins:pins.filter(c=>c!==best).slice(0,4)};
}
function Quick91({cards,demo,open,hi}){
 const {best,left,pins}=k.useMemo(()=>quick91(cards,demo),[cards,demo]);
 if(!best&&!pins.length)return null;
 const label=left===0?(hi?"आज आखिरी दिन":"Expires today"):left===1?(hi?"कल आखिरी दिन":"Expires tomorrow"):(hi?left+" दिन बाकी":left+" days left");
 return n.jsxs("div",{className:"cc91-strip",children:[
  best&&n.jsxs("button",{type:"button",onClick:()=>open(best.id),children:[
   n.jsx("small",{children:label}),n.jsx("strong",{children:best.brand}),
   n.jsx("span",{children:best.amountUnknown?"→":Ee(best.value)+" →"})]}),
  ...pins.map(c=>n.jsxs("button",{type:"button",onClick:()=>open(c.id),children:[
    n.jsx("small",{children:hi?"★ पिन किया":"★ Pinned"}),n.jsx("strong",{children:c.brand}),n.jsx("span",{children:c.amountUnknown?"→":Ee(c.value)+" →"})]},c.id))
 ]});
}
function dock91(){
 const dock=document.querySelector(".dock");
 if(!dock)return;
 const glow=document.createElement("i");
 glow.className="cc91-glow";glow.setAttribute("aria-hidden","true");
 dock.prepend(glow);
 let active,drag=false;
 function place(node){
  if(!node)return;
  glow.style.width=node.offsetWidth+"px";
  glow.style.height=node.offsetHeight+"px";
  glow.style.top=node.offsetTop+"px";
  glow.style.transform="translateX("+node.offsetLeft+"px)";
 }
 function reset(){drag=false;active=dock.querySelector('.dock__link[aria-current="page"]');place(active);glow.style.opacity=active?"1":"0"}
 function move(e){
  if(!drag)return;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest(".dock__link");
  if(target&&dock.contains(target))place(target);
 }
 function down(e){if(e.isPrimary&&e.target.closest(".dock__link")){drag=true;move(e)}}
 const obs=new MutationObserver(reset);obs.observe(dock,{subtree:true,attributes:true,attributeFilter:["aria-current"]});
 const resize=new ResizeObserver(reset);resize.observe(dock);reset();
 dock.addEventListener("pointerdown",down);
 dock.addEventListener("pointermove",move);
 window.addEventListener("pointerup",reset);window.addEventListener("pointercancel",reset);
 return ()=>{obs.disconnect();resize.disconnect();glow.remove();dock.removeEventListener("pointerdown",down);dock.removeEventListener("pointermove",move);window.removeEventListener("pointerup",reset);window.removeEventListener("pointercancel",reset)};
}
function useQuick91(tab,blocked,pin,ref,toast,hi,refresh){
 k.useEffect(()=>{if(!blocked)return dock91()},[blocked]);
 k.useEffect(()=>{
  if(blocked||!["home","shelf"].includes(tab))return;
  return gestures91(()=>{
   refresh();
  },id=>{
   const matches=ref.current.filter(c=>String(c.id)===id);
   if(matches.length===1&&matches[0].status==="active")pin(matches[0]);
  });
 },[blocked,tab,pin,ref,toast,hi,refresh]);
 k.useEffect(()=>{
  const sync=()=>document.documentElement.classList.toggle("cc91-away",document.hidden||blocked||tab!=="home");
  sync();document.addEventListener("visibilitychange",sync);
  return ()=>{document.removeEventListener("visibilitychange",sync);document.documentElement.classList.remove("cc91-away")};
 },[tab,blocked]);
}
function Balance91({value}){
 const ref=k.useRef(null),old=k.useRef(value);
 k.useLayoutEffect(()=>{
  const node=ref.current,prior=old.current;
  old.current=value;
  if(prior===value||!node||node.closest("[inert]")||reduced91())return;
  const delta=value>prior?1:-1;
  const a=node.animate([
   {transform:"translateY("+(delta*.32)+"em)",opacity:.5},
   {transform:"translateY("+(-delta*.035)+"em)",opacity:1,offset:.8},
   {transform:"translateY(0)",opacity:1}
  ],{duration:270,easing:"ease-out"});
  return ()=>a.cancel();
 },[value]);
 return n.jsx("span",{ref,style:{display:"inline-block",fontVariantNumeric:"tabular-nums"},children:n.jsx(ko,{value})});
}
"""
flow_css+="\n"+r""".cc91-pull,.cc91-stamp{position:fixed;left:50%;pointer-events:none;z-index:999;opacity:0;transform:translateX(-50%)}
.cc91-pull{top:0;width:100%;height:96px;overflow:hidden;background:linear-gradient(#090c14ed,transparent);color:#fff}
.cc91-pull b,.cc91-pull em{position:absolute;top:0;left:50%}
.cc91-pull b{width:36px;height:32px;filter:drop-shadow(0 0 5px #fff7)}
.cc91-pull em{height:1px;width:160px;background:linear-gradient(90deg,transparent,#fff,transparent);box-shadow:0 0 9px #ffdfae}
.cc91-stamp{bottom:calc(160px + env(safe-area-inset-bottom));background:#13372f;color:#ceffe8;padding:8px 18px;border:2px solid #75eaba;box-shadow:0 4px 14px #0003,inset 0 0 0 3px #13372f,inset 0 0 0 4px #75eaba;border-radius:10px;letter-spacing:.12em;font-weight:900}
.cc91-strip{display:flex;overflow-x:auto;gap:8px;scrollbar-width:none;margin:10px 14px}
.cc91-strip button{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 14px;text-align:left;max-width:94%;min-width:min(218px,90%);border-radius:18px;border:1px solid var(--rim);background:linear-gradient(118deg,#243448,#141b29);color:white;padding:12px 16px;font:inherit}
.cc91-strip small{grid-column:1/-1;color:#ffda91;font-weight:700}
.cc91-strip strong{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.cc91-glow{position:absolute;left:0;pointer-events:none;border-radius:40px;background:linear-gradient(120deg,#ffb55440,#ff834519);box-shadow:inset 0 0 0 1px #ffc06044;transition:transform 135ms cubic-bezier(.2,.8,.3,1)}
.dock:has(.cc91-glow) .runner{display:none!important}
.dock .dock__link{touch-action:manipulation}
.dock .dock__link:active{color:#ffc658!important;transition:none!important}
.cached64[inert] *,html.nav69 .hero42 *,html.cc91-away .hero42 *{animation-play-state:paused!important}
.vtk__cover{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
@media(prefers-reduced-motion:reduce){.cc91-glow{transition:none}}
html[data-motion=reduced] .cc91-glow{transition:none}
html:has(.cc91-pull),html:has(.cc91-pull) #main{overscroll-behavior-y:contain}
.cc91-strip button:focus-visible{outline:2px solid #ffcb76;outline-offset:-3px}
"""


# Daily artwork, separate from voucher posters.
for idx93 in range(8):
    key93=f"props/day93-{idx93}.webp"
    raw93=(Path(__file__).parent/"daily94"/f"{idx93}.webp").read_bytes()
    new_files["assets/"+key93]=raw93
    (PATCHED_ASSETS/key93).write_bytes(raw93)
sub("const positions=new Map(order.map","const daily=list.length+5;order.splice(due?1:0,0,daily);const positions=new Map(order.map","daily slot after urgent voucher")
sub("order,positions,next,gala}","order,positions,next,gala,daily}","daily plan")
sub('year87=slot48===plan43.gala&&!feature33&&!d,I=year87?ae[0]:ae[b]', 'daily93=slot48===plan43.daily&&!feature33&&!d,scene93=useDaily93(l,S,daily93),year87=slot48===plan43.gala&&!feature33&&!d,I=daily93&&scene93.card?{...ae[0],cta:r?"वाउचर देखें":"View voucher",action:()=>v(scene93.card.id)}:daily93||year87?ae[0]:ae[b]',"local action only")
sub('children:[year87?n.jsx(Year87','children:[daily93?n.jsx(Daily93,{scene:scene93,hi:r,count:l.length}):year87?n.jsx(Year87','daily scene')
sub('"data-year87":year87?', '"data-daily93":daily93?"yes":undefined,"data-year87":year87?', 'daily header')
sub('P===plan43.gala?"2027"', 'P===plan43.daily?(r?scene93.hi:scene93.title):P===plan43.gala?"2027"','label daily')
sub('upcoming48===plan43.gala?["year87"]','upcoming48===plan43.daily?["day93-"+scene93.i]:upcoming48===plan43.gala?["year87"]','preload daily')
sub('cap83=express83?', 'cap83=daily93?["#412919","#10192e","#32161a","#350d16","#102939","#270f37","#472619","#0c1944"][scene93.i]:express83?', 'scene header palette')
sub('"aria-label":z?I.cta','"aria-label":daily93&&scene93.card?I.cta+" · "+scene93.card.brand:z?I.cta','announce correct brand')
js+="\n;"+r"""function pick93(cards,day,events){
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
function parse93(s){
 if(typeof s!=="string"||s.length>16384)return [];
 let a;try{a=JSON.parse(s)}catch{return []}
 if(!Array.isArray(a)||a.length>40)return [];
 return a.filter(e=>e&&validExpiry89({expiry:e.start})&&validExpiry89({expiry:e.end})&&e.start<=e.end&&Number.isInteger(e.scene)&&e.scene>=0&&e.scene<=7&&[0,1,2].includes(e.style)&&[e.title,e.hi].every(v=>typeof v==="string"&&v.trim()&&v.length<=30)&&(!e.art||typeof e.art==="string"&&/^[a-z0-9-]{1,32}\.webp$/.test(e.art)));
}
function saved93(){try{return parse93(localStorage.getItem("cc93.events"))}catch{return []}}
async function download93(file,max,signal){
 const r=await fetch("https://raw.githubusercontent.com/theknownzone/Gift-Craft/card-crate-campaigns/"+file,{signal,redirect:"error",credentials:"omit",referrerPolicy:"no-referrer",cache:"no-cache"});
 if(!r.ok||!r.body||Number(r.headers.get("Content-Length"))>max)throw Error("campaign unavailable");
 const reader=r.body.getReader(),chunks=[];let size=0;
 for(;;){
  const {done,value}=await reader.read();if(done)break;
  if((size+=value.length)>max){await reader.cancel();throw Error("campaign too large")}
  chunks.push(value)
 }
 return new Blob(chunks,{type:file.endsWith(".webp")?"image/webp":"application/json"});
}
function useDaily93(cards,day,visible){
 const [events,set]=k.useState(saved93);
 const [stable,hold]=k.useState(events);
 k.useEffect(()=>{if(!visible&&stable!==events)hold(events)},[visible,stable,events]);
 const scene=k.useMemo(()=>pick93(cards,day,stable),[cards,day,stable]);
 k.useEffect(()=>{
  let timer,abort,busy=false;
  async function sync(){
   if(document.hidden||!navigator.onLine||navigator.connection?.saveData||busy)return;
   if(document.documentElement.matches(".cc91-away,.nav69")){timer=setTimeout(sync,30000);return}
   busy=true;abort=new AbortController();
   const stop=setTimeout(()=>abort.abort(),6500);
   try{
    let data=localStorage.getItem("cc93.events");
    if(!data||Date.now()-Number(localStorage.getItem("cc93.checked"))>=21600000){
     data=await (await download93("events.json",16384,abort.signal)).text();
     if(!parse93(data).length&&!/^\s*\[\s*\]\s*$/.test(data))throw Error("unknown campaign");
     localStorage.setItem("cc93.events",data);localStorage.setItem("cc93.checked",String(Date.now()));
     k.startTransition(()=>set(parse93(data)));
    }
    const current=parse93(data).find(e=>e.start<=new Date(day*86400000).toISOString().slice(0,10)&&new Date(day*86400000).toISOString().slice(0,10)<=e.end);
    if(current?.art&&navigator.connection?.type==="wifi"&&localStorage.getItem("cc93.name")!==current.art){
     const blob=await download93(current.art,196608,abort.signal);
     const bytes=new Uint8Array(await blob.slice(0,12).arrayBuffer());
     if(String.fromCharCode(...bytes.slice(8))!=="WEBP")return;
     const img=await createImageBitmap(blob);
     const good=img.width<=1600&&img.height<=900&&img.width>=600;img.close();if(!good||abort.signal.aborted)return;
     const url=await new Promise((resolve,reject)=>{const reader=new FileReader;reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)});
     localStorage.removeItem("cc93.name");localStorage.setItem("cc93.image",url);localStorage.setItem("cc93.name",current.art);
     k.startTransition(()=>set(parse93(data)));
    }
   }catch{}finally{clearTimeout(stop);busy=false}
  }
  function schedule(){clearTimeout(timer);timer=setTimeout(sync,5500)}
  const interval=setInterval(schedule,21600000);schedule();window.addEventListener("online",schedule);document.addEventListener("visibilitychange",schedule);
  return ()=>{clearInterval(interval);clearTimeout(timer);abort?.abort();window.removeEventListener("online",schedule);document.removeEventListener("visibilitychange",schedule)};
 },[day]);
 return scene;
}
function art93(scene){
 if(scene.art)try{
  const img=localStorage.getItem("cc93.name")===scene.art&&localStorage.getItem("cc93.image");
  if(img&&img.startsWith("data:image/webp;base64,"))return img;
 }catch{}
 return "/props/day93-"+scene.i+".webp";
}
function Daily93({scene,hi,count}){
 const c=scene.card;
 const src=k.useMemo(()=>art93(scene),[scene]);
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
"""
flow_css+="\n"+r"""html body .app #main header.hero42[data-daily93=yes][data-slide]{background:linear-gradient(180deg,var(--sky86,var(--cap)),var(--cap) 70%,#101320)!important;isolation:isolate}
.daily93{position:absolute;inset:0;isolation:isolate;overflow:hidden;pointer-events:none;color:#fff9eb;display:grid;place-items:center;text-align:center;container-type:inline-size;background:transparent;--sun:#db83332b}
.daily93[data-light=sunset]{--sun:#fa55402c}
.daily93[data-light=night]{--sun:#384fad32}
html body .app #main .hero42[data-daily93=yes] .showcase__stage{background:transparent!important}
html body .app #main .hero42[data-daily93=yes] .skyWash86{mask-image:linear-gradient(black,transparent 65%)}
.daily93 img{position:absolute;bottom:0;left:0;width:100%;height:auto;max-height:112%;object-fit:cover;object-position:50% 100%;z-index:-2;mask-image:linear-gradient(transparent 17%,#000 max(43%,var(--fade94,38%)));transform-origin:50% 100%}
.daily93:before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse 44% 52% at 50% 40%,#04050bcc,transparent),linear-gradient(120deg,var(--sun),transparent 76%);mask-image:linear-gradient(transparent,black 25%)}
.copy93{display:grid;justify-items:center;width:62%;margin-bottom:12%;gap:3px;line-height:1.08;text-shadow:0 2px 6px #000}
.copy93>*{max-width:100%;overflow-wrap:anywhere}
.copy93 small{font:800 clamp(10px,3cqw,15px)/1.2 system-ui;letter-spacing:.11em;text-transform:uppercase;color:#ffda99;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.copy93 strong{font-size:clamp(18px,6.5cqw,36px);letter-spacing:-.035em;text-wrap:balance}
.copy93 .amount93{font-size:clamp(22px,8cqw,40px)}
.copy93 span{font-size:clamp(11px,3.4cqw,16px);font-weight:650}
.daily93[data-look="1"] small{border-block:1px solid #ffe1a078;padding:3px 9px}
.daily93[data-look="1"] strong{font-family:Georgia,serif;font-style:italic}
.daily93[data-look="2"] small{background:#ffe9bf;color:#261d0c;text-shadow:none;border-radius:18px;padding:3px 10px}
@keyframes glide93{from{transform:scale(1.055) translateX(-1%)}to{transform:scale(1)}}
@keyframes rise93{from{opacity:.15;transform:translateY(7px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:no-preference){
 .daily93[data-lite=no] img{animation:glide93 5.4s ease-out both}
 .daily93[data-lite=no] .copy93{animation:rise93 .32s ease-out both}
}
:is(.offstage,.silk-hidden,[inert]) .daily93 *{animation-play-state:paused!important}
html body .app #main .hero42[data-daily93=yes] .showcase__stage button.showcase__go{z-index:5!important;bottom:9%!important;top:auto!important}
.daily93[data-look="1"] .copy93{gap:5px}
.daily93[data-look="2"] .copy93{width:68%;gap:4px}
.daily93[data-look="2"] strong{letter-spacing:-.05em;font-weight:900}
.daily93 .copy93 strong{max-height:2.2em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.daily93 .copy93 .amount93{font-size:clamp(19px,7.5cqw,40px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
@keyframes cinema93{from{transform:scale(1)}to{transform:scale(1.06)}}
@keyframes slide93{from{opacity:0;transform:translateX(-9px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:no-preference){
 .daily93[data-look="1"][data-lite=no] img{animation-name:cinema93}
 .daily93[data-look="2"][data-lite=no] .copy93{animation-name:slide93}
}

.daily93[data-brand94] .copy93{gap:5px;margin-bottom:13%}
.daily93[data-brand94] .copy93 .amount93{font-size:clamp(27px,10.5cqw,48px);font-weight:900;line-height:1;letter-spacing:-.045em;text-shadow:0 2px 6px #0009}
.daily93[data-brand94] .copy93 span{font-weight:750;font-size:clamp(12px,3.7cqw,17px)}
.daily93[data-brand94=zomato] .copy93 small{font:italic 900 clamp(14px,4.2cqw,18px)/1 system-ui;text-transform:lowercase;letter-spacing:-.035em;background:linear-gradient(#ee394b,#b40920);color:white;box-shadow:inset 0 0 0 1px #ffc790cc,0 2px 5px #0006;padding:5px 15px 6px;border-radius:22px;border:0}
.daily93[data-brand94=zomato] .copy93 .amount93{font-family:inherit;font-style:normal}
"""

# Only replace voucher art. Preserve the existing app action and original fallback.
sub('children:[daily93?n.jsx(Daily93,','children:[b===3&&!feature33&&!r&&!daily93&&!year87&&z?n.jsx(StudioSlot94,{card:z,day:S}):null,daily93?n.jsx(Daily93,','studio layer')
here94=Path(__file__).parent
js+="\n;"+(here94/'studio-live.js').read_text()+"\n"
flow_css+="\n"+(here94/'studio-live.css').read_text()+"\n"
entries94=list((here94/'studio94').glob("*"))
assert len(entries94)==34
for entry94 in entries94:
    assert entry94.suffix in ('.js','.webp')
    new_files['assets/studio94/'+entry94.name]=entry94.read_bytes()
(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js").write_text(js, encoding="utf-8")
(PATCHED_ASSETS / "flow.css").write_text(flow_css, encoding="utf-8")

# Syntax check
chk = subprocess.run(["node", "--check", str(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js")], capture_output=True, text=True)
assert chk.returncode == 0, f"JS syntax check FAILED:\n{chk.stderr}"
print("OK: node --check passed on v1.3.94 JS!")

# Bump AndroidManifest.xml (versionCode 82 -> 98, versionName 1.3.78 -> 1.3.94)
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
                struct.pack_into("<I", manifest, a + 16, old_vc + 16)
                print(f"OK: versionCode {old_vc} -> {old_vc + 16}")
                bumped = True
    i += u(i + 4)
assert bumped, "versionCode not found!"
old_vn = "1.3.78".encode("utf-16le")
new_vn = "1.3.94".encode("utf-16le")
assert old_vn in manifest and len(old_vn) == len(new_vn)
manifest = bytes(manifest).replace(old_vn, new_vn)
print("OK: versionName 1.3.78 -> 1.3.94")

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
        elif f in dhun_repl:
            d = dhun_repl[f]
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


