const fs=require('fs'),assert=require('node:assert'),s=fs.readFileSync('main.mjs','utf8')
const jsx=(el,p)=>({el,...p}),n={jsx,jsxs:jsx},k={useState:x=>[x===0?idx:x(),()=>{}],useMemo:f=>f(),useRef:()=>({}),useEffect:()=>{}},qe=x=>x,Ee=x=>'₹'+x,_a=()=>{}
eval(s.slice(s.indexOf('function Np('),s.indexOf('const bo={brand:6')))
eval(s.slice(s.lastIndexOf('function DueNow(')))
eval(s.slice(s.indexOf("function Ly("),s.indexOf("async function Hy(")))
const Bu="theknownzone/Gift-Craft",cards=[5,0,-1,7,3,1].map((expiry,id)=>({expiry,id,code:'TEST',brand:'Swiggy',value:950,status:id===4?'used':'active'}))
let opened=[]
DueNow({cards,hi:false,open:id=>opened.push(id)}).children[1].children.forEach(b=>b.onClick())
assert.deepEqual(opened,[1,5,0])
assert(Ly(By({tag_name:'v1.3.26',assets:[{name:'CardCrate-1.3.26.apk'}]}).version,'1.3.25')>0)
function html(o){
 if(o==null||o===false)return ''
 if(Array.isArray(o))return o.map(html).join('')
 if(typeof o!=='object')return String(o)
 let a=''
 for(let [key,v] of Object.entries(o)){
 if(['el','ref','key','children'].includes(key)||key.startsWith('on'))continue
 if(key==='className')key='class'
 if(key==='style')v=Object.entries(v).map(([k,w])=>k+':'+w).join(';')
 a+=' '+key+'="'+v+'"'
 }
 return '<'+o.el+a+'>'+(o.el==='img'?'':html(o.children)+'</'+o.el+'>')
}
let idx=0
const views=[]
for(idx=0;idx<4;idx++){
 let tree=n9({cards:cards.slice(0,1),value:14900,hi:false,search:{}})
 let stage=tree.children.at(-1)
 assert.equal(new Set(stage.children[0].children.slice(0,4).map(o=>o.src)).size,4)
 tree.children=[{el:'div',className:'counter__find',children:{el:'form',className:'home-search counter__search wallet-glow',children:[{el:'span',className:'wg-layer wg-edge'},{el:'input',id:'home-search',placeholder:'Search merchant or code'}]}},stage]
 views.push('<div class="app" data-page="home" data-campaign="'+idx+'" style="--cap:'+tree.style['--deep']+'"><div class="page page--home">'+html(tree)+'</div></div>')
}
if(process.env.RENDER){
 const {chromium}=require('playwright-core')
 ;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try {
 const page=await browser.newPage({reducedMotion:'reduce'})
 await page.route('http://qa.local/**',r=>{let p=new URL(r.request().url()).pathname;r.fulfill(p==='/'?{contentType:'text/html',body:'<!doctype html><meta charset=utf-8><link rel="stylesheet" href="/assets/index-DvbA4V1J.css"><style>.app{display:block!important;height:auto!important;padding:0 16px}.page{animation:none!important}</style>'+views.join('')}:{path:'assets'+p})})
 await page.goto('http://qa.local/')
 await page.evaluate(()=>document.fonts.ready)
 for(const width of [320,360,390,412,480,600]){
 await page.setViewportSize({width,height:850})
 const issues=await page.evaluate(()=>Array.from(document.querySelectorAll('.showcase')).flatMap((el,i)=>{
 let errors=[],rect=o=>o.getBoundingClientRect(),get=q=>el.querySelector(q),boxes=[...el.querySelectorAll('.ccobj')],btn=rect(get('.showcase__go')),search=rect(get('#home-search')),dots=rect(get('.showcase__dots'))
 if(boxes.length!==4||boxes.some(o=>!o.naturalWidth))errors.push('images')
 if(btn.bottom>dots.top+2||search.bottom>btn.top)errors.push('cta')
 let words=[...el.querySelectorAll('.ccword>b,.ccbig,.ccsub')].map(rect).filter(x=>x.width).sort((a,b)=>a.top-b.top)
 if(!words.length||words.some((x,j)=>x.bottom>btn.top+1||x.left<0||x.right>innerWidth||(j&&words[j-1].bottom>x.top+2)))errors.push('text')
 return errors.map(e=>[i,e,words.map(w=>[w.top,w.bottom]),btn.top,btn.bottom,dots.top])
 }))
 console.log(width,JSON.stringify(issues));assert(!issues.length)
 }
 } finally {await browser.close()}
 })().catch(e=>{console.error(e);process.exitCode=1})
}
