# Go-live (Sat 28 Nov 2026, Europe/Madrid) — production

- Production deployment **bbb4fa99** (https://bbb4fa99.xmasgift-993.pages.dev)
- Wrangler lists it as Environment **Production**, branch **main**. Confirmed on https://www.xmasgift.shop (e.g. `/gifts/hundhaus-leash-lasso/` already 301s to `/hund-haus/`).
- Preview smoke first: **ffd6642b** (https://ffd6642b.xmasgift-993.pages.dev) — sitemap 549/549 200s; removed slug 301s.
- Work copy: `/workspace/audit-2026-11-28`. Backup left untouched: `/workspace/backup-before-audit-2026-11-28`. Previous prod was 7d64e346.

## Leash Lasso removal (before prod)
Removed HÜND HAUS Leash Lasso (`hundhaus-leash-lasso`) everywhere: gift page, brand/guide/shop-by-price cards, catalog (481→480), api/gifts.json (351→350), search-index, search-slim, sitemap (550→549), llms-full, story-match, advisor-catalog. Guide counts updated (under $25: 40→39; pet lovers: 52→51; stocking stuffers: 39→38). Brand page still has the other 14 HÜND HAUS gifts (including ball holder and sling puppy), so the collection is not left thin.

301s to the brand page `/hund-haus/`:
- `/gifts/hundhaus-leash-lasso/` and `/gifts/hundhaus-leash-lasso`
- `/go/hundhaus-leash-lasso/` and `/go/hundhaus-leash-lasso` (GO_REDIRECTS in `functions/_lib/go-map.js`; the old 302 merchant dest was removed)

Program detail: HÜND HAUS now “14 products…”.

## Functions files this go-live step
- `functions/_lib/go-map.js` (lasso dest removed; 301 to `/hund-haus/`)
- `functions/_lib/programs.js` (HÜND HAUS 15→14)
- `functions/_data/advisor-catalog.js` (lasso removed; `CATALOG_GENERATED` kept)
Not touched: `_middleware.js`, `/go/` handler, `stats*`.

## Production verification (www.xmasgift.shop)
- Homepage 200; deals banner and “Sales running now” present; official UHC image paths live; no leftover lasso. 375px screenshot: `/workspace/handoff/audit-2026-11-28/shots/prod-home-375.png` (no horizontal overflow).
- `/search/?q=dog` 200. `data/search-slim.json` is fresh (480 gifts, lasso gone).
- Deals banner: on the homepage and at `/black-friday-cyber-monday-deals/` (200, 28 verified sales). **`/deals/` and `/deals` are 404** (same as before this deploy; the site’s own links use `/black-friday-cyber-monday-deals/`).
- Sharper Image gift `/gifts/sharperimage-true-night-vision-binoculars/` 200, buy link via `/go/`.
- Removed slugs 301: `/gifts/bearaby-velvet-napper/` → `/guides/cozy-gifts/`; `/gifts/bocces-whole-holiday/` → `/guides/gifts-for-dogs/`; `/gifts/viator-gift-card/` → `/viator/`; `/gifts/hundhaus-leash-lasso/` and `/go/hundhaus-leash-lasso/` → `/hund-haus/`.
- `/go/sharperimage-true-night-vision-binoculars` 302 to Rakuten (`click.linksynergy.com`, mid=815, product murl).
- `/go/fma-dusk-rope-leash` 302 with `sca_ref=12772399.AMWC8xuW27`.
- `/go/uhc-lincoln-brief` 302 with `sca_ref=12772501.1BHkN84LSJV9CPpe`.
- `/mcp` GET 200, version **1.7.0**. `tools/list` returns 11 tools: find_handmade_and_unique_gifts, recommend_gifts_for_person, browse_by_category, search_gifts, get_gift_details, verify_price, get_maker_info, prepare_listing, get_trending_gifts, explain_gift_fit, compare_gifts.
- `/stats/` 200 login page (“Log in – Statistics – xmasgift.shop”), `cache-control: no-store`, no token in the HTML.
- Cache headers: `/gifts/*` `public, max-age=14400, s-maxage=3600, stale-while-revalidate=86400` (s-maxage/swr match `_headers`; browser max-age 14400 is from an edge/cache rule). Fresh `catalog.json` (cache-bust or after purge) is `public, max-age=0, s-maxage=3600, stale-while-revalidate=86400` as in `_headers`. `api/gifts.json` 200, 350 gifts, lasso gone, new Sharper Image items present.

## Edge cache note (not rolled back)
Right after deploy, `https://www.xmasgift.shop/catalog.json` and `/sitemap-0.xml` were still Cloudflare **HIT**s of the pre-go-live files (535 products / 604 sitemap URLs, old `max-age=14400`). The unique production host and a cache-bust query already served the new files (480 products, 549 URLs, lasso gone). HTML, redirects, `/go/`, search-slim and `api/gifts.json` were already the new site. A zone purge via the deploy API token returned **401** (token cannot purge the xmasgift.shop zone). Until the old 4-hour objects expire, or someone purges the zone cache in the Cloudflare dashboard (Caching → Purge Everything) for zone `xmasgift.shop`, some crawlers hitting `/catalog.json` or `/sitemap-0.xml` on www may still see the previous files.

## IndexNow
Posted 630 URLs (549 current sitemap + 71 removed + catalog/api/llms/sitemaps/guide .md) to `https://api.indexnow.org/indexnow` and `https://www.bing.com/indexnow`. Both HTTP **200**. List: `/workspace/handoff/audit-2026-11-28/golive-prod-indexnow-2026-11-28.json`. Key file at the site root returned 200.

## Rollback (only if needed)
Do **not** run `build_deals.py` with its default root (that writes into the work copy). Redeploy the backup as-is:

```
cd /workspace/backup-before-audit-2026-11-28 && mkdir -p node_modules/.cache && npx wrangler pages deploy . --project-name xmasgift --branch main --commit-dirty=true; rm -rf node_modules
```

Previous production deployment was **7d64e346**. After a rollback, purge the xmasgift.shop cache so www does not keep serving mixed objects.
