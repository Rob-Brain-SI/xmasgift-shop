import { PROGRAM_STATUS, STATUS_LABELS } from "../_lib/programs.js";
import { renderDashboard, renderLogin } from "../_lib/dashboard-html.js";
import {
  isAuthenticated,
  safeEqual,
  wait,
  makeSessionCookie,
  sessionCookieHeader,
  clearSessionCookieHeader,
} from "../_lib/util.js";
import {
  ensureClickTables,
  backfillClickEvents,
  reclassifyBursts,
  sumClassRows,
  emptyClassCounts,
} from "../_lib/click-log.js";
import { STATS_TZ, dayInMadrid, dayFromMs, formatNowMadrid, lastNMadridDays } from "./madrid.js";
import { refreshRumFromApi, loadRumHourly, aggregateRumByMadridDay } from "./rum.js";

const TIMEZONE = STATS_TZ;

const NOINDEX = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
};

const SHOP_NAMES = {
  herbworld: "Herb World",
  zazzle: "Zazzle",
  "enjoy-the-wood": "Enjoy The Wood",
  "usa-heritage-craft": "USA Heritage Craft",
  "hund-haus": "HÜND HAUS",
  "found-my-animal": "Found My Animal",
  ecodunia: "EcoDunia",
  "wild-one": "Wild One",
  nomad: "Nomad",
  infancie: "INFANCIE",
  "home-inn-candle": "Home Inn Candle",
  "apiary-gear": "Apiary Gear",
  viator: "Viator",
  sharperimage: "Sharper Image",
  sillbird: "Sillbird",
};

function unauthorized() {
  return new Response("Unauthorized", {
    status: 401,
    headers: { ...NOINDEX, "Content-Type": "text/plain; charset=utf-8", "WWW-Authenticate": 'Bearer realm="stats"' },
  });
}

function loginResponse(error, status = 200, extraHeaders = {}) {
  return new Response(renderLogin({ error }), {
    status,
    headers: { ...NOINDEX, "Content-Type": "text/html; charset=utf-8", ...extraHeaders },
  });
}

function logoutRedirect() {
  const url = "/stats/";
  return new Response(null, {
    status: 303,
    headers: { ...NOINDEX, Location: url, "Set-Cookie": clearSessionCookieHeader() },
  });
}

async function readPostedPassword(request) {
  const ctype = (request.headers.get("content-type") || "").toLowerCase();
  if (ctype.includes("application/x-www-form-urlencoded") || ctype.includes("text/plain")) {
    const params = new URLSearchParams(await request.text());
    return params.get("password") || "";
  }
  if (ctype.includes("multipart/form-data")) {
    const form = await request.formData();
    return String(form.get("password") || "");
  }
  return "";
}

function clickFilterFromUrl(url) {
  const raw = String((url && url.searchParams && url.searchParams.get("clicks")) || "human").toLowerCase();
  const allowed = new Set(["human", "all", "bot", "test", "duplicate", "unclassified"]);
  return allowed.has(raw) ? raw : "human";
}

function lastNDays(n) {
  return lastNMadridDays(n);
}

async function dashboardResponse(request, url, env) {
  const db = env && env.STATS_DB;
  const visitorMeta = { live: false, updatedAt: null, source: "none" };
  if (db && env.CF_ANALYTICS_TOKEN) {
    const refresh = await refreshRumFromApi(env, db).catch((err) => {
      console.error("visitor-refresh", err);
      return { refreshed: false };
    });
    visitorMeta.live = Boolean(refresh && refresh.refreshed);
  }

  const clickFilter = clickFilterFromUrl(url);
  const [clicks, rumRows, sources] = await Promise.all([loadClicks(db, clickFilter), loadRumHourly(db), loadSources(db)]);
  const rum = aggregateRumByMadridDay(rumRows);
  visitorMeta.source = rumRows.length ? (visitorMeta.live ? "live" : "snapshot") : "none";
  if (rum.updatedAt) {
    try {
      visitorMeta.updatedAt = formatNowMadrid(new Date(rum.updatedAt));
    } catch {
      visitorMeta.updatedAt = rum.updatedAt;
    }
  }

  const payload = assemble(clicks, rum.days, sources, formatNowMadrid(), visitorMeta, clickFilter);

  if (wantsJson(request, url)) {
    return new Response(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: { ...NOINDEX, "Content-Type": "application/json; charset=utf-8" },
    });
  }

  return new Response(renderDashboard(payload), {
    status: 200,
    headers: { ...NOINDEX, "Content-Type": "text/html; charset=utf-8" },
  });
}

