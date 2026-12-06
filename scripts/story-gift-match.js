/* Adaptive 5-step Story Gift Match + homepage featured / luxury picks.
   Zero dependencies, no login, no email, no API after one catalog fetch. */
(function (root) {
  "use strict";

  var CATALOG_URL = "/data/story-match-catalog.json";
  var catalog = null;
  var loading = null;

  var WHO = [
    { id: "mom", label: "Mom / Mother" },
    { id: "dad", label: "Dad / Father" },
    { id: "partner", label: "Partner / Spouse" },
    { id: "grandparents", label: "Grandparents (Grandma / Grandpa)" },
    { id: "kids", label: "Kids, Baby & New Parents" },
    { id: "friend", label: "Best Friend, Sibling or Coworker" },
    { id: "pet", label: "Dog or Cat Lover" },
    { id: "haseverything", label: "Someone Who Has Everything" }
  ];

  var ADULT_LIFE = [
    { id: "age20s", label: "20s – 30s" },
    { id: "age40s", label: "40s – 50s" },
    { id: "age50s", label: "50s – 65" },
    { id: "age65", label: "65+" }
  ];
  var GRAND_LIFE = [
    { id: "g-active", label: "Active & loves outings (60s–70s)" },
    { id: "g-cozy", label: "Cozy homebody (70s+)" },
    { id: "g-family", label: "Family-first & sentimental" },
    { id: "g-heirloom", label: "Practical heirloom taste" }
  ];
  var KIDS_LIFE = [
    { id: "k-newborn", label: "Newborn & Baby (0–2)" },
    { id: "k-toddler", label: "Toddler & Little Kid (2–5)" },
    { id: "k-parents", label: "New Parents & Nursery" },
    { id: "k-keepsake", label: "Personalized Family Keepsake" }
  ];
  var PET_LIFE = [
    { id: "p-walks", label: "Walks, leashes & travel gear" },
    { id: "p-comfort", label: "Stylish pet home & comfort" },
    { id: "p-artisan", label: "Handmade rescue / artisan style" },
    { id: "p-personal", label: "Personalized pet-parent gift" }
  ];

  var ADULT_INTERESTS = [
    { id: "luxury", label: "Luxury statement & VIP experiences" },
    { id: "leather", label: "Handmade leather & heirloom craft" },
    { id: "experiences", label: "Unforgettable experiences & days out" },
    { id: "cozy", label: "Cozy home & botanical self-care" },
    { id: "tech", label: "Clever tech & everyday upgrades" },
    { id: "personalized", label: "Thoughtful personalized keepsakes" }
  ];
  var GRAND_INTERESTS = [
    { id: "g-cozy", label: "Cozy home, warmth & tea/wellness" },
    { id: "g-photos", label: "Family photos, calendars & keepsakes" },
    { id: "g-outings", label: "Gentle outings, food & tours" },
    { id: "g-handmade", label: "Timeless handmade quality" }
  ];
  var KIDS_INTERESTS = [
    { id: "k-nursery", label: "Nursery & organic baby essentials" },
    { id: "k-play", label: "Playful, screen-free fun" },
    { id: "k-parentcare", label: "New-parent care kits" },
    { id: "k-keepsake", label: "Personalized family keepsakes" }
  ];
  var PET_INTERESTS = [
    { id: "p-walks", label: "Walks, leashes & travel gear" },
    { id: "p-comfort", label: "Stylish pet home & comfort" },
    { id: "p-artisan", label: "Handmade rescue / artisan style" },
    { id: "p-personal", label: "Personalized pet-parent gifts" }
  ];

  var FOCUS = {
    luxury: [
      { id: "vip-tours", label: "Private tours, wine & fine-dining experiences" },
      { id: "heirloom-leather", label: "Heirloom full-grain leather & craftsmanship" },
      { id: "luxury-home", label: "Luxury home wellness & statement tech" }
    ],
    leather: [
      { id: "work-bags", label: "Briefcases & work bags" },
      { id: "totes", label: "Totes & everyday leather" },
      { id: "travel-bags", label: "Travel duffels & packs" },
      { id: "heirloom-leather", label: "Signature heritage pieces" }
    ],
    experiences: [
      { id: "food-tours", label: "Food tours & tasting walks" },
      { id: "city-sights", label: "Iconic city sights & cruises" },
      { id: "day-trips", label: "Wine country, parks & day trips" },
      { id: "vip-tours", label: "VIP helicopter & standout days" }
    ],
    cozy: [
      { id: "wellness-tech", label: "Heated throws, massage & wellness tech" },
      { id: "blankets", label: "Soft blankets & cozy layers" },
      { id: "home-comfort", label: "Everyday home comfort" }
    ],
    tech: [
      { id: "wellness-tech", label: "Massage, heat & sleep tech" },
      { id: "everyday-tech", label: "Clever everyday upgrades" },
      { id: "luxury-home", label: "Statement luxury tech" }
    ],
    personalized: [
      { id: "holiday-decor", label: "Photo ornaments & holiday decor" },
      { id: "family-keepsake", label: "Names, photos & family keepsakes" },
      { id: "pet-personal", label: "Custom pet-parent pieces" }
    ],
    "g-cozy": [
      { id: "wellness-tech", label: "Warmth, throws & gentle wellness" },
      { id: "blankets", label: "Soft blankets they will actually use" },
      { id: "home-comfort", label: "Cozy everyday comforts" }
    ],
    "g-photos": [
      { id: "holiday-decor", label: "Ornaments & holiday photo gifts" },
      { id: "family-keepsake", label: "Family photos, names & calendars" },
      { id: "pet-personal", label: "A beloved pet on a keepsake" }
    ],
    "g-outings": [
      { id: "food-tours", label: "Food tours at a gentle pace" },
      { id: "city-sights", label: "City walks, sights & cruises" },
      { id: "day-trips", label: "Scenic day trips" }
    ],
    "g-handmade": [
      { id: "heirloom-leather", label: "Heirloom leather they will keep" },
      { id: "work-bags", label: "A beautiful everyday bag" },
      { id: "family-keepsake", label: "A handmade-feeling keepsake" }
    ],
    "k-nursery": [
      { id: "sleep", label: "Blankets, sheets & sleep-time softness" },
      { id: "gift-sets", label: "Ready-to-give nursery sets" },
      { id: "bath-out", label: "Bath time & out-and-about" }
    ],
    "k-play": [
      { id: "play", label: "Screen-free play & puzzles" },
      { id: "family-keepsake", label: "A keepsake they can grow with" },
      { id: "gift-sets", label: "A complete little gift set" }
    ],
    "k-parentcare": [
      { id: "gift-sets", label: "Baby-shower and hospital-bag sets" },
      { id: "sleep", label: "Sleep-time essentials for the nursery" },
      { id: "bath-out", label: "Bath and going-out kit" }
    ],
    "k-keepsake": [
      { id: "family-keepsake", label: "Family photos, names & nursery keepsakes" },
      { id: "holiday-decor", label: "A first-Christmas ornament" },
      { id: "gift-sets", label: "A keepsake-quality gift set" }
    ],
    "p-walks": [
      { id: "walks", label: "Walk kits, leashes, collars & travel" },
      { id: "artisan", label: "Handmade rope and leather-accent gear" },
      { id: "pet-personal", label: "A custom tag or photo gift" }
    ],
    "p-comfort": [
      { id: "comfort", label: "Beds, pajamas and cozy pet home" },
      { id: "toys", label: "Toys they will actually play with" },
      { id: "walks", label: "Everyday walk essentials" }
    ],
    "p-artisan": [
      { id: "artisan", label: "Handmade rescue and artisan style" },
      { id: "walks", label: "Artisan leashes & collars" },
      { id: "toys", label: "A special handmade-style toy" }
    ],
    "p-personal": [
      { id: "pet-personal", label: "Photo and name gifts for pet parents" },
      { id: "artisan", label: "A handmade piece with a story" },
      { id: "comfort", label: "A cozy, personal pet-home gift" }
    ]
  };

  var BUDGETS = [
    { id: "under50", label: "Under $50" },
    { id: "mid", label: "$50 – $150" },
    { id: "upper", label: "$150 – $350" },
    { id: "luxury", label: "$350+ Luxury & VIP Splurge" },
    { id: "any", label: "Show best match at any price" }
  ];

  function lifeOptions(who) {
    if (who === "grandparents") return GRAND_LIFE;
    if (who === "kids") return KIDS_LIFE;
    if (who === "pet") return PET_LIFE;
    return ADULT_LIFE;
  }
  function interestOptions(who, life) {
    var list;
    if (who === "grandparents") list = GRAND_INTERESTS.slice();
    else if (who === "kids") list = KIDS_INTERESTS.slice();
    else if (who === "pet") list = PET_INTERESTS.slice();
    else {
      list = ADULT_INTERESTS.slice();
      if (life === "age20s") list = orderIds(list, ["experiences", "tech", "personalized", "luxury", "cozy", "leather"]);
      else if (life === "age65") list = orderIds(list, ["cozy", "leather", "personalized", "luxury", "experiences", "tech"]);
      else if (life === "age50s") list = orderIds(list, ["luxury", "leather", "experiences", "cozy", "personalized", "tech"]);
      else list = orderIds(list, ["luxury", "experiences", "leather", "cozy", "personalized", "tech"]);
    }
    return list;
  }
  function focusOptions(interest) {
    return (FOCUS[interest] || [{ id: "general", label: "Show me the strongest matches" }]).slice();
  }
  function orderIds(list, ids) {
    var by = {};
    list.forEach(function (o) { by[o.id] = o; });
    var out = [];
    ids.forEach(function (id) { if (by[id]) out.push(by[id]); });
    list.forEach(function (o) { if (ids.indexOf(o.id) === -1) out.push(o); });
    return out;
  }
  function labelOf(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].label;
    return id;
  }
  function whoLabel(id) { return labelOf(WHO, id); }

  function loadCatalog() {
    if (catalog) return Promise.resolve(catalog);
    if (!loading) {
      loading = fetch(CATALOG_URL).then(function (r) {
        if (!r.ok) throw new Error("catalog " + r.status);
        return r.json();
      }).then(function (d) { catalog = d; return d; });
    }
    return loading;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function hrand(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 100000) / 100000;
  }
  function has(arr, key) { return (arr || []).indexOf(key) !== -1; }
  function shopVerb(brand) { return brand === "Viator" ? "See on " : "Shop at "; }

  function hardAllowed(p, answers) {
    var flags = p.flags || [];
    if (has(flags, "baby_only") && answers.who !== "kids") return false;
    if (has(flags, "pet_only") && answers.who !== "pet") return false;
    return true;
  }

  function scoreProduct(p, a) {
    var s = 0;
    if (has(p.who2, a.who)) s += 6;
    if (a.life && has(p.life, a.life)) s += 3;
    if (a.interest && has(p.interests, a.interest)) s += 7;
    if (a.focus && has(p.focuses, a.focus)) s += 6;
    if (a.budget && has(p.budgets, a.budget)) s += 4;
    if (a.budget === "luxury") {
      if (typeof p.sortPrice === "number" && p.sortPrice >= 350) s += 6;
      else if (p.nearLuxury) s += 2;
    }
    if (a.who === "haseverything" && has(p.interests, "luxury")) s += 2;
    if (a.who === "partner" && has(p.who2, "partner")) s += 1;
    return s;
  }

  function pickMatches(products, answers, seed, excludeIds) {
    seed = seed || 0;
    excludeIds = excludeIds || {};
    var hard = products.filter(function (p) { return hardAllowed(p, answers); });
    var combo = [answers.who, answers.life, answers.interest, answers.focus, answers.budget, seed].join("|");
    var want = 5;

    function rank(list) {
      return list.map(function (p) {
        return { p: p, k: -scoreProduct(p, answers) + hrand(p.id + "|" + combo) * 0.2, s: scoreProduct(p, answers) };
      }).sort(function (a, b) { return a.k - b.k; });
    }
    function fill(pool, maxPer, already) {
      var out = already ? already.slice() : [];
      var seen = {};
      var brandCount = {};
      out.forEach(function (p) { seen[p.id] = 1; brandCount[p.brand] = (brandCount[p.brand] || 0) + 1; });
      rank(pool).forEach(function (row) {
        var p = row.p;
        if (out.length >= want || seen[p.id] || excludeIds[p.id]) return;
        if ((brandCount[p.brand] || 0) >= maxPer) return;
        seen[p.id] = 1;
        brandCount[p.brand] = (brandCount[p.brand] || 0) + 1;
        out.push(p);
      });
      return out;
    }

    var budgetPool = hard.filter(function (p) { return has(p.budgets, answers.budget || "any"); });
    var interestPool = budgetPool.filter(function (p) { return !answers.interest || has(p.interests, answers.interest); });
    var focusPool = interestPool.filter(function (p) { return !answers.focus || has(p.focuses, answers.focus); });
    var luxuryHard = budgetPool.filter(function (p) {
      return answers.budget !== "luxury" || (typeof p.sortPrice === "number" && p.sortPrice >= 350);
    });
    var nearLux = budgetPool.filter(function (p) {
      return answers.budget === "luxury" && (p.nearLuxury || (typeof p.sortPrice === "number" && p.sortPrice >= 249));
    });

    var usedNear = false;
    var out = [];
    if (answers.budget === "luxury") {
      out = fill(luxuryHard.filter(function (p) { return !answers.interest || has(p.interests, answers.interest); }), 1, []);
      if (out.length < 4) out = fill(luxuryHard, 2, out);
      if (out.length < 3) {
        usedNear = true;
        out = fill(nearLux, 2, out);
      }
    }
    if (out.length < 4) out = fill(focusPool, 1, out);
    if (out.length < 4) out = fill(focusPool, 2, out);
    if (out.length < 4) out = fill(interestPool, 2, out);
    if (out.length < 4) out = fill(budgetPool, 2, out);
    if (out.length < 4) out = fill(hard, 2, out);
    if (out.length < 3) out = fill(hard, 3, out);
    if (out.length < 3) out = fill(hard, 5, out);

    var note = null;
    if (answers.budget === "luxury" && usedNear) {
      note = "Fewer than three items in this branch are listed at $350 or more, so we also included a clearly labeled standout just under that threshold.";
    }
    return { items: out.slice(0, want), note: note, usedNearLuxury: usedNear };
  }

  function whyFits(p, a) {
    var bits = [];
    if (a.who && has(p.who2, a.who)) bits.push("you're shopping for " + whoLabel(a.who));
    if (a.interest && has(p.interests, a.interest)) {
      var il = labelOf(interestOptions(a.who, a.life), a.interest);
      bits.push("they enjoy " + il.toLowerCase());
    }
    if (a.focus && has(p.focuses, a.focus)) {
      var fl = labelOf(focusOptions(a.interest), a.focus);
      bits.push("you wanted to focus on " + fl.toLowerCase());
    }
    var lead = bits.length
      ? "Why it fits: " + bits.join(", and ") + "."
      : "Why it fits: it's one of the strongest matches from our earning shops for the path you chose.";
    return (p.craftNote ? lead + " " + p.craftNote : lead);
  }

  function headline(a) {
    var parts = [];
    if (a.who) parts.push(whoLabel(a.who));
    if (a.life) parts.push(labelOf(lifeOptions(a.who), a.life));
    if (a.interest) parts.push(labelOf(interestOptions(a.who, a.life), a.interest));
    if (a.budget) parts.push(labelOf(BUDGETS, a.budget));
    return parts.length ? "Why these fit: " + parts.join(" · ") : "Your tailored matches";
  }

  function featuredSet(products, tab, seed, size, defaultIds) {
    size = size || 12;
    seed = seed || 0;
    var pool = products;
    if (tab && tab !== "all") {
      pool = products.filter(function (p) {
        if (tab === "experiences") return has(p.interests, "experiences") || p.brand === "Viator";
        if (tab === "pets") return has(p.who2, "pet") || has(p.flags, "pet_only");
        if (tab === "baby") return has(p.who2, "kids") || has(p.flags, "baby_only");
        if (tab === "heritage") return p.brand === "USA Heritage Craft" || has(p.interests, "leather");
        if (tab === "personalized") return has(p.interests, "personalized");
        if (tab === "cozytech") return has(p.interests, "cozy") || has(p.interests, "tech");
        if (tab === "luxury") return has(p.interests, "luxury") || p.nearLuxury || (typeof p.sortPrice === "number" && p.sortPrice >= 300);
        return true;
      });
    }
    if (!pool.length) pool = products;
    var out = [];
    var seen = {};
    var brandCount = {};
    function add(p, maxPer) {
      if (!p || out.length >= size || seen[p.id]) return;
      if ((brandCount[p.brand] || 0) >= maxPer) return;
      seen[p.id] = 1;
      brandCount[p.brand] = (brandCount[p.brand] || 0) + 1;
      out.push(p);
    }
    if ((!tab || tab === "all") && seed === 0 && defaultIds && defaultIds.length) {
      var byId = {};
      products.forEach(function (p) { byId[p.id] = p; });
      defaultIds.forEach(function (id) { add(byId[id], 2); });
      if (out.length >= size) return out.slice(0, size);
    }
    var shops = [];
    pool.forEach(function (p) { if (shops.indexOf(p.brand) === -1) shops.push(p.brand); });
    shops.sort(function (a, b) { return hrand(a + "|" + seed) - hrand(b + "|" + seed); });
    shops.forEach(function (brand) {
      var cands = pool.filter(function (p) { return p.brand === brand; })
        .sort(function (a, b) { return hrand(a.id + "|" + seed) - hrand(b.id + "|" + seed); });
      if (cands[0]) add(cands[0], 1);
    });
    pool.slice().sort(function (a, b) { return hrand(a.id + "|fill|" + seed) - hrand(b.id + "|fill|" + seed); })
      .forEach(function (p) { add(p, 2); });
    if (out.length < size) {
      products.slice().sort(function (a, b) { return hrand(a.id + "|fb|" + seed) - hrand(b.id + "|fb|" + seed); })
        .forEach(function (p) { add(p, 2); });
    }
    return out.slice(0, size);
  }

  // "Save to Gift List" button (handled by scripts/giftlist.js): data-price = fixed price, data-from = starting price, both empty = check state
  function saveBtn(p) {
    var n = typeof p.sortPrice === "number" ? p.sortPrice : "";
    return '<button type="button" class="btn btn-ghost add-to-list" data-pid="' + esc(p.id) + '" data-name="' + esc(p.name) + '" data-brand="' + esc(p.brand) + '"' +
      ' data-price="' + (p.priceKind === "fixed" ? n : "") + '" data-from="' + (p.priceKind === "from" ? n : "") + '" data-href="' + esc(p.buy) + '">♥ Save to Gift List</button>';
  }

  function cardHtml(p, why) {
    var alt = p.imageIsMood ? "Mood image — not the actual product: " + p.name : p.name;
    var mood = p.imageIsMood ? '<span class="mood-badge">Mood image</span>' : "";
    var deal = p.deal ? '<p class="wild-deal-badge">' + esc(p.deal) + "</p>" : "";
    var shopNote = p.shopNote ? '<p class="seller-note seller-note-sm"><span class="seller-note-ico" aria-hidden="true">i</span> ' + esc(p.shopNote) + "</p>" : "";
    var priceClass = p.priceKind === "see" || p.priceKind === "live" ? "price price-see" : "price";
    var near = p.nearLuxury ? '<span class="sgm-near">Standout under $350</span>' : "";
    var img = p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(alt) + '" width="600" height="600" loading="lazy" decoding="async">' + mood : "";
    return (
      '<article class="pick pick-compact sgm-card">' +
        '<a class="pick-art has-img" href="' + esc(p.page) + '" tabindex="-1" aria-label="Details: ' + esc(p.name) + '">' + img + "</a>" +
        '<div class="pick-body">' +
          '<p class="pick-brand">' + esc(p.brand) + "</p>" + deal +
          '<h3 class="pick-name"><a href="' + esc(p.page) + '">' + esc(p.name) + "</a></h3>" +
          '<p class="pick-price"><span class="' + priceClass + '">' + esc(p.priceLabel) + "</span>" + near + "</p>" +
          shopNote +
          (why ? '<p class="sgm-why">' + esc(why) + "</p>" : "") +
          '<div class="pick-actions">' +
            '<a class="btn btn-red" href="' + esc(p.page) + '">Read our note <span aria-hidden="true">→</span></a>' +
            '<a class="btn btn-outline" href="' + esc(p.buy) + '" rel="sponsored nofollow noopener" target="_blank">' +
              shopVerb(p.brand) + esc(p.brand) + ' <span aria-hidden="true">↗</span></a>' +
            saveBtn(p) +
          "</div></div></article>"
    );
  }

  function featuredCardHtml(p) {
    var alt = p.imageIsMood ? "Mood image — not the actual product: " + p.name : p.name;
    var mood = p.imageIsMood ? '<span class="mood-badge">Mood image</span>' : "";
    var deal = p.deal ? '<p class="wild-deal-badge">' + esc(p.deal) + "</p>" : "";
    var priceClass = p.priceKind === "see" || p.priceKind === "live" ? "price price-see" : "price";
    var img = p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(alt) + '" width="600" height="600" loading="lazy" decoding="async">' + mood : "";
    return (
      '<article class="pick pick-compact">' +
        '<a class="pick-art has-img" href="' + esc(p.page) + '" tabindex="-1" aria-label="Details: ' + esc(p.name) + '">' + img + "</a>" +
        '<div class="pick-body">' +
          '<p class="pick-brand">' + esc(p.brand) + "</p>" + deal +
          '<h3 class="pick-name"><a href="' + esc(p.page) + '">' + esc(p.name) + "</a></h3>" +
          '<p class="pick-price"><span class="' + priceClass + '">' + esc(p.priceLabel) + "</span></p>" +
          '<div class="pick-actions">' +
            '<a class="btn btn-red" href="' + esc(p.page) + '">See gift details <span aria-hidden="true">→</span></a>' +
            '<a class="btn btn-outline" href="' + esc(p.buy) + '" rel="sponsored nofollow noopener" target="_blank">' +
              shopVerb(p.brand) + esc(p.brand) + ' <span aria-hidden="true">↗</span></a>' +
            saveBtn(p) +
          "</div></div></article>"
    );
  }

  function optionCards(name, options) {
    return '<div class="sgm-cards">' + options.map(function (o) {
      return '<label class="sgm-card-opt"><input type="radio" name="' + esc(name) + '" value="' + esc(o.id) + '"><span>' + esc(o.label) + "</span></label>";
    }).join("") + "</div>";
  }

  function initStoryMatch() {
    var root = document.querySelector("[data-story-match]");
    if (!root) return;

    var answers = { who: "", life: "", interest: "", focus: "", budget: "" };
    var step = 1;
    var seed = 0;
    var lastIds = {};
    var lastResult = null;

    var stage = root.querySelector("[data-sgm-stage]");
    var results = root.querySelector("[data-sgm-results]");
    var grid = root.querySelector("[data-sgm-grid]");
    var note = root.querySelector("[data-sgm-note]");
    var headlineEl = root.querySelector("[data-sgm-headline]");
    var errEl = root.querySelector("[data-sgm-error]");
    var actions = root.querySelector("[data-sgm-result-actions]");
    var progressLabel = root.querySelector("[data-sgm-progress-label]");
    var progressBar = root.querySelector("[data-sgm-progress-bar]");
    var crumbs = root.querySelector("[data-sgm-crumbs]");

    function spotlightRequested() {
      try { return new URL(location.href).searchParams.get("spotlight") === "luxury"; } catch (e) { return false; }
    }

    function renderProgress() {
      if (progressLabel) progressLabel.textContent = results && !results.hidden ? "Your matches" : ("Step " + step + " of 5");
      if (progressBar) progressBar.style.width = ((results && !results.hidden ? 5 : step) * 20) + "%";
      if (!crumbs) return;
      var chips = [];
      function chip(key, label, toStep) {
        if (!answers[key]) return;
        chips.push('<button type="button" class="sgm-crumb" data-jump="' + toStep + '">' + esc(label) + "</button>");
      }
      chip("who", whoLabel(answers.who), 1);
      if (answers.life) chip("life", labelOf(lifeOptions(answers.who), answers.life), 2);
      if (answers.interest) chip("interest", labelOf(interestOptions(answers.who, answers.life), answers.interest), 3);
      if (answers.focus) chip("focus", labelOf(focusOptions(answers.interest), answers.focus), 4);
      if (answers.budget) chip("budget", labelOf(BUDGETS, answers.budget), 5);
      crumbs.innerHTML = chips.join("");
      crumbs.querySelectorAll("[data-jump]").forEach(function (btn) {
        btn.addEventListener("click", function () { goTo(parseInt(btn.getAttribute("data-jump"), 10)); });
      });
    }

    function stageHtml() {
      var title, help, field, opts;
      if (step === 1) {
        title = "Who are you shopping for?";
        help = "One tap to start — we'll tailor the next questions to them.";
        field = "who"; opts = WHO;
      } else if (step === 2) {
        title = "What's their age or life stage?";
        help = "This helps us stay relevant — no baby gear for Grandma, no guesswork.";
        field = "life"; opts = lifeOptions(answers.who);
      } else if (step === 3) {
        title = "What do they genuinely enjoy?";
        help = "Only options that fit this person — and that we actually carry.";
        field = "interest"; opts = interestOptions(answers.who, answers.life);
      } else if (step === 4) {
        title = "Want to narrow it a little further?";
        help = "One quick focus, grounded in real gifts from our earning shops.";
        field = "focus"; opts = focusOptions(answers.interest);
      } else {
        title = "What's your comfortable budget?";
        help = "Including a clear Luxury & VIP tier for a true statement gift.";
        field = "budget"; opts = BUDGETS;
      }
      return (
        '<fieldset class="sgm-step">' +
          '<legend><span class="sgm-num" aria-hidden="true">' + step + "</span> " + esc(title) + "</legend>" +
          (help ? '<p class="sgm-lead">' + esc(help) + "</p>" : "") +
          optionCards(field, opts) +
        "</fieldset>" +
        '<div class="sgm-nav">' +
          (step > 1 ? '<button type="button" class="btn btn-ghost" data-sgm-back="">Back</button>' : "") +
        "</div>"
      );
    }

    function paintStage() {
      if (results) results.hidden = true;
      if (actions) actions.hidden = true;
      if (stage) {
        stage.hidden = false;
        stage.innerHTML = stageHtml();
        var pre = step === 1 ? answers.who : step === 2 ? answers.life : step === 3 ? answers.interest : step === 4 ? answers.focus : answers.budget;
        if (pre) {
          var el = stage.querySelector('input[value="' + pre + '"]');
          if (el) el.checked = true;
        } else if (step === 3 && spotlightRequested()) {
          var lux = stage.querySelector('input[value="luxury"]');
          if (lux) lux.checked = true;
        }
        stage.querySelectorAll("input[type=radio]").forEach(function (inp) {
          inp.addEventListener("change", function () {
            if (step === 1) { answers.who = inp.value; answers.life = answers.interest = answers.focus = answers.budget = ""; }
            else if (step === 2) { answers.life = inp.value; answers.interest = answers.focus = answers.budget = ""; }
            else if (step === 3) { answers.interest = inp.value; answers.focus = answers.budget = ""; }
            else if (step === 4) { answers.focus = inp.value; answers.budget = ""; }
            else { answers.budget = inp.value; }
            if (step < 5) { step += 1; render(); }
            else { run(true, false); }
          });
        });
        var back = stage.querySelector("[data-sgm-back]");
        if (back) back.addEventListener("click", function () { goTo(step - 1); });
      }
      renderProgress();
    }

    function goTo(n) {
      step = Math.max(1, Math.min(5, n));
      if (step <= 1) answers.life = answers.interest = answers.focus = answers.budget = "";
      else if (step <= 2) answers.interest = answers.focus = answers.budget = "";
      else if (step <= 3) answers.focus = answers.budget = "";
      else if (step <= 4) answers.budget = "";
      if (results) results.hidden = true;
      paintStage();
      root.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function render() { paintStage(); }

    function run(scroll, reshuffle) {
      if (!answers.who || !answers.life || !answers.interest || !answers.focus || !answers.budget) return;
      if (!reshuffle) seed = 0;
      loadCatalog().then(function (data) {
        var res = pickMatches(data.products, answers, seed, reshuffle ? lastIds : {});
        lastResult = res;
        lastIds = {};
        res.items.forEach(function (p) { lastIds[p.id] = 1; });
        if (grid) grid.innerHTML = res.items.map(function (p) { return cardHtml(p, whyFits(p, answers)); }).join("");
        if (headlineEl) headlineEl.textContent = headline(answers);
        if (note) note.textContent = res.note || "Matches from our verified earning shops. Prices and stock are confirmed at checkout on the brand's site.";
        if (results) results.hidden = false;
        if (actions) actions.hidden = false;
        if (stage) stage.hidden = true;
        if (errEl) errEl.hidden = true;
        renderProgress();
        if (scroll && results) results.scrollIntoView({ behavior: "smooth", block: "start" });
      }).catch(function () { if (errEl) errEl.hidden = false; });
    }

    var shuffleBtn = root.querySelector("[data-sgm-shuffle]");
    if (shuffleBtn) shuffleBtn.addEventListener("click", function () { seed += 1; run(false, true); });
    var resetBtn = root.querySelector("[data-sgm-reset]");
    if (resetBtn) resetBtn.addEventListener("click", function () {
      answers = { who: "", life: "", interest: "", focus: "", budget: "" };
      seed = 0; lastIds = {}; lastResult = null;
      if (grid) grid.innerHTML = "";
      step = 1;
      goTo(1);
    });
    var copyBtn = root.querySelector("[data-sgm-copy]");
    if (copyBtn) copyBtn.addEventListener("click", function () {
      if (!grid) return;
      var names = grid.querySelectorAll(".sgm-card .pick-name a");
      var brands = grid.querySelectorAll(".sgm-card .pick-brand");
      var lines = ["My Xmasgift.shop Gift Match picks:"];
      names.forEach(function (a, i) {
        var brand = brands[i] ? brands[i].textContent : "";
        lines.push((i + 1) + ". " + a.textContent + " (" + brand + ") — https://www.xmasgift.shop" + a.getAttribute("href"));
      });
      lines.push("");
      lines.push("Try the 30-second Gift Match: https://www.xmasgift.shop/gift-finder/#story-match");
      var text = lines.join("\n");
      function ok() { copyBtn.textContent = "Copied!"; setTimeout(function () { copyBtn.textContent = "Copy picks to share"; }, 1800); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok).catch(function () {});
      else {
        var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); ok(); } catch (e) {}
        document.body.removeChild(ta);
      }
    });

    render();
    return { goTo: goTo, run: run, answers: function () { return answers; } };
  }

  function shouldAutoOpenStory() {
    try {
      var u = new URL(location.href);
      if (u.searchParams.get("mode") === "story") return true;
      if (u.searchParams.get("spotlight") === "luxury") return true;
      if ((u.hash || "") === "#story-match") return true;
    } catch (e) {}
    return false;
  }
  function openStoryPanel() {
    var panel = document.getElementById("story-match");
    if (!panel) return;
    panel.classList.add("is-open");
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function initFeatured() {
    var root = document.querySelector("[data-featured-picks]");
    if (!root) return;
    var grid = root.querySelector("[data-featured-grid]");
    var tabs = root.querySelectorAll("[data-featured-tab]");
    var shuffleBtn = root.querySelector("[data-featured-shuffle]");
    var tab = "all";
    var seed = 0;
    function paint(items) { if (grid) grid.innerHTML = items.map(featuredCardHtml).join(""); }
    function run() {
      loadCatalog().then(function (data) {
        paint(featuredSet(data.products, tab, seed, 12, data.featuredDefault));
      }).catch(function () {});
    }
    tabs.forEach(function (btn) {
      btn.addEventListener("click", function () {
        tab = btn.getAttribute("data-featured-tab") || "all";
        seed = (tab === "all") ? 0 : 1;
        tabs.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
        run();
      });
    });
    if (shuffleBtn) shuffleBtn.addEventListener("click", function () { seed += 1; run(); });
  }

  var api = {
    loadCatalog: loadCatalog,
    pickMatches: pickMatches,
    hardAllowed: hardAllowed,
    featuredSet: featuredSet,
    whyFits: whyFits,
    WHO: WHO,
    BUDGETS: BUDGETS,
    lifeOptions: lifeOptions,
    interestOptions: interestOptions,
    focusOptions: focusOptions,
    initStoryMatch: initStoryMatch,
    initFeatured: initFeatured
  };
  root.StoryGiftMatch = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }
  function boot() {
    initStoryMatch();
    initFeatured();
    if (shouldAutoOpenStory()) openStoryPanel();
    window.addEventListener("hashchange", function () { if (shouldAutoOpenStory()) openStoryPanel(); });
  }
})(typeof window !== "undefined" ? window : (typeof global !== "undefined" ? global : this));
