from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13129.py'))
src=(root/'build_13129.py').read_text()
assert src.count('old_vc + 51')==1
src=src.replace('1.3.129','1.3.130').replace('old_vc + 51','old_vc + 52').replace('82 -> 133','82 -> 134')
(root/'build_13130.py').write_text(src)
