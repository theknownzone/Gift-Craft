from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13103.py'))
src=(root/'build_13103.py').read_text().replace('1.3.103','1.3.104').replace('old_vc + 25','old_vc + 26').replace('82 -> 107','82 -> 108')
patch=r"""
# Restore the bounded startup frame check removed when the old carousel was retired.
sub('k.useEffect(()=>j.current?watch41(j.current):undefined,[])','k.useEffect(()=>j.current?watch41(j.current):undefined,[]);k.useEffect(speed86,[])','adaptive device budget')
sub('function speed86(){','function speed86(){const hero104=document.querySelector(".app .hero42");if(!hero104)return;','resolve hero once')
sub('''!document.querySelector('.app[data-page="home"] .hero42:not(.silk-hidden)')''', 'hero104.classList.contains("silk-hidden")||!hero104.isConnected','skip hidden frames')
# Bake independent snow textures once at build time. No JS particles or frame loop.
from PIL import ImageDraw
from io import BytesIO
from random import Random
def powder104(name,w,h,count,lo,hi,cluster=False):
    rng=Random(104+count)
    scale=5
    tile=Image.new("RGBA",(w*scale,h*scale))
    pen=ImageDraw.Draw(tile)
    groups=[(rng.uniform(5,w-5),rng.uniform(6,h-6)) for _ in range(13)]
    for i in range(count):
        x,y=rng.uniform(4,w-4),rng.uniform(4,h-4)
        if cluster and i%4:
            gx,gy=rng.choice(groups)
            x,y=gx+rng.gauss(0,6),gy+rng.gauss(0,2.5)
        r=rng.uniform(lo,hi)
        strength=rng.randrange(128,251)
        for mult,opacity in ((1.7,.13),(1.24,.34),(.83,1)):
            rx=r*mult
            ry=rx*rng.uniform(.84,1.16)
            pen.ellipse(tuple(round(a*scale) for a in (x-rx,y-ry,x+rx,y+ry)),fill=(rng.randint(225,255),246,255,int(strength*opacity)))
    buf=BytesIO()
    tile.resize((w*2,h*2),Image.Resampling.LANCZOS).save(buf,'PNG',optimize=True)
    new_files['assets/props/'+name+'104.png']=buf.getvalue()
powder104('far',359,176,68,.45,1.16)
powder104('near',427,218,31,.9,2.4)
powder104('bank',384,28,121,.45,2.2,True)
powder104('dust',384,30,126,.32,1.19,True)
flow_css+='\n'+(Path(__file__).parent/'winter104.css').read_text()+'\n'
# Navigation tuning
# Replace fixed slots in the existing decoded bank. Keep voice and other cues intact.
import wave, base64
from io import BytesIO
bank104='assets/crate-sfx-v4.wav'
with wave.open(BytesIO(z.read(bank104)),'rb') as src104:
    assert (src104.getframerate(),src104.getnchannels(),src104.getsampwidth())==(44100,1,2)
    frames104=bytearray(src104.readframes(src104.getnframes()))
for key104,start104,size104 in [('tab',28727,3300),('category',32127,2550),('save',41477,7600),('redeem',59417,12348)]:
    audio104=base64.b64decode((here/'sfx104'/(key104+'.b64')).read_bytes())
    assert len(audio104)==2*size104 and 2*(start104+size104)<=len(frames104)
    frames104[2*start104:2*(start104+size104)]=audio104
buf104=BytesIO()
with wave.open(buf104,'wb') as dst104:
    dst104.setparams((1,2,44100,0,'NONE','not compressed'))
    dst104.writeframes(frames104)
replacements[bank104]=buf104.getvalue()
sub('"tab": [28727, 6150]', '"tab":[28727,3300],"category104":[32127,2550]', 'ElevenLabs touch clips')
sub('"saved33": [41477, 17640], "used33": [59417, 17640]', '"saved33":[41477,7600],"used33":[59417,12348]', 'ElevenLabs voucher confirmations')
sub('tab:135,copy:130','tab:85,category104:90,copy:130','limit overlapping taps')
sub('lr("tab")\n more100(12)','lr("category104")\n more100(12)','distinct category feedback')
# Avoid animating full-screen gradients when changing tabs.
flow_css+='''
@media(max-width:900px){
 html:root body .app[data-page]::before,html:root body .app[data-page]::after{transition:none!important}
 html body .app #main .page--insights>:is(.pulse,.insights__grid,.insights__bottom){
  content-visibility:auto;contain-intrinsic-block-size:auto 320px
 }
}
@media(prefers-reduced-motion:no-preference){
 html:not([data-motion=reduced]) body .app .stage .dock .dock__link svg{transition:scale 95ms ease-out!important}
 html:not([data-motion=reduced]) body .app .stage .dock .dock__link:active svg{scale:.93}
}
'''
"""
marker='# Remove faint square alpha mats'
assert src.count(marker)==1
(root/'build_13104.py').write_text(src.replace(marker,patch+'\n'+marker))
