from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13102.py'))
src=(root/'build_13102.py').read_text().replace('1.3.102','1.3.103').replace('old_vc + 24','old_vc + 25').replace('82 -> 106','82 -> 107')
patch=r"""
sub('children:[n.jsx(t9,{filter:()=>C(we)', '''children:[n.jsxs("span",{className:"snow103","aria-hidden":true,children:[n.jsx("i",{}),n.jsx("b",{}),n.jsx("em",{})]}),n.jsx(t9,{filter:()=>C(we)''','continuous winter snow bank')
flow_css+='\n'+(Path(__file__).parent/'winter103.css').read_text()+'\n'
"""
marker='# Remove faint square alpha mats'
assert src.count(marker)==1
(root/'build_13103.py').write_text(src.replace(marker,patch+'\n'+marker))
