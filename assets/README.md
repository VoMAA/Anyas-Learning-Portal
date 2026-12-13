# Generated Artwork (`assets/`)

All artwork for Anya's Learning Portal lives here as pre-generated image assets. Never hand-author SVG characters, planets, scenes, CSS-shape artwork, or emoji hero art in app code.

## Asset Rules

- **Format:** Transparent PNG, 2K where possible, generated with Nano Banana 3 (Google Flow Image Extract / transparent generation).
- **Naming:** `kebab-case` by subject and role, e.g.:
  - `bofur-astronaut.png`
  - `planet-phonics-a.png`
  - `planet-counting-3.png`
  - `planet-alphabet-aa.png`
  - `rocket-coral.png`
  - `moon-smiling.png`
  - `bg-space-scene.png`
- **Composition:** One subject per file, generous transparent padding, and no baked-in text except hero letters that are part of the object.
- **Style lock (use in every generation prompt):** Modern children's picture-book illustration, soft shapes, thick outlines, candy colours from the `DESIGN.md` tokens (`#141B3D`, `#1F2A5C`, `#FFF6E5`, `#FF6B6B`, `#FFC93C`, `#4ECDC4`, `#9B5DE5`, `#4EA8FF`), deep space navy world, faces on objects, joyful and dynamic.
- **Security:** Never commit API keys or credentials. This repository is public.
