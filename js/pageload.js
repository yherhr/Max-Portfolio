/* Max K Media  pageload.js
   "Watch it load": a wireframe browser on web.html that loads a small-business page
   over a simulated network. Toggle the things that decide speed (image format,
   preload, lazy loading, font loading, render-blocking script, a chat widget,
   hosting) and the waterfall, the filmstrip and the Core Web Vitals follow.
   Mount point: <div class="pl" data-pl>.

   The numbers come from a small model, not a real browser: connection set-up costs
   three round trips, transfers share the bandwidth fairly, and the page renders
   once the stylesheet and any blocking script have arrived. Thresholds are
   Google's: LCP 2.5 s / 4 s, CLS 0.1 / 0.25, INP 200 ms / 500 ms. */
(function () {
  'use strict';
  var d = document;
  var root = d.querySelector('[data-pl]');
  if (!root) return;
  var section = root.closest('.lab-sec') || root;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var NETS = [
    { name: 'Fibre', rtt: 0.02, bw: 50e6 / 8 },
    { name: '4G', rtt: 0.07, bw: 9e6 / 8 },
    { name: 'Slow 4G', rtt: 0.15, bw: 1.6e6 / 8 }   // the throttling Lighthouse uses for its mobile test
  ];
  var FONTS = ['Block', 'Swap', 'Swap, matched fallback'];
  var OPTS = [
    { k: 'avif', label: 'Images as AVIF, sized for the screen', off: 'Photos uploaded straight off the camera' },
    { k: 'preload', label: 'Hero image preloaded', off: 'Hero found late, after the CSS' },
    { k: 'lazy', label: 'Below-the-fold images lazy-loaded', off: 'Every image loads up front' },
    { k: 'dims', label: 'Image width and height set', off: 'No size on the hero, so the page jumps' },
    { k: 'defer', label: 'Scripts deferred', off: 'A script blocks rendering' },
    { k: 'nochat', label: 'No third-party chat widget', off: 'Chat widget on every page' },
    { k: 'edge', label: 'Served from an Australian edge', off: 'Cheap overseas shared hosting' }
  ];
  var BAD = { net: 2, font: 0, avif: false, preload: false, lazy: false, dims: false, defer: false, nochat: false, edge: false };
  var GOOD = { net: 2, font: 2, avif: true, preload: true, lazy: true, dims: true, defer: true, nochat: true, edge: true };
  var S = JSON.parse(JSON.stringify(BAD));
  var R = null;          // last simulation result
  var T = 0;             // playhead, seconds
  var playing = false;

  /* ---------- Simulation ---------- */
  var KB = 1024;
  var simulate = function (st) {
    var net = NETS[st.net], rtt = net.rtt, bw = net.bw;
    var ttfb = st.edge ? 0.08 : 0.75, setup = 3 * rtt + (st.edge ? 0 : 0.25);
    var heroKB = st.avif ? 70 : 1200, belowKB = st.avif ? 38 : 340;
    var res = [
      { id: 'html', label: 'HTML', kb: 32, deps: [], lat: setup + ttfb },
      { id: 'css', label: 'Stylesheet', kb: 46, deps: ['html'], lat: rtt },
      { id: 'js', label: st.defer ? 'Script (deferred)' : 'Script (blocking)', kb: 140, deps: ['html'], lat: rtt },
      { id: 'font', label: 'Two web fonts', kb: 92, deps: ['css'], lat: rtt },
      { id: 'hero', label: 'Hero image', kb: heroKB, deps: st.preload ? ['html'] : ['render'], lat: rtt },
      { id: 'below', label: st.lazy ? '6 images, on scroll' : '6 images below the fold', kb: st.lazy ? 0 : belowKB * 6, deps: ['render'], lat: rtt, skip: st.lazy },
      { id: 'chat', label: 'Chat widget', kb: st.nochat ? 0 : 480, deps: ['dcl'], lat: 3 * rtt + 0.05, skip: st.nochat }
    ];
    var by = {}; res.forEach(function (r) { by[r.id] = r; r.start = null; r.end = null; r.got = 0; });
    var marks = {};
    var t = 0, dt = 0.005;
    var ready = function (dep) {
      if (dep === 'render') return marks.render != null && marks.render <= t;
      if (dep === 'dcl') return marks.dcl != null && marks.dcl <= t;
      return by[dep].end != null;
    };
    while (t < 40) {
      // start what can start
      res.forEach(function (r) {
        if (r.skip || r.start != null) return;
        if (r.deps.every(ready)) { r.start = t; r.flow = t + r.lat; }
      });
      // share bandwidth between transfers that are past their latency
      var active = res.filter(function (r) { return r.start != null && r.end == null && t >= r.flow; });
      var share = active.length ? bw * dt / active.length : 0;
      active.forEach(function (r) {
        r.got += share;
        if (r.got >= r.kb * KB) r.end = t + dt;
      });
      // milestones
      if (marks.render == null && by.css.end != null && by.html.end != null && (st.defer || by.js.end != null)) {
        marks.render = Math.max(by.css.end, st.defer ? 0 : by.js.end + 0.12) + 0.18; // parse, style, layout
      }
      if (marks.dcl == null && by.html.end != null && by.js.end != null && marks.render != null) marks.dcl = Math.max(by.js.end + 0.08, marks.render);
      if (res.every(function (r) { return r.skip || r.end != null; }) && marks.render != null && marks.dcl != null) break;
      t += dt;
    }
    marks.fcp = marks.render;
    marks.fonts = by.font.end;
    // text paints with the fonts (block, up to the 3 s block period) or straight away in a fallback (swap)
    marks.text = st.font === 0 ? Math.min(Math.max(marks.render, by.font.end), marks.render + 3) : marks.render;
    marks.hero = by.hero.end + (st.avif ? 0.03 : 0.18); // decode
    marks.lcp = Math.max(marks.render, marks.hero);
    marks.chat = st.nochat ? null : by.chat.end + 0.25;
    var cls = (st.dims ? 0 : 0.21) + (st.font === 1 ? 0.06 : 0);
    var inp = 72 + (st.defer ? 0 : 36) + (st.nochat ? 0 : 230);
    var kb = res.reduce(function (s, r) { return s + (r.skip ? 0 : r.kb); }, 0);
    var end = Math.max.apply(null, res.map(function (r) { return r.end || 0; }).concat([marks.lcp, marks.chat || 0]));
    return { res: res, m: marks, cls: cls, inp: inp, kb: kb, end: end };
  };
  var grade = function (v, good, poor) { return v <= good ? 'good' : v <= poor ? 'ni' : 'poor'; };
  var GRADE_TXT = { good: 'Good', ni: 'Needs work', poor: 'Poor' };

  /* ---------- Markup ---------- */
  var VBW = 800, VBH = 540, PX = 20, PY = 100, PW = 760, PH = 420;
  var svg =
'<svg class="lab__svg pl__svg" viewBox="0 0 ' + VBW + ' ' + VBH + '" aria-hidden="true" focusable="false">' +
  '<defs><clipPath id="pl-view"><rect x="' + PX + '" y="' + PY + '" width="' + PW + '" height="' + PH + '"/></clipPath>' +
  '<clipPath id="pl-hero"><rect x="44" y="0" width="712" height="200" rx="4"/></clipPath></defs>' +
  '<rect class="ln" x="20" y="20" width="760" height="500" rx="12"/>' +
  '<path class="ln" d="M20 60H780M20 100H780"/>' +
  '<circle class="ln ln--soft" cx="44" cy="40" r="6"/><circle class="ln ln--soft" cx="64" cy="40" r="6"/><circle class="ln ln--soft" cx="84" cy="40" r="6"/>' +
  '<path class="ln" d="M110 60V34Q110 28 116 28H300Q306 28 306 34V60"/>' +
  '<g class="pl__spin"><circle class="pl__spinner" cx="128" cy="44" r="7"/></g>' +
  '<text class="pl__ui" x="144" y="48">Your business</text>' +
  '<path class="cn" d="M40 80L48 72M40 80L48 88M40 80H56M78 80L70 72M78 80L70 88M62 80H78"/>' +
  '<g class="pl__ctl" data-ctl="reload"><circle class="pl__hit" cx="104" cy="80" r="16"/><path class="ln" d="M110 74A9 9 0 1 0 113 82M110 70V75H115"/></g>' +
  '<rect class="ln" x="132" y="68" width="508" height="24" rx="12"/>' +
  '<path class="ln ln--thin" d="M148 79V77A4 4 0 0 1 156 77V79M146 79H158V87H146Z"/>' +
  '<text class="pl__ui" x="168" y="85">yourbusiness.com.au</text>' +
  '<g class="pl__ctl" data-ctl="net"><rect class="pl__hit" x="650" y="64" width="114" height="32"/><rect class="ln" x="654" y="68" width="106" height="24" rx="12"/>' +
    '<text class="pl__ui pl__net" x="707" y="85" text-anchor="middle" data-o="net">Slow 4G</text></g>' +
  '<rect class="pl__bg" x="' + PX + '" y="' + PY + '" width="' + PW + '" height="' + PH + '"/>' +
  '<g clip-path="url(#pl-view)"><g class="pl__page" data-o="page">' +
    '<g class="pl__nav"><rect class="pl__box" x="44" y="116" width="96" height="22" rx="3"/>' +
      '<path class="pl__bar" d="M500 127H550M570 127H620M640 127H690"/><rect class="pl__cta" x="704" y="117" width="52" height="20" rx="10"/></g>' +
    '<g class="pl__herog" data-o="herog">' +
      '<rect class="pl__ph" x="44" y="0" width="712" height="200" rx="4" data-o="heroph"/>' +
      '<path class="pl__phx" d="M44 0L756 200M756 0L44 200" data-o="herox"/>' +
      '<g clip-path="url(#pl-hero)"><image class="pl__img" data-o="heroimg" x="44" y="-86" width="712" height="373" preserveAspectRatio="xMidYMid slice"/></g>' +
    '</g>' +
    '<g class="pl__text" data-o="text">' +
      '<path class="pl__h" data-o="h1" d="M44 0H470M44 30H360"/>' +
      '<g data-o="para"><path class="pl__p" d="M44 0H700M44 18H690M44 36H640M44 54H520"/>' +
      '<rect class="pl__cta" x="44" y="76" width="140" height="34" rx="17"/></g>' +
    '</g>' +
    '<g data-o="cards">' +
      '<rect class="pl__card" x="44" y="0" width="224" height="150" rx="4"/><rect class="pl__card" x="288" y="0" width="224" height="150" rx="4"/><rect class="pl__card" x="532" y="0" width="224" height="150" rx="4"/>' +
    '</g>' +
  '</g></g>' +
  '<g class="pl__chat" data-o="chat"><rect x="690" y="440" width="70" height="60" rx="30"/><path d="M712 462H738M712 472H730"/></g>' +
  '<text class="pl__clock" x="760" y="512" text-anchor="end" data-o="clock">0.0 s</text>' +
'</svg>';

  var toggles = OPTS.map(function (o) {
    return '<li><button type="button" class="pl__tg" data-k="' + o.k + '" aria-pressed="false"><span class="pl__box2" aria-hidden="true"></span>' +
      '<span><b>' + o.label + '</b><small data-off="' + o.k + '">' + o.off + '</small></span></button></li>';
  }).join('');
  root.innerHTML =
    '<div class="pl__left">' +
      '<figure class="lab__stage pl__stage">' + svg + '</figure>' +
      '<div class="pl__transport">' +
        '<button type="button" class="btn btn--solid pl__play" data-play><svg class="icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg><span>Load the page</span></button>' +
        '<label class="vh" for="pl-scrub">Time</label><input class="pl__scrub" id="pl-scrub" type="range" min="0" max="1000" value="0">' +
      '</div>' +
      '<div class="pl__fall" data-fall aria-hidden="true"></div>' +
    '</div>' +
    '<div class="pl__panel">' +
      '<div class="lab__block"><p class="lab__lab">Start from</p><div class="lab__chips">' +
        '<button type="button" data-preset="bad" aria-pressed="true">A typical small-business site</button>' +
        '<button type="button" data-preset="good" aria-pressed="false">How I build</button></div></div>' +
      '<div class="lab__block"><p class="lab__lab">Network</p><div class="lab__seg pl__seg" role="group" aria-label="Network">' +
        NETS.map(function (n, i) { return '<button type="button" data-net="' + i + '" aria-pressed="false">' + n.name + '</button>'; }).join('') + '</div></div>' +
      '<div class="lab__block"><p class="lab__lab">Web fonts</p><div class="lab__seg pl__seg" role="group" aria-label="Web fonts">' +
        FONTS.map(function (n, i) { return '<button type="button" data-font="' + i + '" aria-pressed="false">' + n + '</button>'; }).join('') + '</div></div>' +
      '<ul class="pl__tgs">' + toggles + '</ul>' +
      '<div class="pl__vitals" data-vitals aria-live="polite"></div>' +
      '<p class="lab__note" data-note></p>' +
    '</div>';

  var $ = function (s) { return root.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var o = {}; $$('[data-o]').forEach(function (el) { o[el.getAttribute('data-o')] = el; });
  var heroSrc = 'img/photos/bronze-nissan-gt-r-street-japan-640.jpg';

  /* ---------- Paint the browser at time T ---------- */
  var fmtS = function (s) { return s == null ? '-' : s.toFixed(1) + ' s'; };
  var paint = function () {
    if (!R) return;
    var m = R.m, t = T;
    var rendered = t >= m.render;
    var heroIn = t >= m.hero;
    root.querySelector('.pl__svg').classList.toggle('is-loading', t < R.end && t > 0);
    o.page.style.opacity = rendered ? 1 : 0;
    // layout: without width/height the hero takes no space until it arrives, then shoves everything down
    var heroH = (S.dims || heroIn) ? 200 : 0;
    var y = 150;
    o.herog.setAttribute('transform', 'translate(0 ' + y + ')');
    o.heroph.setAttribute('height', heroH);
    o.herox.style.display = heroH && !heroIn ? '' : 'none';
    o.heroph.style.display = heroH ? '' : 'none';
    o.heroimg.style.opacity = heroIn ? 1 : 0;
    y += heroH + (heroH ? 26 : 10);
    // text: invisible until the fonts (block), or a fallback that may be wider (swap)
    var fontsIn = t >= m.fonts;
    var textShown = t >= m.text;
    var fallback = textShown && !fontsIn;
    var wide = fallback && S.font === 1;
    o.text.setAttribute('transform', 'translate(0 ' + y + ')');
    o.text.classList.toggle('is-fallback', fallback);
    o.text.style.opacity = textShown ? 1 : 0;
    o.h1.setAttribute('d', wide ? 'M44 0H520M44 30H410M44 60H200' : 'M44 0H470M44 30H360');
    o.para.setAttribute('transform', 'translate(0 ' + (wide ? 86 : 58) + ')');
    o.cards.setAttribute('transform', 'translate(0 ' + (y + (wide ? 86 : 58) + 136) + ')');
    o.cards.classList.toggle('is-in', !S.lazy && R.res[5].end != null && t >= R.res[5].end);
    o.chat.style.display = m.chat != null && t >= m.chat ? '' : 'none';
    o.clock.textContent = t.toFixed(1) + ' s';
    // waterfall playhead
    var ph = root.querySelector('.pl__head');
    if (ph) ph.style.left = (t / scale * 100) + '%';
    var sc = $('#pl-scrub'); if (d.activeElement !== sc) sc.value = Math.round(t / scale * 1000);
  };

  /* ---------- Waterfall and vitals ---------- */
  var scale = 10;
  var drawFall = function () {
    scale = Math.max(3, Math.ceil(R.end + 0.5));
    var rows = R.res.map(function (r) {
      if (r.skip) return '<div class="pl__row is-skip"><span class="pl__rl">' + r.label + '</span><span class="pl__track"><i class="pl__none">not loaded</i></span></div>';
      var a = r.start / scale * 100, b = (r.flow - r.start) / scale * 100, c = (r.end - r.flow) / scale * 100;
      return '<div class="pl__row"><span class="pl__rl">' + r.label + ' <em>' + (r.kb >= 1024 ? (r.kb / 1024).toFixed(1) + ' MB' : r.kb + ' KB') + '</em></span>' +
        '<span class="pl__track"><i class="pl__wait" style="left:' + a + '%;width:' + b + '%"></i><i class="pl__dl pl__dl--' + r.id + '" style="left:' + (a + b) + '%;width:' + Math.max(0.4, c) + '%"></i></span></div>';
    }).join('');
    var mk = function (cls, t, lab) { return '<i class="pl__mark ' + cls + (t / scale > 0.6 ? ' is-flip' : '') + '" style="left:' + (t / scale * 100) + '%"><b>' + lab + ' ' + t.toFixed(1) + ' s</b></i>'; };
    var ticks = '';
    var step = scale > 12 ? 2 : 1;
    for (var s = 0; s <= scale; s += step) ticks += '<i style="left:' + (s / scale * 100) + '%">' + s + ' s</i>';
    $('[data-fall]').innerHTML = rows +
      '<div class="pl__axis"><span class="pl__rl"></span><span class="pl__track pl__ticks">' + ticks + '</span></div>' +
      '<div class="pl__over"><span class="pl__rl"></span><span class="pl__track">' + mk('pl__mark--fcp', R.m.fcp, 'FCP') + mk('pl__mark--lcp', R.m.lcp, 'LCP') + '<i class="pl__head"></i></span></div>';
  };
  var drawVitals = function () {
    var g1 = grade(R.m.lcp, 2.5, 4), g2 = grade(R.cls, 0.1, 0.25), g3 = grade(R.inp, 200, 500);
    var v = function (name, full, val, g) {
      return '<div class="pl__v pl__v--' + g + '"><dt><abbr title="' + full + '">' + name + '</abbr></dt><dd><b>' + val + '</b><span>' + GRADE_TXT[g] + '</span></dd></div>';
    };
    var w = R.kb >= 1024 ? (R.kb / 1024).toFixed(1) + ' MB' : Math.round(R.kb) + ' KB';
    $('[data-vitals]').innerHTML = '<dl class="pl__vgrid">' +
      v('LCP', 'Largest Contentful Paint: when the main image or heading has loaded', R.m.lcp.toFixed(1) + ' s', g1) +
      v('CLS', 'Cumulative Layout Shift: how much the page jumps while it loads', R.cls.toFixed(2), g2) +
      v('INP', 'Interaction to Next Paint: how quickly a tap gets a response', Math.round(R.inp) + ' ms', g3) +
      '</dl><p class="pl__weight">First paint ' + R.m.fcp.toFixed(1) + ' s, page weight ' + w + ' on ' + NETS[S.net].name + '.</p>';
    var pass = g1 === 'good' && g2 === 'good' && g3 === 'good';
    var tips = [];
    if (!S.avif) tips.push('the photos are camera originals');
    if (!S.dims) tips.push('the hero has no size, so the page jumps');
    if (!S.defer) tips.push('a script blocks the first paint');
    if (!S.nochat) tips.push('the chat widget slows every tap');
    if (!S.edge) tips.push('the server is overseas');
    $('[data-note]').textContent = pass
      ? 'Passes all three Core Web Vitals: fast to show, steady while it loads, quick to respond. That is the bar to clear before a site goes live.'
      : 'Fails Core Web Vitals' + (tips.length ? ': ' + tips.slice(0, 3).join(', ') + '.' : '.') + ' Google uses these numbers in ranking, and visitors on phones feel every second.';
  };
  var syncPanel = function () {
    $$('[data-net]').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-net') === S.net ? 'true' : 'false'); });
    $$('[data-font]').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-font') === S.font ? 'true' : 'false'); });
    $$('[data-k]').forEach(function (b) { b.setAttribute('aria-pressed', S[b.getAttribute('data-k')] ? 'true' : 'false'); });
    var isBad = JSON.stringify(S) === JSON.stringify(BAD), isGood = JSON.stringify(S) === JSON.stringify(GOOD);
    $$('[data-preset]').forEach(function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-preset') === 'bad' ? isBad : isGood) ? 'true' : 'false'); });
    o.net.textContent = NETS[S.net].name;
  };
  var recompute = function (autoplay) {
    R = simulate(S);
    syncPanel(); drawFall(); drawVitals();
    if (autoplay) play(); else { T = R.end; paint(); }
  };

  /* ---------- Playback ---------- */
  var raf = null, t0 = 0;
  var play = function () {
    cancelAnimationFrame(raf);
    if (reduce) { T = R.end; paint(); return; }
    playing = true; T = 0; t0 = performance.now();
    var rate = R.end > 8 ? 3 : R.end > 4 ? 2 : 1;
    $('[data-play] span').textContent = rate > 1 ? 'Playing at ' + rate + '\u00d7 speed' : 'Load the page';
    if (!heroLoaded) { o.heroimg.setAttribute('href', heroSrc); heroLoaded = true; }
    var step = function (now) {
      T = Math.min(R.end, (now - t0) / 1000 * rate);
      paint();
      if (T < R.end) raf = requestAnimationFrame(step); else { playing = false; raf = null; $('[data-play] span').textContent = 'Load it again'; }
    };
    raf = requestAnimationFrame(step);
  };
  var heroLoaded = false;

  /* ---------- Wiring ---------- */
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.hasAttribute('data-k')) { var k = b.getAttribute('data-k'); S[k] = !S[k]; recompute(true); }
    else if (b.hasAttribute('data-net')) { S.net = +b.getAttribute('data-net'); recompute(true); }
    else if (b.hasAttribute('data-font')) { S.font = +b.getAttribute('data-font'); recompute(true); }
    else if (b.hasAttribute('data-preset')) { S = JSON.parse(JSON.stringify(b.getAttribute('data-preset') === 'good' ? GOOD : BAD)); recompute(true); }
    else if (b.hasAttribute('data-play')) play();
  });
  $$('.pl__ctl').forEach(function (g) {
    g.addEventListener('click', function () {
      if (g.getAttribute('data-ctl') === 'net') { S.net = (S.net + 1) % NETS.length; recompute(true); } else play();
    });
  });
  $('#pl-scrub').addEventListener('input', function (e) {
    cancelAnimationFrame(raf); playing = false;
    if (!heroLoaded) { o.heroimg.setAttribute('href', heroSrc); heroLoaded = true; }
    T = Math.min(R.end, e.target.value / 1000 * scale); paint();
  });

  section.classList.add('is-ready');
  recompute(false);
  T = 0; paint();
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); play(); }
    }, { threshold: 0.35 });
    io.observe($('.pl__stage'));
  } else play();
})();
