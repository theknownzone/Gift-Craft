import re,json
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
root=Path(sys.argv[1])/'assets'
s=(root/'assets/index-Dyx7zvkd.js').read_text()
fn=s[s.index('const buses125='):s.index('function B4(l){')]
assert 'm.connect(effects125(r))' in s and 'source.connect(effects125(ctx))' in s
import base64
wav=base64.b64encode((root/'crate-sfx-v4.wav').read_bytes()).decode()
pcm=re.search(r'pcm107="([^"]+)"',s)[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--disable-gpu'])
 t=b.new_page()
 print(t.evaluate('''async ([wav,pcm])=>{
 '''+fn+'''
 const nv='''+s.split('const Nv=')[1].split(',D4=')[0]+'''
 const gains='''+s.split('m.gain.value=(')[1].split(')[l]')[0]+'''
 const arr=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer
 const bank=await new OfflineAudioContext(1,1,44100).decodeAudioData(arr(wav))
 const swipe=Float32Array.from(new Int16Array(arr(pcm)),x=>x*1.12/32768)
 const db={}
 for(const [key,[start,len]] of [...Object.entries(nv),["manual",[0,swipe.length]],["overlap",[0,2048]]]){
  const c=new OfflineAudioContext(1,len,44100),src=c.createBufferSource(),buf=c.createBuffer(1,len,44100)
  const inData=buf.getChannelData(0)
  inData.set(key==="manual"?swipe:bank.getChannelData(0).slice(start,start+len))
  if(key==="overlap")inData.fill(6)
  else if(key!=="manual")for(let i=0;i<len;i++)inData[i]*=key==='zip'?.744:gains[key]??.46
  src.buffer=buf;src.connect(effects125(c));src.start()
  const out=(await c.startRendering()).getChannelData(0)
  const rms=a=>Math.sqrt(a.reduce((v,x)=>v+x*x,0)/a.length)
  if(!out.every(x=>Math.abs(x)<.94))throw Error('peak '+key)
  const diff=20*Math.log10(rms(out)/rms(inData))
  if(key!=='overlap'&&!(diff>0))throw Error('level '+key)
  db[key]=diff.toFixed(2)
 }
 return db
}''',[wav,pcm]))
