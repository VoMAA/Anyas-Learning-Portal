/* Reading and Phonics with Bofur — app logic. Plain script, no build step.
   Works from file:// (double-click) and from server.py alike. */
"use strict";

/* ---------- progress v2 (migrates v1 stars, never fails silently) ---------- */
var STORE_KEY = "bofur-progress-v2";
var LEGACY_KEY = "bofur-progress";
var store = {
  v: 2,
  taught: [],      /* letters finished with "I learned it!" */
  stars: 0,
  soundOn: true,
  skills: {},      /* per letter: { heard:bool, word:bool, traced:bool } */
  lastLetter: null
};

function loadProgress() {
  try {
    var raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) {
      var legacy = window.localStorage.getItem(LEGACY_KEY);
      if (legacy) raw = legacy; /* v1 shape is a subset of v2 */
    }
    if (raw) {
      var data = JSON.parse(raw);
      if (Array.isArray(data.taught)) {
        store.taught = data.taught.filter(function (c) { return BOFUR_LETTERS[c]; });
      }
      if (typeof data.stars === "number" && data.stars >= 0) store.stars = data.stars;
      if (typeof data.soundOn === "boolean") store.soundOn = data.soundOn;
      if (data.skills && typeof data.skills === "object") store.skills = data.skills;
      if (typeof data.lastLetter === "string") store.lastLetter = data.lastLetter;
    }
  } catch (err) { /* fresh start; saving will surface problems loudly */ }
  /* Backfill: a taught letter has by definition done all three steps. */
  store.taught.forEach(function (c) {
    if (!store.skills[c]) store.skills[c] = { heard: true, word: true, traced: true };
  });
}

function saveProgress() {
  updateStarPill();
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
    document.getElementById("save-warning").hidden = true;
    return true;
  } catch (err) {
    document.getElementById("save-warning").hidden = false;
    return false;
  }
}

function updateStarPill(pulse) {
  var el = document.getElementById("star-count");
  if (el) el.textContent = store.stars;
  if (pulse) {
    var pill = document.getElementById("star-pill");
    pill.classList.remove("pulse");
    void pill.offsetWidth;
    pill.classList.add("pulse");
  }
}

function skill(ch) {
  if (!store.skills[ch]) store.skills[ch] = { heard: false, word: false, traced: false };
  return store.skills[ch];
}

function markSkill(ch, key) {
  var s = skill(ch);
  if (!s[key]) { s[key] = true; saveProgress(); }
}

/* ---------- tiny DOM helpers ---------- */
function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function makeBtn(label, cls, onClick, ariaLabel) {
  var b = el("button", cls || "btn", label);
  b.type = "button";
  if (ariaLabel) b.setAttribute("aria-label", ariaLabel);
  b.onclick = onClick;
  return b;
}

function shuffle(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function sample(arr, n, exclude) {
  var pool = shuffle(arr.filter(function (x) { return x !== exclude; }));
  return pool.slice(0, n);
}

/* ---------- audio: Bofur's voice clips first, speech + chimes fallback ----------
   Every line Bofur says has pre-made clips in assets/audio/ (his own
   voice, generated once with tools/generate_voice.py — see
   tools/voice-manifest.json). Sentences with a letter or word in the
   middle play as short clip sequences. Any missing clip falls back to
   the device reader voice, so the app never goes silent. */
var voiceList = [];

function defaultVoiceURI() {
  var prefs = [/google us english/i, /samantha/i, /aria/i, /jenny/i,
    /zira/i, /google uk english female/i, /female/i];
  for (var i = 0; i < prefs.length; i++) {
    for (var j = 0; j < voiceList.length; j++) {
      if (prefs[i].test(voiceList[j].name)) return voiceList[j].voiceURI;
    }
  }
  return voiceList.length ? voiceList[0].voiceURI : null;
}

function refreshVoices() {
  try {
    voiceList = window.speechSynthesis.getVoices().filter(function (v) {
      return v.lang && v.lang.toLowerCase().indexOf("en") === 0;
    });
  } catch (err) {}
}

var lastClip = null;
var clipSeq = 0;

function stopClip() {
  clipSeq++;
  if (lastClip) { try { lastClip.pause(); } catch (err) {} lastClip = null; }
}

function speak(text) {
  if (!store.soundOn || !text) return;
  stopClip();
  try {
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.rate = 0.9;
    u.pitch = 1.15;
    var uri = defaultVoiceURI();
    for (var i = 0; i < voiceList.length; i++) {
      if (voiceList[i].voiceURI === uri) { u.voice = voiceList[i]; break; }
    }
    window.speechSynthesis.speak(u);
  } catch (err) { /* visuals carry the lesson */ }
}

/* Play clips back-to-back ("That bone says" + "bed" + …). If the very
   first clip is missing, the whole line falls back to reader speech so
   Anya never hears a sentence chopped between two voices. */
function playClips(ids, fallbackText) {
  if (!store.soundOn || !ids || !ids.length) return;
  try { window.speechSynthesis.cancel(); } catch (err) {}
  if (lastClip) { try { lastClip.pause(); } catch (err) {} }
  var token = ++clipSeq;
  function playAt(idx) {
    if (token !== clipSeq || idx >= ids.length) return;
    var candidates = ["assets/audio/" + ids[idx] + ".mp3",
      "assets/audio/" + ids[idx] + ".wav"];
    var audio = new Audio();
    lastClip = audio;
    var ci = 0;
    audio.onended = function () { playAt(idx + 1); };
    audio.onerror = function () {
      ci += 1;
      if (ci < candidates.length) {
        audio.src = candidates[ci];
        var p = audio.play(); if (p && p.catch) p.catch(function () {});
      } else if (idx === 0) {
        speak(fallbackText);
      } else {
        playAt(idx + 1);
      }
    };
    audio.src = candidates[0];
    var p = audio.play();
    if (p && p.catch) p.catch(function () { /* error event handles fallback */ });
  }
  playAt(0);
}

function playClip(id, fallbackText) { playClips([id], fallbackText); }

function sayLetterSound(ch) { playClip("letter-" + ch, BOFUR_LETTERS[ch].say); }
function sayWord(word, wordSay) { playClip("word-" + word, wordSay || word); }

/* Gentle offline chimes, synthesized — no audio files needed. */
var audioCtx = null;
function chime(kind) {
  if (!store.soundOn) return;
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") audioCtx.resume();
    var notes = kind === "pop" ? [660] : kind === "try" ? [330, 294] : [523, 659, 784];
    notes.forEach(function (freq, i) {
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      var t = audioCtx.currentTime + i * 0.09;
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t); osc.stop(t + 0.4);
    });
  } catch (err) {}
}

var lastSay = { text: "", at: 0 };
var lastSayClips = null;
function bofurSay(text, opts) {
  opts = opts || {};
  document.getElementById("bofur-speech").textContent = text;
  lastSayClips = opts.clips
    ? (Array.isArray(opts.clips) ? opts.clips : [opts.clips]) : null;
  var now = Date.now();
  if (!opts.force && text === lastSay.text && now - lastSay.at < 8000) return;
  lastSay = { text: text, at: now };
  if (opts.silent) return;
  if (lastSayClips) playClips(lastSayClips, text);
  else speak(text);
}

var navCount = 0;
function later(fn, ms) {
  var n = navCount;
  setTimeout(function () { if (n === navCount) fn(); }, ms);
}

function setBofur(kind) {
  var img = document.getElementById("bofur-img");
  var house = "assets/bofur/bofur-house-" + kind + ".jpg";
  var probe = new Image();
  probe.onload = function () { img.src = house; };
  probe.onerror = function () {
    var png = "assets/bofur/bofur-cartoon-" + kind + ".png";
    var probe2 = new Image();
    probe2.onload = function () { img.src = png; };
    probe2.onerror = function () { img.src = "assets/bofur/bofur-" + kind + ".svg"; };
    probe2.src = png;
  };
  probe.src = house;
}

function confetti(count) {
  try {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var img = document.getElementById("bofur-img");
    var r = img.getBoundingClientRect();
    var colors = ["#ffc93c", "#ff6b6b", "#4aa8de", "#58a34c"];
    var n = count || 12;
    for (var i = 0; i < n; i++) {
      var s = el("span", "confetti", "★");
      s.setAttribute("aria-hidden", "true");
      s.style.left = (r.left + r.width / 2 + window.scrollX) + "px";
      s.style.top = (r.top + window.scrollY) + "px";
      s.style.color = colors[i % colors.length];
      s.style.setProperty("--dx", (Math.random() * 200 - 100) + "px");
      s.style.setProperty("--spin", (Math.random() * 360) + "deg");
      document.body.appendChild(s);
      (function (node) { setTimeout(function () { node.remove(); }, 1100); })(s);
    }
  } catch (err) {}
}

function awardStar(msg, clips) {
  store.stars += 1;
  saveProgress();
  updateStarPill(true);
  if (!msg) { msg = "Amazing! You earned a star!"; clips = ["ui-star"]; }
  bofurSay(msg, { force: true, clips: clips });
  setBofur("star");
  chime("star");
  confetti();
  var home = document.querySelector(".bofur-home");
  home.classList.remove("bounce");
  void home.offsetWidth;
  home.classList.add("bounce");
}

function gentleTry(msg, clips) {
  setBofur("try");
  chime("try");
  bofurSay(msg, { force: true, clips: clips });
}

/* ---------- curriculum helpers ---------- */
function taughtSet() {
  var s = {};
  store.taught.forEach(function (c) { s[c] = true; });
  return s;
}

function knownWords() {
  var t = taughtSet();
  return BOFUR_WORDS.filter(function (w) {
    return w.sounds.every(function (c) { return t[c]; });
  });
}

function nextLetter() {
  var t = taughtSet();
  for (var i = 0; i < BOFUR_LESSON_ORDER.length; i++) {
    if (!t[BOFUR_LESSON_ORDER[i]]) return BOFUR_LESSON_ORDER[i];
  }
  return null;
}

function firstSounds() {
  var seen = {}, out = [];
  knownWords().forEach(function (w) {
    if (!seen[w.sounds[0]]) { seen[w.sounds[0]] = true; out.push(w.sounds[0]); }
  });
  return out;
}

function wordByName(name) {
  for (var i = 0; i < BOFUR_WORDS.length; i++) {
    if (BOFUR_WORDS[i].word === name) return BOFUR_WORDS[i];
  }
  return null;
}

/* ---------- navigation (hash-synced, back-button friendly) ---------- */
var screen = null;
var suppressHash = false;

function hashFor(view, arg) {
  if (view === "letter") return "#letter-" + arg;
  if (view === "traceOne") return "#trace-" + arg;
  if (view === "name") return "#name-" + (arg || nameState.word);
  return "#" + view;
}