function wantsJson(request, url) {
  if (url.searchParams.get("format") === "json") return true;
  const accept = request.headers.get("accept") || "";
  return accept.includes("application/json") && !accept.includes("text/html");
}

function classWhere(filter) {
  if (!filter || filter === "all") return { sql: "", binds: [] };
  return { sql: " WHERE classification = ?", binds: [filter] };
}

function ClassAcc() {
  return emptyClassCounts();
}

function addTo(acc, classification, n, nr) {
  acc.total += n;
  acc.no_referrer += nr;
  if (classification in acc) acc[classification] += n;
  if (classification === "human") acc.no_referrer_human += nr;
}

/**
 * Clicks, bucketed by hour in SQL and by Europe/Madrid day in JS (an hour bucket never straddles a Madrid midnight).
 * Live rows carry ts_ms, so their day is the real Madrid day. Legacy rows (before 25 Nov 2026) only have the old
 * America/New_York date and stay on that date; they are all "unclassified" and hidden in the default human view.
 */
async function loadClicks(db, clickFilter = "human") {
  const window7 = lastNDays(7);
  const empty = {
    rows: [],
    byShop: [],
    bySlug: [],
    filter: clickFilter,
    totalsAll: emptyClassCounts(),
    totals7: emptyClassCounts(),
    totalsToday: emptyClassCounts(),
    window7,
  };
  if (!db) return empty;
  await ensureClickTables(db);
  await backfillClickEvents(db).catch((err) => console.error("click-backfill-failed", err));
  // Retroactive burst rules on every load (idempotent; keeps orig_classification, deletes nothing).
  await reclassifyBursts(db).catch((err) => console.error("burst-reclassify-failed", err));
  const today = dayInMadrid();

  const [live, legacy] = await db.batch([
    db.prepare(
      `SELECT CAST(ts_ms / 3600000 AS INTEGER) AS hr, shop, slug, classification,
              SUM(count) AS n, SUM(CASE WHEN no_referrer = 1 THEN count ELSE 0 END) AS nr
       FROM click_events WHERE source = 'live' AND ts_ms > 0
       GROUP BY hr, shop, slug, classification`
    ),
    db.prepare(
      `SELECT day, shop, slug, classification,
              SUM(count) AS n, SUM(CASE WHEN no_referrer = 1 THEN count ELSE 0 END) AS nr
       FROM click_events WHERE NOT (source = 'live' AND ts_ms > 0)
       GROUP BY day, shop, slug, classification`
    ),
  ]);

  const items = [];
  for (const r of live.results || []) {
    items.push({ day: dayFromMs(Number(r.hr) * 3600000), shop: r.shop || "", slug: r.slug, classification: r.classification, n: Number(r.n || 0), nr: Number(r.nr || 0) });
  }
  for (const r of legacy.results || []) {
    items.push({ day: r.day, shop: r.shop || "", slug: r.slug, classification: r.classification, n: Number(r.n || 0), nr: Number(r.nr || 0) });
  }

  const totalsAll = ClassAcc();
  const totals7 = ClassAcc();
  const totalsToday = ClassAcc();
  const daily = new Map();
  const shopMap = new Map();
  const slugMap = new Map();
  for (const it of items) {
    addTo(totalsAll, it.classification, it.n, it.nr);
    if (it.day >= window7.start && it.day <= window7.end) addTo(totals7, it.classification, it.n, it.nr);
    if (it.day === today) addTo(totalsToday, it.classification, it.n, it.nr);
    if (clickFilter !== "all" && it.classification !== clickFilter) continue;
    const dk = it.day + "|" + it.shop + "|" + it.slug;
    const d = daily.get(dk) || { day: it.day, shop: it.shop, slug: it.slug, count: 0, no_referrer: 0 };
    d.count += it.n;
    d.no_referrer += it.nr;
    daily.set(dk, d);
    const sh = shopMap.get(it.shop) || { shop: it.shop, total: 0, today: 0 };
    sh.total += it.n;
    if (it.day === today) sh.today += it.n;
    shopMap.set(it.shop, sh);
    const sk = it.slug + "|" + it.shop;
    const sl = slugMap.get(sk) || { slug: it.slug, shop: it.shop, total: 0, today: 0 };
    sl.total += it.n;
    if (it.day === today) sl.today += it.n;
    slugMap.set(sk, sl);
  }

  return {
    rows: [...daily.values()].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)),
    byShop: [...shopMap.values()].sort((a, b) => b.total - a.total || String(a.shop).localeCompare(String(b.shop))),
    bySlug: [...slugMap.values()].sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug)).slice(0, 40),
    filter: clickFilter,
    totalsAll,
    totals7,
    totalsToday,
    window7,
  };
}


