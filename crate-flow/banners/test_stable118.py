"""Mobile regression for stale carousel layers and tab return after New Year rotation."""
from pathlib import Path
src=Path(__file__).resolve().parents[1].joinpath('test_all111.py').read_text().split('# Exercise all production slides')[0]
exec(src.replace('2026-12-29T09:33','2026-12-31T21:52'))
tap('Load demo vault');tap('Add demos');wait(500)
stage=t.locator('.showcase__stage').first
count=int(stage.locator('.step102').first.get_attribute('aria-label').split('/')[-1])
t.set_default_timeout(12000)
def inspect():
 return stage.evaluate("""el=>[el.dataset.index102,el.querySelectorAll(':scope > .studio94,:scope > .moment102,:scope > .reel110,:scope > .pass107,:scope > .night117,:scope > .wk95,:scope > .scene79').length,el.querySelectorAll('canvas').length,el.querySelectorAll('.side117').length,el.querySelectorAll('.pack102').length,el.querySelectorAll('.showcase__go').length,el.querySelectorAll('[data-failed]').length]""")
for direction in [1,-1,1,1]:
 for step in range(count):
  before=inspect()
  stage.dispatch_event('keydown',{'key':'ArrowRight' if direction>0 else 'ArrowLeft'})
  t.wait_for_function("idx=>document.querySelector('.showcase__stage').dataset.index102!==idx",arg=before[0])
  row=inspect()
  assert max(row[1:5])<=1 and row[5:]==[1,0],row
  if not step%5:wait(140)
 print('PASS clean rotation',direction,count,flush=True)
for i in range(count):
 label=stage.locator('.showcase__go').get_attribute('aria-label')
 if 'Blinkit' in label and stage.locator('.studio94').count():break
 stage.dispatch_event('keydown',{'key':'ArrowRight'});wait(80)
else:raise AssertionError('Blinkit missing')
stage.locator('[data-scene111="sunrise"]').wait_for()
check(stage.locator('img,.pass107,.props102,.reel110').count()==0,'Blinkit studio without unrelated imagery')
wait(600)
shot("blinkit118")
before=inspect()
for i in range(3):
 for page in ['Shelf','Insights','Settings','Home']:
  t.locator('.dock__link[aria-label="'+page+'"]').tap()
  t.locator('.app[data-page="'+page.lower()+'"]').wait_for()
  if page!='Home':assert not stage.is_visible()
  else:assert stage.is_visible() and inspect()==before
print('PASS 12 tabs retain one active slide')
assert not errors,errors
b.close();p.stop()