function go(view, arg, opts) {
  opts = opts || {};
  navCount++;
  /* Only switching words (or an explicit reset) clears "done" — the
     tracer's pass callback navigates to the same word to celebrate. */
  if (view === "name" && arg) {
    if (arg !== nameState.word || opts.resetName) nameState.done = false;
    nameState.word = arg;
  }
  screen = document.getElementById("screen");
  screen.innerHTML = "";
  screen.classList.remove("enter");
  void screen.offsetWidth;
  screen.classList.add("enter");
  setBofur("happy");
  if (!opts.fromHash) {
    suppressHash = true;
    try { window.location.hash = hashFor(view, arg); } catch (err) {}
    setTimeout(function () { suppressHash = false; }, 60);
  }
  if (view === "home") renderHome();
  else if (view === "sounds") renderSounds();
  else if (view === "letter") renderLetter(arg);
  else if (view === "blend") renderBlend();
  else if (view === "spell") renderSpell();
  else if (view === "name") renderName();
  else if (view === "trace") renderTraceMenu();
  else if (view === "traceOne") renderTraceOne(arg);
  else if (view === "games") renderGames();
  else if (view === "bubbles") renderBubbles();
  else if (view === "first") renderFirstSound();
  else if (view === "feed") renderFeed();
  else if (view === "traceword") renderTraceWord();
  else if (view === "grownups") renderGrownups();
  else if (view === "stars") renderStars();
  else renderHome();
  window.scrollTo(0, 0);
}

