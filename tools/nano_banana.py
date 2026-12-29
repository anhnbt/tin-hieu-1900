"""Makes one picture with Google's Nano Banana 3. Standard library only.

    .venv-art/Scripts/python tools/nano_banana.py --prompt-file p.txt --out raw.png --ref assets/tulo_ref/tulo_ref_a.png

The key and the limit on pictures live outside the project, in ~/.tin-hieu-1900/gemini.env.
The key is never printed. --check tells whether a key is there; --dry-run shows the request. Neither costs anything.
"""
import argparse
import base64
import json
import sys
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

HOME = Path.home() / ".tin-hieu-1900"
KEY_FILE = HOME / "gemini.env"
USED_FILE = HOME / "used.log"
URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
MODEL = "gemini-nano-banana-3"


def settings() -> dict[str, str]:
    if not KEY_FILE.exists():
        return {}
    lines = (line.strip() for line in KEY_FILE.read_text(encoding="utf-8-sig").splitlines())
    pairs = (line.split("=", 1) for line in lines if "=" in line and not line.startswith("#"))
    return {name.strip(): value.strip().strip("\"'") for name, value in pairs}


def used() -> int:
    return len(USED_FILE.read_text(encoding="utf-8").splitlines()) if USED_FILE.exists() else 0


def find_image(answer: dict) -> bytes | None:
    for step in answer.get("steps", []):
        for part in step.get("content", []) if step.get("type") == "model_output" else []:
            if part.get("type") == "image" and part.get("data"):
                return base64.b64decode(part["data"])
    return None


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--prompt-file", type=Path)
    ap.add_argument("--out", type=Path)
    ap.add_argument("--ref", type=Path, action="append", default=[], help="PNG shown to the model; may be repeated")
    ap.add_argument("--aspect", default="1:1")
    ap.add_argument("--size", default="2K", choices=["2K", "4K"])
    ap.add_argument("--background", default="transparent", choices=["transparent", "opaque"])
    a = ap.parse_args()

    conf = settings()
    key, limit = conf.get("GEMINI_API_KEY", ""), int(conf.get("MAX_IMAGES", "20"))
    if a.check:
        print(f"key: {'found' if key else 'MISSING'} in {KEY_FILE}; pictures used {used()} of {limit}")
        return 0 if key else 1
    if not a.prompt_file or not a.out:
        ap.error("--prompt-file and --out are needed")
    if a.out.exists():
        sys.exit(f"{a.out} exists already; choose another name")

    refs = [{"type": "image", "mime_type": "image/png", "data": base64.b64encode(p.read_bytes()).decode()} for p in a.ref]
    body = {
        "model": MODEL,
        "input": [*refs, {"type": "text", "text": a.prompt_file.read_text(encoding="utf-8-sig")}],
        "response_format": {
            "type": "image", "mime_type": "image/png", "aspect_ratio": a.aspect, "image_size": a.size, "background": a.background,
        },
    }
    if a.dry_run:
        for part in body["input"]:
            if "data" in part:
                part["data"] = f"<{len(part['data'])} characters>"
        print(json.dumps(body, ensure_ascii=False, indent=2))
        return 0
    if not key:
        sys.exit(f"No key yet: put it in {KEY_FILE}")
    if used() >= limit:
        sys.exit(f"Limit of {limit} pictures reached. Only the project owner raises MAX_IMAGES in {KEY_FILE}")

    # Counted before sending: a picture may be charged even when the answer is lost.
    with USED_FILE.open("a", encoding="utf-8") as log:
        log.write(f"{datetime.now():%Y-%m-%d %H:%M:%S} {a.size} {a.out.name}\n")
    request = urllib.request.Request(
        URL, json.dumps(body).encode(), {"Content-Type": "application/json", "x-goog-api-key": key, "Api-Revision": "2026-05-20"},
    )
    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            answer = json.load(response)
    except urllib.error.HTTPError as e:
        sys.exit(f"Google refused ({e.code}): {e.read().decode(errors='replace')[:800].replace(key, '<key>')}")
    except (urllib.error.URLError, TimeoutError) as e:
        sys.exit(f"No answer from Google: {e}")
    image = find_image(answer)
    if image is None:
        sys.exit(f"The answer holds no picture. Its fields: {sorted(answer)}")
    a.out.parent.mkdir(parents=True, exist_ok=True)
    a.out.write_bytes(image)
    print(f"{a.out} ({len(image)} bytes), pictures used {used()} of {limit}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
