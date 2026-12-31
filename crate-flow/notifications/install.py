def install(js,folder):
    def replace_range(first,last,replacement):
        nonlocal js
        assert js.count(first)==1,first
        start=js.index(first)
        end=js.index(last,start)
        js=js[:start]+replacement+js[end:]
    replace_range('Ln(Je=>[...Je.filter(gt=>gt.undo','},[]);k.useEffect',
        'Ln(list=>push116(list,{id:$e,title:N,detail:W,tone:R,undo:je,action:Se}))')
    replace_range('n.jsx("div",{className:"sr-only","aria-live":"polite",children:ds.map',
        ',nl&&n.jsx(rb,','n.jsx(Tray116,{items:ds,change:Ln,undo:Le("action.undo"),hi:h.language==="hi"})')
    replace_range('n.jsx("p",{className:"rem89__preview"', '})\n ]});',
        'n.jsx(Reminder116,{hi,preview,enabled:settings.notifications&&ne.length>0')
    return js+'\n'+(folder/'notices.js').read_text()+'\n'
