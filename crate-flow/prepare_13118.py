from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13117.py'))
src=(root/'build_13117.py').read_text()
assert 'old_vc + 39' in src
src=src.replace('1.3.117','1.3.118').replace('old_vc + 39','old_vc + 40').replace('82 -> 121','82 -> 122')
anchor='# Optimize all 49'
assert src.count(anchor)==1
patch="""
fix118=runpy.run_path(str(here/'banners'/'stable118.py'))
js=fix118['fix'](js)
new_files["assets/moments/index.js"]=fix118["moments"](new_files["assets/moments/index.js"])
flow_css+='\\n'+fix118['style']+'\\n'
"""
(root/'build_13118.py').write_text(src.replace(anchor,patch+anchor))
