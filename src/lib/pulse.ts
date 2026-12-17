import type {GiftCard} from '../types.ts'
import {daysUntil} from './cards.ts'

export function usable(cards:GiftCard[],query=''){
  const q=query.toLowerCase().trim()
  return cards.filter(c=>c.status==='active' && c.value>0 && daysUntil(c.expiry)>=0 && c.brand.toLowerCase().includes(q))
    .sort((a,b)=>daysUntil(a.expiry)-daysUntil(b.expiry)||b.value-a.value)
}

export function pulse(cards:GiftCard[],now=new Date()){
  const days=Array<number>(new Date(now.getFullYear(),now.getMonth()+1,0).getDate()).fill(0)
  let discount=0, priced=0
  for(const c of cards){
    if(c.paid!=null && c.paid>=0 && c.originalValue>0 && c.paid<=c.originalValue){
      discount+=c.originalValue-c.paid
      priced++
    }
    for(const s of c.spends??[]){
      const d=new Date(s.at.length===10?s.at+'T00:00:00':s.at)
      if(d<=now && d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear()) days[d.getDate()-1]+=s.amount
    }
  }
  return {days,discount,priced}
}
