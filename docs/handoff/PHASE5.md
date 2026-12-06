# Phase 5 (Sat 28 Nov 2026, Europe/Madrid): UpPromote tracking for Found My Animal and HÜND HAUS — PREVIEW ONLY

- Preview: https://audit-2026-11-28.xmasgift-993.pages.dev — deployment **797d7af5** (https://797d7af5.xmasgift-993.pages.dev). Prod still 7d64e346, NOT deployed.
- Work copy: `/workspace/audit-2026-11-28`.

## Links
Every `/go/` destination for both brands already used the exact UpPromote refs in `functions/_lib/go-map.js` and `_redirects` (same values already on prod). Pages, `catalog.json`, `api/gifts.json`, llms files and MCP data already send buyers through `/go/…`, not a raw merchant URL. Deal “Source” links on the homepage and deals page stay untracked on purpose (copy says Source links carry no tracking). Catalog `brandUrl` / `brands[].url` are metadata, not buy buttons.

**Links changed this phase: Found My Animal 0 (13 already correct); HÜND HAUS 0 (16 already correct).**

Tracked destinations (unchanged):
- Found My Animal (12 products + brand shop): `https://www.foundmyanimal.com/<path>?sca_ref=12772399.AMWC8xuW27`
- HÜND HAUS (15 products + brand shop): `https://hundhaus.dog/<path>?sca_ref=12772484.adx0LCCiop`

No old `ref` or `sca_ref` values were present.

## Program / ordering flags
Already live in `functions/_lib/programs.js` (UpPromote, status live, 20%). All 27 catalog gifts already have `earning: true`, `is_affiliate: true` in `api/gifts.json`, `e: true` / `e: 1` in advisor-catalog and search-slim, and `sortWeight: 100`. None are in `functions/_data/see-price-gifts.js`, so affiliate-first ordering (gift-finder and search) does not demote them. Prices stay recorded; they are not “see price” items.

The only program-info edit this phase: Found My Animal’s detail line now also states the **30-day cookie** (already said 20%). HÜND HAUS detail already said 20%; no cookie window was given, so none was added.

## Destination checks (deployment 797d7af5)
Every `/go/<slug>` (and `/go/<slug>/`) for both brands returns **302** to a URL that carries the correct `sca_ref`. Following the curl redirect chain with a normal Chrome user-agent:

- All 13 Found My Animal destinations: final **200**, product/home titles match.
- 15 of 16 HÜND HAUS destinations: final **200**, titles match.
- **Broken destination:** `/go/hundhaus-leash-lasso` 302s correctly to `https://hundhaus.dog/products/leash-lasso?sca_ref=12772484.adx0LCCiop`, but that product URL now redirects to the shop homepage. The product is not in the current HÜND HAUS product sitemap (24 products). A leftover info page at `https://hundhaus.dog/pages/leash-lasso-dog-leash-holder` still links to the dead `/products/leash-lasso` path. The buy link was left unchanged (no live product path to retarget; the info page is not a checkout). The catalog still lists the gift at $12 (checked 28 Nov 2026). Flag before go-live.

A bare curl user-agent is 403’d by both shops’ bot protection; the 200s above used a Chrome UA.

## Other checks
- Sitemap: 550/550 URLs return 200 on this preview deployment.
- `build_deals.py` rerun before deploy (28 live deals).

## Functions files changed this phase
- `functions/_lib/programs.js` only (FMA 30-day cookie in the program detail).
Not touched: `_middleware.js`, `/go/`, `go-map.js`, `stats*`.

## Prod (only after Daniel's own OK)
```
cd /workspace/audit-2026-11-28 && python3 /workspace/handoff/audit-2026-11-28/scripts/build_deals.py && mkdir -p node_modules/.cache && npx wrangler pages deploy . --project-name xmasgift --branch main --commit-dirty=true; rm -rf node_modules
```
