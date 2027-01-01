exec(open('test_latency121.py').read().split("tap('Load demo vault')")[0].replace('10:30','14:29'))
tap('Load demo vault');tap('Add demos');wait(900)
stage=t.locator('.showcase__stage').first
for width in [360,320,412]:
 t.set_viewport_size({'width':width,'height':800})
 for i in range(16):
  wait(170)
  row=stage.evaluate("""s=>{
   const h=s.closest('header'),f=h.querySelector('.counter__find'),b=f.querySelector('form'),input=b.querySelector('input'),icon=b.querySelector('.wg-filter')
   const glass=getComputedStyle(b),btn=icon.getBoundingClientRect(),box=b.getBoundingClientRect()
   return [s.dataset.index102,getComputedStyle(f,'::before').display,glass.backdropFilter,glass.borderRadius,Math.round(s.getBoundingClientRect().top-box.bottom),Math.round(btn.width),document.elementFromPoint(btn.x+btn.width/2,btn.y+btn.height/2)?.closest('button')===icon]
  }""")
  print(width,i,row)
  assert row[0]==str(i) and row[1]=='none' and 'blur' in row[2] and row[4]>=0 and row[5]>=40 and row[6] and layout()
  if i in [1,4,6,10,14] and width==360:shot('f'+str(i))
  if i==14 and width!=360:shot('w'+str(width))
  stage.dispatch_event('keydown',{'key':'ArrowRight'})
assert not errors,errors
b.close();p.stop()
