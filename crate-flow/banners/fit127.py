from pathlib import Path

def install(js, css):
    def edit(a,b):
        nonlocal js
        assert js.count(a)==1,a
        js=js.replace(a,b)
    edit('if(host.dataset.art123==="photo")host.style.setProperty("--scene123",\'url("\'+scene+\'")\')','''
 // Both parts of the header use the same coordinates and palette.
 const edge127=host.style.getPropertyValue("--horizon110")||
   "linear-gradient(105deg,"+tone124+","+accent124+")"
 const image127=photo&&host.dataset.art123!=="neon"&&!scene.endsWith("/rail.jpg")&&!art.matches(".comic107")?'url("'+scene+'")':"none"
 app124.style.setProperty("--art127",image127)
 app124.style.setProperty("--edge127",edge127)
 app124.dataset.fit127=host.dataset.art123
 ''')
    edit('delete app124.dataset.glass124;', '''delete app124.dataset.fit127
  app124.style.removeProperty("--edge127")
  app124.style.removeProperty("--art127")
  delete app124.dataset.glass124;''')
    # Start with steam already rising. Match the warmed frame and first live frame.
    edit('key==="feast"?.52:3.85','key==="feast"?.91:3.85')
    edit('info.key==="feast"?.52:limited||stage.dataset.quick118==="yes"?3.85:1.45','info.key==="feast"?.91:3.85')
    edit('},forward?110:280)','},forward?40:230)')
    edit('delay:step?i*28:65+i*72','delay:i*15')
    edit('delay:540+55*i','delay:32*i')
    edit('opacity:.9,translate:(step*4)+"%"','opacity:.96,translate:(step*5)+"px"')
    edit('duration:245,easing:"cubic-bezier(.18,.88,.24,1)"','duration:198,easing:"cubic-bezier(.18,.88,.24,1)"')
    return js,css+'\n'+Path(__file__).with_suffix('.css').read_text()

def scenes(files,patched):
    # Let steam use real time. Keep ticket text, expiry and button visible from frame one.
    for name in ['studio94/rail.js','moments/index.js']:
        key='assets/'+name
        src=files[key].decode()
        anchor='const p=ease(.78,1.76),bounce='
        assert src.count(anchor)==1
        src=src.replace(anchor,'t=Math.min(7,5.42+.23*t);\n '+anchor)
        if name.startswith('moments'):
            timer='let elapsed=!movie.zepto120&&root.closest("[data-quick118=yes]")?3800:0'
            assert src.count(timer)==1
            src=src.replace(timer,'let elapsed=0')
            for clock in ('1.57,.61','1.79,.47','2.09,.35'):
                old='(zepto120?1:P('+clock+'))'
                assert src.count(old)==1
                src=src.replace(old,'1')
            src=src.replace('if(zepto120)t=Math.min(7,.18+1.8*t);','t=Math.min(7,.26+t);')
        files[key]=src.encode()
        (patched/name).parent.mkdir(parents=True,exist_ok=True)
        (patched/name).write_bytes(files[key])
