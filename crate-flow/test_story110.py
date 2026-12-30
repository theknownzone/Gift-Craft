"""Run with python test_story110.py /path/to/unzipped-apk after installing Playwright and Chromium.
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
b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--autoplay-policy=no-user-gesture-required','--disable-gpu','--disable-dev-shm-usage','--disable-features=AudioServiceOutOfProcess'])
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
def body():return t.locator('body').inner_text()
def btn(s):return t.get_by_role('button',name=s,exact=True).first
def go(s):t.locator('.dock__link[aria-label="'+s+'"]').tap();wait(420)
start=time.monotonic()
t.add_init_script("""window.voices=[];window.shots=[]
window.Audio=class extends Audio {constructor(...args){super(...args);voices.push(this)}}
const draw=CanvasRenderingContext2D.prototype.drawImage
CanvasRenderingContext2D.prototype.drawImage=function(im,x,y,w,h,...rest){
 if(im.src?.includes('/dhun65/')){
  const a=voices.at(-1),i=+im.src.split('/').pop().split('.')[0]
  shots.push([a.currentTime,i*16+4*y/h+x/w,w*4===im.naturalWidth&&h*4===im.naturalHeight,a.paused])
 }
 return draw.call(this,im,x,y,w,h,...rest)
}""")
t.goto('http://127.0.0.1:'+str(server.server_port))
def review(name):
 t.locator('.premiere65').wait_for()
 wait(4900)
 print(name,t.evaluate('voices.map(a=>[a.currentTime,a.paused,a.error?.message,a.readyState])'),t.evaluate('shots.slice(-2)'),body()[:50],errors)
 if name=="firstStory":
  toggle=t.locator(".premiere65 footer button").first
  toggle.tap();wait(900);toggle.tap()
  t.locator(".premiere65").wait_for(state="detached",timeout=60000)
  wait(700)
 data=t.evaluate('shots')
 assert data and all(x[2] for x in data)
 active=[abs(x[1]-16*x[0]) for x in data if not x[3]]
 print(name,"drawn",len(data),"max frame offset",max(active))
 assert active and max(active)<2,active[-5:]
 if name=="firstStory":
  assert data[-1][1]>=780
  assert len(set(int(x[1])//16 for x in data))==49
 t.evaluate('shots.length=0')
 if name!='firstStory':t.locator('.premiere65 footer button').last.tap();wait(650)
review("firstStory")
go("Settings")
t.get_by_text("App guide",exact=True).first.tap();wait(400)
t.get_by_text("Replay the intro",exact=True).first.tap()
review("replayStory")
assert not errors
b.close()
