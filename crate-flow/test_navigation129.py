"""Replay the scrolled Home -> Insights -> Shelf -> Home sequence."""
exec(open('test_all111.py').read().split('# Exercise')[0].replace('2026-12-29T09:33','2027-01-01T20:50'))
tap('Load demo vault');tap('Add demos');wait(750)
print('home',t.evaluate("""()=>[...document.querySelectorAll('.cached64:not([inert]) .page > *')].map(e=>[e.className,getComputedStyle(e).contentVisibility,e.offsetHeight])"""))
for w in (360,412,320):
 t.set_viewport_size({'width':w,'height':800})
 wait(180)
 positions=t.evaluate("""()=>Object.fromEntries([...document.querySelectorAll('.dock__link')].map(el=>{
 const r=el.getBoundingClientRect();return [el.ariaLabel,[r.x+r.width/2,r.y+r.height/2]]
 }))""")
 t.evaluate('Wi(600)' if t.evaluate('typeof Wi==="function"') else 'document.querySelector("#main").scrollTop=600')
 wait(150)
 top=t.evaluate('document.querySelector("#main").scrollTop || window.scrollY')
 print('scroll',w,top)
 assert top>0
 for name in ['Insights','Shelf','Home','Settings','Insights','Home']*6:
  t.touchscreen.tap(*positions[name])
  state=t.evaluate("""()=>new Promise(resolve=>requestAnimationFrame(()=>{
   const a=document.querySelectorAll('.cached64:not([inert])'),main=document.querySelector('#main')
   const dock=document.querySelector('.dock__link[aria-current=page]')
   resolve([document.querySelector('.app').dataset.page,dock?.ariaLabel,a.length,main.scrollTop||window.scrollY,
    a[0]?.offsetHeight, getComputedStyle(document.querySelector('.dock .runner')).transitionDuration,
    [...document.querySelectorAll('.cached64:not([inert]) .weekPanel')].map(e=>[getComputedStyle(e).contentVisibility,e.offsetHeight])])
  }))""")
  assert state[:3]==[name.lower(),name,1] and state[4]>0 and state[5]=='0s',(name,state)
  if name=='Home':
   assert abs(state[3]-top)<3 and all(x=='visible' and h>0 for x,h in state[6]),state
 wait(300)
 check(layout() and not errors,'36 touch switches at '+str(w))
scan()
texttap('Enter manually')
t.locator('#value').wait_for(state='visible')
check(not errors,'manual entry opens after rapid switching')
b.close();p.stop()
