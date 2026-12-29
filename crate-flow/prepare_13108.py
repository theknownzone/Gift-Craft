from pathlib import Path
import runpy
root=Path(__file__).parent
runpy.run_path(str(root/'prepare_13107.py'))
src=(root/'build_13107.py').read_text()
assert 'old_vc + 29' in src
src=src.replace('1.3.107','1.3.108').replace('old_vc + 29','old_vc + 30').replace('82 -> 111','82 -> 112')
anchor="exec((here/'banners'/'install.py').read_text())"
assert src.count(anchor)==1
src=src.replace(anchor,anchor+"""
start108=js.index('function Hello36({t,lang})')
end108=js.index('function cover37(',start108)
assert 'className:"hello36"' in js[start108:end108]
sub(js[start108:end108],(here/'banners'/'greeting.js').read_text()+'\\n','local time greeting and daily line')
flow_css+='\\n.hello36 .daily108{font:550 14px/1.45 var(--sans,system-ui);color:var(--ink);opacity:.83;margin:0 0 3px;max-width:100%;overflow-wrap:anywhere}\\n'
""")
(root/'build_13108.py').write_text(src)
