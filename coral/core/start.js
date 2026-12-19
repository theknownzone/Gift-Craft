
function CoreStart({onDone,reducedMotion}){
 const ref=k.useRef(null), done=k.useRef(false), action=k.useRef(onDone)
 action.current=onDone
 const finish=()=>{if(!done.current){done.current=true;action.current()}}
 k.useLayoutEffect(()=>{
  if(reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
  const dlg=ref.current
  if(dlg.showModal)dlg.showModal();else dlg.setAttribute("open","")
  const timer=setTimeout(finish,1150)
  return ()=>{clearTimeout(timer);dlg.close?.()}
 },[])
 return n.jsxs('dialog',{className:"ccLaunch",ref,onCancel:finish,"aria-label":"Card Crate",children:[
 n.jsxs('div',{children:[n.jsx(Sd,{size:94}),n.jsx('strong',{children:'Card Crate'})]}),
 n.jsx('button',{type:'button',onClick:finish,children:document.documentElement.lang==='hi'?'आगे बढ़ें':'Skip'})]})
}
