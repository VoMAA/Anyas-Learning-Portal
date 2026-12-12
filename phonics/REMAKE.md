# Remake — status: building (Wonder Full pass)

Holistic remake of Reading and Phonics with Bofur. Settled launch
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
