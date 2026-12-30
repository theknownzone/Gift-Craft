from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13110.py'))
src=(root/'build_13110.py').read_text()
assert 'old_vc + 32' in src
src=src.replace('1.3.110','1.3.111').replace('old_vc + 32','old_vc + 33').replace('82 -> 114','82 -> 115')
(root/'build_13111.py').write_text(src)
