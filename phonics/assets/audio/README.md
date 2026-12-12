# Bofur's voice

Bofur speaks with his own voice — currently ElevenLabs' premade
"Liam" (energetic young American male), saved here as mp3 clips.
On a paid ElevenLabs plan the same script can be regenerated with a
custom-designed little-boy puppy voice (see below). The app plays these files; anything missing falls back to the
device's built-in reader voice automatically, so the app works (in a
plainer voice) even before the clips are generated. The tablet never
needs the internet or an API key: clips are made once, on a computer.

Test any clip from the app's **Grown-ups** corner ("Test Bofur's
hello" / "Test letter A" / "Test word: apple").

## Generate (or regenerate) the clips

Needs an ElevenLabs API key on this computer only — set
`ELEVENLABS_API_KEY`, or save the key as one line in
`/tmp/elevenlabs-key.txt`. The key is never written into the project.

Free plan (what these clips used — premade voices only, Flash model
at half a credit per character, ~7,300 credits total):

```sh
python3 tools/generate_voice.py --generate --model eleven_flash_v2_5
python3 tools/check_voice.py --require-files  # verify coverage
```

Paid plan (custom puppy voice — pick from three designed previews,
or swap `tools/voice.json` to a voice-library voice you like):

```sh
python3 tools/generate_voice.py --dry-run     # see the script + cost
python3 tools/generate_voice.py --previews    # design candidate voices
# listen to /tmp/bofur-voice-previews/preview-*.mp3, pick a favourite
python3 tools/generate_voice.py --create-from-preview 2
python3 tools/generate_voice.py --generate --force   # remake every clip
```

Re-running `--generate` skips clips that already exist; use
`--only letter-s,ui-hello` to redo specific lines (for example after
tweaking a phoneme spelling in `tools/voice_manifest.py`).

## What's here

494 clips, ~14,400 characters of script — every line in
`tools/voice-manifest.json`:

- Letter sounds: `letter-a.mp3` … `letter-z.mp3` (pure sounds:
  "sss" not "suh").
- Words: `word-apple.mp3`, `word-bed.mp3`, … — the 26 example words,
  the 48 decodable words (shared files recorded once), plus
  `word-anya.mp3`, `word-mom.mp3`, `word-dad.mp3`.
- Sentences: `ui-*.mp3` — Bofur's instructions, praise, and game
  chatter. Lines with a letter or word in the middle are short clips
  the app plays back-to-back ("That bone says" + "bed" + …), with
  reusable atoms like `ui-say-s.mp3` ("sss, as in sun") and
  `ui-hint-bed.mp3` ("Time for bed.").

## Swap in family voices

Prefer a family voice for some lines? Replace any clip with your own
recording of the same name (`.mp3` or `.wav`) — the app uses the
file, whichever voice is in it. Recording tips: quiet room, phone
about 15 cm from your mouth, speak slowly and warmly, and leave a
half-second of silence at both ends.
