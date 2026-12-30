"""Cuts animation sheets into frames: src/art/moves.webp and src/art/moves.json.

    .venv-art/Scripts/python tools/build_moves_art.py

Every frame keeps its place in its cell, so that frames played one after another do not jump about.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
source = (HERE / "build_ride_art.py").read_text(encoding="utf-8").rsplit("\nmain()", 1)[0]
kit: dict = {"__file__": str(HERE / "build_ride_art.py"), "__name__": "kit"}
exec(compile(source, "build_ride_art.py", "exec"), kit)
shrink, quantize = kit["shrink"], kit["quantize"]
ASSETS, OUT = kit["ROOT"] / "assets", kit["OUT"]

# name, sheet, columns, rows, height of a cell in the game
MOVES = [("fall", "ride/raw/fall-sheet.png", 4, 3, 196)]

frames: dict[str, list[tuple[np.ndarray, int, int]]] = {}
for name, path, cols, rows, high in MOVES:
    sheet = Image.open(ASSETS / path).convert("RGBA")
    w, h = sheet.width / cols, sheet.height / rows
    wide = round(high * w / h)
    cells = [shrink(sheet.crop((round(c * w), round(r * h), round((c + 1) * w), round((r + 1) * h))), wide, high, True) for r in range(rows) for c in range(cols)]
    # One palette for the whole move: colours must not flicker.
    strip = np.concatenate(cells, axis=1)
    mask = strip[..., 3] > 0
    strip[..., :3] = quantize(strip[..., :3], mask, 96) * mask[..., None]
    frames[name] = []
    for i in range(cols * rows):
        a = strip[:, i * wide:(i + 1) * wide]
        ys, xs = np.nonzero(a[..., 3])
        x0, y0 = int(xs.min()), int(ys.min())
        # Where the cut-out lies, from the middle of the cell.
        frames[name].append((a[y0:ys.max() + 1, x0:xs.max() + 1], x0 - wide // 2, y0 - high // 2))

SIZE = 1024
x = y = shelf = 0
sheet = np.zeros((4096, SIZE, 4))
index: dict[str, list] = {name: [None] * len(f) for name, f in frames.items()}
for name, i, (a, dx, dy) in sorted(((n, i, f) for n, all_ in frames.items() for i, f in enumerate(all_)), key=lambda t: -t[2][0].shape[0]):
    h, w = a.shape[:2]
    if x + w > SIZE:
        x, y, shelf = 0, y + shelf + 1, 0
    sheet[y:y + h, x:x + w] = a
    index[name][i] = [x, y, w, h, dx, dy]
    x, shelf = x + w + 1, max(shelf, h)
Image.fromarray(sheet[: y + shelf].astype(np.uint8)).save(OUT / "moves.webp", lossless=True, quality=100, method=6)
(OUT / "moves.json").write_text(json.dumps(index, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
print({n: len(f) for n, f in frames.items()}, y + shelf, (OUT / "moves.webp").stat().st_size)
