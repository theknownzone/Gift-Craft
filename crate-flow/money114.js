// The transparent input remains the only form control. Hand selection and
// editing inside a number back to the native text renderer.
function Money114(props) {
  const host=k.useRef(null), input=k.useRef(null), prev=k.useRef(null);
  const [editing,setEditing]=k.useState(false);
  const raw=String(props.value??""), full=props.id==="bill-amount"||props.id==="value";
  const show=(full||!!raw) && !editing && raw.length<=16 && /^\d*\.?\d{0,2}$/.test(raw);
  const currency=ai, symbol=k.useMemo(()=>tr(),[currency]);
  const [whole,frac]=raw.split(".");
  const chars=[];
  function part(key,text,kind="digit") {
    chars.push(n.jsx("i",{"data-part":key,className:"money114-"+kind,children:text},key));
  }
  if(show){
    part("coin",symbol,"coin");
    if(!whole)part("zero","0",raw?"digit":"zero");
    for(let i=0;i<whole.length;i++){
      const left=whole.length-i;
      if(i && (currency==="INR"?left>=3 && left%2===1:left%3===0))part("comma"+i,",","comma");
      part("d"+i+whole[i],whole[i]);
    }
    if(frac!==undefined){
      part("point",".","frac");
      for(let i=0;i<frac.length;i++)part("f"+i+frac[i],frac[i],"frac");
    }
    part("caret","","caret");
    if(full)part("unit",currency,"unit");
  }
  k.useLayoutEffect(()=>{
    const el=host.current, row=el.lastElementChild;
    if(!show){prev.current=null;return}
    const fit=()=>{
      const scale=Math.min(1,(el.clientWidth-12)/Math.max(1,row.offsetWidth));
      el.classList.toggle("money114-over",scale<.65);
      row.style.transform="translate(-50%,-50%) scale("+Math.max(.65,scale)+")";
      return scale;
    };
    const scale=fit(), last=prev.current, positions=new Map();
    const root=document.documentElement.dataset;
    const animate=last && last.raw!==raw && input.current===document.activeElement &&
      root.motion!=="reduced" && root.lite86!=="yes" && row.animate &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches && scale>=.65;
    const half=row.offsetWidth/2;
    for(const item of row.children){
      positions.set(item.dataset.part,(item.offsetLeft+item.offsetWidth/2-half)*scale);
    }
    prev.current={positions,raw};
    if(animate){
      for(const item of row.children){
        const key=item.dataset.part, old=last.positions.get(key);
        const dx=(old-positions.get(key))/scale;
        if(old!==undefined && Math.abs(dx)<.5)continue;
        for(const a of item.getAnimations())if(!a.animationName)a.cancel();
        const frames=old===undefined?
          [{transform:"translateY(.38em) scale(.76)",opacity:0},{transform:"translateY(-.035em) scale(1.035)",opacity:1,offset:.73},{transform:"none"}]:
          [{transform:"translateX("+dx+"px)"},{transform:"translateX("+(-dx*.035)+"px)",offset:.76},{transform:"none"}];
        item.animate(frames,{duration:old===undefined?225:185,easing:"cubic-bezier(.2,.72,.28,1)"});
      }
    }
    if(window.ResizeObserver){
      const observer=new ResizeObserver(fit);
      observer.observe(el);observer.observe(row);
      return ()=>observer.disconnect();
    }
  },[raw,show,currency]);
  function selection(e){
    const a=e.currentTarget;
    setEditing(a.selectionStart!==a.value.length||a.selectionEnd!==a.value.length);
  }
  return n.jsxs("span",{ref:host,className:"money114"+(full?" money114-full":"")+(show?" money114-show":""),
    children:[n.jsx("input",{...props,ref:input,
      onFocus:e=>{if(!editing && show)e.target.setSelectionRange(raw.length,raw.length)},
      onPointerDown:e=>{if(document.activeElement===e.currentTarget)setEditing(true)},
      onSelect:selection,onBlur:()=>setEditing(false),
      onChange:e=>{props.onChange(e);selection(e)}
    }),show&&n.jsx("b",{className:"money114-row","aria-hidden":"true",children:chars})]});
}
