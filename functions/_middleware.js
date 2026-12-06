import {
  dayInNewYork,
  srcFromQuery,
  isTrackablePage,
  landingPath,
  srcCookieHeader,
} from "./_lib/util.js";
import { recordSource } from "./_lib/sources.js";
import {
  bucketForPath,
  enforceRateLimit,
  limitedResponse,
  limiterUnavailableResponse,
  rateLimitHeaders,
} from "./_lib/rate-limit.js";

export async function onRequest(context) {
  const { request, next, env } = context;
  const url = new URL(request.url);
  const method = (request.method || "GET").toUpperCase();
  const src = srcFromQuery(url);

  // CORS preflight for the JSON feed (static files otherwise return 405).
  if (method === "OPTIONS" && (url.pathname === "/api/gifts.json" || url.pathname === "/mcp" || url.pathname === "/mcp/" || url.pathname.startsWith("/mcp/"))) {
    return new Response(null, {
      status: 204,
      headers: {
        ...rateLimitHeaders(),
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  // /mcp is limited inside functions/mcp.js so we do not double-count.
  const bucket = bucketForPath(url.pathname) === "gifts" ? "gifts" : null;
  let limitInfo = null;
  if (bucket && method !== "OPTIONS") {
    // Fail open if D1 is slow: a static JSON feed must never wait seconds on the limiter (audit 2026-11-26).
    limitInfo = await Promise.race([
      enforceRateLimit(env, request, bucket),
      new Promise((resolve) => setTimeout(() => resolve({ ok: true, timedOut: true, limit: 0, remaining: 0 }), 1200)),
    ]);
    if (limitInfo.timedOut) console.warn("rate-limit-timeout", bucket);
    if (limitInfo.unavailable) return limiterUnavailableResponse(limitInfo.detail);
    if (!limitInfo.ok) {
      return limitedResponse(
        limitInfo.retryAfter,
        `This endpoint is limited to ${limitInfo.limit || (bucket === "mcp" ? 30 : 60)} requests per minute per IP. Temporary block in effect.`,
        { "X-RateLimit-Limit": String(limitInfo.limit || (bucket === "mcp" ? 30 : 60)) }
      );
    }
  }

  if (!src || !isTrackablePage(url) || (method !== "GET" && method !== "HEAD")) {
    if (limitInfo && limitInfo.ok) {
      const response = await next();
      const headers = new Headers(response.headers);
      headers.set("X-RateLimit-Limit", String(limitInfo.limit || 0));
      headers.set("X-RateLimit-Remaining", String(limitInfo.remaining || 0));
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }
    return next();
  }

  if (method === "GET" && env && env.STATS_DB) {
    context.waitUntil(
      recordSource(env, {
        day: dayInNewYork(),
        src,
        landing: landingPath(url),
        kind: "visit",
      }).catch((err) => console.error("source-visit-log-failed", err))
    );
  }

  const response = await next();
  const headers = new Headers(response.headers);
  headers.append("Set-Cookie", srcCookieHeader(src));
  headers.set("Cache-Control", "private, no-store");
  if (limitInfo && limitInfo.ok) {
    headers.set("X-RateLimit-Limit", String(limitInfo.limit || 0));
    headers.set("X-RateLimit-Remaining", String(limitInfo.remaining || 0));
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
