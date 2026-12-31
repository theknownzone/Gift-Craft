def install(js, here):
    # Only replace known money inputs, never codes, PINs or the OCR review grid.
    for props in ['id:"value",name:"value"', 'id:"bill-amount"', 'id:"paid"',
                  'className:"field",inputMode:"decimal",value:C,placeholder:`up to',
                  'className:"field",inputMode:"decimal",value:z,onChange:E=>ae(',
                  'className:"field",inputMode:"decimal",value:I,onChange:E=>G(']:
        old='n.jsx("input",{'+props
        assert js.count(old)==1,props
        js=js.replace(old,'n.jsx(Money114,{'+props)
    # Use a decimal keyboard with selectionStart support and preserve a trailing dot.
    # Keep the original paise parser and its existing validation message.
    for old,new in [
        ('name:"value",type:"number",min:"0.01",step:"0.01",inputMode:"decimal"', 'name:"value",type:"text",inputMode:"decimal"'),
        ('Ke=(Me=bl(w))!=null?Me:0',r'Ke=/^\d*\.?\d{0,2}$/.test(w)&&((Me=bl(w))!=null)?Me:0'),
        ('className:"planner__field",children:[n.jsx("span",{"aria-hidden":"true",children:"₹"}),','className:"planner__field",children:[')]:
        assert js.count(old)==1,old
        js=js.replace(old,new)
    return js+'\n'+(here/'money114.js').read_text()+'\n'
