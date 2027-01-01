"""Generate the next local candidate from the exact 119 builder."""
from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13119.py'))
src=(root/'build_13119.py').read_text()
anchor='# Optimize all 49'
assert src.count(anchor)==1 and 'old_vc + 41' in src
src=src.replace('1.3.119','1.3.120').replace('old_vc + 41','old_vc + 42').replace('82 -> 123','82 -> 124')
patch="js=runpy.run_path(str(here/'back120.py'))['fix'](js)\n"
patch+=r'''
home120=runpy.run_path(str(here/'banners'/'home120.py'))
js=home120['fix'](js,new_files)
flow_css+='\n'+home120['style']+'\n'
'''
(root/'build_13120.py').write_text(src.replace(anchor,patch+anchor))
