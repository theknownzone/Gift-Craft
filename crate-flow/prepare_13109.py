from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13108.py'))
src=(root/'build_13108.py').read_text()
assert 'old_vc + 30' in src
src=src.replace('1.3.108','1.3.109').replace('old_vc + 30','old_vc + 31').replace('82 -> 112','82 -> 113')
anchor="exec((here/'banners'/'install.py').read_text())"
assert src.count(anchor)==1
src=src.replace(anchor,anchor+"\nexec((here/'banners'/'fix109.py').read_text())")
(root/'build_13109.py').write_text(src)
