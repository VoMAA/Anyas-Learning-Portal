/* Bofur's Learniverse — Shared Interactions, Sound, Star Bursts & Intro */
(function () {
  var INTRO_KEY = 'bofur-learniverse-intro-v1';
  var LEGACY_INTRO_KEY = 'anya-portal-intro-v1'; /* pre-rename key; honoured so the intro does not replay */
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var params = new URLSearchParams(window.location.search || '');

  /* ---- Twinkling ambient stars ---- */
  var twinkleLayer = document.getElementById('twinkle-layer');
  if (twinkleLayer) {
    var spots = [
      [7, 14, 8, true], [19, 44, 6, false], [32, 11, 7, false],
      [44, 52, 6, true], [67, 12, 9, true], [74, 48, 7, false],
      [91, 41, 8, true], [11, 88, 7, false], [48, 92, 6, true],
      [88, 86, 8, false], [58, 37, 6, false], [26, 76, 7, true]
    ];
    spots.forEach(function (s, idx) {
      var dot = document.createElement('span');
      dot.className = 'twinkle-dot' + (s[3] ? ' is-sunny' : '');
      dot.style.left = s[0] + '%';
      dot.style.top = s[1] + '%';
      dot.style.width = s[2] + 'px';
      dot.style.height = s[2] + 'px';
      dot.style.animationDelay = (-(idx * 0.45)).toFixed(2) + 's';
      dot.style.animationDuration = (2.8 + (idx % 3) * 0.8) + 's';
      twinkleLayer.appendChild(dot);
    });
  }

  /* ---- Gentle offline WebAudio chimes ---- */
  var audioCtx = null;
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  var noteIdx = 0;

  function ensureAudio() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) { return null; }
      if (!audioCtx) { audioCtx = new Ctx(); }
      if (audioCtx.state === 'suspended') { audioCtx.resume(); }
      return audioCtx;
    } catch (err) {
      return null;
    }
  }

  function playNote(freq, dur, delay, type, vol) {
    var ctx = ensureAudio();
    if (!ctx) { return; }
    try {
      var now = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(vol || 0.12, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (dur || 0.24));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (dur || 0.24) + 0.03);
    } catch (err) {}
  }

  function playHappyChime() {
    var f = SCALE[noteIdx % SCALE.length];
    noteIdx += 1;
    playNote(f, 0.2, 0, 'triangle', 0.12);
    playNote(f * 1.25, 0.24, 0.06, 'sine', 0.1);
  }

  function playPuppyChirp() {
    playNote(523.25, 0.14, 0, 'triangle', 0.13);
    playNote(783.99, 0.22, 0.08, 'sine', 0.13);
  }

  function playRocketLaunch() {
    playNote(392.0, 0.14, 0, 'triangle', 0.12);
    playNote(523.25, 0.16, 0.07, 'triangle', 0.12);
    playNote(783.99, 0.26, 0.14, 'sine', 0.13);
  }

  function playMoonChime() {
    playNote(880.0, 0.24, 0, 'sine', 0.1);
    playNote(1046.5, 0.34, 0.09, 'sine', 0.11);
  }

  function playCount123() {
    playNote(523.25, 0.16, 0, 'triangle', 0.12);
    playNote(659.25, 0.16, 0.11, 'triangle', 0.12);
    playNote(783.99, 0.26, 0.22, 'sine', 0.13);
  }

  /* ---- Sunny Star Burst ---- */
  var burstLayer = document.getElementById('burst-layer');
  var BURST_TOKENS = ['#FFC93C', '#FF6B6B', '#4ECDC4', '#9B5DE5', '#4EA8FF', '#FFF6E5'];

  function spawnBurst(x, y, count) {
    if (!burstLayer) { return; }
    var n = reducedMotion ? 5 : (count || 10);
    for (var i = 0; i < n; i++) {
      var spark = document.createElement('span');
      var angle = (Math.PI * 2 * i) / n + (Math.random() * 0.35 - 0.17);
      var dist = (reducedMotion ? 26 : 46) + Math.random() * 44;
      spark.className = 'burst-spark' + (i % 2 === 0 ? ' is-big' : '');
      spark.style.left = x + 'px';
      spark.style.top = y + 'px';
      spark.style.background = BURST_TOKENS[(i + noteIdx) % BURST_TOKENS.length];
      spark.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
      spark.style.setProperty('--dy', Math.round(Math.sin(angle) * dist) + 'px');
      spark.style.setProperty('--rot', Math.round(Math.random() * 180 - 90) + 'deg');
      burstLayer.appendChild(spark);
      (function (el) {
        setTimeout(function () {
          if (el.parentNode) { el.parentNode.removeChild(el); }
        }, 680);
      })(spark);
    }
  }

  function burstElement(el, count) {
    var rect = el.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, count);
  }

  function popElement(el) {
    el.classList.remove('is-popped');
    void el.offsetWidth;
    el.classList.add('is-popped');
    setTimeout(function () {
      el.classList.remove('is-popped');
    }, 380);
  }

  /* ---- Sync Phonics stars badge from bofur-progress ---- */
  var starsBadge = document.getElementById('phonics-stars-badge');
  var starsCountEl = document.getElementById('phonics-stars-count');
  if (starsBadge && starsCountEl) {
    try {
      var rawPhonics = window.localStorage.getItem('bofur-progress-v2') || window.localStorage.getItem('bofur-progress');
      if (rawPhonics) {
        var pdata = JSON.parse(rawPhonics);
        var stars = typeof pdata.stars === 'number' && pdata.stars > 0 ? pdata.stars : 0;
        if (stars > 0) {
          starsCountEl.textContent = stars;
          starsBadge.hidden = false;
        }
      }
    } catch (err) {}
  }

  /* ---- Interactive Toys on Home & Placeholders ---- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-toy]'), function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute('data-toy');
      popElement(btn);
      burstElement(btn, 12);
      if (kind === 'bofur') {
        playPuppyChirp();
      } else if (kind === 'rocket') {
        playRocketLaunch();
      } else if (kind === 'moon') {
        playMoonChime();
      } else if (kind === 'counting') {
        playCount123();
      } else {
        playHappyChime();
      }
    });
  });

  /* ---- Planet Destinations: instant squash + sound + burst, then navigate ---- */
  Array.prototype.forEach.call(document.querySelectorAll('.planet-dest, .back-btn'), function (link) {
    link.addEventListener('click', function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) {
        return;
      }
      var href = link.getAttribute('href');
      if (!href) { return; }
      ev.preventDefault();
      popElement(link);
      burstElement(link, 12);
      playHappyChime();
      setTimeout(function () {
        window.location.href = href;
      }, reducedMotion ? 90 : 180);
    });
  });

  /* ---- First-open Bofur & Rocket Intro Video ---- */
  var introOverlay = document.getElementById('intro-overlay');
  var introVideo = document.getElementById('intro-video');
  var introSkip = document.getElementById('intro-skip');

  if (introOverlay && introVideo) {
    var forceIntro = params.get('intro') === '1';
    var skipIntro = params.get('skipIntro') === '1';
    var alreadySeen = false;
    try {
      alreadySeen = window.localStorage.getItem(INTRO_KEY) === '1' ||
        window.localStorage.getItem(LEGACY_INTRO_KEY) === '1';
    } catch (err) {}

    function closeIntro() {
      if (introOverlay.classList.contains('is-hiding')) { return; }
      try {
        window.localStorage.setItem(INTRO_KEY, '1');
      } catch (err) {}
      introOverlay.classList.add('is-hiding');
      try { introVideo.pause(); } catch (err) {}
      setTimeout(function () {
        introOverlay.hidden = true;
      }, 480);
    }

    if (skipIntro || (!forceIntro && (alreadySeen || reducedMotion))) {
      introOverlay.hidden = true;
    } else {
      introOverlay.hidden = false;
      var safetyTimer = setTimeout(closeIntro, 5200);

      introVideo.addEventListener('ended', function () {
        clearTimeout(safetyTimer);
        closeIntro();
      });
      introVideo.addEventListener('error', function () {
        clearTimeout(safetyTimer);
        closeIntro();
      });

      if (introSkip) {
        introSkip.addEventListener('click', function (ev) {
          ev.stopPropagation();
          clearTimeout(safetyTimer);
          popElement(introSkip);
          playHappyChime();
          closeIntro();
        });
      }

      introOverlay.addEventListener('click', function () {
        if (introVideo.muted) {
          introVideo.muted = false;
        } else {
          clearTimeout(safetyTimer);
          closeIntro();
        }
      });

      try {
        var playPromise = introVideo.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {
            clearTimeout(safetyTimer);
            closeIntro();
          });
        }
      } catch (err) {
        clearTimeout(safetyTimer);
        closeIntro();
      }
    }
  }
})();
