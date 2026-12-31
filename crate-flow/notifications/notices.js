function push116(list,next){
  // Never coalesce two distinct actions, even if they have the same title.
  const kept=list.filter(x=>x.action||x.undo||x.tone==="error"&&
    (x.title!==next.title||x.detail!==next.detail));
  return [...kept,next].slice(-5);
}
function quiet116(){
  const d=document.documentElement.dataset;
  return d.motion==="reduced"||d.lite86==="yes"||matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function Mark116({type}){
  const paths={
    error:"M12 7v6m0 4h.01 M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20",
    celebrate:"M12 2c1 7 3 9 10 10-7 1-9 3-10 10-1-7-3-9-10-10 7-1 9-3 10-10Z",
    bell:"M5 10a7 7 0 0 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7ZM10 20a2.5 2.5 0 0 0 4 0M12 2V1",
    off:"M3 3l18 18M5 8c0 6-2 7-2 9h14M9 4a7 7 0 0 1 10 6v3M10 20a2.5 2.5 0 0 0 4 0",
    undo:"M9 5 3 11l6 6M4 11h10a6 6 0 0 1 6 6v1",
    ok:"M4 12.5 9.5 18 20 6"
  };
  return n.jsx("span",{className:"seal116","aria-hidden":true,children:n.jsx("svg",{
    viewBox:"0 0 24 24",width:22,height:22,fill:"none",stroke:"currentColor",strokeWidth:2.2,
    strokeLinecap:"round",strokeLinejoin:"round",children:n.jsx("path",{d:paths[type]||paths.ok})})});
}
function Reminder116({hi,preview,enabled}){
  return n.jsxs("div",{className:"preview116",role:"status",children:[
    n.jsx(Mark116,{type:enabled?"bell":"off"}),
    n.jsxs("div",{children:[n.jsx("strong",{children:hi?"एक्सपायरी रिमाइंडर":"Expiry reminders"}),
      n.jsx("div",{className:"hint116",children:preview},preview)]})]});
}
function Tray116({items,change,undo,hi}){
  return n.jsx("div",{className:"tray116",children:items.slice(0,1).map(item=>
    n.jsx(Notice116,{item,undo,hi,remove:()=>change(list=>list.filter(x=>x.id!==item.id))},item.id))});
}
function Notice116({item,remove,undo,hi}){
  const box=k.useRef(null),clock=k.useRef(null),drag=k.useRef(null),done=k.useRef(false);
  const type=item.tone==="error"?"error":item.undo?"undo":item.tone==="celebrate"?"celebrate":"ok";
  const duration=item.undo||item.action?8500:type==="error"?6500:3800;
  function finish(direction=0,callback){
    if(done.current)return;
    done.current=true;
    const el=box.current;
    clock.current?.stop();
    el.style.pointerEvents="none";
    if(!quiet116()&&el.animate){
      const exit=el.animate([{transform:el.style.transform||"none",opacity:el.style.opacity||1},
        {transform:direction?"translateX("+direction*115+"%)":"translateY(-12px) scale(.96)",opacity:0}],
        {duration:direction?155:180,easing:"cubic-bezier(.4,0,1,1)",fill:"forwards"});
      exit.onfinish=remove;
      exit.oncancel=remove;
    }else remove();
    callback?.();
  }
  k.useLayoutEffect(()=>{
    const el=box.current, line=el.querySelector(".line116");
    let left=duration,start,timer,bar;
    const held=new Set();
    if(!quiet116()&&line.animate){
      bar=line.animate([{transform:"scaleX(1)"},{transform:"scaleX(0)"}],{duration,fill:"both"});
      bar.pause();
    }else line.hidden=true;
    function stop(){clearTimeout(timer);bar?.pause()}
    function resume(){
      if(held.size||done.current)return;
      start=performance.now();bar?.play();
      timer=setTimeout(()=>finish(),left);
    }
    function hold(reason,on){
      if(done.current||held.has(reason)===on)return;
      if(on){
        if(!held.size){left=Math.max(0,left-(performance.now()-start));stop()}
        held.add(reason);
      }else{held.delete(reason);resume()}
    }
    const visibility=()=>hold("away",document.hidden);
    clock.current={hold,stop};
    resume();visibility();
    document.addEventListener("visibilitychange",visibility);
    return ()=>{stop();bar?.cancel();document.removeEventListener("visibilitychange",visibility)};
  },[]);
  const pause=(reason,on)=>clock.current?.hold(reason,on);
  function release(e){
    const d=drag.current;
    if(!d||e.pointerId!==d.id)return;
    drag.current=null;
    const el=box.current;
    pause("touch",false);
    if(e.type==="pointerup"&&Math.abs(d.dx)>el.clientWidth*.27)return finish(Math.sign(d.dx));
    el.style.transition=quiet116()?"none":"transform .22s cubic-bezier(.18,.85,.28,1), opacity .16s";
    el.style.transform="";el.style.opacity="";
  }
  function action(label,run){
    return n.jsx("button",{type:"button",className:"act116",onClick:()=>finish(0,run),children:label});
  }
  return n.jsxs("div",{ref:box,className:"notice116","data-kind":type,
    onPointerEnter:e=>{if(e.pointerType==="mouse")pause("hover",true)},
    onPointerLeave:e=>{if(e.pointerType==="mouse")pause("hover",false)},
    onFocus:()=>pause("focus",true),onBlur:e=>{if(!e.currentTarget.contains(e.relatedTarget))pause("focus",false)},
    onKeyDown:e=>{if(e.key==="Escape"){e.stopPropagation();finish()}},
    onPointerDown:e=>{
      if(!e.isPrimary||e.button!==0)return;
      const button=e.target.closest("button");
      drag.current={id:e.pointerId,x:e.clientX,dx:0,button};
      pause("touch",true);
      if(!button)e.currentTarget.style.transition="none";
      (button||e.currentTarget).setPointerCapture(e.pointerId)
    },
    onPointerMove:e=>{
      const d=drag.current;
      if(!d||d.button||d.id!==e.pointerId)return;
      d.dx=e.clientX-d.x;
      const el=e.currentTarget;
      el.style.transform="translateX("+d.dx+"px)";
      el.style.opacity=String(Math.max(.35,1-Math.abs(d.dx)/360));
    },onPointerUp:release,onPointerCancel:release,onLostPointerCapture:release,
    children:[n.jsx(Mark116,{type}),
      n.jsxs("div",{className:"copy116",role:type==="error"?"alert":"status","aria-atomic":true,children:[
        n.jsx("strong",{children:item.title}),item.detail&&n.jsx("div",{className:"hint116",children:item.detail})]}),
      item.action&&action(item.action.label,()=>item.action.run()),
      item.undo&&action(undo,()=>item.undo()),
      n.jsx("button",{type:"button",className:"close116","aria-label":hi?"सूचना हटाएँ":"Dismiss notification",
        onClick:()=>finish(),children:n.jsx("svg",{width:16,height:16,viewBox:"0 0 16 16","aria-hidden":true,
        children:n.jsx("path",{d:"M3 3l10 10M13 3 3 13",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round"})})}),
      n.jsx("i",{className:"line116","aria-hidden":true})]});
}
