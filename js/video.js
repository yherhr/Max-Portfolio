/* Max K Media  video.js
   "Frame rate and shutter": a wireframe field monitor on video.html that renders a
   tracking shot of a car live, frame by frame, at the frame rate and shutter angle
   you pick. Motion blur is real (sub-frame samples across the open shutter), the
   wheel spokes alias the way they do on camera, slow motion is the shooting rate
   conformed to the timeline, and 50 Hz mains lighting flickers unless the shutter
   is a multiple of 1/100 s. Mount point: <div class="vid" data-vid>. */
(function () {
  'use strict';
  var d = document;
  var root = d.querySelector('[data-vid]');
  if (!root || !window.HTMLCanvasElement) return;
  var section = root.closest('.lab-sec') || root;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var FPS = [24, 25, 30, 50, 60, 120];
  var ANG = [45, 90, 180, 270, 360];
  var TL = [25, 50];
  var S = { fps: 1, ang: 2, tl: 0, kmh: 30, track: true, mains: false, paused: reduce, t: 0, frame: 0 };

  var shutterS = function () { return (ANG[S.ang] / 360) / FPS[S.fps]; };
  var fracTxt = function (sec) {
    var den = 1 / sec;
    return Math.abs(den - Math.round(den)) < 0.05 ? '1/' + Math.round(den) : '1/' + den.toFixed(1);
  };

  /* ---------- Markup ---------- */
  var VB = { w: 800, h: 520 };
  var SCR = { x: 74, y: 92, w: 528, h: 297 }; // 16:9
  var pct = function (v, of) { return (v / of * 100).toFixed(3) + '%'; };
  var btn = function (name, x, y, w, label) {
    return '<g class="vid__ctl" data-ctl="' + name + '"><rect class="vid__hit" x="' + (x - 4) + '" y="' + (y - 6) + '" width="' + (w + 8) + '" height="36"/>' +
      '<rect class="ln" x="' + x + '" y="' + y + '" width="' + w + '" height="24" rx="5"/>' +
      '<text class="vid__print" x="' + (x + w / 2) + '" y="' + (y + 16) + '" text-anchor="middle">' + label + '</text></g>';
  };
  var svg =
'<svg class="lab__svg vid__svg" viewBox="0 0 ' + VB.w + ' ' + VB.h + '" aria-hidden="true" focusable="false">' +
  // sunhood
  '<path class="ln ln--soft" d="M56 74L30 34H646L620 74"/><path class="cn" d="M30 34L56 74M646 34L620 74M43 54H633"/>' +
  // body
  '<rect class="ln" x="50" y="70" width="700" height="390" rx="18"/>' +
  '<rect class="cn" x="62" y="82" width="676" height="366" rx="10"/>' +
  '<rect class="ln" x="' + (SCR.x - 6) + '" y="' + (SCR.y - 6) + '" width="' + (SCR.w + 12) + '" height="' + (SCR.h + 12) + '" rx="4"/>' +
  // cold shoe + 1/4-20 mounts
  '<rect class="ln" x="370" y="460" width="60" height="10" rx="2"/><circle class="ln ln--soft" cx="400" cy="70" r="6"/>' +
  // side panel
  '<text class="vid__wm" x="628" y="110">MAX K <tspan>MEDIA</tspan></text>' +
  '<g class="vid__ctl" data-ctl="rec"><circle class="vid__hit" cx="688" cy="160" r="30"/><circle class="ln" cx="688" cy="160" r="22"/><circle class="vid__recdot" cx="688" cy="160" r="9"/></g>' +
  '<text class="vid__print" x="688" y="204" text-anchor="middle">PLAY</text>' +
  '<g class="vid__ctl" data-ctl="jog"><circle class="vid__hit" cx="688" cy="282" r="46"/><circle class="ln" cx="688" cy="282" r="40"/><circle class="cn" cx="688" cy="282" r="30"/>' +
    '<g class="vid__knob"><path class="ln" d="M688 250V262"/></g><circle class="ln ln--soft" cx="688" cy="282" r="10"/></g>' +
  '<text class="vid__print" x="688" y="340" text-anchor="middle">SPEED</text>' +
  '<g class="vid__ctl" data-ctl="step"><rect class="vid__hit" x="648" y="356" width="80" height="36"/><rect class="ln" x="652" y="362" width="72" height="24" rx="5"/>' +
    '<path class="ln ln--thin" d="M676 368V380M682 368L692 374L682 380Z"/></g>' +
  // bottom row
  btn('fps', 74, 410, 74, 'FPS') + btn('ang', 158, 410, 74, 'ANGLE') + btn('tl', 242, 410, 74, 'TIMELINE') +
  btn('light', 326, 410, 74, 'LIGHT') + btn('cam', 410, 410, 74, 'CAMERA') + btn('frz', 494, 410, 74, 'FREEZE') +
  '<circle class="vid__tally" cx="612" cy="422" r="4"/>' +
'</svg>';

  var seg = function (key, arr, fmt, label) {
    return '<div class="lab__block"><p class="lab__lab">' + label + '</p><div class="lab__seg vid__seg" role="group" aria-label="' + label + '">' +
      arr.map(function (v, n) { return '<button type="button" data-' + key + '="' + n + '" aria-pressed="false">' + fmt(v) + '</button>'; }).join('') + '</div></div>';
  };
  root.innerHTML =
    '<figure class="lab__stage vid__stage"><div class="vid__dev">' + svg +
      '<canvas class="vid__cv" style="left:' + pct(SCR.x, VB.w) + ';top:' + pct(SCR.y, VB.h) + ';width:' + pct(SCR.w, VB.w) + ';height:' + pct(SCR.h, VB.h) + '"></canvas>' +
    '</div><figcaption class="vid__cap" data-cap>The buttons on the monitor work too. Hover to see what each one does.</figcaption></figure>' +
    '<div class="vid__panel">' +
      seg('fps', FPS, function (v) { return v + 'p'; }, 'Shooting frame rate') +
      seg('ang', ANG, function (v) { return v + '°'; }, 'Shutter angle') +
      seg('tl', TL, function (v) { return v + 'p'; }, 'Timeline') +
      '<div class="lab__block"><p class="lab__lab"><label for="vid-speed">Car speed</label><span data-kmh></span></p>' +
        '<input class="vid__range" id="vid-speed" type="range" min="0" max="120" step="5" value="30"></div>' +
      '<div class="lab__block"><p class="lab__lab">Camera and light</p><div class="lab__chips">' +
        '<button type="button" data-tg="track" aria-pressed="true">Tracking the car</button>' +
        '<button type="button" data-tg="mains" aria-pressed="false">50 Hz mains lighting</button>' +
        '<button type="button" data-tg="paused" aria-pressed="false">Freeze</button>' +
      '</div></div>' +
      '<dl class="vid__read">' +
        '<div><dt>Shutter speed</dt><dd data-r="sh"></dd></div>' +
        '<div><dt>Plays back at</dt><dd data-r="pb"></dd></div>' +
        '<div><dt>Blur per frame</dt><dd data-r="bl"></dd></div>' +
        '<div><dt>Wheel looks like</dt><dd data-r="wh"></dd></div>' +
      '</dl>' +
      '<p class="lab__note vid__note" data-note aria-live="polite"></p>' +
    '</div>';

  var $ = function (s) { return root.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var cv = $('.vid__cv'), ctx = cv.getContext('2d');
  var cs = getComputedStyle(d.documentElement);
  var C = {
    leaf: cs.getPropertyValue('--leaf').trim() || '#9DB98A',
    hot: cs.getPropertyValue('--leaf-hot').trim() || '#B8CFA6',
    amber: cs.getPropertyValue('--amber').trim() || '#D9A24A',
    bone: cs.getPropertyValue('--bone').trim() || '#EDE8DF',
    smoke: cs.getPropertyValue('--smoke').trim() || '#979B8C'
  };

  /* ---------- Scene (in metres; the frame is 6 m wide) ---------- */
  var WHEEL_R = 0.33, SPOKES = 5, FRAME_M = 6.4, CAR_M = 4.2;
  var poleSpacing = 3.2;
  var dims = { w: 0, h: 0, k: 1 };
  var resize = function () {
    var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!r.width) return;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    dims.w = cv.width; dims.h = cv.height; dims.k = cv.width / FRAME_M;
    draw(true);
  };

  // brightness of a 50 Hz-lit scene integrated over [t0, t0 + exp]. Light output follows sin^2 at 100 Hz.
  var lightAvg = function (t0, exp) {
    var n = 24, sum = 0;
    for (var i = 0; i < n; i++) { var t = t0 + exp * (i + 0.5) / n; var s = Math.sin(2 * Math.PI * 50 * t); sum += s * s; }
    return sum / n; // whole cycles average exactly 0.5
  };

  var scenePaint = function (ts, alpha) {
    // ts: source time in seconds. Everything is line art to match the wireframe.
    var v = S.kmh / 3.6;                 // m/s
    var carX = v * ts;                   // metres travelled
    var k = dims.k, H = dims.h, W = dims.w;
    var ground = H * 0.74;
    var camX = S.track ? carX - (FRAME_M - CAR_M) / 2 : 0; // camera follows the car, or stays locked off
    ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(1.2, W / 420);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // far hills (slow parallax)
    ctx.strokeStyle = C.smoke;
    ctx.beginPath();
    var par = 0.15;
    for (var x = 0; x <= W; x += W / 40) {
      var wx = (x / k + camX * par);
      var y = H * 0.42 - Math.sin(wx * 0.9) * H * 0.05 - Math.sin(wx * 0.37 + 1) * H * 0.06;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // fence posts and rail (full speed)
    ctx.strokeStyle = C.smoke;
    var first = Math.floor(camX / poleSpacing) - 1;
    for (var p = first; p < first + FRAME_M / poleSpacing + 3; p++) {
      var px = (p * poleSpacing - camX) * k;
      ctx.beginPath(); ctx.moveTo(px, ground - H * 0.02); ctx.lineTo(px, ground - H * 0.26); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, ground - H * 0.2); ctx.lineTo(W, ground - H * 0.2); ctx.moveTo(0, ground - H * 0.12); ctx.lineTo(W, ground - H * 0.12); ctx.stroke();
    // road and dashes
    ctx.strokeStyle = C.leaf;
    ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(W, ground); ctx.stroke();
    ctx.strokeStyle = C.smoke;
    var dash = 2.2, gap = 2.6;
    var d0 = Math.floor(camX / (dash + gap)) - 1;
    for (var q = d0; q < d0 + FRAME_M / (dash + gap) + 3; q++) {
      var dx = (q * (dash + gap) - camX) * k;
      ctx.beginPath(); ctx.moveTo(dx, H * 0.88); ctx.lineTo(dx + dash * k, H * 0.88); ctx.stroke();
    }
    // car (profile, 4.2 m long)
    var cx = (carX - camX) * k;
    var wrap = (FRAME_M + 4.6) * k;
    if (!S.track) cx = ((cx % wrap) + wrap) % wrap - 4.4 * k; // locked off: the car drives through and comes round again
    var Lm = 4.2 * k, rW = WHEEL_R * k, wy = ground - rW;
    ctx.strokeStyle = C.bone;
    ctx.lineWidth = Math.max(1.6, W / 300);
    ctx.beginPath();
    ctx.moveTo(cx, wy - 0.05 * k);
    ctx.lineTo(cx, wy - 0.55 * k);
    ctx.quadraticCurveTo(cx + 0.1 * k, wy - 0.72 * k, cx + 0.9 * k, wy - 0.74 * k);
    ctx.lineTo(cx + 1.45 * k, wy - 1.16 * k);
    ctx.lineTo(cx + 2.75 * k, wy - 1.16 * k);
    ctx.lineTo(cx + 3.45 * k, wy - 0.78 * k);
    ctx.quadraticCurveTo(cx + Lm, wy - 0.72 * k, cx + Lm, wy - 0.4 * k);
    ctx.lineTo(cx + Lm, wy - 0.05 * k);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 1.55 * k, wy - 0.76 * k); ctx.lineTo(cx + 1.62 * k, wy - 1.1 * k); ctx.lineTo(cx + 2.68 * k, wy - 1.1 * k); ctx.lineTo(cx + 3.2 * k, wy - 0.78 * k); ctx.closePath(); ctx.stroke();
    // wheels: spokes rotate with distance travelled
    var ang = carX / WHEEL_R;
    [0.85, 3.4].forEach(function (off) {
      var wx = cx + off * k;
      ctx.strokeStyle = C.bone;
      ctx.beginPath(); ctx.arc(wx, wy, rW, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(wx, wy, rW * 0.62, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = C.amber;
      for (var sp = 0; sp < SPOKES; sp++) {
        var a = ang + sp * 2 * Math.PI / SPOKES;
        ctx.beginPath(); ctx.moveTo(wx + Math.cos(a) * rW * 0.14, wy + Math.sin(a) * rW * 0.14);
        ctx.lineTo(wx + Math.cos(a) * rW * 0.6, wy + Math.sin(a) * rW * 0.6); ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  };

  /* ---------- Frame rendering ---------- */
  var frameOf = function (realT) {
    // which source frame is on screen: timeline frames tick at TL fps, each one is the next source frame
    return Math.floor(realT * TL[S.tl]);
  };
  var lastDrawn = -1;
  var draw = function (force) {
    if (!dims.w) return;
    var f = S.frame;
    if (f === lastDrawn && !force) return;
    lastDrawn = f;
    var fps = FPS[S.fps], exp = shutterS();
    var t0 = f / fps;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = S.mains ? '#0B0D09' : '#10140E';
    ctx.fillRect(0, 0, dims.w, dims.h);
    // motion blur: average N sub-frame samples across the open shutter
    var v = S.kmh / 3.6, moveM = v * exp; // metres the car moves while the shutter is open
    var n = Math.max(1, Math.min(18, Math.ceil(moveM * dims.k / 3)));
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < n; i++) scenePaint(t0 + exp * (n === 1 ? 0 : i / (n - 1)), 1 / n * 1.35);
    ctx.globalCompositeOperation = 'source-over';
    // 50 Hz flicker, rolling shutter bands: each row starts its exposure a little later
    if (S.mains) {
      // brightness per band, relative to the peak a 100 Hz light can give: darker bands only
      // 0.5 is the average over whole cycles, so a flicker-free shutter darkens nothing
      var rows = 18, readout = 1 / 60;
      for (var r = 0; r < rows; r++) {
        var b = lightAvg(t0 + readout * r / rows, exp);
        var dark = flickerFree() ? 0 : Math.max(0, Math.min(0.8, 1 - b / 0.5));
        if (dark > 0.01) { ctx.fillStyle = 'rgba(0,0,0,' + dark.toFixed(3) + ')'; ctx.fillRect(0, dims.h * r / rows, dims.w, dims.h / rows + 1); }
      }
    }
    // on-screen display
    var fs = Math.max(11, dims.w / 46);
    ctx.font = '600 ' + fs + 'px "Hanken Grotesk", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, dims.w, fs * 1.9); ctx.fillRect(0, dims.h - fs * 1.9, dims.w, fs * 1.9);
    ctx.fillStyle = C.bone;
    ctx.textBaseline = 'middle';
    var tc = function (frames) {
      var ff = frames % fps, s = Math.floor(frames / fps), p = function (x) { return ('0' + x).slice(-2); };
      return p(Math.floor(s / 3600)) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60) + ':' + ('00' + ff).slice(-(fps > 99 ? 3 : 2));
    };
    ctx.textAlign = 'left';
    ctx.fillText(fps + 'p   ' + ANG[S.ang] + '°   ' + fracTxt(exp), fs * 0.8, fs * 0.95);
    ctx.textAlign = 'right';
    ctx.fillText(S.paused ? 'FROZEN' : (fps > TL[S.tl] ? 'S&Q ' + Math.round(TL[S.tl] / fps * 100) + '%' : 'PLAY'), dims.w - fs * 0.8, fs * 0.95);
    ctx.textAlign = 'left';
    ctx.fillText('TC ' + tc(f), fs * 0.8, dims.h - fs * 0.95);
    ctx.textAlign = 'right';
    ctx.fillText((S.track ? 'TRACKING' : 'LOCKED OFF') + '   ' + S.kmh + ' KM/H', dims.w - fs * 0.8, dims.h - fs * 0.95);
  };

  /* ---------- Readouts ---------- */
  var setText = function (el, t) { if (el && el.textContent !== t) el.textContent = t; };
  var apparentSpin = function () {
    // degrees the wheel turns between frames, folded into one spoke gap (72 degrees): what the eye sees
    var v = S.kmh / 3.6, fps = FPS[S.fps];
    if (!v) return { txt: 'Still', per: 0 };
    var deg = (v / WHEEL_R) * (180 / Math.PI) / fps;
    var gap = 360 / SPOKES;
    var m = ((deg % gap) + gap) % gap;
    if (m > gap / 2) m -= gap;
    var exp = shutterS(), smear = (v / WHEEL_R) * (180 / Math.PI) * exp;
    if (smear > gap * 0.9) return { txt: 'A blur', per: m };
    if (Math.abs(m) < 2) return { txt: 'Standing still', per: m };
    if (m < 0) return { txt: 'Spinning backwards', per: m };
    return { txt: Math.abs(m) < gap * 0.2 ? 'Turning slowly' : 'Turning forwards', per: m };
  };
  var flickerFree = function () {
    var exp = shutterS(), k = exp * 100;
    return Math.abs(k - Math.round(k)) < 0.02 && Math.round(k) >= 1;
  };
  var refresh = function () {
    var fps = FPS[S.fps], exp = shutterS();
    $$('[data-fps]').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-fps') === S.fps ? 'true' : 'false'); });
    $$('[data-ang]').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-ang') === S.ang ? 'true' : 'false'); });
    $$('[data-tl]').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-tl') === S.tl ? 'true' : 'false'); });
    $$('[data-tg]').forEach(function (b) { b.setAttribute('aria-pressed', S[b.getAttribute('data-tg')] ? 'true' : 'false'); });
    setText($('[data-kmh]'), S.kmh + ' km/h');
    setText($('[data-r="sh"]'), fracTxt(exp) + ' s');
    var pb = TL[S.tl] / fps;
    setText($('[data-r="pb"]'), pb >= 0.999 ? (pb > 1.001 ? Math.round(pb * 100) + '% (sped up)' : 'Real time') : Math.round(pb * 100) + '% (slow motion)');
    var blurM = (S.kmh / 3.6) * exp;
    setText($('[data-r="bl"]'), S.track ? (blurM * 100).toFixed(0) + ' cm of background' : (blurM * 100).toFixed(0) + ' cm of car');
    setText($('[data-r="wh"]'), apparentSpin().txt);
    $('.vid__knob').setAttribute('transform', 'rotate(' + (S.kmh / 120 * 300 - 150) + ' 688 282)');
    root.querySelector('.vid__svg').classList.toggle('is-play', !S.paused);
    var notes = [];
    if (ANG[S.ang] === 180) notes.push('180° is the classic look: a shutter of half the frame time gives the motion blur audiences read as natural.');
    else if (ANG[S.ang] < 180) notes.push('A narrow shutter freezes each frame. Crisp, but motion turns choppy and staccato.');
    else notes.push('A wide shutter smears movement. Dreamy, and handy in low light.');
    if (fps > TL[S.tl]) notes.push(fps + 'p on a ' + TL[S.tl] + 'p timeline plays at ' + Math.round(TL[S.tl] / fps * 100) + '% speed.');
    else if (fps < TL[S.tl]) notes.push('Shooting slower than the timeline speeds the action up. Rarely what you want.');
    else if (fps === 24 && TL[S.tl] === 25) notes.push('24p on a 25p timeline plays 4% fast.');
    var sp = apparentSpin();
    if (sp.txt === 'Spinning backwards' || sp.txt === 'Standing still') notes.push('That is the wagon-wheel effect: the spokes move almost exactly one gap per frame.');
    if (S.mains) notes.push(flickerFree() ? 'No flicker: ' + fracTxt(exp) + ' s catches whole cycles of the 100 Hz pulse from 50 Hz mains lights.' :
      'Flicker: Australian mains is 50 Hz, so lights pulse 100 times a second. ' + fracTxt(exp) + ' s catches part cycles. Use 1/50 or 1/100.');
    setText($('[data-note]'), notes.join(' '));
    draw(true);
  };

  /* ---------- Loop ---------- */
  var raf = null, t0 = null, base = 0, visible = false, inView = false;
  var loop = function (now) {
    raf = null;
    if (!visible || S.paused) return;
    if (t0 === null) { t0 = now; base = S.frame; }
    var f = base + frameOf((now - t0) / 1000);
    if (f !== S.frame) { S.frame = f; draw(); }
    raf = requestAnimationFrame(loop);
  };
  var go = function () { if (!raf && visible && !S.paused) { t0 = null; raf = requestAnimationFrame(loop); } };
  var stop = function () { if (raf) cancelAnimationFrame(raf); raf = null; t0 = null; };

  /* ---------- Controls ---------- */
  var cycle = function (key, arr, dir) { S[key] = (S[key] + (dir || 1) + arr.length) % arr.length; };
  var setPaused = function (p) { S.paused = p; if (p) stop(); else go(); refresh(); };
  var act = function (name, back) {
    var dir = back ? -1 : 1;
    switch (name) {
      case 'fps': cycle('fps', FPS, dir); break;
      case 'ang': cycle('ang', ANG, dir); break;
      case 'tl': cycle('tl', TL, dir); break;
      case 'light': S.mains = !S.mains; break;
      case 'cam': S.track = !S.track; break;
      case 'frz': case 'rec': setPaused(!S.paused); return;
      case 'jog': S.kmh = (S.kmh + 10 * dir + 130) % 130; $('#vid-speed').value = S.kmh; break;
      case 'step': if (!S.paused) { setPaused(true); } S.frame += 1; draw(true); return;
    }
    stop(); go(); refresh();
  };
  var CAPS = {
    fps: 'FPS: cycles the shooting frame rate. Shift-click goes back.', ang: 'ANGLE: cycles the shutter angle.',
    tl: 'TIMELINE: the frame rate of the edit. Faster footage on a slower timeline becomes slow motion.',
    light: 'LIGHT: daylight, or a workshop lit by 50 Hz mains.', cam: 'CAMERA: track alongside the car, or lock off and let it pass.',
    frz: 'FREEZE: hold the current frame to look at the blur.', rec: 'PLAY: start or freeze playback.',
    jog: 'SPEED dial: click to add 10 km/h, Shift-click to take it off.', step: 'Step forward one frame.'
  };
  var capEl = $('[data-cap]'), idle = capEl.textContent;
  $$('.vid__ctl').forEach(function (g) {
    var name = g.getAttribute('data-ctl');
    g.addEventListener('pointerenter', function () { setText(capEl, CAPS[name]); g.classList.add('is-over'); });
    g.addEventListener('pointerleave', function () { g.classList.remove('is-over'); });
    g.addEventListener('click', function (e) {
      setText(capEl, CAPS[name]);
      g.classList.remove('is-hit'); void g.getBoundingClientRect(); g.classList.add('is-hit');
      setTimeout(function () { g.classList.remove('is-hit'); }, 300);
      act(name, e.shiftKey);
    });
  });
  $('.vid__stage').addEventListener('pointerleave', function () { setText(capEl, idle); });
  $$('[data-fps]').forEach(function (b) { b.addEventListener('click', function () { S.fps = +b.getAttribute('data-fps'); stop(); go(); refresh(); }); });
  $$('[data-ang]').forEach(function (b) { b.addEventListener('click', function () { S.ang = +b.getAttribute('data-ang'); refresh(); }); });
  $$('[data-tl]').forEach(function (b) { b.addEventListener('click', function () { S.tl = +b.getAttribute('data-tl'); stop(); go(); refresh(); }); });
  $$('[data-tg]').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-tg');
      if (k === 'paused') { setPaused(!S.paused); return; }
      S[k] = !S[k]; refresh();
    });
  });
  $('#vid-speed').addEventListener('input', function (e) { S.kmh = +e.target.value; refresh(); });

  /* ---------- Start ---------- */
  section.classList.add('is-ready');
  if (window.ResizeObserver) new ResizeObserver(resize).observe(cv); else window.addEventListener('resize', resize);
  resize();
  refresh();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      inView = en[0].isIntersecting;
      visible = inView && !d.hidden;
      if (visible) go(); else stop();
    }, { threshold: 0.1 }).observe(cv);
    d.addEventListener('visibilitychange', function () { visible = inView && !d.hidden; if (visible) go(); else stop(); });
  } else { visible = true; go(); }
})();
