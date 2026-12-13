Anya's Learning Portal: Design Brief
Read this before touching any screen. It overrides your defaults. When this brief and your instincts disagree, this brief wins.
Who this is for
Anya, age 4 turning 5. She cannot read instructions yet. Every screen must be understandable from pictures, colour, size, and sound alone. If a screen needs a sentence to explain it, the screen is wrong. She loves space. Bofur the corgi is the mascot. The feeling is a friendly space adventure, never a classroom worksheet.
The look in one line
Deep space navy scene, glowing candy colours, huge illustrated objects, chunky type, everything looks soft enough to squeeze. Think a toy, not a website. Destinations are objects in a scene (planets, rockets, moons), never cards in a grid.
Colour tokens (use exactly these, invent no others)
--space: #141B3D (background, deep navy)
--space-2: #1F2A5C (panels, slightly lighter navy)
--starlight: #FFF6E5 (main text on navy, warm cream, never pure white)
--coral: #FF6B6B (primary action)
--sunny: #FFC93C (rewards, stars, highlights)
--mint: #4ECDC4 (secondary action, success)
--grape: #9B5DE5 (accents, magic)
--sky: #4EA8FF (links, info)
Navy is the stage, colours are the actors. One dominant candy colour per screen plus sunny for rewards. Never grey. Never pure white backgrounds. Full saturation or nothing; no muted or pastel-washed versions.
Typography
No external fonts. Stack: font-family: "Baloo 2", "Comic Sans MS", "Chalkboard SE", system-ui, sans-serif;
Hero letters/numbers: weight 800, minimum 96px. The letter IS the hero.
Headings: weight 800, 40px minimum.
Buttons and banners: weight 700, 28px minimum.
Nothing on screen smaller than 20px.
Title treatment: cream letters with candy-coloured accent letters, thick dark outline or layered shadow, like the home-screen target.
Shape and space
No rounded-rectangle tiles as destinations. Tappable things are illustrated objects: planets, rockets, stars, moons, Bofur.
Buttons/banners that must exist: full pill radius, 4px chunky border, coloured offset shadow (0 8px 0 rgba(0,0,0,0.25)), compress on tap (translateY(4px), shadow shrinks). Pressable toy feel.
Tap targets minimum 88px both dimensions; primary actions 120px or more. Minimum 24px gaps between tappable things. Crowding is banned; if it does not fit, make fewer, bigger things.
Sharp corners banned. Thin 1px borders banned.
Layout rules
One hero element per screen. One obvious thing to tap first.
Picture first, always. A destination is a big picture with a short label banner under it, never a label with a small icon beside it.
Back button: same place every screen, top-left, big pill with a house or arrow picture, minimum 72px tall. Home always reachable in one tap.
No scrolling on a single activity screen. If it scrolls, it is two screens.
Backgrounds are scenes, not flat colour: stars, a smiling crescent moon, planet arcs, dotted rocket trails, soft glow behind the hero.
Asymmetry welcome: objects at different heights and sizes, slight rotations, Bofur overlapping an edge. Perfect grids of identical boxes are banned.
Motion and feedback
Every tap reacts within 100ms: squash-and-stretch (1 to 0.92 to 1.05 to 1), colour flash, or wiggle. Silent still buttons banned.
Correct: confetti or star burst, sunny colour, happy sound. Big, unmissable.
Wrong: gentle wobble, no red X, no buzz, no fail sound. Correct choice glows softly.
Idle screens breathe: slow float on hero and destinations at different speeds, twinkling stars.
Respect prefers-reduced-motion: tone down, never remove feedback entirely.
Art rules (non-negotiable)
You do not draw. No hand-authored SVG characters, planets, or scenes. No CSS-shape artwork. No emoji as hero art.
All artwork is generated image assets in assets/, produced outside this repo (Nano Banana 3 via Google Flow: transparent PNGs, Image Extract layers from mockups, 2K downloads). Your job is layout, tap targets, animation, and sound around those assets.
If an asset is missing, stop and tell me what you need, with the exact prompt you would use to generate it. Never substitute your own drawing.
Faces on objects: Anya trusts things with faces. Keep that in every generation prompt you propose.
Text stays real text (titles, banners, letters she is learning) so it stays crisp and editable. Artwork carries pictures, not words, except hero letters baked into a planet asset when the target shows it that way.
Banned defaults (catch yourself, stop, redo)
White or light-grey cards, pale backgrounds
Rows or grids of identical rounded rectangles
Small icons beside text labels
Thin borders, subtle shadows, "clean minimal" anything
Grey text, grey buttons, grey anything
Centred column of text with a button under it
Default font at default weights and sizes
Flat navy background with nothing on it
Visual targets and the screenshot loop
Every screen has a target image in references/. Build to match the target's composition, colours, and shapes. The target is a mood and layout spec, not a pixel spec.
After building or changing any screen: screenshot it at tablet landscape size, compare against the target, name three specific things that look boring, plain, or off-brief, fix them, screenshot again, then show me. Never declare a screen done on the first render, and never show me a draft you have not critiqued.
The home screen is the golden screen. Once I approve it, every other screen clones its visual language: same scene background family, same banner style, same motion feel.
Self-check before delivering any screen
Could Anya tell what to tap without reading?
Is there one hero, huge and obvious?
Is the background a scene, not flat colour?
Are all colours from the token list, full saturation?
Does every tappable thing react visibly when tapped?
Would this look at home next to a toy, or next to a spreadsheet?
Any wrong answer: fix before delivering.
