// Pixel glyphs for live amounts. Other symbols retain the system currency shape.
function arcade126(item,hi){
 const cash=Ee(item.total), chars=Array.from(cash)
 const glyphs=["6999996","2622227","e11688f","e11e11e","999f111","f88e11e","688e996","f112244","6996996","6997116"]
 const digit=(ch,i)=>{
  const bits=glyphs[ch]
  if(!bits)return n.jsx("span",{children:ch,className:"symbol126"},i)
  let d=""
  for(let y=0;y<7;y++)for(let x=0;x<4;x++)
   if(parseInt(bits[y],16)&(8>>x))d+="M"+x+" "+y+"h1v1h-1z"
  const path=n.jsx("path",{d})
  return n.jsx("span",{className:"slot126",children:n.jsxs("svg",{viewBox:"0 0 4 7",style:{"--delay":i*25+"ms"},children:[
   path,n.jsx("g",{transform:"translate(0 -9)",children:n.jsx("path",{d:"M0 0h4v1H0zM0 3h4v1H0zM0 6h4v1H0z"})})
  ]})},i)
 }
 return n.jsxs("div",{className:"reel110 arcade126",children:[
  n.jsxs("div",{className:"loot126","aria-hidden":true,children:[
   n.jsx("i",{}),n.jsx("i",{}),n.jsx("b",{}),n.jsx("b",{}),n.jsx("em",{}),n.jsx("em",{})
  ]}),
  n.jsxs("div",{className:"score126",children:[
   n.jsx("div",{className:"tag126",children:hi?"आपका बैलेंस":"VOUCHER ARCADE"}),
   n.jsx("div",{className:"cash126",role:"img","aria-label":cash,style:{fontSize:Math.min(14,99/chars.length)+"cqw"},children:chars.map(digit)}),
   n.jsx("div",{className:"title126",children:hi?"खर्च के लिए तैयार":"IN PLAY"}),
   n.jsx("div",{className:"count126",children:hi?item.count+" वाउचर उपलब्ध":item.count+(item.count===1?" voucher":" vouchers")+" · Plenty of possibilities"})
  ]})
 ]})
}
