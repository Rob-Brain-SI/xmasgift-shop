# Import notes (2026-12-06)

## Provenance
- Source folder on the Grok Bot box: `/workspace/audit-2026-11-28` (the "work copy" / deploy root; despite the name it is the
  production root). Prod deploys were run from it: `cd /workspace/audit-2026-11-28 && npx wrangler pages deploy . --project-name xmasgift --branch main --commit-dirty=true`
  (see docs/handoff/README.md and GOLIVE.md). Last change 2026-12-05 19:50 Madrid (Home Inn Candle + Apiary Gear, 480 -> 487 gifts).
- Verified against live www.xmasgift.shop on 2026-12-06: `catalog.json` and `llms.txt` are sha256-identical; `sitemap-0.xml`,
  `robots.txt`, `skill.md`, `llms-full.txt`, `search-index.json` identical; 67 sampled HTML pages (incl. new homeinn-* and apiary-* gifts)
  identical after normalising Cloudflare's e-mail-obfuscation rewrite.
- Counts: live catalog.json = 487 products / 37 guides / 63 brands; this folder = 487 / 37 / 63; sitemap 555 URLs.
  (`llms.txt` prose still says "481 curated gifts from 61 brands" – stale text in the file, same on live.)
- The last Astro source (`/workspace/xmasgifts-site`, 2026-11-10) builds 297 products / 33 guides / 715 pages – far behind. It was NOT used.

## Not buildable
No package-lock/Astro/scripts exist for this state; `package.json` is only `{"name":"xmasgift-shop-static","private":true}`.
Deploy = upload this directory. Functions compile: `npx wrangler pages functions build functions --outdir /tmp/out` succeeds.

## Cloudflare Pages
- Project name `xmasgift` (pages.dev subdomain `xmasgift-993`), production branch `main`, custom domain www.xmasgift.shop.
- Deployed via wrangler direct upload from the box (not git integration, as far as the transcripts/handoff show). A direct-upload Pages
  project cannot be switched to Git integration; connecting GitHub means creating a new Pages project (build command: none, output dir: `/`
  or a staged dir) and moving the domain. Make sure docs/, tools/, README.md are not served (use tools/deploy.sh, or exclude them).
- No wrangler.toml exists. Bindings are configured in the Cloudflare dashboard: D1 `STATS_DB`, Workers AI `AI`, plus `ASSETS` (automatic).
- Secrets/env vars read by functions (values NOT in repo): `STATS_PASSWORD`, `STATS_TOKEN`, `MAKER_ADMIN_TOKEN`, `CLICK_IP_SECRET`,
  `CF_ANALYTICS_TOKEN`, `MAKER_NOTIFY`.
- Cache: the deploy token could not purge the zone; purge via dashboard after deploys if stale files appear.

## Contains on purpose
- Affiliate links/IDs (Awin, Rakuten, UpPromote `sca_ref`, GoAffPro `ref`, Viator, Zazzle ...) in `functions/_lib/go-map.js`, `functions/_lib/programs.js`,
  `catalog.json`, `_redirects` – live business config, not credentials.
- `legal-notice/index.html` contains the owner's name, NIE and postal address (public legal notice). Keep the repo private.
- IndexNow key file `97d9ab9c53c9c2434f6638c86002442c.txt` is public by design.

## Excluded
node_modules (empty dir), .wrangler, __pycache__, .env*/.dev.vars (none existed), D1 exports, click/RUM data, maker submissions, backups, logs, screenshots, zips.

## Redaction (2026-12-06)
`legal-notice/index.html` in this repo has the owner's NIE and street address replaced with `[REDACTED IN REPO - see live site]`.
The live site keeps the full legal notice. **Do not deploy this repo copy as-is**: restore the full legal notice (from the live deploy root on the Grok Bot box, `/workspace/audit-2026-11-28/legal-notice/index.html`) before any deploy, otherwise the published aviso legal would be incomplete.