function routeFromHash() {
  var h = window.location.hash || "#home";
  var m;
  if ((m = h.match(/^#letter-([a-z])$/))) return go("letter", m[1], { fromHash: true });
  if ((m = h.match(/^#trace-([a-z])$/))) return go("traceOne", m[1], { fromHash: true });
  if ((m = h.match(/^#name-(anya|mom|dad)$/))) return go("name", m[1], { fromHash: true });
  var view = h.slice(1);
  var known = ["home", "sounds", "blend", "spell", "trace", "games",
    "bubbles", "first", "feed", "traceword", "grownups", "stars"];
  go(known.indexOf(view) >= 0 ? view : "home", null, { fromHash: true });
}

window.addEventListener("hashchange", function () {
  if (!suppressHash) routeFromHash();
});

function card(title, cls) {
  var d = el("div", "card" + (cls ? " " + cls : ""));
  d.appendChild(el("h2", null, title));
  screen.appendChild(d);
  return d;
}

function backHome(c) {
  var row = el("div", "btn-row");
  row.appendChild(makeBtn("Home", "btn ghost btn-small", function () { go("home"); }));
  row.appendChild(makeBtn("Words", "btn ghost btn-small", function () { go("blend"); }));
  row.appendChild(makeBtn("Games", "btn ghost btn-small", function () { go("games"); }));
  c.appendChild(row);
}

/* ---------- trail builder (home + games share one journey) ---------- */
var MOTIFS = {
  paw: '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="#2f6f4f"><ellipse cx="50" cy="64" rx="18" ry="14"/><circle cx="28" cy="44" r="8"/><circle cx="42" cy="32" r="8"/><circle cx="58" cy="32" r="8"/><circle cx="72" cy="44" r="8"/></g></svg>',
  bone: '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="#2b6f9e"><rect x="28" y="43" width="44" height="14" rx="7"/><circle cx="26" cy="44" r="10"/><circle cx="26" cy="56" r="10"/><circle cx="74" cy="44" r="10"/><circle cx="74" cy="56" r="10"/></g></svg>',
  house: '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="#a83a3a"><g transform="translate(0,5)"><polygon points="50,4 96,44 86,44 86,86 14,86 14,44 4,44"/><rect x="38" y="56" width="24" height="30" rx="12" fill="#ffe0e0"/></g></g></svg>',
  pencil: '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="40" y="8" width="20" height="52" fill="#d99a06"/><polygon points="40,60 60,60 50,84" fill="#f4d8b8"/><polygon points="46,72 54,72 50,84" fill="#22333b"/></svg>'
};

function stopCardButton(it) {
  var b = el("button", "stop-card " + it.shape);
  b.type = "button";
  if (it.shape === "shape-banner") {
    var art = el("img", "bone-art");
    art.src = "assets/bofur/ticket-bone.png";
    art.alt = "";
    art.setAttribute("aria-hidden", "true");
    art.onerror = function () { art.remove(); b.style.background = "#ffe0e0"; };
    b.appendChild(art);
  }
  if (it.motif) {
    var mo = el("span", "motif");
    mo.setAttribute("aria-hidden", "true");
    mo.innerHTML = MOTIFS[it.motif];
    b.appendChild(mo);
  }
  b.appendChild(el("span", "world-title", it.open === false ? it.title + " (locked)" : it.title));
  if (it.blurb) {
    b.appendChild(el("span", "world-blurb",
      it.open === false ? "Learn more sounds to unlock!" : it.blurb));
  }
  if (it.meta) b.appendChild(el("span", "world-meta", it.meta));
  b.setAttribute("aria-label", it.title + ". " + (it.blurb || ""));
  if (it.open === false) b.disabled = true;
  else b.onclick = function () { chime("pop"); go(it.view); };
  return b;
}

/* One dotted spine per trail card, zig-zagging through every badge —
   stops 1–3 AND the sealed final badge (paw 4). Badges lean toward
   their cards in CSS, so a polyline through their measured centres
   naturally snakes between the options at any viewport size. */
function layoutSpine(trail) {
  var cardEl = trail && trail.parentNode;
  if (!cardEl || !cardEl.querySelector) return;
  var old = cardEl.querySelector(".trail-svg");
  if (old) old.remove();
  var dots = cardEl.querySelectorAll(".trail .stop-dot, .final-stop .stop-dot");
  if (dots.length < 2) return;
  var svgNS = "http://www.w3.org/2000/svg";
  var svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "trail-svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", cardEl.offsetWidth);
  svg.setAttribute("height", cardEl.offsetHeight);
  var cbox = cardEl.getBoundingClientRect();
  var pts = [];
  dots.forEach(function (d) {
    var b = d.getBoundingClientRect();
    pts.push((b.left + b.width / 2 - cbox.left) + "," + (b.top + b.height / 2 - cbox.top));
  });
  var pl = document.createElementNS(svgNS, "polyline");
  pl.setAttribute("points", pts.join(" "));
  pl.setAttribute("fill", "none");
  pl.setAttribute("stroke", "rgba(47,111,79,.55)");
  pl.setAttribute("stroke-width", "7");
  pl.setAttribute("stroke-linecap", "round");
  pl.setAttribute("stroke-linejoin", "round");
  pl.setAttribute("stroke-dasharray", "1 15");
  svg.appendChild(pl);
  cardEl.insertBefore(svg, cardEl.firstChild);
}

function layoutAllSpines() {
  document.querySelectorAll(".trail").forEach(layoutSpine);
}

function buildTrail(parent, items) {
  var trail = el("div", "trail");
  var rest = items, fin = null;
  if (items.length && items[items.length - 1].shape === "shape-banner") {
    rest = items.slice(0, -1);
    fin = items[items.length - 1];
  }
  rest.forEach(function (it, i) {
    var stop = el("div", "stop");
    var dot = el("span", "stop-dot n" + (i + 1), String(i + 1));
    dot.setAttribute("aria-hidden", "true");
    stop.appendChild(dot);
    stop.appendChild(stopCardButton(it));
    trail.appendChild(stop);
  });
  parent.appendChild(trail);
  if (fin) {
    var f = el("div", "final-stop");
    var fdot = el("span", "stop-dot n" + (rest.length + 1), String(rest.length + 1));
    fdot.setAttribute("aria-hidden", "true");
    f.appendChild(fdot);
    f.appendChild(stopCardButton(fin));
    parent.appendChild(f);
  }
  /* Draw once laid out, and again after entrance animations settle
     (badges translate while cascading in, so early centres are off). */
  requestAnimationFrame(function () { layoutSpine(trail); });
  setTimeout(function () { layoutSpine(trail); }, 550);
}

/* ---------- ABC race track: one START → A…Z → FINISH journey ----------
   A serpentine asphalt track is measured after layout, just like the
   home trail spine. DOM order stays A to Z for keyboards and screen
   readers while each visual row reverses to make the next U-turn. */
function raceStopSequence() {
  return ["start"].concat(BOFUR_LESSON_ORDER, ["finish"]);
}

function racePreviousStop(stop) {
  var stops = raceStopSequence();
  var idx = stops.indexOf(stop);
  return idx > 0 ? stops[idx - 1] : "start";
}

function buildRaceTrack(parent, opts) {
  opts = opts || {};
  var target = nextLetter() || "finish";
  var tokenTarget = target;
  var currentStop = racePreviousStop(target);
  var hasLaidOut = false;
  var animationUntil = 0;
  var stopEls = {};

  var track = el("section", "race-track" + (opts.compact ? " compact" : ""));
  track.setAttribute("aria-label", opts.ariaLabel || "ABC race track from A to Z");

  var token = el("div", "race-token");
  token.setAttribute("role", "img");
  token.appendChild(el("span", "race-token-paw"));
  token.appendChild(el("span", "race-token-label", "YOU"));
  track.appendChild(token);

  function tokenLabel(stop) {
    if (stop === "finish") return "Your paw token is at the finish line";
    if (stop === "start") return "Your paw token is at the start line";
    return "Your paw token is at the letter " + stop.toUpperCase();
  }

  function ariaFor(ch, taught, frontier) {
    var state = taught[ch] ? ", learned" : ch === frontier ? ", next to learn" : "";
    return opts.mode === "trace" ? "Trace " + ch + state : "Letter " + ch + state;
  }

  function refreshProgress() {
    var taught = taughtSet();
    var frontier = nextLetter();
    BOFUR_LESSON_ORDER.forEach(function (ch) {
      var stop = stopEls[ch];
      if (!stop) return;
      stop.classList.toggle("taught", !!taught[ch]);
      stop.classList.toggle("next", ch === frontier);
      if (ch === frontier) stop.setAttribute("aria-current", "step");
      else stop.removeAttribute("aria-current");
      if (opts.onPick) {
        var tag = stop.querySelector(".next-tag");
        if (ch === frontier && !tag) stop.appendChild(el("span", "next-tag", "NEXT"));
        if (ch !== frontier && tag) tag.remove();
        stop.setAttribute("aria-label", ariaFor(ch, taught, frontier));
      }
    });
    if (stopEls.finish) stopEls.finish.classList.toggle("reached", !frontier);
    token.setAttribute("aria-label", tokenLabel(tokenTarget));
  }

  var start = el("div", "race-start");
  start.setAttribute("data-race-stop", "start");
  start.setAttribute("aria-label", "Start of the ABC race track");
  start.appendChild(el("span", null, "START"));
  stopEls.start = start;
  track.appendChild(start);

  BOFUR_LESSON_ORDER.forEach(function (ch) {
    var stop;
    if (opts.onPick) {
      stop = el("button", "tile race-stop");
      stop.type = "button";
      stop.appendChild(el("span", null, opts.pair ? ch.toUpperCase() + ch : ch.toUpperCase()));
      stop.onclick = function () { opts.onPick(ch); };
    } else {
      stop = el("span", "race-stop compact-stop", ch.toUpperCase());
    }
    stop.setAttribute("data-race-stop", ch);
    stopEls[ch] = stop;
    track.appendChild(stop);
  });

  var finish = el("div", "race-finish");
  finish.setAttribute("data-race-stop", "finish");
  finish.setAttribute("aria-label", "Finish of the ABC race track");
  finish.appendChild(el("span", null, "FINISH"));
  stopEls.finish = finish;
  track.appendChild(finish);
  refreshProgress();
  parent.appendChild(track);

  function raceColumns() {
    var w = track.clientWidth || parent.clientWidth || 320;
    if (opts.compact) return w >= 620 ? 14 : w >= 430 ? 10 : 7;
    return w >= 700 ? 6 : w >= 500 ? 5 : 4;
  }

  function centreOf(node) {
    var t = track.getBoundingClientRect();
    var b = node.getBoundingClientRect();
    return { x: b.left + b.width / 2 - t.left, y: b.top + b.height / 2 - t.top };
  }

  function placeToken(stop, animate) {
    var node = stopEls[stop];
    if (!node) return;
    var centre = centreOf(node);
    if (!animate) token.classList.add("no-anim");
    token.style.left = centre.x + "px";
    token.style.top = centre.y + "px";
    token.setAttribute("data-token-stop", stop);
    currentStop = stop;
    tokenTarget = stop;
    token.setAttribute("aria-label", tokenLabel(stop));
    if (animate) animationUntil = Date.now() + 1000;
    else {
      void token.offsetWidth;
      token.classList.remove("no-anim");
    }
  }

  function roadLayer(svg, svgNS, d, colour, width, dash) {
    var path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", colour);
    path.setAttribute("stroke-width", width);
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    if (dash) path.setAttribute("stroke-dasharray", dash);
    svg.appendChild(path);
  }

  function layout() {
    if (!track.isConnected) return;
    var cols = raceColumns();
    var sequence = raceStopSequence();
    track.style.gridTemplateColumns = "repeat(" + cols + ", minmax(0, 1fr))";
    sequence.forEach(function (stop, i) {
      var row = Math.floor(i / cols);
      var offset = i % cols;
      stopEls[stop].style.gridColumn = String(row % 2 ? cols - offset : offset + 1);
      stopEls[stop].style.gridRow = String(row + 1);
    });

    var old = track.querySelector(".race-road");
    if (old) old.remove();
    var svgNS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "race-road");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", track.offsetWidth);
    svg.setAttribute("height", track.offsetHeight);
    var points = sequence.map(function (stop) { return centreOf(stopEls[stop]); });
    var d = points.map(function (p, i) {
      return (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1);
    }).join(" ");
    var roadWidth = Math.max(20, Math.min(opts.compact ? 28 : 52,
      stopEls.a.getBoundingClientRect().width * 0.48));
    roadLayer(svg, svgNS, d, "#ffffff", roadWidth + 10, "");
    roadLayer(svg, svgNS, d, "#34424e", roadWidth, "");
    roadLayer(svg, svgNS, d, "#ffffff", Math.max(3, roadWidth * 0.1), "14 13");
    track.insertBefore(svg, track.firstChild);

    if (!hasLaidOut) {
      hasLaidOut = true;
      var firstTarget = tokenTarget;
      placeToken(racePreviousStop(firstTarget), false);
      setTimeout(function () {
        if (track.isConnected) placeToken(firstTarget, true);
      }, 220);
      if (opts.focusToken) {
        later(function () {
          var r = token.getBoundingClientRect();
          if (r.top < 70 || r.bottom > window.innerHeight - 30) {
            token.scrollIntoView({ block: "center", behavior: "smooth" });
          }
        }, 900);
      }
    } else if (Date.now() < animationUntil) {
      placeToken(tokenTarget, true);
    } else {
      placeToken(currentStop, false);
    }
  }

  function moveTo(stop) {
    tokenTarget = stop;
    refreshProgress();
    if (hasLaidOut) placeToken(stop, true);
  }

  track._layoutRaceTrack = layout;
  requestAnimationFrame(layout);
  setTimeout(layout, 550);
  return { element: track, layout: layout, moveTo: moveTo, refresh: refreshProgress };
}

function layoutAllRaceTracks() {
  document.querySelectorAll(".race-track").forEach(function (track) {
    if (track._layoutRaceTrack) track._layoutRaceTrack();
  });
}

/* ---------- home: continue, trail 1–4, star jar, real Bofur ---------- */
function renderHome() {
  var next = nextLetter();
  if (store.stars === 0 && store.taught.length === 0) {
    bofurSay("Hello! I am Bofur and I'm here to help you learn to read, write, and sound out words. Pick any section and let's learn!", { clips: ["ui-hello"] });
  } else if (next) {
    bofurSay("Welcome back, superstar! Shall we learn the letter " +
      next.toUpperCase() + " next? It says " + BOFUR_LETTERS[next].say + "!",
      { clips: ["ui-continue-" + next] });
  } else {
    bofurSay("Welcome back! You learned every letter. Bofur is bursting with pride!", { clips: ["ui-all-learned"] });
  }

  var cont = el("div", "continue-card");
  var contText = el("div");
  if (next) {
    contText.appendChild(el("h2", null,
      store.taught.length === 0 ? "Start with Bofur!" : "Continue with Bofur!"));
    contText.appendChild(el("p", null, "Next letter: " + next.toUpperCase() + next +
      " — " + BOFUR_LETTERS[next].say + " · " + store.taught.length + " of 26 learned"));
  } else {
    contText.appendChild(el("h2", null, "You did it — every letter!"));
    contText.appendChild(el("p", null, "All 26 letters learned. Tap to see your star certificate!"));
  }
  cont.appendChild(contText);
  cont.appendChild(makeBtn(next ? "Let's go!" : "My stars!", "btn go", function () {
    if (next) go("letter", next); else go("stars");
  }));
  screen.appendChild(cont);

  var c = card("Where shall we go?", "sun");
  buildTrail(c, [
    { view: "sounds", shape: "shape-circle", title: "Letter Sounds",
      blurb: "Hear every letter, step by step!",
      meta: store.taught.length + " of 26 learned", motif: "paw" },
    { view: "blend", shape: "shape-arch", title: "Blend It",
      blurb: "Three sounds become a word!",
      meta: knownWords().length + " words unlocked", motif: "bone" },
    { view: "trace", shape: "shape-blob", title: "Tracing",
      blurb: "Draw any letter, free practice!",
      meta: "finger or stylus", motif: "pencil" },
    { view: "games", shape: "shape-banner", title: "Games with Bofur",
      blurb: "Play with what you learned!",
      meta: store.stars + " stars won", motif: "house" }
  ]);
  var hint = el("p", "lede", "Follow the trail from 1 to 4: sounds, blending, tracing, games.");
  c.appendChild(hint);

  var jarCard = card("Anya's star jar", "frost flat");
  var jar = el("div", "star-jar");
  if (store.stars === 0) {
    jar.appendChild(el("p", "jar-empty", "Your jar is empty for now — earn your first star with the letter " + (next ? next.toUpperCase() : "A") + "!"));
  } else {
    var starsEl = el("div", "jar", new Array(Math.min(store.stars, 60) + 1).join("★"));
    starsEl.setAttribute("aria-label", store.stars + " stars");
    jar.appendChild(starsEl);
    jar.appendChild(el("p", null, store.stars === 1 ? "1 shiny star!" : store.stars + " shiny stars!"));
  }
  jarCard.appendChild(jar);
  var jarRow = el("div", "btn-row");
  jarRow.appendChild(makeBtn("Star certificate", "btn btn-small water", function () { go("stars"); }));
  jarCard.appendChild(jarRow);

  var meet = card("Meet the real Bofur", "flat");
  var row = el("div", "meet-row");
  [
    ["bofur-happy.jpg", "center 35%", "Bofur the corgi loafing on the couch"],
    ["bofur-star.jpg", "center 65%", "Bofur upside down and happy"],
    ["bofur-try.jpg", "center 48%", "Bofur resting his head on shoes"]
  ].forEach(function (p, photoIdx) {
    var im = el("img", "meet-photo");
    im.src = "assets/bofur/" + p[0];
    im.style.objectPosition = p[1];
    im.alt = p[2];
    im.loading = "lazy";
    im.onerror = function () { im.remove(); };
    im.onclick = function () { chime("pop"); bofurSay("That's the real me! " + p[2] + ".", { force: true, clips: ["ui-photo-" + (photoIdx + 1)] }); };
    row.appendChild(im);
  });
  meet.appendChild(row);
  meet.appendChild(el("p", "lede", "Tap a photo to hear about the real Bofur!"));
}

/* ---------- sounds board: one ABC race track ---------- */
function renderSounds() {
  var next = nextLetter();
  bofurSay("Tap a letter to hear its sound! Race around the ABC track — your paw token is waiting at the next letter!", { clips: ["ui-sounds-intro"] });
  var c = card("Letter Sounds", "frost");
  c.appendChild(el("p", "lede", next ?
    "Ready, set, read! Your paw token is waiting at " + next.toUpperCase() + "." :
    "You made it to the finish line — every letter learned!"));
  buildRaceTrack(c, {
    mode: "learn",
    pair: true,
    focusToken: true,
    onPick: function (ch) { go("letter", ch); }
  });
  var note = el("p", "unlock-note", knownWords().length + " words unlocked for blending and games.");
  c.appendChild(note);
  backHome(c);
}

/* ---------- letter detail: Hear it → Say it → Trace it → Earn it ---------- */
function renderLetter(ch) {
  if (!BOFUR_LETTERS[ch]) { go("sounds"); return; }
  var L = BOFUR_LETTERS[ch];
  store.lastLetter = ch;
  saveProgress();
  var sk = skill(ch);
  bofurSay("This is " + ch.toUpperCase() + ". It says " + L.say +
    ". Tap the big letter, tap the word, then trace them both!",
    { clips: ["ui-letter-intro-" + ch] });
  var c = card("The letter " + ch.toUpperCase() + ch, "frost");
  var orderIdx = BOFUR_LESSON_ORDER.indexOf(ch);
  var progressLine = el("p", "progress-line", "Sound " + (orderIdx + 1) +
    " of 26 on the ABC race track · " + store.taught.length + " learned");
  c.appendChild(progressLine);
  var raceTrack = buildRaceTrack(c, {
    compact: true,
    ariaLabel: "Your ABC race track progress"
  });

  var steps = el("div", "step-paws");
  steps.setAttribute("aria-label", "Three steps to learn this letter");
  var stepEls = {};
  [["heard", "1 · Hear it"], ["word", "2 · Say the word"], ["traced", "3 · Trace it"]].forEach(function (s) {
    var p = el("span", "step-paw" + (sk[s[0]] ? " done" : ""), (sk[s[0]] ? "✓ " : "🐾 ") + s[1]);
    stepEls[s[0]] = p;
    steps.appendChild(p);
  });
  c.appendChild(steps);
  function refreshSteps() {
    var s2 = skill(ch);
    stepEls.heard.className = "step-paw" + (s2.heard ? " done" : "");
    stepEls.heard.textContent = (s2.heard ? "✓ " : "🐾 ") + "1 · Hear it";
    stepEls.word.className = "step-paw" + (s2.word ? " done" : "");
    stepEls.word.textContent = (s2.word ? "✓ " : "🐾 ") + "2 · Say the word";
    stepEls.traced.className = "step-paw" + (s2.traced ? " done" : "");
    stepEls.traced.textContent = (s2.traced ? "✓ " : "🐾 ") + "3 · Trace it";
  }

  var big = makeBtn(ch.toUpperCase() + " " + ch, "big-letter", function () {
    sayLetterSound(ch);
    markSkill(ch, "heard");
    refreshSteps();
  }, "Hear the sound of " + ch);
  c.appendChild(big);

  var w = el("button", "word-card");
  w.type = "button";
  var img = el("img");
  img.src = "assets/bofur/word-" + L.word.replace(/[^a-z]/g, "") + ".png";
  img.alt = "";
  img.onerror = function () {
    img.remove();
    var g = el("span", "glyph", L.glyph);
    g.setAttribute("aria-hidden", "true");
    w.insertBefore(g, w.firstChild);
  };
  w.appendChild(img);
  w.appendChild(el("span", null, L.word));
  w.setAttribute("aria-label", "Example word: " + L.word);
  w.onclick = function () {
    sayWord(L.word, L.wordSay);
    markSkill(ch, "word");
    refreshSteps();
  };
  c.appendChild(w);
  c.appendChild(el("p", "letter-note", ch.toUpperCase() + " says " + L.sound + " — like the start of " + L.word + "."));

  c.appendChild(el("h3", null, "Now trace both with your finger or stylus — big and little!"));
  var trace = buildTracer(c, ch, {
    passRatio: 0.55,
    award: false,
    onPass: function () {
      markSkill(ch, "traced");
      refreshSteps();
      bofurSay("Beautiful tracing! Now tap I learned it!", { force: true, clips: ["ui-letter-traced"] });
      chime("star");
    },
    onClear: function () { go("letter", ch); }
  });

  var already = taughtSet()[ch];
  var row = el("div", "btn-row");
  var doneBtn = makeBtn(already ? "I know this one!" : "I learned it!", "btn go", function () {
    if (!taughtSet()[ch]) {
      var wordsBefore = knownWords().length;
      store.taught.push(ch);
      ["heard", "word", "traced"].forEach(function (k) { skill(ch)[k] = true; });
      saveProgress();
      progressLine.textContent = "Sound " + (orderIdx + 1) +
        " of 26 on the ABC race track · " + store.taught.length + " learned";
      var next = nextLetter();
      raceTrack.moveTo(next || "finish");
      var unlocked = knownWords().length > wordsBefore;
      if (next) {
        var clips = ["ui-learned-" + ch];
        var msg = "Yay! " + ch.toUpperCase() + " is yours now! ";
        if (unlocked) { clips.push("ui-unlocked-words"); msg += "You unlocked new words to read! "; }
        clips.push("ui-next-up-" + next);
        awardStar(msg + "Next up: " + next.toUpperCase() + "!", clips);
      } else {
        awardStar("WOW! You learned every single letter! Bofur is bursting with pride!", ["ui-every-letter"]);
        confetti(24);
      }
      later(function () { go(next ? "letter" : "stars", next || undefined); }, 1600);
    } else {
      var nxt = nextLetter();
      bofurSay("You already know " + ch.toUpperCase() + ". Superstar!", { force: true, clips: ["ui-known-" + ch] });
      later(function () { go(nxt ? "letter" : "sounds", nxt || undefined); }, 1300);
    }
  });
  row.appendChild(doneBtn);
  /* Gentle prev/next along the path — no dead ends for little fingers. */
  if (orderIdx > 0) {
    row.appendChild(makeBtn("‹ " + BOFUR_LESSON_ORDER[orderIdx - 1].toUpperCase(),
      "btn ghost btn-small", function () { go("letter", BOFUR_LESSON_ORDER[orderIdx - 1]); }, "Previous letter"));
  }
  if (orderIdx < BOFUR_LESSON_ORDER.length - 1) {
    row.appendChild(makeBtn(BOFUR_LESSON_ORDER[orderIdx + 1].toUpperCase() + " ›",
      "btn ghost btn-small", function () { go("letter", BOFUR_LESSON_ORDER[orderIdx + 1]); }, "Next letter"));
  }
  c.appendChild(row);
  void trace;
  backHome(c);
}

/* Shared tracer widget: canvas + crayons + paw meter + watch/clear. */
var currentCrayon = "#2f8f5b";
function buildTracer(parent, text, opts) {
  opts = opts || {};
  var wrap = el("div", "trace-wrap");
  var canvas = el("canvas");
  canvas.id = "trace-canvas";
  canvas.setAttribute("aria-label", "Tracing area for " + text);
  wrap.appendChild(canvas);
  parent.appendChild(wrap);

  var tools = el("div", "trace-tools");
  var crayons = el("div", "crayons");
  crayons.setAttribute("role", "group");
  crayons.setAttribute("aria-label", "Choose a crayon colour");
  [["green", "#2f8f5b", "Green crayon"], ["blue", "#2b7fb8", "Blue crayon"],
   ["berry", "#e05353", "Berry crayon"]].forEach(function (cc) {
    var b = el("button", "crayon " + cc[0]);
    b.type = "button";
    b.setAttribute("aria-label", cc[2]);
    b.setAttribute("aria-pressed", currentCrayon === cc[1] ? "true" : "false");
    b.onclick = function () {
      currentCrayon = cc[1];
      crayons.querySelectorAll(".crayon").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", "true");
      chime("pop");
    };
    crayons.appendChild(b);
  });
  tools.appendChild(crayons);

  var meter = el("div", "paw-meter");
  meter.appendChild(el("span", null, "🐾"));
  var track = el("div", "track");
  var fill = el("div", "fill");
  track.appendChild(fill);
  meter.appendChild(track);
  var meterText = el("span", null, "Start tracing!");
  meter.appendChild(meterText);
  tools.appendChild(meter);
  parent.appendChild(tools);

  var row = el("div", "btn-row");
  row.appendChild(makeBtn("Watch Bofur", "btn water btn-small", function () { traceDemo(canvas, text); }));
  if (opts.onClear) {
    row.appendChild(makeBtn("Try again", "btn ghost btn-small", opts.onClear));
  }
  parent.appendChild(row);

  startTracer(canvas, text, {
    onPass: opts.onPass,
    passRatio: opts.passRatio,
    award: opts.award !== false,
    onProgress: function (ratio) {
      fill.style.width = Math.round(ratio * 100) + "%";
      meterText.textContent = ratio >= 1 ? "You did it!" :
        ratio >= 0.6 ? "Almost there!" : ratio > 0 ? "Keep going!" : "Start tracing!";
    }
  });
  return { canvas: canvas };
}

/* ---------- word workshop: Blend It, then Spell It ---------- */
var blendState = { word: null };
var sessionWins = { blend: 0, spell: 0, bubbles: 0, first: 0, feed: 0, traceword: 0 };

function roundDots(parent, count) {
  var dots = el("div", "round-dots");
  dots.setAttribute("aria-label", count + " wins this visit");
  for (var i = 0; i < Math.min(count, 10); i++) dots.appendChild(el("span", "dot on"));
  parent.appendChild(dots);
}

function lockedWordsCard(c, message, clip) {
  bofurSay(message, { clips: clip ? [clip] : null });
  var firstStops = BOFUR_LESSON_ORDER.slice(0, 6);
  c.appendChild(el("p", "lede", "Bofur needs the first stops on the race track — " +
    firstStops.join(", ") + " make your first words!"));
  var grid = el("div", "btn-row");
  firstStops.forEach(function (ch) {
    var done = taughtSet()[ch];
    grid.appendChild(makeBtn(ch.toUpperCase() + ch, "btn btn-small " + (done ? "go" : ""),
      function () { go("letter", ch); }, "Learn letter " + ch));
  });
  c.appendChild(grid);
  backHome(c);
}

function renderBlend() {
  var c = card("Blend It", "grass");
  var words = knownWords();
  if (words.length === 0) return lockedWordsCard(c, "Learn A, B, C, D and E first, then we can build words!", "ui-locked-blend");
  if (!blendState.word || words.indexOf(blendState.word) === -1) blendState.word = pick(words);
  var w = blendState.word;
  bofurSay("Tap each sound, then sweep them together. Like Bofur sniffing a trail!", { clips: ["ui-blend-intro"] });

  var hero = el("div", "word-hero");
  var glyph = el("span", "glyph", w.glyph);
  glyph.setAttribute("aria-hidden", "true");
  hero.appendChild(glyph);
  hero.appendChild(el("div", "hint", w.hint));
  c.appendChild(hero);

  var said = w.sounds.map(function () { return false; });
  var boxes = el("div", "sound-boxes");
  boxes.setAttribute("role", "group");
  boxes.setAttribute("aria-label", "Sounds in the word " + w.word);
  var boxEls = [];
  w.sounds.forEach(function (ch, i) {
    var chip = makeBtn(ch, "box", function () {
      said[i] = true;
      sayLetterSound(ch);
      chip.classList.add("said");
      chime("pop");
      updateSweep();
    }, "Sound " + ch);
    boxEls.push(chip);
    boxes.appendChild(chip);
  });
  c.appendChild(boxes);

  var sweepLine = el("div", "sweep-line");
  var sweepFill = el("div", "fill");
  sweepLine.appendChild(sweepFill);
  sweepLine.setAttribute("aria-hidden", "true");
  c.appendChild(sweepLine);
  function updateSweep() {
    var n = said.filter(Boolean).length;
    sweepFill.style.width = Math.round(n / said.length * 100) + "%";
  }

  var row = el("div", "btn-row");
  row.appendChild(makeBtn("Sweep it: " + w.word, "btn water", function () {
    if (said.every(Boolean)) {
      sweepFill.style.width = "100%";
      boxEls.forEach(function (b) { b.classList.add("right"); });
      sessionWins.blend++;
      awardStar("You read " + w.word + "! Clever pup!",
        ["ui-read-lead", "word-" + w.word, "ui-clever"]);
      blendState.word = null;
      later(function () { go("blend"); }, 1400);
    } else {
      gentleTry("First tap every sound, then sweep! Sniff, sniff, sniff… then whoosh!", ["ui-blend-try"]);
    }
  }));
  row.appendChild(makeBtn("Now spell it", "btn", function () { go("spell"); }));
  row.appendChild(makeBtn("New word", "btn ghost btn-small", function () {
    blendState.word = null; go("blend");
  }));
  c.appendChild(row);
  c.appendChild(el("p", "unlock-note", words.length + (words.length === 1 ? " word" : " words") + " to play with. Learn more letters to unlock more!"));
  roundDots(c, sessionWins.blend);
  backHome(c);
}

var spellState = { word: null };
function renderSpell() {
  var c = card("Spell It", "grass");
  var words = knownWords();
  if (words.length === 0) return lockedWordsCard(c, "Learn a few sounds first, then we spell!", "ui-locked-spell");
  if (!spellState.word || words.indexOf(spellState.word) === -1) spellState.word = pick(words);
  var w = spellState.word;
  bofurSay("Bofur says: " + w.word + ". Build it with the sound tiles!",
    { clips: ["ui-bofur-says", "word-" + w.word, "ui-build-it"] });

  var hero = el("div", "word-hero");
  var glyph = el("span", "glyph", w.glyph);
  glyph.setAttribute("aria-hidden", "true");
  hero.appendChild(glyph);
  hero.appendChild(makeBtn("Hear the word", "btn water btn-small", function () { sayWord(w.word); }));
  c.appendChild(hero);

  var built = [];
  var boxes = el("div", "sound-boxes");
  var boxEls = [];
  w.sounds.forEach(function (_, i) {
    var slot = el("div", "box empty", "?");
    slot.setAttribute("aria-label", "Sound " + (i + 1) + " of " + w.sounds.length);
    boxEls.push(slot);
    boxes.appendChild(slot);
  });
  c.appendChild(boxes);

  /* Tiles: the word's sounds plus up to two distractor sounds she knows.
     Tap a tile → fills the next box. Tap Undo → last tile pops back. */
  var extra = sample(store.taught.filter(function (ch) {
    return w.sounds.indexOf(ch) === -1;
  }), 2);
  var pool = shuffle(w.sounds.concat(extra));
  var used = pool.map(function () { return false; });
  var opts = el("div", "sound-chips");
  var tileEls = [];
  pool.forEach(function (ch, ti) {
    var t = makeBtn(ch, "chip", function () {
      if (used[ti] || built.length >= w.sounds.length) return;
      used[ti] = true;
      t.disabled = true;
      sayLetterSound(ch);
      built.push({ ch: ch, tile: ti });
      refreshBoxes();
      if (built.length === w.sounds.length) checkSpelling();
    }, "Use sound " + ch);
    tileEls.push(t);
    opts.appendChild(t);
  });
  c.appendChild(opts);

  function refreshBoxes(state) {
    boxEls.forEach(function (b, i) {
      var has = built[i];
      b.textContent = has ? has.ch : "?";
      b.className = "box" + (has ? " filled" : " empty") +
        (state === "right" && has ? " right" : state === "wrong" && has ? " wrong" : "");
    });
  }
  function checkSpelling() {
    var ok = w.sounds.every(function (ch, i) { return built[i] && built[i].ch === ch; });
    if (ok) {
      refreshBoxes("right");
      sessionWins.spell++;
      awardStar("You spelled " + w.word + "! Bofur is wagging!",
        ["ui-spelled-lead", "word-" + w.word, "ui-wagging"]);
      spellState.word = null;
      later(function () { go("spell"); }, 1400);
    } else {
      refreshBoxes("wrong");
      gentleTry("Good try! Listen again and build it slowly. " + w.hint,
        ["ui-spell-try-lead", "ui-hint-" + w.word, "word-" + w.word]);
      later(function () {
        built.forEach(function (b) { used[b.tile] = false; tileEls[b.tile].disabled = false; });
        built = [];
        refreshBoxes();
      }, 1500);
    }
  }

  var row = el("div", "btn-row");
  row.appendChild(makeBtn("Undo", "btn ghost btn-small", function () {
    var last = built.pop();
    if (last) { used[last.tile] = false; tileEls[last.tile].disabled = false; refreshBoxes(); }
  }));
  row.appendChild(makeBtn("New word", "btn ghost btn-small", function () {
    spellState.word = null; go("spell");
  }));
  row.appendChild(makeBtn("Blend instead", "btn ghost btn-small", function () { go("blend"); }));
  c.appendChild(row);
  roundDots(c, sessionWins.spell);
  backHome(c);
}

/* ---------- tracing section (free practice) ---------- */
function renderTraceMenu() {
  bofurSay("Pick any letter to practice. There is no wrong way to draw here!", { clips: ["ui-trace-menu"] });
  var c = card("Tracing", "sun");
  c.appendChild(el("p", "lede", "Take a practice lap! Green stops are learned, and your paw token shows what comes next."));
  buildRaceTrack(c, {
    mode: "trace",
    onPick: function (ch) { go("traceOne", ch); }
  });
  backHome(c);
}

function renderTraceOne(ch) {
  if (!BOFUR_LETTERS[ch]) { go("trace"); return; }
  bofurSay("Draw the big " + ch.toUpperCase() + " and the little " + ch + ", any way you like. Bofur is watching!", { clips: ["ui-draw-" + ch] });
  var c = card("Trace " + ch.toUpperCase() + " " + ch, "sun");
  c.appendChild(el("p", "letter-note", BOFUR_LETTERS[ch].say + " · " + BOFUR_LETTERS[ch].action));
  buildTracer(c, ch, {
    onClear: function () { go("traceOne", ch); },
    onPass: function () { markSkill(ch, "traced"); }
  });
  var row = el("div", "btn-row");
  row.appendChild(makeBtn("All letters", "btn ghost btn-small", function () { go("trace"); }));
  row.appendChild(makeBtn("Learn " + ch.toUpperCase(), "btn btn-small water", function () { go("letter", ch); }));
  c.appendChild(row);
  backHome(c);
}

/* ---------- special words: ANYA, MOM, DAD ---------- */
var NAME_WORDS = { anya: ["a", "n", "y", "a"], mom: ["m", "o", "m"], dad: ["d", "a", "d"] };
var nameState = { word: "anya", done: false };

function renderName() {
  var shown = nameState.word.toUpperCase().split("").join(" ");
  var pretty = nameState.word[0].toUpperCase() + nameState.word.slice(1);
  if (nameState.done) {
    bofurSay("You wrote " + shown + "! Bofur is doing happy spins!", { clips: ["ui-wrote-name-" + nameState.word] });
    var done = card("You wrote " + nameState.word.toUpperCase() + "!", "sun");
    /* Display the word whole (no sounded-out gaps): spaced letters at
       letter-page size burst the paw pad for 3–4 letter words. The
       word/len classes shrink the type so MOM, DAD, and ANYA all sit
       inside the pad. Speech keeps the spaced "shown" form. */
    var big = el("div", "big-letter static word len" + nameState.word.length,
      nameState.word.toUpperCase());
    done.appendChild(big);
    var row = el("div", "btn-row");
    row.appendChild(makeBtn("Write it again", "btn go", function () {
      nameState.done = false; go("name", nameState.word);
    }));
    row.appendChild(makeBtn("Star certificate", "btn water btn-small", function () { go("stars"); }));
    done.appendChild(row);
    backHome(done);
    return;
  }
  bofurSay("Trace the whole word: " + shown + "!",
    { clips: ["ui-trace-name-" + nameState.word, "word-" + nameState.word] });
  var c = card("Write " + nameState.word.toUpperCase(), "sun");
  c.appendChild(el("p", "lede", NAME_WORDS[nameState.word].map(function (ch) {
    return ch.toUpperCase() + " says " + BOFUR_LETTERS[ch].sound;
  }).join(" · ")));
  buildTracer(c, nameState.word, {
    passRatio: 0.5,
    onClear: function () { go("name", nameState.word); },
    onPass: function () { nameState.done = true; go("name", nameState.word); }
  });
  var row2 = el("div", "btn-row");
  row2.appendChild(makeBtn("Hear it", "btn water btn-small", function () {
    playClip("word-" + nameState.word, pretty);
  }));
  c.appendChild(row2);
  backHome(c);
}

/* ---------- games menu + four games (taught content, no fail states) ---------- */
function renderGames() {
  var c = card("Games with Bofur", "berry");
  if (store.taught.length === 0) {
    bofurSay("Learn a letter first, then we play! Bofur loves games.", { clips: ["ui-games-locked"] });
    c.appendChild(el("p", "lede", "Games unlock as Bofur teaches you. Start with letter sounds!"));
    c.appendChild(makeBtn("Learn sounds", "btn go", function () { go("sounds"); }));
    backHome(c);
    return;
  }
  bofurSay("You learned " + store.taught.length + (store.taught.length === 1 ? " letter" : " letters") + "! Pick a game, superstar!", { clips: ["ui-count-" + store.taught.length] });
  var words = knownWords();
  var onsets = firstSounds();
  buildTrail(c, [
    { view: "bubbles", shape: "shape-circle", title: "Pop the Sound",
      blurb: "Pop the letter that says the sound!", open: true },
    { view: "first", shape: "shape-arch", title: "First Sound",
      blurb: "Hear a word — what sound starts it?", open: onsets.length >= 2 },
    { view: "feed", shape: "shape-blob", title: "Feed Bofur",
      blurb: "Hear a word — feed Bofur the right bone!", open: words.length >= 2 },
    { view: "traceword", shape: "shape-banner", title: "Trace the Word",
      blurb: "A surprise word appears — trace the whole thing!", open: words.length >= 1 }
  ]);
  c.appendChild(el("p", "stars", "Stars: " + store.stars));
  backHome(c);
}

var bubbleState = { target: null };
function renderBubbles() {
  var c = card("Pop the Sound", "berry");
  var pool = store.taught.slice();
  if (pool.length === 0) { go("games"); return; }
  if (!bubbleState.target || pool.indexOf(bubbleState.target) === -1) bubbleState.target = pick(pool);
  var target = bubbleState.target;
  bofurSay("Pop the bubble that says " + BOFUR_LETTERS[target].say + "!",
    { clips: ["ui-pop-find-lead", "ui-say-" + target, "letter-" + target] });
  var opts = shuffle([target].concat(sample(pool, Math.min(2, pool.length - 1), target)));
  var row = el("div", "bubble-row");
  opts.forEach(function (ch) {
    var b = makeBtn(ch.toUpperCase(), "bubble", function () {
      if (ch === target) {
        b.classList.add("pop");
        sessionWins.bubbles++;
        awardStar("POP! That was " + ch.toUpperCase() + "! Great ears!",
          ["ui-pop-lead", "ui-lettername-" + ch, "ui-great-ears"]);
        bubbleState.target = null;
        later(function () { go("bubbles"); }, 1400);
      } else {
        b.classList.remove("wobble"); void b.offsetWidth; b.classList.add("wobble");
        bofurSay("That one says " + BOFUR_LETTERS[ch].say + ". Find " + BOFUR_LETTERS[target].say + "!",
          { force: true, clips: ["ui-that-says-lead", "ui-say-" + ch, "ui-find-lead", "ui-say-" + target] });
      }
    }, "Letter " + ch);
    row.appendChild(b);
  });
  c.appendChild(row);
  var btns = el("div", "btn-row");
  btns.appendChild(makeBtn("Hear it again", "btn btn-small water", function () { sayLetterSound(target); }));
  btns.appendChild(makeBtn("Action hint", "btn btn-small ghost", function () {
    bofurSay(BOFUR_LETTERS[target].action, { force: true, clips: ["ui-action-" + target] });
  }));
  c.appendChild(btns);
  roundDots(c, sessionWins.bubbles);
  backHome(c);
}

var feedState = { word: null };
function renderFeed() {
  var c = card("Feed Bofur", "berry");
  var words = knownWords();
  if (words.length < 2) return lockedWordsCard(c, "Bofur needs at least two words to choose from. Keep learning sounds!", "ui-locked-feed");
  if (!feedState.word || words.indexOf(feedState.word) === -1) feedState.word = pick(words);
  var target = feedState.word;
  bofurSay("Bofur is hungry for this word: " + target.word + ". " + target.hint + " Which bone is it?",
    { clips: ["ui-hungry-lead", "word-" + target.word, "ui-hint-" + target.word, "ui-which-bone"] });
  var hero = el("div", "word-hero");
  var glyph = el("span", "glyph", target.glyph);
  glyph.setAttribute("aria-hidden", "true");
  hero.appendChild(glyph);
  hero.appendChild(makeBtn("Hear it again", "btn btn-small water", function () { sayWord(target.word); }));
  c.appendChild(hero);
  var opts = shuffle([target].concat(sample(words, 2, target)));
  var row = el("div", "bone-row");
  opts.forEach(function (w) {
    var b = makeBtn(w.word, "bone-btn", function () {
      if (w === target) {
        b.classList.add("eaten");
        sessionWins.feed++;
        awardStar("Yum! Bofur gobbled up " + w.word + "!",
          ["ui-gobbled-lead", "word-" + w.word]);
        feedState.word = null;
        later(function () { go("feed"); }, 1400);
      } else {
        gentleTry("That bone says " + w.word + ". Bofur wants " + target.word + "!",
          ["ui-bone-says-lead", "word-" + w.word, "ui-wants-lead", "word-" + target.word]);
      }
    }, "Bone that says " + w.word);
    row.appendChild(b);
  });
  c.appendChild(row);
  roundDots(c, sessionWins.feed);
  backHome(c);
}

var firstState = { word: null };
function renderFirstSound() {
  var c = card("First Sound", "berry");
  var onsets = firstSounds();
  if (onsets.length < 2) return lockedWordsCard(c, "Bofur needs more words before this game opens. Keep learning sounds!", "ui-locked-first");
  var words = knownWords();
  if (!firstState.word || words.indexOf(firstState.word) === -1) firstState.word = pick(words);
  var target = firstState.word;
  bofurSay("Listen: " + target.word + ". " + target.hint + " What sound does it START with?",
    { clips: ["ui-listen-lead", "word-" + target.word, "ui-hint-" + target.word, "ui-what-start"] });
  var hero = el("div", "word-hero");
  var glyph = el("span", "glyph", target.glyph);
  glyph.setAttribute("aria-hidden", "true");
  hero.appendChild(glyph);
  hero.appendChild(el("div", "word-big", "? " + target.word.slice(1)));
  hero.appendChild(makeBtn("Hear it again", "btn btn-small water", function () { sayWord(target.word); }));
  c.appendChild(hero);
  var opts = shuffle([target.sounds[0]].concat(sample(onsets, 2, target.sounds[0])));
  var row = el("div", "bubble-row");
  opts.forEach(function (ch) {
    var b = makeBtn(ch.toUpperCase(), "bubble", function () {
      if (ch === target.sounds[0]) {
        b.classList.add("pop");
        sessionWins.first++;
        awardStar(target.word[0].toUpperCase() + target.word.slice(1) + " starts with " + ch.toUpperCase() + "! Sharp ears!",
          ["word-" + target.word, "ui-starts-with-" + ch]);
        firstState.word = null;
        later(function () { go("first"); }, 1400);
      } else {
        b.classList.remove("wobble"); void b.offsetWidth; b.classList.add("wobble");
        bofurSay("That is the " + BOFUR_LETTERS[ch].say + " sound. But " + target.word + " starts with…?",
          { force: true, clips: ["ui-that-is-lead", "ui-say-" + ch, "ui-sound-tail", "ui-but-lead", "word-" + target.word, "ui-starts-q"] });
      }
    }, "Starts with " + ch);
    row.appendChild(b);
  });
  c.appendChild(row);
  roundDots(c, sessionWins.first);
  backHome(c);
}

var traceWordState = { word: null };
function renderTraceWord() {
  var c = card("Trace the Word", "berry");
  var words = knownWords();
  if (words.length === 0) return lockedWordsCard(c, "Learn a few sounds first, then we trace whole words!", "ui-locked-traceword");
  if (!traceWordState.word || words.indexOf(traceWordState.word) === -1) traceWordState.word = pick(words);
  var w = traceWordState.word;
  bofurSay("A surprise word! Trace the whole word: " + w.word + "! " + w.hint,
    { clips: ["ui-surprise-lead", "word-" + w.word, "ui-hint-" + w.word] });
  var hero = el("div", "word-hero");
  var glyph = el("span", "glyph", w.glyph);
  glyph.setAttribute("aria-hidden", "true");
  hero.appendChild(glyph);
  c.appendChild(hero);
  buildTracer(c, w.word, {
    passRatio: 0.35,
    onPass: function () {
      sessionWins.traceword++;
      traceWordState.word = null;
      go("traceword");
    }
  });
  var row = el("div", "btn-row");
  row.appendChild(makeBtn("Hear it", "btn water btn-small", function () { sayWord(w.word); }));
  row.appendChild(makeBtn("New word", "btn ghost btn-small", function () {
    traceWordState.word = null; go("traceword");
  }));
  c.appendChild(row);
  roundDots(c, sessionWins.traceword);
  backHome(c);
}

/* ---------- star certificate ---------- */
function renderStars() {
  bofurSay("Look how far you've come! Bofur made you a certificate!", { clips: ["ui-stars"] });
  var c = card("Star certificate", "sun");
  var cert = el("div", "certificate");
  cert.appendChild(el("p", null, "★ Super Reader ★"));
  cert.appendChild(el("div", "cert-name", "ANYA"));
  cert.appendChild(el("p", "lede", store.taught.length + " of 26 letters learned · " +
    knownWords().length + " words to read"));
  cert.appendChild(el("div", "cert-stars",
    store.stars === 0 ? "Your first star is waiting!" :
    new Array(Math.min(store.stars, 40) + 1).join("★")));
  cert.appendChild(el("p", null, store.stars === 1 ? "1 star" : store.stars + " stars"));
  if (!nextLetter()) cert.appendChild(el("p", "lede", "Every letter learned — amazing work!"));
  c.appendChild(cert);
  var row = el("div", "btn-row");
  row.appendChild(makeBtn("Print certificate", "btn btn-small water", function () { window.print(); }));
  var next = nextLetter();
  if (next) row.appendChild(makeBtn("Learn " + next.toUpperCase() + " next", "btn btn-small go",
    function () { go("letter", next); }));
  c.appendChild(row);
  backHome(c);
}

/* ---------- grown-ups corner (small, honest, reset-guarded) ---------- */
function renderGrownups() {
  bofurSay("Hello, grown-ups! Here's how Anya is doing.", { silent: true });
  document.getElementById("bofur-speech").textContent = "Hello, grown-ups! Here's how Anya is doing.";
  var c = card("Grown-ups corner", "frost flat");
  c.appendChild(el("p", "grown-note", "Progress lives only on this device (offline by design: no accounts, no ads). " +
    store.taught.length + " of 26 letters learned · " + store.stars + " stars · " +
    knownWords().length + " decodable words unlocked."));
  var next = nextLetter();
  c.appendChild(el("p", "grown-note", next ?
    "Next on the race track: " + next.toUpperCase() + next + " (" + BOFUR_LETTERS[next].say + ")." :
    "All 26 letters learned — time to celebrate!"));

  var table = el("table", "grown-table");
  var head = el("tr");
  ["Letter", "Heard", "Word", "Traced", "Learned"].forEach(function (h) {
    head.appendChild(el("th", null, h));
  });
  table.appendChild(head);
  var t = taughtSet();
  BOFUR_LESSON_ORDER.forEach(function (ch) {
    var s = skill(ch);
    var tr = el("tr");
    var tdL = el("td");
    var link = makeBtn(ch.toUpperCase() + ch, "btn btn-small ghost", function () { go("letter", ch); },
      "Open letter " + ch);
    link.classList.add("grown-letter");
    tdL.appendChild(link);
    tdL.appendChild(el("span", null, " " + BOFUR_LETTERS[ch].word));
    tr.appendChild(tdL);
    [s.heard, s.word, s.traced, !!t[ch]].forEach(function (on, i) {
      var td = el("td");
      var pip = el("span", "pip" + (on ? " on" : ""));
      pip.setAttribute("aria-label", on ? "done" : "not yet");
      td.appendChild(pip);
      td.appendChild(el("span", null, on ? "Yes" : "—"));
      tr.appendChild(td);
    });
    table.appendChild(tr);
  });
  c.appendChild(table);

  c.appendChild(el("h3", null, "Bofur's voice"));
  c.appendChild(el("p", "grown-note", "Bofur speaks with his own voice, made for him " +
    "and saved as clips in assets/audio/ — fully offline, no internet needed. " +
    "To swap any sound or word for a family voice, replace that clip with your own " +
    "recording of the same name (letter-s.mp3, word-sun.mp3, …). " +
    "Say pure sounds — “sss” not “suh”. Full list: assets/audio/README.md."));
  var testRow = el("div", "btn-row left");
  testRow.appendChild(makeBtn("Test Bofur's hello", "btn btn-small water", function () {
    playClip("ui-hello", "Hello! I am Bofur and I'm here to help you learn to read, write, and sound out words. Pick any section and let's learn!");
  }));
  testRow.appendChild(makeBtn("Test letter A", "btn btn-small water", function () { sayLetterSound("a"); }));
  testRow.appendChild(makeBtn("Test word: apple", "btn btn-small water", function () { sayWord("apple"); }));
  c.appendChild(testRow);

  c.appendChild(el("h3", null, "Reset"));
  c.appendChild(el("p", "grown-note", "Start fresh only if you mean it — stars on this device will be cleared."));
  var resetRow = el("div", "btn-row left");
  var armed = false;
  var resetBtn = makeBtn("Reset all progress", "btn btn-small berry", function () {
    if (!armed) {
      armed = true;
      resetBtn.textContent = "Tap again to really reset";
      setTimeout(function () { armed = false; resetBtn.textContent = "Reset all progress"; }, 4000);
      return;
    }
    store.taught = []; store.stars = 0; store.skills = {}; store.lastLetter = null;
    blendState.word = spellState.word = feedState.word = firstState.word = traceWordState.word = bubbleState.target = null;
    saveProgress();
    go("home");
  });
  resetRow.appendChild(resetBtn);
  c.appendChild(resetRow);
  backHome(c);
}

/* ---------- tracer engine (forgiving, no stroke order) ----------
   Each guide is sampled into a coarse grid; any stroke cell (finger
   OR stylus via Pointer Events) within the guide counts. Single
   letters show big and little together (Aa), one shared pass over
   the pair; words keep their casing. Quarters must all be visited,
   so a partial scribble cannot pass. */
/* Authored writing strokes, one designed centreline path per glyph
   (not a font outline). Coordinates live in a 100x120 box: cap top
   y=14, x-height top y=40, baseline y=88, descenders to y=112.
   Each stroke's first point is exactly where its start dot goes,
   and stroke order here is the order Watch Bofur draws in. */
function arcPts(cx, cy, rx, ry, a0, a1) {
  var steps = Math.max(4, Math.round(Math.abs(a1 - a0) / 12));
  var pts = [];
  for (var i = 0; i <= steps; i++) {
    var rad = (a0 + (a1 - a0) * i / steps) * Math.PI / 180;
    pts.push([cx + rx * Math.cos(rad), cy + ry * Math.sin(rad)]);
  }
  return pts;
}
function joinSegs(segs) {
  var out = [];
  segs.forEach(function (seg) {
    seg.forEach(function (pt) {
      var last = out[out.length - 1];
      if (!last || Math.abs(last[0] - pt[0]) > 0.6 || Math.abs(last[1] - pt[1]) > 0.6) out.push(pt);
    });
  });
  return out;
}
var LETTER_STROKES = {
  A: [[[18, 88], [50, 14], [82, 88]], [[33, 63], [67, 63]]],
  B: [[[28, 14], [28, 88]], joinSegs([[[28, 14], [46, 14]], arcPts(46, 32, 19, 18, -90, 90), [[30, 50], [48, 50]], arcPts(48, 69, 21, 19, -90, 90), [[28, 88]]])],
  C: [arcPts(52, 51, 34, 37, -50, -310)],
  D: [[[28, 14], [28, 88]], joinSegs([[[28, 14], [50, 14]], arcPts(50, 51, 34, 37, -90, 90), [[28, 88]]])],
  E: [[[28, 14], [28, 88]], [[28, 14], [74, 14]], [[28, 51], [64, 51]], [[28, 88], [74, 88]]],
  F: [[[28, 14], [28, 88]], [[28, 14], [74, 14]], [[28, 51], [62, 51]]],
  G: [arcPts(52, 51, 34, 37, -50, -315), [[56, 58], [84, 58], [84, 78]]],
  H: [[[28, 14], [28, 88]], [[72, 14], [72, 88]], [[28, 51], [72, 51]]],
  I: [[[50, 14], [50, 88]], [[30, 14], [70, 14]], [[30, 88], [70, 88]]],
  J: [joinSegs([[[76, 14], [76, 70]], arcPts(50, 70, 26, 18, 0, 180), [[22, 60]]]), [[54, 14], [88, 14]]],
  K: [[[28, 14], [28, 88]], [[72, 16], [34, 54]], [[44, 48], [76, 88]]],
  L: [[[30, 14], [30, 88], [74, 88]]],
  M: [[[16, 88], [16, 14], [50, 58], [84, 14], [84, 88]]],
  N: [[[24, 88], [24, 14], [76, 88], [76, 14]]],
  O: [arcPts(50, 51, 32, 37, -90, -450)],
  P: [[[28, 14], [28, 88]], joinSegs([[[28, 14], [48, 14]], arcPts(48, 33, 21, 19, -90, 90), [[28, 52]]])],
  Q: [arcPts(50, 50, 32, 36, -90, -450), [[64, 70], [86, 90]]],
  R: [[[28, 14], [28, 88]], joinSegs([[[28, 14], [48, 14]], arcPts(48, 33, 21, 19, -90, 90), [[28, 52]]]), [[50, 52], [78, 88]]],
  S: [joinSegs([arcPts(52, 32, 24, 18, -55, -260), arcPts(48, 69, 25, 19, -90, 150)])],
  T: [[[20, 14], [80, 14]], [[50, 14], [50, 88]]],
  U: [joinSegs([[[24, 14], [24, 62]], arcPts(50, 62, 26, 26, 180, 0), [[76, 14]]])],
  V: [[[20, 14], [50, 88], [80, 14]]],
  W: [[[12, 14], [28, 88], [50, 34], [72, 88], [88, 14]]],
  X: [[[24, 14], [76, 88]], [[76, 14], [24, 88]]],
  Y: [[[22, 14], [50, 48]], [[78, 14], [50, 48], [50, 88]]],
  Z: [[[24, 14], [76, 14], [24, 88], [76, 88]]],
  a: [joinSegs([[[68, 46], [58, 40], [46, 41], [40, 44]], arcPts(40, 66, 21, 22, -90, -430)]), [[68, 40], [68, 88], [78, 84]]],
  b: [[[30, 14], [30, 88]], arcPts(52, 64, 22, 24, 180, 540)],
  c: [arcPts(52, 64, 26, 24, -50, -310)],
  d: [arcPts(40, 64, 22, 24, -90, -450), [[62, 14], [62, 88]]],
  e: [[[25, 60], [72, 60], [71, 51], [60, 42], [43, 40], [30, 46], [24, 58], [25, 72], [34, 83], [48, 88], [63, 86], [72, 78]]],
  f: [[[68, 22], [58, 15], [46, 16], [42, 28], [42, 88]], [[28, 48], [64, 48]]],
  g: [arcPts(40, 62, 22, 22, -90, -450), [[62, 40], [62, 94], [54, 105], [40, 111], [28, 107], [24, 99]]],
  h: [[[30, 14], [30, 88]], [[30, 60], [30, 46], [40, 40], [54, 42], [62, 52], [62, 88]]],
  i: [[[50, 40], [50, 88]], [[50, 20], [50, 21]]],
  j: [[[62, 40], [62, 94], [54, 105], [40, 111], [28, 107]], [[62, 20], [62, 21]]],
  k: [[[30, 14], [30, 88]], [[66, 42], [36, 64]], [[44, 58], [70, 88]]],
  l: [[[50, 14], [50, 84], [58, 88]]],
  m: [[[18, 40], [18, 88]], [[18, 58], [18, 45], [29, 40], [42, 43], [48, 53], [48, 88]], [[48, 58], [48, 45], [59, 40], [72, 43], [78, 53], [78, 88]]],
  n: [[[28, 40], [28, 88]], [[28, 58], [28, 45], [40, 40], [56, 43], [64, 53], [64, 88]]],
  o: [arcPts(50, 64, 26, 24, -90, -450)],
  p: [[[30, 40], [30, 112]], arcPts(52, 64, 22, 24, 180, 540)],
  q: [arcPts(40, 64, 22, 24, -90, -450), [[62, 40], [62, 104], [68, 111], [78, 109]]],
  r: [[[32, 40], [32, 88]], [[32, 56], [32, 45], [42, 40], [56, 41], [66, 47]]],
  s: [joinSegs([arcPts(52, 52, 20, 12, -55, -260), arcPts(48, 76, 21, 12, -90, 150)])],
  t: [[[50, 22], [50, 82], [56, 88], [66, 86]], [[30, 48], [70, 48]]],
  u: [joinSegs([[[28, 40], [28, 72]], arcPts(49, 72, 21, 16, 180, 0), [[70, 40]]]), [[70, 40], [70, 88]]],
  v: [[[26, 40], [50, 88], [74, 40]]],
  w: [[[14, 40], [28, 88], [50, 52], [72, 88], [86, 40]]],
  x: [[[28, 40], [72, 88]], [[72, 40], [28, 88]]],
  y: [joinSegs([[[28, 40], [28, 72]], arcPts(49, 72, 21, 16, 180, 0), [[70, 40]]]), [[70, 40], [60, 78], [44, 102], [30, 110]]],
  z: [[[28, 40], [72, 40], [28, 88], [72, 88]]]
};

/* Place glyphs: a pair (Aa) shares one baseline; a word lays its
   capital glyph boxes side by side. Returns canvas-space placements. */
function traceLayout(canvas, text) {
  var w = Math.max(320, canvas.offsetWidth * 2);
  var h = 340 * 2;
  var glyphs = text.length === 1
    ? [text.toUpperCase(), text.toLowerCase()]
    : text.toUpperCase().split("");
  var gap = 34;
  var totalW = glyphs.length * 100 + (glyphs.length - 1) * gap;
  var scale = Math.min(w * 0.9 / totalW, h * 0.84 / 120);
  var x0 = (w - totalW * scale) / 2;
  var y0 = (h - 120 * scale) / 2;
  var placements = glyphs.map(function (ch, i) {
    return { ch: ch, x: x0 + i * (100 + gap) * scale, y: y0, scale: scale };
  });
  return { w: w, h: h, scale: scale, placements: placements };
}

function tracePoint(place, pt) {
  return [place.x + pt[0] * place.scale, place.y + pt[1] * place.scale];
}

/* Draw each glyph as one soft road with a dashed centreline, then
   (after sampling, in guideCells) numbered dots on stroke starts. */
function drawTraceGuide(ctx, layout, centerOnly) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  var passes = [
    { width: 12.5, style: "#d7ebfa", dash: [] },
    { width: 3.6, style: "#6fa8d8", dash: [5.2, 4.2] }
  ];
  if (centerOnly) passes = [passes[1]];
  passes.forEach(function (pass) {
    ctx.strokeStyle = pass.style;
    ctx.lineWidth = Math.max(3, pass.width * layout.scale);
    ctx.setLineDash(pass.dash.map(function (d) { return d * layout.scale; }));
    layout.placements.forEach(function (place) {
      (LETTER_STROKES[place.ch] || []).forEach(function (pts) {
        ctx.beginPath();
        pts.forEach(function (pt, i) {
          var p = tracePoint(place, pt);
          if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
        });
        ctx.stroke();
      });
    });
  });
  ctx.setLineDash([]);
}

function drawStartDots(ctx, layout) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  layout.placements.forEach(function (place) {
    var drawnDots = [];
    (LETTER_STROKES[place.ch] || []).forEach(function (pts, i) {
      var p = tracePoint(place, pts[0]);
      var r = Math.max(13, layout.scale * (i ? 3 : 3.6));
      /* Strokes that begin where an earlier one did (B, D, E, P, R)
         nudge their dot a little along the stroke so both numbers
         stay readable instead of stacking into one blob. */
      drawnDots.forEach(function (q) {
        var dx = p[0] - q[0], dy = p[1] - q[1];
        if (dx * dx + dy * dy < r * r * 2.6 && pts.length > 1) {
          var nx = pts[1][0] - pts[0][0], ny = pts[1][1] - pts[0][1];
          var len = Math.sqrt(nx * nx + ny * ny) || 1;
          p = [p[0] + nx / len * r * 1.5, p[1] + ny / len * r * 1.5];
        }
      });
      drawnDots.push(p);
      ctx.beginPath();
      ctx.arc(p[0], p[1], r, 0, 7);
      ctx.fillStyle = "#2f8f5b";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = Math.max(3, layout.scale * 1.1);
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "700 " + Math.round(r * 1.05) + "px 'Baloo 2', sans-serif";
      ctx.fillText(String(i + 1), p[0], p[1] + r * 0.06);
    });
  });
}

function guideCells(canvas, text, cols, rows) {
  var ctx = canvas.getContext("2d");
  var layout = traceLayout(canvas, text);
  canvas.width = layout.w;
  canvas.height = layout.h;
  ctx.clearRect(0, 0, layout.w, layout.h);
  /* Sample only the dashed centreline: the pale road underlay is
     forgiving to draw on, but counting its edge cells would make a
     perfectly-centred trace score barely half. */
  drawTraceGuide(ctx, layout, true);
  var data = ctx.getImageData(0, 0, layout.w, layout.h).data;
  var cells = {};
  var cw = layout.w / cols, chh = layout.h / rows;
  for (var y = 0; y < layout.h; y += 6) {
    for (var x = 0; x < layout.w; x += 6) {
      if (data[(y * layout.w + x) * 4 + 3] > 40) {
        cells[Math.floor(x / cw) + "," + Math.floor(y / chh)] = true;
      }
    }
  }
  ctx.clearRect(0, 0, layout.w, layout.h);
  drawTraceGuide(ctx, layout);
  /* Start dots are painted last, so they are never sampled or required. */
  drawStartDots(ctx, layout);
  return { cells: cells, total: Object.keys(cells).length,
           w: layout.w, h: layout.h, cols: cols, rows: rows, layout: layout };
}

function startTracer(canvas, text, opts) {
  opts = opts || {};
  var isWord = text.length > 1;
  var need = opts.passRatio || (isWord ? 0.5 : 0.55);
  var quadNeed = isWord ? 0.2 : 0.25;
  var COLS = 24, ROWS = 12;
  var finished = false;
  var lastHint = 0;
  var quadOf = {}, quadTotal = [0, 0, 0, 0], quadHit = [0, 0, 0, 0];
  var quadNames = ["top left", "top right", "bottom left", "bottom right"];
  var guide = guideCells(canvas, text, COLS, ROWS);
  (function () {
    var keys = Object.keys(guide.cells);
    if (!keys.length) return;
    var xs = keys.map(function (k) { return +k.split(",")[0]; });
    var ys = keys.map(function (k) { return +k.split(",")[1]; });
    var midX = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    var midY = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
    keys.forEach(function (k) {
      var p = k.split(",");
      var q = (+p[0] > midX ? 1 : 0) + (+p[1] > midY ? 2 : 0);
      quadOf[k] = q;
      quadTotal[q]++;
    });
  })();
  var ctx = canvas.getContext("2d");
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  var hit = {};
  var hitCount = 0;
  var drawing = false;
  var lastPt = null;

  function coverage() { return guide.total > 0 ? hitCount / guide.total : 0; }
  function report() { if (opts.onProgress) opts.onProgress(coverage()); }

  function recordHit(k) {
    if (guide.cells[k] && !hit[k]) {
      hit[k] = true;
      hitCount++;
      quadHit[quadOf[k]]++;
      report();
    }
  }

  function ptAt(ev) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) / r.width * guide.w,
      y: (ev.clientY - r.top) / r.height * guide.h
    };
  }
  /* The crayon is 34px wide, so a point also counts guide cells its
     edge touches — following the dashed centreline should never miss
     a cell the visible crayon plainly covers. */
  function recordPoint(x, y) {
    var cw = guide.w / COLS, chh = guide.h / ROWS;
    var cx = Math.floor(x / cw), cy = Math.floor(y / chh);
    var xs = [cx], ys = [cy];
    if (x - cx * cw < 17) xs.push(cx - 1);
    if ((cx + 1) * cw - x < 17) xs.push(cx + 1);
    if (y - cy * chh < 17) ys.push(cy - 1);
    if ((cy + 1) * chh - y < 17) ys.push(cy + 1);
    xs.forEach(function (xx) {
      ys.forEach(function (yy) { recordHit(xx + "," + yy); });
    });
  }

  /* Smooth crayon: draw a round-capped segment from the last point and
     record every guide cell along it, so fast little fingers still count. */
  function strokeTo(pt) {
    ctx.strokeStyle = currentCrayon;
    ctx.fillStyle = currentCrayon;
    ctx.lineWidth = 34;
    if (!lastPt) {
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 17, 0, 7); ctx.fill();
      recordPoint(pt.x, pt.y);
    } else {
      ctx.beginPath(); ctx.moveTo(lastPt.x, lastPt.y); ctx.lineTo(pt.x, pt.y); ctx.stroke();
      var dx = pt.x - lastPt.x, dy = pt.y - lastPt.y;
      var steps = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / 14));
      for (var i = 1; i <= steps; i++) {
        recordPoint(lastPt.x + dx * i / steps, lastPt.y + dy * i / steps);
      }
    }
    lastPt = pt;
  }

  function quartersDone() {
    for (var q = 0; q < 4; q++) {
      if (quadTotal[q] > 0 && quadHit[q] / quadTotal[q] < quadNeed) return false;
    }
    return true;
  }
  function weakestQuarter() {
    var worst = -1, worstRatio = Infinity;
    for (var q = 0; q < 4; q++) {
      if (quadTotal[q] === 0) continue;
      var r = quadHit[q] / quadTotal[q];
      if (r < worstRatio) { worstRatio = r; worst = q; }
    }
    return worst;
  }

  function finishStroke() {
    drawing = false;
    lastPt = null;
    if (finished) return;
    if (coverage() >= need && quartersDone()) {
      finished = true;
      if (opts.onProgress) opts.onProgress(1);
      if (opts.award !== false) {
        var atom = isWord ? "word-" + text.toLowerCase()
          : "ui-lettername-" + text.toLowerCase();
        awardStar("Beautiful " + text.toUpperCase() + "! Bofur is so proud!",
          ["ui-beautiful-lead", atom, "ui-proud"]);
      }
      if (opts.onPass) {
        var cb = opts.onPass;
        opts.onPass = null;
        /* When the tracer already awarded, keep the celebration beat;
           when it only marked a step, hand back promptly. */
        later(cb, opts.award !== false ? 1300 : 350);
      }
      return;
    }
    var now = Date.now();
    if (coverage() >= 0.2 && now - lastHint > 6000) {
      lastHint = now;
      var wq = weakestQuarter();
      var wratio = wq === -1 ? 1 : quadHit[wq] / Math.max(1, quadTotal[wq]);
      if (wq === -1 || wratio >= 0.15) {
        bofurSay("Good tracing! Almost there — go all the way around!", { clips: ["ui-trace-almost"] });
      } else {
        bofurSay("Good tracing! Don't forget the " + quadNames[wq] + "!", { clips: ["ui-trace-quad-" + wq] });
      }
    }
  }

  canvas.addEventListener("pointerdown", function (ev) {
    drawing = true;
    try { canvas.setPointerCapture(ev.pointerId); } catch (err) {}
    strokeTo(ptAt(ev));
    ev.preventDefault();
  });
  canvas.addEventListener("pointermove", function (ev) {
    if (!drawing || finished) return;
    strokeTo(ptAt(ev));
    ev.preventDefault();
  });
  ["pointerup", "pointercancel"].forEach(function (e) {
    canvas.addEventListener(e, finishStroke);
  });
  canvas.addEventListener("pointerleave", function () { drawing = false; lastPt = null; });
  report();
}

