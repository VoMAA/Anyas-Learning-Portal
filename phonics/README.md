# Bofur's Phonics

A browser reading app for 4–5 year olds, starring Bofur the corgi.
Every activity is open from the start — letters run A to Z, and
the word games prefer words whose sounds are known, falling back
to all 48 words when none are learned yet. No dependencies, fully
offline, no accounts, no ads.

## Start

```sh
python3 server.py
```

Then open `http://localhost:8000/phonics/` in a browser (tablet works best).
You can also just double-click `index.html` — everything runs from
files, no build step. On the family tablet you can "Add to Home
Screen": the app installs and keeps working with no network at all.

## The journey

1. **Letter Sounds** — a sky of letter planets, A to Z. The next
   letter glows; learned letters get a soft outline. Each letter page is
   Hear it → Say the word → Trace it → "I learned it!".
2. **Blend It / Spell It** — tap each sound, then drag the star all
   the way across the track under the word to blend the sounds
   together; then build words from tiles (tap or drag, with undo).
   48 decodable CVC words, open from the start.
3. **Tracing** — big and little letters side by side on one card with
   one shared progress bar. The dotted guide shows numbered start
   points and direction arrows, finished strokes tick green, and
   **Watch** shows Bofur's paw writing each stroke in order.
   Four crayon colours; ANYA / MOM / DAD can be written letter
   by letter (mixed cases, as briefed).
4. **Games with Bofur** — Pop the Sound, First Sound, Feed Bofur
   (tap the word, or drag it onto Bofur/the food picture to feed him).
   Only taught content, never a fail state.

Plus a **Grown-ups** corner with a per-letter progress table
(top-right, out of little fingers' way).

## Bofur himself

Bofur is the astronaut corgi artwork (`assets/Bofur-Astronaut.png`
on the home screen). In Phonics he appears as the buddy beside
each screen's banner: tap him to hear his last line again in the
speech bubble. His paw (`assets/bofur/paw-sun.png`) writes the
letter during **Watch**.

Bofur has no spoken voice for now: his lines appear as
speech-bubble text. His recorded voice will be produced later
with Gemini and wired in behind the app's `say()` seam;
no audio files are bundled until then. Every letter sound, word,
instruction, and praise line is plain text in the app/curriculum data.

## How it is organized

- `curriculum.js` — lesson order, letter sounds, actions, example
  words, and the 48-word decodable bank. Edit this to change what
  is taught and in what order.
- `app.js` — hub, all screens, games, tracer, and progress (plain script,
  no framework). Progress lives in `localStorage`
  (`bofur-progress-v2`); old `bofur-progress` letters migrate across
  automatically. Stored skills are sanitised on load, so a corrupt
  or old save can never crash a lesson.
- `app.css` — space styling on the shared Learniverse design system, Baloo 2 bundled in
  `assets/fonts/` so every tablet shapes letters identically.
- `tools/` — regression checks for the current app (`check_tracer.py`
  guards the authored stroke guides and true start dots).
- `server.py` — the project's own static server (stdlib only);
  code is served no-store so fixes always reach the tablet.
- `sw.js` + `manifest.webmanifest` — offline install shell.
  Code is network-first, pictures/fonts cache-first. Bump the
  `?v=` in `index.html` and `CACHE` in `sw.js` together on release.
- `LAUNCH.md` — the accepted launch record and checklist.
- `REMAKE.md` — history: what the earlier Wonder Full remake changed,
  and why. Superseded by the current space remake described above.
