// Only animate the artboard. Search and the rest of Home never move.
function leave106(host,step,turn,commit){
 const stage=host.querySelector(".showcase__stage")
 if(!stage?.animate||reduced91()){commit();return}
 const anim=stage.animate([{opacity:1,translate:"0px"},{opacity:0,translate:(-10*step)+"px"}],
  {duration:125,easing:"ease-in",fill:"forwards"})
 turn.current={step,cancel(){anim.cancel();turn.current=null}}
 anim.onfinish=()=>{if(stage.isConnected&&!host.closest("[inert]"))commit();else turn.current?.cancel()}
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
 let timer,observer,anim
 const show=()=>{
  observer?.disconnect();clearTimeout(timer)
  stage.style.removeProperty("opacity")
  if(step&&stage.animate&&!reduced91()){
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
  clearTimeout(timer);observer?.disconnect();anim?.cancel()
  stage.style.removeProperty("opacity")
  if(layer){delete layer.dataset.extend106;layer.style.removeProperty("--scene106")}
 }
}
