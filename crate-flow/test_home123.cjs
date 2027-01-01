// Run against the exact WebView bundle extracted from the APK.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=fs.readFileSync(process.argv[2],"utf8")
const start=src.indexOf("function summary83("),end=src.indexOf("function icon84(",start)
assert.ok(start>0&&end>start)
const ctx={}
vm.runInNewContext(src.slice(start,end),ctx)
const previous=fs.readFileSync(__dirname+"/../.github/workflows/crate-flow-release.yml","utf8").split('notes = f"""')[1].split('"""')[0]
assert.equal(Array.from(ctx.summary83({version:'1.3.122',notes:previous},false)).length,3)
const notes='- Banner headlines follow your local time.\n- Zomato Express changes throughout the day.\n- Gift cards highlight nearby expiry dates.\n### Verification\n- Size: 50 MB'
const lines=Array.from(ctx.summary83({version:"1.3.112",notes},false))
assert.equal(lines.length,3)
assert.match(lines[0],/Banner headlines/)
assert.match(lines[1],/Zomato Express/)
assert.match(lines[2],/Gift cards highlight/)
assert.ok(lines.every(x=>x.length<=85&&!x.includes(": ")))
const scene=src.slice(src.indexOf('function Express83('),start)
ctx.qe=()=>2
ctx.Ee=()=>"₹500"
ctx.expiryLabel=()=>"2 days left"
ctx.n={jsx:(tag,props)=>props,jsxs:(tag,props)=>props}
const helper=src.slice(src.indexOf("function slot112("),src.indexOf("function story112("))
vm.runInNewContext(helper+scene,ctx)
ctx.Date=class extends Date{getHours(){return 9}}
for(const [month,date,celebrate] of [[11,25,true],[11,26,false],[11,29,false],[0,1,false]]){
 const view=ctx.Express83({card:{value:50000},hi:false,day:Date.UTC(2026,month,date)/86400000})
 assert.equal(view['data-festive109'],celebrate?'yes':'no')
 assert.ok(JSON.stringify(view).includes(celebrate?"Christmas Express":"Breakfast Express"))
 assert.ok(JSON.stringify(view).includes('2 days left'))
}
console.log('Packaged update summary, backward-compatible notes and seasonal banners passed')
