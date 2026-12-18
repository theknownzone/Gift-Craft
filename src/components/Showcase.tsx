import {artwork} from '../lib/daily'
import { sound } from '../lib/feedback'
import { useEffect, useState, useMemo, useRef, type ReactNode } from 'react'
import { money, daysUntil } from '../lib/cards'
import type {GiftCard,View} from '../types'

type Props = {
  cards:GiftCard[]
  value:number
  hi:boolean
  search:ReactNode
  searching:boolean
  go:(view?:View)=>void
  open:(id:string)=>void
  add:()=>void
}
export function Showcase({cards,value,hi,search,searching,go,add,open}:Props){
  const [index,select]=useState(0)
  const [today,setToday] = useState(()=>new Date())
  const day=today.getDay()
  useEffect(()=>{
    const next=new Date(today)
    next.setHours(24,0,0,0)
    const refresh=()=>setToday(new Date())
    const timer=setTimeout(refresh,Math.max(100,next.getTime()-Date.now()))
    document.addEventListener('visibilitychange',refresh)
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',refresh)}
  },[today])
  const hero = useRef<HTMLElement>(null)
  useEffect(()=>{
    const root=hero.current
    if(!root)return
    const observer=new IntersectionObserver(([entry])=>{
      root.classList.toggle('offstage',!entry.isIntersecting)
    })
    observer.observe(root)
    return ()=>observer.disconnect()
  },[])
  useEffect(()=>{
    const el=hero.current
    if(!el || searching || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer=window.setInterval(()=>{
      if(document.hidden || document.documentElement.dataset.motion==='reduced' || start.current ||
        el.matches(':has(input:focus,button:focus-visible)') || document.querySelector('[aria-modal="true"]') ||
        el.classList.contains('offstage') || el.getBoundingClientRect().bottom<160) return
      select((index+1)%4)
    },5200)
    return ()=>window.clearInterval(timer)
  },[index,searching,select])
  const choose = (next:number) => {
    
    if (next === index) return
    sound('swipe')
    select(next)
  }
  const resetDrag=(el:HTMLElement)=>{
    el.classList.remove('dragging')
    el.style.removeProperty('--drag')
    start.current=null
  }
  const start=useRef<[number,number]|null>(null)
  const due=useMemo(()=>cards.filter(c=>c.status==='active' && c.value>0 && daysUntil(c.expiry)>=0 && daysUntil(c.expiry)<7),[cards,today])
  const live=useMemo(()=>cards.filter(c=>c.status==='active'&&c.code&&c.value>0&&daysUntil(c.expiry)>=0)
    .sort((a,b)=>daysUntil(a.expiry)-daysUntil(b.expiry)),[cards,today])
  const featured=live.filter(c=>/^(swiggy|zomato|blinkit|zepto|bigbasket|flipkart|myntra|amazon)\b/i.test(c.brand))
  const pick=featured.length?featured[day%featured.length]:live[0]
  const slides=[
    {tag:hi?'आपके सारे':'ALL YOUR',label:hi?'गिफ्ट कार्ड':'GIFT CARDS',title:hi?'एक जगह':'in one place',cta:cards.length?(hi?'वाउचर देखें':'Open Shelf'):(hi?'कार्ड जोड़ें':'Add a card'),action:()=>cards.length?go('all'):add()},
    {tag:hi?'उपलब्ध बैलेंस':'USABLE BALANCE',label:money(value),title:hi?'खर्च के लिए':'Ready to spend',cta:hi?'कार्ड देखें':'View cards',action:()=>go('all')},
    {tag:hi?'अगले 7 दिन':'NEXT 7 DAYS',label:due.length?money(due.reduce((n,c)=>n+c.value,0)):(hi?'सब ठीक':'ALL CLEAR'),title:due.length?(hi?'जल्द खत्म':'Expiring soon'):(hi?'कोई जल्दी नहीं':'No rush'),cta:due.length?(hi?'हफ़्ता देखें':'Check the week'):(hi?'वाउचर देखें':'Open Shelf'),action:()=>go(due.length?'soon':'all')},
    pick?{tag:hi?'आपका वाउचर':'YOUR VOUCHER',label:pick.brand,title:money(pick.value),cta:hi?'वाउचर देखें':'View voucher',action:()=>open(pick.id)}
    :{tag:hi?'एक स्कैन':'ONE SCAN',label:hi?'वाउचर':'VOUCHERS',title:hi?'जोड़ें':'Add in seconds',cta:hi?'कार्ड जोड़ें':'Add a card',action:add}
  ]
  const s=slides[index]
  const {items,colors,pattern}=artwork(day,index,index===3?pick?.brand??'':'')
  const [deep,mid,pop,tag]=colors
  useEffect(()=>{
    const app=hero.current?.closest<HTMLElement>('.app')
    const chrome=(window as Window & {CrateChrome?:{tint:(color:string)=>void}}).CrateChrome
    if(!app||app.dataset.page!=='home')return
    app.style.setProperty('--cap',deep)
    chrome?.tint(deep)
    return ()=>{
      app.style.removeProperty('--cap')
      queueMicrotask(()=>{if(!app.style.getPropertyValue('--cap'))chrome?.tint('')})
    }
  },[deep])
  return <header ref={hero} className="showcase" data-slide={index} data-pattern={pattern} data-scene={index} style={{'--deep':deep,'--mid':mid,'--tag':tag,'--pop':pop} as React.CSSProperties} lang={hi?'hi':'en'}>
    <div className="scene-back" aria-hidden="true" key={'scene'+index}/>
    <div aria-hidden="true" className="stage-light" key={'light'+index}/>
    <svg className="spark-lines" aria-hidden="true" viewBox="0 0 360 210" preserveAspectRatio="none">
      <path d="M72 62l13 8m-8-19 12 14M285 58l-10 11m20 0-16 7M57 115q-23-15-25-2t18 4q9-15-27-28M300 122q30-28 27-13t-18-1q5-17 32-15" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"/>
      {[20,78,106,248,289,337].map((x,i)=><path key={x} transform={'translate('+x+' '+[80,19,163,165,18,78][i]+')'} fill="#ffedab" d="M0-8Q1-1 7 0Q1 1 0 8Q-1 1-7 0Q-1-1 0-8"/>)}
    </svg>
    {search}
    {!searching && <div className="showcase__stage" role="region" aria-label={hi?'वॉलेट की जानकारी':'Wallet highlights'}
      onTouchStart={e=>{const p=e.touches[0];start.current=e.touches.length===1?[p.clientX,p.clientY]:null}}
      onTouchMove={e=>{
        const origin=start.current
        if(!origin)return
        if(e.touches.length!==1){resetDrag(e.currentTarget);return}
        const dx=e.touches[0].clientX-origin[0],dy=e.touches[0].clientY-origin[1]
        if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8){resetDrag(e.currentTarget);return}
        if(Math.abs(dx)<5)return
        e.currentTarget.classList.add('dragging')
        e.currentTarget.style.setProperty('--drag',Math.max(-68,Math.min(68,dx*.42))+'px')
      }}
      onTouchCancel={e=>resetDrag(e.currentTarget)}
      onTouchEnd={e=>{
        const origin=start.current
        resetDrag(e.currentTarget)
        if(!origin)return
        const dx=e.changedTouches[0].clientX-origin[0],dy=e.changedTouches[0].clientY-origin[1]
        if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5) choose((index+(dx<0?1:3))%4)
      }}
      onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();choose((index+(e.key==='ArrowRight'?1:3))%4)}}}>
      <div className="showcase__art food-stage" key={"art"+index} aria-hidden="true">
        {items.map((name,i)=><img key={i} className={'prop'+i} src={'/props/'+name+'.webp'} alt="" draggable={false}/>)}

      </div>
      <h1 key={"headline"+index} aria-live="off" aria-atomic="true"><small>{s.tag}</small> <em className={s.label.length>10?'long':''}>{s.label}</em> <strong className={index===3 && pick && s.title.length>9?'compact-amount':''}>{s.title}</strong></h1>
      <button className="showcase__go" onClick={s.action}>{s.cta} <span aria-hidden="true">›</span></button>
      <div className="showcase__dots">{slides.map((slide,i)=><button key={i} aria-label={slide.title} aria-pressed={i===index} onClick={()=>choose(i)}/>)}</div>
    </div>}
  </header>
}
