/**
 * /go/ click classification: store every click, classify it, never delete on write.
 * IP and user-agent are stored only as HMAC hashes (no raw IP, no full UA).
 */
import { hmacHex, dayInNewYork, referrerPath, providedToken, safeEqual } from "./util.js";
import { clientIp } from "./rate-limit.js";

export const DEDUPE_MS = 10_000;
export const CLASSIFICATIONS = ["human", "bot", "test", "duplicate", "unclassified"];

const NAMED_BOT_UA =
  /Googlebot|Bingbot|GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai|PerplexityBot|Perplexity-User|CCBot|Applebot|YandexBot|Baiduspider|DuckDuckBot|facebookexternalhit|Twitterbot|Slackbot|python-requests|HeadlessChrome|Headless Chrome/i;

// Headless browsers, uptime/performance monitors, scanners and HTTP libraries (added 28 Nov 2026).
const HEADLESS_MONITOR_UA =
  /Lighthouse|PageSpeed|GTmetrix|Pingdom|UptimeRobot|StatusCake|Site24x7|Datadog|NewRelic|Checkly|BetterUptime|Uptime-Kuma|HeadlessChrome|PhantomJS|Puppeteer|Playwright|Selenium|WebDriver|Cypress|Screaming Frog|Go-http-client|node-fetch|undici|axios\/|python-urllib|aiohttp|httpx|Scrapy|HTTrack|libwww|Java\/|Apache-HttpClient|Nikto|sqlmap|masscan|zgrab|Nmap|cloudflare-healthchecks|Cloudflare-Traffic-Manager|Cloudflare-Healthchecks/i;

const GENERIC_BOT_UA = /\b(bot|preview|curl|wget)\b|(crawler|spider)/i;

const TABLE_SQL = `CREATE TABLE IF NOT EXISTS click_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts_ms INTEGER NOT NULL,
  day TEXT NOT NULL,
  shop TEXT,
  slug TEXT NOT NULL,
  ref TEXT,
  no_referrer INTEGER NOT NULL DEFAULT 0,
  classification TEXT NOT NULL,
  reason TEXT,
  ip_hash TEXT,
  ua_hash TEXT,
  host TEXT,
  count INTEGER NOT NULL DEFAULT 1,
  source TEXT NOT NULL DEFAULT 'live'
)`;

const META_SQL = `CREATE TABLE IF NOT EXISTS click_meta (
  key TEXT PRIMARY KEY,
  value TEXT
)`;

const INDEX_SQL = [
  `CREATE INDEX IF NOT EXISTS click_events_day_class ON click_events (day, classification)`,
  `CREATE INDEX IF NOT EXISTS click_events_slug_day ON click_events (slug, day, classification)`,
  `CREATE INDEX IF NOT EXISTS click_events_dedupe ON click_events (ip_hash, ua_hash, slug, ts_ms)`,
];

let tablesReady = false;

export function isPreviewHost(hostname) {
  const host = String(hostname || "").toLowerCase().replace(/\.$/, "");
  return host === "xmasgift-993.pages.dev" || host.endsWith(".xmasgift-993.pages.dev");
}

export function isBotUserAgent(ua) {
  const s = String(ua || "").trim();
  if (!s) return true;
  return NAMED_BOT_UA.test(s) || HEADLESS_MONITOR_UA.test(s) || GENERIC_BOT_UA.test(s);
}

// ---- Burst rules (28 Nov 2026) -------------------------------------------------------------
// A) same hashed device (UA) or same hashed IP hits more than MULTI_SLUG_MAX distinct /go/ slugs within BURST_WINDOW_MS.
// B) more than SITE_BURST_MAX human-looking clicks sitewide within BURST_WINDOW_MS (distributed scanners that rotate IPs and UAs).
export const BURST_WINDOW_MS = 10 * 60 * 1000;
export const MULTI_SLUG_MAX = 8;
export const SITE_BURST_MAX = 30;

