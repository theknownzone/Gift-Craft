from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13118.py'))
src=(root/'build_13118.py').read_text()
assert 'old_vc + 40' in src
src=src.replace('1.3.118','1.3.119').replace('old_vc + 40','old_vc + 41').replace('82 -> 122','82 -> 123')
anchor='# Optimize all 49'
assert src.count(anchor)==1
patch=r"""
perf119=runpy.run_path(str(here/'perf119.py'))
new_files["assets/prepare119.js"]=perf119['worker'](js).encode()
js=perf119['fix'](js)
flow_css+='\n'+perf119['style']+'\n'
"""
(root/'build_13119.py').write_text(src.replace(anchor,patch+anchor))
