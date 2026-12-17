import { sound } from '../lib/feedback'
import { useMemo, useRef, type ReactNode } from 'react'
import { money, daysUntil } from '../lib/cards'
import type {GiftCard,View} from '../types'

type Props = {
  cards:GiftCard[]
  value:number
  hi:boolean
  index:number
  select:(i:number)=>void
  search:ReactNode
  searching:boolean
  go:(view?:View)=>void
  add:()=>void
}
export function Showcase({cards,value,hi,index,select,search,searching,go,add}:Props){
  const choose = (next:number) => {
    if (next === index) return
    sound('swipe')
    select(next)
  }
  const start=useRef<[number,number]|null>(null)
  const due=useMemo(()=>cards.filter(c=>c.status==='active' && c.value>0 && daysUntil(c.expiry)>=0 && daysUntil(c.expiry)<7),[cards])
  const slides=[
    {tag:hi?'आपके सारे':'ALL YOUR',label:hi?'गिफ्ट कार्ड':'GIFT CARDS',title:hi?'एक जगह':'in one place',cta:cards.length?(hi?'वाउचर देखें':'Open Shelf'):(hi?'कार्ड जोड़ें':'Add a card'),action:()=>cards.length?go('all'):add(),left:'crate',right:'pink',top:'rupee'},
    {tag:hi?'उपलब्ध बैलेंस':'USABLE BALANCE',label:money(value),title:hi?'खर्च के लिए':'Ready to spend',cta:hi?'कार्ड देखें':'View cards',action:()=>go('all'),left:'tickets',right:'coins',top:'rupee'},
    {tag:hi?'अगले 7 दिन':'NEXT 7 DAYS',label:due.length?money(due.reduce((n,c)=>n+c.value,0)):(hi?'सब ठीक':'ALL CLEAR'),title:due.length?(hi?'जल्द खत्म':'Expiring soon'):(hi?'कोई जल्दी नहीं':'No rush'),cta:due.length?(hi?'हफ़्ता देखें':'Check the week'):(hi?'वाउचर देखें':'Open Shelf'),action:()=>go(due.length?'soon':'all'),left:'pink',right:'clock',top:'tickets'}
  ]
  const s=slides[index]
  return <header className="showcase" data-slide={index} lang={hi?'hi':'en'}>
    {search}
    {!searching && <div className="showcase__stage" role="region" aria-label={hi?'वॉलेट की जानकारी':'Wallet highlights'}
      onTouchStart={e=>{const p=e.touches[0];start.current=e.touches.length===1?[p.clientX,p.clientY]:null}}
      onTouchCancel={()=>{start.current=null}}
      onTouchEnd={e=>{
        const origin=start.current
        start.current=null
        if(!origin)return
        const dx=e.changedTouches[0].clientX-origin[0],dy=e.changedTouches[0].clientY-origin[1]
        if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5) choose((index+(dx<0?1:2))%3)
      }}
      onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();choose((index+(e.key==='ArrowRight'?1:2))%3)}}}>
      <div className="showcase__art" key={"art"+index} aria-hidden="true">
        {[s.left,s.right,s.top].map((name,i)=><img key={i} className={'prop'+i} src={'/props/'+name+'.webp'} alt="" draggable={false}/>)}
        <i>✦</i><i>✦</i>
      </div>
      <h1 key={"headline"+index} aria-live="polite" aria-atomic="true"><small>{s.tag}</small> <em className={s.label.length>10?'long':''}>{s.label}</em> <strong>{s.title}</strong></h1>
      <button className="showcase__go" onClick={s.action}>{s.cta} <span aria-hidden="true">›</span></button>
      <div className="showcase__dots">{slides.map((slide,i)=><button key={i} aria-label={slide.title} aria-pressed={i===index} onClick={()=>choose(i)}/>)}</div>
    </div>}
  </header>
}
