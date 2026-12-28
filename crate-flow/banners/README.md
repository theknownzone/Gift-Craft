# Card Crate Home banners

The development builder is `python crate-flow/prepare_13106.py`. It derives the base Android patch from the previous release and replaces its slider injection. The published 1.3.105 builder stays reproducible.

- `manager.js` owns Settings, ordering, layouts and eligibility. Default order is nearest expiry. Per-card layout preferences use local IDs. A replacement voucher gets the default layout.
- `carousel.js` owns slide selection, gestures and timers. Only manual navigation plays the selection effect.
- `scenes.js` and `studio.js` mount the chosen artwork, using the existing moments and studio94 assets. Classic artwork comes from the packaged campaign renderer.
- `home.css` controls stage size, CTA placement and Settings. The whole carousel uses 3:2 when any cinematic artwork is selected to keep the page still.
- `install.py` connects Home and Settings during APK assembly.

Run `node crate-flow/banners/test.cjs` to check expiry order, duplicates, overrides and fallback. Verify visual fit on Android with a populated shelf before shipping.