function traceDemo(canvas, text) {
  if (canvas._demoRunning) return;
  canvas._demoRunning = true;
  var ctx = canvas.getContext("2d");
  var snap = null;
  try { snap = ctx.getImageData(0, 0, canvas.width, canvas.height); } catch (err) {}
  var guide = guideCells(canvas, text, 40, 20);
  /* Replay the authored strokes in their written order, lifting the
     paw between strokes (with a brief beat) just like a real pencil. */
  var seq = [];
  guide.layout.placements.forEach(function (place) {
    (LETTER_STROKES[place.ch] || []).forEach(function (pts) {
      var canvasPts = pts.map(function (pt) { return tracePoint(place, pt); });
      seq.push({ p: canvasPts[0], lift: true });
      for (var i = 1; i < canvasPts.length; i++) {
        var a = canvasPts[i - 1], b = canvasPts[i];
        var dist = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
        var steps = Math.max(1, Math.ceil(dist / 9));
        for (var s = 1; s <= steps; s++) {
          seq.push({ p: [a[0] + (b[0] - a[0]) * s / steps,
                          a[1] + (b[1] - a[1]) * s / steps], lift: false });
        }
      }
      for (var pause = 0; pause < 4; pause++) {
        seq.push({ p: canvasPts[canvasPts.length - 1], lift: false });
      }
    });
  });
  if (!seq.length) {
    try { if (snap) ctx.putImageData(snap, 0, 0); } catch (err) {}
    canvas._demoRunning = false;
    return;
  }
  bofurSay("Watch: Bofur's paw traces the whole letter, nice and slow. Now you try!", { clips: ["ui-watch"] });
  ctx.strokeStyle = "#ffc93c";
  ctx.fillStyle = "#ffc93c";
  ctx.lineWidth = Math.max(18, guide.layout.scale * 5.5);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  var shownCount = 0, drawn = 0, prev = null;
  var perTick = Math.max(1, seq.length / 150);
  var timer = setInterval(function () {
    shownCount += perTick;
    while (drawn < seq.length && drawn < Math.floor(shownCount)) {
      var s = seq[drawn];
      if (s.lift || !prev) {
        ctx.beginPath();
        ctx.arc(s.p[0], s.p[1], 15, 0, 7);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(prev[0], prev[1]);
        ctx.lineTo(s.p[0], s.p[1]);
        ctx.stroke();
      }
      prev = s.p;
      drawn++;
    }
    if (drawn >= seq.length) {
      clearInterval(timer);
      setTimeout(function () {
        try { if (snap) ctx.putImageData(snap, 0, 0); } catch (err) {}
        canvas._demoRunning = false;
      }, 900);
    }
  }, 40);
}

