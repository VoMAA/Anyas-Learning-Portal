# Remake — status: building (Wonder Full pass)

Holistic remake of Bofur's Phonics. Settled launch
constraints from `LAUNCH.md` still hold: fully offline, four trail
sections plus Anya/Mom/Dad name words, Anya-first on the family tablet.

## What changed

- **Curriculum:** one continuous ABC race track from START through
  A to Z to FINISH (A is always the first letter, including after a
  progress reset), every letter has a movement action + chant, and
  the decodable bank grows from 16 to 48 CVC words that unlock
  exactly when their sounds are taught. A paw-print token drives to
  the next letter as each one is learned; no named letter packs.
- **Learning loop:** each letter page is Hear it → Say it → Trace it
  → Earn it, with three paw-steps that fill as Anya works. "I learned
  it!" celebrates and flows to the next unlearned letter.
- **Home:** "Continue with Bofur" picks up the next letter, a star
  jar shows every star, the dotted trail spine zig-zags through all
  four paw badges (measured live, resize-safe), and Bofur can be tapped for encouragement.
- **Words:** Blend and Spell share a Word Workshop with Elkonin
  boxes, a sweep animation, undo, distractor tiles, and no jarring
  full-screen reloads per tile.
- **Tracing:** every glyph is an authored writing path (no hollow
  font outlines) with numbered start dots on the true start of each
  stroke, and "Watch Bofur" replays those strokes in order. Smooth
  crayon strokes, three crayon colours, and a live paw progress meter.
- **Games:** the same four games, each polished — floating bubbles,
  picture-word first sounds, bone-shaped answers, surprise trace.
- **Grown-ups corner:** progress grid, sound check, recording guide,
  and a guarded reset — small and out of Anya's way.
- **Bofur himself:** the circle photo is gone — he is now a
  standalone painted cartoon corgi animated on canvas (one
  cohesive character in `assets/bofur/source-*.png`, cut into
  jointed parts by `tools/build_bofur_art.py`, motion and
  behaviour in `bofur.js`) who rests facing Anya front-on with
  curious head tilts, smiles, pants, wags his stub tail, turns
  side-on to trot about his grass stage with a foot-phased gait,
  jumps with anticipation and squash, spins in a real
  turn-around through front and rear views, and waves for stars
  and greetings; his mouth moves while he speaks. Guarded by
  `tools/check_bofur.py`. Pre-validation polish, per the "done"
  definition below; the Validation boxes are untouched.
- **Space redesign:** the pale meadow day theme is gone. Phonics
  now shares the Learniverse home's space-adventure system (`DESIGN.md`
  tokens, navy scene with twinkling stars, cream surfaces, chunky
  pressable pills, big type, minimum-size tap targets): the
  day/night sky toggle, clouds, and hills were removed in favour of
  the one navy scene (Learniverse background image when served from the
  repo root, layered gradients + stars when run standalone via
  `server.py`). The screens were restructured around the journey,
  not just recoloured: home opens with the next letter as a big
  tappable planet ("Land on A!"), followed by the stations, the
  star progress strip, and the full ABC trail on the open scene;
  each letter page lands on its own ringed planet disc (steps
  orbiting under it, word banner below, tracing, then the compact
  trail as progress); Letter Sounds and Games sit directly on the
  scene instead of cream cards; Bofur stands on a mint planet
  perch. Lessons, curriculum, voice clips, Bofur's canvas
  animation, hash routes, and `bofur-progress-v2` progress are
  unchanged, so stars survive. Pre-validation polish; the
  Validation boxes are untouched.
- **Tech:** progress v2 with automatic migration (stars survive),
  hash routes for every screen, WebAudio chimes (offline, no files),
  installable PWA shell, and full keyboard / screen-reader support.
  Still plain files: double-click `index.html` or `python3 server.py`.

## Bofur's voice (ElevenLabs)

Bofur has an ElevenLabs voice throughout: all 494 spoken lines
(sounds, words, instructions, praise) are pre-made clips in
`assets/audio/`, with the device reader voice kept only as a
missing-clip fallback. Tablet stays fully offline. The owner chose
the free plan, so the current voice is the premade "Liam" (energetic
young American male, Flash model, ~7,300 credits); the designed
little-boy puppy voice described in `tools/voice_manifest.py`
(eager young-boy puppy, Paw Patrol energy) and library voices like
Teddy Twinkle need a paid plan — regenerate with `--force` after
upgrading (see `assets/audio/README.md`). Any clip can later be
replaced by a family recording of the same name.

## Validation (unchanged from LAUNCH.md)

