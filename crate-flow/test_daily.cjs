const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync(process.argv[2]||'crate-flow/build_1393.py','utf8');
const js=src.slice(src.indexOf('function pick93('),src.indexOf('function Daily93('));
const today=Date.UTC(2026,11,28)/86400000;
const {pick,parse,get}=new Function('validExpiry89','qe',js+';return {pick:pick93,parse:parse93,get:download93}')(c=>/^\d{4}-\d\d-\d\d$/.test(c.expiry)&&Number.isFinite(Date.parse(c.expiry)),s=>Date.parse(s)/86400000-today);
const brands=['Starbucks','Flipkart','Swiggy','PVR','Uber','Blinkit','Zomato'];
const cards=brands.map(brand=>({brand,id:brand,expiry:'2027-02-05',code:'fake',value:100,status:'active'}));
for(let i=0;i<7;i++){
 const scene=pick(cards,today+i,[]);
 assert.equal(scene.i,i);
 assert.equal(scene.card.brand,brands[i]);
 assert.notEqual(scene.style,pick(cards,today+i+7,[]).style);
 for(const x of [{status:'used'},{value:0},{status:'archived'},{code:''},{expiry:'2026-01-01'}])
  assert.equal(pick([{...cards[i],...x}],today+i,[]).card,null)
}
const ev={start:'2026-12-31',end:'2027-01-01',scene:7,style:1,title:'New year',hi:'नया साल'};
const event=x=>parse(JSON.stringify([{...ev,...x}]));
assert.equal(pick(cards,today+3,event({})).i,7);
assert.equal(pick(cards,today+5,event({})).i,5);
for(const x of [{scene:-1},{style:12},{art:'https://example.com/x.webp'},{art:'../../x.webp'},{title:'a'.repeat(64)}])assert.equal(event(x).length,0);
assert.deepEqual(parse('bad'),[]);
global.fetch=async()=>new Response('unexpectedly large data');
(async()=>{
 await assert.rejects(get('events.json',10));
 global.fetch=async()=>{throw Error('offline')};
 await assert.rejects(get('events.json',16384));
 assert.equal(pick([],today,[]).card,null);
 console.log('Daily rotation, relevance, festival bounds, offline and size tests passed');
})().catch(e=>{console.error(e);process.exitCode=1});
