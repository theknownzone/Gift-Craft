export const INTRO_AUDIO = '/pocket/score.m4a'
export const INTRO_DURATION = 35000
export const INTRO_STAGES = [0, 6350, 11250, 15000, 18420, 21450, 27400, 30000] as const
export const LANDING_SECONDS = .30
export function stageAt(ms:number) {
  return INTRO_STAGES.reduce<number>((index,start,i) => ms >= start ? i : index,0)
}

export const INTRO_IMAGES: Record<string,string> = {
  ...Object.fromEntries(Array.from({length:12},(_,i)=>['n'+i,'/pocket/n'+i+'.webp'])),
  ...Object.fromEntries(['head','row3','row9','row19','row21','row23'].map(k=>[k,'/pocket/'+k+'.png'])),
  ...Object.fromEntries(['blinkit','fk','zepto','play','bms'].map(k=>[k,'/brand/'+k+'.png'])),
  cblinkit: '/covers/blinkit.webp',
}
export const INTRO_FONTS = {
  I:'/pocket/inter.ttf', H:'/pocket/caveat.woff2', T:'/pocket/ibm-plex-mono.woff2', G:'/fonts/gabarito.woff2',
}
