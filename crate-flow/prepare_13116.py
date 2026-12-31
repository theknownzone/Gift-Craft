from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13115.py'))
src=(root/'build_13115.py').read_text()
assert 'old_vc + 37' in src
src=src.replace('1.3.115','1.3.116').replace('old_vc + 37','old_vc + 38').replace('82 -> 119','82 -> 120')
anchor='# Optimize all 49'
assert src.count(anchor)==1
patch="""notices=here/'notifications'
js=runpy.run_path(str(notices/'install.py'))['install'](js,notices)
flow_css+='\\n'+(notices/'notices.css').read_text()+'\\n'
"""
(root/'build_13116.py').write_text(src.replace(anchor,patch+anchor))
