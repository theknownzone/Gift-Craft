from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13100.py'))
src=(root/'build_13100.py').read_text().replace('1.3.100','1.3.101').replace('old_vc + 22','old_vc + 23').replace('82 -> 104','82 -> 105')
patch=r"""
# Only the actual first onboarding sets this flag. Existing vaults keep their choices.
sub('if(!W.unboxed){window.ccFilmShown33', 'if(!W.unboxed){if(!W.onboarded&&!W.notifications&&window.CrateAlerts)f(prev=>({...prev,firstAlerts101:true}));window.ccFilmShown33','first install')
sub('Rt&&n.jsx(Premiere50,','''h.firstAlerts101&&window.CrateAlerts&&h.unboxed&&!x&&!at&&!Ra&&!Rt&&!Lt&&j==="home"&&n.jsx(FirstAlerts101,{hi:h.language==="hi",save:patch=>{tl(Js());f(prev=>({...prev,...patch,firstAlerts101:false}))}}),Rt&&n.jsx(Premiere50,''','prompt after intro')
sub('className:"release-pill pulse75",key:C,"aria-label":"Update to "+C,onClick:()=>{sessionStorage.setItem("cc.update.open","1"),ht("settings")},children:["↑ ",C]', '''className:"release-pill notice101",key:C,"aria-label":(h.language==="hi"?"अपडेट ":"Update to ")+C,title:C,onClick:()=>{sessionStorage.setItem("cc.update.open","1");ht("settings")},children:[n.jsx("svg",{width:16,height:16,viewBox:"0 0 20 20",fill:"none","aria-hidden":true,children:n.jsx("path",{d:"M10 2v10m-4-4 4 4 4-4M3 12v3q0 2 2 2h10q2 0 2-2v-3",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"})}),h.language==="hi"?"अपडेट":"Update"]''','glowing update action')
sub('window.addEventListener("crate-permission",y),window.addEventListener("crate-resume",y)', 'window.addEventListener("crate-alert-choice",y),window.addEventListener("crate-permission",y),window.addEventListener("crate-resume",y)', 'sync preloaded update controls')
sub('window.removeEventListener("crate-permission",y),window.removeEventListener("crate-resume",y)', 'window.removeEventListener("crate-alert-choice",y),window.removeEventListener("crate-permission",y),window.removeEventListener("crate-resume",y)', 'clean up alert listener')
# The settings panel can already be mounted but inert. Consume pending navigation
# only after it is visible. Do not rely on a timeout after the first mount.
sub('const tabs76=k.useRef([]);','''const tabs76=k.useRef([]);
k.useEffect(()=>{
 if(j!=="settings"||x||at||Rt||!sessionStorage.getItem("cc.update.open"))return
 const id=requestAnimationFrame(()=>window.dispatchEvent(new Event("crate-update-review")))
 return ()=>cancelAnimationFrame(id)
},[j,x,at,Rt]);''','open warm settings')
between('const y=()=>{if(!sessionStorage.getItem("cc.update.open"))return;', 'window.addEventListener("crate-update-review",y);','''const y=()=>{
 if(!sessionStorage.getItem("cc.update.open")||!section||section.closest("[inert]")||!section.closest('.app[data-page="settings"]'))return
 sessionStorage.removeItem("cc.update.open")
 section.open=true
 const summary=section.querySelector("summary")
 summary?.focus({preventScroll:true})
 section.scrollIntoView({block:"start",behavior:"instant"})
 if(ss.kind!=="ready"&&ss.kind!=="available")b()
};''')
sub('if(tag75&&["idle","current"].includes(ss.kind))b()', 'if(tag75&&sectionVisible101()&&["idle","current"].includes(ss.kind))b()', 'avoid fetching while settings hidden')
sub('if(section?.open&&window.CardCrateUpdates&&ss.kind==="idle"&&!document.hidden)b()', 'if(section?.open&&window.CardCrateUpdates&&["idle","current"].includes(ss.kind)&&!document.hidden)b()', 'manual refresh on open')
sub('const N=await W4();tl(N),f(R=>({...R,notifications:N}))','const N=await W4();tl(N),f(R=>({...R,notifications:N,firstAlerts101:false}))','respect manual choice')
js+='\n'+(Path(__file__).parent/'alerts101.js').read_text()+'\n'
flow_css+='\n'+(Path(__file__).parent/'alerts101.css').read_text()+'\n'
"""
marker='# Remove faint square alpha mats'
assert src.count(marker)==1
(root/'build_13101.py').write_text(src.replace(marker,patch+'\n'+marker))
