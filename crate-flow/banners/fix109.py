# Keep the asset on the scene itself so the header's adaptive fill cannot cover it.
sub('train52(card)&&!card.rail84&&holiday83(day)','train52(card)&&!card.rail84','keep the travel scene outside Christmas')
sub('n.jsx(Express83,{card,hi},card.id)','n.jsx(Express83,{card,hi,day},card.id)','day for seasonal artwork')
sub('function Express83({card,hi}){', '''function Express83({card,hi,day}){
 const localDay=new Date(day*86400000)
 const festive=localDay.getUTCMonth()===11&&localDay.getUTCDate()>=15&&localDay.getUTCDate()<=25
''','end Christmas artwork after December 25')
sub('className:"scene79 train79"','className:"scene79 train79","data-festive109":festive?"yes":"no"','active train scene')
sub('hi?"क्रिसमस एक्सप्रेस":"Christmas Express"','festive?(hi?"क्रिसमस एक्सप्रेस":"Christmas Express"):express112(new Date().getHours(),hi)','seasonal train title')
sub('children:`${L.length} ${o("home.searchCount")}`','children:L.length===1&&d!=="hi"?"1 match":`${L.length} ${o("home.searchCount")}`','singular search result')
start109=js.index(' const lines=(release.notes||',js.index('function summary83('))
end109=js.index('function icon84(',start109)
sub(js[start109:end109],' return highlights109(release.notes,hi)\n}\n'+(here/'banners'/'notes109.js').read_text()+'\n','show real update notes')
flow_css+="""
html body .app #main header.hero42[data-express] .train79[data-festive109]{
 background:radial-gradient(ellipse 47% 60% at 50% 34%,#091327ed,transparent),url('/moments/rail.jpg') center/cover no-repeat,#20364a;
}
html body .app #main header.hero42[data-express] .train79[data-festive109=yes]{
 background:radial-gradient(ellipse 43% 58% at 50% 34%,#03101fb3,transparent),url('/props/express83.webp') center bottom/100% auto no-repeat,#06383b;
}
html body .app #main header.hero42[data-express] .train79 .type79{top:9%;left:15%;right:15%}
html body .app #main header.hero42[data-express] .train79 .type79>div{font-size:clamp(11px,3.2cqw,18px)}
html body .app #main header.hero42[data-express] .train79 .type79>small{font-size:clamp(12px,3.5cqw,19px)}
html body .app #main header.hero42[data-express] .train79 .steam79{left:10%;top:41%}
.updates75 li span:last-child{min-width:0;white-space:normal;overflow-wrap:anywhere}
"""
# Use the same lightweight search and snow treatment as other full-art vouchers.
sub('const single=art.classList.contains("pass107")','const single=art.matches(".pass107,.train79")','limit train overlay work')
