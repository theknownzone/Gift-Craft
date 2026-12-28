function play94(root,movie,lite){
 const steam=movie.svg.includes('id="v0_0"');
 root.innerHTML=movie.svg.replace(/<g fill="url\(#vapor\)">.*?<\/g>/,'');
 const nodes=new Map(Array.from(root.querySelectorAll('[id]'),el=>[el.id,el]));
 let ctx,sprite;
 if(steam&&!lite){
  const canvas=document.createElement('canvas');canvas.width=820;canvas.height=210;
  canvas.style.cssText='position:absolute;left:4.44444%;top:40.83333%;width:91.11111%;height:35%;pointer-events:none';
  root.append(canvas);ctx=canvas.getContext('2d');
  sprite=document.createElement('canvas');sprite.width=sprite.height=96;
  const brush=sprite.getContext('2d'),g=brush.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'#fff4dd');g.addColorStop(.47,'rgba(255,246,235,.46)');g.addColorStop(1,'rgba(255,255,255,0)');
  brush.fillStyle=g;brush.fillRect(0,0,96,96);
 }
 const apply=(id,attrs)=>{
  if(id.startsWith('v')){
   if(!ctx)return;
   const i=+id[1],h=+id.slice(3)/28,w=[21,8,5][i%3]*(.7+1.7*h),r=8+12*h;
   ctx.globalAlpha=+attrs.opacity;ctx.drawImage(sprite,attrs.cx-w-40,attrs.cy-r-245,w*2,r*2);return;
  }
  const el=nodes.get(id);
  for(const key in attrs){
   let val=String(attrs[key]);
   if(key==='href'){
    const ns='http://www.w3.org/1999/xlink';
    if(el.getAttributeNS(ns,key)!==val)el.setAttributeNS(ns,'xlink:href',val)
   }else if(el.getAttribute(key)!==val)el.setAttribute(key,val);
  }
 };
 let elapsed=0,last=0,raf=0,visible=true;
 const paint=t=>{if(ctx)ctx.clearRect(0,0,820,210);movie.draw(t,apply)};
 if(lite){paint(7);return}
 function tick(now){
  if(!visible||document.hidden||root.closest('[inert],.silk-hidden,.offstage,.cc91-away')){last=0;return}
  if(!last||now-last>=32){
   if(last)elapsed+=Math.min(90,now-last);
   last=now;
   if(!document.documentElement.classList.contains('nav69'))paint(Math.min(7,elapsed/1000));
   else elapsed= Math.min(elapsed,6900);
  }
  if(elapsed<7000)raf=requestAnimationFrame(tick)
 }
 function resume(){cancelAnimationFrame(raf);last=0;if(visible&&!document.hidden&&elapsed<7000)raf=requestAnimationFrame(tick)}
 const io=new IntersectionObserver(entries=>{visible=entries[entries.length-1].isIntersecting;resume()});
 const mo=new MutationObserver(resume);
 for(let el=root.parentElement;el;el=el.parentElement)mo.observe(el,{attributes:true,attributeFilter:['class','inert']});
 io.observe(root);document.addEventListener('visibilitychange',resume);
 paint(0);resume();
 return ()=>{cancelAnimationFrame(raf);io.disconnect();mo.disconnect();document.removeEventListener('visibilitychange',resume)};
}
