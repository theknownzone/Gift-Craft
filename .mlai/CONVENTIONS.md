# Conventions

## Design system (sticker album, light + dark)
- Tokens live only in the `:root` block of `src/styles.css`: warm paper `--paper #fbf3e4`, ink `--ink #1c1610`, brick accent `--pink #c33326` (the selected #E03B2C darkened so button and link text clears 4.5:1), stickers `--yellow`, `--teal`, `--violet`, `--orange`, plus `--pink-deep`/`--pink-soft`/`--mint`. Dark mode overrides them in the second `:root` block.
- Type: Gabarito (`--display`), Plus Jakarta Sans (`--sans`), Geist Mono (`--mono`), self-hosted in `public/fonts/` via `@font-face`; never a font CDN link.
- Buttons, chips and the dock are pills (2px ink border, hard offset shadow).
- The phone dock hides its text labels at or below 900px: with labels it squeezed the pill and the layout check caught overlapping text.
- Every control's accessible name is unique per screen. The Home "Recent activity" card once had a link whose visible text was exactly `Insights`, the same as the dock's `aria-label`, so a name lookup resolved to the card link instead of the dock; that link is now labelled `home.activityReport`.
- A name that is visible text must open with that text (WCAG 2.5.3). The reveal button reads "Reveal code", so its label is `Reveal code {tail} — {brand}`.

## Overlays, Escape, codes
- Escape pops one layer: palette → drawer → add → import → scan → open merchant folder, the folder via `closeFolderOnEscape` (a ref filled after `applyShelfNav`; calling it directly crashed with "used before initialization"). Android/history Back does the same through `popstate`.
- Render codes and PINs through `groupCode()` in fours (`NYKA 7H2M 4QRP 9WXD`), in `TearReveal` and in `CardDrawer`; copy still copies the normalised string.
- Two vouchers from one merchant shared "Reveal the Nykaa code" and a lookup opened the wrong one, so `TearReveal` appends the masked tail to every label.

## Money (integer paise)
- Vault amounts are integer paise end to end (`src/lib/money.ts`). Render with `money()` or `numberText()` from `src/lib/cards.ts` — never `toLocaleString` on a paise value. `CountUp` once formatted paise as rupees (₹13,35,000 for a ₹13,350 balance); it now goes through `numberText`.

## Card stock and edge light (`CardStock.tsx`)
- Layer order inside `CardStock` is sheen → bevel → **edge last**. The bevel's inner shadow paints over the rim, so the edge-light span must be the final child or it is invisible.
- `.cardstock__edge` is a masked ring (padding + `mask-composite: exclude`): an 8px radial rim, hot white at the top-left corner cooling into the brand hue (`--stock-edge-glow` mixes `--stock-tint`, set inline on `.cardstock`, with its own dark-mode pair). A linear-gradient rim reads as a flat border at card size — use the radial.
- Amounts, codes and labels are never overlaid by stock layers; the mask keeps everything inside the ring untouched.

## Merchant covers (`public/covers/*.svg`)
- Every cover is `viewBox="0 0 390 220"` and CSS keeps that ratio in `.cover` and `.folder__cover`; phone folder art is 173px wide, so art must read at that size.
- One visual system: warm field per merchant, ink outlines, cream/butter/sky/coral/mint/lilac objects, one ground shadow, small face. Two merchants must never share a composition — Blinkit and Zepto once both fell back to the food bowl.
- `MERCHANT_COVERS` in `src/components/VoucherCover.tsx` maps brand → file; `COVER_W`/`COVER_H` are exported for `BrandFolders.tsx`. Unknown merchants fall back to `cat-*.svg`.
- `scripts/build-proof.mjs` renders `proof/covers.svg`, a contact sheet at real 173px phone size (6 columns).

## Brand folders (Shelf)
- Two folders per row at 390px. The count appears once, on the projecting tab (`1 voucher`), never on the artwork.
- `.folder__body` reserves two name lines and stacks balance over a `19 days left` clock (never below 12px), so balances line up across a row.
- Folder order default is usable-first, nearest expiry (`sortFolders(..., 'expiry')`); lapsed and spent-only folders go last, spent-only show "Nothing to spend" without moving the clock.
- The Shelf is `page--shelf`: `max-width: none`. Export/Backup controls live in Settings → Privacy and data, not the Shelf footer.
- `.shelf__cats` wraps its chips (`flex-wrap: wrap`, 44px pills). It is deliberately not a sideways scroller: a rail always leaves one pill half visible, and the browser check counted that as clipped text ("GROCERY", "SHOPPING") at 360/390/412.
- The merchant mark on a folder is **one** die-cut sticker: `.folder__mark` is a 42px cream tile with a 3px cream cut edge and contact shadow, and `.folder__mark .brand-mark` drops its own `--line` border and paper fill (`background: transparent`, so a hand-drawn brand tile keeps its inline fill). With both frames the sticker read as a plate inside a plate. Logo art fills 82% of the tile.
- The Shelf's category menu (`.shelf__pop`) opens all twelve rows without scrolling at 390×844 (`max-height: min(calc(100dvh - 210px), 520px)`). At the earlier 420px cap it cut a row in half and the browser check reported the two cut labels as overlapping. Rows carry `scroll-snap-align: start` for short screens.

## Category counts and filters
- Category counts come from `bandCardCounts` (`src/lib/categories.ts`) applied to the whole vault plus the active search and status filter — never to the already-selected category, or "Everything" inherits the current folder's count.
- The Filters badge counts only what the sheet owns (status view, sort order); the category has its own dropdown and heading, so counting it showed "Filters 1" to someone who never opened Filters. `Clear filters` still resets the category too.

## Gradients, mascots, contrast
- `.cover` mixes only the card's `--cover-tint` with `#fff` and `#17110f`. Never mix in `var(--ink)`: it flips to cream in dark mode and washes out the corner.
- `.counter` (Home balance) carries an apricot bloom plus a pink glow; `:root[data-theme='dark'] .counter` overrides it with its own two blooms.
- Pouch and crate mascots are lit top-left with `--pouch-*` / `--crate-*` ramps in both `:root` blocks, applied as inline `fill: url(#…)` so the CSS class cannot override them. Ids come from `useId()`.
- The drawer zip carries a keychain charm (gold rings + gradient heart) and a six-spark burst once per open; both hidden in `.zip--compact` rows and off under reduced motion. `.zip__track` is `overflow: visible`; teeth rows inset 10px.
- Import choices are drawn, not emoji (`src/components/ImportArt.tsx`). The art sets its own `fill` attributes, so the stylesheet sets only `stroke` on `.importart` — a CSS `fill` rule overrides presentation attributes and flattens the stickers.
- Text on a `--paper` sticker takes `var(--ink)`: `.vtk .zip__hint` was fixed `#e5ddcd`, pale on cream in light mode at 12px. Status badges are solid (`.vdet__status--live` = `var(--mint)` + `--ink`); as a 42% colour-mix the drawer's READY chip measured under 4.5:1 at 1280.

## Scanner speed (`src/lib/ocr.ts`)
- Budget on a 1462×2048 phone screenshot, desktop Chrome, warm engine: `scanScreenshot` under ~800ms (1245ms before the two-engine read, 774ms after). Over ~1s on a desktop is a regression, not a slow phone.
- `MAX_SIDE` stays 1600.

## Release
- `APP_VERSION` in `src/lib/updates.ts` and `versionName`/`versionCode` in `android/app/build.gradle.kts` move together; `tests/updates.test.ts` fails when they drift.
