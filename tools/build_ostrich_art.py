"""Cuts assets/ostrich/raw into the puppet's parts: src/art/ostrich.webp and src/art/ostrich.json.

    .venv-art/Scripts/python tools/build_ostrich_art.py
"""
import importlib.util
import json
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
source = (HERE / "build_ride_art.py").read_text(encoding="utf-8").rsplit("\nmain()", 1)[0]
kit: dict = {"__file__": str(HERE / "build_ride_art.py"), "__name__": "kit"}
exec(compile(source, "build_ride_art.py", "exec"), kit)
cell, shrink, quantize = kit["cell"], kit["shrink"], kit["quantize"]
RAW, OUT = kit["ROOT"] / "assets/ostrich/raw", kit["OUT"]


def cut(img: Image.Image, boxes: dict) -> dict:
    """Parts of a picture, each keeping the place it had. Boxes are shares of the size."""
    w, h = img.size
    out = {}
    for name, (keep, drop) in boxes.items():
        part = Image.new("RGBA", img.size)
        for b in keep:
            area = tuple(round(v * s) for v, s in zip(b, (w, h, w, h)))
            part.paste(img.crop(area), area[:2])
        for b in drop:
            part.paste((0, 0, 0, 0), tuple(round(v * s) for v, s in zip(b, (w, h, w, h))))
        out[name] = part
    return out


parts = Image.open(RAW / "parts.png").convert("RGBA")
camel = Image.open(RAW / "camel.png").convert("RGBA")
names = ["body", "tail", "neck", "headBack", "headFront", "thigh", "shank", "foot", "rider"]
widths = {"body": 66, "tail": 56, "neck": 14, "headBack": 40, "headFront": 41, "thigh": 17, "shank": 11, "foot": 27, "rider": 72}
jobs = {n: (cell(parts, 3, 3, i % 3, i // 3), widths[n]) for i, n in enumerate(names)}
rider = jobs.pop("rider")[0]
for n, p in cut(rider, {
    "riderHead": ([(0.25, 0, 0.75, 0.33)], []),
    "riderBody": ([(0, 0.3, 1, 1)], [(0, 0.3, 0.17, 0.62), (0.83, 0.3, 1, 0.62), (0, 0.76, 0.2, 1), (0.8, 0.76, 1, 1)]),
    "armL": ([(0, 0.36, 0.27, 0.66)], []),
    "armR": ([(0.73, 0.36, 1, 0.66)], []),
    "bootL": ([(0, 0.74, 0.27, 1)], []),
    "bootR": ([(0.73, 0.74, 1, 1)], []),
}).items():
    jobs[n] = (p, widths["rider"])
for i, n in enumerate(["camelSleep", "camelChew", "camelPuff", "camelSpit"]):
    # Whole cells, so that the four pictures lie exactly on each other.
    half = camel.width // 2
    c, r = i % 2, i // 2
    jobs[n] = (camel.crop((c * half, r * half, (c + 1) * half, (r + 1) * half)), 250)

tiles = {}
for n, (img, w) in jobs.items():
    a = shrink(img, w, round(img.height * w / img.width), True)
    mask = a[..., 3] > 0
    a[..., :3] = quantize(a[..., :3], mask, 40) * mask[..., None]
    tiles[n] = a
size, x, y, shelf, index = 512, 0, 0, 0, {}
sheet = np.zeros((2048, size, 4))
for n, a in sorted(tiles.items(), key=lambda t: -t[1].shape[0]):
    h, w = a.shape[:2]
    if x + w > size:
        x, y, shelf = 0, y + shelf + 1, 0
    sheet[y:y + h, x:x + w] = a
    index[n] = [x, y, w, h]
    x, shelf = x + w + 1, max(shelf, h)
Image.fromarray(sheet[: y + shelf].astype(np.uint8)).save(OUT / "ostrich.webp", lossless=True, quality=100, method=6)
(OUT / "ostrich.json").write_text(json.dumps(index, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
print(index, (OUT / "ostrich.webp").stat().st_size)
