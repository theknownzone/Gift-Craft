# Card Crate

A warm, paper-and-ink organiser for gift cards. Every card keeps its company,
code, balance and expiry together, so you stop hunting through the photo
gallery at the checkout counter.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # type check + production bundle in dist/
npm run preview  # serve the production build
npm test         # node:test suite for the card helpers
```

## What it does

- **Scan a screenshot** — drop one or many card screenshots and the company,
  code, balance and expiry are read on the device and pre-filled. Batch scans
  become a review list: fix anything wrong, untick duplicates, add the lot.
- **Brand logos** — each card carries its company's mark (50+ real logos), and
  the rest get a colour-coded plate, so a brand is recognised before the code
  is read.
- **Search** by company, code, note or category; no scrolling required.
- **Expiry pressure** — badges count down, and anything inside 7 days surfaces
  in the “Expiring soon” view with a reminder line.
- **Copy a code from the tile** without opening the card.
- **Add a card** with balance, expiry, shelf, note and an optional screenshot.
  Duplicate codes, missing fields and past dates are rejected with inline errors.
- **Mark used / remove** from the detail sheet, with a two-step delete.
- **Brand folders** — “By brand” turns the shelf into one folder per shop: a
  brand-coloured cover, the card count, live balance and the nearest expiry, and
  a gold row for the three brands worth the most. Open a folder to see only its
  cards.
- **Filter and sort** by category, expiry, newest or highest value.
- **Backup** — export the crate as JSON and restore it later, or as CSV for a
  spreadsheet. Restores skip codes that are already on the shelf.
- **Everything stays in the browser** — cards are saved to `localStorage`
  under `card-crate.cards.v1`, no account or upload.

### The screenshot reader

`src/lib/ocr.ts` runs tesseract.js in a worker, served from this app's own files
(`public/tesseract`, `public/tessdata`, copied there by
`scripts/vendor-ocr.mjs` on `dev` and `build`), so the image never leaves the
device and there is no CDN round trip. Images are downscaled to 1600px and
greyscaled with a contrast stretch before reading, which takes about a second
on a phone screenshot. The engine (a few MB) is fetched in the background after
first paint and only when a scan needs it.

`src/lib/extract.ts` is the pure part: brand matching over ~90 companies with
aliases and one-letter OCR tolerance, code detection that groups
`AMZN 4F2K 9QDX 71LP` and `FK-9K2M-77AB-1XZ2` without swallowing label words,
rupee amounts (including a mangled `₹` read as `%`), and Indian-format dates
(`31/12/2026`, `05/2027`, `12 Mar 2027`). It is covered by `tests/extract.test.ts`.

The first visit seeds a demo shelf of ten cards; “Load demo shelf” restores it
after the crate is emptied. A corrupt saved crate is reported with a retry and
a safe way to start again without overwriting the data silently.

## Design

FRND's clothes on Card Crate's body: cream paper (`#FFF7F2`), ink strokes
(`#17110F`), a hot pink hero (`#FF3E84`), 2px borders, offset hard shadows,
pill buttons and sticker colour blocks in pink, yellow, cyan (`#4FE3FF`),
violet (`#8B4DFF`) and tangerine (`#FF6A1F`). Type is Gabarito for display,
Plus Jakarta Sans for text and Geist Mono for codes and labels, self-hosted in
`public/fonts/` so it loads without a font CDN. Category sets the plate colour:
Shopping pink, Food yellow, Travel cyan, Entertainment tangerine, Gaming
violet, Apps sky, Beauty blush, Other mint.

## Stack

Vite, React 19, TypeScript. Styling is plain CSS with design tokens in
`src/styles.css`; icons are inline SVG. No UI framework.

## Layout

```
src/App.tsx                  dashboard shell, search, filters, states, backup
src/components/CardTile.tsx  crate card with code copy
src/components/CardDrawer.tsx  detail sheet
src/components/AddCardDialog.tsx  add form + validation + auto-scan
src/components/ScanDialog.tsx     batch screenshot scan and review
src/components/BrandLogo.tsx      brand mark or colour-coded plate
src/lib/cards.ts             seed data, formatting, dates, persistence
src/lib/brands.ts            company catalog: aliases, shelf, colour
src/lib/logos.ts             brand marks (generated from simple-icons)
src/lib/ocr.ts               screenshot → text, on device
src/lib/extract.ts           text → brand, code, balance, expiry
src/lib/backup.ts            JSON backup, CSV export, restore validation
src/lib/useFocusTrap.ts      keeps keyboard focus inside open dialogs
src/styles.css               tokens, paper surfaces, responsive rules
scripts/vendor-ocr.mjs       copies the OCR engine into public/
scripts/build-logos.mjs      regenerates src/lib/logos.ts from simple-icons
tests/cards.test.ts          helper tests (node:test)
tests/extract.test.ts        scan parsing tests (node:test)
```
