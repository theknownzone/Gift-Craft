exec(open('test_all111.py').read().split('# Exercise')[0].replace('2026-12-29T09:33','2027-01-01T10:30'))
tap('Load demo vault');tap('Add demos');wait(1200)
stage=t.locator('.showcase__stage').first
cdp=t.context.new_cdp_session(t)
t.evaluate("""()=>{
window.records=[]; window.gaps=[]; let last=0
function clock(now){if(last&&now-last>50)gaps.push(Math.round(now-last));last=now;requestAnimationFrame(clock)}
requestAnimationFrame(clock)
function sample(type,event){
 const start=performance.now(), old=document.querySelector('.showcase__stage')?.dataset.index102, prev=document.querySelector('.app').dataset.page
 let frames=0
 function probe(){
 const st=document.querySelector('.showcase__stage')
 if(type==='banner'&&st.dataset.index102===old||type==='tab'&&document.querySelector('.app').dataset.page===prev){
 if(++frames<80)return requestAnimationFrame(probe)
 }
 const row=[type,Math.round(performance.now()-start),type==='banner'?st.dataset.index102:type==='tab'?document.querySelector('.app').dataset.page:event.target.value]
 records.push(row)
 if(type==='banner'&&['3','7','8','9'].includes(st.dataset.index102)){
 const art=()=>{if(st.querySelector('canvas'))row.push(Math.round(performance.now()-start));else if(performance.now()-start<800)requestAnimationFrame(art)}
 art()
 }
 }
 requestAnimationFrame(probe)
}
document.addEventListener('pointerup',e=>{if(e.target.closest('.dock__link'))sample('tab',e);else if(e.target.closest('.showcase__stage'))sample('banner',e)},true)
document.addEventListener('input',e=>{if(e.target.id==='home-search')sample('typing',e)},true)
}""")
for i in range(16):
 for d in [0,25,65,120,180,None]:
  cdp.send("Input.dispatchTouchEvent",{"type":"touchStart" if d==0 else "touchEnd" if d==None else "touchMove","touchPoints":[] if d==None else [{"x":270-d,"y":205}]})
 wait(480)
 print('slide',i,stage.get_attribute('data-index102'),t.evaluate('records.at(-1)'))
print('gaps',t.evaluate('gaps'))
search=t.locator('#home-search')
for word in ['Zomato','Swiggy','Zepto']:
 search.press_sequentially(word,delay=95);wait(400);print('result',word,word in buttons());search.fill('');wait(400)
for page in ['Shelf','Insights','Settings','Home']*3:
 t.locator('.dock__link[aria-label="'+page+'"]').tap()
 t.locator('.app[data-page="'+page.lower()+'"]').wait_for()
 wait(220)
print('data',t.evaluate('records'))
print('errors',errors)
assert not errors
assert [r[2] for r in t.evaluate('records') if r[0]=='banner']==[str(i%16) for i in range(1,17)]
b.close();p.stop()
