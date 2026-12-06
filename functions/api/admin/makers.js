/**
 * Admin actions for maker listings. Protected by env.MAKER_ADMIN_TOKEN (Authorization: Bearer <token>).
 * Without the env var the endpoint is disabled. Only Daniel (or a bot he authorizes) holds the token.
 * GET  /api/admin/makers?status=step1_pending|invited|new|approved|rejected -> list applications (default: step1_pending and new)
 * GET  /api/admin/makers?id=XMA-...          -> one application with full payload
 * POST {action:"approve", id, products?:[index...], affiliate_url? | affiliate_urls?:{index:url}, tags?:{index:[...]}, why?:{index:"..."}, category?:{index:"..."}}
 *        -> publishes the chosen products into D1 maker_products (live at /makers/<slug>/, /go/<slug>/, MCP, /api/maker-gifts.json)
 * POST {action:"invite", id}  (step-1 application -> single-use step-2 link /makers/apply/<token>/, valid 30 days; NO email is sent)
 * POST {action:"reject", id, note?} | {action:"unpublish", slug} | {action:"delete", id}  (delete removes the application and its products)
 */
import { enforceRateLimit } from "../../_lib/rate-limit.js";
import { ensureTables, planSlug, CLAIM_TO_TAG, createInvite } from "../../_lib/maker-applications.js";

const H = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
const out = (status, body) => new Response(JSON.stringify(body, null, 2), { status, headers: H });
const ALLOWED_TAGS = new Set(["handmade", "one-of-a-kind", "made-to-order", "personalized", "customizable", "artist-made", "family-owned", "small-batch", "made-in-usa", "fair-trade", "b-corp", "pre-loved"]);

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function auth(context) {
  const { env, request } = context;
  if (!env.MAKER_ADMIN_TOKEN || String(env.MAKER_ADMIN_TOKEN).length < 32) return out(503, { ok: false, code: "ADMIN_DISABLED", message: "Set MAKER_ADMIN_TOKEN (32+ chars) on the Pages project to enable maker admin." });
  if (!env.STATS_DB) return out(503, { ok: false, code: "NO_DB", message: "STATS_DB binding missing." });
  const h = request.headers.get("Authorization") || "";
  const token = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!safeEqual(token, String(env.MAKER_ADMIN_TOKEN))) {
    await enforceRateLimit(env, request, "apply").catch(() => {}); // failed attempts count against the strict bucket
    return out(401, { ok: false, code: "UNAUTHORIZED" });
  }
  await ensureTables(env.STATS_DB);
  return null;
}

export async function onRequestGet(context) {
  const denied = await auth(context);
  if (denied) return denied;
  const db = context.env.STATS_DB;
  const url = new URL(context.request.url);
  const id = url.searchParams.get("id");
  if (id) {
    const row = await db.prepare("SELECT * FROM maker_applications WHERE id = ?1").bind(id).first();
    if (!row) return out(404, { ok: false, code: "NOT_FOUND" });
    const prods = await db.prepare("SELECT slug, status, approved_at, affiliate_url FROM maker_products WHERE application_id = ?1").bind(id).all();
    return out(200, { ok: true, application: { ...row, payload: JSON.parse(row.payload) }, published: prods.results || [] });
  }
  const status = url.searchParams.get("status");
  const sql = "SELECT id, created_at, source, status, maker_name, contact_email, website_url, affiliate_platform, claims, review_flags, is_test FROM maker_applications WHERE " + (status ? "status = ?1" : "status IN ('step1_pending', 'new')") + " ORDER BY created_at DESC LIMIT 200";
  const rows = status ? await db.prepare(sql).bind(status).all() : await db.prepare(sql).all();
  return out(200, { ok: true, status: status || "step1_pending+new", applications: rows.results || [], actions: "invite (step1_pending) | approve (new) | reject | unpublish | delete" });
}

