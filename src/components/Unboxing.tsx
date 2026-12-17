import {useCallback, useLayoutEffect, useRef, useState} from 'react'
import type {Translate} from '../lib/i18n'
import {INTRO_AUDIO, INTRO_DURATION, INTRO_FONTS, INTRO_IMAGES, LANDING_SECONDS} from '../lib/intro'
import {cratoFrame} from '../lib/crato'
import {makeScene} from '../../production/motion.js'
import './welcome.css'

type Props = {
  onDone:()=>void
  t:Translate
  reducedMotion?:boolean
  sound?:boolean
  asset?:(url:string)=>string
}
const local = (url:string) => url

export function Unboxing({onDone,t,sound=true,reducedMotion,asset=local}:Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const done = useRef(onDone)
  done.current = onDone
  const complete = useRef(false)
  const [muted,setMuted] = useState(!sound)
  const [needsTap,setNeedsTap] = useState(false)
  const [silent,setSilent] = useState(false)
  const changeSound = useRef<((quiet:boolean)=>void)|null>(null)
  const finish = useCallback(() => {
    if (complete.current) return
    complete.current = true
    done.current()
  }, [])

  useLayoutEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotion || motion.matches) { finish(); return }
    const root=dialog.current!, surface=canvas.current!
    const abort=new AbortController()
    const score=new Audio()
    score.muted=!sound
    const fonts:FontFace[]=[]
    let active=true, ready=false, blocked=false, noAudio=false
    let frame=0, url='', seconds=0, origin=0, lastChange=0
    let paint: (time:number)=>void
    const running = () => active && !complete.current
    if (root.showModal) root.showModal()
    else root.setAttribute('open','')
    root.focus({preventScroll:true})
    const resize=()=>{
      // Cap the backing store on high-DPI phones without cropping the stage.
      const scale=Math.min(2, Math.max(1, surface.clientWidth*devicePixelRatio/360))
      surface.width=Math.round(360*scale)
      surface.height=Math.max(Math.round(640*scale),Math.round(surface.width*surface.clientHeight/Math.max(1,surface.clientWidth)))
      if(ready) paint(seconds)
    }
    const fallback=()=>{
      if (!running() || noAudio) return
      score.pause()
      noAudio=true
      blocked=false
      setSilent(true)
      setNeedsTap(false)
      origin=performance.now()-seconds*1000
    }
    const tick=(now:number)=>{
      if(!running() || document.hidden || blocked) return
      // Never accumulate frame deltas. A slow frame catches up on the next paint.
      if (!noAudio && now-lastChange>2600) fallback()
      const next=noAudio ? (now-origin)/1000 : score.currentTime
      if(next>=INTRO_DURATION/1000 || (!noAudio && score.ended)){ finish(); return }
      if(next>seconds){
        seconds=next
        lastChange=now
        try { paint(seconds) } catch { finish(); return }
        if(seconds>=INTRO_DURATION/1000-LANDING_SECONDS) root.classList.add('wc-landing')
      }
      frame=requestAnimationFrame(tick)
    }
    const play=()=>{
      if(!running() || !ready || document.hidden) return
      cancelAnimationFrame(frame)
      blocked=false
      setNeedsTap(false)
      lastChange=performance.now()
      origin=lastChange-seconds*1000
      if(!noAudio) void score.play().catch((error:Error)=>{
        if (!running() || document.hidden || noAudio) return
        if(error.name==='NotAllowedError' && !score.muted){
          blocked=true
          setNeedsTap(true)
          cancelAnimationFrame(frame)
        } else fallback()
      })
      frame=requestAnimationFrame(tick)
    }
    changeSound.current=quiet=>{
      score.muted=quiet
      setMuted(quiet)
      if(blocked) play()
    }
    const visibility=()=>{
      if(document.hidden){ cancelAnimationFrame(frame); score.pause() }
      else if(!blocked) play()
    }
    const reduce=()=>{ if(motion.matches) finish() }
    motion.addEventListener?.('change',reduce)
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('resize',resize)
    const timeout=window.setTimeout(()=>{ if(running()&&!ready) finish() },12000)
    async function setup(){
      const images: Record<string, HTMLImageElement>={}
      const artwork=Object.entries(INTRO_IMAGES).map(async ([name,path])=>{
        const img=new Image()
        img.src=asset(path)
        await img.decode()
        images[name]=img
      })
      const type=Object.entries(INTRO_FONTS).map(async ([name,path])=>{
        const font=new FontFace(name,'url("'+asset(path)+'")')
        await font.load()
        if(running()){ fonts.push(font); document.fonts.add(font) }
      })
      // Blob playback avoids range requests in the offline worker and Android WebView.
      const audio=fetch(asset(INTRO_AUDIO),{signal:abort.signal}).then(async response=>{
        if(!response.ok) throw Error('Score unavailable')
        const bytes=await response.blob()
        if(!running()) return
        url=URL.createObjectURL(new Blob([bytes],{type:'audio/mp4'}))
        score.src=url
      }).catch(fallback)
      await Promise.all([...artwork,...type,audio])
      if(!running()) return
      resize()
      paint=makeScene(surface,images,{cratoFrame})
      paint(0)
      ready=true
      clearTimeout(timeout)
      play()
    }
    void setup().catch(()=>{ if(running()) finish() })
    return ()=>{
      active=false
      clearTimeout(timeout)
      cancelAnimationFrame(frame)
      abort.abort()
      score.pause()
      score.removeAttribute('src')
      score.load()
      if(url) URL.revokeObjectURL(url)
      for(const font of fonts) document.fonts.delete(font)
      motion.removeEventListener?.('change',reduce)
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('resize',resize)
      changeSound.current=null
      root.close?.()
    }
  },[finish,reducedMotion,sound,asset])

  return <dialog className="wc-intro wc-studio" ref={dialog} tabIndex={-1}
    aria-label={t('unbox.label')} onCancel={finish}>
    <canvas ref={canvas} width={720} height={1280} role="img" aria-label={t('unbox.tagline')}/>
    {needsTap && <button type="button" className="signal-start"
      onClick={()=>changeSound.current?.(false)}>{t('unbox.start')} ♪</button>}
    <div className="wc-bar">
      {!silent && <button type="button" onClick={()=>changeSound.current?.(!muted)}>
        {t(needsTap?'unbox.quiet':muted?'unbox.sound':'unbox.mute')}
      </button>}
      <button type="button" onClick={finish}>{t('unbox.skip')} ›</button>
    </div>
  </dialog>
}
