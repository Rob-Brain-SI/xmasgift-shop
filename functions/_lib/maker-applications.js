/**
 * Maker / artist listings for xmasgift.shop (prepare_listing).
 * Flow: LLM or form sends a structured listing draft -> validate + light URL checks -> stored as pending in D1
 * -> Daniel reviews by hand -> approve (admin endpoint, secret) publishes it into D1 maker_products,
 * which the MCP, /api/maker-gifts.json, /makers/<slug>/ and /go/<slug>/ read. Nothing publishes without approval.
 * No email is sent to the maker. Makers sell through their own checkout; we link out with a tracked link or code.
 */

// Commission is set per product (material costs differ). Guideline only; below 5 % is flagged for editorial approval, not rejected.
export const COMMISSION_MIN_SUGGESTED_PCT = 5;
export const COMMISSION_GUIDANCE =
  "Commission is set per product: 5-20 %, typically 10-20 %. Suggested starting points: prints and small handmade pieces 15-20 %, mid material cost 10-15 %, high material cost (precious metals, furniture, large sculpture) 5-10 %, gift cards about 10 %. Minimum 5 % (lower only with Daniel's approval for exceptional pieces). If you already have a network program (Awin, Shopify Collabs...), its published rate applies.";
export const US_DUTIES = ["included", "seller-covers", "buyer-pays", "unknown"];
export const COMMISSION_TYPES = ["percent", "tiered", "per-product", "fixed-amount", "open-to-discuss"];
export const MAX_PRODUCTS = 10;
export const MAX_PHOTOS = 5;
// Notification to santa@xmasgift.shop is prepared but OFF (env.MAKER_NOTIFY === "on" only marks rows "pending").
export const NOTIFY_DEFAULT = "off";

export const CLAIMS = ["handmade", "one-of-a-kind", "made-to-order", "custom", "personalized", "artist-made", "family-owned", "small-batch", "made-in-usa", "fair-trade", "upcycled-or-vintage"];
// Maker claim -> catalog tag proposed for review (published only after Daniel approves).
export const CLAIM_TO_TAG = { handmade: "handmade", "one-of-a-kind": "one-of-a-kind", "made-to-order": "made-to-order", custom: "personalized", personalized: "personalized", "artist-made": "artist-made", "family-owned": "family-owned", "small-batch": "small-batch", "made-in-usa": "made-in-usa", "fair-trade": "fair-trade", "upcycled-or-vintage": "pre-loved" };
export const CHANNELS = ["own-website", "etsy", "shopify", "bigcartel", "squarespace", "faire", "markets-and-fairs", "own-studio-or-store", "instagram-or-social", "other-marketplace", "amazon"];
export const AFFILIATE_PLATFORMS = ["own-program", "uppromote", "goaffpro", "social-snowball", "awin", "shareasale", "impact", "rakuten", "cj", "refersion", "partnerstack", "other", "none-yet"];
export const CATEGORIES = ["Art", "Ceramics", "Jewelry", "Fashion", "Accessories", "Home", "Kitchen", "Cozy", "Kids", "Baby", "Pets", "Wellness", "Gourmet", "Cards & Paper", "Outdoor", "Other"];
// Storefront hosts where a maker's own shop can live (checkout belongs to the maker's store).
const STOREFRONT_HOSTS = /(^|\.)(myshopify\.com|bigcartel\.com|square\.site|squarespace\.com|wixsite\.com|storenvy\.com|gumroad\.com|ko-fi\.com|etsy\.com)$/i;
const BLOCKED_HOSTS = /(^|\.)amazon\.[a-z.]+$|(^|\.)amzn\.(to|com)$|(^|\.)a\.co$/i;

export const LISTING_TERMS_MD = `# List your handmade work on xmasgift.shop: terms

Xmasgift.shop is an independent, non-Amazon Christmas gift guide for shoppers in the United States, run by Daniel as a side project. Research is AI-assisted; every listing is checked by a person.

## Who can list
- Artists, makers, small studios and family businesses with handmade, one-of-a-kind, made-to-order, custom or artist-made work. No mass-produced goods or dropshipping.
- Makers anywhere in the world, as long as you ship to the United States.
- You sell through your **own checkout**: your own website or your own shop on Shopify, Etsy, Squarespace, Big Cartel or similar. The sale runs entirely through your shop: you keep payment, shipping and customer service, and we link out with a tracked link or code.
- Your work is not mainly sold cheaper on Amazon.
- In-stock work and gift cards (give now, make later) are especially welcome.

## How it works
1. **Step 1:** send your name, email, shop link, country and whether you ship to the US at https://www.xmasgift.shop/makers/. An AI assistant can also prepare a full listing for you through our MCP tool \`prepare_listing\`: you send photos and a short description (or your shop link) and approve the draft before it is sent.
2. **Review:** Daniel looks at your shop by hand. If it fits, you get a personal link to step 2.
3. **Step 2:** your products: category, links, prices, commission per product, photo links, gift card, lead time, US duties, image rights and the terms.
4. **Approval:** Daniel checks every product. Nothing is published without his approval. Approved products go live on xmasgift.shop (a page per piece, our catalog feed and the MCP tools AI assistants use), with tracked links to your shop.

## Commission
- ${COMMISSION_GUIDANCE}
- No listing fee and no paid placement.
- Tracking: the simplest way is a unique discount or referral code for xmasgift (Shopify, Etsy and Squarespace have built-in codes), or a free affiliate app such as GoAffPro or UpPromote, or Shopify Collabs.

## Honest listings
We only call a piece handmade, one-of-a-kind, custom, artist-made or family-owned when your own shop says so. Prices are shown with the date they were checked. You can update or remove a listing at any time, and we can decline or unpublish listings.

## Your data
We store what you send (including your contact email) to review and publish your listing and to contact you about it. Ask santa@xmasgift.shop to delete it at any time.
`;