export async function onRequestPost(context) {
  const denied = await auth(context);
  if (denied) return denied;
  const db = context.env.STATS_DB;
  let b;
  try { b = await context.request.json(); } catch { return out(400, { ok: false, code: "BAD_JSON" }); }
  const action = String(b.action || "");
  if (action === "unpublish") {
    const r = await db.prepare("UPDATE maker_products SET status = 'unpublished' WHERE slug = ?1").bind(String(b.slug || "")).run();
    return out(200, { ok: true, unpublished: r.meta.changes });
  }
  const row = await db.prepare("SELECT * FROM maker_applications WHERE id = ?1").bind(String(b.id || "")).first();
  if (!row) return out(404, { ok: false, code: "NOT_FOUND" });
  if (action === "invite") {
    if (row.status !== "step1_pending" && row.status !== "invited") return out(409, { ok: false, code: "WRONG_STATUS", message: "invite works on step-1 applications (status step1_pending); this one is " + row.status });
    const token = await createInvite(db, row.id);
    const link = new URL("/makers/apply/" + token + "/", context.request.url).toString();
    const prodLink = "https://www.xmasgift.shop/makers/apply/" + token + "/";
    return out(200, {
      ok: true, id: row.id, status: "invited", step2_link: link, step2_link_production: prodLink, expires_in_days: 30, single_use: true,
      note: "No email was sent. Send the link to " + row.contact_email + " yourself (or approve a notification). The token is shown only now.",
      suggested_email: { to: row.contact_email, subject: "Your xmasgift.shop listing: next step", body: "Hi " + row.maker_name + ",\n\nthank you for your interest in xmasgift.shop. I looked at your shop and would love to list your work. Please add your products here (personal link, valid for 30 days):\n" + prodLink + "\n\nYou set the commission per product (typically 10-20 %, gift cards about 10 %). Nothing goes live until I've checked it.\n\nBest,\nDaniel\nxmasgift.shop" },
    });
  }
  if (action === "delete") {
    await db.prepare("DELETE FROM maker_invites WHERE application_id = ?1").bind(row.id).run().catch(() => {});
    const p = await db.prepare("DELETE FROM maker_products WHERE application_id = ?1").bind(row.id).run();
    const a = await db.prepare("DELETE FROM maker_applications WHERE id = ?1").bind(row.id).run();
    return out(200, { ok: true, deleted_applications: a.meta.changes, deleted_products: p.meta.changes });
  }
  if (action === "reject") {
    await db.prepare("UPDATE maker_applications SET status = 'rejected' WHERE id = ?1").bind(row.id).run();
    return out(200, { ok: true, id: row.id, status: "rejected", note: "No email was sent. Reply to the maker from santa@xmasgift.shop yourself." });
  }
  if (action !== "approve") return out(400, { ok: false, code: "UNKNOWN_ACTION", message: "approve | reject | unpublish | delete" });

  const d = JSON.parse(row.payload);
  if (!Array.isArray(d.products) || !d.products.length) return out(409, { ok: false, code: "NO_PRODUCTS", message: "This application has no products yet (status " + row.status + "). Use invite for step-1 applications." });
  const pick = Array.isArray(b.products) && b.products.length ? b.products.map(Number) : d.products.map((_, i) => i);
  const now = new Date().toISOString();
  const published = [];
  for (const i of pick) {
    const p = d.products[i];
    if (!p) return out(400, { ok: false, code: "BAD_INDEX", message: "No product at index " + i });
    const slug = planSlug(d.maker_name, p.title);
    const aff = (b.affiliate_urls && b.affiliate_urls[i]) || b.affiliate_url || null;
    let affUrl = null;
    if (aff) { try { const u = new URL(aff); if (u.protocol === "https:" && !/amazon\.|amzn\./i.test(u.hostname)) affUrl = u.toString(); } catch {} if (!affUrl) return out(400, { ok: false, code: "BAD_AFFILIATE_URL", index: i }); }
    const tags = (b.tags && Array.isArray(b.tags[i]) ? b.tags[i] : p.claims.map((c) => CLAIM_TO_TAG[c])).filter((t) => ALLOWED_TAGS.has(t));
    const data = {
      ...p,
      maker_name: d.maker_name,
      website_url: d.website_url,
      us_duties: d.us_duties || "unknown",
      gift_card: d.gift_card || null,
      tracking: d.tracking || null,
      tags: [...new Set(tags)],
      why: b.why && b.why[i] ? String(b.why[i]).slice(0, 300) : null,
      category: (b.category && b.category[i]) || p.category || "Handmade",
    };
    await db.prepare(
      `INSERT INTO maker_products (slug, application_id, status, approved_at, affiliate_url, is_affiliate, data) VALUES (?1, ?2, 'published', ?3, ?4, ?5, ?6)
       ON CONFLICT(slug) DO UPDATE SET status = 'published', approved_at = ?3, affiliate_url = ?4, is_affiliate = ?5, data = ?6, application_id = ?2`
    ).bind(slug, row.id, now, affUrl || p.product_url, affUrl ? 1 : 0, JSON.stringify(data)).run();
    published.push({ slug, page: "/makers/" + slug + "/", go: "/go/" + slug + "/", earning: Boolean(affUrl), tags: data.tags });
  }
  await db.prepare("UPDATE maker_applications SET status = 'approved' WHERE id = ?1").bind(row.id).run();
  return out(200, { ok: true, id: row.id, status: "approved", published, note: "Live now on this deployment's host (MCP picks it up within about a minute). To bake into catalog.json and the static feed, run the export script before the next deploy. No email was sent to the maker." });
}
