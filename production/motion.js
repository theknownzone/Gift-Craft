// Shared drawing code for the in-app canvas and the optional export studio.
// Each mounted intro owns its clock, context, grain and path cache.
export function makeScene(cv,I,NeoMatrix) {
const c=cv.getContext('2d',{alpha:false})
if(!c) throw new Error('Canvas unavailable')
let pi=Math.PI, sin=Math.sin,cos=Math.cos,abs=Math.abs,W='#fffaf3',A='#ffb04d',Y='#ffdc52',K='#111018',P='#ad99ff',G='#71ecac',M='#b6b1c9'
let t,margin=0
const paths = new Map()
function geometry(d){
 if(!paths.has(d)){
  const p=document.createElementNS('http://www.w3.org/2000/svg','path')
  p.setAttribute('d',d)
  paths.set(d,p)
 }
 return paths.get(d)
}
const cl=x=>Math.max(0,Math.min(x,1)),u=(a,d=0.5)=>cl((t-a)/d),e=(a,d)=>{let x=u(a,d);return x*x*(3-2*x)},b=(a,d=.45)=>{let x=1-u(a,d);return 1+1.65*x*x-2.65*x*x*x},mix=(a,b,k)=>a+(b-a)*k
function at(x,y,s,r,fn,alpha=1,w=1,sk=0){if(s<=0||alpha<=0)return;c.save();c.translate(x,y);c.rotate(r);c.transform(s*w,sk*s,0,s,0,0);c.globalAlpha*=cl(alpha);fn();c.restore()}
function rect(x,y,w,h,r,col,stroke,l=1){c.beginPath();c.roundRect(x,y,w,h,r);if(col){c.fillStyle=col;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}}
function grad(a,z,x=0,y=0,w=0,h=135){let g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,a);g.addColorStop(1,z);return g}
function glow(x,y,r,color){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function txt(str,x,y,z=16,col=W,al='center',font='I',max=350){c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.font=z+'px '+font;c.fillText(str,x,y,max)}
function path(d,col,w=2){c.lineJoin=c.lineCap='round';c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(d))}
function pic(k,x,y,w,h=w,r=0){c.save();rect(x,y,w,h,r);c.clip();c.drawImage(I[k],x,y,w,h);c.restore()}
function pill(s,x,y,w,bg,fg,h=26,z=12){rect(x-w/2,y-h/2,w,h,h/2,bg);txt(s,x,y+1,z,fg)}
function star(x,y,r,col){at(x,y,r,.13*sin(t*3+x),()=>{c.fillStyle=col;c.fill(new Path2D('M0 -1 Q.09 -.1 .82 0 Q.09 .1 0 1 Q-.09 .1 -.82 0 Q-.09 -.1 0 -1'))})}
function tap(x,y,a){let k=u(a,.47);if(k>0&&k<1)at(x,y,1,0,()=>{rect(-9,-9,18,18,9,W);let r=10+28*k;rect(-r,-r,2*r,2*r,r,null,W,1.7)},1-k)}
function ink(x,y,a,w,col=A){at(x,y,u(a,.32),0,()=>path('M0 0 Q'+w*.42+' -8 '+w+' -4 Q'+w*.67+' -3 13 4',col,2.6))}
const brands=['blinkit','fk','zepto','play','bms'],names=['Blinkit','Flipkart','Zepto','Google Play','BookMyShow'],sums=[500,500,250,30,100]
function frame(fn){
 rect(-149,-303,298,606,48,grad('#efeaf9','#373647',-148,0,290,20),'#ccc8d8',1)
 rect(-146,-301,292,602,46,'#050608');c.save();rect(-140,-295,280,590,41);c.clip();rect(-140,-295,280,590,0,'#1b1922');fn()
 rect(-40,-288,80,20,14,'#050507');rect(-43,285,86,4,2,W);c.restore()
}
function row(i){
 rect(-129,-74,258,150,10,'#262531','#443f60')
 pic('row'+[21,19,9,3,23][i],-129,-74,258,61,9)
 txt('Online voucher',-115,7,10,'#efac99','left','G');txt('Purchased  ✓',113,7,10,G,'right','G')
 rect(-114,24,228,.6,0,'#453f60');pill('Rate Outlet',-61,49,103,'#201f2b',W,28,10);pill('Buy Vouchers',55,49,107,'#373353','#d4cfff',28,10)
}
const navy='#14284a',blue='#164ad6',red='#e84430',cream='#fffdf2',mint='#bcf2cb',gold='#ffda3d'
const cyan='#6cf5ff',coral='#ff837d',snow='#fffcf2'
function hand(s,x,y,z=28,r=-.09,col=cyan){at(x,y,1,r,()=>txt(s,0,0,z,col,'center','H'))}
function mono(s,x,y,col=navy,z=10,al='center'){txt(s,x,y,z,col,al,'T')}
function line(d,col=blue,w=2,k=1){
 if(k<=0)return
 c.save();if(k<1){let p=geometry(d);let l=p.getTotalLength();c.setLineDash([l*k,l+3])}path(d,col,w);c.restore()
}
function stroke(x,y,r,a,col=red){at(x,y,r/100,0,()=>line('M60 -37 C-84 -66 -147 13 -67 35 S136 16 93 -23 Q68 -44 -33 -32',col,3,e(a,.43)))}
function tape(x,y,r){at(x,y,1,r,()=>{rect(-39,-10,78,20,0,'#f6dd8dbf');for(let i=-38;i<39;i+=4)rect(i,-10,.6,20,0,'#dfad4f56')})}
function paper(x,y,w,h,r=11,bg=cream){
 rect(x+3,y+5,w,h,r,'#0506198f');rect(x+1.4,y+2,w,h,r,navy);rect(x,y,w,h,r,bg,'#fff7e8cb',1.2)
}
function cursor(x,y,a,s=1){
 let v=u(a,.33);at(x,y,s*(1-.22*sin(pi*v)),.1,()=>{
 if(v>0&&v<1)at(0,0,1,0,()=>{let z=29*v;rect(-z,-z,z*2,z*2,z,null,blue,2)},1-v)
 let d='M0 0 L5 28 L12 20 L21 31 L26 27 L17 16 L27 13 Z'
 path(d,cream,4);c.fillStyle=blue;c.fill(new Path2D(d));path(d,navy,1)
 })
}
function eyes(i){
 let f=['idle','curious','curious','question','wink','scanning','excited','celebrate','love','idle','saved','curious'][i]
 let blink=Math.max(0,...[11.74,13.53,22.31,30.51,32.31].map(a=>1-abs(t-a)/.09))
 let gaze=i===1?-1:i===2?1:i===11?-1+e(31.34,.6):sin(t*3.5)*.23
 let pixels=NeoMatrix.cratoFrame(f,{time:t*1000,gaze,gazeY:i===11||i===6?-1:.25*sin(6*t),blink})
 let col=i===8?'#ff7fa4':i===7||i===10?'#97ffd8':'#75edff'
 rect(-51,-19,102,51,6,'#0b111f')
 glow(0,6,43,col+'20')
 c.save();c.shadowBlur=5;c.shadowColor=col
 for(let j=0;j<1152;j++){if(pixels[j]){let x=(j%48-23.5)*2.11,y=6.5+(Math.floor(j/48)-11.5)*2.11;rect(x-.91,y-.91,1.84,1.84,.6,col)}}
 c.restore()
}
function neo(i,x,y,s,r=0,card=false){
 at(x,y,s,r,()=>{
 pic('n'+i,-100,-109,200,218);eyes(i)
 if(card){
 let k=e(31.36,.93)
 at(-70*(1-k),-188+143*k,.54-.13*k,-.25*(1-k),()=>{voucher(false);pill('Expires today',70,41,131,navy,W,34,15)},1*(1-e(32.07,.22)))
 c.save();rect(-100,-53,200,164,0);c.clip();pic('n'+i,-100,-109,200,218);eyes(i);c.restore()
 }
 })}
