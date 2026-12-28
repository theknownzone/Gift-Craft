from pathlib import Path
import runpy
root = Path(__file__).parent
runpy.run_path(str(root / 'prepare_13106.py'))
src = (root / 'build_13106.py').read_text()
assert "old_vc + 28" in src
(root/'build_13107.py').write_text(src.replace('1.3.106','1.3.107').replace('old_vc + 28','old_vc + 29').replace('82 -> 110','82 -> 111'))
