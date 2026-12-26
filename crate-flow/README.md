# Crate Flow 1.3.89

Personal-use safety & convenience release over Crate Flow 1.3.88 (`app.mlai.crateflow`, `versionCode 93`).
Signed with the **exact same permanent release key** as `1.3.79`–`1.3.88` — updates **in-place directly inside the app** without uninstalling!

## What's new in 1.3.89
- **Smart Backup Reminder Nudge (`cc.backup89`):**
  - Tracks real (non-demo) backups automatically (timestamp, voucher count, and `encrypted` vs `plain`) whenever you export, and clears on Reset/Clear.
  - **Home nudge card** appears cleanly only when you have real vouchers and your backup is missing, overdue (`7d` / `14d` / `30d`), or has new unsaved vouchers — with 1-tap **`Save now`** (opens masked encrypted backup) and **`Later`** (snoozes 3 days).
  - **Settings → Import & backup** now includes a live **Backup health** card with status indicator, exact age/count, **`Nudge interval`** (`7d` / `14d` / `30d` / `Off`, default `14d`), and quick **`Save encrypted backup`** button.
- **Enhanced Custom Expiry Reminders (`Settings → Reminders`):**
  - Added **1-tap Presets** (`Early`, `Balanced`, `Minimal`, `Off`) on top of the existing `30d / 14d / 7d / 3d / 1d / On the day` chips.
  - Added **Morning delivery** quick pills (`7 AM`, `9 AM`, `10 AM`) linked directly to quiet-hours end so the existing native Android reminder scheduler delivers alerts right at your chosen morning hour.
  - Added **Live upcoming preview** showing your very next alert and 7-day reminder count.
- **Smart Auto-Archive (Used & Expired Cards):**
  - Stamps `usedAt` on all 4 transitions to `used` (spend reaching `0`, claim in full, unknown close, gift forward) with safe fallback to last spend/added date for older cards.
  - Opt-in toggles in **Settings → Reminders**: **Used cards** (`Off` / `7d` / `14d` / `30d`) and **Expired cards** (`Off` / `7d` / `30d`) — both default **Off** and **never** auto-archive demo cards.
  - Includes a live eligible count, 1-tap **`Archive N now`** button, and **Undo** toast.
- **All `1.3.79–1.3.88` fixes & features preserved:** `sky86` status-bar tint sync, `reveal86()` null guard, IST local date check, zero-blur New Year `2027` banner (`4` edge sparkles), smooth Zomato rail & winter search bar, `Settings #set-updates` clean layout, `confirm82` modals, `pwPrompt80`, Insights `Dec spent` bar, `~40.7 MB` optimized APK, and clean alpha cutouts.

*Notes:* Remaining Hindi localization strings remain skipped per earlier request, and `main` stays on `1.3.16` (upstream `1.3.67` React/TSX source is not in GitHub).
