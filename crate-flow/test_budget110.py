"""Run with python test_budget110.py /path/to/unzipped-apk after installing Playwright and Chromium.
Uses a fresh browser profile, demo vouchers and a simulated update response.
"""
import os,threading,http.server,sys,json,time,re
from pathlib import Path
from playwright.sync_api import sync_playwright
build=sys.argv[1]
os.chdir(Path(build)/'assets')
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=server.serve_forever,daemon=True).start()
p=sync_playwright().start()
b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--disable-gpu','--disable-dev-shm-usage','--disable-features=AudioServiceOutOfProcess'])
t=b.new_page(service_workers='block',viewport={'width':320,'height':800},is_mobile=True,has_touch=True,timezone_id="Asia/Kolkata")
t.clock.set_fixed_time("2026-12-29T09:33:00+05:30")
errors=[]
t.on("pageerror",lambda e:errors.append(str(e)[:160]));t.set_default_timeout(5000)
def request(r):
 if '127.0.0.1:' in r.request.url:r.continue_()
 elif 'api.github.com' in r.request.url:r.fulfill(body=json.dumps({"tag_name":"v1.3.109","assets":[]}),content_type="application/json",headers={'access-control-allow-origin':'*'})
 else:r.abort()
t.route('**/*',request)
wait=t.wait_for_timeout
def shot(name):t.screenshot(path='/tmp/'+name+'.jpg')
def body():return t.locator('body').inner_text()
def btn(s):return t.get_by_role('button',name=s,exact=True).first
def go(s):t.locator('.dock__link[aria-label="'+s+'"]').tap();wait(420)
start=time.monotonic()
t.goto('http://127.0.0.1:'+str(server.server_port));t.get_by_text("Skip",exact=False).first.wait_for();print('skip ready',round(time.monotonic()-start,2));wait(520);t.get_by_text("Skip",exact=False).first.click();wait(1070)
def buttons():return t.evaluate('[...document.querySelectorAll("button")].filter(x=>x.offsetWidth&&!x.closest("[inert]")).map(x=>x.ariaLabel||x.innerText.trim()).join("|")')
def tap(s):
 btn(s).tap()
 wait(350)
def texttap(s):
 t.get_by_text(s,exact=True).first.tap()
 wait(320)
def check(condition,label):
 assert condition,label+" "+body()[:200]
 print('PASS',label)
def scan():
 t.locator('.dock button[aria-label=Scan]').tap()
 wait(350)
def layout():
 return t.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
hero=t.locator('.hero42').first
def heroShot(key):
 t.screenshot(path='/tmp/'+key+'.jpg',clip=hero.bounding_box())
tap('Load demo vault');tap('Add demos');wait(450)
cdp=t.context.new_cdp_session(t)
stage=t.locator('.showcase__stage').first
t.set_default_timeout(12000)
cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
for i in [1,2,3,4,5,4,3,2,1,0]:
 before=int(stage.get_attribute('data-index102'))
 stage.dispatch_event('keydown',{'key':'ArrowRight' if i>before else 'ArrowLeft'})
 t.wait_for_function('i=>+document.querySelector(".showcase__stage").dataset.index102===i',arg=i)
 assert layout()
print('10 moves under 4x CPU throttle passed')
cdp.send('Emulation.setCPUThrottlingRate',{'rate':1})
t.emulate_media(reduced_motion="reduce")
for i in range(1,6):
 stage.dispatch_event('keydown',{'key':'ArrowRight'});wait(180)
 if i%2:
  assert stage.evaluate('e=>e.querySelector(".reel110").getAnimations({subtree:true}).length')==0
  assert stage.locator('.showcase__go').is_visible()
  print('Reduced motion',i)
assert not errors,errors
b.close()
