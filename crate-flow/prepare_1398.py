"""Derive the release builder from the pinned weekly-banner release."""
from pathlib import Path

base = Path(__file__).with_name('build_1395.py')
source = base.read_text().replace('1.3.95', '1.3.98').replace('old_vc + 17', 'old_vc + 20').replace('82 -> 99','82 -> 102')
marker = '# Remove faint square alpha mats'
assert source.count(marker)==1
patch = r"""
# Reuse the five equal grid slots and the existing runner. Preview only,
# leaving the selected page and accessibility state untouched until tap.
start = js.index('function dock40(go){')
end = js.index('function watch41(L)', start)
sub(js[start:end], '''function dock40(go){
 function preview(t,target){
  const dock=t.parentElement, runner=dock.querySelector(".runner")
  if(!runner)return
  const slot=target?.parentElement===dock?Array.prototype.indexOf.call(dock.children,target)-1:-1
  runner.style.transform=slot>=0?"translate3d("+slot*100+"%,0,0)":""
 }
 function clear(e){
  const t=e.currentTarget
  if(t._press40?.id!==e.pointerId)return
  delete t._press40
  preview(t,null)
 }
 return {
  onPointerDown(e){
   if(e.pointerType!=="touch"||!e.isPrimary)return
   const t=e.currentTarget
   t._press40={x:e.clientX,y:e.clientY,id:e.pointerId,over:t}
   preview(t,t)
  },
  onPointerMove(e){
   const t=e.currentTarget,p=t._press40
   if(!p||p.id!==e.pointerId)return
   const over=document.elementFromPoint(e.clientX,e.clientY)?.closest(".dock__link")
   if(over!==p.over){p.over=over;preview(t,over)}
  },
  onPointerCancel:clear,
  onLostPointerCapture:clear,
  onPointerUp(e){
   const t=e.currentTarget,p=t._press40
   if(!p||p.id!==e.pointerId)return
   clear(e)
   t._released40=performance.now()
   if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<20)go()
  },
  onClick(e){
   if(e.detail&&performance.now()-(e.currentTarget._released40??-Infinity)<550)return
   go()
  }
 }
}
''','dock preview without document-wide nav69 toggles')
sub('setTimeout(()=>set(n=>n===4?20:n),220)','setTimeout(()=>k.startTransition(()=>set(n=>n===4?10:n)),320)','interruptible belt expansion')
sub('onClick:()=>set(x=>x+20),children:"Show more','onClick:()=>k.startTransition(()=>set(x=>x+12)),children:"Show more','interruptible show more')
sub('children?.type===Oy?1250:children?.type===Gy?740:175','children?.type===Oy?1100:children?.type===Gy?540:95','prewarm small shelves first')
flow_css += '''
html body .app .stage .dock .runner{
 background:linear-gradient(120deg,#ffb55440,#ff834519);
 box-shadow:inset 0 0 0 1px #ffc06055;
 will-change:transform;
 transition:transform 165ms cubic-bezier(.2,.82,.28,1.08)!important
}
html body .app .dock .dock__link{touch-action:pan-y pinch-zoom!important}
html[data-motion=reduced] body .app .stage .dock .runner{transition:none!important}
@media(prefers-reduced-motion:reduce){html body .app .stage .dock .runner{transition:none!important}}
'''
"""
patch+=r'''# Core quick actions
sub('if(ok&&used)lr("used33")','if(ok&&used){lr("used33");feedback91(document.documentElement.lang==="hi")}','stamp confirmed saves')
sub('className:O,style:{...Fu(l.brand),"--i":i}', 'className:O,"data-pin91":l.status==="active"?l.id:void 0,style:{...Fu(l.brand),"--i":i}', 'hold cover to pin')
sub('day36=useDay36(),m=k.useMemo(()=>raw36.slice(),[raw36,day36])','day36=useDay36(),[refresh91,bump91]=k.useReducer(v=>v+1,0),m=k.useMemo(()=>raw36.slice(),[raw36,day36,refresh91])','refresh derived wallet data')
sub('gs=k.useCallback(N=>{b(R=>R.filter(W=>W.id!==N.id))','quickActions91=useQuick91(j,x||Rt||at||h.privacyMode,Ko,pt,Re,h.language==="hi",bump91),gs=k.useCallback(N=>{b(R=>R.filter(W=>W.id!==N.id))','gesture lifecycle')
sub('!fe&&!G&&n.jsx(BackupNudge89,','!fe&&!G&&n.jsx(Quick91,{cards:i,demo:demo89,open:S,hi:d==="hi"}),!fe&&!G&&n.jsx(BackupNudge89,','quick access')
sub('return cards.filter(c=>c.id!==exclude&&c.status==="active"','const skip91=quick91(cards,()=>false);const shown91=new Set([skip91.best,...skip91.pins]);return cards.filter(c=>!shown91.has(c)&&c.id!==exclude&&c.status==="active"','avoid duplicate suggestions')
sub('if(document.documentElement.classList.contains("nav69")||!ready85()', 'if(document.hidden||!document.querySelector(\'.app[data-page="home"]\')||document.documentElement.classList.contains("nav69")||!ready85()', 'skip inactive hero')
sub('n.jsx(ko,{value:r.outstanding})','n.jsx(Balance91,{value:r.outstanding})','roll amount on wallet change')
sub('ccFeatured,{exclude:ne?.id,cards:i,open:S','ccFeatured,{demo91:demo89,exclude:ne?.id,cards:i,open:S','align demo filter')
sub('function ccFeatured({cards,open,hi,browse,exclude})','function ccFeatured({cards,open,hi,browse,exclude,demo91=()=>false})','pass demo filter')
sub('const skip91=quick91(cards,()=>false)','const skip91=quick91(cards,demo91)','avoid hiding demo vouchers')
js+="\n;"+r"""function reduced91(){
 return document.documentElement.dataset.motion==="reduced"||matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function feedback91(hi){
 if(document.hidden)return;
 const stamp=document.createElement("span");
 stamp.className="cc91-stamp";
 stamp.textContent=hi?"इस्तेमाल हुआ":"✓ USED";
 document.body.append(stamp);
 const hold={opacity:1,transform:"translateX(-50%) rotate(-6deg)"};
 const a=stamp.animate(reduced91()?[{opacity:1},{opacity:1},{opacity:0}]:[
  {opacity:0,transform:"translateX(-50%) scale(1.22) rotate(-10deg)"},{...hold,offset:.16},{...hold,offset:.75},{...hold,opacity:0}
 ],{duration:790,easing:"ease-out"});
 a.onfinish=a.oncancel=()=>stamp.remove();
}
function gestures91(refresh,pin){
 const main=document.getElementById("main");
 if(!main)return;
 const pull=document.createElement("div");
 pull.className="cc91-pull";pull.setAttribute("aria-hidden","true");
 pull.innerHTML='<svg viewBox="0 0 360 96" width="100%" height="96" fill="none"><defs><linearGradient id="fil92"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path stroke="url(#fil92)" stroke-width=".7"/><path stroke="url(#fil92)" stroke-width=".5" opacity=".4"/></svg><b><svg width="36" height="32" viewBox="0 0 36 32"><path fill="currentColor" opacity=".45" d="M4 8Q4 4 8 4H27V7H9Q7 7 7 10V24Q4 24 4 21Z"/><path fill="currentColor" fill-rule="evenodd" d="M9 12Q9 9 12 9H30Q33 9 33 12V16Q28 18 33 21V25Q33 28 30 28H12Q9 28 9 25V21Q14 18 9 16ZM26 15A6 6 0 1 0 26 22L23 20A3 3 0 1 1 23 17Z"/></svg></b><em></em>';
 document.body.append(pull);
 const [wave,echo]=pull.querySelectorAll("path"),mark=pull.querySelector("b"),flash=pull.querySelector("em");
 let start,timer,frame,dist=0,blocked,until=0,page,top=0,amount=0,armed=false,quiet=false;
 const ac=new AbortController();
 function listen(el,name,fn,passive=true){
  el.addEventListener(name,fn,{capture:true,passive,signal:ac.signal});
 }
 function clear(){
  clearTimeout(timer);cancelAnimationFrame(frame);frame=0;start=null;dist=0;
 }
 function cancel(){
  clear();amount=0;armed=false;pull.style.opacity="0";

  page=null;
 }
 function begin(e){
  cancel();page=e.target.closest(".page");quiet=reduced91();
  top=Math.max(0,Math.min(120,page.getBoundingClientRect().top));
  pull.style.top=top+"px";
 }
 function paint(h,p,shine,fade){
  amount=h;pull.style.opacity=String(fade);
  if(!page)return;

  const y=quiet?46:h-1,x=180+Math.sin(p*3.14)*2;
  const peak=y-(quiet?0:Math.min(32,h*.47)*p);
  const d="M0 "+y+" Q110 "+y+" 138 "+(y-2*p)+" C174 "+y+" 160 "+peak+" "+x+" "+peak+" S186 "+y+" 222 "+(y-2*p)+" Q250 "+y+" 360 "+y;
  wave.setAttribute("d",d);echo.setAttribute("d",d);echo.setAttribute("transform","translate(0 "+(-4*p)+")");
  const mid=quiet?24:h*.47;
  mark.style.transform="translate(-50%,"+(mid-16)+"px) scale("+(quiet?1:.68+.32*p)+","+(quiet?1:.65+.48*p)+")";
  mark.style.opacity=String(.56+.44*p);
  flash.style.transform="translate(-50%,"+mid+"px) scaleX("+shine+")";
  flash.style.opacity=String(shine);
 }
 function draw(){
  frame=0;
  const h=92*(1-Math.exp(-dist/88));
  armed=dist>=88;
  paint(h,Math.min(1,dist/88),armed?.28:0,Math.min(1,dist/46));
 }
 function finish(){
  if(start?.row||!page)return cancel();
  cancelAnimationFrame(frame);draw();
  const fire=armed&&wo()<=0,from=amount,t=performance.now();
  clear();
  if(fire)refresh();
  if(quiet||from<4)return cancel();
  function settle(now){
   const u=Math.max(0,(now-t)/(fire?530:170));
   if(u>=1)return cancel();
   const s=fire?Math.max(0,(u-.28)/.72):u;
   const h=from*(1-s*s*(3-2*s))+(fire?5*Math.sin(u*Math.PI*3)*(1-u):0);
   paint(Math.max(0,h),fire?1-.66*u:from/92*(1-u),fire?Math.pow(Math.sin(Math.PI*u),3):0,Math.min(1,(1-u)*4,from/28));
   frame=requestAnimationFrame(settle);
  }
  frame=requestAnimationFrame(settle);
 }
 listen(main,"pointerdown",e=>{
  cancel();blocked=null;
  if(!e.isPrimary||e.button!==0||e.target.closest('input,textarea,select,[contenteditable],.zip,[role=slider],[inert],[role=dialog]'))return;
  const row=e.target.closest("[data-pin91]");
  if(row&&!e.target.closest(".vtk__cover"))return;
  if(!row&&(e.pointerType==="touch"||wo()>0||!e.target.closest(".page")||e.target.closest("button,a,.hero42")))return;
  if(!row)begin(e);
  start={x:e.clientX,y:e.clientY,id:e.pointerId,row};
  if(row)timer=setTimeout(()=>{
   if(!row.isConnected||row.closest("[inert]")||document.hidden||document.querySelector('[aria-modal="true"]'))return cancel();
   blocked=row;until=performance.now()+850;cancel();pin(row.dataset.pin91);
  },540);
 });
 listen(main,"pointermove",e=>{
  if(!start||start.touch||start.id!==e.pointerId)return;
  const x=Math.abs(e.clientX-start.x),y=e.clientY-start.y;
  if(start.row){if(x+Math.abs(y)>12)cancel();return}
  if(y< -5||x>Math.max(10,y*.65))return cancel();
  dist=Math.max(0,y);if(!frame)frame=requestAnimationFrame(draw);
 });
 listen(main,"pointerup",e=>{
  if(!start||start.touch||start.id!==e.pointerId)return;
  finish();
 });
 listen(main,"click",e=>{
  if(blocked&&performance.now()<until&&blocked.contains(e.target)){
   e.preventDefault();e.stopImmediatePropagation();blocked=null;
  }
 },false);
 listen(main,"contextmenu",e=>{if(e.target.closest("[data-pin91]"))e.preventDefault()},false);
 listen(main,"pointercancel",()=>{if(start&&!start.touch)cancel()});
 listen(main,"touchstart",e=>{
  if(e.touches.length!==1)return cancel();
  if(!e.target.closest(".page"))return;
  if(e.target.closest("[data-pin91]")||start?.row||wo()>0||!e.target.closest(".page")||e.target.closest("input,textarea,select,[contenteditable],button:not(.showcase__stage),a,[role=dialog],[inert],.vtk__cover,.belt,.zip,[role=slider]"))return;
  begin(e);
  const t=e.touches[0];start={x:t.clientX,y:t.clientY,touch:true};
 });
 listen(main,"touchmove",e=>{
  if(!start?.touch)return;
  const t=e.touches[0],y=t.clientY-start.y;
  if(e.touches.length!==1||wo()>0||y< -4||Math.abs(t.clientX-start.x)>Math.max(9,y*.6))return cancel();
  dist=Math.max(0,y);if(!frame)frame=requestAnimationFrame(draw);
 });
 listen(main,"touchend",()=>{
  if(!start?.touch)return;
  finish();
 });
 listen(main,"touchcancel",cancel);
 listen(window,"blur",cancel);
 return ()=>{ac.abort();cancel();pull.remove()};
}
function quick91(cards,demo){
 let best=null,left=8;
 const pins=[];
 for(const c of cards){
  if(c.status!=="active"||(!c.amountUnknown&&!(c.value>0))||demo(c))continue;
  const days=c.noExpiry?Infinity:validExpiry89(c)?qe(c.expiry):NaN;
  if(!(days>=0))continue;
  if(days<left){best=c;left=days}
  if(c.pinned)pins.push(c);
 }
 return {best,left,pins:pins.filter(c=>c!==best).slice(0,4)};
}
function Quick91({cards,demo,open,hi}){
 const {best,left,pins}=k.useMemo(()=>quick91(cards,demo),[cards,demo]);
 if(!best&&!pins.length)return null;
 const label=left===0?(hi?"आज आखिरी दिन":"Expires today"):left===1?(hi?"कल आखिरी दिन":"Expires tomorrow"):(hi?left+" दिन बाकी":left+" days left");
 return n.jsxs("div",{className:"cc91-strip",children:[
  best&&n.jsxs("button",{type:"button",onClick:()=>open(best.id),children:[
   n.jsx("small",{children:label}),n.jsx("strong",{children:best.brand}),
   n.jsx("span",{children:best.amountUnknown?"→":Ee(best.value)+" →"})]}),
  ...pins.map(c=>n.jsxs("button",{type:"button",onClick:()=>open(c.id),children:[
    n.jsx("small",{children:hi?"★ पिन किया":"★ Pinned"}),n.jsx("strong",{children:c.brand}),n.jsx("span",{children:c.amountUnknown?"→":Ee(c.value)+" →"})]},c.id))
 ]});
}
function useQuick91(tab,blocked,pin,ref,toast,hi,refresh){

 k.useEffect(()=>{
  if(blocked||!["home","shelf"].includes(tab))return;
  return gestures91(()=>{
   refresh();
  },id=>{
   const matches=ref.current.filter(c=>String(c.id)===id);
   if(matches.length===1&&matches[0].status==="active")pin(matches[0]);
  });
 },[blocked,tab,pin,ref,toast,hi,refresh]);
}
function Balance91({value}){
 const ref=k.useRef(null),old=k.useRef(value);
 k.useLayoutEffect(()=>{
  const node=ref.current,prior=old.current;
  old.current=value;
  if(prior===value||!node||node.closest("[inert]")||reduced91())return;
  const delta=value>prior?1:-1;
  const a=node.animate([
   {transform:"translateY("+(delta*.32)+"em)",opacity:.5},
   {transform:"translateY("+(-delta*.035)+"em)",opacity:1,offset:.8},
   {transform:"translateY(0)",opacity:1}
  ],{duration:270,easing:"ease-out"});
  return ()=>a.cancel();
 },[value]);
 return n.jsx("span",{ref,style:{display:"inline-block",fontVariantNumeric:"tabular-nums"},children:n.jsx(ko,{value})});
}
"""
flow_css+="\n"+r""".cc91-pull,.cc91-stamp{position:fixed;left:50%;pointer-events:none;z-index:999;opacity:0;transform:translateX(-50%)}
.cc91-pull{top:0;width:100%;height:96px;overflow:hidden;background:linear-gradient(#090c14ed,transparent);color:#fff}
.cc91-pull b,.cc91-pull em{position:absolute;top:0;left:50%}
.cc91-pull b{width:36px;height:32px;filter:drop-shadow(0 0 5px #fff7)}
.cc91-pull em{height:1px;width:160px;background:linear-gradient(90deg,transparent,#fff,transparent);box-shadow:0 0 9px #ffdfae}
.cc91-stamp{bottom:calc(160px + env(safe-area-inset-bottom));background:#13372f;color:#ceffe8;padding:8px 18px;border:2px solid #75eaba;box-shadow:0 4px 14px #0003,inset 0 0 0 3px #13372f,inset 0 0 0 4px #75eaba;border-radius:10px;letter-spacing:.12em;font-weight:900}
.cc91-strip{display:flex;overflow-x:auto;gap:8px;scrollbar-width:none;margin:10px 14px}
.cc91-strip button{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 14px;text-align:left;max-width:94%;min-width:min(218px,90%);border-radius:18px;border:1px solid var(--rim);background:linear-gradient(118deg,#243448,#141b29);color:white;padding:12px 16px;font:inherit}
.cc91-strip small{grid-column:1/-1;color:#ffda91;font-weight:700}
.cc91-strip strong{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.vtk__cover{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#main{overscroll-behavior-y:contain}
.cc91-strip button:focus-visible{outline:2px solid #ffcb76;outline-offset:-3px}
"""
'''
base.with_name('build_1398.py').write_text(source.replace(marker,patch+'\n'+marker))
