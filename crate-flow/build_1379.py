import hashlib, os, re, struct, subprocess, zipfile
from pathlib import Path

SRC_APK = Path(os.environ["SCRATCH"]) / "apk-1.3.78" / "CardCrate-Core-1.3.78.apk"
OUT_DIR = Path(os.environ["SCRATCH"]) / "apk-1.3.79"
OUT_DIR.mkdir(parents=True, exist_ok=True)
UNSIGNED = OUT_DIR / "CardCrate-Core-1.3.79-unsigned.apk"
ALIGNED = OUT_DIR / "CardCrate-Core-1.3.79-aligned.apk"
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

# 1. Version bump
sub('Gd="1.3.78"', 'Gd="1.3.79"', "version Gd")

# 2. Escape / Android Back: handle ALL open dialogs in exact topmost-first order
sub(
    'k.useEffect(()=>{if(!Ht&&ke===null&&!Xe&&!T&&!Ze&&z===null)return;const N=R=>{R.key==="Escape"&&(Ht?Q(!1):ke!==null?he(null):Xe?Ke(!1):T?ye(!1):Ze?Ne():It.current())};return window.addEventListener("keydown",N),()=>window.removeEventListener("keydown",N)},[Ht,ke,Xe,T,Ze,z]);',
    'k.useEffect(()=>{if(!Ht&&!Ot&&!xe&&!P&&!We&&!Qt&&ke===null&&!Xe&&!T&&!Ze&&z===null)return;const N=R=>{R.key==="Escape"&&(Ht?Q(!1):Ot?Ut(null):xe?ve(null):P?ne(!1):We?ha(!1):Qt?Et(null):ke!==null?he(null):Xe?Ke(!1):T?ye(!1):Ze?Ne():It.current())};return window.addEventListener("keydown",N),()=>window.removeEventListener("keydown",N)},[Ht,Ot,xe,P,We,Qt,ke,Xe,T,Ze,z]);',
    "global Escape handler all dialogs",
)

# 3. CardDrawer Escape must NOT close drawer behind EditCardDialog / LockSetup / CsvImport / Palette / Filters
sub(
    'function Ne(T){if(T.key==="Escape"){if(fe){T.stopPropagation(),L(!1);return}if(de){T.stopPropagation(),Ce(!1);return}o()}}',
    'function Ne(T){if(T.key==="Escape"){if(document.querySelector(".sheet,.palette,.filter-sheet"))return;if(fe){T.stopPropagation(),L(!1);return}if(de){T.stopPropagation(),Ce(!1);return}o()}}',
    "CardDrawer Escape layering",
)

# 4. CardDrawer usedPercent: count (originalValue - value) when spends[] is empty
sub(
    'H=E.reduce((Ne,T)=>Ne+T.amount,0),se=r.originalValue>0?Math.min(100,H/r.originalValue*100):0,ee=p7(Math.min(H,r.originalValue),r.originalValue)',
    'H=E.reduce((Ne,T)=>Ne+T.amount,0),_u79=Math.max(H,Math.max(0,r.originalValue-r.value)),se=r.originalValue>0?Math.min(100,_u79/r.originalValue*100):0,ee=p7(Math.min(_u79,r.originalValue),r.originalValue)',
    "CardDrawer usedPercent math",
)

# Also stop showing a fake 2% progress bar when 0% is used
sub(
    'style:{width:`${Math.max(2,se)}%`}',
    'style:{width:`${se>0?Math.max(2,se):0}%`}',
    "CardDrawer 0% bar width",
)

# 5. CardDrawer Infinityd left bug on no-expiry cards
sub(
    'const Ve=Be?`Expired ${ke}`:`Exp ${ke} · ${De===0?"today":`${De}d left`}`;',
    'const Ve=Be?`Expired ${ke}`:!r.expiry||r.noExpiry||!Number.isFinite(De)?"No expiry":`Exp ${ke} · ${De===0?"today":`${De}d left`}`;',
    "CardDrawer no-expiry label",
)

# 6. CardDrawer "Given to" visible after card is marked used/given
sub(
    'children:[n.jsx(ty,{size:16})," Gift this forward"]}),r.givenTo&&n.jsxs("p",{className:"drawer__hint",children:["Given to ",r.givenTo,"."]})]})]})]})]}),Fe&&n.jsx("footer",{className:"use41"',
    'children:[n.jsx(ty,{size:16})," Gift this forward"]})]}),r.givenTo&&n.jsxs("p",{className:"drawer__hint",children:["Given to ",r.givenTo,"."]})]})]})]}),Fe&&n.jsx("footer",{className:"use41"',
    "CardDrawer Given to outside active check",
)