// `sources` days are written by functions/_middleware.js with the America/New_York date; they are shown as recorded.
const NY_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });

async function loadSources(db) {
  const empty = { bySrc: [], byDay: [] };
  if (!db) return empty;
  const today = NY_DAY.format(new Date());
  const [bySrc, byDay] = await db.batch([
    db.prepare(
      `SELECT src,
              SUM(CASE WHEN kind = 'visit' THEN count ELSE 0 END) AS visits,
              SUM(CASE WHEN kind = 'click' THEN count ELSE 0 END) AS clicks,
              SUM(CASE WHEN kind = 'visit' AND day = ? THEN count ELSE 0 END) AS visits_today,
              SUM(CASE WHEN kind = 'click' AND day = ? THEN count ELSE 0 END) AS clicks_today
       FROM sources
       GROUP BY src
       ORDER BY visits DESC, clicks DESC, src`
    ).bind(today, today),
    db.prepare(
      `SELECT day, src,
              SUM(CASE WHEN kind = 'visit' THEN count ELSE 0 END) AS visits,
              SUM(CASE WHEN kind = 'click' THEN count ELSE 0 END) AS clicks
       FROM sources
       GROUP BY day, src
       ORDER BY day DESC, visits DESC, src`
    ),
  ]);
  return {
    bySrc: bySrc.results || [],
    byDay: byDay.results || [],
  };
}

