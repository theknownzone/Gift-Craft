// Device-local calendar days, independent of the selected sky and weekly theme.
function greeting108(date,hi){
 const hour=date.getHours()
 const slot=hour<5||hour>=21?3:hour<12?0:hour<17?1:2
 const day=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)
 const lines=[
  [
   ["Coffee first. Cards ready.","पहले कॉफ़ी, फिर बाकी सब।"],
   ["A little sunshine for your wallet.","सुबह की धूप और थोड़ी बचत।"],
   ["What’s on your breakfast wishlist?","आज नाश्ते में क्या चलेगा?"],
   ["Fresh start. Pick a favourite.","नई सुबह, अपनी पसंद से शुरुआत।"],
   ["Your first sip deserves a good deal.","पहली चुस्की के साथ थोड़ी बचत हो जाए?"],
   ["Big plans or five more minutes?","बड़े प्लान या पाँच मिनट और?"],
   ["Morning errands? Check your cards first.","बाज़ार जाने से पहले कार्ड देख लो।"]
  ],[
   ["Lunch plans? Let a voucher pick.","लंच कहाँ करें? कार्ड से चुन लो।"],
   ["A little break looks good on you.","थोड़ा ब्रेक तो बनता है।"],
   ["A snack break counts as a plan.","कुछ चटपटा हो जाए?"],
   ["What’s cooking for lunch?","दोपहर में क्या खाने का मन है?"],
   ["Halfway through. Chai, anyone?","आधा दिन गया, अब चाय हो जाए?"],
   ["Before checkout, peek at your shelf.","पेमेंट से पहले शेल्फ़ देख लो।"],
   ["What’s on your afternoon wishlist?","आज दोपहर क्या करने का मन है?"]
  ],[
   ["Dinner out or a movie in?","बाहर डिनर या घर पर फ़िल्म?"],
   ["Sun’s down. What’s the plan?","शाम ढल गई, अब क्या प्लान है?"],
   ["Chai tastes better with company.","आज किसके साथ चाय पियोगे?"],
   ["Your evening, your pick.","शाम तुम्हारी, पसंद भी तुम्हारी।"],
   ["Who’s picking dinner tonight?","आज डिनर कौन चुनेगा?"],
   ["One more errand or straight to dessert?","एक और काम या सीधे मिठाई?"],
   ["Got time for a sunset snack?","इस शाम कुछ चटपटा हो जाए?"]
  ],[
   ["One last episode?","बस एक एपिसोड और?"],
   ["Sleep on it. Your wishlist can wait.","आराम करो, ख़रीदारी कल भी होगी।"],
   ["Midnight snack or a good book?","कुछ खाओगे या किताब पढ़ोगे?"],
   ["Tomorrow’s plans can start here.","कल का प्लान आज बना लें?"],
   ["Late-night cravings? We get it.","इतनी रात को भी कुछ खाने का मन है?"],
   ["A quiet night suits you.","आज की रात सुकून के नाम।"],
   ["Time to put the day on pause.","आज के लिए बस इतना ही।"]
  ]
 ]
 const index=((day+slot*3)%7+7)%7
 return {title:(hi?["सुप्रभात","नमस्ते","शुभ संध्या","शुभ रात्रि"]:["Good morning","Good afternoon","Good evening","Good night"])[slot],
  line:lines[slot][index][hi?1:0],next:[5,12,17,21,24].find(h=>h>hour)}
}
function Hello36({lang}){
 const [now,change]=k.useState(()=>new Date())
 k.useEffect(()=>{
  let timer
  function sync(){
   clearTimeout(timer)
   if(document.hidden)return
   const date=new Date(),next=new Date(date)
   change(date)
   next.setHours(greeting108(date,false).next,0,0,90)
   timer=setTimeout(sync,Math.max(100,next-date))
  }
  sync()
  document.addEventListener("visibilitychange",sync)
  window.addEventListener("focus",sync)
  return ()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",sync);window.removeEventListener("focus",sync)}
 },[])
 const hi=lang==="hi",copy=greeting108(now,hi)
 return n.jsxs("div",{className:"hello36",children:[
  n.jsx("time",{children:now.toLocaleDateString(hi?"hi-IN":"en-GB",{weekday:"long",day:"numeric",month:"long"})}),
  n.jsxs("h2",{children:[copy.title,n.jsx("i",{"aria-hidden":true})]}),
  n.jsx("p",{className:"daily108",children:copy.line})
 ]})
}
