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
for i in range(17):
 print(index(),glow())
 seen.add(glow())
 assert index()==i and layout()
 if stage.locator('.arcade126').count():
  wait(500)
  for w in [320,360,412]:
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