function assemble(clicks, visitors, sources, generatedAt, visitorMeta, clickFilter = "human") {
  const today = dayInMadrid();
  const clickDays = new Map();
  const noRefDays = new Map();
  const shopDay = new Map();
  let clickTotal = 0;
  let clickToday = 0;
  let noRefToday = 0;

  for (const row of clicks.rows) {
    const count = Number(row.count || 0);
    const nr = Number(row.no_referrer || 0);
    clickTotal += count;
    if (row.day === today) {
      clickToday += count;
      noRefToday += nr;
    }
    clickDays.set(row.day, (clickDays.get(row.day) || 0) + count);
    noRefDays.set(row.day, (noRefDays.get(row.day) || 0) + nr);
    if (!shopDay.has(row.shop)) shopDay.set(row.shop, {});
    const rec = shopDay.get(row.shop);
    rec[row.day] = (rec[row.day] || 0) + count;
  }

  const visitMap = new Map((visitors || []).map((v) => [v.day, v]));
  const allDays = new Set([...clickDays.keys(), ...visitMap.keys()]);
  if (!allDays.has(today)) allDays.add(today);
  const days = [...allDays]
    .sort()
    .reverse()
    .slice(0, 30)
    .map((day) => {
      const v = visitMap.get(day) || {};
      return {
        day,
        visits: Number(v.human || 0),
        bot_visits: Number(v.bot || 0),
        pageviews: Number(v.pv_human || 0),
        bot_pageviews: Number(v.pv_bot || 0),
        clicks: clickDays.get(day) || 0,
        no_referrer: noRefDays.get(day) || 0,
      };
    });

  const knownShops = new Set([
    ...clicks.byShop.map((s) => s.shop),
    ...PROGRAM_STATUS.filter((p) => p.status === "live").map((p) => p.id),
  ]);
  const shops = [...knownShops]
    .map((shop) => {
      const row = clicks.byShop.find((s) => s.shop === shop) || {};
      return {
        shop,
        name: SHOP_NAMES[shop] || shop,
        today: Number(row.today || 0),
        total: Number(row.total || 0),
        byDay: shopDay.get(shop) || {},
      };
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

  const visitTotal = days.reduce((sum, d) => sum + d.visits, 0);
  const botVisitTotal = days.reduce((sum, d) => sum + d.bot_visits, 0);
  const todayVisits = visitMap.get(today) || {};
  const win = clicks.window7 || lastNDays(7);
  const last7Visits = { human: 0, bot: 0, pv_human: 0, pv_bot: 0 };
  for (const d of visitMap.values()) {
    if (d.day >= win.start && d.day <= win.end) {
      last7Visits.human += Number(d.human || 0);
      last7Visits.bot += Number(d.bot || 0);
      last7Visits.pv_human += Number(d.pv_human || 0);
      last7Visits.pv_bot += Number(d.pv_bot || 0);
    }
  }

  let visitorsNote =
    "Visitors come from Cloudflare Web Analytics (RUM) for xmasgift.shop, split into humans and bots by Cloudflare's own bot flag (no cookies). Days are Europe/Madrid (CET/CEST); hours are bucketed in UTC and mapped to the Madrid day.";
  if (visitorMeta && visitorMeta.updatedAt) {
    visitorsNote += ` Visitor data last refreshed: ${visitorMeta.updatedAt}.`;
  }
  if (visitorMeta && visitorMeta.live === true) {
    visitorsNote += " Refreshed live from the Cloudflare GraphQL API when this page was opened.";
  } else if (visitorMeta && visitorMeta.source === "snapshot") {
    visitorsNote +=
      " This is a stored snapshot (D1 table rum_hourly), not a live fetch: the Pages project has no CF_ANALYTICS_TOKEN secret (a Cloudflare API token with Account > Account Analytics > Read). Clicks are live.";
  } else if (visitorMeta && visitorMeta.source === "none") {
    visitorsNote += " No visitor data available yet (no CF_ANALYTICS_TOKEN secret and no stored snapshot).";
  }

  const clicksNote =
    "Clicks are counted by the /go/ redirect. Each click is stored with a classification (human, bot, test, duplicate, or unclassified for earlier rows that have no user-agent). The default view is human only; use the links below to see the other totals. Excluded from the default and from get_trending_gifts: known bot, headless-browser and monitor user agents; a device (UA hash) or IP hash that opens more than 8 different gifts within 10 minutes; more than 30 clicks sitewide within 10 minutes (distributed scanners; checked again on every dashboard load, original class kept in orig_classification); preview-host and ?test=1 (and admin-token) clicks; and rapid repeats of the same gift from the same hashed IP+UA within 10 seconds. Days are Europe/Madrid; clicks recorded before 25 Nov 2026 only have a New York date. Clicks with no referrer are not excluded; they are flagged as direct/app. IP addresses and user agents are stored only as one-way hashes, never in raw form. Historical rows from before this filter are unclassified and hidden in the default view.";

  const sourceList = sources || { bySrc: [], byDay: [] };
  const sourceRows = (sourceList.bySrc || []).map((s) => ({
    src: s.src,
    visits: Number(s.visits || 0),
    clicks: Number(s.clicks || 0),
    visitsToday: Number(s.visits_today || 0),
    clicksToday: Number(s.clicks_today || 0),
  }));
  const sourceDays = (sourceList.byDay || []).map((s) => ({
    day: s.day,
    src: s.src,
    visits: Number(s.visits || 0),
    clicks: Number(s.clicks || 0),
  }));
  const sourcesNote =
    "Visits with ?src=… (for example the Claim Avenue link ?src=claimavenue) and the /go/ clicks later attributed to them. Days in this section are New York dates as recorded by the site middleware. The source is remembered for 30 days in a first-party cookie with no personal data. Canonical URLs are left unchanged.";

  return {
    generatedAt,
    timezone: TIMEZONE,
    clickFilter,
    classification: {
      all: clicks.totalsAll || emptyClassCounts(),
      last7: clicks.totals7 || emptyClassCounts(),
      today: clicks.totalsToday || emptyClassCounts(),
      window7: clicks.window7 || lastNDays(7),
    },
    today: {
      day: today,
      visits: Number(todayVisits.human || 0),
      bot_visits: Number(todayVisits.bot || 0),
      pageviews: Number(todayVisits.pv_human || 0),
      clicks: clickToday,
      no_referrer: noRefToday,
    },
    totals: { visits: visitTotal, bot_visits: botVisitTotal, clicks: clickTotal },
    visitors: {
      source: (visitorMeta && visitorMeta.source) || "none",
      live: Boolean(visitorMeta && visitorMeta.live),
      updatedAt: (visitorMeta && visitorMeta.updatedAt) || null,
      last7: last7Visits,
    },
    sources: sourceRows,
    sourceDays,
    sourcesNote,
    days,
    shops,
    slugs: (clicks.bySlug || []).map((s) => ({
      slug: s.slug,
      shop: s.shop,
      today: Number(s.today || 0),
      total: Number(s.total || 0),
    })),
    programs: PROGRAM_STATUS,
    statusLabels: STATUS_LABELS,
    visitorsNote,
    clicksNote,
    visitorsLive: Boolean(visitorMeta && visitorMeta.live),
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  if (url.searchParams.has("logout")) {
    return logoutRedirect();
  }
  if (await isAuthenticated(request, url, env)) {
    return dashboardResponse(request, url, env);
  }
  if (wantsJson(request, url)) {
    return unauthorized();
  }
  return loginResponse();
}

export async function onRequestHead(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  if (await isAuthenticated(request, url, env)) {
    return new Response(null, { status: 200, headers: NOINDEX });
  }
  if (wantsJson(request, url)) {
    return unauthorized();
  }
  return new Response(null, { status: 200, headers: NOINDEX });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  if (url.searchParams.has("logout")) {
    return logoutRedirect();
  }
  if (await isAuthenticated(request, url, env)) {
    return dashboardResponse(request, url, env);
  }

  const password = await readPostedPassword(request);
  const expected = env && env.STATS_PASSWORD;
  const ok = Boolean(expected) && Boolean(password) && safeEqual(password, expected);

  if (!ok) {
    await wait(500);
    if (wantsJson(request, url)) {
      return unauthorized();
    }
    return loginResponse("That password is not correct. Please try again.", 401);
  }

  const signingKey = env && env.STATS_TOKEN;
  if (!signingKey) {
    return new Response("Session could not be created", {
      status: 500,
      headers: { ...NOINDEX, "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const cookie = await makeSessionCookie(signingKey);
  return new Response(null, {
    status: 303,
    headers: {
      ...NOINDEX,
      Location: "/stats/",
      "Set-Cookie": sessionCookieHeader(cookie),
    },
  });
}
