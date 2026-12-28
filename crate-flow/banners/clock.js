// The worker only sees a timer generation and delay, never voucher data.
let timer
self.onmessage=({data:{token,delay}})=>{
 clearTimeout(timer)
 if(delay>0)timer=setTimeout(()=>self.postMessage(token),delay)
}
