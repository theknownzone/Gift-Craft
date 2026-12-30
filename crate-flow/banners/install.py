# Install into the packaged Home component, before packaging assets.
folder106=here/'banners'
sub('slot48=classic102?b:4','slot48=item102?b:4','isolate seasonal styling')
sub('weekly95=slot48===plan43.weekly&&!feature33&&!d','weekly95=!!item102?.weekly&&!feature33&&!d','weekly only on its own slide')
sub('weekly95?pickWeekly95(l,S):null,[weekly95,l,S]', 'weekly95?item102.weekly:null,[weekly95,item102]', 'no duplicate merchant on weekly panel')
sub('"data-index102":deck102.index','"data-index102":deck102.index,"data-art106":deck102.item!==undefined?"yes":undefined,"data-moment106":item102?.moment','stable artboard')
sub('tab:.44,copy:.67','tab:.5,category104:.56,copy:.67','balance manual navigation sounds')
for part106 in ('manager.js','motion.js','studio.js','scenes.js','carousel.js'):
    js+='\n'+(folder106/part106).read_text()+'\n'
flow_css+='\n'+(folder106/'home.css').read_text()+'\n'
new_files['assets/banners/clock.js']=(folder106/'clock.js').read_bytes()
# Sample the art once at build time, away from text and voucher amounts.
import json
from io import BytesIO
def tones106(raw):
    with Image.open(BytesIO(raw)) as pic:
        tiny=pic.convert('RGB').resize((4,4),Image.Resampling.BOX)
        # Sample only the top of the artwork, once at build time.
        band=pic.convert("RGB").crop((0,0,pic.width,max(1,pic.height//9))).resize((9,1),Image.Resampling.BOX)
        wash="linear-gradient(90deg,"+",".join("#%02x%02x%02x"%band.getpixel((x,0)) for x in range(9))+")"
        return ['#%02x%02x%02x'%tiny.getpixel(pt) for pt in [(0,0),(3,0),(2,2)]]+[wash]
palette106={}
for folder in ('studio94','moments'):
    for pic106 in (here/folder).iterdir():
        if pic106.name.endswith('-room.webp') or (folder=='moments' and pic106.suffix in ('.webp','.jpg')):
            palette106[pic106.name]=tones106(pic106.read_bytes())
for key106 in ('roof58','bolt61','fresh61','express83','express53','year87','studio0','studio1','studio2','studio3','studio4','studio5','studio6'):
    file106='assets/props/'+key106+'.webp'
    data106=new_files.get(file106) or replacements.get(file106)
    if not data106 and file106 in z.NameToInfo:
        data106=z.read(file106)
    if data106:
        palette106[key106+'.webp']=tones106(data106)
js+='\nconst palette106='+json.dumps(palette106)+';\n'
import base64
new_files['assets/banners/alps.webp']=base64.b64decode((folder106/'alps.b64').read_bytes())
js+='\npalette106["alps.webp"]='+json.dumps(tones106(new_files['assets/banners/alps.webp']))+';\n'
js+='const pcm107="'+''.join((folder106/'swipe.b64').read_text().split())+'";\n'
js+=(folder106/'pass.js').read_text()+'\n'
flow_css+='\n'+(folder106/'pass.css').read_text()+'\n'
anchor107='if(brand&&train52(card))return express52(card,hi,film)'
sub(anchor107,anchor107+'\n if(brand&&!film){const pack=merchantScene(card);if(pack)return pass107(pack,card.brand,item.title,hi,card)}','layered merchant passes')
new_files['assets/banners/comic.webp']=base64.b64decode((folder106/'comic.b64').read_bytes())
js+='\npalette106["comic.webp"]='+json.dumps(tones106(new_files['assets/banners/comic.webp']))+';\n'
