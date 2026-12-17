import {useEffect,useMemo,useRef,useState,type CSSProperties} from 'react'
import type {GiftCard,Settings} from '../types'
import {brandColor,currencySymbol,daysUntil,expiryLabel,money} from '../lib/cards'
import {parseAmount} from '../lib/money'
import {usable,pulse} from '../lib/pulse'
import {BrandLogo} from './BrandLogo'

declare global {
  interface Window {CrateWidget?:{refresh:(balance:string,count:number)=>void}}
}

export function Brief({cards,q,open,hi}:{cards:GiftCard[],q:string,open:(id:string)=>void,hi:boolean}){
  const list=useMemo(()=>usable(cards,q),[cards,q])
  const first=list[0]
  if(!first)return null
  const due=list.filter(c=>daysUntil(c.expiry)===0)
  const sum=(a:GiftCard[])=>money(a.reduce((n,c)=>n+c.value,0))
  if(!q)return <button className="brief" onClick={()=>open(first.id)}><b>NEO</b><span>
    {due.length?(hi?'आज खत्म':'Due today')+' · '+sum(due)+' · '+due.length:(hi?'पहले इस्तेमाल करें':'Use first')+' · '+first.brand+' · '+money(first.value)}</span>↗</button>
  return <section className="pulse shop" style={{'--tint':brandColor(first.brand)} as CSSProperties}>
    <strong>{hi?'उपलब्ध':'Available'} · {sum(list)}</strong>
    <p>{hi?'पहले खत्म होने वाले':'Use in this order · earliest expiry first'}</p>
    <div>{list.map((c,i)=><button key={c.id} onClick={()=>open(c.id)}><BrandLogo brand={c.brand} size={30}/><span>{i+1}. {c.brand}<small>{expiryLabel(c)}</small></span><b>{money(c.value)}</b></button>)}</div>
  </section>
}

export function Calendar({cards,archive,lost,count}:{cards:GiftCard[],archive:()=>void,lost:number,count:number}){
  const {days,priced,discount}=useMemo(()=>pulse(cards),[cards])
  const [day,setDay]=useState<number>()
  const now=new Date()
  const max=Math.max(...days,1)
  return <section className="pulse">
    <strong>{now.toLocaleString('en-IN',{month:'long'})} spend · {day==null?money(days.reduce((a,b)=>a+b,0)):'Day '+(day+1)+' · '+money(days[day]??0)}</strong>
    <p>Logged spends only · Tap a date for the amount</p>
    <div className="heat">
      {'SMTWTFS'.split('').map((s,i)=><small key={i}>{s}</small>)}
      {days.map((v,i)=><button key={i} aria-pressed={day===i} aria-label={String(i+1)+' · '+money(v)} disabled={i>=now.getDate()}
        style={{gridColumn:i===0?new Date(now.getFullYear(),now.getMonth(),1).getDay()+1:undefined,'--heat':v?(16+v/max*40)+'%':'0%'} as CSSProperties}
        onClick={()=>setDay(day===i?undefined:i)}>{i+1}</button>)}
    </div>
    {!!priced && <p>Purchase discounts · {priced} priced · <b>{money(discount)}</b></p>}
    {!!count && <button className="lost" onClick={archive}>Expired vouchers · {count}<b>{money(lost)} lost →</b></button>}
  </section>
}

export function Price({card,save}:{card:GiftCard,save:(n?:number)=>void}){
  const [text,set]=useState(card.paid==null?'':String(card.paid/100))
  const value=text.trim()===''?undefined:parseAmount(text)
  const invalid=value===null || (value!=null && value>card.originalValue)
  return <div className="cost">
    <label htmlFor="paid">Purchase price ({currencySymbol()}) · optional</label>
    <div><input id="paid" inputMode="decimal" value={text} onChange={e=>set(e.target.value)} placeholder="Amount paid"/>
      <button className="btn" disabled={invalid||value===card.paid} onClick={()=>save(value??undefined)}>Save</button></div>
    <small>{invalid?'Enter 0 to '+money(card.originalValue):card.paid!=null?'Discount recorded · '+money(card.originalValue-card.paid):'Enter the actual price to track discounts in Insights.'}</small>
  </div>
}

export function Peek({code}:{code:string}){
  const [visible,show]=useState(false)
  const timer=useRef(0)
  function hide(){clearTimeout(timer.current);show(false)}
  function hold(){hide();timer.current=window.setTimeout(()=>{show(true);timer.current=window.setTimeout(hide,5000)},320)}
  useEffect(()=>{
    window.addEventListener('blur',hide)
    document.addEventListener('visibilitychange',hide)
    return ()=>{clearTimeout(timer.current);window.removeEventListener('blur',hide);document.removeEventListener('visibilitychange',hide)}
  },[])
  return <button type="button" className="peek" onContextMenu={e=>e.preventDefault()}
    onPointerDown={e=>{if(e.isPrimary && e.button===0){e.currentTarget.setPointerCapture(e.pointerId);hold()}}}
    onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide()}}
    onLostPointerCapture={hide} onPointerUp={hide} onPointerCancel={hide} onBlur={hide}
    onKeyDown={e=>{if(!e.repeat && (e.key===' '||e.key==='Enter')){e.preventDefault();hold()}}} onKeyUp={hide}>
    {visible?code:'Hold to peek at code'}</button>
}

export function PrivacyTools({settings,change,lock}:{settings:Settings,change:(s:Partial<Settings>)=>void,lock:boolean}){
  const [note,set]=useState('')
  async function toggle(){
    if(settings.shakeCover){change({shakeCover:false});return}
    try{
      const sensor=window.DeviceMotionEvent as typeof DeviceMotionEvent & {requestPermission?:()=>Promise<string>}
      if(!sensor || (sensor.requestPermission && await sensor.requestPermission()!=='granted'))throw Error()
      change({shakeCover:true});set('')
    }catch{set('Motion sensor unavailable or permission denied. Use Privacy Mode instead.')}
  }
  return <div className="privacy-tools">
    <button aria-pressed={!!settings.shakeCover} onClick={()=>void toggle()}>Shake to hide <b>{settings.shakeCover?'On':'Off'}</b></button>
    <p role="status">{note || 'Two quick shakes cover the app on supported phones. Tap to return. Use App lock to restrict access.'}</p>
    {window.CrateWidget && <>
      <button disabled={lock||settings.privacyMode} aria-pressed={!!settings.widget&&!lock&&!settings.privacyMode} onClick={()=>change({widget:!settings.widget})}>Home screen widget <b>{settings.widget&&!lock&&!settings.privacyMode?'On':'Off'}</b></button>
      <p>Shows balance and 7-day expiry count outside the app. Add Card Crate from Android Widgets. Hidden with App lock or Privacy Mode.</p>
    </>}
  </div>
}

export function Cover({enabled}:{enabled:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    if(!enabled)return
    let last=-1000
    function motion(e:DeviceMotionEvent){
      const a=e.acceleration?.x!=null?e.acceleration:e.accelerationIncludingGravity
      if(!a||document.hidden||ref.current?.open||Math.hypot(a.x??0,a.y??0,a.z??0)<23)return
      const now=performance.now()
      if(now-last<110)return
      if(now-last<680){ref.current?.showModal?.();last=-1000}
      else last=now
    }
    window.addEventListener('devicemotion',motion)
    return ()=>window.removeEventListener('devicemotion',motion)
  },[enabled])
  return <dialog ref={ref} className="screen-cover" aria-label="Screen hidden" onCancel={e=>e.preventDefault()}>
    <button onClick={()=>ref.current?.close()}>Screen hidden<small>Tap to return</small></button>
  </dialog>
}
