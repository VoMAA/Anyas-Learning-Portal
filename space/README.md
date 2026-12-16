# Bofur's Space — Solar System Explorer

Kindergarten-readiness space science (ages 4–5), styled as a Learniverse
space world. Open it from the Space planet on the home screen (or
`space/index.html` directly). Plain HTML/CSS/JS, offline, no build step.

## Modes

- **BUILD IT!** — drag each planet onto its orbit ring around the Sun
  (or tap a planet, then tap its ring). Placed planets start orbiting
  and Bofur says a fact. Level 1 is Earth, Mars and Saturn plus the
  Moon, which goes around Earth; then the inner 4; then all 8 in order.
  Faint ghost planets guide early levels.
- **DAY & NIGHT!** — drag Earth (or hold HOLD TO SPIN) and watch the
  little house pass from sunshine (birds, DAYTIME!) into the dark side
  (lamp on, NIGHTTIME!). Challenges alternate: "Make it NIGHT for the
  sleepy bear!" / "Make it DAY!"
- **WHO AM I?** — Planet Detective: listen to the trait clue and tap
  the planet. A wrong tap gets that planet's friendly hint, never a buzzer.
- **SORT & LINE UP!** — Sort planets into **Small & Rocky** vs
  **Giant Gas & Ice** (drag onto a bin, or tap a bin), and compare
  sizes: tap the biggest/smallest, later line three up smallest-first.
- **MOON & COMETS!** — Moon Shapes: match tonight's Moon (full / half /
  banana crescent) to its card. Space Spotter: tap the comet, the
  bumpy asteroid, or the star as they drift past.
- **MY STATION** — every finished round wins a treasure (rocket,
  astronaut Bofur, rover, satellite, shooting star, corgi constellation,
  moon buddy). Drag or tap-to-place them in your sky; drag placed ones
  to move them, tap one to put it back. The scene persists.

## Voice

This app speaks: `say()` writes the speech bubble **and** speaks via
the Web Speech API (`speechSynthesis`), guarded to fail silently where
unavailable. The **SOUND ON/OFF** button (top right) mutes the voice
for this app only; the choice persists. Chimes are WebAudio.

## Adaptive engine and progress

Progress persists in `localStorage` under `bofur-space-v1`, per skill:
`sun_earth_moon`, `day_night_rotation`, `planet_order_8`,
`planet_traits`, `rocky_vs_giant`, `space_objects`. Stored data is
sanitised on load, so a corrupt or old save can never crash a game,
and a failed save shows a visible warning.

Each round records first-try success only. Rolling last-5 accuracy
≥ 80% raises the level (1→3); two misses in a row lower it again and
restore the extra guides (ghost planets, fewer detective choices).

Dashboard hook (also used by the in-app GROWN-UPS view):

```js
window.BofurSpace.onSkillUpdate = function (p) { /* {skillId, attempts, accuracy, level} */ };
window.BofurSpace.subscribe(fn);       // same payloads, multiple listeners
window.addEventListener('bofur-space-skill', function (e) { /* e.detail */ });
window.BofurSpace.getProgress();        // full snapshot (skills, muted, station)
window.BofurSpace.showView('spin');     // hub | build | spin | detective | sort | watch | station | grownups
```

Deep links: `space/?view=sort&tab=size`, `space/?view=watch&tab=spotter`.

Artwork in `art/` was generated for this app (smiling planets with
faces, per `DESIGN.md`); planet tokens are the generated portraits
with the navy backdrop keyed out to transparency.
