"""Run with python smoke109.py /path/to/unzipped-apk after installing Playwright and Chromium.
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
check('Load demo vault' in buttons(),'fresh start')
tap('Load demo vault');tap('Add demos');wait(520)
heroShot('zday')
check('BREAKFAST EXPRESS' in body() and '₹500' in hero.inner_text(),'Zomato day and value')
check('rail.jpg' in t.locator('.train79').evaluate('x=>getComputedStyle(x).backgroundImage'),'Zomato scene')
tap('View voucher · Zomato');check('Mark as used' in buttons() and 'Zomato' in body(),'banner opens matching voucher')
tap('Reveal →');check('Hide' in buttons(),'manual reveal');tap('Hide');tap('Close details')
tap('Switch to dark theme');wait(300);shot('dark109')
for w in [320,390,430]:
 t.set_viewport_size(dict(width=w,height=800));wait(220)
 check(layout(),'Home width '+str(w))
t.set_viewport_size(dict(width=360,height=800))
tap('Dining');check('Food & dining' in body() and 'Swiggy' in body(),'category')
tap('All')
search=t.locator('input[type=search]').first
search.fill('NoSuchBrand123');wait(280);check('No voucher matches' in body(),'no results')
search.fill('Zomato');wait(350);check('1 match' in body() and '1 matches' not in body(),'one result')
texttap('Zomato');check('Mark as used' in buttons(),'search opens details');tap('Close details')
tap('Filter vouchers');check('Show 12' in buttons(),'filter from Home')
t.get_by_role('button',name=re.compile('^lapsed$',re.I)).last.tap();wait(380);tap('Show 1')
check('Flipkart' in body() and 'Wasted' in body() and 'Expired' in body(),'Shelf lapsed')
go('Insights');check('₹15,400' in body() and '₹18,400' in body(),'Insights totals')
shot('ins109')
scan();check('Paste text' in buttons(),'Scan dialog');tap('Close the scan dialog')
scan();texttap('Enter manually')
for field,val in [('brand','Demo QA'),('code','TESTONLY0099'),('value','123'),('expiry','2027-04-15')]:
 t.locator('input[name='+field+']').last.fill(val)
tap('Add to vault');wait(450)
check('Demo QA' in body(),'add manual')
go('Home');wait(360);check('15,523' in body(),'live total')
go('Settings');texttap('Sound and touch')
for key in ['Sound','Haptics','Reduce motion']:
 control=t.locator('button[aria-label="'+key+'"]').first;old=control.get_attribute('aria-checked');control.tap();wait(330);check(control.get_attribute('aria-checked')!=old,key);control.tap();wait(250)
for key in ['Appearance and language','Reminders','Security and privacy','Import & backup','App guide','App updates']:
 texttap(key);check(layout() and not errors,key)
tap('Check for updates');wait(600);check('newest published release' in body(),'version check')
go('Home')
t.reload();wait(1500);go('Shelf');check('Demo QA' in body(),'saved after reload')
print('Errors',errors);assert not errors
b.close();server.shutdown();p.stop()