function str(v, max) {
  return v == null ? "" : String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ").trim().slice(0, max);
}
function list(v) {
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
  if (v == null || v === "") return [];
  return String(v).split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
}
const normEnum = (v) => String(v).toLowerCase().trim().replace(/[\s_/]+/g, "-");
export const slugify = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
const EMAIL_RE = /^[^\s@<>()",;:]{1,64}@[^\s@<>()",;:]{1,255}\.[a-z]{2,24}$/i;

function parseUrl(u) {
  try {
    const url = new URL(String(u).trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return { ok: false, reason: "must start with https://" };
    if (BLOCKED_HOSTS.test(url.hostname)) return { ok: false, reason: "is an Amazon link; Amazon is not accepted", amazon: true };
    return { ok: true, url, href: url.toString().slice(0, 600) };
  } catch {
    return { ok: false, reason: "is not a valid URL" };
  }
}
const baseHost = (h) => h.toLowerCase().replace(/^www\./, "");
/** Product must live on the maker's own shop: same domain as website_url, or a storefront host. */
function ownShopCheck(productUrl, siteUrl) {
  const p = baseHost(productUrl.hostname), s = baseHost(siteUrl.hostname);
  if (p === s || p.endsWith("." + s) || s.endsWith("." + p)) return { ok: true, platform: null };
  if (STOREFRONT_HOSTS.test(p)) return { ok: true, platform: p.split(".").slice(-2).join(".") };
  return { ok: false };
}

/** Validate a listing draft. Returns { ok, data } or { ok:false, code, errors }. */
export function validateListing(input) {
  const a = input && typeof input === "object" ? input : {};
  const m = a.maker && typeof a.maker === "object" ? a.maker : a; // accept nested or flat maker fields
  const errors = [];
  const d = {};
  d.maker_name = str(m.maker_name ?? m.name ?? m.brand_name, 120);
  if (d.maker_name.length < 2) errors.push({ field: "maker.name", message: "Maker or brand name is required." });
  d.contact_name = str(m.contact_name, 120) || null;
  d.contact_email = str(m.contact_email ?? m.email, 254).toLowerCase();
  if (!EMAIL_RE.test(d.contact_email)) errors.push({ field: "maker.contact_email", message: "A valid contact email is required (we reply by email)." });
  const site = parseUrl(m.website_url ?? m.shop_url ?? "");
  if (!site.ok) errors.push({ field: "maker.website_url", message: "Shop URL " + site.reason + "." });
  else d.website_url = site.href;
  d.about = str(m.about ?? m.what_you_make, 1500);
  if (d.about.length < 10) errors.push({ field: "maker.about", message: "Describe who you are and what you make (a sentence or two)." });
  d.country = str(m.country, 80);
  if (d.country.length < 2) errors.push({ field: "maker.country", message: "Country you ship from is required." });
  d.ships_to = list(m.ships_to).map((x) => str(x, 60)).slice(0, 30);
  if (!d.ships_to.length) errors.push({ field: "maker.ships_to", message: "Where do you ship? The guide is for US shoppers." });
  d.ships_to_us = d.ships_to.some((x) => /^(us|usa|united states|united states of america|worldwide|international)$/i.test(x));
  const claims = [...new Set(list(m.claims ?? a.claims).map(normEnum))];
  const badClaims = claims.filter((c) => !CLAIMS.includes(c));
  if (!claims.length) errors.push({ field: "maker.claims", message: "Pick at least one that is true and visible on your shop: " + CLAIMS.join(", ") + "." });
  if (badClaims.length) errors.push({ field: "maker.claims", message: "Unknown claim(s): " + badClaims.join(", ") + ". Allowed: " + CLAIMS.join(", ") + "." });
  d.claims = claims.filter((c) => CLAIMS.includes(c));
  d.claims_details = str(m.claims_details, 1500) || null;
  const channels = [...new Set(list(m.sales_channels ?? a.sales_channels).map(normEnum))].filter((c) => CHANNELS.includes(c));
  d.sales_channels = channels;
  const pa = m.primarily_amazon ?? a.primarily_amazon;
  if (pa === true || pa === "true" || pa === "yes") return { ok: false, code: "PRIMARILY_AMAZON", errors: [{ field: "maker.primarily_amazon", message: "Xmasgift.shop is a non-Amazon guide, so shops that sell mainly on Amazon are not listed." }] };
  if (pa !== false && pa !== "false" && pa !== "no") errors.push({ field: "maker.primarily_amazon", message: "Confirm with false that you do not sell mainly on Amazon." });
  d.social_url = null;
  if (m.social_url) { const u = parseUrl(m.social_url); if (u.ok) d.social_url = u.href; }

  // Affiliate + flexible commission
  const af = a.affiliate && typeof a.affiliate === "object" ? a.affiliate : a;
  d.affiliate_platform = normEnum(af.platform ?? af.affiliate_platform ?? "none-yet");
  if (!AFFILIATE_PLATFORMS.includes(d.affiliate_platform)) errors.push({ field: "affiliate.platform", message: "Affiliate platform must be one of: " + AFFILIATE_PLATFORMS.join(", ") + "." });
  d.affiliate_program_url = null;
  if (af.program_url ?? af.affiliate_program_url) { const u = parseUrl(af.program_url ?? af.affiliate_program_url); if (u.ok) d.affiliate_program_url = u.href; }
  const co = af.commission_offer && typeof af.commission_offer === "object" ? af.commission_offer : { type: af.commission_type, percent: af.commission_pct, note: af.commission_note };
  const ctype = normEnum(co.type || (co.percent != null && co.percent !== "" ? "percent" : "open-to-discuss"));
  if (!COMMISSION_TYPES.includes(ctype)) errors.push({ field: "affiliate.commission_offer.type", message: "Commission type must be one of: " + COMMISSION_TYPES.join(", ") + "." });
  const cpct = co.percent == null || co.percent === "" ? null : Number(co.percent);
  if (cpct != null && (!Number.isFinite(cpct) || cpct < 0 || cpct > 90)) errors.push({ field: "affiliate.commission_offer.percent", message: "Percent must be a number between 0 and 90." });
  if (ctype === "percent" && cpct == null) errors.push({ field: "affiliate.commission_offer.percent", message: "Give the percent, or choose type open-to-discuss." });
  d.commission_offer = { type: ctype, percent: cpct != null && Number.isFinite(cpct) ? Math.round(cpct * 10) / 10 : null, note: str(co.note, 600) || null };

  // Products (listing drafts)
  const prods = Array.isArray(a.products) ? a.products.slice(0, MAX_PRODUCTS) : [];
  if (!prods.length) errors.push({ field: "products", message: "Add at least one product with title, description, price_usd, product_url and photo_urls." });
  d.products = [];
  prods.forEach((p, i) => {
    p = p && typeof p === "object" ? p : {};
    const f = (k) => `products[${i}].${k}`;
    const title = str(p.title ?? p.name, 140);
    const description = str(p.description, 1200);
    const price = Number(p.price_usd);
    if (title.length < 3) errors.push({ field: f("title"), message: "Product title is required." });
    if (description.length < 20) errors.push({ field: f("description"), message: "A short description is required (at least a sentence: material, size, how it is made)." });
    if (!Number.isFinite(price) || price <= 0 || price > 100000) errors.push({ field: f("price_usd"), message: "Price in USD is required (a number)." });
    const pu = parseUrl(p.product_url ?? p.url ?? "");
    let platform = null;
    if (!pu.ok) errors.push({ field: f("product_url"), message: "Product URL " + pu.reason + "." });
    else if (site.ok) {
      const own = ownShopCheck(pu.url, site.url);
      if (!own.ok) errors.push({ field: f("product_url"), message: `The product link must go to your own shop (${baseHost(site.url.hostname)}) or your own storefront on Shopify, Big Cartel, Squarespace, Etsy or similar,, where buyers check out with you.` });
      platform = own.platform;
    }
    const photos = list(p.photo_urls ?? p.photos).slice(0, MAX_PHOTOS);
    const okPhotos = [];
    photos.forEach((ph, j) => { const u = parseUrl(ph); if (u.ok && u.url.protocol === "https:") okPhotos.push(u.href); else errors.push({ field: `${f("photo_urls")}[${j}]`, message: "Photo must be an https:// image link (for example the image URL from your shop)." }); });
    if (!photos.length) errors.push({ field: f("photo_urls"), message: "At least one photo link (https) is required." });
    const pcl = [...new Set(list(p.tags ?? p.claims).map(normEnum))].filter((c) => CLAIMS.includes(c));
    const cat = str(p.category, 40);
    const ppct = p.commission_pct == null || p.commission_pct === "" ? null : Number(p.commission_pct);
    d.products.push({
      title, description,
      price_usd: Number.isFinite(price) ? Math.round(price * 100) / 100 : null,
      price_is_from: Boolean(p.price_is_from),
      product_url: pu.ok ? pu.href : null,
      storefront_platform: platform,
      photo_urls: okPhotos,
      claims: pcl.length ? pcl : d.claims,
      category: CATEGORIES.find((c) => c.toLowerCase() === cat.toLowerCase()) || (cat ? "Other" : null),
      recipients: list(p.recipients).map((x) => slugify(x)).filter(Boolean).slice(0, 8),
      made_to_order_days: Number.isFinite(Number(p.made_to_order_days)) && Number(p.made_to_order_days) > 0 ? Math.round(Number(p.made_to_order_days)) : null,
      commission_pct: ppct != null && Number.isFinite(ppct) && ppct >= 0 && ppct <= 90 ? ppct : null,
      commission_note: str(p.commission_note, 300) || null,
      in_stock: p.in_stock === true || p.in_stock === "yes" || p.in_stock === "true" ? true : p.in_stock === false || p.in_stock === "no" ? false : null,
      lead_time_days: Number.isFinite(Number(p.lead_time_days)) && Number(p.lead_time_days) >= 0 && p.lead_time_days !== "" && p.lead_time_days != null ? Math.round(Number(p.lead_time_days)) : null,
    });
  });
  const duties = normEnum(m.us_duties ?? a.us_duties ?? "unknown");
  d.us_duties = US_DUTIES.includes(duties) ? duties : "unknown";
  const gc = a.gift_card && typeof a.gift_card === "object" ? a.gift_card : {};
  d.gift_card = { offered: gc.offered === true || gc.offered === "yes" || gc.offered === "true", url: null, commission_pct: null, note: str(gc.note, 300) || null };
  if (gc.url) { const u = parseUrl(gc.url); if (u.ok) d.gift_card.url = u.href; else errors.push({ field: "gift_card.url", message: "Gift card URL " + u.reason + "." }); }
  if (gc.commission_pct != null && gc.commission_pct !== "") { const g = Number(gc.commission_pct); if (Number.isFinite(g) && g >= 0 && g <= 90) d.gift_card.commission_pct = g; }
  d.tracking = str(af.tracking ?? a.tracking, 300) || null; // referral code or affiliate link the maker set up for xmasgift
  d.image_rights = a.image_rights === true || a.image_rights === "true" || a.image_rights === "yes";
  d.message = str(a.message, 1500) || null;
  if (errors.length) return { ok: false, code: "INVALID_LISTING", errors };
  const flags = [];
  if (d.affiliate_platform === "none-yet" && !d.tracking) flags.push("no_affiliate_tracking_yet");
  if (d.affiliate_platform === "none-yet" && d.tracking) flags.push("tracking_code_to_verify");
  if (d.commission_offer.type === "open-to-discuss") flags.push("commission_to_discuss");
  if (!d.ships_to_us) flags.push("does_not_ship_to_us");
  if (d.sales_channels.includes("amazon")) flags.push("also_sells_on_amazon");
  if (d.products.some((p) => p.storefront_platform === "etsy.com")) flags.push("etsy_checkout");
  if (d.products.some((p) => p.commission_pct != null && p.commission_pct < COMMISSION_MIN_SUGGESTED_PCT) || (d.commission_offer.percent != null && d.commission_offer.percent < COMMISSION_MIN_SUGGESTED_PCT)) flags.push("commission_below_5_needs_editorial_ok");
  if (d.products.some((p) => p.commission_pct == null) && d.commission_offer.type !== "percent") flags.push("commission_missing_for_some_products");
  if (!d.image_rights) flags.push("image_rights_not_confirmed");
  d.review_flags = flags;
  return { ok: true, data: d };
}

/** Best-effort checks of the maker's pages (reachable, price visible, photos are images). Never blocks. */
export async function checkUrls(d) {
  const withTimeout = (url, opts) => Promise.race([fetch(url, { redirect: "follow", headers: { "User-Agent": "xmasgift.shop listing check (+https://www.xmasgift.shop/makers/)" }, ...opts }), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 4000))]);
  const jobs = d.products.slice(0, 5).map(async (p) => {
    const res = { product_url_status: null, price_seen_on_page: null, first_photo_is_image: null };
    try {
      const r = await withTimeout(p.product_url, { method: "GET" });
      res.product_url_status = r.status;
      if (r.ok) {
        const html = (await r.text()).slice(0, 600000);
        const n = p.price_usd;
        const cands = [n.toFixed(2), String(n), Math.round(n * 100).toString()];
        res.price_seen_on_page = cands.some((c) => html.includes(c));
      }
    } catch (e) { res.product_url_status = "error: " + String(e.message || e).slice(0, 60); }
    try {
      const r = await withTimeout(p.photo_urls[0], { method: "HEAD" });
      res.first_photo_is_image = r.ok && /^image\//i.test(r.headers.get("content-type") || "");
    } catch { res.first_photo_is_image = false; }
    p.checks = res;
  });
  await Promise.all(jobs);
  if (d.products.some((p) => p.checks && p.checks.product_url_status !== 200)) d.review_flags.push("product_url_not_reachable");
  if (d.products.some((p) => p.checks && p.checks.price_seen_on_page === false)) d.review_flags.push("price_not_seen_on_page");
  if (d.products.some((p) => p.checks && p.checks.first_photo_is_image === false)) d.review_flags.push("photo_not_verified");
}

