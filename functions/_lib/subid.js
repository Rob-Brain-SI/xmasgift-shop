/* Click IDs and network sub-ID decoration for /go/ redirects (28 Nov 2026).
 *
 * Every /go/ click gets a short random click ID (10 chars, a-z + 2-7). The ID is generated BEFORE the D1 insert so the 302 never waits for the
 * database (the D1 row id only exists after the insert). The same ID is stored in click_events.click_id.
 *
 * The sub-ID value sent to a network is  <clickid><sep><src><sep><slug>  (src: google|bing|x|ig|pin|fb|... or a ?src= campaign or "direct";
 * slug: the /go/ slug, truncated). Only [a-z0-9] plus the separator are used, so it is URL-safe without percent-encoding.
 * Parameters (each verified against the network's own documentation, see /workspace/handoff/subids-2026-11-28/NOTES.md):
 *   Rakuten  click.linksynergy.com  u1         (<=72 chars, alphanumeric, - and _ allowed)
 *   Viator   viator.com             campaign   (alphanumeric and dashes)
 *   Zazzle   zazzle.com (rf=)       tc         (<=100 chars, alphanumeric and underscores)
 *   GoAffPro makeblock / sillbird / infancie (ref=)   sub_id
 *   UpPromote links with sca_ref=   sca_source
 * Not decorated: Social Snowball (Wild One; no documented sub-ID), eBay, and every bare brand URL (no tracking program).
 * Existing tracking parameters are never removed, reordered or re-encoded; the sub-ID is appended after them.
 */

import { rememberedSrc } from "./util.js";

const ID_ALPHABET = "abcdefghijklmnopqrstuvwxyz234567";
export const CLICK_ID_LEN = 10;
const SRC_MAX = 12;
const VALUE_MAX = 60; // our own cap, comfortably under every documented limit (Rakuten 72, Zazzle 100)

export function newClickId() {
  const bytes = new Uint8Array(CLICK_ID_LEN);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += ID_ALPHABET[b & 31];
  return out;
}

const REFERRER_SOURCES = [
  [/(^|\.)google\./, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)duckduckgo\.com$/, "ddg"],
  [/(^|\.)yahoo\./, "yahoo"],
  [/(^|\.)(x\.com|twitter\.com|t\.co)$/, "x"],
  [/(^|\.)instagram\.com$/, "ig"],
  [/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/, "pin"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "fb"],
  [/(^|\.)reddit\.com$/, "reddit"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)youtube\.com$/, "youtube"],
];

function cleanTag(raw) {
  return String(raw || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, SRC_MAX);
}

function tagFromName(raw) {
  const v = String(raw || "").toLowerCase().trim();
  if (!v) return "";
  if (/^(twitter|x)$/.test(v)) return "x";
  if (/^(ig|instagram)$/.test(v)) return "ig";
  if (/^(pin|pinterest)$/.test(v)) return "pin";
  if (/^(fb|facebook)$/.test(v)) return "fb";
  if (/^google/.test(v)) return "google";
  return cleanTag(v);
}

/** Source of a /go/ click: remembered ?src= campaign (query or xg_src cookie) > utm_source on the /go/ URL > external Referer host > "direct".
 *  A same-site Referer (the normal case for /go/ clicks from our own pages) carries no information, so it falls through to "direct" unless
 *  a campaign src or utm_source is present. */
export function classifySource(request, url) {
  try {
    const src = tagFromName(rememberedSrc(request, url));
    if (src) return src;
  } catch { /* fall through */ }
  const utm = url && url.searchParams ? tagFromName(url.searchParams.get("utm_source")) : "";
  if (utm) return utm;
  const ref = (request && request.headers && (request.headers.get("referer") || request.headers.get("referrer"))) || "";
  if (ref) {
    try {
      const h = new URL(ref).hostname.toLowerCase();
      if (!/(^|\.)xmasgift\.shop$/.test(h) && !/\.pages\.dev$/.test(h) && h !== "localhost") {
        for (const [re, name] of REFERRER_SOURCES) if (re.test(h)) return name;
        return "other";
      }
    } catch { /* ignore */ }
  }
  return "direct";
}

function buildValue({ clickId, source, slug }, sep, slugSep) {
  const src = cleanTag(source) || "direct";
  const head = clickId + sep + src + sep;
  const room = Math.max(0, VALUE_MAX - head.length);
  const s = String(slug || "").toLowerCase().replace(/[^a-z0-9-]/g, "").replace(/-/g, slugSep === "-" ? "-" : "_").slice(0, room).replace(/[-_]+$/, "");
  return head + s;
}

function append(dest, name, value) {
  // Append after everything already there. Keep a #fragment (if any) at the very end.
  const hashAt = dest.indexOf("#");
  const base = hashAt >= 0 ? dest.slice(0, hashAt) : dest;
  const frag = hashAt >= 0 ? dest.slice(hashAt) : "";
  let joiner;
  if (base.includes("?")) joiner = /[?&]$/.test(base) ? "" : "&";
  else joiner = "?";
  return base + joiner + name + "=" + value + frag;
}

function hasParam(dest, name) {
  return new RegExp("[?&]" + name + "=", "i").test(dest);
}

/** Returns { location, param, value } . param/value are null when the destination's network has no documented sub-ID. */
export function decorateDestination(dest, ctx) {
  let u;
  try { u = new URL(dest); } catch { return { location: dest, param: null, value: null }; }
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const q = u.search;
  let param = null;
  let value = null;
  if (host === "click.linksynergy.com") {
    if (!hasParam(dest, "u1")) { param = "u1"; value = buildValue(ctx, "_", "_"); }
  } else if (host === "viator.com") {
    // Only partner links (pid + mcid); never touch pid, mcid or medium.
    if (/[?&]pid=/.test(q) && /[?&]mcid=/.test(q) && !hasParam(dest, "campaign")) { param = "campaign"; value = buildValue(ctx, "-", "-"); }
  } else if (host === "zazzle.com") {
    if (/[?&]rf=/.test(q) && !hasParam(dest, "tc")) { param = "tc"; value = buildValue(ctx, "_", "_"); }
  } else if (host === "makeblock.com" || host === "sillbird.com" || host === "infancie.com") {
    if (/[?&]ref=/.test(q) && !hasParam(dest, "sub_id")) { param = "sub_id"; value = buildValue(ctx, "_", "_"); }
  } else if (/[?&]sca_ref=/.test(q)) {
    // UpPromote (Found My Animal, HUND HAUS, USA Heritage Craft, Herb World)
    if (!hasParam(dest, "sca_source")) { param = "sca_source"; value = buildValue(ctx, "_", "_"); }
  }
  if (!param) return { location: dest, param: null, value: null };
  return { location: append(dest, param, value), param, value };
}
