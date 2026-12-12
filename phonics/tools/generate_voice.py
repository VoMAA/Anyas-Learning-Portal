#!/usr/bin/env python3
"""Generate Bofur's ElevenLabs voice clips into assets/audio/.

The app itself never touches the network or any key: clips are made
once here, on this computer, and shipped as plain mp3 files so the
tablet stays fully offline.

Key lookup (never printed, never written to the project):
  1. ELEVENLABS_API_KEY environment variable
  2. --key-file PATH (default tries /tmp/elevenlabs-key.txt, then
     ~/.config/elevenlabs/api_key)

Typical run:
  python3 tools/generate_voice.py --dry-run          # what would be made
  python3 tools/generate_voice.py --previews         # design 3 candidate voices
  # listen to /tmp/bofur-voice-previews/preview-*.mp3, pick a favourite
  python3 tools/generate_voice.py --create-from-preview 2
  python3 tools/generate_voice.py --generate         # make every clip
Re-running --generate skips clips that already exist (use --force to
redo, --only letter-a,ui-hello to redo specific lines).
"""
import argparse
import base64
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from voice_manifest import (  # noqa: E402
    PREVIEW_TEXT, ROOT, VOICE_DESCRIPTION, VOICE_NAME,
    build_manifest, manifest_stats,
)

API = "https://api.elevenlabs.io/v1"
AUDIO_DIR = ROOT / "assets" / "audio"
TOOLS_DIR = ROOT / "tools"
MANIFEST_JSON = TOOLS_DIR / "voice-manifest.json"
PREVIEWS_JSON = TOOLS_DIR / "voice-previews.json"
VOICE_JSON = TOOLS_DIR / "voice.json"
PREVIEW_DIR = Path("/tmp/bofur-voice-previews")
TTS_MODEL = "eleven_multilingual_v2"
DESIGN_MODEL = "eleven_ttv_v3"
VOICE_SETTINGS = {
    "stability": 0.45,
    "similarity_boost": 0.85,
    "style": 0.25,
    "use_speaker_boost": True,
}


def load_key(key_file):
    env = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if env:
        return env
    candidates = []
    if key_file:
        candidates.append(Path(key_file))
    candidates += [Path("/tmp/elevenlabs-key.txt"),
                   Path.home() / ".config" / "elevenlabs" / "api_key"]
    for path in candidates:
        try:
            key = path.read_text(encoding="utf-8").strip()
        except OSError:
            continue
        if key:
            return key
    sys.exit(
        "No ElevenLabs API key found. Set ELEVENLABS_API_KEY, or save the "
        "key (one line) to /tmp/elevenlabs-key.txt, then re-run.")


def api_call(key, method, path, body=None, expect_json=True):
    url = API + path
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"xi-api-key": key}
    if data:
        headers["Content-Type"] = "application/json"
    last_err = None
    for attempt in range(4):
        req = urllib.request.Request(url, data=data, headers=headers,
                                       method=method)
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                raw = resp.read()
            return json.loads(raw) if expect_json else raw
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", "replace")[:500]
            last_err = f"HTTP {exc.code} on {method} {path}: {detail}"
            if exc.code not in (429, 500, 502, 503, 504):
                sys.exit(last_err)
        except urllib.error.URLError as exc:
            last_err = f"network error on {method} {path}: {exc}"
        time.sleep(2 ** attempt)
    sys.exit(last_err or f"request failed: {method} {path}")


def write_manifest_json(manifest):
    MANIFEST_JSON.write_text(
        json.dumps(manifest, indent=1, ensure_ascii=False) + "\n",
        encoding="utf-8")


def cmd_dry_run(manifest):
    write_manifest_json(manifest)
    count, chars = manifest_stats(manifest)
    missing = [cid for cid in manifest
               if not (AUDIO_DIR / f"{cid}.mp3").exists()]
    print(f"{count} clips in the script, {chars} characters of text.")
    print(f"{count - len(missing)} already generated, {len(missing)} to make.")
    print(f"Manifest written to {MANIFEST_JSON}")
    print("Preview text for voice design:")
    print(f"  {PREVIEW_TEXT}")


def cmd_previews(key):
    print("Designing candidate voices for Bofur...")
    result = api_call(key, "POST", "/text-to-voice/design", {
        "voice_description": VOICE_DESCRIPTION,
        "model_id": DESIGN_MODEL,
        "text": PREVIEW_TEXT,
        "auto_generate_text": False,
    })
    previews = result.get("previews") or []
    if not previews:
        sys.exit(f"No previews returned: {json.dumps(result)[:500]}")
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    meta = {"created": datetime.now(timezone.utc).isoformat(),
            "voice_name": VOICE_NAME,
            "voice_description": VOICE_DESCRIPTION,
            "preview_text": PREVIEW_TEXT, "previews": []}
    for i, preview in enumerate(previews, 1):
        gen_id = preview.get("generated_voice_id")
        audio_b64 = preview.get("audio_base_64") or preview.get("audio_base64")
        out = PREVIEW_DIR / f"preview-{i}.mp3"
        if audio_b64:
            out.write_bytes(base64.b64decode(audio_b64))
        meta["previews"].append(
            {"n": i, "generated_voice_id": gen_id, "file": str(out)})
        print(f"  preview {i}: {out}")
    PREVIEWS_JSON.write_text(json.dumps(meta, indent=1) + "\n", encoding="utf-8")
    print("Listen to the previews, then run:")
    print("  python3 tools/generate_voice.py --create-from-preview <number>")


