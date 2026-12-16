/* Bofur's Phonics — space remake. Hub + activity views (Colours pattern).
   Content: curriculum.js (26 letters, 48 CVC words). No spoken voice for
   now (speech bubbles only); a recorded Gemini voice comes later, behind
   the say() seam. No race track. */
(function () {
  'use strict';
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ORDER = window.BOFUR_LESSON_ORDER || 'abcdefghijklmnopqrstuvwxyz'.split('');
  var LETTERS = window.BOFUR_LETTERS || {};
  var WORDS = window.BOFUR_WORDS || [];

  function $(id) { return document.getElementById(id); }
  function popEl(el) {
    if (!el) return;
    el.classList.remove('is-popped'); void el.offsetWidth; el.classList.add('is-popped');
    setTimeout(function () { el.classList.remove('is-popped'); }, 400);
  }
  var burstLayer = $('burst-layer');
  var BURST = ['#FFC93C', '#FF6B6B', '#4ECDC4', '#9B5DE5', '#4EA8FF', '#FFF6E5'];
  function burst(x, y, count) {
    if (!burstLayer) return;
    var n = reducedMotion ? 5 : (count || 12);
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      var a = (Math.PI * 2 * i) / n + (Math.random() * .4 - .2);
      var d = (reducedMotion ? 26 : 48) + Math.random() * 46;
      s.className = 'burst-spark' + (i % 2 ? ' is-big' : '');
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.background = BURST[i % BURST.length];
      s.style.setProperty('--dx', Math.round(Math.cos(a) * d) + 'px');
      s.style.setProperty('--dy', Math.round(Math.sin(a) * d) + 'px');
      s.style.setProperty('--rot', Math.round(Math.random() * 180 - 90) + 'deg');
      burstLayer.appendChild(s);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 700); })(s);
    }
  }
  function burstEl(el, count) {
    if (!el) return;
    var r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, count);
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function sample(arr, n, exclude) {
    return shuffle(arr.filter(function (x) { return (exclude || []).indexOf(x) < 0; })).slice(0, n);
  }

  /* ================= WebAudio chimes ================= */
  var audioCtx = null;
  function ensureAudio() {
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      if (!audioCtx) audioCtx = new C();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch (e) { return null; }
  }
  function note(freq, delay, dur) {
    var ctx = ensureAudio(); if (!ctx) return;
    try {
      var t = ctx.currentTime + (delay || 0);
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(.001, t);
      g.gain.exponentialRampToValueAtTime(.13, t + .02);
      g.gain.exponentialRampToValueAtTime(.001, t + (dur || .25));
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + (dur || .25) + .05);
    } catch (e) {}
  }
  function happyChime() { note(523.25, 0, .2); note(659.25, .07, .22); note(783.99, .14, .3); }
  function tryChime() { note(329.63, 0, .2); note(293.66, .09, .24); }
  function celebrateChime() { note(523.25, 0, .18); note(659.25, .06, .2); note(783.99, .12, .3); note(1046.5, .18, .34); }

  /* ================= Progress (bofur-progress-v2, legacy migrated) ================= */
  var progress = { v: 2, taught: [], skills: {}, lastLetter: null };
  function loadProgress() {
    try {
      var raw = window.localStorage.getItem('bofur-progress-v2');
      var data = raw ? JSON.parse(raw) : null;
      if (!data) {
        var legacy = window.localStorage.getItem('bofur-progress');
        data = legacy ? JSON.parse(legacy) : null;
      }
      if (data && typeof data === 'object') {
        if (Array.isArray(data.taught)) {
          progress.taught = data.taught.filter(function (c, i, arr) { return !!LETTERS[c] && arr.indexOf(c) === i; });
        }
        /* Sanitise stored skills: an older/corrupt save (string where an
           object belongs, unknown letter keys) must never crash lesson
           code that does progress.skills[ch].traced etc. */
        if (data.skills && typeof data.skills === 'object' && !Array.isArray(data.skills)) {
          ORDER.forEach(function (ch) {
            var s = data.skills[ch];
            if (s && typeof s === 'object') {
              progress.skills[ch] = { heard: !!s.heard, word: !!s.word, traced: !!s.traced };
            }
          });
        }
        if (typeof data.lastLetter === 'string' && LETTERS[data.lastLetter]) progress.lastLetter = data.lastLetter;
      }
    } catch (e) {}
    progress.taught.forEach(function (ch) {
      // Taught letters count as fully skilled (legacy backfill behaviour).
      progress.skills[ch] = { heard: true, word: true, traced: true };
    });
  }
  function saveProgress() {
    try {
      window.localStorage.setItem('bofur-progress-v2', JSON.stringify(progress));
      $('save-warning').hidden = true;
    } catch (e) {
      $('save-warning').hidden = false;
    }
  }
  function taughtSet() { var s = {}; progress.taught.forEach(function (c) { s[c] = true; }); return s; }
  function nextLetter() {
    for (var i = 0; i < ORDER.length; i++) if (progress.taught.indexOf(ORDER[i]) < 0) return ORDER[i];
    return null;
  }
  function knownWords() {
    var t = taughtSet();
    return WORDS.filter(function (w) { return w.sounds.every(function (s) { return !!t[s]; }); });
  }
  function markSkill(ch, key) {
    var s = progress.skills[ch] || { heard: false, word: false, traced: false };
    s[key] = true; progress.skills[ch] = s; saveProgress();
  }
  function celebrate() {
    celebrateChime();
  }

  /* ================= Bofur speech bubbles (voice arrives with Gemini later) ================= */
  var lastSay = { text: '' };
  function setSpeech(text) {
    document.querySelectorAll('[data-speech]').forEach(function (el) {
      var view = el.closest('.view');
      if (view && !view.hidden) el.textContent = text;
    });
    var hub = $('hub-speech');
    if (hub && !$('view-hub').hidden) hub.textContent = text;
  }
  /* No spoken voice for now: say() only writes the speech bubble.
     Bofur's recorded Gemini voice will wire in here later. */
  function say(text) {
    lastSay = { text: text };
    setSpeech(text);
  }
  function sayLetterSound(ch) {
    var L = LETTERS[ch]; if (!L) return;
    say(L.say + '!');
  }
  function sayWord(word) {
    say(word + '!');
  }
  function gentleTry(text) {
    tryChime();
    say(text || 'Good trying! Listen again!');
  }

  document.querySelectorAll('[data-bofur-repeat]').forEach(function (b) {
    b.addEventListener('click', function () {
      popEl(b); burstEl(b, 8); happyChime();
      if (lastSay.text) say(lastSay.text);
    });
  });
  $('hub-bofur').addEventListener('click', function () {
    popEl($('hub-bofur')); burstEl($('hub-bofur'), 10); happyChime();
    say('Hello! I am Bofur. Let\u2019s learn letter sounds!');
  });

  /* ================= Navigation (Colours pattern) ================= */
  var VIEWS = ['hub', 'sounds', 'letter', 'blend', 'spell', 'trace', 'games', 'grownups'];
  var GREET = {
    sounds: 'Tap a letter planet to learn its sound!',
    blend: 'Blend it! Tap each sound, then drag the star across!',
    spell: 'Spell it! Listen to the word, then tap or drag the letters!',
    trace: 'Tracing! Draw over the letter with your finger!',
    games: 'Games with Bofur! Pick a game to play!',
    grownups: 'Grown-ups only, please!'
  };
  var currentView = 'hub';
  function showView(name) {
    if (VIEWS.indexOf(name) < 0) name = 'hub';
    currentView = name;
    VIEWS.forEach(function (v) { $('view-' + v).hidden = v !== name; });
    $('hub-back-btn').hidden = name === 'hub';
    document.querySelector('.back-btn').style.visibility = name === 'hub' ? 'visible' : 'hidden';
    window.scrollTo(0, 0);
    if (name === 'sounds') renderSounds();
    if (name === 'blend') renderBlend();
    if (name === 'spell') renderSpell();
    if (name === 'trace') renderTrace();
    if (name === 'games') renderGames();
    if (name === 'grownups') renderGrownups();
    if (name === 'hub') { /* greeting kept */ }
    else if (GREET[name]) say(GREET[name]);
  }
  document.querySelectorAll('[data-go]').forEach(function (b) {
    b.addEventListener('click', function () {
      popEl(b); burstEl(b, 12); happyChime(); ensureAudio();
      var target = b.getAttribute('data-go');
      setTimeout(function () { showView(target); }, reducedMotion ? 60 : 160);
    });
  });
  $('hub-back-btn').addEventListener('click', function () {
    popEl($('hub-back-btn')); happyChime(); showView('hub');
    setSpeech('Hello! Let\u2019s learn letter sounds!');
  });
  $('grownups-btn').addEventListener('click', function () {
    popEl($('grownups-btn')); happyChime(); showView('grownups');
  });

  /* ================= Tracer (dotted guide + finger drawing) ================= */
  /* Every glyph is an authored centreline writing path (LETTER_STROKES):
     strokes in the order a child is taught to write them, each starting
     where the pencil really starts. The guide draws that path as a dotted
     line on ruled lines, with a numbered sunny badge on each start point
     and grape arrows showing which way to move. WATCH (traceDemo) replays
     the same strokes one by one, Bofur's paw drawing the line, so what she
     watches is exactly what she then traces. Both cases are traced: the
     lesson and Tracing views practise the big letter, then the little one. */
  /* WATCH tip: pulse the WATCH button for 3s when a letter opens. */
  var pawImg = new Image();
  pawImg.src = 'assets/bofur/paw-sun.png';
  /* Redraw guides once Baloo 2 arrives so badge numbers use the real face. */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (lessonTracer && !$('view-letter').hidden) lessonTracer.refresh();
      if (traceTracer && !$('view-trace').hidden) traceTracer.refresh();
    });
  }
  function demoTip(btnId) {
    var btn = $(btnId); if (!btn) return;
    btn.classList.remove('demo-tip'); void btn.offsetWidth;
    btn.classList.add('demo-tip');
    setTimeout(function () { btn.classList.remove('demo-tip'); }, 3200);
  }
  /* Stroke paths in design space: x 0-100, y 0-150 where y=10 is the cap /
     ascender top, y=60 the little-letter top, y=110 the baseline and y=140
     the descender bottom. Each stroke lists waypoints in writing order;
     a repeated waypoint keeps that corner sharp when smoothed. */
  var LETTER_STROKES = {
  A: [[[50,10],[12,110]],[[50,10],[88,110]],[[26,76],[74,76]]],
  B: [[[24,10],[24,110]],[[24,10],[48,10],[57,12],[65,17],[70,25],[72,34],[70,43],[65,51],[57,56],[48,58],[24,58]],[[24,58],[50,58],[60,60],[68,66],[74,74],[76,84],[74,94],[68,102],[60,108],[50,110],[24,110]]],
  C: [[[74,21],[64,13],[53,10],[42,12],[31,19],[23,30],[18,44],[16,60],[18,76],[23,90],[31,101],[42,108],[53,110],[64,107],[74,99]]],
  D: [[[24,10],[24,110]],[[24,10],[48,10],[57,12],[65,17],[72,25],[77,35],[81,47],[82,60],[81,73],[77,85],[72,95],[65,103],[57,108],[48,110],[24,110]]],
  E: [[[24,10],[24,110]],[[24,10],[76,10]],[[24,60],[64,60]],[[24,110],[76,110]]],
  F: [[[24,10],[24,110]],[[24,10],[76,10]],[[24,60],[62,60]]],
  G: [[[75,22],[65,13],[53,10],[41,12],[30,20],[22,32],[17,48],[16,64],[19,81],[26,94],[36,104],[47,110],[59,109],[70,103],[80,92]],[[80,92],[80,76],[56,76]]],
  H: [[[20,10],[20,110]],[[80,10],[80,110]],[[20,60],[80,60]]],
  I: [[[50,10],[50,110]],[[24,10],[76,10]],[[24,110],[76,110]]],
  J: [[[68,10],[68,84],[64,100],[52,110],[36,108],[27,95]],[[42,10],[90,10]]],
  K: [[[24,10],[24,110]],[[74,12],[26,64]],[[36,56],[78,110]]],
  L: [[[26,10],[26,110],[26,110],[76,110]]],
  M: [[[14,10],[14,110]],[[14,10],[50,66],[50,66],[86,10]],[[86,10],[86,110]]],
  N: [[[16,10],[16,110]],[[16,10],[84,110]],[[84,10],[84,110]]],
  O: [[[50,10],[36,14],[25,25],[17,41],[14,60],[17,79],[25,95],[36,106],[50,110],[64,106],[75,95],[83,79],[86,60],[83,41],[75,25],[64,14],[50,10]]],
  P: [[[24,10],[24,110]],[[24,10],[50,10],[60,12],[68,18],[74,26],[76,36],[74,46],[68,54],[60,60],[50,62],[24,62]]],
  Q: [[[50,10],[36,14],[25,25],[17,41],[14,60],[17,79],[25,95],[36,106],[50,110],[64,106],[75,95],[83,79],[86,60],[83,41],[75,25],[64,14],[50,10]],[[60,88],[86,114]]],
  R: [[[24,10],[24,110]],[[24,10],[50,10],[60,12],[68,18],[74,26],[76,36],[74,46],[68,54],[60,60],[50,62],[24,62]],[[46,62],[80,110]]],
  S: [[[74,26],[60,12],[40,14],[28,34],[36,52],[56,60],[70,70],[74,88],[60,106],[38,106],[26,92]]],
  T: [[[14,10],[86,10]],[[50,10],[50,110]]],
  U: [[[20,10],[20,72],[28,96],[42,108],[58,108],[72,96],[80,72],[80,10]]],
  V: [[[16,10],[50,110],[50,110],[84,10]]],
  W: [[[8,10],[28,110],[28,110],[50,46],[50,46],[72,110],[72,110],[92,10]]],
  X: [[[18,10],[82,110]],[[82,10],[18,110]]],
  Y: [[[16,10],[50,56]],[[84,10],[50,56]],[[50,56],[50,110]]],
  Z: [[[18,10],[82,10],[82,10],[18,110],[18,110],[82,110]]],
  a: [[[40,60],[29,62],[20,69],[15,79],[15,91],[20,101],[29,108],[40,110],[51,108],[60,101],[65,91],[65,79],[60,69],[51,62],[40,60]],[[68,60],[68,110]]],
  b: [[[24,10],[24,110]],[[24,72],[40,62],[56,66],[64,82],[60,100],[44,110],[24,110]]],
  c: [[[63,65],[54,61],[44,60],[34,63],[25,68],[20,76],[18,85],[20,94],[25,102],[34,107],[44,110],[54,109],[63,105]]],
  d: [[[38,60],[27,62],[18,69],[13,79],[13,91],[18,101],[27,108],[38,110],[49,108],[58,101],[63,91],[63,79],[58,69],[49,62],[38,60]],[[66,10],[66,110]]],
  e: [[[30,86],[68,84],[69,72],[59,62],[43,62],[33,72],[30,88],[34,100],[46,108],[60,107],[70,99]]],
  f: [[[68,22],[56,10],[42,12],[36,28],[36,110]],[[20,64],[58,64]]],
  g: [[[40,60],[29,62],[20,69],[15,79],[15,91],[20,101],[29,108],[40,110],[51,108],[60,101],[65,91],[65,79],[60,69],[51,62],[40,60]],[[68,60],[68,122],[60,136],[44,140],[30,132]]],
  h: [[[24,10],[24,110]],[[24,88],[26,68],[38,60],[52,62],[60,74],[60,110]]],
  i: [[[50,60],[50,110]],[[50,34]]],
  j: [[[56,60],[56,120],[48,136],[32,138],[24,128]],[[56,34]]],
  k: [[[24,10],[24,110]],[[64,62],[26,90]],[[34,84],[68,110]]],
  l: [[[48,10],[48,110]]],
  m: [[[12,60],[12,110]],[[12,88],[14,68],[24,60],[36,62],[40,76],[40,110]],[[40,88],[42,68],[54,60],[66,62],[70,76],[70,110]]],
  n: [[[24,60],[24,110]],[[24,88],[26,68],[38,60],[52,62],[58,76],[58,110]]],
  o: [[[46,60],[34,62],[24,69],[19,79],[19,91],[24,101],[34,108],[46,110],[58,108],[68,101],[73,91],[73,79],[68,69],[58,62],[46,60]]],
  p: [[[24,60],[24,140]],[[24,70],[40,60],[56,64],[64,80],[60,98],[44,110],[24,110]]],
  q: [[[38,60],[27,62],[18,69],[13,79],[13,91],[18,101],[27,108],[38,110],[49,108],[58,101],[63,91],[63,79],[58,69],[49,62],[38,60]],[[66,60],[66,140],[80,136]]],
  r: [[[28,60],[28,110]],[[28,84],[32,66],[44,60],[58,62],[64,68]]],
  s: [[[68,74],[55,60],[37,61],[28,73],[33,85],[50,88],[63,95],[63,105],[50,110],[34,106],[28,98]]],
  t: [[[46,16],[46,100],[52,109],[64,108],[70,100]],[[24,66],[70,66]]],
  u: [[[22,60],[22,92],[30,106],[44,110],[56,104],[64,88],[64,60],[64,110]]],
  v: [[[20,60],[46,110],[46,110],[72,60]]],
  w: [[[8,60],[24,110],[24,110],[40,72],[40,72],[56,110],[56,110],[74,60]]],
  x: [[[22,60],[68,110]],[[68,60],[22,110]]],
  y: [[[22,60],[48,94]],[[74,60],[48,94],[48,94],[32,140]]],
  z: [[[24,60],[68,60],[68,60],[24,110],[24,110],[68,110]]]
};
  function traceLayout() {
    var scale = 3.6;
    return {
      scale: scale, ox: (560 - 100 * scale) / 2, oy: (620 - 150 * scale) / 2,
      cap: 10, xHeight: 60, base: 110, desc: 140
    };
  }
  function smoothStroke(pts) {
    var out = pts, pass, i;
    for (pass = 0; pass < 2; pass++) {
      if (out.length < 3) break;
      var next = [out[0]];
      for (i = 0; i < out.length - 1; i++) {
        var a = out[i], b = out[i + 1];
        next.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25]);
        next.push([a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]);
      }
      next.push(out[out.length - 1]);
      out = next;
    }
    return out;
  }
  function resamplePts(pts, spacing) {
    if (pts.length < 2) return pts.slice();
    var cum = [0], i;
    for (i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var total = cum[cum.length - 1];
    if (!total) return [pts[0]];
    var out = [], seg = 1;
    for (var s = 0; s <= total; s += spacing) {
      while (seg < cum.length - 1 && cum[seg] < s) seg++;
      var t = (s - cum[seg - 1]) / Math.max(1e-6, cum[seg] - cum[seg - 1]);
      out.push([pts[seg - 1][0] + (pts[seg][0] - pts[seg - 1][0]) * t,
                pts[seg - 1][1] + (pts[seg][1] - pts[seg - 1][1]) * t]);
    }
    var last = pts[pts.length - 1];
    if (Math.hypot(out[out.length - 1][0] - last[0], out[out.length - 1][1] - last[1]) > 1) out.push(last);
    return out;
  }
  /* Canvas-space cells (evenly spaced points) for each stroke of a glyph.
     Used for the dotted guide, for coverage, and for the WATCH demo, so
     all three always agree on the one true writing path. */
  function guideCells(ch) {
    var L = traceLayout();
    var strokes = LETTER_STROKES[ch] || LETTER_STROKES.A;
    return strokes.map(function (stroke) {
      var pts = stroke.map(function (p) { return [L.ox + p[0] * L.scale, L.oy + p[1] * L.scale]; });
      return resamplePts(smoothStroke(pts), 9);
    });
  }
  /* Strokes for one or more glyphs side by side (big A next to little a):
     each glyph keeps its own 560-wide cell, cell i shifted i*560 right,
     and remembers its stroke number inside its own glyph. */
  function pairCells(glyphs) {
    var out = [];
    glyphs.forEach(function (g, gi) {
      guideCells(g).forEach(function (pts, si) {
        out.push({
          glyph: g, gi: gi, si: si,
          pts: pts.map(function (p) { return [p[0] + gi * 560, p[1]]; })
        });
      });
    });
    return out;
  }
  function drawGuideArrow(ctx, pts, frac) {
    var i = Math.max(1, Math.min(pts.length - 2, Math.round(frac * (pts.length - 1))));
    var p = pts[i], q = pts[i + 1], r = pts[i - 1];
    var dx = q[0] - r[0], dy = q[1] - r[1], len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    var tipX = p[0] + dx * 21, tipY = p[1] + dy * 21;
    var backX = p[0] - dx * 15, backY = p[1] - dy * 15;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(backX - dy * 14, backY + dx * 14);
    ctx.lineTo(backX + dy * 14, backY - dx * 14);
    ctx.closePath();
    ctx.fillStyle = '#9B5DE5'; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#141B3D'; ctx.lineJoin = 'round'; ctx.stroke();
  }
  /* The dotted worksheet guide: ruled lines, a soft wide "road" under a
     dotted centreline, grape direction arrows, and a numbered sunny badge
     on pts[0] of every stroke (nudged aside only when two starts share a
     spot, with a dotted leader back to the true start). Road colour tells
     the story at a glance: sunny = trace this one next (coral-ringed
     badge), mint = this stroke is finished, sky = still to come. */
  function drawTraceGuide(ctx, ch, activeStroke, doneFlags) {
    var glyphs = Array.isArray(ch) ? ch : [ch];
    var W = ctx.canvas.width, H = ctx.canvas.height;
    var L = traceLayout();
    var cells = pairCells(glyphs);
    ctx.clearRect(0, 0, W, H);
    function ruler(designY, width, alpha, dash) {
      var y = L.oy + designY * L.scale;
      ctx.save();
      ctx.beginPath(); ctx.moveTo(18, y); ctx.lineTo(W - 18, y);
      ctx.lineWidth = width; ctx.strokeStyle = 'rgba(78,168,255,' + alpha + ')';
      ctx.setLineDash(dash || []); ctx.stroke();
      ctx.restore();
    }
    ruler(L.cap, 4, 0.38);
    ruler(L.xHeight, 4, 0.45, [18, 13]);
    ruler(L.base, 5, 0.8);
    ruler(L.desc, 4, 0.3);
    cells.forEach(function (cell, ci) {
      var pts = cell.pts;
      var active = ci === activeStroke;
      var done = !!(doneFlags && doneFlags[ci]);
      var road = done ? 'rgba(78,205,196,0.48)'
        : active ? 'rgba(255,201,60,0.44)' : 'rgba(78,168,255,0.20)';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (pts.length === 1) {
        ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], 33, 0, 7);
        ctx.fillStyle = road; ctx.fill();
        ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], 9, 0, 7);
        ctx.fillStyle = '#141B3D'; ctx.fill();
        return;
      }
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineWidth = 46;
      ctx.strokeStyle = road;
      ctx.stroke();
      ctx.fillStyle = '#141B3D';
      for (var d = 2; d < pts.length; d += 3) {
        ctx.beginPath(); ctx.arc(pts[d][0], pts[d][1], 8.5, 0, 7); ctx.fill();
      }
      var approxLen = (pts.length - 1) * 9;
      if (approxLen > 340) { drawGuideArrow(ctx, pts, 0.4); drawGuideArrow(ctx, pts, 0.78); }
      else if (approxLen > 130) drawGuideArrow(ctx, pts, 0.55);
    });
    /* Pass 1: pick a badge spot per start (pts[0]); pass 2 leaders,
       pass 3 badges, so a leader dot can never paint over a number. */
    var placed = [], spots = [];
    cells.forEach(function (cell) {
      var pts = cell.pts;
      var start = pts[0];
      var offsets = [[0, 0], [-54, -46], [54, -46], [-60, 22], [60, 22], [0, -64], [0, 64]];
      var cx = start[0], cy = start[1], off = offsets[0];
      for (var oi = 0; oi < offsets.length; oi++) {
        var tx = start[0] + offsets[oi][0], ty = start[1] + offsets[oi][1];
        if (tx < 34 || tx > W - 34 || ty < 34 || ty > 586) continue;
        var clash = false;
        for (var pi = 0; pi < placed.length; pi++) {
          if (Math.hypot(placed[pi][0] - tx, placed[pi][1] - ty) < 56) { clash = true; break; }
        }
        cx = tx; cy = ty; off = offsets[oi];
        if (!clash) break;
      }
      placed.push([cx, cy]);
      spots.push({ x: cx, y: cy, moved: off[0] !== 0 || off[1] !== 0, sx: start[0], sy: start[1], num: cell.si + 1 });
    });
    spots.forEach(function (spot) {
      if (!spot.moved) return;
      ctx.save();
      ctx.beginPath(); ctx.moveTo(spot.x, spot.y); ctx.lineTo(spot.sx, spot.sy);
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,27,61,0.55)'; ctx.setLineDash([2, 8]); ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.arc(spot.sx, spot.sy, 8, 0, 7); ctx.fillStyle = '#141B3D'; ctx.fill();
      ctx.restore();
    });
    spots.forEach(function (spot, si) {
      var cx = spot.x, cy = spot.y;
      var active = si === activeStroke;
      var done = !!(doneFlags && doneFlags[si]);
      var rad = active ? 32 : 27;
      if (active) {
        ctx.beginPath(); ctx.arc(cx, cy, rad + 8, 0, 7);
        ctx.lineWidth = 6; ctx.strokeStyle = '#FF6B6B'; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 7);
      ctx.fillStyle = done ? '#4ECDC4' : '#FFC93C'; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = '#141B3D'; ctx.stroke();
      ctx.font = '800 33px "Baloo 2", "Comic Sans MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#141B3D';
      ctx.fillText(done ? '\u2713' : String(spot.num), cx, cy + 2);
    });
  }
  /* WATCH: Bofur writes the letter on the demo overlay, following the
     authored strokes of LETTER_STROKES[ch] in order. His paw pauses on
     each start badge, draws that stroke in coral ink at writing speed,
     then lifts to the next start. The guide underneath never moves and
     the child's own ink (a different canvas) is never touched. */
  function traceDemo(xctx, ch, cancelled, opts) {
    opts = opts || {};
    var glyphs = (Array.isArray(ch) ? ch : [ch]).filter(function (g) { return !!LETTER_STROKES[g]; });
    if (!glyphs.length) glyphs = ['A'];
    var cells = pairCells(glyphs);
    var strokes = cells.map(function (c) { return c.pts; });
    var W = xctx.canvas.width;
    var ink = opts.ink || '#FF6B6B';
    var SPEED = 300;
    var plan = [], cursor = 320, si;
    for (si = 0; si < cells.length; si++) {
      var pts = strokes[si];
      var dur = pts.length === 1 ? 430 : Math.max(450, ((pts.length - 1) * 9 / SPEED) * 1000);
      plan.push({ si: si, start: cursor, dur: dur });
      var nextGi = si + 1 < cells.length ? cells[si + 1].gi : cells[si].gi;
      cursor += dur + (nextGi !== cells[si].gi ? 750 : 360);
    }
    var total = cursor + 450;
    var startTs = null, announced = {};
    function drawHead(x, y, lifted) {
      xctx.beginPath(); xctx.arc(x, y, lifted ? 13 : 16, 0, 7);
      xctx.fillStyle = ink; xctx.fill();
      xctx.lineWidth = 5; xctx.strokeStyle = '#141B3D'; xctx.stroke();
      if (opts.pawImg && opts.pawImg.complete && opts.pawImg.naturalWidth) {
        var s = lifted ? 96 : 88;
        xctx.save();
        xctx.globalAlpha = lifted ? 0.82 : 1;
        xctx.drawImage(opts.pawImg, x - s / 2 + 14, y - s - 4, s, s);
        xctx.restore();
      } else {
        xctx.beginPath(); xctx.arc(x + 16, y - 26, 24, 0, 7);
        xctx.fillStyle = '#FFC93C'; xctx.fill();
        xctx.lineWidth = 5; xctx.strokeStyle = '#141B3D'; xctx.stroke();
      }
    }
    function drawPartial(pts, dist) {
      xctx.beginPath();
      xctx.moveTo(pts[0][0], pts[0][1]);
      var walked = 0, head = pts[0];
      for (var i = 1; i < pts.length; i++) {
        var segLen = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (walked + segLen <= dist) {
          xctx.lineTo(pts[i][0], pts[i][1]); head = pts[i]; walked += segLen;
        } else {
          var t = segLen ? (dist - walked) / segLen : 0;
          head = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t,
                  pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
          xctx.lineTo(head[0], head[1]);
          break;
        }
      }
      xctx.lineCap = 'round'; xctx.lineJoin = 'round';
      xctx.lineWidth = 30; xctx.strokeStyle = ink; xctx.stroke();
      return head;
    }
    function frame(ts) {
      if (cancelled()) { xctx.clearRect(0, 0, W, 620); return; }
      if (!startTs) startTs = ts;
      var t = reducedMotion ? total : ts - startTs;
      xctx.clearRect(0, 0, W, 620);
      var head = null, lifted = false;
      for (var k = 0; k < plan.length; k++) {
        var seg = plan[k], pts2 = strokes[seg.si];
        if (t < seg.start) {
          if (!head) { head = pts2[0]; lifted = true; }
          break;
        }
        if (!announced[seg.si]) {
          announced[seg.si] = true;
          if (opts.onStroke) opts.onStroke(seg.si);
        }
        var p = Math.min(1, (t - seg.start) / seg.dur);
        if (pts2.length === 1) {
          xctx.beginPath(); xctx.arc(pts2[0][0], pts2[0][1], 5 + 12 * p, 0, 7);
          xctx.fillStyle = ink; xctx.fill();
          xctx.lineWidth = 4; xctx.strokeStyle = '#141B3D'; xctx.stroke();
          head = pts2[0]; lifted = false;
        } else {
          head = drawPartial(pts2, p * (pts2.length - 1) * 9);
          lifted = false;
        }
        if (p < 1) break;
      }
      if (!head && strokes.length) {
        var lastPts = strokes[strokes.length - 1];
        head = lastPts[lastPts.length - 1];
      }
      if (head) drawHead(head[0], head[1], lifted);
      if (t < total) { requestAnimationFrame(frame); return; }
      setTimeout(function () {
        if (cancelled()) return;
        xctx.clearRect(0, 0, W, 620);
        if (opts.onDone) opts.onDone();
      }, reducedMotion ? 1100 : 650);
    }
    requestAnimationFrame(frame);
  }
  function createTracer(mount, meterEl, opts) {
    opts = opts || {};
    /* A stroke counts as traced only when most of it is covered AND its
       beginning, middle and end have each been visited, so a letter can
       never finish with a crucial part (a crossbar, a dot, the closing
       curve, the bottom of a stem) still missing. opts.ratio is the
       per-stroke coverage a stroke needs; ZONE_NEED is what each third
       of the stroke needs. */
    var ratio = opts.ratio || 0.7;
    var ZONE_NEED = 0.5;
    mount.innerHTML = '';
    var guide = document.createElement('canvas'); guide.width = 560; guide.height = 620;
    var draw = document.createElement('canvas'); draw.width = 560; draw.height = 620;
    /* Demo trail lives on its OWN overlay canvas above the drawing canvas,
       so the Watch demo can never erase or reset the child's tracing. */
    var demoC = document.createElement('canvas'); demoC.width = 560; demoC.height = 620;
    demoC.style.pointerEvents = 'none';
    mount.appendChild(guide); mount.appendChild(draw); mount.appendChild(demoC);
    var gctx = guide.getContext('2d'), dctx = draw.getContext('2d'), xctx = demoC.getContext('2d');
    /* glyphs holds what is on the card: ['B','b'] side by side (letter
       practice) or a single glyph (name words). One meter and one card:
       each glyph owns an equal share of the progress bar. */
    var glyphs = ['A'], letter = 'A', W = 560;
    var points = [], covered = new Uint8Array(0), passed = false, passedGlyphs = [false];
    var crayon = opts.crayon || '#FF6B6B';
    var drawing = false, last = null;
    var animId = 0;

    var spans = [], drawnKey = '';
    function resizeCanvases() {
      W = glyphs.length * 560;
      [guide, draw, demoC].forEach(function (c) { c.width = W; c.height = 620; });
      mount.classList.toggle('is-pair', glyphs.length > 1);
    }
    function buildPoints() {
      var cells = pairCells(glyphs);
      points = []; spans = [];
      cells.forEach(function (cell) {
        spans.push({ start: points.length, count: cell.pts.length, gi: cell.gi });
        for (var i = 0; i < cell.pts.length; i++) points.push(cell.pts[i]);
      });
      covered = new Uint8Array(points.length);
      drawnKey = '';
    }
    function strokeStats(sp) {
      if (sp.count === 1) {
        var hit = covered[sp.start] ? 1 : 0;
        return { cov: hit, minZone: hit, maxGap: hit ? 0 : 1, done: hit === 1, progress: hit };
      }
      var zoneCov = [0, 0, 0], zoneN = [0, 0, 0], got = 0;
      var maxGap = 0, run = 0;
      for (var i = 0; i < sp.count; i++) {
        var z = Math.min(2, Math.floor(i * 3 / sp.count));
        zoneN[z]++; zoneCov[z] += covered[sp.start + i]; got += covered[sp.start + i];
        if (covered[sp.start + i]) run = 0;
        else { run++; if (run > maxGap) maxGap = run; }
      }
      /* Closed strokes (o, a, d circles): a gap at the join is one gap,
         even though it sits at both ends of the point list. */
      var first = points[sp.start], lastP = points[sp.start + sp.count - 1];
      if (Math.hypot(first[0] - lastP[0], first[1] - lastP[1]) < 18 && got > 0) {
        var pre = 0, suf = 0;
        while (pre < sp.count && !covered[sp.start + pre]) pre++;
        while (suf < sp.count && !covered[sp.start + sp.count - 1 - suf]) suf++;
        if (pre + suf > maxGap) maxGap = pre + suf;
      }
      var minZone = 1;
      for (var k = 0; k < 3; k++) if (zoneN[k]) minZone = Math.min(minZone, zoneCov[k] / zoneN[k]);
      var cov = got / sp.count;
      /* No holes: more than 3 untouched guide points in a row (a visible
         break in the line) keeps the stroke unfinished, however much of
         the rest is covered. One dab in the gap finishes it. */
      var gapOk = maxGap <= 3;
      return {
        cov: cov, minZone: minZone, maxGap: maxGap,
        done: cov >= ratio && minZone >= ZONE_NEED && gapOk,
        progress: Math.min(1, cov / ratio, minZone / ZONE_NEED) * (gapOk ? 1 : 0.85)
      };
    }
    /* Each stroke owns an equal slice of its glyph's progress, however
       short it is: the crossbar of A counts as much as a leg, so the
       bar cannot creep up on one long easy stroke alone, and a full
       bar means every stroke really is traced. */
    function glyphProgress(gi) {
      var sum = 0, n = 0;
      spans.forEach(function (sp) {
        if (sp.gi !== gi) return;
        sum += strokeStats(sp).progress; n++;
      });
      return n ? sum / n : 0;
    }
    function glyphDone(gi) {
      for (var i = 0; i < spans.length; i++) {
        if (spans[i].gi === gi && !strokeStats(spans[i]).done) return false;
      }
      return true;
    }
    function doneFlags() {
      return spans.map(function (sp) { return strokeStats(sp).done; });
    }
    function activeStrokeIdx() {
      for (var si = 0; si < spans.length; si++) {
        if (!strokeStats(spans[si]).done) return si;
      }
      return -1;
    }
    function drawGuide() {
      var flags = doneFlags(), active = activeStrokeIdx();
      drawnKey = active + '|' + flags.map(function (f) { return f ? '1' : '0'; }).join('');
      drawTraceGuide(gctx, glyphs, active, flags);
    }
    function guideKey() {
      return activeStrokeIdx() + '|' + doneFlags().map(function (f) { return f ? '1' : '0'; }).join('');
    }
    function renderLetter() {
      buildPoints();
      drawGuide();
    }
    /* The shared bar: each glyph on the card is worth an equal slice, so
       finishing big B fills exactly half when little b sits beside it.
       A glyph's slice only fills as its strokes approach their done
       rule, so the bar and "finished" always mean the same thing. */
    function coverage() {
      if (!glyphs.length) return 0;
      var sum = 0;
      for (var gi = 0; gi < glyphs.length; gi++) sum += glyphProgress(gi);
      return sum / glyphs.length;
    }
    function burstGlyph(gi, count) {
      var r = mount.getBoundingClientRect();
      burst(r.left + r.width * (gi + 0.5) / glyphs.length, r.top + r.height / 2, count || 14);
    }
    function updateMeter() {
      if (guideKey() !== drawnKey) drawGuide();
      var p = Math.round(coverage() * 100);
      if (meterEl) meterEl.style.width = p + '%';
      for (var gi = 0; gi < glyphs.length; gi++) {
        if (passedGlyphs[gi] || !glyphDone(gi)) continue;
        passedGlyphs[gi] = true;
        var allDone = passedGlyphs.every(Boolean);
        burstGlyph(gi, allDone ? 18 : 12);
        if (allDone) celebrateChime(); else happyChime();
        if (opts.onGlyphPass) opts.onGlyphPass(glyphs[gi], gi);
        if (allDone && !passed) {
          passed = true;
          if (opts.onPass) opts.onPass(glyphs.join(''));
        }
      }
    }
    function markCovered(x1, y1, x2, y2) {
      /* Tolerance around her finger line: her ink is 38 wide (radius 19)
         on a 46-wide road, so 26 credits a wobbly finger that stays on
         the road, without crediting parts her ink never reached or
         stretches just past where she stopped. Covered points persist,
         so going over a wobbly stroke again still completes it. */
      var R = 26, minX = Math.min(x1, x2) - R, maxX = Math.max(x1, x2) + R,
        minY = Math.min(y1, y2) - R, maxY = Math.max(y1, y2) + R;
      for (var i = 0; i < points.length; i++) {
        if (covered[i]) continue;
        var px = points[i][0], py = points[i][1];
        if (px < minX || px > maxX || py < minY || py > maxY) continue;
        var dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1;
        var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        var ex = x1 + t * dx - px, ey = y1 + t * dy - py;
        if (ex * ex + ey * ey < R * R) covered[i] = 1;
      }
    }
    function pt(ev) {
      var r = draw.getBoundingClientRect();
      return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (620 / r.height) };
    }
    function stopAnim() { animId++; }
    /* Clear ONLY the demo overlay. The child's ink (dctx) and coverage are
       never touched here, so lifting and replacing a finger keeps progress. */
    function clearDemoTrail() {
      xctx.clearRect(0, 0, W, 620);
    }
    draw.addEventListener('pointerdown', function (ev) {
      ensureAudio(); ev.preventDefault();
      stopAnim();
      clearDemoTrail();
      try { draw.setPointerCapture(ev.pointerId); } catch (e) {}
      drawing = true; last = pt(ev);
      dctx.lineCap = 'round'; dctx.lineJoin = 'round'; dctx.strokeStyle = crayon; dctx.lineWidth = 38;
      dctx.beginPath(); dctx.moveTo(last.x, last.y); dctx.lineTo(last.x + .1, last.y + .1); dctx.stroke();
      markCovered(last.x, last.y, last.x, last.y); updateMeter();
    });
    draw.addEventListener('pointermove', function (ev) {
      if (!drawing) return;
      var p = pt(ev);
      dctx.beginPath(); dctx.moveTo(last.x, last.y); dctx.lineTo(p.x, p.y); dctx.stroke();
      markCovered(last.x, last.y, p.x, p.y); last = p; updateMeter();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) {
      draw.addEventListener(n, function () { drawing = false; last = null; });
    });

    function loadGlyphs() {
      stopAnim();
      letter = glyphs[0];
      passed = false;
      passedGlyphs = glyphs.map(function () { return false; });
      resizeCanvases();
      dctx.clearRect(0, 0, W, 620);
      clearDemoTrail();
      renderLetter();
      updateMeter();
    }

    return {
      /* Big and little together on one card, one shared progress bar. */
      setPair: function (ch) {
        var low = (ch || 'a').toLowerCase();
        glyphs = (LETTER_STROKES[low] && LETTER_STROKES[low.toUpperCase()])
          ? [low.toUpperCase(), low] : ['A', 'a'];
        loadGlyphs();
      },
      setLetter: function (ch) {
        /* Case is kept exactly as passed: 'A' traces the big letter,
           'a' traces the little one. Unknown glyphs fall back to A. */
        glyphs = [(ch && LETTER_STROKES[ch]) ? ch : 'A'];
        loadGlyphs();
      },
      reset: function () {
        stopAnim();
        passed = false;
        passedGlyphs = glyphs.map(function () { return false; });
        dctx.clearRect(0, 0, W, 620);
        clearDemoTrail();
        covered = new Uint8Array(points.length);
        drawGuide(); updateMeter();
      },
      setCrayon: function (c) { crayon = c; },
      /* WATCH: Bofur's paw writes the letter stroke by stroke over the
         dotted guide (see traceDemo). The guide stays put, the demo ink
         lives on its own overlay, and a finger down cancels instantly. */
      demo: function () {
        var id = ++animId;
        clearDemoTrail();
        traceDemo(xctx, glyphs.slice(), function () { return id !== animId; }, {
          ink: '#FF6B6B', pawImg: pawImg,
          onStroke: function (si) { note(523.25 + si * 98, 0, .16); },
          onDone: function () { updateMeter(); }
        });
      },
      refresh: function () { drawGuide(); },
      stats: function () {
        return {
          coverage: coverage(),
          glyphProgress: glyphs.map(function (_, gi) { return glyphProgress(gi); }),
          glyphDone: glyphs.map(function (_, gi) { return glyphDone(gi); }),
          strokes: spans.map(function (sp) { var s = strokeStats(sp); return { gi: sp.gi, cov: s.cov, minZone: s.minZone, maxGap: s.maxGap, done: s.done }; })
        };
      },
      glyph: function () { return glyphs.join(''); },
      glyphs: function () { return glyphs.slice(); },
      coverage: coverage,
      el: draw
    };
  }


  /* ================= Letter Sounds grid ================= */
  var TILE_COLOURS = ['var(--sunny)', 'var(--mint)', 'var(--sky)', 'var(--coral)', 'var(--grape)'];
  function renderSounds() {
    var grid = $('letter-grid'); grid.innerHTML = '';
    var next = nextLetter();
    $('sounds-next-line').textContent = next
      ? 'Next letter: ' + next.toUpperCase() + '  \u00B7  ' + progress.taught.length + ' of 26 learned'
      : 'You learned every letter! ' + progress.taught.length + ' of 26';
    ORDER.forEach(function (ch, i) {
      var L = LETTERS[ch];
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'letter-btn';
      btn.style.background = TILE_COLOURS[i % TILE_COLOURS.length];
      if (progress.taught.indexOf(ch) >= 0) btn.classList.add('is-learned');
      if (ch === next) btn.classList.add('is-next');
      btn.setAttribute('aria-label', 'Letter ' + ch.toUpperCase() + ', ' + L.say + (progress.taught.indexOf(ch) >= 0 ? ', learned' : ''));
      btn.innerHTML = ch.toUpperCase() + ch +
        (ch === next ? '<span class="next-tag">NEXT</span>' : '');
      btn.addEventListener('click', function () {
        popEl(btn); ensureAudio(); openLetter(ch);
      });
      grid.appendChild(btn);
    });
  }

  /* ================= Letter lesson: Hear -> Word -> Trace -> Learned ================= */
  var lessonLetter = 'a', lessonTracer = null;
  /* Big and little sit side by side on one tracing card with one shared
     progress bar: each case fills half the bar, in either order. */
  var lessonTracedGlyphs = {};
  function renderStepPaws() {
    var s = progress.skills[lessonLetter] || { heard: false, word: false, traced: false };
    document.querySelectorAll('#step-paws .step-paw').forEach(function (el) {
      el.classList.toggle('is-done', !!s[el.getAttribute('data-step')]);
    });
  }
  function openLetter(ch) {
    lessonLetter = ch;
    var L = LETTERS[ch];
    progress.lastLetter = ch; saveProgress();
    showViewSilent('letter');
    $('letter-banner').textContent = 'LETTER ' + ch.toUpperCase();
    $('lesson-letter').textContent = ch.toUpperCase() + ch;
    $('letter-planet').style.background = TILE_COLOURS[ORDER.indexOf(ch) % TILE_COLOURS.length];
    $('word-glyph').textContent = L.glyph;
    $('word-text').textContent = L.word;
    $('word-action').textContent = L.action;
    renderStepPaws();
    lessonTracedGlyphs = {};
    if (!lessonTracer) {
      lessonTracer = createTracer($('lesson-tracer'), $('lesson-meter'), {
        ratio: 0.7, crayon: '#FF6B6B',
        onGlyphPass: function (glyph) {
          lessonTracedGlyphs[glyph] = true;
          var bigDone = !!lessonTracedGlyphs[lessonLetter.toUpperCase()];
          var littleDone = !!lessonTracedGlyphs[lessonLetter];
          if (bigDone && littleDone) return;
          say(bigDone
            ? 'Beautiful big ' + lessonLetter.toUpperCase() + '! Now the little ' + lessonLetter + ' beside it!'
            : 'Beautiful little ' + lessonLetter + '! Now the big ' + lessonLetter.toUpperCase() + ' beside it!');
        },
        onPass: function () {
          markSkill(lessonLetter, 'traced'); renderStepPaws();
          say('Beautiful! Big ' + lessonLetter.toUpperCase() + ' and little ' + lessonLetter + '!');
        }
      });
    }
    lessonTracer.setPair(ch);
    demoTip('lesson-watch-btn');
    var idx = ORDER.indexOf(ch);
    $('letter-prev').disabled = idx === 0;
    $('letter-next').disabled = idx === ORDER.length - 1;
    if (progress.taught.indexOf(ch) >= 0) say('You know this one! ' + L.say + '!');
    else say('This is the letter ' + ch.toUpperCase() + '. Tap the planet to hear it!');
  }
  function showViewSilent(name) {
    currentView = name;
    VIEWS.forEach(function (v) { $('view-' + v).hidden = v !== name; });
    $('hub-back-btn').hidden = false;
    document.querySelector('.back-btn').style.visibility = 'hidden';
    window.scrollTo(0, 0);
  }
  $('letter-planet').addEventListener('click', function () {
    popEl($('letter-planet')); burstEl($('letter-planet'), 10);
    markSkill(lessonLetter, 'heard'); renderStepPaws();
    sayLetterSound(lessonLetter);
  });
  $('word-card').addEventListener('click', function () {
    popEl($('word-card')); burstEl($('word-card'), 8);
    markSkill(lessonLetter, 'word'); renderStepPaws();
    var L = LETTERS[lessonLetter];
    say(L.say + '! ' + L.action);
  });
  $('lesson-trace-again').addEventListener('click', function () {
    popEl($('lesson-trace-again'));
    lessonTracedGlyphs = {};
    if (lessonTracer) lessonTracer.reset();
  });
  $('lesson-watch-btn').addEventListener('click', function () {
    popEl($('lesson-watch-btn')); if (lessonTracer) lessonTracer.demo();
  });
  $('letter-prev').addEventListener('click', function () {
    var i = ORDER.indexOf(lessonLetter); if (i > 0) openLetter(ORDER[i - 1]);
  });
  $('letter-next').addEventListener('click', function () {
    var i = ORDER.indexOf(lessonLetter); if (i < ORDER.length - 1) openLetter(ORDER[i + 1]);
  });
  $('learned-btn').addEventListener('click', function () {
    var ch = lessonLetter, L = LETTERS[ch];
    popEl($('learned-btn')); ensureAudio();
    if (progress.taught.indexOf(ch) < 0) {
      progress.taught.push(ch);
      progress.skills[ch] = { heard: true, word: true, traced: (progress.skills[ch] || {}).traced || false };
    }
    saveProgress(); renderStepPaws();
    celebrate(); burstEl($('learned-btn'), 20);
    var next = nextLetter();
    if (!next) {
      say('Wow! You learned every letter! You are a space reader!');
      burst(window.innerWidth / 2, window.innerHeight / 2, 26);
    } else {
      say('You learned ' + ch.toUpperCase() + '! Next is ' + next.toUpperCase() + '!');
      setTimeout(function () { if (currentView === 'letter' && lessonLetter === ch) openLetter(next); }, reducedMotion ? 400 : 1600);
    }
  });

  /* ================= Blend It ================= */
  /* Two steps, both visible without reading: tap each sound box (it turns
     mint), then drag the star all the way across the track — the finger
     sweep under a word that pushes the sounds together. Each sound box
     lights sunny as the star passes its third. */
  var blendWord = null, blendSaid = [false, false, false];
  var blendSweepPos = 0, blendSweeping = false, blendDone = false;
  var blendCrossed = [false, false, false];
  function wordPool() {
    var known = knownWords();
    return known.length ? known : WORDS;
  }
  function pickWord() {
    var pool = wordPool();
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function blendAllSaid() { return blendSaid.filter(Boolean).length >= 3; }
  function applySweep(p) {
    blendSweepPos = Math.max(0, Math.min(1, p));
    $('blend-sweep-fill').style.width = Math.round(blendSweepPos * 100) + '%';
    $('blend-sweep-star').style.left = (7 + blendSweepPos * 86) + '%';
    $('blend-sweep-track').setAttribute('aria-valuenow', String(Math.round(blendSweepPos * 100)));
    document.querySelectorAll('#blend-boxes .sound-box').forEach(function (b, i) {
      var crossed = blendSweepPos >= (i + 0.5) / 3;
      if (crossed && !blendCrossed[i]) { blendCrossed[i] = true; popEl(b); note(523.25 + i * 131, 0, .18); }
      if (!crossed) blendCrossed[i] = false;
      b.classList.toggle('is-right', crossed);
    });
  }
  function resetSweep() {
    blendSweeping = false;
    blendCrossed = [false, false, false];
    var track = $('blend-sweep-track');
    track.classList.remove('is-sweeping');
    track.classList.toggle('is-ready', blendAllSaid() && !blendDone);
    track.classList.toggle('is-locked', !blendAllSaid());
    applySweep(0);
  }
  function completeBlend() {
    if (blendDone || !blendWord) return;
    blendDone = true;
    blendSweeping = false;
    applySweep(1);
    $('blend-sweep-track').classList.remove('is-sweeping', 'is-ready');
    celebrate(); burstEl($('blend-boxes'), 18);
    var w = blendWord;
    say('You read it! ' + w.word + '!');
    setTimeout(function () { blendWord = pickWord(); if (currentView === 'blend') renderBlend(); }, reducedMotion ? 500 : 1500);
  }
  function renderBlend() {
    var pool = wordPool();
    if (!blendWord || pool.indexOf(blendWord) < 0) blendWord = pickWord();
    blendSaid = [false, false, false];
    blendDone = false;
    var w = blendWord;
    $('blend-glyph').textContent = w.glyph;
    $('blend-word').textContent = w.word;
    var boxes = $('blend-boxes'); boxes.innerHTML = '';
    w.sounds.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sound-box'; b.textContent = s;
      b.setAttribute('aria-label', 'Sound ' + s + ', ' + LETTERS[s].sound);
      b.addEventListener('click', function () {
        popEl(b); blendSaid[i] = true; b.classList.add('is-said');
        if (blendAllSaid()) {
          resetSweep();
          say(LETTERS[s].say + '! Now drag the star all the way across!');
        } else {
          sayLetterSound(s);
        }
      });
      boxes.appendChild(b);
    });
    resetSweep();
    say('Blend it! ' + w.hint + ' Tap each sound!');
  }
  function sweepPosFromEvent(ev) {
    var r = $('blend-sweep-track').getBoundingClientRect();
    return (ev.clientX - r.left) / Math.max(1, r.width);
  }
  $('blend-sweep-track').addEventListener('pointerdown', function (ev) {
    if (blendDone) return;
    if (!blendAllSaid()) { gentleTry('Tap every sound first!'); return; }
    ensureAudio(); ev.preventDefault();
    blendSweeping = true;
    $('blend-sweep-track').classList.add('is-sweeping');
    try { $('blend-sweep-track').setPointerCapture(ev.pointerId); } catch (e) {}
    applySweep(sweepPosFromEvent(ev));
  });
  $('blend-sweep-track').addEventListener('pointermove', function (ev) {
    if (!blendSweeping || blendDone) return;
    applySweep(sweepPosFromEvent(ev));
  });
  ['pointerup', 'pointercancel'].forEach(function (n) {
    $('blend-sweep-track').addEventListener(n, function () {
      if (!blendSweeping) return;
      blendSweeping = false;
      $('blend-sweep-track').classList.remove('is-sweeping');
      if (blendSweepPos >= 0.92) completeBlend();
      else if (!blendDone) { resetSweep(); gentleTry('Drag the star all the way to the end!'); }
    });
  });
  $('blend-sweep-track').addEventListener('keydown', function (ev) {
    if (blendDone) return;
    var next = null;
    if (ev.key === 'ArrowRight') next = blendSweepPos + 0.16;
    else if (ev.key === 'ArrowLeft') next = blendSweepPos - 0.16;
    else if (ev.key === 'Home') next = 0;
    else if (ev.key === 'End') next = 1;
    if (next === null) return;
    ev.preventDefault();
    if (!blendAllSaid()) { gentleTry('Tap every sound first!'); return; }
    applySweep(next);
    if (blendSweepPos >= 0.999) completeBlend();
  });
  $('blend-new').addEventListener('click', function () { popEl($('blend-new')); blendWord = pickWord(); renderBlend(); });
  $('blend-to-spell').addEventListener('click', function () { popEl($('blend-to-spell')); showView('spell'); });

  /* ================= Spell It ================= */
  var spellWord = null, spellPlaced = [], spellSuppressUntil = 0;
  function renderSpell() {
    var pool = wordPool();
    if (!spellWord || pool.indexOf(spellWord) < 0) spellWord = pickWord();
    spellPlaced = [];
    var w = spellWord;
    $('spell-glyph').textContent = w.glyph;
    var boxes = $('spell-boxes'); boxes.innerHTML = '';
    w.sounds.forEach(function (s, i) {
      var b = document.createElement('div');
      b.className = 'sound-box is-empty'; b.textContent = '?'; b.id = 'spell-box-' + i;
      b.setAttribute('aria-label', 'Letter space ' + (i + 1));
      boxes.appendChild(b);
    });
    var taughtLetters = ORDER.filter(function (c) { return progress.taught.indexOf(c) >= 0; });
    var distractors = sample(taughtLetters.filter(function (c) { return w.sounds.indexOf(c) < 0; }), Math.min(2, Math.max(0, taughtLetters.length - 3)));
    var tiles = shuffle(w.sounds.concat(distractors));
    var pool = $('spell-tiles'); pool.innerHTML = '';
    tiles.forEach(function (s) {
      var t = document.createElement('button');
      t.type = 'button'; t.className = 'sound-box'; t.textContent = s;
      t.setAttribute('aria-label', 'Letter ' + s + ', ' + LETTERS[s].sound);
      t.addEventListener('click', function () { if (Date.now() < spellSuppressUntil) return; spellTapTile(t, s); });
      t.addEventListener('pointerdown', function (ev) {
        if (t.classList.contains('is-used')) return;
        var sx = ev.clientX, sy = ev.clientY, ghost = null;
        var boxesEl = $('spell-boxes');
        function overBoxes(x, y) { var r = boxesEl.getBoundingClientRect(); return x >= r.left - 18 && x <= r.right + 18 && y >= r.top - 18 && y <= r.bottom + 18; }
        function move(e2) {
          if (!ghost && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) > 12) {
            ghost = t.cloneNode(true);
            ghost.className = 'drag-ghost sound-box';
            var tr = t.getBoundingClientRect();
            ghost.style.width = tr.width + 'px'; ghost.style.height = tr.height + 'px';
            document.body.appendChild(ghost);
            t.style.opacity = '.35';
          }
          if (!ghost) return;
          ghost.style.left = e2.clientX + 'px'; ghost.style.top = e2.clientY + 'px';
          var next = $('spell-box-' + spellPlaced.length);
          if (next) next.classList.toggle('is-drop', overBoxes(e2.clientX, e2.clientY));
        }
        function up(e2) {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
          var next = $('spell-box-' + spellPlaced.length);
          if (next) next.classList.remove('is-drop');
          t.style.opacity = '';
          if (!ghost) return;
          ghost.remove();
          spellSuppressUntil = Date.now() + 250;
          if (overBoxes(e2.clientX, e2.clientY)) spellTapTile(t, s);
        }
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
      });
      pool.appendChild(t);
    });
    say('Spell it! Listen: ' + w.word + '. ' + w.hint);
  }
  function spellTapTile(tile, s) {
    if (!spellWord || spellPlaced.length >= 3) return;
    popEl(tile); sayLetterSound(s);
    spellPlaced.push({ letter: s, tile: tile });
    tile.classList.add('is-used');
    var box = $('spell-box-' + (spellPlaced.length - 1));
    box.textContent = s; box.classList.remove('is-empty');
    if (spellPlaced.length === 3) setTimeout(checkSpell, 450);
  }
  function checkSpell() {
    var w = spellWord;
    if (!w || spellPlaced.length < 3) return;
    var got = spellPlaced.map(function (p) { return p.letter; }).join('');
    if (got === w.word) {
      document.querySelectorAll('#spell-boxes .sound-box').forEach(function (b) { b.classList.add('is-right'); });
      celebrate(); burstEl($('spell-boxes'), 18);
      say('You spelled it! ' + w.word + '!');
      setTimeout(function () { spellWord = pickWord(); if (currentView === 'spell') renderSpell(); }, reducedMotion ? 500 : 1500);
    } else {
      document.querySelectorAll('#spell-boxes .sound-box').forEach(function (b) { b.classList.add('is-wrong'); });
      gentleTry('Good trying! ' + w.hint);
      setTimeout(function () {
        if (spellWord !== w) return;
        spellPlaced.forEach(function (p) { p.tile.classList.remove('is-used'); });
        spellPlaced = [];
        document.querySelectorAll('#spell-boxes .sound-box').forEach(function (b, i) {
          b.textContent = '?'; b.classList.add('is-empty'); b.classList.remove('is-wrong');
        });
      }, reducedMotion ? 500 : 1500);
    }
  }
  $('spell-undo').addEventListener('click', function () {
    popEl($('spell-undo'));
    var last = spellPlaced.pop(); if (!last) return;
    last.tile.classList.remove('is-used');
    var box = $('spell-box-' + spellPlaced.length);
    box.textContent = '?'; box.classList.add('is-empty');
  });
  $('spell-new').addEventListener('click', function () { popEl($('spell-new')); spellWord = pickWord(); renderSpell(); });
  $('spell-hear').addEventListener('click', function () { popEl($('spell-hear')); if (spellWord) sayWord(spellWord.word); });
  $('spell-to-blend').addEventListener('click', function () { popEl($('spell-to-blend')); showView('blend'); });

  /* ================= Tracing ================= */
  var traceLetter = 'a', traceTracer = null, traceMode = 'letter', traceWordText = '', traceWordIdx = 0;
  /* Big and little side by side on one card, one shared progress bar
     (each case fills half). Name words switch the card to a single
     letter at a time, in the word's own cases (Anya = A, n, y, a). */
  var traceTracedGlyphs = {};
  function renderTrace() {
    var picker = $('trace-letters'); picker.innerHTML = '';
    ORDER.forEach(function (ch) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'trace-letter-btn';
      if (ch === traceLetter && traceMode === 'letter') b.classList.add('is-active');
      if (progress.taught.indexOf(ch) >= 0) b.classList.add('is-learned');
      b.textContent = ch.toUpperCase() + ch;
      b.setAttribute('aria-label', 'Trace letter ' + ch.toUpperCase() + ' and ' + ch);
      b.addEventListener('click', function () {
        traceMode = 'letter'; traceLetter = ch; popEl(b);
        traceTracedGlyphs = {};
        picker.querySelectorAll('.trace-letter-btn').forEach(function (x) { x.classList.remove('is-active'); });
        b.classList.add('is-active');
        $('trace-word-line').textContent = '';
        if (traceTracer) traceTracer.setPair(ch);
        sayLetterSound(ch);
      });
      picker.appendChild(b);
    });
    if (!traceTracer) {
      traceTracer = createTracer($('trace-tracer'), $('trace-meter'), {
        ratio: 0.7, crayon: '#4ECDC4',
        onGlyphPass: function (glyph) {
          if (traceMode === 'word') return;
          traceTracedGlyphs[glyph] = true;
          var bigDone = !!traceTracedGlyphs[traceLetter.toUpperCase()];
          var littleDone = !!traceTracedGlyphs[traceLetter];
          if (bigDone && littleDone) return;
          say(bigDone
            ? 'Beautiful big ' + traceLetter.toUpperCase() + '! Now the little ' + traceLetter + ' beside it!'
            : 'Beautiful little ' + traceLetter + '! Now the big ' + traceLetter.toUpperCase() + ' beside it!');
        },
        onPass: function () {
          if (traceMode === 'word') {
            traceWordIdx++;
            if (traceWordIdx < traceWordText.length) {
              $('trace-word-line').textContent = traceWordText + '  \u00B7  letter ' + (traceWordIdx + 1) + ' of ' + traceWordText.length;
              traceTracer.setLetter(traceWordText[traceWordIdx]);
              sayLetterSound(traceWordText[traceWordIdx].toLowerCase());
              return;
            }
            celebrate();
            say('You wrote ' + traceWordText + '! Beautiful!');
            $('trace-word-line').textContent = 'You wrote ' + traceWordText + '!';
            traceMode = 'letter';
            return;
          }
          markSkill(traceLetter, 'traced');
          celebrate();
          say('Beautiful! Big ' + traceLetter.toUpperCase() + ' and little ' + traceLetter + '!');
        }
      });
    }
    if (traceMode === 'letter') { traceTracedGlyphs = {}; traceTracer.setPair(traceLetter); }
  }
  document.querySelectorAll('#trace-crayons .crayon').forEach(function (b) {
    b.addEventListener('click', function () {
      popEl(b);
      document.querySelectorAll('#trace-crayons .crayon').forEach(function (x) { x.classList.toggle('is-active', x === b); });
      if (traceTracer) traceTracer.setCrayon(b.getAttribute('data-crayon'));
      note(659.25, 0, .18);
    });
  });
  $('trace-watch').addEventListener('click', function () {
    popEl($('trace-watch'));
    if (traceTracer) { traceTracer.demo(); sayLetterSound(traceMode === 'word' ? traceWordText[traceWordIdx].toLowerCase() : traceLetter); }
  });
  $('trace-again').addEventListener('click', function () {
    popEl($('trace-again'));
    traceTracedGlyphs = {};
    if (traceTracer) traceTracer.reset();
  });
  document.querySelectorAll('[data-name-word]').forEach(function (b) {
    b.addEventListener('click', function () {
      popEl(b); burstEl(b, 10);
      traceMode = 'word'; traceWordText = b.getAttribute('data-name-word'); traceWordIdx = 0;
      $('trace-word-line').textContent = traceWordText + '  \u00B7  letter 1 of ' + traceWordText.length;
      document.querySelectorAll('.trace-letter-btn').forEach(function (x) { x.classList.remove('is-active'); });
      if (!traceTracer) renderTrace();
      traceTracer.setLetter(traceWordText[0]);
      say('Let\u2019s write ' + traceWordText + '! Trace the ' + traceWordText[0] + '!');
    });
  });

  /* ================= Games ================= */
  var gameName = 'pop', roundWins = 0, feedSuppressUntil = 0;
  function renderRoundDots() {
    var d = $('round-dots'); d.innerHTML = '';
    for (var i = 0; i < 10; i++) {
      var s = document.createElement('span');
      s.className = 'round-dot' + (i < roundWins ? ' is-won' : '');
      d.appendChild(s);
    }
  }
  function gameWin(text) {
    celebrate(); roundWins = Math.min(10, roundWins + 1); renderRoundDots();
    burstEl($('game-stage'), 18);
    say(text);
  }
  function renderGames() {
    document.querySelectorAll('.game-tab').forEach(function (t) {
      t.classList.toggle('is-active', t.getAttribute('data-game') === gameName);
    });
    renderRoundDots();
    var stage = $('game-stage');
    if (gameName === 'pop') renderPop(stage);
    else if (gameName === 'first') renderFirst(stage);
    else renderFeed(stage);
  }
  document.querySelectorAll('.game-tab').forEach(function (t) {
    t.addEventListener('click', function () {
      gameName = t.getAttribute('data-game'); popEl(t); happyChime(); renderGames();
    });
  });
  function renderPop(stage) {
    var taughtPool = progress.taught.length ? progress.taught : ORDER;
    var target = taughtPool[Math.floor(Math.random() * taughtPool.length)];
    var choicePool = progress.taught.length >= 3 ? progress.taught : ORDER;
    var choices = shuffle([target].concat(sample(choicePool, 2, [target])));
    stage.innerHTML = '<p class="game-prompt">Pop the sound: ' + LETTERS[target].sound + '!</p>';
    var row = document.createElement('div'); row.className = 'game-choices';
    choices.forEach(function (ch, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'game-choice'; b.textContent = ch;
      b.style.background = TILE_COLOURS[(ORDER.indexOf(ch) + i) % TILE_COLOURS.length];
      b.setAttribute('aria-label', 'Letter ' + ch);
      b.addEventListener('click', function () {
        popEl(b);
        if (ch === target) {
          b.classList.add('is-right');
          gameWin('You popped ' + target.toUpperCase() + '! ' + LETTERS[target].say + '!');
          setTimeout(function () { if (currentView === 'games' && gameName === 'pop') renderPop(stage); }, reducedMotion ? 500 : 1400);
        } else {
          b.classList.add('is-wrong');
          gentleTry('That is ' + ch.toUpperCase() + '. Find ' + LETTERS[target].sound + '!');
        }
      });
      row.appendChild(b);
    });
    stage.appendChild(row);
    var hear = document.createElement('button');
    hear.type = 'button'; hear.className = 'toy-pill toy-pill--sunny action-btn'; hear.textContent = '\u{1F50A} HEAR AGAIN';
    hear.addEventListener('click', function () { sayLetterSound(target); });
    stage.appendChild(hear);
    sayLetterSound(target);
  }
  function renderFirst(stage) {
    var pool = wordPool();
    var onsets = {};
    pool.forEach(function (w) { onsets[w.sounds[0]] = true; });
    var w = pool[Math.floor(Math.random() * pool.length)];
    var target = w.sounds[0];
    var others = sample(Object.keys(onsets), 2, [target]);
    var choices = shuffle([target].concat(others));
    stage.innerHTML = '<p class="game-prompt">What sound does ' + w.word + ' start with?</p>' +
      '<span class="game-glyph" aria-hidden="true">' + w.glyph + '</span>' +
      '<p class="game-prompt">? ' + w.word.slice(1) + '</p>';
    var row = document.createElement('div'); row.className = 'game-choices';
    choices.forEach(function (ch) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'game-choice'; b.textContent = ch;
      b.setAttribute('aria-label', 'Sound ' + ch);
      b.addEventListener('click', function () {
        popEl(b);
        if (ch === target) {
          b.classList.add('is-right');
          gameWin(w.word + ' starts with ' + LETTERS[target].sound + '! Yes, ' + w.word + '!');
          setTimeout(function () { if (currentView === 'games' && gameName === 'first') renderFirst(stage); }, reducedMotion ? 500 : 1400);
        } else {
          b.classList.add('is-wrong');
          gentleTry('Listen: ' + w.word + '. What is the first sound?');
        }
      });
      row.appendChild(b);
    });
    stage.appendChild(row);
    say('What sound does ' + w.word + ' start with?');
  }
  function renderFeed(stage) {
    var pool = wordPool();
    var w = pool[Math.floor(Math.random() * pool.length)];
    var choices = shuffle([w].concat(sample(pool, 2, [w])));
    stage.innerHTML = '<p class="game-prompt">Feed Bofur: ' + w.word + '!</p><span class="game-glyph" aria-hidden="true">' + w.glyph + '</span>';
    var row = document.createElement('div'); row.className = 'game-choices';
    function feedPick(b, cand) {
      popEl(b);
      if (cand.word === w.word) {
        b.classList.add('is-right');
        gameWin('Yum! Bofur gobbled ' + w.word + '!');
        setTimeout(function () { if (currentView === 'games' && gameName === 'feed') renderFeed(stage); }, reducedMotion ? 500 : 1400);
      } else {
        b.classList.add('is-wrong');
        gentleTry('That says ' + cand.word + '. Bofur wants ' + w.word + '!');
      }
    }
    choices.forEach(function (cand) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'game-choice is-word'; b.textContent = cand.word;
      b.setAttribute('aria-label', 'Word ' + cand.word);
      b.addEventListener('click', function () { if (Date.now() < feedSuppressUntil) return; feedPick(b, cand); });
      b.addEventListener('pointerdown', function (ev) {
        var sx = ev.clientX, sy = ev.clientY, ghost = null;
        var glyph = stage.querySelector('.game-glyph');
        var bofurBtn = document.querySelector('#view-games [data-bofur-repeat]');
        function overFeed(x, y) {
          var hit = false;
          [glyph, bofurBtn].forEach(function (el) {
            if (!el) return;
            var r = el.getBoundingClientRect();
            if (x >= r.left - 20 && x <= r.right + 20 && y >= r.top - 20 && y <= r.bottom + 20) hit = true;
          });
          return hit;
        }
        function move(e2) {
          if (!ghost && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) > 12) {
            ghost = b.cloneNode(true);
            ghost.className = 'drag-ghost game-choice is-word';
            var tr = b.getBoundingClientRect();
            ghost.style.width = tr.width + 'px'; ghost.style.height = tr.height + 'px';
            document.body.appendChild(ghost);
            b.style.opacity = '.35';
          }
          if (!ghost) return;
          ghost.style.left = e2.clientX + 'px'; ghost.style.top = e2.clientY + 'px';
          if (glyph) glyph.classList.toggle('is-drop', overFeed(e2.clientX, e2.clientY));
        }
        function up(e2) {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
          if (glyph) glyph.classList.remove('is-drop');
          b.style.opacity = '';
          if (!ghost) return;
          ghost.remove();
          feedSuppressUntil = Date.now() + 250;
          if (overFeed(e2.clientX, e2.clientY)) feedPick(b, cand);
        }
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
      });
      row.appendChild(b);
    });
    stage.appendChild(row);
    say('Feed Bofur! He wants ' + w.word + '!');
  }

  /* ================= Grown-ups ================= */
  var resetArmedAt = 0;
  function renderGrownups() {
    var t = $('grownups-table');
    var html = '<tr><th>Letter</th><th>Heard</th><th>Word</th><th>Traced</th><th>Learned</th></tr>';
    ORDER.forEach(function (ch) {
      var s = progress.skills[ch] || { heard: false, word: false, traced: false };
      function yn(v) { return v ? '\u2713' : '\u2013'; }
      html += '<tr><td><button class="gu-letter" type="button" data-letter="' + ch + '">' + ch.toUpperCase() + '</button></td>' +
        '<td>' + yn(s.heard) + '</td><td>' + yn(s.word) + '</td><td>' + yn(s.traced) + '</td>' +
        '<td>' + yn(progress.taught.indexOf(ch) >= 0) + '</td></tr>';
    });
    t.innerHTML = html;
    t.querySelectorAll('.gu-letter').forEach(function (b) {
      b.addEventListener('click', function () { openLetter(b.getAttribute('data-letter')); });
    });
  }
  $('gu-reset').addEventListener('click', function () {
    popEl($('gu-reset'));
    var now = Date.now();
    if (now - resetArmedAt < 4000) {
      progress = { v: 2, taught: [], skills: {}, lastLetter: null };
      resetArmedAt = 0; saveProgress();
      $('gu-reset-note').textContent = 'All cleared. Tap a letter in the table to start again.';
      renderGrownups();
      say('All gone! Let\u2019s start again with A!');
    } else {
      resetArmedAt = now;
      $('gu-reset-note').textContent = 'Are you sure? Tap RESET again now to clear everything.';
    }
  });

  /* ================= Init + deep link ================= */
  loadProgress();
  renderSounds();
  window.BofurPhonics = {
    showView: showView, openLetter: openLetter, knownWords: knownWords, nextLetter: nextLetter,
    progress: function () { return progress; }, createTracer: createTracer,
    letterStrokes: LETTER_STROKES, guideCells: guideCells, pairCells: pairCells, drawTraceGuide: drawTraceGuide,
    letters: LETTERS, words: WORDS, order: ORDER,
    blendWord: function () { return blendWord; }, spellWord: function () { return spellWord; },
    saveProgress: saveProgress
  };

  try {
    var params = new URLSearchParams(window.location.search || '');
    var startView = params.get('view');
    var startLetter = params.get('letter');
    if (startLetter && LETTERS[startLetter]) {
      openLetter(startLetter);
    } else if (startView && VIEWS.indexOf(startView) >= 0 && startView !== 'hub') {
      showView(startView);
    }
  } catch (e) {}
})();
