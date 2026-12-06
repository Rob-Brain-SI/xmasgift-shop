/* /makers/apply/<token>/ : step 2 of the maker listing (personal, single-use link created by Daniel via the admin "invite" action).
 * GET renders the product form inside the /makers/ page shell. The form POSTs to /api/maker-application {step:2, token}. */
import { lookupInvite, CATEGORIES, CLAIMS, US_DUTIES } from "../../_lib/maker-applications.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CLAIM_LABEL = { "handmade": "Handmade", "one-of-a-kind": "One-of-a-kind", "made-to-order": "Made to order", "custom": "Custom", "personalized": "Personalized", "artist-made": "Artist-made", "family-owned": "Family-owned business", "small-batch": "Small batch", "made-in-usa": "Made in the USA", "fair-trade": "Fair trade", "upcycled-or-vintage": "Upcycled or vintage" };
const DUTY_LABEL = { "included": "Included in my price (DDP)", "seller-covers": "I cover them separately", "buyer-pays": "The buyer pays them on delivery", "unknown": "Not sure / I ship from the US" };

async function shell(context, title, main) {
  const r = await context.env.ASSETS.fetch(new URL("/makers/", context.request.url));
  let html = await r.text();
  const i = html.indexOf("<main"), j = html.indexOf("</main>") + 7;
  html = html.slice(0, i) + main + html.slice(j);
  html = html.replace(/<title>[\s\S]*?<\/title>/, "<title>" + esc(title) + " | Xmasgift.shop</title>").replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, nofollow">');
  return html;
}
const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };

function productCard(n) {
  const cats = CATEGORIES.map((c) => `<option>${esc(c)}</option>`).join("");
  return `<div class="mf-prod-card" data-prod><p class="mf-ptitle">Product ${n}${n === 1 ? " *" : ""}</p>
<div class="mf-grid"><label>Title<input type="text" name="p_title" maxlength="140"></label><label>Category<select name="p_category"><option value="">Choose…</option>${cats}</select></label></div>
<label>Link to this product on your shop<input name="p_url" type="url" placeholder="https://" inputmode="url"></label>
<div class="mf-grid"><label>Price (USD)<input name="p_price" type="number" min="0" step="0.01" inputmode="decimal"></label><label>Commission for this product (%)<input name="p_comm" type="number" min="0" max="90" step="0.5" inputmode="decimal" placeholder="e.g. 15"></label></div>
<label>Photo links (https, one per line, up to 5)<textarea name="p_photos" rows="2" placeholder="https://…jpg"></textarea></label>
<label>Short description (material, size, how it is made)<textarea name="p_desc" rows="2" maxlength="1200"></textarea></label>
<div class="mf-grid"><label>Availability<select name="p_stock"><option value="yes">In stock, ready to ship</option><option value="no">Made to order</option></select></label><label>Lead time before shipping (days)<input name="p_lead" type="number" min="0" step="1" inputmode="numeric" placeholder="e.g. 2"></label></div>
</div>`;
}

