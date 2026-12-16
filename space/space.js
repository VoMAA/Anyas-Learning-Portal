/* Bofur's Space — Solar System Explorer. 5 modes + My Space Station.
   Plain JS, offline. Voice: Web Speech (speechSynthesis) behind the
   say() seam, with a SOUND ON/OFF mute toggle; bubbles always show. */
(function () {
  'use strict';
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id) { return document.getElementById(id); }
  function shuffle(a) { var b = a.slice(); for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
  function sample(a, n, excl) { return shuffle(a.filter(function (x) { return (excl || []).indexOf(x) < 0; })).slice(0, n); }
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

  /* ================= Sound: chimes + spoken voice (mute toggle) ================= */
  var audioCtx = null;
  function ensureAudio() { try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; if (!audioCtx) audioCtx = new C(); if (audioCtx.state === 'suspended') audioCtx.resume(); return audioCtx; } catch (e) { return null; } }
  function note(freq, delay, dur) { var ctx = ensureAudio(); if (!ctx) return; try { var t = ctx.currentTime + (delay || 0); var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.14, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + (dur || .28)); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + (dur || .28) + .05); } catch (e) {} }
  function happyChime() { note(523.25, 0, .2); note(659.25, .07, .22); note(783.99, .14, .3); }
  function celebrateChime() { note(783.99, 0, .18); note(1046.5, .08, .3); }
  function tryChime() { note(329.63, 0, .2); note(293.66, .09, .24); }
  function birdChirp() { note(1568, 0, .1); note(2093, .09, .12); note(1568, .2, .1); }

  var muted = false;
  function speak(text) {
    if (muted) return;
    try {
      if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
      window.speechSynthesis.cancel();
      var clean = String(text).replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, '').replace(/\s+/g, ' ').trim();
      if (!clean) return;
      var u = new SpeechSynthesisUtterance(clean);
      u.rate = 0.95; u.pitch = 1.15;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  var lastSpoken = '';
  function setSpeech(text) {
    lastSpoken = text;
    document.querySelectorAll('[data-speech]').forEach(function (el) { var v = el.closest('.view'); if (v && !v.hidden) el.textContent = text; });
    var hub = $('hub-speech'); if (hub && !$('view-hub').hidden) hub.textContent = text;
  }
  function say(text, alsoShow) {
    if (alsoShow !== false) setSpeech(text);
    speak(text);
  }
  function gentleTry(text) { tryChime(); say(text); }
  document.querySelectorAll('[data-bofur-repeat]').forEach(function (b) {
    b.addEventListener('click', function () { popEl(b); burstEl(b, 8); happyChime(); ensureAudio(); if (lastSpoken) say(lastSpoken); });
  });
  $('hub-bofur').addEventListener('click', function () { popEl($('hub-bofur')); burstEl($('hub-bofur'), 10); happyChime(); ensureAudio(); say('Hello! I am Bofur. Let\u2019s explore space!'); });
  function renderSoundBtn() {
    var b = $('sound-btn');
    b.setAttribute('aria-pressed', String(!muted));
    b.setAttribute('aria-label', muted ? "Turn Bofur's voice on" : "Turn Bofur's voice off");
    b.textContent = muted ? 'SOUND OFF' : 'SOUND ON';
  }
  $('sound-btn').addEventListener('click', function () {
    popEl($('sound-btn'));
    muted = !muted;
    progress.muted = muted; save();
    renderSoundBtn();
    if (muted) { try { window.speechSynthesis.cancel(); } catch (e) {} setSpeech('Sound is off. Tap SOUND OFF to hear Bofur again!'); }
    else { ensureAudio(); happyChime(); say('Sound is on! Let\u2019s explore space!'); }
  });

  /* ================= Progress, adaptive engine, station rewards ================= */
  var SKILLS = {
    sun_earth_moon: 'Sun, Earth & Moon',
    day_night_rotation: 'Day & night (Earth spins)',
    planet_order_8: 'Planet order from the Sun',
    planet_traits: 'Planet traits (Who Am I?)',
    rocky_vs_giant: 'Rocky vs giant + sizes',
    space_objects: 'Moon shapes, comets & rocks'
  };
  var KEY = 'bofur-space-v1';
  var progress = { v: 1, skills: {}, muted: false, station: { unlocked: {}, placed: [], nextItem: 0 } };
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
    if (raw) {
      var d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        if (d.skills && typeof d.skills === 'object' && !Array.isArray(d.skills)) {
          Object.keys(SKILLS).forEach(function (k) { if (d.skills[k]) progress.skills[k] = cleanSkill(d.skills[k]); });
        }
        if (typeof d.muted === 'boolean') progress.muted = d.muted;
        if (d.station && typeof d.station === 'object') {
          if (d.station.unlocked && typeof d.station.unlocked === 'object') {
            Object.keys(d.station.unlocked).forEach(function (k) { var n = Number(d.station.unlocked[k]); if (isFinite(n) && n > 0) progress.station.unlocked[k] = Math.min(5, Math.floor(n)); });
          }
          if (Array.isArray(d.station.placed)) {
            progress.station.placed = d.station.placed.filter(function (p) { return p && typeof p === 'object' && typeof p.kind === 'string' && isFinite(p.x) && isFinite(p.y); })
              .map(function (p) { return { kind: p.kind, x: Math.min(96, Math.max(4, p.x)), y: Math.min(94, Math.max(6, p.y)) }; });
          }
          var ni = Number(d.station.nextItem); if (isFinite(ni) && ni >= 0) progress.station.nextItem = Math.floor(ni);
        }
      }
    }
  } catch (e) {}
  Object.keys(SKILLS).forEach(function (k) { progress.skills[k] = cleanSkill(progress.skills[k]); });
  muted = !!progress.muted;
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
    try { window.dispatchEvent(new CustomEvent('bofur-space-skill', { detail: payload })); } catch (e) {}
    return payload;
  }
  function recordSkill(skillId, correctFirst) {
    var s = progress.skills[skillId]; if (!s) return;
    s.attempts += 1;
    if (correctFirst) { s.correct += 1; s.missStreak = 0; } else { s.missStreak += 1; }
    s.history.push(!!correctFirst); if (s.history.length > 20) s.history = s.history.slice(-20);
    var last5 = s.history.slice(-5);
    var acc = last5.length ? last5.filter(Boolean).length / last5.length : 0;
    if (correctFirst && last5.length >= 3 && acc >= 0.8 && s.level < 3) s.level += 1;
    if (s.missStreak >= 2 && s.level > 1) s.level -= 1;
    save(); emitSkill(skillId);
  }
  function levelOf(id) { return progress.skills[id] ? progress.skills[id].level : 1; }
  function guidesOn(id) { var s = progress.skills[id]; return levelOf(id) === 1 || (s && s.missStreak >= 2); }
  function cheer(fromEl) { celebrateChime(); if (fromEl) burstEl(fromEl, 16); }

  var STATION_ITEMS = [
    { id: 'rocket', name: 'rocket', img: '../assets/rocket-coral.png', w: 84 },
    { id: 'bofur', name: 'astronaut Bofur', img: '../assets/Bofur-Astronaut.png', w: 110 },
    { id: 'rover', name: 'rover', img: 'art/rover.png', w: 110 },
    { id: 'satellite', name: 'satellite', img: 'art/satellite.png', w: 120 },
    { id: 'shooting-star', name: 'shooting star', img: 'art/shooting-star.png', w: 120 },
    { id: 'constellation', name: 'corgi constellation', img: 'art/constellation.png', w: 130 },
    { id: 'moon-buddy', name: 'moon buddy', img: 'art/moon.png', w: 84 }
  ];
  function stationCount(id) { return progress.station.unlocked[id] || 0; }
  function awardStationItem() {
    for (var k = 0; k < STATION_ITEMS.length; k++) {
      var item = STATION_ITEMS[(progress.station.nextItem + k) % STATION_ITEMS.length];
      if (stationCount(item.id) < 5) {
        progress.station.unlocked[item.id] = stationCount(item.id) + 1;
        progress.station.nextItem = (progress.station.nextItem + k + 1) % STATION_ITEMS.length;
        save();
        return item;
      }
    }
    return null;
  }
  function winLine(base) {
    var item = awardStationItem();
    return item ? base + ' You won a ' + item.name + ' for your Space Station!' : base;
  }

  var currentView = 'hub';
  var api = {
    onSkillUpdate: null,
    subscribe: function (fn) { if (typeof fn === 'function') subscribers.push(fn); return function () { subscribers = subscribers.filter(function (f) { return f !== fn; }); }; },
    getProgress: function () { return JSON.parse(JSON.stringify(progress)); },
    getSkill: function (id) { return progress.skills[id] ? JSON.parse(JSON.stringify(progress.skills[id])) : null; },
    skills: SKILLS,
    recordSkill: recordSkill,
    showView: null
  };
  window.BofurSpace = api;

  /* ================= Planet data ================= */
  var ORBIT_R = { mercury: 80, venus: 104, earth: 128, mars: 152, jupiter: 190, saturn: 228, uranus: 262, neptune: 292 };
  var PLANETS = [
    { id: 'mercury', name: 'Mercury', img: 'art/mercury.png', placed: 58, sizeD: 112, kind: 'rocky', angle: 20, speed: 22,
      fact: 'Mercury! The littlest planet, right next to the Sun!',
      clue: 'I am the smallest planet, covered in craters, and I live closest to the Sun!', trait: 'the tiny crater planet closest to the Sun', orderWord: 'first' },
    { id: 'venus', name: 'Venus', img: 'art/venus.png', placed: 84, sizeD: 189, kind: 'rocky', angle: 158, speed: 16,
      fact: 'Venus! Wrapped in thick yellow clouds, the hottest planet!',
      clue: 'I am wrapped in thick golden clouds and I am the hottest planet!', trait: 'the hot golden cloudy planet', orderWord: 'second' },
    { id: 'earth', name: 'Earth', img: 'art/earth.png', placed: 88, sizeD: 198, kind: 'rocky', angle: 296, speed: 13,
      fact: 'Earth! Our home! The only planet with people, plants and corgis!',
      clue: 'I am covered in blue water and I am the only planet with life!', trait: 'the blue water planet we live on', orderWord: 'third' },
    { id: 'mars', name: 'Mars', img: 'art/mars.png', placed: 72, sizeD: 141, kind: 'rocky', angle: 74, speed: 10,
      fact: 'Mars! The Red Planet where robot rovers drive!',
      clue: 'I am the Red Planet where robot rovers drive!', trait: 'the rusty Red Planet', orderWord: 'fourth' },
    { id: 'jupiter', name: 'Jupiter', img: 'art/jupiter.png', placed: 150, sizeD: 358, kind: 'giant', angle: 212, speed: 6,
      fact: 'Jupiter! The biggest planet of all, with a giant red storm!',
      clue: 'I am the biggest planet and I have a giant red storm!', trait: 'the biggest planet with a red storm', orderWord: 'fifth' },
    { id: 'saturn', name: 'Saturn', img: 'art/saturn.png', placed: 190, sizeD: 314, kind: 'giant', angle: 332, speed: 4.4,
      fact: 'Saturn! With giant sparkling rings made of ice and rock!',
      clue: 'I have giant sparkling rings made of ice and rock!', trait: 'the planet with big sparkling rings', orderWord: 'sixth' },
    { id: 'uranus', name: 'Uranus', img: 'art/uranus.png', placed: 110, sizeD: 262, kind: 'giant', angle: 110, speed: 3.2,
      fact: 'Uranus! It spins sideways like a rolling ball!',
      clue: 'I roll around the Sun tipped right over on my side!', trait: 'the pale mint planet on its side', orderWord: 'seventh' },
    { id: 'neptune', name: 'Neptune', img: 'art/neptune.png', placed: 104, sizeD: 253, kind: 'giant', angle: 248, speed: 2.4,
      fact: 'Neptune! The farthest planet, dark blue with super fast winds!',
      clue: 'I am the farthest planet from the Sun and my winds are the fastest!', trait: 'the far dark-blue windy planet', orderWord: 'eighth' }
  ];
  function planetById(id) { for (var i = 0; i < PLANETS.length; i++) if (PLANETS[i].id === id) return PLANETS[i]; return null; }

  /* ================= Navigation ================= */
  var VIEWS = ['hub', 'build', 'spin', 'detective', 'sort', 'watch', 'station', 'grownups'];
  var GREET = {
    build: 'Drag each planet onto its ring around the Sun!',
    spin: 'Spin the Earth and watch day turn into night!',
    detective: 'Planet Detective! Listen to the clue!',
    sort: 'Rocky or giant? Drag the planet into its home!',
    watch: 'What shape is the Moon tonight?',
    station: 'Build your space station with your treasures!',
    grownups: 'Grown-ups only, please!'
  };
  function showView(name) {
    if (VIEWS.indexOf(name) < 0) name = 'hub';
    currentView = name;
    VIEWS.forEach(function (v) { $('view-' + v).hidden = v !== name; });
    $('hub-back-btn').hidden = name === 'hub';
    document.querySelector('.back-btn').style.visibility = name === 'hub' ? 'visible' : 'hidden';
    window.scrollTo(0, 0);
    var greetFirst = GREET[name];
    if (greetFirst) say(greetFirst);
    if (name === 'build') renderBuild();
    if (name === 'spin') renderSpin();
    if (name === 'detective') startDetectiveRound();
    if (name === 'sort') { if (sortMode === 'size') startSizeRound(); else startSortRound(); }
    if (name === 'watch') { if (watchMode === 'spotter') startSpotterRound(); else startMoonRound(); }
    if (name === 'station') renderStation();
    if (name === 'grownups') renderGrownups();
  }
  api.showView = showView;
  document.querySelectorAll('[data-go]').forEach(function (b) {
    b.addEventListener('click', function () {
      popEl(b); burstEl(b, 12); happyChime(); ensureAudio();
      var target = b.getAttribute('data-go');
      setTimeout(function () { showView(target); }, reducedMotion ? 60 : 160);
    });
  });
  $('hub-back-btn').addEventListener('click', function () {
    popEl($('hub-back-btn')); happyChime(); showView('hub');
    setSpeech('Hello! Let\u2019s explore space!');
  });
  $('grownups-btn').addEventListener('click', function () { popEl($('grownups-btn')); happyChime(); showView('grownups'); });

  /* Shared drag: a ghost that follows the finger, with tap-select kept
     simple by callers (a plain click still fires for taps that don't drag). */
  function makeDragGhost(imgSrc, width) {
    var g = document.createElement('div');
    g.className = 'drag-ghost-planet';
    g.style.width = width + 'px';
    g.innerHTML = '<img src="' + imgSrc + '" alt="">';
    document.body.appendChild(g);
    return g;
  }
  function moveGhost(g, x, y) { g.style.left = x + 'px'; g.style.top = y + 'px'; }

  /* ================= Mode 1: Build the Solar System ================= */
  var buildSet = [], buildPlaced = {}, buildMoonNeeded = false, buildMoonPlaced = false;
  var buildMistakes = 0, buildMoonMistakes = 0, buildSelected = null, buildSuppressClickUntil = 0;
  var buildAngles = {}, buildMoonAngle = 300, buildEarthPos = null, buildAnimOn = false, buildLastTs = 0;
  var ORBIT_BOX = 680, ORBIT_C = 340;
  function orbitPos(planet) {
    var a = (buildAngles[planet.id] != null ? buildAngles[planet.id] : planet.angle) * Math.PI / 180;
    return { x: ORBIT_C + ORBIT_R[planet.id] * Math.cos(a), y: ORBIT_C + ORBIT_R[planet.id] * Math.sin(a) };
  }
  function placeDesign(el, x, y, size) {
    el.style.left = (x / ORBIT_BOX * 100) + '%';
    el.style.top = (y / ORBIT_BOX * 100) + '%';
    el.style.width = (size / ORBIT_BOX * 100) + '%';
  }
  function buildSetForLevel(level) {
    if (level <= 1) return ['earth', 'mars', 'saturn'];
    if (level === 2) return ['mercury', 'venus', 'earth', 'mars'];
    return PLANETS.map(function (p) { return p.id; });
  }
  function renderBuild() {
    var level = levelOf('planet_order_8');
    buildSet = buildSetForLevel(level);
    buildMoonNeeded = level <= 1;
    buildPlaced = {}; buildMoonPlaced = false; buildMistakes = 0; buildMoonMistakes = 0; buildSelected = null;
    buildAngles = {};
    PLANETS.forEach(function (p) { buildAngles[p.id] = p.angle; });
    $('build-next').hidden = true;
    var NS = 'http://www.w3.org/2000/svg';
    var svg = $('build-rings');
    svg.setAttribute('viewBox', '0 0 680 680');
    svg.innerHTML = '';
    buildSet.forEach(function (id) {
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', ORBIT_C); c.setAttribute('cy', ORBIT_C); c.setAttribute('r', ORBIT_R[id]);
      c.setAttribute('fill', 'none'); c.setAttribute('stroke', 'rgba(255,246,229,.5)');
      c.setAttribute('stroke-width', '3'); c.setAttribute('stroke-dasharray', '10 12');
      svg.appendChild(c);
    });
    var ghosts = $('build-ghosts'); ghosts.innerHTML = '';
    if (guidesOn('planet_order_8')) {
      buildSet.forEach(function (id) {
        var p = planetById(id), pos = orbitPos(p);
        var g = document.createElement('div');
        g.className = 'ghost-planet'; g.id = 'ghost-' + id;
        g.innerHTML = '<img src="' + p.img + '" alt="">';
        placeDesign(g, pos.x, pos.y, p.placed);
        ghosts.appendChild(g);
      });
    }
    $('build-placed').innerHTML = '';
    var tray = $('build-tray'); tray.innerHTML = '';
    var items = shuffle(buildSet.slice());
    if (buildMoonNeeded) items.push('moon');
    items.forEach(function (id) {
      var isMoon = id === 'moon';
      var p = isMoon ? { name: 'Moon', img: 'art/moon.png' } : planetById(id);
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tray-planet'; b.id = 'tray-' + id;
      b.setAttribute('aria-label', p.name + '. Drag it onto its ring, or tap it then tap its ring');
      b.innerHTML = '<img src="' + p.img + '" alt=""><span class="tray-name">' + p.name.toUpperCase() + '</span>';
      b.addEventListener('click', function () {
        if (Date.now() < buildSuppressClickUntil) return;
        buildSelected = buildSelected === id ? null : id;
        document.querySelectorAll('.tray-planet').forEach(function (x) { x.classList.toggle('is-selected', x === b && buildSelected === id); });
        popEl(b); happyChime();
        say(isMoon ? 'The Moon! It goes around Earth!' : p.name + '! ' + p.fact);
      });
      b.addEventListener('pointerdown', function (ev) {
        var sx = ev.clientX, sy = ev.clientY, ghost = null;
        function move(e2) {
          if (!ghost && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) > 12) {
            ghost = makeDragGhost(p.img, 86); b.style.opacity = '.35';
          }
          if (ghost) moveGhost(ghost, e2.clientX, e2.clientY);
        }
        function up(e2) {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
          b.style.opacity = '';
          if (!ghost) return;
          ghost.remove(); buildSuppressClickUntil = Date.now() + 250;
          attemptPlace(id, e2.clientX, e2.clientY);
        }
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
      });
      tray.appendChild(b);
    });
    if (!buildAnimOn) { buildAnimOn = true; requestAnimationFrame(orbitFrame); }
  }
  function orbitFrame(ts) {
    requestAnimationFrame(orbitFrame);
    if (!buildLastTs) buildLastTs = ts;
    var dt = Math.min(0.05, (ts - buildLastTs) / 1000); buildLastTs = ts;
    if (currentView !== 'build') return;
    var speedScale = reducedMotion ? 0.25 : 1;
    Object.keys(buildPlaced).forEach(function (id) {
      var p = planetById(id); if (!p) return;
      buildAngles[id] = (buildAngles[id] + p.speed * dt * speedScale) % 360;
      var pos = orbitPos(p);
      placeDesign(buildPlaced[id], pos.x, pos.y, p.placed);
      if (id === 'earth') buildEarthPos = pos;
    });
    buildMoonAngle = (buildMoonAngle + 55 * dt * speedScale) % 360;
    if (buildEarthPos) {
      var a = buildMoonAngle * Math.PI / 180, earthP = planetById('earth');
      var mx = buildEarthPos.x + Math.cos(a) * earthP.placed * 0.72;
      var my = buildEarthPos.y + Math.sin(a) * earthP.placed * 0.72;
      var hint = $('moon-ring-hint');
      if (hint) placeDesign(hint, buildEarthPos.x, buildEarthPos.y, earthP.placed * 1.44);
      var mg = $('moon-ghost-el'); if (mg) placeDesign(mg, mx, my, 44);
      var mp = $('placed-moon-el'); if (mp) placeDesign(mp, mx, my, 44);
    }
  }
  function designCoords(clientX, clientY) {
    var r = $('build-stage').getBoundingClientRect();
    return { x: (clientX - r.left) * (ORBIT_BOX / r.width), y: (clientY - r.top) * (ORBIT_BOX / r.height), inside: clientX >= r.left - 30 && clientX <= r.right + 30 && clientY >= r.top - 30 && clientY <= r.bottom + 30 };
  }
  function attemptPlace(id, clientX, clientY) {
    var d = designCoords(clientX, clientY);
    if (!d.inside) return;
    if (id === 'moon') {
      if (!buildPlaced.earth) { buildMoonMistakes++; gentleTry('The Moon goes around Earth! Put Earth on its ring first!'); return; }
      var ep = buildEarthPos || orbitPos(planetById('earth'));
      if (Math.hypot(d.x - ep.x, d.y - ep.y) < 95) placeMoon();
      else { buildMoonMistakes++; gentleTry('The Moon hugs Earth! Drop it right next to Earth!'); }
      return;
    }
    var p = planetById(id); if (!p || buildPlaced[id]) return;
    var dist = Math.hypot(d.x - ORBIT_C, d.y - ORBIT_C);
    /* Forgiving snap, but the ring must be THIS planet's nearest ring:
       inner rings are closer together than the snap tolerance, so a
       straight distance check would accept the wrong ring next door. */
    var nearestId = null, nearestDiff = Infinity;
    buildSet.forEach(function (oid) {
      if (buildPlaced[oid]) return;
      var diff = Math.abs(dist - ORBIT_R[oid]);
      if (diff < nearestDiff) { nearestDiff = diff; nearestId = oid; }
    });
    if (nearestId === id && Math.abs(dist - ORBIT_R[id]) <= 44) { placePlanet(p); return; }
    buildMistakes++;
    gentleTry(p.name + ' is ' + p.orderWord + ' from the Sun! ' + (dist < ORBIT_R[id] ? 'Its ring is farther out!' : 'Its ring is closer to the Sun!'));
  }
  function placePlanet(p) {
    var trayBtn = $('tray-' + p.id); if (trayBtn) trayBtn.remove();
    var gh = $('ghost-' + p.id); if (gh) gh.remove();
    if (buildSelected === p.id) buildSelected = null;
    var el = document.createElement('button');
    el.type = 'button'; el.className = 'placed-planet'; el.setAttribute('aria-label', p.name);
    el.style.border = 'none'; el.style.background = 'transparent'; el.style.padding = '0';
    el.innerHTML = '<img src="' + p.img + '" alt="">';
    el.addEventListener('click', function () { popEl(el); say(p.fact); });
    $('build-placed').appendChild(el);
    buildPlaced[p.id] = el;
    var pos = orbitPos(p); placeDesign(el, pos.x, pos.y, p.placed);
    if (p.id === 'earth') buildEarthPos = pos;
    happyChime(); burstEl(el, 12);
    if (p.id === 'earth' && buildMoonNeeded && !buildMoonPlaced) {
      var hint = document.createElement('div'); hint.className = 'moon-ring-hint'; hint.id = 'moon-ring-hint';
      $('build-placed').appendChild(hint);
      if (guidesOn('planet_order_8')) {
        var mg = document.createElement('div'); mg.className = 'moon-ghost'; mg.id = 'moon-ghost-el'; mg.style.opacity = '.45';
        mg.innerHTML = '<img src="art/moon.png" alt="">'; $('build-placed').appendChild(mg);
      }
      say(p.fact + ' Now find the Moon — it goes around Earth!');
    } else say(p.fact);
    checkBuildDone();
  }
  function placeMoon() {
    var trayBtn = $('tray-moon'); if (trayBtn) trayBtn.remove();
    var mg = $('moon-ghost-el'); if (mg) mg.remove();
    var hint = $('moon-ring-hint'); if (hint) hint.remove();
    var el = document.createElement('div');
    el.className = 'placed-moon'; el.id = 'placed-moon-el';
    el.innerHTML = '<img src="art/moon.png" alt="The Moon">';
    $('build-placed').appendChild(el);
    buildMoonPlaced = true;
    happyChime(); burstEl(el, 12);
    recordSkill('sun_earth_moon', buildMoonMistakes === 0);
    say('The Moon! It travels around Earth, again and again!');
    checkBuildDone();
  }
  function checkBuildDone() {
    if (Object.keys(buildPlaced).length < buildSet.length) return;
    if (buildMoonNeeded && !buildMoonPlaced) return;
    recordSkill('planet_order_8', buildMistakes === 0);
    cheer($('build-stage'));
    say(winLine('You built the solar system! Watch the planets go around the Sun!'));
    $('build-next').hidden = false;
  }
  $('build-stage').addEventListener('click', function (ev) {
    if (!buildSelected) return;
    var id = buildSelected;
    attemptPlace(id, ev.clientX, ev.clientY);
  });
  $('build-next').addEventListener('click', function () { popEl($('build-next')); happyChime(); renderBuild(); say('Build it again! Drag each planet onto its ring!'); });

  /* ================= Mode 2: Spin the Earth (day & night) ================= */
  var spinAngle = 0, spinTarget = 'night', spinDone = false, spinWrongRelease = false;
  var spinHolding = false, spinDragging = false, spinLastX = 0, spinMoved = 0;
  var spinAnimOn = false, spinLastTs = 0, spinDwell = 0, spinIsDay = true;
  function houseAngle() { return 180 + spinAngle; }
  function houseIsDay() {
    var a = ((houseAngle() % 360) + 360) % 360;
    return a > 90 && a < 270;
  }
  function renderSpin() {
    spinDone = false; spinWrongRelease = false; spinDwell = 0; spinMoved = 0;
    spinTarget = Math.random() < 0.5 ? 'night' : 'day';
    spinAngle = spinTarget === 'night' ? 0 : 180;
    $('spin-target').textContent = spinTarget === 'night' ? 'MAKE IT NIGHT! \u{1F319}' : 'MAKE IT DAY! \u2600\uFE0F';
    updateSpinVisual(true);
    say(spinTarget === 'night' ? 'Spin the Earth! Make it NIGHTTIME for the sleepy bear!' : 'Spin the Earth! Make it DAYTIME so we can play!');
    if (!spinAnimOn) { spinAnimOn = true; requestAnimationFrame(spinFrame); }
  }
  function updateSpinVisual(force) {
    $('spin-earth').style.transform = 'rotate(' + spinAngle + 'deg)';
    var a = houseAngle() * Math.PI / 180;
    var marker = $('house-marker');
    marker.style.left = (50 + 36 * Math.cos(a)) + '%';
    marker.style.top = (50 + 36 * Math.sin(a)) + '%';
    var day = houseIsDay();
    marker.classList.toggle('is-night', !day);
    if (force || day !== spinIsDay) {
      spinIsDay = day;
      $('sky-icon').src = day ? 'art/sun.png' : '../assets/moon-smiling.png';
      var label = $('sky-label');
      label.textContent = day ? 'DAYTIME!' : 'NIGHTTIME!';
      label.className = 'toy-pill sky-label ' + (day ? 'toy-pill--sunny' : 'toy-pill--grape');
      if (!force) { if (day) birdChirp(); else note(392, 0, .4); }
    }
  }
  function completeSpin() {
    if (spinDone) return;
    spinDone = true;
    recordSkill('day_night_rotation', !spinWrongRelease);
    recordSkill('sun_earth_moon', !spinWrongRelease);
    cheer($('spin-stage'));
    say(winLine(spinTarget === 'night' ? 'Nighttime! The Sun is shining on the other side of Earth!' : 'Daytime! The Sun is shining on our house!'));
    setTimeout(function () { if (currentView === 'spin') renderSpin(); }, reducedMotion ? 700 : 1900);
  }
  function spinFrame(ts) {
    requestAnimationFrame(spinFrame);
    if (!spinLastTs) spinLastTs = ts;
    var dt = Math.min(0.05, (ts - spinLastTs) / 1000); spinLastTs = ts;
    if (currentView !== 'spin') return;
    if (spinHolding && !spinDone) { var step = 55 * dt * (reducedMotion ? 0.4 : 1); spinAngle = (spinAngle + step) % 360; spinMoved += step; updateSpinVisual(false); }
    if (spinDone) return;
    var inTarget = (spinTarget === 'day') === spinIsDay;
    if (inTarget && spinMoved > 35) {
      spinDwell += dt;
      if (spinDwell >= 0.7) completeSpin();
    } else spinDwell = 0;
  }
  function spinReleaseCheck() {
    if (spinDone || spinMoved <= 35) return;
    var inTarget = (spinTarget === 'day') === spinIsDay;
    if (inTarget) completeSpin();
    else { spinWrongRelease = true; gentleTry(spinTarget === 'night' ? 'Not night yet! Keep spinning until the house is in the dark!' : 'Not day yet! Keep spinning until the house is in the sunshine!'); }
  }
  $('spin-stage').addEventListener('pointerdown', function (ev) {
    ensureAudio(); ev.preventDefault();
    spinDragging = true; spinLastX = ev.clientX;
    try { $('spin-stage').setPointerCapture(ev.pointerId); } catch (e) {}
  });
  $('spin-stage').addEventListener('pointermove', function (ev) {
    if (!spinDragging || spinDone) return;
    var dx = ev.clientX - spinLastX; spinLastX = ev.clientX;
    spinAngle = (spinAngle + dx * 0.45) % 360; spinMoved += Math.abs(dx * 0.45);
    updateSpinVisual(false);
  });
  ['pointerup', 'pointercancel'].forEach(function (n) {
    $('spin-stage').addEventListener(n, function () { if (spinDragging) { spinDragging = false; spinReleaseCheck(); } });
  });
  $('spin-hold').addEventListener('pointerdown', function (ev) { ensureAudio(); ev.preventDefault(); spinHolding = true; popEl($('spin-hold')); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) {
    $('spin-hold').addEventListener(n, function () { if (spinHolding) { spinHolding = false; spinReleaseCheck(); } });
  });

  /* ================= Mode 3: Planet Detective ================= */
  var detTarget = null, detMistakes = 0, detDone = false;
  function startDetectiveRound() {
    detDone = false; detMistakes = 0;
    $('det-next').hidden = true;
    var skill = progress.skills.planet_traits;
    var count = (skill && skill.missStreak >= 2) ? 2 : (levelOf('planet_traits') <= 1 ? 3 : 4);
    detTarget = PLANETS[Math.floor(Math.random() * PLANETS.length)];
    var others = sample(PLANETS, count - 1, [detTarget]);
    var choices = shuffle([detTarget].concat(others));
    $('det-clue').textContent = detTarget.clue;
    var wrap = $('det-choices'); wrap.innerHTML = '';
    choices.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'det-planet';
      b.setAttribute('aria-label', p.name);
      b.innerHTML = '<img src="' + p.img + '" alt=""><span class="toy-pill det-name" style="background:var(--starlight);color:var(--space)">' + p.name.toUpperCase() + '</span>';
      b.addEventListener('click', function () {
        if (detDone) return;
        ensureAudio(); popEl(b);
        if (p.id === detTarget.id) {
          detDone = true;
          b.classList.add('is-right');
          recordSkill('planet_traits', detMistakes === 0);
          cheer(b);
          say(winLine('Yes! ' + detTarget.fact));
          $('det-next').hidden = false;
        } else {
          detMistakes++;
          b.classList.remove('is-wrong'); void b.offsetWidth; b.classList.add('is-wrong');
          gentleTry('Nope, I\u2019m ' + p.name + '! Look for ' + detTarget.trait + '!');
        }
      });
      wrap.appendChild(b);
    });
    say('Who am I? ' + detTarget.clue);
  }
  $('det-next').addEventListener('click', function () { popEl($('det-next')); happyChime(); startDetectiveRound(); });

  /* ================= Mode 4: Sort & Size Lineup ================= */
  var sortMode = 'sort', sortQueue = [], sortCurrent = null, sortMistakes = 0, sortTotal = 0, sortDoneCount = 0, sortSuppressClickUntil = 0;
  function setSortTabs(size) {
    sortMode = size ? 'size' : 'sort';
    $('tab-sort').classList.toggle('is-active', !size);
    $('tab-size').classList.toggle('is-active', !!size);
    $('sort-panel').hidden = !!size;
    $('size-panel').hidden = !size;
  }
  $('tab-sort').addEventListener('click', function () { popEl($('tab-sort')); happyChime(); setSortTabs(false); startSortRound(); });
  $('tab-size').addEventListener('click', function () { popEl($('tab-size')); happyChime(); setSortTabs(true); startSizeRound(); });
  function startSortRound() {
    setSortTabs(false);
    sortQueue = shuffle(PLANETS.slice()).slice(0, 6);
    sortTotal = sortQueue.length; sortDoneCount = 0; sortMistakes = 0;
    $('bin-rocky-items').innerHTML = ''; $('bin-giant-items').innerHTML = '';
    $('sort-next').hidden = true;
    nextSortItem();
  }
  function nextSortItem() {
    var host = $('sort-current'); host.innerHTML = '';
    $('sort-progress').textContent = sortDoneCount + ' of ' + sortTotal + ' sorted';
    if (!sortQueue.length) {
      sortCurrent = null;
      recordSkill('rocky_vs_giant', sortMistakes === 0);
      cheer($('sort-current'));
      say(winLine('All sorted! Small rocky planets near the Sun, giant gas and ice planets far away!'));
      $('sort-next').hidden = false;
      return;
    }
    sortCurrent = sortQueue.shift();
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'big-planet'; b.setAttribute('aria-label', sortCurrent.name);
    b.innerHTML = '<img src="' + sortCurrent.img + '" alt="">';
    b.addEventListener('click', function () { if (Date.now() < sortSuppressClickUntil) return; popEl(b); say(sortCurrent.name + '! ' + sortCurrent.fact); });
    b.addEventListener('pointerdown', function (ev) {
      var sx = ev.clientX, sy = ev.clientY, ghost = null;
      function overBin(x, y) {
        var hit = null;
        [['bin-rocky', 'rocky'], ['bin-giant', 'giant']].forEach(function (pair) {
          var r = $(pair[0]).getBoundingClientRect();
          if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) hit = pair[1];
          $(pair[0]).classList.toggle('is-over', hit === pair[1]);
        });
        return hit;
      }
      function move(e2) {
        if (!ghost && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) > 12) { ghost = makeDragGhost(sortCurrent.img, 100); b.style.opacity = '.35'; }
        if (ghost) { moveGhost(ghost, e2.clientX, e2.clientY); overBin(e2.clientX, e2.clientY); }
      }
      function up(e2) {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        b.style.opacity = '';
        ['bin-rocky', 'bin-giant'].forEach(function (id) { $(id).classList.remove('is-over'); });
        if (!ghost) return;
        ghost.remove(); sortSuppressClickUntil = Date.now() + 250;
        var hit = overBinSilent(e2.clientX, e2.clientY);
        if (hit) answerSort(hit);
      }
      function overBinSilent(x, y) {
        var ids = [['bin-rocky', 'rocky'], ['bin-giant', 'giant']];
        for (var i = 0; i < ids.length; i++) { var r = $(ids[i][0]).getBoundingClientRect(); if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return ids[i][1]; }
        return null;
      }
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    });
    host.appendChild(b);
    say(sortCurrent.name + '! Rocky or giant? Drag it home, or tap its home!');
  }
  function answerSort(kind) {
    if (!sortCurrent) return;
    var p = sortCurrent;
    if (p.kind === kind) {
      sortDoneCount++;
      var img = document.createElement('img'); img.src = p.img; img.alt = p.name;
      $(kind === 'rocky' ? 'bin-rocky-items' : 'bin-giant-items').appendChild(img);
      happyChime(); burstEl(kind === 'rocky' ? $('bin-rocky') : $('bin-giant'), 10);
      sortCurrent = null;
      say(p.kind === 'rocky' ? p.name + ' is small and rocky!' : p.name + ' is a giant ball of gas and ice!');
      setTimeout(function () { if (currentView === 'sort' && sortMode === 'sort') nextSortItem(); }, reducedMotion ? 250 : 700);
    } else {
      sortMistakes++;
      var host = $('sort-current');
      host.classList.remove('is-wrong'); 
      var btn = host.querySelector('.big-planet'); if (btn) { btn.classList.remove('is-popped'); void btn.offsetWidth; btn.classList.add('is-popped'); }
      gentleTry(p.kind === 'rocky' ? p.name + ' is small and rocky, made of rock like Earth!' : p.name + ' is a giant ball of gas and ice, far from the Sun!');
    }
  }
  $('bin-rocky').addEventListener('click', function () { popEl($('bin-rocky')); answerSort('rocky'); });
  $('bin-giant').addEventListener('click', function () { popEl($('bin-giant')); answerSort('giant'); });
  $('sort-next').addEventListener('click', function () { popEl($('sort-next')); happyChime(); startSortRound(); });

  var sizePicks = [], sizeTargetOrder = [], sizeMode = 'tap', sizeMistakes = 0, sizeDoneFlag = false, sizeTapTarget = null;
  function startSizeRound() {
    setSortTabs(true);
    sizeDoneFlag = false; sizeMistakes = 0; sizePicks = [];
    $('size-next').hidden = true;
    $('size-line').innerHTML = '';
    /* One from each size tier so biggest/smallest is always obvious,
       whatever the artwork framing: small rocky, Earth-sized, giant. */
    var trio = [sample([planetById('mercury'), planetById('mars')], 1)[0],
      sample([planetById('venus'), planetById('earth')], 1)[0],
      sample([planetById('jupiter'), planetById('saturn')], 1)[0]];
    var sorted = trio.slice().sort(function (a, b) { return a.sizeD - b.sizeD; });
    var lineUp = levelOf('planet_traits') >= 2 && Math.random() < 0.6;
    sizeMode = lineUp ? 'order' : 'tap';
    sizeTargetOrder = sorted;
    if (sizeMode === 'tap') {
      var biggest = Math.random() < 0.5;
      sizeTapTarget = biggest ? sorted[2] : sorted[0];
      $('size-banner').textContent = biggest ? 'TAP THE BIGGEST!' : 'TAP THE SMALLEST!';
      say(biggest ? 'Tap the BIGGEST planet!' : 'Tap the SMALLEST planet!');
    } else {
      $('size-banner').textContent = 'SMALLEST FIRST — LINE THEM UP!';
      say('Line them up! Tap the smallest planet first!');
    }
    var stage = $('size-stage'); stage.innerHTML = '';
    shuffle(trio).forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'size-planet'; b.setAttribute('aria-label', p.name);
      b.style.width = p.sizeD + 'px'; b.style.height = p.sizeD + 'px';
      b.innerHTML = '<img src="' + p.img + '" alt="">';
      b.addEventListener('click', function () { sizePick(p, b); });
      stage.appendChild(b);
    });
  }
  function sizePick(p, btn) {
    if (sizeDoneFlag) return;
    ensureAudio(); popEl(btn);
    var want = sizeMode === 'tap' ? sizeTapTarget : sizeTargetOrder[sizePicks.length];
    if (p.id === want.id) {
      happyChime(); burstEl(btn, 10);
      sizePicks.push(p);
      if (sizeMode === 'order') {
        btn.classList.add('is-in-line');
        var img = document.createElement('img'); img.src = p.img; img.alt = p.name;
        img.style.width = p.sizeD + 'px'; img.style.height = p.sizeD + 'px';
        $('size-line').appendChild(img);
        say(p.name + '! ' + (sizePicks.length === 1 ? 'Smallest first!' : sizePicks.length === 2 ? 'Now the biggest one!' : ''));
      }
      if (sizeMode === 'tap' || sizePicks.length === 3) {
        sizeDoneFlag = true;
        recordSkill('planet_traits', sizeMistakes === 0);
        cheer($('size-stage'));
        say(winLine(sizeMode === 'tap'
          ? 'Yes! ' + p.name + '! ' + p.fact
          : 'You lined them up! ' + sizeTargetOrder[0].name + ', ' + sizeTargetOrder[1].name + ', then big ' + sizeTargetOrder[2].name + '!'));
        $('size-next').hidden = false;
      }
    } else {
      sizeMistakes++;
      btn.classList.remove('is-popped');
      var hint = sizeMode === 'tap'
        ? (sizeTapTarget.sizeD > p.sizeD ? p.name + ' is smaller! Look for an even bigger planet!' : p.name + ' is bigger! Look for the teeny tiny one!')
        : (want.sizeD < p.sizeD ? 'Smaller first! ' + p.name + ' is too big to go first!' : p.name + ' comes later in the line!');
      gentleTry(hint);
    }
  }
  $('size-next').addEventListener('click', function () { popEl($('size-next')); happyChime(); startSizeRound(); });

  /* ================= Mode 5: Moon Watcher & Space Spotter ================= */
  var watchMode = 'moon';
  var MOON_PHASES = [
    { id: 'full', name: 'FULL MOON', sayName: 'a round full Moon', lit: 1 },
    { id: 'half', name: 'HALF MOON', sayName: 'a half Moon', lit: 0.5 },
    { id: 'crescent', name: 'BANANA MOON', sayName: 'a crescent banana Moon', lit: 0.22 }
  ];
  function moonSVG(lit, size) {
    /* Diagram of the lit part of the Moon (educational shape, like the
       Shapes renderer): cream disc + shadow ellipse for the phase. */
    var r = 46, cx = 50, cy = 50;
    var shadow = '';
    if (lit < 0.99) {
      var rx = Math.max(2, r * (1 - 2 * lit));
      shadow = '<path d="M ' + cx + ' ' + (cy - r) + ' A ' + r + ' ' + r + ' 0 0 0 ' + cx + ' ' + (cy + r) +
        ' A ' + rx.toFixed(1) + ' ' + r + ' 0 0 1 ' + cx + ' ' + (cy - r) + ' Z" fill="#2A3260"/>';
    }
    return '<svg viewBox="0 0 100 100" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#FFF6E5" stroke="#141B3D" stroke-width="3"/>' +
      '<circle cx="36" cy="38" r="6" fill="#E8DFC8"/><circle cx="64" cy="62" r="8" fill="#E8DFC8"/><circle cx="58" cy="30" r="4" fill="#E8DFC8"/>' +
      shadow + '</svg>';
  }
  function setWatchTabs(spotter) {
    watchMode = spotter ? 'spotter' : 'moon';
    $('tab-moon').classList.toggle('is-active', !spotter);
    $('tab-spotter').classList.toggle('is-active', !!spotter);
    $('moon-panel').hidden = !!spotter;
    $('spot-panel').hidden = !spotter;
  }
  $('tab-moon').addEventListener('click', function () { popEl($('tab-moon')); happyChime(); setWatchTabs(false); startMoonRound(); });
  $('tab-spotter').addEventListener('click', function () { popEl($('tab-spotter')); happyChime(); setWatchTabs(true); startSpotterRound(); });
  var moonTarget = null, moonMistakes = 0, moonDoneFlag = false;
  function startMoonRound() {
    setWatchTabs(false);
    moonDoneFlag = false; moonMistakes = 0;
    $('moon-next').hidden = true;
    moonTarget = MOON_PHASES[Math.floor(Math.random() * MOON_PHASES.length)];
    $('moon-big').innerHTML = moonSVG(moonTarget.lit, 300);
    var wrap = $('moon-choices'); wrap.innerHTML = '';
    shuffle(MOON_PHASES.slice()).forEach(function (ph) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'moon-card'; b.setAttribute('aria-label', ph.name);
      b.innerHTML = moonSVG(ph.lit, 76) + '<span class="moon-card-name">' + ph.name + '</span>';
      b.addEventListener('click', function () {
        if (moonDoneFlag) return;
        ensureAudio(); popEl(b);
        if (ph.id === moonTarget.id) {
          moonDoneFlag = true;
          b.classList.add('is-right');
          recordSkill('sun_earth_moon', moonMistakes === 0);
          cheer(b);
          say(winLine('Yes! Tonight the Moon is ' + moonTarget.sayName + '! It looks different on different nights!'));
          $('moon-next').hidden = false;
        } else {
          moonMistakes++;
          gentleTry('That card is ' + ph.sayName + '. Look at the Moon in the sky again!');
        }
      });
      wrap.appendChild(b);
    });
    say('What shape is the Moon tonight? Tap the matching card!');
  }
  $('moon-next').addEventListener('click', function () { popEl($('moon-next')); happyChime(); startMoonRound(); });

  var SPOT_KINDS = [
    { id: 'comet', name: 'Comet', img: 'art/comet.png', prompt: 'TAP THE COMET!', clue: 'Find the comet! An icy snowball with a glowing tail!', fact: 'Comet! A snowball of ice whooshing past with a glowing tail!', w: 150 },
    { id: 'asteroid', name: 'Asteroid', img: 'art/asteroid.png', prompt: 'TAP THE SPACE ROCK!', clue: 'Find the asteroid! A bumpy space rock!', fact: 'Asteroid! A bumpy lump of space rock!', w: 104 },
    { id: 'star', name: 'Star', img: 'art/sun.png', prompt: 'TAP THE STAR!', clue: 'Find the star! A far away sun, twinkling!', fact: 'Star! A sun so far away it looks like a tiny twinkle!', w: 96 },
    { id: 'planet-earth', name: 'Earth', img: 'art/earth.png', prompt: 'TAP EARTH!', clue: 'Find Earth! The blue planet with green land!', fact: 'Earth! Our home planet!', w: 100 }
  ];
  var spotObjs = [], spotTarget = null, spotMistakes = 0, spotDoneFlag = false, spotAnimOn = false, spotLastTs = 0;
  function startSpotterRound() {
    setWatchTabs(true);
    spotDoneFlag = false; spotMistakes = 0;
    $('spot-next').hidden = true;
    spotTarget = SPOT_KINDS[Math.floor(Math.random() * 3)];
    $('spot-banner').textContent = spotTarget.prompt;
    var field = $('spot-field'); field.innerHTML = ''; spotObjs = [];
    var level = levelOf('space_objects');
    var lanes = [18, 38, 58, 78];
    SPOT_KINDS.forEach(function (kind, i) {
      var repeats = kind.id === spotTarget.id ? 1 : (level >= 3 && i % 2 === 0 ? 2 : 1);
      for (var k = 0; k < repeats; k++) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'spot-obj'; b.setAttribute('aria-label', kind.name);
        b.style.width = kind.w + 'px';
        b.innerHTML = '<img src="' + kind.img + '" alt="">';
        b.addEventListener('click', function () { spotTap(kind, b); });
        field.appendChild(b);
        spotObjs.push({
          el: b, kind: kind,
          x: 8 + Math.random() * 84, y: lanes[(spotObjs.length) % lanes.length] + (Math.random() * 8 - 4),
          vx: (2.2 + Math.random() * 2.2) * (Math.random() < 0.5 ? -1 : 1) * (level >= 3 ? 1.5 : level === 2 ? 1.2 : 1) * (reducedMotion ? 0.3 : 1)
        });
      }
    });
    say(spotTarget.clue);
    positionSpot();
    if (!spotAnimOn) { spotAnimOn = true; requestAnimationFrame(spotFrame); }
  }
  function positionSpot() {
    spotObjs.forEach(function (o) { o.el.style.left = o.x + '%'; o.el.style.top = o.y + '%'; });
  }
  function spotFrame(ts) {
    requestAnimationFrame(spotFrame);
    if (!spotLastTs) spotLastTs = ts;
    var dt = Math.min(0.05, (ts - spotLastTs) / 1000); spotLastTs = ts;
    if (currentView !== 'watch' || watchMode !== 'spotter') return;
    spotObjs.forEach(function (o) {
      o.x += o.vx * dt;
      if (o.x < -6) { o.x = 106; }
      if (o.x > 106) { o.x = -6; }
    });
    positionSpot();
  }
  function spotTap(kind, btn) {
    if (spotDoneFlag) return;
    ensureAudio(); popEl(btn);
    if (kind.id === spotTarget.id) {
      spotDoneFlag = true;
      recordSkill('space_objects', spotMistakes === 0);
      cheer(btn);
      say(winLine('Yes! ' + spotTarget.fact));
      $('spot-next').hidden = false;
    } else {
      spotMistakes++;
      btn.classList.remove('is-wrong'); void btn.offsetWidth; btn.classList.add('is-wrong');
      gentleTry('That is a ' + kind.name.toLowerCase() + '! ' + spotTarget.clue);
    }
  }
  $('spot-next').addEventListener('click', function () { popEl($('spot-next')); happyChime(); startSpotterRound(); });

  /* ================= My Space Station (sandbox) ================= */
  var stationSelected = null, stationSuppressClickUntil = 0;
  function stationStock(id) {
    var placedN = progress.station.placed.filter(function (p) { return p.kind === id; }).length;
    return stationCount(id) - placedN;
  }
  function renderStation() {
    var tray = $('station-items'); tray.innerHTML = '';
    STATION_ITEMS.forEach(function (item) {
      var stock = stationStock(item.id);
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'station-item' + (stationCount(item.id) === 0 ? ' is-locked' : '');
      b.id = 'station-item-' + item.id;
      b.setAttribute('aria-label', item.name + (stationCount(item.id) === 0 ? ', locked. Finish a space game to win one!' : ', ' + stock + ' left to place'));
      b.innerHTML = '<img src="' + item.img + '" alt=""><span class="item-count">' + (stationCount(item.id) === 0 ? '\u{1F512}' : '×' + stock) + '</span>';
      b.classList.toggle('is-selected', stationSelected === item.id);
      b.addEventListener('click', function () {
        if (Date.now() < stationSuppressClickUntil) return;
        popEl(b); ensureAudio();
        if (stationCount(item.id) === 0) { gentleTry('That treasure is locked! Finish a space game to win one!'); return; }
        stationSelected = stationSelected === item.id ? null : item.id;
        renderStationItemsOnly();
        happyChime(); say(item.name + '! Now tap your sky to put it there!');
      });
      b.addEventListener('pointerdown', function (ev) {
        if (stationStock(item.id) <= 0) return;
        var sx = ev.clientX, sy = ev.clientY, ghost = null;
        function move(e2) {
          if (!ghost && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) > 12) { ghost = makeDragGhost(item.img, item.w); b.style.opacity = '.35'; }
          if (ghost) moveGhost(ghost, e2.clientX, e2.clientY);
        }
        function up(e2) {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
          b.style.opacity = '';
          if (!ghost) return;
          ghost.remove(); stationSuppressClickUntil = Date.now() + 250;
          var r = $('station-scene').getBoundingClientRect();
          if (e2.clientX >= r.left && e2.clientX <= r.right && e2.clientY >= r.top && e2.clientY <= r.bottom) {
            placeStationItem(item.id, (e2.clientX - r.left) / r.width * 100, (e2.clientY - r.top) / r.height * 100);
          }
        }
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
      });
      tray.appendChild(b);
    });
    renderStationScene();
  }
  function renderStationItemsOnly() {
    document.querySelectorAll('.station-item').forEach(function (el) {
      el.classList.toggle('is-selected', el.id === 'station-item-' + stationSelected);
    });
  }
  function renderStationScene() {
    var scene = $('station-scene'); scene.innerHTML = '';
    progress.station.placed.forEach(function (p, idx) {
      var item = STATION_ITEMS.filter(function (it) { return it.id === p.kind; })[0];
      if (!item) return;
      var el = document.createElement('div');
      el.className = 'station-placed'; el.style.width = item.w + 'px';
      el.style.left = p.x + '%'; el.style.top = p.y + '%';
      el.setAttribute('role', 'img'); el.setAttribute('aria-label', item.name);
      el.innerHTML = '<img src="' + item.img + '" alt="">';
      el.addEventListener('pointerdown', function (ev) {
        ev.preventDefault(); ev.stopPropagation(); ensureAudio();
        var moved = 0;
        function move(e2) {
          moved++;
          var r = scene.getBoundingClientRect();
          p.x = Math.min(96, Math.max(4, (e2.clientX - r.left) / r.width * 100));
          p.y = Math.min(94, Math.max(6, (e2.clientY - r.top) / r.height * 100));
          el.style.left = p.x + '%'; el.style.top = p.y + '%';
        }
        function up() {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
          if (moved <= 1) {
            progress.station.placed.splice(idx, 1); save(); happyChime(); say('Back in the treasure box!');
            renderStation();
          } else save();
        }
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
      });
      scene.appendChild(el);
    });
  }
  function placeStationItem(kind, xPct, yPct) {
    if (stationStock(kind) <= 0) { gentleTry('No more of those! Win more treasures in the games!'); return; }
    progress.station.placed.push({ kind: kind, x: Math.min(96, Math.max(4, xPct)), y: Math.min(94, Math.max(6, yPct)) });
    save(); happyChime();
    stationSelected = null;
    renderStation();
    var scene = $('station-scene');
    if (scene.lastChild) burstEl(scene.lastChild, 10);
  }
  $('station-scene').addEventListener('click', function (ev) {
    if (!stationSelected) return;
    if (ev.target !== $('station-scene')) return;
    var r = $('station-scene').getBoundingClientRect();
    placeStationItem(stationSelected, (ev.clientX - r.left) / r.width * 100, (ev.clientY - r.top) / r.height * 100);
  });
  $('station-clear').addEventListener('click', function () {
    popEl($('station-clear')); happyChime();
    progress.station.placed = []; save(); renderStation();
    say('All clear! A fresh sky to build in!');
  });

  /* ================= Grown-ups ================= */
  function renderGrownups() {
    var rows = '<div class="gu-row gu-head"><span>SKILL</span><span>PLAYS</span><span>LEVEL</span><span>LAST 5</span><span>STATUS</span></div>';
    Object.keys(SKILLS).forEach(function (k) {
      var s = progress.skills[k] || blankSkill();
      var last5 = s.history.slice(-5);
      var acc = last5.length ? Math.round(last5.filter(Boolean).length / last5.length * 100) : 0;
      var status = s.attempts === 0 ? '<span class="gu-new">NEW</span>'
        : (last5.length >= 3 && acc >= 80 ? '<span class="gu-ready">READY</span>' : '<span class="gu-growing">GROWING</span>');
      rows += '<div class="gu-row"><span>' + SKILLS[k] + '</span><span>' + s.attempts + '</span><span>' + s.level + ' / 3</span><span>' + (last5.length ? acc + '%' : '—') + '</span><span>' + status + '</span></div>';
    });
    var treasures = STATION_ITEMS.reduce(function (n, it) { return n + stationCount(it.id); }, 0);
    rows += '<div class="gu-row"><span>Station treasures won</span><span>' + treasures + '</span><span></span><span></span><span></span></div>';
    $('grownups-rows').innerHTML = rows;
  }
  var resetArmedAt = 0;
  $('grownups-reset').addEventListener('click', function () {
    popEl($('grownups-reset'));
    if (Date.now() - resetArmedAt < 3500) {
      progress = { v: 1, skills: {}, muted: muted, station: { unlocked: {}, placed: [], nextItem: 0 } };
      Object.keys(SKILLS).forEach(function (k) { progress.skills[k] = blankSkill(); });
      resetArmedAt = 0; $('grownups-reset').textContent = 'START AGAIN'; save();
      renderGrownups(); say('All fresh! Let\u2019s explore space again!');
    } else {
      resetArmedAt = Date.now(); $('grownups-reset').textContent = 'TAP AGAIN TO ERASE ALL';
      setTimeout(function () { $('grownups-reset').textContent = 'START AGAIN'; }, 3500);
    }
  });

  /* ================= Init + deep link ================= */
  renderSoundBtn();
  try {
    var params = new URLSearchParams(window.location.search || '');
    var startView = params.get('view');
    var startTab = params.get('tab');
    if (startView === 'sort' && startTab === 'size') sortMode = 'size';
    if (startView === 'watch' && startTab === 'spotter') watchMode = 'spotter';
    if (startView && VIEWS.indexOf(startView) >= 0 && startView !== 'hub') showView(startView);
  } catch (e) {}
})();
