from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13127.py'))
src=(root/'build_13127.py').read_text()
anchor='(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js").write_text(js, encoding="utf-8")'
assert src.count(anchor)==1 and 'old_vc + 49' in src
src=src.replace('1.3.127','1.3.128').replace('old_vc + 49','old_vc + 50').replace('82 -> 131','82 -> 132')
patch="""panorama=runpy.run_path(str(here/'banners'/'panorama128.py'))
js,flow_css=panorama['install'](js,flow_css,new_files)
"""
(root/'build_13128.py').write_text(src.replace(anchor,patch+anchor))
