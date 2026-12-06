/* Compare 2-3 gifts side by side (client-side, from /catalog.json + /data/shipping-cutoffs.json). 2026-11-28 */
(function () {
  'use strict';
  var out = document.querySelector('[data-cmp-out]'); if (!out) return;
  var status = document.querySelector('[data-cmp-status]');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var usd = function (n) { return '$' + (n % 1 ? n.toFixed(2) : String(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var nice = function (iso) { if (!iso) return ''; var d = new Date(iso + 'T12:00:00'); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
  var params = new URLSearchParams(location.search);
  Promise.all([fetch('/catalog.json').then(function (r) { return r.json(); }), fetch('/data/shipping-cutoffs.json').then(function (r) { return r.json(); }).catch(function () { return { brands: {} }; })])
    .then(function (res) {
      var items = res[0].products || [], cut = res[1].brands || {}, byId = {}, byName = {};
      items.forEach(function (p) { byId[p.id] = p; byName[p.name.toLowerCase()] = p; });
      var dl = document.getElementById('cmp-list');
      dl.innerHTML = items.map(function (p) { return '<option value="' + esc(p.name) + '"></option>'; }).join('');
      var resolve = function (v) { if (!v) return null; v = String(v).trim(); return byId[v] || byName[v.toLowerCase()] || null; };
      ['a', 'b', 'c'].forEach(function (k) { var p = resolve(params.get(k)); var inp = document.querySelector('[data-cmp-in="' + k + '"]'); if (p && inp) inp.value = p.name; });
      document.querySelector('[data-cmp-form]').addEventListener('submit', function (e) {
        e.preventDefault(); var q = new URLSearchParams();
        ['a', 'b', 'c'].forEach(function (k) { var p = resolve(document.querySelector('[data-cmp-in="' + k + '"]').value); if (p) q.set(k, p.id); });
        history.replaceState(null, '', '/compare/' + (q.toString() ? '?' + q : '')); params = q; render();
      });
      function price(p) {
        if (p.available === false) return '<strong>Currently out of stock</strong>' + (p.priceCheckedAt ? ' (checked ' + esc(nice(p.priceCheckedAt)) + ')' : '');
        var v = typeof p.priceUSD === 'number' ? usd(p.priceUSD) : (typeof p.priceFromUSD === 'number' ? 'From ' + usd(p.priceFromUSD) : null);
        if (!v) return 'No checked price yet. Check price at ' + esc(String(p.brand).replace(/\s*\(.*?\)/g, ''));
        return '<strong>' + v + '</strong>' + (p.priceCheckedAt ? '<br><small>on ' + esc(p.brand) + '&#39;s site, checked ' + esc(nice(p.priceCheckedAt)) + '</small>' : '');
      }
      function render() {
        var picks = ['a', 'b', 'c'].map(function (k) { return resolve(params.get(k)); }).filter(Boolean);
        if (picks.length < 2) { out.innerHTML = ''; status.textContent = picks.length ? 'Pick one more gift to compare.' : 'Pick two or three gifts above.'; return; }
        status.textContent = 'Comparing ' + picks.length + ' gifts.';
        var rows = [
          ['Gift', function (p) { return (p.image ? '<img src="' + esc(p.image) + '" alt="" width="160" height="160" loading="lazy">' + (p.imageIsMood ? '<span class="cmp-mood">Mood image</span>' : '') : '') + '<a href="/gifts/' + esc(p.id) + '/">' + esc(p.name) + '</a>'; }],
          ['Price', price],
          ['Brand', function (p) { return esc(p.brand) + (p.sellerShortNote ? '<br><small>' + esc(p.sellerShortNote) + '</small>' : ''); }],
          ['Category', function (p) { return esc((p.categories || []).join(', ')); }],
          ['Good for', function (p) { return esc((p.recipients || []).map(function (r) { return r.replace(/-/g, ' '); }).join(', ')); }],
          ['Why we picked it', function (p) { return esc(p.whyGift || ''); }],
          ['Photo', function (p) { return p.imageIsMood ? 'Mood image (not the actual product)' : 'Product photo'; }],
          ['Holiday order-by dates', function (p) { var c = cut[p.brand]; return c ? esc(c.summary) + ' <small>(published by the brand, read Nov 26, 2026; <a href="' + esc(c.source) + '" rel="nofollow noopener" target="_blank">source</a>)</small>' : (p.instantDelivery ? 'Delivered digitally' : '<small>Not published on our list; check the shop.</small>'); }],
          ['Links', function (p) { return '<a class="btn btn-red" href="/go/' + esc(p.id) + '/" rel="sponsored nofollow noopener" target="_blank">Shop at ' + esc(String(p.brand).replace(/\s*\(.*?\)/g, '')) + '</a> <a href="/gifts/' + esc(p.id) + '/">Gift page</a>'; }]
        ];
        out.innerHTML = '<div class="cmp-scroll"><table class="cmp-table"><tbody>' + rows.map(function (r) {
          return '<tr><th scope="row">' + r[0] + '</th>' + picks.map(function (p) { return '<td>' + r[1](p) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>';
      }
      render();
    })
    .catch(function () { status.textContent = 'Sorry, the comparison could not load. Please try again later.'; });
})();
