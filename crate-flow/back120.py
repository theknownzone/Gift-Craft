"""Apply after perf119 to handle temporary Home views before leaving the vault."""
def fix(js):
    anchor=' const back=()=>{\n   if(document.querySelector(\'[role="dialog"],[aria-modal="true"]\'))'
    assert js.count(anchor)==1
    js=js.replace(anchor,''' const back=()=>{
   const recap=document.querySelector("dialog.recap117[open] .exit117")
   if(recap){recap.click();return "1"}
   if(document.querySelector('[role="dialog"],[aria-modal="true"]'))''')
    home='if(page==="home")return "0";'
    assert js.count(home)==1
    return js.replace(home,'''if(page==="home"){
     const clear=document.querySelector(".cached64:not([inert]) .home-search__clear")
     if(!clear)return "0"
     document.getElementById("home-search")?.blur()
     clear.click()
     return "1"
   }''')
