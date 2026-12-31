def fix(js):
    def edit(old,new):
        nonlocal js
        assert js.count(old)==1,old
        js=js.replace(old,new)
    # The art and seasonal SVG used to have identical sibling keys. A later
    # reconciliation could leave an orphaned Studio canvas running indefinitely.
    edit('children:[item102&&!classic102?n.jsx(Slide102,','children:[n.jsx(k.Fragment,{children:item102&&!classic102?n.jsx(Slide102,')
    edit('z,S,festive33),n.jsxs("button",{className:"showcase__go"', 'z,S,festive33)},"scene:"+String(item102?.id??"season")),n.jsxs("button",{className:"showcase__go"')
    edit('n.jsx(Sparks117,{brand:item102.card.brand},item102.id)','n.jsx(Sparks117,{brand:item102.card.brand},"spark:"+item102.id)')
    # Start with the relevant scene, not an old cover. Only run loaders while visible.
    edit('const w=Math.min(limited?1080:1920, Math.max(720,','const w=Math.min(limited?720:1080, Math.max(540,')
    edit('sec=lite?6.4:info.key==="feast"?0:0.5;paint(sec);','sec=lite?6.4:limited||stage.dataset.quick118==="yes"?3.85:1.45;paint(sec);')
    edit('Math.min(110,now-prev)/(sec<2.8?690:965)','Math.min(110,now-prev)/(sec<3.5?315:1000)')
    edit('if(prev&&now-prev<(slow>5?47:30))','if(prev&&now-prev<(limited||slow>5?47:30))')
    edit('const visible=()=>!ended&&view&&!document.hidden&&!root.hasAttribute("inert")&&!hero.classList.contains("silk-hidden");','const visible=()=>!ended&&view&&!document.hidden&&!root.hasAttribute("inert")&&!hero.matches(".offstage,.silk-hidden");')
    edit('if(ended)return\n // Draw at physical','if(ended)return\n if(!visible()){pending=false;return}\n // Draw at physical')
    edit('translate:(step*9)+"%"','translate:(step*4)+"%"')
    edit('duration:195,easing:"cubic-bezier(.2,.7,.3,1)"','duration:155,easing:"cubic-bezier(.2,.7,.3,1)"')
    edit('const ahead=preload106(slides[(index+1)%slides.length])','const ahead=preload106(slides[(index+1)%slides.length],root)')
    edit('preload106(slides[(index+slides.length-1)%slides.length])','preload106(slides[(index+slides.length-1)%slides.length],root)')
    edit('function preload106(slide){','function preload106(slide,root){')
    edit('if(document.hidden)return\n  const key=slide.studio','if(document.hidden||!root.current||root.current.closest("[inert],.offstage,.silk-hidden,.main--veiled"))return\n  const key=slide.studio')
    edit('const events={\n  onPointerDown:e=>{\n   if(!e.isPrimary||e.button!==0||turn.current)return','const events={\n  "data-quick118":pick?.manual?"yes":"no",\n  onPointerDown:e=>{\n   if(!e.isPrimary||e.button!==0||turn.current)return')


    return js

style="""
html body .app .cached64[inert] .hero42 *,
html body .app .hero42:is(.silk-hidden,.offstage) *{animation-play-state:paused!important}
html body .app .hero42 .side117 svg{animation-iteration-count:1!important;animation-fill-mode:forwards!important}
html body .app .hero42 .side117 svg:nth-child(3){animation-delay:-.5s}
html body .app .cached64[inert]:not(.prepare86){display:none!important}
"""

def moments(data):
    old=b'let elapsed=0,last=0,raf=0,visible=true;'
    assert data.count(old)==1 and data.count(b'paint(0);resume();')==1
    return data.replace(old,b'let elapsed=root.closest("[data-quick118=yes]")?3800:0,last=0,raf=0,visible=true;').replace(b'paint(0);resume();',b'paint(elapsed/1000);resume();')
