function highlights109(notes,hi){
 const out=[]
 for(const raw of String(notes||"").split(/\r?\n/)){
  let line=raw.trim().replace(/\*\*/g,"")
  if(/^#{1,6}\s+(verification|checksums?|installation|updating|technical details|signing)\b/i.test(line))break
  if(!/^(?:[-*•]|\d+[.)])\s+/.test(line))continue
  line=line.replace(/^(?:[-*•]|\d+[.)])\s+/,"").replace(/^[🚂❄⚙️⚡✨🎟📷📥🔒🔔💰🔍🖼 ]+/u,"").trim()
  if(!line||/^(?:apk\s+)?(?:size|file size|schemes?|package(?: name)?|versionCode|versionName|signer|certificate|checksum|hash|build number|sha-?256)\b/i.test(line)||/sha-?256|\b[0-9a-f]{40,}\b|[<>`{}]|https?:\/\//i.test(line))continue
  if(line.length>160)line=line.slice(0,158).replace(/\s+\S*$/,"")+"…"
  if(!out.includes(line))out.push(line)
  if(out.length===3)break
 }
 return out.length?out:[hi?"नया अपडेट उपलब्ध है।":"An update is available."]
}
