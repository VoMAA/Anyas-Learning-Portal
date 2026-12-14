#!/usr/bin/env python3
"""Verify Bofur is the painted animated corgi, not a circle photo.

Guards the owner's quality bar: no round photo frame and no old
flat-shape SVG puppet come back; the header pup is a canvas dog
painted from the cohesive source artwork in assets/bofur/
(source-*.png cut into jointed parts by build_bofur_art.py, plus
whole front/rear views for his real turn-around spin); the engine
keeps its foot-phased gait, spring-lagged head, jump/spin/wave,
pant/blink/talk faces, wander with a settled stopWalk callback,
and reduced-motion stillness; app.js keeps feeding it stars,
gentle tries, greetings and talking state; and the release
versions (index.html ?v=, sw.js CACHE + precached pup parts)
move together.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

PARTS = ["torso", "head", "tail", "backNear", "backFar",
         "frontNear", "frontFar", "front", "rear",
         "frontTorso", "frontHead", "frontPaw"]


def read(name):
    p = ROOT / name
    return p.read_text(encoding="utf-8") if p.exists() else ""


def main():
    html = read("index.html")
    css = read("styles.css")
    pup_js = read("bofur.js")
    art_js = read("bofur-art.js")
    app = read("app.js")
    sw = read("sw.js")
    errors = []

    for label, src in [("index.html", html), ("styles.css", css),
                       ("app.js", app), ("sw.js", sw)]:
        for banned in ["bofur-img", "bofur-frame", "bofur-house-"]:
            if banned in src:
                errors.append(f"{label} still references the circle photo ({banned})")

    # The old flat SVG puppet must not creep back in either.
    for banned in ["pup-flip", "pup-leap", "pup-breathe", "mouth-grin",
                   ".pup-tail", "<svg id=\"bofur-pup\""]:
        if banned in html or banned in css:
            errors.append(f"the old SVG puppet remnant {banned!r} is back")

    if '<canvas id="bofur-pup"' not in html:
        errors.append("index.html has no canvas pup (#bofur-pup)")
    if "app-name" in html or "app-name" in css:
        errors.append("speech bubble title (.app-name) has come back")
    for bit in ["header-tools", "topbar-side"]:
        if bit not in html:
            errors.append(f"index.html header is missing {bit!r}")
    if "pup-front.png" not in html:
        errors.append("canvas pup has no painted fallback image")

    if not pup_js:
        errors.append("bofur.js is missing (the pup has no brain)")
    if not art_js:
        errors.append("bofur-art.js is missing (run tools/build_bofur_art.py)")

    # Painted source views + generated parts all present on disk.
    for src in ["source-profile.png", "source-front.png", "source-rear.png"]:
        if not (ROOT / "assets" / "bofur" / src).exists():
            errors.append(f"missing source artwork assets/bofur/{src}")
    manifest = None
    m = re.search(r"window\.BOFUR_ART = (\{.*\});", art_js, re.S)
    if m:
        try:
            manifest = json.loads(m.group(1))
        except ValueError:
            errors.append("bofur-art.js manifest is not readable JSON")
    else:
        errors.append("bofur-art.js has no BOFUR_ART manifest")
    if manifest:
        for name in PARTS:
            meta = manifest.get("parts", {}).get(name)
            if not meta:
                errors.append(f"manifest is missing part {name!r}")
                continue
            f = ROOT / "assets" / "bofur" / meta.get("file", "")
            if not f.exists() or f.stat().st_size < 4000:
                errors.append(f"part file for {name!r} missing or tiny: {meta.get('file')}")
            if name not in ("front", "rear"):
                for key in ["x", "y", "w", "h"]:
                    if key not in meta:
                        errors.append(f"manifest part {name!r} lacks {key!r}")
        for piv in ["head", "tail", "backNear", "backFar", "frontNear", "frontFar",
                    "frontHead", "frontPaw"]:
            if piv not in manifest.get("pivots", {}):
                errors.append(f"manifest is missing pivot {piv!r}")
        for anchor in ["eye", "mouth", "frontEyes", "frontMouth", "groundY", "master"]:
            if anchor not in manifest:
                errors.append(f"manifest is missing {anchor!r}")

    # Engine: cohesive natural motion, not shapes bobbing in place.
    for js_bit in ["window.BofurPup", "celebrate", "encourage", "greet",
                   "setTalking", "pantFor", "walkTo", "scheduleAmbient",
                   "prefers-reduced-motion", "legPose", "headSpring",
                   "viewFor", "drawHead", "drawTongueAndEye",
                   "requestAnimationFrame", "BOFUR_ART",
                   "FRONT_YAW", "isFrontStance", "drawFront", "turnTo",
                   "tiltDir", "stance-front"]:
        if js_bit not in pup_js:
            errors.append(f"bofur.js is missing {js_bit!r}")

    # Interrupting a trot must settle its done callback, or one star
    # tap mid-walk ends his wandering (and ambient life) for good.
    stop = re.search(r"function stopWalk\(\) \{(.*?)\n  \}", pup_js, re.S)
    if not stop or "walk.done" not in stop.group(1) or "cb()" not in stop.group(1):
        errors.append("stopWalk() does not settle the walk.done callback")

    # Front/rear turn-around views must actually be used by the spin.
    if '"front"' not in pup_js or '"rear"' not in pup_js:
        errors.append("spin does not use the front/rear turn-around views")

    for app_bit in ['pupDo("celebrate")', 'pupDo("encourage")',
                    'pupDo("greet")', 'pupDo("setTalking", true)',
                    'pupDo("setTalking", false)', "bofur-pup"]:
        if app_bit not in app:
            errors.append(f"app.js is missing pup wiring {app_bit!r}")

    if "#bofur-pup" not in css or "canvas" not in css:
        errors.append("styles.css has no canvas pup styling")

    # Release versions move together; the offline shell precaches
    # the pup's brain, his art manifest, and every painted part.
    m = re.search(r"styles\.css\?v=(\d+)", html)
    v = m.group(1) if m else None
    if not v:
        errors.append("index.html has no styles.css ?v= version")
    else:
        for asset in ["curriculum.js", "bofur-art.js", "bofur.js", "app.js"]:
            if f"{asset}?v={v}" not in html:
                errors.append(f"index.html {asset} is not at ?v={v}")
            if f"{asset}?v={v}" not in sw:
                errors.append(f"sw.js shell is missing {asset}?v={v}")
        if f'"bofur-v{v}"' not in sw:
            errors.append(f"sw.js CACHE is not bofur-v{v}")
        for name in PARTS:
            if f"pup-{name}.png" not in sw:
                errors.append(f"sw.js shell does not precache pup-{name}.png")

    # Order matters: art manifest, then brain, then the app.
    if html.find("bofur-art.js") > html.find("bofur.js"):
        errors.append("bofur-art.js must load before bofur.js")
    if html.find("bofur.js") > html.find("app.js"):
        errors.append("bofur.js must load before app.js")

    if errors:
        for err in errors:
            print(f"FAIL: {err}")
        sys.exit(1)
    print("OK: Bofur is a painted animated corgi "
          "(smile, pant, wag, trot, jump, turn-around spin) — no circle photo.")


if __name__ == "__main__":
    main()
