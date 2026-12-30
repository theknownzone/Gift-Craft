from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13111.py'))
src=(root/'build_13111.py').read_text()
assert 'old_vc + 33' in src
src=src.replace('1.3.111','1.3.112').replace('old_vc + 33','old_vc + 34').replace('82 -> 115','82 -> 116')
(root/'build_13112.py').write_text(src)
