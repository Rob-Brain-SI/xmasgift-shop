/* /search/?q= results page (client-side, uses XSearch + /data/search-slim.json). 2026-11-28 */
(function () {
  'use strict';
  var form = document.querySelector('[data-sp-form]'); if (!form) return;
  var $ = function (s) { return document.querySelector(s); };
  var input = $('[data-sp-input]'), status = $('[data-sp-status]'), list = $('[data-sp-list]'), more = $('[data-sp-more]');
  var other = $('[data-sp-other]'), otherList = $('[data-sp-other-list]'), empty = $('[data-sp-empty]'), notice = $('[data-sp-notice]');
  var filters = $('[data-sp-filters]'), selSort = $('[data-sp-sort]'), selCat = $('[data-sp-cat]'), selBud = $('[data-sp-budget]'), chkIns = $('[data-sp-instant]');
  var engine = null, shown = 0, PAGE = 24, all = [], state = {};
  var POPULAR = ['dog', 'coffee', 'camping kids', 'watch', 'gift card', 'zazzle ornament', 'dad under $50', 'stocking stuffer', 'wine', 'puzzle'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return '$' + (n % 1 ? n.toFixed(2) : String(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var nice = function (iso) { if (!iso) return ''; var d = new Date(iso + 'T12:00:00'); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
  function qs() { var p = new URLSearchParams(location.search); return { q: (p.get('q') || '').slice(0, 120), sort: p.get('sort') || 'best', cat: p.get('cat') || '', max: p.get('max') || '', ins: p.get('ins') === '1' }; }
  function setUrl() {
    var p = new URLSearchParams(); if (state.q) p.set('q', state.q); if (state.sort && state.sort !== 'best') p.set('sort', state.sort);
    if (state.cat) p.set('cat', state.cat); if (state.max) p.set('max', state.max); if (state.ins) p.set('ins', '1');
    var s = p.toString(); history.replaceState(null, '', '/search/' + (s ? '?' + s : ''));
    document.title = (state.q ? 'Search: ' + state.q + ' | ' : 'Search | ') + 'Xmasgift.shop';
  }
  function hi(name, toks) {
    var out = esc(name);
    (toks || []).forEach(function (t) { if (t.length < 3) return; try { out = out.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[a-z]*)', 'ig'), '<mark>$1</mark>'); } catch (e) {} });
    return out;
  }
  function priceHtml(it) {
    if (it.oos) return '<span class="sp-oos">Currently out of stock</span>' + (it.pc ? ' <small>(checked ' + esc(nice(it.pc)) + ')</small>' : '');
    if (it.p != null) return '<strong>' + (it.pf ? 'From ' : '') + money(it.p) + '</strong>' + (it.pc ? ' <small>checked ' + esc(nice(it.pc)) + '</small>' : '');
    return '<span class="sp-see">Check price at ' + esc(it.b || 'the shop') + '</span>';
  }
  function card(r, toks) {
    var it = r.item;
    return '<li class="sp-card"><a class="sp-thumb" href="' + esc(it.u) + '" tabindex="-1" aria-hidden="true"><img src="' + esc(it.i) + '" alt="" width="112" height="112" loading="lazy" decoding="async">' + (it.m ? '<span class="sp-mood">Mood image</span>' : '') + '</a>' +
      '<div class="sp-body"><p class="sp-brand">' + esc(it.b) + (it.ins ? ' · ⚡ Instant' : '') + '</p><h3><a href="' + esc(it.u) + '">' + hi(it.n, toks) + '</a></h3>' +
      '<p class="sp-price">' + priceHtml(it) + '</p>' + (it.w ? '<p class="sp-why">' + esc(it.w) + '</p>' : '') +
      '<p class="sp-links"><a class="btn btn-red btn-sm" href="' + esc(it.u) + '">View gift</a> <a class="sp-cmp" href="/compare/?a=' + encodeURIComponent(it.id) + '">⇄ Compare</a></p></div></li>';
  }
  function chipLinks(arr) { return arr.map(function (t) { return '<a class="sp-chip" href="/search/?q=' + encodeURIComponent(t) + '">' + esc(t) + '</a>'; }).join(' '); }
  function emptyState(q, sugg) {
    var h = '<h2 id="sp-empty-h">' + (q ? 'No gifts match “' + esc(q) + '”' : 'Start with an idea') + '</h2>';
    if (sugg && sugg.length) h += '<p>Did you mean ' + sugg.map(function (s) { return '<a href="/search/?q=' + encodeURIComponent(s) + '"><strong>' + esc(s) + '</strong></a>'; }).join(' or ') + '?</p>';
    h += '<p>Try fewer or simpler words, a brand (like “HexClad”), a person (“dad”, “niece”, “dog”) or a budget (“under $50”).</p>';
    h += '<p class="sp-chips-h">Popular searches</p><p>' + chipLinks(POPULAR) + '</p>';
    if (engine && engine.categories.length) h += '<p class="sp-chips-h">Browse by category</p><p>' + engine.categories.map(function (c) { return '<a class="sp-chip" href="/search/?cat=' + encodeURIComponent(c) + '">' + esc(c) + '</a>'; }).join(' ') + '</p>';
    h += '<p>Or let us pick: <a class="btn btn-red btn-sm" href="/gift-finder/#story-match">30-Second Gift Match</a> <a class="btn btn-outline btn-sm" href="/guides/">Gift guides</a> <a class="btn btn-outline btn-sm" href="/guides/last-minute-digital-gifts/">⚡ Last-minute digital gifts</a></p>';
    empty.innerHTML = h; empty.hidden = false;
  }
  function render() {
    state = { q: input.value.trim(), sort: selSort.value, cat: selCat.value, max: selBud.value, ins: chkIns.checked };
    setUrl(); empty.hidden = true; notice.hidden = true; other.hidden = true; list.innerHTML = ''; more.hidden = true; shown = 0;
    if (!engine) return;
    if (!state.q && !state.cat) { filters.hidden = true; status.textContent = 'Type a word above to search ' + engine.nGifts + ' gifts, plus guides and brands.'; emptyState('', null); return; }
    filters.hidden = false;
    var res = state.q ? engine.search(state.q) : { results: engine.items.filter(function (i) { return i.t === 'gift'; }).map(function (i) { return { item: i, score: i.sw || 0 }; }), tokens: [], budget: {} };
    var gifts = res.results.filter(function (r) { return r.item.t === 'gift'; }), oth = res.results.filter(function (r) { return r.item.t !== 'gift'; });
    if (state.cat) gifts = gifts.filter(function (r) { return (r.item.c || []).indexOf(state.cat) >= 0; });
    if (state.max) gifts = gifts.filter(function (r) { return r.item.p != null && r.item.p < +state.max + 0.001; });
    if (state.ins) gifts = gifts.filter(function (r) { return r.item.ins; });
    if (state.sort !== 'best') {
      gifts = gifts.slice().sort(function (a, b) { var ap = a.item.p == null ? 1e9 : a.item.p, bp = b.item.p == null ? 1e9 : b.item.p; return state.sort === 'low' ? ap - bp : (b.item.p == null ? -1e9 : b.item.p) - (a.item.p == null ? -1e9 : a.item.p); });
    }
    all = gifts; var toks = res.tokens || [];
    var label = state.q ? ' for “' + state.q + '”' : (state.cat ? ' in ' + state.cat : '');
    status.textContent = gifts.length + ' gift' + (gifts.length === 1 ? '' : 's') + label + (oth.length ? ' and ' + oth.length + ' guide' + (oth.length === 1 ? '' : 's') + ', brands or pages' : '') + '.';
    var msgs = [];
    if (res.partial) msgs.push('No gift matches every word, so these match some of them.');
    else if (res.noExact && gifts.length) msgs.push('We don’t have a gift with exactly “' + esc(state.q) + '”. These are the closest matches we have.');
    if (res.fuzzy && res.fuzzy.length && gifts.length) msgs.push('Also matched spelling variants: ' + esc(res.fuzzy.join(', ')) + '.');
    if (res.budgetFiltered) msgs.push('Budget applied: gifts with a recorded price only. Items marked “Check price at …” have no checked price and are hidden here.');
    if (msgs.length) { notice.innerHTML = msgs.map(function (m) { return '<p>' + m + '</p>'; }).join(''); notice.hidden = false; }
    if (!gifts.length) { emptyState(state.q, state.q ? engine.suggest(state.q) : null); }
    showMore(toks);
    if (oth.length) {
      otherList.innerHTML = oth.slice(0, 8).map(function (r) { var t = { guide: 'Guide', brand: 'Brand', category: 'Category', page: 'Page' }[r.item.t] || r.item.t; return '<li><a href="' + esc(r.item.u) + '">' + hi(r.item.n, toks) + '</a> <span class="sp-tag">' + t + '</span></li>'; }).join('');
      other.hidden = false;
    }
    more._toks = toks;
  }
  function showMore(toks) {
    toks = toks || more._toks || [];
    var next = all.slice(shown, shown + PAGE); shown += next.length;
    list.insertAdjacentHTML('beforeend', next.map(function (r) { return card(r, toks); }).join(''));
    more.hidden = shown >= all.length; if (!more.hidden) more.textContent = 'Show more gifts (' + (all.length - shown) + ' left)';
  }
  more.addEventListener('click', function () { var firstNew = shown; showMore(); var cards = list.querySelectorAll('.sp-card'); if (cards[firstNew]) { var a = cards[firstNew].querySelector('h3 a'); if (a) a.focus(); } });
  var t = null;
  input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(render, 160); });
  [selSort, selCat, selBud, chkIns].forEach(function (el) { el.addEventListener('change', render); });
  form.addEventListener('submit', function (e) { e.preventDefault(); render(); if (list.querySelector('h3 a')) status.focus && status.setAttribute('tabindex', '-1'); });
  document.addEventListener('keydown', function (e) { if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName)) { e.preventDefault(); input.focus(); } });
  status.textContent = 'Loading search…';
  var s0 = qs(); input.value = s0.q; selSort.value = s0.sort; selBud.value = s0.max; chkIns.checked = s0.ins;
  XSearch.load().then(function (e) {
    engine = e; e.categories.forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = c; selCat.appendChild(o); });
    selCat.value = s0.cat; render();
    if (!s0.q) input.focus({ preventScroll: true });
  }).catch(function () { status.textContent = 'Sorry, search could not load. You can browse our gifts, guides and brands from the menu.'; });
})();