export function planSlug(makerName, title) {
  return ("mk-" + slugify(makerName).slice(0, 24) + "-" + slugify(title).slice(0, 40)).replace(/-+$/g, "");
}

/** What the published card would look like (for the maker to approve before submitting). */
export function draftPreview(d) {
  return d.products.map((p) => {
    const slug = planSlug(d.maker_name, p.title);
    return {
      title: p.title,
      brand: d.maker_name,
      price_display: (p.price_is_from ? "from " : "") + "$" + p.price_usd.toFixed(p.price_usd % 1 ? 2 : 0),
      description: p.description,
      photo: p.photo_urls[0],
      proposed_tags: p.claims.map((c) => CLAIM_TO_TAG[c]).filter(Boolean),
      tags_note: "Tags are published only after Daniel confirms them on your shop.",
      buy_link_goes_to: p.product_url,
      planned_page: "https://www.xmasgift.shop/makers/" + slug + "/",
      planned_tracked_link: "https://www.xmasgift.shop/go/" + slug + "/",
      commission: p.commission_pct != null ? p.commission_pct + " %" + (p.commission_note ? " (" + p.commission_note + ")" : "") : d.commission_offer.type === "percent" ? d.commission_offer.percent + " %" : d.commission_offer.type + (d.commission_offer.note ? ": " + d.commission_offer.note : ""),
      checks: p.checks || undefined,
    };
  });
}

