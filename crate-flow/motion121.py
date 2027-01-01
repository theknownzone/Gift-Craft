def fix(js):
    def edit(a,b):
        nonlocal js
        assert js.count(a)==1,(a[:65],js.count(a))
        js=js.replace(a,b)
    # Refresh the idle Shelf if cards arrive after its empty first render.
    edit('const body=active?children:last.current||(warm&&warm64?children:null)',
         'const body=active||warm&&warm64&&!visited86.current&&children?.props?.className==="page page--shelf"?children:last.current||(warm&&warm64?children:null)')
    # Prepare a single forward frame. Match by immutable slide, physical size and motion.
    begin=js.index(' const canvas=make(w,w*2/3),surface=')
    end=js.index(' delete host.nextElementSibling.dataset.failed;host.dataset.ready',begin)
    mount=js[begin:js.index(' host.append(surface);',begin)].replace('paint=mod.mount','const paint=mod.mount')
    edit(js[begin:end],''' const first=lite?6.4:info.key==="feast"?.52:limited||stage.dataset.quick118==="yes"?3.85:1.45;
 const cached=frames121.get(info)
 frames121.delete(info)
 const scene=cached&&cached.w===w&&cached.first===first?cached:render121(info,w,first,mod,images,make)
 paint=scene.paint;sec=first;host.append(scene.surface);
''')
    edit('function Studio94({info}){','''const frames121=new WeakMap()
function render121(info,w,first,mod,images,make){
'''+mount+'''
 paint(first)
 return {surface,paint,w,first}
}
function Studio94({info}){''')
    edit('function preload106(slide,root){','function preload106(slide,root,forward=false){')
    edit('const ahead=preload106(slides[(index+1)%slides.length],root)','const ahead=preload106(slides[(index+1)%slides.length],root,true)')
    edit('let image\n const id=setTimeout(()=>{\n  if(document.hidden||!root.current','let image,closed=false,idle\n const id=setTimeout(()=>{\n  if(document.hidden||!root.current')
    edit('if(key){assets110(key).catch(()=>{});return}', '''if(key){
   const info=slide.studio
   assets110(key).then(({mod,images})=>{
    if(closed||!forward||key==="rail"||!window.requestIdleCallback||navigator.deviceMemory<=2)return
    idle=requestIdleCallback(()=>{
     if(closed||document.hidden||reduced91()||document.documentElement.dataset.lite86==="yes"||
        !root.current||root.current.closest("[inert],.offstage,.silk-hidden,.main--veiled")||
        root.current.querySelector("[data-drag107]")||navigator.scheduling?.isInputPending?.())return
     const stage=root.current.querySelector(".showcase__stage")
     if(!stage?.clientWidth)return
     const w=Math.min(1080,Math.max(540,Math.ceil(stage.clientWidth*devicePixelRatio/3)*3))
     const make=(width,height)=>Object.assign(document.createElement("canvas"),{width,height})
     try{frames121.set(info,render121(info,w,key==="feast"?.52:3.85,mod,images,make))}catch{}
    })
   }).catch(()=>{})
   return
  }''')
    edit('},180)\n return ()=>{clearTimeout(id);image=null}', '''},forward?110:280)
 return ()=>{closed=true;clearTimeout(id);image=null
  if(idle!=null)cancelIdleCallback(idle)
  if(forward&&slide.studio)frames121.delete(slide.studio)
 }''')
    # React may clean up the previous passive effect before the loader's microtask.
    edit('const {mod,images}=await assets110(info.key)','const ready121=frames121.get(info);const {mod,images}=await assets110(info.key)')
    edit('const cached=frames121.get(info)','const cached=ready121')
    edit('let image=getComputedStyle(art).backgroundImage','let image=item?.studio||item?.moment!=null||!item?"none":getComputedStyle(art).backgroundImage')
    edit('delay:65+i*72','delay:step?i*28:65+i*72')
    edit('if(document.documentElement.classList.contains("nav69")){prev=0;af=requestAnimationFrame(tick);return}', 'if(document.documentElement.classList.contains("nav69")||host.hasAttribute("data-drag107")||stage.firstElementChild?.hasAttribute("data-drag107")){prev=0;af=requestAnimationFrame(tick);return}')
    # Under rapid entry keep the new digit spring, suppress repeated shifts of every glyph.
    edit('prev.current={positions,raw};','const now121=performance.now(),fast121=last&&now121-last.at<115;prev.current={positions,raw,at:now121};')
    edit('if(old!==undefined && Math.abs(dx)<.5)continue;', 'if(old!==undefined && Math.abs(dx)<.5&&!fast121)continue;')
    edit('const frames=old===undefined?', 'if(fast121&&old!==undefined)continue;const frames=old===undefined?')
    edit('duration:old===undefined?225:185','duration:fast121?110:old===undefined?195:165')
    return js
