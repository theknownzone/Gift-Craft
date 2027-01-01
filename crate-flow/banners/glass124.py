def install(js,css):
    def edit(old,new):
        nonlocal js
        assert js.count(old)==1,old[:80]
        js=js.replace(old,new)
    # A single local timeout cannot lose a worker message. Keep deadlines
    # across unrelated React renders and cancel them when leaving Home.
    edit(js[js.index('function clock106(){'):js.index('function preload106(')],'''function clock106(){
 let alarm
 function stop(){clearTimeout(alarm)}
 return {stop,close:stop,start(f,delay){stop();alarm=setTimeout(f,delay)}}
}
''')
    edit('},[slides,index,period,round,root,disabled])\n k.useEffect(()=>{','''},[slides,index,period,round,root,disabled])
 const currentMove124=k.useRef(move)
 k.useLayoutEffect(()=>{currentMove124.current=move},[move])
 k.useEffect(()=>{''')
    edit('move(1,false)\n   },Math.max(pick?.manual?10000:0,slides[index]?.moment!=null?7600:0,7000))','''currentMove124.current(1,false)
   },Math.max(pick?.manual?6800:0,slides[index]?.moment!=null?7100:0,5900))''')
    edit('},[disabled,move,pick,root,slides,index])','},[disabled,pick,root,index,item?.id,item?.moment,slides.length])')
    edit('const panel=el.closest(".cached64")\n  if(panel)observer.observe','''const main124=el.closest("main")
  if(main124)observer.observe(main124,{attributes:true,attributeFilter:["class"]})
  window.addEventListener("pageshow",sync)
  const panel=el.closest(".cached64")
  if(panel)observer.observe''')
    edit('return ()=>{timer.stop();observer.disconnect();','return ()=>{window.removeEventListener("pageshow",sync);timer.stop();observer.disconnect();')
    edit('function watch41(L){','''function modal124(){
 return Array.from(document.querySelectorAll('dialog[open],[aria-modal="true"]:not(dialog)')).some(el=>!el.closest('[hidden],[inert],[aria-hidden="true"]')&&el.getClientRects().length)
}
function watch41(L){''')
    edit("!!L.closest('[inert],.main--veiled')||!!document.querySelector('[aria-modal=\"true\"]')","!!L.closest('[inert],.main--veiled')||modal124()")
    edit('mo.observe(document.body,{childList:true})','mo.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["open","aria-modal","aria-hidden","hidden"]})')
    edit('if(gesture.current||el.querySelector("input:focus,button:focus-visible")||document.querySelector("dialog[open],[aria-modal=true]"))','if(gesture.current||el.querySelector("input:focus,button:focus-visible")||modal124())')
    edit('if(!p.art||reduced91()||document.documentElement.dataset.lite86==="yes")return','if(!p.art||reduced91())return')
    edit('duration:155,easing:"cubic-bezier(.2,.7,.3,1)"','duration:245,easing:"cubic-bezier(.18,.88,.24,1)"')
    edit('const clearTint=tint106(host,image,fallback)','''const clearTint=tint106(host,image,fallback)
 const app124=host.closest(".app")
 const tone124=item?.tones?.[0]||host.style.getPropertyValue("--edgeL106")||
  (item?.weekly?.top)||(!item?"#120c29":host.style.getPropertyValue("--deep"))||"#231536"
 const accent124=item?.tones?.[1]||host.style.getPropertyValue("--edgeR106")||tone124
 host.dataset.scene124=item?.reel||"brand"
 app124.style.setProperty("--tone124",tone124)
 app124.style.setProperty("--accent124",accent124)
 app124.dataset.glass124="yes"''')
    edit('delete host.dataset.single107','''delete app124.dataset.glass124;delete host.dataset.scene124
  app124.style.removeProperty("--tone124");app124.style.removeProperty("--accent124")
  delete host.dataset.single107''')
    edit('cap83=year87&&night117(S)?','cap83=item102?.tones?.[0]|| (year87&&night117(S)?')
    edit('weekly95Cap||(express83?"#06383b":be);','weekly95Cap||(express83?"#06383b":be));')
    edit('ne.tint(feature33?"#191332":(cap83))','ne.tint(feature33?"#191332":P.style.getPropertyValue("--tone124")||cap83)')
    edit('[cap83,ze,fe,S,b,feature33]','[cap83,ze,fe,S,b,feature33,item102?.id]')
    edit('window.CrateChrome?.tint?.(cap)','window.CrateChrome?.tint?.(app.style.getPropertyValue("--tone124")||cap)')
    return js,css+style

