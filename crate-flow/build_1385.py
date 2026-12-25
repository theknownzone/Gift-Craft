import os, re, shutil, struct, subprocess, zipfile
from pathlib import Path
from PIL import Image

SCRATCH = Path(os.environ["SCRATCH"])
SRC_APK = SCRATCH / "apk-1.3.78" / "CardCrate-Core-1.3.78.apk"
ASSETS80 = Path(os.environ.get("ASSETS80", str(SCRATCH / "assets-1.3.80")))
DHUN_CACHE = Path(os.environ.get("DHUN_CACHE", str(SCRATCH / "assets-1.3.85" / "dhun65")))
OUT_DIR = SCRATCH / "apk-1.3.85"
OUT_DIR.mkdir(parents=True, exist_ok=True)
UNSIGNED = OUT_DIR / "CardCrate-Core-1.3.85-unsigned.apk"
ALIGNED = OUT_DIR / "CardCrate-Core-1.3.85-aligned.apk"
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
sub('Gd="1.3.78"', 'Gd="1.3.85"', "version Gd -> 1.3.85")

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

# NEW IN v1.3.85: IN-APP CONFIRM MODAL (all 5 window.confirm) +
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
/* === 1.3.79–1.3.85 fixes === */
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

(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js").write_text(js, encoding="utf-8")
(PATCHED_ASSETS / "flow.css").write_text(flow_css, encoding="utf-8")

# Syntax check
chk = subprocess.run(["node", "--check", str(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js")], capture_output=True, text=True)
assert chk.returncode == 0, f"JS syntax check FAILED:\n{chk.stderr}"
print("OK: node --check passed on v1.3.85 JS!")

# Bump AndroidManifest.xml (versionCode 82 -> 87, versionName 1.3.78 -> 1.3.85)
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
                struct.pack_into("<I", manifest, a + 16, old_vc + 7)
                print(f"OK: versionCode {old_vc} -> {old_vc + 7}")
                bumped = True
    i += u(i + 4)
assert bumped, "versionCode not found!"
old_vn = "1.3.78".encode("utf-16le")
new_vn = "1.3.85".encode("utf-16le")
assert old_vn in manifest and len(old_vn) == len(new_vn)
manifest = bytes(manifest).replace(old_vn, new_vn)
print("OK: versionName 1.3.78 -> 1.3.85")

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

