/* Max K Media  plc.js
   "Write the rung": a ladder logic (LD) challenge with a live function block (FBD)
   view of the same logic, on automation.html. Mount point: <div class="plc" data-plc>.

   The model is deliberately small: each rung is a series of slots, optionally with
   one parallel branch around the first slot (the seal-in), ending in a coil or a
   TON. The PLC scans every 50 ms while the page is visible; the test runner scans
   the same logic in simulated time, so a 5 s timer test finishes instantly. */
(function () {
  'use strict';
  var d = document;
  var root = d.querySelector('[data-plc]');
  if (!root) return;
  var section = root.closest('.lab-sec') || root;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SCAN = 50;

  /* ---------- Field devices ----------
     wiring NC: the PLC input is ON while the device is at rest (stop buttons, E-stops).
     kind: momentary (hold to press) or latching (press to toggle, like a twist-release E-stop). */
  var DEVICES = {
    START: { label: 'Start', note: 'Green push button, wired normally open', wiring: 'NO', kind: 'momentary' },
    STOP: { label: 'Stop', note: 'Red push button, wired normally closed', wiring: 'NC', kind: 'momentary' },
    ESTOP_OK: { label: 'E-stop', note: 'Twist to release. Wired normally closed: ON means healthy', wiring: 'NC', kind: 'latching' },
    OL_TRIP: { label: 'Overload', note: 'Motor overload relay. Trip and reset', wiring: 'NO', kind: 'latching' }
  };

  var c = function (tag, nc) { return { tag: tag, nc: !!nc }; };
  var LEVELS = [
    {
      name: 'Start and stop',
      brief: 'Make the motor start on the Start button, keep running when Start is released, and stop on Stop. Careful: the stop button is wired normally closed, so its input is ON until someone presses it.',
      inputs: ['START', 'STOP'], outputs: ['MOTOR'],
      palette: ['START', 'STOP', 'MOTOR'],
      rungs: [{ slots: 2, branch: true, out: { type: 'coil', tag: 'MOTOR' } }],
      answer: [{ main: [c('START'), c('STOP')], br: c('MOTOR') }],
      hints: ['A momentary Start only stays pressed for a second. The motor contact in parallel with Start is the seal-in that holds it on.',
        'Stop is wired normally closed, so the input is ON when nobody is pressing it. In the logic that means a normally open contact.'],
      tests: [
        { t: 'Press Start: the motor runs', s: [['press', 'START'], ['scan'], ['expect', 'MOTOR', 1]] },
        { t: 'Release Start: it keeps running', s: [['press', 'START'], ['scan'], ['release', 'START'], ['scan'], ['expect', 'MOTOR', 1]] },
        { t: 'Press Stop: the motor stops', s: [['press', 'START'], ['scan'], ['release', 'START'], ['scan'], ['press', 'STOP'], ['scan'], ['expect', 'MOTOR', 0]] },
        { t: 'Release Stop: it stays stopped', s: [['press', 'START'], ['scan'], ['release', 'START'], ['press', 'STOP'], ['scan'], ['release', 'STOP'], ['scan'], ['expect', 'MOTOR', 0]] },
        { t: 'Nothing pressed: the motor stays off', s: [['scan'], ['scan'], ['expect', 'MOTOR', 0]] },
        { t: 'Stop held while Start is pressed: stop wins', s: [['press', 'STOP'], ['press', 'START'], ['scan'], ['expect', 'MOTOR', 0]] }
      ]
    },
    {
      name: 'Permissives',
      brief: 'Same motor, now with an E-stop and an overload relay. Either one must stop the motor, block a restart, and never let it restart by itself once it is reset.',
      inputs: ['START', 'STOP', 'ESTOP_OK', 'OL_TRIP'], outputs: ['MOTOR'],
      palette: ['START', 'STOP', 'ESTOP_OK', 'OL_TRIP', 'MOTOR'],
      rungs: [{ slots: 4, branch: true, out: { type: 'coil', tag: 'MOTOR' } }],
      answer: [{ main: [c('START'), c('STOP'), c('ESTOP_OK'), c('OL_TRIP', true)], br: c('MOTOR') }],
      hints: ['Every permissive goes in series after the seal-in group, so it can break the rung whatever Start is doing.',
        'ESTOP_OK is ON when healthy, like Stop. OL_TRIP is ON when tripped, so it needs a normally closed contact.'],
      tests: [
        { t: 'Start and release: the motor runs', s: [['press', 'START'], ['scan'], ['release', 'START'], ['scan'], ['expect', 'MOTOR', 1]] },
        { t: 'E-stop: the motor stops', s: [['press', 'START'], ['scan'], ['release', 'START'], ['scan'], ['press', 'ESTOP_OK'], ['scan'], ['expect', 'MOTOR', 0]] },
        { t: 'Start with the E-stop in: no run', s: [['press', 'ESTOP_OK'], ['press', 'START'], ['scan'], ['expect', 'MOTOR', 0]] },
        { t: 'E-stop released: no restart by itself', s: [['press', 'START'], ['scan'], ['release', 'START'], ['press', 'ESTOP_OK'], ['scan'], ['press', 'ESTOP_OK'], ['scan'], ['scan'], ['expect', 'MOTOR', 0]] },
        { t: 'Overload trip: the motor stops', s: [['press', 'START'], ['scan'], ['release', 'START'], ['scan'], ['press', 'OL_TRIP'], ['scan'], ['expect', 'MOTOR', 0]] },
        { t: 'Start while tripped: no run', s: [['press', 'OL_TRIP'], ['press', 'START'], ['scan'], ['expect', 'MOTOR', 0]] },
        { t: 'Stop still works', s: [['press', 'START'], ['scan'], ['release', 'START'], ['press', 'STOP'], ['scan'], ['expect', 'MOTOR', 0]] }
      ]
    },
    {
      name: 'Start delay',
      brief: 'Big conveyors warn before they move. Rungs 1 and 2 are done: RUN is the run request and timer T1 counts 5 s once it is on. Write rungs 3 and 4 so the horn sounds for those 5 s, then the horn stops and the motor runs.',
      inputs: ['START', 'STOP', 'ESTOP_OK', 'OL_TRIP'], outputs: ['RUN', 'HORN', 'MOTOR'],
      palette: ['RUN', 'T1.DN', 'START', 'STOP', 'MOTOR', 'HORN'],
      rungs: [
        { slots: 4, branch: true, out: { type: 'coil', tag: 'RUN' }, locked: { main: [c('START'), c('STOP'), c('ESTOP_OK'), c('OL_TRIP', true)], br: c('RUN') } },
        { slots: 1, out: { type: 'ton', tag: 'T1', pt: 5000 }, locked: { main: [c('RUN')] } },
        { slots: 2, out: { type: 'coil', tag: 'HORN' } },
        { slots: 2, out: { type: 'coil', tag: 'MOTOR' } }
      ],
      answer: [null, null, { main: [c('RUN'), c('T1.DN', true)] }, { main: [c('RUN'), c('T1.DN')] }],
      hints: ['T1.DN (done) turns ON when the timer reaches 5 s, and drops out as soon as RUN does.',
        'The horn wants RUN and NOT done. The motor wants done.'],
      tests: [
        { t: 'Start: the horn sounds, the motor waits', s: [['press', 'START'], ['scan'], ['release', 'START'], ['wait', 500], ['expect', 'HORN', 1], ['expect', 'MOTOR', 0]] },
        { t: 'After 5 s: the horn stops, the motor runs', s: [['press', 'START'], ['scan'], ['release', 'START'], ['wait', 5200], ['expect', 'HORN', 0], ['expect', 'MOTOR', 1]] },
        { t: 'Not before 5 s', s: [['press', 'START'], ['scan'], ['release', 'START'], ['wait', 4000], ['expect', 'MOTOR', 0]] },
        { t: 'Stop: horn and motor both off', s: [['press', 'START'], ['scan'], ['release', 'START'], ['wait', 5200], ['press', 'STOP'], ['scan'], ['scan'], ['expect', 'HORN', 0], ['expect', 'MOTOR', 0]] },
        { t: 'Idle: the horn is quiet', s: [['wait', 1000], ['expect', 'HORN', 0]] },
        { t: 'Restart: the warning sounds again', s: [['press', 'START'], ['scan'], ['release', 'START'], ['wait', 5200], ['press', 'STOP'], ['scan'], ['scan'], ['release', 'STOP'], ['press', 'START'], ['scan'], ['release', 'START'], ['wait', 300], ['expect', 'HORN', 1], ['expect', 'MOTOR', 0]] }
      ]
    }
  ];

  /* ---------- State ---------- */
  var S = { lv: 0, view: 'ld', sel: null, nc: false, prog: [], phys: {}, mem: {}, timers: {}, scans: 0, passed: {}, hint: 0 };
  var clone = function (x) { return x ? JSON.parse(JSON.stringify(x)) : x; };
  var emptyProg = function (L) {
    return L.rungs.map(function (r) {
      if (r.locked) return clone(r.locked);
      var p = { main: [] };
      for (var n = 0; n < r.slots; n++) p.main.push(null);
      if (r.branch) p.br = null;
      return p;
    });
  };
  var resetIO = function () {
    S.phys = {}; S.mem = {}; S.timers = {};
    LEVELS[S.lv].inputs.forEach(function (t) { S.phys[t] = false; });
  };

  /* ---------- PLC engine (pure: works on a context so tests can run it too) ---------- */
  var inputVal = function (tag, phys) {
    var dv = DEVICES[tag];
    return dv.wiring === 'NC' ? !phys[tag] : !!phys[tag];
  };
  var readTag = function (ctx, tag) {
    if (DEVICES[tag]) return inputVal(tag, ctx.phys);
    if (tag.slice(-3) === '.DN') { var tm = ctx.timers[tag.slice(0, -3)]; return !!(tm && tm.dn); }
    return !!ctx.mem[tag];
  };
  var contact = function (ctx, el) { return el ? (el.nc ? !readTag(ctx, el.tag) : readTag(ctx, el.tag)) : true; };
  // Returns the power at each node so the drawing can light the wires.
  var evalRung = function (ctx, rung, p) {
    var nodes = [true];
    var g0 = contact(ctx, p.main[0]);
    var br = rung.branch ? (p.br ? contact(ctx, p.br) : false) : false;
    nodes.push(g0 || br);
    for (var n = 1; n < rung.slots; n++) nodes.push(nodes[n] && contact(ctx, p.main[n]));
    return { nodes: nodes, out: nodes[nodes.length - 1], g0: g0, br: br };
  };
  var scan = function (ctx, L, prog, dt) {
    var res = [];
    L.rungs.forEach(function (rung, r) {
      var e = evalRung(ctx, rung, prog[r]);
      if (rung.out.type === 'coil') ctx.mem[rung.out.tag] = e.out;
      else {
        var tm = ctx.timers[rung.out.tag] || (ctx.timers[rung.out.tag] = { acc: 0, dn: false });
        if (e.out) { tm.acc = Math.min(rung.out.pt, tm.acc + dt); tm.dn = tm.acc >= rung.out.pt; }
        else { tm.acc = 0; tm.dn = false; }
      }
      res.push(e);
    });
    return res;
  };
  var runTests = function (L, prog) {
    return L.tests.map(function (test) {
      var ctx = { phys: {}, mem: {}, timers: {} };
      L.inputs.forEach(function (t) { ctx.phys[t] = false; });
      var fail = null;
      test.s.forEach(function (st) {
        if (fail) return;
        if (st[0] === 'press') ctx.phys[st[1]] = DEVICES[st[1]].kind === 'latching' ? !ctx.phys[st[1]] : true;
        else if (st[0] === 'release') ctx.phys[st[1]] = false;
        else if (st[0] === 'scan') scan(ctx, L, prog, SCAN);
        else if (st[0] === 'wait') for (var t = 0; t < st[1]; t += SCAN) scan(ctx, L, prog, SCAN);
        else if (st[0] === 'expect') {
          scan(ctx, L, prog, SCAN);
          var got = readTag(ctx, st[1]) ? 1 : 0;
          if (got !== st[2]) fail = st[1] + ' was ' + (got ? 'ON' : 'OFF') + ', expected ' + (st[2] ? 'ON' : 'OFF') + '.';
        }
      });
      return { t: test.t, ok: !fail, why: fail };
    });
  };

  /* ---------- Markup ---------- */
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var icon = function (d) { return '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; };
  var I_OK = 'M5 12.5l4.5 4.5L19 7.5', I_NO = 'M6 6l12 12M18 6L6 18', I_PLAY = 'M8 5l11 7-11 7z';
  var symNO = '<svg class="plc__sym" width="34" height="18" viewBox="0 0 34 18" aria-hidden="true"><path d="M0 9h11M11 2v14M23 2v14M23 9h11"/></svg>';
  var symNC = '<svg class="plc__sym" width="34" height="18" viewBox="0 0 34 18" aria-hidden="true"><path d="M0 9h11M11 2v14M23 2v14M23 9h11M9 16L25 2"/></svg>';

  root.innerHTML =
    '<div class="plc__top">' +
      '<div class="lab__seg plc__levels" role="group" aria-label="Level">' +
        LEVELS.map(function (L, n) { return '<button type="button" data-lv="' + n + '" aria-pressed="false"><span>Level ' + (n + 1) + '</span> <b>' + L.name + '</b></button>'; }).join('') +
      '</div>' +
      '<div class="lab__seg plc__views" role="group" aria-label="Language">' +
        '<button type="button" data-view="ld" aria-pressed="true">Ladder (LD)</button><button type="button" data-view="fbd" aria-pressed="false">Function block (FBD)</button>' +
      '</div>' +
    '</div>' +
    '<p class="plc__brief" data-brief></p>' +
    '<div class="plc__grid">' +
      '<div class="plc__main">' +
        '<div class="plc__editor lab__stage">' +
          '<div class="plc__status"><span class="plc__run"><i></i>RUN</span><span data-scans>Scan 0</span><span>50 ms task</span></div>' +
          '<div class="plc__rungs" data-rungs></div>' +
          '<p class="plc__scrollnote">Swipe sideways to see the whole rung.</p>' +
        '</div>' +
        '<div class="plc__palette" data-palette></div>' +
      '</div>' +
      '<aside class="plc__side">' +
        '<div class="lab__block"><p class="lab__lab">Field devices</p><div class="plc__devs" data-devs></div></div>' +
        '<div class="lab__block"><p class="lab__lab">Outputs</p><div class="plc__outs" data-outs></div></div>' +
        '<div class="lab__block plc__checks">' +
          '<div class="plc__checkrow"><button type="button" class="btn btn--solid" data-check>' + icon(I_PLAY) + 'Test my logic</button>' +
          '<button type="button" class="btn btn--ghost" data-hint>Hint</button></div>' +
          '<p class="plc__hinttxt" data-hinttxt aria-live="polite"></p>' +
          '<ul class="plc__results" data-results aria-live="polite"></ul>' +
          '<div class="plc__after"><button type="button" class="plc__link" data-answer>Show a working answer</button><button type="button" class="plc__link" data-clear>Clear my rungs</button></div>' +
        '</div>' +
      '</aside>' +
    '</div>';

  var $ = function (sel) { return root.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); };

  /* ---------- Drawing ---------- */
  var W = 800;
  var slotX = function (rung, n) {
    var x0 = 60, x1 = 600, pitch = (x1 - x0) / rung.slots;
    return x0 + pitch * (n + 0.5);
  };
  var pitchOf = function (rung) { return (600 - 60) / rung.slots; };
  var on = function (b) { return b ? ' is-on' : ''; };
  var elLabel = function (el) { return el ? el.tag + (el.nc ? ', normally closed' : ', normally open') : 'empty'; };

  var ldContact = function (x, y, el, live, sel, r, key, locked) {
    var s = '<g class="plc__slot' + (el ? '' : ' is-empty') + (sel ? ' is-sel' : '') + (locked ? ' is-locked' : '') + on(el && live) + '"' +
      (locked ? '' : ' tabindex="0" role="button" data-slot="' + r + ':' + key + '" aria-label="Rung ' + (r + 1) + ', ' + (key === 'br' ? 'branch' : 'slot ' + (+key + 1)) + ': ' + elLabel(el) + '. Press to edit."') + '>' +
      '<rect class="plc__hit" x="' + (x - 40) + '" y="' + (y - 42) + '" width="80" height="62" rx="6"/>';
    if (el) {
      s += '<path class="plc__el" d="M' + (x - 12) + ' ' + (y - 14) + 'V' + (y + 14) + 'M' + (x + 12) + ' ' + (y - 14) + 'V' + (y + 14) + '"/>';
      if (el.nc) s += '<path class="plc__el" d="M' + (x - 16) + ' ' + (y + 14) + 'L' + (x + 16) + ' ' + (y - 14) + '"/>';
      s += '<text class="plc__tag" x="' + x + '" y="' + (y - 24) + '" text-anchor="middle">' + esc(el.tag) + '</text>';
    } else {
      s += '<rect class="plc__ph" x="' + (x - 16) + '" y="' + (y - 16) + '" width="32" height="32" rx="4"/>' +
        '<path class="plc__ph-plus" d="M' + x + ' ' + (y - 7) + 'V' + (y + 7) + 'M' + (x - 7) + ' ' + y + 'H' + (x + 7) + '"/>';
    }
    return s + '</g>';
  };

  var drawLD = function (L, res) {
    var out = '';
    L.rungs.forEach(function (rung, r) {
      var p = S.prog[r], e = res[r];
      var H = rung.branch ? 172 : 112, y = 62;
      var locked = !!rung.locked;
      var svg = '<svg class="plc__svg" viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="Rung ' + (r + 1) + (locked ? ', given' : '') + '">';
      svg += '<text class="plc__rn" x="12" y="20">RUNG ' + ('00' + (r + 1)).slice(-3) + '</text>';
      svg += '<path class="plc__rail is-on" d="M24 24V' + (H - 8) + '"/><path class="plc__rail" d="M' + (W - 24) + ' 24V' + (H - 8) + '"/>';
      var pitch = pitchOf(rung);
      // wires between nodes
      for (var n = 0; n < rung.slots; n++) {
        var xc = slotX(rung, n), xl = xc - pitch / 2, xr = xc + pitch / 2;
        if (n === 0) xl = 24;
        svg += '<path class="plc__w' + on(e.nodes[n]) + '" d="M' + xl + ' ' + y + 'H' + (xc - 12) + '"/>';
        svg += '<path class="plc__w' + on(e.nodes[n + 1]) + '" d="M' + (xc + 12) + ' ' + y + 'H' + xr + '"/>';
      }
      if (rung.branch) {
        var bx = slotX(rung, 0), bl = 40, brr = bx + pitch / 2 - 6, by = y + 62;
        var brLive = !!p.br && e.br;
        svg += '<path class="plc__w' + on(true) + '" d="M' + bl + ' ' + y + 'V' + by + 'H' + (bx - 12) + '"/>';
        svg += '<path class="plc__w' + on(brLive) + '" d="M' + (bx + 12) + ' ' + by + 'H' + brr + 'V' + y + '"/>';
        svg += ldContact(bx, by, p.br, !!p.br && contact(S, p.br), S.sel === r + ':br', r, 'br', locked);
      }
      for (n = 0; n < rung.slots; n++) {
        svg += ldContact(slotX(rung, n), y, p.main[n], !!p.main[n] && contact(S, p.main[n]), S.sel === r + ':' + n, r, n, locked);
      }
      // output
      var ox = 680;
      svg += '<path class="plc__w' + on(e.out) + '" d="M600 ' + y + 'H' + (rung.out.type === 'coil' ? ox - 18 : ox - 46) + '"/>';
      if (rung.out.type === 'coil') {
        svg += '<g class="plc__out' + on(e.out) + '"><path class="plc__el" d="M' + (ox - 10) + ' ' + (y - 15) + 'Q' + (ox - 22) + ' ' + y + ' ' + (ox - 10) + ' ' + (y + 15) + 'M' + (ox + 10) + ' ' + (y - 15) + 'Q' + (ox + 22) + ' ' + y + ' ' + (ox + 10) + ' ' + (y + 15) + '"/>' +
          '<text class="plc__tag" x="' + ox + '" y="' + (y - 24) + '" text-anchor="middle">' + rung.out.tag + '</text></g>';
        svg += '<path class="plc__w' + on(e.out) + '" d="M' + (ox + 18) + ' ' + y + 'H' + (W - 24) + '"/>';
      } else {
        var tm = S.timers[rung.out.tag] || { acc: 0, dn: false };
        svg += '<g class="plc__out' + on(e.out) + '"><rect class="plc__el" x="' + (ox - 46) + '" y="' + (y - 30) + '" width="92" height="66" rx="3"/>' +
          '<text class="plc__blk" x="' + ox + '" y="' + (y - 14) + '" text-anchor="middle">TON  ' + rung.out.tag + '</text>' +
          '<text class="plc__small" x="' + (ox - 38) + '" y="' + (y + 6) + '">PT ' + (rung.out.pt / 1000).toFixed(1) + ' s</text>' +
          '<text class="plc__small" x="' + (ox - 38) + '" y="' + (y + 24) + '">ET ' + (tm.acc / 1000).toFixed(1) + ' s</text>' +
          '<text class="plc__small plc__dn' + on(tm.dn) + '" x="' + (ox + 38) + '" y="' + (y + 24) + '" text-anchor="end">DN</text></g>';
        svg += '<path class="plc__w' + on(tm.dn) + '" d="M' + (ox + 46) + ' ' + y + 'H' + (W - 24) + '"/>';
      }
      if (locked) svg += '<text class="plc__given" x="' + (W - 30) + '" y="20" text-anchor="end">GIVEN</text>';
      svg += '</svg>';
      out += '<div class="plc__rung' + (locked ? ' is-locked' : '') + '">' + svg + '</div>';
    });
    return out;
  };

  var fbdPin = function (x, y, el, val, r, key, locked) {
    var sel = S.sel === r + ':' + key;
    var s = '<g class="plc__slot plc__pin' + (el ? '' : ' is-empty') + (sel ? ' is-sel' : '') + (locked ? ' is-locked' : '') + on(val) + '"' +
      (locked ? '' : ' tabindex="0" role="button" data-slot="' + r + ':' + key + '" aria-label="Rung ' + (r + 1) + ' input ' + (key === 'br' ? 'branch' : +key + 1) + ': ' + elLabel(el) + '. Press to edit."') + '>' +
      '<rect class="plc__hit" x="' + (x - 150) + '" y="' + (y - 15) + '" width="158" height="30" rx="5"/>';
    s += '<text class="plc__tag" x="' + (x - 16) + '" y="' + (y + 5) + '" text-anchor="end">' + (el ? esc(el.tag) : '+ add input') + '</text>';
    return s + '</g>';
  };
  var drawFBD = function (L, res) {
    var out = '';
    L.rungs.forEach(function (rung, r) {
      var p = S.prog[r], e = res[r], locked = !!rung.locked;
      var ins = [];
      // inputs in order: [main0, br] feed OR when branched; rest feed AND
      if (rung.branch) ins.push({ key: 0, el: p.main[0], grp: 'or' }, { key: 'br', el: p.br, grp: 'or' });
      else ins.push({ key: 0, el: p.main[0], grp: 'and' });
      for (var n = 1; n < rung.slots; n++) ins.push({ key: n, el: p.main[n], grp: 'and' });
      var row = 34, top = 44;
      var H = Math.max(110, top + ins.length * row + 24);
      var svg = '<svg class="plc__svg" viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="Network ' + (r + 1) + (locked ? ', given' : '') + '">';
      svg += '<text class="plc__rn" x="12" y="20">NETWORK ' + (r + 1) + '</text>';
      var andIns = ins.filter(function (i) { return i.grp === 'and'; });
      var orIns = ins.filter(function (i) { return i.grp === 'or'; });
      var px = 210; // input pin x
      var yOf = function (idx) { return top + idx * row + row / 2; };
      var valOf = function (i) { return i.key === 'br' ? (p.br ? contact(S, p.br) : false) : contact(S, i.el); };
      var orOut = rung.branch ? (e.g0 || e.br) : null;
      var orX = 300, andX = 470, bw = 70;
      ins.forEach(function (i, idx) {
        var y = yOf(idx), v = i.el ? valOf(i) : (i.key === 'br' ? false : true);
        var tx = i.grp === 'or' ? orX : andX;
        var raw = i.el ? readTag(S, i.el.tag) : false;
        svg += fbdPin(px, y, i.el, i.el ? raw : false, r, i.key, locked);
        var endX = tx - (i.el && i.el.nc ? 8 : 0);
        svg += '<path class="plc__w' + on(i.el ? raw : false) + '" d="M' + px + ' ' + y + 'H' + endX + '"/>';
        if (i.el && i.el.nc) svg += '<circle class="plc__neg' + on(v) + '" cx="' + (tx - 4) + '" cy="' + y + '" r="4"/>';
      });
      if (rung.branch) {
        var oy0 = yOf(0) - 14, oh = row + 28;
        svg += '<rect class="plc__el plc__box' + on(orOut) + '" x="' + orX + '" y="' + oy0 + '" width="' + bw + '" height="' + oh + '" rx="3"/>' +
          '<text class="plc__blk" x="' + (orX + bw / 2) + '" y="' + (oy0 + 20) + '" text-anchor="middle">OR</text>';
        var oyc = oy0 + oh / 2;
        svg += '<path class="plc__w' + on(orOut) + '" d="M' + (orX + bw) + ' ' + oyc + 'H' + (andX - 40) + 'V' + (andIns.length ? yOf(1) + row / 2 : oyc) + 'H' + andX + '"/>';
      }
      var aTop = rung.branch ? yOf(1) + row / 2 - 18 : yOf(0) - 18;
      var aBot = andIns.length ? yOf(ins.length - 1) + 18 : aTop + 36;
      var andIn = (rung.branch ? 1 : 0) + andIns.length;
      var useAnd = andIn > 1;
      var outY;
      if (useAnd) {
        svg += '<rect class="plc__el plc__box' + on(e.out) + '" x="' + andX + '" y="' + aTop + '" width="' + bw + '" height="' + (aBot - aTop) + '" rx="3"/>' +
          '<text class="plc__blk" x="' + (andX + bw / 2) + '" y="' + (aTop + 20) + '" text-anchor="middle">AND</text>';
        outY = (aTop + aBot) / 2;
        svg += '<path class="plc__w' + on(e.out) + '" d="M' + (andX + bw) + ' ' + outY + 'H600"/>';
      } else {
        outY = rung.branch ? (yOf(0) - 14 + (row + 28) / 2) : yOf(0);
        svg += '<path class="plc__w' + on(e.out) + '" d="M' + (rung.branch ? orX + bw : andX) + ' ' + outY + 'H600"/>';
      }
      var ox = 600;
      if (rung.out.type === 'coil') {
        svg += '<g class="plc__out' + on(e.out) + '"><rect class="plc__el plc__box" x="' + ox + '" y="' + (outY - 16) + '" width="120" height="32" rx="3"/>' +
          '<text class="plc__blk" x="' + (ox + 60) + '" y="' + (outY + 5) + '" text-anchor="middle">:= ' + rung.out.tag + '</text></g>';
      } else {
        var tm = S.timers[rung.out.tag] || { acc: 0, dn: false };
        svg += '<g class="plc__out' + on(e.out) + '"><rect class="plc__el plc__box" x="' + ox + '" y="' + (outY - 30) + '" width="130" height="62" rx="3"/>' +
          '<text class="plc__blk" x="' + (ox + 65) + '" y="' + (outY - 12) + '" text-anchor="middle">TON  ' + rung.out.tag + '</text>' +
          '<text class="plc__small" x="' + (ox + 8) + '" y="' + (outY + 6) + '">IN</text><text class="plc__small" x="' + (ox + 8) + '" y="' + (outY + 24) + '">PT ' + (rung.out.pt / 1000).toFixed(1) + ' s</text>' +
          '<text class="plc__small plc__dn' + on(tm.dn) + '" x="' + (ox + 122) + '" y="' + (outY + 6) + '" text-anchor="end">Q</text>' +
          '<text class="plc__small" x="' + (ox + 122) + '" y="' + (outY + 24) + '" text-anchor="end">ET ' + (tm.acc / 1000).toFixed(1) + '</text></g>';
      }
      if (locked) svg += '<text class="plc__given" x="' + (W - 12) + '" y="20" text-anchor="end">GIVEN</text>';
      svg += '</svg>';
      out += '<div class="plc__rung' + (locked ? ' is-locked' : '') + '">' + svg + '</div>';
    });
    return out;
  };

  /* ---------- Panel bits ---------- */
  var paletteHTML = function () {
    var L = LEVELS[S.lv];
    if (!S.sel) return '<p class="plc__palhint">Select an empty box on the rung, then pick an instruction for it.</p>';
    var parts = S.sel.split(':'), r = +parts[0], key = parts[1];
    var p = S.prog[r], cur = key === 'br' ? p.br : p.main[+key];
    var where = 'Rung ' + (r + 1) + ', ' + (key === 'br' ? 'parallel branch' : 'position ' + (+key + 1));
    return '<p class="lab__lab">' + where + '</p>' +
      '<div class="lab__seg plc__type" role="group" aria-label="Contact type">' +
        '<button type="button" data-nc="0" aria-pressed="' + (!S.nc) + '">' + symNO + '<span>Normally open</span></button>' +
        '<button type="button" data-nc="1" aria-pressed="' + S.nc + '">' + symNC + '<span>Normally closed</span></button>' +
      '</div>' +
      '<div class="lab__chips plc__tags" role="group" aria-label="Tag">' +
        L.palette.map(function (t) {
          return '<button type="button" data-tag="' + t + '" aria-pressed="' + (!!cur && cur.tag === t) + '">' + t + '</button>';
        }).join('') +
        '<button type="button" class="plc__clr" data-tag="">Clear</button>' +
      '</div>';
  };
  var lamp = function (onv) { return '<span class="plc__lamp' + (onv ? ' is-on' : '') + '" aria-hidden="true"></span>'; };
  var devsHTML = function () {
    return LEVELS[S.lv].inputs.map(function (t) {
      var dv = DEVICES[t];
      return '<div class="plc__dev"><button type="button" class="plc__btn plc__btn--' + t.toLowerCase() + '" data-dev="' + t + '"' +
        (dv.kind === 'latching' ? ' aria-pressed="false"' : '') + '>' + dv.label + '</button>' +
        '<span class="plc__devtxt"><b>' + t + '</b> <span data-in="' + t + '"></span><small>' + dv.note + '</small></span></div>';
    }).join('');
  };
  var fan = '<svg class="plc__fan" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15"/><g class="plc__blades"><path d="M17 17C17 9 21 6 24 8M17 17C24 21 24 26 20 27M17 17C10 21 6 18 7 14"/></g><circle cx="17" cy="17" r="2.5"/></svg>';
  var hornIco = '<svg class="plc__fan" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><path d="M6 13h6l9-6v20l-9-6H6z"/><path class="plc__waves" d="M25 12c2 3 2 7 0 10M28 9c4 5 4 11 0 16"/></svg>';
  var outsHTML = function () {
    return LEVELS[S.lv].outputs.map(function (t) {
      return '<div class="plc__o" data-out="' + t + '">' + (t === 'HORN' ? hornIco : t === 'MOTOR' ? fan : lamp(false)) +
        '<span><b>' + t + '</b> <span data-outv="' + t + '">OFF</span></span></div>';
    }).join('');
  };

  /* ---------- Render ---------- */
  var lastRes = null;
  var drawAll = function () {
    var L = LEVELS[S.lv];
    var res = L.rungs.map(function (rung, r) { return evalRung(S, rung, S.prog[r]); });
    lastRes = res;
    var html = S.view === 'ld' ? drawLD(L, res) : drawFBD(L, res);
    var box = $('[data-rungs]');
    var focused = d.activeElement && d.activeElement.getAttribute && d.activeElement.getAttribute('data-slot');
    box.innerHTML = html;
    box.className = 'plc__rungs plc__rungs--' + S.view;
    if (focused) { var f = box.querySelector('[data-slot="' + focused + '"]'); if (f) f.focus({ preventScroll: true }); }
  };
  var liveIO = function () {
    var L = LEVELS[S.lv];
    L.inputs.forEach(function (t) {
      var v = inputVal(t, S.phys);
      var el = root.querySelector('[data-in="' + t + '"]'); if (el) el.textContent = v ? '= 1' : '= 0';
      var b = root.querySelector('[data-dev="' + t + '"]');
      if (b) { b.classList.toggle('is-down', !!S.phys[t]); if (DEVICES[t].kind === 'latching') b.setAttribute('aria-pressed', S.phys[t] ? 'true' : 'false'); }
    });
    L.outputs.forEach(function (t) {
      var v = !!S.mem[t];
      var o = root.querySelector('[data-out="' + t + '"]'); if (o) o.classList.toggle('is-on', v);
      var tx = root.querySelector('[data-outv="' + t + '"]'); if (tx) tx.textContent = v ? 'ON' : 'OFF';
    });
    $('[data-scans]').textContent = 'Scan ' + S.scans;
  };
  var renderPanel = function () {
    $('[data-palette]').innerHTML = paletteHTML();
  };
  var renderLevel = function () {
    var L = LEVELS[S.lv];
    $$('[data-lv]').forEach(function (b) {
      b.setAttribute('aria-pressed', +b.getAttribute('data-lv') === S.lv ? 'true' : 'false');
      b.classList.toggle('is-done', !!S.passed[b.getAttribute('data-lv')]);
    });
    $$('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-view') === S.view ? 'true' : 'false'); });
    $('[data-brief]').textContent = L.brief;
    $('[data-devs]').innerHTML = devsHTML();
    $('[data-outs]').innerHTML = outsHTML();
    $('[data-results]').innerHTML = '';
    $('[data-hinttxt]').textContent = '';
    wireDevs();
    drawAll(); renderPanel(); liveIO();
  };

  /* ---------- Interaction ---------- */
  var place = function (tag) {
    if (!S.sel) return;
    var parts = S.sel.split(':'), r = +parts[0], key = parts[1];
    var el = tag ? { tag: tag, nc: S.nc } : null;
    if (key === 'br') S.prog[r].br = el; else S.prog[r].main[+key] = el;
    $('[data-results]').innerHTML = '';
    drawAll(); renderPanel();
  };
  var select = function (id) {
    S.sel = S.sel === id ? null : id;
    if (S.sel) {
      var parts = S.sel.split(':'), p = S.prog[+parts[0]];
      var cur = parts[1] === 'br' ? p.br : p.main[+parts[1]];
      if (cur) S.nc = cur.nc;
    }
    drawAll(); renderPanel();
  };
  root.addEventListener('click', function (e) {
    var t = e.target.closest('button, [data-slot]');
    if (!t || !root.contains(t)) return;
    if (t.hasAttribute('data-slot')) { select(t.getAttribute('data-slot')); return; }
    if (t.hasAttribute('data-lv')) { S.lv = +t.getAttribute('data-lv'); S.prog = emptyProg(LEVELS[S.lv]); S.sel = null; S.hint = 0; resetIO(); renderLevel(); return; }
    if (t.hasAttribute('data-view')) {
      S.view = t.getAttribute('data-view');
      $$('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-view') === S.view ? 'true' : 'false'); });
      drawAll(); return;
    }
    if (t.hasAttribute('data-nc')) {
      S.nc = t.getAttribute('data-nc') === '1';
      var parts = S.sel ? S.sel.split(':') : null;
      if (parts) { var p = S.prog[+parts[0]], cur = parts[1] === 'br' ? p.br : p.main[+parts[1]]; if (cur) cur.nc = S.nc; }
      drawAll(); renderPanel(); return;
    }
    if (t.hasAttribute('data-tag')) { place(t.getAttribute('data-tag')); return; }
    if (t.hasAttribute('data-check')) { check(); return; }
    if (t.hasAttribute('data-hint')) {
      var hs = LEVELS[S.lv].hints;
      $('[data-hinttxt]').textContent = hs[Math.min(S.hint, hs.length - 1)];
      S.hint = Math.min(S.hint + 1, hs.length - 1);
      return;
    }
    if (t.hasAttribute('data-answer')) {
      var L = LEVELS[S.lv];
      S.prog = L.answer.map(function (a, r) { return a ? clone(a) : clone(S.prog[r]); });
      S.sel = null; drawAll(); renderPanel();
      $('[data-hinttxt]').textContent = 'One working answer is loaded. Try the field devices, then run the tests.';
      return;
    }
    if (t.hasAttribute('data-clear')) { S.prog = emptyProg(LEVELS[S.lv]); S.sel = null; $('[data-results]').innerHTML = ''; drawAll(); renderPanel(); }
  });
  root.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t.hasAttribute && t.hasAttribute('data-slot') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(t.getAttribute('data-slot')); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel && t.hasAttribute && t.hasAttribute('data-slot')) { e.preventDefault(); place(''); }
  });

  var wireDevs = function () {
    $$('[data-dev]').forEach(function (b) {
      var tag = b.getAttribute('data-dev'), dv = DEVICES[tag];
      if (dv.kind === 'latching') {
        b.addEventListener('click', function () { S.phys[tag] = !S.phys[tag]; liveIO(); });
        return;
      }
      var down = function (e) { if (e) e.preventDefault(); S.phys[tag] = true; liveIO(); };
      var up = function () { if (S.phys[tag]) { S.phys[tag] = false; liveIO(); } };
      b.addEventListener('pointerdown', function (e) { if (e.button === 0) { b.setPointerCapture && b.setPointerCapture(e.pointerId); down(e); } });
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('lostpointercapture', up);
      b.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) down(e); });
      b.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') up(); });
      b.addEventListener('blur', up);
    });
  };

  var check = function () {
    var L = LEVELS[S.lv];
    var res = runTests(L, S.prog);
    var okN = res.filter(function (r) { return r.ok; }).length, all = okN === res.length;
    if (all) S.passed[S.lv] = true;
    $$('[data-lv]').forEach(function (b) { b.classList.toggle('is-done', !!S.passed[b.getAttribute('data-lv')]); });
    $('[data-results]').innerHTML = res.map(function (r) {
      return '<li class="' + (r.ok ? 'is-ok' : 'is-bad') + '">' + icon(r.ok ? I_OK : I_NO) + '<span>' + r.t + (r.ok ? '' : '<small>' + r.why + '</small>') + '</span></li>';
    }).join('') + '<li class="plc__sum ' + (all ? 'is-ok' : 'is-bad') + '">' +
      (all ? (S.lv < LEVELS.length - 1 ? 'All tests pass. Level ' + (S.lv + 2) + ' is next.' : 'All tests pass. That is a start sequence ready for commissioning.')
        : okN + ' of ' + res.length + ' pass. Fix the first failure and test again.') + '</li>';
  };

  /* ---------- Scan loop ---------- */
  var timer = null, visible = false;
  var tick = function () {
    var L = LEVELS[S.lv];
    var before = JSON.stringify([S.mem, S.timers, lastRes && lastRes.map(function (r) { return r.nodes; })]);
    scan(S, L, S.prog, SCAN);
    S.scans += 1;
    var res = L.rungs.map(function (rung, r) { return evalRung(S, rung, S.prog[r]); });
    var after = JSON.stringify([S.mem, S.timers, res.map(function (r) { return r.nodes; })]);
    if (before !== after) drawAll();
    if (S.scans % 2 === 0 || before !== after) liveIO();
  };
  var runLoop = function (onv) {
    clearInterval(timer); timer = null;
    if (onv) timer = setInterval(tick, SCAN);
  };

  S.prog = emptyProg(LEVELS[0]);
  resetIO();
  renderLevel();
  section.classList.add('is-ready');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      runLoop(visible && !d.hidden);
    }, { rootMargin: '200px 0px' }).observe(root);
    d.addEventListener('visibilitychange', function () { runLoop(visible && !d.hidden); });
  } else runLoop(true);
  if (reduce) root.classList.add('is-still');
})();
