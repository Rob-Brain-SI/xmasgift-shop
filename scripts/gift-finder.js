/* Gift Finder: filters /catalog.json in the browser. No cookies, no tracking. */
(function () {
  var form = document.querySelector('[data-gf-form]');
  var cfgEl = document.getElementById('gf-config');
  if (!form || !cfgEl) return;
  var cfg = JSON.parse(cfgEl.textContent);
  var results = document.querySelector('[data-gf-results]');
  var grid = document.querySelector('[data-gf-grid]');
  var title = document.querySelector('[data-gf-title]');
  var note = document.querySelector('[data-gf-note]');
  var errEl = document.querySelector('[data-gf-error]');
  var shuffleBtn = document.querySelector('[data-gf-shuffle]');
  var catalog = null, loading = null, seed = 0;

  function load() {
    if (catalog) return Promise.resolve(catalog);
    if (!loading) loading = fetch('/catalog.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { catalog = d; return d; });
    return loading;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function path(u) { try { return new URL(u, location.origin).pathname; } catch (e) { return '/'; } }
  function usd(n) { return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function poss(n) { return /s$/i.test(n.trim()) ? n + "'" : n + "'s"; }
  function fmtDate(iso) { return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); }
  function icon(name) { var t = document.querySelector('template[data-gf-icon="' + name + '"]') || document.querySelector('template[data-gf-icon="gift"]'); return t ? t.innerHTML : ''; }
  function price(p) { return typeof p.priceUSD === 'number' ? p.priceUSD : (typeof p.priceFromUSD === 'number' ? p.priceFromUSD : null); }
  function hit(list, set) { return (list || []).some(function (x) { return set.indexOf(x) !== -1; }); }
  function by(key, arr) { for (var i = 0; i < arr.length; i++) if (arr[i].key === key) return arr[i]; return null; }
  // Stable pseudo-random from a string (FNV-1a), so the same selection shows the same list
  function hrand(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; }

  function state() {
    var fd = new FormData(form);
    return { r: fd.get('r') || 'any', b: fd.get('b') || 'any', i: fd.getAll('i') };
  }
  function setState(s) {
    form.querySelectorAll('input').forEach(function (el) {
      if (el.name === 'r') el.checked = el.value === s.r;
      if (el.name === 'b') el.checked = el.value === s.b;
      if (el.name === 'i') el.checked = s.i.indexOf(el.value) !== -1;
    });
  }

  function pick(s) {
    var rec = by(s.r, cfg.recipients), bud = by(s.b, cfg.budgets);
    var ints = s.i.map(function (k) { return by(k, cfg.interests); }).filter(Boolean);
    var iGuides = [], iCats = [];
    ints.forEach(function (it) { iGuides = iGuides.concat(it.guides); iCats = iCats.concat(it.cats); });
    var wantPre = s.i.indexOf('preloved') !== -1;
    // Recipient matches: use the recipients field from products.json first, otherwise (older catalog.json) guide membership
    function rOK(p) { return !rec || (p.recipients && p.recipients.length ? p.recipients.indexOf(rec.key) !== -1 : hit(p.guides, rec.guides)); }
    function iOK(p) { return !ints.length || hit(p.guides, iGuides) || hit(p.categories, iCats) || (wantPre && p.preLoved); }
    function bOK(p) {
      if (!bud || (bud.max == null && bud.min == null)) return true;
      var v = price(p); if (v == null) return false;
      return bud.max != null ? v <= bud.max : v >= bud.min;
    }
    // Order: stably shuffled per selection (no longer "oldest products first"),
    // Products from the matching recipient guide and interest matches are slightly preferred; items without a price go last.
    var combo = s.r + '|' + s.b + '|' + s.i.join(',') + '|' + seed;
    function order(list) {
      return list.map(function (p) {
        var k = hrand(p.id + '|' + combo);
        if (rec && hit(p.guides, rec.guides)) k -= 0.35;
        if (ints.length && (hit(p.guides, iGuides) || hit(p.categories, iCats))) k -= 0.2;
        if (price(p) == null) k += 2;
        if (p.earning) k -= 3; // partner products with our affiliate link first
        return { p: p, k: k };
      }).sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.p; });
    }
    var all = catalog.products, out = [], seen = {}, brandCount = {}, tier = 0;
    // Stages: 0 = recipient + interests + budget, 1 = recipient + budget (interests relaxed),
    // 2 = interests + budget, 3 = budget only. Stages 2/3 only if true recipient matches are not enough.
    var tiers = [
      function (p) { return rOK(p) && iOK(p) && bOK(p); },
      function (p) { return rec && ints.length && rOK(p) && bOK(p); },
      function (p) { return (rec || ints.length) && iOK(p) && bOK(p); },
      function (p) { return bOK(p); }
    ];
    for (var t = 0; t < tiers.length && out.length < 12; t++) {
      if (t >= 2 && out.length >= 6) break;
      var list = order(all.filter(function (p) { return !seen[p.id] && tiers[t](p); }));
      // hard cap: max 2 products per brand
      list.forEach(function (p) {
        if (out.length >= 12 || seen[p.id] || (brandCount[p.brand] || 0) >= 2) return;
        seen[p.id] = 1; brandCount[p.brand] = (brandCount[p.brand] || 0) + 1; out.push(p); if (t > 0) tier = Math.max(tier, t);
      });
    }
    var recHits = rec ? out.filter(rOK).length : out.length;
    return { items: out, tier: tier, relaxed: tier > 0, recHits: recHits, rec: rec, bud: bud, ints: ints };
  }

  // Short seller line: sellerShortNote, otherwise the first sentence of sellerNote (retailer/marketplace)
  function cardNote(p) { if (p.sellerShortNote) return p.sellerShortNote; var s = String(p.sellerNote || ''); var i = s.indexOf('. '); return i > 0 ? s.slice(0, i + 1) : s; }
  function card(p) {
    var v = price(p);
    var txt = typeof p.priceUSD === 'number' ? usd(p.priceUSD) : (typeof p.priceFromUSD === 'number' ? 'From ' + usd(p.priceFromUSD) : 'Check price at ' + String(p.brand || 'the shop').replace(/\s*\(.*?\)/g, ''));
    var detail = path(p.url), buy = path(p.buyUrl);
    var art = p.image
      ? '<img src="' + esc(path(p.image)) + '" alt="' + esc(p.imageIsMood ? 'Mood image, not the actual product: ' + p.name : p.name) + '" loading="lazy" decoding="async" />' + (p.imageIsMood ? '<span class="mood-badge">Mood image</span>' : '')
      : '<span class="gift-ribbon" aria-hidden="true"></span><span class="gift-tag"><span class="gift-bow" aria-hidden="true">🎀</span><span class="gift-emoji" aria-hidden="true">' + esc(p.emoji || '🎁') + '</span><span class="gift-brand">' + esc(p.brand) + '</span></span>';
    return '<article class="pick pick-compact"' + (p.instantDelivery ? ' data-instant="1"' : '') + '>' +
      '<a class="pick-art art-' + esc(p.art || 'stocking') + (p.image ? ' has-img' : ' gift-wrap') + '" href="' + esc(detail) + '" aria-label="Details: ' + esc(p.name) + '" tabindex="-1">' +
      (p.instantDelivery ? '<span class="instant-badge" title="Delivered digitally, by email or printable">' + icon('bolt') + ' Instant delivery</span>' : '') + art + '</a>' +
      '<div class="pick-body"><p class="pick-brand">' + esc(p.brand) + (p.preLoved ? '<span class="tag tag-green">Pre-loved</span>' : '') + '</p>' +
      (p.brand === 'Wild One' ? '<p class="wild-deal-badge">15% off at Wild One with our link</p>' : '') +
      '<h3 class="pick-name"><a href="' + esc(detail) + '">' + esc(p.name) + '</a></h3>' +
      '<p class="pick-price"><span class="' + (v == null ? 'price price-see' : 'price') + '">' + esc(txt) + '</span>' +
      (v != null && p.priceCheckedAt ? '<span class="price-note">on ' + esc(poss(p.brand)) + ' site, ' + esc(fmtDate(p.priceCheckedAt)) + '</span>' : '') + '</p>' +
      (p.sellerType && p.sellerType !== 'maker' && p.sellerNote ? '<p class="seller-note seller-note-sm"><span class="seller-note-ico" aria-hidden="true">i</span> ' + esc(cardNote(p)) + '</p>' : '') +
      (p.whyGift ? '<p class="gf-why">' + esc(p.whyGift) + '</p>' : '') +
      '<div class="pick-actions"><a class="btn btn-red" href="' + esc(detail) + '">See gift details <span aria-hidden="true">→</span></a>' +
      '<a class="btn btn-outline" href="' + esc(buy) + '" rel="sponsored nofollow noopener" target="_blank">Buy at ' + esc(p.brand) + ' <span aria-hidden="true">↗</span></a>' +
      '<button type="button" class="btn btn-ghost add-to-list" data-pid="' + esc(p.id) + '" data-name="' + esc(p.name) + '" data-brand="' + esc(p.brand) + '"' +
      ' data-price="' + (typeof p.priceUSD === 'number' ? p.priceUSD : '') + '" data-from="' + (typeof p.priceFromUSD === 'number' ? p.priceFromUSD : '') + '" data-href="' + esc(buy) + '">♥ Add to my gift list</button>' +
      '</div></div></article>';
  }

  function run(scroll) {
    var s = state();
    var q = new URLSearchParams();
    if (s.r !== 'any') q.set('r', s.r); if (s.b !== 'any') q.set('b', s.b); if (s.i.length) q.set('i', s.i.join(','));
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
    load().then(function () {
      var res = pick(s);
      var who = res.rec ? 'for ' + res.rec.label : 'for anyone on your list';
      title.textContent = res.items.length + ' gift ideas ' + who + (res.bud && res.bud.key !== 'any' ? ' · ' + res.bud.label : '');
      var inBud = res.bud && res.bud.key !== 'any' ? ' within your budget' : '';
      note.textContent = res.tier === 1
        ? 'Not every idea matches all the interests you picked, so we added more gifts for ' + res.rec.label + inBud + '.'
        : res.tier > 1
          ? "We didn't find enough perfect matches, so we added the closest ideas" + inBud + '.'
          : 'Prices were checked on the seller\u2019s own site on the date shown. You order directly from the brand or shop.';
      grid.innerHTML = res.items.map(card).join('');
      results.hidden = false; errEl.hidden = true; shuffleBtn.hidden = false;
      if (scroll) results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }).catch(function () { errEl.hidden = false; });
  }

  document.querySelector('[data-gf-go]').addEventListener('click', function () { seed = 0; run(true); });
  shuffleBtn.addEventListener('click', function () { seed++; run(false); });
  document.querySelector('[data-gf-reset]').addEventListener('click', function () {
    setState({ r: 'any', b: 'any', i: [] }); results.hidden = true; shuffleBtn.hidden = true; seed = 0;
    history.replaceState(null, '', location.pathname); form.scrollIntoView({ behavior: 'smooth' });
  });
  form.addEventListener('change', function () { if (!results.hidden) { seed = 0; run(false); } });

  var u = new URLSearchParams(location.search);
  if (u.has('r') || u.has('b') || u.has('i')) {
    setState({ r: u.get('r') || 'any', b: u.get('b') || 'any', i: (u.get('i') || '').split(',').filter(Boolean) });
    run(false);
  }
})();
