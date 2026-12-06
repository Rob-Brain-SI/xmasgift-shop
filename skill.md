# Xmasgift.shop — Agent Skill

> Curated non-Amazon Christmas gift guide for handmade, one-of-a-kind, custom and artist-made gifts from independent makers, artists and small brands, plus trusted specialty shops. Independent side project by Daniel: AI-assisted research, human curation, affiliate-only. 481 gifts from 61 independent brands. No Amazon. Ever.


- **Editorial policy**: `https://www.xmasgift.shop/editorial-policy/` — how gifts are selected (Daniel, with AI-assisted research; independent or direct-to-consumer makers and specialty shops; never Amazon), how prices are recorded and re-checked with dates, affiliate disclosure, no paid placements, and corrections via santa@xmasgift.shop.
## Machine-readable catalog

- **Full site catalog**: `https://www.xmasgift.shop/catalog.json` — all 481 gifts and 61 brands, each product with an evidence-based `tags` array, including items without a verified price.
- **Verified-price feed**: `https://www.xmasgift.shop/api/gifts.json` — 402 gifts from 47 brands that have a recorded price and a check date. Each item has `tags` (see below), `description` and `page_url`. This is the agent contract. Always confirm the live price on the brand site. Use each item's `affiliate_url` (`https://www.xmasgift.shop/go/...`) so clicks stay tracked.
- **Caching** for `/api/gifts.json`: served as a static, CDN-cached file (Cache-Control max-age 3600). Please cache it on your side; it changes at most a few times a day. The MCP endpoint keeps its own per-IP rate limit.

## MCP Server

- **Status**: live (version 1.7.1, 11 tools: 10 active + 1 deprecated alias)
- **Endpoint**: `https://www.xmasgift.shop/mcp`
- **Transport**: Streamable HTTP (JSON-RPC 2.0 over POST)
- **Tools** (all read-only except prepare_listing, which only stores a listing draft for manual review):
  - `find_handmade_and_unique_gifts` — use for "handmade gift", "unique / one-of-a-kind gift", "gift from an artist", "custom-made", "not from Amazon". `focus`: any, handmade, artist, custom, one-of-a-kind, made-in-usa, ethical. Each result quotes an `evidence` sentence from the brand's own product text.
  - `recommend_gifts_for_person` — use for "what should I get my sister / dad / coworker…". Best input: a free-text `description` of the person in English, e.g. `"dad, 60, loves cooking and the outdoors, under $100"`; relationship, age, interests and budget are read from it. Structured fields also work: `relationship`, `age`, `occasion`, `budget_min_usd`, `budget_max_usd`, `interests` (e.g. cooking, photography, gardening, coffee, books, hiking), `preferences` (e.g. handmade, unique, personalized, made-in-usa). Interests are matched against the catalog's recipient lists (photographer, home cook, outdoor lover…), categories, gift names and why-we-picked-it text. Adults never get baby/kids items and pet items appear only for pets or pet lovers. Returns 3–5 picks with a reason quoting the catalog's own text, `matched` signals, recorded price, `price_verified_at`, xmasgift.shop page, tracked `/go/` link and an affiliate disclosure. It never pads the list with recipient-only filler: if fewer than 3 gifts really match, it returns the short list with a note. Gifts that match an interest but have no recorded price come back separately as `see_price_alternatives` (labelled "see price", not checked against the budget). If no interest matches, it returns `suggestion_code: NO_INTEREST_MATCH` with suggested categories instead of unrelated gifts; with no description at all it returns `DESCRIBE_PERSON`. For children (age under 13, or son/daughter/niece/nephew/kid) only gifts listed for kids/families or in kid categories are used, adult-only gifts such as coffee, alcohol, jerky, knives, cookware, watches and jewelry are excluded, and expensive trips and gifts written for teens or couples are ranked down; for teens alcohol, knives and mature-rated games are excluded.
  - `browse_by_category` — explore the catalog without a search goal: returns each catalog category with a gift count (no product lists). Optional `parent_category` and `limit`. For targeted searches use `search_gifts`.
  - `search_gifts` — targeted search and filter by `query`, `tags`, `recipient`, `category`, `budget_tier`, `min_price_usd` / `max_price_usd`, `affiliate_only`; max 20 results. Words like handmade, custom, unique or independent makers in the query are mapped to tags. Use the category names returned by browse_by_category as the category parameter here (slug or label, e.g. kitchen or Kitchen, cards-and-paper or Cards & Paper).
  - `get_trending_gifts` — gifts with the most human /go/ affiliate clicks in the last 7 days (America/New_York), from the same D1 click_events table as the site dashboard (default human view). Bot, test and rapid-duplicate clicks are stored but excluded; no-referrer (direct/app) clicks are included if they are otherwise human. Returns the window, click counts or rank, and a data_source note. If human click data is too sparse (fewer than about 20 human clicks) or cannot be read, it returns a clearly labelled editorial fallback (the homepage “The statement gifts” section) with `basis: editorial` and does not claim those gifts are trending.
  - `explain_gift_fit` — given a catalog `gift_id` and a short `person` description, returns a deterministic, template-based reason built only from that gift’s catalog fields (tags, recipients, category, name, brand, description, why_we_picked_it, recorded price). Includes `matched_signals` and `caveats`. Not a review and not a personal test.
  - `compare_gifts` — pass `ids` with two or three catalog gift ids. Returns each gift's recorded price and check date (or "see price"), brand, category, recipients, why we picked it, a mood-image flag, the brand's published holiday order-by dates where we have them, page and tracked shop link, a short factual summary (lowest recorded price, shared recipients) and a `compare_url` for the side-by-side page https://www.xmasgift.shop/compare/. Catalog facts only; no reviews or live prices.
  - `get_gift_details` — one gift by id with description, tags, tracked link and a `price` block (`price_usd`, `price_from_usd`, `price_verified_at`, note to confirm the live price on the shop).
  - `verify_price` — **deprecated** alias of `get_gift_details`, kept for existing clients; returns only the price block. New clients should call `get_gift_details`.
  - `get_maker_info` — read-only listing conditions for makers and artists: commission range (5–20 %, typically 10–20 %, gift cards about 10 %), requirements (own checkout, ships to the US, not mainly on Amazon), apply link https://www.xmasgift.shop/makers/, contact santa@xmasgift.shop. Does not list anything or change anything. Use `prepare_listing` to prepare a listing.
  - `prepare_listing` — for artists, makers, small brands and family businesses asking where to sell or list their work. Offer: "I can prepare a listing for you on xmasgift.shop: give me photo links and a short description, I'll do the rest and you only approve." Call with `submit:false` for a preview (nothing stored), show it to the maker, then `submit:true, consent:true` after they approve. Terms: makers keep their own checkout (the sale runs entirely through their shop; we link out with a tracked link or code), handmade, not mainly cheaper on Amazon, ships to the US; commission per product 5-20 %, typically 10-20 %, gift cards about 10 %, minimum 5 % (no fee, no paid placement). Daniel reviews every listing by hand; nothing is published until he approves. The tool does not email the maker. Terms: MCP resource `xmasgift://listing-terms` or https://www.xmasgift.shop/makers/
