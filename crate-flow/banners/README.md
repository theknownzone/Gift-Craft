# Automatic Home banners

Run `python crate-flow/prepare_13107.py` to prepare the development builder. It derives the Android patch from the previous release and replaces the old slider injection. The published 1.3.105 builder stays reproducible.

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

## Home decisions for 1.3.107

Keep one visible voucher. Leave the four product illustrations in the side lanes. Keep the blue comic burst for Croma, pink halftone burst for Nykaa and the mountain scene for travel. Keep search stationary. No adjacent panels, fake barcode, ruled paper, rear ticket or inner outline. The center surface uses a small brand mark, prominent amount and moving metallic light. Keep the reflection running while visible, respect reduced motion and drop decorative motion first on slow devices.

Keep the automatic manager in Home without adding Settings controls. Weekly content changes on Monday. Manual swipes have sound when enabled. Automatic rotation stays silent. Preserve authored studio and seasonal scenes. Respect reduced motion and the existing lightweight device flag.

## Regression checks

Run node crate-flow/banners/test.cjs and the reminder and packaged schedule tests in the release workflow. With sample travel, electronics and beauty vouchers check that one price is readable and that swiping does not activate View voucher. Test Home to Shelf and back, then open a real voucher and verify the selected brand. Test sound enabled, muted and automatic rotation. A browser check cannot certify Android frame pacing, sound output or in-place installation.

The signed APK must retain the existing app ID and signing certificate. Verify installation over 1.3.106 and retention of test vouchers before publishing. Do not clear app storage for an update test.
