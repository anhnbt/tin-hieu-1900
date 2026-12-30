"""Cuts assets/ostrich/raw into the puppet's parts: src/art/ostrich.webp and src/art/ostrich.json.

    .venv-art/Scripts/python tools/build_ostrich_art.py
"""
import importlib.util
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

HERE = Path(__file__).resolve().parent
source = (HERE / "build_ride_art.py").read_text(encoding="utf-8").rsplit("\nmain()", 1)[0]
kit: dict = {"__file__": str(HERE / "build_ride_art.py"), "__name__": "kit"}
exec(compile(source, "build_ride_art.py", "exec"), kit)
cell, shrink, quantize = kit["cell"], kit["shrink"], kit["quantize"]
RAW, ROPE, OUT = kit["ROOT"] / "assets/ostrich/raw", kit["ROOT"] / "assets/rope/raw", kit["OUT"]


jobs: dict[str, np.ndarray] = {}
camel = Image.open(RAW / "camel.png").convert("RGBA")
for i, n in enumerate(["camelSleep", "camelChew", "camelPuff", "camelSpit"]):
    # Whole cells, so that the four pictures lie exactly on each other.
    half = camel.width // 2
    c, r = i % 2, i // 2
    jobs[n] = shrink(camel.crop((c * half, r * half, (c + 1) * half, (r + 1) * half)), 250, 250, True)

