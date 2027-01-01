from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13126.py'))
src=(root/'build_13126.py').read_text()
anchor='(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js").write_text(js, encoding="utf-8")'
assert src.count(anchor)==1 and 'old_vc + 48' in src
src=src.replace('1.3.126','1.3.127').replace('old_vc + 48','old_vc + 49').replace('82 -> 130','82 -> 131')
patch="""fit127=runpy.run_path(str(here/'banners'/'fit127.py'))
js,flow_css=fit127['install'](js,flow_css)
fit127['scenes'](new_files,PATCHED_ASSETS)
"""
(root/'build_13127.py').write_text(src.replace(anchor,patch+anchor))
