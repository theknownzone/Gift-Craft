"""Derive the release builder from the pinned weekly-banner release."""
from pathlib import Path

base = Path(__file__).with_name('build_1395.py')
source = base.read_text().replace('1.3.95', '1.3.96').replace('old_vc + 17', 'old_vc + 18').replace('82 -> 99','82 -> 100')
marker = '# Remove faint square alpha mats'
assert source.count(marker)==1
patch = r"""
# Reuse the five equal grid slots and the existing runner. Preview only,
# leaving the selected page and accessibility state untouched until tap.
start = js.index('function dock40(go){')
end = js.index('function watch41(L)', start)
sub(js[start:end], '''function dock40(go){
 function preview(t,target){
  const dock=t.parentElement, runner=dock.querySelector(".runner")
  if(!runner)return
  const slot=target?.parentElement===dock?Array.prototype.indexOf.call(dock.children,target)-1:-1
  runner.style.transform=slot>=0?"translate3d("+slot*100+"%,0,0)":""
 }
 function clear(e){
  const t=e.currentTarget
  if(t._press40?.id!==e.pointerId)return
  delete t._press40
  preview(t,null)
 }
 return {
  onPointerDown(e){
   if(e.pointerType!=="touch"||!e.isPrimary)return
   const t=e.currentTarget
   t._press40={x:e.clientX,y:e.clientY,id:e.pointerId,over:t}
   preview(t,t)
  },
  onPointerMove(e){
   const t=e.currentTarget,p=t._press40
   if(!p||p.id!==e.pointerId)return
   const over=document.elementFromPoint(e.clientX,e.clientY)?.closest(".dock__link")
   if(over!==p.over){p.over=over;preview(t,over)}
  },
  onPointerCancel:clear,
  onLostPointerCapture:clear,
  onPointerUp(e){
   const t=e.currentTarget,p=t._press40
   if(!p||p.id!==e.pointerId)return
   clear(e)
   t._released40=performance.now()
   if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<20)go()
  },
  onClick(e){
   if(e.detail&&performance.now()-(e.currentTarget._released40??-Infinity)<550)return
   go()
  }
 }
}
''','dock preview without document-wide nav69 toggles')
sub('setTimeout(()=>set(n=>n===4?20:n),220)','setTimeout(()=>k.startTransition(()=>set(n=>n===4?10:n)),320)','interruptible belt expansion')
sub('onClick:()=>set(x=>x+20),children:"Show more','onClick:()=>k.startTransition(()=>set(x=>x+12)),children:"Show more','interruptible show more')
sub('children?.type===Oy?1250:children?.type===Gy?740:175','children?.type===Oy?1100:children?.type===Gy?540:95','prewarm small shelves first')
flow_css += '''
html body .app .stage .dock .runner{
 background:linear-gradient(120deg,#ffb55440,#ff834519);
 box-shadow:inset 0 0 0 1px #ffc06055;
 will-change:transform;
 transition:transform 165ms cubic-bezier(.2,.82,.28,1.08)!important
}
html body .app .dock .dock__link{touch-action:pan-y pinch-zoom}
html[data-motion=reduced] body .app .stage .dock .runner{transition:none!important}
@media(prefers-reduced-motion:reduce){html body .app .stage .dock .runner{transition:none!important}}
'''
"""
base.with_name('build_1396.py').write_text(source.replace(marker,patch+'\n'+marker))
