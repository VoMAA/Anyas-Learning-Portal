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
- `counting/` — placeholder for now
- `space/` — placeholder for now
- `colours/` — placeholder for now
- `shapes/` — placeholder for now
- `memory/` — placeholder for now

## Design

See [DESIGN.md](DESIGN.md) for the full visual and interaction design brief.
- `references/` holds the visual target images that every screen is built to match.
- `assets/` holds all generated artwork.

Plain HTML, CSS, and JavaScript only. No frameworks, no build step, no external CDNs or fonts, hosted on GitHub Pages.
