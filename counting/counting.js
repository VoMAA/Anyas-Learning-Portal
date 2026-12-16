/* Bofur's Counting — 5 modes + Count Up. Plain JS, offline. Space skin of the Kindergarten Readiness brief. */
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

  /* ================= Sound: chimes, recorded number clips, Bofur voice ================= */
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
  function playNumber(n) { /* silent for now; counted numbers show as tags on the items */ }
  document.querySelectorAll('[data-bofur-repeat]').forEach(function (b) {
    b.addEventListener('click', function () { popEl(b); burstEl(b, 8); happyChime(); if (lastSpoken) say(lastSpoken); });
  });
  $('hub-bofur').addEventListener('click', function () { popEl($('hub-bofur')); burstEl($('hub-bofur'), 10); happyChime(); say('Hello! I am Bofur. Let\u2019s count in space!'); });

  /* ================= Progress, adaptive engine, dashboard hook ================= */
  var SKILLS = {
    correspondence_10: 'Counting objects (1-to-1)',
    cardinality_give_n: 'Give me N (cardinality)',
    subitizing_5: 'Quick-peek subitizing 1\u20135',
    bonds_5: 'Number bonds to 5',
    bonds_10: 'Number bonds to 10',
    counting_on_back: 'Counting on & backward',
    compare_sets: 'More, fewer, same',
    teens_11_20: 'Teen numbers 11\u201320'
  };
  var KEY = 'bofur-counting-v1';
  var progress = { v: 1, skills: {} };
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
    if (raw) { var d = JSON.parse(raw); if (d && typeof d === 'object' && d.skills && typeof d.skills === 'object' && !Array.isArray(d.skills)) { Object.keys(SKILLS).forEach(function (k) { if (d.skills[k]) progress.skills[k] = cleanSkill(d.skills[k]); }); }  }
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
    try { window.dispatchEvent(new CustomEvent('bofur-counting-skill', { detail: payload })); } catch (e) {}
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
  function maxFor(id) { var l = levelOf(id); return l >= 3 ? 20 : (l === 2 ? 10 : 5); }
  function cheer(fromEl) {
    celebrateChime(); if (fromEl) burstEl(fromEl, 16);
  }

  var api = {
    onSkillUpdate: null,
    subscribe: function (fn) { if (typeof fn === 'function') subscribers.push(fn); return function () { subscribers = subscribers.filter(function (f) { return f !== fn; }); }; },
    getProgress: function () { return JSON.parse(JSON.stringify(progress)); },
    getSkill: function (id) { return progress.skills[id] ? JSON.parse(JSON.stringify(progress.skills[id])) : null; },
    skills: SKILLS,
    recordSkill: recordSkill,
    showView: null
  };
  window.BofurCounting = api;

  /* Count elements aloud one by one, highlighting each. */
  function countAloud(els, startAt, done) {
    var i = 0;
    function step() {
      if (i > 0 && els[i - 1]) els[i - 1].classList.remove('is-counting');
      if (i >= els.length) { if (done) done(); return; }
      var el = els[i]; el.classList.add('is-counting'); popEl(el);
      playNumber((startAt || 1) + i);
      i += 1;
      setTimeout(step, reducedMotion ? 260 : 620);
    }
    step();
  }

  /* ================= Navigation ================= */
  var VIEWS = ['hub', 'count', 'peek', 'bonds', 'hop', 'silly', 'up', 'grownups'];
  var GREET = {
    count: 'Let\u2019s count! Tap each one, one at a time!',
    peek: 'Quick look! How many dots can you see?',
    bonds: 'Make five with me! Shake and spill!',
    hop: 'Number hop! Drag Bofur, or tap a stone!',
    silly: 'Watch Bofur count! Catch him if he gets it wrong!',
    up: 'Count up! Tap +1, +10 or +100 and watch the numbers grow!',
    grownups: 'Counting readiness, skill by skill.'
  };
  function showView(name) {
    VIEWS.forEach(function (v) { $('view-' + v).hidden = v !== name; });
    $('hub-back-btn').hidden = name === 'hub';
    document.querySelector('.back-btn').style.visibility = name === 'hub' ? 'visible' : 'hidden';
    window.scrollTo(0, 0);
    if (GREET[name] && name !== 'hub') say(GREET[name]);
    if (name === 'count') startCountRound();
    if (name === 'peek') startPeekRound();
    if (name === 'bonds') startSpillRound();
    if (name === 'hop') startHopRound();
    if (name === 'silly') startSillyRound();
    if (name === 'up') startUpRound('free');
    if (name === 'grownups') renderGrownups();
  }
  api.showView = showView;
  document.querySelectorAll('[data-go]').forEach(function (b) {
    b.addEventListener('click', function () { popEl(b); burstEl(b, 12); happyChime(); setTimeout(function () { showView(b.getAttribute('data-go')); }, reducedMotion ? 60 : 160); });
  });
  $('hub-back-btn').addEventListener('click', function () { popEl($('hub-back-btn')); happyChime(); showView('hub'); setSpeech('Hello! Let\u2019s count in space!'); });
  $('grownups-btn').addEventListener('click', function () { popEl($('grownups-btn')); happyChime(); showView('grownups'); });

  /* ================= Countable objects ================= */
  /* Planets are not countable: the counting planet has a baked-in 3 on it. */
  var TYPES = [
    { id: 'moons', img: '../assets/moon-smiling.png', name: 'moons' },
    { id: 'rockets', img: '../assets/rocket-coral.png', name: 'rockets' }
  ];
  function itemEl(type, cls) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = cls || 'count-item';
    b.setAttribute('aria-label', type.name.slice(0, -1));
    var img = document.createElement('img'); img.src = type.img; img.alt = '';
    var tag = document.createElement('span'); tag.className = 'tag'; tag.setAttribute('aria-hidden', 'true');
    b.appendChild(img); b.appendChild(tag);
    return b;
  }
  function numCard(n, withDots, onPick) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'num-card'; b.setAttribute('aria-label', 'Number ' + n);
    var num = document.createElement('span'); num.className = 'num'; num.textContent = n;
    b.appendChild(num);
    if (withDots && n <= 20) {
      var dots = document.createElement('span'); dots.className = 'dots'; dots.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < n; i++) { var d = document.createElement('i'); dots.appendChild(d); }
      b.appendChild(dots);
    }
    b.addEventListener('click', function () { popEl(b); onPick(b, n); });
    return b;
  }
  function choicesFor(answer, maxN, withDots, onPick, host) {
    host.innerHTML = '';
    var opts = [answer];
    [answer - 1, answer + 1, answer + 2, answer - 2, answer + 3].forEach(function (c) { if (c >= 1 && c <= Math.max(maxN, answer) + 2 && opts.indexOf(c) < 0 && opts.length < 3) opts.push(c); });
    while (opts.length < 3) { var c = rand(1, Math.max(5, answer + 2)); if (opts.indexOf(c) < 0) opts.push(c); }
    shuffle(opts).forEach(function (n) { host.appendChild(numCard(n, withDots, onPick)); });
  }
  function success(fromEl, msg, nextFn) {
    happyChime(); burstEl(fromEl || document.body, 16);
    say(msg);
    setTimeout(nextFn, reducedMotion ? 500 : 1400);
  }

  /* ================= MODE 1A: Tap & Count ================= */
  var countState = null;
  function startCountRound() {
    if (!$('count-panel-count').hidden) { /* already on count tab */ }
    var skill = 'correspondence_10';
    var max = maxFor(skill);
    var n = levelOf(skill) >= 3 ? rand(11, 20) : rand(Math.min(3, max), max);
    if (n > 10) skill = 'teens_11_20';
    var type = pick(TYPES);
    var field = $('count-field'); field.innerHTML = '';
    var choices = $('count-choices'); choices.innerHTML = '';
    countState = { n: n, type: type, tagged: 0, recorded: false, skill: skill, els: [] };
    var lined = n > 10;
    if (lined) {
      var wrap = document.createElement('div'); wrap.className = 'line-wrap'; field.appendChild(wrap);
      for (var i = 0; i < n; i++) { var el = itemEl(type, 'count-item in-line'); el.style.position = 'relative'; wrap.appendChild(el); countState.els.push(el); bindTag(el); }
    } else {
      var cols = n <= 5 ? 3 : 4, rows = Math.ceil(n / cols), cells = [];
      for (var c = 0; c < cols * rows; c++) cells.push(c);
      shuffle(cells);
      for (var k = 0; k < n; k++) {
        var cell = cells[k], col = cell % cols, row = Math.floor(cell / cols);
        var el2 = itemEl(type);
        el2.style.left = (((col + 0.5) / cols) * 100 + rand(0, 2)) + '%';
        el2.style.top = (((row + 0.5) / rows) * 100 + rand(0, 2)) + '%';
        el2.style.marginLeft = '-61px'; el2.style.marginTop = '-61px';
        field.appendChild(el2); countState.els.push(el2); bindTag(el2);
      }
    }
    say('Tap each ' + type.name.slice(0, -1) + ' and count with me!');
    function bindTag(el) {
      el.addEventListener('click', function () {
        if (el.classList.contains('is-tagged') || !countState) return;
        el.classList.add('is-tagged');
        countState.tagged += 1;
        el.querySelector('.tag').textContent = countState.tagged;
        playNumber(countState.tagged); popEl(el);
        if (countState.tagged === countState.n) {
          setTimeout(function () {
            say('How many altogether?');
            choicesFor(countState.n, maxFor('correspondence_10'), guidesOn('correspondence_10'), onCountPick, choices);
          }, 500);
        }
      });
    }
    function onCountPick(btn, picked) {
      if (!countState || countState.done) return;
      if (picked === countState.n) {
        countState.done = true; btn.classList.add('is-correct');
        if (!countState.recorded) { recordSkill(countState.skill, true); countState.recorded = true; }
        cheer(btn);
        success(btn, 'Yes! ' + countState.n + '! The last number tells how many!', startCountRound);
      } else {
        btn.classList.add('is-wobble');
        if (!countState.recorded) { recordSkill(countState.skill, false); countState.recorded = true; }
        say('Let\u2019s count together!');
        countAloud(countState.els, 1, function () { say('There are ' + countState.n + '. Tap ' + countState.n + '!'); highlightChoice(choices, countState.n); });
      }
    }
  }
  function highlightChoice(host, n) {
    host.querySelectorAll('.num-card').forEach(function (c) { if (c.getAttribute('aria-label') === 'Number ' + n) { c.style.outline = '5px solid var(--sunny)'; } });
  }

  /* ================= MODE 1B: Give-N ================= */
  var giveState = null;
  function startGiveRound() {
    var skill = 'cardinality_give_n';
    var max = maxFor('correspondence_10');
    var target = levelOf(skill) >= 3 ? rand(11, 16) : rand(2, Math.min(10, Math.max(5, max)));
    var type = pick(TYPES);
    var tray = $('give-tray'); tray.innerHTML = '';
    var items = $('give-items'); items.innerHTML = '';
    $('give-next').hidden = true; $('give-done').hidden = false;
    $('give-want').textContent = 'I WANT ' + target + '!';
    giveState = { target: target, type: type, given: 0, recorded: false, done: false, suppressUntil: 0 };
    var pool = Math.min(target + 4, 20);
    var wrap = document.createElement('div'); wrap.className = 'line-wrap'; tray.appendChild(wrap);
    for (var i = 0; i < pool; i++) {
      (function () {
        var el = itemEl(type, 'count-item in-line'); el.style.position = 'relative';
        el.addEventListener('click', function () { if (giveState && Date.now() < (giveState.suppressUntil || 0)) return; giveItem(el); });
        el.addEventListener('pointerdown', function (ev) { startDrag(ev, el); });
        wrap.appendChild(el);
      })();
    }
    say('I want ' + target + ' ' + type.name + '! Drag them into my basket, or tap them! Then tap Done!');
    function giveItem(el) {
      if (!giveState || giveState.done || el.dataset.inBasket === '1') return;
      el.dataset.inBasket = '1'; el.style.opacity = '.3'; el.style.pointerEvents = 'none';
      var placed = document.createElement('button');
      placed.type = 'button'; placed.className = 'basket-item'; placed.setAttribute('aria-label', 'Put back');
      var img = document.createElement('img'); img.src = type.img; img.alt = ''; placed.appendChild(img);
      function putBack() {
        if (!giveState || giveState.done || !placed.parentNode) return;
        placed.remove(); el.dataset.inBasket = ''; el.style.opacity = ''; el.style.pointerEvents = '';
        giveState.given -= 1; note(giveState.given + 400, 0, .12);
      }
      placed.addEventListener('click', function () {
        if (giveState && Date.now() < (giveState.suppressUntil || 0)) return;
        putBack();
      });
      placed.addEventListener('pointerdown', function (ev) {
        var sx = ev.clientX, sy = ev.clientY, ghost = null;
        function move(e2) {
          if (!ghost && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) > 12) {
            ghost = document.createElement('div');
            ghost.className = 'drag-ghost';
            ghost.style.width = '96px'; ghost.style.height = '96px';
            ghost.innerHTML = '<img src="' + type.img + '" alt="" style="width:100%;height:100%;object-fit:contain">';
            document.body.appendChild(ghost);
            placed.style.opacity = '.35';
          }
          if (!ghost) return;
          ghost.style.left = e2.clientX + 'px'; ghost.style.top = e2.clientY + 'px';
          var r = tray.getBoundingClientRect();
          tray.classList.toggle('is-over', e2.clientX >= r.left && e2.clientX <= r.right && e2.clientY >= r.top && e2.clientY <= r.bottom);
        }
        function up(e2) {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
          tray.classList.remove('is-over'); placed.style.opacity = '';
          if (!ghost) return;
          ghost.remove();
          if (giveState) giveState.suppressUntil = Date.now() + 250;
          var r = tray.getBoundingClientRect();
          if (e2.clientX >= r.left && e2.clientX <= r.right && e2.clientY >= r.top && e2.clientY <= r.bottom) putBack();
        }
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
      });
      items.appendChild(placed);
      giveState.given += 1; popEl(placed); playNumber(giveState.given);
    }
    giveState.giveItemFromEl = giveItem;
    /* Forgiving visual drag: the item follows the finger onto the basket. */
    function overBasket(x, y) { var r = $('give-basket').getBoundingClientRect(); return x >= r.left - 14 && x <= r.right + 14 && y >= r.top - 14 && y <= r.bottom + 14; }
    function startDrag(ev, el) {
      if (el.dataset.inBasket === '1' || (giveState && giveState.done)) return;
      var startX = ev.clientX, startY = ev.clientY, ghost = null;
      function move(e2) {
        if (!ghost && Math.abs(e2.clientX - startX) + Math.abs(e2.clientY - startY) > 12) {
          ghost = document.createElement('div');
          ghost.className = 'drag-ghost';
          ghost.style.width = '110px'; ghost.style.height = '110px';
          ghost.innerHTML = '<img src="' + type.img + '" alt="" style="width:100%;height:100%;object-fit:contain">';
          document.body.appendChild(ghost);
          el.style.opacity = '.35';
        }
        if (!ghost) return;
        ghost.style.left = e2.clientX + 'px'; ghost.style.top = e2.clientY + 'px';
        $('give-basket').classList.toggle('is-over', overBasket(e2.clientX, e2.clientY));
      }
      function up(e2) {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        $('give-basket').classList.remove('is-over');
        if (!ghost) return;
        ghost.remove();
        el.style.opacity = el.dataset.inBasket === '1' ? '.3' : '';
        if (giveState) giveState.suppressUntil = Date.now() + 250;
        if (overBasket(e2.clientX, e2.clientY)) giveItem(el);
      }
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    }
  }
  $('give-done').addEventListener('click', function () {
    if (!giveState || giveState.done) return;
    popEl($('give-done'));
    var placedEls = Array.prototype.slice.call($('give-items').children);
    if (giveState.given === giveState.target) {
      giveState.done = true;
      if (!giveState.recorded) { recordSkill('cardinality_give_n', true); giveState.recorded = true; }
      cheer($('give-done'));
      $('give-done').hidden = true; $('give-next').hidden = false;
      success($('give-basket'), 'Yummy! Exactly ' + giveState.target + '! Thank you!', function () {});
    } else {
      if (!giveState.recorded) { recordSkill('cardinality_give_n', false); giveState.recorded = true; }
      var diff = giveState.target - giveState.given;
      countAloud(placedEls.map(function (p) { return p; }), 1, function () {
        if (diff > 0) say('Whoops, that is ' + giveState.given + '! I need ' + diff + ' more to make ' + giveState.target + '!');
        else say('Whoops, that is ' + giveState.given + '! Let\u2019s put ' + Math.abs(diff) + ' back to make ' + giveState.target + '!');
      });
      if (!placedEls.length) say('My basket is empty! I want ' + giveState.target + '!');
    }
  });
  $('give-next').addEventListener('click', function () { popEl($('give-next')); startGiveRound(); });
  $('tab-count').addEventListener('click', function () { switchCountTab(false); });
  $('tab-give').addEventListener('click', function () { switchCountTab(true); });
  function switchCountTab(give) {
    $('tab-count').classList.toggle('is-active', !give); $('tab-give').classList.toggle('is-active', give);
    $('count-panel-count').hidden = give; $('count-panel-give').hidden = !give;
    happyChime();
    if (give) startGiveRound(); else startCountRound();
  }

  /* ================= MODE 2: Quick Peek ================= */
  var peekState = null, peekTimer = null;
  var DICE = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8] };
  function startPeekRound() {
    if (peekTimer) { clearTimeout(peekTimer); peekTimer = null; }
    var n = rand(1, 5);
    peekState = { n: n, recorded: false, done: false, covered: false };
    var dots = $('peek-dots'); dots.innerHTML = '';
    var cells = [];
    for (var i = 0; i < 9; i++) {
      var d = document.createElement('span');
      d.className = 'peek-dot' + (DICE[n].indexOf(i) >= 0 ? '' : ' is-off');
      if (DICE[n].indexOf(i) >= 0) cells.push(d);
      dots.appendChild(d);
    }
    peekState.cells = cells;
    $('peek-choices').innerHTML = '';
    var cover = $('peek-cover'); cover.classList.add('is-hidden');
    say('Quick, look! How many dots?');
    peekTimer = setTimeout(function () {
      cover.classList.remove('is-hidden'); peekState.covered = true;
      say('How many dots did you see?');
      choicesFor(n, 5, guidesOn('subitizing_5'), onPeekPick, $('peek-choices'));
    }, reducedMotion ? 2600 : 1800);
    function onPeekPick(btn, picked) {
      if (!peekState || peekState.done) return;
      if (picked === peekState.n) {
        peekState.done = true; btn.classList.add('is-correct');
        if (!peekState.recorded) { recordSkill('subitizing_5', true); peekState.recorded = true; }
        cover.classList.add('is-hidden'); cheer(btn);
        success(btn, 'Wow, fast eyes! It was ' + peekState.n + '!', startPeekRound);
      } else {
        btn.classList.add('is-wobble');
        if (!peekState.recorded) { recordSkill('subitizing_5', false); peekState.recorded = true; }
        cover.classList.add('is-hidden');
        say('Let\u2019s look and count together!');
        countAloud(peekState.cells, 1, function () {
          say('It was ' + peekState.n + '. Tap ' + peekState.n + '!');
          highlightChoice($('peek-choices'), peekState.n);
          peekTimer = setTimeout(function () { if (peekState && !peekState.done) cover.classList.remove('is-hidden'); }, 1800);
        });
      }
    }
  }

  /* ================= MODE 3A: Shake & Spill ================= */
  var spillState = null;
  function frameInto(host, count, total, type) {
    host.innerHTML = '';
    for (var i = 0; i < total; i++) {
      var cell = document.createElement('span');
      cell.className = 'frame-cell' + (i < count ? ' is-filled' : '');
      if (i < count) { var img = document.createElement('img'); img.src = type.img; img.alt = ''; cell.appendChild(img); }
      host.appendChild(cell);
    }
  }
  function startSpillRound() {
    var use10 = levelOf('bonds_10') > 1 || (levelOf('bonds_5') >= 2 && Math.random() < 0.5);
    var total = use10 ? 10 : 5;
    var skill = use10 ? 'bonds_10' : 'bonds_5';
    var a = rand(1, total - 1), b = total - a, type = pick(TYPES);
    spillState = { total: total, a: a, b: b, skill: skill, stage: 'a', recorded: false, done: false };
    $('spill-next').hidden = true; $('spill-shake').hidden = false;
    frameInto($('spill-frame-a'), a, total, type);
    frameInto($('spill-frame-b'), b, total, type);
    $('spill-frame-a').style.gridTemplateColumns = 'repeat(5, 62px)';
    $('spill-frame-b').style.gridTemplateColumns = 'repeat(5, 62px)';
    $('spill-banner').textContent = 'HOW MANY ON THE LOG?';
    say('Shake and spill! How many landed on the log?');
    askSpill('a');
    function askSpill(which) {
      var answer = which === 'a' ? spillState.a : spillState.b;
      choicesFor(answer, spillState.total, true, function (btn, picked) {
        if (!spillState || spillState.done) return;
        if (picked === answer) {
          btn.classList.add('is-correct'); happyChime(); burstEl(btn, 10);
          if (which === 'a') {
            spillState.stage = 'b';
            $('spill-banner').textContent = spillState.a + ' AND HOW MANY IN THE POND?';
            say(spillState.a + ' on the log! And how many in the pond?');
            setTimeout(function () { askSpill('b'); }, 700);
          } else {
            spillState.done = true;
            if (!spillState.recorded) { recordSkill(spillState.skill, true); spillState.recorded = true; }
            $('spill-banner').textContent = spillState.a + ' AND ' + spillState.b + ' MAKE ' + spillState.total + '!';
            $('spill-choices').innerHTML = ''; $('spill-shake').hidden = true; $('spill-next').hidden = false;
            cheer($('spill-banner'));
            say(spillState.a + ' and ' + spillState.b + ' make ' + spillState.total + '!');
          }
        } else {
          btn.classList.add('is-wobble');
          if (!spillState.recorded) { recordSkill(spillState.skill, false); spillState.recorded = true; }
          say('Let\u2019s count them together!');
          var host = which === 'a' ? $('spill-frame-a') : $('spill-frame-b');
          var filled = Array.prototype.slice.call(host.querySelectorAll('.is-filled'));
          countAloud(filled, 1, function () { say('That is ' + answer + '. Tap ' + answer + '!'); highlightChoice($('spill-choices'), answer); });
        }
      }, $('spill-choices'));
    }
  }
  $('spill-shake').addEventListener('click', function () { popEl($('spill-shake')); happyChime(); startSpillRound(); });
  $('spill-next').addEventListener('click', function () { popEl($('spill-next')); startSpillRound(); });

  /* ================= MODE 3B: Hiding Cave ================= */
  var caveState = null;
  function startCaveRound() {
    var use10 = levelOf('bonds_10') > 1;
    var total = use10 ? 10 : 5, skill = use10 ? 'bonds_10' : 'bonds_5';
    var hiddenN = rand(1, total - 1), visible = total - hiddenN, type = pick(TYPES);
    caveState = { total: total, hidden: hiddenN, visible: visible, skill: skill, recorded: false, done: false, type: type };
    $('cave-next').hidden = true;
    $('cave-cover').classList.remove('is-open');
    $('cave-banner').textContent = 'HOW MANY HIDING?';
    var vis = $('cave-visible'); vis.innerHTML = '';
    for (var i = 0; i < visible; i++) { var el = itemEl(type, 'count-item in-line'); el.style.position = 'relative'; el.style.width = '88px'; el.style.height = '88px'; vis.appendChild(el); }
    var old = document.querySelector('.cave-hidden-items'); if (old) old.remove();
    say('There are ' + total + ' altogether. Some are hiding in the cave! How many are hiding?');
    choicesFor(hiddenN, total, true, function (btn, picked) {
      if (!caveState || caveState.done) return;
      if (picked === caveState.hidden) {
        caveState.done = true; btn.classList.add('is-correct');
        if (!caveState.recorded) { recordSkill(caveState.skill, true); caveState.recorded = true; }
        openCave(true);
      } else {
        btn.classList.add('is-wobble');
        if (!caveState.recorded) { recordSkill(caveState.skill, false); caveState.recorded = true; }
        say('Let\u2019s count the ones we can see, then think!');
        var els = Array.prototype.slice.call(vis.children);
        countAloud(els, 1, function () { say('We can see ' + caveState.visible + ' of ' + caveState.total + '. How many are hiding?'); });
      }
    }, $('cave-choices'));
    function openCave(celebrate) {
      $('cave-cover').classList.add('is-open');
      var host = document.createElement('div'); host.className = 'cave-hidden-items'; host.id = 'cave-hidden-items';
      var els = [];
      for (var i = 0; i < caveState.hidden; i++) { var el = itemEl(caveState.type, 'count-item in-line'); el.style.position = 'relative'; el.style.width = '76px'; el.style.height = '76px'; host.appendChild(el); els.push(el); }
      $('cave-stage').appendChild(host);
      $('cave-banner').textContent = caveState.hidden + ' WERE HIDING!';
      $('cave-choices').innerHTML = ''; $('cave-next').hidden = false;
      if (celebrate) cheer($('cave-banner'));
      countAloud(els, caveState.visible + 1, function () { say(caveState.visible + ' and ' + caveState.hidden + ' make ' + caveState.total + '!'); });
    }
  }
  $('cave-next').addEventListener('click', function () { popEl($('cave-next')); startCaveRound(); });
  $('tab-spill').addEventListener('click', function () { switchBondsTab(false); });
  $('tab-cave').addEventListener('click', function () { switchBondsTab(true); });
  function switchBondsTab(cave) {
    $('tab-spill').classList.toggle('is-active', !cave); $('tab-cave').classList.toggle('is-active', cave);
    $('bonds-panel-spill').hidden = cave; $('bonds-panel-cave').hidden = !cave;
    happyChime();
    if (cave) startCaveRound(); else startSpillRound();
  }

  /* ================= MODE 4A: Hop & Count On/Backward ================= */
  var hopState = null;
  var STONE_COLOURS = ['#FF6B6B', '#FFC93C', '#4ECDC4', '#9B5DE5', '#4EA8FF'];
  function startHopRound() {
    var skill = 'counting_on_back';
    var max = Math.min(20, Math.max(10, maxFor(skill)));
    var pathMax = levelOf(skill) >= 3 ? 20 : 10;
    var backward = Math.random() < 0.4;
    var start, hops, land;
    if (backward) { start = rand(5, pathMax); hops = rand(2, Math.min(4, start - 1)); land = start - hops; }
    else { start = rand(1, pathMax - 3); hops = rand(2, Math.min(4, pathMax - start)); land = start + hops; }
    hopState = { start: start, hops: hops, land: land, backward: backward, recorded: false, done: false, pathMax: pathMax };
    $('hop-next').hidden = true;
    var path = $('hop-path'); path.innerHTML = '';
    var stones = [];
    var bofur = document.createElement('img');
    bofur.src = '../assets/Bofur-Astronaut.png'; bofur.alt = ''; bofur.className = 'hop-bofur'; bofur.id = 'hop-bofur';
    path.appendChild(bofur);
    for (var n = 1; n <= pathMax; n++) {
      (function (num) {
        var s = document.createElement('button');
        s.type = 'button'; s.className = 'stone' + (num === start ? ' is-start' : '');
        s.style.background = STONE_COLOURS[(num - 1) % STONE_COLOURS.length];
        s.textContent = num; s.dataset.num = num;
        s.setAttribute('aria-label', 'Stone ' + num);
        s.addEventListener('click', function () { onStone(s, num); });
        path.appendChild(s); stones.push(s);
      })(n);
    }
    hopState.stones = stones;
    requestAnimationFrame(function () { moveBofurTo(start, true); });
    if (backward) say('Start on ' + start + ' and hop backward ' + hops + '! Where do you land?');
    else say('Start on ' + start + ' and hop ' + hops + ' more! Where do you land?');
    function moveBofurTo(num, instant) {
      var stone = stones[num - 1]; if (!stone) return;
      var pr = path.getBoundingClientRect(), sr = stone.getBoundingClientRect();
      bofur.style.left = (sr.left - pr.left + sr.width / 2 - 46) + 'px';
      bofur.style.top = (sr.top - pr.top - 62) + 'px';
    }
    hopState.moveBofurTo = moveBofurTo;
    hopState.at = start;
    bofur.draggable = false;
    bofur.addEventListener('pointerdown', function (ev) {
      if (!hopState || hopState.done) return;
      ev.preventDefault();
      bofur.classList.add('is-dragging');
      function move(e2) {
        var pr = path.getBoundingClientRect();
        bofur.style.left = (e2.clientX - pr.left - 46) + 'px';
        bofur.style.top = (e2.clientY - pr.top - 54) + 'px';
        stones.forEach(function (st) {
          var r = st.getBoundingClientRect();
          st.classList.toggle('is-over', e2.clientX >= r.left - 10 && e2.clientX <= r.right + 10 && e2.clientY >= r.top - 10 && e2.clientY <= r.bottom + 10);
        });
      }
      function up(e2) {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        bofur.classList.remove('is-dragging');
        var hit = null;
        stones.forEach(function (st, idx) {
          var r = st.getBoundingClientRect();
          st.classList.remove('is-over');
          if (e2.clientX >= r.left - 10 && e2.clientX <= r.right + 10 && e2.clientY >= r.top - 10 && e2.clientY <= r.bottom + 10) hit = { el: st, num: idx + 1 };
        });
        if (hit && hit.num !== hopState.at) onStone(hit.el, hit.num);
        else moveBofurTo(hopState.at || hopState.start);
      }
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    });
    function onStone(btn, num) {
      if (!hopState || hopState.done) return;
      if (num === hopState.land) {
        hopState.done = true; btn.classList.add('is-correct');
        if (!hopState.recorded) { recordSkill('counting_on_back', true); hopState.recorded = true; }
        animateHop(function () { cheer(btn); $('hop-next').hidden = false; say('Yes! You landed on ' + hopState.land + '!'); });
      } else {
        btn.classList.add('is-wobble');
        if (!hopState.recorded) { recordSkill('counting_on_back', false); hopState.recorded = true; }
        say('Let\u2019s hop and count together!');
        animateHop(function () { say('We landed on ' + hopState.land + '. Tap ' + hopState.land + '!'); highlightStone(); });
      }
    }
    function highlightStone() { var s = hopState.stones[hopState.land - 1]; if (s) s.style.outline = '6px solid var(--starlight)'; }
    function animateHop(done) {
      var seq = [], n = hopState.start;
      var stepDir = hopState.backward ? -1 : 1;
      while (n !== hopState.land) { n += stepDir; seq.push(n); }
      var i = 0;
      (function hopStep() {
        if (i >= seq.length) { if (done) done(); return; }
        var num = seq[i], stone = hopState.stones[num - 1];
        hopState.at = num;
        stone.classList.add('is-lit'); moveBofurTo(num); playNumber(num); popEl(stone);
        i += 1;
        setTimeout(hopStep, reducedMotion ? 220 : 560);
      })();
    }
  }
  $('hop-next').addEventListener('click', function () { popEl($('hop-next')); startHopRound(); });

  /* ================= MODE 4B: Compare ================= */
  var compareState = null;
  function fillCompare(host, count, type) {
    host.innerHTML = '';
    var els = [];
    for (var i = 0; i < count; i++) { var img = document.createElement('img'); img.src = type.img; img.alt = ''; host.appendChild(img); els.push(img); }
    return els;
  }
  function startCompareRound() {
    var max = Math.min(10, maxFor('compare_sets'));
    var a = rand(1, max), b = rand(1, max);
    if (Math.random() < 0.25) b = a;
    var q = pick(['MORE', 'FEWER', 'SAME']);
    if (q === 'SAME') { b = a; }
    compareState = { a: a, b: b, q: q, recorded: false, done: false };
    $('compare-next').hidden = true;
    $('compare-q').textContent = q === 'SAME' ? 'THE SAME?' : ('WHICH HAS ' + q + '?');
    $('compare-left').classList.remove('is-paired'); $('compare-right').classList.remove('is-paired');
    compareState.leftEls = fillCompare($('compare-left'), a, pick(TYPES));
    compareState.rightEls = fillCompare($('compare-right'), b, pick(TYPES));
    if (q === 'MORE') say('Which group has more? Tap it!');
    else if (q === 'FEWER') say('Which group has fewer? Tap it!');
    else say('Are they the same? Tap a group, or tap The Same!');
  }
  function compareAnswer(side) {
    if (!compareState || compareState.done) return;
    var correctSide = compareState.a === compareState.b ? 'SAME' : (compareState.q === 'MORE' ? (compareState.a > compareState.b ? 'LEFT' : 'RIGHT') : (compareState.a < compareState.b ? 'LEFT' : 'RIGHT'));
    if (compareState.q === 'SAME') correctSide = 'SAME';
    var right = side === correctSide;
    if (!compareState.recorded) { recordSkill('compare_sets', right); compareState.recorded = true; }
    pairUp(function () {
      if (right) {
        compareState.done = true; cheer(side === 'SAME' ? $('compare-same') : (side === 'LEFT' ? $('compare-left') : $('compare-right')));
        $('compare-next').hidden = false;
        say(compareState.a === compareState.b ? 'Yes! They are the same!' : 'Yes! That group has ' + (compareState.q === 'MORE' ? 'more' : 'fewer') + '!');
        happyChime();
      } else {
        say('Look! The extra ones have no partner. Try again!');
      }
    });
    function pairUp(done) {
      $('compare-left').classList.add('is-paired'); $('compare-right').classList.add('is-paired');
      var pairs = Math.min(compareState.a, compareState.b), i = 0;
      (function pairStep() {
        if (i < pairs) {
          compareState.leftEls[i].classList.add('is-paired'); compareState.rightEls[i].classList.add('is-paired');
          note(600 + i * 60, 0, .12); i += 1; setTimeout(pairStep, 220); return;
        }
        if (compareState.a > pairs) for (var x = pairs; x < compareState.a; x++) compareState.leftEls[x].classList.add('is-extra');
        if (compareState.b > pairs) for (var y = pairs; y < compareState.b; y++) compareState.rightEls[y].classList.add('is-extra');
        setTimeout(done, 350);
      })();
    }
  }
  $('compare-left').addEventListener('click', function () { popEl($('compare-left')); compareAnswer('LEFT'); });
  $('compare-right').addEventListener('click', function () { popEl($('compare-right')); compareAnswer('RIGHT'); });
  $('compare-same').addEventListener('click', function () { popEl($('compare-same')); compareAnswer('SAME'); });
  $('compare-next').addEventListener('click', function () { popEl($('compare-next')); startCompareRound(); });
  $('tab-hop').addEventListener('click', function () { switchHopTab(false); });
  $('tab-compare').addEventListener('click', function () { switchHopTab(true); });
  function switchHopTab(compare) {
    $('tab-hop').classList.toggle('is-active', !compare); $('tab-compare').classList.toggle('is-active', compare);
    $('hop-panel-hop').hidden = compare; $('hop-panel-compare').hidden = !compare;
    happyChime();
    if (compare) startCompareRound(); else startHopRound();
  }

  /* ================= MODE 5: Silly Bofur ================= */
  var sillyState = null;
  function startSillyRound() {
    var n = rand(4, 7), type = pick(TYPES);
    var mistake = pick(['none', 'skip', 'double', 'order']);
    sillyState = { n: n, type: type, mistake: mistake, recorded: false, done: false, teaching: false, teachCount: 0, els: [] };
    var field = $('silly-field'); field.innerHTML = '';
    var wrap = document.createElement('div'); wrap.className = 'line-wrap'; field.appendChild(wrap);
    for (var i = 0; i < n; i++) {
      (function (el) {
        el.addEventListener('click', function () {
          if (!sillyState || !sillyState.teaching || el.classList.contains('is-tagged')) return;
          el.classList.add('is-tagged'); sillyState.teachCount += 1;
          el.querySelector('.tag').textContent = sillyState.teachCount;
          playNumber(sillyState.teachCount); popEl(el);
          if (sillyState.teachCount === sillyState.n) {
            sillyState.teaching = false; sillyState.done = true;
            $('silly-said').textContent = 'YOU DID IT! ' + sillyState.n + '!';
            $('silly-next').hidden = false; cheer(el);
            say('Perfect counting! One, for each one! There are ' + sillyState.n + '!');
          }
        });
        wrap.appendChild(el); sillyState.els.push(el);
      })(itemEl(type, 'count-item in-line'));
    }
    sillyState.els.forEach(function (el) { el.style.position = 'relative'; });
    $('silly-said').textContent = 'READY?';
    $('silly-watch').hidden = false; $('silly-wait').hidden = true; $('silly-good').hidden = true; $('silly-next').hidden = true;
    say('Watch me count! Did I do it right?');
  }
  function sillySequence() {
    /* Build the counting sequence Bofur performs: list of [itemIndex, spokenNumber]. */
    var seq = [], n = sillyState.n, i;
    if (sillyState.mistake === 'skip') { var skipAt = rand(1, n - 2); for (i = 0; i < n; i++) { if (i === skipAt) continue; seq.push([i, seq.length + 1]); } }
    else if (sillyState.mistake === 'double') { var dbl = rand(0, n - 2); for (i = 0; i < n; i++) { seq.push([i, seq.length + 1]); if (i === dbl) seq.push([i, seq.length + 1]); } }
    else if (sillyState.mistake === 'order' && n >= 4) { seq = [[0, 1], [1, 2], [2, 4], [3, 3]]; for (i = 4; i < n; i++) seq.push([i, i + 1]); }
    else { for (i = 0; i < n; i++) seq.push([i, i + 1]); }
    return seq;
  }
  $('silly-watch').addEventListener('click', function () {
    if (!sillyState || sillyState.done) return;
    $('silly-watch').hidden = true;
    var seq = sillySequence(), i = 0;
    say('Watch me count!', false);
    (function step() {
      sillyState.els.forEach(function (el) { el.classList.remove('is-counting'); });
      if (i >= seq.length) {
        $('silly-said').textContent = 'I SAID: ' + seq.map(function (s) { return s[1]; }).join(', ');
        $('silly-wait').hidden = false; $('silly-good').hidden = false;
        say('Did I count right?');
        return;
      }
      var item = sillyState.els[seq[i][0]];
      item.classList.add('is-counting'); popEl(item);
      $('silly-said').textContent = seq[i][1] + '!';
      playNumber(seq[i][1]);
      i += 1;
      setTimeout(step, reducedMotion ? 320 : 800);
    })();
  });
  $('silly-wait').addEventListener('click', function () {
    if (!sillyState) return;
    popEl($('silly-wait'));
    if (sillyState.mistake === 'none') {
      if (!sillyState.recorded) { recordSkill('correspondence_10', false); sillyState.recorded = true; }
      say('I did count right that time! Watch again!');
      $('silly-wait').hidden = true; $('silly-good').hidden = true; $('silly-watch').hidden = false;
      return;
    }
    if (!sillyState.recorded) { recordSkill('correspondence_10', true); sillyState.recorded = true; }
    $('silly-wait').hidden = true; $('silly-good').hidden = true;
    $('silly-said').textContent = 'SHOW ME!';
    sillyState.teaching = true; sillyState.teachCount = 0;
    sillyState.els.forEach(function (el) { el.classList.remove('is-tagged', 'is-counting'); el.querySelector('.tag').textContent = ''; });
    happyChime();
    say('You caught me! Show me how to count. Tap each one!');
  });
  $('silly-good').addEventListener('click', function () {
    if (!sillyState) return;
    popEl($('silly-good'));
    if (sillyState.mistake === 'none') {
      if (!sillyState.recorded) { recordSkill('correspondence_10', true); sillyState.recorded = true; }
      sillyState.done = true;
      $('silly-wait').hidden = true; $('silly-good').hidden = true; $('silly-next').hidden = false;
      $('silly-said').textContent = 'I DID IT! ' + sillyState.n + '!';
      cheer($('silly-good'));
      say('Yes! I counted every one, just once, in order!');
    } else {
      if (!sillyState.recorded) { recordSkill('correspondence_10', false); sillyState.recorded = true; }
      say('Oops, I was silly! Watch me again!');
      $('silly-wait').hidden = true; $('silly-good').hidden = true; $('silly-watch').hidden = false;
    }
  });
  $('silly-next').addEventListener('click', function () { popEl($('silly-next')); startSillyRound(); });

  /* ================= COUNT UP by 1s, 10s, 100s ================= */
  function numPhrase(n) {
    var ones = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
    var tens = ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    return ones[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + numPhrase(n % 100) : '');
  }
  function sayNumber(n) { playNumber(n); }
  var upState = null;
  function upDigits() {
    var t = upState ? upState.total : 0;
    return { h: Math.floor(t / 100), t: Math.floor(t / 10) % 10, o: t % 10 };
  }
  function renderUp(regroupZone) {
    if (!upState) return;
    var d = upDigits();
    $('up-total').textContent = upState.total;
    var parts = [];
    if (d.h) parts.push(d.h + (d.h === 1 ? ' HUNDRED' : ' HUNDREDS'));
    if (d.t) parts.push(d.t + (d.t === 1 ? ' TEN' : ' TENS'));
    parts.push(d.o + (d.o === 1 ? ' ONE' : ' ONES'));
    $('up-breakdown').textContent = parts.join(' + ') + ' = ' + upState.total;
    function fill(host, count, make, emptyText) {
      host.innerHTML = '';
      if (!count) { var s = document.createElement('span'); s.className = 'up-none'; s.textContent = '0'; host.appendChild(s); return; }
      for (var i = 0; i < count; i++) host.appendChild(make());
    }
    fill($('up-hundreds'), d.h, function () { var e = document.createElement('span'); e.className = 'up-flat'; return e; });
    fill($('up-tens'), d.t, function () {
      var e = document.createElement('span'); e.className = 'up-ten';
      for (var i = 0; i < 10; i++) e.appendChild(document.createElement('i'));
      return e;
    });
    fill($('up-ones'), d.o, function () { var e = document.createElement('span'); e.className = 'up-one'; return e; });
    ['hundreds', 'tens', 'ones'].forEach(function (z) { $('up-zone-' + z).classList.remove('is-regroup'); });
    if (regroupZone) {
      var zone = $('up-zone-' + regroupZone);
      void zone.offsetWidth; zone.classList.add('is-regroup');
    }
    var tg = $('up-target');
    if (upState.mode === 'target') { tg.hidden = false; tg.textContent = 'GET TO ' + upState.target + '!'; }
    else tg.hidden = true;
  }
  function startUpRound(mode) {
    upState = { total: 0, mode: mode || (upState ? upState.mode : 'free'), target: 0, history: [], recorded: false, done: false, overshot: false };
    $('up-next').hidden = true;
    if (upState.mode === 'target') {
      var lvl = levelOf('counting_on_back');
      upState.target = lvl >= 3 ? rand(112, 260) : (lvl === 2 ? rand(24, 130) : pick([14, 23, 27, 34, 36, 42, 47, 53, 58, 64]));
      say('Can you get to ' + upState.target + '? Tap +100, +10 and +1!');
      $('up-say').textContent = 'Big jumps first! +100, then +10, then +1.';
    } else {
      say('Tap +1, +10 or +100 and watch it grow!');
      $('up-say').textContent = '10 ones make a ten. 10 tens make a hundred!';
    }
    renderUp();
  }
  function switchUpTab(target) {
    $('tab-up-free').classList.toggle('is-active', !target);
    $('tab-up-target').classList.toggle('is-active', target);
    happyChime();
    startUpRound(target ? 'target' : 'free');
  }
  function upAdd(step, btn) {
    if (!upState || upState.done) return;
    if (upState.total + step > 999) { say('That is as high as we go!'); return; }
    var before = upDigits();
    upState.history.push(step);
    upState.total += step;
    var after = upDigits();
    popEl(btn); burstEl(btn, 8); note(420 + step * 2, 0, .15);
    var regroup = null, why = '';
    if (step === 1 && before.o === 9) { regroup = 'tens'; why = '10 ones make a ten!'; }
    if (step === 10 && before.t === 9) { regroup = 'hundreds'; why = '10 tens make a hundred!'; }
    if (step === 1 && before.o === 9 && before.t === 9) { regroup = 'hundreds'; why = '10 ones make a ten, and 10 tens make a hundred!'; }
    renderUp(regroup);
    if (upState.mode === 'target') {
      if (upState.total === upState.target) {
        upState.done = true;
        if (!upState.recorded) { recordSkill('counting_on_back', !upState.overshot); upState.recorded = true; }
        $('up-next').hidden = false;
        cheer(btn);
        $('up-say').textContent = 'You got to ' + upState.target + '!';
        say('You did it! ' + upBreakdownSpoken() + ' makes ' + upState.target + '!');
        return;
      }
      if (upState.total > upState.target) {
        upState.overshot = true;
        $('up-say').textContent = 'Too far! Tap BACK and try a smaller jump!';
        say('Whoops, too far! Tap Back and try a smaller jump!');
        return;
      }
      $('up-say').textContent = why || ('Now you have ' + upState.total + '. Get to ' + upState.target + '!');
      if (why) say(why + ' Now it is ' + numPhrase(upState.total) + '!');
      else sayNumber(upState.total);
      return;
    }
    if (why) { $('up-say').textContent = why; say(why + ' Now it is ' + numPhrase(upState.total) + '!'); }
    else { $('up-say').textContent = upBreakdownSpoken() + ' makes ' + upState.total + '.'; sayNumber(upState.total); }
  }
  function upBreakdownSpoken() {
    var d = upDigits(), parts = [];
    if (d.h) parts.push(numPhrase(d.h) + (d.h === 1 ? ' hundred' : ' hundreds'));
    if (d.t) parts.push(numPhrase(d.t) + (d.t === 1 ? ' ten' : ' tens'));
    parts.push(numPhrase(d.o) + (d.o === 1 ? ' one' : ' ones'));
    return parts.join(' and ');
  }
  $('up-add1').addEventListener('click', function () { upAdd(1, $('up-add1')); });
  $('up-add10').addEventListener('click', function () { upAdd(10, $('up-add10')); });
  $('up-add100').addEventListener('click', function () { upAdd(100, $('up-add100')); });
  $('up-back').addEventListener('click', function () {
    if (!upState || upState.done || !upState.history.length) return;
    popEl($('up-back'));
    upState.total -= upState.history.pop();
    if (upState.mode === 'target') upState.overshot = upState.total > upState.target;
    renderUp();
    $('up-say').textContent = 'Back to ' + upState.total + '!';
    sayNumber(upState.total);
  });
  $('up-reset').addEventListener('click', function () { popEl($('up-reset')); happyChime(); startUpRound(upState ? upState.mode : 'free'); });
  $('up-next').addEventListener('click', function () { popEl($('up-next')); startUpRound('target'); });
  $('tab-up-free').addEventListener('click', function () { switchUpTab(false); });
  $('tab-up-target').addEventListener('click', function () { switchUpTab(true); });

  /* ================= Grown-ups ================= */
  function levelLabel(s) { return s.level >= 3 ? '11\u201320' : (s.level === 2 ? '1\u201310' : '1\u20135'); }
  function renderGrownups() {
    var host = $('grownups-table'); host.innerHTML = '';
    var head = document.createElement('div'); head.className = 'gu-row gu-head';
    head.innerHTML = '<span>Skill</span><span>Range</span><span>Tries</span><span>Last 5</span><span>Readiness</span>';
    host.appendChild(head);
    Object.keys(SKILLS).forEach(function (id) {
      var s = progress.skills[id];
      var last5 = s.history.slice(-5);
      var acc = last5.length ? Math.round((last5.filter(Boolean).length / last5.length) * 100) + '%' : '\u2014';
      var ready = !s.attempts ? '<span class="gu-new">Not started</span>' : (last5.length >= 3 && last5.filter(Boolean).length / last5.length >= 0.8 ? '<span class="gu-ready">Ready</span>' : '<span class="gu-growing">Growing</span>');
      var row = document.createElement('div'); row.className = 'gu-row';
      row.innerHTML = '<span>' + SKILLS[id] + '</span><span>' + levelLabel(s) + '</span><span>' + s.attempts + '</span><span>' + acc + '</span><span>' + ready + '</span>';
      host.appendChild(row);
    });
    $('grownups-intro').textContent = 'Accuracy is the last 5 rounds per skill; range goes up at 80% and guides return after 2 misses in a row.';
  }
  $('grownups-copy').addEventListener('click', function () {
    popEl($('grownups-copy'));
    var text = JSON.stringify({ app: 'BofurCounting', exported: new Date().toISOString(), progress: api.getProgress() }, null, 2);
    function done() { say('Progress copied!'); $('grownups-copy').textContent = 'COPIED!'; setTimeout(function () { $('grownups-copy').textContent = 'COPY PROGRESS'; }, 1600); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
    else done();
  });
  $('grownups-reset').addEventListener('click', function () {
    popEl($('grownups-reset'));
    if ($('grownups-reset').dataset.armed === '1') {
      progress = { v: 1, skills: {} };
      Object.keys(SKILLS).forEach(function (k) { progress.skills[k] = blankSkill(); });
      save();
      $('grownups-reset').dataset.armed = ''; $('grownups-reset').textContent = 'START AGAIN';
      renderGrownups(); say('All fresh! Let\u2019s count again!');
    } else {
      $('grownups-reset').dataset.armed = '1'; $('grownups-reset').textContent = 'TAP AGAIN TO ERASE ALL';
      setTimeout(function () { $('grownups-reset').dataset.armed = ''; $('grownups-reset').textContent = 'START AGAIN'; }, 3500);
    }
  });

  /* Deep link: counting/?view=count|peek|bonds|hop|silly|up|grownups (&tab=give|cave|compare) */
  var params = new URLSearchParams(window.location.search || '');
  var startView = params.get('view');
  if (startView && VIEWS.indexOf(startView) >= 0 && startView !== 'hub') {
    showView(startView);
    var tab = params.get('tab');
    if (startView === 'count' && tab === 'give') switchCountTab(true);
    if (startView === 'bonds' && tab === 'cave') switchBondsTab(true);
    if (startView === 'hop' && tab === 'compare') switchHopTab(true);
  }
})();

