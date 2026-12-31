"""Reuse shipping EXIF, resize and contrast logic on a worker for screenshot scans."""
def worker(js):
    prep=js[js.index('const E4=1400'):js.index('function o2(l)',js.index('async function A4('))]
    target=js[js.index('function target37('):js.index('function row38(')]
    end='return _.putImageData(I,0,0),{canvas:j,'
    assert prep.count(end)==1
    prep=prep.replace(end,'return {pixels:I,')
    return prep.replace('document.createElement("canvas")','new OffscreenCanvas(1,1)')+target+"""
self.onmessage=async ({data:file})=>{
 try{
  const {pixels,decodedAt,...meta}=await A4(file,null,true)
  self.postMessage({...meta,pixels,decodedAt:performance.timeOrigin+decodedAt},[pixels.data.buffer])
 }catch{self.postMessage(null)}
}
"""

bridge="""
async function prepare119(file,signal,omit){
 if(!omit||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined')return A4(file,signal,omit)
 es(signal)
 let worker,timer,stop
 try{
  worker=new Worker('/prepare119.js')
  const result=await new Promise((resolve,reject)=>{
   stop=()=>reject(Bo())
   signal?.addEventListener('abort',stop,{once:true})
   timer=setTimeout(()=>reject(new Error('Image timeout')),8000)
   worker.onerror=e=>{e.preventDefault();reject(new Error('Worker unavailable'))}
   worker.onmessageerror=()=>reject(new Error('Transfer failed'))
   worker.onmessage=({data})=>resolve(data)
   worker.postMessage(file)
  })
  if(result){
   const {pixels,decodedAt,...meta}=result
    es(signal)
    const canvas=document.createElement('canvas')
    canvas.width=pixels.width
    canvas.height=pixels.height
    canvas.getContext('2d',{willReadFrequently:true}).putImageData(pixels,0,0)
    return {...meta,canvas,decodedAt:decodedAt-performance.timeOrigin}

  }
 }catch{es(signal)}
 finally{
  clearTimeout(timer)
  if(stop)signal?.removeEventListener('abort',stop)
  worker?.terminate()
 }
 return A4(file,signal,omit)
}
"""
def fix(js):
    def edit(old,new):
        nonlocal js
        assert js.count(old)==1,old
        js=js.replace(old,new)
    edit('async function A4(',bridge+'async function A4(')
    edit('await A4(l,d,r.omitPreview)','await prepare119(l,d,r.omitPreview)')
    edit('ue=me.current.signal;await Promise.all','''ue=me.current.signal;
    await new Promise(done=>{
     const timer=setTimeout(done,60)
     requestAnimationFrame(()=>setTimeout(()=>{clearTimeout(timer);done()},0))
    })
    await Promise.all''')
    edit('Promise.all(Array.from({length:ye},()=>de()))','Promise.all(Array.from({length:ue.aborted?0:ye},()=>de()))')
    edit('=>ze(performance.now()),250)','=>ze(performance.now()),750)')
    edit('ot===Nt&&Zt-nt<120','ot===Nt&&Zt-nt<280')
    edit('className:"scan-frame__shot",src:', 'className:"scan-frame__shot",decoding:"async",src:')
    # Preserve component identity when only the selected tab changes.
    start=js.index('n.jsx(Oy,{totals:di')
    insights=js[start:js.index('}),n.jsx(Panel40',start)]
    edit(insights,'insights119')
    anchor=';return y?n.jsxs("main",{className:"crash"'
    edit(anchor,',insights119=k.useMemo(()=>'+insights+',[di,ht,m,Le,x,ha])'+anchor)
    return js

style="""
html body .app .cached64{display:block}
html body .app .cached64[inert]:not(.prepare86){
 display:block!important;height:0;overflow:hidden;visibility:hidden;pointer-events:none;
 content-visibility:hidden;contain:layout paint;
}
html body .app .dock__link:active svg{transform:scale(.93);transition:none!important}
"""
