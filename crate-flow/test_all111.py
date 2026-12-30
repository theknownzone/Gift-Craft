"""Run with python test_all111.py /path/to/unzipped-apk after installing Playwright and Chromium.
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
t=b.new_page(service_workers='block',viewport={'width':360,'height':800},is_mobile=True,has_touch=True,timezone_id="Asia/Kolkata")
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
# Exercise all production slides using demo data, keeping animation enabled.
tap('Load demo vault');tap('Add demos');wait(550)
stage=t.locator('.showcase__stage').first
count=int(stage.locator('.step102').first.get_attribute('aria-label').split('/')[-1])
for w in [360,320,412]:
 t.set_viewport_size({'width':w,'height':820})
 for i in range(count):
  wait(150)
  assert int(stage.get_attribute('data-index102'))==i
  info=stage.evaluate("""e=>{
   const art=e.querySelector('.screen94 canvas,.moment102,.screen94 svg')||e.firstElementChild,cta=e.querySelector('.showcase__go')
   const a=art.getBoundingClientRect(),r=e.getBoundingClientRect(),c=cta.getBoundingClientRect()
   return [art.className?.baseVal||art.className, cta.ariaLabel, r.width,r.height,a.width,a.height,!!e.querySelector('[data-failed]'), c.left>=r.left-1&&c.right<=r.right+1&&c.bottom<=r.bottom+1&&c.top>=r.top-1, getComputedStyle(art).maskImage, e.querySelector('.screen94')?.dataset.scene111]
  }""")
  print(w,i,info)
  assert abs(info[2]*2/3-info[3])<1 and layout() and not info[6] and info[7] and abs(info[4]-w)<1 and abs(info[5]-info[3])<1
  if w==360:
   wait(1850 if info[0]=='moment102' or info[9] or i==3 else 520)
   heroShot("hero%02d"%i)
  stage.dispatch_event("keydown",{"key":"ArrowRight"})
  wait(100)
print('Errors',errors)
assert not errors
b.close()
