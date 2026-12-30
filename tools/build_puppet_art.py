"""Cuts the puppet pieces of the miner, the ostrich and the boar: src/art/puppet.webp and src/art/puppet.json.

    .venv-art/Scripts/python tools/build_puppet_art.py

Pieces are kept at twice their size in the game, so that they turn and glide without stepping from pixel to pixel.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
source = (HERE / "build_ride_art.py").read_text(encoding="utf-8").rsplit("\nmain()", 1)[0]
kit: dict = {"__file__": str(HERE / "build_ride_art.py"), "__name__": "kit"}
exec(compile(source, "build_ride_art.py", "exec"), kit)
ROOT, OUT = kit["ROOT"], kit["OUT"]
SHARP = 2
# The numbers below were read off pictures 1500 wide.

# name: box, joint it turns about, size in the game per unit
HEAD, TRUNK, ARM, LEG = 0.19, 0.215, 0.19, 0.165
PIECES = {f"head{i}": ((10 + 375 * i, 30, 360 + 375 * i, 345), (168 + 375 * i, 312), HEAD) for i in range(4)}
PIECES |= {
    "trunk": ((40, 400, 340, 725), (190, 690), TRUNK),
    "upper": ((490, 415, 640, 588), (576, 465), ARM),
    "fore": ((840, 415, 1030, 725), (918, 458), ARM),
    "fist": ((840, 415, 1030, 725), (918, 458), ARM),
    "scarf": ((1150, 425, 1480, 695), (1200, 652), 0.17),
    "thigh": ((100, 795, 280, 1070), (188, 840), LEG),
    "shin": ((470, 790, 660, 1100), (545, 838), LEG),
    "hat": ((780, 830, 1090, 1040), (935, 965), 0.165),
    "cart": ((1130, 815, 1495, 1075), (1313, 946), 0.44),
}

BEASTS = {
    "birdBody": ((35, 135, 530, 390), (290, 345), 0.17),
    "birdSly": ((590, 40, 785, 408), (642, 370), 0.19),
    "birdShock": ((860, 45, 1050, 418), (907, 378), 0.19),
    "wing": ((1080, 55, 1445, 355), (1125, 292), 0.17),
    "birdThigh": ((155, 440, 290, 680), (225, 485), 0.17),
    "birdShin": ((345, 460, 515, 812), (405, 505), 0.14),
    "boarBody": ((530, 470, 1205, 798), (805, 725), 0.18),
    "boarLeg": ((1262, 530, 1385, 788), (1325, 578), 0.17),
}
SHEETS = [("ride", PIECES), ("ostrich", BEASTS)]

cut = {}
for sheet, name, box, joint, size in ((Image.open(ROOT / f"assets/{f}/raw/puppet.png").convert("RGBA"), n, *v) for f, all_ in SHEETS for n, v in all_.items()):
    p = sheet.crop(tuple(round(v * sheet.width / 1500) for v in box))
    if name == "fist":
        # The open hand with its fingers folded: the same drawing, the fingers squeezed short.
        knuckles = round((648 - box[1]) * sheet.width / 1500)
        fingers = p.crop((0, knuckles, p.width, p.height))
        fingers = fingers.resize((p.width, round(fingers.height * 0.3)), Image.LANCZOS)
        folded = Image.new("RGBA", p.size)
        folded.paste(p.crop((0, 0, p.width, knuckles)), (0, 0))
        folded.paste(fingers, (0, knuckles))
        p = folded
    k = size * SHARP
    a = kit["shrink"](p, round((box[2] - box[0]) * k), round((box[3] - box[1]) * k), True)
    ys, xs = np.nonzero(a[..., 3])
    x0, y0 = int(xs.min()), int(ys.min())
    cut[name] = (a[y0:ys.max() + 1, x0:xs.max() + 1], (joint[0] - box[0]) * k - x0, (joint[1] - box[1]) * k - y0)

SIZE = 512
x = y = shelf = 0
atlas = np.zeros((2048, SIZE, 4))
index = {}
for name, (a, jx, jy) in sorted(cut.items(), key=lambda t: -t[1][0].shape[0]):
    h, w = a.shape[:2]
    if x + w > SIZE:
        x, y, shelf = 0, y + shelf + 2, 0
    atlas[y:y + h, x:x + w] = a
    index[name] = [x, y, w, h, round(jx, 1), round(jy, 1)]
    x, shelf = x + w + 2, max(shelf, h)
Image.fromarray(atlas[: y + shelf].astype(np.uint8)).save(OUT / "puppet.webp", lossless=True, quality=100, method=6)
(OUT / "puppet.json").write_text(json.dumps(index, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
print(y + shelf, (OUT / "puppet.webp").stat().st_size, index)
