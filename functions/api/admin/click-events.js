/**
 * Operator-only click_events totals and test-row cleanup.
 * Protected by env.MAKER_ADMIN_TOKEN (Authorization: Bearer <token>).
 * GET  /api/admin/click-events?window=7  -> classification totals and top human slugs
 * POST { action: "purge", since_ms, until_ms, host_ends_with, slugs?: [] }
 *      -> deletes matching live (non-legacy) rows; used to clean synthetic preview tests.
 */
import { enforceRateLimit } from "../../_lib/rate-limit.js";
import { dayInNewYork, safeEqual } from "../../_lib/util.js";
import { ensureClickTables, backfillClickEvents, sumClassRows } from "../../_lib/click-log.js";

const H = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
const out = (status, body) => new Response(JSON.stringify(body, null, 2), { status, headers: H });

async function auth(context) {
  const { env, request } = context;
  if (!env.MAKER_ADMIN_TOKEN || String(env.MAKER_ADMIN_TOKEN).length < 32) {
    return { error: out(503, { ok: false, code: "ADMIN_DISABLED", message: "Admin token not configured." }) };
  }
  if (!env.STATS_DB) return { error: out(503, { ok: false, code: "NO_DB", message: "STATS_DB binding missing." }) };
  const h = request.headers.get("Authorization") || "";
  const token = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!safeEqual(token, String(env.MAKER_ADMIN_TOKEN))) {
    await enforceRateLimit(env, request, "apply").catch(() => {});
    return { error: out(401, { ok: false, code: "UNAUTHORIZED" }) };
  }
  return { env };
}

function windowDays(n) {
  const end = dayInNewYork();
  const startDate = new Date(Date.now() - (n - 1) * 24 * 60 * 60 * 1000);
  return { start: dayInNewYork(startDate), end, timezone: "America/New_York", days: n };
}

async function totalsFor(db, start, end) {
  const res = await db
    .prepare(
      `SELECT classification, SUM(count) AS total,
              SUM(CASE WHEN no_referrer = 1 THEN count ELSE 0 END) AS no_referrer
       FROM click_events
       WHERE day >= ? AND day <= ?
       GROUP BY classification`
    )
    .bind(start, end)
    .all();
  return sumClassRows((res && res.results) || []);
}

export async function onRequestGet(context) {
  const a = await auth(context);
  if (a.error) return a.error;
  const db = a.env.STATS_DB;
  await ensureClickTables(db);
  await backfillClickEvents(db);
  const url = new URL(context.request.url);
  const n = Math.min(30, Math.max(1, Number(url.searchParams.get("window")) || 7));
  const window = windowDays(n);
  const last = await totalsFor(db, window.start, window.end);
  const allRes = await db
    .prepare(
      `SELECT classification, SUM(count) AS total,
              SUM(CASE WHEN no_referrer = 1 THEN count ELSE 0 END) AS no_referrer
       FROM click_events
       GROUP BY classification`
    )
    .all();
  const top = await db
    .prepare(
      `SELECT slug, shop, SUM(count) AS clicks
       FROM click_events
       WHERE day >= ? AND day <= ? AND classification = 'human'
       GROUP BY slug, shop
       ORDER BY clicks DESC
       LIMIT 10`
    )
    .bind(window.start, window.end)
    .all();
  const recent = await db
    .prepare(
      `SELECT id, ts_ms, day, shop, slug, ref, no_referrer, classification, reason, host, count, source
       FROM click_events
       WHERE source = 'live'
       ORDER BY ts_ms DESC
       LIMIT 30`
    )
    .all();
  return out(200, {
    ok: true,
    window,
    last_window: last,
    all_time: sumClassRows((allRes && allRes.results) || []),
    top_human: (top && top.results) || [],
    recent_live: (recent && recent.results) || [],
  });
}

export async function onRequestPost(context) {
  const a = await auth(context);
  if (a.error) return a.error;
  let body = {};
  try {
    body = await context.request.json();
  } catch {
    return out(400, { ok: false, code: "BAD_JSON" });
  }
  if (body.action !== "purge") return out(400, { ok: false, code: "UNKNOWN_ACTION" });
  const since = Number(body.since_ms);
  const until = Number(body.until_ms);
  const hostEnds = String(body.host_ends_with || "").trim();
  if (!Number.isFinite(since) || !Number.isFinite(until) || until < since) {
    return out(400, { ok: false, code: "BAD_WINDOW", message: "since_ms and until_ms are required." });
  }
  if (!hostEnds && !Array.isArray(body.slugs)) {
    return out(400, { ok: false, code: "TOO_BROAD", message: "Require host_ends_with or slugs." });
  }
  const db = a.env.STATS_DB;
  await ensureClickTables(db);
  let sql = `DELETE FROM click_events WHERE source = 'live' AND ts_ms >= ? AND ts_ms <= ?`;
  const binds = [since, until];
  if (hostEnds) {
    sql += " AND host LIKE ?";
    binds.push("%" + hostEnds.replace(/%/g, ""));
  }
  if (Array.isArray(body.slugs) && body.slugs.length) {
    const placeholders = body.slugs.map(() => "?").join(",");
    sql += " AND slug IN (" + placeholders + ")";
    binds.push(...body.slugs.map((s) => String(s)));
  }
  const res = await db.prepare(sql).bind(...binds).run();
  const deleted = (res && res.meta && res.meta.changes) || 0;
  return out(200, { ok: true, deleted });
}
