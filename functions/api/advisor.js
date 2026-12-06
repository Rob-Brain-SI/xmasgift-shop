// Xmasgift.shop AI Gift Advisor (Cloudflare Pages Function, POST /api/advisor)
// Strict catalog grounding: the model never gets tools (no web search), only sees
// whitelisted catalog candidates, must answer in JSON, and every pick is validated
// and re-hydrated from the server-side catalog. Unknown IDs are discarded.
import { CATALOG, CATALOG_GENERATED } from "../_data/advisor-catalog.js";

const MODELS = ["@cf/meta/llama-3.1-8b-instruct-fast", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"];
const MAX_PICKS = 4;
const MAX_PER_SHOP = 2;
const MAX_PICKS_SHOP_BACKFILL = 1;
const FREE_LIMIT = 8;            // friendly soft-gate per session
const IP_DAILY_CAP = 60;         // anti-abuse ceiling per hashed IP per day
const AI_DAILY_BUDGET = 4000;    // global daily AI-call budget; beyond it we answer with the deterministic matcher
const WORLDS = ["her", "kids", "grandparents", "him", "pets", "gift-time", "future", "default"];
const CATALOG_BY_ID = new Map(CATALOG.map((p) => [p.id, p]));

const GIFT_MATCH = "/gift-finder/#story-match";
const LINKS = {
  giftMatch: GIFT_MATCH,
  giftList: "/my-gift-list/",
  categories: [
    { label: "Gift Guides", href: "/guides/" },
    { label: "Shop by Price", href: "/shop-by-price/" },
    { label: "Our Brands", href: "/brands/" },
  ],
};
const SOFT_GATE = {
  message:
    "You've used your 8 free Advisor questions. Save your Gift List or switch to our free 30-Second Gift Match — it keeps working without AI.",
  actions: [
    { label: "Switch to 30-Second Gift Match", href: GIFT_MATCH },
    { label: "View My Gift List", href: "/my-gift-list/" },
  ],
  tokenPacks: [
    { id: "pack-30", label: "30 Questions", price: "$4.99", status: "Coming soon", purchasable: false },
    { id: "pack-100", label: "100 Questions", price: "$12.99", status: "Coming soon", purchasable: false },
    { id: "pack-200", label: "Family Pack: 200 Questions", price: "$19.99", status: "Coming soon", purchasable: false },
  ],
  caption: "Available once the Advisor is live and generating affiliate revenue.",
};
const FALLBACK_REPLY =
  "We don't carry a verified, non-Amazon match for that exact request yet, and we'd rather tell you than guess. Try the free 30-Second Gift Match, or browse our curated guides and shops — everything there is hand-picked.";

// ---------- request understanding ----------
const OFF_CATALOG = [
  /\bamazon\b/, /\bprime day\b/, /\bkindle\b/, /\balexa\b/, /\becho dot\b/,
  /\biphone\b/, /\bipad\b/, /\bmacbook\b/, /\bimac\b/, /\bairpods?\b/, /\bapple watch\b/, /\bapple tv\b/, /\bvision pro\b/,
  /\bps[ -]?[45]\b/, /\bplaystation\b/, /\bxbox\b/, /\bnintendo\b/, /\bswitch 2\b/, /\bsteam deck\b/, /\bmeta quest\b/, /\boculus\b/,
  /\blego\b/, /\bbarbie\b/, /\bhot wheels\b/, /\bsamsung\b/, /\bgalaxy s\d/, /\bpixel \d/, /\bdyson\b/, /\bgopro\b/,
  /\bbitcoin\b/, /\bcrypto\b/, /\bethereum\b/, /\bnft\b/, /\btesla\b/, /\brolex\b/, /\bgucci\b/, /\blouis vuitton\b/, /\bchanel\b/,
  /\bwalmart\b/, /\btarget\.com\b/, /\bbest ?buy\b/, /\bebay\b/, /\betsy\b/, /\btemu\b/, /\bshein\b/, /\baliexpress\b/,
  /\bvideo ?games?\b/, /\bgaming (pc|laptop|console)\b/, /\b(laptop|smartphone|television|tv set|4k tv|oled tv)\b/,
];
const NEGATED_AMAZON = /\b(no|not|non|without|avoid|zero|skip|never|anything but|other than|except)[\s-]+(from\s+|on\s+)?amazon\b/g;

const WORLD_SIGNALS = {
  future: /\b(robots?|robotics?|robot dog|quadrupeds?|humanoids?|drones?|quadcopter|holograms?|holographic|coding|stem kit|mbot|gadgets?|future tech)\b/,
  "gift-time": /\b(experiences?|tours?|trip|weekend|getaway|cruise|helicopter|yacht|broadway|museum|wine tasting|sailing|day out|time together|memories)\b/,
  pets: /\b(dog|dogs|puppy|pup|cat|cats|kitten|pet|pets|pup parent|dog lover|cat lover|leash|collar|harness)\b/,
  kids: /\b(kid|kids|child|children|toddler|baby|babies|newborn|infant|nephew|niece|son|little one|grandchild|grandkids?|storybook|nursery|baby shower|new parents?)\b/,
  grandparents: /\b(grandma|grandpa|grandmother|grandfather|grandparents?|granny|nana|nan|gran|opa|oma|retiree|retired)\b/,
  him: /\b(husband|boyfriend|dad|father|him|his|he|brother|man|men|guy|fianc[eé]|groomsman|son-in-law|father-in-law|uncle|boss)\b/,
  her: /\b(wife|girlfriend|mom|mother|mum|her|she|sister|woman|women|lady|fianc[eé]e|daughter|aunt|mother-in-law|bridesmaid|bestie|best friend)\b/,
};
const SYNONYMS = {
  wooden: ["handmade", "play", "toys", "keepsake", "craft"], wood: ["handmade", "play", "toys", "craft"],
  storybook: ["keepsake", "nursery", "play", "kids", "family"], story: ["keepsake", "family"], book: ["keepsake"],
  toy: ["toys", "play"], toys: ["play"], cozy: ["cozy", "blanket", "comfort", "throw", "warm"], warm: ["cozy", "heated", "blanket"],
  luxury: ["luxury", "leather", "watch", "vip"], luxurious: ["luxury"], fancy: ["luxury"], elegant: ["luxury", "leather"],
  travel: ["travel", "duffel", "carrier", "tour", "bag", "experiences"], trip: ["tour", "experiences", "travel"],
  wine: ["wine", "tasting", "tour", "napa"], foodie: ["food", "tasting", "tour"], food: ["tasting", "food", "kitchen"],
  watch: ["watch", "watches"], watches: ["watch"], jewelry: ["jewelry", "bracelet"], bracelet: ["bracelet", "jewelry"],
  leather: ["leather", "heirloom-leather"], craft: ["leather", "handmade", "heritage", "craft"], heritage: ["heritage", "heirloom"],
  bag: ["bag", "tote", "brief", "duffel"], photo: ["photo", "photos", "personalized", "keepsake"], photos: ["photo"],
  personalized: ["personalized", "custom", "photo"], custom: ["personalized"], memories: ["photo", "keepsake", "family"],
  massage: ["massage", "massager", "wellness"], relax: ["massage", "comfort", "sleep", "wellness"], sleep: ["sleep", "comfort"],
  experience: ["experiences", "tour"], experiences: ["tour"], adventure: ["tour", "experiences", "outdoor"],
  walk: ["walks", "leash"], walks: ["leash", "harness"], hiking: ["outdoor", "walks"], outdoors: ["outdoor", "walks"],
  sunglasses: ["sunglasses"], kitchen: ["kitchen", "cooking"], cooking: ["kitchen"], coffee: ["coffee", "mug"], tea: ["mug", "cozy"],
  ornament: ["ornament", "holiday"], christmas: ["holiday", "ornament", "stocking"], tech: ["tech", "gadgets"], gadget: ["tech", "gadgets"],
};
const STOP = new Set("a an the and or for to of my our your me i we he she him her his hers is are was it its in on at with from by that this these those some any something gift gifts present presents idea ideas christmas xmas holiday please find show recommend suggest get buy want need looking look who what which around about under over budget dollars usd spend can could would like love loves really very good great nice best perfect thing things year old years age has have every everything also just".split(" "));

function norm(s) { return String(s || "").toLowerCase().replace(/[“”"']/g, "").replace(/\s+/g, " ").trim(); }

function detectOffCatalog(text) {
  const t = norm(text).replace(NEGATED_AMAZON, " ");
  return OFF_CATALOG.some((re) => re.test(t));
}

function detectWorld(text) {
  const t = norm(text);
  // order matters: specific recipients first
  for (const w of ["future", "gift-time", "pets", "grandparents", "kids", "her", "him"]) if (WORLD_SIGNALS[w].test(t)) return w;
  return null;
}

function parseBudget(text) {
  const t = norm(text).replace(/,/g, "");
  let m = t.match(/(?:under|below|less than|max|maximum|up to|no more than)\s*\$?\s*(\d{2,5})/);
  if (m) return { max: +m[1] };
  m = t.match(/\$?\s*(\d{2,5})\s*(?:-|–|to)\s*\$?\s*(\d{2,5})/);
  if (m) return { min: +m[1] * 0.8, max: +m[2] * 1.1 };
  m = t.match(/(?:over|above|more than|at least)\s*\$?\s*(\d{2,5})|\$\s*(\d{2,5})\s*(?:\+|or more|and up|plus)/);
  if (m) return { min: +(m[1] || m[2]) * 0.85 };
  m = t.match(/(?:around|about|roughly|~)\s*\$?\s*(\d{2,5})|\$\s*(\d{2,5})/);
  if (m) { const v = +(m[1] || m[2]); return { min: v * 0.5, max: v * 1.35 }; }
  if (/\b(luxury|splurge|high[- ]end|vip|money is no object)\b/.test(t)) return { min: 150 };
  if (/\b(cheap|inexpensive|stocking stuffer|small gift|secret santa)\b/.test(t)) return { max: 50 };
  return null;
}

function contentTerms(text) {
  const words = norm(text).replace(/[^a-z0-9$\- ]/g, " ").split(" ").filter((w) => w && w.length > 2 && !STOP.has(w) && !/^\$?\d+$/.test(w));
  const terms = new Set();
  for (const w of words) {
    let isSignal = false;
    for (const re of Object.values(WORLD_SIGNALS)) if (re.test(w)) isSignal = true;
    if (isSignal) continue;
    terms.add(w);
    if (w.endsWith("s")) terms.add(w.slice(0, -1));
    for (const s of SYNONYMS[w] || []) terms.add(s);
  }
  return [...terms];
}

function shortlist(text, world, budget, limit = 18) {
  const wantsDog = /\b(dog|dogs|puppy|pup|doggo)\b/i.test(text);
  const wantsCat = /\b(cat|cats|kitten|kitty)\b/i.test(text);
  const terms = contentTerms(text);
  const scored = [];
  let anyTermHit = false;
  for (const p of CATALOG) {
    if (world !== "pets" && p.fl.includes("pet_only")) continue;
    if (world !== "kids" && p.fl.includes("baby_only")) continue;
    if (world === "pets") {
      const tl = (p.t + " " + p.n).toLowerCase();
      if (wantsDog && !wantsCat && /\b(cat|cats|kitten|feline)\b/.test(tl)) continue;
      if (wantsCat && !wantsDog && /\b(dog|dogs|puppy|pup|canine)\b/.test(tl) && !/\bcat/.test(tl)) continue;
    }
    if (world === "pets" && !p.w.includes("pets")) continue;
    let s = 0;
    if (world && world !== "default") s += p.w.includes(world) ? 6 : -4;
    let hits = 0;
    for (const term of terms) if (term.length > 2 && p.k.includes(term)) hits++;
    if (hits) anyTermHit = true;
    s += Math.min(hits, 5) * 2;
    if (budget && typeof p.n === "number") {
      if (budget.max && p.n > budget.max) s -= 6;
      if (budget.min && p.n < budget.min) s -= 4;
      if ((!budget.max || p.n <= budget.max) && (!budget.min || p.n >= budget.min)) s += 2;
    }
    if (p.e) s += 1;
    if (!p.mood) s += 0.5;
    if (p.pk === "fixed" || p.pk === "from") s += 0.5;
    scored.push({ p, s, hits });
  }
  scored.sort((a, b) => b.s - a.s || (a.p.id < b.p.id ? -1 : 1));
  // brand balance: max 6 per brand in the shortlist
  const per = {}, out = [];
  for (const x of scored) {
    per[x.p.b] = (per[x.p.b] || 0) + 1;
    if (per[x.p.b] > 6) continue;
    out.push(x);
    if (out.length >= limit) break;
  }
  return { list: out, terms, anyTermHit };
}

// ---------- output hygiene ----------
const EXTERNAL = /(amazon|https?:\/\/|www\.|\b[a-z0-9-]+\.(com|org|net|co|io|shop|store|de|uk)\b|ebay|walmart|etsy|temu|aliexpress|best ?buy)/i;
function cleanText(s, max) {
  let t = String(s || "").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  if (!t || EXTERNAL.test(t.replace(/xmasgift\.shop/gi, ""))) return "";
  if (t.length > max) t = t.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
  return t;
}

function hydrate(p, why) {
  return {
    id: p.id,
    title: p.t,
    shop: p.b,
    brand: p.b,
    price: p.p,
    priceLabel: p.p,
    priceKind: p.pk,
    image: p.img,
    imageIsMood: p.mood,
    url: p.pg,
    goUrl: p.go,
    world: p.w[0],
    worlds: p.w,
    badge: p.badge,
    shopNote: p.sn || null,
    why: cleanText(why, 220) || p.why,
  };
}

function extractJson(raw) {
  if (raw && typeof raw === "object") return raw;
  const s = String(raw || "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch { return null; }
}

function modelText(r) {
  if (!r) return null;
  if (r.response !== undefined) return r.response;
  if (r.choices && r.choices[0] && r.choices[0].message) return r.choices[0].message.content;
  return null;
}

// ---------- rate limiting (D1, hashed IP, no raw IP stored) ----------
async function sha(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].slice(0, 12).map((x) => x.toString(16).padStart(2, "0")).join("");
}
let tableReady = false;
let lastDbErr = null;
async function bump(env, day, key) {
  if (!env.STATS_DB) return null;
  try {
    if (!tableReady) {
      await env.STATS_DB.prepare("CREATE TABLE IF NOT EXISTS advisor_usage (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k))").run();
      tableReady = true;
    }
    const row = await env.STATS_DB.prepare("INSERT INTO advisor_usage (day, k, n) VALUES (?1, ?2, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1 RETURNING n").bind(day, key).first();
    return row ? row.n : null;
  } catch (e) { lastDbErr = String(e).slice(0, 300); console.error("advisor-usage", lastDbErr); return null; }
}
async function peek(env, day, key) {
  if (!env.STATS_DB || !tableReady) return 0;
  try { const r = await env.STATS_DB.prepare("SELECT n FROM advisor_usage WHERE day=?1 AND k=?2").bind(day, key).first(); return r ? r.n : 0; } catch (e) { lastDbErr = String(e).slice(0, 300); return 0; }
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}

function softGate(remaining = 0) {
  return { ok: true, gated: true, fallback: false, world: null, reply: SOFT_GATE.message, picks: [], remaining, limit: FREE_LIMIT, softGate: SOFT_GATE, links: LINKS };
}

function fallbackBody(world, remaining, reason, extraReply) {
  return { ok: true, gated: false, fallback: true, world: world || "default", reply: extraReply || FALLBACK_REPLY, picks: [], remaining, limit: FREE_LIMIT, reason, links: LINKS, softGate: remaining <= 0 ? SOFT_GATE : null, grounded: true };
}

const SYSTEM = `You are the Xmasgift.shop Gift Advisor, a warm, refined editorial gift curator for US shoppers.
HARD RULES:
- You may ONLY recommend items from the CANDIDATES list, referenced by their exact "id". Never invent ids, products, brands, prices or links.
- Never mention Amazon or any other store, website, URL or search engine. Never suggest searching elsewhere.
- Do not state prices; the site shows verified prices.
- Pick 4 candidates that genuinely fit, from at least two different shops when the candidates allow it. If none of the candidates fits the request at all, return "picks": [] and "fallback": true.
- "reply": one or two short sentences (max 45 words) spoken directly to the shopper, warm, grown-up and specific to their recipient. No emojis, no hype, no exclamation marks, no clichés such as "furry friend", "furry companion", "special someone", "in your life" or "perfect gift". Example tone: "For a wife who lives for travel, I'd pair one shared experience with a leather piece she'll carry for years."
- "why": one refined editorial sentence (max 25 words) about why this fits the recipient. Never start it with "This" or "It"; open with the quality or the moment it creates, e.g. "Full-grain leather that softens with every trip — made for a woman who is always on the move."
- "world" is one of: her, kids, grandparents, him, pets, gift-time, future, default.
Respond with ONLY this JSON object and nothing else:
{"world":"...","reply":"...","picks":[{"id":"...","why":"..."}],"fallback":false}`;

async function askModel(env, userText, history, candidates) {
  const cand = candidates.map(({ p }) => ({ id: p.id, title: p.t, shop: p.b, worlds: p.w, note: p.why.slice(0, 140), price: p.p }));
  const ctx = history.length ? `Earlier in this conversation the shopper said: ${history.map((h) => `"${h}"`).join(" / ")}\n` : "";
  const messages = [
    { role: "system", content: SYSTEM },
    { role: "user", content: `${ctx}Shopper request: "${userText}"\n\nCANDIDATES (the only allowed ids):\n${JSON.stringify(cand)}` },
  ];
  let lastErr = null;
  for (const model of MODELS) {
    try {
      const r = await env.AI.run(model, { messages, max_tokens: 700, temperature: 0.4, response_format: { type: "json_object" } });
      const parsed = extractJson(modelText(r));
      if (parsed && Array.isArray(parsed.picks)) return { parsed, model };
      lastErr = "malformed";
    } catch (e) { lastErr = String(e); }
  }
  return { parsed: null, model: null, error: lastErr };
}

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Invalid JSON body." }, 400); }
  const message = String((body && body.message) || "").replace(/\s+/g, " ").trim().slice(0, 600);
  if (message.length < 2) return json({ ok: false, error: "Please tell us who you're shopping for." }, 400);
  const history = Array.isArray(body.history) ? body.history.filter((h) => typeof h === "string").slice(-3).map((h) => h.replace(/\s+/g, " ").trim().slice(0, 300)) : [];
  const sessionId = String(body.sessionId || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "anon";
  const clientCount = Math.max(0, Math.min(1000, parseInt(body.count, 10) || 0));

  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const ipKey = "ip:" + (await sha(day + "|xg-advisor|" + ip));
  const sKey = "s:" + (await sha(day + "|xg-session|" + sessionId)); // independent of IP: mobile networks rotate addresses

  // Soft-gate before any model call (client count or server session count)
  const sessionUsed = await peekOrInit(env, day, sKey);
  const used = Math.max(clientCount, sessionUsed);
  if (used >= FREE_LIMIT) return json(softGate(0));
  const ipCount = await bump(env, day, ipKey);
  if (ipCount !== null && ipCount > IP_DAILY_CAP) return json(softGate(0));
  const sCount = await bump(env, day, sKey);
  const usedNow = Math.max(used + 1, sCount || 0);
  const remaining = Math.max(0, FREE_LIMIT - usedNow);

  const all = [message, ...history].join(" \n ");
  if (detectOffCatalog(message)) return json(fallbackBody(detectWorld(all), remaining, "off-catalog"));

  const world = detectWorld(message) || detectWorld(history.join(" ")) || null;
  const budget = parseBudget(message) || parseBudget(history.join(" "));
  const { list, terms, anyTermHit } = shortlist(all, world, budget);

  // Honest no-match: specific content asked for, no recipient detected, nothing in the catalog mentions it.
  if (!list.length || (terms.length && !anyTermHit && !world && !budget)) return json(fallbackBody(world, remaining, "no-catalog-match"));

  let parsed = null, model = null, mode = "ai";
  const globalCount = await bump(env, day, "global:ai");
  if (env.AI && (globalCount === null || globalCount <= AI_DAILY_BUDGET)) {
    const r = await askModel(env, message, history, list);
    parsed = r.parsed; model = r.model;
  }
  if (!parsed) {
    mode = "deterministic";
    parsed = { world: world || list[0].p.w[0], reply: "", picks: list.slice(0, 8).map(({ p }) => ({ id: p.id, why: p.why })), fallback: false };
  }

  const allowed = new Set(list.map(({ p }) => p.id));
  const seen = new Set();
  const picks = [];
  for (const pk of Array.isArray(parsed.picks) ? parsed.picks : []) {
    const id = pk && typeof pk.id === "string" ? pk.id.trim() : "";
    if (!CATALOG_BY_ID.has(id) || seen.has(id)) continue;      // discard unknown / invented ids
    if (!allowed.has(id)) continue;                              // must be one of the shortlisted candidates
    const prod = CATALOG_BY_ID.get(id);
    if (picks.filter((x) => x.shop === prod.b).length >= MAX_PER_SHOP) continue; // keep the edit varied
    seen.add(id);
    picks.push(hydrate(prod, pk.why));
    if (picks.length >= MAX_PICKS) break;
  }
  // Backfill from the verified shortlist (other shops first) when the model returned too few varied picks.
  if (picks.length && picks.length < MAX_PICKS && parsed.fallback !== true) {
    const top = list[0].s;
    for (const { p, s } of list) {
      if (picks.length >= MAX_PICKS) break;
      if (seen.has(p.id) || s < top - 6) continue;
      if (picks.filter((x) => x.shop === p.b).length >= MAX_PICKS_SHOP_BACKFILL) continue;
      seen.add(p.id);
      picks.push(hydrate(p, p.why));
    }
  }
  const discarded = (Array.isArray(parsed.picks) ? parsed.picks.length : 0) - picks.length;

  if (parsed.fallback === true || !picks.length) return json({ ...fallbackBody(world, remaining, parsed.fallback === true ? "model-no-match" : "no-valid-ids"), model, mode });

  let outWorld = WORLDS.includes(parsed.world) ? parsed.world : null;
  if (world) outWorld = world; // the shopper's own words win over the model's guess
  if (!outWorld) outWorld = picks[0].world || "default";
  let reply = cleanText(parsed.reply, 320);
  if (!reply) reply = "Here are a few verified picks from our curated shops. Each one links to its gift page, and you can save any of them to your list.";

  return json({
    ok: true, gated: false, fallback: false, world: outWorld, reply, picks,
    remaining, limit: FREE_LIMIT, softGate: remaining <= 0 ? SOFT_GATE : null,
    links: LINKS, grounded: true, discarded: Math.max(0, discarded), model, mode, catalog: CATALOG_GENERATED,
  });
}

async function peekOrInit(env, day, key) {
  if (!env.STATS_DB) return 0;
  if (!tableReady) { try { await env.STATS_DB.prepare("CREATE TABLE IF NOT EXISTS advisor_usage (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k))").run(); tableReady = true; } catch (e) { lastDbErr = String(e).slice(0, 300); return 0; } }
  return peek(env, day, key);
}

export async function onRequestGet() {
  return json({ ok: true, service: "Xmasgift.shop Gift Advisor", method: "POST", limit: FREE_LIMIT, catalogSize: CATALOG.length, grounded: true, softGate: SOFT_GATE, links: LINKS });
}
