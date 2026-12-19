const a=require("node:assert/strict"),s=require("fs").readFileSync("main.mjs","utf8")
const window={matchMedia:()=>({matches:false}),setTimeout:()=>1,clearTimeout(){}},document={documentElement:{dataset:{},lang:'en'}}
const jsx=(el,p)=>({el,...p}),n={jsx,jsxs:jsx},oy=()=>{},Eo=x=>x
const Cv=()=>{},np=()=>{},Ys=()=>{},lp=()=>{},Ye=()=>{}
let state=[],i=0,frames=new Map(),seq=0
function requestAnimationFrame(cb){frames.set(++seq,cb);return seq}
function cancelAnimationFrame(id){frames.delete(id)}
function flush(){for(const [id,f] of frames){frames.delete(id);f(performance.now()+600)}}
const k={useRef:x=>state[i++]??={current:x},useId:()=>'zip01',useEffect:f=>f(),useState:x=>{const id=i++;if(!(id in state))state[id]=x;return [state[id],v=>state[id]=typeof v==='function'?v(state[id]):v]},useCallback:f=>f}
eval(s.slice(s.indexOf('const Lu=new Map;function cy'),s.indexOf('function py(l)'))+'\n'+s.slice(s.indexOf('function dock40('))+'\nglobalThis.hide40=xo')
function render(){i=0;return v2({code:"TEST-0000",pin:"3210",brand:"sample"})}
function find(o,name){if(!o)return;if(o.className?.includes(name))return o;for(const c of [o.children].flat()){const x=find(c,name);if(x)return x}}
const target={setPointerCapture(){},getBoundingClientRect:()=>({width:300,left:0})}
const e=x=>({currentTarget:target,clientX:x,clientY:50,pointerId:6,isPrimary:true,pointerType:'touch',detail:1,stopPropagation(){}})
for(const [start,end,cancel,pass] of [[10,50,0,0],[20,245,0,1],[140,269,0,1],[15,160,1,0],[40,40,0,0],[15,297,0,1]]){
 let hit=find(render(),'zip__hit')
 hit.onPointerDown(e(start));hit.onPointerMove(e((start+end)/2));if(cancel)hit.onPointerCancel(e(end));else hit.onPointerUp(e(end));hit.onLostPointerCapture();flush()
 a.equal(+render().className.includes("is-open"),pass)
 hide40();a(!render().className.includes('is-open'))
}
find(render(),'reveal40').onClick(e(0));flush();a(render().className.includes('is-open'));hide40()
let count=0,handler=dock40(()=>count++)
for(let x=0;x<100;x++){handler.onPointerDown(e(15));handler.onPointerUp(e(15));handler.onClick(e(15))}
a.equal(count,100);handler.onPointerDown(e(10));handler.onPointerUp(e(90));handler.onClick(e(90));a.equal(count,100)
handler.onClick({...e(0),detail:0});a.equal(count,101)
console.log("Swipe full, middle, short, cancel, tap Reveal, remask and 100 tab event pairs passed")