function voucher(old=false){
 paper(-144,-77,288,154,17,gold)
 c.save();rect(-144,-77,288,154,17);c.clip()
 for(let j=0;j<22;j++)line('M'+(j*7-65)+' 90 q125 -25 154 -185','#ffffff65',.88)
 pic('cblinkit',36,-13,108,96,12);c.restore()
 pic('blinkit',-129,-63,41,41,10);txt('Blinkit',-80,-44,18,navy,'left')
 mono('GIFT CARD',82,-44,navy,12)
 txt('₹500',-127,6,45,navy,'left');mono(old?'•••• 0421':'•••• 0500',-123,50,navy,14,'left')
}
let grain=document.createElement('canvas');grain.width=grain.height=360
let gc=grain.getContext('2d'),g=gc.createImageData(360,360),seed=123
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
for(let j=0;j<g.data.length;j+=4){let v=rnd()*25;g.data.set([188,205,254,v*.58],j)}
gc.putImageData(g,0,0)
for(let j=0;j<1590;j++){gc.fillStyle='#7c58200c';gc.fillRect(rnd()*360,rnd()*360,rnd()*6,.9)}
let pattern=c.createPattern(grain,'repeat')
function sheet(){
 rect(0,-160,360,960,0,grad('#081426','#090720',0,0,342,650))
 const hues=[[0,'#2741c0','#5d228e'],[5.2,'#2741c0','#5d228e'],[6.4,'#712592','#a1204f'],[9.6,'#471b73','#6b234e'],[11.36,'#174068','#144462'],[14.9,'#3c2289','#9b4014'],[17.5,'#272679','#125171'],[21.8,'#135d6c','#352498'],[25.5,'#0c5668','#382595'],[28.86,'#491c75','#973643'],[31.2,'#24245a','#943029'],[33,'#722343','#b33a17'],[36,'#722343','#b33a17']]
 let i=hues.findIndex(v=>v[0]>t),a=hues[i-1],m=hues[i],k=e(a[0],m[0]-a[0])
 function hue(j){return '#'+[1,3,5].map(o=>Math.round(mix(parseInt(a[j].slice(o,o+2),16),parseInt(m[j].slice(o,o+2),16),k)).toString(16).padStart(2,'0')).join('')+'c0'}
 glow(17+55*sin(t*.74),153,344,hue(1));glow(337+43*sin(t*.86),476,345,hue(2))
 glow(181,277,206,'#6564dd2a')
 let q=e(4.2,.7)-e(5.4,.9)+e(11,.6)-e(12.06,.69)+e(25,.76)-e(27.1,.6)
 let dx=-260*e(5.17,.92)-390*e(10.58,.96)-380*e(17.3,1.08)-480*e(27.2,.76)
 let dy=-312*e(8.1,.83)-380*e(14.41,.82)-425*e(21.19,.78)-365*e(29.72,.87)
 at(180,320,1+.35*q,.012*sin(t*.72),()=>{
 let x=dx%90,y=dy%90
 for(let j=-28;j<=28;j++){let z=j*18,k=j%5?'#8bb8ff25':'#89ceff46'
 rect(z+x,-510,.65,1020,0,k);rect(-410,z+y,820,.65,0,k)}
 rect(-160+x,-500,1,1000,0,'#ff738a65')
 rect(-430,-540,860,1080,0,pattern)
 })
 for(let i=0;i<2;i++){let x=18+324*i;line('M'+x+' 95 v14 m-7 -7 h14','#b4ecffc5',1);line('M'+x+' 534 v14 m-7 -7 h14','#b4ecffc5',1)}
}
function opening(){
 let k=e(1.41,.93),h=e(2.52,.86),z=e(3.89,1.13),out=e(5.18,.88)
 let scroll=254+77*e(2.33,.56)+640*e(2.82,1.16)-130*e(4,1.07)
 at(180-355*out,373+112*(1-k)+23*z,.71+.68*(1-k)+.16*h+.31*z,-.17+.23*k-.12*h+.07*z,()=>frame(()=>{
 rect(-140,-295,280,46,0,'#9782fd');pic('head',-140,-269,280,87.5)
 c.save();rect(-140,-181,280,475,0);c.clip()
 ;[3,1,0,4,1,0,2,3].forEach((i,j)=>{
 let y=-93+j*166-scroll
 if(y> -264&&y<372)at(0,y,1,0,()=>{
 row(i)
 if(i===0){pill(j==2?'•••• 0500':'•••• 0421',-69,7,99,gold,navy,24,13)
 if(j==5&&t>4.32)rect(-129,-74,258,150,11,null,gold,2.6)}
 })})
 c.restore()
 }),k*(1-out))
 at(176,115-80*h,1,-.055,()=>{
 hand('Where’s my',-95,-12,24,-.09)
 txt('₹500?',57,5,54,snow);stroke(57,9,79,1.99)
 },e(1.76,.41)*(1-h))
 at(307,411,1,.13,()=>{hand('wait!',-10,17,26);line('M-9 0 Q-9 -28 -39 -42 l15 0 m-15 0 l3 13',cyan,2,e(2.04,.41))},0)
 at(230+66*(1-z),239+116*(1-z),1,0,()=>cursor(0,0,4.97),e(3.99,.51)*(1-out))
}
function lost(){
 let k=b(5.18,.79),f=e(8.2,.8)
 at(180+359*(1-k),297-265*f,.99-.41*f,-.09+.42*f,()=>{
 voucher(true);tape(-81,-78,-.07)
 at(45,31,b(6.33,.33),-.19,()=>{rect(-74,-25,148,50,5,cream,red,3);mono('EXPIRED',0,1,red,27)})
 },1-f)
 at(180,432,b(6.41,.52),0,()=>{
 hand('Expired?!',0,0,50,-.09,coral);ink(-64,31,6.8,136,red)
 },1-e(7.77,.44))
 at(180,432,b(7.98,.36),0,()=>hand('Wrong one.',0,0,39),1-e(8.57,.37))
 let q=e(10.52,.84)
 for(let j=0;j<8;j++){
 let v=e(8.34+j*.12,.61)
 at(180+(j%2?1:-1)*(42+393*q),711-v*(618-j*60),.74,(j%2?1:-1)*.15,()=>{row([1,3,4,2][j%4]);tape(44,-74,.17)},v*.91)
 }
 at(180,322,1+.1*sin(pi*u(9.31,.46)),-.07,()=>{
 paper(-143,-65,286,130,2,'#fff191');tape(0,-64,.03)
 txt('Where did',0,-20,43,navy);hand('it go?',0,30,51,-.11,red);stroke(0,30,67,9.89)
 },e(9.23,.3)*(1-q))
}
function friend(){
 let f=e(10.81,.61),z=e(11.88,.71),out=e(14.26,.62),p=e(15.88,.58)
 at(180,309-113*z+40*out-131*p,1.94-1.05*z+.21*out-.67*p,.05*sin(t*4),()=>{
 neo(t<11.58?1:t<11.96?2:t<12.65?3:t<13.96?0:t<14.53?4:7,0,0,1)
 },f*(1-e(16.15,.34)))
 if(t<14.92){
 ;[['What if',12.09],['you only had to',12.5],['scroll once?',13.19]].forEach(([s,a],j)=>{
 at(180+69*(1-b(a,.49)),324+j*51,1,0,()=>{
 if(j===2){rect(-148,-16,298*e(a,.36),41,1,gold);hand(s,0,0,51,-.038,blue)}
 else txt(s,0,0,j===0?44:34,snow)},e(a,.27)*(1-out))
 })
 line('M81 214 Q21 225 48 294 L36 282 M48 294 l6 -17',cyan,2,e(12.28,.57)*(1-out))}
 at(180,387-269*p,b(14.72,.54)*(1-.45*p),0,()=>{
 txt('Card Crate',0,0,54,snow)
 ink(-131,34,15.11,271,red)
 },1-e(16.03,.54))
}
function receipt(){
 let k=e(15.72,.76),h=e(17.35,.78),g=e(18.43,.71),p=e(21.14,.65)
 at(180-322*h,868-524*k,.76,-.064+.15*h,()=>frame(()=>{
 rect(-140,-295,280,590,0,cream)
 pill('●  REC',-82,-267,62,red,W,24)
 txt('Voucher details',0,-165,24,navy)
 at(0,-39,.88,0,()=>voucher())
 mono('DEMO  /  0500',0,72,blue,16)
 rect(-106,139,212,4,2,'#d9dbd8');rect(-106,139,212*u(16.2,1.4),4,2,red)
 rect(-22,189,44,44,22,null,red,2);rect(-11,200,22,22,4,red)
 }),k*(1-h))
 at(180,145,1,0,()=>hand('Pick your recording',0,0,35,-.06),h*(1-g))
 at(180+441*(1-h),323,1,-.06,()=>{
 rect(-543,-107,1086,214,0,navy)
 for(let j=-22;j<=22;j++)for(let m of [-1,1])rect(24*j,96*m-4,13,8,1,cream)
 for(let j=-2;j<=2;j++)at(j*204,0,.655,0,()=>{
 if(!j)voucher();else {paper(-142,-77,284,154,8,W);pic(brands[abs(j)],-118,-38,73,73,13);txt(names[abs(j)],41,0,27,navy)}
 })
 },h*(1-g))
 at(220,350,1,0,()=>cursor(0,0,18.49),h*(1-g))
 at(180,324-425*p,1,-.022,()=>{
 paper(-146,-186,292,383,4);tape(-52,-181,-.09)
 txt('Review cards',0,-141,28,navy)
 mono('04 VOUCHERS FOUND',0,-112,blue)
 for(let j=0;j<4;j++)at(40*(1-b(18.74+.16*j)),j*52-65,1,0,()=>{
 line('M-123 -24 H123','#8e9da6',.65);pic(brands[j],-122,-17,33,33,7)
 txt(names[j],-77,1,16,navy,'left');txt('₹'+sums[j],90,1,16,navy,'right')
 line('M101 0 l5 6 14 -17','#009565',2.8,e(19.4+j*.26,.27))
 },e(18.62+.2*j,.34))
 pill(t<21?'Save 4 vouchers':'Saved ✓',0,149,246,t<21?blue:mint,t<21?W:navy,45,17)
 cursor(74,159,20.91)
 },g*(1-p))
}
function dashboard(){
 let k=b(21.29,.68),h=e(22.94,.66),q=e(24.69,.71),out=e(27.35,.65)
 at(180,310-116*h-244*q,(.93-.1*h)*k,-.055+.09*h,()=>{
 paper(-156,-94,312,188,19,'#ffdfa4');mono('USABLE BALANCE',-132,-57,navy,12,'left')
 txt('₹'+Math.round(1280*e(21.7,1.22)).toLocaleString('en-IN'),-134,-13,41,navy,'left')
 txt('4 live cards',-130,20,14,navy,'left','G');neo(7,91,-21,.58)
 pill('Import vouchers',0,60,267,navy,W,38,16)
 },u(21.32,.48)*(1-q))
 at(180,146,1,.02,()=>{hand('All in one place.',0,0,37);line('M90 17 q39 20 29 54 l-10 -15 m10 15 l14 -12',red,2.4,e(22.08,.49))},u(21.91,.36)*(1-h))
 at(180+375*(1-h),364+234*q,.93,-.05,()=>{
 paper(-145,-60,290,120,12);mono('EXPIRING SOON',-122,-34,blue,12,'left');pic('blinkit',-123,-6,49,49,12)
 txt('Blinkit',-61,6,18,navy,'left');txt('Today',-61,30,15,red,'left')
 txt('₹500',123,18,25,navy,'right');stroke(-39,29,34,23.98)
 },1-q)
 at(180,495-315*q,.94+.064*q,0,()=>{
 paper(-150,-29,300,58,29);rect(-129,-8,14,14,7,null,blue,2);line('M-117 4 l8 9',blue)
 let word='Blinkit'.slice(0,Math.floor(u(26.13,1)*7));txt(word||'Search merchant or code',-97,1,word?22:16,navy,'left','G')
 if(t>25.55)rect(-96+c.measureText(word).width,-12,2,24,1,red)
 },h*(1-out))
 at(180,112,1,0,()=>hand('Search by brand',0,0,33),q*(1-out))
 ;[1,0,3,2].forEach((i,j)=>{
 let gone=i?e(26.27+j*.12,.56):0
 at(180+(j%2?1:-1)*381*gone,258+j*74+137*(1-q),.96,.31*gone,()=>{
 paper(-148,-28,296,56,12,i?cream:'#fff09d');pic(brands[i],-136,-19,38,38,8);txt(names[i],-82,0,17,navy,'left');txt('₹'+sums[i],126,0,18,navy,'right')
 },q*(1-out))
 })
 at(226-113*q+140*e(26.51,.8),486-296*q+143*e(26.51,.8),1,0,()=>cursor(0,0,t<26?25.6:27.35),h*(1-out))
}
function found(){
 let k=e(27.32,.58),z=e(28.89,.71),h=e(29.88,.76),out=e(31.1,.71)
 at(156-358*z,193+78*(1-k),.82,-.124,()=>{
 voucher(true);pill('Expired',74,43,97,red,W,32,15)
 },k)
 at(191-10*z-79*h,377-96*z-117*h,.98+.12*z-.52*h,.079-.12*z-.21*h,()=>{
 voucher(false);pill('Expires today',70,41,131,navy,W,34,15);stroke(68,41,76,29.13,red)
 },k*(1-e(31.32,.055)))
 at(180,519,1,-.04,()=>hand('Two cards. Same ₹500.',0,0,29),k*(1-z))
 at(180,428,1,0,()=>hand('Today?!',0,0,55,-.1,coral),z*(1-h))
}
function finish(){
 let f=e(29.87,.75),k=e(31.14,.55),end=e(32.09,.67),pop=sin(pi*u(32.27,.38))
 at(180,720-345*f-108*end,1+.12*k-.01*end,.048*sin(t*5)*(1-end),()=>{
 let pose=t<30.55?1:t<31.19?3:t<31.85?11:t<32.31?6:t<32.76?10:t<33.39?7:t<33.86?4:8
 at(0,9*pop,1-.07*pop,0,()=>neo(pose,0,0,1,0,t>31.34&&t<32.4),1,1+.16*pop)
 })
 at(180,403,b(32.38,.62),0,()=>{
 txt('Card Crate',0,0,50,snow);ink(-124,32,32.99,259,red)
 },u(32.38,.27))
 at(180,477,1,0,()=>hand('Your vouchers. Finally together.',0,0,26,-.045),e(33.19,.56))
 for(let j=0;j<10;j++){let a=j*2.4,r=78+66*e(32.33,.55)+14*sin(j)
 if(sin(a)>.67)continue
 star(180+r*cos(a),254+r*sin(a),e(32.33+j*.034,.36)*(8+2*sin(t*5+j)),[cyan,coral,'#ffda55'][j%3])}
}
function wings(x,y,s,r,mood=0){
 at(x,y,s,r,()=>{
 for(let d of [-1,1])at(21*d,0,1,d*(.13+.38*sin(t*18)),()=>{
 let a='M0 9 Q-4 -25 26 -21 Q30 -14 16 -8 Q34 -12 26 -3 Q21 3 13 3 Q23 6 15 9 Q9 12 0 9'
 c.fillStyle=snow;c.fill(new Path2D(a));path(a,navy,1.9)
 },1,d)
 rect(-25,-16,50,34,7,gold,navy,2)
 line('M-22 -8 h44','#e59522',3)
 for(let j of [-1,1]){
 let cx=j*9
 if(mood===1)path('M'+(cx-3)+' 1 l6 6 m0 -6 l-6 6',navy,2)
 else if(mood===2)path('M'+(cx-3)+' 4 q3 -7 6 0',navy,2.2)
 else rect(cx-2,0,4,6,2,navy)
 rect(cx-4,8,7,3,2,'#f68a63')
 }
 path(mood===1?'M-3 10 Q0 6 3 10':'M-3 8 Q0 13 3 8',navy,1.7)
 })
}
function track(d,a,dur,col=cyan){
 let p=geometry(d);let len=p.getTotalLength(),k=e(a,dur),v=p.getPointAtLength(k*len)
 c.save();c.lineCap='round';c.lineWidth=1.85;c.strokeStyle=col;c.beginPath()
 for(let j=0;j<k*len-12;j+=11){let i=p.getPointAtLength(j),l=p.getPointAtLength(j+4);c.moveTo(i.x,i.y);c.lineTo(l.x,l.y)}
 c.stroke();c.restore();return v
}
function rays(x,y,r,a,d=1,col=gold){
 at(x,y,b(a,.27),r,()=>{
 for(let i=-1;i<=1;i++)at(0,0,1,i*.56,()=>line('M8 0 q13 -1 23 -4',col,3))
 },1-e(a+d,.23))
}
function macro(){
 let zoom=e(.36,1.35),fly=e(1.52,.68),rise=e(.08,.84),a=1-e(2.09,.23)
 let x=180+188*(1-zoom),y=303-8*(1-zoom)+59*fly
 at(x,y,2.68-1.77*zoom-.46*fly,-.115+.19*zoom-.16*fly,()=>{
 c.shadowColor='#020414bc';c.shadowBlur=58;c.shadowOffsetY=20;rect(-144,-77,288,154,17,navy);c.shadowBlur=0;c.shadowOffsetY=0
 voucher(false)
 c.save();rect(-144,-77,288,154,17);c.clip()
 let edge=-235+470*u(.24,1.32),grad=c.createLinearGradient(edge-36,0,edge+52,27)
 grad.addColorStop(0,'#ffffff00');grad.addColorStop(.52,'#fffff9a8');grad.addColorStop(1,'#ffffff00');rect(-144,-77,288,154,0,grad);c.restore()
 },a)
 let lens=c.createRadialGradient(180,320,57,180,320,325)
 lens.addColorStop(0,'#03030b00');lens.addColorStop(1,'#03030be3')
 at(0,0,1,0,()=>rect(0,0,360,640,0,lens),1-zoom)
 let gap=75+(245+margin)*rise
 rect(0,-margin,360,320+margin-gap,0,'#060819');rect(0,320+gap,360,320+margin-gap,0,'#060819')
 at(180,126,b(.94,.34),-.09,()=>{hand('Wait…',0,0,39,0,snow);ink(-52,25,.93,102,cyan)},1-e(1.5,.21))
}
function trimmings(){
 if(t>2.38&&t<3.98){
 at(0,0,1,0,()=>{
 let v=track('M145 352 Q288 298 301 221 C316 133 222 172 301 201 Q365 225 403 107',2.43,1.21)
 wings(v.x,v.y,.83,-.2+.12*sin(t*9))
 },e(2.38,.22)*(1-e(3.51,.43)))
 }
 if(t>5.78&&t<8.84){
 let k=e(6.37,.39)
 at(0,0,b(5.78,.48),0,()=>{
 wings(257+15*k,169+9*sin(t*5)+16*k,1.03,.14+.22*k,k>.12?1:0)
 },e(5.78,.36)*(1-e(8.07,.45)))
 rays(204,156,3.49,6.39,.74,coral)
 at(314,118,b(6.42,.41),.14,()=>hand('?!',0,0,34,0,snow),1-e(7.49,.35))
 }
 if(t>9.52&&t<10.95){
 at(67,220,b(9.55,.33),-.28,()=>{rect(-22,-22,44,44,22,'#bef3ffad',snow,3);line('M16 16 l19 19',navy,12);line('M16 16 l19 19',gold,7);line('M-13 -6 q2 -7 10 -8',snow,3)},1-e(10.49,.31))
 }
 if(t>11.36&&t<12.47)rays(64,145,3.8,11.4,.57)
 if(t>12.05&&t<14.75){
 let p=e(12.16,.59);at(297,197-33*p+5*sin(t*5),b(12.16,.42),.18,()=>{
 c.fillStyle=gold;let d='M-10 5 C-51 -41 48 -41 12 5 L9 13 H-7 Z';c.fill(new Path2D(d));line(d,snow,2)
 line('M-7 19 H8 M-5 25 H5',snow,3)
 line('M-4 10 L-8 -9 L0 -2 L8 -9 L4 10',navy,1.7)
 for(let i=-2;i<=2;i++)at(0,-5,1,-1.57+.79*i,()=>line('M26 0 h7',gold,2.4))
 },1-e(14.21,.33))
 }
 if(t>14.8&&t<16.3){rays(281,181,-.7,14.85,.68);rays(79,181,3.87,14.98,.61,cyan)}
 if(t>17.55&&t<18.94){
 at(0,0,1,0,()=>{
 let v=track('M-20 526 Q83 417 108 481 C126 534 8 490 138 468 Q175 462 198 413',17.56,.93)
 at(v.x,v.y,.87,-.86,()=>{let d='M-27 -20 L32 0 L-26 21 L-14 0 Z';c.fillStyle=cream;c.fill(new Path2D(d));path(d,navy,2);path('M-14 0 H30 L-6 9 L-14 0',blue,2)})
 },1-e(18.49,.38))}
 if(t>20.86&&t<21.75)rays(307,447,-.9,20.88,.41,mint)
 if(t>23.09&&t<25.18){
 at(306,287,b(23.12,.37),.18*sin(t*14),()=>{
 for(let d of [-1,1])rect(14*d-8,-26,16,13,6,coral,navy,1.5)
 rect(-22,-22,44,44,22,cream,red,4)
 line('M0 -12 V0',navy,2.6);at(0,0,1,(t-23)*3,()=>line('M0 0 H14',navy,2.4))
 rect(-3,-3,6,6,3,blue)
 },1-e(24.61,.43))
 }
 if(t>26.73&&t<27.8)rays(311,298,-1,26.74,.58)
 if(t>27.91&&t<29.83){at(180,101,b(27.92,.38),-.1,()=>hand('Twins?',0,0,29,0,gold),1-e(28.94,.36))}
 if(t>30.01&&t<32.16){
 at(0,0,1,0,()=>{
 let v=track('M387 236 Q271 288 263 160 C256 69 354 144 275 202 L191 271',30.02,1.98,gold)
 wings(v.x,v.y,.81-.62*e(31.44,.59),-.23+.27*sin(t*7),2)
 },1-e(31.68,.34))}
 if(t>32.27&&t<33.52){rays(71,211,3.42,32.32,.69);rays(289,211,-.27,32.38,.63)}
}
function scene(T){
 t=cl(T/35)*35
 const scale=cv.width/360
 margin=Math.max(0,(cv.height/scale-640)/2)
 c.setTransform(scale,0,0,scale,0,margin*scale);c.imageSmoothingQuality='medium'
 sheet()
 at(180,602,1,0,()=>{
 let j=[5.2,11,16.1,21.55,27.42,30].filter(a=>t>=a).length
 mono(['01   /   THE MISSING CARD','02   /   WRONG VOUCHER','03   /   MEET NEO','04   /   IMPORT','05   /   FIND IT','06   /   TWO MATCHES',''][j],0,0,'#c2d6e9',9)
 },e(2.21,.4)*(1-e(29.31,.54)))
 if(t<6.15)opening()
 if(t<2.48)macro()
 if(t>=5.17&&t<11.43)lost()
 if(t>=10.74&&t<16.66)friend()
 if(t>=15.7&&t<21.99)receipt()
 if(t>=21.25&&t<28.1)dashboard()
 if(t>=27.29&&t<31.84)found()
 if(t>=29.84)finish()
 if(t>11.3&&t<12.8)at(309,109,b(11.39,.37),.19,()=>hand('?',0,0,56,0,gold),1-e(12.19,.39))
 if(t>33.4)at(292,191,b(33.44,.4),.17,()=>{c.fillStyle='#ff739c';c.fill(new Path2D('M0 13 C-39 -13 -7 -23 0 -9 C9 -27 34 -7 0 13'))},1-e(34.26,.68))
 trimmings()

}
return scene
}