function slidingFlag(rows, keyOf, exceeds, out, reason) {
  const groups = new Map();
  for (const r of rows) {
    const k = keyOf(r);
    if (k == null || k === "") continue;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => a.ts_ms - b.ts_ms);
    let l = 0;
    const slugCount = new Map();
    for (let rIdx = 0; rIdx < list.length; rIdx++) {
      slugCount.set(list[rIdx].slug, (slugCount.get(list[rIdx].slug) || 0) + 1);
      while (list[rIdx].ts_ms - list[l].ts_ms > BURST_WINDOW_MS) {
        const s = list[l].slug;
        const c = slugCount.get(s) - 1;
        if (c) slugCount.set(s, c);
        else slugCount.delete(s);
        l++;
      }
      if (exceeds(rIdx - l + 1, slugCount.size)) {
        for (let i = l; i <= rIdx; i++) if (!out.has(list[i].id)) out.set(list[i].id, reason);
      }
    }
  }
}

/** rows: [{id, ts_ms, slug, ip_hash, ua_hash}] of human-looking live clicks. Returns Map(id -> reason). */
export function detectBurstRows(rows) {
  const out = new Map();
  const live = (rows || []).filter((r) => Number(r.ts_ms) > 0);
  slidingFlag(live, (r) => r.ua_hash, (n, distinct) => distinct > MULTI_SLUG_MAX, out, "multi_slug_ua");
  slidingFlag(live, (r) => r.ip_hash, (n, distinct) => distinct > MULTI_SLUG_MAX, out, "multi_slug_ip");
  slidingFlag(live, () => "all", (n) => n > SITE_BURST_MAX, out, "site_burst");
  return out;
}

let columnsReady = false;
async function ensureOrigColumn(db) {
  if (columnsReady) return;
  const info = await db.prepare("PRAGMA table_info(click_events)").all();
  const has = ((info && info.results) || []).some((c) => c.name === "orig_classification");
  if (!has) {
    try {
      await db.prepare("ALTER TABLE click_events ADD COLUMN orig_classification TEXT").run();
    } catch (err) {
      if (!/duplicate column/i.test(String((err && err.message) || err))) throw err;
    }
  }
  columnsReady = true;
}

/**
 * Re-check human clicks against the burst rules and flip hits to bot. Non-destructive: the original
 * classification is kept in orig_classification and the row itself is never deleted.
 * sinceMs = 0 re-checks every live human click (used by the dashboard); write-time passes a recent window.
 */
export async function reclassifyBursts(db, { sinceMs = 0 } = {}) {
  if (!db) return { flagged: 0 };
  await ensureClickTables(db);
  await ensureOrigColumn(db);
  const lower = sinceMs > 0 ? sinceMs - BURST_WINDOW_MS : 0;
  const res = await db
    .prepare(
      `SELECT id, ts_ms, slug, ip_hash, ua_hash, classification FROM click_events
       WHERE source = 'live' AND ts_ms >= ?
         AND (classification = 'human'
              OR (classification = 'bot' AND (reason IN ('multi_slug_ua', 'multi_slug_ip', 'site_burst') OR reason LIKE 'scanner_burst%')))
       ORDER BY ts_ms`
    )
    .bind(lower)
    .all();
  // Clicks already flagged by a burst rule still count toward the thresholds, so a running burst keeps flagging new clicks.
  const rows = (res && res.results) || [];
  const stillHuman = new Set(rows.filter((r) => r.classification === "human").map((r) => r.id));
  const hits = detectBurstRows(rows);
  for (const id of [...hits.keys()]) if (!stillHuman.has(id)) hits.delete(id);
  if (!hits.size) return { flagged: 0 };
  const stmts = [];
  for (const [id, reason] of hits) {
    stmts.push(
      db
        .prepare(
          `UPDATE click_events
           SET orig_classification = COALESCE(orig_classification, classification), classification = 'bot', reason = ?
           WHERE id = ? AND classification = 'human'`
        )
        .bind(reason, id)
    );
  }
  for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
  return { flagged: hits.size };
}

/** Use Cloudflare botManagement when present; never require it. */
export function cfBotReason(request) {
  const cf = request && request.cf;
  const bm = cf && cf.botManagement;
  if (bm && bm.verifiedBot === true) return "cf_verified_bot";
  if (cf && cf.verifiedBotCategory) return "cf_verified_bot";
  const score = bm && typeof bm.score === "number" ? bm.score : NaN;
  if (Number.isFinite(score) && score <= 29) return "cf_bot_score";
  return "";
}

export function isTestParam(url) {
  if (!url || !url.searchParams) return false;
  const v = url.searchParams.get("test");
  return v === "1" || v === "true" || v === "yes";
}

