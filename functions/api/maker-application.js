/* POST /api/maker-application
 *  - step 1 (public /makers/ form): {step:1, name, email, shop_url, country, ships_to_us}  -> status step1_pending
 *  - step 2 (personal link /makers/apply/<token>/): {step:2, token, products:[...], ...}   -> status new (product review)
 *  - legacy full listing (body.products without token): same as MCP prepare_listing submit=true
 * Stores for manual review only. Never publishes, never emails. */
import { enforceRateLimit, limitedResponse, limiterUnavailableResponse } from "../_lib/rate-limit.js";
import { prepareListing, submitStep1, submitStep2 } from "../_lib/maker-applications.js";

const H = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
const out = (status, body) => new Response(JSON.stringify(body), { status, headers: H });

export async function onRequestPost(context) {
  const { request, env } = context;
  const origin = request.headers.get("Origin");
  if (origin) {
    const o = new URL(origin).hostname, h = new URL(request.url).hostname;
    if (o !== h) return out(403, { ok: false, code: "FORBIDDEN_ORIGIN", message: "Use the form at xmasgift.shop/makers/ or the MCP tool prepare_listing." });
  }
  let body;
  try { body = await request.json(); } catch { return out(400, { ok: false, code: "BAD_JSON", message: "Send JSON." }); }
  if (!body || typeof body !== "object") return out(400, { ok: false, code: "BAD_JSON", message: "Send a JSON object." });
  // Spam traps: hidden field must stay empty; the form must have been open for at least 4 seconds.
  if (body.website_confirm || (body.form_started_ms && Date.now() - Number(body.form_started_ms) < 4000)) {
    return out(200, { ok: false, code: "SPAM_SUSPECTED", message: "Please wait a few seconds and try again." });
  }
  const lim = await enforceRateLimit(env, request, "apply");
  if (lim.unavailable) return limiterUnavailableResponse(lim.detail);
  if (!lim.ok) return limitedResponse(lim.retryAfter, "Too many submissions from this connection. Please try again in an hour.");
  if (!env.STATS_DB) return out(503, { ok: false, code: "STORAGE_UNAVAILABLE", message: "We could not save this right now. Nothing was stored." });
  let r;
  if (Number(body.step) === 2 || body.token) r = await submitStep2(env, request, String(body.token || ""), body);
  else if (Array.isArray(body.products)) r = await prepareListing(env, request, { ...body, submit: body.preview_only ? false : true }, "form");
  else r = await submitStep1(env, request, body);
  const code = r.ok ? 200 : r.code === "STORAGE_UNAVAILABLE" ? 503 : /^LINK_/.test(r.code) ? 410 : 422;
  return out(code, r);
}

export async function onRequest() {
  return out(405, { ok: false, message: "POST JSON to this endpoint." });
}