# 7. CardDrawer extension email: mask code in preview + use wm() copyText helper
sub(
    'async function it(){try{await navigator.clipboard.writeText(Ze),we(!0),window.setTimeout(()=>we(!1),2e3)}catch{G("Clipboard was blocked — select the text below and copy it.")}}',
    'async function it(){await wm(Ze)?(we(!0),window.setTimeout(()=>we(!1),2e3)):G("Clipboard was blocked — copy from the card above.")}',
    "CardDrawer copyEmail fallback helper",
)
sub(
    'n.jsx("pre",{className:"drawer__email",children:Ze})',
    'n.jsx("pre",{className:"drawer__email",children:Ze.replaceAll(Eo(r.code),r.code.length>4?"•••• "+r.code.slice(-4):"••••")})',
    "CardDrawer mask code in email preview",
)

# 8. inputMode="numeric" -> "decimal" on money fields (keep numeric on PIN!)
money_inputs = [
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
]
for old, new, label in money_inputs:
    sub(old, new, label)

# 9. Update checker: only light up Home badge once a valid APK asset is found
sub(
    'if(Ly(tag,l)<=0)return {kind:"current",version:l};\n hint75(tag);\n const v=tag.replace(/^v/i,""), names=["CardCrate-Core-"+v+".apk","CardCrate-"+v+".apk"];\n const asset=names.map(name=>o.assets?.find(a=>a.name===name&&a.size>0&&a.browser_download_url==="https://github.com/"+Bu+"/releases/download/"+tag+"/"+name)).find(Boolean);\n if(!asset)return error(latest75+" is published. Its Android download isn\'t ready yet. Please retry later.");\n return {kind:"available",release:By({...o,assets:[asset]})}',
    'if(Ly(tag,l)<=0)return {kind:"current",version:l};\n const v=tag.replace(/^v/i,""), names=["CardCrate-Core-"+v+".apk","CardCrate-"+v+".apk"];\n const asset=names.map(name=>o.assets?.find(a=>a.name===name&&a.size>0&&a.browser_download_url==="https://github.com/"+Bu+"/releases/download/"+tag+"/"+name)).find(Boolean);\n if(!asset)return error(tag+" is published. Its Android download isn\'t ready yet. Please retry later.");\n hint75(tag);\n return {kind:"available",release:By({...o,assets:[asset]})}',
    "updater hint75 after asset check",
)

# 10. CSV export: dynamic currency code instead of hardcoded (INR)
sub(
    '["Company","Code","PIN","Balance (INR)","Original (INR)","Spent (INR)","Expires","Category","Status","Note","Added"]',
    '["Company","Code","PIN",`Balance (${ai})`,`Original (${ai})`,`Spent (${ai})`,"Expires","Category","Status","Note","Added"]',
    "CSV dynamic currency headers",
)

# 11. Distinct Beauty color vs Shopping pink in Insights donut
sub('Shopping:"#FF9CC4",Travel:"#4FE3FF",Beauty:"#FFB6E1"', 'Shopping:"#FF9CC4",Travel:"#4FE3FF",Beauty:"#E07BE0"', "Beauty donut color")

# 12. Consistent widescreen electronics artwork for Dell/HP/Lenovo/Asus/Acer
sub(
    'Croma:"croma78",Dell:"croma",HP:"croma",Lenovo:"croma",Asus:"croma",Acer:"croma"',
    'Croma:"croma78",Dell:"croma78",HP:"croma78",Lenovo:"croma78",Asus:"croma78",Acer:"croma78"',
    "Electronics croma78 cover consistency",
)

# 13. Croma demo card Received from consistency
sub(
    'o===8&&(m.receivedFrom="Flipkart SuperCoins")',
    'o===6&&(m.receivedFrom="Rhea"),o===8&&(m.receivedFrom="Flipkart SuperCoins")',
    "Croma demo card receivedFrom",
)

# 14. edge78 perf: skip folder-grid images where object-fit:cover hides the canvas
sub(
    'if(!img.src.includes("/covers/")||!bg?.classList.contains("edge78")||!img.naturalWidth||!img.clientWidth||!img.clientHeight)return;',
    'if(!img.src.includes("/covers/")||img.closest(".folder-grid")||!bg?.classList.contains("edge78")||!img.naturalWidth||!img.clientWidth||!img.clientHeight)return;',
    "edge78 skip hidden folder-grid canvases",
)

# 15. Clean up Hindi health risk wording
sub(
    '"health.noteRisk":"एक हफ़्ते में खत्म हो जाएगा"',
    '"health.noteRisk":"का बैलेंस एक हफ़्ते में खत्म हो जाएगा"',
    "Hindi health.noteRisk wording",
)

# 16. Fix `var _u79` declaration (strict mode!)
sub(
    'H=E.reduce((Ne,T)=>Ne+T.amount,0),_u79=',
    'H=E.reduce((Ne,T)=>Ne+T.amount,0);const _u79=',
    "strict-mode const for _u79",
)
# Wait: comma-separated `const` declarations! Let's inspect and make it valid JS expression instead.
sub(
    'H=E.reduce((Ne,T)=>Ne+T.amount,0);const _u79=Math.max(H,Math.max(0,r.originalValue-r.value)),se=',
    'H=E.reduce((Ne,T)=>Ne+T.amount,0),_u79=Math.max(H,Math.max(0,r.originalValue-r.value)),se=',
    "revert to comma-declared const",
)