export function hasAdminToken(request, url, env) {
  if (!env) return false;
  const provided = providedToken(request, url);
  const extra = (request && request.headers && request.headers.get("x-maker-admin-token")) || "";
  const got = provided || extra;
  if (!got) return false;
  for (const key of ["MAKER_ADMIN_TOKEN", "STATS_TOKEN"]) {
    const expected = env[key];
    if (expected && String(expected).length >= 8 && safeEqual(got, String(expected))) return true;
  }
  return false;
}

export function hashSecret(env) {
  return (env && (env.STATS_TOKEN || env.MAKER_ADMIN_TOKEN || env.CLICK_IP_SECRET)) || "";
}

/**
 * Classify a click. Order: bot (UA or CF) → test (param, preview host, admin token) → duplicate → human.
 * no_referrer is a flag only; it does not change classification.
 */
export function classifyClick({ ua, host, url, request, env, isDuplicate }) {
  if (isBotUserAgent(ua)) return { classification: "bot", reason: "bot_ua" };
  const cf = cfBotReason(request);
  if (cf) return { classification: "bot", reason: cf };
  if (isTestParam(url)) return { classification: "test", reason: "test_param" };
  if (isPreviewHost(host)) return { classification: "test", reason: "preview_host" };
  if (hasAdminToken(request, url, env)) return { classification: "test", reason: "admin_token" };
  if (isDuplicate) return { classification: "duplicate", reason: "duplicate" };
  return { classification: "human", reason: "human" };
}

export async function ensureClickTables(db) {
  if (!db) return;
  if (!tablesReady) {
    await db.batch([
      db.prepare(TABLE_SQL),
      db.prepare(META_SQL),
      ...INDEX_SQL.map((sql) => db.prepare(sql)),
    ]);
    tablesReady = true;
  }
}

export async function backfillClickEvents(db) {
  if (!db) return { backfilled: false };
  await ensureClickTables(db);
  const already = await db.prepare("SELECT value FROM click_meta WHERE key = ?").bind("backfill_legacy_v1").first();
  if (already && already.value) return { backfilled: false, already: true };
  const claim = await db.prepare("INSERT OR IGNORE INTO click_meta (key, value) VALUES ('backfill_legacy_v1', 'in_progress')").run();
  const changes = (claim && claim.meta && typeof claim.meta.changes === "number") ? claim.meta.changes : (claim && claim.changes) || 0;
  if (!changes) return { backfilled: false, already: true };
  try {
    await db.prepare(
      `INSERT INTO click_events (ts_ms, day, shop, slug, ref, no_referrer, classification, reason, count, source)
       SELECT 0, day, shop, slug, ref,
              CASE WHEN ref IS NULL OR ref = '' THEN 1 ELSE 0 END,
              'unclassified', 'legacy_no_ua', count, 'legacy'
       FROM clicks`
    ).run();
    await db.prepare("UPDATE click_meta SET value = 'done' WHERE key = 'backfill_legacy_v1'").run();
    return { backfilled: true };
  } catch (err) {
    await db.prepare("DELETE FROM click_meta WHERE key = 'backfill_legacy_v1' AND value = 'in_progress'").run().catch(() => {});
    throw err;
  }
}

async function hashValue(env, label, value) {
  const secret = hashSecret(env);
  const raw = String(value || "");
  if (!secret) {
    // Still never store the raw value; hash with a fixed site label only if no secret is bound.
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("xmasgift.shop|" + label + "|" + raw));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  return hmacHex(secret, label + "|" + raw);
}

async function isRapidDuplicate(db, { ipHash, uaHash, slug, tsMs }) {
  if (!ipHash || !uaHash || !slug) return false;
  const row = await db
    .prepare(
      `SELECT id FROM click_events
       WHERE ip_hash = ? AND ua_hash = ? AND slug = ? AND ts_ms >= ? AND ts_ms <= ? AND source = 'live'
       LIMIT 1`
    )
    .bind(ipHash, uaHash, slug, tsMs - DEDUPE_MS, tsMs)
    .first();
  return Boolean(row);
}

