/* From Uiverse.io by Lakshay-art - https://uiverse.io/Lakshay-art/curvy-earwig-22
MIT License, Copyright (c) Lakshay-art (Lakshay Gupta) */
import { useId } from 'react'
import './walletGlow.css'

export function WalletGlow({filter,label}:{filter:()=>void;label:string}){
  const id=useId()
  return <>
    <span aria-hidden="true" className="wg-grid"/>
    {['halo','dark','dark','dark','white','edge'].map((name,i)=>
      <span key={i} aria-hidden="true" className={'wg-layer wg-'+name}/>)}
    <span className="wg-mask" aria-hidden="true"/>
    <span className="wg-pink" aria-hidden="true"/>
    <span className="wg-frame" aria-hidden="true"/>
    <button className="wg-filter" type="button" onClick={filter} aria-label={label} title={label}>
      <svg width="27" height="27" viewBox="4.8 4.56 14.832 15.408" fill="none" aria-hidden="true">
        <path d="M8.16 6.65H15.83C16.47 6.65 16.99 7.17 16.99 7.81V9.09C16.99 9.56 16.7 10.14 16.41 10.43L13.91 12.64C13.56 12.93 13.33 13.51 13.33 13.98V16.48C13.33 16.83 13.1 17.29 12.81 17.47L12 17.98C11.24 18.45 10.2 17.92 10.2 16.99V13.91C10.2 13.5 9.97 12.98 9.73 12.69L7.52 10.36C7.23 10.08 7 9.55 7 9.2V7.87C7 7.17 7.52 6.65 8.16 6.65Z" stroke="#d6d6e6" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
    <svg aria-hidden="true" className="wg-search" width="24" height="24" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" fill="none">
      <circle stroke={'url(#'+id+')'} r="8" cy="11" cx="11"/>
      <path stroke={'url(#'+id+'l)'} d="M22 22l-5.35-5.35"/>
      <defs>
        <linearGradient id={id} gradientTransform="rotate(50)"><stop stopColor="#f8e7f8"/><stop stopColor="#b6a9b7" offset="50%"/></linearGradient>
        <linearGradient id={id+'l'}><stop stopColor="#b6a9b7"/><stop stopColor="#837484" offset="50%"/></linearGradient>
      </defs>
    </svg>
  </>
}