/* ---------- boot ---------- */
var GREETINGS = [
  "Woof! Hello, superstar reader!",
  "Bofur believes in you. Tap a game!",
  "Sniff sniff… I smell a reader!",
  "You are doing brilliantly. Keep going!",
  "Tail wags for you! What shall we learn?"
];
var greetIdx = 0;

document.getElementById("bofur-btn").onclick = function () {
  chime("pop");
  bofurSay(GREETINGS[greetIdx % GREETINGS.length],
    { force: true, clips: ["ui-greet-" + (greetIdx % GREETINGS.length + 1)] });
  greetIdx++;
  var home = document.querySelector(".bofur-home");
  home.classList.remove("bounce");
  void home.offsetWidth;
  home.classList.add("bounce");
};
document.getElementById("hear-btn").onclick = function () {
  var text = document.getElementById("bofur-speech").textContent;
  if (lastSayClips) playClips(lastSayClips, text);
  else speak(text);
};
document.getElementById("name-btn").onclick = function () { go("name", "anya"); };
document.getElementById("mom-btn").onclick = function () { go("name", "mom"); };
document.getElementById("dad-btn").onclick = function () { go("name", "dad"); };
document.getElementById("grownups-btn").onclick = function () { go("grownups"); };
document.getElementById("sound-toggle").onclick = function () {
  store.soundOn = !store.soundOn;
  if (!store.soundOn) {
    try { window.speechSynthesis.cancel(); } catch (err) {}
    stopClip();
  }
  this.textContent = store.soundOn ? "Sound: on" : "Sound: off";
  this.setAttribute("aria-pressed", store.soundOn ? "true" : "false");
  saveProgress();
  if (store.soundOn) bofurSay("Sound is on! Bofur can talk again!", { force: true, clips: ["ui-sound-on"] });
};
document.querySelectorAll("#nav [data-go]").forEach(function (b) {
  b.onclick = function () { go(b.getAttribute("data-go")); };
});

loadProgress();
document.getElementById("sound-toggle").textContent = store.soundOn ? "Sound: on" : "Sound: off";
document.getElementById("sound-toggle").setAttribute("aria-pressed", store.soundOn ? "true" : "false");
updateStarPill();
refreshVoices();
try {
  if (window.speechSynthesis && "onvoiceschanged" in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = refreshVoices;
  }
} catch (err) {}
if ("serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").catch(function () { /* server still works without it */ });
  });
}
/* Keep trail spines glued to their badges through resizes, rotations,
   webfont swaps, and late-loading photos. One observer on #screen
   catches every layout shift; the debounced relayout is cheap and
   cannot loop (the SVG is absolutely positioned). */
var spineTimer = null;
function scheduleSpines() {
  clearTimeout(spineTimer);
  spineTimer = setTimeout(function () {
    layoutAllSpines();
    layoutAllRaceTracks();
  }, 120);
}
window.addEventListener("resize", scheduleSpines);
window.addEventListener("orientationchange", scheduleSpines);
window.addEventListener("load", scheduleSpines);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleSpines);
if (window.ResizeObserver) {
  try { new ResizeObserver(scheduleSpines).observe(document.getElementById("screen")); } catch (err) {}
}
routeFromHash();



