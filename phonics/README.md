# Reading and Phonics with Bofur

A browser reading app for 4–5 year olds, starring Bofur the corgi.
Teach first, then play — letters run A to Z, and decodable words
unlock as soon as their sounds are known (first up: "bed", once
a–e are learned). No dependencies, fully offline, no accounts,
no ads.

## Start

```sh
python3 server.py
```

Then open `http://localhost:8000/` in a browser (tablet works best).
You can also just double-click `index.html` — everything runs from
files, no build step. On the family tablet you can "Add to Home
Screen": the app installs and keeps working with no network at all.

## The journey (trail 1–4)

1. **Letter Sounds** — one ABC race track from START to FINISH, with
   a paw-print token that drives to each next letter as Anya learns.
   Each letter page is Hear it → Say the word → Trace it → "I learned
   it!".
2. **Blend It / Spell It** — 48 decodable CVC words that unlock
   exactly when their sounds are taught. Tap sounds, sweep them
   together; then build words from tiles (with undo).
3. **Tracing** — a practice lap on the same ABC race track, for every
   letter, finger or stylus. Each guide is the letter's real
   writing path with numbered start dots, and "Watch Bofur" draws
   it stroke by stroke; three crayon colours and a paw progress
   meter keep it playful.
4. **Games with Bofur** — Pop the Sound, First Sound, Feed Bofur,
   and Trace the Word. Only taught content, never a fail state.

Plus special words to write — ANYA, MOM, DAD — a star jar and a
printable star certificate, and a **Grown-ups** corner with a
per-letter progress table (top-right, out of little fingers' way).

## Bofur's voice and family photos

Bofur speaks in his own voice — an energetic young ElevenLabs voice
("Liam") saved as offline mp3 clips (the tablet needs no internet
and no key). A paid ElevenLabs plan can regenerate the same script
with a custom little-boy puppy voice later. Every letter sound, word, instruction, and
praise line has a clip; anything missing falls back to the device
reader voice. See [assets/audio/README.md](assets/audio/README.md)
to generate or redo clips (one-time, on a computer, with an
ElevenLabs API key), or to swap any clip for a family recording.

- Photos: see [assets/bofur/README.md](assets/bofur/README.md)
- Voice clips: see [assets/audio/README.md](assets/audio/README.md)

## How it is organized

- `curriculum.js` — lesson order, letter sounds, actions, example
  words, and the 48-word decodable bank. Edit this to change what
  is taught and in what order.
- `app.js` — all screens, games, tracer, and progress (plain script,
  no framework). Progress lives in `localStorage`
  (`bofur-progress-v2`); old `bofur-progress` stars migrate across
  automatically.
- `styles.css` — storybook-garden styling, Baloo 2 bundled in
  `assets/fonts/` so every tablet shapes letters identically.
- `tools/` — Bofur's voice studio plus regression checks:
  `voice_manifest.py` holds every spoken line, `generate_voice.py`
  makes the clips with ElevenLabs, `check_voice.py` proves app and
  script agree, and `check_race_track.py` keeps the letters on one
  continuous track.
- `server.py` — the project's own static server (stdlib only);
  code is served no-store so fixes always reach the tablet.
- `sw.js` + `manifest.webmanifest` — offline install shell.
  Code is network-first, pictures/fonts cache-first. Bump the
  `?v=` in `index.html` and `CACHE` in `sw.js` together on release.
- `LAUNCH.md` — the accepted launch record and checklist.
- `REMAKE.md` — what the Wonder Full remake changed, and why.