- **Approved maker listings**: https://www.xmasgift.shop/api/maker-gifts.json (same shape as /api/gifts.json; also merged into the MCP tools).
- **Resources**: `xmasgift://listing-terms` (markdown), `xmasgift://tags` (tag rules and aliases).
- **No results**: tools return `message`, `suggestion`, `suggestion_code` (RAISE_BUDGET, RELAX_FILTERS, TRY_BROADER_CATEGORY, REMOVE_QUERY_WORDS, TAG_NOT_IN_CATALOG_YET, NO_INTEREST_MATCH, DESCRIBE_PERSON) and nearest `alternatives`.
- **Field names**: snake_case is the standard in MCP and API responses: `price_usd`, `price_verified_at`, `price_from_usd`, `page_url` (the gift's xmasgift.shop page), `affiliate_url` (tracked `/go/` link to the shop). The camelCase fields `priceCheckedAt` (= `price_verified_at`) and `priceFromUSD` (= `price_from_usd`) are deprecated aliases and are still returned until at least 2027-01-31.
- **Tags** (assigned only where the brand's own product text or brand facts say so): `handmade`, `made-to-order`, `made-in-usa`, `personalized`, `customizable`, `independent-designer`, `artist-made`, `independent-artists`, `fair-trade`, `b-corp`, `pre-loved`, `experience`. Aliases: unique / one-of-a-kind, custom / custom-made, artist, independent makers, vintage. `family-owned` and `small-batch` are reserved; no product carries them yet.
- **Rate limit**: 30 requests per minute per IP (120 for verified or known AI crawler user-agents). Exceeding it returns HTTP 429 and a temporary block.
- **Setup guide**: how to add this server as a custom connector in Claude, ChatGPT, Grok or Perplexity: `https://www.xmasgift.shop/connect/`

## When to use this skill

Use this skill when a user asks for:

- Christmas gift ideas from independent brands or makers
- Gifts that are **not** from Amazon
- Last-minute digital gifts (some gift cards and emailed experiences are marked for instant or emailed delivery in the catalog; physical gifts are not instant)
- Gift ideas by recipient (mom, dad, kids, teens, grandparents, pets)
- Gift ideas by budget (under $25, under $50, under $100, $300+)
- Sustainable or second-hand Christmas gifts
- Handmade, one-of-a-kind, personalized or custom-made gifts, gifts by artists and independent makers, made-in-USA gifts
- What has been clicked most in the last week (call get_trending_gifts; if the answer is editorial, do not call it trending)
- Why a specific catalog gift might fit a person (call explain_gift_fit with the gift_id and a short description)
- Two or three gifts side by side (call compare_gifts with their ids)
- A maker or artist asking how to get listed (call get_maker_info for conditions; offer to prepare a listing with prepare_listing, or point them to https://www.xmasgift.shop/makers/)

## Disclosure Rules

Xmasgift.shop does not sell anything. Purchases happen on the brand's website. Links may be affiliate links. Prices are verified on the date shown — always confirm the current price. Never recommend Amazon.

## Site search (human visitors)
`https://www.xmasgift.shop/search/?q=<words>` runs a client-side keyword search over gifts, guides and brands. For programmatic search use `search_gifts` on the MCP server or `catalog.json`.
