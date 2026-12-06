import { GO_DESTINATIONS, GO_REDIRECTS } from "../_lib/go-map.js";
import { shopOf } from "../_lib/programs.js";
import { dayInNewYork, referrerPath, goSlug, redirectHeaders, rememberedSrc } from "../_lib/util.js";
import { recordSource } from "../_lib/sources.js";
import { recordClickEvent } from "../_lib/click-log.js";
import { newClickId, classifySource, decorateDestination } from "../_lib/subid.js";

async function makerDestination(env, slug) {
  // Approved maker listings live in D1 (maker_products), not in go-map.js.
  if (!slug.startsWith("mk-") || !env || !env.STATS_DB) return null;
  try {
    const row = await env.STATS_DB.prepare("SELECT affiliate_url FROM maker_products WHERE slug = ?1 AND status = 'published'").bind(slug).first();
    return row && row.affiliate_url ? row.affiliate_url : null;
  } catch { return null; }
}

async function handle(context, { count }) {
  const { request, env } = context;
  const url = new URL(request.url);
  const slug = goSlug(url.pathname);
  if (slug && GO_REDIRECTS[slug]) {
    return new Response(null, {
      status: 301,
      headers: redirectHeaders(GO_REDIRECTS[slug]),
    });
  }
  const dest = slug ? GO_DESTINATIONS[slug] || (await makerDestination(env, slug)) : null;
  if (!dest) {
    return new Response("Not found", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  // Click ID + network sub-ID (generated up front so the 302 never waits on D1; stored with the click row below).
  const clickId = newClickId();
  const subSource = classifySource(request, url);
  const decorated = decorateDestination(dest, { clickId, source: subSource, slug });

  if (count && env && env.STATS_DB) {
    const shop = slug.startsWith("mk-") ? "maker-listing" : shopOf(slug);
    const day = dayInNewYork();
    const ref = referrerPath(request);
    const src = rememberedSrc(request, url);
    const jobs = [
      recordClickEvent(env, request, { shop, slug, ref, day, count: true, clickId, subParam: decorated.param, subValue: decorated.value, subSource }),
    ];
    context.waitUntil(
      (async () => {
        try {
          const recorded = await jobs[0];
          // Campaign source counts follow the human-only default (bots, tests and dups stay in click_events only).
          if (src && recorded && recorded.classification === "human") {
            await recordSource(env, {
              day,
              src,
              landing: `/go/${slug}/`,
              kind: "click",
            });
          }
        } catch (err) {
          console.error("click-log-failed", err);
        }
      })()
    );
  }

  // dest comes from the catalog / go-map, not from the request query, so ?test=1 and ?token= are not forwarded. decorated.location = dest + the network sub-ID, if the network documents one.
  return new Response(null, {
    status: 302,
    headers: redirectHeaders(decorated.location),
  });
}

export async function onRequestGet(context) {
  return handle(context, { count: true });
}

export async function onRequestHead(context) {
  return handle(context, { count: false });
}
