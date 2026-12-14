#!/usr/bin/env python3
"""Build Bofur's animated-cartoon art from the painted source views.

Inputs (committed artwork in assets/bofur/):
  source-profile.png  side profile, the everyday view
  source-front.png    front view, used mid-spin
  source-rear.png     rear view, used mid-spin

Outputs:
  assets/bofur/pup-<part>.png  cropped transparent parts (torso,
    head, tail, four legs) cut from the ONE profile painting so the
    pieces reassemble into a single cohesive dog, plus whole
    front/rear views for his turn-around spin.
  bofur-art.js  window.BOFUR_ART manifest: part rectangles in the
    980x880 master frame, joint pivots, eye/mouth anchors.

The profile cuts were tuned against screenshots: legs swing under
a closed belly line, the head seam hides in the neck ruff and chin
fur with the torso keeping a wider neck stub, and the tail keeps
its base mound on the torso. Run from anywhere:

  python3 phonics/tools/build_bofur_art.py
"""
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "assets" / "bofur"
MASTER_W, MASTER_H, GROUND_Y = 980, 880, 866


def flood_alpha(im, thresh=28, repairs=()):
    """Alpha from edge-connected near-white background.

    Repairs are polygons (in im's coords) of white fur the flood
    would otherwise leak into; they are forced opaque first.
    """
    filled = im.copy()
    w, h = im.size
    sent = (255, 0, 255)
    for xy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1),
               (8, h // 2), (w - 8, h // 2)]:
        ImageDraw.floodfill(filled, xy, sent, thresh=thresh)
    r, g, b = filled.split()
    is_bg = ImageChops.multiply(
        r.point(lambda p: 255 if p == 255 else 0),
        ImageChops.multiply(
            g.point(lambda p: 255 if p == 0 else 0),
            b.point(lambda p: 255 if p == 255 else 0)))
    alpha = ImageChops.invert(is_bg)
    d = ImageDraw.Draw(alpha)
    for poly in repairs:
        d.polygon(poly, fill=255)
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.7))
    out = im.convert("RGBA")
    out.putalpha(alpha)
    return out


def extract_profile():
    src = Image.open(ART / "source-profile.png").convert("RGB")
    k = src.width / 1920.0  # tuned coords were in the 1920px original
    chest = [(x * k, y * k) for x, y in [
        (1225, 745), (1340, 765), (1420, 815), (1438, 920),
        (1415, 1015), (1355, 1085), (1300, 1105), (1248, 1030),
        (1218, 900), (1218, 790)]]
    dog = flood_alpha(src, repairs=[chest])
    bbox = dog.getchannel("A").getbbox()
    pad = max(8, round(24 * k))
    box = (max(0, bbox[0] - pad), max(0, bbox[1] - pad),
           min(src.width, bbox[2] + pad), min(src.height, bbox[3] + pad))
    dog = dog.crop(box)
    dog = dog.resize((MASTER_W, MASTER_H), Image.LANCZOS)
    return dog


def extract_view(name, repairs=()):
    """Front/rear whole views, scaled so the dog's height matches
    the profile's in the master frame, feet on the ground line."""
    src = Image.open(ART / f"source-{name}.png").convert("RGB")
    dog = flood_alpha(src, repairs=repairs)
    bbox = dog.getchannel("A").getbbox()
    dog = dog.crop(bbox)
    scale = 858.0 / dog.height
    dog = dog.resize((round(dog.width * scale), 858), Image.LANCZOS)
    return dog


# --- profile cuts, in master 980x880 coords (tuned on screenshots) ---
LEGS = {
    "backFar": ([(188, 662), (262, 658), (292, 715), (298, 805),
                 (284, 842), (206, 846), (180, 802), (176, 720)], (240, 700)),
    "frontFar": ([(694, 700), (758, 698), (782, 780), (778, 840),
                  (706, 846), (688, 798), (686, 742)], (730, 730)),
    "backNear": ([(32, 632), (122, 622), (152, 685), (142, 788),
                  (176, 844), (150, 870), (54, 870), (27, 832),
                  (20, 730)], (96, 682)),
    "frontNear": ([(576, 668), (668, 662), (694, 752), (714, 828),
                   (702, 868), (600, 870), (574, 822), (566, 742)], (632, 704)),
}
TAIL = ([(20, 452), (58, 428), (103, 438), (150, 465), (152, 540),
         (102, 552), (50, 548), (22, 500), (14, 476)], (112, 490))
HEAD = ([(545, 0), (980, 0), (980, 560), (880, 545), (760, 560),
         (680, 585), (610, 540), (565, 470), (545, 390), (540, 300),
         (560, 180), (545, 60)], (648, 478))
HEAD_CUT = [(578, 0), (980, 0), (980, 532), (790, 536), (700, 556),
            (640, 528), (596, 476), (578, 390), (574, 300),
            (594, 180), (580, 30)]
BELLY = [(0, 738), (120, 748), (215, 738), (350, 756), (520, 756),
         (575, 722), (642, 706), (692, 726), (745, 782), (820, 806),
         (820, MASTER_H), (0, MASTER_H)]

