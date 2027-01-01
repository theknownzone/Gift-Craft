from pathlib import Path
exec(Path(__file__).resolve().parents[1].joinpath('test_all111.py').read_text().split('# Exercise')[0].replace('2026-12-29T09:33','2027-01-01T09:33'))
tap('Load demo vault');tap('Add demos');wait(480)
stage=t.locator('.showcase__stage').first
failed=[]
for i in range(10):
 wait(130)
 assert stage.get_attribute('data-index102')==str(i)
 if i in [3,7,8,9]:
  c=stage.locator('canvas').first
  c.wait_for()
  changed=c.evaluate("""async c=>{
   const frames=new Set()
   for(let f=0;f<6;f++){
    frames.add(c.toDataURL('image/jpeg',.6))
    await new Promise(done=>setTimeout(done,110))
   }
   return frames.size
  }""")
  name=stage.locator('.showcase__go').get_attribute('aria-label')
  print(name,changed,'distinct frames')
  if changed<2:failed.append(name)
 if i==5:
  wait(230)
  check(stage.locator('#money94').get_attribute('opacity')=='1.000','price visible during Zepto entry')
 if i==1:print(stage.locator('.type79>div').evaluate('e=>e.getAnimations().map(a=>a.animationName)'))
 stage.dispatch_event("keydown",{"key":"ArrowRight"})
print('static scenes',failed,'errors',errors)
b.close();p.stop()
assert not failed and not errors
