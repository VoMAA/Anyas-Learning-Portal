# Bofur's Shapes

Kindergarten-readiness shapes and geometry (ages 4–5), styled as a Learniverse space world. Open it from the shapes planet (yellow/mint planet with star and triangle) on the home screen. Plain HTML/CSS/JS, offline, no build step. All shape artwork is a shared programmatic SVG renderer (`shapeSVG` / `basePoints` / `xform` in `shapes.js`), so every round can rotate, stretch, and lean shapes instead of teaching one upright prototype.

## Modes

- **SIDES & CORNERS!** — *Count Sides*: tap each straight side of a (possibly tilted/stretched) shape to light it and count aloud, or tap the curvy outline of a circle; then pick the shape's name from picture choices — "3 straight sides and 3 corners — it's a triangle, even when it's upside down!" *Count Corners*: tap each vertex to pop a glowing dot, then name it. *Sort It*: drag mixed shapes into bins (the shape follows her finger and the bin lights up), or tap a shape then tap its bin — Straight Sides vs. Curvy Side, or 3 Corners vs. 4 Corners; a wrong bin explains the rule and flashes the right home.
- **BUILD A SHAPE!** — the shape's own corners appear as big dots joined by pulsing dashed lines. One tap on a glowing dashed line snaps that stick in (counted aloud) and the stick tray below empties; the last stick fills the shape in with a face, then a confirmation counts it back to her: each side lights up gold and counts 1-2-3 ("A triangle has 3 sides!"), each corner pops a numbered coral dot and counts up too, and two pills stay on screen — "3 SIDES" / "3 CORNERS" — before NEXT appears. The pills are buttons: hovering or tapping "SIDES" lights every side gold with its number, "CORNERS" pops every corner dot, and tapping again switches back to the clean shape. Tapping the finished shape replays the count. Later stages start part-built ("Finish the hexagon!"). Shapes on this page always sit upright and true — no rotation or stretching (turned/stretched shapes are the Detective game's job). (This replaced an earlier tap-two-pegs geoboard, which playtesting found too abstract for age 5.)
- **SHAPE PUZZLES!** — drag tangram-style pieces into house, rocket, and hexagon silhouettes; tap a piece then **TURN IT!** to rotate it 45° at a time. Snap is magnetic (~26px, ~15°). Early stages show dashed internal lines; later stages are blank silhouettes where two trapezoids make a hexagon.
- **ROLL OR STACK?** — *Roll or Stack*: a ball, block, can, or party hat sits on a ramp; guess ROLL / STACK / SLIDE, then watch the animated test and hear why. *Stamp It*: drag a solid (cube, cylinder, cone, long block) onto the paper — or tap STAMP — to stamp it into paint and pick the 2D face it made — square, circle, or rectangle.
- **FIND THE SHAPE!** — a composed space scene (sun, moon, rocket, Bofur, house, planet) with prompts that pair a shape with a position word: "Find the rectangle INSIDE the house!", "Find the circle BELOW the rocket!". Wrong taps name what was tapped and softly pulse the answer.
- **MY SHAPE CITY** — each building piece (tower, roof, dome, arch, window, house) has its own pool of five: placing a piece only spends from that piece's pool, its tray badge counts down independently, and putting a piece back restores one to its own pool. The backdrop is a flat geometric skyline (`art/city-bg.jpg`: outlined rectangle towers, triangle roofs, domes, arches and circle windows on navy, generated for this app) that she builds on top of. Drag a tray piece straight onto the city (it follows her finger), or tap a piece then tap the city; drag placed pieces to move them, drag one back to the tray (or tap it) to put it back.

Wrong answers always wobble gently with a guided hint. No timers, no scores to lose, no red X.

## Adaptive engine and progress

Progress persists in `localStorage` under `bofur-shapes-v1`, per skill: `shapes_2d_varied`, `attributes_sides_corners`, `compose_shapes`, `shapes_3d_solid`, `spatial_positions` (exact IDs from the design brief).

Each round records first-try success only. Rolling last-5 accuracy ≥ 80% raises the stage (upright shapes → turned & stretched shapes → turned/scalene shapes, blank-outlines, hexagon puzzles); two misses in a row lower it again and restore dashed guides.

Dashboard hook (also used by the in-app GROWN-UPS view):

```js
window.BofurShapes.onSkillUpdate = function (p) { /* {skillId, attempts, accuracy, level} */ };
window.BofurShapes.subscribe(fn);       // same payloads, multiple listeners
window.addEventListener('bofur-shapes-skill', function (e) { /* e.detail */ });
window.BofurShapes.getProgress();        // full snapshot
window.BofurShapes.showView('puzzle');   // hub | detective | sticks | puzzle | lab | spotter | city | grownups
```

Deep links: `shapes/?view=detective&tab=corners` (`tab` accepts `corners`, `sort`, `stamp`).

Voice: none for now — Bofur's lines appear as speech-bubble text and side/corner counts show as numbered highlights. His recorded Gemini voice comes later behind the same `say()` seam. Tap Bofur on any screen to re-show the last line. Shapes carry simple happy faces, per the design brief's faces-on-objects rule.
