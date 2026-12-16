# Bofur's Counting

Kindergarten-readiness counting and number sense (ages 4–5), styled as a Learniverse space world. Open it from the counting planet (mint planet "3") on the home screen. Plain HTML/CSS/JS, offline, no build step.

## Modes

- **COUNT!** — *Count Them*: tap each moon/rocket once to tag it (numbers appear as tags; spoken voice comes later with Gemini), then answer "How many altogether?" — the last number tells the total. *Give Bofur*: count out exactly N into the basket (drag items onto the basket — they follow her finger — or tap them; drag basket items back to the tray to undo); wrong amounts get a gentle spoken recount, never a fail.
- **HOW MANY DOTS?** — 1–5 dice-pattern dots flash for ~1.8s, hide under the moon, then pick from 3 big numeral cards. Wrong picks uncover the dots and count together.
- **MAKE 5!** — *Shake & Spill*: counters split between the log and the pond on 5-/10-frames; name each group and see "3 and 2 make 5". *Hiding Cave*: some of 5 (later 10) hide — how many are hiding? The cave opens to verify.
- **NUMBER HOP!** — Bofur on a 1–10 (later 1–20) stepping-stone path: counting on and backward — tap the landing stone, or drag Bofur himself onto it (the stone lights up under him); wrong answers hop-and-count together. *More or Fewer*: compare two sets, then items pair up 1-to-1 so the extra ones show.
- **CATCH BOFUR!** — Bofur counts a row, sometimes skipping, double-counting, or out of order. Tap "Wait, count again!" or "Good job!"; catching a mistake means teaching him by tapping each item in order.
- **COUNT UP!** — tap **+1**, **+10** or **+100** and watch the place-value board grow: ones are dots, tens are 10-dot bundles, hundreds are 10x10 flats. Crossing a boundary regroups with a flash and says why — "10 ones make a ten; 10 tens make a hundred" — and the board always reads back the split ("2 TENS + 3 ONES = 23"). *Count Up* mode is free play (BACK undoes a jump, AGAIN resets); *Get There!* asks for an exact target, where overshooting just says "Too far! Tap BACK and try a smaller jump" and a clean arrival gets a big cheer. Totals read in full ("one hundred and thirty") in the speech bubble.

Wrong answers always wobble gently and recount together. No timers, no scores to lose, no red X.

## Adaptive engine and progress

Progress persists in `localStorage` under `bofur-counting-v1`, per skill: `correspondence_10`, `cardinality_give_n`, `subitizing_5`, `bonds_5`, `bonds_10`, `counting_on_back`, `compare_sets`, `teens_11_20`.

Each round records first-try success only. Rolling last-5 accuracy ≥ 80% raises the range (1–5 → 1–10 → 11–20); two misses in a row lower it again and restores dot-cue guides on numeral cards.

Dashboard hook (also used by the in-app GROWN-UPS view):

```js
window.BofurCounting.onSkillUpdate = function (p) { /* {skillId, attempts, accuracy, level} */ };
window.BofurCounting.subscribe(fn);       // same payloads, multiple listeners
window.addEventListener('bofur-counting-skill', function (e) { /* e.detail */ });
window.BofurCounting.getProgress();        // full snapshot
window.BofurCounting.showView('peek');     // hub | count | peek | bonds | hop | silly | up | grownups
```

Deep links: `counting/?view=hop&tab=compare` (`tab` accepts `give`, `cave`, `compare`).

Voice: none for now — Bofur's lines appear as speech-bubble text and counted numbers show as tags. His recorded Gemini voice comes later behind the same `say()` seam. Tap Bofur on any screen to re-show the last line.
