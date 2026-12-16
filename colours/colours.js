/* Bofur's Colours — mix, rainbow, draw & RGB. Plain JS, offline. */
(function () {
  'use strict';
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= Helpers ================= */
  function $(id) { return document.getElementById(id); }
  function clamp255(n) { return Math.max(0, Math.min(255, Math.round(n))); }
  function rgbCss(c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }
  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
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

  /* ================= Sound: notes + Bofur voice ================= */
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
      g.gain.exponentialRampToValueAtTime(.14, t + .02);
      g.gain.exponentialRampToValueAtTime(.001, t + (dur || .28));
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + (dur || .28) + .05);
    } catch (e) {}
  }
  function happyChime() { note(523.25, 0, .2); note(659.25, .07, .22); note(783.99, .14, .3); }
  function colourNote(i) { var scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 1046.5]; note(scale[i % scale.length], 0, .35); note(scale[i % scale.length] * 2, .05, .2); }

  /* No spoken voice for now: say() only writes the speech bubble.
     Bofur's recorded Gemini voice will wire in here later. */
  var lastSpoken = '';
  function setSpeech(text) {
    lastSpoken = text;
    document.querySelectorAll('[data-speech]').forEach(function (el) {
      var view = el.closest('.view');
      if (view && !view.hidden) el.textContent = text;
    });
    var hub = $('hub-speech');
    if (hub && !$('view-hub').hidden) hub.textContent = text;
  }
  function say(text, alsoShow) {
    if (alsoShow !== false) setSpeech(text);
  }
  document.querySelectorAll('[data-bofur-repeat]').forEach(function (b) {
    b.addEventListener('click', function () { popEl(b); burstEl(b, 8); happyChime(); if (lastSpoken) say(lastSpoken); });
  });
  $('hub-bofur').addEventListener('click', function () {
    popEl($('hub-bofur')); burstEl($('hub-bofur'), 10); happyChime();
    say('Hello! I am Bofur. Let\u2019s play with colours!');
  });

  /* ================= Navigation ================= */
  var VIEWS = ['hub', 'mix', 'rainbow', 'draw', 'rgb'];
  var GREET = {
    mix: 'Let\u2019s mix colours! Pick two or three paints and see what they make!',
    rainbow: 'It\u2019s a rainbow! Tap each colour and I will say its name!',
    draw: 'Let\u2019s draw and colour! Pick a picture, pick a colour, and tap to fill it in!',
    rgb: 'Red, green and blue make light colours! Slide the bars and watch!'
  };
  function showView(name) {
    VIEWS.forEach(function (v) { $('view-' + v).hidden = v !== name; });
    $('hub-back-btn').hidden = name === 'hub';
    document.querySelector('.back-btn').style.visibility = name === 'hub' ? 'visible' : 'hidden';
    window.scrollTo(0, 0);
    if (name === 'draw') requestAnimationFrame(sizeCanvas);
    if (GREET[name]) { say(GREET[name]); colourNote(VIEWS.indexOf(name)); }
  }
  document.querySelectorAll('[data-go]').forEach(function (b) {
    b.addEventListener('click', function () {
      popEl(b); burstEl(b, 12); happyChime();
      setTimeout(function () { showView(b.getAttribute('data-go')); }, reducedMotion ? 60 : 160);
    });
  });
  $('hub-back-btn').addEventListener('click', function () {
    popEl($('hub-back-btn')); happyChime(); showView('hub');
    setSpeech('Hello! Let\u2019s play with colours!');
  });

  /* ================= Colour naming ================= */
  var NAMED = [
    ['Red', [255, 45, 45]], ['Orange', [255, 138, 0]], ['Yellow', [255, 213, 0]],
    ['Green', [46, 204, 64]], ['Blue', [45, 125, 255]], ['Dark Blue', [30, 30, 155]],
    ['Purple', [155, 93, 229]], ['Pink', [255, 111, 165]], ['Brown', [150, 95, 50]],
    ['Black', [40, 36, 52]], ['White', [255, 246, 229]], ['Grey', [150, 150, 155]],
    ['Coral', [255, 107, 107]], ['Mint', [78, 205, 196]], ['Sky Blue', [78, 168, 255]]
  ];
  var FANCY = { 'Coral': 1, 'Mint': 1, 'Sky Blue': 1, 'Dark Blue': 1 };
  function nearestName(rgb) {
    var best = 'Colour', bd = 1e12;
    NAMED.forEach(function (n) {
      var d = Math.pow(rgb[0] - n[1][0], 2) + Math.pow(rgb[1] - n[1][1], 2) + Math.pow(rgb[2] - n[1][2], 2);
      if (FANCY[n[0]]) d *= 1.7; // basic kid colour names win unless it really is that colour
      if (d < bd) { bd = d; best = n[0]; }
    });
    return best;
  }
  function textOn(rgb) {
    var lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]);
    return lum > 165 ? '#141B3D' : '#FFF6E5';
  }

  /* ================= MIX ================= */
  // Painterly RYB mixing (Gossett & Chen trilinear cube) + white/black.
  var RYB_CORNERS = {
    '000': [255, 246, 229], '100': [255, 45, 45], '010': [255, 213, 0], '001': [45, 110, 255],
    '110': [255, 138, 0], '101': [155, 70, 255], '011': [46, 204, 64], '111': [52, 40, 48]
  };
  function rybToRgb(r, y, b) {
    function mix(a, c, t) { return a + (c - a) * t; }
    var out = [0, 0, 0], c000 = RYB_CORNERS['000'], c100 = RYB_CORNERS['100'], c010 = RYB_CORNERS['010'], c001 = RYB_CORNERS['001'],
      c110 = RYB_CORNERS['110'], c101 = RYB_CORNERS['101'], c011 = RYB_CORNERS['011'], c111 = RYB_CORNERS['111'];
    for (var i = 0; i < 3; i++) {
      var x00 = mix(c000[i], c100[i], r), x10 = mix(c010[i], c110[i], r), x01 = mix(c001[i], c101[i], r), x11 = mix(c011[i], c111[i], r);
      out[i] = mix(mix(x00, x10, y), mix(x01, x11, y), b);
    }
    return out;
  }
  var PAINTS = [
    { name: 'Red', hex: '#FF2D2D', ryb: [1, 0, 0], white: 0, black: 0 },
    { name: 'Orange', hex: '#FF8A00', ryb: [1, 1, 0], white: 0, black: 0 },
    { name: 'Yellow', hex: '#FFD500', ryb: [0, 1, 0], white: 0, black: 0 },
    { name: 'Green', hex: '#2ECC40', ryb: [0, 1, 1], white: 0, black: 0 },
    { name: 'Blue', hex: '#2D7DFF', ryb: [0, 0, 1], white: 0, black: 0 },
    { name: 'Purple', hex: '#9B5DE5', ryb: [1, 0, 1], white: 0, black: 0 },
    { name: 'Pink', hex: '#FF6FA5', ryb: [1, 0, 0.12], white: 0.55, black: 0 },
    { name: 'Brown', hex: '#965F32', ryb: [0.62, 0.45, 0.3], white: 0, black: 0.28 },
    { name: 'White', hex: '#FFF6E5', ryb: [0, 0, 0], white: 1, black: 0 },
    { name: 'Black', hex: '#343040', ryb: [0, 0, 0], white: 0, black: 1 }
  ];
  function mixPaints(list) {
    if (!list.length) return null;
    var r = 0, y = 0, b = 0, w = 0, k = 0;
    list.forEach(function (p) { r += p.ryb[0]; y += p.ryb[1]; b += p.ryb[2]; w += p.white; k += p.black; });
    var n = list.length; r /= n; y /= n; b /= n; w /= n; k /= n;
    // Equal-ratio mixes keep full pigment strength: scale so the strongest
    // pigment is 1, or red+yellow would wash out to pastel instead of orange.
    var mx = Math.max(r, y, b);
    if (mx > 0) { r /= mx; y /= mx; b /= mx; }
    var rgb = rybToRgb(r, y, b);
    // Three primaries together read as brown, not grey.
    if (Math.min(r, y, b) > 0.18) rgb = rgb.map(function (v, i) { return v * 0.55 + [150, 95, 50][i] * 0.45; });
    if (w > 0) rgb = rgb.map(function (v) { return v + (255 - v) * w * 0.85; });
    if (k > 0) rgb = rgb.map(function (v) { return v * (1 - k * 0.85); });
    return rgb.map(clamp255);
  }

  var mixChosen = [], mixSuppressUntil = 0;
  var paintGrid = $('paint-grid');
  function togglePaint(p, idx, btn) {
    ensureAudio(); popEl(btn); colourNote(idx);
    var at = mixChosen.indexOf(p);
    if (at >= 0) { mixChosen.splice(at, 1); }
    else if (mixChosen.length < 3) { mixChosen.push(p); burstEl(btn, 6); }
    else { say('That\u2019s three! Tap a colour in the bowl to take it out.'); return; }
    renderMix(true);
  }
  function addPaintDrag(p, idx, btn) {
    ensureAudio(); colourNote(idx);
    if (mixChosen.indexOf(p) >= 0) { say(p.name + ' is already in the bowl!'); return; }
    if (mixChosen.length >= 3) { say('That\u2019s three! Tap a colour in the bowl to take it out.'); return; }
    mixChosen.push(p); burstEl($('mix-bowl'), 8);
    renderMix(true);
  }
  function overMixTarget(x, y) {
    var hit = false;
    [$('mix-bowl'), $('mix-slots')].forEach(function (el) {
      if (!el) return;
      var r = el.getBoundingClientRect();
      if (x >= r.left - 16 && x <= r.right + 16 && y >= r.top - 16 && y <= r.bottom + 16) hit = true;
    });
    return hit;
  }
  PAINTS.forEach(function (p, idx) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'paint-btn'; btn.style.background = p.hex;
    btn.setAttribute('aria-label', p.name + ' paint');
    btn.innerHTML = '';
    btn.addEventListener('click', function () {
      if (Date.now() < mixSuppressUntil) return;
      togglePaint(p, idx, btn);
    });
    btn.addEventListener('pointerdown', function (ev) {
      var sx = ev.clientX, sy = ev.clientY, ghost = null;
      function move(e2) {
        if (!ghost && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) > 12) {
          ghost = document.createElement('div');
          ghost.className = 'drag-ghost drag-ghost-paint';
          ghost.style.background = p.hex;
          document.body.appendChild(ghost);
          btn.style.opacity = '.4';
        }
        if (!ghost) return;
        ghost.style.left = e2.clientX + 'px'; ghost.style.top = e2.clientY + 'px';
        $('mix-bowl').classList.toggle('is-over', overMixTarget(e2.clientX, e2.clientY));
      }
      function up(e2) {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        $('mix-bowl').classList.remove('is-over'); btn.style.opacity = '';
        if (!ghost) return;
        ghost.remove();
        mixSuppressUntil = Date.now() + 250;
        if (overMixTarget(e2.clientX, e2.clientY)) addPaintDrag(p, idx, btn);
      }
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    });
    paintGrid.appendChild(btn);
  });
  function renderMix(announce) {
    var btns = paintGrid.querySelectorAll('.paint-btn');
    btns.forEach(function (btn, i) {
      btn.classList.toggle('is-chosen', mixChosen.indexOf(PAINTS[i]) >= 0);
      btn.classList.toggle('is-full', mixChosen.length >= 3 && mixChosen.indexOf(PAINTS[i]) < 0);
    });
    var slots = $('mix-slots'); slots.innerHTML = '';
    for (var s = 0; s < 3; s++) {
      (function (s) {
        var slot = document.createElement('button');
        slot.type = 'button'; slot.className = 'mix-slot' + (mixChosen[s] ? ' is-filled' : '');
        if (mixChosen[s]) {
          slot.style.background = mixChosen[s].hex; slot.textContent = '';
          slot.setAttribute('aria-label', 'Take out ' + mixChosen[s].name);
          slot.addEventListener('click', function () { mixChosen.splice(s, 1); popEl(slot); renderMix(true); });
        } else {
          slot.textContent = ['1', '2', '3'][s]; slot.setAttribute('aria-label', 'Empty paint slot ' + (s + 1));
          slot.addEventListener('click', function () { say('Pick a paint colour first!'); });
        }
        slots.appendChild(slot);
      })(s);
    }
    var fill = $('mix-bowl-fill'), nameEl = $('mix-result-name'), bowl = $('mix-bowl');
    if (!mixChosen.length) {
      fill.style.background = 'transparent'; bowl.style.background = 'var(--space-2)';
      nameEl.textContent = 'PICK PAINTS!'; nameEl.style.background = 'var(--sunny)'; nameEl.style.color = 'var(--space)';
      if (announce) setSpeech('Pick two or three paints!');
      return;
    }
    var mixed = mixPaints(mixChosen);
    var name = mixChosen.length === 1 ? mixChosen[0].name : nearestName(mixed);
    fill.style.background = rgbCss(mixed); bowl.style.background = rgbCss(mixed);
    nameEl.textContent = name.toUpperCase() + '!';
    nameEl.style.background = rgbCss(mixed); nameEl.style.color = textOn(mixed);
    if (announce) {
      if (mixChosen.length === 1) say(mixChosen[0].name + '! Pick another colour to mix it!');
      else {
        var names = mixChosen.map(function (p) { return p.name; }).join(' and ');
        say(names + ' make ' + name + '!');
        bowl.classList.remove('is-celebrating'); void bowl.offsetWidth; bowl.classList.add('is-celebrating');
        burstEl(bowl, 14); happyChime();
      }
    }
  }
  $('mix-clear').addEventListener('click', function () { mixChosen = []; popEl($('mix-clear')); renderMix(true); say('All gone! Pick new paints!'); });
  $('mix-surprise').addEventListener('click', function () {
    popEl($('mix-surprise'));
    var pool = PAINTS.slice(0, 8), picks = [];
    var want = Math.random() < 0.35 ? 3 : 2;
    while (picks.length < want) { var p = pool[Math.floor(Math.random() * pool.length)]; if (picks.indexOf(p) < 0) picks.push(p); }
    mixChosen = picks; renderMix(true); burstEl($('mix-bowl'), 16);
  });
  $('mix-bowl').addEventListener('click', function () {
    popEl($('mix-bowl'));
    if (!mixChosen.length) { say('Pick a paint colour first!'); return; }
    var mixed = mixPaints(mixChosen);
    var name = mixChosen.length === 1 ? mixChosen[0].name : nearestName(mixed);
    say(name + '!'); colourNote(name.length % 7); burstEl($('mix-bowl'), 10);
  });
  renderMix(false);

  /* ================= RAINBOW ================= */
  var RAINBOW = [
    { name: 'Red', hex: '#FF2D2D' }, { name: 'Orange', hex: '#FF8A00' },
    { name: 'Yellow', hex: '#FFD500' }, { name: 'Green', hex: '#2ECC40' },
    { name: 'Blue', hex: '#2D7DFF' }, { name: 'Indigo', hex: '#4B1CC9' },
    { name: 'Violet', hex: '#8F00FF' }
  ];
  var rainbowSvg = $('rainbow-svg');
  var NS = 'http://www.w3.org/2000/svg';
  function arcPath(cx, cy, r) {
    return 'M ' + (cx - r) + ' ' + cy + ' A ' + r + ' ' + r + ' 0 0 1 ' + (cx + r) + ' ' + cy;
  }
  var bandEls = [];
  RAINBOW.forEach(function (c, i) {
    var r = 292 - i * 40;
    var path = document.createElementNS(NS, 'path');
    path.setAttribute('d', arcPath(320, 330, r));
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', c.hex);
    path.setAttribute('stroke-width', '38');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('class', 'rainbow-band');
    path.setAttribute('tabindex', '0');
    path.setAttribute('role', 'button');
    path.setAttribute('aria-label', c.name);
    path.style.color = c.hex;
    path.addEventListener('click', function () { lightRainbow(i, true); });
    path.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lightRainbow(i, true); } });
    rainbowSvg.appendChild(path); bandEls.push(path);

    var dot = document.createElement('button');
    dot.type = 'button'; dot.className = 'rainbow-dot'; dot.style.background = c.hex;
    dot.setAttribute('aria-label', c.name);
    dot.innerHTML = '<span class="paint-name">' + c.name.toUpperCase() + '</span>';
    dot.addEventListener('click', function () { lightRainbow(i, true); });
    $('rainbow-dots').appendChild(dot);
  });
  var rainbowDots = $('rainbow-dots').querySelectorAll('.rainbow-dot');
  function lightRainbow(i, announce) {
    bandEls.forEach(function (el, j) { el.classList.toggle('is-lit', j === i); });
    rainbowDots.forEach(function (el, j) { el.classList.toggle('is-lit', j === i); });
    var c = RAINBOW[i];
    var big = $('rainbow-big');
    big.style.background = c.hex; big.style.color = textOn(hexToRgb(c.hex));
    $('rainbow-big-name').textContent = c.name.toUpperCase() + '!';
    big.classList.remove('is-lit'); void big.offsetWidth; big.classList.add('is-lit');
    popEl(rainbowDots[i]); colourNote(i);
    burstEl(big, 10);
    if (announce) say(c.name + '!');
  }
  var singing = false;
  $('rainbow-sing').addEventListener('click', function () {
    if (singing) return; singing = true; popEl($('rainbow-sing'));
    say('Red, orange, yellow, green, blue, indigo, violet. That\u2019s our rainbow!');
    var i = 0;
    (function step() {
      if (i >= RAINBOW.length) { singing = false; burstEl(rainbowSvg, 22); happyChime(); return; }
      lightRainbow(i, false); i++; setTimeout(step, reducedMotion ? 260 : 430);
    })();
  });

  /* ================= DRAW & COLOUR ================= */
  var DRAW_COLOURS = ['#FF2D2D', '#FF8A00', '#FFD500', '#2ECC40', '#4ECDC4', '#2D7DFF', '#9B5DE5', '#FF6FA5', '#FF6B6B', '#965F32', '#FFF6E5', '#343040', '#4EA8FF', '#FFC93C'];
  var DRAW_NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Mint', 'Blue', 'Purple', 'Pink', 'Coral', 'Brown', 'White', 'Black', 'Sky Blue', 'Sunny Yellow'];
  // Templates are built from simple filled regions (tap-to-fill) — picture first, no reading needed.
  function E(tag, attrs) { return { tag: tag, attrs: attrs }; }
  function circle(cx, cy, r) { return E('circle', { cx: cx, cy: cy, r: r }); }
  function ellipse(cx, cy, rx, ry) { return E('ellipse', { cx: cx, cy: cy, rx: rx, ry: ry }); }
  function rect(x, y, w, h, r) { return E('rect', { x: x, y: y, width: w, height: h, rx: r || 18 }); }
  function poly(points) { return E('polygon', { points: points }); }
  function pathD(d) { return E('path', { d: d }); }
  var TEMPLATES = [
    { name: 'Sun', parts: [poly('600,60 660,210 740,120 720,270 860,210 760,330 900,330 770,400 880,500 730,480 760,640 660,520 600,680 540,520 440,640 470,480 320,500 430,400 300,330 440,330 340,210 480,270 460,120 540,210'), circle(600, 400, 130)] },
    { name: 'Moon', parts: [pathD('M760 90 A260 260 0 1 0 760 710 A330 330 0 1 1 760 90 Z'), poly('930,140 960,220 1045,225 975,280 995,365 930,315 865,365 885,280 815,225 900,220')] },
    { name: 'Rainbow', parts: [pathD('M220 620 A380 380 0 0 1 980 620 L880 620 A280 280 0 0 0 320 620 Z'), pathD('M320 620 A280 280 0 0 1 880 620 L790 620 A190 190 0 0 0 410 620 Z'), pathD('M410 620 A190 190 0 0 1 790 620 L700 620 A100 100 0 0 0 500 620 Z'), ellipse(260, 650, 150, 80), ellipse(940, 650, 150, 80)] },
    { name: 'Flower', parts: [circle(600, 220, 85), circle(450, 330, 85), circle(750, 330, 85), circle(490, 500, 85), circle(710, 500, 85), circle(600, 380, 95), rect(575, 470, 50, 260, 24), ellipse(430, 620, 110, 55), ellipse(770, 560, 110, 55)] },
    { name: 'Fish', parts: [ellipse(540, 400, 300, 180), poly('840,400 1060,240 1060,560'), circle(430, 350, 38), pathD('M540 230 Q640 400 540 570 Q440 400 540 230 Z')] },
    { name: 'Rocket', parts: [pathD('M600 60 Q760 260 720 560 L480 560 Q440 260 600 60 Z'), circle(600, 300, 75), poly('480,480 330,680 500,640'), poly('720,480 870,680 700,640'), poly('530,640 600,790 670,640')] },
    { name: 'Planet', parts: [circle(600, 380, 190), ellipse(600, 430, 430, 95), circle(530, 320, 42), circle(680, 430, 30)] },
    { name: 'Heart', parts: [pathD('M600 720 C300 520 240 340 340 220 C430 115 570 160 600 260 C630 160 770 115 860 220 C960 340 900 520 600 720 Z')] },
    { name: 'Star', parts: [poly('600,80 720,330 990,350 790,520 850,790 600,640 350,790 410,520 210,350 480,330')] },
    { name: 'Butterfly', parts: [ellipse(420, 300, 190, 140), ellipse(780, 300, 190, 140), ellipse(420, 540, 160, 120), ellipse(780, 540, 160, 120), ellipse(600, 420, 55, 190), circle(600, 200, 65)] },
    { name: 'Apple', parts: [pathD('M600 300 C480 190 260 260 270 480 C280 660 450 740 600 690 C750 740 920 660 930 480 C940 260 720 190 600 300 Z'), pathD('M600 290 Q610 170 740 130 Q750 260 600 290 Z'), rect(585, 180, 34, 130, 16)] },
    { name: 'Tree', parts: [circle(600, 300, 190), circle(430, 400, 130), circle(770, 400, 130), rect(560, 500, 80, 240, 24), circle(520, 280, 34), circle(690, 360, 34), circle(600, 430, 34)] },
    { name: 'House', parts: [poly('600,110 1020,430 180,430'), rect(300, 430, 600, 300, 12), rect(540, 560, 120, 170, 16), circle(600, 500, 52)] },
    { name: 'Car', parts: [pathD('M300 520 L400 350 Q430 300 520 300 L720 300 Q800 300 850 380 L920 520 Z'), rect(170, 520, 860, 140, 40), circle(360, 660, 85), circle(840, 660, 85), rect(540, 360, 130, 120, 18)] },
    { name: 'Boat', parts: [poly('600,110 600,480 880,480'), poly('580,180 580,480 350,480'), poly('220,540 980,540 880,700 320,700')] },
    { name: 'Balloon', parts: [ellipse(600, 320, 230, 270), poly('565,580 635,580 600,650'), pathD('M600 650 Q540 700 600 740 Q660 700 600 650')] },
    { name: 'Ice Cream', parts: [poly('420,430 780,430 600,760'), circle(600, 330, 150), circle(490, 400, 95), circle(710, 400, 95), circle(600, 165, 48)] },
    { name: 'Cupcake', parts: [poly('380,430 820,430 760,720 440,720'), pathD('M370 430 Q330 260 600 250 Q870 260 830 430 Z'), circle(600, 215, 55), rect(480, 470, 40, 210, 12), rect(680, 470, 40, 210, 12)] },
    { name: 'Kite', parts: [poly('600,90 880,400 600,720 320,400'), poly('600,90 880,400 600,400'), poly('600,400 320,400 600,720'), circle(680, 560, 30), circle(560, 640, 30)] },
    { name: 'Cat', parts: [poly('330,300 300,110 490,210'), poly('870,300 900,110 710,210'), circle(600, 430, 290), circle(490, 400, 36), circle(710, 400, 36), ellipse(600, 500, 42, 30)] },
    { name: 'Turtle', parts: [ellipse(560, 470, 330, 210), circle(950, 380, 110), ellipse(330, 300, 80, 55), ellipse(330, 640, 80, 55), pathD('M560 280 Q700 470 560 660 Q420 470 560 280 Z')] },
    { name: 'Owl', parts: [ellipse(600, 430, 260, 300), circle(500, 330, 95), circle(700, 330, 95), circle(500, 330, 34), circle(700, 330, 34), poly('560,430 640,430 600,490'), ellipse(600, 580, 130, 110)] },
    { name: 'Crown', parts: [poly('260,620 220,260 420,430 600,210 780,430 980,260 940,620'), circle(340, 230, 42), circle(600, 180, 42), circle(860, 230, 42), rect(260, 620, 680, 90, 24)] },
    { name: 'Train', parts: [rect(220, 380, 500, 280, 24), rect(720, 470, 260, 190, 24), rect(300, 240, 180, 140, 18), rect(760, 300, 70, 170, 14), circle(360, 690, 75), circle(580, 690, 75), circle(880, 690, 65), circle(580, 480, 55)] }
  ];

  var paperSvg = $('paper-svg'), paperCanvas = $('paper-canvas');
  var ctx = paperCanvas.getContext('2d');
  var drawColour = DRAW_COLOURS[0], drawTool = 'fill', brushWidth = 26, currentTemplate = 0;
  var history = [];

  function buildTemplate(idx) {
    paperSvg.innerHTML = '';
    if (idx < 0) return; // blank page
    TEMPLATES[idx].parts.forEach(function (part) {
      var el = document.createElementNS(NS, part.tag);
      Object.keys(part.attrs).forEach(function (k) { el.setAttribute(k, part.attrs[k]); });
      el.setAttribute('class', 'region');
      el.setAttribute('fill', '#FFFDF6');
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', TEMPLATES[idx].name + ' part. Tap to colour it.');
      el.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (drawTool === 'fill' || drawTool === 'brush') { fillRegion(el); }
      });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fillRegion(el); } });
      paperSvg.appendChild(el);
    });
  }
  function fillRegion(el) {
    pushHistory();
    el.setAttribute('fill', drawColour);
    popEl($('paper-wrap'));
    var i = DRAW_COLOURS.indexOf(drawColour);
    colourNote(i >= 0 ? i : 0);
    say((DRAW_NAMES[i >= 0 ? i : 0] || 'Colour') + '!');
    checkPictureDone();
  }
  function checkPictureDone() {
    if (currentTemplate < 0) return;
    var regions = paperSvg.querySelectorAll('.region'), done = 0;
    regions.forEach(function (r) { if (r.getAttribute('fill') !== '#FFFDF6') done++; });
    if (regions.length && done === regions.length) {
      burstEl($('paper-wrap'), 22); happyChime();
      say('Wow, you coloured the whole ' + TEMPLATES[currentTemplate].name + '! Beautiful!');
    }
  }
  function snapshotState() {
    return {
      template: currentTemplate,
      fills: Array.prototype.map.call(paperSvg.querySelectorAll('.region'), function (r) { return r.getAttribute('fill'); }),
      canvas: paperCanvas.toDataURL()
    };
  }
  function pushHistory() {
    history.push(snapshotState());
    if (history.length > 25) history.shift();
  }
  function restoreState(s) {
    currentTemplate = s.template;
    buildTemplate(s.template);
    paperSvg.querySelectorAll('.region').forEach(function (r, i) { if (s.fills[i]) r.setAttribute('fill', s.fills[i]); });
    markActivePic();
    var img = new Image();
    img.onload = function () { ctx.clearRect(0, 0, 1200, 800); ctx.drawImage(img, 0, 0, 1200, 800); };
    img.src = s.canvas;
  }
  function markActivePic() {
    $('pics-grid').querySelectorAll('.pic-btn').forEach(function (b, i) {
      var idx = i === 0 ? -1 : i - 1;
      b.classList.toggle('is-active', idx === currentTemplate);
    });
  }

  // Picture picker (Blank first, then 24 pictures)
  var picsGrid = $('pics-grid');
  function addPicBtn(label, idx, miniParts) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'pic-btn';
    btn.setAttribute('aria-label', idx < 0 ? 'Blank page. Draw anything!' : 'Colour the ' + label);
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 1200 800'); svg.setAttribute('aria-hidden', 'true');
    (miniParts || []).forEach(function (part) {
      var el = document.createElementNS(NS, part.tag);
      Object.keys(part.attrs).forEach(function (k) { el.setAttribute(k, part.attrs[k]); });
      el.setAttribute('fill', '#FFFDF6'); el.setAttribute('stroke', '#141B3D'); el.setAttribute('stroke-width', '26');
      svg.appendChild(el);
    });
    if (idx < 0) svg.innerHTML = '<rect x="120" y="110" width="960" height="580" rx="40" fill="#FFFDF6" stroke="#141B3D" stroke-width="26"/>';
    btn.appendChild(svg);
    var span = document.createElement('span'); span.textContent = label.toUpperCase(); btn.appendChild(span);
    btn.addEventListener('click', function () {
      pushHistory(); currentTemplate = idx; buildTemplate(idx);
      ctx.clearRect(0, 0, 1200, 800); markActivePic(); popEl(btn); colourNote(2);
      say(idx < 0 ? 'A blank page! Draw anything you like!' : 'Colour the ' + label + '!');
      requestAnimationFrame(sizeCanvas);
    });
    picsGrid.appendChild(btn);
  }
  addPicBtn('Blank', -1, null);
  TEMPLATES.forEach(function (t, i) { addPicBtn(t.name, i, t.parts); });
  // Paged picture picker: 8 big pictures at a time, arrow buttons for more.
  var picPage = 0, PIC_PER_PAGE = 8;
  function showPicPage() {
    var btns = picsGrid.querySelectorAll('.pic-btn');
    var pages = Math.ceil(btns.length / PIC_PER_PAGE);
    picPage = ((picPage % pages) + pages) % pages;
    btns.forEach(function (b, i) {
      b.style.display = (i >= picPage * PIC_PER_PAGE && i < (picPage + 1) * PIC_PER_PAGE) ? '' : 'none';
    });
    $('pics-prev').style.opacity = picPage === 0 ? '.45' : '1';
    $('pics-next').style.opacity = picPage === pages - 1 ? '.45' : '1';
  }
  $('pics-prev').addEventListener('click', function () { picPage--; showPicPage(); colourNote(0); });
  $('pics-next').addEventListener('click', function () { picPage++; showPicPage(); colourNote(2); });
  showPicPage();

  // Tools
  var TOOLS = [
    { id: 'fill', label: 'FILL', icon: '\u{1FAA3}' }, { id: 'brush', label: 'BRUSH', icon: '\u{1F58C}' },
    { id: 'crayon', label: 'CRAYON', icon: '\u{1F58D}' }, { id: 'stamp-star', label: 'STAR', icon: '\u2605' },
    { id: 'stamp-heart', label: 'HEART', icon: '\u2665' }, { id: 'eraser', label: 'ERASE', icon: '\u232B' }
  ];
  var toolGroup = $('tool-group');
  TOOLS.forEach(function (t) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'tool-btn' + (t.id === drawTool ? ' is-active' : '');
    btn.setAttribute('aria-label', t.label + ' tool'); btn.setAttribute('data-tool', t.id);
    btn.innerHTML = '<span class="tool-icon" aria-hidden="true">' + t.icon + '</span><span>' + t.label + '</span>';
    btn.addEventListener('click', function () {
      drawTool = t.id; popEl(btn); colourNote(1);
      paperCanvas.style.pointerEvents = drawTool === 'fill' ? 'none' : 'auto';
      toolGroup.querySelectorAll('.tool-btn').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      say(t.label + '!');
    });
    toolGroup.appendChild(btn);
  });
  var WIDTHS = [12, 26, 48];
  var widthGroup = $('width-group');
  WIDTHS.forEach(function (w, i) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'width-btn' + (w === brushWidth ? ' is-active' : '');
    btn.setAttribute('aria-label', ['Small', 'Medium', 'Big'][i] + ' brush');
    btn.innerHTML = '<span style="width:' + Math.max(8, w * 0.55) + 'px;height:' + Math.max(8, w * 0.55) + 'px"></span>';
    btn.addEventListener('click', function () {
      brushWidth = w; popEl(btn); colourNote(3);
      widthGroup.querySelectorAll('.width-btn').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
    });
    widthGroup.appendChild(btn);
  });
  // Palette
  var paletteSuppressUntil = 0;
  var paletteEl = $('draw-palette');
  DRAW_COLOURS.forEach(function (hex, i) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'draw-colour' + (i === 0 ? ' is-active' : '');
    btn.style.background = hex; btn.setAttribute('aria-label', DRAW_NAMES[i]);
    btn.addEventListener('click', function () {
      if (Date.now() < paletteSuppressUntil) return;
      drawColour = hex; popEl(btn); colourNote(i);
      paletteEl.querySelectorAll('.draw-colour').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      say(DRAW_NAMES[i] + '!');
    });
    btn.addEventListener('pointerdown', function (ev) {
      var sx = ev.clientX, sy = ev.clientY, ghost = null;
      function move(e2) {
        if (!ghost && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) > 12) {
          ghost = document.createElement('div');
          ghost.className = 'drag-ghost drag-ghost-paint';
          ghost.style.background = hex;
          ghost.style.width = '72px'; ghost.style.height = '72px';
          document.body.appendChild(ghost);
          btn.style.opacity = '.4';
        }
        if (!ghost) return;
        ghost.style.left = e2.clientX + 'px'; ghost.style.top = e2.clientY + 'px';
        var r = $('paper-wrap').getBoundingClientRect();
        $('paper-wrap').classList.toggle('is-over', e2.clientX >= r.left && e2.clientX <= r.right && e2.clientY >= r.top && e2.clientY <= r.bottom);
      }
      function up(e2) {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        $('paper-wrap').classList.remove('is-over'); btn.style.opacity = '';
        if (!ghost) return;
        ghost.remove();
        paletteSuppressUntil = Date.now() + 250;
        var target = document.elementFromPoint(e2.clientX, e2.clientY);
        var region = target && target.closest ? target.closest('.region') : null;
        if (region) {
          drawColour = hex;
          paletteEl.querySelectorAll('.draw-colour').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
          if (drawTool !== 'fill') {
            drawTool = 'fill';
            paperCanvas.style.pointerEvents = 'none';
            toolGroup.querySelectorAll('.tool-btn').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-tool') === 'fill'); });
          }
          fillRegion(region);
        } else {
          var r = $('paper-wrap').getBoundingClientRect();
          if (e2.clientX >= r.left && e2.clientX <= r.right && e2.clientY >= r.top && e2.clientY <= r.bottom) {
            drawColour = hex;
            paletteEl.querySelectorAll('.draw-colour').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
            say(DRAW_NAMES[i] + '!');
          }
        }
      }
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    });
    paletteEl.appendChild(btn);
  });

  // Canvas drawing (brush / crayon / eraser / stamps)
  var drawing = false, lastPt = null, historyPushed = false;
  function canvasPoint(ev) {
    var r = paperCanvas.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * (1200 / r.width), y: (ev.clientY - r.top) * (800 / r.height) };
  }
  function stamp(x, y, kind) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = drawColour; ctx.strokeStyle = '#141B3D'; ctx.lineWidth = 5;
    var s = brushWidth * 1.5; ctx.beginPath();
    if (kind === 'stamp-heart') {
      ctx.moveTo(0, s * 0.75);
      ctx.bezierCurveTo(-s * 1.2, -s * 0.15, -s * 0.55, -s * 1.05, 0, -s * 0.35);
      ctx.bezierCurveTo(s * 0.55, -s * 1.05, s * 1.2, -s * 0.15, 0, s * 0.75);
    } else {
      for (var i = 0; i < 10; i++) {
        var ang = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? s * 0.5 : s;
        var px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
  function drawAt(pt) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (drawTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)'; ctx.fillStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = drawColour; ctx.fillStyle = drawColour;
      if (drawTool === 'crayon') ctx.globalAlpha = 0.75; else ctx.globalAlpha = 1;
    }
    ctx.lineWidth = drawTool === 'crayon' ? brushWidth * 0.8 : brushWidth;
    ctx.beginPath();
    if (lastPt) { ctx.moveTo(lastPt.x, lastPt.y); ctx.lineTo(pt.x, pt.y); }
    else { ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x + 0.1, pt.y + 0.1); }
    ctx.stroke(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  paperCanvas.addEventListener('pointerdown', function (ev) {
    ensureAudio();
    if (drawTool === 'fill') return; // fills happen on the picture regions
    ev.preventDefault();
    try { paperCanvas.setPointerCapture(ev.pointerId); } catch (e) {}
    pushHistory(); historyPushed = true;
    var pt = canvasPoint(ev);
    if (drawTool === 'stamp-star' || drawTool === 'stamp-heart') { stamp(pt.x, pt.y, drawTool); colourNote(4); burst(ev.clientX, ev.clientY, 8); return; }
    drawing = true; lastPt = pt; drawAt(pt);
  });
  paperCanvas.addEventListener('pointermove', function (ev) {
    if (!drawing) return;
    var pt = canvasPoint(ev); drawAt(pt); lastPt = pt;
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (name) {
    paperCanvas.addEventListener(name, function () { drawing = false; lastPt = null; });
  });
  function sizeCanvas() { /* fixed 1200x800 backing store, CSS scales it — nothing to do */ }
  $('draw-undo').addEventListener('click', function () {
    popEl($('draw-undo'));
    var s = history.pop();
    if (!s) { say('Nothing to undo!'); return; }
    ctx.clearRect(0, 0, 1200, 800); restoreState(s); say('Undo!');
  });
  $('draw-clear').addEventListener('click', function () {
    pushHistory(); popEl($('draw-clear'));
    ctx.clearRect(0, 0, 1200, 800); buildTemplate(currentTemplate);
    happyChime(); say('All clean! Start again!');
  });
  $('draw-save').addEventListener('click', function () {
    popEl($('draw-save'));
    try {
      var out = document.createElement('canvas'); out.width = 1200; out.height = 800;
      var octx = out.getContext('2d');
      octx.fillStyle = '#FFF6E5'; octx.fillRect(0, 0, 1200, 800);
      var svgText = new XMLSerializer().serializeToString(paperSvg);
      var img = new Image();
      img.onload = function () {
        octx.drawImage(img, 0, 0, 1200, 800); octx.drawImage(paperCanvas, 0, 0);
        var a = document.createElement('a');
        a.download = 'bofur-colouring.png'; a.href = out.toDataURL('image/png'); a.click();
        say('Saved! Ask a grown-up to see your picture!'); burstEl($('paper-wrap'), 16);
      };
      img.onerror = function () { say('Oh no, saving did not work. Your picture is still here!'); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
    } catch (e) { say('Oh no, saving did not work. Your picture is still here!'); }
  });
  buildTemplate(0); markActivePic();
  paperCanvas.style.pointerEvents = 'none'; // fill tool is default: taps go to picture regions

  /* ================= RGB ================= */
  var sliders = { r: $('slider-r'), g: $('slider-g'), b: $('slider-b') };
  var values = { r: $('value-r'), g: $('value-g'), b: $('value-b') };
  var rgbTarget = [155, 93, 229], rgbCelebrated = false;
  function currentRgb() { return [parseInt(sliders.r.value, 10), parseInt(sliders.g.value, 10), parseInt(sliders.b.value, 10)]; }
  function renderRgb(announce) {
    var rgb = currentRgb();
    ['r', 'g', 'b'].forEach(function (ch, i) { values[ch].textContent = rgb[i]; });
    var blob = $('rgb-big-blob');
    blob.style.background = rgbCss(rgb);
    var name = nearestName(rgb);
    var nameEl = $('rgb-result-name');
    nameEl.textContent = name.toUpperCase() + '!';
    nameEl.style.background = rgbCss(rgb); nameEl.style.color = textOn(rgb);
    // Copy-me game: close enough on every channel?
    var close = Math.abs(rgb[0] - rgbTarget[0]) < 42 && Math.abs(rgb[1] - rgbTarget[1]) < 42 && Math.abs(rgb[2] - rgbTarget[2]) < 42;
    if (close && !rgbCelebrated) {
      rgbCelebrated = true;
      blob.classList.remove('is-celebrating'); void blob.offsetWidth; blob.classList.add('is-celebrating');
      burstEl(blob, 22); happyChime();
      say('You did it! You made ' + nearestName(rgbTarget) + '! Tap New Colour for another game!');
    }
    if (!close) rgbCelebrated = false;
    if (announce) say(name + '!');
    return rgb;
  }
  var rgbSayTimer = null;
  ['r', 'g', 'b'].forEach(function (ch) {
    sliders[ch].addEventListener('input', function () {
      renderRgb(false);
      clearTimeout(rgbSayTimer);
      rgbSayTimer = setTimeout(function () { say(nearestName(currentRgb()) + '!'); }, 650);
    });
    sliders[ch].addEventListener('change', function () { say(nearestName(currentRgb()) + '!'); });
  });
  $('rgb-big-blob').addEventListener('click', function () {
    popEl($('rgb-big-blob')); say(nearestName(currentRgb()) + '!'); burstEl($('rgb-big-blob'), 10);
  });
  function newTarget() {
    var presets = [[255, 45, 45], [255, 138, 0], [255, 213, 0], [46, 204, 64], [45, 125, 255], [155, 93, 229], [255, 111, 165], [78, 205, 196], [255, 107, 107], [150, 95, 50]];
    rgbTarget = presets[Math.floor(Math.random() * presets.length)];
    rgbCelebrated = false;
    $('rgb-target').style.background = rgbCss(rgbTarget);
    renderRgb(false);
  }
  $('rgb-new-target').addEventListener('click', function () {
    popEl($('rgb-new-target')); newTarget(); happyChime();
    say('Copy this colour! It is ' + nearestName(rgbTarget) + '. Slide red, green and blue!');
  });
  $('rgb-target').addEventListener('click', function () {
    popEl($('rgb-target')); say('Copy me! I am ' + nearestName(rgbTarget) + '!'); colourNote(5);
  });
  // Ready-made colour presets
  var PRESETS = [[255, 45, 45], [255, 138, 0], [255, 213, 0], [46, 204, 64], [45, 125, 255], [155, 93, 229], [255, 111, 165], [255, 246, 229], [52, 48, 64], [150, 95, 50]];
  var presetsEl = $('rgb-presets');
  PRESETS.forEach(function (rgb, i) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'rgb-preset'; btn.style.background = rgbCss(rgb);
    btn.setAttribute('aria-label', nearestName(rgb));
    btn.addEventListener('click', function () {
      sliders.r.value = rgb[0]; sliders.g.value = rgb[1]; sliders.b.value = rgb[2];
      popEl(btn); colourNote(i); renderRgb(true); burstEl(btn, 8);
    });
    presetsEl.appendChild(btn);
  });
  newTarget(); renderRgb(false);


  /* Deep-link / test hook: ?view=mix|rainbow|draw|rgb opens that game. */
  window.BofurColours = {
    mixPaints: mixPaints, nearestName: nearestName, paints: PAINTS,
    rainbow: RAINBOW, templates: TEMPLATES, showView: showView,
    rybToRgb: rybToRgb, hexToRgb: hexToRgb
  };
  try {
    var startView = new URLSearchParams(window.location.search || '').get('view');
    if (startView && VIEWS.indexOf(startView) >= 0 && startView !== 'hub') {
      showView(startView);
    }
  } catch (e) {}
})();
