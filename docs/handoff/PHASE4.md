# Phase 4 (Sat 28 Nov 2026): official images and logos — PREVIEW ONLY
- Preview: https://audit-2026-11-28.xmasgift-993.pages.dev — deployment **b0afeece** (https://b0afeece.xmasgift-993.pages.dev). Prod still 7d64e346, NOT deployed.
- Work copy /workspace/audit-2026-11-28. Official sources: /workspace/assets/usa-heritage-craft/, /workspace/handoff/affiliate-creatives/. Mood-image backups of the 9 replaced UHC bags: /workspace/handoff/audit-2026-11-28/uhc-mood-backup/.

## USA Heritage Craft
**Affiliate links:** all 13 `/go/` destinations (12 products + the brand) already used `https://usaheritagecraft.com/<product-path>?sca_ref=12772501.1BHkN84LSJV9CPpe` in `_redirects` and `functions/_lib/go-map.js`. Nothing to fix.

**Official product ads** (UpPromote, unaltered except resize/compress to 1600, 800 and 640 squares; no crop or retouch) are now the main image on 9 matching gifts, credited `Image: USA Heritage Craft`, with no mood badge:
- Lincoln Brief (01), Expedition (02), Heritage Dispatch (05 — clearest of 3 ads), Monroe Tote (04), Madison Petite (06), Franklin Courier (07), Pioneer Pack (08), Madison Carryall (10 — clearest of 4 ads), Shield Maiden (17, the official file already on the site, re-exported from source).
Unused extra ads remain in the assets folder only (Dispatch 03/16, Carryall 09/11/12, Shield Maiden 13/14/15). Overlay claims in the ads (e.g. Pioneer Pack “16-inch laptop”) were not copied into product copy.

**Still mood-only** (no official ad provided): Frontier Duffel, Voyager Duffel, Leather Conditioner. Mood badge and “Mood image — not the actual product” credit kept.

**No new products added** — every product in the ads was already in the catalog.

**Logo:** official colour logo on `/usa-heritage-craft/` (official-banner, unaltered, resize only) and in the `/brands/#usa-heritage-craft` row. Files: `/images/official/usa-heritage-craft/logo-color.jpg` (and 400/1600 variants).

Cards, guides, homepage (Him/lux panels), catalog, api, search, advisor-catalog, story-match, sitemap/og paths updated. Official images live under `/images/official/usa-heritage-craft/` so caches don’t keep serving the old mood files at the previous filenames.

## Logos for other brands (INDEX.md)
- **Sharper Image:** official logo banners were already on `/sharperimage/` (815_10000930 / 815_10000931). Left in place, unaltered.
- **Makeblock:** official logo PNG (4135×953, GoAffPro, transparency kept) on `/future-world/` in Featured robotics (white unaltered banner) and in the `/brands/#makeblock` row. Files: `/images/official/makeblock/logo.png` (and 400/1600).
- **INFANCIE:** the only GoAffPro asset is a 1080×1080 product collage (onesies with a Mother’s Choice badge), not a logo. No logo was added. Existing official product photos and `Image: INFANCIE` credits were left as they were.
- **Herb World:** mood-only, unchanged. No logo, no product shots.
- No logos added for brands whose terms/assets aren’t captured (HÜND HAUS, Found My Animal, Wild One, Zazzle, Viator, Sillbird, etc.).

## Functions files changed this phase
- `functions/_data/advisor-catalog.js` (mood flags for the 9 official UHC bags only).
Not touched: `_middleware.js`, `/go/`, `go-map.js`, `stats*`, shipping-cutoffs, see-price-gifts.

## Verification (preview b0afeece)
- All 550 sitemap URLs 200; official image and logo files 200.
- 2,302 JSON-LD blocks parse.
- 12 key pages at 375px and 1280px: no horizontal overflow, no broken images, no console/HTTP errors. Official ads show in full (1:1, object-fit contain) with the Image: USA Heritage Craft credit; Frontier stays mood; Makeblock and UHC logos appear unaltered.

## Prod (only after Daniel's own OK)
```
cd /workspace/audit-2026-11-28 && python3 /workspace/handoff/audit-2026-11-28/scripts/build_deals.py && mkdir -p node_modules/.cache && npx wrangler pages deploy . --project-name xmasgift --branch main --commit-dirty=true; rm -rf node_modules
```
