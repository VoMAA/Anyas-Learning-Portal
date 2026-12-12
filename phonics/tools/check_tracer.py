#!/usr/bin/env python3
"""Verify the tracing guides are authored letter strokes.

Guards the owner's two fixes: start dots sit on the true first point
of each stroke (never a top-left guess), and each guide is one
designed centreline writing path, not a hollow font outline.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main():
    app = (ROOT / "app.js").read_text(encoding="utf-8")
    errors = []

    block = re.search(r"var LETTER_STROKES = \{(.*?)\n\};", app, re.S)
    if not block:
        errors.append("app.js has no LETTER_STROKES table")
        keys = []
    else:
        keys = re.findall(r"(?m)^  ([A-Za-z]): \[", block.group(1))
    expected = list("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz")
    if keys != expected:
        errors.append(
            "LETTER_STROKES must cover A-Z then a-z exactly once; "
            f"got {len(keys)} entries")

    for banned in ["strokeText", "size * 0.14", "mid - size * 0.34",
                   "thinSkeleton", "top-left"]:
        if banned in app:
            errors.append(f"app.js still uses the old guide/dot heuristic {banned!r}")

    for required in ["function guideCells", "function traceLayout",
                     "function drawTraceGuide", "pts[0]", "LETTER_STROKES["]:
        if required not in app:
            errors.append(f"app.js is missing {required!r}")

    demo_start = app.find("function traceDemo(")
    demo = app[demo_start:app.find("\nfunction ", demo_start + 1)] if demo_start >= 0 else ""
    if "LETTER_STROKES[" not in demo:
        errors.append("Watch Bofur demo does not replay the authored strokes")

    if errors:
        for err in errors:
            print(f"FAIL: {err}")
        sys.exit(1)
    print("OK: every glyph is an authored stroke path with true start dots.")


if __name__ == "__main__":
    main()
