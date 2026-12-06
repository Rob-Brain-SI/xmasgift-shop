// "Instant delivery only"-Filter: blendet in [data-instant-scope] alle Karten ohne data-instant aus.
(function () {
  var btns = document.querySelectorAll('[data-instant-toggle]');
  if (!btns.length) return;
  function apply(on) {
    document.querySelectorAll('[data-instant-scope]').forEach(function (scope) {
      var visible = 0;
      scope.querySelectorAll('.pick').forEach(function (card) {
        var hide = on && !card.hasAttribute('data-instant');
        card.hidden = hide;
        if (!hide) visible++;
      });
      if (scope.tagName === 'SECTION') scope.hidden = on && visible === 0;
    });
    btns.forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('is-on', on); });
    try { var u = new URL(location.href); on ? u.searchParams.set('instant', '1') : u.searchParams.delete('instant'); history.replaceState(null, '', u); } catch (e) {}
  }
  btns.forEach(function (b) { b.addEventListener('click', function () { apply(b.getAttribute('aria-pressed') !== 'true'); }); });
  if (/[?&]instant=1/.test(location.search)) apply(true);
})();
