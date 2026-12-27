# Crate Flow 1.3.95

Clean, fast reset release built on the solid `v1.3.90` base (`app.mlai.crateflow`, `versionCode 99`, `~40.7 MB`) — directly upgrades over `v1.3.94` (`versionCode 98`) and any `1.3.79–1.3.93` release using the **exact same permanent signing key**.

## What changed in 1.3.95
- **Removed all conflicting/laggy `v1.3.92–v1.3.94` layers (`-6.2 MB` APK):**
  - Removed **`studio94`** (13 heavy `3.84 MB` `<canvas>` scenes that caused `+38px` `3/2` height jumping & hid the real CTA button).
  - Removed **`daily93`** (daily-rotating `506×378` upscaled images + heavy top `mask-image` blank/fade gap under the search bar + remote override fetches).
  - Removed **`cc91-pull`** (`html:has(.cc91-pull)` root selector & full-page elastic `translate` lag).
  - Removed duplicate **`rail84`** 2nd Zomato rail banner copy — only **1** clean Zomato rail banner remains.
- **True "1 Banner Per Week" (`Weekly95`):**
  - Single slot synchronized with `year87` (during Dec 26 – Jan 5, New Year `2027` is the single seasonal feature; from Jan 6 onward, `Weekly95` occupies that exact slot — **never stacked together**).
  - Changes **once every Monday** in IST (`Math.floor((day + 3) / 7)`), rotating cleanly across 4 crisp themes (`Food & Dining`, `Shopping & Style`, `Daily Essentials`, `Cinema & Treats`).
  - **Strict fixed stage height (`222.3px` at `390px`)** — zero auto-stretch, zero `mask-image` blank gap, zero `filter: blur`, zero `<canvas>`, and zero extra image bloat.
  - **Seamless adaptive color sync** between topbar, search bar, and hero background (including smooth top gradient blend on `year87` New Year `2027`).
- **Smoother tab & category switching:** Added `contain: layout style paint` on `.quick-bands`, `contain: layout style` on `.band-list`, and `touch-action: manipulation` on tabs/category pills; removed root `html:has(...)` thrashing.
- **All `v1.3.79–v1.3.90` features & safety checks preserved:**
  - `v1.3.90` 24-hour auto-archive grace period, strict reminder permission checks, non-expiring voucher protection (`test_reminders.cjs` passing).
  - `v1.3.89` Smart Backup Nudge, Backup Health card, Expiry Presets (`Early / Balanced / Minimal / Off`), Morning Delivery (`7 / 9 / 10 AM`), Auto-Archive Used & Expired with Undo.
  - `v1.3.88` zero-blur `year87` (`4` outer edge sparkles), `sky86` status-bar tint sync, `reveal86()` null guard, clean `Settings #set-updates` tile, `confirm82`, `pwPrompt80`, Insights `Dec spent`, spotless 3D cutouts.

*Notes:* Remaining Hindi localization strings remain skipped per earlier request, and `main` stays on `1.3.16` (upstream `1.3.67` React/TSX source is not in GitHub).
