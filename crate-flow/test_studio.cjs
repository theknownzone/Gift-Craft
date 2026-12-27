const fs=require('fs'),assert=require('node:assert/strict'),base=__dirname+'/studio94/';
const src=fs.readFileSync(__dirname+'/studio-live.js','utf8');
const pick=new Function('validExpiry89','qe',src+';return selectStudio94')(c=>Number.isFinite(c.expiry),d=>d);
const card={brand:'Flipkart',value:3210.25,status:'active',code:'test',expiry:0};
assert.equal(pick(card,2).amountText,'3,210.25');assert.equal(pick(card,2).expiryText,'Ends today');
assert.equal(pick({...card,noExpiry:true},1).expiryText,'No expiry');
assert.equal(pick({...card,expiry:1},1).expiryText,'1 day left');
for(const x of [{code:''},{status:'used'},{status:'archived'},{value:0},{expiry:-1},{brand:'Swiggy Instamart'},{brand:'Other'},{amountUnknown:true},{value:NaN}])assert.equal(pick({...card,...x},1),null);
(async()=>{
const ids=new Set()
for(const brand of ['Flipkart','Amazon','Swiggy','Myntra','Uber','Zomato','Google Play','Starbucks','Zepto','BookMyShow','Blinkit'])for(const day of [0,1]){
 const info=pick({...card,brand},day);ids.add(info.key);
 const js=fs.readFileSync(base+info.key+'.js','utf8');
 const mod=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
 assert.equal(typeof mod.mount,'function');
 for(const k of mod.keys)assert.equal(fs.readFileSync(base+info.key+'-'+k+'.webp').toString('ascii',8,12),'WEBP');
 if(info.key==='rail')assert(js.includes('fare.textContent')&&!js.includes('set("num"'));
 else assert(js.includes('cash?amountText:expiryText'));
}
assert.equal(ids.size,13);console.log('13 scene modules, image assets, eligibility, amount and expiry checks passed')
})().catch(e=>{console.error(e.message);process.exit(1)})
