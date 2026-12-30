"""Run with python test_scanner113.py /path/to/unzipped-apk after installing Playwright and Chromium.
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
t.on("pageerror",lambda e:errors.append(str(e)[:160]));t.set_default_timeout(18000)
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
import tempfile
temp=tempfile.TemporaryDirectory()
pic=b.new_page(viewport={'width':780,'height':1300})
cases=[("Amazon","8472615390654827","0482","500"),("Swiggy","7384650291564820","5048","750"),("Zomato","ZMT9XK72BC34","0079","1000"),("Croma","7305819460281735","2813","2500"),("Amazon","AQ9B02ILS5Z8","0061","3750")]
def card(row):
 name,code,pin,val=row
 return f'<article><b>{name}</b> Gift Card<h2>Rs. {val}</h2>Voucher Code<br><strong>{code}</strong><p>PIN: {pin}</p>Valid till: 31/12/2027</article>'
for i,row in enumerate(cases+[cases[0]]):
 pic.set_content('<style>body{background:#e0e4eb;padding:36px;margin:0;font:36px Arial}article{background:white;padding:40px;border-radius:30px;margin-bottom:24px;line-height:1.38}h2,p{margin:21px 0}strong{letter-spacing:1px}</style>'+card(row)+(card(cases[1]) if i==5 else ''))
 pic.screenshot(path=f'{temp.name}/in{i}.png')
pic.close()
def upload(*indexes):
 t.locator('input[type=file][accept="image/*"]').last.set_input_files([f"{temp.name}/in{i}.png" for i in indexes])
def ready():
 t.wait_for_function("()=>document.body.innerText.includes('unique')&&!document.body.innerText.includes('CANCEL READING')")
 wait(150)
 print(body()[:92],t.locator('input[placeholder=Code]').evaluate_all('es=>es.map(e=>e.value)'),errors)
def close():
 btn("Close the scan dialog").tap()
 btn("Close the scan dialog").wait_for(state='hidden')
def op():
 t.locator('.dock button[aria-label=Scan]').tap()
 btn('Close the scan dialog').wait_for()
op()
upload(0,1,2,3,4);ready()
print('labels',t.locator('.scan-pick').all_inner_texts())
check('Verify code' in body() and '3 selected' in body(),'ambiguous rows excluded')
t.get_by_text(re.compile('^Include all$',re.I)).first.tap();wait(170)
check('3 selected' in body(),'bulk select cannot override review')
code=t.locator('input[placeholder=Code]').last
code.fill(cases[4][1])
t.locator('.scan-pick').last.tap();wait(150)
check('4 selected' in body(),'explicit confirmation')
code.fill('AQ9BO2ILS5Z8');wait(140)
check('3 selected' in body(),'confirmation cleared on edit')
code.fill(cases[4][1]);t.locator('.scan-pick').last.tap();wait(150)
tap('Save 4 cards');wait(500)
op();upload(4);ready()
check('0 selected' in body() and ('Similar to another' in body() or 'Already on your shelf' in body()),'near duplicate')
close()
for i in range(6):
 op();upload(0,1,2,3,4);wait(35*i)
 if i%2:
  t.get_by_text(re.compile('cancel reading',re.I)).first.tap()
  btn('Retry this file').wait_for()
  btn('Retry this file').tap();ready()
  check('Already on your shelf' in body(),'cancel and retry')
 close()
 op();upload(5);ready()
 check('2 unique' in body() and '0 selected' in body(),'reopen and two exact duplicates')
 close()
 assert not errors,errors
wait(800)
assert not errors,errors
print('PASS no runtime errors')
b.close();server.shutdown();p.stop();temp.cleanup()
