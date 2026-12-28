from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13101.py'))
src=(root/'build_13101.py').read_text().replace('1.3.101','1.3.102').replace('old_vc + 23','old_vc + 24').replace('82 -> 105','82 -> 106')
patch=r"""
here=Path(__file__).parent
# The selected capsule follows data-page only. A drag gives a small local response.
between(' function preview(t,target){\n  const dock=t.parentElement, runner=', 'function watch41(L)', '''
 function clear(e){
  const t=e.currentTarget
  if(t._press40?.id!==e.pointerId)return
  delete t._press40
  t.style.removeProperty("--pull102")
 }
 return {
  onPointerDown(e){
   if(!e.isPrimary||e.pointerType!=="touch")return
   e.currentTarget._press40={id:e.pointerId,x:e.clientX,y:e.clientY}
  },
  onPointerMove(e){
   const t=e.currentTarget,p=t._press40
   if(p?.id!==e.pointerId)return
   const dx=e.clientX-p.x
   if(Math.hypot(dx,e.clientY-p.y)>18)p.cancel=true
   t.style.setProperty("--pull102",p.cancel?"0px":Math.round(dx*.22)+"px")
  },
  onPointerCancel:clear,onLostPointerCapture:clear,
  onPointerUp(e){
   const t=e.currentTarget,p=t._press40
   if(p?.id!==e.pointerId)return
   clear(e)
   t._released40=performance.now()
   if(!p.cancel&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<=18)go()
  },
  onClick(e){
   if((e.detail||e.pointerType==="touch")&&performance.now()-(e.currentTarget._released40??-Infinity)<550)return
   go()
  }
 }
}
''')
sub('const j=k.useRef(null)\n k.useEffect(()=>j.current?watch41(j.current):undefined,[])','''const j=k.useRef(null)
 k.useEffect(()=>j.current?watch41(j.current):undefined,[])
 const deck102=useDeck102(l,S,j,d||feature33,r),item102=deck102.item
 const classic102=item102?.classic||item102?.summary!=null,b=item102?.summary??3,slot48=classic102?b:4
''','stable weekly deck')
sub('I=weekly95&&wkInfo95.card?', 'I=classic102?ae[b]:item102?.weekly?.card?{...ae[0],cta:r?"वाउचर देखें":"View voucher",action:()=>v(item102.weekly.card.id)}:item102?(item102.card?{...ae[0],cta:r?"वाउचर देखें":"View voucher",action:()=>v(item102.card.id)}:ae[0]):weekly95&&wkInfo95.card?', 'correct CTA')
sub('children:[weekly95?n.jsx(Weekly95,','''...deck102.events,"data-index102":deck102.index,children:[item102&&!classic102?n.jsx(Slide102,{item:item102,hi:r},item102.id):weekly95?n.jsx(Week102,''','one mounted banner')
sub('feature33&&cinema33(r,stop33)', 'deck102.controls,feature33&&cinema33(r,stop33)','pager controls')
sub('"aria-label":z?I.cta','"aria-label":item102?.card?I.cta+" · "+item102.card.brand:z?I.cta','accessible action')
sub('n.jsx("span",{className:"drift84","aria-hidden":true,children:[0,1,2,3,4].map(i=>n.jsx("i",{},i))}),','','remove falling overlay')
sub('plan43=priority43(l,S),slot48=4,b=3;', 'plan43=priority43(l,S);', 'select campaign from current slide')
sub('z=O[slot48-3]||null,ae=', 'z=item102?.classic?item102.card:null,ae=', 'restore original voucher artwork')
sub('"data-weekly95":weekly95?', '"data-cover102":item102&&!classic102?"yes":undefined,"data-weekly95":weekly95?', 'extend artwork behind search')
sub('style:{"--paperTone":merch?.paper', 'style:{"--cover102":classic102?undefined:cover102(item102),"--paperTone":merch?.paper', 'active slide background')
studio=(here/'banners99.js').read_text()
js+='\n'+studio[studio.index('function selectStudio94('):]+'\n'
for asset in (here/'studio94').iterdir():
    if asset.suffix in ('.webp','.js'):
        new_files['assets/studio94/'+asset.name]=asset.read_bytes()
js+='\n'+(here/'deck102.js').read_text()+'\n'
flow_css+='\n'+(here/'deck102.css').read_text()+'\n'
moments=here/'moments'
module='\n'.join((moments/name).read_text() for name in ('rail.js','scenes.js','view.js'))
new_files['assets/moments/index.js']=(module+'\nexport {movie94,play94}\n').encode()
for name in [f'{i}.webp' for i in range(6)]+['rail.jpg']:
    new_files['assets/moments/'+name]=(moments/name).read_bytes()
"""
marker='# Remove faint square alpha mats'
assert src.count(marker)==1
(root/'build_13102.py').write_text(src.replace(marker,patch+'\n'+marker))
