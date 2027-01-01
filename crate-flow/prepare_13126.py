from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13125.py'))
src=(root/'build_13125.py').read_text()
anchor='(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js").write_text(js, encoding="utf-8")'
assert src.count(anchor)==1 and 'old_vc + 47' in src
src=src.replace('1.3.125','1.3.126').replace('old_vc + 47','old_vc + 48').replace('82 -> 129','82 -> 130')
patch="js,flow_css=runpy.run_path(str(here/'banners'/'arcade126.py'))['install'](js,flow_css)\n"
(root/'build_13126.py').write_text(src.replace(anchor,patch+anchor))
