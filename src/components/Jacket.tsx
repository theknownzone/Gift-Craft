/** A shared opening point joins the two curved rails to the locked chain. */
export function Jacket({p,id}:{p:number,id:string}){
  const x=17+286*p
  const gap=24*Math.min(1,p*1.6)
  const metal='url(#'+id+'alloy)'
  return <svg className="jacket" viewBox="0 0 320 76" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id={id+'alloy'} x2=".25" y2="1">
        <stop stopColor="#fff4cc"/><stop offset=".28" stopColor="#c59750"/><stop offset=".5" stopColor="#fff2c1"/><stop offset=".86" stopColor="#ac7837"/><stop offset="1" stopColor="#694422"/>
      </linearGradient>
      <linearGradient id={id+'brass'} x1="0" x2="1" y1=".15" y2=".4">
        <stop stopColor="#613819"/><stop offset=".12" stopColor="#edb970"/><stop offset=".22" stopColor="#fff9dd"/><stop offset=".35" stopColor="#c17b30"/><stop offset=".69" stopColor="#935421"/><stop offset=".83" stopColor="#ffda92"/><stop offset=".93" stopColor="#fff4cb"/><stop offset="1" stopColor="#824413"/>
      </linearGradient>
      <linearGradient id={id+'cloth'} x2="0" y2="1">
        <stop stopColor="#414259"/><stop offset=".48" stopColor="#151423"/><stop offset="1" stopColor="#37384b"/>
      </linearGradient>
      <pattern id={id+'weave'} width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4 4 0" stroke="#fff" opacity=".06"/></pattern>
    </defs>
    <rect width="320" height="76" fill="#ffeac0"/>
    <path d="M0 38H320" stroke="#986436" opacity=".42" strokeDasharray="3 4" strokeWidth="2"/>
    {[-1,1].map(s=>{
      const y=38+s*gap
      const rail='M0 '+y+' Q'+x*.52+' '+y+' '+x+' 38 H320'
      const fabric=rail+' V'+(s>0?76:0)+' H0 Z'
      return <g key={s}>
        <path d={fabric} fill={'url(#'+id+'cloth)'}/>
        <path d={fabric} fill={'url(#'+id+'weave)'}/>
        <path d={rail} transform={'translate(0 '+s*12+')'} stroke="#c7bdd6" opacity=".55" fill="none" strokeDasharray="4 3"/>
        <path d={rail} transform={'translate(0 '+s*4+')'} stroke="#08070f" strokeWidth="9" fill="none"/>
        <path d={rail} transform={'translate(0 '+s*3+')'} stroke="#e1b36b" strokeWidth="7" fill="none" strokeDasharray="3.7 4.3" strokeDashoffset={s*2}/>
        <path d={rail} transform={'translate(0 '+s*5+')'} stroke="#fff2c1" strokeWidth="1.6" fill="none" strokeDasharray="3.7 4.3" strokeDashoffset={s*2}/>
      </g>
    })}
    <g transform={'translate('+x+' 38)'} stroke="#2e211b" strokeWidth="1.6">
      <path d="M-14 -14Q-16 0 -14 14L10 10Q16 0 10 -10Z" fill={metal}/>
      <rect x="-9" y="-7" width="16" height="14" rx="5" fill="#59432b"/>
      <g transform={'rotate('+Math.sin(p*Math.PI)*39+')'}>
        <rect x="-6" y="-3" width="12" height="12" rx="4" fill={metal}/>
        <path d="M-6 5Q0 3 6 5L9 28Q9 35 0 35Q-9 35-9 28ZM-4 17L-5 27Q0 32 5 27L4 17Z" fillRule="evenodd" fill={'url(#'+id+'brass)'} strokeWidth="1"/>
        <path d="M-6 10L-8 28Q-7 35 3 33M-3 16H4L5 26" fill="none" stroke="#fff1be" strokeWidth=".9"/>
        <rect x="-3.5" y="7" width="7" height="5" rx="2" fill={metal} strokeWidth=".7"/>
      </g>
    </g>
  </svg>
}
