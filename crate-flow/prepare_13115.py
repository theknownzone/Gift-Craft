from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13114.py'))
src=(root/'build_13114.py').read_text()
assert 'old_vc + 36' in src
src=src.replace('1.3.114','1.3.115').replace('old_vc + 36','old_vc + 37').replace('82 -> 118','82 -> 119')
anchor='# Optimize all 49'
assert src.count(anchor)==1
patch="""js=runpy.run_path(str(here/'amount115.py'))['install'](js,here)
"""
(root/'build_13115.py').write_text(src.replace(anchor,patch+anchor))
