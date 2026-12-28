from pathlib import Path
import runpy

root = Path(__file__).parent
runpy.run_path(str(root / 'prepare_1398.py'))
source = (root / 'build_1398.py').read_text().replace('1.3.98','1.3.100').replace('old_vc + 20','old_vc + 22').replace('82 -> 102','82 -> 104')
# Extend the UTF-16 pool, maintaining the 4-byte alignment of subsequent XML chunks.
a = source.index('assert old_vn in manifest')
b = source.index('print("OK: versionName',a)
source = source[:a] + r"""
assert u(4)==len(manifest) and u(8)==0x001c0001 and not u(20) and not u(24)
before=[sname(i) for i in range(u(16))]
assert before.count('1.3.78')==1 and old_vc==82
offset=u(36+4*before.index('1.3.78'))
pos=8+u(28)+offset
end=8+u(12)
for i in range(u(16)):
    ptr=36+4*i
    if u(ptr)>offset: struct.pack_into('<I',manifest,ptr,u(ptr)+2)
manifest[pos:pos+14]=struct.pack('<H',7)+new_vn
manifest[end+2:end+2]=bytes(2)
struct.pack_into('<I',manifest,4,len(manifest))
struct.pack_into('<I',manifest,12,u(12)+4)
assert [sname(i) for i in range(u(16))]==['1.3.100' if s=='1.3.78' else s for s in before]
manifest=bytes(manifest)
""" + source[b:]

