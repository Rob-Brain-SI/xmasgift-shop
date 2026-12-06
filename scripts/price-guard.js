/* Sale prices that the shop's own page data gave an end time for (data-sale-until, ISO UTC): once that time has passed,
   show "Check price at <Brand>" instead of the old sale price. ?now=2026-12-01T10:00:00Z simulates a date for testing. 2026-11-28 */
(function () {
  'use strict';
  var now = Date.now();
  var m = location.search.match(/[?&]now=([^&]+)/);
  if (m) { var t = Date.parse(decodeURIComponent(m[1])); if (!isNaN(t)) now = t; }
  Array.prototype.forEach.call(document.querySelectorAll('[data-sale-until]'), function (el) {
    var end = Date.parse(el.getAttribute('data-sale-until'));
    if (isNaN(end) || now <= end) return;
    var brand = el.getAttribute('data-brand') || 'the shop';
    el.textContent = 'Check price at ' + brand;
    el.classList.add('price-see');
    el.removeAttribute('data-sale-until');
    var note = el.nextElementSibling;
    if (note && (note.classList.contains('price-note') || note.classList.contains('kx-fineprint'))) {
      note.textContent = 'The sale price we last saw has ended or may have changed. The button opens ' + brand + ' with today\u2019s price.';
    }
    var card = el.closest('article');
    if (card) {
      var fine = card.querySelector('.kx-fineprint');
      if (fine) fine.textContent = 'The sale price we last saw has ended or may have changed. Check today\u2019s price at ' + brand + '.';
      Array.prototype.forEach.call(card.querySelectorAll('.add-to-list'), function (b) { b.setAttribute('data-price', ''); b.setAttribute('data-from', ''); });
    }
  });
})();
