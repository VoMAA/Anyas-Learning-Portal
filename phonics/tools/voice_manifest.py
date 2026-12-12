"""Every line Bofur speaks, as clip-id -> text for ElevenLabs.

Single source of truth for generation: letter sounds, words, and each
spoken sentence in app.js (fixed lines plus the bounded per-letter /
per-word / per-count variants). Two-variable sentences are split into
short clips the app plays back-to-back (e.g. "That one says sss." +
"Find ah, as in apple!"), so no combination count ever explodes.

app.js asks for these ids via playClip/playClips; any id without a
generated mp3 falls back to the device reader voice, so a partial
manifest still works. Run tools/check_voice.py to verify coverage.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

VOICE_NAME = "Bofur - Puppy Buddy"
VOICE_DESCRIPTION = (
    "A young American boy's voice, about eight years old, bright and eager, "
    "like an excited puppy hero in a preschool cartoon. High-energy, cheerful "
    "and encouraging, with a warm best-friend tone. Clear, crisp diction so "
    "young children can hear every letter sound, a slightly bouncy rhythm, "
    "never shouty and never babyish."
)
# 100-1000 characters, as the Voice Design endpoint requires.
PREVIEW_TEXT = (
    "Woof! Hello, superstar reader! I'm Bofur, and I'm so excited to learn "
    "with you, best pal! This is the letter S. It says sss, as in sun! "
    "Tap each sound, then sweep them together. You read it! Clever pup! "
    "Don't worry, try again - you can do it! Tail wags for you! What shall "
    "we learn next? Let's go on a reading adventure together!"
)

# Pure phonemes, spelled so text-to-speech says the sound, not a word.
PHONEME_TTS = {
    "a": "ah", "b": "buh", "c": "kuh", "d": "duh", "e": "eh",
    "f": "ffff", "g": "guh", "h": "huh", "i": "ih", "j": "juh",
    "k": "kuh", "l": "ulll", "m": "mmm", "n": "nnn", "o": "oh",
    "p": "puh", "q": "kwuh", "r": "rrr", "s": "sss", "t": "tuh",
    "u": "uh", "v": "vvv", "w": "wuh", "x": "kss", "y": "yuh",
    "z": "zzz",
}

NAME_WORDS = ["anya", "mom", "dad"]
QUAD_NAMES = ["top left", "top right", "bottom left", "bottom right"]
GREETINGS = [
    "Woof! Hello, superstar reader!",
    "Bofur believes in you. Tap a game!",
    "Sniff sniff… I smell a reader!",
    "You are doing brilliantly. Keep going!",
    "Tail wags for you! What shall we learn?",
]
PHOTO_LINES = [
    "That's the real me! Bofur the corgi loafing on the couch.",
    "That's the real me! Bofur upside down and happy.",
    "That's the real me! Bofur resting his head on shoes.",
]


def load_curriculum():
    src = (ROOT / "curriculum.js").read_text(encoding="utf-8")
    letters = {}
    for m in re.finditer(
        r'^\s+([a-z]): \{ sound: "(.*?)", say: "(.*?)", word: "(.*?)", '
        r'wordSay: "(.*?)", glyph: "(.*?)", action: "(.*?)" \},?$',
        src, re.M,
    ):
        ch, sound, say, word, wordsay, _glyph, action = m.groups()
        letters[ch] = dict(sound=sound, say=say, word=word,
                           wordSay=wordsay, action=action)
    words = []
    for m in re.finditer(
        r'\{ word: "(\w+)", sounds: \[([^\]]+)\], glyph: "(.*?)", hint: "(.*?)" \}',
        src,
    ):
        word, sounds, _glyph, hint = m.groups()
        words.append(dict(word=word, hint=hint,
                          sounds=re.findall(r'"([a-z])"', sounds)))
    if len(letters) != 26 or len(words) != 48:
        raise ValueError(
            f"curriculum parse went wrong: {len(letters)} letters, "
            f"{len(words)} words (expected 26 and 48)")
    return letters, words


def build_manifest():
    letters, words = load_curriculum()
    m = {}

    # --- sounds and words (existing playClip slots) ---
    for ch in sorted(letters):
        m[f"letter-{ch}"] = PHONEME_TTS[ch]
    for ch in sorted(letters):
        m[f"word-{letters[ch]['word']}"] = letters[ch]["wordSay"]
    for w in words:
        m.setdefault(f"word-{w['word']}", w["word"])
    for name in NAME_WORDS:
        m[f"word-{name}"] = name.capitalize()

    # --- per-letter sentences and reusable atoms ---
    # Teaching lines stay whole sentences. Short atoms (ui-say-a =
    # "ah, as in apple", ui-lettername-a = "A") are reused by the app
    # in back-to-back clip sequences for game feedback, which keeps
    # every line in Bofur's voice without paying per combination.
    for ch in sorted(letters):
        up, say, action = ch.upper(), letters[ch]["say"], letters[ch]["action"]
        m[f"ui-say-{ch}"] = say
        m[f"ui-lettername-{ch}"] = up
        m[f"ui-starts-with-{ch}"] = f"starts with {up}! Sharp ears!"
        m[f"ui-continue-{ch}"] = (
            f"Welcome back, superstar! Shall we learn the letter {up} "
            f"next? It says {say}!")
        m[f"ui-letter-intro-{ch}"] = (
            f"This is {up}. It says {say}. Tap the big letter, tap the "
            f"word, then trace them both!")
        m[f"ui-known-{ch}"] = f"You already know {up}. Superstar!"
        m[f"ui-learned-{ch}"] = f"Yay! {up} is yours now!"
        m[f"ui-next-up-{ch}"] = f"Next up: {up}!"
        m[f"ui-draw-{ch}"] = (
            f"Draw the big {up} and the little {ch}, any way you like. "
            f"Bofur is watching!")
        m[f"ui-action-{ch}"] = action

    # --- per-word atoms: the hint sentence, reused by four games ---
    for w in words:
        assert w["sounds"][0] in letters  # onset must be a taught letter
        m[f"ui-hint-{w['word']}"] = w["hint"]

    # --- special words: ANYA, MOM, DAD (letters said one by one) ---
    for name in NAME_WORDS:
        spaced = " ".join(name.upper())
        m[f"ui-trace-name-{name}"] = f"Trace the whole word: {spaced}!"
        m[f"ui-wrote-name-{name}"] = (
            f"You wrote {spaced}! Bofur is doing happy spins!")
    # Flash mumbled spaced D-A-D in this one clip; hyphens keep it clear.
    m["ui-trace-name-dad"] = "Trace the whole word: D-A-D!"

    # --- games menu: one line per learned-letter count ---
    for n in range(1, 27):
        noun = "letter" if n == 1 else "letters"
        m[f"ui-count-{n}"] = f"You learned {n} {noun}! Pick a game, superstar!"

    # --- fixed lines ---
    m["ui-hello"] = (
        "Hello! I am Bofur and I'm here to help you learn to read, write, "
        "and sound out words. Pick any section and let's learn!")
    m["ui-all-learned"] = (
        "Welcome back! You learned every letter. Bofur is bursting with pride!")
    m["ui-every-letter"] = (
        "WOW! You learned every single letter! Bofur is bursting with pride!")
    m["ui-star"] = "Amazing! You earned a star!"
    m["ui-unlocked-words"] = "You unlocked new words to read!"
    m["ui-sounds-intro"] = (
        "Tap a letter to hear its sound! Race around the ABC track — "
        "your paw token is waiting at the next letter!")
    m["ui-letter-traced"] = "Beautiful tracing! Now tap I learned it!"
    m["ui-blend-intro"] = (
        "Tap each sound, then sweep them together. "
        "Like Bofur sniffing a trail!")
    m["ui-blend-try"] = (
        "First tap every sound, then sweep! "
        "Sniff, sniff, sniff… then whoosh!")
    m["ui-locked-blend"] = (
        "Learn A, B, C, D and E first, then we can build words!")
    m["ui-locked-spell"] = "Learn a few sounds first, then we spell!"
    m["ui-locked-feed"] = (
        "Bofur needs at least two words to choose from. "
        "Keep learning sounds!")
    m["ui-locked-first"] = (
        "Bofur needs more words before this game opens. "
        "Keep learning sounds!")
    m["ui-locked-traceword"] = (
        "Learn a few sounds first, then we trace whole words!")
    m["ui-trace-menu"] = (
        "Pick any letter to practice. "
        "There is no wrong way to draw here!")
    m["ui-games-locked"] = (
        "Learn a letter first, then we play! Bofur loves games.")
    m["ui-stars"] = "Look how far you've come! Bofur made you a certificate!"
    m["ui-trace-almost"] = (
        "Good tracing! Almost there — go all the way around!")
    for i, quad in enumerate(QUAD_NAMES):
        m[f"ui-trace-quad-{i}"] = f"Good tracing! Don't forget the {quad}!"
    m["ui-watch"] = (
        "Watch: Bofur's paw traces the whole letter, nice and slow. "
        "Now you try!")
    m["ui-sound-on"] = "Sound is on! Bofur can talk again!"

    # --- sequence fragments: leads and tails the app stitches around
    # word-<word>, ui-say-<ch>, ui-lettername-<ch> and ui-hint-<word> ---
    m["ui-hungry-lead"] = "Bofur is hungry for this word:"
    m["ui-which-bone"] = "Which bone is it?"
    m["ui-listen-lead"] = "Listen:"
    m["ui-what-start"] = "What sound does it start with?"
    m["ui-surprise-lead"] = "A surprise word! Trace the whole word:"
    m["ui-spell-try-lead"] = "Good try! Listen again and build it slowly."
    m["ui-beautiful-lead"] = "Beautiful"
    m["ui-proud"] = "Bofur is so proud!"
    m["ui-read-lead"] = "You read"
    m["ui-clever"] = "Clever pup!"
    m["ui-spelled-lead"] = "You spelled"
    m["ui-wagging"] = "Bofur is wagging!"
    m["ui-gobbled-lead"] = "Yum! Bofur gobbled up"
    m["ui-pop-lead"] = "POP! That was"
    m["ui-great-ears"] = "Great ears!"
    m["ui-bofur-says"] = "Bofur says:"
    m["ui-build-it"] = "Build it with the sound tiles!"
    m["ui-but-lead"] = "But"
    m["ui-starts-q"] = "starts with...?"
    m["ui-bone-says-lead"] = "That bone says"
    m["ui-wants-lead"] = "Bofur wants"
    m["ui-pop-find-lead"] = "Pop the bubble that says"
    m["ui-that-says-lead"] = "That one says"
    m["ui-find-lead"] = "Find"
    m["ui-that-is-lead"] = "That is the"
    m["ui-sound-tail"] = "sound."
    for i, line in enumerate(GREETINGS):
        m[f"ui-greet-{i + 1}"] = line
    for i, line in enumerate(PHOTO_LINES):
        m[f"ui-photo-{i + 1}"] = line
    return letters, words, m


def manifest_stats(manifest):
    return len(manifest), sum(len(t) for t in manifest.values())


if __name__ == "__main__":
    _letters, _words, manifest = build_manifest()
    count, chars = manifest_stats(manifest)
    print(f"{count} clips, {chars} characters of text")
