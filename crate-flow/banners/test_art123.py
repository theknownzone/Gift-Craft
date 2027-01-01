from pathlib import Path
import sys
lite=len(sys.argv)>2
setup=Path('test_all111.py').read_text().split('# Exercise')[0].replace('2026-12-29T09:33','2027-01-01T10:30')
exec(setup)
if lite:t.evaluate('document.documentElement.dataset.lite86="yes"')
tap('Load demo vault');tap('Add demos')
stage=t.locator('.showcase__stage').first
stage.wait_for()
wait(420)
for i in range(16):
 wait(220)
 data=stage.evaluate("""async s=>{
  const h=s.closest('header'),bar=h.querySelector('.counter__find')
  const c=s.querySelector('canvas')
  const snap=()=>c?c.toDataURL('image/jpeg',.5):''
  const first=snap(),anims=s.getAnimations({subtree:true}).filter(a=>a.playState==='running')
  const before=anims.map(a=>a.currentTime)
  await new Promise(r=>setTimeout(r,285))
  return [Number(s.dataset.index102),h.dataset.art123,getComputedStyle(bar).backgroundImage!=='none',
    first!==snap()||anims.some((a,j)=>a.currentTime>before[j]),!!s.querySelector('[data-failed]'),s.firstElementChild.className]
 }""")
 print(data)
 assert data[0]==i and data[1] and data[2] and data[3] and not data[4],data
 stage.dispatch_event('keydown',{'key':'ArrowRight'})
assert not errors,errors
b.close();p.stop()