# 17. flow.css fixes (layering, bottom dock clearance, desktop Vault health overlap, mobile scrollbar, recap confetti, wide layout)
extra_css = """
/* === 1.3.79 fixes === */
/* Edit/Lock/CSV/Planner sheets must stack above CardDrawer (.detail41 z-index:150). */
html body .sheet{z-index:170!important}
html body .sheet-wrap{z-index:165!important}
html body .palette{z-index:180!important}

/* Prevent bottom dock from clipping footer copy on any tab. */
html body .app .main{padding-bottom:calc(112px + env(safe-area-inset-bottom))!important}
@media(min-width:900px){
  html body .app .main{padding-bottom:36px!important}
  html body .app .page--home,
  html body .app .page--settings,
  html body .app .page--insights{max-width:980px;margin-inline:auto;width:100%}
  html body .app .quick-bands button,
  html body .app .category-strip button{flex:0 0 auto!important;min-width:92px!important;max-width:140px!important}
  /* Prevent Insights Vault health overlap on 1280px 2-column grid. */
  html body .app .home__aside .health{grid-template-columns:auto minmax(0,1fr)!important;gap:12px!important}
  html body .app .home__aside .health__figures{grid-column:1 / -1!important;flex-wrap:wrap!important;gap:14px!important}
  html body .app .home__aside .health__cta{grid-column:1 / -1!important;justify-content:center!important}
  html body .app .insights__grid>.panel--chart{align-self:start}
}

/* Hide thick overlay scrollbar on phone viewports. */
@media(max-width:700px){
  html body .app .main{scrollbar-width:none;-ms-overflow-style:none}
  html body .app .main::-webkit-scrollbar{display:none}
}

/* Keep RECAP banner confetti behind headline text. */
html body .app .silk-hero > small,
html body .app .silk-hero > h2,
html body .app .silk-hero > strong,
html body .app .silk-hero > .silk-open{position:relative;z-index:2}
html body .app .silk-hero > i{z-index:1!important;pointer-events:none}

/* Ensure disabled prev arrow on dark category strip stays readable. */
html[data-theme="dark"] .category-strip button:disabled,
html[data-theme="dark"] .strip-arrow:disabled{opacity:.55!important}

/* Keep Croma widescreen electronics cover consistent across Dell/HP/Lenovo/Asus/Acer. */
body .detail41 .vdet__cover:has(img[src$="/croma78.webp"]){height:auto;aspect-ratio:1921/819}
"""
flow_css = flow_css + extra_css

# Extract assets for browser verification too
if PATCHED_ASSETS.exists():
    import shutil
    shutil.rmtree(PATCHED_ASSETS)
for info in z.infolist():
    if info.filename.startswith("assets/"):
        target = PATCHED_ASSETS / info.filename[len("assets/"):]
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(z.read(info))

# Remove strictly unreferenced props from APK & extracted assets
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

(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js").write_text(js, encoding="utf-8")
(PATCHED_ASSETS / "flow.css").write_text(flow_css, encoding="utf-8")

# Syntax check the patched JS with node --check!
chk = subprocess.run(["node", "--check", str(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js")], capture_output=True, text=True)
assert chk.returncode == 0, f"JS syntax check FAILED:\n{chk.stderr}"
print("OK: node --check passed on patched index-Dyx7zvkd.js!")

# Patch AndroidManifest.xml (versionCode 82 -> 83, versionName 1.3.78 -> 1.3.79)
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
                struct.pack_into("<I", manifest, a + 16, old_vc + 1)
                print(f"OK: versionCode {old_vc} -> {old_vc + 1}")
                bumped = True
    i += u(i + 4)
assert bumped, "versionCode not found!"
old_vn = "1.3.78".encode("utf-16le")
new_vn = "1.3.79".encode("utf-16le")
assert old_vn in manifest and len(old_vn) == len(new_vn)
manifest = bytes(manifest).replace(old_vn, new_vn)
print("OK: versionName 1.3.78 -> 1.3.79")

# Rebuild unsigned APK (strip old META-INF signatures)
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
        else:
            d = z.read(info)
        info.extra = b""
        out.writestr(info, d)

# Run zipalign 4-byte alignment
if ALIGNED.exists():
    ALIGNED.unlink()
za = subprocess.run(["/opt/android-sdk/build-tools/35.0.0/zipalign", "-p", "4", str(UNSIGNED), str(ALIGNED)], capture_output=True, text=True)
assert za.returncode == 0, f"zipalign failed:\n{za.stderr}"
print(f"OK: zipalign passed -> {ALIGNED} ({ALIGNED.stat().st_size / 1024 / 1024:.2f} MB)")
