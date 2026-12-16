/* Bofur's Shapes — detective, sticks, puzzles, solids, spotter, city. Plain JS, offline. */
(function () {
  'use strict';
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id) { return document.getElementById(id); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function rand(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function popEl(el) { if (!el) return; el.classList.remove('is-popped'); void el.offsetWidth; el.classList.add('is-popped'); setTimeout(function () { el.classList.remove('is-popped'); }, 400); }
  var burstLayer = $('burst-layer');
  var BURST = ['#FFC93C', '#FF6B6B', '#4ECDC4', '#9B5DE5', '#4EA8FF', '#FFF6E5'];
  function burstEl(el, count) {
    if (!burstLayer || !el) return;
    var r = el.getBoundingClientRect(), n = reducedMotion ? 5 : (count || 12);
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span'), a = (Math.PI * 2 * i) / n + (Math.random() * .4 - .2), d = (reducedMotion ? 26 : 48) + Math.random() * 46;
      s.className = 'burst-spark' + (i % 2 ? ' is-big' : '');
      s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = (r.top + r.height / 2) + 'px';
      s.style.background = BURST[i % BURST.length];
      s.style.setProperty('--dx', Math.round(Math.cos(a) * d) + 'px'); s.style.setProperty('--dy', Math.round(Math.sin(a) * d) + 'px');
      s.style.setProperty('--rot', Math.round(Math.random() * 180 - 90) + 'deg');
      burstLayer.appendChild(s);
      (function (el2) { setTimeout(function () { if (el2.parentNode) el2.parentNode.removeChild(el2); }, 700); })(s);
    }
  }

  /* ================= Sound ================= */
  var audioCtx = null;
  function ensureAudio() { try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; if (!audioCtx) audioCtx = new C(); if (audioCtx.state === 'suspended') audioCtx.resume(); return audioCtx; } catch (e) { return null; } }
  function note(freq, delay, dur) { var ctx = ensureAudio(); if (!ctx) return; try { var t = ctx.currentTime + (delay || 0); var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.14, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + (dur || .28)); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + (dur || .28) + .05); } catch (e) {} }
  function happyChime() { note(523.25, 0, .2); note(659.25, .07, .22); note(783.99, .14, .3); }
  function celebrateChime() { note(783.99, 0, .18); note(1046.5, .08, .3); }
  /* No spoken voice for now: say() only writes the speech bubble.
     Bofur's recorded Gemini voice will wire in here later. */
  var lastSpoken = '';
  function setSpeech(text) {
    lastSpoken = text;
    document.querySelectorAll('[data-speech]').forEach(function (el) { var v = el.closest('.view'); if (v && !v.hidden) el.textContent = text; });
    var hub = $('hub-speech'); if (hub && !$('view-hub').hidden) hub.textContent = text;
  }
  function say(text, alsoShow) {
    if (alsoShow !== false) setSpeech(text);
  }
  function playNumber(n) { /* silent for now; counted numbers show on the items */ }
  document.querySelectorAll('[data-bofur-repeat]').forEach(function (b) {
    b.addEventListener('click', function () { popEl(b); burstEl(b, 8); happyChime(); if (lastSpoken) say(lastSpoken); });
  });
  $('hub-bofur').addEventListener('click', function () { popEl($('hub-bofur')); burstEl($('hub-bofur'), 10); happyChime(); say('Hello! I am Bofur. Let\u2019s play with shapes!'); });

  /* ================= Progress / adaptive / API ================= */
  var SKILLS = {
    shapes_2d_varied: 'Finding shapes (turned & stretched)',
    attributes_sides_corners: 'Sides & corners',
    compose_shapes: 'Building with shapes',
    shapes_3d_solid: 'Flat or solid (roll & stamp)',
    spatial_positions: 'Above, below, beside'
  };
  var KEY = 'bofur-shapes-v1';
  var progress = { v: 1, skills: {}, city: [] };
  function blankSkill() { return { attempts: 0, correct: 0, level: 1, history: [], missStreak: 0 }; }
  function cleanSkill(s) {
    if (!s || typeof s !== 'object') return blankSkill();
    function num(v, dflt) { var n = Number(v); return isFinite(n) && n >= 0 ? Math.floor(n) : dflt; }
    return {
      attempts: num(s.attempts, 0), correct: num(s.correct, 0),
      level: Math.min(3, Math.max(1, num(s.level, 1))),
      history: Array.isArray(s.history) ? s.history.filter(function (x) { return typeof x === 'boolean'; }).slice(-20) : [],
      missStreak: num(s.missStreak, 0)
    };
  }
  try {
    var raw = window.localStorage.getItem(KEY);
    if (raw) { var d = JSON.parse(raw); if (d && typeof d === 'object' && d.skills && typeof d.skills === 'object' && !Array.isArray(d.skills)) { Object.keys(SKILLS).forEach(function (k) { if (d.skills[k]) progress.skills[k] = cleanSkill(d.skills[k]); }); } if (Array.isArray(d.city)) progress.city = d.city.filter(function (x) { return x && typeof x === 'object'; }); }
  } catch (e) {}
  Object.keys(SKILLS).forEach(function (k) { progress.skills[k] = cleanSkill(progress.skills[k]); });
  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(progress)); var w = $('save-warning'); if (w) w.hidden = true; }
    catch (e) { var w2 = $('save-warning'); if (w2) w2.hidden = false; }
  }
  var subscribers = [];
  function emitSkill(skillId) {
    var s = progress.skills[skillId];
    if (!s || !Array.isArray(s.history)) return null;
    var last5 = s.history.slice(-5);
    var acc = last5.length ? last5.filter(Boolean).length / last5.length : 0;
    var payload = { skillId: skillId, attempts: s.attempts, accuracy: Math.round(acc * 100) / 100, level: s.level };
    subscribers.slice().forEach(function (fn) { try { fn(payload); } catch (e) {} });
    if (typeof api.onSkillUpdate === 'function') { try { api.onSkillUpdate(payload); } catch (e) {} }
    try { window.dispatchEvent(new CustomEvent('bofur-shapes-skill', { detail: payload })); } catch (e) {}
    return payload;
  }
  function recordSkill(skillId, correctFirst) {
    var s = progress.skills[skillId]; if (!s) return;
    s.attempts += 1;
    if (correctFirst) { s.correct += 1; s.missStreak = 0; } else { s.missStreak += 1; }
    s.history.push(!!correctFirst); if (s.history.length > 20) s.history = s.history.slice(-20);
    var last5 = s.history.slice(-5), acc = last5.length ? last5.filter(Boolean).length / last5.length : 0;
    if (correctFirst && last5.length >= 3 && acc >= 0.8 && s.level < 3) s.level += 1;
    if (s.missStreak >= 2 && s.level > 1) s.level -= 1;
    save(); emitSkill(skillId);
  }
  function levelOf(id) { return progress.skills[id] ? progress.skills[id].level : 1; }
  function guidesOn(id) { var s = progress.skills[id]; return levelOf(id) === 1 || (s && s.missStreak >= 2); }
  function cheer(fromEl) {
    celebrateChime(); if (fromEl) burstEl(fromEl, 16);
  }
  var api = {
    onSkillUpdate: null,
    subscribe: function (fn) { if (typeof fn === 'function') subscribers.push(fn); return function () { subscribers = subscribers.filter(function (f) { return f !== fn; }); }; },
    getProgress: function () { return JSON.parse(JSON.stringify(progress)); },
    getSkill: function (id) { return progress.skills[id] ? JSON.parse(JSON.stringify(progress.skills[id])) : null; },
    skills: SKILLS, recordSkill: recordSkill, showView: null
  };
  window.BofurShapes = api;

  /* ================= Shape renderer (shared SVG) ================= */
  var FILLS = { sunny: '#FFC93C', coral: '#FF6B6B', mint: '#4ECDC4', grape: '#9B5DE5', sky: '#4EA8FF', starlight: '#FFF6E5' };
  var DEFS = {
    circle: { name: 'circle', straight: 0, corners: 0, curved: true },
    square: { name: 'square', straight: 4, corners: 4 },
    rectangle: { name: 'rectangle', straight: 4, corners: 4 },
    triangle: { name: 'triangle', straight: 3, corners: 3 },
    hexagon: { name: 'hexagon', straight: 6, corners: 6 },
    trapezoid: { name: 'trapezoid', straight: 4, corners: 4 },
    diamond: { name: 'diamond', straight: 4, corners: 4 }
  };
  /* Base vertices in a 200 box, centred. variant stretches/leans polygons. */
  function basePoints(kind, variant) {
    var v = variant || {};
    switch (kind) {
      case 'square': return [[55, 55], [145, 55], [145, 145], [55, 145]];
      case 'rectangle': return [[30, 65], [170, 65], [170, 135], [30, 135]];
      case 'triangle':
        if (v.lean === 'right') return [[55, 50], [150, 150], [55, 150]];
        if (v.lean === 'scalene') return [[35, 145], [95, 45], [168, 145]];
        return [[100, 40], [165, 155], [35, 155]];
      case 'hexagon': return [[100, 35], [156, 67], [156, 133], [100, 165], [44, 133], [44, 67]];
      case 'trapezoid': return [[60, 60], [140, 60], [170, 145], [30, 145]];
      case 'diamond': return [[100, 30], [155, 100], [100, 170], [45, 100]];
    }
    return null;
  }
  function xform(points, rotDeg, sx, sy) {
    var rad = (rotDeg || 0) * Math.PI / 180, cos = Math.cos(rad), sin = Math.sin(rad);
    return points.map(function (p) {
      var x = (p[0] - 100) * (sx || 1), y = (p[1] - 100) * (sy || 1);
      return [Math.round((100 + x * cos - y * sin) * 10) / 10, Math.round((100 + x * sin + y * cos) * 10) / 10];
    });
  }
  function ptsAttr(points) { return points.map(function (p) { return p[0] + ',' + p[1]; }).join(' '); }
  function faceSVG() {
    return '<circle cx="82" cy="94" r="8" fill="#141B3D"/><circle cx="118" cy="94" r="8" fill="#141B3D"/>' +
      '<path d="M82 116 Q100 132 118 116" fill="none" stroke="#141B3D" stroke-width="7" stroke-linecap="round"/>';
  }
  /* Standalone shape illustration (hub symbols, choices, bins). */
  function shapeSVG(kind, fill, opts) {
    opts = opts || {};
    var inner;
    if (kind === 'circle') {
      inner = '<ellipse cx="100" cy="100" rx="' + (72 * (opts.sx || 1)) + '" ry="' + (72 * (opts.sy || 1)) + '" fill="' + fill + '" stroke="#141B3D" stroke-width="8" transform="rotate(' + (opts.rot || 0) + ' 100 100)"/>';
    } else {
      var pts = xform(basePoints(kind, opts.variant), opts.rot || 0, opts.sx || 1, opts.sy || 1);
      inner = '<polygon points="' + ptsAttr(pts) + '" fill="' + fill + '" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/>';
    }
    return '<svg viewBox="0 0 200 200" aria-hidden="true">' + inner + (opts.face ? faceSVG() : '') + '</svg>';
  }
  function sticksSVG(points, fill) {
    return '<svg viewBox="0 0 200 200" aria-hidden="true"><polygon points="' + ptsAttr(xform(points, 0, 1, 1)) + '" fill="' + fill + '" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/></svg>';
  }

  /* Hub symbols: the actual game pieces at small scale, with wide spacing */
  $('sym-detective').innerHTML =
    '<svg viewBox="0 0 300 150" aria-hidden="true">' +
    '<polygon points="70,18 128,118 12,118" fill="#FFC93C" stroke="#141B3D" stroke-width="7" stroke-linejoin="round"/>' +
    '<circle cx="70" cy="18" r="11" fill="#FF6B6B" stroke="#141B3D" stroke-width="5"/><circle cx="128" cy="118" r="11" fill="#FF6B6B" stroke="#141B3D" stroke-width="5"/><circle cx="12" cy="118" r="11" fill="#FF6B6B" stroke="#141B3D" stroke-width="5"/>' +
    '<rect x="168" y="38" width="86" height="86" rx="10" fill="#4ECDC4" stroke="#141B3D" stroke-width="7"/>' +
    '<circle cx="168" cy="38" r="10" fill="#FFC93C" stroke="#141B3D" stroke-width="5"/><circle cx="254" cy="38" r="10" fill="#FFC93C" stroke="#141B3D" stroke-width="5"/><circle cx="254" cy="124" r="10" fill="#FFC93C" stroke="#141B3D" stroke-width="5"/><circle cx="168" cy="124" r="10" fill="#FFC93C" stroke="#141B3D" stroke-width="5"/></svg>';
  $('sym-sticks').innerHTML =
    '<svg viewBox="0 0 300 150" aria-hidden="true">' +
    '<line x1="60" y1="122" x2="150" y2="30" stroke="#FF6B6B" stroke-width="15" stroke-linecap="round"/><line x1="60" y1="122" x2="240" y2="122" stroke="#FF6B6B" stroke-width="15" stroke-linecap="round"/>' +
    '<line x1="150" y1="30" x2="240" y2="122" stroke="#FFC93C" stroke-width="11" stroke-linecap="round" stroke-dasharray="14 11"/>' +
    '<circle cx="60" cy="122" r="12" fill="#FFC93C" stroke="#141B3D" stroke-width="5"/><circle cx="150" cy="30" r="12" fill="#FFC93C" stroke="#141B3D" stroke-width="5"/><circle cx="240" cy="122" r="12" fill="#FFC93C" stroke="#141B3D" stroke-width="5"/></svg>';
  $('sym-puzzle').innerHTML =
    '<svg viewBox="0 0 300 150" aria-hidden="true">' +
    '<polygon points="86,14 128,74 44,74" fill="#FF6B6B" stroke="#141B3D" stroke-width="7" stroke-linejoin="round"/>' +
    '<rect x="48" y="76" width="76" height="58" fill="#4EA8FF" stroke="#141B3D" stroke-width="7"/>' +
    '<polygon points="176,44 218,104 134,104" fill="#FFC93C" stroke="#141B3D" stroke-width="7" stroke-linejoin="round"/><rect x="196" y="76" width="66" height="58" fill="#4ECDC4" stroke="#141B3D" stroke-width="7"/></svg>';
  $('sym-lab').innerHTML =
    '<svg viewBox="0 0 300 150" aria-hidden="true">' +
    '<circle cx="72" cy="76" r="46" fill="#FF6B6B" stroke="#141B3D" stroke-width="7"/><circle cx="58" cy="62" r="9" fill="#141B3D"/><circle cx="88" cy="62" r="9" fill="#141B3D"/><path d="M58 90 Q72 102 88 90" fill="none" stroke="#141B3D" stroke-width="6" stroke-linecap="round"/>' +
    '<polygon points="196,34 246,62 246,118 196,146 146,118 146,62" fill="#4ECDC4" stroke="#141B3D" stroke-width="7" stroke-linejoin="round"/><polygon points="196,34 246,62 196,90 146,62" fill="#4EA8FF" stroke="#141B3D" stroke-width="7" stroke-linejoin="round"/></svg>';
  $('sym-spotter').innerHTML =
    '<svg viewBox="0 0 300 150" aria-hidden="true">' +
    '<circle cx="76" cy="44" r="30" fill="#FFC93C" stroke="#141B3D" stroke-width="7"/>' +
    '<path d="M150 96 L196 96" stroke="#FFF6E5" stroke-width="7" stroke-linecap="round"/><polygon points="196,96 178,84 178,108" fill="#FFF6E5"/>' +
    '<rect x="216" y="66" width="62" height="62" fill="#9B5DE5" stroke="#141B3D" stroke-width="7"/></svg>';
  $('sym-city').innerHTML =
    '<svg viewBox="0 0 300 150" aria-hidden="true">' +
    '<rect x="26" y="66" width="52" height="66" fill="#4EA8FF" stroke="#141B3D" stroke-width="7"/><polygon points="20,68 52,34 84,68" fill="#FF6B6B" stroke="#141B3D" stroke-width="7" stroke-linejoin="round"/>' +
    '<rect x="102" y="40" width="46" height="92" fill="#FFC93C" stroke="#141B3D" stroke-width="7"/><path d="M102 74 A23 23 0 0 1 148 74 Z" fill="#4ECDC4" stroke="#141B3D" stroke-width="7"/>' +
    '<path d="M178 132 L178 84 A34 30 0 0 1 246 84 L246 132 Z" fill="#9B5DE5" stroke="#141B3D" stroke-width="7"/><rect x="200" y="98" width="24" height="34" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/></svg>';

  /* ================= Navigation ================= */
  var VIEWS = ['hub', 'detective', 'sticks', 'puzzle', 'lab', 'spotter', 'city', 'grownups'];
  var GREET = {
    detective: 'Shape detective! Count the sides and corners!',
    sticks: 'Build a shape! Tap the glowing lines to put the sticks in!',
    puzzle: 'Shape puzzles! Drag the pieces into the picture!',
    lab: 'Roll or stack? Guess, then watch!',
    spotter: 'Find the shape! Listen carefully!',
    city: 'My Shape City! Drag a piece onto your city, or tap a piece then tap your city!',
    grownups: 'Shape readiness, skill by skill.'
  };
  function showView(name) {
    VIEWS.forEach(function (v) { $('view-' + v).hidden = v !== name; });
    $('hub-back-btn').hidden = name === 'hub';
    document.querySelector('.back-btn').style.visibility = name === 'hub' ? 'visible' : 'hidden';
    window.scrollTo(0, 0);
    if (GREET[name] && name !== 'hub') say(GREET[name]);
    if (name === 'detective') startDetRound(detMode);
    if (name === 'sticks') startStickRound();
    if (name === 'puzzle') startPuzzleRound();
    if (name === 'lab') startRollRound();
    if (name === 'spotter') startSpotRound();
    if (name === 'city') renderCity();
    if (name === 'grownups') renderGrownups();
  }
  api.showView = showView;
  document.querySelectorAll('[data-go]').forEach(function (b) {
    b.addEventListener('click', function () { popEl(b); burstEl(b, 12); happyChime(); setTimeout(function () { showView(b.getAttribute('data-go')); }, reducedMotion ? 60 : 160); });
  });
  $('hub-back-btn').addEventListener('click', function () { popEl($('hub-back-btn')); happyChime(); showView('hub'); setSpeech('Hello! Let\u2019s play with shapes!'); });
  $('grownups-btn').addEventListener('click', function () { popEl($('grownups-btn')); happyChime(); showView('grownups'); });

  function shapeChoice(kind, fill, onPick) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'shape-choice'; b.setAttribute('aria-label', DEFS[kind].name);
    b.innerHTML = shapeSVG(kind, fill, { face: false });
    b.addEventListener('click', function () { popEl(b); onPick(b, kind); });
    return b;
  }

  /* ================= MODE 1: Detective ================= */
  var detMode = 'sides', detState = null;
  function detTransform(kind) {
    var lvl = Math.max(levelOf('attributes_sides_corners'), levelOf('shapes_2d_varied'));
    if (guidesOn('attributes_sides_corners') || lvl === 1) return { rot: 0, sx: 1, sy: 1, variant: {} };
    if (lvl === 2) return { rot: rand(-35, 35), sx: 0.8 + Math.random() * 0.45, sy: 0.8 + Math.random() * 0.4, variant: {} };
    return { rot: rand(-70, 70), sx: 0.7 + Math.random() * 0.6, sy: 0.7 + Math.random() * 0.55, variant: { lean: pick(['', 'scalene', 'right']) } };
  }
  function startDetRound(mode) {
    detMode = mode || detMode;
    $('det-panel-count').hidden = false; $('det-panel-sort').hidden = true;
    setDetTabs();
    var pool = ['triangle', 'square', 'rectangle', 'hexagon'];
    if (detMode === 'sides') pool.push('circle');
    var kind = pick(pool), fill = pick([FILLS.sunny, FILLS.coral, FILLS.mint, FILLS.grape, FILLS.sky]);
    var tr = detTransform(kind);
    detState = { kind: kind, fill: fill, mode: detMode, counted: 0, recorded: false, done: false, pts: null };
    $('det-next').hidden = true; $('det-choices').innerHTML = '';
    var host = $('det-svg');
    if (kind === 'circle') {
      host.innerHTML = '<svg viewBox="0 0 200 200"><ellipse class="det-shape-main det-curve" cx="100" cy="100" rx="' + (74 * tr.sx) + '" ry="' + (74 * tr.sy) + '" fill="' + fill + '" style="cursor:pointer" transform="rotate(' + tr.rot + ' 100 100)"/>' + faceSVG() + '</svg>';
      $('det-banner').textContent = 'TAP THE CURVY SIDE!';
      say('This one is curvy! Tap all the way round its side!');
      host.querySelector('.det-curve').addEventListener('click', function () {
        if (!detState || detState.done || detState.counted) return;
        detState.counted = 1; this.style.stroke = 'var(--sunny)'; this.style.strokeWidth = '14';
        happyChime(); popEl(host);
        detState.done = true;
        $('det-banner').textContent = '0 STRAIGHT SIDES — IT IS A CIRCLE!';
        if (!detState.recorded) { recordSkill('attributes_sides_corners', true); recordSkill('shapes_2d_varied', true); detState.recorded = true; }
        cheer(host); $('det-next').hidden = false;
        say('It has no straight sides and no corners. It is a circle!');
      });
      return;
    }
    var pts = xform(basePoints(kind, tr.variant), tr.rot, tr.sx, tr.sy);
    detState.pts = pts;
    var total = detMode === 'sides' ? pts.length : pts.length;
    var svg = '<svg viewBox="0 0 200 200"><polygon class="det-shape-main" points="' + ptsAttr(pts) + '" fill="' + fill + '"/>' + faceSVG();
    if (detMode === 'sides') {
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i], b2 = pts[(i + 1) % pts.length];
        svg += '<line class="det-edge" data-i="' + i + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b2[0] + '" y2="' + b2[1] + '"/>';
      }
    } else {
      pts.forEach(function (p, i) { svg += '<circle class="det-corner-hit" data-i="' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="21"/><circle class="det-corner-dot" data-dot="' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="12" style="display:none"/>'; });
    }
    svg += '</svg>';
    host.innerHTML = svg;
    $('det-banner').textContent = detMode === 'sides' ? 'TAP EACH SIDE!' : 'TAP EACH CORNER!';
    say(detMode === 'sides' ? 'How many straight sides? Tap each side and count!' : 'Tap all the corners! Each corner gets a dot!');
    host.querySelectorAll(detMode === 'sides' ? '.det-edge' : '.det-corner-hit').forEach(function (el) {
      el.addEventListener('click', function () {
        if (!detState || detState.done || el.dataset.done === '1') return;
        el.dataset.done = '1';
        if (detMode === 'sides') el.classList.add('is-lit');
        else { var dot = host.querySelector('[data-dot="' + el.dataset.i + '"]'); if (dot) dot.style.display = ''; }
        detState.counted += 1;
        playNumber(detState.counted); popEl(host);
        if (detState.counted >= total) finishDetCount();
      });
    });
    function finishDetCount() {
      var d = DEFS[kind];
      var said = detMode === 'sides' ? d.straight : d.corners;
      $('det-banner').textContent = said + (detMode === 'sides' ? ' SIDES! WHAT SHAPE IS IT?' : ' CORNERS! WHAT SHAPE IS IT?');
      say('You counted ' + said + '! What shape is it?');
      var choices = $('det-choices'); choices.innerHTML = '';
      var others = shuffle(Object.keys(DEFS).filter(function (k) { return k !== kind && k !== 'trapezoid'; })).slice(0, 2);
      shuffle([kind].concat(others)).forEach(function (k) {
        choices.appendChild(shapeChoice(k, k === kind ? fill : pick([FILLS.mint, FILLS.sky, FILLS.grape]), function (btn, pickedKind) {
          if (!detState || detState.done) return;
          if (pickedKind === kind) {
            detState.done = true; btn.classList.add('is-correct');
            if (!detState.recorded) { recordSkill('attributes_sides_corners', true); recordSkill('shapes_2d_varied', true); detState.recorded = true; }
            $('det-banner').textContent = d.straight + ' SIDES, ' + d.corners + ' CORNERS — ' + d.name.toUpperCase() + '!';
            cheer(btn); $('det-next').hidden = false;
            say(d.straight + ' straight sides and ' + d.corners + ' corners — it is a ' + d.name + ', even when it is turned around!');
          } else {
            btn.classList.add('is-wobble');
            if (!detState.recorded) { recordSkill('attributes_sides_corners', false); recordSkill('shapes_2d_varied', false); detState.recorded = true; }
            say('That is a ' + DEFS[pickedKind].name + '. Count again — this one has ' + said + '!');
          }
        }));
      });
    }
  }
  $('det-next').addEventListener('click', function () { popEl($('det-next')); startDetRound(detMode); });
  function setDetTabs() {
    $('tab-sides').classList.toggle('is-active', detMode === 'sides');
    $('tab-corners').classList.toggle('is-active', detMode === 'corners');
    $('tab-sort').classList.toggle('is-active', detMode === 'sort');
  }
  $('tab-sides').addEventListener('click', function () { detMode = 'sides'; happyChime(); startDetRound('sides'); });
  $('tab-corners').addEventListener('click', function () { detMode = 'corners'; happyChime(); startDetRound('corners'); });
  $('tab-sort').addEventListener('click', function () { detMode = 'sort'; happyChime(); startSortRound(); });

  /* Sorting twist */
  var sortState = null;
  function startSortRound() {
    detMode = 'sort'; setDetTabs();
    $('det-panel-count').hidden = true; $('det-panel-sort').hidden = false;
    var byCorners = Math.random() < 0.5;
    sortState = { byCorners: byCorners, recorded: false, done: 0, selected: null };
    $('sort-next').hidden = true;
    var itemsA, itemsB;
    if (byCorners) {
      $('bin-a-label').textContent = '3 CORNERS'; $('bin-b-label').textContent = '4 CORNERS';
      $('bin-a-icon').innerHTML = shapeSVG('triangle', FILLS.sunny, {});
      $('bin-b-icon').innerHTML = shapeSVG('square', FILLS.sky, {});
      itemsA = ['triangle', 'triangle', 'triangle']; itemsB = ['square', 'rectangle', 'diamond'];
    } else {
      $('bin-a-label').textContent = 'STRAIGHT SIDES'; $('bin-b-label').textContent = 'CURVY SIDE';
      $('bin-a-icon').innerHTML = shapeSVG('hexagon', FILLS.mint, {});
      $('bin-b-icon').innerHTML = shapeSVG('circle', FILLS.coral, {});
      itemsA = ['triangle', 'square', 'hexagon']; itemsB = ['circle', 'circle', 'circle'];
    }
    $('bin-a-items').innerHTML = ''; $('bin-b-items').innerHTML = '';
    var pile = $('sort-pile'); pile.innerHTML = '';
    var all = shuffle(itemsA.map(function (k) { return { k: k, bin: 'a' }; }).concat(itemsB.map(function (k) { return { k: k, bin: 'b' }; })));
    sortState.total = all.length;
    all.forEach(function (item) {
      var chip = document.createElement('button');
      chip.type = 'button'; chip.className = 'sort-chip'; chip.dataset.bin = item.bin; chip.dataset.kind = item.k;
      chip.setAttribute('aria-label', DEFS[item.k].name);
      chip.innerHTML = shapeSVG(item.k, pick([FILLS.sunny, FILLS.coral, FILLS.mint, FILLS.grape, FILLS.sky]), { sx: item.k === 'circle' ? (0.8 + Math.random() * 0.4) : 1, sy: item.k === 'circle' ? (0.75 + Math.random() * 0.4) : 1, rot: rand(-25, 25) });
      chip.addEventListener('click', function () {
        if (sortState && sortState.suppressUntil && Date.now() < sortState.suppressUntil) return;
        if (chip.classList.contains('is-sorted')) return;
        pile.querySelectorAll('.sort-chip').forEach(function (c) { c.classList.remove('is-selected'); });
        chip.classList.add('is-selected'); sortState.selected = chip; popEl(chip); happyChime();
      });
      chip.addEventListener('pointerdown', function (ev) { startChipDrag(ev, chip); });
      pile.appendChild(chip);
    });
    say(byCorners ? 'Sort the shapes! Triangles have 3 corners. Squares have 4 corners. Drag a shape to its home, or tap it then tap its home!' : 'Sort the shapes! Some have straight sides, some are curvy. Drag a shape to its home, or tap it then tap its home!');
    function sortInto(bin, chip) {
      if (!chip || chip.classList.contains('is-sorted')) return;
      if (chip.dataset.bin === bin) {
        chip.classList.add('is-sorted'); chip.classList.remove('is-selected');
        var host = $(bin === 'a' ? 'bin-a-items' : 'bin-b-items');
        var mini = document.createElement('span'); mini.innerHTML = shapeSVG(chip.dataset.kind, FILLS.starlight, {});
        host.appendChild(mini);
        sortState.done += 1; sortState.selected = null; happyChime(); burstEl(chip, 8);
        if (sortState.done >= sortState.total) {
          if (!sortState.recorded) { recordSkill('attributes_sides_corners', true); sortState.recorded = true; }
          var binEl = $(bin === 'a' ? 'bin-a' : 'bin-b');
          cheer(binEl); $('sort-next').hidden = false;
          say('All sorted! Great detective work!');
        }
      } else {
        chip.classList.add('is-wobble');
        if (!sortState.recorded) { recordSkill('attributes_sides_corners', false); sortState.recorded = true; }
        var k = chip.dataset.kind, d = DEFS[k];
        say(d.curved ? 'The circle is curvy all the way round!' : 'The ' + d.name + ' has ' + d.corners + ' corners and ' + d.straight + ' straight sides!');
        $(chip.dataset.bin === 'a' ? 'bin-a' : 'bin-b').classList.add('is-hint');
        setTimeout(function () { $('bin-a').classList.remove('is-hint'); $('bin-b').classList.remove('is-hint'); }, 900);
      }
    }
    sortState.sortInto = sortInto;
    function binAt(x, y) {
      var found = null;
      ['bin-a', 'bin-b'].forEach(function (id) {
        var r = $(id).getBoundingClientRect();
        if (x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12) found = id;
      });
      return found;
    }
    function startChipDrag(ev, chip) {
      if (chip.classList.contains('is-sorted')) return;
      var sx = ev.clientX, sy = ev.clientY, ghost = null;
      function move(e2) {
        if (!ghost && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) > 12) {
          ghost = chip.cloneNode(true);
          ghost.className = 'drag-ghost sort-chip';
          ghost.style.width = '96px'; ghost.style.height = '96px';
          document.body.appendChild(ghost);
          chip.style.opacity = '.35';
        }
        if (!ghost) return;
        ghost.style.left = e2.clientX + 'px'; ghost.style.top = e2.clientY + 'px';
        var over = binAt(e2.clientX, e2.clientY);
        $('bin-a').classList.toggle('is-over', over === 'bin-a');
        $('bin-b').classList.toggle('is-over', over === 'bin-b');
      }
      function up(e2) {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        $('bin-a').classList.remove('is-over'); $('bin-b').classList.remove('is-over');
        chip.style.opacity = '';
        if (!ghost) return;
        ghost.remove();
        if (sortState) sortState.suppressUntil = Date.now() + 250;
        var id = binAt(e2.clientX, e2.clientY);
        if (id) sortInto(id === 'bin-a' ? 'a' : 'b', chip);
      }
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    }
  }
  $('bin-a').addEventListener('click', function () { if (sortState && sortState.selected) sortState.sortInto('a', sortState.selected); });
  $('bin-b').addEventListener('click', function () { if (sortState && sortState.selected) sortState.sortInto('b', sortState.selected); });
  $('sort-next').addEventListener('click', function () { popEl($('sort-next')); startSortRound(); });

  /* ================= MODE 2: Build a Shape (tap the glowing sides) ================= */
  var buildState = null;
  function startStickRound() {
    var lvl = levelOf('compose_shapes');
    var pool = lvl >= 2 ? ['triangle', 'square', 'rectangle', 'hexagon'] : ['triangle', 'square'];
    var kind = pick(pool);
    /* Build-a-Shape shapes always sit upright and true: no rotation, no stretch, no lean. */
    var tr = { rot: 0, sx: 1, sy: 1, variant: {} };
    var pts = xform(basePoints(kind, tr.variant), tr.rot, tr.sx, tr.sy);
    var total = pts.length;
    var prebuilt = 0;
    if (lvl >= 2 && total >= 4 && Math.random() < 0.55) prebuilt = rand(1, total - 2);
    else if (lvl >= 2 && Math.random() < 0.4) prebuilt = 1;
    var built = [];
    for (var i = 0; i < prebuilt; i++) built.push(i);
    buildState = { kind: kind, pts: pts, total: total, built: built, prebuilt: prebuilt, recorded: false, done: false, preview: null, fill: pick([FILLS.sunny, FILLS.coral, FILLS.mint, FILLS.grape, FILLS.sky]) };
    previewLatch = null;
    $('build-sides-pill').classList.remove('is-lit');
    $('build-corners-pill').classList.remove('is-lit');
    $('sticks-next').hidden = true;
    $('sticks-banner').textContent = prebuilt ? 'FINISH THE ' + DEFS[kind].name.toUpperCase() + '!' : 'BUILD A ' + DEFS[kind].name.toUpperCase() + '!';
    renderBuild();
    if (prebuilt) say('Finish the ' + DEFS[kind].name + '! Tap the glowing lines to put the last sticks in!');
    else say('Build a ' + DEFS[kind].name + '! It needs ' + total + ' sticks. Tap the glowing lines!');
  }
  function renderBuild() {
    if (!buildState) return;
    var st = buildState, pts = st.pts;
    $('build-recap').hidden = !st.done;
    if (st.done) {
      $('build-sides-pill').innerHTML = '&#9644; ' + st.total + (st.total === 1 ? ' SIDE' : ' SIDES');
      $('build-corners-pill').innerHTML = '&#11044; ' + DEFS[st.kind].corners + (DEFS[st.kind].corners === 1 ? ' CORNER' : ' CORNERS');
    }
    var svg = '<svg viewBox="0 0 200 200">';
    if (st.done) svg += '<polygon points="' + ptsAttr(pts) + '" fill="' + st.fill + '" stroke="#141B3D" stroke-width="6" stroke-linejoin="round"/><g transform="translate(100 106) scale(0.58) translate(-100 -100)">' + faceSVG() + '</g>';
    for (var i = 0; i < st.total; i++) {
      var a = pts[i], b = pts[(i + 1) % st.total];
      if (st.built.indexOf(i) >= 0) {
        svg += '<line class="build-line" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>';
      } else if (!st.done) {
        svg += '<line class="build-ghost-line" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>' +
               '<line class="build-hit" data-i="' + i + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>';
      }
    }
    if (st.done && st.confirm) {
      var upto = st.confirm.upto, ci;
      if (st.confirm.type === 'corner') {
        for (ci = 0; ci < st.total; ci++) { var ca = pts[ci], cb = pts[(ci + 1) % st.total]; svg += '<line class="build-confirm-line" x1="' + ca[0] + '" y1="' + ca[1] + '" x2="' + cb[0] + '" y2="' + cb[1] + '"/>'; }
        for (ci = 0; ci < upto; ci++) { svg += '<circle cx="' + pts[ci][0] + '" cy="' + pts[ci][1] + '" r="11" fill="#FF6B6B" stroke="#141B3D" stroke-width="4"/><text class="build-num" x="' + pts[ci][0] + '" y="' + pts[ci][1] + '">' + (ci + 1) + '</text>'; }
      } else {
        for (ci = 0; ci < upto; ci++) {
          var ea = pts[ci], eb = pts[(ci + 1) % st.total], mx = (ea[0] + eb[0]) / 2, my = (ea[1] + eb[1]) / 2;
          svg += '<line class="build-confirm-line" x1="' + ea[0] + '" y1="' + ea[1] + '" x2="' + eb[0] + '" y2="' + eb[1] + '"/><circle cx="' + mx + '" cy="' + my + '" r="10" fill="#FFC93C" stroke="#141B3D" stroke-width="4"/><text class="build-num" x="' + mx + '" y="' + my + '">' + (ci + 1) + '</text>';
        }
      }
    }
    if (st.done && !st.confirm && st.preview) {
      var pi2;
      if (st.preview === 'side') {
        for (pi2 = 0; pi2 < st.total; pi2++) {
          var pa = pts[pi2], pb = pts[(pi2 + 1) % st.total], pmx = (pa[0] + pb[0]) / 2, pmy = (pa[1] + pb[1]) / 2;
          svg += '<line class="build-confirm-line" x1="' + pa[0] + '" y1="' + pa[1] + '" x2="' + pb[0] + '" y2="' + pb[1] + '"/><circle cx="' + pmx + '" cy="' + pmy + '" r="10" fill="#FFC93C" stroke="#141B3D" stroke-width="4"/><text class="build-num" x="' + pmx + '" y="' + pmy + '">' + (pi2 + 1) + '</text>';
        }
      } else {
        for (pi2 = 0; pi2 < st.total; pi2++) {
          svg += '<circle cx="' + pts[pi2][0] + '" cy="' + pts[pi2][1] + '" r="12" fill="#FF6B6B" stroke="#141B3D" stroke-width="4"/><text class="build-num" x="' + pts[pi2][0] + '" y="' + pts[pi2][1] + '">' + (pi2 + 1) + '</text>';
        }
      }
    }
    pts.forEach(function (p) { svg += '<circle class="build-dot" cx="' + p[0] + '" cy="' + p[1] + '" r="9"/>'; });
    svg += '</svg>';
    var host = $('sticks-svg'); host.innerHTML = svg;
    if (st.done) {
      var doneSvg = host.querySelector('svg');
      if (doneSvg) doneSvg.addEventListener('click', function () { if (buildState && buildState.done && !buildState.confirming) runBuildConfirm(); });
    }
    host.querySelectorAll('.build-hit').forEach(function (el) {
      el.addEventListener('click', function () {
        if (!buildState || buildState.done) return;
        var i = +el.dataset.i;
        if (buildState.built.indexOf(i) >= 0) return;
        buildState.built.push(i);
        playNumber(buildState.built.length);
        happyChime();
        if (buildState.built.length >= buildState.total) {
          buildState.done = true;
          if (!buildState.recorded) { recordSkill('compose_shapes', true); buildState.recorded = true; }
          renderBuild();
          $('sticks-banner').textContent = 'YOU BUILT A ' + DEFS[buildState.kind].name.toUpperCase() + '!';
          say('You built a ' + DEFS[buildState.kind].name + '!');
          runBuildConfirm();
        } else {
          renderBuild();
          popEl(host);
        }
      });
    });
    var left = st.total - st.built.length;
    var tray = $('build-tray');
    if (st.done) { tray.innerHTML = '<span class="build-tray-label">ALL DONE!</span>'; return; }
    var icons = '';
    for (var k = 0; k < left; k++) icons += '<span class="tray-stick" aria-hidden="true"></span>';
    tray.innerHTML = icons + '<span class="build-tray-label">' + left + (left === 1 ? ' STICK TO GO!' : ' STICKS TO GO!') + '</span>';
  }
  var previewLatch = null;
  function setBuildPreview(kind) {
    if (!buildState || !buildState.done || buildState.confirming) return;
    buildState.preview = kind;
    $('build-sides-pill').classList.toggle('is-lit', kind === 'side');
    $('build-corners-pill').classList.toggle('is-lit', kind === 'corner');
    renderBuild();
  }
  function wireRecapPill(id, kind, spoken) {
    var pill = $(id);
    pill.addEventListener('pointerenter', function () { setBuildPreview(kind); });
    pill.addEventListener('pointerleave', function () { setBuildPreview(previewLatch); });
    pill.addEventListener('focus', function () { setBuildPreview(kind); });
    pill.addEventListener('blur', function () { setBuildPreview(previewLatch); });
    pill.addEventListener('click', function () {
      popEl(pill); happyChime();
      previewLatch = previewLatch === kind ? null : kind;
      setBuildPreview(previewLatch || kind);
      if (previewLatch === kind && buildState && buildState.done) say(spoken());
      if (!previewLatch) setBuildPreview(null);
    });
  }
  wireRecapPill('build-sides-pill', 'side', function () { return 'These are the sides! The straight lines of the ' + DEFS[buildState.kind].name + '. It has ' + buildState.total + ' sides!'; });
  wireRecapPill('build-corners-pill', 'corner', function () { return 'These are the corners! The pointy bits where two sides meet. It has ' + DEFS[buildState.kind].corners + ' corners!'; });
  function runBuildConfirm() {
    var st = buildState;
    if (!st || !st.done) return;
    st.confirmRun = (st.confirmRun || 0) + 1;
    var run = st.confirmRun;
    st.confirming = true;
    st.confirm = { type: 'side', upto: 0 };
    renderBuild();
    function alive() { return buildState === st && st.confirmRun === run; }
    function stepSide() {
      if (!alive()) return;
      if (st.confirm.upto < st.total) {
        st.confirm.upto += 1;
        playNumber(st.confirm.upto);
        renderBuild();
        setTimeout(stepSide, reducedMotion ? 220 : 540);
        return;
      }
      $('sticks-banner').textContent = st.total + ' SIDES!';
      say('A ' + DEFS[st.kind].name + ' has ' + st.total + ' sides!');
      setTimeout(stepCorner, reducedMotion ? 350 : 1000);
    }
    function stepCorner() {
      if (!alive()) return;
      if (st.confirm.type !== 'corner') { st.confirm = { type: 'corner', upto: 0 }; renderBuild(); }
      if (st.confirm.upto < DEFS[st.kind].corners) {
        st.confirm.upto += 1;
        playNumber(st.confirm.upto);
        renderBuild();
        setTimeout(stepCorner, reducedMotion ? 220 : 540);
        return;
      }
      st.confirming = false;
      st.confirm = null;
      renderBuild();
      $('sticks-banner').textContent = st.total + ' SIDES AND ' + DEFS[st.kind].corners + ' CORNERS!';
      $('sticks-next').hidden = false;
      cheer($('sticks-svg'));
      say('You built a ' + DEFS[st.kind].name + '! It has ' + st.total + ' sides and ' + DEFS[st.kind].corners + ' corners!');
    }
    setTimeout(stepSide, reducedMotion ? 200 : 800);
  }
  $('sticks-clear').addEventListener('click', function () {
    if (!buildState) return;
    popEl($('sticks-clear'));
    buildState.confirmRun = (buildState.confirmRun || 0) + 1;
    buildState.confirming = false;
    buildState.confirm = null;
    buildState.preview = null;
    previewLatch = null;
    $('build-sides-pill').classList.remove('is-lit');
    $('build-corners-pill').classList.remove('is-lit');
    buildState.built = [];
    for (var i = 0; i < buildState.prebuilt; i++) buildState.built.push(i);
    buildState.done = false;
    $('sticks-next').hidden = true;
    $('sticks-banner').textContent = buildState.prebuilt ? 'FINISH THE ' + DEFS[buildState.kind].name.toUpperCase() + '!' : 'BUILD A ' + DEFS[buildState.kind].name.toUpperCase() + '!';
    renderBuild();
    happyChime();
  });
  $('sticks-next').addEventListener('click', function () { popEl($('sticks-next')); startStickRound(); });

  /* ================= MODE 3: Shape Puzzles ================= */
  var PUZZLES = [
    { name: 'house', pieces: [
      { id: 'base', pts: [[-58, -58], [58, -58], [58, 58], [-58, 58]], fill: FILLS.sky, slot: [320, 205], rot: 0, start: [115, 360], srot: 0 },
      { id: 'roof', pts: [[-85, 42], [85, 42], [0, -62]], fill: FILLS.coral, slot: [320, 92], rot: 0, start: [310, 362], srot: 0 },
      { id: 'door', pts: [[-23, -40], [23, -40], [23, 40], [-23, 40]], fill: FILLS.sunny, slot: [320, 222], rot: 0, start: [505, 358], srot: 90 }
    ] },
    { name: 'rocket', pieces: [
      { id: 'nose', pts: [[0, -58], [-50, 36], [50, 36]], fill: FILLS.coral, slot: [320, 72], rot: 0, start: [105, 355], srot: 45 },
      { id: 'body', pts: [[-48, -66], [48, -66], [48, 66], [-48, 66]], fill: FILLS.sky, slot: [320, 178], rot: 0, start: [265, 360], srot: 0 },
      { id: 'finL', pts: [[-6, -38], [-58, 38], [-6, 38]], fill: FILLS.grape, slot: [252, 240], rot: 0, start: [425, 355], srot: 0 },
      { id: 'finR', pts: [[6, -38], [6, 38], [58, 38]], fill: FILLS.mint, slot: [388, 240], rot: 0, start: [545, 355], srot: 0 },
      { id: 'window', circle: 24, fill: FILLS.starlight, slot: [320, 160], rot: 0, start: [185, 362], srot: 0 }
    ] },
    { name: 'hexagon', pieces: [
      { id: 'top', pts: [[-88, 0], [-44, -74], [44, -74], [88, 0]], fill: FILLS.sunny, slot: [320, 142], rot: 0, start: [150, 358], srot: 0 },
      { id: 'bottom', pts: [[-88, 0], [-44, -74], [44, -74], [88, 0]], fill: FILLS.mint, slot: [320, 142], rot: 180, start: [470, 358], srot: 0 }
    ] }
  ];
  var puzzleState = null;
  function angleDiff(a, b, symmetry) {
    var d = Math.abs(((a - b) % symmetry + symmetry) % symmetry);
    return Math.min(d, symmetry - d);
  }
  function startPuzzleRound() {
    var lvl = levelOf('compose_shapes');
    var puzzle = lvl >= 3 ? PUZZLES[2] : pick(PUZZLES.slice(0, 2));
    var blank = lvl >= 2 && !guidesOn('compose_shapes');
    puzzleState = { puzzle: puzzle, blank: blank, recorded: false, done: false, selected: null, pieces: [] };
    $('puzzle-next').hidden = true;
    puzzleState.pieces = puzzle.pieces.map(function (p) {
      return { id: p.id, pts: p.pts || null, circle: p.circle || 0, fill: p.fill, slotX: p.slot[0], slotY: p.slot[1], slotRot: p.rot, x: p.start[0], y: p.start[1], rot: p.srot, placed: false };
    });
    say(blank ? 'This one has no lines! Drag the pieces to make a ' + puzzle.name + '!' : 'Drag the pieces into the ' + puzzle.name + '! Tap a piece, then tap Turn It to spin it!');
    renderPuzzle();
  }
  function pieceShape(p) {
    if (p.circle) return '<circle r="' + p.circle + '" fill="' + p.fill + '" stroke="#141B3D" stroke-width="7"/>';
    return '<polygon points="' + ptsAttr(p.pts) + '" fill="' + p.fill + '" stroke="#141B3D" stroke-width="7" stroke-linejoin="round"/>';
  }
  function renderPuzzle() {
    var svg = '<svg viewBox="0 0 640 430" id="puzzle-board">';
    puzzleState.pieces.forEach(function (p) {
      svg += '<g class="puzzle-slot' + (puzzleState.blank ? ' is-blank' : '') + '" transform="translate(' + p.slotX + ' ' + p.slotY + ') rotate(' + p.slotRot + ')">' + pieceShape(p) + '</g>';
    });
    puzzleState.pieces.forEach(function (p) {
      svg += '<g class="puzzle-piece' + (p.placed ? ' is-placed' : '') + (puzzleState.selected === p ? ' is-selected' : '') + '" data-id="' + p.id + '" transform="translate(' + p.x + ' ' + p.y + ') rotate(' + p.rot + ')">' + pieceShape(p) + '</g>';
    });
    svg += '</svg>';
    var host = $('puzzle-svg'); host.innerHTML = svg;
    var board = host.querySelector('#puzzle-board');
    board.querySelectorAll('.puzzle-piece').forEach(function (el) {
      el.addEventListener('pointerdown', function (ev) { startPieceDrag(ev, el, board); });
    });
  }
  function svgPoint(board, ev) {
    var pt = board.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    return pt.matrixTransform(board.getScreenCTM().inverse());
  }
  function startPieceDrag(ev, el, board) {
    var p = puzzleState.pieces.filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!p || p.placed || puzzleState.done) return;
    ev.preventDefault();
    puzzleState.selected = p; renderPuzzle();
    var start = svgPoint(board, ev), offX = p.x - start.x, offY = p.y - start.y, moved = false;
    var live = $('puzzle-svg').querySelector('[data-id="' + p.id + '"]');
    function move(e2) {
      moved = true;
      var pt = svgPoint(board, e2);
      p.x = Math.round(pt.x + offX); p.y = Math.round(pt.y + offY);
      if (live) live.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ') rotate(' + p.rot + ')');
    }
    function up() {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      if (moved) trySnap(p);
      renderPuzzle();
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }
  function trySnap(p) {
    var dist = Math.hypot(p.x - p.slotX, p.y - p.slotY);
    var symmetry = p.circle ? 360 : (p.id === 'base' || p.id === 'body' ? 90 : (p.id === 'door' ? 180 : 360));
    var ad = p.circle ? 0 : angleDiff(p.rot, p.slotRot, symmetry);
    if (dist <= 26 && ad <= 16) {
      p.x = p.slotX; p.y = p.slotY; p.rot = p.slotRot; p.placed = true;
      happyChime(); note(650, 0, .15);
      say('That fits!');
      checkPuzzleDone();
      return;
    }
    var nearOther = puzzleState.pieces.some(function (o) { return o !== p && Math.hypot(p.x - o.slotX, p.y - o.slotY) <= 26; });
    if (nearOther) {
      if (!puzzleState.recorded) { recordSkill('compose_shapes', false); puzzleState.recorded = true; }
      say('That hole is a different shape. Look at the corners!');
    } else if (dist <= 60 && ad > 16) {
      say('Nearly! Tap Turn It to spin the piece!');
    }
  }
  function checkPuzzleDone() {
    if (!puzzleState.pieces.every(function (p) { return p.placed; })) return;
    puzzleState.done = true;
    if (!puzzleState.recorded) { recordSkill('compose_shapes', true); puzzleState.recorded = true; }
    $('puzzle-next').hidden = false;
    cheer($('puzzle-svg'));
    say('You made a ' + puzzleState.puzzle.name + '! The pieces fit together!');
  }
  $('puzzle-rotate').addEventListener('click', function () {
    if (!puzzleState || !puzzleState.selected || puzzleState.selected.placed) { say('Tap a piece first, then tap Turn It!'); return; }
    popEl($('puzzle-rotate'));
    var p = puzzleState.selected;
    p.rot = (p.rot + 45) % 360;
    note(560, 0, .12);
    trySnap(p);
    renderPuzzle();
  });
  $('puzzle-next').addEventListener('click', function () { popEl($('puzzle-next')); startPuzzleRound(); });

  /* ================= MODE 4: Flat vs Solid Lab ================= */
  function solidSVG(kind) {
    var face = '<circle cx="-14" cy="-6" r="6" fill="#141B3D"/><circle cx="14" cy="-6" r="6" fill="#141B3D"/><path d="M-13 12 Q0 22 13 12" fill="none" stroke="#141B3D" stroke-width="6" stroke-linecap="round"/>';
    if (kind === 'sphere') return '<circle class="solid-face" r="62" fill="' + FILLS.coral + '"/>' + face;
    if (kind === 'cube') return '<polygon class="solid-face" points="0,-64 56,-32 56,34 0,66 -56,34 -56,-32" fill="' + FILLS.sky + '"/><polygon class="solid-face" points="0,-64 56,-32 0,0 -56,-32" fill="' + FILLS.mint + '"/><polygon class="solid-face" points="0,0 56,-32 56,34 0,66" fill="' + FILLS.grape + '"/>' + face;
    if (kind === 'cuboid') return '<polygon class="solid-face" points="-30,-58 62,-30 62,28 -30,58 -84,28 -84,-30" fill="' + FILLS.sky + '"/><polygon class="solid-face" points="-30,-58 62,-30 -30,2 -84,-30" fill="' + FILLS.sunny + '"/>' + face;
    if (kind === 'cylinder') return '<path class="solid-face" d="M-52 -48 L-52 48 A52 17 0 0 0 52 48 L52 -48 Z" fill="' + FILLS.grape + '"/><ellipse class="solid-face" cx="0" cy="-48" rx="52" ry="17" fill="' + FILLS.mint + '"/>' + face;
    return '<polygon class="solid-face" points="0,-70 58,44 -58,44" fill="' + FILLS.sunny + '"/><ellipse class="solid-face" cx="0" cy="44" rx="58" ry="15" fill="' + FILLS.coral + '"/>' + face;
  }
  var SOLIDS = {
    sphere: { name: 'ball', behaviour: 'ROLL', why: 'A ball is round all over, so it rolls!' },
    cube: { name: 'block', behaviour: 'STACK', why: 'A block has flat faces, so it stacks!' },
    cylinder: { name: 'can', behaviour: 'ROLL', why: 'A can is round on its side, so it rolls!' },
    cone: { name: 'party hat', behaviour: 'SLIDE', why: 'A party hat slides down on its side!' }
  };
  var rollState = null;
  function renderRoll(anim) {
    var k = rollState.kind;
    var svg = '<svg viewBox="0 0 640 360">' +
      '<polygon points="90,290 560,290 560,170" fill="#4EA8FF" stroke="#141B3D" stroke-width="7" stroke-linejoin="round"/>' +
      '<rect x="470" y="238" width="90" height="52" fill="#4ECDC4" stroke="#141B3D" stroke-width="6"/>' +
      '<g id="roll-solid" class="lab-moving" transform="translate(200 190)"><g id="roll-spin">' + solidSVG(k) + '</g></g></svg>';
    $('roll-svg').innerHTML = svg;
    if (anim) {
      var g = $('roll-solid'), spin = $('roll-spin');
      requestAnimationFrame(function () {
        if (rollState.behaviour === 'ROLL') { g.style.transform = 'translate(215px, 58px)'; spin.style.transition = 'transform 1.1s ease'; spin.style.transform = 'rotate(260deg)'; }
        else if (rollState.behaviour === 'SLIDE') { g.style.transform = 'translate(215px, 58px)'; }
        else { g.style.transform = 'translate(315px, -32px)'; }
      });
    }
  }
  function startRollRound() {
    $('lab-panel-roll').hidden = false; $('lab-panel-stamp').hidden = true; setLabTabs(false);
    var kind = pick(Object.keys(SOLIDS));
    rollState = { kind: kind, behaviour: SOLIDS[kind].behaviour, recorded: false, done: false };
    $('roll-next').hidden = true;
    document.querySelectorAll('[data-roll]').forEach(function (b) { b.hidden = false; });
    renderRoll(false);
    say('Here is a ' + SOLIDS[kind].name + '! Will it roll, stack, or slide?');
  }
  document.querySelectorAll('[data-roll]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!rollState || rollState.done) return;
      popEl(b);
      var guessed = b.getAttribute('data-roll'), right = guessed === rollState.behaviour;
      if (!rollState.recorded) { recordSkill('shapes_3d_solid', right); rollState.recorded = true; }
      rollState.done = true;
      renderRoll(true);
      setTimeout(function () {
        $('roll-next').hidden = false;
        document.querySelectorAll('[data-roll]').forEach(function (x) { x.hidden = true; });
        if (right) cheer(b);
        say((right ? 'You guessed it! ' : 'Watch! ') + SOLIDS[rollState.kind].why);
      }, reducedMotion ? 300 : 1250);
    });
  });
  $('roll-next').addEventListener('click', function () { popEl($('roll-next')); startRollRound(); });

  var stampState = null;
  var STAMPS = [
    { solid: 'cube', face: 'square', colour: FILLS.coral },
    { solid: 'cylinder', face: 'circle', colour: FILLS.grape },
    { solid: 'cone', face: 'circle', colour: FILLS.sunny },
    { solid: 'cuboid', face: 'rectangle', colour: FILLS.mint }
  ];
  function renderStamp(revealed) {
    var st = STAMPS[stampState.idx];
    var svg = '<svg viewBox="0 0 640 360">' +
      '<g id="stamp-solid" class="lab-moving" transform="translate(150 165)">' + solidSVG(st.solid) + '</g>' +
      '<rect class="stamp-paper" x="330" y="70" width="250" height="230" rx="18"/>' +
      (revealed ? '<g transform="translate(455 185) scale(1.05)">' + (st.face === 'circle' ? '<circle r="62" fill="' + st.colour + '" stroke="#141B3D" stroke-width="7"/>' : st.face === 'square' ? '<rect x="-62" y="-62" width="124" height="124" fill="' + st.colour + '" stroke="#141B3D" stroke-width="7"/>' : '<rect x="-84" y="-48" width="168" height="96" fill="' + st.colour + '" stroke="#141B3D" stroke-width="7"/>') + '</g>' : '') +
      '</svg>';
    $('stamp-svg').innerHTML = svg;
    if (!revealed) {
      var solidEl = document.querySelector('#stamp-solid');
      if (solidEl) solidEl.addEventListener('pointerdown', function (ev) {
        if (!stampState || stampState.stamped) return;
        var sx = ev.clientX, sy = ev.clientY, ghost = null;
        function overPaper(x, y) { var r = $('stamp-svg').getBoundingClientRect(); return x > r.left + r.width * 0.52 && x < r.right && y > r.top && y < r.bottom; }
        function move(e2) {
          if (!ghost && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) > 12) {
            ghost = document.createElement('div');
            ghost.className = 'drag-ghost';
            ghost.style.width = '150px'; ghost.style.height = '150px';
            ghost.innerHTML = '<svg viewBox="-95 -95 190 190">' + solidSVG(STAMPS[stampState.idx].solid) + '</svg>';
            document.body.appendChild(ghost);
          }
          if (!ghost) return;
          ghost.style.left = e2.clientX + 'px'; ghost.style.top = e2.clientY + 'px';
          $('stamp-svg').classList.toggle('is-over', overPaper(e2.clientX, e2.clientY));
        }
        function up(e2) {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
          $('stamp-svg').classList.remove('is-over');
          if (!ghost) return;
          ghost.remove();
          if (overPaper(e2.clientX, e2.clientY)) $('stamp-go').click();
        }
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
      });
    }
  }
  function startStampRound() {
    stampState = { idx: rand(0, STAMPS.length - 1), recorded: false, done: false, stamped: false };
    $('stamp-next').hidden = true; $('stamp-go').hidden = false; $('stamp-choices').innerHTML = '';
    renderStamp(false);
    say('Dip it in paint and stamp it! What shape will it make? Tap Stamp!');
  }
  $('stamp-go').addEventListener('click', function () {
    if (!stampState || stampState.stamped) return;
    popEl($('stamp-go')); stampState.stamped = true; $('stamp-go').hidden = true;
    var g = $('stamp-solid');
    if (g) g.style.transform = 'translate(150px, 0px)';
    setTimeout(function () {
      renderStamp(true); happyChime();
      var st = STAMPS[stampState.idx];
      say('Stamp! What shape did it make?');
      var host = $('stamp-choices'); host.innerHTML = '';
      shuffle(['circle', 'square', 'rectangle']).forEach(function (k) {
        host.appendChild(shapeChoice(k, FILLS[k === st.face ? 'sunny' : 'sky'] || FILLS.sky, function (btn, pickedKind) {
          if (!stampState || stampState.done) return;
          if (pickedKind === st.face) {
            stampState.done = true; btn.classList.add('is-correct');
            if (!stampState.recorded) { recordSkill('shapes_3d_solid', true); stampState.recorded = true; }
            cheer(btn); $('stamp-next').hidden = false;
            say('Yes! Stamping it makes a ' + st.face + '!');
          } else {
            btn.classList.add('is-wobble');
            if (!stampState.recorded) { recordSkill('shapes_3d_solid', false); stampState.recorded = true; }
            say('Look at the stamp on the paper! What shape is it?');
          }
        }));
      });
    }, reducedMotion ? 250 : 700);
  });
  $('stamp-next').addEventListener('click', function () { popEl($('stamp-next')); startStampRound(); });
  function setLabTabs(stamp) {
    $('tab-roll').classList.toggle('is-active', !stamp);
    $('tab-stamp').classList.toggle('is-active', stamp);
  }
  $('tab-roll').addEventListener('click', function () { happyChime(); startRollRound(); });
  $('tab-stamp').addEventListener('click', function () { setLabTabs(true); $('lab-panel-roll').hidden = true; $('lab-panel-stamp').hidden = false; happyChime(); startStampRound(); });

  /* ================= MODE 5: Find the Shape (Spotter) ================= */
  var SPOT_ITEMS = [
    { id: 'sun', shape: 'circle', label: 'circle', x: 3, y: 4, w: 100, html: function () { return shapeSVG('circle', FILLS.sunny, { face: true }); } },
    { id: 'moon', shape: 'circle', label: 'circle', x: 83, y: 3, w: 108, html: function () { return '<img src="../assets/moon-smiling.png" alt="">'; } },
    { id: 'star', shape: 'star', label: 'star', x: 66, y: 5, w: 88, html: function () { return '<svg viewBox="0 0 200 200"><polygon points="100,18 124,76 186,80 138,120 154,182 100,148 46,182 62,120 14,80 76,76" fill="#FFC93C" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/></svg>'; } },
    { id: 'rocket', shape: 'rocket', label: 'rocket', x: 22, y: 34, w: 128, html: function () { return '<img src="../assets/rocket-coral.png" alt="">'; } },
    { id: 'bofur', shape: 'bofur', label: 'Bofur', x: 4, y: 58, w: 138, html: function () { return '<img src="../assets/Bofur-Astronaut.png" alt="">'; } },
    { id: 'roof', shape: 'triangle', label: 'triangle', x: 57, y: 27, w: 138, html: function () { return shapeSVG('triangle', FILLS.coral, {}); } },
    { id: 'house', shape: 'square', label: 'square', x: 59, y: 47, w: 118, html: function () { return shapeSVG('square', FILLS.sky, {}); } },
    { id: 'door', shape: 'rectangle', label: 'rectangle', x: 62, y: 53, w: 46, html: function () { return shapeSVG('rectangle', FILLS.grape, { sy: 1.5 }); } },
    { id: 'ball', shape: 'circle', label: 'circle', x: 37, y: 72, w: 82, html: function () { return shapeSVG('circle', FILLS.coral, { face: true }); } },
    { id: 'planet', shape: 'circle', label: 'circle', x: 81, y: 56, w: 140, html: function () { return '<img src="../assets/planet-counting-3.png" alt="">'; } },
    { id: 'box', shape: 'square', label: 'square', x: 34, y: 52, w: 84, html: function () { return shapeSVG('square', FILLS.mint, {}); } }
  ];
  var SPOT_PROMPTS = [
    { t: 'sun', say: 'Find the circle ABOVE the rocket!' },
    { t: 'roof', say: 'Find the triangle ABOVE the house!' },
    { t: 'house', say: 'Find the square BELOW the triangle!' },
    { t: 'door', say: 'Find the rectangle INSIDE the house!' },
    { t: 'ball', say: 'Find the circle BELOW the rocket!' },
    { t: 'planet', say: 'Find the circle BESIDE the house!' },
    { t: 'box', say: 'Find the square BESIDE the rocket!' },
    { t: 'star', say: 'Find the star BESIDE the moon!' },
    { t: 'moon', say: 'Find the circle ABOVE the planet!' }
  ];
  var spotState = null;
  function startSpotRound() {
    var prompt = pick(SPOT_PROMPTS);
    spotState = { target: prompt.t, recorded: false, done: false };
    $('spot-next').hidden = true;
    var scene = $('spot-scene'); scene.innerHTML = '<span class="scene-ground" aria-hidden="true"></span>';
    SPOT_ITEMS.forEach(function (item) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'spot-item'; b.dataset.id = item.id;
      b.style.left = item.x + '%'; b.style.top = item.y + '%'; b.style.width = item.w + 'px'; b.style.height = item.w + 'px';
      b.setAttribute('aria-label', item.label);
      b.innerHTML = item.html();
      b.addEventListener('click', function () {
        if (!spotState || spotState.done) return;
        if (item.id === spotState.target) {
          spotState.done = true; b.classList.add('is-found');
          if (!spotState.recorded) { recordSkill('spatial_positions', true); spotState.recorded = true; }
          cheer(b); $('spot-next').hidden = false;
          say('You found it! Great looking!');
        } else {
          b.classList.add('is-wobble'); popEl(b);
          if (!spotState.recorded) { recordSkill('spatial_positions', false); spotState.recorded = true; }
          say('That is the ' + item.label + '. Listen again!');
          var targetEl = scene.querySelector('[data-id="' + spotState.target + '"]');
          if (targetEl) { targetEl.classList.remove('is-hint'); void targetEl.offsetWidth; targetEl.classList.add('is-hint'); }
          setTimeout(function () { if (lastSpoken) say(lastSpoken, false); }, 1400);
        }
      });
      scene.appendChild(b);
    });
    /* door sits inside the house square visually */
    var door = scene.querySelector('[data-id="door"]'); if (door) door.style.zIndex = '3';
    say(prompt.say);
  }
  $('spot-next').addEventListener('click', function () { popEl($('spot-next')); startSpotRound(); });

  /* ================= My Shape City ================= */
  var CITY_PIECES = [
    { id: 'tower', name: 'tower', svg: '<svg viewBox="0 0 200 200"><rect x="55" y="30" width="90" height="150" fill="#4EA8FF" stroke="#141B3D" stroke-width="8"/><rect x="78" y="58" width="20" height="20" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/><rect x="108" y="58" width="20" height="20" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/><rect x="78" y="94" width="20" height="20" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/><rect x="108" y="94" width="20" height="20" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/></svg>' },
    { id: 'roof', name: 'roof', svg: '<svg viewBox="0 0 200 200"><polygon points="100,28 182,150 18,150" fill="#FF6B6B" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/></svg>' },
    { id: 'dome', name: 'dome', svg: '<svg viewBox="0 0 200 200"><path d="M22 158 A78 78 0 0 1 178 158 Z" fill="#4ECDC4" stroke="#141B3D" stroke-width="8"/><circle cx="100" cy="62" r="13" fill="#FFC93C" stroke="#141B3D" stroke-width="6"/></svg>' },
    { id: 'arch', name: 'arch', svg: '<svg viewBox="0 0 200 200"><path d="M28 180 L28 96 A72 68 0 0 1 172 96 L172 180 L126 180 L126 108 A26 26 0 0 0 74 108 L74 180 Z" fill="#9B5DE5" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/></svg>' },
    { id: 'window', name: 'window', svg: '<svg viewBox="0 0 200 200"><rect x="38" y="38" width="124" height="124" fill="#FFC93C" stroke="#141B3D" stroke-width="8"/><line x1="100" y1="38" x2="100" y2="162" stroke="#141B3D" stroke-width="8"/><line x1="38" y1="100" x2="162" y2="100" stroke="#141B3D" stroke-width="8"/></svg>' },
    { id: 'house', name: 'house', svg: '<svg viewBox="0 0 200 200"><rect x="38" y="78" width="124" height="96" fill="#4EA8FF" stroke="#141B3D" stroke-width="8"/><polygon points="28,82 100,22 172,82" fill="#FF6B6B" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/><rect x="84" y="118" width="32" height="56" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/></svg>' }
  ];
  var cityPick = null, citySuppressUntil = 0;
  var CITY_POOL_SIZE = 5;
  function cityStock(typeId) {
    var placed = progress.city.filter(function (piece) { return piece.type === typeId; }).length;
    return Math.max(0, CITY_POOL_SIZE - placed);
  }
  function cityPieceName(typeId) {
    var piece = CITY_PIECES.filter(function (t) { return t.id === typeId; })[0];
    return piece ? piece.name : 'piece';
  }
  function placeCityPiece(typeId, clientX, clientY) {
    if (cityStock(typeId) <= 0) {
      cityPick = null;
      say('No more ' + cityPieceName(typeId) + ' pieces! Put one back or choose another piece!');
      renderCity();
      return;
    }
    var r = $('city-canvas').getBoundingClientRect();
    var x = Math.max(0, Math.min(90, ((clientX - r.left) / r.width) * 100 - 4));
    var y = Math.max(0, Math.min(78, ((clientY - r.top) / r.height) * 100 - 8));
    progress.city.push({ type: typeId, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
    cityPick = null; save(); happyChime(); burstEl($('city-canvas'), 10);
    say('What a great city!');
    renderCity();
  }
  function renderCity() {
    var canvas = $('city-canvas'); canvas.innerHTML = '';
    progress.city.forEach(function (st, idx) { canvas.appendChild(cityPieceEl(st, idx)); });
    if (!progress.city.length) {
      var empty = document.createElement('div'); empty.className = 'city-empty';
      empty.textContent = 'Drag a piece here to build!';
      canvas.appendChild(empty);
    }
    var tray = $('city-tray'); tray.innerHTML = '';
    CITY_PIECES.forEach(function (t) {
      var stock = cityStock(t.id);
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tray-piece' + (cityPick === t.id ? ' is-active' : '') + (stock <= 0 ? ' is-empty' : '');
      b.setAttribute('aria-label', t.name + ' piece, ' + stock + ' left'); b.innerHTML = t.svg;
      var badge = document.createElement('span'); badge.className = 'left'; badge.textContent = stock; b.appendChild(badge);
      b.addEventListener('click', function () {
        if (Date.now() < citySuppressUntil) return;
        if (stock <= 0) { say('No more ' + t.name + ' pieces! Put one back or choose another piece!'); return; }
        cityPick = cityPick === t.id ? null : t.id; popEl(b); happyChime(); renderCity();
      });
      b.addEventListener('pointerdown', function (ev) {
        if (stock <= 0) return;
        var sx = ev.clientX, sy = ev.clientY, ghost = null;
        var canvas = $('city-canvas');
        function overCanvas(x, y) { var r = canvas.getBoundingClientRect(); return x >= r.left - 10 && x <= r.right + 10 && y >= r.top - 10 && y <= r.bottom + 10; }
        function move(e2) {
          if (!ghost && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) > 12) {
            ghost = document.createElement('div');
            ghost.className = 'drag-ghost';
            ghost.style.width = '104px'; ghost.style.height = '104px';
            ghost.innerHTML = t.svg;
            document.body.appendChild(ghost);
          }
          if (!ghost) return;
          ghost.style.left = e2.clientX + 'px'; ghost.style.top = e2.clientY + 'px';
          canvas.classList.toggle('is-over', overCanvas(e2.clientX, e2.clientY));
        }
        function up(e2) {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
          canvas.classList.remove('is-over');
          if (!ghost) return;
          ghost.remove();
          citySuppressUntil = Date.now() + 250;
          if (overCanvas(e2.clientX, e2.clientY) && cityStock(t.id) > 0) placeCityPiece(t.id, e2.clientX, e2.clientY);
        }
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
      });
      tray.appendChild(b);
    });
  }
  function cityPieceEl(st, idx) {
    var d = document.createElement('div');
    d.className = 'city-piece-placed'; d.style.left = st.x + '%'; d.style.top = st.y + '%';
    var type = CITY_PIECES.filter(function (t) { return t.id === st.type; })[0] || CITY_PIECES[0];
    d.innerHTML = type.svg;
    d.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      var canvas = $('city-canvas'), r = canvas.getBoundingClientRect();
      var startX = ev.clientX, startY = ev.clientY, moved = false;
      function move(e2) {
        if (Math.abs(e2.clientX - startX) + Math.abs(e2.clientY - startY) > 10) moved = true;
        if (!moved) return;
        st.x = Math.round(Math.max(0, Math.min(90, ((e2.clientX - r.left) / r.width) * 100 - 4)) * 10) / 10;
        st.y = Math.round(Math.max(0, Math.min(78, ((e2.clientY - r.top) / r.height) * 100 - 8)) * 10) / 10;
        d.style.left = st.x + '%'; d.style.top = st.y + '%';
        var tr2 = $('city-tray').getBoundingClientRect();
        $('city-tray').classList.toggle('is-over', e2.clientX >= tr2.left && e2.clientX <= tr2.right && e2.clientY >= tr2.top - 14 && e2.clientY <= tr2.bottom + 14);
      }
      function up(e2) {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        $('city-tray').classList.remove('is-over');
        var tr = $('city-tray').getBoundingClientRect();
        var overTray = e2 && e2.clientX >= tr.left && e2.clientX <= tr.right && e2.clientY >= tr.top - 14 && e2.clientY <= tr.bottom + 14;
        if (moved && overTray) { progress.city.splice(idx, 1); save(); say('Piece back in your tray!'); renderCity(); }
        else if (moved) save();
        else { progress.city.splice(idx, 1); save(); say('Piece back in your tray!'); renderCity(); }
      }
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    });
    return d;
  }
  $('city-canvas').addEventListener('click', function (ev) {
    if (Date.now() < citySuppressUntil) return;
    if (!cityPick || ev.target.closest('.city-piece-placed')) return;
    if (cityStock(cityPick) <= 0) return;
    placeCityPiece(cityPick, ev.clientX, ev.clientY);
  });

  /* ================= Grown-ups ================= */
  function levelLabel(s) { return s.level >= 3 ? 'Turned & tricky' : (s.level === 2 ? 'Turned & stretched' : 'Upright shapes'); }
  function renderGrownups() {
    var host = $('grownups-table'); host.innerHTML = '';
    var head = document.createElement('div'); head.className = 'gu-row gu-head';
    head.innerHTML = '<span>Skill</span><span>Stage</span><span>Tries</span><span>Last 5</span><span>Readiness</span>';
    host.appendChild(head);
    Object.keys(SKILLS).forEach(function (id) {
      var s = progress.skills[id], last5 = s.history.slice(-5);
      var acc = last5.length ? Math.round((last5.filter(Boolean).length / last5.length) * 100) + '%' : '\u2014';
      var ready = !s.attempts ? '<span class="gu-new">Not started</span>' : (last5.length >= 3 && last5.filter(Boolean).length / last5.length >= 0.8 ? '<span class="gu-ready">Ready</span>' : '<span class="gu-growing">Growing</span>');
      var row = document.createElement('div'); row.className = 'gu-row';
      row.innerHTML = '<span>' + SKILLS[id] + '</span><span>' + levelLabel(s) + '</span><span>' + s.attempts + '</span><span>' + acc + '</span><span>' + ready + '</span>';
      host.appendChild(row);
    });
    $('grownups-intro').textContent = 'City pieces placed: ' + progress.city.length + '. Accuracy is the last 5 rounds per skill; shapes turn and stretch more at higher stages, and guides return after 2 misses in a row.';
  }
  $('grownups-copy').addEventListener('click', function () {
    popEl($('grownups-copy'));
    var text = JSON.stringify({ app: 'BofurShapes', exported: new Date().toISOString(), progress: api.getProgress() }, null, 2);
    function done() { say('Progress copied!'); $('grownups-copy').textContent = 'COPIED!'; setTimeout(function () { $('grownups-copy').textContent = 'COPY PROGRESS'; }, 1600); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
    else done();
  });
  $('grownups-reset').addEventListener('click', function () {
    popEl($('grownups-reset'));
    if ($('grownups-reset').dataset.armed === '1') {
      progress = { v: 1, skills: {}, city: [] };
      Object.keys(SKILLS).forEach(function (k) { progress.skills[k] = blankSkill(); });
      cityPick = null; save();
      $('grownups-reset').dataset.armed = ''; $('grownups-reset').textContent = 'START AGAIN';
      renderGrownups(); say('All fresh! Let\u2019s play with shapes again!');
    } else {
      $('grownups-reset').dataset.armed = '1'; $('grownups-reset').textContent = 'TAP AGAIN TO ERASE ALL';
      setTimeout(function () { $('grownups-reset').dataset.armed = ''; $('grownups-reset').textContent = 'START AGAIN'; }, 3500);
    }
  });

  /* Deep link: shapes/?view=detective|sticks|puzzle|lab|spotter|city|grownups (&tab=corners|sort|stamp) */
  var params = new URLSearchParams(window.location.search || '');
  var startView = params.get('view');
  if (startView && VIEWS.indexOf(startView) >= 0 && startView !== 'hub') {
    showView(startView);
    var tab = params.get('tab');
    if (startView === 'detective' && tab === 'corners') { detMode = 'corners'; startDetRound('corners'); }
    if (startView === 'detective' && tab === 'sort') startSortRound();
    if (startView === 'lab' && tab === 'stamp') { setLabTabs(true); $('lab-panel-roll').hidden = true; $('lab-panel-stamp').hidden = false; startStampRound(); }
  }
})();
