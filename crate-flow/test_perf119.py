from pathlib import Path
source=Path(__file__).with_name('test_scanner113.py').read_text().split('\nop()\n')[0]
exec(source.replace('2026-12-29T09:33','2026-12-31T22:26').replace('pic=b.new_page(viewport=', 'pic=b.new_page(device_scale_factor=2,viewport='))
tap('Load demo vault');tap('Add demos');wait(1700)
t.evaluate("""()=>{
window.rec=[];window.tasks=[];window.started=0
new PerformanceObserver(rows=>{for(let x of rows.getEntries())tasks.push([Math.round(x.startTime),Math.round(x.duration)])}).observe({type:'longtask'})
document.addEventListener('pointerup',e=>{if(e.target.closest('.dock__link'))started=performance.now()},true)
new MutationObserver(()=>{if(!started)return;const start=started;started=0;const d=performance.now();requestAnimationFrame(()=>rec.push([document.querySelector('.app').dataset.page,Math.round(d-start),Math.round(performance.now()-start)]))}).observe(document.querySelector('.app'),{attributes:true,attributeFilter:['data-page']})
}""")
for page in ['Shelf','Insights','Settings','Home']*3:
 t.locator('.dock__link[aria-label="'+page+'"]').tap()
 t.locator('.app[data-page="'+page.lower()+'"]').wait_for()
 wait(100)
print('tabs',t.evaluate('[rec,tasks]'))
op();wait(320)
t.evaluate("""()=>{tasks=[];document.addEventListener('change',e=>{if(e.target.type!=='file')return;window.picked=performance.now();requestAnimationFrame(()=>{window.feedback=performance.now()-picked})},true)}""")
upload(0,1,2,3,4)
ready()
print('picker frame, total ms, long tasks',t.evaluate('[feedback,performance.now()-picked,tasks]'))
assert not errors,errors
b.close();p.stop()
