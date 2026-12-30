let clickBuffer107
function swipe107(){
 const ctx=R4()
 if(!ctx||zo.size>=6)return
 if(!clickBuffer107){
  const bytes=atob(pcm107)
  clickBuffer107=ctx.createBuffer(1,bytes.length/2,22050)
  const data=clickBuffer107.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=((bytes.charCodeAt(2*i)|bytes.charCodeAt(2*i+1)<<8)<<16>>16)*1.12/32768
 }
 const source=ctx.createBufferSource()
 source.buffer=clickBuffer107
 source.connect(ctx.destination)
 zo.add(source)
 source.onended=()=>zo.delete(source)
 source.start()
}
function pass107(pack,brand,amount,hi,card){
 const {key,deep,mid,paper,items}=pack
 const trip=key==="trip",beauty=key==="beauty"||key==="style"
 const comic=/^(croma|nykaa)(?:fashion)?(?:egiftcard|giftcard|voucher|egv)?$/.test(brand.toLowerCase().replace(/[^a-z0-9]/g,""))
 const icon=({croma:"croma",nykaa:"nykaa",makemytrip:"mmt"})[brand.toLowerCase().replace(/[^a-z0-9]/g,"").replace(/(egiftcard|giftcard|voucher|egv)$/,"")]
 const phrase=trip?["WHERE TO NEXT?","अगला सफ़र कहाँ?"]:icon==="nykaa"?["YOUR BEAUTY EDIT","आपकी पसंद"]:icon==="croma"?["YOUR NEXT UPGRADE","अगला अपग्रेड"]:["GIFT CARD","गिफ़्ट कार्ड"]
 const label=ending112(card,hi)||phrase[hi?1:0]
 const row=(className,...children)=>n.jsxs("div",{className,children})
 const size=(s,max)=>{
  const weight=Array.from(s).reduce((sum,c)=>sum+(/[il1., ]/.test(c)?.43:/[MW@]|[^\x00-\x7F]/.test(c)?1.07:/[A-Z]/.test(c)?.78:.65),0)
  return Math.min(max,46/Math.max(1,weight))+"cqw"
 }
 return n.jsxs("div",{className:"pass107 "+(comic?"comic107 ":"")+(trip?"sky107":beauty?"rose107":"alloy107"),
  style:{"--deep":deep,"--mid":mid,"--paper":paper,"--brand":size(brand,5.5),"--cash":size(amount,10.8)},children:[
   row("ticket107",row("metal107",
    row("shine107"),
    row("body107",row("identity107",
     typeof icon==="string"?n.jsx("span",{className:"mark107",style:{backgroundImage:'url("/brand/'+icon+'.png")'},"aria-hidden":true}):"",
     row("brand107",brand)),row("cash107",amount),row("label107",label)))),
   ...items.map((name,i)=>n.jsx("img",{className:"prop107 p"+i,alt:"",decoding:"async",draggable:false,src:"/props/"+name+".webp"},name))
  ]},brand)
}
