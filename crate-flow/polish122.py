"""Card Crate 1.3.122 surgical polish:
1. Deduplicate studio94/rail.js embedded base64 JPEG -> /moments/rail.jpg (~592 KB lighter!)
2. Remove backdrop-filter:blur(7px) and filter:blur(5px) glow seam under search bar
3. Prevent premature "Amaz..." truncation on hero banner brand labels (.identity107/.brand107/.copy102)
"""
import base64
import hashlib
import re

CSS = """
/* === v1.3.122 surgical perf & truncation polish === */
html body .app #main header.hero42[data-cover102] .counter__find{
  backdrop-filter:none!important;
  -webkit-backdrop-filter:none!important;
}
html:not([data-lite86=yes]) body .app[data-page=home][data-sky86] #main header.hero42[data-slide] .counter__find::before{
  filter:none!important;
}
.gala87 .lens87 b,.gala87 .lens87 b:nth-child(2),.gala87 .lens87 b:nth-child(3){
  filter:none!important;
}
/* Give banner brand labels room so Amazon / Flipkart / etc. never clip prematurely */
html body .app #main .identity107{max-width:97%!important;gap:1cqw!important}
html body .app #main .brand107{max-width:98%!important;font-size:clamp(12px,var(--brand,18px),22px)!important}
html body .app #main .copy102{width:72%!important}
"""


def fix_assets(new_files, flow_css):
    # 1. Deduplicate studio94/rail.js embedded JPEG (assert exact SHA-256 match with moments/rail.jpg)
    rail_key = "assets/studio94/rail.js"
    jpg_key = "assets/moments/rail.jpg"
    assert rail_key in new_files and jpg_key in new_files, "Expected rail.js and moments/rail.jpg in new_files"

    rail_txt = new_files[rail_key].decode("utf-8")
    m = re.search(r"data:image/jpeg;base64,([A-Za-z0-9+/=]+)", rail_txt)
    assert m, "Expected embedded JPEG data URI in studio94/rail.js"
    embedded = base64.b64decode(m.group(1))
    disk_jpg = new_files[jpg_key]
    assert hashlib.sha256(embedded).digest() == hashlib.sha256(disk_jpg).digest(), (
        "Embedded JPEG in studio94/rail.js does not match assets/moments/rail.jpg!"
    )

    before_kb = len(new_files[rail_key]) / 1024
    patched_rail = rail_txt.replace(m.group(0), "/moments/rail.jpg", 1)
    assert "data:image/jpeg;base64," not in patched_rail
    new_files[rail_key] = patched_rail.encode("utf-8")
    after_kb = len(new_files[rail_key]) / 1024
    print(f"OK: Deduplicated studio94/rail.js -> /moments/rail.jpg ({before_kb:.1f} KB -> {after_kb:.1f} KB)")

    # 2. Append zero-blur & truncation polish CSS
    return flow_css + CSS
