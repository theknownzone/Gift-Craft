"""Compare actual worker against original decoder, including large PNGs and JPEGs."""
from pathlib import Path
source=Path(__file__).with_name('test_scanner113.py').read_text().split('\nop()\n')[0]
exec(source.replace('pic=b.new_page(viewport=', 'pic=b.new_page(device_scale_factor=2,viewport='))
js=max(Path('assets').glob('index-*.js'),key=lambda p:p.stat().st_size).read_text()
parts=js[js.index('const E4=1400'):js.index('function o2(l)',js.index('async function A4('))]+js[js.index('function target37('):js.index('function row38(')]
t.evaluate("""()=>{const input=document.createElement('input');input.type='file';input.multiple=true;input.id='fixtures';document.body.appendChild(input)}""")
t.locator('#fixtures').set_input_files([f"{temp.name}/in{i}.png" for i in range(5)])
result=t.evaluate('async ()=>{'+parts+"""
let count=0
const files=document.querySelector('#fixtures').files
for(const f of files){
 const img=await createImageBitmap(f)
 const c=document.createElement('canvas')
 c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);img.close()
 const jpeg=await new Promise(r=>c.toBlob(r,'image/jpeg',.9))
 for(const file of [f,jpeg]){
  const original=await A4(file,null,true)
  const worker=new Worker('/prepare119.js')
  const msg=await new Promise((r,fail)=>{worker.onmessage=e=>r(e.data);worker.onerror=fail;worker.postMessage(file)})
  worker.terminate()
  const {width,height}=original.canvas
  const before=original.canvas.getContext('2d').getImageData(0,0,width,height).data
  if(!msg||msg.pixels.width!==width||msg.pixels.height!==height||!before.every((v,i)=>v===msg.pixels.data[i]))throw Error(file.type+' pixel mismatch')
  count++
 }
}
const ctrl=new AbortController()
const task=prepare119(files[0],ctrl.signal,true)
ctrl.abort()
if(await task.then(()=>false,e=>e.name==='AbortError')!==true)throw Error('cancel failed')
const saved=window.Worker
window.Worker=undefined
try{if(!(await prepare119(files[0],null,true)).canvas.width)throw Error('fallback failed')}finally{window.Worker=saved}
return count
}""")
assert result==10 and not errors,errors
print('PASS',result,'pixel comparisons, abort and fallback')
b.close();p.stop()
