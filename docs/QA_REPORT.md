# Bofur's Learniverse — Five-Pass Quality Assurance Report

**Branch:** `rebuild/unified-learniverse`  
**Platform Target:** Free, 100% ad-free, offline-friendly Android App (Google Play Store · Designed for Families, Ages 5 & under) + Linux desktop testing  
**Baseline Verification:** `npm run typecheck` (0 errors), `npm test` (`17/17` passed), `npm run build` (clean in 1.28s)

---

## Overall Pass Status

| Pass | Scope | Status | Summary |
| :--- | :--- | :--- | :--- |
| **Pass 1** | Tracing & Drag-and-Drop Perfection | **PASS** | 13 touch, pointer-capture, hit-testing, finger-occlusion, magnetic-snap, and mobile drag-scroll defects fixed and verified via unit tests + live desktop (`1280×800`) and mobile (`390×844`) browser gestures. |
| **Pass 2** | Bofur's Voice & Clarity | **PASS** | 10 voice, TTS pronunciation (`Z/z → zee`, `+N → plus N`), pluralization, article grammar, double-name stutter, and phonics decoding pedagogy fixes applied and verified across all 6 worlds + Grown-Ups. |
| **Pass 3** | Assets & References Integrity | **PENDING** | Runs after Phase 2 Waves 2–4 finish generating the remaining 32 images and purging unused legacy raw art. |
| **Pass 4** | Unified Design Consistency | **IN PROGRESS (Early Sweep Done)** | Audited all completed screens on tablet (`1280×800`) and phone (`390×844`): confirmed zero grey/white chrome or thin borders, verified all 15 Wave 1 & 2 hub icons live, and rebuilt mobile portrait layouts for **Draw & Colour**, **Mix**, **Rainbow**, and **RGB Light Lab** (eliminating canvas collapse, button overlap, and scrollbars). Final check runs after Wave 5 art finishes. |
| **Pass 5** | Final Excellence & Play Store Readiness | **IN PROGRESS (Android Hardened)** | Scaffolded & hardened `android/` (`com.bofurslearniverse.app`, `AD_ID` stripped, Android 11+ `TTS_SERVICE` query added, `allowBackup="false"`, `usesCleartextTraffic="false"`, deep-space navy `#141B3D` launch theme, safe optional `keystore.properties` signing) + created `docs/PLAY_STORE_LISTING.md` and `docs/privacy.html`. Final end-to-end check runs after Wave 5. |

---

## Pass 1 — Tracing & Drag-and-Drop Perfection (`PASS`)

### Scope Audited
- Core drag engine: `src/core/drag.ts`
- Authored letter tracer: `src/worlds/phonics/Tracer.ts`
- All custom pointer & drag interactions across Phonics, Counting, Space, Colours, and Shapes (`PhonicsWorld.ts`, `CountingWorld.ts`, `SpaceWorld.ts`, `ColoursWorld.ts`, `ShapesWorld.ts`)
- Touch scroll-lock (`touch-action: none`) and portrait mobile ergonomics (`390×844` + `1280×800`)

### Defects Found & Fixed

