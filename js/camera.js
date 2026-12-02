/* Max K Media  camera.js
   The interactive wireframe camera on photography.html.
   Mount point: <div class="cam" data-cam>. The section stays hidden until this
   file runs, so a blocked script leaves no dead controls on the page.

   The drawing follows the rear layout of a full-frame mirrorless body (off-centre
   EVF hump, mode and exposure-compensation dials on the right of the top plate,
   control wheel, joystick). No make or model is named anywhere.

   Every button and dial drawn on the camera works, and each one has an
   equivalent real <button> in the panel beside it. The SVG is aria-hidden;
   keyboard and screen-reader users get the panel, pointer users get both. */
(function () {
  'use strict';
  var d = document;
  var root = d.querySelector('[data-cam]');
  if (!root || !d.createElementNS) return;
  var section = root.closest('.cam-sec') || root;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Exposure tables (third stops) ---------- */
  var AP = [1.4, 1.6, 1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22];
  // index i: time = 2^(-i/3) s, i = 0 is 1 second
  var SH = ['1"', '0.8"', '0.6"', '0.5"', '0.4"', '0.3"', '1/4', '1/5', '1/6', '1/8', '1/10', '1/13', '1/15', '1/20',
    '1/25', '1/30', '1/40', '1/50', '1/60', '1/80', '1/100', '1/125', '1/160', '1/200', '1/250', '1/320', '1/400',
    '1/500', '1/640', '1/800', '1/1000', '1/1250', '1/1600', '1/2000', '1/2500', '1/3200', '1/4000', '1/5000',
    '1/6400', '1/8000'];
  var ISO = [100, 200, 400, 800, 1600, 3200, 6400, 12800];
  var HANDHELD = 18; // 1/60
  var MODES = [
    { key: 'AUTO', label: 'Auto', name: 'Auto',
      hint: 'Auto: the camera picks everything. Quick, but it cannot know what the photograph is for.' },
    { key: 'P', label: 'P', name: 'Program',
      hint: 'Program: the camera pairs aperture and shutter speed. You keep ISO and exposure compensation.' },
    { key: 'A', label: 'A', name: 'Aperture priority',
      hint: 'Aperture priority: you set the aperture, the camera sets the shutter speed. Common for portraits and product.' },
    { key: 'S', label: 'S', name: 'Shutter priority',
      hint: 'Shutter priority: you set the shutter speed, the camera sets the aperture. Common for sport, to freeze movement.' },
    { key: 'M', label: 'M', name: 'Manual',
      hint: 'Manual: you set all three and read the meter. The standard for studio work and controlled light.' }
  ];
  // Which values the camera owns in each mode
  var AUTO_KEYS = [{ ap: 1, sh: 1, iso: 1, ev: 1 }, { ap: 1, sh: 1 }, { sh: 1 }, { ap: 1 }, { ev: 1 }];
  // ev: scene brightness at ISO 100. fy: vertical focus of the crop, 0 top to 1 bottom.
  var SCENES = [
    { name: 'Golden hour', src: 'img/photos/white-nissan-skyline-r34-coupe-golden-hour-640.jpg', w: 640, h: 427, fy: 0.5, ev: 12 },
    { name: 'Workshop', src: 'img/photos/red-classic-holden-detailing-studio-640.jpg', w: 640, h: 960, fy: 0.5, ev: 8 },
    { name: 'Fight night', src: 'img/photos/fighter-cage-corner-between-rounds-640.jpg', w: 640, h: 960, fy: 0.36, ev: 7 },
    { name: 'Studio', src: 'img/photos/model-seated-studio-black-tee-track-pants-640.jpg', w: 640, h: 800, fy: 0.56, ev: 9 }
  ];

  var S = {
    mode: 0, scene: 0, j: 12, i: 21, k: 0, c: 0, // c: exposure compensation in thirds, -9..9
    info: true, grid: true, mag: false, ael: false, burst: false,
    shots: [], busy: false, review: false
  };

  /* ---------- Exposure maths ---------- */
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var av = function (j) { return 1 + j / 3; };
  var compOf = function (st) { return AUTO_KEYS[st.mode].ev ? 0 : st.c / 3; };
  var offsetOf = function (st) { return (SCENES[st.scene].ev + st.k) - (av(st.j) + st.i / 3); };
  var program = function (target) { // target = EV the settings must add up to, at the current ISO
    for (var j = 12; j >= 6; j--) {
      var i = Math.round(3 * (target - av(j)));
      if (i >= 21) {
        while (i > 39 && j < AP.length - 1) { j++; i = Math.round(3 * (target - av(j))); }
        return { j: j, i: clamp(i, 0, 39) };
      }
    }
    return { j: 6, i: clamp(Math.round(3 * (target - av(6))), 0, 39) };
  };
  var solve = function () {
    if (S.ael && S.mode !== 4) return; // AE lock holds whatever was metered
    var ev = SCENES[S.scene].ev, target = ev + S.k - compOf(S), r;
    if (S.mode === 0) {
      // Auto: f/5.6 opening to f/2.8, then raise ISO, until the shutter is 1/125 or faster
      for (var k = 0; k < ISO.length; k++) {
        r = program(ev + k);
        if (r.i >= 21 || k === ISO.length - 1) { S.k = k; S.j = r.j; S.i = r.i; return; }
      }
    } else if (S.mode === 1) {
      r = program(target); S.j = r.j; S.i = r.i;
    } else if (S.mode === 2) {
      S.i = clamp(Math.round(3 * (target - av(S.j))), 0, 39);
    } else if (S.mode === 3) {
      S.j = clamp(Math.round(3 * (target - S.i / 3 - 1)), 0, AP.length - 1);
    }
  };
  var fmtEv = function (o) {
    var r = Math.round(o * 3) / 3;
    if (Math.abs(r) < 0.05) return '0.0';
    return (r > 0 ? '+' : '−') + Math.abs(r).toFixed(1);
  };
  var shTxt = function (i) { return SH[i] + (i < 6 ? ' s' : ''); };

  /* ---------- Geometry ---------- */
  var SX = 70, SY = 206, SW = 360, SH_ = 240;       // rear screen
  var MC = 372, MH = 50;                            // on-screen meter: centre, half-width (3 stops)
  var MODE_GAP = 42, EV_GAP = 40;

  var knurl = function (x0, x1, y0, y1, step) {
    var s = '';
    for (var x = x0; x <= x1; x += step) s += '<line x1="' + x + '" y1="' + y0 + '" x2="' + x + '" y2="' + y1 + '"/>';
    return s;
  };
  var meterTicks = function () {
    var s = '';
    for (var n = -9; n <= 9; n++) {
      var x = (MC + n * (MH / 9)).toFixed(1), tall = n % 3 === 0;
      s += '<line x1="' + x + '" y1="' + (tall ? 424 : 427) + '" x2="' + x + '" y2="432"/>';
    }
    return s;
  };
  var modeLetters = MODES.map(function (m, n) {
    return '<text x="' + (470 + n * MODE_GAP) + '" y="146" text-anchor="middle" data-ml="' + n + '">' + m.key + '</text>';
  }).join('');
  var evLabels = '';
  for (var c = -9; c <= 9; c++) {
    evLabels += '<text x="' + (704 + (c + 9) * EV_GAP) + '" y="145" text-anchor="middle" data-el="' + c + '">' +
      (c === 0 ? '0' : (c > 0 ? '+' : '−') + (Math.abs(c) / 3).toFixed(1).replace('.0', '')) + '</text>';
  }
  var rect = function (cls, x, y, w, h, extra) {
    return '<rect' + (cls ? ' class="' + cls + '"' : '') + ' x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (extra || '') + '/>';
  };
  var pill = function (name, x, y, w, label) {
    return '<g class="cam__ctl" data-ctl="' + name + '">' + rect('cam__hit', x - 4, y - 6, w + 8, 30) +
      rect('ln', x, y, w, 18, ' rx="9"') +
      '<text class="cam__print" x="' + (x + w / 2) + '" y="' + (y + 12.5) + '" text-anchor="middle">' + label + '</text></g>';
  };
  var full = function (cls, extra) { return rect(cls, SX, SY, SW, SH_, extra); };

  var svg =
'<svg class="cam__svg" viewBox="0 14 800 486" aria-hidden="true" focusable="false">' +
'<defs>' +
  '<clipPath id="cam-clip-screen">' + rect('', SX, SY, SW, SH_, ' rx="4"') + '</clipPath>' +
  '<clipPath id="cam-clip-mode"><rect x="425" y="129" width="90" height="25"/></clipPath>' +
  '<clipPath id="cam-clip-ev"><rect x="665" y="127" width="78" height="25"/></clipPath>' +
  '<clipPath id="cam-clip-rd"><rect x="601" y="173" width="98" height="16" rx="5"/></clipPath>' +
  '<clipPath id="cam-clip-fd"><rect x="559" y="150" width="62" height="9"/></clipPath>' +
  '<filter id="cam-fx" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">' +
    '<feGaussianBlur id="cam-blur" stdDeviation="0 0"/>' +
    '<feComponentTransfer>' +
      '<feFuncR id="cam-fr" type="gamma" amplitude="1" exponent="1" offset="0"/>' +
      '<feFuncG id="cam-fg" type="gamma" amplitude="1" exponent="1" offset="0"/>' +
      '<feFuncB id="cam-fb" type="gamma" amplitude="1" exponent="1" offset="0"/>' +
    '</feComponentTransfer>' +
  '</filter>' +
  '<filter id="cam-noise" x="0" y="0" width="100%" height="100%">' +
    '<feTurbulence id="cam-turb" type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="3" stitchTiles="stitch"/>' +
    '<feColorMatrix type="saturate" values="0"/>' +
  '</filter>' +
  '<radialGradient id="cam-vig" cx="50%" cy="50%" r="72%"><stop offset="50%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="1"/></radialGradient>' +
'</defs>' +

/* Callouts: technical-drawing labels, cropped off on small screens */
'<g class="cam__callouts">' +
  '<text x="270" y="42" text-anchor="middle">VIEWFINDER</text><path class="cam__lead" d="M270 50V78"/><circle class="cam__pin" cx="270" cy="78" r="2.5"/>' +
  '<text x="470" y="42" text-anchor="middle">MODE</text><path class="cam__lead" d="M470 50V114"/><circle class="cam__pin" cx="470" cy="114" r="2.5"/>' +
  '<text x="590" y="42" text-anchor="middle">SHUTTER</text><path class="cam__lead" d="M590 50V121"/><circle class="cam__pin" cx="590" cy="121" r="2.5"/>' +
  '<text x="704" y="42" text-anchor="middle">EXP. COMP</text><path class="cam__lead" d="M704 50V112"/><circle class="cam__pin" cx="704" cy="112" r="2.5"/>' +
  '<path class="cn" d="M40 476V492M760 476V492M40 484H286M514 484H760"/>' +
  '<text x="400" y="488" text-anchor="middle">REAR VIEW, HIDDEN EDGES DASHED</text>' +
'</g>' +

/* Body */
'<g class="cam__body">' +
  '<path class="ln" d="M58 160H172L200 104L214 90H326L340 104L368 160H742Q760 160 760 178V440Q760 462 738 462H62Q40 462 40 440V178Q40 160 58 160Z"/>' +
  '<path class="cn" d="M200 104H340"/>' +
  '<rect class="cn" x="52" y="172" width="696" height="280" rx="14"/>' +
  '<path class="ln ln--soft" d="M712 212Q744 250 746 330"/>' +
  '<path class="ln" d="M40 186L30 192V204L40 210M760 186L770 192V204L760 210"/>' +
  '<rect class="ln" x="238" y="82" width="64" height="8" rx="1"/><path class="cn" d="M244 86H296"/>' +
  '<rect class="ln" x="212" y="100" width="116" height="66" rx="14"/>' +
  '<rect class="ln ln--soft" x="230" y="112" width="80" height="30" rx="5"/>' +
  '<rect class="ln ln--soft" x="258" y="150" width="24" height="6" rx="2"/>' +
  '<text class="cam__wm" x="454" y="447">MAX K <tspan>MEDIA</tspan></text>' +
  '<rect class="ln" x="62" y="198" width="376" height="256" rx="8"/>' +
'</g>' +

/* Top plate, right: mode dial, shutter + power collar, hidden front dial, EV comp dial */
'<g class="cam__ctl" data-ctl="mode">' +
  '<rect class="cam__hit" x="418" y="106" width="104" height="54"/>' +
  '<ellipse class="ln" cx="470" cy="126" rx="46" ry="9"/>' +
  '<ellipse class="ln ln--soft" cx="470" cy="126" rx="10" ry="3"/>' +
  '<path class="ln" d="M424 126V154A46 7 0 0 0 516 154V126"/>' +
  '<g clip-path="url(#cam-clip-mode)"><g class="cam__modes">' + modeLetters + '</g></g>' +
'</g>' +
'<g class="cam__ctl" data-ctl="fire">' +
  '<ellipse class="cam__hit" cx="590" cy="134" rx="34" ry="18"/>' +
  '<ellipse class="ln" cx="590" cy="140" rx="26" ry="6"/>' +
  '<path class="ln" d="M564 140V146M616 140V146M613 141L630 135L632 141"/>' +
  '<g class="cam__release">' +
    '<ellipse class="ln" cx="590" cy="128" rx="15" ry="4"/>' +
    '<path class="ln" d="M575 128V135A15 4 0 0 0 605 135V128"/>' +
  '</g>' +
'</g>' +
'<g class="cam__ctl" data-ctl="ap">' +
  '<rect class="cam__hit" x="552" y="148" width="76" height="16"/>' +
  '<rect class="cn" x="558" y="149" width="64" height="11" rx="3"/>' +
  '<g clip-path="url(#cam-clip-fd)"><g class="cam__knurl cam__knurl--hidden" data-knurl="ap">' + knurl(552, 628, 150, 159, 6) + '</g></g>' +
'</g>' +
'<g class="cam__ctl" data-ctl="ev">' +
  '<rect class="cam__hit" x="660" y="104" width="88" height="56"/>' +
  '<ellipse class="ln" cx="704" cy="124" rx="40" ry="9"/>' +
  '<path class="ln" d="M664 124V154A40 7 0 0 0 744 154V124"/>' +
  '<g clip-path="url(#cam-clip-ev)"><g class="cam__evs">' + evLabels + '</g></g>' +
'</g>' +

/* Back, top row: C3, MENU, AF-ON, AEL, rear dial, movie */
pill('c3', 66, 176, 30, 'C3') +
pill('menu', 104, 176, 46, 'MENU') +
pill('afon', 456, 186, 50, 'AF-ON') +
pill('ael', 516, 186, 40, 'AEL') +
'<g class="cam__ctl" data-ctl="sh">' +
  '<rect class="cam__hit" x="594" y="166" width="112" height="30"/>' +
  '<rect class="ln" x="600" y="172" width="100" height="18" rx="6"/>' +
  '<g clip-path="url(#cam-clip-rd)"><g class="cam__knurl" data-knurl="sh">' + knurl(594, 706, 173, 189, 6) + '</g></g>' +
'</g>' +
'<g class="cam__ctl" data-ctl="movie"><circle class="cam__hit" cx="728" cy="196" r="16"/><circle class="ln" cx="728" cy="196" r="10"/><circle class="cam__rec" cx="728" cy="196" r="4"/></g>' +

/* Joystick, Fn */
'<g class="cam__ctl" data-ctl="joy"><circle class="cam__hit" cx="530" cy="256" r="22"/><circle class="ln" cx="530" cy="256" r="16"/><circle class="ln ln--soft" cx="530" cy="256" r="7"/></g>' +
'<g class="cam__ctl" data-ctl="fn"><circle class="cam__hit" cx="660" cy="252" r="20"/><circle class="ln" cx="660" cy="252" r="14"/><text class="cam__print" x="660" y="256" text-anchor="middle">Fn</text></g>' +

/* Control wheel: top DISP, right ISO, left drive, centre button */
'<circle class="ln" cx="600" cy="352" r="52"/><circle class="cn" cx="600" cy="352" r="40"/>' +
'<g class="cam__ctl" data-ctl="disp"><circle class="cam__hit" cx="600" cy="318" r="15"/><text class="cam__print" x="600" y="322" text-anchor="middle">DISP</text></g>' +
'<g class="cam__ctl" data-ctl="iso"><circle class="cam__hit" cx="634" cy="352" r="15"/><text class="cam__print" x="634" y="356" text-anchor="middle">ISO</text></g>' +
'<g class="cam__ctl" data-ctl="drive"><circle class="cam__hit" cx="566" cy="352" r="15"/>' +
  '<path class="ln ln--thin" d="M560 346H570V356H560ZM563 343H573V353"/></g>' +
'<g class="cam__ctl" data-ctl="centre"><circle class="cam__hit" cx="600" cy="352" r="17"/><circle class="ln" cx="600" cy="352" r="16"/></g>' +

/* Trash (C4), play, access lamp */
'<g class="cam__ctl" data-ctl="trash"><circle class="cam__hit" cx="544" cy="426" r="17"/><circle class="ln" cx="544" cy="426" r="11"/>' +
  '<path class="ln ln--thin" d="M539 422H549M541 422V431H547V422M542 422V420H546V422"/></g>' +
'<g class="cam__ctl" data-ctl="play"><circle class="cam__hit" cx="656" cy="426" r="17"/><circle class="ln" cx="656" cy="426" r="11"/>' +
  '<path class="ln ln--thin" d="M653 421L661 426L653 431Z"/></g>' +
'<circle class="cam__led" cx="716" cy="434" r="3.5"/>' +

/* Rear screen */
'<g class="cam__ctl cam__screen" data-ctl="screen" clip-path="url(#cam-clip-screen)">' +
  full('', ' fill="#050604"') +
  '<g class="cam__live">' +
    '<g class="cam__zoom"><g class="cam__sway"><image class="cam__img" preserveAspectRatio="none" filter="url(#cam-fx)"/></g></g>' +
    full('cam__vig', ' fill="url(#cam-vig)" opacity="0"') +
    full('cam__grain', ' filter="url(#cam-noise)" opacity="0"') +
    '<g class="cam__grid"><path d="M190 206V446M310 206V446M70 286H430M70 366H430"/></g>' +
    '<g class="cam__af"><path d="M-22 -8V-16H-12M12 -16H22V-8M22 8V16H12M-12 16H-22V8"/></g>' +
    '<g class="cam__osd">' +
      '<rect x="78" y="214" width="44" height="18" rx="3" class="cam__badge"/>' +
      '<text class="cam__t cam__t--badge" x="100" y="227" text-anchor="middle" data-o="mode">AUTO</text>' +
      '<text class="cam__t" x="130" y="227" data-o="scene">GOLDEN HOUR</text>' +
      '<text class="cam__t cam__t--amber" x="292" y="227" text-anchor="end" data-o="flags"></text>' +
      '<text class="cam__t" x="384" y="227" text-anchor="end" data-o="left">[999]</text>' +
      '<rect class="cam__batt" x="392" y="217" width="22" height="11" rx="2"/><rect class="cam__batt-nub" x="414" y="220" width="3" height="5"/>' +
      '<rect class="cam__batt-fill" x="394" y="219" width="15" height="7"/>' +
      '<rect class="cam__bar" x="' + SX + '" y="412" width="' + SW + '" height="34"/>' +
      '<text class="cam__t cam__t--big" x="80" y="435" data-o="sh">1/125</text>' +
      '<text class="cam__t cam__t--big" x="146" y="435" data-o="ap">F5.6</text>' +
      '<text class="cam__t cam__t--big" x="198" y="435" data-o="iso">ISO 100</text>' +
      '<g class="cam__scale">' + meterTicks() +
        '<text x="' + (MC - MH) + '" y="443" text-anchor="middle">−3</text><text x="' + (MC + MH) + '" y="443" text-anchor="middle">+3</text></g>' +
      '<path class="cam__needle" d="M-5 -6H5L0 1Z"/>' +
    '</g>' +
    '<g class="cam__recosd"><circle cx="86" cy="250" r="5"/><text class="cam__t" x="96" y="254" data-o="rec">REC 00:00:00</text></g>' +
    '<g class="cam__rev">' +
      '<rect class="cam__bar" x="' + SX + '" y="' + SY + '" width="' + SW + '" height="30"/>' +
      '<path class="cam__rev-play" d="M80 214L90 221L80 228Z"/>' +
      '<text class="cam__t" x="98" y="226" data-o="rev-frame">FRAME 0001</text>' +
      '<text class="cam__t" x="420" y="226" text-anchor="end" data-o="rev-ev">0.0 EV</text>' +
      '<rect class="cam__bar" x="' + SX + '" y="416" width="' + SW + '" height="30"/>' +
      '<text class="cam__t" x="80" y="436" data-o="rev-set">1/125  F5.6  ISO 100</text>' +
    '</g>' +
  '</g>' +
  '<g class="cam__msg"><rect x="90" y="307" width="320" height="38" rx="4"/><text class="cam__t" x="250" y="331" text-anchor="middle" data-o="msg"></text></g>' +
  full('cam__curtain') +
'</g>' +
full('ln', ' rx="4" fill="none"') +
'</svg>';

  var minus = '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14"/></svg>';
  var plus = '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>';
  var step = function (k, label, less, more) {
    return '<div class="cam__step" data-k="' + k + '"><span class="cam__lab">' + label + '</span>' +
      '<span class="cam__ctlrow"><button type="button" class="cam__btn" data-k="' + k + '" data-d="-1" aria-label="' + less + '">' + minus + '</button>' +
      '<output class="cam__val" data-v="' + k + '"></output>' +
      '<button type="button" class="cam__btn" data-k="' + k + '" data-d="1" aria-label="' + more + '">' + plus + '</button></span>' +
      '<span class="cam__auto">' + (k === 'ev' ? 'Not used in this mode' : 'Set by camera') + '</span></div>';
  };
  var toggle = function (key, label) {
    return '<button type="button" data-tg="' + key + '" aria-pressed="false">' + label + '</button>';
  };
  var panel =
'<div class="cam__panel">' +
  '<div class="cam__block"><p class="cam__lab" id="cam-scene-l">Scene</p>' +
    '<div class="cam__chips" role="group" aria-labelledby="cam-scene-l">' +
      SCENES.map(function (s, n) { return '<button type="button" data-scene="' + n + '" aria-pressed="false">' + s.name + '</button>'; }).join('') +
    '</div></div>' +
  '<div class="cam__block"><p class="cam__lab" id="cam-mode-l">Mode</p>' +
    '<div class="cam__seg" role="group" aria-labelledby="cam-mode-l">' +
      MODES.map(function (m, n) { return '<button type="button" data-mode="' + n + '" aria-pressed="false" aria-label="' + m.name + '">' + m.label + '</button>'; }).join('') +
    '</div><p class="cam__hint" data-hint></p></div>' +
  '<div class="cam__block cam__steps">' +
    step('ap', 'Aperture', 'Open up the aperture (smaller f-number)', 'Stop down the aperture (larger f-number)') +
    step('sh', 'Shutter speed', 'Slower shutter speed', 'Faster shutter speed') +
    step('iso', 'ISO', 'Lower ISO', 'Higher ISO') +
    step('ev', 'Exposure comp', 'Less exposure compensation', 'More exposure compensation') +
  '</div>' +
  '<div class="cam__block"><p class="cam__lab">Meter <span class="cam__evtxt" data-evtxt>0.0</span></p>' +
    '<div class="cam__meter" aria-hidden="true"><span class="cam__meter-mid"></span><span class="cam__meter-dot" data-meter></span></div>' +
    '<p class="cam__note" data-note aria-live="polite"></p></div>' +
  '<div class="cam__block"><p class="cam__lab" id="cam-tg-l">Drive and display</p>' +
    '<div class="cam__chips cam__chips--sm" role="group" aria-labelledby="cam-tg-l">' +
      toggle('burst', 'Burst') + toggle('grid', 'Grid') + toggle('info', 'Info') + toggle('mag', 'Magnify') + toggle('ael', 'AE lock') +
    '</div></div>' +
  '<div class="cam__fire-row"><button type="button" class="btn btn--solid cam__fire" data-fire>Take the shot</button>' +
    '<button type="button" class="btn btn--ghost cam__play" data-play>Review last</button></div>' +
  '<p class="cam__count" data-count aria-live="polite">No frames taken yet.</p>' +
'</div>';

  root.innerHTML =
    '<figure class="cam__stage">' + svg +
    '<figcaption class="cam__cap" data-cap>Hover over or tap the buttons and dials on the camera. They all work.</figcaption></figure>' + panel;

  /* ---------- Element refs ---------- */
  var $ = function (sel) { return root.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); };
  var svgEl = $('.cam__svg');
  var img = $('.cam__img');
  var blur = d.getElementById('cam-blur');
  var funcs = ['cam-fr', 'cam-fg', 'cam-fb'].map(function (id) { return d.getElementById(id); });
  var turb = d.getElementById('cam-turb');
  var o = {};
  $$('[data-o]').forEach(function (el) { o[el.getAttribute('data-o')] = el; });
  var capEl = $('[data-cap]'), noteEl = $('[data-note]'), hintEl = $('[data-hint]'), countEl = $('[data-count]');
  var AF_POINTS = [[0.5, 0.5], [1 / 3, 1 / 3], [2 / 3, 1 / 3], [2 / 3, 0.62], [1 / 3, 0.62]];
  var afIdx = 0;
  var af = { x: SX + SW / 2, y: SY + SH_ / 2 };

  /* ---------- Render ---------- */
  var setText = function (el, t) { if (el && el.textContent !== t) el.textContent = t; };
  var place = function (sc) {
    var w = SW * 1.06, h = w * sc.h / sc.w;
    var y = clamp(SY + SH_ / 2 - h * sc.fy, SY + SH_ + 8 - h, SY - 8);
    img.setAttribute('x', (SX - (w - SW) / 2).toFixed(1));
    img.setAttribute('y', y.toFixed(1));
    img.setAttribute('width', w.toFixed(1));
    img.setAttribute('height', h.toFixed(1));
  };
  var loaded = false;
  var paintImage = function (st) {
    var sc = SCENES[st.scene];
    if (loaded && img.getAttribute('href') !== sc.src) img.setAttribute('href', sc.src);
    place(sc);
    var off = offsetOf(st);
    // A tone curve rather than a straight gain: over washes to white, under sinks to black,
    // without the posterised blotches a linear multiply gives on an 8-bit JPEG.
    var ex = off > 0 ? Math.pow(2, -off * 0.55) : Math.pow(2, -off * 0.35);
    var amp = off > 0 ? 1 + Math.min(off, 4) * 0.12 : Math.pow(2, off * 0.75);
    funcs.forEach(function (f) { f.setAttribute('exponent', ex.toFixed(3)); f.setAttribute('amplitude', amp.toFixed(3)); });
    var b = st.i < HANDHELD ? Math.min(7, (HANDHELD - st.i) / 3 * 1.6 + 0.8) : 0;
    blur.setAttribute('stdDeviation', b.toFixed(2) + ' ' + (b * 0.35).toFixed(2));
    $('.cam__grain').setAttribute('opacity', [0, 0.05, 0.09, 0.14, 0.2, 0.27, 0.35, 0.44][st.k]);
    $('.cam__vig').setAttribute('opacity', (Math.max(0, (12 - st.j) / 12) * 0.55).toFixed(2));
    return off;
  };

  var render = function () {
    var last = S.shots[S.shots.length - 1];
    var shown = S.review && last ? last : S;
    var off = paintImage(shown);
    var liveOff = offsetOf(S);
    var auto = AUTO_KEYS[S.mode];

    // On-screen display
    setText(o.mode, MODES[S.mode].key);
    setText(o.scene, S.mag ? 'MAGNIFIED' : SCENES[S.scene].name.toUpperCase());
    setText(o.flags, [S.burst ? 'BURST' : '', S.ael && S.mode !== 4 ? 'AEL' : ''].filter(Boolean).join('  '));
    setText(o.left, '[' + (999 - S.shots.length) + ']');
    setText(o.sh, SH[S.i]);
    setText(o.ap, 'F' + AP[S.j]);
    setText(o.iso, 'ISO ' + ISO[S.k]);
    var needle = $('.cam__needle');
    needle.setAttribute('transform', 'translate(' + (MC + clamp(liveOff, -3, 3) * (MH / 3)).toFixed(1) + ' 422)');
    needle.classList.toggle('is-off', Math.abs(liveOff - compOf(S)) > 0.5);
    svgEl.classList.toggle('is-grid', S.grid);
    svgEl.classList.toggle('is-clean', !S.info);
    svgEl.classList.toggle('is-review', S.review);
    $('.cam__af').setAttribute('transform', 'translate(' + af.x.toFixed(1) + ' ' + af.y.toFixed(1) + ')');
    $('.cam__zoom').setAttribute('transform', S.mag && !S.review
      ? 'translate(' + af.x.toFixed(1) + ' ' + af.y.toFixed(1) + ') scale(2.5) translate(' + (-af.x).toFixed(1) + ' ' + (-af.y).toFixed(1) + ')'
      : 'translate(0 0)');
    if (S.review && last) {
      setText(o['rev-frame'], 'FRAME ' + ('000' + last.n).slice(-4) + '  ' + SCENES[last.scene].name.toUpperCase());
      setText(o['rev-ev'], fmtEv(off) + ' EV');
      setText(o['rev-set'], SH[last.i] + '   F' + AP[last.j] + '   ISO ' + ISO[last.k]);
    }

    // Dials
    $$('[data-ml]').forEach(function (t) { t.classList.toggle('is-on', +t.getAttribute('data-ml') === S.mode); });
    $('.cam__modes').style.transform = 'translateX(' + (-S.mode * MODE_GAP) + 'px)';
    $$('[data-el]').forEach(function (t) { t.classList.toggle('is-on', +t.getAttribute('data-el') === S.c); });
    $('.cam__evs').style.transform = 'translateX(' + (-(S.c + 9) * EV_GAP) + 'px)';
    $('[data-knurl="ap"]').setAttribute('transform', 'translate(' + ((S.j * 2) % 6) + ' 0)');
    $('[data-knurl="sh"]').setAttribute('transform', 'translate(' + ((S.i * 2) % 6) + ' 0)');
    root.querySelector('[data-ctl="ael"]').classList.toggle('is-lit', S.ael);
    root.querySelector('[data-ctl="drive"]').classList.toggle('is-lit', S.burst);
    root.querySelector('[data-ctl="c3"]').classList.toggle('is-lit', S.mag);

    // Panel
    $$('[data-scene]').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-scene') === S.scene ? 'true' : 'false'); });
    $$('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-mode') === S.mode ? 'true' : 'false'); });
    $$('[data-tg]').forEach(function (b) { b.setAttribute('aria-pressed', S[b.getAttribute('data-tg')] ? 'true' : 'false'); });
    setText(hintEl, MODES[S.mode].hint);
    setText($('[data-v="ap"]'), 'f/' + AP[S.j]);
    setText($('[data-v="sh"]'), shTxt(S.i));
    setText($('[data-v="iso"]'), String(ISO[S.k]));
    setText($('[data-v="ev"]'), auto.ev ? '0.0' : fmtEv(S.c / 3));
    [['ap', S.j, 0, AP.length - 1], ['sh', S.i, 0, 39], ['iso', S.k, 0, ISO.length - 1], ['ev', S.c, -9, 9]].forEach(function (r) {
      var isAuto = !!auto[r[0]];
      root.querySelector('.cam__step[data-k="' + r[0] + '"]').classList.toggle('is-auto', isAuto);
      $$('.cam__btn[data-k="' + r[0] + '"]').forEach(function (b) {
        var dir = +b.getAttribute('data-d');
        b.disabled = isAuto || (dir < 0 ? r[1] <= r[2] : r[1] >= r[3]);
      });
    });
    setText($('[data-evtxt]'), fmtEv(liveOff) + ' EV');
    var dot = $('[data-meter]');
    dot.style.left = (50 + clamp(liveOff, -3, 3) / 3 * 50) + '%';
    dot.classList.toggle('is-off', Math.abs(liveOff - compOf(S)) > 0.5);
    setText(noteEl, advise(liveOff));
    $('[data-play]').disabled = !last;
  };

  var advise = function (off) {
    var out = [], r = Math.round(off * 3) / 3, ev = Math.abs(r).toFixed(1), comp = compOf(S);
    if (comp && Math.abs(r - comp) <= 0.4) out.push('Exposure compensation of ' + fmtEv(comp) + ': deliberately ' + (comp > 0 ? 'brighter' : 'darker') + ' than the meter.');
    else if (r > 0.4) out.push('Overexposed by ' + ev + ' stops, so the highlights clip to white.');
    else if (r < -0.4) out.push('Underexposed by ' + ev + ' stops' + (S.k < ISO.length - 1 || S.j > 0 ? '.' : ', even wide open at the highest ISO.'));
    else out.push('Well exposed.');
    if (S.ael && S.mode !== 4) out.push('AE lock is holding the metered exposure.');
    else if (S.i < HANDHELD) out.push('At ' + shTxt(S.i) + ' handheld, expect blur from camera shake.');
    else if (S.k >= 4) out.push('ISO ' + ISO[S.k] + ' adds visible grain.');
    else if (S.j <= 6) out.push('f/' + AP[S.j] + ' gives shallow depth of field: sharp subject, soft background.');
    else if (S.j >= 18) out.push('f/' + AP[S.j] + ' keeps front to back sharp, at the cost of light.');
    return out.join(' ');
  };

  /* ---------- Actions ---------- */
  var timers = {};
  var later = function (key, fn, ms) { clearTimeout(timers[key]); timers[key] = setTimeout(fn, ms); };
  var flashCtl = function (name) {
    var g = root.querySelector('[data-ctl="' + name + '"]');
    if (!g) return;
    g.classList.remove('is-hit'); void g.getBoundingClientRect(); g.classList.add('is-hit');
    later('hit-' + name, function () { g.classList.remove('is-hit'); }, 320);
  };
  var flashRow = function (k) {
    var row = root.querySelector('.cam__step[data-k="' + k + '"]');
    if (!row) return;
    row.classList.add('is-flash');
    later('row-' + k, function () { row.classList.remove('is-flash'); }, 700);
  };
  var say = function (t, ms) {
    setText(o.msg, t);
    svgEl.classList.add('is-msg');
    later('msg', function () { svgEl.classList.remove('is-msg'); }, ms || 1800);
  };
  var leaveReview = function () { if (S.review) { S.review = false; clearTimeout(timers.review); } };
  var CTL_OF = { ap: 'ap', sh: 'sh', iso: 'iso', ev: 'ev' };

  var setMode = function (m) {
    leaveReview();
    S.mode = (m + MODES.length) % MODES.length;
    solve(); render(); flashCtl('mode');
  };
  var setScene = function (n) {
    leaveReview();
    S.scene = (n + SCENES.length) % SCENES.length;
    solve(); render();
    if (S.ael && S.mode !== 4) say('AE LOCK: EXPOSURE HELD', 1300);
  };
  var stepK = function (k, dir, wrap) {
    leaveReview();
    if (AUTO_KEYS[S.mode][k]) {
      var manualEv = k === 'ev' && S.mode === 4;
      var who = { ap: 'aperture', sh: 'shutter speed', iso: 'ISO', ev: 'exposure compensation' }[k];
      var use = { ap: 'A or M', sh: 'S or M', iso: 'P, A, S or M', ev: 'P, A or S' }[k];
      setText(noteEl, manualEv
        ? 'In manual you set the exposure directly, so exposure compensation does nothing. Switch to P, A or S to use it.'
        : 'In ' + MODES[S.mode].name.toLowerCase() + ' the camera sets the ' + who + '. Switch to ' + use + ' to set it yourself.');
      say(manualEv ? 'NO EXP. COMP IN MANUAL' : who.toUpperCase() + ' IS ON AUTO', 1400);
      flashRow(k); flashCtl(CTL_OF[k]);
      return;
    }
    var key = { ap: 'j', sh: 'i', iso: 'k', ev: 'c' }[k];
    var lo = k === 'ev' ? -9 : 0;
    var hi = { ap: AP.length - 1, sh: 39, iso: ISO.length - 1, ev: 9 }[k];
    var v = S[key] + dir;
    if (wrap) v = v > hi ? lo : v < lo ? hi : v;
    S[key] = clamp(v, lo, hi);
    solve(); render(); flashRow(k); flashCtl(CTL_OF[k]);
  };
  var setToggle = function (key) {
    leaveReview();
    S[key] = !S[key];
    if (key === 'ael' && !S.ael) solve();
    render();
    flashCtl({ burst: 'drive', grid: 'menu', info: 'disp', mag: 'c3', ael: 'ael' }[key]);
    say({
      burst: S.burst ? 'DRIVE: CONTINUOUS' : 'DRIVE: SINGLE SHOT',
      grid: S.grid ? 'GRID LINES ON' : 'GRID LINES OFF',
      info: S.info ? 'SHOW ALL INFO' : 'NO DISPLAY INFO',
      mag: S.mag ? 'FOCUS MAGNIFIER' : 'MAGNIFIER OFF',
      ael: S.ael ? (S.mode === 4 ? 'AEL HAS NO EFFECT IN M' : 'AE LOCK ON') : 'AE LOCK OFF'
    }[key], 1100);
  };

  var expose = function (done) {
    var t = Math.pow(2, -S.i / 3);
    var hold = reduce ? 0 : Math.round(clamp(t * 1000, 60, 700));
    var curtain = $('.cam__curtain');
    curtain.classList.add('is-shut');
    setTimeout(function () {
      S.shots.push({ scene: S.scene, j: S.j, i: S.i, k: S.k, n: (S.shots.length ? S.shots[S.shots.length - 1].n : 0) + 1 });
      curtain.classList.remove('is-shut');
      done();
    }, hold + (reduce ? 0 : 80));
  };
  var cardLine = function () {
    var n = S.shots.length, last = S.shots[n - 1];
    if (!n) return 'No frames on the card.';
    return n + (n === 1 ? ' frame' : ' frames') + ' on the card. Last: ' + shTxt(last.i) +
      ', f/' + AP[last.j] + ', ISO ' + ISO[last.k] + ', ' + fmtEv(offsetOf(last)) + ' EV.';
  };
  var fire = function () {
    if (S.busy) return;
    leaveReview();
    S.busy = true;
    var cap = root.querySelector('[data-ctl="fire"]');
    cap.classList.add('is-down');
    svgEl.classList.add('is-af');
    var left = S.burst ? 3 : 1;
    var finish = function () {
      S.review = true;
      render();
      cap.classList.remove('is-down');
      svgEl.classList.remove('is-af', 'is-af-lock');
      svgEl.classList.add('is-writing');
      later('led', function () { svgEl.classList.remove('is-writing'); }, 1300);
      setText(countEl, cardLine());
      S.busy = false;
      timers.review = setTimeout(function () { S.review = false; render(); }, 2200);
    };
    var next = function () {
      left -= 1;
      expose(function () {
        if (left > 0) setTimeout(next, reduce ? 0 : 70); else finish();
      });
    };
    setTimeout(function () {
      svgEl.classList.add('is-af-lock');
      setTimeout(next, reduce ? 0 : 200);
    }, reduce ? 0 : 130);
  };
  var play = function () {
    flashCtl('play');
    if (!S.shots.length) { say('NO IMAGES ON THE CARD'); return; }
    S.review = !S.review;
    clearTimeout(timers.review);
    if (S.review) timers.review = setTimeout(function () { S.review = false; render(); }, 4000);
    render();
  };
  var trash = function () {
    flashCtl('trash');
    if (S.busy) return;
    if (!S.shots.length) { say('NO IMAGES ON THE CARD'); return; }
    var gone = S.shots.pop();
    S.review = false; render();
    say('DELETED FRAME ' + ('000' + gone.n).slice(-4), 1300);
    setText(countEl, cardLine());
  };
  var setAf = function (x, y) {
    af.x = clamp(x, SX + 30, SX + SW - 30);
    af.y = clamp(y, SY + 28, SY + SH_ - 52);
    leaveReview(); render();
    svgEl.classList.add('is-af-lock');
    later('af', function () { svgEl.classList.remove('is-af-lock'); }, 450);
  };
  var focusAt = function (e) {
    if (!svgEl.getScreenCTM) return;
    var p = svgEl.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    var q = p.matrixTransform(svgEl.getScreenCTM().inverse());
    setAf(q.x, q.y);
  };
  var focusPoint = function (n) {
    afIdx = (n + AF_POINTS.length) % AF_POINTS.length;
    setAf(SX + SW * AF_POINTS[afIdx][0], SY + SH_ * AF_POINTS[afIdx][1]);
  };
  var rec = function () {
    flashCtl('movie');
    svgEl.classList.add('is-rec');
    var t0 = Date.now();
    clearInterval(timers.recTick);
    timers.recTick = setInterval(function () {
      setText(o.rec, 'REC 00:00:0' + Math.floor((Date.now() - t0) / 1000));
    }, 250);
    later('rec', function () {
      clearInterval(timers.recTick);
      svgEl.classList.remove('is-rec');
      setText(o.rec, 'REC 00:00:00');
      say('VIDEO HAS ITS OWN PAGE', 1600);
    }, 2600);
    setText(noteEl, 'That is the record button. Video is its own service, and it can be shot on the same day as the stills.');
  };

  /* ---------- Wiring: camera controls ---------- */
  var CAPS = {
    mode: 'Mode dial: Auto, P, A, S, M. Click to turn it, Shift-click to turn it back.',
    ev: 'Exposure compensation dial, −3 to +3. Click to add, Shift-click to take away. Works in P, A and S.',
    fire: 'Shutter release, inside the power switch. Click to take the shot.',
    ap: 'Front dial, dashed because it sits on the front of the grip. Sets the aperture: click to stop down, Shift-click to open up.',
    sh: 'Rear dial. Sets the shutter speed: click for faster, Shift-click for slower.',
    c3: 'C3, set here to the focus magnifier. Click to zoom in on the focus point.',
    menu: 'MENU, set here to turn the grid lines on or off.',
    afon: 'AF-ON: focuses without touching the shutter button.',
    ael: 'AEL: holds the exposure while you change the scene. Try it, then switch scenes.',
    movie: 'Movie record button.',
    joy: 'Joystick: moves the focus point. Shift-click moves it back.',
    fn: 'Fn, set here to change the scene.',
    disp: 'DISP on the control wheel: shows or hides the shooting info.',
    iso: 'ISO on the control wheel. Click to raise it, Shift-click to lower it.',
    drive: 'Drive mode on the control wheel: single shot or a three-frame burst.',
    centre: 'Centre button: puts the focus point back in the middle.',
    trash: 'C4 and delete: removes the last frame from the card.',
    play: 'Playback: review the last frame.',
    screen: 'Touch screen. Tap to move the focus point.'
  };
  var idleCap = capEl.textContent;
  $$('.cam__ctl').forEach(function (g) {
    var name = g.getAttribute('data-ctl');
    g.addEventListener('pointerenter', function () { setText(capEl, CAPS[name]); g.classList.add('is-over'); });
    g.addEventListener('pointerleave', function () { g.classList.remove('is-over'); });
    g.addEventListener('contextmenu', function (e) {
      if (CTL_OF[name]) { e.preventDefault(); stepK(name, -1, true); }
    });
    g.addEventListener('click', function (e) {
      setText(capEl, CAPS[name]);
      var back = e.shiftKey ? -1 : 1;
      switch (name) {
        case 'mode': setMode(S.mode + back); break;
        case 'ap': case 'sh': case 'iso': case 'ev': stepK(name, back, true); break;
        case 'fire': fire(); break;
        case 'c3': setToggle('mag'); break;
        case 'menu': setToggle('grid'); break;
        case 'disp': setToggle('info'); break;
        case 'drive': setToggle('burst'); break;
        case 'ael': setToggle('ael'); break;
        case 'afon': flashCtl('afon'); setAf(af.x, af.y); say('FOCUS LOCKED', 900); break;
        case 'movie': rec(); break;
        case 'joy': focusPoint(afIdx + back); flashCtl('joy'); break;
        case 'centre': focusPoint(0); flashCtl('centre'); break;
        case 'fn': setScene(S.scene + back); flashCtl('fn'); break;
        case 'trash': trash(); break;
        case 'play': play(); break;
        case 'screen': focusAt(e); break;
      }
    });
  });
  $('.cam__stage').addEventListener('pointerleave', function () { setText(capEl, idleCap); });

  /* ---------- Wiring: panel ---------- */
  $$('[data-scene]').forEach(function (b) { b.addEventListener('click', function () { setScene(+b.getAttribute('data-scene')); }); });
  $$('[data-mode]').forEach(function (b) { b.addEventListener('click', function () { setMode(+b.getAttribute('data-mode')); }); });
  $$('[data-tg]').forEach(function (b) { b.addEventListener('click', function () { setToggle(b.getAttribute('data-tg')); }); });
  $$('.cam__btn').forEach(function (b) {
    b.addEventListener('click', function () { stepK(b.getAttribute('data-k'), +b.getAttribute('data-d'), false); });
  });
  $('[data-fire]').addEventListener('click', fire);
  $('[data-play]').addEventListener('click', play);

  /* ---------- Draw-on, live view, grain ---------- */
  var lines = $$('.ln');
  var grainTimer = null;
  var grain = function (on) {
    clearInterval(grainTimer); grainTimer = null;
    if (on && !reduce) grainTimer = setInterval(function () {
      if (S.k >= 3) turb.setAttribute('seed', String((Math.random() * 1000) | 0));
    }, 110);
  };
  var load = function () {
    if (loaded) return;
    loaded = true;
    img.setAttribute('href', SCENES[S.scene].src);
    var warm = function () { SCENES.forEach(function (s) { var p = new Image(); p.src = s.src; }); };
    if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 3000 }); else setTimeout(warm, 1500);
  };
  var start = function () {
    if (section.classList.contains('is-on')) return;
    load();
    if (reduce) { section.classList.add('is-on', 'is-live'); return; }
    lines.forEach(function (el, n) {
      var len = 0;
      try { len = el.getTotalLength(); } catch (err) { len = 0; }
      if (!len) return;
      el.style.strokeDasharray = len + ' ' + len;
      el.style.strokeDashoffset = len;
      el.style.transitionDelay = (Math.min(n, 44) * 26) + 'ms';
    });
    void svgEl.getBoundingClientRect();
    section.classList.add('is-on');
    lines.forEach(function (el) { el.style.strokeDashoffset = '0'; });
    setTimeout(function () {
      section.classList.add('is-live');
      lines.forEach(function (el) { el.style.strokeDasharray = ''; el.style.strokeDashoffset = ''; el.style.transitionDelay = ''; });
    }, 2000);
  };

  /* Small screens: crop the callout rows off the drawing, the panel carries the names */
  if (window.matchMedia) {
    var narrow = window.matchMedia('(max-width: 600px)');
    var fit = function () { svgEl.setAttribute('viewBox', narrow.matches ? '0 74 800 398' : '0 14 800 486'); };
    fit();
    if (narrow.addEventListener) narrow.addEventListener('change', fit); else if (narrow.addListener) narrow.addListener(fit);
  }

  solve();
  render();
  section.classList.add('is-ready');

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) load(); });
    }, { rootMargin: '400px 0px' }).observe(root);
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) start();
        grain(en.isIntersecting);
        svgEl.classList.toggle('is-paused', !en.isIntersecting);
      });
    }, { threshold: 0.2 }).observe(svgEl);
  } else {
    start(); grain(true);
  }
})();
