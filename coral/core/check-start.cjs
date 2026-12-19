const s=require("fs").readFileSync("main.mjs","utf8"),assert=require("node:assert")
const jsx=(el,p)=>({el,...p}),n={jsx,jsxs:jsx},Sd=()=>{},document={documentElement:{lang:"en"}}
eval(s.slice(s.lastIndexOf("function CoreStart(")))
let cb,timer,cleared,shown,count,rm=false
const matchMedia=()=>({matches:rm}), k={useRef:current=>({current}),useLayoutEffect:f=>cb=f}
function setTimeout(fn,ms){assert.equal(ms,1150);timer=fn;return 1}
function clearTimeout(t){cleared=t}
for(let mode of ["skip","auto","reduced","system","cancel"]){
 rm=mode==="system";count=shown=cleared=0;timer=null
 let d=CoreStart({onDone:()=>count++,reducedMotion:mode==="reduced"})
 d.ref.current={showModal:()=>shown++,close:()=>shown--}
 let cleanup=cb()
 if(mode==="reduced"||rm){assert.equal(timer,null)}else{
 assert.equal(shown,1);if(mode==="skip")d.children[1].onClick()
 if(mode==="cancel")d.onCancel()
 timer();cleanup();assert.equal(cleared,1);assert.equal(shown,0)
 }
 assert.equal(count,1);console.log(mode,"passed")
}