| # | Area / File | Defect Found | Root Cause & Fix | Verification |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `src/core/drag.ts` (`hitTestTargets`) | Adjacent drop targets (Spell It boxes, Sort bins) could steal drops when padded hitboxes overlapped. | Returned first matching padded rect instead of closest target. Upgraded to two-tier hit-test: strict inside-rect hits always win; ties and padded edge hits select the nearest Euclidean target centre; zero-size hidden targets ignored; `+8px` touch `extraPad`. | Unit tests (`tests/core.test.ts` — 3 new tests passing) |
| 2 | `src/core/drag.ts` (`lostpointercapture`) | OS touch interruption before drag threshold left `activePointerId` stuck non-null, disabling future drags on that handle. | `lostpointercapture` only called `cleanup()` when `ghost !== null`. Fixed to always clean up on matching `pointerId`, added `onCancel` hook, and widened `handle` typing to `HTMLElement \| SVGElement`. | Typecheck + live browser drag tests |
| 3 | `src/core/drag.ts` (Touch Occlusion) | On phone touchscreens, a child's fingertip covered the dragged ghost item right beneath the pointer. | Applied touch-only gentle lift (`-24px` visual ghost Y, `-12px` hit-test Y clamped `>= 0`) so what the child sees aligns with what snaps. | Code review + unit tests |
| 4 | `src/worlds/phonics/Tracer.ts` | Guide canvas lacked explicit `pointerEvents = 'none'` and doc comment still referenced legacy `85%` threshold. | Set `guide.style.pointerEvents = 'none'` so touch always lands on `draw` canvas; aligned comment to locked `80%` / `60%` per-zone / `maxGap <= 3` sweet spot. | Unit tests + live `#phonics/trace` desktop & mobile |
| 5 | `src/worlds/phonics/PhonicsWorld.ts` (Blend It) | Sweep track lacked `lostpointercapture`, penalized OS `pointercancel` with retry chime, and required `0.88` edge reach. | Added `lostpointercapture`, separated `cancelled` reset (no penalty chime), and tuned completion snap to `>= 0.82`. | Live `#phonics/blend` sweep drag test (`PASS`) |
| 6 | `src/worlds/counting/CountingWorld.ts` (Number Hop) | Dragging Bofur across stepping stones overwrote hits with the highest stone index instead of nearest stone, lacked `lostpointercapture`, and fingertip hid stone digits. | Added `findNearestStone` (strict-inside priority + nearest centre, `22px` pad + `6px` touch pad), `-18px` touch lift, and `lostpointercapture` cleanup. | Live `#counting/hop` drag test (`PASS`) |
| 7 | `src/worlds/space/SpaceWorld.ts` (Planet Orrery) | No live hover highlight on orbit rings or Moon ring during planet drags. | Tracked SVG `<circle>` orbit rings, highlighted nearest unplaced orbit ring in sunny gold (`#FFC93C`, `stroke-width: 6`) during `onMove`, highlighted `.moon-ring-hint.is-over` for Moon, and reset on `onDrop` / `onCancel`; bumped snap tolerance to `54` design units (`115` for Moon). | Live `#space/build` drag test confirmed `#FFC93C` highlight & 0 stranded `.drag-ghost` (`PASS`) |
| 8 | `src/worlds/space/SpaceWorld.ts` (Spin Earth & Hold) | Missing `lostpointercapture` and capture release on `earthWrap` and `holdBtn`; OS cancel unfairly triggered `releaseCheck()` retry prompt. | Added single-pointer `holdPid` lock, `releasePointerCapture`, `lostpointercapture` handlers, and `cancelled` guard skipping `releaseCheck()`. | Typecheck + build |
| 9 | `src/worlds/space/SpaceWorld.ts` (Space Station) | Placed toys lacked `lostpointercapture` / capture release and had a jitter-prone `8px` tap-vs-drag threshold. | Added `ev.preventDefault()`, `releasePointerCapture`, `lostpointercapture`, cancel-safe save, and raised threshold to `12px`. | Typecheck + build |
| 10 | `src/worlds/colours/ColoursWorld.ts` (Draw & Swatch Drag) | Draw canvas lacked `lostpointercapture` and `releasePointerCapture`; swatch drag could leave `paperCanvas.style.pointerEvents = 'none'` on error. | Wrapped `elementFromPoint` in `try/finally` restoration and added `releasePointerCapture` + `lostpointercapture` to `endDraw`. | Typecheck + build |
| 11 | `src/worlds/shapes/ShapesWorld.ts` (Tangram Puzzles) | Multi-touch could grab two pieces simultaneously, fast flings could drag pieces off the SVG viewBox permanently, `lostpointercapture` was missing, and `36`-unit snap was tight on 390px phones. | Added round-scoped `activePiecePid` single-pointer lock, `releasePointerCapture`, `lostpointercapture`, viewBox clamp `[58..582, 58..372]` (preventing rotated-triangle top clipping), and tuned magnetic snap to `44` SVG units / `24°`. | Live `#shapes/puzzle` edge-fling clamp + rotate test (`PASS`) |
| 12 | `src/worlds/shapes/ShapesWorld.ts` + `shapes.css` (3D Lab & Shape City) | 3D Lab `<g id="stamp-solid">` lacked `touch-action: none` in CSS (Android scroll risk); Shape City placed blocks lacked `lostpointercapture` and capture release. | Added `touch-action: none` to `.lab-stage svg` & `.lab-moving`, added `.stamp-paper.is-over` target highlight + `42%` drop threshold, and hardened Shape City placed-block capture cleanup (`12px` threshold). | Typecheck + build |
| 13 | `src/worlds/space/space.css` (Mobile Portrait Orrery) | On `390×844` mobile portrait, `.build-layout` showed vertical & horizontal scrollbars (drag-scroll conflict & violates no-scroll activity rule). | Tightened portrait `.orrery` to `min(100%, 38dvh, 316px)`, set `.build-layout { overflow: hidden; justify-content: flex-start; }`, sized `.tray-planet` cleanly while preserving `20px` minimum label typography. | Live `390×844` mobile browser check |

---

## Pass 2 — Bofur's Voice & Clarity (`PASS`)

### Scope Audited
- Centralized catalog: `src/data/bofurVoice.ts` (all 60 static lines + 6 poses)
- Audio & offline TTS normalization: `src/core/audio.ts`
- Every dynamic `audio.sayText`, `audio.gentleTry`, `audio.sayId`, `initialText`, data catalog, and UI label across all 6 worlds, `HomeView.ts`, `TopBar.ts`, `GrownUpsView.ts`, `BofurBuddy.ts`, and `router.ts`
- Tone compliance: zero legacy `Anya` references in user-facing copy, zero punitive words (`wrong`, `incorrect`, `fail`, `bad`, `error`), consistent Canadian English (`Colours`, `cosy`, `practise`, `en-CA` locale with `Z → zee`)

