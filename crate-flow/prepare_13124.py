from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13123.py'))
src=(root/'build_13123.py').read_text()
anchor='(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js").write_text(js, encoding="utf-8")'
assert src.count(anchor)==1 and 'old_vc + 45' in src
src=src.replace('1.3.123','1.3.124').replace('old_vc + 45','old_vc + 46').replace('82 -> 127','82 -> 128')
patch="js,flow_css=runpy.run_path(str(here/'banners'/'glass124.py'))['install'](js,flow_css)\n"
(root/'build_13124.py').write_text(src.replace(anchor,patch+anchor))
