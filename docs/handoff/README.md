# xmasgift.shop audit + preview cleanup (Sat 28 Nov 2026, Europe/Madrid)

> **Go-live is in GOLIVE.md (production deployment bbb4fa99). Phase 5 is in PHASE5.md. Phase 4 is in PHASE4.md. Phase 3 is in PHASE3.md.**

> **Phase 3 supersedes the status below: see PHASE3.md (preview deployment 40b7d358; go-map.js is now changed too).**

**PREVIEW ONLY. Prod NOT deployed.** Prod = deployment 7d64e346 (unchanged).
- Preview: https://audit-2026-11-28.xmasgift-993.pages.dev (last deployment d99e1d9d, Sat 28 Nov evening CET)
- Work copy (deploy root, contains functions/): **/workspace/audit-2026-11-28** (based on /workspace/nature-2026-11-26 = prod 7d64e346)
- Untouched prod copy / rollback source: **/workspace/backup-before-audit-2026-11-28**
- XS-35 (search/shipping/countdown, 26 Nov) was never built or deployed: only research/ exists. Its published cutoffs are now used here (data/shipping-cutoffs.json).

## ONE combined build for prod (Control Bot stats patch merged)
- /workspace/handoff/control-bot-stats-patch-2026-11-28.diff applied with `git apply` (clean, no conflicts; my work never touched those files). Result is byte-identical to Control Bot's work copy for all 5 files.
- functions/ files changed vs prod (merge list):
  - functions/mcp.js (me: recommend fix, see-price alternatives, compare_gifts, v1.7.0)
  - functions/_data/see-price-gifts.js (new, me), functions/_data/shipping-cutoffs.js (new, me), functions/_data/advisor-catalog.js (me: prices)
  - functions/_lib/programs.js (me: Sillbird program, all 4 /go/sillbird-* slugs map to "sillbird")
  - functions/stats/index.js (Control Bot patch + me: 1 line `sillbird: "Sillbird"` in the shop-name map)
  - functions/stats/madrid.js, functions/stats/rum.js (new), functions/_lib/click-log.js, functions/_lib/dashboard-html.js (Control Bot patch, unchanged)
  - NOT changed: functions/_middleware.js, functions/go/*, functions/_lib/go-map.js, _redirects
- Root config: _routes.json (+ /api/gifts.json exclude), _headers (/scripts/* and /styles/* 1-day cache), robots.txt, sitemap-0.xml.
- /stats/ on preview: login page 200, ?format=json 401 without token, wrong password 401 (no 500). I have no stats password/token, so I could not view the logged-in dashboard; Control Bot verified the same code on its own preview. D1 not touched.

## Prod deploy (only after Daniel's own OK)
```
cd /workspace/audit-2026-11-28 && rm -rf .wrangler && npx wrangler pages deploy . --project-name xmasgift --branch main --commit-dirty=true
```
Then IndexNow ping for changed URLs. Purge is not needed (versioned CSS/JS ?v=2026-11-28*).
**Rollback:** Cloudflare dashboard > Pages > xmasgift > Deployments > 7d64e346 > "Rollback" (API rollback returned 403 earlier), or re-deploy the backup:
`cd /workspace/backup-before-audit-2026-11-28 && npx wrangler pages deploy . --project-name xmasgift --branch main --commit-dirty=true`
(Note: the backup does NOT contain Control Bot's stats patch.)

## What changed (preview)
1. Seasonal: "See you next Christmas" only from Dec 26 (JS, visitor's local date; Dec 25 = greeting only). Black Friday copy neutralised: deals page title/H1 now "Holiday & Cyber Monday 2026 Gift Deals (Non-Amazon)" / "Holiday & Cyber Monday Deals 2026" (URL /black-friday-cyber-monday-deals/ kept for links; no invented deals). One countdown component on all 605 pages, JS-computed; no-JS fallback "Christmas Day is Friday, December 25, 2026." + "⚡ Instant digital gifts" link (no "--" placeholders visible). Homepage countdown block repaired (was missing its messages). Unified note: "🎁 Order early! Shipping cutoffs vary by retailer, so check each store's holiday delivery deadline. Missed one? ⚡ Instant digital gifts". Dec 15+ shows the last-minute message. Tested with ?now=2026-12-16/25/26.
2. Prices: 329 Shopify products re-checked on the brands' own sites in USD on Nov 28 (cart_currency=USD verified), incl. all 61 Herb World. Cards/pages say "price checked Nov 28, 2026" (sale prices labelled "(sale price; was $X)"). guides/*.md, llms*.txt, search-index, story-match, advisor catalog, JSON-LD synced. Sharper Image fact lines refreshed to Nov 28.
3. Herb World: the stale "Listed as unavailable on November 14" notices are gone everywhere (0 "November 14" left; last ones fixed: IRISgo cup page, both sizes in stock Nov 28; luxury guide HERB Business Bag $390 as of Nov 28). All 61 Herb products are in stock per Herb World's own Shopify data on Nov 28. Only variant notes remain (ÉLAN BLANC / MODA NOIR 100 ml unavailable; St. Tropez watches 45 mm unavailable). ÉLAN BLANC, MODA NOIR and the tester set are back in /api/gifts.json.
4. Truly out of stock on Nov 28 (marked "Currently out of stock", moved to the end of their rows, removed from /api/gifts.json): ecodunia-braided-cuff, ecodunia-rumi-cuff, ecodunia-sana-earrings, our-place-serving-spoons, fbj-advent, ekster-weekender, sharperimage-holographic-analog-clock. (None of them are Herb World.)
5. "See price": no Zazzle price could be verified (zazzle.com returns 403 to us). All price labels (1,210 occurrences in 252 files) now read "View price at <Brand>" (e.g. "View price at Zazzle"); product notes read "No checked price yet. The button opens <Brand> with today's price."; side box "View price at <Brand>". No prices invented. Monica Vinader card (403) shows "View price at Monica Vinader".
6. /gifts/sharperimage-3d-holographic-aquarium/: title "Sharper Image 3D Holographic Aquarium: Looping Sea-Life Display, No Tank Care | Xmasgift.shop"; meta "Sharper Image's plug-in 3D holographic aquarium shows looping marine-life scenes: the look of a small aquarium without feeding or tank care. $169.99 on Sharper Image's site (price checked Nov 28, 2026)." (og/twitter too).
7. Mood images: visible "Mood image" badge on all mood photos (mood-tag / product-media--mood on cards and product pages, incl. 4 Herb homepage cards that had none).
8. Homepage: new "Not sure where to start?" strip under the hero: 30-Second Gift Match (main CTA, works via /gift-finder/ which has a no-JS fallback), Last-minute digital gifts, Compare two gifts. "⚡ Digital gifts" added to the on-page menu (main nav already has "⚡ Last-Minute"). Advisor untouched (Beta label, "8 of 8 free questions", packs "Coming soon").
9. Homepage rebalance (cards swapped, no product deleted). Brand counts before → after (homepage cards):
   Zazzle 13→7, Viator 12→10, Sharper Image 7→6, USA Heritage Craft 6→6, Herb World 5→3, INFANCIE 4→4, Wild One 3, Found My Animal 3, HÜND HAUS 2, Makeblock 1; new: EcoDunia 3, Darn Tough 2, Timo & Violet 1, Luwello 1, Ekster 1, Fellow 1, Ooni 1, HexClad 1.
   World panels now max 2 per brand (her: UHC, Herb, Viator, EcoDunia; kids: INFANCIE×2, Timo & Violet, Zazzle; grandparents: Zazzle, Darn Tough, Sharper, Viator; him: UHC, Herb, Darn Tough, Zazzle; pets: Wild One, HÜND HAUS, FMA, Luwello; future: Sharper×2, Makeblock, Ekster). Luxury: Viator 4→2, Herb 2→1 (+Ooni, HexClad, Fellow). Jewelry: Zazzle 4→2 (+2 EcoDunia handmade fair-trade). Exception: "Gift Time" panel is 4× Viator (only experience partner). First visible blocks now show verified prices first.
10. Compare: new /compare/?a=slug&b=slug(&c=) page (client-side from catalog.json + data/shipping-cutoffs.json: price + check date, brand, category, recipients, why, mood flag, published order-by dates, links; no-JS fallback text). "⇄ Compare with another gift" link on all 537 gift pages. Added to sitemap.
11. Published holiday order-by dates (read Nov 26, from XS-35): Artifact Uprising, Darn Tough, Jacobsen Salt Co., Ugly Christmas Sweater, Universal Yums, Our Place; shown on their 20 product pages with source links, in compare, and in the MCP.
12. MCP v1.7.0 (server card, skill.md, llms.txt, connect page updated): recommend_gifts_for_person fixes (no recipient-only padding; bare Kitchen/Gourmet category = weak cooking match; outdoor cooking gear counts; unpriced interest matches returned as `see_price_alternatives`; kids <13 only kid-friendly items, expensive trips and teen/couple items ranked down, budget kept) + new tool `compare_gifts` (2–3 ids).
13. FAQ/connect/terms AI text: "Curated by Daniel, with AI-assisted research. …the final choice is his." (no testing claims).
14. Tech SEO: JSON-LD parse errors fixed (connect, terms, future-world; 0 invalid blocks site-wide); robots AI group now also disallows /api/admin/ and /makers/apply/; sitemap lastmod 2026-11-28 for all changed pages, /my-gift-list/ (noindex) removed, /compare/ added. Footer legal links (/legal-notice/, /privacy-policy/, /terms/) present on all 608 HTML pages; all 604 sitemap URLs return 200 on the preview.
15. Caching: /api/gifts.json excluded from Functions: warm TTFB on preview 70–84 ms (was 236–275 ms). Trade-off: the per-IP rate limit and the OPTIONS preflight for /api/gifts.json no longer run (simple GETs still get CORS via _headers); skill.md updated accordingly. /scripts/* and /styles/* now cached 1 day (all references are versioned).

## recommend_gifts_for_person before → after (mcp-test/before.json, after.json)
- Dad 60, cooking+outdoors, <$100. Before: paring knife, Fellow instant coffee (Kitchen-only filler), beef sticks, Charge 40, KettlePot last. After: HexClad paring knife $49, BioLite KettlePot $69.95 (outdoor cooking), Ooni Connect hub $79.20, Fly By Jing sampler $52.50, BioLite Charge 40 $52.39 + see-price: Solo Stove Bonfire/Ranger, Cotopaxi Teca beanie, Fellow Stagg EKG.
- MIL 65, photography/film cameras/gardening, <$80. Before: photo album + 4 mom-only fillers. After: only the ETW photo album (honest "only 1 gift… we do not pad"), + see-price: Aura frame, Artifact photo book & ornament, Vintage film cameras on eBay; gardening flagged as no match.
- Niece 9, nature+camping. Before: AlpenGlow, Allpa, Viator Kenai $223.85, Viator 3-day parks $620, BioLite Solar String (adult). After: Cotopaxi Allpa 18L $97.50, AlpenGlow Mini $49.95, Cotopaxi Llama Charm $18.75 (3 strong kid-friendly picks).

## Blocked / not done / for Daniel
- Zazzle (403) and Monica Vinader (403): prices not verifiable from here → neutral "View price at …".
- Loop Earplugs (cart in EUR) and Enjoy The Wood (currency unclear) not refreshed; non-Shopify brands (Viator, eBay, Zazzle, etc.) keep older check dates (many Nov 10/23).
- /go/ slugs (Control Bot's 31 non-product landings): NONE changed. Most are deliberate choose-a-model/marketplace landings (Anker "pick a size", KiwiCo "by age", Minted, Fashionphile, The RealReal, Rebag, Babbel gift page, Hatch /baby = Rest line page, Hatch /restore). Could not verify a product URL for: Therabody Theragun Mini, Solo Stove Bonfire/Ranger (403), Aura (multiple models), Artifact photo ornament (guessed URL 404s), Cotopaxi Allpa travel pack (several sizes; collection kept), Jellycat Bashful Bunny (collection of sizes), Tinggly, Storyworth. The 22 Zazzle 404s and Viator 403s in head-chains are bot blocks on HEAD, not proof of dead links.
- viator-gift-card: NOT fixed. Viator does not sell a gift card on viator.com (the official product is the "Global Experiences Card powered by Viator", sold via eGifter etc. and redeemed on globalexperiencescard.com), so there is no verified viator.com URL with pid/mcid. Daniel must decide: drop the item, or point it to a Viator page with pid/mcid and reword it.
- Non-US shipping notes: Herb World ("Ships from Germany…") is covered; Loop (Belgium), Enjoy The Wood and Monica Vinader have no note yet because I did not verify their published shipping/customs text.
- Dashboard Cache Rule (edge cache for HTML) can only be set in the Cloudflare dashboard.
- Live RUM on /stats/ needs a Pages secret CF_ANALYTICS_TOKEN (Control Bot note).
- Ooni prices are odd numbers (e.g. $399.16) because Ooni's own USD product data shows them that way on Nov 28.

## Files in this folder
live/ (audit snapshots), merchant-checks/ (Shopify checks, price-updates JSON, Sharper Image, OOS list), scripts/ (all idempotent scripts used), mcp-test/ (run.mjs, tools.mjs, before.json, after.json), shots/ (375px + desktop screenshots), homepage-brand-counts.json.
