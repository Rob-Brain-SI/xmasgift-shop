/* Xmasgift.shop search engine (client-side). Shared by the header box and /search/.
   Index: /data/search-slim.json (built from catalog data). 2026-11-28 */
(function (root) {
  'use strict';
  var STOP = { a:1, an:1, the:1, for:1, and:1, of:1, to:1, in:1, on:1, with:1, my:1, me:1, who:1, that:1, is:1, it:1, gift:1, gifts:1, idea:1, ideas:1, present:1, presents:1, best:1, good:1, great:1, some:1, any:1, something:1, find:1, i:1, want:1, need:1, looking:1 };
  // query-side synonym groups: a token also matches these (lower weight). Only terms that really are the same thing.
  var SYN = {
    kids:['kid','child','children','toddler','boy','girl','niece','nephew','grandkid','grandchild','baby'], kid:['kids','child','children'], child:['kids','children'], children:['kids','child'],
    dad:['father','papa','him','grandpa','husband'], father:['dad'], mom:['mother','mum','mama','her','grandma'], mother:['mom'], mum:['mom'],
    wife:['her','mom'], husband:['him','dad'], girlfriend:['her'], boyfriend:['him'], grandma:['grandparents','mom'], grandpa:['grandparents','dad'], grandparent:['grandparents'],
    dog:['dogs','puppy','pup','pet','pets'], dogs:['dog','pet','pets'], puppy:['dog','pet'], cat:['cats','kitten','pet','pets'], cats:['cat','pets'], kitten:['cat'],
    camping:['camp','campfire','tent','outdoor','outdoors','hiking','trail'], camp:['camping','outdoor'], hiking:['hike','trail','outdoor','outdoors'], hike:['hiking','trail'],
    watch:['watches','timepiece','wristwatch'], watches:['watch','timepiece'],
    coffee:['espresso','brew','brewing','grinder','latte','barista'], espresso:['coffee'], tea:['teapot','brew'],
    ornament:['ornaments','decoration','keepsake'], ornaments:['ornament'],
    candle:['candles','scented','scent','fragrance','diffuser'], candles:['candle'], cozy:['cosy','warm','blanket','throw'], cosy:['cozy'],
    cook:['cooking','chef','kitchen','cookware'], cooking:['cook','chef','kitchen','cookware'], kitchen:['cooking','cookware'],
    jewelry:['jewellery','necklace','earrings','bracelet','ring'], jewellery:['jewelry'], necklace:['jewelry','pendant'],
    tech:['gadget','gadgets','electronics'], gadget:['tech','gadgets'], book:['books','reading','read'], books:['book','reading'],
    photo:['photos','picture','pictures'], photos:['photo','picture'], personalized:['personalised','custom','monogram','name'], personalised:['personalized'], custom:['personalized','personalised'],
    cheap:['budget','affordable','under'], budget:['affordable','cheap'], luxury:['premium','splurge'], travel:['trip','trips','luggage','passport'],
    music:['audio','speaker','headphones','songs'], game:['games','gaming','puzzle'], games:['game','gaming','puzzle'], puzzle:['puzzles','jigsaw'],
    teacher:['teachers','classroom'], coworker:['coworkers','colleague','office'], baby:['newborn','infant','nursery','toddler'], giftcard:['egift','voucher','digital','instant','subscription','membership'],
    sock:['socks'], socks:['sock'], wallet:['wallets','cardholder'], bag:['bags','tote','backpack','briefcase'], bags:['bag','tote'], sweater:['sweaters','jumper'], pajamas:['pajama','pyjamas','pjs'],
    wine:['vino','sommelier'], chocolate:['cocoa','sweets'], snack:['snacks','food','treat','treats'], food:['snack','gourmet','treats']
  };
  var CATSYN = { 'gift card':'giftcard', 'gift cards':'giftcard', 'e-gift card':'giftcard', 'egift card':'giftcard', 'e gift card':'giftcard', 'egift cards':'giftcard', 'giftcards':'giftcard', 'gift certificate':'giftcard', 'gift voucher':'giftcard' };
  var FW = { n: 10, b: 9, c: 5, r: 5, tg: 4, s: 3, w: 2.5, x: 1.5 };

  function fold(s) {
    s = String(s == null ? '' : s).toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    return s.replace(/&/g, ' and ').replace(/['’`]/g, '');
  }
  function phrases(s) {
    s = fold(s).replace(/[^a-z0-9$%+ -]+/g, ' ');
    Object.keys(CATSYN).forEach(function (k) { s = s.replace(new RegExp('\\b' + k.replace(/[- ]/g, '[- ]?') + '\\b', 'g'), ' ' + CATSYN[k] + ' '); });
    return s;
  }
  function stem(w) {
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (w.length > 4 && /(ches|shes|sses|xes|zes)$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /[^s]s$/.test(w)) return w.slice(0, -1);
    if (w.length > 5 && /ing$/.test(w)) { var b = w.slice(0, -3); if (/([^aeiou])\1$/.test(b)) b = b.slice(0, -1); return b; }
    return w;
  }
  function words(s) {
    return phrases(s).split(/[^a-z0-9$%+]+/).filter(Boolean).map(stem);
  }
  function lev(a, b, max) { // Damerau-Levenshtein (restricted), early exit
    var la = a.length, lb = b.length; if (Math.abs(la - lb) > max) return max + 1;
    var prev2 = null, prev = [], cur, i, j;
    for (j = 0; j <= lb; j++) prev[j] = j;
    for (i = 1; i <= la; i++) {
      cur = [i]; var rowMin = i;
      for (j = 1; j <= lb; j++) {
        var cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        var v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v; if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      prev2 = prev; prev = cur;
    }
    return prev[lb];
  }

  function Engine(data) {
    this.items = data.items; this.categories = data.categories || []; this.nGifts = data.n_gifts || 0;
    this.post = {}; // term -> [[docIdx, fieldKey], ...]
    this.vocab = [];
    var self = this;
    this.items.forEach(function (it, di) {
      var seen = {};
      function add(field, text) {
        words(text).forEach(function (t) { var k = t + '|' + field; if (seen[k]) return; seen[k] = 1; (self.post[t] || (self.post[t] = [])).push([di, field]); });
      }
      add('n', it.n); if (it.b) add('b', it.b);
      add('c', (it.c || []).join(' ')); add('r', (it.r || []).join(' ')); add('tg', (it.tg || []).join(' '));
      if (it.t === 'gift') add('s', (it.id || '').replace(/-/g, ' '));
      if (it.w) add('w', it.w); if (it.x) add('x', it.x); if (it.m && it.t !== 'gift') add('x', it.m);
      var f = fold(it.n); it._f = f;
    });
    this.vocab = Object.keys(this.post);
  }
  Engine.prototype.expand = function (tok) {
    var out = {}; out[tok] = 1.0;
    var s = SYN[tok] || SYN[tok + 's'] || null;
    if (s) s.forEach(function (x) { var t = stem(x); if (!out[t]) out[t] = 0.7; });
    return out;
  };
  Engine.prototype.termMatches = function (tok, w) { // -> [{term, weight}]
    var res = [], V = this.vocab, i;
    if (this.post[tok]) res.push([tok, 1]);
    if (w < 1) return res.map(function (r) { return { term: r[0], weight: r[1] * w }; });
    if (tok.length >= 2) for (i = 0; i < V.length; i++) { var t = V[i]; if (t !== tok && t.length > tok.length && t.indexOf(tok) === 0) res.push([t, tok.length >= 3 ? 0.8 : 0.5]); }
    var max = tok.length >= 8 ? 2 : (tok.length >= 4 ? 1 : 0);
    if (max && !this.post[tok]) for (i = 0; i < V.length; i++) { var u = V[i]; if (Math.abs(u.length - tok.length) <= max && lev(tok, u, max) <= max) res.push([u, max === 2 ? 0.5 : 0.55, 'fuzzy']); }
    return res.map(function (r) { return { term: r[0], weight: r[1] * w, fuzzy: r[2] === 'fuzzy' }; });
  };
  function parseBudget(q) {
    var out = { under: null, over: null }, m;
    m = q.match(/\b(?:under|below|less than|up to|upto|max|cheaper than)\s*\$?\s*(\d{1,4})\b/i) || q.match(/<\s*\$?\s*(\d{1,4})\b/);
    if (m) out.under = +m[1];
    m = q.match(/\b(?:over|above|more than|at least|min)\s*\$?\s*(\d{1,4})\b/i) || q.match(/>\s*\$?\s*(\d{1,4})\b/);
    if (m) out.over = +m[1];
    var rest = q.replace(/\b(?:under|below|less than|up to|upto|max|cheaper than|over|above|more than|at least|min)\s*\$?\s*\d{1,4}\b/ig, ' ').replace(/[<>]\s*\$?\s*\d{1,4}\b/g, ' ');
    out.rest = rest; return out;
  }
  Engine.prototype.search = function (q, opt) {
    opt = opt || {};
    var B = parseBudget(String(q || '')), raw = B.rest;
    var toks = words(raw).filter(function (t) { return !STOP[t]; });
    if (!toks.length) toks = words(raw).filter(function (t) { return t === 'gift' || t === 'giftcard'; });
    var res = { q: q, tokens: toks, budget: B, results: [], partial: false, fuzzy: [] };
    if (!toks.length && B.under == null && B.over == null) return res;
    var self = this, perTok = [];
    toks.forEach(function (tok) {
      var map = {}; // doc -> best score
      var ex = self.expand(tok);
      Object.keys(ex).forEach(function (t) {
        self.termMatches(t, ex[t]).forEach(function (m) {
          if (m.fuzzy && res.fuzzy.indexOf(m.term) < 0 && res.fuzzy.length < 4) res.fuzzy.push(m.term);
          (self.post[m.term] || []).forEach(function (p) {
            var sc = FW[p[1]] * m.weight, e = map[p[0]]; if (m.weight >= 1 && !m.fuzzy) (map.__x || (map.__x = {}))[p[0]] = 1;
            if (!e) map[p[0]] = { best: sc, sum: 0 }; else if (sc > e.best) { e.sum += e.best * 0.15; e.best = sc; } else e.sum += sc * 0.15;
          });
        });
      });
      perTok.push(map);
    });
    var cand = {}, n = toks.length;
    if (n) {
      perTok.forEach(function (map) { Object.keys(map).forEach(function (d) { if (d !== '__x') (cand[d] || (cand[d] = { hits: 0, score: 0, ex: 0 })); }); });
      Object.keys(cand).forEach(function (d) {
        var c = cand[d]; perTok.forEach(function (map) { var e = map[d]; if (e) { c.hits++; c.score += e.best + Math.min(e.sum, 4); if (map.__x && map.__x[d]) c.ex++; } });
      });
    } else { this.items.forEach(function (it, i) { if (it.t === 'gift') cand[i] = { hits: 0, score: 0, ex: 0 }; }); }
    var list = Object.keys(cand).map(function (d) { return { i: +d, hits: cand[d].hits, score: cand[d].score, ex: cand[d].ex }; });
    var full = list.filter(function (r) { return r.hits === n; });
    if (!full.length && n > 1) { var need = Math.ceil(n / 2); full = list.filter(function (r) { return r.hits >= need; }); res.partial = full.length > 0; }
    var qf = toks.join(' ');
    full.forEach(function (r) {
      var it = self.items[r.i], nf = it._f, s = r.score;
      if (nf === fold(raw).trim()) s += 40; else if (qf && nf.indexOf(fold(raw).trim()) === 0 && fold(raw).trim()) s += 18;
      var inName = toks.every(function (t) { return nf.indexOf(t.slice(0, Math.max(3, t.length - 1))) >= 0; }); if (inName && n) s += 12 + n * 2;
      if (r.hits < n) s -= 6 * (n - r.hits);
      if (it.t === 'gift') { s += 3; if (it.e) s += 1.5; if (it.pc && it.pc >= '2026-11-27') s += 1; if (it.oos) s -= 60; s += Math.min((it.sw || 0) / 100, 2); }
      else if (it.t === 'guide') s += 1; else if (it.t === 'brand') s += 2; else if (it.t === 'category') s += 4;
      r.s = s;
    });
    var out = full;
    if (B.under != null || B.over != null) {
      out = out.filter(function (r) { var it = self.items[r.i]; if (it.t !== 'gift') return false; if (it.p == null) return false; if (B.under != null && !(it.p < B.under + 0.001)) return false; if (B.over != null && !(it.p > B.over)) return false; return true; });
      res.budgetFiltered = true;
    }
    out.sort(function (a, b) { return b.s - a.s || (a.i - b.i); });
    if (opt.diversify !== false && out.length > 6) { // light brand diversity: one brand should not fill the whole first screen
      var seen = {}, adj = out.map(function (r, idx) { return r; }), pool = out.slice(), pick = [];
      while (pool.length && pick.length < 40) {
        var bi = 0, bv = -1e9;
        for (var k = 0; k < Math.min(pool.length, 30); k++) {
          var it = self.items[pool[k].i], pen = it.t === 'gift' && it.b ? 2.5 * (seen[it.b] || 0) : 0, v = pool[k].s - pen;
          if (v > bv) { bv = v; bi = k; }
        }
        var ch = pool.splice(bi, 1)[0]; var cit = self.items[ch.i]; if (cit.t === 'gift' && cit.b) seen[cit.b] = (seen[cit.b] || 0) + 1; pick.push(ch);
      }
      out = pick.concat(pool);
    }
    res.results = out.map(function (r) { return { item: self.items[r.i], score: r.s, hits: r.hits, exact: r.ex >= n }; });
    res.noExact = n > 0 && res.results.length > 0 && !res.results.some(function (r) { return r.exact && r.item.t === 'gift'; });
    return res;
  };
  // Did-you-mean: nearest vocabulary word for the longest unmatched token
  Engine.prototype.suggest = function (q) {
    var toks = words(parseBudget(String(q || '')).rest).filter(function (t) { return !STOP[t] && t.length > 2; }), V = this.vocab, out = [];
    toks.forEach(function (t) {
      var best = null, bd = 99;
      for (var i = 0; i < V.length; i++) { var u = V[i]; if (u.length < 3 || !/^[a-z]+$/.test(u)) continue; var d = lev(t, u, 3); if (d < bd || (d === bd && best && (this.post[u].length > this.post[best].length))) { bd = d; best = u; } }
      if (best && best !== t && bd <= (t.length >= 5 ? 2 : 1)) out.push(best);
    }, this);
    return out.filter(function (x, i) { return out.indexOf(x) === i; }).slice(0, 3);
  };
  var cache = null;
  function load(url) {
    if (cache) return cache;
    cache = fetch(url || '/data/search-slim.json?v=2026-11-28p4', { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('index'); return r.json(); }).then(function (d) { return new Engine(d); });
    cache.catch(function () { cache = null; });
    return cache;
  }
  root.XSearch = { load: load, Engine: Engine, words: words, fold: fold };
})(window);
