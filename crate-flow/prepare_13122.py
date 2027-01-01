from pathlib import Path
import runpy

root = Path(__file__).parent
runpy.run_path(str(root / "prepare_13121.py"))
src = (root / "build_13121.py").read_text(encoding="utf-8")

anchor = '(PATCHED_ASSETS / "assets/index-Dyx7zvkd.js").write_text(js, encoding="utf-8")'
assert src.count(anchor) == 1, "Expected JS write anchor in build_13121.py"
assert "old_vc + 43" in src, "Expected versionCode bump +43 in build_13121.py"

src = (
    src.replace("1.3.121", "1.3.122")
    .replace("old_vc + 43", "old_vc + 44")
    .replace("82 -> 125", "82 -> 126")
)
patch = (
    "flow_css = runpy.run_path(str(here/'polish122.py'))['fix_assets'](new_files, flow_css)\n"
    "if 'assets/studio94/rail.js' in new_files:\n"
    "    _r122 = PATCHED_ASSETS / 'studio94/rail.js'\n"
    "    _r122.parent.mkdir(parents=True, exist_ok=True)\n"
    "    _r122.write_bytes(new_files['assets/studio94/rail.js'])\n"
)
(root / "build_13122.py").write_text(src.replace(anchor, patch + anchor), encoding="utf-8")
print("OK: prepared crate-flow/build_13122.py")