# The run: eight whole drawings. They differ only from the hips down, so the upper half is taken once
# and the legs from each. CW x CH is one cell at the size of the game.
CW, CH, SEAM = 162, 182, 114
run = Image.open(RAW / "run.png").convert("RGBA")
w, h = run.width / 4, run.height / 2
frames = [np.asarray(shrink(run.crop((round(i % 4 * w), round(i // 4 * h), round((i % 4 + 1) * w), round((i // 4 + 1) * h))), CW, CH, True)) for i in range(8)]


def placed(a: np.ndarray, dx: int, dy: int) -> np.ndarray:
    out = np.zeros_like(a)
    ys, xs = np.nonzero(a[..., 3])
    ok = (ys + dy >= 0) & (ys + dy < CH) & (xs + dx >= 0) & (xs + dx < CW)
    out[ys[ok] + dy, xs[ok] + dx] = a[ys[ok], xs[ok]]
    return out


# Lay every drawing on the first by the jacket and the rump.
base = frames[0]
for i in range(1, 8):
    shifts = [(np.abs(placed(frames[i], dx, dy)[50:112] - base[50:112]).sum(), dx, dy) for dx in range(-6, 7) for dy in range(-8, 9)]
    _, dx, dy = min(shifts)
    print("frame", i + 1, "moved", dx, dy)
    frames[i] = placed(frames[i], dx, dy)
MID = round((np.nonzero(base[SEAM, :, 3])[0].min() + np.nonzero(base[SEAM, :, 3])[0].max()) / 2)
stand = frames[0].copy()
stand[:, :MID] = frames[5][:, :MID]
for n, a in [(f"legs{i + 1}", f) for i, f in enumerate(frames)] + [("legsStand", stand)]:
    jobs[n] = a[SEAM - 4:]

upper = base[: SEAM + 1].copy()
yy, xx = np.mgrid[: upper.shape[0], :CW]
r, g, b, al = (upper[..., k] for k in range(4))
bird = (al > 0) & ((xx >= 84) | ((xx >= 80) & (yy < 35))) & ((yy < 42) | ((yy < 58) & (r > g * 1.12) & (r - b > 14)))
parts, _ = ndimage.label(bird, np.ones((3, 3)))
bird = parts == np.bincount(parts[bird]).argmax()
head = np.where(bird[..., None], upper, 0)
low = int(np.nonzero(bird)[0].max()) - 3
for k in range(1, 18):
    # More neck, hidden behind the scarf, for when the bird stretches it.
    head[low + k] = head[low - (k % 4)]
jobs["birdHead"] = head
jobs["minerHead"] = np.where((~bird & (al > 0) & (((xx < 84) & (yy < 46)) | ((xx < 72) & (yy < 58))))[..., None], upper, 0)
torso = upper.copy()
torso[bird | (yy < 41)] = 0
jobs["torso"] = torso

# Obstacles, treats and the slapstick poses. A height in the game each; loose bees and crumbs come along.
# A piece without a name is skipped: the puppets of build_puppet_art.py play those scenes now.
def pieces(name: str, cols: int, rows: int, wanted: list[tuple[str, int]]) -> None:
    sheet = Image.open((ROPE if name == "sheet" else RAW) / f"{name}.png").convert("RGBA")
    w, h = sheet.width / cols, sheet.height / rows
    for i, (n, high) in enumerate(wanted):
        if not n:
            continue
        c, r = i % cols, i // cols
        p = kit["trim"](sheet.crop((round(c * w), round(r * h), round((c + 1) * w), round((r + 1) * h))))
        jobs[n] = shrink(p, round(p.width * high / p.height), high, True)


pieces("props", 4, 2, [("boarRun1", 62), ("boarRun2", 62), ("boarFront", 84), ("hive", 84), ("trousers", 118), ("melon", 42), ("juice", 112), ("kiss", 118)])
pieces("films", 3, 2, [("", 0), ("", 0), ("", 0), ("honey", 214), ("", 0), ("faint", 116)])
pieces("sheet", 4, 2, [("", 0), ("", 0), ("", 0), ("", 0), ("monkey", 90), ("fruit", 70), ("snake", 86), ("monkeyHat", 118)])
for n in ("monkey",):
    xs = np.nonzero(jobs[n][:9, :, 3])[1]
    print("fist of", n, round(float(xs.mean()) / jobs[n].shape[1], 3))
tall = Image.open(ROPE / "tree.png").convert("RGBA")
tall = shrink(tall, 336, round(tall.height * 336 / tall.width), True)[..., :3]
print("tree", tall.shape)
Image.fromarray(quantize(tall, np.ones(tall.shape[:2], bool), 200)).save(OUT / "bg_tree.webp", lossless=True, quality=100, method=6)
# The same glass drunk empty: what was green is only glass now.
glass = jobs["juice"].copy()
juice = (glass[..., 1] > glass[..., 2] * 1.18) & (glass[..., 1] >= glass[..., 0]) & (glass[..., 3] > 0)
grey = glass[..., :3].mean(axis=2, keepdims=True)
glass[..., :3] = np.where(juice[..., None], grey * 0.45 + np.array([70, 92, 98]), glass[..., :3])
jobs["juiceEmpty"] = glass

# The forest, each plant in many sizes and mistier with distance.
trees = Image.open(RAW / "trees.png").convert("RGBA")
MIST = np.array([58, 88, 90])
for i, (n, width) in enumerate([("bamboo", 190), ("tree", 230), ("banana", 170), ("fern", 130), ("log", 120), ("canopy", 250)]):
    third = trees.width / 3
    # The upper row reaches a little below the middle.
    rows = (0, 0.53) if i < 3 else (0.56, 0.98)
    p = kit["trim"](trees.crop((round(i % 3 * third), round(rows[0] * trees.height), round((i % 3 + 1) * third), round(rows[1] * trees.height))))
    for k in range(8):
        size = 0.72**k
        a = shrink(p, max(2, round(width * size)), max(2, round(p.height * width * size / p.width)), k < 2)
        fade = min(0.82, k * 0.125)
        a[..., :3] = a[..., :3] * (1 - fade) + MIST * fade
        jobs[f"{n}{k}"] = a
forest = Image.open(RAW / "forest.png").convert("RGB")
W0, H0 = forest.size
view = forest.crop((round(W0 * 0.11), round(H0 * 0.225), round(W0 * 0.89), round(H0 * 0.56))).convert("RGBA")
back = shrink(view, 352, round(view.height * 352 / view.width), True)[..., :3]
print("backdrop", back.shape)
Image.fromarray(quantize(back, np.ones(back.shape[:2], bool), 160)).save(OUT / "bg_forest.webp", lossless=True, quality=100, method=6)

tiles = {}
for n, a in jobs.items():
    mask = a[..., 3] > 0
    a[..., :3] = quantize(a[..., :3], mask, 64) * mask[..., None]
    tiles[n] = a
size, x, y, shelf, index = 1024, 0, 0, 0, {}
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
print("middle", MID, len(index), sheet[: y + shelf].shape, (OUT / "ostrich.webp").stat().st_size)
