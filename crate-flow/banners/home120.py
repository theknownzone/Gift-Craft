"""Scope Home shortcuts to a visit and keep prices independent of scene entrances."""
def change(src,a,b):
    assert src.count(a)==1,a
    return src.replace(a,b)

def fix(js,assets):
    js=change(js,'const ht=k.useCallback((N,R,W,je=!1,back76=false)=>','const homeVisit120=k.useRef(false);const ht=k.useCallback((N,R,W,je=!1,back76=false)=>')
    js=change(js,'if(!back76&&Je!==N){','''if(Je==="home"&&N==="shelf"&&R!==undefined)homeVisit120.current=true;
if(N==="home"&&homeVisit120.current){
 homeVisit120.current=false;
 O("all");L("expiry");pe("");H(Gs);ae(null);be("all");ne(false);
 yr.current.shelf=0;G.current=null;I.current=0;
}
if(!back76&&Je!==N){''')
    # Both the frame loop and loader use the same device budget.
    budget='const limited=document.documentElement.dataset.lite86==="yes"||navigator.deviceMemory<=2'
    js=change(js,budget,'')
    js=change(js,'const lite=still;\n const make=',budget+';\n const lite=still;\n const make=')
    # Run the food choreography on swipe too. Keep the price and CTA fully drawn.
    js=change(js,'sec=lite?6.4:limited||stage.dataset.quick118==="yes"?3.85:1.45;', 'sec=lite?6.4:info.key==="feast"?.52:limited||stage.dataset.quick118==="yes"?3.85:1.45;')
    js=change(js,'Math.min(110,now-prev)/(sec<3.5?315:1000)','Math.min(110,now-prev)/(info.key==="feast"?820:sec<3.5?315:1000)')
    key='assets/studio94/feast.js'
    feast=change(assets[key].decode(),'const f=p(1.75,2.31),v=ease(f);','const f=1,v=1;')
    assets[key]=change(feast,'const btn=E(2.18,2.64);','const btn=1;').encode()
    key='assets/moments/index.js'
    art=assets[key].decode()
    art=change(art,'const finished=new Set(); let prior,prev=-1; function draw(t,set){','''const zepto120=i===5&&/zepto/i.test(brand);
 const finished=new Set(); let prior,prev=-1; function draw(t,set){
  if(zepto120)t=Math.min(7,.18+1.8*t);''')
    art=change(art,'let elapsed=root.closest("[data-quick118=yes]")?3800:0','let elapsed=!movie.zepto120&&root.closest("[data-quick118=yes]")?3800:0')
    art=change(art,'if(i!==6)return campaign94(i,brand,amount,expiry,src,words);','if(i!==6)return {...campaign94(i,brand,amount,expiry,src,words),zepto120:i===5&&/zepto/i.test(brand)};')
    for start in ['1.57,.61','1.79,.47','2.09,.35']:
        art=change(art,'P('+start+')','(zepto120?1:P('+start+'))')
    assets[key]=art.encode()
    return js

style="""
@media(prefers-reduced-motion:no-preference){
 html:not([data-motion=reduced]):not([data-lite86=yes]) .hero42 .train79 .type79>div{
 animation:arrive120 .52s cubic-bezier(.22,.8,.25,1) both}
 html:not([data-motion=reduced]):not([data-lite86=yes]) .hero42 .train79 .type79>b{
 animation:badge120 .36s cubic-bezier(.22,.8,.25,1) both}
}
@keyframes arrive120{from{clip-path:inset(0 100% 0 0);translate:0 3px}to{clip-path:inset(0);translate:0 0}}
@keyframes badge120{0%{scale:.92}68%{scale:1.035}100%{scale:1}}
"""