export async function recordClickEvent(env, request, { shop, slug, ref, day, count = true, clickId = null, subParam = null, subValue = null, subSource = null } = {}) {
  if (!env || !env.STATS_DB || !count) return null;
  const db = env.STATS_DB;
  await ensureClickTables(db);
  await backfillClickEvents(db).catch((err) => console.error("click-backfill-failed", err));

  const url = request ? new URL(request.url) : null;
  const host = url ? url.hostname : "";
  const ua = (request && request.headers && request.headers.get("user-agent")) || "";
  const refererHeader = (request && request.headers && (request.headers.get("referer") || request.headers.get("referrer"))) || "";
  const refPath = ref != null ? ref : request ? referrerPath(request) : "";
  const noReferrer = !String(refererHeader).trim();
  const tsMs = Date.now();
  const dayVal = day || dayInNewYork(new Date(tsMs));
  const ip = request ? clientIp(request) : "unknown";

  const ipHash = await hashValue(env, "ip", ip);
  const uaHash = await hashValue(env, "ua", ua);

  let preliminary = classifyClick({ ua, host, url, request, env, isDuplicate: false });
  let classification = preliminary.classification;
  let reason = preliminary.reason;
  if (classification === "human") {
    const dup = await isRapidDuplicate(db, { ipHash, uaHash, slug, tsMs });
    if (dup) {
      classification = "duplicate";
      reason = "duplicate";
    }
  }

  const baseBinds = [tsMs, dayVal, shop || "", slug, refPath, noReferrer ? 1 : 0, classification, reason, ipHash, uaHash, String(host || "").slice(0, 200)];
  let inserted;
  try {
    // click_id / sub_id / sub_param / sub_src are nullable columns added 28 Nov 2026 (additive migration, see handoff/subids-2026-11-28).
    inserted = await db
      .prepare(
        `INSERT INTO click_events (ts_ms, day, shop, slug, ref, no_referrer, classification, reason, ip_hash, ua_hash, host, count, source, click_id, sub_id, sub_param, sub_src)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'live', ?, ?, ?, ?)`
      )
      .bind(...baseBinds, clickId || null, subValue || null, subParam || null, subSource || null)
      .run();
  } catch (err) {
    // Column missing (migration rolled back): fall back to the original insert so click logging never stops.
    if (!/no column named|no such column/i.test(String((err && err.message) || err))) throw err;
    inserted = await db
      .prepare(
        `INSERT INTO click_events (ts_ms, day, shop, slug, ref, no_referrer, classification, reason, ip_hash, ua_hash, host, count, source)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'live')`
      )
      .bind(...baseBinds)
      .run();
  }

  // Burst rules: this click may push the recent window over a threshold (also flips the earlier clicks in that window).
  if (classification === "human") {
    try {
      await reclassifyBursts(db, { sinceMs: tsMs });
      const id = inserted && inserted.meta && inserted.meta.last_row_id;
      if (id) {
        const row = await db.prepare("SELECT classification, reason FROM click_events WHERE id = ?").bind(id).first();
        if (row && row.classification) {
          classification = row.classification;
          reason = row.reason;
        }
      }
    } catch (err) {
      console.error("burst-reclassify-failed", err);
    }
  }

  return { classification, reason, no_referrer: noReferrer, day: dayVal, slug, click_id: clickId || null };
}

export function merchantLocation(dest, requestUrl) {
  // Never forward test= or token= from our /go/ URL to the merchant.
  return dest;
}

export async function clickClassificationTotals(db, { startDay, endDay } = {}) {
  if (!db) return [];
  await ensureClickTables(db);
  let sql = `SELECT classification,
                    SUM(count) AS total,
                    SUM(CASE WHEN no_referrer = 1 THEN count ELSE 0 END) AS no_referrer
             FROM click_events`;
  const args = [];
  if (startDay && endDay) {
    sql += " WHERE day >= ? AND day <= ?";
    args.push(startDay, endDay);
  }
  sql += " GROUP BY classification";
  const res = args.length ? await db.prepare(sql).bind(...args).all() : await db.prepare(sql).all();
  return (res && res.results) || [];
}

export function emptyClassCounts() {
  return { total: 0, human: 0, bot: 0, test: 0, duplicate: 0, unclassified: 0, no_referrer: 0, no_referrer_human: 0 };
}

export function sumClassRows(rows) {
  const out = emptyClassCounts();
  for (const row of rows || []) {
    const n = Number(row.total || 0);
    const nr = Number(row.no_referrer || 0);
    out.total += n;
    out.no_referrer += nr;
    const key = String(row.classification || "");
    if (key in out) out[key] += n;
    if (key === "human") out.no_referrer_human += nr;
  }
  return out;
}
