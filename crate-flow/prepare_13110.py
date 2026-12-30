from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13109.py'))
src=(root/'build_13109.py').read_text()
assert 'old_vc + 31' in src
src=src.replace('1.3.109','1.3.110').replace('old_vc + 31','old_vc + 32').replace('82 -> 113','82 -> 114')
anchor='# Optimize all 49 oversized dhun65'
assert src.count(anchor)==1
src=src.replace(anchor,"exec((here/'banners'/'finish110.py').read_text())\n"+anchor)
(root/'build_13110.py').write_text(src)
