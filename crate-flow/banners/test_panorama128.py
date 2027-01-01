exec(open('test_latency121.py').read().split("tap('Load demo vault')")[0].replace('10:30','14:29'))
tap('Load demo vault');tap('Add demos');wait(850)
stage=t.locator('.showcase__stage').first
def move(key='ArrowRight'):
 stage.dispatch_event('keydown',{'key':key});wait(350)
def index():
 return int(stage.get_attribute('data-index102'))
def glow():
 return t.locator('form.home-search').first.evaluate('e=>getComputedStyle(e).boxShadow')
seen=set()
for width in (320,412,360):
 t.set_viewport_size({'width':width,'height':800})
 for i in range(17):
  assert index()==i and layout()
  info=stage.evaluate("""s=>{
   const f=s.closest("header").querySelector("form"),b=f.getBoundingClientRect(),r=s.getBoundingClientRect()
   const a=s.querySelector(".showcase__go")?.getBoundingClientRect()
   return [r.top-b.bottom,b.height,getComputedStyle(f.parentElement,"::after").transform,
   s.querySelector(".screen94")?.dataset.scene111||s.firstElementChild.className,
   [...s.querySelectorAll(".prop107")].every(e=>{const x=e.getBoundingClientRect();return e.complete&&e.naturalWidth>0&&x.left>=r.left-1&&x.right<=r.right+1&&x.bottom<=r.bottom+1&&x.top>=r.top-1}),
   !a||a.width===0||a.left>=r.left-1&&a.right<=r.right+1&&a.bottom<=r.bottom+1,
   [...s.querySelectorAll(".journey111 .chai111,.journey111 .meal111")].map(e=>getComputedStyle(e).animationName)]
  }""")
  if stage.locator('.fresh61').count():
   assert stage.locator('.fresh61 .set61').evaluate("e=>getComputedStyle(e,'::before').animationName")=='leaf128'
  if width==360 and info[3]=='sunrise':
   for frame in range(5):
    t.screenshot(path=f'/tmp/arc-leaf{frame}.jpg',clip={'x':0,'y':0,'width':360,'height':365})
    wait(430)
  if width==360 or i in (1,6):
   if info[6]:
    assert info[6][0]=='plume111'
    cloud=stage.locator('.chai111').first
    before=cloud.evaluate('e=>getComputedStyle(e).transform')
    wait(140)
    assert before!=cloud.evaluate('e=>getComputedStyle(e).transform')
   if stage.locator('.screen94 canvas,.moment102 canvas').count():
    moving=stage.locator('.screen94 canvas,.moment102 canvas').last.evaluate("""async c=>{
     const a=c.toDataURL()
     await new Promise(r=>setTimeout(r,260))
     return a!==c.toDataURL()
    }""")
    print("Motion",info[3],moving)
    assert moving,info
  assert stage.evaluate("""s=>[...s.querySelectorAll('.brand107')].every(e=>e.scrollWidth<=e.clientWidth+1)"""),info
  if width==320 and i in (1,4,6):t.screenshot(path=f'/tmp/arc-c{i:02}.jpg',clip={'x':0,'y':0,'width':width,'height':338})
  if width==412:t.screenshot(path=f'/tmp/arc-b{i:02}.jpg',clip={'x':0,'y':0,'width':width,'height':405})
  print("FIT",width,i,info)
  if width==360: t.screenshot(path=f'/tmp/arc-{i:02}.jpg',clip={'x':0,'y':0,'width':width,'height':365})
  assert info[0]>=0 and info[1]>=44 and info[2] in ("none","matrix(1, 0, 0, -1, 0, 0)") and info[4] and info[5],info
  move()
for i in range(17):
 print(index(),glow())
 seen.add(glow())
 assert index()==i and layout()
 if stage.locator('.arcade126').count():
  wait(500)
  for w in [360]:
   t.set_viewport_size({'width':w,'height':800});wait(90)
   heroShot('arc'+str(w))
   amount=stage.locator('.cash126').get_attribute('aria-label')
   print(amount,stage.inner_text(),body()[:250])
   assert amount in body() and layout()
   assert stage.evaluate("""s=>{const rect=q=>s.querySelector(q).getBoundingClientRect()
   return rect('.count126').bottom<=rect('.showcase__go').top && rect('.cash126').left>=0 && rect('.cash126').right<=innerWidth}""")
  t.emulate_media(reduced_motion="reduce");wait(150)
  assert stage.evaluate("s=>!s.querySelector('.arcade126').getAnimations({subtree:true}).length")
  t.emulate_media(reduced_motion="no-preference")
 move()
assert len(seen)>=5 and index()==0
wait(7500)
assert index()==1
for _ in range(2):
 box=stage.bounding_box()
 x,y=box['x']+box['width']*.8,box['y']+box['height']*.45
 t.mouse.move(x,y);t.mouse.down();t.mouse.move(x-170,y,steps=5);t.mouse.up();wait(450)
assert stage.locator('.arcade126').count()==1
stage.locator('.showcase__go').tap();wait(500)
print('destination',t.locator('.app').get_attribute('data-page'))
assert t.locator('.app').get_attribute('data-page')!='home' and not errors,errors
b.close();p.stop()
