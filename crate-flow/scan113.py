"""Apply scanner changes to the shipping WebView, which uses the fixed base APK."""
def patch_scanner(js, here):
    def change(old,new):
        nonlocal js
        assert js.count(old)==1, old[:100]
        js=js.replace(old,new,1)
    guard=(here.parent/'src/lib/scanGuard.js').read_text().replace('export function reviewedRows113','function reviewedRows113')
    js+='\n'+guard+'\n'
    change('const v=k.useRef(null),[m,b]=k.useState([]),[x,p]=k.useState(!1),[y,S]=k.useState(!1),[,j]=k.useState(0)',
           'const v=k.useRef(null),[raw113,b]=k.useState([]),m=k.useMemo(()=>reviewedRows113(raw113,d,xt),[raw113,d]),[x,p]=k.useState(!1),[y,S]=k.useState(!1),[,j]=k.useState(0)')
    for sig in ('Td(Ht,Zt,Qe,d)','Td(ha,Ht,Qe,d)'):
        change('...'+sig+',amountCrop:', '...'+sig+',fromImage113:true,confirmed113:undefined,amountCrop:')
    change('ye==="code"?{duplicate:d.has(xt(ue))}', 'ye==="code"?{duplicate:d.has(xt(ue)),confirmed113:undefined,include:false}')
    change('ee.filter(T=>T.include&&!T.duplicate&&!T.repeat&&Co(T))','ee.filter(T=>T.include&&!T.notice113&&!T.duplicate&&!T.repeat&&Co(T))')
    change('ee.filter(T=>!T.duplicate&&yu(Qs(T))!=="ok")','ee.filter(T=>!T.duplicate&&(T.notice113||yu(Qs(T))!=="ok"))')
    change('yu(Qs(T))==="ok"?"Ready to save"', 'T.notice113?"Verify code":yu(Qs(T))==="ok"?"Ready to save"')
    change('H(T.key,{include:We.target.checked})','H(T.key,{include:We.target.checked,confirmed113:We.target.checked?T.token113:undefined})')
    change('children:"Save this card"', 'children:T.notice113?"I checked this code · Include":"Save this card"')
    change('children:T.repeat?"Repeated code"', 'children:T.notice113?T.notice113:T.repeat?"Repeated code"')
    change('"data-check":jo(T,"code")','"data-check":T.notice113?"check":jo(T,"code")')
    # Abort the UI wait immediately. Hold the engine until the in-flight task
    # settles, including any asynchronous conversion of the source canvas.
    change('let j=p,_=!1,w=null;try{','''let j=p,w=null,pending113;
    function track113(task,signal){
      pending113=Jm(task,Xm);
      return fu(pending113,signal)
    }
    try{''')
    for key in ['Z','J']:
        change('fu(Jm(O('+key+'),Xm),d)','track113(O('+key+'),d)')
    change('await fu((async()=>{if(pe.length===2&&ze)', 'await track113((async()=>{if(pe.length===2&&ze)')
    change('if(d!=null&&d.aborted)for(const C of[y,S,w])C!=null&&C.ready&&Zm(C);_||(_=!0,go(y),S&&go(S),w&&w!==S&&go(w))','''
      const held113=[...new Set([y,S,w])].filter(Boolean),finish113=()=>held113.forEach(go)
      if(d?.aborted&&pending113){
        held113.forEach(slot=>{slot.report=null})
        pending113.then(finish113,()=>{
          for(const slot of held113)if(slot.ready)Zm(slot)
          finish113()
        })
      }else finish113()
    ''')
    return js
