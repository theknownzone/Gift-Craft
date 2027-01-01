from pathlib import Path

def install(js, css):
    root=Path(__file__).parent
    def edit(old,new):
        nonlocal js
        assert js.count(old)==1,old
        js=js.replace(old,new)
    edit('function lineup106(cards,day,round=0,hi=false,hour=new Date().getHours()){',
         'function lineup106(cards,day,round=0,hi=false,hour=new Date().getHours(),wallet){')
    edit('if(days>=0)eligible.push({card,days})','''if(days>=0){
   eligible.push({card,days})
   if(wallet){wallet.count++;wallet.total+=card.value}
  }''')
    edit('const list=lineup106(cards,day,round,hi,hour)', '''const wallet={count:0,total:0}
  const list=lineup106(cards,day,round,hi,hour,wallet)''')
    edit('addReels110(list,round,day)\n','''addReels110(list,round,day)
  if(wallet.count)list.splice(2,0,{id:"event:arcade",reel:"arcade",tones:["#202599","#5532d0","#24176c"],...wallet})
''')
    edit('I=classic102?ae[b]:','''I=item102?.reel==="arcade"?{...ae[0],cta:r?"कार्ड देखें":"Explore my cards",action:()=>{
   Mv("open");lr("ticket52");h("all")
 }}:classic102?ae[b]:''')
    edit('if(item.reel)return reel110(item,hi)','''if(item.reel==="arcade")return arcade126(item,hi)
 if(item.reel)return reel110(item,hi)''')
    edit('host.dataset.scene124=item?.reel||"brand"','''host.dataset.scene124=item?.reel||"brand"
 const brand126=item?.card?.brand?.trim().toLowerCase().replace(/[ _-]/g,"")
 const hue126=({arcade:"#56dfff",globe:"#72edff",gold:"#ffd06b",holly:"#79ffc9"})[item?.reel]||
  ({zomato:"#ff4966",swiggy:"#ff922d",zepto:"#c180ff",blinkit:"#d5ff43",nykaa:"#ff78ca",croma:"#58ffe4",bookmyshow:"#ff6868",amazon:"#ffc968",flipkart:"#61cfff",makemytrip:"#68edff"})[brand126]
 host.style.setProperty("--halo126",hue126||"color-mix(in srgb,var(--accent124) 56%,#b1dcff)")''')
    edit('delete host.dataset.surface125','delete host.dataset.surface125;host.style.removeProperty("--halo126")')
    return js+'\n'+(root/'arcade126.js').read_text(),css+'\n'+(root/'arcade126.css').read_text()
