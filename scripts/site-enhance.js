(function(){
  'use strict';
  var header = document.querySelector('.site-header');
  var jump = document.querySelector('.home-jump');
  var cookie = document.querySelector('[data-cookie-notice]');
  var floats = document.querySelector('[data-float-nav]');
  var index = null;
  var active = -1;
  var currentItems = [];
  var catFilter = '';

  function setOffsets(){
    var h = header ? header.offsetHeight : 0;
    var j = jump ? jump.offsetHeight : 0;
    var compact = window.matchMedia('(max-width: 768px)').matches;
    document.documentElement.style.setProperty('--header-h', h + 'px');
    document.documentElement.style.setProperty('--sticky-offset', ((compact ? h : (h + j)) + 8) + 'px');
    if (jump) jump.style.top = compact ? 'auto' : (h + 'px');
    var cookieH = 24;
    if (cookie && !cookie.hidden && cookie.offsetParent !== null && cookie.offsetHeight){
      cookieH = cookie.offsetHeight + 32;
    }
    document.documentElement.style.setProperty('--float-bottom', cookieH + 'px');
  }

  function onScroll(){
    setOffsets();
    if (!floats) return;
    var y = window.scrollY || document.documentElement.scrollTop;
    var max = Math.max(0, (document.documentElement.scrollHeight - window.innerHeight));
    if (y > 280) floats.hidden = false;
    else floats.hidden = true;
    var up = floats.querySelector('[data-scroll="top"]');
    var down = floats.querySelector('[data-scroll="bottom"]');
    if (up) up.disabled = y < 40;
    if (down) down.disabled = (max - y) < 40;
  }

  if (floats){
    floats.addEventListener('click', function(e){
      var btn = e.target.closest('[data-scroll]');
      if (!btn) return;
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (btn.getAttribute('data-scroll') === 'top'){
        window.scrollTo({top: 0, behavior: reduce ? 'auto' : 'smooth'});
      } else {
        var footer = document.querySelector('.site-footer') || document.querySelector('footer');
        if (footer) footer.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'start'});
        else window.scrollTo({top: document.documentElement.scrollHeight, behavior: reduce ? 'auto' : 'smooth'});
      }
    });
  }

  window.addEventListener('scroll', onScroll, {passive: true});
  window.addEventListener('resize', setOffsets);
  setOffsets();
  onScroll();
  if (cookie){
    var mo = new MutationObserver(setOffsets);
    mo.observe(cookie, {attributes: true, attributeFilter: ['hidden']});
    cookie.addEventListener('click', function(){ setTimeout(setOffsets, 0); });
  }

  var root = document.querySelector('[data-site-search]');
  if (!root) return;
  var input = root.querySelector('.site-search-q');
  var panel = root.querySelector('.site-search-panel');
  var list = root.querySelector('.site-search-list');
  var status = root.querySelector('#site-search-status');
  var catsBox = root.querySelector('[data-search-cats]');

  function closePanel(){
    panel.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }
  function openPanel(){
    panel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function tokens(q){
    return (q || '').toLowerCase().replace(/[$,]/g, ' ').split(/\s+/).filter(Boolean);
  }

  function parsePrice(q){
    var under = q.match(/\b(?:under|below|less than|upto|up to)\s*\$?\s*(\d+)\b/i);
    var over = q.match(/\b(?:over|above|plus|more than)\s*\$?\s*(\d+)\b/i);
    var dollarUnder = q.match(/\$(\d+)\s*(?:or less|and under)?/);
    return {
      under: under ? +under[1] : null,
      over: over ? +over[1] : null
    };
  }

  function hay(item){
    return item._hay || (item._hay = (item.title + ' ' + (item.text || '') + ' ' + (item.brand || '') + ' ' + (item.categories || []).join(' ') + ' ' + (item.recipients || []).join(' ') + ' ' + (item.type || '')).toLowerCase());
  }

  function score(item, q, toks, price){
    var h = hay(item);
    var title = (item.title || '').toLowerCase();
    var s = 0;
    if (catFilter && item.type === 'gift'){
      var cats = (item.categories || []).map(function(c){ return c.toLowerCase(); });
      if (cats.indexOf(catFilter) === -1) return -1;
    } else if (catFilter && item.type === 'category'){
      if ((item.title || '').toLowerCase() !== catFilter) return -1;
      s += 80;
    } else if (catFilter && item.type !== 'gift'){
      if (h.indexOf(catFilter) === -1) return -1;
    }
    if (price.under != null || price.over != null){
      if (item.type === 'gift'){
        if (item.price == null) return -1;
        if (price.under != null && !(item.price < price.under)) return -1;
        if (price.over != null && !(item.price > price.over)) return -1;
        s += 20;
      } else if (item.type === 'guide' || item.type === 'page'){
        // keep guides that mention the budget in their title/text
        if (!/\bunder\b|\b\$?\d+/.test(h) && !toks.every(function(t){ return h.indexOf(t) !== -1; })) return -1;
      } else if (item.type !== 'category'){
        return -1;
      }
    }
    if (!toks.length && !catFilter && price.under == null && price.over == null){
      if (item.type === 'category') return 5;
      return 0;
    }
    for (var i = 0; i < toks.length; i++){
      var t = toks[i];
      if (t === 'under' || t === 'below' || t === 'over' || t === 'above' || t === 'than' || t === 'less' || t === 'more' || /^\d+$/.test(t)){
        // handled via price or still useful in titles like "under $50"
        if (h.indexOf(t) !== -1) s += 4;
        continue;
      }
      if (title === t) s += 50;
      else if (title.indexOf(t) === 0 || title.split(/\s+/).indexOf(t) !== -1) s += 28;
      else if (title.indexOf(t) !== -1) s += 16;
      else if ((item.brand || '').toLowerCase().indexOf(t) !== -1) s += 18;
      else if ((item.recipients || []).some(function(r){ return r.toLowerCase() === t || r.toLowerCase().indexOf(t) !== -1; })) s += 22;
      else if ((item.categories || []).some(function(c){ return c.toLowerCase() === t || c.toLowerCase().indexOf(t) !== -1; })) s += 14;
      else if (h.indexOf(t) !== -1) s += 8;
      else return -1;
    }
    if (item.type === 'gift' && item.earning) s += 4;
    if (item.type === 'guide') s += 3;
    if (item.type === 'brand') s += 2;
    if (item.type === 'category') s += 6;
    return s;
  }

  var engine = null, lastQ = '', lastTotal = 0;
  function adapt(it){
    var meta = it.m || '';
    if (it.t === 'gift'){
      var pr = it.oos ? 'Out of stock' : (it.p != null ? (it.pf ? 'From $' : '$') + (it.p % 1 ? it.p.toFixed(2) : it.p) : 'Check price at ' + (it.b || 'the shop'));
      meta = (it.b ? it.b + ' · ' : '') + pr;
    }
    return {type: it.t, title: it.n, url: it.u, meta: meta, categories: it.c || [], earning: !!it.e};
  }
  function inCat(it){ return (it.c || []).some(function(c){ return c.toLowerCase() === catFilter; }); }
  function search(q){
    var raw = (q || '').trim(), out = [];
    if (!engine) return out;
    if (catFilter){
      var pool = raw ? engine.search(raw).results.map(function(r){ return r.item; }) : engine.items.filter(function(it){ return it.t === 'gift'; }).sort(function(a, b){ return (b.sw || 0) - (a.sw || 0); });
      out = pool.filter(function(it){ return it.t === 'gift' && inCat(it); }).slice(0, 24).map(function(it){ return {item: adapt(it)}; });
      lastTotal = out.length; return out;
    }
    var r = engine.search(raw);
    lastTotal = r.results.length;
    return r.results.slice(0, 12).map(function(x){ return {item: adapt(x.item)}; });
  }

  function renderCats(all){
    if (!index.categories || !index.categories.length){ catsBox.hidden = true; return; }
    catsBox.hidden = false;
    catsBox.innerHTML = index.categories.map(function(c){
      var pressed = catFilter === c.toLowerCase() ? 'true' : 'false';
      return '<button type="button" data-cat="'+c.replace(/"/g,'&quot;')+'" aria-pressed="'+pressed+'">'+c+'</button>';
    }).join('');
  }

  function render(results, q){
    renderCats();
    currentItems = results.map(function(r){ return r.item; });
    active = -1;
    if (!q && !catFilter){
      list.innerHTML = '';
      status.textContent = 'Type to search gifts, guides and brands, or pick a category.';
      return;
    }
    if (!results.length){
      list.innerHTML = '';
      status.textContent = 'No quick matches. Press Enter for full search with suggestions, or try a brand, a recipient like “mom” or a budget like “under 50”.';
      return;
    }
    status.textContent = results.length + ' result' + (results.length===1?'':'s') + (catFilter ? ' in ' + catFilter : '') + '.';
    var html = '';
    var lastType = '';
    var labels = {gift:'Gifts', guide:'Guides', brand:'Brands', category:'Categories', page:'Pages'};
    results.forEach(function(r, i){
      var it = r.item;
      if (it.type !== lastType){
        html += '<li class="site-search-group" role="presentation">'+ (labels[it.type]||it.type) +'</li>';
        lastType = it.type;
      }
      var meta = it.meta || '';
      html += '<li role="presentation"><a role="option" id="ss-opt-'+i+'" class="'+(i===active?'is-active':'')+'" href="'+it.url+'"><span>'+escapeHtml(it.title)+'</span>'+(meta?'<span class="meta">'+escapeHtml(meta)+'</span>':'')+'</a></li>';
    });
    if (q && q.trim()) html += '<li role="presentation"><a role="option" id="ss-opt-all" class="site-search-all" href="/search/?q=' + encodeURIComponent(q.trim()) + '"><span>See all ' + (lastTotal > 12 ? lastTotal + ' ' : '') + 'results for “' + escapeHtml(q.trim()) + '” →</span></a></li>';
    list.innerHTML = html;
    syncActive();
  }

  function escapeHtml(t){
    return String(t).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]); });
  }

  function syncActive(){
    var links = list.querySelectorAll('a[role="option"]');
    links.forEach(function(a, i){
      if (i === active){
        a.classList.add('is-active');
        input.setAttribute('aria-activedescendant', a.id);
        a.scrollIntoView({block:'nearest'});
      } else a.classList.remove('is-active');
    });
  }

  function update(){
    if (!index) return;
    var q = input.value;
    var results = (q.trim() || catFilter) ? search(q) : [];
    if (!q.trim() && !catFilter){
      openPanel();
      render([], '');
      return;
    }
    openPanel();
    render(results, q);
  }

  function loadScript(src){
    return new Promise(function(res, rej){
      if (window.XSearch) return res();
      var sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc);
    });
  }
  function loadIndex(){
    return loadScript('/scripts/search-core.js?v=2026-11-28c').then(function(){ return window.XSearch.load(); }).then(function(e){ engine = e; index = {categories: e.categories, items: e.items}; });
  }

  input.addEventListener('focus', function(){
    if (!index){
      loadIndex().then(update).catch(function(){
        status.textContent = 'Search is unavailable right now.';
        openPanel();
      });
    } else update();
  });
  input.addEventListener('input', function(){ catFilter = ''; update(); });
  input.addEventListener('keydown', function(e){
    var links = list.querySelectorAll('a[role="option"]');
    if (e.key === 'Escape'){ closePanel(); input.blur(); return; }
    if (e.key === 'ArrowDown'){
      e.preventDefault();
      if (panel.hidden) update();
      if (links.length){ active = Math.min(links.length-1, active+1); syncActive(); }
    } else if (e.key === 'ArrowUp'){
      e.preventDefault();
      if (links.length){ active = Math.max(0, active-1); syncActive(); }
    } else if (e.key === 'Enter'){
      if (!panel.hidden && active >= 0 && links[active]){
        e.preventDefault();
        links[active].click();
      }
    }
  });
  catsBox.addEventListener('click', function(e){
    var btn = e.target.closest('button[data-cat]');
    if (!btn) return;
    var c = btn.getAttribute('data-cat').toLowerCase();
    catFilter = (catFilter === c) ? '' : c;
    // If they picked Watches, results include /watches/ plus gifts.
    update();
    input.focus();
  });
  document.addEventListener('click', function(e){
    if (!root.contains(e.target)) closePanel();
  });
})();
