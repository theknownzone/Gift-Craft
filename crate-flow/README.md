# Crate Flow 1.3.79

Bug-fix, UI, privacy & performance update over Crate Flow 1.3.78 (`app.mlai.crateflow`, `versionCode 83`).

## What's fixed in 1.3.79
- **Edit dialog fixed:** Raised `.sheet` z-index above `CardDrawer` (`.detail41`) so Edit Details opens cleanly on top instead of hiding underneath.
- **Android Back / Escape fixed:** Added Escape handling for Filters, Edit, Lock Setup, CSV Import, and Spend Planner in proper topmost-first order; CardDrawer no longer closes underneath an open Edit sheet.
- **Accurate usage % & progress bar:** Cards with `originalValue > value` (even without spend-log entries, e.g. Amazon ₹2,500 of ₹3,000) now show the real percentage used instead of `0% used`, and 0% renders an empty bar.
- **No-expiry label fixed:** Fixed `Exp no date · Infinityd left` to display `No expiry`.
- **Gifted card status:** `Given to <recipient>.` now remains visible after a card is marked used/given away.
- **Privacy in expired extension email:** Preview masks the voucher code (`•••• XXXX`) while copying uses the full template via the fallback clipboard helper.
- **Decimal keyboards:** Switched money inputs (Add, Scan, Edit, Spend Planner) from `inputMode="numeric"` to `inputMode="decimal"`.
- **Update checker badge:** Home "New release" badge only lights up after a valid matching APK asset is confirmed on GitHub Releases.
- **Dynamic CSV currency headers:** Export uses active currency code instead of hardcoded `(INR)`.
- **Visual & performance polish:** Distinct `Beauty` donut color (`#E07BE0` vs `Shopping` `#FF9CC4`), consistent `croma78` art for Dell/HP/Lenovo/Asus/Acer, bottom dock clearance so footer text is never clipped, desktop `Vault health` overlap fixed, mobile scrollbar hidden, `RECAP` confetti stays behind text, `edge78` skips hidden folder-grid canvases, Croma demo card attribution fixed, and cleaner Hindi risk wording.
- **APK trimmed:** Removed strictly unreferenced `props` files.

APK SHA256 `1f63d3400005bec2f7599eb0cd92ac656313abbf0ff81eb76e4e67542aedf230`
Signer cert SHA256 `ff39703105a883305c7c2ee2dcdf6c091f91546dfbf9c0146db812c1c024cdc8`
