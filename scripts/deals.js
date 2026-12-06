/* Auto-hide sales whose end date has passed (client-side). Elements carry data-deal-end (ISO with offset).
   ?now=2026-12-01T10:00:00-05:00 simulates a date for testing. 2026-11-28 */
(function () {
  'use strict';
  var now = Date.now();
  var m = location.search.match(/[?&]now=([^&]+)/);
  if (m) { var t = Date.parse(decodeURIComponent(m[1])); if (!isNaN(t)) now = t; }
  var els = document.querySelectorAll('[data-deal-end]');
  Array.prototype.forEach.call(els, function (el) {
    var end = Date.parse(el.getAttribute('data-deal-end'));
    if (isNaN(end) || now <= end) return;
    if (el.classList.contains('deal')) {
      el.classList.add('deal-expired');
      var st = el.querySelector('.status-live');
      if (st) { st.textContent = 'Sale ended; check the shop'; st.className = 'status status-ended'; }
      return;
    }
    el.hidden = true; el.setAttribute('aria-hidden', 'true');
  });
  // live count ("N sales we checked"): counts the sales on the deals list whose end date has not passed yet
  Array.prototype.forEach.call(document.querySelectorAll('[data-deal-count]'), function (el) {
    var ends = (el.getAttribute('data-deal-ends') || '').split(','), n = 0;
    ends.forEach(function (e) { var t = Date.parse(e); if (e && !isNaN(t) && now <= t) n++; });
    el.textContent = n;
  });
  // hide group headings and sections whose cards are all gone
  Array.prototype.forEach.call(document.querySelectorAll('.deal-now-grid'), function (g) {
    var left = g.querySelectorAll('.deal-now:not([hidden])').length;
    if (!left) { g.hidden = true; var h = g.previousElementSibling; if (h && h.classList.contains('deal-group')) h.hidden = true; }
  });
  var sec = document.getElementById('live-sales');
  if (sec && !sec.querySelectorAll('.deal-now:not([hidden])').length) {
    Array.prototype.forEach.call(sec.children, function (c) { if (!c.classList.contains('deal-nosale') && c.tagName !== 'H2') c.hidden = true; });
    var p = document.createElement('p'); p.className = 'deal-lead';
    p.textContent = 'The Black Friday and Cyber Monday sales we tracked have ended. Prices on our gift cards are checked on the dates shown.';
    sec.insertBefore(p, sec.children[1] || null);
  }
})();
