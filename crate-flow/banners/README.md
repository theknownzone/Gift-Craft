# Automatic Home banners

Run `python crate-flow/prepare_13106.py` to prepare the development builder. It derives the Android patch from the previous release and replaces the old slider injection. The published 1.3.105 builder stays reproducible.

- `manager.js` selects the nearest eligible voucher for each brand and cycles its available designs on later passes. Hindi uses the localized classic renderer. No user settings or stored preferences are needed.
- `clock.js` runs the timer in a local worker. Only delays and timer generations are sent. The manager falls back to a local timer when the WebView blocks workers.
- `carousel.js` owns gestures, visibility and pause behavior. Only manual navigation plays the selection effect.
- `motion.js` coordinates exit, scene readiness and entry without moving search. The search area reuses the active scene's top edge.
- `scenes.js` and `studio.js` mount one design, using the existing moments and studio94 assets. Classic artwork comes from the packaged campaign renderer.
- `home.css` defines the common 3:2 artboard, search background and button placement.
- `install.py` connects these components to Home during APK assembly.

Run `node crate-flow/banners/test.cjs` to check expiry order, duplicates, language and design selection. Verify visual fit on Android with a populated shelf before shipping.

## Rendering budget

The builder samples small colour palettes from local artwork and embeds them in the app. The search overlay falls back to the brand colours when a scene has no image. Only classic and weekly text layers get the staggered entrance. Reduced motion, low frame budget and data saver skip speculative scene loading. The active studio and SVG scenes watch the motion preference and can switch to a still frame without navigating away.
