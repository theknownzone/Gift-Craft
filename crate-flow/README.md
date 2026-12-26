# Crate Flow 1.3.88

Bug-fix & performance polish release over Crate Flow 1.3.87 (`app.mlai.crateflow`, `versionCode 92`).
Signed with the **exact same permanent release key** as `1.3.79`–`1.3.87` — updates **in-place directly inside the app** without uninstalling!

## What's fixed in 1.3.88
- **Status bar sky-color sync (`--sky86`):** Fixed `Showcase` reading `P.style.getPropertyValue("--sky86")` (always empty on `<header>`) — now reads `P.closest(".app")?.style.getPropertyValue("--sky86")` so the Android status bar tint matches Morning / Sunset / Night / Auto.
- **`reveal86()` null guard:** Added `if (!root) return` before `root.matches(...)` so an empty or mid-transition hero stage can never throw a `TypeError`.
- **IST/local date fix in `Daylight86`:** Replaced UTC `Math.floor(Date.now()/86400000)` with local calendar day so the festive snow-globe pulse matches local midnight instead of shifting 5.5 hours in India.
- **Removed duplicate `"data-express"` JSX attribute** on `<header>`.
- **Lighter, cleaner New Year `2027` banner (`year87`):**
  - Replaced `filter: blur(...)` on all 3 bokeh orbs with smooth radial gradients (zero GPU blur even on `lite86`).
  - Removed `.foil87:before` (blurred + `mask-image`-duplicated `year87.webp`).
  - Trimmed `.gala87 i` rising sparkles from `8` → `4` along the outer edges (`6%`, `17%`, `83%`, `94%`), removed sparkle `box-shadow`, layered countdown pill at `z-index: 3` above sparkles (`z-index: 1`), and hid sparkles on `lite86`.
- **Smooth winter banner & Zomato rail flip card:** Paused `.drift84` snow cells on `lite86`, removed `.fare53` `drop-shadow` + `0%` invisible delay on `@keyframes land53`, and set `z-index: 2` / `transform-style: preserve-3d` on `.flip53` so the Zomato Express card displays crisply.
- **Settings `App updates` tile polish (`390px`):** Full-width clean single-line heading & full `"Version, alerts and downloads"` blurb with zero truncation/ellipsis.
- **Verified release metadata in CI:** Workflow now parses both `V3.0 Signer:` and `Signer #1:` labels from `apksigner` so `APK SHA-256`, `Signer cert SHA-256`, size, and `versionCode` are always published.
- **All `1.3.79–1.3.87` features & fixes preserved:** `confirm82`, `pwPrompt80`, Insights `Dec spent` bar, `~40.6 MB` optimized APK, New Year `2027` countdown, `Daylight86` lighting switcher, both Zomato scenes, winter search bar, `content-visibility: auto`, `prepare86`, delayed OCR warm-up, and clean alpha cutouts.

*Notes:* Remaining Hindi localization strings remain skipped per earlier request, and `main` stays on `1.3.16` (upstream `1.3.67` React/TSX source is not in GitHub).
