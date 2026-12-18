import json,base64,zipfile,hashlib,struct,subprocess,os,copy
from pathlib import Path
src=Path('Crate-Mint-1.3.25.apk')
assert hashlib.sha256(src.read_bytes()).hexdigest()=='73f1f6a7431ffb48abc7b656c841ef9f5894fde9cc9b76bc31b385ce2cbbcf0e'
def utf(x):return x.encode('utf-16le')
def patch(s):
 def edit(a,b):
  nonlocal s
  assert s.count(a)==1,a
  s=s.replace(a,b)
 edit('Gd="1.3.25"','Gd="1.3.26"')
 edit('tag:r?"आपके सारे":"YOUR",label:r?"गिफ्ट कार्ड":"Gift cards",title:r?"एक जगह":"in one place"','tag:r?"आपके सारे":"ALL YOUR",label:r?"गिफ्ट कार्ड":"GIFT CARDS",title:r?"तुरंत खोजें":"Find yours fast"')
 edit('src:ccPoster(l,b.src)','src:b.src')
 edit('src:ccPoster(c.brand,m2(c.brand,c.category).src)','src:m2(c.brand,c.category).src')
 edit('className:"folder__cover",style:{"--cover-tint":is(_.brand)}','className:"folder__cover",style:{"--cover-tint":is(_.brand),"--back":("url("+ccPoster(_.brand,O.src)+")")}')
 edit('onClick:()=>cn(N.key),children:[n.jsx("img",{src:Eu[N.key].src,alt:""})','"data-kind":N.key,onClick:()=>cn(N.key),children:[n.jsx("img",{src:Eu[N.key].src,alt:""})')
 edit('G&&!fe?n.jsxs("section",{className:"band-list"', '''!fe&&i.length>0&&n.jsxs("nav",{className:"quickActions",children:[n.jsx("button",{onClick:()=>w("all",""),children:d==="hi"?"सभी वाउचर":"All vouchers"}),n.jsx("button",{onClick:()=>w("soon",""),children:d==="hi"?"जल्द खत्म":"Expiring soon"}),n.jsx("button",{onClick:()=>C(""),children:d==="hi"?"फ़िल्टर ▾":"Filters ▾"})]}),!fe&&!G&&n.jsx(DueNow,{cards:i,open:S,hi:d==="hi"}),G&&!fe?n.jsxs("section",{className:"band-list"''')
 edit('ne?n.jsx(ry,{card:ne','ne?n.jsx(ry,{card:ne')
 edit('hidden:fe,children:[n.jsx("div",{className:"next-up__head"','hidden:fe||!!G||!!(ne&&qe(ne.expiry)>=0&&qe(ne.expiry)<7&&ne.code&&ne.status==="active"&&ne.value>0),children:[n.jsx("div",{className:"next-up__head"')
 edit('n.jsxs("div",{className:"panel",children:[n.jsxs("div",{className:"panel__head",children:[n.jsx("h2",{className:"panel__title",children:o("home.week")','n.jsxs("div",{className:"panel weekPanel",hidden:fe||!!G,children:[n.jsxs("div",{className:"panel__head",children:[n.jsx("h2",{className:"panel__title",children:o("home.week")')
 return s+"""
function DueNow({cards,open,hi}){
 const list=cards.filter(c=>c.status==="active"&&c.code&&c.value>0&&qe(c.expiry)>=0&&qe(c.expiry)<7).sort((a,b)=>qe(a.expiry)-qe(b.expiry))
 if(!list.length)return null
 return n.jsxs("section",{className:"dueNow",children:[n.jsx("h2",{children:hi?"पहले इस्तेमाल करें":"Use first"}),n.jsx("div",{children:list.map(c=>{const left=qe(c.expiry);return n.jsxs("button",{type:"button",onClick:()=>open(c.id),children:[n.jsx(_a,{brand:c.brand,size:34}),n.jsxs("span",{children:[n.jsx("strong",{children:c.brand}),n.jsx("small",{children:left===0?(hi?"आज आखिरी दिन":"Expires today"):hi?left+" दिन बाकी":left===1?"Expires tomorrow":left+" days left"})]}),n.jsx("b",{children:Ee(c.value)})," ›"]},c.id)})})]})
}
"""
with zipfile.ZipFile(src) as z,zipfile.ZipFile('base.apk','w') as out:
 for e in z.infolist():
  f=e.filename;d=z.read(e)
  if f in ('AndroidManifest.xml','resources.arsc'):
   d=d.replace(utf('app.mlai.cratemint'),utf('app.mlai.cardcrate')).replace(utf('Crate Mint'),utf('Card Crate'))
   assert hashlib.sha256(d).hexdigest()=={'AndroidManifest.xml': '27badf3b570a35f8ec0939c9e6b80151b5ccf25d266acb8e7f4f9a0ef2ab2c3c', 'resources.arsc': '37b8a68153723aa8191c0bbe0b2e1f3289072738236c2588cf973ab04ff80d5c'}[f]
   if f=='AndroidManifest.xml':
    assert d[0xd6c:0xd74]==bytes.fromhex('080000101d000000') and d.count(utf('1.3.25'))==1
    d=d[:0xd70]+struct.pack('<I',30)+d[0xd74:];d=d.replace(utf('1.3.25'),utf('1.3.26'))
  if f.endswith('zvkd.js'):
   d=patch(d.decode()).encode();Path('main.mjs').write_bytes(d)
  if f.endswith('V1J.css'):d+=b'\n'+Path('coral.css').read_bytes()
  if f in ['assets/icon.svg','assets/icon-dark.svg','assets/icon-maskable.svg']:d=Path('mark.svg').read_bytes()
  if f.startswith('assets/crato-') and f.endswith('.png') or f=='res/9e.png':
   import cairosvg;size=int.from_bytes(d[16:20],'big');d=cairosvg.svg2png(url='mark.svg',output_width=size,output_height=size)
  t=copy.copy(e);t.extra=b''
  if t.compress_type==0:
   pad=(-(out.fp.tell()+30+len(f.encode())))%4
   if pad:t.extra=struct.pack('<HH',0xcafe,pad)+bytes(pad)
  out.writestr(t,d)
