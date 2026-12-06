/** D1-backed rate limiter for /mcp and /api/gifts.json. Not memory-only. */

const TABLE_SQL = `CREATE TABLE IF NOT EXISTS api_rate_limit (
  id TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL,
  blocked_until INTEGER NOT NULL DEFAULT 0
)`;

const BUCKETS = {
  mcp: { max: 30, window: 60, block: 60 },
  gifts: { max: 60, window: 60, block: 60 },
  // Maker applications (MCP tool + /makers/ form): 5 per hour per IP, then a 1-hour block.
  apply: { max: 5, window: 3600, block: 3600 },
};

const KNOWN_BOT_UA =
  /\b(GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-User|Claude-SearchBot|PerplexityBot|Perplexity-User|Google-Extended|Googlebot|Bingbot|Applebot)\b/i;

const HUMAN_MAX = { mcp: 30, gifts: 60, apply: 5 };
const BOT_MAX = 120;

/** Prefer Cloudflare verified-bot signals when present; otherwise a known UA gets the higher cap only (never unlimited). */
export function isVerifiedOrKnownBot(request) {
  const cf = request && request.cf;
  const bm = cf && cf.botManagement;
  // Positive CF verification wins when the platform provides it.
  if (bm && bm.verifiedBot === true) return true;
  if (cf && cf.verifiedBotCategory) return true;
  // UA match only raises the cap (never unlimited). Needed on Free/local when CF does not mark the bot.
  const ua = (request && request.headers && request.headers.get("user-agent")) || "";
  return KNOWN_BOT_UA.test(ua);
}

export function capFor(request, bucketName) {
  const base = (HUMAN_MAX[bucketName] || 30);
  if (bucketName === "apply") return base; // crawlers get no higher cap for applications
  return isVerifiedOrKnownBot(request) ? BOT_MAX : base;
}

let tableReady = false;


export function bucketForPath(pathname) {
  if (pathname === "/api/gifts.json") return "gifts";
  if (pathname === "/mcp" || pathname === "/mcp/" || pathname.startsWith("/mcp/")) return "mcp";
  return null;
}

export function clientIp(request) {
  return (
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Real-IP") ||
    "unknown"
  );
}

export function rateLimitHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Session-Id, mcp-protocol-version",
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
  };
}

export function limitedResponse(retryAfter, message, extraHeaders = {}) {
  const seconds = Math.max(1, Math.ceil(retryAfter));
  return new Response(
    JSON.stringify({
      error: "rate_limited",
      retry_after: seconds,
      message: message || "Too many requests. Temporary block in effect.",
    }),
    {
      status: 429,
      headers: {
        ...rateLimitHeaders(),
        "Retry-After": String(seconds),
        "X-RateLimit-Remaining": "0",
        ...extraHeaders,
      },
    }
  );
}

export function limiterUnavailableResponse(detail) {
  return new Response(
    JSON.stringify({
      error: "limiter_unavailable",
      message: "Rate limiter is required and is temporarily unavailable.",
      detail: detail ? String(detail).slice(0, 200) : undefined,
    }),
    { status: 503, headers: rateLimitHeaders() }
  );
}

export async function enforceRateLimit(env, request, bucketName) {
  const base = BUCKETS[bucketName];
  if (!base) return { ok: true };
  const max = capFor(request, bucketName);
  const cfg = { ...base, max };
  if (!env || !env.STATS_DB) {
    return { ok: false, unavailable: true, detail: "STATS_DB binding missing" };
  }

  const ip = clientIp(request);
  const host = new URL(request.url).hostname;
  const id = `${host}|${bucketName}|${ip}`;
  const now = Math.floor(Date.now() / 1000);
  const db = env.STATS_DB;

  try {
    if (!tableReady) {
      await db.prepare(TABLE_SQL).run();
      tableReady = true;
    }

    let row = await db
      .prepare("SELECT count, window_start, blocked_until FROM api_rate_limit WHERE id = ?1")
      .bind(id)
      .first();

    if (row && Number(row.blocked_until) > now) {
      return { ok: false, retryAfter: Number(row.blocked_until) - now, limit: cfg.max, remaining: 0, id };
    }

    const windowExpired =
      !row ||
      Number(row.window_start) <= now - cfg.window ||
      (Number(row.blocked_until) > 0 && Number(row.blocked_until) <= now);

    if (!row) {
      try {
        row = await db
          .prepare(
            `INSERT INTO api_rate_limit (id, window_start, count, blocked_until)
             VALUES (?1, ?2, 1, 0)
             RETURNING count, window_start, blocked_until`
          )
          .bind(id, now)
          .first();
      } catch (insertErr) {
        // Concurrent first insert: increment instead
        row = await db
          .prepare(
            `UPDATE api_rate_limit SET count = count + 1 WHERE id = ?1
             RETURNING count, window_start, blocked_until`
          )
          .bind(id)
          .first();
        if (!row) throw insertErr;
      }
    } else if (windowExpired) {
      row = await db
        .prepare(
          `UPDATE api_rate_limit SET window_start = ?2, count = 1, blocked_until = 0 WHERE id = ?1
           RETURNING count, window_start, blocked_until`
        )
        .bind(id, now)
        .first();
    } else {
      row = await db
        .prepare(
          `UPDATE api_rate_limit SET count = count + 1 WHERE id = ?1
           RETURNING count, window_start, blocked_until`
        )
        .bind(id)
        .first();
    }

    if (!row) return { ok: false, unavailable: true, detail: "rate limit row missing after write" };

    const count = Number(row.count) || 0;
    if (count > cfg.max) {
      const blockedUntil = now + cfg.block;
      await db
        .prepare("UPDATE api_rate_limit SET blocked_until = ?2 WHERE id = ?1")
        .bind(id, blockedUntil)
        .run();
      return { ok: false, retryAfter: cfg.block, limit: cfg.max, remaining: 0, id };
    }
    return { ok: true, remaining: Math.max(0, cfg.max - count), limit: cfg.max, id, count };
  } catch (err) {
    console.error("rate-limit-failed", String(err).slice(0, 300));
    return { ok: false, unavailable: true, detail: String(err).slice(0, 200) };
  }
}

export { BUCKETS };
