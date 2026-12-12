/* Curriculum data: single source of truth for letters, words, and lesson order.
   Audio slots: assets/audio/<id>.mp3 (or .wav). Add your recordings there;
   the app falls back to built-in speech when a file is missing.

   Lesson order runs A to Z: A is the very first letter, so a fresh
   (or newly reset) Start card always offers A. Every decodable word
   lists the letters it needs, so blending, spelling, and games only
   ever use sounds Anya has been taught — the first word (bed)
   unlocks as soon as a–e are learned. */
"use strict";

/* One continuous ABC race track. Letters are taught in this order;
   the Sounds and Tracing boards show the same unbroken A-to-Z track. */

var BOFUR_LESSON_ORDER = [
  "a", "b", "c", "d", "e", "f",
  "g", "h", "i", "j", "k", "l",
  "m", "n", "o", "p", "q", "r", "s",
  "t", "u", "v", "w", "x", "y", "z"
];

/* sound: the pure phoneme, spoken alone.
   say:   the friendly full phrase ("sss, as in sun").
   action: a movement Anya can copy while she says the sound.
   glyph: a picture cue for the example word (content, not UI chrome).
   wordSay: how to say the example word for built-in speech. */
var BOFUR_LETTERS = {
  a: { sound: "ah", say: "ah, as in apple", word: "apple", wordSay: "apple", glyph: "🍎", action: "Pretend to bite a crunchy apple!" },
  b: { sound: "buh", say: "buh, as in ball", word: "ball", wordSay: "ball", glyph: "⚽", action: "Bounce an invisible ball — buh, buh, buh!" },
  c: { sound: "kuh", say: "kuh, as in cat", word: "cat", wordSay: "cat", glyph: "🐱", action: "Curl your fingers like cat paws!" },
  d: { sound: "duh", say: "duh, as in dog", word: "dog", wordSay: "dog", glyph: "🐶", action: "Pat Bofur gently — duh, duh, duh!" },
  e: { sound: "eh", say: "eh, as in egg", word: "egg", wordSay: "egg", glyph: "🥚", action: "Pretend to crack an egg — eh!" },
  f: { sound: "fff", say: "fff, as in fish", word: "fish", wordSay: "fish", glyph: "🐟", action: "Swim your hands like a fish — fff!" },
  g: { sound: "guh", say: "guh, as in grapes", word: "grapes", wordSay: "grapes", glyph: "🍇", action: "Pop a grape in your mouth — guh!" },
  h: { sound: "huh", say: "huh, as in hat", word: "hat", wordSay: "hat", glyph: "🧢", action: "Put on a pretend hat — huh!" },
  i: { sound: "ih", say: "ih, as in igloo", word: "igloo", wordSay: "igloo", glyph: "❄️", action: "Shiver in the snow — ih, ih, ih!" },
  j: { sound: "juh", say: "juh, as in jam", word: "jam", wordSay: "jam", glyph: "🍓", action: "Wiggle like wobbly jam — juh, juh!" },
  k: { sound: "kuh", say: "kuh, as in kite", word: "kite", wordSay: "kite", glyph: "🪁", action: "Fly a kite high — kuh, kuh!" },
  l: { sound: "lll", say: "lll, as in lion", word: "lion", wordSay: "lion", glyph: "🦁", action: "Lick a pretend lollipop — lll!" },
  m: { sound: "mmm", say: "mmm, as in moon", word: "moon", wordSay: "moon", glyph: "🌙", action: "Rub your tummy — mmm, yummy!" },
  n: { sound: "nnn", say: "nnn, as in nest", word: "nest", wordSay: "nest", glyph: "🪺", action: "Flap like a baby bird — nnn!" },
  o: { sound: "oh", say: "oh, as in orange", word: "orange", wordSay: "orange", glyph: "🍊", action: "Make a round orange with your arms — oh!" },
  p: { sound: "puh", say: "puh, as in pig", word: "pig", wordSay: "pig", glyph: "🐷", action: "Puff your cheeks — puh, puh!" },
  q: { sound: "kwuh", say: "kwuh, as in queen", word: "queen", wordSay: "queen", glyph: "👑", action: "Wave like a queen — kwuh!" },
  r: { sound: "rrr", say: "rrr, as in rabbit", word: "rabbit", wordSay: "rabbit", glyph: "🐰", action: "Wrinkle your nose like a rabbit — rrr!" },
  s: { sound: "sss", say: "sss, as in sun", word: "sun", wordSay: "sun", glyph: "☀️", action: "Slither like a snake — sss!" },
  t: { sound: "tuh", say: "tuh, as in tiger", word: "tiger", wordSay: "tiger", glyph: "🐯", action: "Tick-tock like a clock — tuh, tuh!" },
  u: { sound: "uh", say: "uh, as in umbrella", word: "umbrella", wordSay: "umbrella", glyph: "☂️", action: "Open an umbrella — uh, uh!" },
  v: { sound: "vvv", say: "vvv, as in van", word: "van", wordSay: "van", glyph: "🚐", action: "Drive a van — vvv, vvv!" },
  w: { sound: "wuh", say: "wuh, as in whale", word: "whale", wordSay: "whale", glyph: "🐳", action: "Splash like a whale — wuh!" },
  x: { sound: "ks", say: "ks, as in box", word: "box", wordSay: "box", glyph: "📦", action: "Open a surprise box — ks!" },
  y: { sound: "yuh", say: "yuh, as in yo-yo", word: "yo-yo", wordSay: "yo yo", glyph: "🪀", action: "Yo-yo up and down — yuh, yuh!" },
  z: { sound: "zzz", say: "zzz, as in zebra", word: "zebra", wordSay: "zebra", glyph: "🦓", action: "Buzz like a bee — zzz!" }
};

