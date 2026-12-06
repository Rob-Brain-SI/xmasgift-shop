/* Hero effects (round 10): falling snow only in the window panes.
   Lightweight: a small canvas, ~30 fps, pauses when the tab is hidden or the hero is out of view,
   does not start at all when prefers-reduced-motion is set. No external libraries. */
(function () {
  var hero = document.querySelector('.hero');
  var cv = hero && hero.querySelector('.fx-snow');
  if (!hero) return;
  // Only show effects once fonts are ready (otherwise the font swap shifts the layer -> CLS)
  var show = function () { requestAnimationFrame(function () { hero.classList.add('fx-on'); }); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(show); else show();
  if (!cv || !cv.getContext) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce && reduce.matches) return;

  // Canvas box in the image (in image %): x 35.5–51, y 4–54. Panes as polygons in image %.
  var BX = 35.5, BY = 4, BW = 15.5, BH = 50;
  var PANES = [
    [[36.1,4.5],[39.7,4.8],[39.7,16.7],[36.1,16.7]],
    [[40.1,5],[43.3,5.2],[43.3,16.7],[40.1,16.7]],
    [[43.8,5.5],[46.9,5.8],[46.9,16.7],[43.8,16.7]],
    [[47.3,6.1],[50.4,6.4],[50.4,16.7],[47.3,16.7]],
    [[36.1,17],[39.7,17],[39.7,27.8],[36.1,27.8]],
    [[40.1,17],[43.3,17],[43.3,27.8],[40.1,27.8]],
    [[43.8,17.2],[46.9,17.2],[46.9,27.8],[43.8,27.8]],
    [[47.3,17.5],[50.4,17.5],[50.4,27.8],[47.3,27.8]],
    [[36.2,28.9],[43.4,28.9],[43.4,53.2],[36.2,53.2]],
    // lower-right pane: the Christmas tree covers the right side
    [[44,29],[50.3,29],[50,31.5],[48.4,40],[46.9,47],[45.7,53.2],[44,53.2]]
  ];
  var ctx = cv.getContext('2d');
  var W = 0, H = 0, dpr = 1, clip = null, flakes = [], running = false, raf = 0, last = 0;
  var visible = true, onScreen = true, heroOn = true;

  function build() {
    var r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    cv.width = W * dpr; cv.height = H * dpr;
    clip = new Path2D();
    PANES.forEach(function (p) {
      p.forEach(function (pt, i) {
        var x = (pt[0] - BX) / BW * W, y = (pt[1] - BY) / BH * H;
        i ? clip.lineTo(x, y) : clip.moveTo(x, y);
      });
      clip.closePath();
    });
    var n = Math.min(160, Math.round(W * H / 900));
    var s = W / 220; // flake size scales with the window
    flakes = [];
    for (var i = 0; i < n; i++) {
      var z = Math.random(); // 0 = far away, 1 = close
      flakes.push({
        x: Math.random() * W, y: Math.random() * H, z: z,
        r: (0.6 + z * 1.7) * Math.max(0.7, s),
        v: (10 + z * 26) * Math.max(0.8, s), // px/s
        a: 0.6 + z * 0.4, p: Math.random() * 6.28, w: 0.4 + Math.random() * 0.9
      });
    }
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (t - last < 33) return; // ~30 fps is enough for snow
    var dt = Math.min(0.1, (t - last) / 1000 || 0.033); last = t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.clip(clip);
    ctx.fillStyle = '#fff';
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.v * dt; f.p += f.w * dt;
      f.x += Math.sin(f.p) * (4 + f.z * 6) * dt + 3 * dt; // light drift to the right
      if (f.y - f.r > H) { f.y = -f.r - Math.random() * 10; f.x = Math.random() * W; }
      if (f.x > W + 3) f.x = -3;
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }

  function update() {
    hero.classList.toggle('fx-paused', !(visible && heroOn));
    var should = visible && heroOn && onScreen;
    if (should && !running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    else if (!should && running) { running = false; cancelAnimationFrame(raf); }
  }

  build();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
  document.addEventListener('visibilitychange', function () { visible = !document.hidden; update(); });
  if ('IntersectionObserver' in window) {
    // Watch the canvas itself: on phones the window can sit outside the viewport,
    // then only the (CSS) fire runs and the canvas sleeps.
    new IntersectionObserver(function (es) {
      onScreen = es[0].isIntersecting; update();
    }).observe(cv);
    new IntersectionObserver(function (es) {
      heroOn = es[0].isIntersecting; update();
    }).observe(hero);
  }
  if ('ResizeObserver' in window) {
    var to; new ResizeObserver(function () { clearTimeout(to); to = setTimeout(build, 120); }).observe(cv);
  }
  if (reduce && reduce.addEventListener) reduce.addEventListener('change', function (e) { if (e.matches) { visible = false; update(); ctx.clearRect(0, 0, cv.width, cv.height); } });
  update();
})();
