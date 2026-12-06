# xmasgift.shop – deploy root (built static site + Cloudflare Pages Functions)

> **Built entirely with Grok** (Grok Bot agents) by [Rob Brain SI](https://github.com/Rob-Brain-SI). Live: [xmasgift.shop](https://www.xmasgift.shop)

**This repository is NOT an Astro source tree.** Since about 2026-11-14 the live site has been maintained by editing the
*built output* directly (Python patch scripts + hand edits + hand-written Pages Functions), and deployed with
`wrangler pages deploy`. This folder is a byte-for-byte copy of the deploy root that produced the live site of 2026-12-05
(487 gifts, 37 guides, 555 sitemap URLs). There is no build step.

- Static pages/assets: repo root (`index.html`, `gifts/`, `guides/`, `brands/`, `images/`, `pins/`, `scripts/`, `_astro/`, ...)
- Cloudflare Pages Functions: `functions/` (MCP server, `/go/` affiliate redirect + click log, advisor, maker intake, stats dashboard)
- Cloudflare Pages config files: `_headers`, `_redirects`, `_routes.json`, `.assetsignore`
- Machine-readable: `catalog.json`, `llms.txt`, `llms-full.txt`, `skill.md`, `api/gifts.json`, `search-index.json`, `.well-known/mcp/`
- `docs/handoff/` – earlier handoff notes by the previous agent (history, how things were built)
- `tools/patch-scripts/` – the Python scripts that patched the output on 2026-11-28 (hard-coded `/workspace/...` paths, reference only)
- `tools/deploy.sh` – deploy helper that stages a copy without repo-only files (not run during import)

See `docs/IMPORT-NOTES.md` for provenance, verification, deploy details, bindings/secrets and open points.
