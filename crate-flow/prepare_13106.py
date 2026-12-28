from pathlib import Path
import runpy

root = Path(__file__).parent
runpy.run_path(str(root / 'prepare_13105.py'))
src = (root / 'build_13105.py').read_text()
src = src.replace('1.3.105','1.3.106').replace('old_vc + 27','old_vc + 28').replace('82 -> 109','82 -> 110')
start = src.index("studio=(here/'banners99.js')")
end = src.index("for asset in (here/'studio94')",start)
src = src[:start] + """exec((here/'banners'/'install.py').read_text())
""" + src[end:]
start = src.index("js+=",src.index("for asset in (here/'studio94')"))
end = src.index("moments=here/'moments'",start)
assert 'deck102.js' in src[start:end] and 'deck102.css' in src[start:end]
(root/'build_13106.py').write_text(src[:start]+src[end:])
