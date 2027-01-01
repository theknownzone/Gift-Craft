from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13128.py'))
src=(root/'build_13128.py').read_text()
anchor='(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js").write_text(js, encoding="utf-8")'
assert src.count(anchor)==1 and 'old_vc + 50' in src
src=src.replace('1.3.128','1.3.129').replace('old_vc + 50','old_vc + 51').replace('82 -> 132','82 -> 133')
patch="""flow_css += (here/'navigation129.css').read_text()
"""
(root/'build_13129.py').write_text(src.replace(anchor,patch+anchor))
