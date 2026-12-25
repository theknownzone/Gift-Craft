# Crate Flow 1.3.82

Lighter & cleaner release over Crate Flow 1.3.81 (`app.mlai.crateflow`, `versionCode 86`).
Signed with the **exact same permanent release key** as `1.3.79`–`1.3.81` — updates **in-place directly inside the app** without uninstalling!

## What's fixed in 1.3.82
- **All 5 native `window.confirm()` dialogs replaced:** Remove lock, reset vault, remove demo vouchers, add demo vouchers, and clear all data now use a clean in-app `role="alertdialog"` modal (`confirm82`, Escape cancels, Enter confirms, `.btn--danger` for destructive actions, zero `backdrop-filter`). Zero `window.confirm()`, `window.prompt()`, or `window.alert()` calls remain in the bundle.
- **Insights `Dec spent` bar fixed:** `monthlySeries()` now includes closed/used cards with remaining `value > 0` and no `spends[]` (e.g., Starbucks `₹1,000` demo card) so the chart matches the `Used` total card.
- **APK trimmed ~13.3 MB (`~54.0 MB → ~40.7 MB`):** Re-encodes the 49 oversized `dhun65/*.webp` intro frames from `1728×3072` to crisp `720×1280` WebP (`quality=74`) directly during the build using Pillow — keeping all intros, audio, OCR, and features intact without storing extra binaries in git.
- **Reproducible release pipeline:** `crate-flow/build_1382.py` + `.github/workflows/crate-flow-release.yml` deterministically builds, aligns, signs, and publishes from the verified `v1.3.78` base APK. *(Note: `main` remains at `1.3.16` because the upstream `1.3.67` React/TSX source is not in GitHub.)*
- **All 1.3.79–1.3.81 fixes kept:** Santa hat placement inside search bar, no `9 / 12` banner counter, unclipped `View voucher` pill, original animated Zomato Express rail banner (`express52` + `express53.webp`), zero-lag CSS (no `backdrop-filter: blur` or `drop-shadow`, paused snow/glow during `html.nav69`), 19 alpha-cleaned 3D assets, Edit dialog stacking, Back/Escape layering, accurate usage %, `No expiry`, `Given to`, masked extension email, `inputMode="decimal"`, updater badge check, dynamic CSV currency headers, distinct `Beauty` color, `croma78` electronics consistency, masked password modal, biometric toast, dock clearance, desktop `Vault health` layout, mobile scrollbar, `RECAP` confetti layering, and `edge78` perf skip.

*Skipped per request:* remaining Hindi localization strings (`CardDrawer`, `EditCardDialog`, Insights `RECAP`, months, categories, Settings studio/currency names).
