"""Carry the active scene into the search area without moving its controls."""
def install(js,css):
    def edit(a,b):
        nonlocal js
        assert js.count(a)==1,(a,js.count(a))
        js=js.replace(a,b)
    # 122 used developer notes with backticks, filtered by highlights109.
    edit('if(v==="1.3.82")','''if(v==="1.3.122")return hi?["ज़ोमैटो की तस्वीर से ऐप का आकार घटा","सर्च बार का धुंधलापन कम हुआ","बैनर पर ब्रांड के नाम के लिए ज़्यादा जगह"]:["Smaller download for the same Zomato artwork","Less blur around search","More space for brand names on banners"]
 if(v==="1.3.82")''')
    edit('const clearTint=tint106(host,image,fallback)',r'''const clearTint=tint106(host,image,fallback)
 // Only reuse scenery, never a product cutout, amount, or logo.
 const scene=image.match(/url\(["']?((?:https?:\/\/[^/]+)?\/(?:studio94|moments|props|banners|passes107)\/[\w/-]+\.(?:webp|jpg))["']?\)/)?.[1]
 const photo=scene&&/(?:-room|rail|alps|comic|\/moments\/\d+)\.(?:webp|jpg)$/.test(scene)
 host.dataset.art123=art.matches(".comic107")?"comic":photo?(item?.studio?.key==="zepto"||item?.moment===5?"neon":"photo"):
  art.matches(".night117,.globe110")?"sky":art.matches(".gold110,.holly110")?"party":"ribbon"
 if(host.dataset.art123==="photo")host.style.setProperty("--scene123",'url("'+scene+'")')
''')
    edit('delete host.dataset.single107','delete host.dataset.single107;delete host.dataset.art123;host.style.removeProperty("--scene123")')
    # Preserve motion preference independently from the automatic low-power budget.
    edit('const anim=step&&!reduced91()&&document.documentElement.dataset.lite86!=="yes"&&stage.animate?.(', 'const anim=step&&!reduced91()&&stage.animate?.(')
    edit('if(reduced91()||!stage.animate||document.documentElement.dataset.lite86==="yes")return []','if(reduced91()||!stage.animate)return []')
    # The small prefetched canvas is already warm. Continue beyond the old
    # 7s hold on long manual visits, without restarting the entrance.
    edit('if(prev)sec=Math.min(7,sec+Math.min(110,now-prev)/(info.key==="feast"?820:sec<3.5?315:1000));','if(prev)sec=Math.min(7,sec+Math.min(110,now-prev)/(info.key==="feast"?950:sec<3.5?450:stage.dataset.quick118==="yes"?1750:1200));')
    # Keep one pair of moving elements per reel even on lite. No particle loops.
    for selector in ['.globe110 .rim110','.globe110 .arc111','.holly110 .box110','.holly110 .surprise110>.lid110','.holly110 .deal110 .merchant110','.holly110 .deal110 .amount110','.gold110 .face110','.gold110 .amount110','.mist111','.pass107 .metal107']:
        old='html:not([data-motion=reduced]):not([data-lite86=yes]) '+selector+'{'
        if old not in css:old='html:not([data-lite86=yes]):not([data-motion=reduced]) '+selector+'{'
        assert old in css,selector
        css=css.replace(old,'html:not([data-motion=reduced]) '+selector+'{')
    for selector in ['.gift117 .lid117','.gift117 .ticket117','.gold117 span']:
        css=css.replace('html:not([data-motion=reduced],[data-lite86=yes]) '+selector,'html:not([data-motion=reduced]) '+selector)
    return js,css+style

style="""
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123] .counter__find{
 --ribbon123:repeating-radial-gradient(ellipse 85% 145% at 30% 151%,transparent 0 13px,#fff2 14px,transparent 15px 24px);
 --ink123:var(--ribbon123);
 background:linear-gradient(#090b1c55,transparent),var(--ink123),var(--base110)!important;
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123] .counter__find::before{
 background:var(--ink123),var(--base110)!important;
 mask-image:linear-gradient(transparent var(--center110),#0009 calc(100% - 18px),transparent)!important;
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123=photo] .counter__find{
 --ink123:radial-gradient(ellipse at top left,#ffffff18,transparent 74%);
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123=photo] .counter__find::after{
 content:""!important;display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;
 transform:scaleY(-1)!important;z-index:-1!important;pointer-events:none!important;filter:none!important;
 background:var(--scene123) center top/100% 365% no-repeat!important;
 mask-image:linear-gradient(#000 0%,#0007 48%,#0002 100%);opacity:1!important;
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123=photo] .counter__find::before{display:none!important}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123=neon] .counter__find{
 --base110:linear-gradient(105deg,#220c38,#190921 52%,#661459);
 --ink123:radial-gradient(ellipse at 94% 84%,#fa27b84f,transparent 42%),radial-gradient(circle at 31% 11%,#ffe7ff90 1px,transparent 1.4px) 0 0/49px 34px,linear-gradient(116deg,transparent 64%,#ff7df72e 65%,transparent 66%);
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123=comic] .counter__find{
 --ink123:radial-gradient(circle,#13052344 1px,transparent 1.3px) 0 0/5px 5px,repeating-conic-gradient(from 6deg at 50% 245%,#fff1 0deg 9deg,transparent 9deg 18deg);
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123=sky] .counter__find{
 --ink123:radial-gradient(circle at 14% 23%,#fff9 .7px,transparent 1.3px) 0 0/57px 39px,radial-gradient(circle at 76% 10%,#ffe392bb .8px,transparent 1.6px) 0 0/93px 67px,radial-gradient(ellipse at 85% 0%,#9271ff52,transparent 65%);
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-art123=party] .counter__find{
 --ink123:repeating-conic-gradient(from 10deg at 75% 230%,#ffce6550 0deg 1deg,transparent 1deg 7deg),radial-gradient(ellipse at 75% 100%,#fc973746,transparent 67%);
}
html body .app[data-page=home][data-sky86] #main header.hero42.showcase[data-slide][data-night117=main][data-art123] .counter__find{
 --base110:linear-gradient(#22133e,#120c29);background:var(--ink123),var(--base110)!important;
}
html[data-lite86=yes] .night117 .sparks117 svg:first-child{width:14%;left:0;top:0}
html[data-lite86=yes] .hero42 .side117 svg{opacity:.28}
@media(prefers-reduced-motion:no-preference){
 html[data-lite86=yes]:not([data-motion=reduced]) .hero42 .globe110 .gleam110{animation:sweep110 3s ease-in-out 2}
 html[data-lite86=yes]:not([data-motion=reduced]) .hero42 .night117 .star117:first-of-type{animation:shine117 1.6s ease-in-out 4}
}
"""
