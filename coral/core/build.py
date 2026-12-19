import zipfile,copy,struct
from pathlib import Path
def utf(s):return (s+'\0').encode('utf-16le')
def once(d,a,b):
 assert d.count(a)==1,a
 return d.replace(a,b)
with zipfile.ZipFile('../base.apk') as z,zipfile.ZipFile('base.apk','w') as out:
 for entry in z.infolist():
  e=copy.copy(entry);f=e.filename;d=z.read(entry)
  if f in ('AndroidManifest.xml','resources.arsc'):
   for ext in (['','.updates'] if f.endswith('xml') else ['']):
    d=once(d,utf('app.mlai.cardcrate'+ext),utf('app.mlai.cratecore'+ext))
  if f.endswith('zvkd.js'):
   s=d.decode()
   s=once(s,'Rt&&n.jsx(xx,','Rt&&n.jsx(h.unboxed?xx:CoreStart,')
   s=once(s,'n.jsx(z5,{category:d.art,tone:d.tone})','r===0?n.jsx(Sd,{size:88,labelled:!0}):n.jsx(z5,{category:d.art,tone:d.tone})')
   s=once(s,'const d=By(o);return d.version?', '''const d=By(o);if(!d.apk||!/^CardCrate-Core-.*\\.apk$/i.test(d.apk.name))return{kind:"current",version:l};return d.version?''')
   s+=Path('start.js').read_text()
   Path('main.mjs').write_text(s);d=s.encode()
  if f.endswith('V1J.css'):d+=b'\n'+Path('start.css').read_bytes()
  if f=='assets/index.html':
   d=d.replace('Opening your crate…'.encode(),b'Card Crate').replace(b'Bringing back the codes, balances and expiries kept on this device.',b'')
   d=d.replace(b'</head>',b'<style>#boot-splash{background:#240e22;color:white}#boot-splash .boot-card:has(img){text-align:center;background:transparent;border:0;box-shadow:none;color:white}#boot-splash .boot-card:has(img) .boot-title{color:white}#boot-splash img{margin:auto}</style></head>')
  e.extra=b''
  if not e.compress_type:
   pad=(-(out.fp.tell()+30+len(f.encode())))%4
   if pad:e.extra=struct.pack('<HH',0xcafe,pad)+bytes(pad)
  out.writestr(e,d)
