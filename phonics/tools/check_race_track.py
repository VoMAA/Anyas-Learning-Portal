#!/usr/bin/env python3
"""Verify the letters form one continuous A-to-Z race track.

This guards the owner's chosen shape: no named letter packs, one
track from START through every letter to FINISH, and a paw token at
the next unlearned letter (or FINISH) that visibly moves when a
letter is learned.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def function_body(source, name):
    start = source.find(f"function {name}(")
    if start < 0:
        return ""
    next_fn = source.find("\nfunction ", start + 1)
    return source[start:] if next_fn < 0 else source[start:next_fn]


def main():
    app = read("app.js")
    curriculum = read("curriculum.js")
    styles = read("styles.css")
    errors = []

    order_match = re.search(
        r"var BOFUR_LESSON_ORDER = \[(.*?)\];", curriculum, re.S)
    letters = re.findall(r'"([a-z])"', order_match.group(1)) if order_match else []
    if letters != list("abcdefghijklmnopqrstuvwxyz"):
        errors.append("BOFUR_LESSON_ORDER is not one continuous a-z sequence")

    for label, source in [("curriculum.js", curriculum), ("app.js", app),
                          ("styles.css", styles)]:
        for banned in ["BOFUR_PACKS", "Meadow Pack", "Pond Pack",
                       "Sunny Pack", "Star Pack", "pack-head", "pack-progress"]:
            if banned in source:
                errors.append(f"{label} still segments letters with {banned!r}")

    builder = function_body(app, "buildRaceTrack")
    if not builder:
        errors.append("app.js has no buildRaceTrack()")
    else:
        for required in ["BOFUR_LESSON_ORDER.forEach", 'data-race-stop',
                         '"start"', '"finish"', "race-token", "moveTo"]:
            if required not in builder:
                errors.append(f"buildRaceTrack() is missing {required!r}")
        if builder.count("buildRaceTrack") < 1:
            errors.append("buildRaceTrack() body could not be isolated")

    for renderer in ["renderSounds", "renderTraceMenu"]:
        if "buildRaceTrack(" not in function_body(app, renderer):
            errors.append(f"{renderer}() does not use the continuous race track")

    letter = function_body(app, "renderLetter")
    if "raceTrack.moveTo(next || \"finish\")" not in letter:
        errors.append("learning a letter does not move the paw token onward")

    for required in [".race-track", ".race-road", ".race-token",
                     ".race-finish", "prefers-reduced-motion"]:
        if required not in styles:
            errors.append(f"styles.css is missing {required!r}")

    if errors:
        for err in errors:
            print(f"FAIL: {err}")
        sys.exit(1)
    print("OK: one continuous A-Z race track with a moving paw token.")


if __name__ == "__main__":
    main()
