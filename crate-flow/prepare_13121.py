from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13120.py'))
src=(root/'build_13120.py').read_text()
anchor='# Optimize all 49'
assert src.count(anchor)==1 and 'old_vc + 42' in src
src=src.replace('1.3.120','1.3.121').replace('old_vc + 42','old_vc + 43').replace('82 -> 124','82 -> 125')
patch="js=runpy.run_path(str(here/'motion121.py'))['fix'](js)\n"
(root/'build_13121.py').write_text(src.replace(anchor,patch+anchor))
