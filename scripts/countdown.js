/* Christmas countdown (all [data-xmas-cd] blocks). Computed in the visitor's browser from their local clock.
   Test with ?now=2026-12-16T10:00 . Post-Christmas message is date-gated: Dec 25 = greeting only, from Dec 26 = "See you next Christmas".
   Promo slot phases (2026-11-28): 'deals' until data-deals-end (Cyber Monday ends Nov 30 23:59 ET) -> 'early' = shipping cutoffs page until data-lastminute
   (after the last Standard cutoff in data/shipping-cutoffs.json: Dec 18 ET) -> 'late' = last-minute digital gifts -> 'after' (Christmas). */
(function () {
  var q = location.search.match(/[?&]now=([^&]+)/);
  var offset = 0;
  if (q) { var t = new Date(decodeURIComponent(q[1])); if (!isNaN(t)) offset = t - new Date(); }
  var now = function () { return new Date(Date.now() + offset); };
  var local = function (iso) {
    if (iso.indexOf('T') > -1) return new Date(iso); // absolute instant with offset
    var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); // visitor's local midnight
  };
  var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
  var boxes = document.querySelectorAll('[data-xmas-cd]');
  function tick() {
    boxes.forEach(function (el) {
      var xmas = local(el.dataset.date), late = local(el.dataset.lastminute), until = local(el.dataset.until), n = now();
      var boxing = new Date(xmas.getFullYear(), xmas.getMonth(), xmas.getDate() + 1);
      var dealsEnd = el.dataset.dealsEnd ? local(el.dataset.dealsEnd) : null;
      var phase = n >= xmas ? 'after' : (n >= late ? 'late' : (dealsEnd && n <= dealsEnd ? 'deals' : 'early'));
      if (n >= until) { el.hidden = true; return; }
      el.dataset.phase = phase;
      var st = el.querySelector('[data-cd-static]'); if (st) st.hidden = true;
      el.querySelectorAll('[data-cd-msg]').forEach(function (m) { m.hidden = m.dataset.cdMsg !== phase; });
      if (phase === 'after') {
        var msg = el.querySelector('[data-cd-msg="after"]');
        if (msg) msg.innerHTML = '<strong>🎄 Merry Christmas from Xmasgift.shop!</strong>' + (n >= boxing ? ' Thank you for shopping with us. See you next Christmas!' : '');
      }
      var clock = el.querySelector('[data-cd-clock]'); clock.hidden = phase === 'after';
      if (phase !== 'after') {
        var diff = Math.max(0, xmas - n), mins = Math.floor(diff / 60000);
        el.querySelector('[data-cd=d]').textContent = Math.floor(mins / 1440);
        el.querySelector('[data-cd=h]').textContent = pad(Math.floor(mins / 60) % 24);
        el.querySelector('[data-cd=m]').textContent = pad(mins % 60);
      }
    });
  }
  tick(); setInterval(tick, 20000);
})();
