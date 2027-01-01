def install(js,css):
    def edit(old,new):
        nonlocal js
        assert js.count(old)==1,old
        js=js.replace(old,new)
    edit('function B4(l){',audio+'\nfunction B4(l){')
    edit('m.connect(r.destination)','m.connect(effects125(r))')
    edit('source.connect(ctx.destination)','source.connect(effects125(ctx))')
    # Avoid two independent backgrounds and a blur rectangle under the search field.
    edit('host.dataset.scene124=item?.reel||"brand"', '''host.dataset.scene124=item?.reel||"brand"
 host.dataset.surface125=art.matches(".campaign42")?"wallet":art.matches(".night117")?"night":"brand"''')
    edit('delete host.dataset.scene124','delete host.dataset.scene124;delete host.dataset.surface125')
    return js,css+style

audio="""
// Combine the effect sprite and separate swipe PCM before limiting.
// Linear gain below the knee. The soft ceiling also catches simultaneous cues.
const buses125=new WeakMap()
function effects125(ctx){
 const cached=buses125.get(ctx)
 if(cached)return cached
 const input=ctx.createGain(),shape=ctx.createWaveShaper()
 input.gain.value=.125
 const curve=new Float32Array(16385)
 for(let i=0;i<curve.length;i++){
  const x=(i-8192)/1024,level=Math.abs(x)*1.55
  curve[i]=Math.sign(x)*(level<.68?level:.68+.25*Math.tanh((level-.68)/.25))
 }
 shape.curve=curve
 input.connect(shape)
 shape.connect(ctx.destination)
 buses125.set(ctx,input)
 return input
}
"""

style="""
html body .app[data-page=home][data-glass124=yes][data-sky86] .topbar{
 background:color-mix(in srgb,var(--tone124) 74%,#05091b)!important;
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-surface125]{
 --cap125:color-mix(in srgb,var(--tone124) 74%,#05091b);
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-surface125=wallet]{
 background:radial-gradient(ellipse 84% 80% at 50% 68%,color-mix(in srgb,var(--mid) 39%,#204fff),transparent 100%),linear-gradient(var(--cap125),var(--deep))!important;
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-surface125=wallet] .showcase__stage{
 background:transparent!important
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123][data-surface125] .counter__find{
 background:linear-gradient(var(--cap125),transparent 85%)!important;
 isolation:auto!important;backdrop-filter:none!important;box-shadow:none!important;
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-scene124][data-art123][data-surface125] .counter__find::before{
 content:none!important;display:none!important;backdrop-filter:none!important;filter:none!important;
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123][data-surface125] .counter__find::after{
 content:none!important;display:none!important
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123][data-surface125] .counter__find form.home-search.wallet-glow{
 border-radius:999px!important;overflow:hidden!important;isolation:isolate!important;
 background:linear-gradient(145deg,#ffffff12,#ffffff06),linear-gradient(175deg,#10152ab8,#0c132676)!important;
 border:1px solid #ffffff45!important;box-shadow:inset 0 1px #ffffff10!important;
 -webkit-backdrop-filter:blur(10px) saturate(1.22)!important;backdrop-filter:blur(10px) saturate(1.22)!important;
}
html body .app #main header.hero42[data-surface125] form.home-search.wallet-glow :is(.wg-mask,.wg-frame,.wg-pink,.wg-layer,.wg-grid,.snow103){display:none!important}
html body .app #main header.hero42[data-surface125] form.home-search.wallet-glow .wg-filter{
 background:transparent!important;box-shadow:none!important;filter:none!important;border:0!important;
 width:44px!important;height:44px!important;right:6px!important;
}
html body .app #main header.hero42[data-surface125] form.home-search.wallet-glow .wg-filter path{stroke:#f8faff!important}
html body .app #main header.hero42[data-surface125] form.home-search.wallet-glow .wg-filter:active{background:#ffffff20!important}
html body .app #main header.hero42[data-surface125] form.home-search.wallet-glow:focus-within{outline:2px solid #d5e6ffad!important;outline-offset:2px}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123=photo][data-surface125=brand] .counter__find::after{
 content:""!important;display:block!important;position:absolute!important;inset:0!important;z-index:-1!important;
 transform:scaleY(-1)!important;pointer-events:none!important;background:var(--scene123) center top/100% 430% no-repeat!important;
 mask-image:linear-gradient(black,#0006 43%,transparent 95%)!important;
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123=photo][data-surface125] .counter__find{
 isolation:isolate!important;background:var(--cap125)!important;
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123=comic][data-surface125] .counter__find{
 background:linear-gradient(var(--cap125),transparent),var(--ink123),var(--tone124)!important;
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123]:not([data-art123=photo])[data-surface125=brand] .showcase__stage[data-index102]{
 mask-image:linear-gradient(transparent,black min(10px,4%))!important;
}
@media(max-width:355px){html body .app #main header.hero42[data-surface125] form.home-search.wallet-glow input#home-search{font-size:14px!important}}
"""
