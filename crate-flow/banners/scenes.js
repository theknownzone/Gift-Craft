function sceneSrc102(i){return "/moments/"+(i===6?"rail.jpg":i+".webp")}
function Moment102({item}){
 const still=useStill106()
 const ref=k.useRef(null)
 const {moment,info,card}=item
 k.useLayoutEffect(()=>{
  let closed=false,stop
  const root=ref.current,src=sceneSrc102(moment),image=new Image()
  delete root.dataset.loaded;delete root.nextElementSibling.dataset.failed
  image.src=src
  Promise.all([import("/moments/index.js"),image.decode()]).then(([mod])=>{
   if(closed)return
   const amount="₹"+(moment===6?String(rs(card.value)):info.amountText)
   stop=mod.play94(root,mod.movie94(moment,card.brand,amount,info.expiryText.toUpperCase(),src,info.words),still)
   delete root.nextElementSibling.dataset.failed;root.dataset.loaded="yes"
  }).catch(()=>{if(!closed){root.replaceChildren();root.nextElementSibling.dataset.failed="yes"}})
  return ()=>{closed=true;stop?.()}
 },[moment,card.brand,card.value,info.amountText,info.expiryText,info.words?.join("/"),still])
 return n.jsx("div",{className:"moment102",ref,"aria-hidden":true})
}
function cover102(item){
 if(item?.reel)return "linear-gradient("+item.tones[0]+","+item.tones[1]+")"
 if(!item)return
 if(item.weekly)return "linear-gradient("+item.weekly.top+","+item.weekly.bot+")"
 const key=item.studio?.key
 if(key==="rail")return "linear-gradient(#49181b,#271015)"
 const src=key?"/studio94/"+key+"-room.webp":sceneSrc102(item.moment)
 return 'linear-gradient(#0c0816d9,transparent 38%),url("'+src+'") center top/cover no-repeat'
}
function Props102({icons}){
 return n.jsx("div",{className:"props102","aria-hidden":true,children:icons.map((icon,i)=>n.jsx("img",{alt:"",src:"/props/"+icon+".webp"},i))})
}
function Week102({info,hi}){
 return n.jsxs(k.Fragment,{children:[
  n.jsx(Weekly95,{info,hi}),
  n.jsx(Props102,{icons:[["hd1","hd15","fx18","hd2"],["hd5","hd6","hd11","hd10"],["hd4","fx21","fx23","hd17"],["hd8","hd9","tickets","hd7"]][info.theme]})
 ]})
}
function Slide102({item,hi}){
 if(item.reel)return reel110(item,hi)
 if(item.weekly)return n.jsx(Week102,{info:item.weekly,hi})
 const c=item.card
 return n.jsxs(k.Fragment,{children:[
  item.studio?n.jsx(Studio94,{info:item.studio},item.studio.key):null,
  item.moment!=null?n.jsx(Moment102,{item},item.id):null,
  n.jsxs("div",{className:"pack102",children:[
   n.jsxs("div",{className:"copy102",children:[
    n.jsx("small",{children:c?c.brand:"CARD CRATE"}),
    n.jsx("strong",{children:c?Ee(c.value):(hi?"आपका शेल्फ़":"Your shelf")}),
    n.jsx("span",{children:c?(c.noExpiry?(hi?"कोई एक्सपायरी नहीं":"No expiry"):expiryLabel(qe(c.expiry),hi)):(hi?"वाउचर एक ही जगह":"Your vouchers in one place")})
   ]})
  ]})
 ]})
}
