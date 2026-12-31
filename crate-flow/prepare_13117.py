from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13116.py'))
src=(root/'build_13116.py').read_text()
assert 'old_vc + 38' in src
src=src.replace('1.3.116','1.3.117').replace('old_vc + 38','old_vc + 39').replace('82 -> 120','82 -> 121')
anchor='# Optimize all 49'
assert src.count(anchor)==1
patch="""
midnight=here/'midnight'
js=runpy.run_path(str(midnight/'install.py'))['install'](js,midnight)
flow_css+='\\n'+(midnight/'night.css').read_text()+'\\n'
new_files['assets/props/gift117.webp']=(midnight/'gift.webp').read_bytes()
"""
(root/'build_13117.py').write_text(src.replace(anchor,patch+anchor))
