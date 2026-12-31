from pathlib import Path
setup=Path(__file__).resolve().parents[1].joinpath('test_all111.py').read_text().split('# Exercise all production slides')[0]
exec(setup.replace("2026-12-29T09:33:00","2026-12-31T23:59:56"))
tap('Load demo vault');tap('Add demos')
wait(1150)
stage=t.locator('.showcase__stage').first
check('00:00:04' in body(),'IST countdown')
check(t.locator('.night117').count()==1,'one main slide')
t.clock.set_fixed_time("2027-01-01T00:00:00+05:30")
t.evaluate("window.dispatchEvent(new Event('focus'))")
wait(1800)
check("HAPPY NEW YEAR" in body() and not t.locator('.timer117').count(),'midnight changes in place')
for width in [320,412,360]:
 t.set_viewport_size({'width':width,'height':800})
 wait(250)
 check(layout() and stage.evaluate("""el=>{
  let a=el.getBoundingClientRect(),b=el.querySelector('.showcase__go').getBoundingClientRect(),c=el.querySelector('.copy117').getBoundingClientRect()
  return b.right<a.right&&b.bottom<a.bottom&&c.bottom<=b.top+1
 }"""),'CTA fit '+str(width))
shot("jan117")
stage.locator('.showcase__go').tap();wait(1300)
check(t.locator('dialog.recap117[open]').count()==1,'open recap')
t.evaluate("window.shared=null;Object.defineProperty(navigator,'share',{value:async msg=>window.shared=msg.text})")
tap('Share summary')
check(t.evaluate("window.shared.includes('2026')&&!window.shared.includes('PIN')"),'share summary')
tap('Close recap')
cdp=t.context.new_cdp_session(t)
def swipe(direction):
 for dx in [0,30,80,135,185,None]:
  cdp.send("Input.dispatchTouchEvent",{"type":"touchStart" if dx==0 else "touchEnd" if dx==None else "touchMove","touchPoints":[] if dx==None else [{"x":180+(90-dx)*direction,"y":205}]})
 wait(570)
swipe(1)
check(not t.locator('.night117').count() and t.locator('.side117').count()==1,'merchant slide')
swipe(-1)
check(t.locator('.night117').count()==1,'back to new year')
t.emulate_media(reduced_motion='reduce');wait(250)
check(t.locator('.night117').evaluate("e=>e.getAnimations({subtree:true}).length===0"),'reduce motion')
t.clock.set_fixed_time("2027-01-06T00:00:01+05:30")
t.evaluate("window.dispatchEvent(new Event('focus'))");wait(550)
check(not t.locator('[data-night117]').count(),'January 6 cutoff')
check(not errors,str(errors))
b.close();p.stop()
