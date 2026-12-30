"""Test delayed sound with a local server that does not support range requests."""
import http.server, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
os.chdir(Path(sys.argv[1])/'assets')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--autoplay-policy=user-gesture-required','--disable-gpu'])
    t=b.new_page(viewport={'width':360,'height':800},is_mobile=True,has_touch=True)
    t.route('**/*',lambda r:r.continue_() if '127.0.0.1:' in r.request.url else r.abort())
    t.add_init_script("""window.Audio=class extends Audio{
      play(){
        if(!window.testVoice){
          window.testVoice=this
          return Promise.reject(new DOMException("Blocked","NotAllowedError"))
        }
        return super.play()
      }
    }""")
    t.goto('http://127.0.0.1:'+str(server.server_port))
    t.wait_for_function('window.testVoice && window.testVoice.muted && window.testVoice.paused',timeout=10000)
    t.wait_for_timeout(2400)
    t.locator('.premiere65 footer button').first.tap()
    t.wait_for_function('!window.testVoice.paused && !window.testVoice.muted',timeout=3000)
    pos=t.evaluate('window.testVoice.currentTime')
    assert pos>=2.3,pos
    print("Late activation resumed at",pos,"seconds")
    b.close()
server.shutdown()