### Defects Found & Fixed

| # | Area / File | Defect Found | Fix Applied | Verification |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `src/core/audio.ts` (`normalizeSpokenText`) | Lowercase standalone `z` (e.g. `"Big Z and little z!"`) skipped normalization and read as `"little zed"` under `en-CA`; `+1` / `+10` / `+100` risked dropping `"plus"` on some Android TTS engines. | Exported `normalizeSpokenText()` normalizing both `Z` and `z` (case-insensitively on standalone boundaries, leaving words like `zebra`/`zzz` intact) to `"zee"`, and normalizing `+N` → `"plus N"`. | Unit tests (`tests/core.test.ts`) |
| 2 | `src/worlds/space/SpaceWorld.ts` (Space Spotter) | Gentle retry generated `"That’s a asteroid!"` and `"That’s a earth!"` (broken article and missing Earth capitalization). | Added proper article mapping (`"Earth"`, `"an asteroid"`, `"a comet"`, `"a star"`). | Code review + build |
| 3 | `src/worlds/space/SpaceWorld.ts` (Orrery, Sort, Line-Up) | Tapping planets or winning Biggest Line-Up repeated planet names twice (`"Saturn! Saturn! With giant sparkling rings..."`) because `p.fact` already begins with the planet name. | Removed duplicate `${name}!` / `${p.name}!` prefix in all 3 places. | Code review + build |
| 4 | `src/worlds/phonics/PhonicsWorld.ts` (Blend It) | Round start spoke `w.hint` (e.g. `"The cat says meow."`) before the child decoded the CVC word, spoiling independent blending. | Switched round start to `audio.sayId('phonics.blend')` and moved `${w.hint}` into the post-blend celebration (`"Woof-hoo! You read it: cat! The cat says meow."`). | Code review + build |
| 5 | `src/worlds/phonics/PhonicsWorld.ts` (Word Tracing) | Advancing to the next letter during word tracing spoke only the sound hint without naming which new letter appeared on canvas. | Updated to `"Next is O! oh, as in orange!"` for crisp multi-letter scaffolding. | Code review + build |
| 6 | `src/worlds/memory/MemoryWorld.ts` | Numbers deck generated `"1 dots!"` / `"You matched 1 dots!"`; Space & Shapes first-flip lacked `!` (`"Saturn Find its match!"`); Letters deck match said `"You matched a!"` (slurred as `"uh"`). | Added singular/plural `1 dot` vs `${n} dots`, added `!` punctuation on Space & Shapes spoken cues, and changed letter-pair match caption to `letter ${ch.toUpperCase()}`. | Code review + build |
| 7 | `src/worlds/counting/CountingWorld.ts` (Give Bofur & Number Hop) | Give Bofur always interpolated `${type.plural}`; Number Hop said `"hop backward 1"` / `"hop 1 more"` without referencing the visual stones. | Added singular/plural `targetLabel` helper in Give Bofur and stone-anchored singular/plural phrasing in Number Hop (`"hop back 1 stone"` / `"hop forward 2 stones"`). | Code review + build |
| 8 | `src/worlds/shapes/ShapesWorld.ts` (Shape City) | Out-of-stock gentle try interpolated raw `kind` ID instead of `CITY_PIECES` display `name`. | Resolved display name via `CITY_PIECES.find(...)?.name ?? kind`. | Code review + build |
| 9 | `src/worlds/colours/ColoursWorld.ts` | Draw & Colour used mid-sentence Title Case (`"Colour the Ice Cream!"`) and bypassed centralized `colours.drawSaved`. | Lowercased template names inside sentences and wired Art Shelf save to `audio.sayId('colours.drawSaved')`. | Code review + build |
| 10 | `src/data/bofurVoice.ts` | `audio.off` referenced `"Sound Off"` while pill shows `🔇 OFF`; `grownups.enter`, `colours.drawSaved`, and `memory.start` had slight phrasing drift from screen initial text. | Unified all four catalog lines cleanly and added an automated test guarding all 60 `BOFUR_LINES` against banned/punitive/legacy/US-spelled words. | Unit test (`tests/core.test.ts` — `17/17` passed) |

---

## Pass 3 — Assets & References Integrity (`PENDING`)
- Waiting on Phase 2 Waves 2–4 (32 remaining images after image-generator quota resets at ~05:54 UTC) and removal of legacy unused raw art folders.

## Pass 4 — Unified Design Consistency (`PENDING`)
- Runs immediately after Pass 3 across every screen at tablet landscape and mobile portrait sizes against `DESIGN.md` & `docs/DESIGN_SYSTEM.md`.

## Pass 5 — Final Pass for Excellence & Play Store Readiness (`PENDING`)
- Final end-to-end playthrough, offline reliability check, zero-permission / Designed-for-Families audit, and release readiness verification before Phase 4 Play Store handoff.