def cmd_create_from_preview(key, number):
    meta = json.loads(PREVIEWS_JSON.read_text(encoding="utf-8"))
    chosen = [p for p in meta["previews"] if p["n"] == number]
    if not chosen or not chosen[0].get("generated_voice_id"):
        sys.exit(f"Preview {number} not found in {PREVIEWS_JSON}")
    result = api_call(key, "POST", "/text-to-voice", {
        "voice_name": meta.get("voice_name", VOICE_NAME),
        "voice_description": meta.get("voice_description", VOICE_DESCRIPTION),
        "generated_voice_id": chosen[0]["generated_voice_id"],
    })
    voice_id = result.get("voice_id")
    if not voice_id:
        sys.exit(f"Voice creation returned no voice_id: {json.dumps(result)[:500]}")
    VOICE_JSON.write_text(json.dumps({
        "voice_id": voice_id,
        "voice_name": meta.get("voice_name", VOICE_NAME),
        "voice_description": meta.get("voice_description", VOICE_DESCRIPTION),
        "created": datetime.now(timezone.utc).isoformat(),
    }, indent=1) + "\n", encoding="utf-8")
    print(f"Bofur's voice created and saved to {VOICE_JSON} (voice_id {voice_id}).")
    print("Now run: python3 tools/generate_voice.py --generate")


def resolve_voice_id(override):
    if override:
        return override
    try:
        return json.loads(VOICE_JSON.read_text(encoding="utf-8"))["voice_id"]
    except (OSError, KeyError, ValueError):
        sys.exit(
            f"No voice yet: {VOICE_JSON} is missing. Run --previews, pick "
            "one with --create-from-preview, or pass --voice-id.")


def cmd_generate(key, manifest, args):
    voice_id = resolve_voice_id(args.voice_id)
    write_manifest_json(manifest)
    if args.only:
        wanted = [c.strip() for c in args.only.split(",") if c.strip()]
        unknown = [c for c in wanted if c not in manifest]
        if unknown:
            sys.exit(f"Unknown clip ids: {', '.join(unknown)}")
        todo = [(cid, manifest[cid]) for cid in wanted]
    else:
        todo = list(manifest.items())
    if not args.force and not args.only:
        todo = [(cid, text) for cid, text in todo
                if not (AUDIO_DIR / f"{cid}.mp3").exists()
                or (AUDIO_DIR / f"{cid}.mp3").stat().st_size == 0]
    if args.limit:
        todo = todo[: args.limit]
    if not todo:
        print("All clips already generated. Nothing to do.")
        return
    chars = sum(len(t) for _cid, t in todo)
    print(f"Generating {len(todo)} clips ({chars} characters) "
          f"into {AUDIO_DIR} ...")
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    done = 0
    for cid, text in todo:
        raw = api_call(
            key, "POST",
            f"/text-to-speech/{voice_id}?output_format=mp3_44100_128",
            {"text": text, "model_id": args.model,
             "voice_settings": VOICE_SETTINGS},
            expect_json=False)
        if not raw:
            sys.exit(f"Empty audio returned for {cid}")
        (AUDIO_DIR / f"{cid}.mp3").write_bytes(raw)
        done += 1
        if done % 25 == 0 or done == len(todo):
            print(f"  {done}/{len(todo)}")
    print("Done. Verify with: python3 tools/check_voice.py --require-files")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--key-file", help="file containing the API key")
    parser.add_argument("--dry-run", action="store_true",
                        help="print the script stats, make nothing")
    parser.add_argument("--previews", action="store_true",
                        help="design candidate voices and save samples")
    parser.add_argument("--create-from-preview", type=int, metavar="N",
                        help="save preview N as Bofur's voice")
    parser.add_argument("--generate", action="store_true",
                        help="generate missing clips")
    parser.add_argument("--voice-id", help="use this voice instead of voice.json")
    parser.add_argument("--model", default=TTS_MODEL, help="TTS model id")
    parser.add_argument("--only", help="comma-separated clip ids to (re)make")
    parser.add_argument("--limit", type=int, help="make at most N clips")
    parser.add_argument("--force", action="store_true",
                        help="regenerate clips that already exist")
    args = parser.parse_args()

    _letters, _words, manifest = build_manifest()
    if args.dry_run:
        cmd_dry_run(manifest)
        return
    if not (args.previews or args.create_from_preview or args.generate):
        parser.print_help()
        sys.exit("Pick one of --dry-run, --previews, "
                 "--create-from-preview N, or --generate.")
    key = load_key(args.key_file)
    if args.previews:
        cmd_previews(key)
    elif args.create_from_preview:
        cmd_create_from_preview(key, args.create_from_preview)
    elif args.generate:
        cmd_generate(key, manifest, args)


if __name__ == "__main__":
    main()