function page(app, token) {
  const s1 = JSON.parse(app.payload || "{}");
  const claims = CLAIMS.map((c) => `<label class="mf-opt"><input type="checkbox" name="claims" value="${c}"> ${esc(CLAIM_LABEL[c] || c)}</label>`).join("\n");
  const duties = US_DUTIES.map((d) => `<option value="${d}"${d === "unknown" ? " selected" : ""}>${esc(DUTY_LABEL[d])}</option>`).join("");
  return `<main id="main"> <section class="page-head"><div class="wrap"> <nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/makers/">For Makers</a></li><li><span aria-current="page">Step 2</span></li></ol></nav> <h1>Step 2: add your products</h1> </div></section>
<div class="wrap prose-page"> <div class="prose">
<p class="lead">Welcome, ${esc(s1.maker_name || app.maker_name)}! Daniel looked at <a href="${esc(app.website_url)}" rel="nofollow noopener" target="_blank">your shop</a> and would love to list your work. Add up to 10 products below. Nothing goes live until he has checked them.</p>
<p class="mf-small">Commission is set per product: 5–20 %, typically 10–20 % (prints and small pieces 15–20 %, mid material cost 10–15 %, high material cost 5–10 %, gift cards about 10 %). Minimum 5 %. This link is personal and works once.</p>
<form id="maker-form2" class="maker-form" novalidate>
<input type="hidden" name="token" value="${esc(token)}">
<label for="mf-about">About you and your work *<textarea id="mf-about" name="about" rows="3" maxlength="1500" required placeholder="For example: I'm a ceramic artist in Asheville. Every piece is hand-built and glazed in my studio."></textarea></label>
<fieldset class="mf-row"><legend>Which of these are true and shown on your shop? *</legend>
${claims}
</fieldset>
<fieldset class="mf-row"><legend>Your products *</legend>
<div id="mf-prods">${productCard(1)}</div>
<button type="button" class="mf-btn mf-ghost" id="mf-add">+ Add another product</button>
</fieldset>
<fieldset class="mf-row"><legend>Gift cards</legend>
<label class="mf-opt"><input type="checkbox" name="gc_offered" value="yes"> I sell gift cards</label>
<div class="mf-grid"><label class="mf-field">Gift card link<input name="gc_url" type="url" placeholder="https://" inputmode="url"></label><label class="mf-field">Commission on gift cards (%)<input name="gc_comm" type="number" min="0" max="90" step="0.5" placeholder="e.g. 10"></label></div>
</fieldset>
<div class="mf-grid">
<label>US import duties<select name="us_duties">${duties}</select></label>
<label>Your tracking link or code for xmasgift (if you have one)<input type="text" name="tracking" maxlength="300" placeholder="e.g. XMASGIFT10 or https://…"></label>
</div>
<label>Anything else?<textarea name="message" rows="2" maxlength="1500"></textarea></label>
<div class="mf-hp" aria-hidden="true"><label>Leave this empty<input type="text" name="website_confirm" tabindex="-1" autocomplete="off"></label></div>
<label class="mf-check"><input type="checkbox" name="image_rights" value="yes"><span>I own the rights to these photos and texts (or have permission), and xmasgift.shop may use the ones I send for this listing. *</span></label>
<label class="mf-check"><input type="checkbox" name="terms" value="yes"><span>I sell through my own checkout, and the sale runs entirely through my own shop: I handle payment, shipping, returns, customer service and taxes, and xmasgift.shop links to my shop with a tracked link or code. My work is handmade (not mass-produced), not mainly sold cheaper on Amazon, and I ship to the United States. I agree to the <a href="/makers/">listing terms</a> and to xmasgift.shop storing these details to review my listing and reply by email. *</span></label>
<button type="submit" class="mf-btn">Send products for review</button>
<div id="mf-status" class="mf-status" role="status" aria-live="polite"></div>
</form>
</div> </div>
<style>
.maker-form{display:grid;gap:1rem;margin:1rem 0 2rem;position:relative}
.maker-form .mf-row{display:grid;gap:.35rem;border:0;padding:0;margin:0;min-width:0}
.maker-form legend,.maker-form label{font-weight:600}
.maker-form fieldset label{font-weight:400;display:inline-flex;gap:.4rem;align-items:center;margin:.15rem 1rem .15rem 0}
.maker-form input:not([type=checkbox]):not([type=radio]),.maker-form textarea,.maker-form select{width:100%;box-sizing:border-box;padding:.6rem .7rem;border:1px solid rgba(0,0,0,.25);border-radius:10px;font:inherit;background:#fff;color:#1A0F08}
.maker-form .mf-grid{display:grid;gap:1rem;grid-template-columns:1fr 1fr}
.maker-form .mf-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.mf-small{font-size:.9rem;opacity:.85;margin:0}
.maker-form .mf-btn{justify-self:start;background:#7A0E12;color:#fff;border:0;border-radius:999px;padding:.8rem 1.6rem;font:inherit;font-weight:700;cursor:pointer}
.maker-form .mf-btn[disabled]{opacity:.6;cursor:wait}
.maker-form .mf-status{font-weight:600}.maker-form .mf-status.err{color:#9b1c1c}.maker-form .mf-status.ok{color:#1d5e2e}
@media (max-width:640px){.maker-form .mf-grid{grid-template-columns:1fr}}
.maker-form label{display:grid;gap:.35rem;margin:0}.maker-form fieldset{min-width:0;max-width:100%;box-sizing:border-box;border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:.8rem}
.maker-form fieldset label.mf-opt{display:inline-flex;gap:.4rem;align-items:center;font-weight:400;margin:.15rem 1rem .15rem 0}
.maker-form .mf-prod-card label,.maker-form .mf-field{display:grid !important;gap:.3rem;font-weight:600;margin:0}
.maker-form .mf-check{display:flex !important;gap:.5rem;align-items:flex-start;font-weight:400}.maker-form .mf-check input{margin-top:.3rem;flex:none}
.maker-form .mf-prod-card{display:grid;gap:.6rem;padding:.8rem;border:1px solid rgba(0,0,0,.12);border-radius:12px;margin-bottom:.6rem}.maker-form .mf-ptitle{margin:0;font-weight:700}
.maker-form .mf-ghost{background:transparent;color:inherit;border:2px solid currentColor;padding:.6rem 1.2rem;font-size:1rem}
</style>
<template id="mf-tpl">${productCard(0)}</template>
<script>
(function(){var f=document.getElementById('maker-form2');if(!f)return;var started=Date.now();var st=document.getElementById('mf-status');var box=document.getElementById('mf-prods');
document.getElementById('mf-add').addEventListener('click',function(){var n=box.querySelectorAll('[data-prod]').length;if(n>=10)return;var t=document.getElementById('mf-tpl').innerHTML.replace('Product 0','Product '+(n+1));box.insertAdjacentHTML('beforeend',t);});
f.addEventListener('submit',function(e){e.preventDefault();var b=f.querySelector('button[type=submit]');var fd=new FormData(f);var products=[];
box.querySelectorAll('[data-prod]').forEach(function(c){function v(n){var el=c.querySelector('[name="'+n+'"]');return el?el.value.trim():'';}
if(!v('p_title')&&!v('p_url')&&!v('p_desc'))return;var stock=v('p_stock');
products.push({title:v('p_title'),category:v('p_category'),product_url:v('p_url'),price_usd:v('p_price')?Number(v('p_price')):null,commission_pct:v('p_comm')===''?null:Number(v('p_comm')),photo_urls:v('p_photos').split(/\\s+/).filter(Boolean),description:v('p_desc'),in_stock:stock==='yes',lead_time_days:v('p_lead')===''?null:Number(v('p_lead'))});});
var body={step:2,token:fd.get('token'),about:fd.get('about'),claims:fd.getAll('claims'),products:products,
gift_card:{offered:fd.get('gc_offered')==='yes',url:fd.get('gc_url'),commission_pct:fd.get('gc_comm')},us_duties:fd.get('us_duties'),tracking:fd.get('tracking'),message:fd.get('message'),
image_rights:fd.get('image_rights')==='yes',terms:fd.get('terms')==='yes',website_confirm:fd.get('website_confirm'),form_started_ms:started};
b.disabled=true;st.className='mf-status';st.textContent='Sending…';
fetch('/api/maker-application',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json();}).then(function(d){b.disabled=false;
if(d.ok){st.className='mf-status ok';st.textContent=d.message;f.querySelectorAll('input,textarea,select,button').forEach(function(x){x.disabled=true;});}
else{st.className='mf-status err';st.textContent=(d.message||'Something went wrong.')+' '+((d.errors||[]).map(function(x){return x.message;}).join(' '));}}).catch(function(){b.disabled=false;st.className='mf-status err';st.textContent='Could not send. Please try again or email santa@xmasgift.shop.';});});})();
</script>
</main>`;
}

