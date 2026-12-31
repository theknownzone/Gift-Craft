def install(js,folder):
    def change(a,b):
        nonlocal js
        assert js.count(a)==1,a
        js=js.replace(a,b)
    change('if(festive&&list.length)list.push(null)','if(night117(day))list.unshift(null);else if(festive&&list.length)list.push(null)')
    change('const period=week+":"+festive','const period=(night117(day)?day:week)+":"+festive')
    change('const [p,y]=k.useState(()=>new Date),\nS=Math.floor','const [open117,show117]=k.useState(false);const [p,y]=k.useState(()=>new Date),\nS=Math.floor')
    change('useDeck102(l,S,j,d||feature33,r)','useDeck102(l,S,j,d||feature33||open117,r)')
    change('cap83=year87?"#350910"', 'cap83=year87&&night117(S)?"#120c29":year87?"#350910"')
    change('year87?n.jsx(Year87,{hi:r})','year87&&night117(S)?n.jsx(Night117,{hi:r},S):year87?n.jsx(Year87,{hi:r})')
    change('year87||weekly95?ae[0]:ae[b]', 'year87&&night117(S)&&l.length?{...ae[0],cta:r?"मेरी 2026 की झलक":"My 2026 recap",action:()=>{Ye("success");show117(true)}}:year87||weekly95?ae[0]:ae[b]')
    change('"data-year87":year87?', '"data-night117":night117(S)?year87?"main":"brand":undefined,"data-year87":year87?')
    change('deck102.controls,feature33&&cinema33(r,stop33)]})]})}', '''deck102.controls,night117(S)&&item102?.card&&n.jsx(Sparks117,{brand:item102.card.brand},item102.id),feature33&&cinema33(r,stop33)]}),open117&&n.jsx(Recap117,{cards:l,hi:r,close:()=>show117(false)})]})}''')
    change('if(!item)image=\'url("/props/year87.webp")\'', 'if(!item)image=host.dataset.night117?"none":\'url("/props/year87.webp")\'')
    change('return {copy,words:words?.split("/"),midnight:h===0', """if(night117(day)){
    if(key==="cinema"){copy.bottom="Premiere";words="NEW YEAR/SHOW"}
    if(key==="feast"){copy.time="Party";words="PARTY/FEAST"}
    if(key==="zepto"){copy.night="Party";words="PARTY/CRUNCH"}
    if(key==="coffee"){copy.top="First";copy.bottom="Sip";words="FIRST/SIP"}
    if(key==="uber"){copy.top="City";copy.bottom="Lights";words="CITY/LIGHTS"}
   }
   return {copy,words:words?.split("/"),midnight:h===0""")
    return js+'\n'+(folder/'night.js').read_text()+'\n'
