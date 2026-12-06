// Visitor numbers from Cloudflare Web Analytics (RUM) with a human/bot split, hourly, stored in D1 `rum_hourly`.
// No onRequest* exports, so this is a module and not a Pages route.
import { dayFromMs } from "./madrid.js";

export const RUM_ACCOUNT_ID = "ff498c89fd1d831502a2994961516e80";
export const RUM_SITE_TAG = "8b8e9a59527a4061b91747ed6d9a4483";
const DAYS_BACK = 21;

const RUM_TABLE_SQL = `CREATE TABLE IF NOT EXISTS rum_hourly (
  hour TEXT NOT NULL,
  bot INTEGER NOT NULL,
  visits INTEGER NOT NULL DEFAULT 0,
  pageviews INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT,
  PRIMARY KEY (hour, bot)
)`;

const iso = (d) => d.toISOString().replace(/\.\d{3}Z$/, "Z");

/**
 * One GraphQL request with one aliased 1-day window per day. Cloudflare's adaptive sampling drops small groups on
 * long ranges (a 45-day query lost most of the last week), so a day per alias keeps the small numbers exact.
 */
export function buildRumQuery(now = new Date(), days = DAYS_BACK) {
  const todayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const parts = [];
  for (let i = 0; i < days; i++) {
    const s = new Date(todayStart - i * 86400000);
    const e = new Date(Math.min(s.getTime() + 86400000 - 1000, now.getTime()));
    parts.push(
      `d${i}: rumPageloadEventsAdaptiveGroups(limit: 1000, filter: { AND: [{ datetime_geq: "${iso(s)}" }, { datetime_leq: "${iso(e)}" }, { siteTag: "${RUM_SITE_TAG}" }] }, orderBy: [datetimeHour_ASC]) { count sum { visits } dimensions { datetimeHour bot } }`
    );
  }
  return `query { viewer { accounts(filter: { accountTag: "${RUM_ACCOUNT_ID}" }) { ${parts.join(" ")} } } }`;
}

export function parseRumResponse(json) {
  const acct = (((json || {}).data || {}).viewer || {}).accounts;
  const rec = acct && acct[0];
  if (!rec) return [];
  const acc = new Map();
  for (const key of Object.keys(rec)) {
    for (const g of rec[key] || []) {
      const hour = g.dimensions && g.dimensions.datetimeHour;
      if (!hour) continue;
      const bot = g.dimensions.bot ? 1 : 0;
      const k = hour + "|" + bot;
      const cur = acc.get(k) || { hour, bot, visits: 0, pageviews: 0 };
      cur.visits += (g.sum && g.sum.visits) || 0;
      cur.pageviews += g.count || 0;
      acc.set(k, cur);
    }
  }
  return [...acc.values()];
}

export async function ensureRumTable(db) {
  await db.prepare(RUM_TABLE_SQL).run();
}

/** Live fetch (needs env.CF_ANALYTICS_TOKEN with Account Analytics:Read). Writes the hourly rows into D1 as a cache. */
export async function refreshRumFromApi(env, db, fetchImpl = fetch) {
  const token = env && env.CF_ANALYTICS_TOKEN;
  if (!token) return { refreshed: false, reason: "no-token" };
  const res = await fetchImpl("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: buildRumQuery(new Date()) }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) {
    console.error("rum-refresh-failed", res.status, JSON.stringify(json.errors || {}).slice(0, 300));
    return { refreshed: false, reason: "graphql-error" };
  }
  const rows = parseRumResponse(json);
  if (db) {
    await ensureRumTable(db);
    const updatedAt = new Date().toISOString();
    const stmts = rows.map((r) =>
      db
        .prepare(
          `INSERT INTO rum_hourly (hour, bot, visits, pageviews, updated_at) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(hour, bot) DO UPDATE SET visits = excluded.visits, pageviews = excluded.pageviews, updated_at = excluded.updated_at`
        )
        .bind(r.hour, r.bot, r.visits, r.pageviews, updatedAt)
    );
    for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
  }
  return { refreshed: true, rows: rows.length };
}

export async function loadRumHourly(db) {
  if (!db) return [];
  try {
    await ensureRumTable(db);
    const res = await db.prepare("SELECT hour, bot, visits, pageviews, updated_at FROM rum_hourly ORDER BY hour").all();
    return (res && res.results) || [];
  } catch (err) {
    console.error("rum-read-failed", err);
    return [];
  }
}

/** Madrid-day aggregation: [{day, human, bot, pv_human, pv_bot}] plus the newest updated_at. */
export function aggregateRumByMadridDay(rows) {
  const byDay = new Map();
  let updatedAt = null;
  for (const r of rows || []) {
    const ms = Date.parse(r.hour);
    if (Number.isNaN(ms)) continue;
    const day = dayFromMs(ms);
    const cur = byDay.get(day) || { day, human: 0, bot: 0, pv_human: 0, pv_bot: 0 };
    if (r.bot) {
      cur.bot += Number(r.visits || 0);
      cur.pv_bot += Number(r.pageviews || 0);
    } else {
      cur.human += Number(r.visits || 0);
      cur.pv_human += Number(r.pageviews || 0);
    }
    byDay.set(day, cur);
    if (r.updated_at && (!updatedAt || r.updated_at > updatedAt)) updatedAt = r.updated_at;
  }
  return { days: [...byDay.values()], updatedAt };
}