# Front view rig, in master coords with the front dog placed at
# (247, 8). The head seam dips through the chin fur to keep the
# collar and tag on the head; the torso keeps a stub ~26px wider.
FRONT_HEAD = ([(240, 0), (740, 0), (740, 470), (660, 505), (575, 575),
               (540, 625), (492, 640), (444, 625), (405, 570),
               (315, 505), (240, 465)], (492, 500))
FRONT_HEAD_CUT = [(240, 0), (740, 0), (740, 444), (660, 479), (575, 549),
                  (540, 599), (492, 614), (444, 599), (405, 544),
                  (315, 479), (240, 439)]
FRONT_PAW = ([(548, 682), (642, 678), (664, 758), (656, 860),
              (558, 864), (538, 790), (536, 718)], (598, 698))
FRONT_PAW_CUT = [(548, 724), (642, 720), (664, 758), (656, 860),
                 (558, 864), (538, 790), (536, 742)]


def masked(base, poly, feather=0.7):
    m = Image.new("L", base.size, 0)
    ImageDraw.Draw(m).polygon(poly, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(feather))
    out = base.copy()
    out.putalpha(ImageChops.multiply(out.getchannel("A"), m))
    return out


def save_part(manifest, name, img):
    bbox = img.getchannel("A").getbbox()
    part = img.crop(bbox)
    file = f"assets/bofur/pup-{name}.png"
    part.save(ROOT / file, optimize=True)
    manifest[name] = {"file": file.split("/")[-1], "x": bbox[0],
                       "y": bbox[1], "w": part.width, "h": part.height}
    print(f"{name}: {part.size} at {bbox[:2]}")
    return img


def build_torso(dog):
    cut = Image.new("L", dog.size, 0)
    ImageDraw.Draw(cut).polygon(BELLY, fill=255)
    tail_cut = Image.new("L", dog.size, 0)
    ImageDraw.Draw(tail_cut).polygon(TAIL[0], fill=255)
    ImageDraw.Draw(tail_cut).rectangle([58, 0, dog.width, dog.height], fill=0)
    cut = ImageChops.lighter(cut, tail_cut)
    head_cut = Image.new("L", dog.size, 0)
    ImageDraw.Draw(head_cut).polygon(HEAD_CUT, fill=255)
    cut = ImageChops.lighter(cut, head_cut)
    cut = cut.filter(ImageFilter.GaussianBlur(1.0)).point(
        lambda p: 255 if p > 110 else 0)
    torso = dog.copy()
    torso.putalpha(ImageChops.multiply(
        torso.getchannel("A"), ImageChops.invert(cut)))
    return torso


def main():
    manifest = {}
    dog = extract_profile()
    save_part(manifest, "torso", build_torso(dog))
    save_part(manifest, "head", masked(dog, HEAD[0]))
    save_part(manifest, "tail", masked(dog, TAIL[0]))
    for name, (poly, _piv) in LEGS.items():
        save_part(manifest, name, masked(dog, poly))

    front_img = None
    for view in ("front", "rear"):
        img = extract_view(view)
        file = f"pup-{view}.png"
        img.save(ART / file, optimize=True)
        manifest[view] = {
            "file": file, "w": img.width, "h": img.height,
            "x": round(490 - img.width / 2), "y": GROUND_Y - img.height}
        print(f"{view}: {img.size}")
        if view == "front":
            front_img = img

    # Rigged front stance: compose into the master frame, then cut.
    fm = Image.new("RGBA", (MASTER_W, MASTER_H), (0, 0, 0, 0))
    fm.alpha_composite(front_img, (round(490 - front_img.width / 2),
                                    GROUND_Y - front_img.height))
    save_part(manifest, "frontHead", masked(fm, FRONT_HEAD[0]))
    save_part(manifest, "frontPaw", masked(fm, FRONT_PAW[0]))
    fcut = Image.new("L", fm.size, 0)
    ImageDraw.Draw(fcut).polygon(FRONT_HEAD_CUT, fill=255)
    ImageDraw.Draw(fcut).polygon(FRONT_PAW_CUT, fill=255)
    fcut = fcut.filter(ImageFilter.GaussianBlur(1.0)).point(
        lambda p: 255 if p > 110 else 0)
    ftorso = fm.copy()
    ftorso.putalpha(ImageChops.multiply(
        ftorso.getchannel("A"), ImageChops.invert(fcut)))
    save_part(manifest, "frontTorso", ftorso)

    art = {
        "master": [MASTER_W, MASTER_H],
        "groundY": GROUND_Y,
        "parts": manifest,
        "pivots": {
            "head": HEAD[1], "tail": TAIL[1],
            "backFar": LEGS["backFar"][1], "frontFar": LEGS["frontFar"][1],
            "backNear": LEGS["backNear"][1], "frontNear": LEGS["frontNear"][1],
            "frontHead": FRONT_HEAD[1], "frontPaw": FRONT_PAW[1],
        },
        "eye": [802, 300],
        "mouth": [884, 390],
        "frontEyes": [[415, 305], [572, 305]],
        "frontMouth": [492, 425],
    }
    js = ("/* Generated by tools/build_bofur_art.py — do not edit. */\n"
          '"use strict";\nwindow.BOFUR_ART = ' +
          json.dumps(art, indent=1) + ";\n")
    (ROOT / "bofur-art.js").write_text(js, encoding="utf-8")
    print("wrote bofur-art.js")


if __name__ == "__main__":
    main()
