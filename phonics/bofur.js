/* Bofur the corgi — a properly drawn cartoon dog, animated on canvas.
   The artwork is one cohesive painted corgi (assets/bofur/source-*.png)
   cut into jointed parts by tools/build_bofur_art.py: torso with a
   closed belly line, head seamed through the neck ruff, stub tail,
   and four painted legs that swing underneath the body, plus whole
   front/rear views so his happy spin is a real turn-around. This
   file is the brain and the motion: a foot-phased trot gait with
   acceleration, spring-lagged head, anticipation/squash jump
   physics, panting, blinking, a talking mouth, and ambient life
   (trotting about, sniffing, the odd hop). His public vocabulary is
   unchanged — window.BofurPup {setMood, celebrate, encourage, greet,
   trick, pantFor, setTalking, el} — and he is purely decorative:
   if anything here fails, app.js carries on without him. Respects
   prefers-reduced-motion by standing still with a smile. */
"use strict";

(function () {
  var ART = window.BOFUR_ART || null;
  var MW = 980, MH = 880, GROUND = 866, HEADROOM = 215;
  var CH = MH + HEADROOM; /* canvas master height; dog drawn at +HEADROOM */

  var stage = null, posEl = null, pup = null, ctx = null;
  var imgs = {}, artReady = false;
  var reduced = false;
  try {
    reduced = !!(window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  } catch (err) {}

  /* ----- state ----- */
  var x = 24;                       /* stage px, same as ever */
  var facingLeft = false;
  var mood = "happy";
  var now = 0;                      /* seconds, engine clock */
  var pantUntil = 0, sniffUntil = 0, talking = false;
  var moodTimer = 0, pantTimer = 0, talkTimer = 0, ambientTimer = 0;
  var greetFlip = false;

  var walk = { active: false, target: 0, speed: 0, cycles: 0, done: null };
  /* Yaw: 0 = profile right, PI/2 = facing Anya (his home stance),
     PI = profile left, 3PI/2 = rear. He rests front-facing, turns
     to profile to trot, and turns back to front when he settles. */
  var FRONT_YAW = Math.PI / 2;
  var currentYaw = FRONT_YAW;
  var turn = null;                  /* {t0, dur, from, delta, to, done} */
  var tiltDir = 1, tiltUntil = 0, nextTiltAt = 4;
  var trickNow = null, trickQueue = [];
  var TRICK_MS = { jump: 920, spin: 980, wave: 1000 };
  var blinkAt = 3 + Math.random() * 2, blinkStart = -1;
  var earTwitchAt = 6 + Math.random() * 5;

  /* spring-lagged head (it follows the body, never glued to it) */
  var headSpring = { x: 0, v: 0 };
  function spring(s, target, k, c, dt) {
    s.v += (k * (target - s.x) - c * s.v) * dt;
    s.x += s.v * dt;
    return s.x;
  }

  function maxX() {
    if (!stage || !posEl) return 0;
    return Math.max(0, stage.clientWidth - posEl.offsetWidth);
  }
  function applyX() {
    if (posEl) posEl.style.transform = "translateX(" + Math.round(x) + "px)";
  }
  function masterPerPx() {
    var w = posEl ? posEl.offsetWidth : 186;
    return MW / Math.max(60, w);
  }

  function syncClasses() {
    if (!pup) return;
    var c = "corgi mood-" + mood;
    if (walk.active) c += " is-walking";
    if (now < pantUntil) c += " is-panting";
    if (talking) c += " is-talking";
    if (now < sniffUntil) c += " is-sniffing";
    if (facingLeft) c += " face-left";
    if (isFrontStance()) c += " stance-front";
    if (trickNow) c += " trick-" + trickNow.name;
    if (pup.className !== c) pup.className = c;
  }

  function setMood(kind, revertMs) {
    mood = (kind === "star" || kind === "try") ? kind : "happy";
    clearTimeout(moodTimer);
    if (revertMs) moodTimer = setTimeout(function () { setMood("happy"); }, revertMs);
    syncClasses();
    if (reduced) renderOnce();
  }

  function pantFor(ms) {
    pantUntil = now + (ms || 2000) / 1000;
    clearTimeout(pantTimer);
    pantTimer = setTimeout(syncClasses, ms || 2000);
    syncClasses();
  }

  /* ----- walking: accelerate, foot-phased trot, brake, turn ----- */
  function stopWalk() {
    if (!walk.active) return;
    walk.active = false;
    walk.speed = 0;
    var cb = walk.done;
    walk.done = null;
    syncClasses();
    if (cb) cb();
  }

  function normYaw(y) {
    y = y % (Math.PI * 2);
    return y < 0 ? y + Math.PI * 2 : y;
  }
  function yawDelta(from, to) {
    var d = normYaw(to) - normYaw(from);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  function liveYaw() {
    if (!turn) return currentYaw;
    var t = Math.min(1, (now - turn.t0) / turn.dur);
    return turn.from + turn.delta * (t * t * (3 - 2 * t));
  }
  function isFrontStance() {
    return !turn && !walk.active &&
      Math.abs(yawDelta(currentYaw, FRONT_YAW)) < 0.01;
  }

  function turnTo(target, done) {
    if (reduced) {
      currentYaw = target;
      facingLeft = Math.abs(yawDelta(target, Math.PI)) < 0.01;
      syncClasses();
      if (done) done();
      return;
    }
    var from = liveYaw();
    var d = yawDelta(from, target);
    if (Math.abs(d) < 0.01) { currentYaw = target; if (done) done(); return; }
    turn = {
      t0: now, from: from, delta: d, to: target,
      dur: 0.26 + 0.30 * Math.abs(d) / (Math.PI / 2),
      done: done || null
    };
  }

  function walkTo(target, done) {
    if (!pup || reduced) { if (done) done(); return; }
    target = Math.max(0, Math.min(maxX(), target));
    if (Math.abs(target - x) < 6) { if (done) done(); return; }
    stopWalk();
    var goLeft = target < x;
    facingLeft = goLeft;
    var needed = goLeft ? Math.PI : 0;
    var begin = function () {
      walk.active = true;
      walk.target = target;
      walk.speed = 0;
      walk.startCycles = walk.cycles;
      walk.done = done || null;
      syncClasses();
    };
    if (Math.abs(yawDelta(liveYaw(), needed)) > 0.01) turnTo(needed, begin);
    else begin();
  }

  function stepWalk(dt) {
    if (!walk.active) return;
    var dist = walk.target - x;
    var dir = dist > 0 ? 1 : -1;
    var cruise = 60;                              /* stage px/s */
    var brake = (walk.speed * walk.speed) / (2 * 240);
    var want = Math.abs(dist) <= brake + 2 ? 14 : cruise;
    var accel = 260 * dt;
    walk.speed = Math.max(0, Math.min(cruise,
      walk.speed + (want > walk.speed ? accel : -accel * 1.6)));
    var move = dir * walk.speed * dt;
    if (Math.abs(move) >= Math.abs(dist)) {
      var trotted = walk.cycles - (walk.startCycles || 0);
      x = walk.target;
      applyX();
      stopWalk();
      if (trotted > 0.9) pantFor(1700);
      turnTo(FRONT_YAW, null);   /* settle facing Anya, front-on */
      return;
    }
    x += move;
    applyX();
    walk.cycles += Math.abs(move) * masterPerPx() / 196;
  }

  /* ----- tricks ----- */
  function runNextTrick() {
    if (trickNow || !trickQueue.length) return;
    var name = trickQueue.shift();
    if (!pup || reduced) { runNextTrick(); return; }
    stopWalk();
    if (name === "spin") { trickNow = { name: name, t0: now, dur: TRICK_MS.spin / 1000, spin: true }; }
    else trickNow = { name: name, t0: now, dur: (TRICK_MS[name] || 800) / 1000 };
    syncClasses();
  }
  function trick(name) {
    if (!TRICK_MS[name]) return;
    trickQueue.push(name);
    runNextTrick();
  }
  function stepTricks() {
    if (trickNow && now - trickNow.t0 >= trickNow.dur) {
      trickNow = null;
      syncClasses();
      runNextTrick();
    }
    if (turn && now - turn.t0 >= turn.dur) {
      var cb = turn.done;
      currentYaw = normYaw(turn.to);
      if (Math.abs(yawDelta(currentYaw, Math.PI)) < 0.01) facingLeft = true;
      else if (Math.abs(yawDelta(currentYaw, 0)) < 0.01) facingLeft = false;
      turn = null;
      syncClasses();
      if (cb) cb();
    }
  }

  /* ----- ambient life ----- */
  function scheduleAmbient() {
    clearTimeout(ambientTimer);
    if (reduced) return;
    ambientTimer = setTimeout(ambient, 5000 + Math.random() * 6000);
  }
  function ambient() {
    if (document.hidden) { scheduleAmbient(); return; }
    if (walk.active || trickNow || trickQueue.length || turn) {
      ambientTimer = setTimeout(ambient, 2500);
      return;
    }
    var roll = Math.random();
    if (!talking && roll < 0.55) {
      walkTo(Math.random() * maxX(), scheduleAmbient);
      if (!walk.active && !turn) scheduleAmbient();
    } else if (roll < 0.75) {
      pantFor(2200);
      scheduleAmbient();
    } else if (roll < 0.9) {
      sniffUntil = now + 0.8;
      syncClasses();
      scheduleAmbient();
    } else {
      trick("jump");
      scheduleAmbient();
    }
  }

  /* ----- pose: one coherent body plan per frame (master units) ----- */
  var LEG_DEFS = [
    { id: "backFar", off: 0 },
    { id: "frontFar", off: 0.5 },
    { id: "backNear", off: 0.5 },
    { id: "frontNear", off: 0 }
  ];

  function legPose(cycles, off) {
    var A = 0.32;
    var p = cycles + off;
    p = p - Math.floor(p);
    if (p < 0.55) return { ang: A * (1 - 2 * (p / 0.55)), lift: 0 };
    var q = (p - 0.55) / 0.45;
    var e = q * q * (3 - 2 * q);
    return { ang: -A + 2 * A * e, lift: Math.sin(q * Math.PI) * 11 };
  }

  function computePose(dt) {
    var P = {
      leg: {}, bodyY: 0, pitch: 0, headTarget: 0, headY: 0, headX: 0,
      tail: 0, airY: 0, squashX: 1, squashY: 1, yaw: currentYaw,
      front: false, frontSway: 0, frontPawAng: 0, frontPawLift: 0,
      blink: 0, tongue: 0, talkFlap: 0, closedEye: mood === "star"
    };
    LEG_DEFS.forEach(function (l) { P.leg[l.id] = { ang: 0, lift: 0 }; });

    var panting = now < pantUntil;
    var breathHz = panting ? 2.6 : 0.42;
    P.squashY = 1 + (panting ? 0.008 : 0.005) * Math.sin(now * breathHz * 6.283);
    P.bodyY = -2.2 * Math.sin(now * 2.2);
    P.headTarget = 0.018 * Math.sin(now * 1.6 + 1);
    P.headY = 2.4 * Math.sin(now * 2.2 + 0.8);
    P.tail = Math.sin(now * (panting || mood === "star" ? 15 : 6.5)) *
      (mood === "try" ? 0.15 : panting || mood === "star" ? 0.32 : 0.21);
    if (panting) P.tongue = 1;
    if (mood === "try") P.headTarget += -0.13;
    if (now < sniffUntil) { P.headTarget += 0.07; P.headX = 7; P.headY += 5; }
    if (talking) {
      P.talkFlap = 0.55 + 0.45 * Math.sin(now * 52);
      P.headTarget += 0.02 * Math.sin(now * 9);
    }
    if (blinkStart > 0) {
      var bp = (now - blinkStart) / 0.16;
      if (bp >= 1) blinkStart = -1;
      else P.blink = Math.sin(bp * Math.PI);
    }

    if (walk.active || turn) {
      var cyc = walk.cycles;
      if (turn && !walk.active) cyc = now * 2.4;  /* shuffle feet while turning */
      LEG_DEFS.forEach(function (l) { P.leg[l.id] = legPose(cyc, l.off); });
      P.bodyY = -6 * Math.abs(Math.sin(cyc * 6.283)) - 1;
      P.pitch = 0.018 * Math.sin(cyc * 6.283 + 0.8);
      P.headTarget += -0.03 * Math.sin(cyc * 6.283 + 1.6) - P.pitch * 0.7;
      P.headY = 3 * Math.sin(cyc * 6.283 + 1.1);
    }

    if (trickNow && trickNow.name === "jump") {
      var t = (now - trickNow.t0) / trickNow.dur;
      if (t < 0.18) {
        var k = t / 0.18;
        P.squashY = 1 - 0.075 * k; P.squashX = 1 + 0.045 * k;
        P.airY = 10 * k; P.pitch = -0.025 * k;
        LEG_DEFS.forEach(function (l) {
          P.leg[l.id].ang = (l.id.indexOf("front") === 0 ? -0.13 : 0.13) * k;
        });
      } else if (t < 0.76) {
        var k2 = (t - 0.18) / 0.58;
        P.airY = -145 * 4 * k2 * (1 - k2);
        P.squashY = 1 + 0.035 * Math.sin(k2 * Math.PI);
        P.squashX = 1 - 0.02 * Math.sin(k2 * Math.PI);
        P.pitch = -0.09 + 0.16 * k2;
        LEG_DEFS.forEach(function (l) {
          P.leg[l.id].ang = (l.id.indexOf("front") === 0 ? 0.52 : -0.44) *
            Math.sin(k2 * Math.PI);
          P.leg[l.id].lift = 14 * Math.sin(k2 * Math.PI);
        });
      } else {
        var k3 = (t - 0.76) / 0.24;
        P.squashY = 1 - 0.065 * Math.sin(k3 * Math.PI);
        P.squashX = 1 + 0.04 * Math.sin(k3 * Math.PI);
        P.airY = 4 * Math.sin(k3 * Math.PI);
      }
      P.headTarget += -P.pitch * 0.7;
      P.tongue = Math.max(P.tongue, 0.7);
    }
    if (trickNow && trickNow.name === "wave") {
      var tw = (now - trickNow.t0) / trickNow.dur;
      var env = Math.sin(Math.min(1, tw) * Math.PI);
      P.leg.frontNear.ang = (-0.85 + 0.20 * Math.sin(now * 34)) * env;
      P.leg.frontNear.lift = 16 * env;
      P.frontPawAng = (-0.78 + 0.22 * Math.sin(now * 34)) * env;
      P.frontPawLift = 14 * env;
      P.headTarget += -0.08 * env;
    }
    if (trickNow && trickNow.spin) {
      var ts = (now - trickNow.t0) / trickNow.dur;
      var ease = ts * ts * (3 - 2 * ts);
      P.yaw = currentYaw + ease * Math.PI * 2;
      P.airY = -46 * Math.sin(ts * Math.PI);
      var shuf = now * 3.2;
      LEG_DEFS.forEach(function (l) { P.leg[l.id] = legPose(shuf, l.off); });
      P.tongue = Math.max(P.tongue, 0.8);
    }
    if (turn) {
      var tt = Math.min(1, (now - turn.t0) / turn.dur);
      var te = tt * tt * (3 - 2 * tt);
      P.yaw = turn.from + turn.delta * te;
    }

    /* Front-facing home stance: curious head tilts, listening
       tilts while he talks, a happy sway while he pants. */
    P.front = !turn && !(trickNow && trickNow.spin) &&
      Math.abs(yawDelta(P.yaw, FRONT_YAW)) < 0.01;
    if (P.front) {
      var tilt = now < tiltUntil ? tiltDir * 0.21 : 0;
      if (mood === "try") tilt = -0.22;
      if (talking) tilt += 0.12 * Math.tanh(Math.sin(now * 1.5) * 2.2);
      if (now < sniffUntil) tilt += 0.12;
      P.headTarget = tilt;
      P.headY = 2.2 * Math.sin(now * 2.2 + 0.8) + (now < sniffUntil ? 5 : 0);
      P.frontSway = panting || mood === "star"
        ? 0.020 * Math.sin(now * 13)
        : 0.006 * Math.sin(now * 2.2);
      if (trickNow && trickNow.name === "jump") {
        P.frontPawAng = 0.3 * Math.sin(Math.min(1,
          Math.max(0, (now - trickNow.t0) / trickNow.dur)) * Math.PI);
      }
    }

    P.head = spring(headSpring, P.headTarget, 95, 15, Math.max(dt, 0.001));
    return P;
  }

  /* ----- rendering ----- */
  function part(name) { return ART.parts[name]; }

  function drawPart(name, pivX, pivY, ang, dy) {
    var im = imgs[name], meta = part(name);
    if (!im || !meta) return;
    ctx.save();
    ctx.translate(pivX, pivY + (dy || 0));
    ctx.rotate(ang || 0);
    ctx.drawImage(im, meta.x - pivX, meta.y - pivY, meta.w, meta.h);
    ctx.restore();
  }

  function drawTongueAndEye(P) {
    var eye = ART.eye, mouth = ART.mouth;
    if (P.tongue > 0 || P.talkFlap > 0) {
      var flap = P.talkFlap > 0 ? P.talkFlap : 1;
      var bob = P.talkFlap > 0 ? 0 : 3.5 * Math.sin(now * 10);
      ctx.save();
      ctx.translate(mouth[0], mouth[1] + bob);
      ctx.scale(1.22, 1.22 * (0.55 + 0.45 * flap) * (P.tongue > 0 ? 1 : 0.7));
      ctx.beginPath();
      ctx.ellipse(2, 3, 17, 8, -0.15, 0, 7);
      ctx.fillStyle = "#7a3b2e";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.quadraticCurveTo(20, 4, 19, 30);
      ctx.quadraticCurveTo(17, 47, 2, 48);
      ctx.quadraticCurveTo(-13, 47, -14, 29);
      ctx.closePath();
      var grad = ctx.createLinearGradient(0, 0, 0, 48);
      grad.addColorStop(0, "#f6a3ae");
      grad.addColorStop(1, "#ee8296");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "#cf7285";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, 10);
      ctx.quadraticCurveTo(3, 26, 2, 40);
      ctx.strokeStyle = "#e0778f";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
    var lid = P.closedEye ? 1 : P.blink;
    if (lid > 0.02) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(eye[0], eye[1], 26, 30, 0, 0, 7);
      ctx.clip();
      var g2 = ctx.createLinearGradient(0, eye[1] - 30, 0, eye[1] + 30);
      g2.addColorStop(0, "#eab06a");
      g2.addColorStop(1, "#d99a55");
      ctx.fillStyle = g2;
      ctx.fillRect(eye[0] - 28, eye[1] - 32, 56, 62 * lid + 2);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(eye[0], eye[1] - 28 + 58 * lid, 23, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.strokeStyle = "#3a2d24";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.stroke();
    }
  }

  function drawHead(P) {
    var piv = ART.pivots.head;
    ctx.save();
    ctx.translate(piv[0] + P.headX, piv[1] + P.headY);
    ctx.rotate(P.head);
    ctx.translate(-piv[0], -piv[1]);
    var meta = part("head");
    ctx.drawImage(imgs.head, meta.x, meta.y, meta.w, meta.h);
    drawTongueAndEye(P);
    ctx.restore();
  }

  function drawFrontFace(P) {
    if (P.tongue > 0 || P.talkFlap > 0) {
      var flap = P.talkFlap > 0 ? P.talkFlap : 1;
      var bob = P.talkFlap > 0 ? 0 : 3.5 * Math.sin(now * 10);
      var m = ART.frontMouth;
      ctx.save();
      ctx.translate(m[0], m[1] + bob);
      ctx.scale(1.15, 1.15 * (0.55 + 0.45 * flap) * (P.tongue > 0 ? 1 : 0.65));
      ctx.beginPath();
      ctx.ellipse(0, 2, 20, 9, 0, 0, 7);
      ctx.fillStyle = "#7a3b2e";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-17, 0);
      ctx.quadraticCurveTo(17, 2, 15, 34);
      ctx.quadraticCurveTo(13, 52, 0, 53);
      ctx.quadraticCurveTo(-13, 52, -15, 33);
      ctx.closePath();
      var grad = ctx.createLinearGradient(0, 0, 0, 53);
      grad.addColorStop(0, "#f6a3ae");
      grad.addColorStop(1, "#ee8296");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "#cf7285";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(1, 30, 0, 44);
      ctx.strokeStyle = "#e0778f";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
    var lid = P.closedEye ? 1 : P.blink;
    if (lid > 0.02) {
      ART.frontEyes.forEach(function (eye) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(eye[0], eye[1], 30, 34, 0, 0, 7);
        ctx.clip();
        var g2 = ctx.createLinearGradient(0, eye[1] - 34, 0, eye[1] + 34);
        g2.addColorStop(0, "#eab06a");
        g2.addColorStop(1, "#d99a55");
        ctx.fillStyle = g2;
        ctx.fillRect(eye[0] - 32, eye[1] - 36, 64, 70 * lid + 2);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(eye[0], eye[1] - 31 + 64 * lid, 26, 0.2 * Math.PI, 0.8 * Math.PI);
        ctx.strokeStyle = "#3a2d24";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.stroke();
      });
    }
  }

  /* Front-facing home stance: torso, waving paw, tilting head. */
  function drawFront(P) {
    ctx.save();
    ctx.translate(490, GROUND);
    ctx.rotate(P.frontSway || 0);
    ctx.scale(P.squashX, P.squashY);
    ctx.translate(-490, -GROUND);
    var tm = part("frontTorso");
    ctx.drawImage(imgs.frontTorso, tm.x, tm.y, tm.w, tm.h);
    drawPart("frontPaw", ART.pivots.frontPaw[0], ART.pivots.frontPaw[1],
             P.frontPawAng || 0, -(P.frontPawLift || 0));
    var piv = ART.pivots.frontHead;
    ctx.save();
    ctx.translate(piv[0] + P.headX, piv[1] + P.headY);
    ctx.rotate(P.head);
    ctx.translate(-piv[0], -piv[1]);
    var hm = part("frontHead");
    ctx.drawImage(imgs.frontHead, hm.x, hm.y, hm.w, hm.h);
    drawFrontFace(P);
    ctx.restore();
    ctx.restore();
  }

  function viewFor(yaw) {
    var d = ((yaw * 180 / Math.PI) % 360 + 360) % 360;
    if (d < 50 || d >= 310) return { kind: "profile", flip: false, d: d };
    if (d < 130) return { kind: "front", flip: false, d: d };
    if (d < 230) return { kind: "profile", flip: true, d: d };
    return { kind: "rear", flip: false, d: d };
  }

  function render(dt) {
    if (!ctx || !artReady) return;
    var P = computePose(dt);
    var scale = pup.width / MW;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pup.width, pup.height);
    ctx.scale(scale, scale);
    ctx.translate(0, HEADROOM);

    var view = viewFor(P.yaw);
    var yawSquash = 1;
    if ((trickNow && trickNow.spin) || turn) {
      /* apparent width while turning: profile narrows toward
         edge-on, front/rear widen as they come square to camera */
      var f = view.kind === "profile" ? Math.abs(Math.cos(P.yaw))
                                      : Math.abs(Math.sin(P.yaw));
      yawSquash = Math.max(0.34, f);
    }
    var air = Math.max(0, -P.airY);
    var shadowW = (view.kind === "profile" ? 330 : 190) * yawSquash;
    ctx.fillStyle = "rgba(36,49,58," + Math.max(0.05, 0.16 - air * 0.00045) + ")";
    ctx.beginPath();
    ctx.ellipse(490, GROUND + 16, shadowW - air * 0.35, 17 - air * 0.02, 0, 0, 7);
    ctx.fill();

    ctx.save();
    ctx.translate(490, 0);
    ctx.scale(yawSquash, 1);
    ctx.translate(-490, 0);
    ctx.translate(0, P.bodyY + P.airY);

    if (P.front) {
      drawFront(P);
      ctx.restore();
      return;
    }

    if (view.kind !== "profile") {
      var meta = part(view.kind);
      ctx.drawImage(imgs[view.kind], meta.x, meta.y, meta.w, meta.h);
      ctx.restore();
      return;
    }

    ctx.save();
    if (view.flip) {
      ctx.translate(490, 0);
      ctx.scale(-1, 1);
      ctx.translate(-490, 0);
    }
    /* body pitch about mid-body, squash anchored at the feet */
    ctx.translate(470, 600);
    ctx.rotate(P.pitch);
    ctx.translate(-470, -600);

    for (var i = 0; i < LEG_DEFS.length; i++) {
      var l = LEG_DEFS[i];
      var lp = P.leg[l.id];
      var piv = ART.pivots[l.id];
      drawPart(l.id, piv[0], piv[1], lp.ang, -lp.lift);
    }
    ctx.save();
    ctx.translate(490, GROUND);
    ctx.scale(P.squashX, P.squashY);
    ctx.translate(-490, -GROUND);
    var tm = part("torso");
    ctx.drawImage(imgs.torso, tm.x, tm.y, tm.w, tm.h);
    ctx.restore();

    drawPart("tail", ART.pivots.tail[0], ART.pivots.tail[1], P.tail, 0);
    drawHead(P);
    ctx.restore();
    ctx.restore();
  }

  var rafId = 0, lastTs = 0;
  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    var dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    now += dt;
    if (blinkStart < 0 && now >= blinkAt) {
      blinkStart = now;
      blinkAt = now + 2.6 + Math.random() * 3;
    }
    if (now >= earTwitchAt) {
      headSpring.v += 1.6;                 /* a little ear/head flick */
      earTwitchAt = now + 6 + Math.random() * 6;
    }
    if (isFrontStance() && now >= nextTiltAt && now >= tiltUntil) {
      tiltDir = Math.random() < 0.5 ? -1 : 1;   /* curious corgi tilt */
      tiltUntil = now + 1.4 + Math.random() * 0.9;
      nextTiltAt = tiltUntil + 3.5 + Math.random() * 5;
    }
    stepWalk(dt);
    stepTricks();
    render(dt);
    syncClasses();
  }
  function startLoop() {
    if (rafId || reduced) return;
    lastTs = 0;
    rafId = requestAnimationFrame(loop);
  }
  function stopLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }
  function renderOnce() {
    if (artReady) render(0.016);
  }

  function fitCanvas() {
    if (!pup) return;
    var w = pup.clientWidth || 186;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    pup.width = Math.round(w * dpr);
    pup.height = Math.round(w * (CH / MW) * dpr);
    if (reduced) renderOnce();
  }

  function init() {
    stage = document.querySelector(".bofur-stage");
    posEl = document.getElementById("bofur-pos");
    pup = document.getElementById("bofur-pup");
    if (!stage || !posEl || !pup || !ART) return;
    ctx = pup.getContext ? pup.getContext("2d") : null;
    if (!ctx) return;
    x = Math.round(maxX() / 2);   /* start centred in his grass */
    applyX();
    fitCanvas();

    var names = Object.keys(ART.parts);
    var loaded = 0;
    names.forEach(function (name) {
      var im = new Image();
      im.onload = im.onerror = function () {
        imgs[name] = im;
        if (++loaded === names.length) {
          artReady = true;
          pup.style.background = "none";
          renderOnce();
          if (!reduced) {
            setTimeout(function () { trick("jump"); }, 650);
            scheduleAmbient();
            startLoop();
          }
        }
      };
      im.src = "assets/bofur/" + ART.parts[name].file;
    });

    window.addEventListener("resize", function () {
      stopWalk();
      x = Math.max(0, Math.min(maxX(), x));
      applyX();
      fitCanvas();
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopWalk();
        clearTimeout(ambientTimer);
        stopLoop();
      } else {
        scheduleAmbient();
        startLoop();
      }
    });
  }

  window.BofurPup = {
    setMood: function (kind) { setMood(kind); },
    trick: trick,
    pantFor: pantFor,
    el: function () { return pup; },
    setTalking: function (on) {
      talking = !!on;
      clearTimeout(talkTimer);
      if (on) {
        talkTimer = setTimeout(function () {
          talking = false;
          syncClasses();
        }, 12000);
      }
      syncClasses();
      if (reduced) renderOnce();
    },
    celebrate: function () {
      setMood("star", 4200);
      pantFor(3200);
      trick("jump");
      trick("spin");
      trick("jump");
    },
    encourage: function () {
      setMood("try", 3200);
      trick("wave");
    },
    greet: function () {
      setMood("happy");
      pantFor(1700);
      greetFlip = !greetFlip;
      trick(greetFlip ? "jump" : "spin");
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  window.addEventListener("load", function () {
    x = Math.max(0, Math.min(maxX(), x));
    applyX();
    fitCanvas();
  });
})();
