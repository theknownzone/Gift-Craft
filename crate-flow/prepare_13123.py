from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13122.py'))
src=(root/'build_13122.py').read_text()
anchor="flow_css = runpy.run_path(str(here/'polish122.py'))"
assert src.count(anchor)==1 and 'old_vc + 44' in src
src=src.replace('1.3.122','1.3.123').replace('old_vc + 44','old_vc + 45').replace('82 -> 126','82 -> 127')
patch="js,flow_css=runpy.run_path(str(here/'banners'/'art123.py'))['install'](js,flow_css)\n"
(root/'build_13123.py').write_text(src.replace(anchor,patch+anchor))
