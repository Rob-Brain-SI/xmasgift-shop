export const TIMEZONE = "America/New_York";

export function dayInNewYork(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatNowNewYork(date = new Date()) {
  return new Intl.DateTimeFormat("de-DE", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}

export function safeEqual(a, b) {
  const enc = new TextEncoder();
  const ba = enc.encode(String(a ?? ""));
  const bb = enc.encode(String(b ?? ""));
  const len = Math.max(ba.length, bb.length);
  let out = ba.length === bb.length ? 0 : 1;
  for (let i = 0; i < len; i++) {
    out |= (ba[i] || 0) ^ (bb[i] || 0);
  }
  return out === 0;
}

export function providedToken(request, url) {
  const header = request.headers.get("x-stats-token") || "";
  const auth = request.headers.get("authorization") || "";
  const bearer = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  const query = url.searchParams.get("token") || "";
  return header || bearer || query;
}

export function isAuthorized(request, url, expected) {
  if (!expected) return false;
  return safeEqual(providedToken(request, url), expected);
}


export const STATS_COOKIE = "stats_session";
export const SESSION_TTL_SEC = 30 * 24 * 60 * 60;

export function wait(ms) {
  const scheduler = globalThis.scheduler;
  if (scheduler && typeof scheduler.wait === "function") return scheduler.wait(ms);
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function cookieValue(request, name) {
  const header = request.headers.get("cookie") || "";
  const prefix = `${name}=`;
  for (const part of header.split(";")) {
    const piece = part.trim();
    if (piece.startsWith(prefix)) {
      return piece.slice(prefix.length);
    }
  }
  return "";
}

function bytesToHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(String(secret || "")),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return bytesToHex(sig);
}

export async function makeSessionCookie(secret, now = Date.now()) {
  const expiresAt = Math.floor(now / 1000) + SESSION_TTL_SEC;
  const payload = `v1.${expiresAt}`;
  const sig = await hmacHex(secret, payload);
  return `${payload}.${sig}`;
}

export async function verifySession(secret, value) {
  if (!secret || !value) return false;
  const parts = String(value).split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const payload = `${parts[0]}.${parts[1]}`;
  const expected = await hmacHex(secret, payload);
  return safeEqual(parts[2], expected);
}

export function sessionCookieHeader(value, maxAge = SESSION_TTL_SEC) {
  return `${STATS_COOKIE}=${value}; Path=/stats; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
}

export function clearSessionCookieHeader() {
  return sessionCookieHeader("", 0);
}

export async function isAuthenticated(request, url, env) {
  const token = env && env.STATS_TOKEN;
  if (isAuthorized(request, url, token)) return true;
  if (!token) return false;
  return verifySession(token, cookieValue(request, STATS_COOKIE));
}

const OWN_HOSTS = new Set([
  "www.xmasgift.shop",
  "xmasgift.shop",
  "trust-preview.xmasgift-993.pages.dev",
  "xmasgift-993.pages.dev",
]);

export function referrerPath(request) {
  const raw = request.headers.get("referer") || request.headers.get("referrer") || "";
  if (!raw) return "";
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase();
    const isOwn =
      OWN_HOSTS.has(host) ||
      host.endsWith(".xmasgift-993.pages.dev") ||
      host.endsWith(".xmasgift.shop");
    if (!isOwn) return "external";
    const path = u.pathname || "/";
    return path.length > 200 ? path.slice(0, 200) : path;
  } catch {
    return "";
  }
}

export function goSlug(pathname) {
  const parts = String(pathname || "").split("/").filter(Boolean);
  if (parts[0] !== "go") return "";
  const slug = (parts[1] || "").toLowerCase();
  if (!slug || slug.includes("..") || slug.includes("\\") || /[^a-z0-9-]/.test(slug)) return "";
  return slug;
}

export function redirectHeaders(location) {
  return {
    Location: location,
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
  };
}

export const SRC_COOKIE = "xg_src";
export const SRC_TTL_SEC = 30 * 24 * 60 * 60;
export const SRC_MAX_LEN = 40;

export function sanitizeSrc(raw) {
  if (raw == null) return "";
  const cleaned = String(raw)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "")
    .slice(0, SRC_MAX_LEN);
  return cleaned;
}

export function srcFromQuery(url) {
  return sanitizeSrc(url && url.searchParams ? url.searchParams.get("src") : "");
}

export function srcFromCookie(request) {
  return sanitizeSrc(cookieValue(request, SRC_COOKIE));
}

export function rememberedSrc(request, url) {
  return srcFromQuery(url) || srcFromCookie(request);
}

export function srcCookieHeader(src, maxAge = SRC_TTL_SEC) {
  const value = sanitizeSrc(src);
  return `${SRC_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; Secure; SameSite=Lax`;
}

export function isTrackablePage(url) {
  const path = (url && url.pathname) || "/";
  if (path === "/go" || path.startsWith("/go/")) return false;
  if (path === "/stats" || path.startsWith("/stats/")) return false;
  if (
    path.startsWith("/_astro/") ||
    path.startsWith("/images/") ||
    path.startsWith("/scripts/") ||
    path.startsWith("/styles/")
  ) {
    return false;
  }
  const last = path.split("/").pop() || "";
  const dot = last.lastIndexOf(".");
  if (dot !== -1) {
    const ext = last.slice(dot + 1).toLowerCase();
    const skip = new Set([
      "js", "css", "jpg", "jpeg", "png", "gif", "webp", "svg", "ico",
      "woff", "woff2", "ttf", "map", "json", "xml", "txt", "pdf", "mp4", "webm",
    ]);
    if (skip.has(ext)) return false;
  }
  return true;
}

export function landingPath(url) {
  let path = (url && url.pathname) || "/";
  if (!path.startsWith("/")) path = `/${path}`;
  if (path.length > 200) path = path.slice(0, 200);
  return path;
}
