/* Xmasgift.shop — Elevated Kitschmas 2026 homepage: worlds, curated filters,
   catalog-grounded AI Gift Advisor client, Shareable Gift Card studio (3:4 / 4:5). */
(function () {
  'use strict';
  var home = document.querySelector('.kx-home');
  if (!home) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var DATA = {};
  try { DATA = JSON.parse(($('#kx-data') || {}).textContent || '{}'); } catch (e) { DATA = {}; }
  var WORLDS = ['her', 'kids', 'grandparents', 'him', 'pets', 'gift-time', 'future'];
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------------- worlds ---------------- */
  function setWorld(w, opts) {
    if (WORLDS.indexOf(w) < 0) return;
    home.setAttribute('data-world', w);
    $$('[data-set-world]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-set-world') === w ? 'true' : 'false'); });
    $$('[data-panel]').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== w; });
    $$('[data-panel="' + w + '"] img').forEach(function (i) { i.loading = 'eager'; if (i.decode) i.decode().catch(function () {}); });
    store.set('xg.world', w);
    if (opts && opts.redraw !== false) drawCard();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-set-world]');
    if (!b) return;
    setWorld(b.getAttribute('data-set-world'));
    if (b.closest('.kx-switch-hero')) {
      var t = $('#kx-worlds'); if (t) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
  });
  // warm up the other worlds' photos once the showcase is near, so switching feels instant
  function warmPanels() { $$('[data-panel] img[loading=lazy]').forEach(function (i) { i.loading = 'eager'; }); }
  var worldsSec = $('#kx-worlds');
  if (worldsSec && 'IntersectionObserver' in window) {
    var wio = new IntersectionObserver(function (en) { if (en.some(function (x) { return x.isIntersecting; })) { warmPanels(); wio.disconnect(); } }, { rootMargin: '300px' });
    wio.observe(worldsSec);
  }
  $$('[data-set-world]').forEach(function (b) { ['pointerenter', 'focus', 'touchstart'].forEach(function (ev) { b.addEventListener(ev, warmPanels, { once: true, passive: true }); }); });
  var saved = store.get('xg.world', null);
  if (saved && WORLDS.indexOf(saved) >= 0) setWorld(saved, { redraw: false });

  /* ---------------- curated picks filters ---------------- */
  var fWorld = "all", fBudget = "all";
  function applyFilters() {
    var shown = 0;
    $$('[data-picks-grid] .kx-card').forEach(function (c) {
      var okW = fWorld === 'all' || (' ' + c.getAttribute('data-worlds') + ' ').indexOf(' ' + fWorld + ' ') >= 0;
      var okB = fBudget === 'all' || c.getAttribute('data-budget') === fBudget;
      c.hidden = !(okW && okB); if (!c.hidden) shown++;
    });
    var empty = $('[data-picks-empty]'); if (empty) empty.hidden = shown > 0;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-filter-world],[data-filter-budget]');
    if (!b) return;
    var isW = b.hasAttribute('data-filter-world');
    var attr = isW ? 'data-filter-world' : 'data-filter-budget';
    $$('[' + attr + ']').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    if (isW) fWorld = b.getAttribute(attr); else fBudget = b.getAttribute(attr);
    applyFilters();
  });

  /* ---------------- product card markup (advisor results) ---------------- */
  function priceData(p) {
    var m = String(p.price || '').replace(/,/g, '').match(/\$([\d.]+)/);
    if (!m) return { price: '', from: '' };
    return /^from/i.test(p.price) ? { price: '', from: m[1] } : { price: m[1], from: '' };
  }
  function cardHtml(p) {
    var pd = priceData(p);
    var alt = (p.mood ? 'Mood image — not the actual product: ' : '') + p.title;
    return '<article class="kx-card" data-id="' + esc(p.id) + '">' +
      '<a class="kx-card-media" href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true"><img src="' + esc(p.image) + '" alt="' + esc(alt) + '" width="600" height="600" loading="eager" decoding="async">' + (p.mood ? '<span class="kx-mood">Mood image</span>' : '') + '</a>' +
      '<div class="kx-card-body"><p class="kx-card-shop">' + esc(p.brand) + '<span aria-hidden="true"> · </span><span class="kx-card-badge">' + esc(p.badge || '') + '</span></p>' +
      '<h3 class="kx-card-title"><a href="' + esc(p.url) + '">' + esc(p.title) + '</a></h3>' +
      '<p class="kx-card-price">' + esc(p.price) + '</p>' +
      '<p class="kx-card-why"><span class="kx-why-label">Why we picked it</span> ' + esc(p.why) + '</p>' +
      (p.shopNote ? '<p class="kx-fineprint">' + esc(p.shopNote) + '</p>' : '') +
      '<div class="kx-card-actions"><a class="kx-btn kx-btn-gold kx-shine" href="' + esc(p.go) + '" rel="sponsored nofollow noopener" target="_blank">Shop Gift <span class="kx-sr">at ' + esc(p.brand) + ' (opens in a new tab)</span></a>' +
      '<button type="button" class="kx-btn kx-btn-glass add-to-list" data-pid="' + esc(p.id) + '" data-name="' + esc(p.title) + '" data-brand="' + esc(p.brand) + '" data-price="' + pd.price + '" data-from="' + pd.from + '" data-href="' + esc(p.go) + '">Save to List</button>' +
      '<button type="button" class="kx-btn kx-btn-glass" data-card-id="' + esc(p.id) + '">Gift Card</button></div></div></article>';
  }

  /* ---------------- AI Gift Advisor ---------------- */
  var LIMIT = 8;
  var GATE_TEXT = "You've used your 8 free Advisor questions. Save your Gift List or switch to our free 30-Second Gift Match — it keeps working without AI.";
  var advisor = $('[data-advisor]');
  var log = $('[data-advisor-log]'), form = $('[data-advisor-form]'), results = $('[data-advisor-results]');
  var counter = $('[data-advisor-counter]'), ta = $('#kx-q'), send = $('[data-advisor-send]');
  var today = new Date().toISOString().slice(0, 10);
  var st = store.get('xg.advisor.v1', null);
  if (!st || st.day !== today) {
    st = { day: today, count: 0, history: [], sessionId: (st && st.sessionId) || ('s' + Math.random().toString(36).slice(2) + Date.now().toString(36)) };
  }
  function saveSt() { store.set('xg.advisor.v1', st); }
  function remaining() { return Math.max(0, LIMIT - st.count); }
  function renderCounter() {
    if (!counter) return;
    var r = remaining();
    counter.innerHTML = r > 0 ? '<strong>' + r + '</strong> of ' + LIMIT + ' free questions left' : 'Free questions used for today';
  }
  function addMsg(cls, html) {
    var d = document.createElement('div'); d.className = 'kx-msg ' + cls; d.innerHTML = html; log.appendChild(d);
    log.scrollTop = log.scrollHeight; return d;
  }
  function gateHtml() {
    return '<p>' + esc(GATE_TEXT) + '</p><div class="kx-gate-actions">' +
      '<a class="kx-btn kx-btn-gold kx-shine" href="/gift-finder/#story-match">Switch to 30-Second Gift Match</a>' +
      '<a class="kx-btn kx-btn-glass" href="/my-gift-list/">View My Gift List</a></div>' +
      '<div class="kx-gate-packs"><p>The free 30-Second Gift Match has no question limit.</p></div>';
  }
  var gateShown = false;
  function showGate() {
    if (gateShown) return; gateShown = true;
    addMsg('kx-msg-bot kx-msg-gate', gateHtml());
    if (ta) { ta.disabled = true; ta.placeholder = 'Free questions used for today — the Gift Match still works.'; }
    var stg = $('[data-advisor-starters]'); if (stg) stg.hidden = true;
    if (send) send.disabled = true;
    var packs = $('#kx-packs'); if (packs) packs.open = true;
  }
  function fallbackNote(reply, links) {
    var cats = (links && links.categories) || [{ label: 'Gift Guides', href: '/guides/' }, { label: 'Shop by Price', href: '/shop-by-price/' }];
    results.innerHTML = '<div class="kx-results-note kx-glass"><p class="kx-eyebrow">Honest answer</p><p>' + esc(reply) + '</p><div class="kx-gate-actions">' +
      '<a class="kx-btn kx-btn-gold kx-shine" href="/gift-finder/#story-match">Try the 30-Second Gift Match</a>' +
      cats.map(function (c) { return '<a class="kx-btn kx-btn-glass" href="' + esc(c.href) + '">' + esc(c.label) + '</a>'; }).join('') + '</div></div>';
    revealResults();
  }
  function renderPicks(picks) {
    picks.forEach(function (p) {
      DATA[p.id] = { id: p.id, title: p.title, brand: p.shop || p.brand, price: p.price, image: p.image, mood: !!p.imageIsMood, url: p.url, go: p.goUrl, why: p.why, worlds: p.worlds || [p.world], badge: p.badge, shopNote: p.shopNote };
      var sel = $('[data-gc-product]');
      if (sel && !sel.querySelector('option[value="' + p.id + '"]')) { var o = document.createElement('option'); o.value = p.id; o.textContent = p.title + ' — ' + (p.shop || p.brand); sel.insertBefore(o, sel.firstChild); }
    });
    results.innerHTML = '<div class="kx-grid">' + picks.map(function (p) { return cardHtml(DATA[p.id]); }).join('') + '</div>';
    revealResults();
  }
  function revealResults() {
    if (window.innerWidth > 980) return;
    setTimeout(function () { results.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }, 250);
  }
  function ask(text) {
    text = String(text || '').trim();
    if (!text || !log) return;
    if (remaining() <= 0) { showGate(); return; }
    addMsg('kx-msg-user', '<p>' + esc(text) + '</p>');
    var typing = addMsg('kx-msg-bot kx-msg-typing', '<p>Looking through our curated shops</p>');
    if (send) send.disabled = true;
    fetch('/api/advisor', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, history: st.history.slice(-3), sessionId: st.sessionId, count: st.count })
    }).then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (res) {
        typing.remove();
        var j = res.j || {};
        if (!j.ok) { addMsg('kx-msg-bot', '<p>' + esc(j.error || 'Something went wrong. Please try again.') + '</p>'); return; }
        if (j.gated) { st.count = LIMIT; saveSt(); renderCounter(); showGate(); return; }
        st.history.push(text.slice(0, 300)); st.history = st.history.slice(-3);
        var starters = $('[data-advisor-starters]'); if (starters) starters.hidden = true;
        st.count = Math.min(LIMIT, Math.max(st.count + 1, LIMIT - (typeof j.remaining === 'number' ? j.remaining : LIMIT)));
        saveSt(); renderCounter();
        if (j.world && WORLDS.indexOf(j.world) >= 0) setWorld(j.world);
        addMsg('kx-msg-bot', '<p>' + esc(j.reply) + '</p>');
        if (j.fallback || !j.picks || !j.picks.length) fallbackNote(j.reply, j.links);
        else renderPicks(j.picks);
        if (remaining() <= 0) showGate();
      })
      .catch(function () {
        typing.remove();
        addMsg('kx-msg-bot', '<p>The Advisor is taking a short break. Please try again in a moment — or use the <a href="/gift-finder/#story-match">30-Second Gift Match</a>, which works without AI.</p>');
      })
      .then(function () { if (send && remaining() > 0) send.disabled = false; });
  }
  if (form) {
    renderCounter();
    if (remaining() <= 0) showGate();
    form.addEventListener('submit', function (e) { e.preventDefault(); var v = ta.value; ta.value = ''; ask(v); });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit')); } });
    $$('[data-starter]').forEach(function (b) { b.addEventListener('click', function () { ask(b.getAttribute('data-starter')); }); });
  }
  document.addEventListener('click', function (e) {
    var f = e.target.closest && e.target.closest('[data-advisor-focus]');
    if (f && ta) { setTimeout(function () { try { ta.focus({ preventScroll: true }); } catch (x) {} }, 450); }
    var o = e.target.closest && e.target.closest('[data-open-packs]');
    if (o) { var p = $('#kx-packs'); if (p) p.open = true; }
  });

  /* ---------------- Shareable Gift Card studio ---------------- */
  var canvas = $('[data-gc-canvas]'), sel = $('[data-gc-product]'), note = $('[data-gc-note]');
  var frame = $('.kx-canvas-frame'), meta = $('[data-gc-meta]'), status = $('[data-gc-status]');
  var FORMAT = '3:4';
  var SIZES = { '3:4': [1080, 1440, '3:4 · 1080 × 1440 px · Stories & Pinterest'], '4:5': [1080, 1350, '4:5 · 1080 × 1350 px · X & Feed'] };
  var PAL = {
    her: ['#4A0E17', '#141115', '#E5C57B'], kids: ['#1E3A2F', '#2A1F14', '#E2C07A'], grandparents: ['#5A2C12', '#1A100A', '#D9AE6E'],
    him: ['#15171A', '#2A1A10', '#C6A35E'], pets: ['#183629', '#1D1712', '#CFA46A'],
    'gift-time': ['#3A1410', '#1A0F0C', '#E8B866'], future: ['#12161D', '#0B0D12', '#E5C57B']
  };
  var imgCache = {};
  function loadImg(src) {
    if (imgCache[src]) return imgCache[src];
    imgCache[src] = new Promise(function (res) { var i = new Image(); i.decoding = 'async'; i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; });
    return imgCache[src];
  }
  function wrap(ctx, text, maxW, maxLines) {
    var words = String(text || '').split(/\s+/), lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = words[i]; if (lines.length === maxLines) break; }
      else line = t;
    }
    if (lines.length < maxLines && line) lines.push(line);
    else if (lines.length === maxLines && (line || '').length) {
      var last = lines[maxLines - 1];
      while (ctx.measureText(last + '…').width > maxW && last.length) last = last.replace(/\s*\S+$/, '');
      if (words.join(' ') !== lines.join(' ')) lines[maxLines - 1] = last + '…';
    }
    return lines;
  }
  function spaced(ctx, text, x, y, spacing) {
    ctx.save(); try { ctx.letterSpacing = spacing + 'px'; } catch (e) {} ctx.fillText(text, x, y); ctx.restore();
  }
  var drawSeq = 0;
  function drawCard() {
    if (!canvas || !sel) return Promise.resolve();
    var id = sel.value, p = DATA[id]; if (!p) return Promise.resolve();
    var seq = ++drawSeq;
    var size = SIZES[FORMAT], W = size[0], H = size[1];
    var world = home.getAttribute('data-world') || 'her';
    var pal = PAL[world] || PAL.her;
    var fontsReady = (document.fonts && document.fonts.load) ? Promise.all([document.fonts.load('700 60px "Playfair Display"'), document.fonts.load('600 30px "Source Sans 3"')]).catch(function () {}) : Promise.resolve();
    return Promise.all([loadImg(p.image), fontsReady]).then(function (r) {
      if (seq !== drawSeq) return;
      var img = r[0];
      canvas.width = W; canvas.height = H;
      var c = canvas.getContext('2d');
      var g = c.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      var rg = c.createRadialGradient(W * 0.85, H * 0.08, 10, W * 0.85, H * 0.08, W * 0.8); rg.addColorStop(0, 'rgba(229,197,123,0.22)'); rg.addColorStop(1, 'rgba(229,197,123,0)');
      c.fillStyle = rg; c.fillRect(0, 0, W, H);
      // gold double frame
      c.strokeStyle = '#D4AF37'; c.lineWidth = 4; c.strokeRect(36, 36, W - 72, H - 72);
      c.strokeStyle = 'rgba(229,197,123,0.55)'; c.lineWidth = 1.5; c.strokeRect(52, 52, W - 104, H - 104);
      // header
      c.fillStyle = pal[2]; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      c.font = '700 26px "Source Sans 3", system-ui, sans-serif';
      spaced(c, 'XMASGIFT.SHOP  ·  CURATED CHRISTMAS 2026', W / 2, 122, 5);
      // photo slot
      var px = 110, py = 160, pw = W - 220, ph = FORMAT === '3:4' ? 640 : 560;
      c.fillStyle = '#F5EFE6'; c.fillRect(px, py, pw, ph);
      if (img) {
        var s = Math.max(pw / img.naturalWidth, ph / img.naturalHeight), sw = pw / s, sh = ph / s;
        c.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, px, py, pw, ph);
      }
      c.strokeStyle = '#D4AF37'; c.lineWidth = 3; c.strokeRect(px, py, pw, ph);
      if (p.mood) {
        c.font = '700 24px "Source Sans 3", system-ui, sans-serif'; var lw = c.measureText('Mood image').width + 36;
        c.fillStyle = 'rgba(20,17,21,0.82)'; c.fillRect(px + 18, py + ph - 62, lw, 44);
        c.fillStyle = '#FAF6F0'; c.textAlign = 'left'; c.fillText('Mood image', px + 36, py + ph - 31); c.textAlign = 'center';
      }
      var y = py + ph + 72;
      c.fillStyle = pal[2]; c.font = '700 27px "Source Sans 3", system-ui, sans-serif';
      spaced(c, String(p.brand || '').toUpperCase(), W / 2, y, 4);
      // title
      var tSize = 60; c.font = '700 ' + tSize + 'px "Playfair Display", Georgia, serif';
      var tl = wrap(c, p.title, pw, 2);
      if (tl.length > 1 && tl.some(function (l) { return /…$/.test(l); })) { tSize = 52; c.font = '700 52px "Playfair Display", Georgia, serif'; tl = wrap(c, p.title, pw, 2); }
      c.fillStyle = '#FAF6F0'; y += tSize + 14;
      tl.forEach(function (l, i) { c.fillText(l, W / 2, y + i * (tSize + 10)); });
      y += (tl.length - 1) * (tSize + 10) + 64;
      c.fillStyle = pal[2]; c.font = '700 44px "Playfair Display", Georgia, serif'; c.fillText(p.price || '', W / 2, y);
      // note
      var txt = (note && note.value.trim()) || p.why || '';
      var footerY = H - 92;
      var room = footerY - 60 - (y + 40);
      var lines = Math.max(1, Math.min(3, Math.floor((room - 34) / 44)));
      c.font = '700 22px "Source Sans 3", system-ui, sans-serif'; c.fillStyle = 'rgba(250,246,240,0.8)';
      y += 64; spaced(c, 'WHY WE PICKED IT', W / 2, y, 4);
      c.font = 'italic 600 33px "Source Sans 3", system-ui, sans-serif'; c.fillStyle = '#EFE3D3';
      wrap(c, txt, pw - 40, lines).forEach(function (l, i) { c.fillText(l, W / 2, y + 48 + i * 44); });
      // footer
      c.strokeStyle = 'rgba(229,197,123,0.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(W / 2 - 180, footerY - 46); c.lineTo(W / 2 + 180, footerY - 46); c.stroke();
      c.fillStyle = pal[2]; c.font = '700 26px "Source Sans 3", system-ui, sans-serif';
      spaced(c, 'Curated on xmasgift.shop  ·  Zero Amazon', W / 2, footerY, 2);
      if (frame) frame.setAttribute('data-ratio', FORMAT);
      if (meta) meta.textContent = size[2];
      canvas.setAttribute('data-ready', FORMAT);
    });
  }
  window.__kxDrawCard = drawCard;
  if (canvas && sel) {
    sel.addEventListener('change', function () { if (note) note.value = ''; drawCard(); });
    if (note) note.addEventListener('input', function () { clearTimeout(note._t); note._t = setTimeout(drawCard, 250); });
    $$('[data-gc-format]').forEach(function (b) {
      b.addEventListener('click', function () {
        FORMAT = b.getAttribute('data-gc-format');
        $$('[data-gc-format]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        drawCard();
      });
    });
    var dl = $('[data-gc-download]');
    dl && dl.addEventListener('click', function () {
      drawCard().then(function () {
        canvas.toBlob(function (blob) {
          if (!blob) { if (status) status.textContent = 'Sorry, this browser could not create the image.'; return; }
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
          a.download = 'xmasgift-' + sel.value + '-' + FORMAT.replace(':', 'x') + '.png';
          document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
          if (status) status.textContent = 'Your ' + FORMAT + ' gift card is downloading.';
        }, 'image/png');
      });
    });
    var cp = $('[data-gc-copy]');
    cp && cp.addEventListener('click', function () {
      var p = DATA[sel.value]; if (!p) return;
      var link = location.origin + p.url + '?src=card';
      var done = function () { if (status) status.textContent = 'Link copied: ' + link; };
      if (navigator.share && matchMedia('(max-width: 640px)').matches) {
        navigator.share({ title: p.title + ' — Xmasgift.shop', url: link }).catch(function () {});
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, function () { if (status) status.textContent = link; });
      else if (status) status.textContent = link;
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-card-id]');
      if (!b) return;
      var id = b.getAttribute('data-card-id'); if (!DATA[id]) return;
      sel.value = id; if (note) note.value = '';
      drawCard();
      var t = $('#kx-cards'); if (t) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    });
    // draw when the studio approaches the viewport (keeps first paint light)
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (en.some(function (x) { return x.isIntersecting; })) { drawCard(); io.disconnect(); } }, { rootMargin: '400px' });
      io.observe(canvas);
    } else drawCard();
  }
})();