- [x] Bofur's voice clips generated (`tools/check_voice.py
  --require-files` passes, 494/494).
- [ ] Bofur's voice heard and approved on the family tablet.
- [ ] Anya completes all four trail sections plus writing her name.
- [ ] Stars and progress survive closing and reopening.

## Grilling follow-up: what "done" means — Final

Status: Final (accepted by owner). Acceptance: the owner said
"I accept as written" in this session (2026-12-12) in response
to the scope contract below. This section does not amend
`LAUNCH.md` (Final, accepted by owner). Accepting this
definition does not mean the remake is done; the Validation
boxes above still govern that.

### Settled

- Subject of this interview: the Phonics follow-up — define what
  "done" means for the remake (validation, voice approval, and
  scope boundary), not the next Learniverse app and not a Learniverse-wide
  suite plan.
- Record target: this file (`REMAKE.md`), following the existing
  per-app decision-record convention.
- Voice bar for "done": Bofur's current ElevenLabs voice heard and
  approved on the family tablet is enough. Family recordings are an
  optional later swap (any clip can be replaced by a same-name
  recording), not a blocker for calling the remake done. This
  resolves, for the remake's definition of done, the drift between
  the `LAUNCH.md` family-recordings wording and this file's
  Validation list; `LAUNCH.md` itself is not amended.
- "Done" is a closed list: the remake is done exactly when every
  item in the Validation list above is ticked. No extra technical
  gates and no daily-use soak period are required. Anything found
  afterwards is a fix or a future idea, not a retroactive reason
  the remake was unfinished.
- Completion standard: Anya completes all four trail sections plus
  writing her name on the family tablet using Bofur's in-app
  prompts plus ordinary encouragement, with no grown-up rescue
  needed. If a grown-up must explain how to escape a screen, work
  around something broken, or finish a step for her, that item
  stays unticked until the cause is fixed. This keeps the
  `LAUNCH.md` "without getting stuck" meaning for the remake.
- Change boundary: open polish. While chasing the four ticks,
  blocker fixes and other improvements noticed along the way are
  in bounds before the remake is called done (not blocker-fixes-
  only, not validation-only).
- Outer limit: none chosen. Even new sections or story content
  may be added before "done," and the finish line moves when a
  new idea seems worth including.
- Governing rule (resolves the conflict above): freeze at
  validation. Polish and new content, including new sections or
  story content, may be added only before the tablet validation
  run begins. Once that run begins, scope freezes: no new
  additions, blocker fixes only, and the closed Validation list
  governs "done." Ideas arriving after the freeze are post-done
  work needing their own approval. The owner explicitly chose
  this wider pre-freeze boundary over the `LAUNCH.md` non-goals
  for the remake's definition of done; `LAUNCH.md` itself is not
  edited.

### Scope contract (Final — accepted by owner)

- Deliverable in scope: the Bofur's Phonics app under `phonics/`
  brought to "done" as defined here, plus the ticked Validation
  list in this file as the evidence record. No other Learniverse app
  is in scope.
- Done means (closed checklist — every item ticked, nothing
  more required):
  1. Voice clips generated (already ticked: 494/494).
  2. Current ElevenLabs voice heard and approved by the owner
     on the family tablet (family re-recordings optional later).
  3. Anya completes all four trail sections plus writing her
     name on the family tablet with in-app prompts and ordinary
     encouragement, no grown-up rescue needed.
  4. Stars and progress survive closing and reopening the app.
- Change boundary: before the validation run begins, open
  polish with no outer limit (new sections/stories allowed).
  From the start of the validation run (the owner's first
  attempt to tick Validation items on the tablet), scope is
  frozen to blocker fixes only. "Go" or similar execution words
  never widen this boundary; post-freeze additions need explicit
  approval of a wider boundary or a follow-up interview.
- Constraints carried from `LAUNCH.md` (Final): fully offline,
  locally installed, no accounts, ads, or purchases; Anya-first
  on the family tablet. Deferred proposals (Bofur app suite,
  mobile app stores) stay deferred; accepting this record
  approves none of them.
- Out of scope for reaching "done": extra technical gates
  beyond the checklist, a daily-use soak period, multi-child
  profiles or sync, other Learniverse apps, and editing `LAUNCH.md`.
- Risks: progress lives only in tablet browser storage, so a
  wipe loses stars (accepted in `LAUNCH.md`, no mitigation);
  unbounded pre-freeze polish can indefinitely delay the
  validation run, so "done" also depends on the owner choosing
  to start validation and thereby trigger the freeze.
- This interview authorizes no implementation. Building or
  changing the app requires a separate explicit request.

### Open

- (none — scope contract accepted as written; section is Final)
