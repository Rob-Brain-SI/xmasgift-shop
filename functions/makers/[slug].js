/* /makers/<slug>/: gift page for an approved maker listing, rendered from D1 inside the site's page shell. */
import { publishedMakerGifts } from "../_lib/maker-applications.js";
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const LABEL = { handmade: "Handmade", "one-of-a-kind": "One-of-a-kind", "made-to-order": "Made to order", personalized: "Personalized", customizable: "Customizable", "artist-made": "Artist-made", "family-owned": "Family-owned", "small-batch": "Small batch", "made-in-usa": "Made in the USA", "fair-trade": "Fair trade", "b-corp": "B Corp", "pre-loved": "Vintage / upcycled" };

export async function onRequestGet(context) {
  const { params, env, request } = context;
  const slug = String(params.slug || "").toLowerCase();
  if (!/^mk-[a-z0-9-]{3,90}$/.test(slug)) return env.ASSETS.fetch(new Request(new URL("/404.html", request.url)));
  const g = (await publishedMakerGifts(env)).find((x) => x.id === slug);
  if (!g) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const shellRes = await env.ASSETS.fetch(new Request(new URL("/contact/", request.url)));
  let shell = await shellRes.text();
  const title = `${g.name} by ${g.brand} | Xmasgift.shop`;
  const desc = (g.description || "").slice(0, 155);
  const url = "https://www.xmasgift.shop/makers/" + slug + "/";
  shell = shell.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*"/, `$1${esc(desc)}"`)
    .replace(/https:\/\/www\.xmasgift\.shop\/contact\//g, url)
    .replace(/((?:og|twitter):title" content=")[^"]*"/g, `$1${esc(title)}"`)
    .replace(/((?:og|twitter):description" content=")[^"]*"/g, `$1${esc(desc)}"`);
  const price = (g.price_is_from ? "from " : "") + "$" + Number(g.price_usd).toFixed(g.price_usd % 1 ? 2 : 0);
  const tags = (g.tags || []).map((t) => `<span class="mk-tag">${esc(LABEL[t] || t)}</span>`).join(" ");
  const main = `<main id="main"> <section class="page-head"><div class="wrap"> <nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/makers/">Makers</a></li><li><span aria-current="page">${esc(g.name)}</span></li></ol></nav> <h1>${esc(g.name)}</h1> <p>by <strong>${esc(g.brand)}</strong></p> </div></section>
<div class="wrap prose-page"><div class="prose">
${g.image_url ? `<p><img src="${esc(g.image_url)}" alt="${esc(g.name)} by ${esc(g.brand)}" loading="eager" referrerpolicy="no-referrer" style="max-width:100%;height:auto;border-radius:14px"></p>` : ""}
<p class="mk-tags">${tags}</p>
<p class="lead"><strong>${esc(price)}</strong> <small>(price checked ${esc(g.price_verified_at)}; confirm the current price on the shop)</small></p>
<p>${esc(g.description)}</p>
<p><a class="btn btn-primary" href="/go/${esc(slug)}/" rel="nofollow sponsored noopener">View at ${esc(g.brand)}</a></p>
<p class="disclosure-mini">${esc(g.seller_note)} ${g.is_affiliate ? "This is an affiliate link: we may earn a commission at no extra cost to you." : ""} <a href="/affiliate-disclosure/">How we make money</a>.</p>
<p>Are you a maker too? <a href="/makers/">List your work on Xmasgift.shop</a>.</p>
</div></div>
<style>.mk-tag{display:inline-block;padding:.2rem .6rem;border-radius:999px;background:#7A0E12;color:#fff;font-size:.85rem;margin:0 .3rem .3rem 0}</style>
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: g.name, brand: { "@type": "Brand", name: g.brand }, description: g.description, image: g.image_url, url, offers: { "@type": "Offer", priceCurrency: "USD", price: g.price_usd, url: g.affiliate_url } }).replace(/</g, "\\u003c")}</script>
</main>`;
  const i = shell.indexOf("<main"), j = shell.indexOf("</main>") + 7;
  const html = shell.slice(0, i) + main + shell.slice(j);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
