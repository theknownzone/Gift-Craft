def install(js,here):
    def change(old,new):
        nonlocal js
        assert js.count(old)==1,old
        js=js.replace(old,new)
    for old in ['bl(r),h=d===null','bl(C);if(T===null','bl(z),se=bl(I)','bl(h))!=null?d:0','bl(ye.value))!=null?ue:0']:
        change(old,old.replace('bl(','paise115('))
    change(r'Ke=/^\d*\.?\d{0,2}$/.test(w)&&((Me=bl(w))!=null)?Me:0','Ke=(Me=paise115(w))!=null?Me:0')
    change('A(c4(Ne.target.value))','A(Ne.target.value)')
    change('f(c4(x.target.value))','f(x.target.value)')
    change('props.onChange(e);selection(e)','''const field=e.currentTarget;
        const cleaned=cleanAmount115(field.value);
        if(cleaned!==field.value)field.value=cleaned;
        props.onChange(e);selection(e)''')
    change('ref:input,\n      onFocus:', '''ref:input,
      "aria-invalid":!!props["aria-invalid"]||!!raw&&paise115(raw)===null,
      onFocus:''')
    change('raw.length<=16 &&','raw.length<=16 && (!raw||paise115(raw)!==null) &&')
    change('children:"Type a bill to see which card to hand over first."','children:h&&paise115(h)===null?"Enter a valid amount, for example 1,250.50.":"Type a bill to see which card to hand over first."')
    change('function Co(l){const i=Number(l.value);','function Co(l){const i=paise115(l.value);')
    change('function vb(l){const i=l.value.trim(),r=Number(i);','function vb(l){const i=l.value.trim(),r=paise115(i)/100;if(i&&paise115(i)===null)return Dt("value","missing","Check balance. Use up to two decimal places.",i);')
    change('ye==="value"&&Number(ue)>0','ye==="value"&&paise115(ue)>0')
    change('se(T.key,"value",We.target.value.replace(/[^0-9]/g,""))','se(T.key,"value",cleanAmount115(We.target.value))')
    change('T.value.trim()?T.include?', 'T.value.trim()&&!(paise115(T.value)>0)?"Check balance before saving":T.value.trim()?T.include?')
    change('status:"active",addedAt:Tu(0),spends:[]}))}return _}function Sd','status:"active",addedAt:Tu(0),spends:[],...r===1?csvFields115(l[0],i,w,j,O):{}}))}return _}function Sd')
    return js+'\n'+(here/'amount115.js').read_text()+'\n'
