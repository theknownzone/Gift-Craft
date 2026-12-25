function holiday83(day){
 const t=new Date(day*86400000)
 return t.getUTCMonth()===11&&t.getUTCDate()>=15||t.getUTCMonth()===0&&t.getUTCDate()<=5
}
function Express83({card,hi}){
 const days=qe(card.expiry),money=Ee(card.value)
 return n.jsxs("div",{className:"scene79 train79",children:[
 n.jsx("div",{className:"fx79 steam79","aria-hidden":true}),
 n.jsxs("div",{className:"type79",children:[
 n.jsx("b",{children:"zomato"}),n.jsx("div",{children:hi?"क्रिसमस एक्सप्रेस":"Christmas Express"}),
 n.jsx("strong",{style:{fontSize:Math.min(11.4,74/money.length)+"cqw"},children:money}),
 n.jsx("small",{children:days>=0&&days<7?expiryLabel(days,hi):hi?"गिफ़्ट कार्ड":"Gift card"})]})]})
}
function summary83(release,hi){
 const v=release.version||release.tag?.replace(/^v/,"")
 if(v==="1.3.82")return hi?["ऐप में साफ़ पुष्टि संदेश","महीने के खर्च का सही हिसाब","छोटा डाउनलोड"]:["Clearer confirmation prompts","More accurate monthly spending","A smaller download"]
 if(v==="1.3.83")return hi?["ज़ोमैटो के लिए क्रिसमस एक्सप्रेस","सर्च और बैनर पर बर्फ़","सेटिंग्स में छोटे अपडेट नोट्स"]:["Christmas Express for Zomato vouchers","Snowfall and a festive search bar","Cleaner settings and shorter update notes"]
 const lines=(release.notes||"").split(/\r?\n/).map(s=>s.trim()).filter(s=>/^[-*•] +/.test(s))
 .map(s=>s.replace(/^[-*•] +/,"").replace(/\*\*/g,"").split(/:\s/)[0].trim())
 .filter(s=>s.length>3&&s.length<=85&&!/sha-?256|\b(?:apk|build|versionCode|signer|certificate|package|workflow|pipeline|scheme|git|CI)\b|[<>_`{}]|https?:|\(\)/i.test(s))
 return lines.length?[...new Set(lines)].slice(0,3):[hi?"नया अपडेट उपलब्ध है।":"An update is available."]
}
