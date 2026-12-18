import type { GiftCard, Settings } from '../types'
import { isoToday, money } from './cards.ts'

declare global {
  interface Window {
    CrateAlerts?: {
      allowed():boolean
      request():void
      settings?():void
      test():boolean
      schedule(plan:string,from:number,to:number):void
    }
  }
}
const SENT_KEY='card-crate.notified.v1'
export function allowed(){
  if(typeof window!=='undefined' && window.CrateAlerts)return window.CrateAlerts.allowed()
  return typeof Notification!=='undefined' && Notification.permission==='granted'
}
export function inQuietHours(settings:Settings,now=new Date()){
  const q=settings.quietHours
  if(!q||q.from===q.to)return false
  const hour=now.getHours()
  return q.from<q.to?hour>=q.from&&hour<q.to:hour>=q.from||hour<q.to
}
export type Reminder={key:string;card:GiftCard;days:number;title:string;body:string}
function history():Record<string,string>{
  try{return JSON.parse(localStorage.getItem(SENT_KEY)??'{}')??{}}catch{return {}}
}
function funded(c:GiftCard){
  return c.status==='active' && (c.value>0 || c.amountUnknown===true) && !c.noExpiry && /^\d{4}-\d{2}-\d{2}$/.test(c.expiry) && isoToday(new Date(c.expiry+'T12:00:00'))===c.expiry
}
// Native storage gets only daily counts, never brand, balance, code or PIN.
export function reminderPlan(cards:GiftCard[],s:Settings,now=new Date()){
  const plan:Record<string,number>={}
  const today=isoToday(now)
  if(!s.notifications)return plan
  for(const c of cards){
    if(!funded(c)||c.expiry<today)continue
    for(const offset of new Set(s.reminderDays)){
      if(!Number.isInteger(offset)||offset<0||offset>365)continue
      const d=new Date(c.expiry+'T12:00:00')
      d.setDate(d.getDate()-offset)
      const date=isoToday(d)
      if(date>=today)plan[date]=(plan[date]??0)+1
    }
  }
  return plan
}
export function dueReminders(cards:GiftCard[],s:Settings,now=new Date()):Reminder[]{
  const today=isoToday(now),sent=history()
  return cards.flatMap(card=>{
    if(!funded(card))return []
    const days=(Date.parse(card.expiry)-Date.parse(today))/86400000
    if(days<0||!s.reminderDays.includes(days))return []
    const key=card.id+':'+card.expiry+':'+days
    if(sent[key]===today)return []
    return [{card,key,days,title:days===0?card.brand+' expires today':card.brand+' expires in '+days+' day'+(days===1?'':'s'),
      body:card.amountUnknown?'Check your voucher balance.':money(card.value)+' remaining. Open your shelf to use it.'}]
  })
}
export async function registerServiceWorker():Promise<ServiceWorkerRegistration|null>{
  if(typeof navigator==='undefined'||!('serviceWorker' in navigator)||location.hostname==='appassets.androidplatform.net')return null
  try{return await navigator.serviceWorker.register('/sw.js')}catch{return null}
}
export async function askNotificationPermission():Promise<boolean>{
  if(allowed())return true
  if(typeof window!=='undefined'&&window.CrateAlerts){
    return new Promise(resolve=>{
      const finish=()=>{clearTimeout(id);window.removeEventListener('crate-permission',finish);resolve(allowed())}
      const id=window.setTimeout(finish,60000)
      window.addEventListener('crate-permission',finish)
      window.CrateAlerts!.request()
    })
  }
  try{return typeof Notification!=='undefined' && (await Notification.requestPermission())==='granted'}catch{return false}
}
async function show(title:string,body:string,tag:string){
  try{
    const options={body,tag,icon:'/crato-192.png'}
    const registration=await navigator.serviceWorker?.getRegistration()
    if(registration?.active)await registration.showNotification(title,options)
    else new Notification(title,options)
    return true
  }catch{return false}
}
export async function sendTestNotification(){
  if(!await askNotificationPermission())return false
  if(window.CrateAlerts)return window.CrateAlerts.test()
  return show('Card Crate · test','Expiry reminders are ready.','card-crate-test')
}
let sending=false
export async function fireReminders(cards:GiftCard[],settings:Settings):Promise<number>{
  if(typeof window!=='undefined' && window.CrateAlerts){
    const q=settings.quietHours
    window.CrateAlerts.schedule(JSON.stringify(reminderPlan(cards,settings)),q?.from??0,q?.to??0)
    return 0
  }
  if(sending||!settings.notifications||!allowed()||inQuietHours(settings))return 0
  const due=dueReminders(cards,settings)
  if(!due.length)return 0
  sending=true
  try{
    const today=isoToday()
    const group=due.length>1||settings.privacyMode
    const title=group?'Card Crate · Expiry reminder':due[0].title
    const body=group?due.length+' voucher'+(due.length===1?' needs':'s need')+' attention. Open your shelf.':due[0].body
    if(!await show(title,body,'card-crate-expiry-'+today))return 0
    const record=Object.fromEntries(Object.entries(history()).filter(([,v])=>v===today))
    for(const r of due)record[r.key]=today
    try{localStorage.setItem(SENT_KEY,JSON.stringify(record))}catch{/* storage unavailable */}
    return due.length
  }finally{sending=false}
}
export async function notifySaved(saved:number,settings:Settings,total=0){
  if(saved<=0||!settings.notifications||!allowed()||inQuietHours(settings)||window.CrateAlerts)return false
  return show(saved===1?'1 voucher added':saved+' vouchers added',total>0?total+' in the crate now.':'Ready to use.','card-crate-import')
}