style="""
html body .app[data-page=home][data-sky86][data-glass124=yes] .topbar{
 background:var(--tone124)!important;
 background:linear-gradient(90deg,color-mix(in srgb,var(--tone124),#090920 24%),color-mix(in srgb,var(--accent124),#0a0c19 37%))!important;
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123=party] .counter__find{
 --ink123:radial-gradient(ellipse at 77% 100%,#ffe49a33,transparent 52%),radial-gradient(ellipse at 8% 79%,#fff1,transparent 45%);
 --base110:linear-gradient(90deg,color-mix(in srgb,var(--tone124),#090920 24%),color-mix(in srgb,var(--accent124),#0a0c19 37%));
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-scene124][data-art123] .counter__find::before{
 display:block!important;content:""!important;inset:0 0 auto!important;height:calc(100% + 13px)!important;
 background:linear-gradient(115deg,#ffffff21,#fff1),linear-gradient(95deg,color-mix(in srgb,var(--tone124),transparent 52%),color-mix(in srgb,var(--accent124),transparent 55%))!important;
 z-index:0!important;pointer-events:none!important;
 -webkit-backdrop-filter:blur(8px) saturate(1.24)!important;backdrop-filter:blur(8px) saturate(1.24)!important;
 mask-image:linear-gradient(transparent calc(50% + 1px),black 70%,#000a 86%,transparent)!important;
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123] .counter__find form.home-search.wallet-glow{
 position:relative;z-index:1;background:linear-gradient(178deg,#131425de 0%,#151629ca 47%,#20233692 100%)!important;
 box-shadow:inset 0 1px #fff4,inset 0 0 0 1px #fff3,0 3px 10px #03051529!important
}
@keyframes hover124{0%,100%{translate:0 0}50%{translate:0 -5px}}
@keyframes glimmer124{0%,100%{opacity:.38}50%{opacity:1}}
@keyframes rock124{0%,100%{rotate:-5deg}50%{rotate:6deg}}
@media(prefers-reduced-motion:no-preference){
 html:not([data-motion=reduced]) .app .hero42 .showcase__go{transition:scale .22s cubic-bezier(.18,.85,.24,1.28)!important}
 html:not([data-motion=reduced]) .app .hero42 .showcase__go:active{scale:.955!important;transition-duration:.08s!important}
 html:not([data-motion=reduced]) .hero42 .gold110 .stack110{animation:hover124 3s ease-in-out infinite}
 html:not([data-motion=reduced]) .hero42 .holly110 .surprise110{animation:rock124 3s 1.56s ease-in-out infinite}
 html:not([data-motion=reduced]) .hero42 .holly110 .lights110{animation:glimmer124 1.8s ease-in-out infinite}
 html:not([data-motion=reduced]) .hero42 .globe110 .rim110{animation:spin110 3s ease-in-out alternate infinite}
 html:not([data-motion=reduced]) .hero42 .night117 .gift117{animation:hover124 3s ease-in-out infinite}
 html:root:not([data-motion=reduced]) body .app[data-page] .stage nav.dock .dock__link:active svg{scale:.9!important;transition:scale 90ms ease-out!important}
 html:root:not([data-motion=reduced]) body .app[data-page] .stage nav.dock .dock__link svg{transition:scale 215ms cubic-bezier(.18,.9,.24,1.28)!important}
}
"""
