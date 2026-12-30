// Only animate the artboard. Search and the rest of Home never move.
function leave106(host,step,turn,commit){
 clear107(host.querySelector(".showcase__stage [data-drag107]"))
 turn.current={step,cancel(){turn.current=null}}
 commit()
}
function reveal106(host,item,turn){
 const stage=host.querySelector(".showcase__stage")
 if(!stage)return
 const step=turn.current?.step
 turn.current?.cancel()
 const art=stage.firstElementChild
 const single=art.classList.contains("pass107")
 if(single)host.dataset.single107="yes"
 let image=getComputedStyle(art).backgroundImage
 if(item?.moment!=null)image='url("'+sceneSrc102(item.moment)+'")'
 if(item?.studio)image='url("'+(item.studio.key==="rail"?sceneSrc102(6):"/studio94/"+item.studio.key+"-room.webp")+'")'
 if(!item)image='url("/props/year87.webp")'
 if(image==="none"){
  const bg=art.querySelector("img")
  if(bg&&bg.offsetWidth>=stage.clientWidth*.8&&bg.src.startsWith(location.origin+"/"))image='url("'+bg.src+'")'
 }
 const fallback=item?.tones|| (item?.weekly?[item.weekly.top,item.weekly.top,item.weekly.bot]:
  single&&art.style?.getPropertyValue("--deep")?[art.style.getPropertyValue("--deep"),art.style.getPropertyValue("--mid"),art.style.getPropertyValue("--mid")]:null)
 const clearTint=tint106(host,image,fallback)
 const rows=entrance106(stage,step)
 const anim=step&&!reduced91()&&document.documentElement.dataset.lite86!=="yes"&&stage.animate?.(
  [{opacity:.9,translate:(step*9)+"%"},{opacity:1,translate:"0px"}],
  {duration:195,easing:"cubic-bezier(.2,.7,.3,1)"})
 return ()=>{
  delete host.dataset.single107
  anim?.cancel?.();rows.forEach(a=>a.cancel());clearTint()


 }
}

// Animate row wrappers only. Studio and Moments have their own authored timing.
function entrance106(stage,step){
 if(reduced91()||!stage.animate||document.documentElement.dataset.lite86==="yes")return []
 const gift=stage.querySelector?.(".unveil110")
 if(gift){
  const ease="cubic-bezier(.2,.8,.23,1)"
  const anims=[
   gift.animate([{transform:"translateY(40%) scale(.78)",opacity:0},{transform:"translateY(-6%) scale(1.04)",opacity:1,offset:.23},{transform:"translateY(0)",opacity:1,offset:.55},{transform:"translateY(52%) scale(.78)",opacity:0}],{duration:790,easing:"ease-out",fill:"both"}),
   gift.firstElementChild.animate([{transform:"none"},{transform:"translate(-40%,-175%) rotate(-23deg)",opacity:0}],{delay:355,duration:365,easing:ease,fill:"both"})
  ]
  stage.querySelectorAll(".copy42 > :is(small,strong,b)").forEach((el,i)=>anims.push(el.animate([{opacity:0,translate:"0 13px"},{opacity:1,translate:"0 0"}],{delay:540+55*i,duration:300,easing:ease,fill:"backwards"})))
  return anims
 }
 const rows=stage.querySelectorAll(".copy42 > :is(small,strong,b),.wk95__copy > :is(small,strong,em),.front61 > :is(small,strong,b),.sign58:first-child > :is(span,strong),.words59 > strong:first-child,.hero60 .kicker60")
 return Array.from(rows).slice(0,3).map((row,i)=>row.animate([
  {translate:(step||1)*(i===1?7:0)+"px "+(i===1?9:5)+"px",opacity:0},
  {translate:"0 -1px",opacity:1,offset:.8},
  {translate:"0 0",opacity:1}
 ],{duration:i===1?360:285,delay:65+i*72,easing:"cubic-bezier(.2,.65,.25,1)",fill:"backwards"}))
}
function tint106(host,image,fallback){
 const file=image.match(/\/([^/"?]+\.(?:webp|jpg))/)?.[1]
 const shades=palette106[file]||fallback
 const keys=["--edgeL106","--edgeR106","--glow106"]
 if(shades?.[3])keys.push("--horizon110")
 if(shades)keys.forEach((key,i)=>host.style.setProperty(key,shades[i]))
 return ()=>keys.forEach(key=>host.style.removeProperty(key))
}

// The drag never updates React state. Only the artboard receives one write per frame.
function draw107(p){
 // Direct near the origin, with resistance at the edges.
 const x=Math.tanh(p.dx/Math.max(1,p.width*.19))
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

function commit110(dx,dy,elapsed,width){
 const d=Math.abs(dx)
 return d>Math.abs(dy)*1.6&&(d>=Math.max(36,Math.min(58,width*.12))||
  (d>=24&&elapsed>0&&d/elapsed>=.52))
}