/* Decodable CVC word bank (48 words). Each word lists the lesson
   letters it needs, so games only ever use sounds the child has been
   taught. hint: a gentle spoken clue. glyph: picture cue. */
var BOFUR_WORDS = [
  /* Early words (unlock as soon as their letters are taught) */
  { word: "sat", sounds: ["s", "a", "t"], glyph: "🪑", hint: "I sat on the mat." },
  { word: "pat", sounds: ["p", "a", "t"], glyph: "🐾", hint: "Pat Bofur gently." },
  { word: "tap", sounds: ["t", "a", "p"], glyph: "👆", hint: "Tap, tap, tap!" },
  { word: "nap", sounds: ["n", "a", "p"], glyph: "😴", hint: "Time for a little nap." },
  { word: "pin", sounds: ["p", "i", "n"], glyph: "📌", hint: "A pin on the board." },
  { word: "tin", sounds: ["t", "i", "n"], glyph: "🥫", hint: "A tin of beans." },
  { word: "pan", sounds: ["p", "a", "n"], glyph: "🍳", hint: "Eggs in the pan." },
  { word: "sip", sounds: ["s", "i", "p"], glyph: "🧃", hint: "Sip your juice." },
  { word: "tip", sounds: ["t", "i", "p"], glyph: "💡", hint: "The tip of your nose." },
  { word: "pit", sounds: ["p", "i", "t"], glyph: "🍑", hint: "The pit in a peach." },
  /* More short-vowel words */
  { word: "man", sounds: ["m", "a", "n"], glyph: "🧍", hint: "A kind man." },
  { word: "map", sounds: ["m", "a", "p"], glyph: "🗺️", hint: "A treasure map." },
  { word: "mat", sounds: ["m", "a", "t"], glyph: "🧘", hint: "Sit on the mat." },
  { word: "dog", sounds: ["d", "o", "g"], glyph: "🐶", hint: "Bofur is a dog!" },
  { word: "dig", sounds: ["d", "i", "g"], glyph: "⛏️", hint: "Dig in the garden." },
  { word: "cot", sounds: ["c", "o", "t"], glyph: "🛏️", hint: "A cosy cot." },
  { word: "cap", sounds: ["c", "a", "p"], glyph: "🧢", hint: "A cap on your head." },
  { word: "cat", sounds: ["c", "a", "t"], glyph: "🐱", hint: "The cat says meow." },
  { word: "mop", sounds: ["m", "o", "p"], glyph: "🧹", hint: "Mop the floor." },
  { word: "top", sounds: ["t", "o", "p"], glyph: "🎽", hint: "A stripy top." },
  { word: "pot", sounds: ["p", "o", "t"], glyph: "🍲", hint: "Soup in the pot." },
  { word: "kid", sounds: ["k", "i", "d"], glyph: "🧒", hint: "That's you — a kid!" },
  /* Words with e and u */
  { word: "bed", sounds: ["b", "e", "d"], glyph: "🛏️", hint: "Time for bed." },
  { word: "red", sounds: ["r", "e", "d"], glyph: "🔴", hint: "A red ball." },
  { word: "pet", sounds: ["p", "e", "t"], glyph: "🐾", hint: "Bofur is a pet." },
  { word: "ten", sounds: ["t", "e", "n"], glyph: "🔟", hint: "Count to ten!" },
  { word: "pen", sounds: ["p", "e", "n"], glyph: "🖊️", hint: "Draw with a pen." },
  { word: "run", sounds: ["r", "u", "n"], glyph: "🏃", hint: "Run, run, run!" },
  { word: "sun", sounds: ["s", "u", "n"], glyph: "☀️", hint: "The sun is warm." },
  { word: "bun", sounds: ["b", "u", "n"], glyph: "🍞", hint: "A yummy bun." },
  { word: "hat", sounds: ["h", "a", "t"], glyph: "🎩", hint: "A hat on Bofur?" },
  { word: "hot", sounds: ["h", "o", "t"], glyph: "🌡️", hint: "Careful, it's hot!" },
  { word: "bug", sounds: ["b", "u", "g"], glyph: "🐛", hint: "A tiny bug." },
  { word: "bus", sounds: ["b", "u", "s"], glyph: "🚌", hint: "The bus goes beep!" },
  { word: "fan", sounds: ["f", "a", "n"], glyph: "🪭", hint: "Fan to keep cool." },
  { word: "fin", sounds: ["f", "i", "n"], glyph: "🐟", hint: "A fish has a fin." },
  { word: "lip", sounds: ["l", "i", "p"], glyph: "👄", hint: "Smile with your lips." },
  { word: "log", sounds: ["l", "o", "g"], glyph: "🪵", hint: "A log by the fire." },
  /* Words with j, w, v, x, y, z */
  { word: "jam", sounds: ["j", "a", "m"], glyph: "🍓", hint: "Jam on toast." },
  { word: "jet", sounds: ["j", "e", "t"], glyph: "✈️", hint: "A jet in the sky." },
  { word: "jog", sounds: ["j", "o", "g"], glyph: "🏃", hint: "Jog with Bofur." },
  { word: "fox", sounds: ["f", "o", "x"], glyph: "🦊", hint: "A clever fox." },
  { word: "box", sounds: ["b", "o", "x"], glyph: "📦", hint: "Toys in the box." },
  { word: "van", sounds: ["v", "a", "n"], glyph: "🚐", hint: "A van vrooms by." },
  { word: "web", sounds: ["w", "e", "b"], glyph: "🕸️", hint: "A spider web." },
  { word: "win", sounds: ["w", "i", "n"], glyph: "🏆", hint: "You win a star!" },
  { word: "zip", sounds: ["z", "i", "p"], glyph: "🤐", hint: "Zip up your coat." },
  { word: "yak", sounds: ["y", "a", "k"], glyph: "🐂", hint: "A fluffy yak." }
];
