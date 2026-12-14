# Bofur photos

The mascot everywhere is the standalone painted corgi animated on
the header canvas (`bofur.js`) — no photo in a circle any more.
His artwork lives here: `source-profile.png`, `source-front.png`
and `source-rear.png` are the painted character views, and
`pup-*.png` are the jointed parts and whole views cut from them
by `tools/build_bofur_art.py` (rerun it after changing a source;
never edit the `pup-*.png` outputs or `bofur-art.js` by hand).
The older cartoon, portrait and dog-house pictures in this folder
are kept family art but are no longer used by the header. These
real photos appear in the "Meet the real Bofur" card on the home
screen:

- `bofur-happy.jpg` — Bofur loafing, facing the camera.
- `bofur-star.jpg` — Bofur upside down and joyful.
- `bofur-try.jpg` — Bofur resting his head on shoes.
- `word-<word>.png` — example-word pictures, e.g. `word-apple.png`,
  `word-sun.png`, `word-tiger.png`. Square, plain background, Bofur with the
  object if you can manage it!

PNG or JPG, at least 1024px on the long side. If a file is missing, the app
keeps using the built-in drawing (or text, for words) — nothing breaks.
