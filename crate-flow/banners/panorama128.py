from pathlib import Path

def install(js,css,files):
    def edit(old,new):
        nonlocal js
        assert js.count(old)==1,old
        js=js.replace(old,new)
    edit('w,key==="feast"?.91:3.85,mod','w,key==="sunrise"?.04:key==="feast"?.91:3.85,mod')
    edit('lite?6.4:info.key==="feast"?.91:3.85','lite?6.4:info.key==="sunrise"?.04:info.key==="feast"?.91:3.85')
    edit('info.key==="feast"?950:sec<3.5','info.key==="sunrise"?1000:info.key==="feast"?950:sec<3.5')
    edit('P.style.getPropertyValue("--tone124")||cap83','P.style.getPropertyValue("--night128")||cap83')
    edit('app124.dataset.fit127=host.dataset.art123','''app124.dataset.fit127=host.dataset.art123
 const top128=/^#[0-9a-f]{6}$/i.test(tone124)?tone124:"#222242"
 const night128="#"+top128.slice(1).match(/../g).map((v,i)=>Math.round(parseInt(v,16)*.27+[5,7,14][i]).toString(16).padStart(2,"0")).join("")
 app124.style.setProperty("--night128",night128)
 const set128=art.querySelector(".set61")
 const photo128=set128?getComputedStyle(set128).backgroundImage:
   art.matches(".train79")?'url("/moments/rail.jpg")':photo?'url("'+scene+'")':"none"
 const mode128=art.matches(".comic107.alloy107")?"blue":art.matches(".comic107.rose107")?"pink":
   photo128!=="none"?"photo":item?.reel||"tone"
 app124.dataset.plane128=mode128
 app124.style.setProperty("--photo128",photo128)
 if(set128&&art.matches(".fresh61"))host.dataset.fresh128="yes"
 ''')
    edit('delete app124.dataset.fit127','''delete app124.dataset.plane128;delete host.dataset.fresh128
  app124.style.removeProperty("--night128");app124.style.removeProperty("--photo128")
  delete app124.dataset.fit127''')
    # Keep the price actionable while the leaf clears the top of the scene.
    key='assets/studio94/sunrise.js'
    src=files[key].decode()
    for a,b in [('const btn=E(2.85,3.4);','const btn=1;'),('const tag=p(2.37,2.99),grow=ease(tag);','const tag=1,grow=1;'),
                ('let q=ease(clamp((clock-2.37)/.52));','let q=1;'),
                ('const pull=S(1.02,1.81);','const pull=S(.98,1.75);'),
                ('const b=E(1,1.52);','const b=E(.95,1.32);'),
                ('const f=E(1.42,2.08);','const f=E(1.1,1.64);'),
                ('1.77+i*.087,2.34+i*.087','1.27+i*.075,1.8+i*.075'),
                ('568,573','821,546'),('558+10*h,318+255*h*h','558+263*h,318+228*h*h')]:
        assert a in src,a
        src=src.replace(a,b)
    files[key]=src.encode()
    return js,css+'\n'+Path(__file__).with_suffix('.css').read_text()
