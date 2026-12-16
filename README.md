# Bofur's Learniverse

Space-adventure learning games with Bofur the corgi, made for Anya's tablet. This home page links to the small learning apps (the "learning worlds").

## Preview locally

Open `index.html` in a browser, or from this folder run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

## Apps

- `phonics/` — Bofur's Phonics (the full app, including the alphabet; start it with `python3 phonics/server.py`)
- `counting/` — Bofur's Counting: tap-and-count + Give-Bofur, quick-peek subitizing, number bonds (Shake & Spill, Hiding Cave), hop/count-on + more-or-fewer, Silly Bofur counting check, and a count-up (+1/+10/+100) place-value game; adaptive levels, per-skill progress and a grown-ups dashboard hook (`window.BofurCounting`)
- `space/` — Bofur's Space (Solar System Explorer): build the solar system with orbiting planets (+ Moon around Earth), spin-the-Earth day/night, planet detective, rocky-vs-giant sorting and size line-ups, moon shapes and comet/asteroid spotting, spoken voice with mute toggle, adaptive levels, per-skill progress (`window.BofurSpace`), and a My Space Station treasure sandbox
- `colours/` — Bofur's Colours: paint mixing (2–3 colours, equal ratios), tap-the-rainbow guided by Bofur's speech bubbles, 24 tap-to-fill colouring pictures plus free drawing (6 tools, 3 brush sizes, 14 colours), and an RGB slider lab with a copy-that-colour game
- `shapes/` — Bofur's Shapes: sides & corners detective (with shape sorting), tap-the-glowing-lines shape builder, drag-and-turn shape puzzles, roll-or-stack/stamp-it solids lab, find-the-shape position quest, and a My Shape City builder; adaptive levels, per-skill progress and a grown-ups dashboard hook (`window.BofurShapes`)
- `memory/` — placeholder for now

## Design

See [DESIGN.md](DESIGN.md) for the full visual and interaction design brief.
- `references/` holds the visual target images that every screen is built to match.
- `assets/` holds all generated artwork.

Plain HTML, CSS, and JavaScript only. No frameworks, no build step, no external CDNs or fonts, hosted on GitHub Pages.
