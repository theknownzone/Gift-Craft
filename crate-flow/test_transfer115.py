"""Exercise shipping import/export functions with synthetic data in an isolated browser."""
from pathlib import Path
setup=Path(__file__).with_name('test_all111.py').read_text().split('# Exercise all production slides')[0]
setup=setup.replace("if '127.0.0.1:' in r.request.url:r.continue_()", """if r.request.url.endswith('/index-Dyx7zvkd.js'):
  bundle=Path('assets/index-Dyx7zvkd.js').read_text()
  r.fulfill(content_type='text/javascript',body=bundle+'\\nwindow.transfer115={cg,zg,Ag,Rg,sg,rg,Da,paise115};')
 elif '127.0.0.1:' in r.request.url:r.continue_()""")
exec(setup)
result=t.evaluate("""()=>{
 const {cg,zg,Ag,Rg,sg,rg,Da,paise115}=window.transfer115;
 const cards=['active','used','archived'].map((status,i)=>Da({brand:'Demo, Mart',code:'TEST1234'+i,pin:'0038',
   status,expiry:'2027-04-05',value:i===1?0:125050,originalValue:300099,moneyUnit:'paise',addedAt:'2026-11-02',category:'Food',note:'QA, "only"'}));
 const rows=zg(cg(cards)),csv=Rg(rows,Ag(rows[0])),json=rg(sg(cards)).map(Da);
 const failures=[];
 for(const [type,list] of [['CSV',csv],['JSON',json]]){
   if(list.length!==3)failures.push(type+' length');
   for(const [i,c] of cards.entries())for(const field of ['brand','code','pin','expiry','value','originalValue','status','addedAt','category','note'])
     if(c[field]!==list[i]?.[field])failures.push([type,field,c[field],list[i]?.[field]]);
 }
 const old=zg('Company,Code,PIN,Balance,Original,Spent,Expires,Shelf,Status,Note,Added\\nDemo,QA12345,0012,10025,20050,10025,2027-04-05,Food,archived,ok,2026-10-12');
 const prior=Rg(old,Ag(old[0]))[0];
 if(prior.value!==10025||prior.originalValue!==20050||prior.status!=='archived')failures.push('legacy CSV');
 for(const [s,v] of [['1,250.50',125050],['₹9,46,164.90',94616490],['1,2',null],['1.2.3',null],['-1',null],['.05',5],['0.000',null]])
   if(paise115(s)!==v)failures.push(s);
 return failures
}""")
print(result)
check(not result and not errors,'CSV, legacy CSV, JSON and decimal validation')
b.close()
p.stop()
