from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_1398.py'))
source=(root/'build_1398.py').read_text().replace('1.3.98','1.3.99').replace('old_vc + 20','old_vc + 21').replace('82 -> 102','82 -> 103')
marker='# Remove faint square alpha mats'
patch99=r"""
here=Path(__file__).parent
assert 'function expiryLabel(days,hi)' in js
sub("S=Math.floor(Date.UTC(p.getFullYear(),p.getMonth(),p.getDate())/86400000),plan43=", "S=Math.floor((p.getTime()+19800000)/86400000),plan43=", "IST banner calendar")
sub('const positions=new Map(order.map','const daily=list.length+5;order.splice(due?2:1,0,daily);const positions=new Map(order.map','daily carousel slide')
sub('positions,next,gala,weekly}', 'positions,next,gala,weekly,daily}', 'expose daily')
sub('year87=slot48===plan43.gala', 'daily93=slot48===plan43.daily&&!feature33&&!d,scene93=k.useMemo(()=>pick93(l,S,[]),[l,S]),year87=slot48===plan43.gala','local daily selection')
sub('I=weekly95&&wkInfo95.card?', 'I=daily93?(scene93.card?{...ae[0],cta:r?"वाउचर देखें":"View voucher",action:()=>v(scene93.card.id)}:ae[0]):weekly95&&wkInfo95.card?', 'daily action')
sub('children:[weekly95?n.jsx(Weekly95,','children:[z&&!feature33&&!r&&!d?n.jsx(StudioSlot94,{card:z,day:S}):null,daily93?n.jsx(Daily93,{scene:scene93,hi:r,count:l.length}):weekly95?n.jsx(Weekly95,','voucher and daily art')
sub('"data-weekly95":weekly95?', '"data-daily93":daily93?"yes":undefined,"data-weekly95":weekly95?', 'daily header')
sub('P===plan43.weekly?', 'P===plan43.daily?(r?scene93.hi:scene93.title):P===plan43.weekly?', 'daily label')
sub('upcoming48===plan43.weekly?', 'upcoming48===plan43.daily?["day93-"+scene93.i]:upcoming48===plan43.weekly?', 'daily prefetch')
sub('cap83=weekly95Cap', 'cap83=daily93?["#412919","#10192e","#32161a","#350d16","#102939","#270f37","#472619","#0c1944"][scene93.i]:weekly95Cap','daily palette')
sub('"aria-label":z?I.cta','"aria-label":daily93&&scene93.card?I.cta+" · "+scene93.card.brand:weekly95&&wkInfo95.card?I.cta+" · "+wkInfo95.card.brand:z?I.cta','match voucher')
js+='\n;'+(here/'banners99.js').read_text()+'\n'
flow_css+='\n'+(here/'banners99.css').read_text()+'\n'
assets=list((here/'studio94').glob('*'))
assert len(assets)==34
for asset in assets:
    new_files['assets/studio94/'+asset.name]=asset.read_bytes()
for idx in range(8):
    new_files[f'assets/props/day93-{idx}.webp']=(here/'daily94'/f'{idx}.webp').read_bytes()
"""
assert source.count(marker)==1
(root/'build_1399.py').write_text(source.replace(marker,patch99+'\n'+marker))
