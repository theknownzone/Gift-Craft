 // Each WebP contains one second of 4x4 frames. Read the packaged dimensions.
 let stop=false,id,last=-1,playing=false,freeRun=false,wall=0,lastAudio=-1
 audio.preload="auto"
 let scoreURL=null
 const source="/dhun65/score.m4a"
 fetch(source).then(response=>{
  if(!response.ok)throw Error("score unavailable")
  return response.blob()
 }).then(blob=>{
  if(stop||done.current||audio.src)return
  scoreURL=URL.createObjectURL(blob.slice(0,blob.size,"audio/mp4"))
  audio.src=scoreURL
 }).catch(()=>{if(!stop&&!done.current&&!audio.src)audio.src=source})
 start.current=performance.now()+2500
 const deadline=start.current+2000
 function load(i){
  if(i>48||cache.has(i))return
  const im=new Image()
  im.decoding='async';cache.set(i,im)
  im.src='/dhun65/'+i+'.webp'
  im.decode().then(()=>{im.ok=true}).catch(()=>{if(!stop&&cache.get(i)===im)fail(true)})
 }
 function silent(){
  if(stop||done.current)return
  freeRun=true;audio.muted=true;mute(true)
 }
 load(0);load(1)
 function tick(now){
  if(stop||done.current)return
  let pos=(now-start.current)/1000
  if(pos>=0){
   if(!audio.src&&now>deadline)audio.src=source
   if(!playing&&audio.src){
    playing=true;wall=now
    audio.play().catch(silent)
   }
   if(audio.ended){finish();return}
   if(!playing){pos=0;start.current=now}
   else if(!freeRun||(!audio.paused&&!audio.muted)){
    const time=audio.currentTime
    if(time!==lastAudio){lastAudio=time;wall=now}
    if(audio.error||now-wall>4000){audio.pause();silent()}
    else{
     // The media clock also governs buffering, mute and late starts.
     freeRun=false;pos=time;start.current=now-pos*1000
    }
   }
   if(pos>=48.92){finish();return}
   const frame=Math.min(782,Math.floor(pos*16)),i=frame>>4
   if(last!==frame){
    load(i);load(i+1)
    for(const key of cache.keys())if(key<i)cache.delete(key)
    const im=cache.get(i)
    if(im?.ok){
     const w=im.naturalWidth/4,h=im.naturalHeight/4
     ctx.drawImage(im,(frame%4)*w,((frame>>2)%4)*h,w,h,0,0,ctx.canvas.width,ctx.canvas.height)
     last=frame
    }
   }
  }
  id=requestAnimationFrame(tick)
 }
