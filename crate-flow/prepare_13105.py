from pathlib import Path
import runpy

root = Path(__file__).parent
runpy.run_path(str(root / 'prepare_13104.py'))
src = (root / 'build_13104.py').read_text()
assert src.count('old_vc + 26') == 2
src = src.replace('1.3.104', '1.3.105').replace('old_vc + 26', 'old_vc + 27').replace('82 -> 108', '82 -> 109')
(root / 'build_13105.py').write_text(src)