marker='# Remove faint square alpha mats'
patch100=r"""
def between(start,stop,new):
    a=js.index(start)
    b=js.index(stop,a)
    sub(js[a:b],new,start[:40])

# One stable slot. No merchant queue, timer, drag offsets, dots or prefetch.
between('function priority43(cards,day){','function cast47(','''
function priority43(cards,day){
 const festive=day>=Date.UTC(2026,11,26)/86400000&&day<Date.UTC(2027,0,6)/86400000
 return {list:[],due:0,total:0,gala:festive?4:null,weekly:festive?null:4}
}
''')
between('S=Math.floor(Date.UTC(p.getFullYear(),p.getMonth(),p.getDate())/86400000),plan43=', 'A={length:plan43.due}', '''
S=Math.floor((p.getTime()+19800000)/86400000),plan43=priority43(l,S),slot48=4,b=3;
 k.useEffect(()=>{
   const update=()=>{if(!document.hidden&&Math.floor((Date.now()+19800000)/86400000)!==S)y(new Date)}
   const timer=setTimeout(update,Math.max(100,(S+1)*86400000-19800000-Date.now()+50))
   document.addEventListener("visibilitychange",update)
   window.addEventListener("focus",update)
   return ()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",update);window.removeEventListener("focus",update)}
 },[S])
 const j=k.useRef(null)
 k.useEffect(()=>j.current?watch41(j.current):undefined,[])
 const ''')
between('return k.useEffect(()=>{if(d||feature33||document.hidden)return;const L=setTimeout','k.useEffect(()=>{var L;const P=(L=j.current)','return ')
between('onPointerDown:touch61,onPointerMove:touch61,onPointerUp:touch61,onPointerCancel:touch61,onPointerLeave:touch61,role:"region"', 'children:[weekly95?', 'role:"region","aria-label":r?"वॉलेट की जानकारी":"Wallet highlights",')
between('n.jsx("div",{className:"showcase__dots",inert:feature33','feature33&&cinema33','')
assert js.count('new Date(2027,0,1)')==2
js=js.replace('new Date(2027,0,1)','Date.UTC(2026,11,31,18,30)')
sub('wkInfo95=weekly95?pickWeekly95(l,S):null','wkInfo95=k.useMemo(()=>weekly95?pickWeekly95(l,S):null,[weekly95,l,S])','cache weekly choice')
sub('cap83=weekly95Cap','cap83=year87?"#350910":weekly95Cap','gala header')
# Leave the existing committed-page effect as the only source of tab feedback.
sub('if(je&&Je!==N)requestAnimationFrame(()=>{setTimeout(()=>{if(br.current===N){Mv("tab");lr("tab")}},0)});','','single tab sound')
sub('if(l==="folder")lr("tab");','','single folder cue')
sub('if(e.detail&&performance.now()-(e.currentTarget._released40??-Infinity)<550)return','if((e.detail||e.pointerType==="touch")&&performance.now()-(e.currentTarget._released40??-Infinity)<550)return','ignore synthetic touch click')
# Keep category taps local to their rail, with no page scroll or forced animation layout.
between('onClick:E=>{var H,se;const ee=E.currentTarget,ce=', '},children:[n.jsx("span",{children:n.jsx("img",{alt:"",src:Z?', '''onClick:E=>{
 const el=E.currentTarget
 if(el.getAttribute("aria-pressed")==="true")return
 lr("tab")
 I(Z?.key??null)
 revealCategory100(el)
''')
sub('function ShelfRail({active,count,label,children}){','''function revealCategory100(el){
 const rail=el.parentElement,a=el.getBoundingClientRect(),b=rail.getBoundingClientRect()
 const dx=a.left<b.left?a.left-b.left:a.right>b.right?a.right-b.right:0
 if(dx)rail.scrollLeft+=dx
}
function ShelfRail({active,count,label,children}){''','horizontal scroll only')
sub('if(selected)el.scrollLeft=selected.offsetLeft-(el.clientWidth-selected.offsetWidth)/2','if(selected)revealCategory100(selected)','avoid recentering shelf')
sub('G.folders.flatMap(Z=>Z.cards).map((Z,index)=>','G.folders.flatMap(Z=>Z.cards).slice(0,limit100).map((Z,index)=>','batch large categories')
sub('const[ae,I]=k.useState(null),G=O.find','const[ae,I]=k.useState(null),[limit100,more100]=k.useState(12),G=O.find','initial batch')
sub('I(Z?.key??null)','more100(12);I(Z?.key??null)','reset limit')
sub('Z.id))]}):n.jsxs(n.Fragment,{children:[!fe&&n.jsx(Hello36','Z.id)),G.folders.reduce((n,f)=>n+f.cards.length,0)>limit100&&n.jsx("button",{className:"btn",onClick:()=>more100(n=>n+12),children:d==="hi"?"और देखें":"Show more"})]}):n.jsxs(n.Fragment,{children:[!fe&&n.jsx(Hello36','all cards reachable')
sub('P.closest(".app")?.style.getPropertyValue("--sky86")||cap83','cap83','tint to match active banner')
sub('n.jsx(n9,{cards:i,value:r.outstanding','n.jsx(MemoHero100,{cards:i,value:r.outstanding','stable hero when selecting categories')
sub('function _y({onCamera:shoot34', 'const MemoHero100=k.memo(n9,(a,b)=>a.searching===false&&b.searching===false&&a.cards===b.cards&&a.value===b.value&&a.hi===b.hi&&a.open===b.open&&a.go===b.go&&a.add===b.add);function _y({onCamera:shoot34','avoid rebuilding static header')
flow_css+='''
@media(prefers-reduced-motion:no-preference){
html:not([data-motion=reduced]) body .app .stage .dock .runner{transition:transform 135ms cubic-bezier(.2,.75,.3,1)!important}
}
html body .app[data-page=home][data-sky86][data-campaign] .topbar{background:var(--cap)!important}
html body .app[data-page=home][data-sky86] #main header.hero42:is([data-year87=yes],[data-weekly95=yes]) .skyWash86{display:none!important}
html body .app[data-page=home][data-sky86] #main header.hero42[data-year87=yes][data-slide]{background:linear-gradient(#350910,#210307)!important}
html body .app #main header.hero42[data-weekly95=yes] .wk95__copy{width:86%;grid-template-columns:minmax(0,1fr);padding-bottom:0;position:absolute;top:4%;bottom:27%;align-content:center}
.wk95__copy>*{max-width:100%;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html body .app #main header.hero42[data-weekly95=yes] .wk95__copy strong{line-height:1.16}
html body .app #main header.hero42[data-weekly95=yes] .showcase__stage{touch-action:pan-y pinch-zoom!important}
html body .app .quick-bands,html body .app .category-strip{scroll-behavior:auto!important;scroll-snap-type:none!important}
html body .app .quick-bands button,html body .app .category-strip button{touch-action:manipulation!important}
html body .app .band-list .result37,html body .app .band-list.results37{animation:none!important;transition:none!important}
'''
"""
assert source.count(marker)==1
(root/'build_13100.py').write_text(source.replace(marker,patch100+'\n'+marker))
