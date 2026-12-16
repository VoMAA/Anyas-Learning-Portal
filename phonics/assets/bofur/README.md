# Bofur artwork in Phonics

The mascot everywhere is the astronaut corgi
(`../../assets/Bofur-Astronaut.png`, shared with the Learniverse
home screen). Tap him to repeat the last speech-bubble line.

The one phonics-local asset the app loads is `paw-sun.png` —
Bofur's paw, drawn writing the letter during **Watch** in Tracing
and in the letter lesson. It is precached in `sw.js` for offline use.

Everything else in this folder is archived family art kept for
future use (cartoon/portrait/house pictures, dot and paw variants,
ticket bones, SVG drafts, and the painted `source-*.png` views).
The old animated-canvas pup pipeline (`build_bofur_art.py`,
`bofur-art.js`, `pup-*.png`, `bofur.js`) was removed in the
end-to-end audit: nothing loaded it any more, and the guards for
that design (`check_bofur.py`, `check_race_track.py`) only ever
failed against the current app. The sources remain if that art is
ever wanted again.

Real photos in this folder (not currently placed on any screen):

- `bofur-happy.jpg` — Bofur loafing, facing the camera.
- `bofur-star.jpg` — Bofur upside down and joyful.
- `bofur-try.jpg` — Bofur resting his head on shoes.
