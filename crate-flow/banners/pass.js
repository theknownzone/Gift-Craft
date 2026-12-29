let clickBuffer107
function swipe107(){
 const ctx=R4()
 if(!ctx||zo.size>=6)return
 if(!clickBuffer107){
  const bytes=atob(pcm107)
  clickBuffer107=ctx.createBuffer(1,bytes.length/2,22050)
  const data=clickBuffer107.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=((bytes.charCodeAt(2*i)|bytes.charCodeAt(2*i+1)<<8)<<16>>16)/32768
 }
 const source=ctx.createBufferSource()
 source.buffer=clickBuffer107
 source.connect(ctx.destination)
 zo.add(source)
 source.onended=()=>zo.delete(source)
 source.start()
}
function pass107(pack,brand,amount,hi,edges=[]){
 const {key,deep,mid,paper,items}=pack
 const trip=key==="trip",beauty=key==="beauty"||key==="style"
 const comic=/^(croma|nykaa)(?:fashion)?(?:egiftcard|giftcard|voucher|egv)?$/.test(brand.toLowerCase().replace(/[^a-z0-9]/g,""))
 const label=trip?(hi?"अगला सफ़र":"TRAVEL PASS"):beauty?(hi?"खास कलेक्शन":"THE EDIT"):(hi?"गिफ़्ट कार्ड":"GIFT CARD")
 const row=(className,...children)=>n.jsxs("div",{className,children})
 const size=(s,max)=>{
  const weight=Array.from(s).reduce((sum,c)=>sum+(/[il1., ]/.test(c)?.43:/[MW@]|[^\x00-\x7F]/.test(c)?1.07:/[A-Z]/.test(c)?.78:.65),0)
  return Math.min(max,46/Math.max(1,weight))+"cqw"
 }
 return n.jsxs("div",{className:"pass107 "+(comic?"comic107 ":"")+(trip?"sky107":beauty?"rose107":"alloy107"),
  style:{"--deep":deep,"--mid":mid,"--paper":paper,"--brand":size(brand,8),"--cash":size(amount,10)},children:[
   comic?n.jsxs("div",{className:"campaign42 "+(beauty?"silk":"parcel"),"aria-hidden":true,children:[
    accent70(beauty?"beauty":"tech"),
    n.jsx("div",{className:"sprinkle42",children:[0,1,2,3].map(i=>n.jsx("i",{children:i%2?"✦":""},i))})
   ]}):row("orbit107"),
   ...edges.map((edge,i)=>{
    const other=edge?.card,theme=other&&merchantScene(other)
    const title=other?.brand??(edge?.weekly?(hi?"इस हफ़्ते":"This week"):edge?.summary===0?(hi?"शेल्फ़":"Shelf"):edge?.summary===1?(hi?"बैलेंस":"Balance"):"2027")
    return n.jsxs("div",{className:"edge107 edge107-"+i,"aria-hidden":true,
     style:{"--edge":theme?.mid||(i?"#7541b2":"#935320"),"--ink":theme?.deep||"#251939"},
     children:[row("edgeName107",title),row("edgeValue107",other?Ee(other.value):"✦")]},i)
   }),
   row("fan107"),
   row("ticket107",row("body107",row("label107",trip?"✈  ":"✦  ",label),row("brand107",brand),row("cash107",amount)),
    row("stub107",beauty?row("gem107","✧"):row("bars107"),"CC"),row("shine107")),
   ...items.map((name,i)=>n.jsx("img",{className:"prop107 p"+i,alt:"",draggable:false,src:"/props/"+name+".webp"},name))
  ]},brand)
}