function notice(h, text) {
  return `<main id="main"> <section class="page-head"><div class="wrap"><h1>${esc(h)}</h1></div></section><div class="wrap prose-page"><div class="prose"><p class="lead">${esc(text)}</p><p><a href="/makers/">Back to the maker page</a></p></div></div></main>`;
}

export async function onRequestGet(context) {
  const { env, params, request } = context;
  const token = String(params.token || "");
  if (!new URL(request.url).pathname.endsWith("/")) return Response.redirect(new URL(new URL(request.url).pathname + "/", request.url).toString(), 301);
  if (!env.STATS_DB) return new Response(await shell(context, "Unavailable", notice("Please try again later", "We can't open this page right now.")), { status: 503, headers });
  const look = await lookupInvite(env.STATS_DB, token);
  if (!look.ok) {
    const msg = look.reason === "used" ? "This link was already used. Your products are with Daniel for review. To change something, email santa@xmasgift.shop."
      : look.reason === "expired" ? "This link has expired. Email santa@xmasgift.shop and Daniel will send you a new one."
      : "This link is not valid. Please check that you copied the whole link, or email santa@xmasgift.shop.";
    return new Response(await shell(context, "Link not available", notice("Link not available", msg)), { status: look.reason === "invalid" ? 404 : 410, headers });
  }
  return new Response(await shell(context, "Step 2: Add Your Products", page(look.app, token)), { status: 200, headers });
}
