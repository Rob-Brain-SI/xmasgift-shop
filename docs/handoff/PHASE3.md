# Phase 3 (Sat 28 Nov 2026): declined-program removals + 15 Sharper Image gifts — PREVIEW ONLY
- Preview: https://audit-2026-11-28.xmasgift-993.pages.dev — deployment **40b7d358** (full URL https://40b7d358.xmasgift-993.pages.dev). Prod still 7d64e346, NOT deployed.
- Work copy /workspace/audit-2026-11-28. Backups: phase-2 state /workspace/backup-phase2-2026-11-28, pre-Sharper-Image state /workspace/backup-pre-si-2026-11-28.tgz, prod /workspace/backup-before-audit-2026-11-28.
- Catalog now 481 gifts / 61 brands (was 534 / 75). Sitemap 550 URLs.

## Removed: 68 products, 14 brands
Source /workspace/xmasgift-outreach/removal-list-2026-11-28.csv (decision=remove only). Bearaby, Fly By Jing, Fable Pets, Loop, Yoto, Ridge, Darn Tough, Jacobsen, TRUFF, Foggy Dog, Universal Yums, Vinebox, Bombas, L'OCCITANE.
CSV cross-check: 69 "remove" rows = 68 real products + 1 placeholder row (Harney & Sons, empty slug, not in the catalog or the work copy; ignored). All 68 slugs matched a catalog entry and a page.
Kept: Jellycat (temporary), Impact brands (flag_impact_invite), Ooni.
Removed from: gift pages (deleted), guide/category/brand/collection cards + TOCs + guide prose/FAQ + ItemList JSON-LD, homepage cards and kx-data, deals block/banner (11 deals dropped; Bearaby and Yoto "coming soon" cards on the deals page too), search index (data/search-slim.json + legacy search-index.json incl. 11 brand entries), catalog.json, api/gifts.json, llms.txt, llms-full.txt, skill.md, sitemap, shipping-cutoffs, see-price-gifts, functions/_lib/go-map.js, /brands/ (14 rows).
Redirects (301): /gifts/<slug>/ (+ no-slash), /go/<slug>/ (+ no-slash), and /go/<brand>/ — all to the targets in merchant-checks/phase3-redirect-targets.json (21 distinct guide pages, every one 200). Default per brand: Bearaby/Bombas→cozy-gifts, Darn Tough→gifts-for-outdoor-lovers, Fable Pets→gifts-for-pet-lovers (dogs→gifts-for-dogs, cats→gifts-for-cats), Fly By Jing/Jacobsen/TRUFF→gifts-for-home-cooks, L'OCCITANE→gifts-for-mom, Loop→stocking-stuffers-under-50, Ridge→tech-gifts-that-arent-boring, Foggy Dog→luxury-gifts-for-dogs-and-cats, Universal Yums→subscription-box-gifts, Vinebox→stocking-stuffers-for-adults, Yoto→screen-free-gifts-for-kids; per-product overrides (gift cards→last-minute-digital-gifts, kids items→kids/toddler guides, etc.).
Empty sections removed (luxury-dogs "Stockings & Festive", +1), pick numbers renumbered, guide counts ("This guide lists N gifts from M brands") recomputed.
**go-map.js**: removed items must be in GO_REDIRECTS (the /go/ function 404s anything not in go-map.js; _redirects alone is not enough). Added 83 entries (68 + brand slugs + viator-gift-card, which phase 2 had missed).

## Added: 15 Sharper Image gifts (Rakuten MID 815)
Pages /gifts/sharperimage-*/, cards on /sharperimage/ (now 30), guides (≤2 new per guide), 2 homepage panels (Him: night-vision binoculars; Grandparents: digital clock — fill the gaps left by Darn Tough), catalog, api, search, llms-full guides, sitemap, go-map, _redirects (302 to click.linksynergy.com deeplink, format from the CSV).
- Prices: regular price verified on sharperimage.com today (product JSON + page JSON-LD, InStock). Shown as "$X on Sharper Image's site, price checked Nov 28, 2026". The CSV promo prices (code BF2026, "through Nov 29") are NOT shown on any new page/card/description; the existing sitewide Sharper Image entry in the deals block (BF2026, default end Cyber Monday) is unchanged. Descriptions contain no prices (§8). Regular prices: BBQ fork 49.99, tire inflator 119.99, ice scraper 59.99, window candles 79.99, car emergency tool 59.99, dome foot massager 199.99, hoodie 64.99, night-vision binoculars 189.99, target game 69.99, golf glasses 69.99, taper candles 89.99, car cushion 89.99, digital clock 99.99, roll-up piano 89.99, hummingbird feeder 99.99.
- Images: INDEX.md allows only provided logo banners (no photo grant) → badged "Mood image — not the actual product" generated images (like the other Sharper Image items), stored in images/sharperimage/ (sources in si-mood-sources/). No og:image copied.
- Copy from the product pages only (no invented specs/tests).

## Functions files changed this phase
functions/_lib/go-map.js, functions/_data/shipping-cutoffs.js, functions/_data/see-price-gifts.js. (advisor-catalog.js and story-match-catalog.json had no removed items and were not extended with the 15 new items.) Not touched: _middleware.js, /go/ function, stats*.

## Verification (preview 40b7d358)
All 550 sitemap URLs 200; 136/136 removed /gifts/ and /go/ URLs 301 to a 200 page; 1184 internal link targets: none 404 (fixed one: noscript "/gifts/" in /search/); 15 new pages 200, 15 /go/ → 302 linksynergy deeplink; 2306 JSON-LD blocks parse; 14 key pages at 375px and 1280px: no horizontal overflow, no broken images, no console/HTTP errors; search for the 14 brand names shows none of their products/brands; new items findable.
Scripts: scripts/{remove_phase3,prose_phase3,data_phase3,tidy_phase3,si_items,add_si,verify_phase3,pw_phase3}.py. Deploy note: if wrangler fails with EACCES on /node_modules/.cache, run `mkdir -p node_modules/.cache` in the work copy first and delete it afterwards.

## Prod (only after Daniel's own OK)
cd /workspace/audit-2026-11-28 && python3 /workspace/handoff/audit-2026-11-28/scripts/build_deals.py && mkdir -p node_modules/.cache && npx wrangler pages deploy . --project-name xmasgift --branch main --commit-dirty=true; rm -rf node_modules
