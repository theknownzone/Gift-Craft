# Keep original full transients. Append the category sound outside the original tab slot.
import array,sys
with wave.open(BytesIO(z.read(bank104)),'rb') as old110:
    start110=old110.getnframes()
    original110=old110.readframes(start110)
samples110=array.array('h',base64.b64decode((here/'sfx104/category.b64').read_bytes()))
if sys.byteorder!='little': samples110.byteswap()
gain110=21000/max(map(abs,samples110))
pcm110=array.array('h',(round(x*gain110) for x in samples110))
if sys.byteorder!='little': pcm110.byteswap()
out110=BytesIO()
with wave.open(out110,'wb') as dst110:
    dst110.setparams((1,2,44100,0,'NONE','not compressed'))
    dst110.writeframes(original110+pcm110.tobytes())
replacements[bank104]=out110.getvalue()
(PATCHED_ASSETS/bank104[7:]).write_bytes(out110.getvalue())
sub('"tab":[28727,3300],"category104":[32127,2550]',f'"tab":[28727,6150],"category104":[{start110},{len(samples110)}]','restore tab')
sub('"saved33":[41477,7600],"used33":[59417,12348]','"saved33":[41477,17640],"used33":[59417,17640]','restore confirmations')
sub('tab:.5,category104:.56','tab:.74,category104:.85','touch gain')
sub('saved33:.55,used33:.58','saved33:.69,used33:.69','confirmation gain')
sub('function B4(l){','function B4(l){if(["filter","switch","folder","snap"].includes(l))l="category104";','discrete control feedback')
sub('if(l==="saved33"||l==="used33")pending45=', 'if(["saved33","used33","tab","category104","copy"].includes(l))pending45=', 'keep first gesture')
key110='assets/studio94/feast.js'
scene110=new_files[key110].decode()
assert scene110.count('// Tumbled spices')==1
new_files[key110]=scene110.replace('// Tumbled spices',(here/'banners/mint110.js').read_text()+'\n // Tumbled spices').encode()
flow_css+='\n'+(here/'banners/compact110.css').read_text()
anchor110='n.jsx("div",{className:"sprinkle42"'
sub(anchor110,'''type==="burst"&&n.jsx("div",{className:"unveil110","aria-hidden":true,children:n.jsx("i",{})}),
 '''+anchor110,'reveal the gift card headline')
story110=js.index('function Premiere50(')
first110=js.index(' let stop=false,id,last=-1,playing=false,clock70=',story110)
last110=js.index(' audio.muted=!sound',first110)
sub(js[first110:last110],(here/'banners/story110.js').read_text(),'scale sprite cells from actual size and follow narration')
sub('a.muted=false;const seconds=(performance.now()-start.current)/1000;if(seconds>=0){a.currentTime=seconds;a.play().then(()=>mute(false)).catch(()=>mute(true))}else mute(false)', '''a.muted=false;const seconds=(performance.now()-start.current)/1000;if(seconds>=0&&a.paused){
 a.currentTime=Math.min(seconds,48.91);a.play().then(()=>mute(false)).catch(()=>{a.muted=true;mute(true)})
 }else mute(false)''','resume silent story at current frame without seeking on normal unmute')
sub('Pehli Dhun · 26 seconds','Pehli Dhun · 51 seconds','story duration includes opening credit')
sub('पहली धुन · 26 सेकंड','पहली धुन · 51 सेकंड','Hindi story duration')
# WebView asset handlers may not support byte-range requests. A local object
# URL makes late sound activation seekable even with such a handler.
sub("audio=track.current=new Audio('/dhun65/score.m4a')","audio=track.current=new Audio()","prepare local narration")
sub("cache.clear();modal.close();document.removeEventListener('visibilitychange',hide)","cache.clear();if(scoreURL)URL.revokeObjectURL(scoreURL);modal.close();document.removeEventListener('visibilitychange',hide)","release story URL")
new_files['assets/banners/globe110.webp']=base64.b64decode((here/'banners/globe110.b64').read_bytes())
js+='\n'+(here/'banners/reels110.js').read_text()+'\n'
flow_css+='\n'+(here/'banners/reels110.css').read_text()+'\n'
sub('"data-art106":deck102.item!==undefined','"data-reel110":item102?.reel,"data-art106":deck102.item!==undefined','campaign action placement')
# 111. Keep the copy and controls pinned to the carriage.
sub('n.jsx("div",{className:"fx79 steam79","aria-hidden":true})','''n.jsxs("div",{className:"journey111","aria-hidden":true,children:[
 n.jsx("i",{className:"view111"}),n.jsx("i",{className:"mist111"}),
 n.jsx("i",{className:"chai111"}),n.jsx("i",{className:"meal111"})]})''','train window and fresh chai')
flow_css+='\n'+(here/'banners/express111.css').read_text()
sub('tab:.74,category104:.85,copy:.67,zip:0,swipe:.42,glide:.15,saved33:.69,used33:.69','tab:.91,category104:1.04,copy:.82,zip:0,swipe:.51,glide:.18,saved33:.85,used33:.85','lift UI cues')
sub('guide50:.20})[l]??.38','guide50:.20})[l]??.46','lift small interactions')
# A kinetic scroll can consume Chrome's synthesized click after swiping the carousel.
sub('"data-kind":(Te=Z==null?void 0:Z.key)!=null?Te:"All",onClick:E=>{','''"data-kind":(Te=Z==null?void 0:Z.key)!=null?Te:"All",
 onTouchStart:e=>{
  const b=e.currentTarget,t=e.touches[0]
  b.tap111=e.touches.length===1?[t.identifier,t.clientX,t.clientY,performance.now()]:null
 },
 onTouchMove:e=>{
  const b=e.currentTarget,a=b.tap111,t=e.touches[0]
  if(a&&(e.touches.length!==1||Math.hypot(t.clientX-a[1],t.clientY-a[2])>9))b.tap111=null
 },
 onTouchCancel:e=>{e.currentTarget.tap111=null},
 onTouchEnd:e=>{
  const b=e.currentTarget,a=b.tap111,t=e.changedTouches[0];b.tap111=null
  if(a&&!e.touches.length&&t.identifier===a[0]&&performance.now()-a[3]<500&&Math.hypot(t.clientX-a[1],t.clientY-a[2])<=9){
   b.click()
  }
 },
 onClick:E=>{''','select category on clean taps even when synthetic click is dropped')
