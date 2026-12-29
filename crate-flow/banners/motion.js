// Only animate the artboard. Search and the rest of Home never move.
function leave106(host,step,turn,commit){
 const stage=host.querySelector(".showcase__stage")
 const pass=stage?.querySelector(".pass107")
 if(!stage?.animate||reduced91()){clear107(pass);commit();return}
 if(pass){
  delete pass.dataset.drag107
  pass.dataset.exit107="yes"
  pass.style.setProperty("--pull107",String(-step))
 }
 const anim=stage.animate([{opacity:1,translate:"0px"},{opacity:0,translate:(-10*step)+"px"}],
  {duration:125,easing:"ease-in",fill:"forwards"})
 turn.current={step,cancel(){anim.onfinish=null;anim.cancel();if(pass){delete pass.dataset.exit107;clear107(pass)}turn.current=null}}
 anim.onfinish=()=>{if(stage.isConnected&&!document.hidden&&!host.matches(".silk-hidden,.offstage")&&!host.closest("[inert]")&&!host.querySelector("input:focus"))commit();else turn.current?.cancel()}
}
function reveal106(host,item,turn){
 const stage=host.querySelector(".showcase__stage")
 if(!stage)return
 const step=turn.current?.step
 turn.current?.cancel()
 const art=stage.firstElementChild
 const layer=host.querySelector(".counter__find")
 let image=getComputedStyle(art).backgroundImage
 if(item?.moment!=null)image='url("'+sceneSrc102(item.moment)+'")'
 if(item?.studio)image='url("'+(item.studio.key==="rail"?sceneSrc102(6):"/studio94/"+item.studio.key+"-room.webp")+'")'
 if(!item)image='url("/props/year87.webp")'
 if(layer&&image==="none"){
  const edge=getComputedStyle(layer,"::before").backgroundImage
  if(edge.includes("url("))image=edge
 }
 if(image==="none"){
  const bg=art.querySelector("img")
  if(bg&&bg.offsetWidth>=stage.clientWidth*.8&&bg.src.startsWith(location.origin+"/"))image='url("'+bg.src+'")'
 }
 if(layer&&image!=="none"){
  layer.style.setProperty("--scene106",image)
  layer.dataset.extend106="yes"
 }
 const clearTint=tint106(host,image)
 let timer,observer,anim,rows=[]
 const show=()=>{
  observer?.disconnect();clearTimeout(timer)
  stage.style.removeProperty("opacity")
  rows=entrance106(stage,step)
  if(step&&stage.animate&&!reduced91()){
   const face=stage.querySelector(".ticket107")
   if(face)rows.push(face.animate([
    {transform:"perspective(650px) translateX("+step*15+"%) rotateY("+(-step*22)+"deg) scale(.88)"},
    {transform:"translateX("+(-step*1.6)+"%) rotate(1deg)",offset:.76},
    {transform:"rotate(2deg)"}
   ],{duration:365,easing:"cubic-bezier(.16,.68,.24,1)"}))
   anim=stage.animate([{opacity:0,translate:(10*step)+"px"},{opacity:1,translate:"0px"}],
    {duration:245,easing:"cubic-bezier(.2,.7,.3,1)"})
  }
 }
 const ready=()=>stage.querySelector("[data-ready=yes],[data-loaded=yes],[data-failed]")
 if((item?.studio||item?.moment!=null)&&!ready()){
  stage.style.opacity="0"
  observer=new MutationObserver(()=>{if(ready())show()})
  observer.observe(stage,{attributes:true,subtree:true,attributeFilter:["data-ready","data-loaded","data-failed"]})
  timer=setTimeout(()=>{const fallback=stage.querySelector(".pack102");if(fallback)fallback.dataset.failed="yes";show()},1300)
 }else show()
 return ()=>{
  clearTimeout(timer);observer?.disconnect();anim?.cancel();rows.forEach(a=>a.cancel());clearTint()
  stage.style.removeProperty("opacity")
  if(layer){delete layer.dataset.extend106;layer.style.removeProperty("--scene106")}
 }
}

// Animate row wrappers only. Studio and Moments have their own authored timing.
function entrance106(stage,step){
 if(reduced91()||!stage.animate||document.documentElement.dataset.lite86==="yes")return []
 const rows=stage.querySelectorAll(".copy42 > :is(small,strong,b),.wk95__copy > :is(small,strong,em),.front61 > :is(small,strong,b),.sign58:first-child > :is(span,strong),.words59 > strong:first-child,.hero60 .kicker60")
 return Array.from(rows).slice(0,3).map((row,i)=>row.animate([
  {translate:(step||1)*(i===1?7:0)+"px "+(i===1?9:5)+"px",opacity:0},
  {translate:"0 -1px",opacity:1,offset:.8},
  {translate:"0 0",opacity:1}
 ],{duration:i===1?360:285,delay:65+i*72,easing:"cubic-bezier(.2,.65,.25,1)",fill:"backwards"}))
}
function tint106(host,image){
 const file=image.match(/\/([^/"?]+\.(?:webp|jpg))/)?.[1]
 const shades=palette106[file]
 const keys=["--edgeL106","--edgeR106","--glow106"]
 if(shades)keys.forEach((key,i)=>host.style.setProperty(key,shades[i]))
 return ()=>keys.forEach(key=>host.style.removeProperty(key))
}

// The drag never updates React state. Only the artboard receives one write per frame.
function draw107(p){
 const x=Math.max(-1,Math.min(1,p.dx/Math.max(1,p.width*.58)))
 p.art.dataset.drag107="yes"
 p.art.style.setProperty("--pull107",String(x))
}
function clear107(art){
 if(!art)return
 delete art.dataset.drag107
 art.style.removeProperty("--pull107")
}
function reset107(ref){
 const p=ref.current
 ref.current=null
 if(p?.frame)cancelAnimationFrame(p.frame)
 clear107(p?.art)
}
