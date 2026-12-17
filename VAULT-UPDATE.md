# Card Crate 1.3.16 · Vault update

This package contains the web build in dist and Android source. No signed APK is included. The demo codes in Voucher-Import-Example.txt have no monetary value. Replace all demo data before saving into a real vault.

## Before updating

1. Finish reviewing scans and imports. Only saved cards go into backups.
2. In Settings → Privacy and data, choose Password-locked backup. Save to a private folder outside the app. Keep the password separately. Verify the file exists. Plain JSON and CSV exports reveal voucher details.
3. Install the update over the existing app. Keep the same application ID, signing identity, and WebView host. Keep the existing release signing secrets. Release builds use app.mlai.cardcrate, while debug builds use the separate .jacket2 package. Do not uninstall or clear storage. Browser, Android and preview URLs do not share vaults.
4. Open the updated wallet. Check the voucher count, usable total and a known card. If you see an empty vault, check the app, browser profile and domain first. Use Restore with the encrypted JSON if necessary. Restore adds missing IDs and codes and keeps existing rows on collisions.

GitHub stores source, not your local cards. Never commit a backup, real voucher list, scanned image or signing secret. The existing Android release workflow accepts v* tags or manual dispatch. Confirm versionCode 20 exceeds the installed version before release. A normal branch push alone does not run that workflow. Use npm ci, npm test and npm run build for a local web build. Host dist at the original site root.

## Import

Paste the example format with blank lines between entries. CSV headers may be reordered, e.g. Brand Name,Voucher Code,Voucher PIN,Amount,Balance,Valid Till. Keep PINs and codes as text in spreadsheet apps to preserve leading zeroes. Prefer YYYY-MM-DD. Check Review and Conflict before saving. Multiple different PINs for the same code require resolution. A missing expiry cannot trigger an expiry reminder.

## Reminders

Open Settings → Reminders. Choose days and quiet hours, allow notifications, then send a test. Android stores a date/count schedule on the device and requests inexact local alarms around 09:00, moving outside quiet hours. Late permissions, force-stop, battery restrictions or a disabled channel can delay or prevent delivery. Reopen the app after force-stop or to refresh the plan. The browser checks on open, on return and every minute while visible. There is no remote push server.

Before Android distribution, test over-install, file picker save and restore, permission grant and denial, background alerts, reboot, disabling alerts, and removal of a used card from the schedule on a physical phone.
