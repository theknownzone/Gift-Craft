from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13113.py'))
src=(root/'build_13113.py').read_text()
assert 'old_vc + 35' in src
src=src.replace('1.3.113','1.3.114').replace('old_vc + 35','old_vc + 36').replace('82 -> 117','82 -> 118')
anchor='# Optimize all 49'
assert src.count(anchor)==1
patch="""js=runpy.run_path(str(here/'money114.py'))['install'](js,here)
flow_css+='\\n'+(here/'money114.css').read_text()+'\\n'
"""
(root/'build_13114.py').write_text(src.replace(anchor,patch+anchor))
