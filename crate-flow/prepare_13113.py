from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13112.py'))
src=(root/'build_13112.py').read_text()
assert 'old_vc + 34' in src
src=src.replace('1.3.112','1.3.113').replace('old_vc + 34','old_vc + 35').replace('82 -> 116','82 -> 117')
anchor="exec((here/'banners'/'finish110.py').read_text())"
assert src.count(anchor)==1
src=src.replace(anchor,anchor+"\nimport runpy\njs=runpy.run_path(str(here/'scan113.py'))['patch_scanner'](js,here)")
(root/'build_13113.py').write_text(src)
