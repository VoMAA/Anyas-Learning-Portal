#!/usr/bin/env python3
"""Verify Bofur's voice coverage.

Fails when the manifest and app.js disagree:
  - every clip id family app.js asks for ("ui-greet-" + n, "letter-" + ch,
    literal "ui-hello", ...) must exist in the generated script;
  - every letter sound and word in curriculum.js must have a clip id;
  - with --require-files, every clip id must have a non-empty mp3 in
    assets/audio/ (run this after generation).
Without --require-files, missing mp3s are reported as a count only,
since the app falls back to the device voice for any missing clip.
"""
import argparse
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from voice_manifest import ROOT, build_manifest, load_curriculum  # noqa: E402

AUDIO_DIR = ROOT / "assets" / "audio"


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--require-files", action="store_true",
                        help="fail if any clip mp3 is missing or empty")
    args = parser.parse_args()

    letters, words = load_curriculum()
    _l, _w, manifest = build_manifest()
    errors = []

    for ch in letters:
        if f"letter-{ch}" not in manifest:
            errors.append(f"no sound clip for letter {ch}")
        if f"word-{letters[ch]['word']}" not in manifest:
            errors.append(f"no example-word clip for {letters[ch]['word']}")
    for w in words:
        if f"word-{w['word']}" not in manifest:
            errors.append(f"no word clip for {w['word']}")

    app_src = (ROOT / "app.js").read_text(encoding="utf-8")
    # Clip ids only where audio is requested: clips: [...] lists and
    # playClip("...") calls (a plain scan would also catch CSS classes
    # like "word-card"). Literal ids: "ui-hello" ; prefixes: "ui-greet-" + n
    contexts = re.findall(r"clips:\s*\[(.*?)\]", app_src, re.S)
    contexts += re.findall(r'playClips?\((.*?)\)', app_src, re.S)
    asked = set()
    for ctx in contexts:
        asked.update(re.findall(r'"((?:ui|letter|word)-[a-z0-9-]*)"', ctx))
    asked.update(["letter-", "word-"])  # sayLetterSound / sayWord families
    for token in sorted(asked):
        if token.endswith("-"):
            if not any(cid.startswith(token) for cid in manifest):
                errors.append(f"app.js asks for {token}* but the script has none")
        elif token not in manifest:
            errors.append(f"app.js asks for {token} but it is not in the script")

    missing = [cid for cid in manifest
               if not (AUDIO_DIR / f"{cid}.mp3").exists()
               or (AUDIO_DIR / f"{cid}.mp3").stat().st_size == 0]
    if args.require_files and missing:
        errors.append(
            f"{len(missing)} clip files missing or empty, e.g. "
            + ", ".join(sorted(missing)[:8]))

    print(f"script: {len(manifest)} clips; "
          f"generated: {len(manifest) - len(missing)}; "
          f"not yet generated: {len(missing)}")
    if errors:
        for err in errors:
            print(f"FAIL: {err}")
        sys.exit(1)
    print("OK: every spoken line in app.js has a clip in the script.")


if __name__ == "__main__":
    main()