export const APPS_SQL = `CREATE TABLE IF NOT EXISTS maker_applications (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  source TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  maker_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  website_url TEXT NOT NULL,
  commission_pct REAL,
  affiliate_platform TEXT,
  claims TEXT,
  review_flags TEXT,
  payload TEXT NOT NULL,
  ip_hash TEXT,
  host TEXT,
  notify_status TEXT NOT NULL DEFAULT 'off',
  is_test INTEGER NOT NULL DEFAULT 0
)`;
export const PRODUCTS_SQL = `CREATE TABLE IF NOT EXISTS maker_products (
  slug TEXT PRIMARY KEY,
  application_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published',
  approved_at TEXT NOT NULL,
  affiliate_url TEXT,
  is_affiliate INTEGER NOT NULL DEFAULT 0,
  data TEXT NOT NULL
)`;
let ready = false;
export async function ensureTables(db) {
  if (ready) return;
  await db.prepare(APPS_SQL).run();
  await db.prepare(PRODUCTS_SQL).run();
  ready = true;
}

async function sha256Hex(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
function newId() {
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const r = [...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `XMA-${day}-${r}`;
}

export function nextSteps(d) {
  const s = [
    "Daniel reviews every listing by hand. Nothing is published automatically and not every piece is accepted.",
    "No fee and no paid placement. Commission is set per product (5-20 %, typically 10-20 %).",
    "We reply by email from santa@xmasgift.shop. If approved, we set up tracking with your affiliate program and publish the products as shown in the preview.",
    "The sale runs entirely through your own shop; we link out with a tracked link or code.",
  ];
  if (d.review_flags.includes("no_affiliate_tracking_yet")) s.splice(2, 0, "You have no affiliate tracking yet. The easiest way to track sales is a personal discount code for xmasgift (built into Shopify, Etsy and Squarespace) or a free app such as GoAffPro or UpPromote; we can help you set it up.");
  if (d.review_flags.includes("does_not_ship_to_us")) s.splice(2, 0, "Our guide is for US shoppers. If you do not ship to the US, we probably cannot list you yet.");
  return s;
}

async function store(env, request, d, source) {
  if (!env || !env.STATS_DB) return { ok: false };
  const db = env.STATS_DB;
  await ensureTables(db);
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const dup = await db.prepare("SELECT id FROM maker_applications WHERE contact_email = ?1 AND website_url = ?2 AND created_at > ?3 AND status = 'new' LIMIT 1").bind(d.contact_email, d.website_url, since).first();
  if (dup) return { ok: true, id: dup.id, duplicate: true };
  const id = newId();
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const isTest = /\+xmasgift-test@|@example\.(com|org|net)$/i.test(d.contact_email) ? 1 : 0;
  await db.prepare(
    `INSERT INTO maker_applications (id, created_at, source, status, maker_name, contact_email, website_url, commission_pct, affiliate_platform, claims, review_flags, payload, ip_hash, host, notify_status, is_test)
     VALUES (?1, ?2, ?3, 'new', ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)`
  ).bind(id, new Date().toISOString(), source, d.maker_name, d.contact_email, d.website_url, d.commission_offer.percent, d.affiliate_platform, d.claims.join(","), d.review_flags.join(","), JSON.stringify(d), await sha256Hex("xmasgift|" + ip), new URL(request.url).hostname, env.MAKER_NOTIFY === "on" ? "pending" : "off", isTest).run();
  return { ok: true, id, duplicate: false };
}

/**
 * Shared by MCP prepare_listing and the /makers/ form.
 * submit=false: validate + preview only (nothing stored, consent not needed).
 * submit=true: needs consent=true; stores as pending review.
 */
export async function prepareListing(env, request, input, source) {
  const a = input && typeof input === "object" ? input : {};
  const submit = a.submit === true || a.submit === "true";
  const v = validateListing(a);
  if (!v.ok) {
    return {
      ok: false, code: v.code,
      message: v.code === "PRIMARILY_AMAZON" ? "Not eligible: xmasgift.shop does not list shops that sell mainly on Amazon." : "Some fields are missing or invalid. Nothing was stored.",
      errors: v.errors,
      terms_summary: "Handmade, one-of-a-kind, custom or artist-made work sold through the maker's own checkout (not mainly cheaper on Amazon), shipped to the US. Commission per product 5-20 % (typically 10-20 %, gift cards about 10 %), no paid placement. Daniel reviews every listing by hand.",
      terms_url: "https://www.xmasgift.shop/makers/",
    };
  }
  const d = v.data;
  await checkUrls(d).catch(() => {});
  const preview = draftPreview(d);
  if (!submit) {
    return { ok: true, status: "preview_only", stored: false, message: "Draft looks valid. Show this preview to the maker; when they approve, call again with submit=true and consent=true.", preview, review_flags: d.review_flags, commission_guidance: COMMISSION_GUIDANCE };
  }
  if (a.consent !== true && a.consent !== "true" && a.consent !== "on" && a.consent !== "yes" || !d.image_rights) {
    return { ok: false, code: "CONSENT_REQUIRED", message: "The maker must agree to the listing terms (own checkout, sale runs through their shop, handmade, not mainly cheaper on Amazon, ships to the US), confirm image rights (image_rights=true) and agree to xmasgift.shop storing the draft to review it and reply by email. Nothing was stored.", errors: [{ field: "consent", message: "Set consent to true only after the maker explicitly agreed." }], preview };
  }
  let st;
  try { st = await store(env, request, d, source); } catch (e) { console.error("maker-listing-store-failed", String(e).slice(0, 300)); st = { ok: false }; }
  if (!st.ok) return { ok: false, code: "STORAGE_UNAVAILABLE", message: "We could not save the listing right now. Nothing was stored. Please try again later or email the same details to santa@xmasgift.shop.", errors: [] };
  return {
    ok: true,
    application_id: st.id,
    status: st.duplicate ? "already_received" : "pending_review",
    stored: true,
    message: st.duplicate ? "We already have this listing from the last 24 hours, so we kept the first one." : "Thank you! The listing draft was saved for Daniel's review.",
    preview,
    review_flags: d.review_flags,
    next_steps: nextSteps(d),
    published: false,
    email_sent: false,
    terms_url: "https://www.xmasgift.shop/makers/",
  };
}

/** Published maker products in /api/gifts.json shape (used by the MCP and /api/maker-gifts.json). */
export async function publishedMakerGifts(env) {
  if (!env || !env.STATS_DB) return [];
  try {
    await ensureTables(env.STATS_DB);
    const rows = await env.STATS_DB.prepare("SELECT slug, approved_at, affiliate_url, is_affiliate, data FROM maker_products WHERE status = 'published' ORDER BY approved_at DESC LIMIT 500").all();
    return (rows.results || []).map((r) => {
      const p = JSON.parse(r.data);
      const price = p.price_usd;
      const tier = price < 25 ? "under-25" : price < 50 ? "25-50" : price < 100 ? "50-100" : price < 300 ? "100-300" : "300-plus";
      return {
        id: r.slug,
        name: p.title,
        brand: p.maker_name,
        price_usd: price,
        price_verified_at: String(r.approved_at).slice(0, 10),
        category: p.category || "Handmade",
        recipient: p.recipients || [],
        budget_tier: tier,
        why_we_picked_it: p.why || p.description.split(/(?<=[.!?])\s/)[0],
        affiliate_url: "https://www.xmasgift.shop/go/" + r.slug + "/",
        seller_note: "Sold by " + p.maker_name + " through their own shop: payment, shipping and service are handled by the maker. Listed via a maker listing that Daniel reviewed; description by the maker." + (p.made_to_order_days || p.lead_time_days ? " Lead time about " + (p.lead_time_days ?? p.made_to_order_days) + " days." : "") + (p.in_stock ? " In stock." : "") + (p.us_duties && p.us_duties !== "unknown" ? " US duties: " + p.us_duties.replace(/-/g, " ") + "." : ""),
        is_affiliate: Boolean(r.is_affiliate),
        price_is_from: Boolean(p.price_is_from),
        image_url: p.photo_urls && p.photo_urls[0],
        tags: p.tags || [],
        description: p.description,
        page_url: "https://www.xmasgift.shop/makers/" + r.slug + "/",
        price_from_usd: p.price_is_from ? price : null,
        maker_listing: true,
      };
    });
  } catch (e) {
    console.error("maker-gifts-read-failed", String(e).slice(0, 200));
    return [];
  }
}

// ---------- Two-step web flow ----------
export const INVITES_SQL = `CREATE TABLE IF NOT EXISTS maker_invites (
  token_hash TEXT PRIMARY KEY,
  application_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
)`;
let invReady = false;
async function ensureInvites(db) { if (!invReady) { await ensureTables(db); await db.prepare(INVITES_SQL).run(); invReady = true; } }
export { sha256Hex };

/** Step 1 (public, 5 fields). Stored as status step1_pending. */
export async function submitStep1(env, request, input) {
  const a = input && typeof input === "object" ? input : {};
  const errors = [];
  const name = str(a.name ?? a.maker_name, 120);
  const email = str(a.email ?? a.contact_email, 254).toLowerCase();
  const site = parseUrl(a.shop_url ?? a.website_url ?? "");
  const country = str(a.country, 80);
  const ships = String(a.ships_to_us ?? "").toLowerCase();
  if (name.length < 2) errors.push({ field: "name", message: "Your name or studio name is required." });
  if (!EMAIL_RE.test(email)) errors.push({ field: "email", message: "A valid email is required." });
  if (!site.ok) errors.push({ field: "shop_url", message: "Shop link " + site.reason + "." });
  if (country.length < 2) errors.push({ field: "country", message: "Country is required." });
  if (ships !== "yes" && ships !== "no" && ships !== "true" && ships !== "false") errors.push({ field: "ships_to_us", message: "Tell us whether you ship to the United States." });
  if (errors.length) return { ok: false, code: site.amazon ? "AMAZON_LINK" : "INVALID", message: site.amazon ? "Please use your own shop link, not Amazon." : "Please check the highlighted fields.", errors };
  const shipsUs = ships === "yes" || ships === "true";
  if (!shipsUs) return { ok: false, code: "NO_US_SHIPPING", message: "Thank you! Our guide is for shoppers in the United States, so we can only list makers who ship to the US. If that changes, we'd love to hear from you.", errors: [] };
  if (!env || !env.STATS_DB) return { ok: false, code: "STORAGE_UNAVAILABLE", message: "We could not save this right now. Nothing was stored. Please try again later or email santa@xmasgift.shop.", errors: [] };
  const db = env.STATS_DB;
  await ensureInvites(db);
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const dup = await db.prepare("SELECT id FROM maker_applications WHERE contact_email = ?1 AND website_url = ?2 AND created_at > ?3 LIMIT 1").bind(email, site.href, since).first();
  if (dup) return { ok: true, application_id: dup.id, status: "already_received", message: "We already have your details from today. Daniel will look at your shop and get back to you by email." };
  const id = newId();
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const isTest = /\+xmasgift-test@|@example\.(com|org|net)$/i.test(email) ? 1 : 0;
  const payload = { step: 1, maker_name: name, contact_email: email, website_url: site.href, country, ships_to_us: true };
  await db.prepare(
    `INSERT INTO maker_applications (id, created_at, source, status, maker_name, contact_email, website_url, commission_pct, affiliate_platform, claims, review_flags, payload, ip_hash, host, notify_status, is_test)
     VALUES (?1, ?2, 'form-step1', 'step1_pending', ?3, ?4, ?5, NULL, NULL, NULL, '', ?6, ?7, ?8, ?9, ?10)`
  ).bind(id, new Date().toISOString(), name, email, site.href, JSON.stringify(payload), await sha256Hex("xmasgift|" + ip), new URL(request.url).hostname, env.MAKER_NOTIFY === "on" ? "pending" : "off", isTest).run();
  return { ok: true, application_id: id, status: "step1_pending", message: "Thank you! Daniel will look at your shop by hand. If it's a fit, he'll email you a personal link to add your products (step 2). Nothing is published until he approves it." };
}

/** Admin: create a single-use step-2 link for a step-1 application (valid 30 days). Returns the raw token once. */
export async function createInvite(db, applicationId) {
  await ensureInvites(db);
  const token = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const now = new Date();
  await db.prepare("INSERT INTO maker_invites (token_hash, application_id, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)")
    .bind(await sha256Hex("invite|" + token), applicationId, now.toISOString(), new Date(now.getTime() + 30 * 86400 * 1000).toISOString()).run();
  await db.prepare("UPDATE maker_applications SET status = 'invited' WHERE id = ?1").bind(applicationId).run();
  return token;
}

/** Look up a step-2 token. Returns { ok, app, invite } or { ok:false, reason }. */
export async function lookupInvite(db, token) {
  if (!/^[a-f0-9]{48}$/.test(String(token || ""))) return { ok: false, reason: "invalid" };
  await ensureInvites(db);
  const inv = await db.prepare("SELECT * FROM maker_invites WHERE token_hash = ?1").bind(await sha256Hex("invite|" + token)).first();
  if (!inv) return { ok: false, reason: "invalid" };
  if (inv.used_at) return { ok: false, reason: "used" };
  if (inv.expires_at < new Date().toISOString()) return { ok: false, reason: "expired" };
  const app = await db.prepare("SELECT * FROM maker_applications WHERE id = ?1").bind(inv.application_id).first();
  if (!app) return { ok: false, reason: "invalid" };
  return { ok: true, app, invite: inv, step1: JSON.parse(app.payload) };
}

/** Step 2 (via invite link): products. Validated with the same rules as prepare_listing, then pending product review. */
export async function submitStep2(env, request, token, input) {
  const db = env.STATS_DB;
  const look = await lookupInvite(db, token);
  if (!look.ok) return { ok: false, code: "LINK_" + look.reason.toUpperCase(), message: look.reason === "used" ? "This link was already used. Email santa@xmasgift.shop to change your listing." : look.reason === "expired" ? "This link has expired. Email santa@xmasgift.shop for a new one." : "This link is not valid.", errors: [] };
  const s1 = look.step1;
  const a = input && typeof input === "object" ? input : {};
  const terms = a.terms === true || a.terms === "yes" || a.terms === "true";
  const listingInput = {
    maker: {
      name: s1.maker_name, contact_email: s1.contact_email, website_url: s1.website_url, country: s1.country, ships_to: ["US"],
      about: a.about, claims: a.claims, primarily_amazon: false, // confirmed by the required terms checkbox below us_duties: a.us_duties, social_url: a.social_url,
    },
    affiliate: { platform: a.tracking_platform || "none-yet", tracking: a.tracking, commission_offer: { type: "per-product", note: a.commission_note } },
    products: a.products,
    gift_card: a.gift_card,
    image_rights: a.image_rights,
    message: a.message,
  };
  const v = validateListing(listingInput);
  const errs = v.ok ? [] : v.errors.slice();
  if (!terms) errs.push({ field: "terms", message: "Please confirm the terms (own checkout, sale through your own shop, handmade, not mainly cheaper on Amazon, ships to the US)." });
  if (!(a.image_rights === true || a.image_rights === "yes" || a.image_rights === "true")) errs.push({ field: "image_rights", message: "Please confirm you have the rights to the photos and text, and allow us to use them for this listing." });
  (Array.isArray(a.products) ? a.products : []).forEach((p, i) => { if (p && (p.commission_pct == null || p.commission_pct === "")) errs.push({ field: `products[${i}].commission_pct`, message: "Commission for this product is required (5-20 %, typically 10-20 %)." }); });
  if (errs.length) return { ok: false, code: "INVALID_LISTING", message: "Please check the highlighted fields. Nothing was stored.", errors: errs };
  const d = v.data;
  await checkUrls(d).catch(() => {});
  d.step = 2;
  d.step1 = s1;
  await db.prepare("UPDATE maker_applications SET status = 'new', source = 'form-step2', payload = ?2, claims = ?3, review_flags = ?4, affiliate_platform = ?5 WHERE id = ?1")
    .bind(look.app.id, JSON.stringify(d), d.claims.join(","), d.review_flags.join(","), d.affiliate_platform).run();
  await db.prepare("UPDATE maker_invites SET used_at = ?2 WHERE token_hash = ?1").bind(look.invite.token_hash, new Date().toISOString()).run();
  return { ok: true, application_id: look.app.id, status: "pending_review", preview: draftPreview(d), review_flags: d.review_flags, message: "Thank you! Your products are with Daniel for review. Nothing is published until he approves them, and he'll reply by email from santa@xmasgift.shop." };
}
