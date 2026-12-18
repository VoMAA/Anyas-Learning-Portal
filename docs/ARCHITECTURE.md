# Bofur's Learniverse — Architecture & Rebuild Blueprint

> Phase 0 audit of every existing screen, activity, gesture mechanic, Bofur dialogue seam, media asset, and Google Play Store packaging strategy.

---

## 1. Legacy Codebase Audit (What Exists Today)

Currently ~10,271 lines across 7 disconnected multi-page vanilla HTML/CSS/JS folders (`index.html`, `shared/`, `phonics/`, `counting/`, `space/`, `colours/`, `shapes/`, `memory/`, plus orphaned `alphabet/`).

### Structural Problems Identified
1. **Heavy Duplication ("Muse/Hydrogen Hodgepodge"):** Every world copy-pastes its own `popEl`, `burstEl`, `ensureAudio`, `note`, `happyChime`, `celebrateChime`, `say`, `recordSkill`, `showView`, and drag-ghost loops. (`space/space.css` even starts with `/* Shapes — Bofur's Learniverse */` and ships 150+ lines of dead Shapes CSS!)
2. **Visual & Behavioral Drift:**
   - `shared/style.css` sets `border-radius: 0;;` on `.toy-pill` (Home Page banners are sharp rectangles), while every sub-app overrides `.toy-pill { border-radius: 999px; }`.
   - `space/` has Web Speech TTS + a `SOUND ON/OFF` button; all other worlds have silent `say()`.
   - `colours/` has no Grown-Ups view; Phonics/Counting/Space/Shapes each maintain incompatible Grown-Ups dashboards and separate `localStorage` schemas.
   - `phonics/` relies heavily on system emoji (`🍎`, `🐱`, `☀️`) for word pictures; `colours/` and `counting/` hand-craft CSS-shape hub illustrations (violating `DESIGN.md`'s art rule); `shapes/` uses inline SVG cartoons.
   - `memory/` is a "COMING SOON!" stub (will trigger Google Play Store rejection if published as-is); `alphabet/` is an orphaned duplicate stub.
3. **Multi-Page Navigation Breaks Mobile Flow:** `<a href="phonics/index.html">` triggers full document reloads — causing background flashes, re-decoding multi-MB PNGs, and resetting WebAudio `AudioContext` on Android WebView.
4. **Asset Bloat (~103 MB total):**
   - `assets/` = 48 MB (2.7–4.8 MB uncompressed 2K PNGs; 6 Bofur pose files are opaque white-BG JPEGs misnamed `.png`).
   - `generated_images/` = 43 MB of unreferenced scratch generations.
   - `phonics/assets/` = 5.4 MB (mostly legacy unused Bofur photos/SVGs from pre-space versions; only `Baloo2-Bold.woff2` and `paw-sun.png` are actively used).
   - `counting/art/` = 708 KB (6 `dest-*.jpg` files completely unreferenced in code).
   - `space/art/` = 2.8 MB (16 transparent 512×512 PNGs — actively used and stylistically strong!).
   - `shapes/art/` = 92 KB (`city-bg.jpg` — actively used).
   - `references/` = 3.9 MB (design references — must stay out of production app bundle).

---

## 2. Complete Screen & Activity Inventory (All 6 Worlds)

### Home Screen (`home`)
- First-open intro overlay (`intro-bofur-rocket.mp4` with `PLAY!` skip button, persisted via `localStorage` with legacy key compatibility).
- Interactive floating toys: Coral Rocket (`rocket` launch chime + burst), Bofur Astronaut (`bofur` puppy chirp + greeting + burst), Smiling Crescent Moon (`moon` lullaby chime + burst).
- Foil-balloon `Bofur's Learniverse` title.
- 6 floating planet destinations: **PHONICS**, **COUNTING**, **SPACE**, **COLOURS**, **SHAPES**, **MEMORY**.
- Top-right `SOUND ON/OFF` + `GROWN-UPS` unified entry.

### World 1: Phonics (`phonics` — Accent: `--sunny`)
*Curriculum:* 26 A–Z letters (`sound`, `say`, `word`, `action`, picture cue) + 48 decodable CVC words (`sat`..`yak`). Adaptive pool prioritizes taught letters and falls back to full set when none taught yet.
1. **Hub:** Phonics planet, Bofur buddy, 5 destinations (`LETTER SOUNDS`, `BLEND IT`, `SPELL IT`, `TRACING`, `GAMES`).
2. **Letter Sounds Board:** 26-letter planet grid with `NEXT` pulsing indicator and learned ring + progress count.
3. **Letter Lesson (`A–Z`):**
   - Giant tappable letter planet (`Aa`) → hears phoneme (`HEAR` step).
   - Word card (illustrated picture + word + movement prompt) → `WORD` step.
   - Side-by-side `Aa` interactive tracer with `WATCH` (Bofur paw demo), `AGAIN`, and progress meter → `TRACE` step.
   - `← BACK` / `NEXT →` letter switcher + `I LEARNED IT!` celebration & auto-advance.
4. **Blend It:** Word picture + 3 sound boxes (tap each → turns mint) → unlocks chunky **star sweep slider** (drag left-to-right across all 3 sounds to blend the word) + `NEW WORD` / `SPELL IT →`.
5. **Spell It:** Word picture + `HEAR WORD` + 3 `?` answer slots + shuffled letter tiles (with up to 2 distractors) supporting **both tap and drag-and-drop** + `UNDO` / `NEW WORD` / `BLEND IT →`.
6. **Tracing Studio:** 26-letter picker (`Aa` pair tracing) + preset name/word buttons (`ANYA`, `MOM`, `DAD`, plus customizable/kid-friendly words) + 4 candy crayons (`mint`, `sky`, `coral`, `sunny`) + `WATCH` paw demo + `AGAIN` + shared progress bar.
7. **Games with Bofur:** 3 tabbed mini-games with 10-dot round win tracker:
   - *Pop the Sound:* Hear phoneme, pop matching letter bubble (3 choices).
   - *First Sound:* Word picture + `? at` prompt, tap starting sound (3 choices).
   - *Feed Bofur:* Word picture, tap or **drag word tile to picture/Bofur** (3 choices).

### World 2: Counting (`counting` — Accent: `--mint`)
*Adaptive Engine:* 8 Kindergarten readiness skills (`correspondence_10`, `cardinality_give_n`, `subitizing_5`, `bonds_5`, `bonds_10`, `counting_on_back`, `compare_sets`, `teens_11_20`), levels 1–3 (`1–5`, `1–10`, `11–20`), auto-level-up at >=80% last-5 accuracy, guides return after 2 consecutive misses.
1. **Hub:** Counting planet, Bofur buddy, 6 destinations (`COUNT!`, `HOW MANY DOTS?`, `MAKE 5!`, `NUMBER HOP!`, `CATCH BOFUR!`, `COUNT UP!`).
2. **Count! (2 sub-tabs):**
   - *Count Them:* Tap scattered (1–10) or lined (11–20) moons/rockets to tag `1..N`, then pick total from 3 numeral cards (with optional dot guides). Wrong answer triggers guided count-aloud highlight.
   - *Give Bofur:* Target prompt (`I WANT N!`), tap or **drag** items from tray into basket (and drag/tap back out), tap `DONE!`. Wrong count counts aloud and says how many more/fewer needed.
3. **How Many Dots? (Quick Peek Subitizing):** Flashes dice-pattern dots (1–5) for 1.8s (2.6s reduced motion), moon cover drops (`PEEK!`), pick numeral card. Wrong answer reveals and counts dots aloud.
4. **Make 5! / Make 10! (Number Bonds, 2 sub-tabs):**
   - *Shake & Spill:* Two 5/10-frames (`ON THE LOG` + `IN THE POND`), pick count for each, celebrates `A and B make 5/10!`, `SHAKE!` for new split.
   - *Hiding Cave:* Shows total, visible items + moon cave covering hidden items, pick how many are hiding, cave slides open and counts up.
5. **Number Hop! (2 sub-tabs):**
   - *Hop & Count On/Backward:* Colourful stepping stones (`1–10` or `1–20`) with Bofur perched on start stone; **drag Bofur** or tap landing stone for `+hops` or `-hops`; Bofur animates stone-by-stone.
   - *More or Fewer?:* Two item groups + `THE SAME!` button; asks `MORE?`, `FEWER?`, or `THE SAME?`; animates 1-to-1 pairing rings showing extras on answer.
6. **Catch Bofur! (Silly Bofur):** Bofur counts a row of 4–7 objects (either accurately, skipping one, double-counting one, or swapping order `1,2,4,3`). Child chooses `WAIT! COUNT AGAIN!` or `GOOD JOB!`. Catching a mistake enters teaching mode where child taps each item `1..N` to show Bofur!
7. **Count Up! (Place Value, 2 sub-tabs):** *Free* and *Get There!* target challenge up to 999. Displays giant total, breakdown pill (`H HUNDREDS + T TENS + O ONES`), visual hundreds flats / tens rods / ones dots with regrouping flash, `+1` / `+10` / `+100`, `← BACK`, `AGAIN`.

### World 3: Space (`space` — Accent: `--sky`)
*Adaptive Engine:* 6 skills (`sun_earth_moon`, `day_night_rotation`, `planet_order_8`, `planet_traits`, `rocky_vs_giant`, `space_objects`), levels 1–3. Every round win unlocks 1 of 7 collectible Space Station treasures (up to 5 each).
1. **Hub:** Space planet, Bofur buddy, 6 destinations (`BUILD IT!`, `DAY & NIGHT!`, `WHO AM I?`, `SORT & LINE UP!`, `MOON & COMETS!`, `MY STATION`).
2. **Build It! (Orrery):** Drag (or tap-select + tap ring) planets onto dashed Sun orbits (L1: Earth, Mars, Saturn + Moon around Earth; L2: inner 4; L3: all 8). Placed planets animate live orbits + speak facts.
3. **Day & Night! (Spin Earth):** Drag Earth horizontally (or hold `HOLD TO SPIN`) to rotate a house marker between sunlit day (chirping birds, sun icon) and dark night (house lamp glows, moon icon) matching `MAKE IT DAY!` / `MAKE IT NIGHT!`.
4. **Who Am I? (Planet Detective):** Clue banner + 2–4 floating planets; tap the matching planet; wrong taps give planet-specific friendly hints.
5. **Sort & Line Up! (2 sub-tabs):**
   - *Sort It:* Drag (or tap-bin) 6 planets into `SMALL & ROCKY` vs `GIANT GAS & ICE`.
   - *Biggest Line-Up:* Three planets sized proportionally across tiers — L1 taps biggest/smallest; L2+ orders all 3 smallest-to-biggest.
6. **Moon & Comets! (2 sub-tabs):**
   - *Moon Shapes:* Match large displayed phase (`FULL MOON`, `HALF MOON`, `BANANA MOON`) to choice cards.
   - *Space Spotter:* Continuously drifting comet, asteroid, star, and Earth; tap the prompted object.
7. **My Station (Sandbox):** Persistent sky scene where child drags/taps earned treasures (`rocket`, `bofur`, `rover`, `satellite`, `shooting-star`, `constellation`, `moon-buddy`), repositions them by drag, taps to return to tray, or `CLEAR SPACE`.

### World 4: Colours (`colours` — Accent: `--coral`)
1. **Hub:** Colours planet, Bofur buddy, 4 destinations (`MIX!`, `RAINBOW`, `DRAW`, `RED GREEN BLUE`).
2. **Mix Colours:** 10 painterly RYB pigments (Gossett & Chen trilinear interpolation so Red+Yellow = vivid Orange, Blue+Yellow = Green, 3 primaries = Brown, plus White/Black). Tap or **drag paint blobs** into 3 slots / mixing bowl, celebrates mixed result + name, `AGAIN` & `SURPRISE`.
3. **Rainbow:** 7 interactive SVG arcs + matching colour dots (`Red`..`Violet`), musical scale notes, giant result swatch, and `SING RAINBOW` animated sequential walkthrough.
4. **Draw & Colour:** 24 tap-to-fill SVG colouring templates + Blank page (paged 8 per view), 6 tools (`FILL`, `BRUSH`, `CRAYON`, `STAR`, `HEART`, `ERASE`), 3 brush widths, 14 colour swatches (tap OR **drag swatch directly onto a template region to fill**!), 25-step `UNDO`, `CLEAR`, and `SAVE` PNG export.
5. **Red Green Blue (RGB Light Lab):** Chunky R/G/B range sliders (0–255), 10 quick preset dots, live colour preview + friendly colour name, and `COPY ME!` matching game (triggers celebration when all 3 channels are within ±42).

### World 5: Shapes (`shapes` — Accent: `--sunny`)
*Adaptive Engine:* 5 skills (`shapes_2d_varied`, `attributes_sides_corners`, `compose_shapes`, `shapes_3d_solid`, `spatial_positions`), levels 1–3 (upright → turned/stretched → scalene/blank outlines).
1. **Hub:** Shapes planet, Bofur buddy, 6 destinations (`SIDES & CORNERS!`, `BUILD A SHAPE!`, `SHAPE PUZZLES!`, `ROLL OR STACK?`, `FIND THE SHAPE!`, `MY SHAPE CITY`).
2. **Sides & Corners! (3 sub-tabs):**
   - *Count Sides:* Tap every straight side of a (rotated/stretched at higher levels) polygon to light it up, or tap a circle's curvy edge, then pick the matching shape picture.
   - *Count Corners:* Tap every vertex to pop a glowing corner dot, then name the shape.
   - *Sort It:* Drag (or tap-place) mixed shapes into `3 CORNERS` vs `4 CORNERS` or `STRAIGHT SIDES` vs `CURVY SIDE`.
3. **Build a Shape:** Tap pulsing dashed edges to place sticks (later levels start partially built). Completion fills shape with a happy face, plays animated side-count & corner-count recap, and unlocks interactive `N SIDES` / `N CORNERS` highlight pills.
4. **Shape Puzzles:** Tangram silhouettes (`house`, `rocket`, `hexagon` from 2 trapezoids; blank outlines at higher levels). **Drag pieces** into slots + `TURN IT!` rotates 45°; magnetic snap (`~26px`, `~16°`, symmetry-aware).
5. **Roll or Stack? (2 sub-tabs):**
   - *Roll or Stack:* Solid (`ball`/sphere, `block`/cube, `can`/cylinder, `party hat`/cone) on a ramp; guess `ROLL!` / `STACK!` / `SLIDE!` and watch physics animation.
   - *Stamp It:* **Drag solid onto paper** (or tap `STAMP!`) to stamp its 2D face (`circle`, `square`, `rectangle`) and pick the matching 2D shape.
6. **Find the Shape! (Spatial Positions):** Composed space scene (sun, moon, star, rocket, Bofur, house + triangle roof + door, ball, planet, box) testing `ABOVE`, `BELOW`, `INSIDE`, `BESIDE`.
7. **My Shape City (Sandbox):** Geometric city backdrop (`city-bg.jpg`) + 6 building block types (`tower`, `roof`, `dome`, `arch`, `window`, `house`), pool of 5 each. Drag or tap-place, reposition by drag, drag back to tray or tap to return. Persists locally.

### World 6: Memory (`memory` — Accent: `--grape`)
*Current state:* "COMING SOON!" placeholder.
*Recommended Rebuild Scope (for Play Store compliance — no dead placeholder tabs):*
- Full playable **Bofur's Space Memory** world with adaptive difficulty:
  - **Level 1 (2×2 = 4 cards, 2 pairs)** → **Level 2 (3×2 = 6 cards, 3 pairs)** → **Level 3 (4×3 = 12 cards, 6 pairs)**.
  - Theme selector (picture-first): **Space Friends** (planets/rockets/moons), **Letter Pairs** (`A–a` or identical), **Numbers & Dots** (`3` ↔ `•••`), **Shapes & Colours**.
  - Big chunky card backs with Bofur star emblem, 3D flip animation (respecting reduced motion), gentle wobble & flip-back on mismatch (no timer, no fail buzzer), sunny star burst on match, tracked under `memory_matching` in Grown-Ups dashboard.

---

## 3. Tracing & Drag-and-Drop Mechanics Audit

### Existing Gesture Inventory (13 Distinct Mechanics)
1. **Phonics Letter Tracer (`createTracer`)** — 3 stacked canvases (`guide`, `draw`, `demo`), 52 authored `LETTER_STROKES` (A–Z, a–z), Chaikin smoothing, 9px resampling, 3-zone + maxGap≤3 coverage algorithm, `R=26` hit radius, `touch-action: none`, `setPointerCapture`. *(Strong core algorithm — preserve & improve!)*
2. **Phonics Blend Sweep Slider** — horizontal drag across 92px track (`0..1`), fires notes as star crosses 1/6, 3/6, 5/6, completes at `>= 0.92`, keyboard accessible.
3. **Phonics Spell Tile Drag** — 12px drag threshold, ghost clone, drop over `#spell-boxes` (+18px pad), tap fallback.
4. **Phonics Feed Bofur Drag** — 12px threshold, ghost clone, drop over glyph or Bofur (+20px pad), tap fallback.
5. **Counting Give-N Basket Drag (bidirectional)** — drag tray item → basket (+14px pad) AND basket item → tray, tap fallback.
6. **Counting Hop Bofur Drag** — drag Bofur directly across number stones (+10px pad), tap fallback.
7. **Space Build Solar System Drag** — drag planet → concentric orbit ring (nearest-ring check + `<= 44` design-unit snap; Moon `< 95` to Earth), tap-select + tap-ring fallback.
8. **Space Spin Earth Drag** — horizontal pointer drag (`dx * 0.45 deg`) + `HOLD TO SPIN` continuous hold button + 0.7s dwell auto-win.
9. **Space Planet Sort Drag** — drag center planet → Rocky/Giant bins, tap-bin fallback.
10. **Space Station Sandbox Drag** — drag treasure from tray → sky AND reposition placed treasures (tap returns to tray).
11. **Colours Paint Mix & Palette Fill Drag** — drag paint blobs → bowl (+16px pad); drag colour swatch → SVG colouring region (`elementFromPoint`).
12. **Colours Freehand Canvas Draw** — continuous stroke drawing (brush/crayon/eraser) + star/heart stamps on 1200×800 backing canvas.
13. **Shapes Sort, Tangram Puzzle, Stamp Solid & City Builder Drags** — SVG-space coordinate drag (`getScreenCTM().inverse()`), 45° rotation + magnetic snap (`dist <= 26`, `angleDiff <= 16`), solid drag to stamp paper, city piece drag/reposition.

### Critical Mobile/Android Touch Bugs Found in Legacy Code (Must Fix in Phase 1 + Pass 1)
- **Missing `pointercancel` cleanup:** Almost every drag loop (`spell`, `feed`, `give-n`, `hop`, `build`, `sort`, `station`, `mix`, `draw-palette`, `shapes-sort`, `puzzle`, `stamp`, `city`) listens only to `pointerup`, NOT `pointercancel` or `lostpointercapture` — on Android, an accidental palm touch or notification shade leaves frozen ghost elements stuck on screen!
- **Missing `setPointerCapture` & multi-touch guard:** Dragging with a second resting finger (very common for 4-year-olds holding a tablet!) corrupts coordinates unless we lock to `activePointerId` and ignore secondary pointers.
- **Unbounded window listeners on view exit:** Switching views mid-drag leaves orphaned `window` listeners. Unified `DragEngine` will bind clean AbortController/teardown lifecycles.
- **Fixed pixel offsets breaking on phones:** E.g., `counting.js` uses `marginLeft: -61px` and `hop-bofur` uses `-46px / -62px`; `shapes/puzzle` snap tolerance `26` in 640-wide SVG shrinks to <14 CSS px on a phone! We will normalize tolerances relative to rendered touch size (`>= 32 CSS px` magnetic snap on phones/tablets).
- **Canvas high-DPI & touch responsiveness:** Tracing and drawing canvases should support `getCoalescedEvents()` when available (smooth curves on fast finger sweeps) and crisp `devicePixelRatio` rendering.
- **Tracer `pointerleave` bug:** Legacy `createTracer` stops drawing on `pointerleave` even when pointer capture is active on some browsers — should only end on `pointerup` / `pointercancel` for the active `pointerId`.
- **Android scroll/pull-to-refresh conflict:** Add `overscroll-behavior: none` on `html, body` and explicit `touch-action: none` on every draggable, slider, and canvas.

---

## 4. Bofur's Voice & Dialogue Architecture

### Current State
- Dialogue strings are scattered across 5 JS files (`phonics/app.js`, `phonics/curriculum.js`, `counting/counting.js`, `space/space.js`, `colours/colours.js`, `shapes/shapes.js`).
- `space/` speaks via `window.speechSynthesis` (`rate: 0.95`, `pitch: 1.15`) + `SOUND ON/OFF`; the other 4 worlds only update speech bubbles silently.
- Tone is mostly warm and child-friendly, with a few minor inconsistencies (e.g., occasional `"Whoops"`, `"Nope"`, `"Oh no!"`, technical Grown-Ups copy leaking into speech bubbles, and hardcoded personal references like `"Anya"`).

### Unified Phase 1 Design (`src/data/bofurVoice.ts` + `src/core/audio.ts`)
- **Single Centralized Voice Catalog (`src/data/bofurVoice.ts`):** Every spoken line, bubble text, phoneme cue, encouragement, and hint gets a stable `lineId` (e.g. `home.welcome`, `phonics.letter.a.say`, `counting.give.exact`, `shared.encourage.tryAgain`) paired with:
  - `text`: display text for Bofur's speech bubble
  - `spoken`: clean TTS-friendly pronunciation (e.g. phonics phonemes)
  - `pose`: Bofur's automatic visual emotion (`idle` | `waving` | `happy` | `listening` | `thinking` | `try-again`)
  - `audioPath`: optional pre-recorded clip path (`assets/audio/bofur/<lineId>.ogg`) ready for Gemini/Flow recorded voice clips!
- **Playback Priority:**
  1. If muted (`SOUND OFF`), update speech bubble + pose silently.
  2. If recorded `.ogg` clip exists for `lineId`, play it via WebAudio/HTMLAudio.
  3. Otherwise fall back to offline TTS (`@capacitor-community/text-to-speech` on Android native, `window.speechSynthesis` on Linux/web browser) — zero network required.
- **Persistent WebAudio Chime Engine (`src/core/audio.ts`):** Single shared `AudioContext` unlocked on first gesture and kept alive across all screens (no page-reload audio drops!).

---

## 5. Media Assets Audit & Optimization Plan

| Location | Current Size | Status & Phase 1/2 Disposition |
|---|---|---|
| `assets/bg-space-scene.png` | 4.4 MB (2720×1530) | **Keep & Optimize** → `public/assets/bg/space-scene.webp` (~220 KB, 1920×1080) |
| `assets/bg-space-scene-alt.png` | 4.8 MB (2720×1530) | **Audit/Archive** (unused unless needed as world backdrop variant) |
| `assets/Bofur-Astronaut.png` | 2.7 MB (1180×1462 RGBA) | **Keep & Optimize** → `public/assets/bofur/astronaut.webp` (~120 KB, 800px) |
| `assets/rocket-coral.png`, `moon-smiling.png` | 4.1 MB (2 RGBA PNGs) | **Keep & Optimize** → `public/assets/home/*.webp` (~90 KB each) |
| `assets/planet-*.png` (6 active planets) | 17.3 MB (6 RGBA PNGs) | **Keep & Optimize** → `public/assets/planets/*.webp` (~110 KB each) |
| `assets/planet-alphabet-aa.png` | 3.0 MB | **Remove** (orphaned — Phonics covers Alphabet) |
| `assets/happy.png`, `idle.png`, `listening.png`, `thinking.png`, `try-again.png`, `waving.png` | 8.6 MB (misnamed opaque JPEGs!) | **Replace in Phase 2 (Flow)** with true transparent cutout WebPs of Bofur's 6 expressive poses |
| `assets/intro-bofur-rocket.mp4` | 2.4 MB | **Keep & Optimize** (re-encode compact H.264/WebM `<= 1.2 MB` for fast Android startup) |
| `space/art/*.png` (16 items) | 2.8 MB (512×512 RGBA) | **Keep & Optimize** → `public/assets/space/*.webp` (~35 KB each = ~550 KB total!) |
| `shapes/art/city-bg.jpg` | 88 KB | **Keep & Upgrade/Optimize** → `public/assets/shapes/city-bg.webp` (or upgrade in Phase 2 to match space-navy look) |
| `phonics/assets/fonts/Baloo2-Bold.woff2` | ~45 KB | **Keep** → `public/fonts/Baloo2-Bold.woff2` |
| `phonics/assets/bofur/paw-sun.png` | 81 KB | **Keep & Optimize** → `public/assets/phonics/bofur-paw.webp` (for tracing WATCH demo) |
| `phonics/assets/bofur/*` (all other 30 files) | 5.3 MB | **Remove** (legacy pre-space photos/SVGs, completely unused) |
| `counting/art/dest-*.jpg` (6 files) | 708 KB | **Remove** (legacy unused rectangular cards) |
| `generated_images/` (52 files) | 43 MB | **Exclude from bundle / clean up in Phase 2** (unreferenced scratch files) |
| `references/` (2 files) | 3.9 MB | **Keep outside `public/`** (design docs only; never shipped inside Android AAB) |
| **Missing / Needs Flow Art (Phase 2)** | — | Transparent Bofur 6 poses, Memory card back & theme icons, hub destination illustrations (replacing CSS-shape art in Colours/Counting & emoji in Phonics), Play Store adaptive icon (1024×1024 / foreground+background) & feature graphic (1024×500) |

**Projected Final Bundled App Size:** **~6–10 MB** (down from 103 MB — >90% reduction for instant Google Play downloads!).

---

## 6. Recommended Tech Stack & Google Play Store Path

### Recommended Stack (Single Best, Most Efficient Choice)
| Layer | Recommended Tool | Why It's Best for Bofur's Learniverse |
|---|---|---|
| **App Architecture** | **Vite 6 + TypeScript + Modular CSS (Single-Page App)** | Zero heavy framework bloat, compile-time checks for asset paths & voice keys, instant SPA transitions (no white flash or lost audio unlock), preserves exact Home Page CSS foil-balloon typography & Canvas/SVG gesture fidelity, fast HMR on Linux laptop. |
| **Android Packaging** | **Capacitor 7 (`@capacitor/android`)** | Wraps the exact Vite `dist/` offline bundle into a native Android Gradle project (`./gradlew bundleRelease` → signed `.aab`). 100% offline, zero external web hosting required (unlike TWA), zero ad/tracking SDKs, native hardware Back button handling (`@capacitor/app`), safe-area/immersive fullscreen, and optional offline native TTS (`@capacitor-community/text-to-speech`). |
| **Asset Pipeline** | **Node `sharp` script (`npm run optimize-assets`)** | One command converts Flow PNGs/JPGs to crisp, alpha-preserving WebP at optimal tablet/phone dimensions, cutting AAB size by ~90%. |
| **Testing & QA** | **Vitest (unit logic) + Playwright (touch/viewport & visual regression)** | Verifies tracing stroke math, RYB colour mixing, adaptive leveling, zero broken asset URLs, and touch drag-and-drop across phone, tablet portrait, tablet landscape, and desktop viewports automatically. |

### Google Play Store & Families Policy Compliance Checklist
- **Zero Ads & Zero Tracking:** No AdMob, no Firebase Analytics, no Crashlytics, no external font/CDN links, no cookies. Data Safety form = *"This app doesn't collect or share any user data."*
- **Minimal Permissions:** No Camera, Mic, Location, Contacts, Storage, or `AD_ID` permissions. Strip unnecessary permissions in `AndroidManifest.xml` (including `<uses-permission android:name="com.google.android.gms.permission.AD_ID" tools:node="remove"/>`).
- **Offline-First & Local Persistence:** All progress saved solely in on-device `localStorage` (migrating existing `bofur-*` keys seamlessly).
- **Families-Friendly UX:**
  - **Parental Gate** on `GROWN-UPS` screen (hold for 2 seconds or answer a simple grown-up prompt) and on any PNG save/export action.
  - **Zero "Coming Soon" dead ends** (Memory world built playable in Phase 1).
  - **Hardware Back Button:** Wired via `@capacitor/app` to walk back cleanly (`Activity → World Hub → Home → confirm exit`), never crashing or trapping the child.
  - **No External Links** exposed to children.
  - **Adaptive Layout:** Supports phones, 7"/10" tablets, and Chromebooks/landscape + portrait (required for Google Play large-screen quality guidelines).

---

## 7. Target Repository Layout (Phase 1)

```text
Bofurs-Learniverse/
├── docs/
│   ├── DESIGN_SYSTEM.md        # Visual DNA & tokens (this Phase 0)
│   ├── ARCHITECTURE.md         # Blueprint & inventory (this Phase 0)
│   ├── ASSET_MANIFEST.md       # Flow prompts & asset checklist (Phase 2)
│   └── QA_REPORT.md            # 5-pass QA results (Phase 3)
├── public/
│   ├── fonts/Baloo2-Bold.woff2
│   ├── assets/                 # Optimized WebP runtime art & placeholders
│   └── manifest.webmanifest
├── src/
│   ├── main.ts                 # Bootstrap, router, Android back button
│   ├── core/
│   │   ├── router.ts           # SPA hash/state router + transition burst
│   │   ├── audio.ts            # Persistent WebAudio chimes + BofurVoice playback
│   │   ├── storage.ts          # Unified localStorage + legacy key migration + adaptive skill engine
│   │   ├── drag.ts             # Unified touch-first DragEngine (pointer capture, cancel-safe, tap fallback)
│   │   └── feedback.ts         # Star bursts, squash-pop, twinkle layer
│   ├── data/
│   │   ├── bofurVoice.ts       # Single source of truth for EVERY Bofur line & pose
│   │   ├── assets.ts           # Typed asset registry (ID, path, dimensions, aspect ratio)
│   │   ├── phonicsData.ts      # 26 letters, 48 CVC words, 52 authored LETTER_STROKES
│   │   ├── spaceData.ts        # 8 planets, moon phases, spotter objects, station items
│   │   ├── coloursData.ts      # RYB paints, rainbow, 24 colouring templates, RGB presets
│   │   └── shapesData.ts       # 2D/3D definitions, tangram puzzles, spotter scene, city pieces
│   ├── ui/
│   │   ├── styles/             # tokens.css, base.css, balloon-title.css, components.css
│   │   ├── SpaceStage.ts
│   │   ├── TopBar.ts
│   │   ├── BofurBuddy.ts
│   │   ├── ArtSlot.ts          # Image + clean labeled placeholder component
│   │   └── GrownUpsView.ts     # Parental-gated unified readiness dashboard
│   └── worlds/
│       ├── home/               # Exact unified Home Page + first-open intro
│       ├── phonics/            # Hub, Sounds, Lesson, Tracer, Blend, Spell, Trace Studio, Games
│       ├── counting/           # Hub, Count/Give, Peek, Bonds/Cave, Hop/Compare, Silly, Count Up
│       ├── space/              # Hub, Build Orrery, Spin Earth, Detective, Sort/Size, Moon/Spotter, Station
│       ├── colours/            # Hub, Mix RYB, Rainbow, Draw & Colour, RGB Lab
│       ├── shapes/             # Hub, Detective/Sort, Build Sticks, Puzzles, Roll/Stamp, Spotter, City
│       └── memory/             # Hub + full adaptive Space Memory game
├── scripts/
│   └── optimize-assets.mjs     # Sharp WebP optimizer for Phase 2 Flow exports
├── capacitor.config.ts         # Zero-bloat Android Capacitor config (Phase 1/4)
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## 8. Locked Product & Play Store Decisions (`/grill-me` Interview)

All remaining product, ergonomic, and Google Play Store decisions confirmed by the user on 2026-12-16:

1. **Android Screen Orientation:** Allow **both portrait and landscape** on phones and tablets (adaptive layout, Play large-screen compliant).
2. **Privacy Policy Hosting:** Ship a clean `PRIVACY_POLICY.md` + `public/privacy.html` in this repo for **free GitHub Pages HTTPS hosting** (zero-data pledge, zero third-party services) plus an offline Privacy Pledge summary inside `GROWN-UPS`.
3. **Permanent Android Application ID:** Lock **`com.bofurslearniverse.app`** in `capacitor.config.ts`.
4. **First-Open Intro Video:** Remove the legacy `"Anya's Learning Portal"` MP4 file from `public/assets/video/` immediately, while keeping the `intro-video` player hook and Phase 2 Flow (Veo) prompt ready — the user plans to generate a brand-new **Bofur's Learniverse** intro video in Flow before launch.
5. **Voice & Sound Controls:** Keep the child UI strictly to one chunky **`SOUND ON/OFF`** pill; add a **Slow / Normal voice speed toggle** inside `GROWN-UPS` (default Slow-Friendly `0.92x`).
6. **Phonics Tracing Forgiveness (`Tracer.ts`):** Generous finger-friendly touch corridor scaling cleanly on smaller phone screens + smooth endpoint snapping, tuned to the **80% stroke coverage sweet spot** (`ratio = 0.80`, all 3 zones `>= 60%`, `maxGap <= 3`) plus an **"almost there!" missed-dot sparkle pulse** on finger-lift above 55% so kids instantly see any tiny missed curve spot.
7. **Draw & Colour Saving (`ColoursWorld.ts`):** Save drawings to an **offline in-app "My Art Shelf"** (up to 6 saved masterpieces stored locally via `localStorage`, zero Android storage permissions needed; desktop browsers keep PNG export).
8. **Home Screen Purity:** Keep Home **100% pure and uncluttered** matching `references/home-screen-target.webp` (zero star counters or badges on Home planets; progress lives inside worlds & `GROWN-UPS`).
9. **Parental Gate Strength (`TopBar.ts`):** Upgrade the `GROWN-UPS` gate to **adult-level multiplication** (e.g., `What is 7 × 6?` with 4 choices) for airtight Google Play Families compliance.
10. **Android Testing Hardware (Phase 4):** User has a **physical Android phone/tablet + USB cable** to test real finger tracing and drag-and-drop directly from their Linux laptop via ADB/Android Studio.
11. **English Variant & Pronunciation:** Standardize on **Canadian spelling (`Colours`, `cosy`, `favourite`)** everywhere, set offline TTS locale to **`en-CA`** (graceful fallback to `en-US`), and pronounce **Z as `"zee"`**.
12. **Phonics Teaching Order (`phonicsData.ts`):** Display the letter grid **A–Z** in familiar alphabetical order, while guiding the glowing **`NEXT`** badge in **Science-of-Reading SATPIN order** (`s, a, t, p, i, n, m, d, g, o, c, k, e, u, r, h, b, f, l, j, v, w, x, y, z, q`) so children unlock decodable CVC words (`sat`, `pat`, `tap`, `nap`, `pin`) after just 6 letters.
13. **Android Accidental-Exit Guard & Wake Lock:** Require **double-back-to-exit** on Home (ignoring accidental single edge-swipes with a soft chime/hint) and acquire **Screen Wake Lock** during active play (released automatically when backgrounded) so phones don't dim mid-trace.
14. **Sensory Comfort (`Calm Mode`):** Add a simple **`Calm Mode`** toggle inside `GROWN-UPS` (alongside system `prefers-reduced-motion`) to soften floating animations and spark bursts for sensory-sensitive kids, keeping one simple Reset All button.
15. **Phonics 74 Vocabulary Flashcards:** Keep crisp native Android emoji (`🍎`, `🐱`, `☀️`) on the 26 Letter Lesson and 48 CVC flashcards for v1 to keep the `.aab` lightweight and fast to ship (custom flashcard art optional in v1.1).
16. **Play Store Positioning & Submission Kit (Phase 4):** List under **Education (App)**, strictly **Ages 5 & under (Designed for Families)**, and deliver a ready-to-paste **`docs/PLAY_STORE_LISTING.md`** kit (store descriptions, Data Safety answers, Families answers, and screenshot shot list).


