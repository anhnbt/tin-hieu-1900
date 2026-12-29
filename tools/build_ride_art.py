"""Turns the raw pictures in assets/ride/raw into the small files the game loads.

    .venv-art/Scripts/python tools/build_ride_art.py

Writes src/art/ride.webp (all sprites in many sizes), src/art/ride.json (where each one is),
src/art/wall.png and src/art/floor.png (textures) and src/art/bg_*.webp (whole scenes). Needs Pillow and numpy.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "assets/ride/raw", ROOT / "src/art"
LEVELS = [0.87**i for i in range(16)]
HAZE = np.array([20, 18, 26])


def raw(name: str) -> Image.Image:
    return Image.open(RAW / f"{name}.png").convert("RGBA")


def cell(img: Image.Image, cols: int, rows: int, c: int, r: int) -> Image.Image:
    w, h = img.width / cols, img.height / rows
    part = img.crop((round(c * w), round(r * h), round((c + 1) * w), round((r + 1) * h)))
    return trim(part)


def trim(img: Image.Image) -> Image.Image:
    solid = img.getchannel("A").point(lambda a: 255 if a > 100 else 0)
    return img.crop(solid.getbbox())


def shrink(img: Image.Image, w: int, h: int, crisp: bool) -> np.ndarray:
    """RGBA floats 0..255 with hard edges. Crisp keeps the middle of each cell, else its average."""
    a = np.asarray(img, dtype=np.float64)
    a = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]])
    n = 3 if crisp else 1
    planes = [np.asarray(Image.fromarray(a[..., k].astype(np.float32)).resize((w * n, h * n), Image.BOX)) for k in range(4)]
    s = np.dstack(planes)
    if crisp:
        s = s[1::3, 1::3]
    alpha = s[..., 3:]
    rgb = np.where(alpha > 0, s[..., :3] * 255 / np.maximum(alpha, 1e-6), 0)
    return np.dstack([rgb.clip(0, 255), np.where(alpha[..., 0] >= 118, 255, 0)])


def quantize(rgb: np.ndarray, mask: np.ndarray, colours: int) -> np.ndarray:
    strip = Image.fromarray(rgb[mask].astype(np.uint8)[None])
    pal = strip.quantize(colours, Image.MEDIANCUT, dither=Image.NONE)
    out = rgb.astype(np.uint8).copy()
    out[mask] = np.asarray(strip.quantize(palette=pal, dither=Image.NONE).convert("RGB"))[0]
    return out


def swing(img: Image.Image, box: tuple, pivot: tuple, angle: float) -> Image.Image:
    """The same picture with one part, given in shares of its size, turned around a joint."""
    w, h = img.size
    area = (round(box[0] * w), round(box[1] * h), round(box[2] * w), round(box[3] * h))
    part = Image.new("RGBA", img.size)
    part.paste(img.crop(area), area[:2])
    rest = img.copy()
    rest.paste((0, 0, 0, 0), area)
    turned = part.rotate(angle, Image.NEAREST, center=(pivot[0] * w, pivot[1] * h))
    return Image.alpha_composite(turned, rest)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    poses, obstacles, props = raw("poses"), raw("obstacles"), raw("props")
    cart, frame, fork = trim(raw("cart")), trim(raw("frame")), raw("fork").convert("RGBA")

    sit = cell(poses, 3, 2, 0, 0)
    man = 100 / sit.width
    names = ["sit", "leanHalf", "lean", "duckHalf", "duck", "hit"]
    # name: (picture, width at full size, sizes needed, how much it fades far away)
    jobs: dict[str, tuple[Image.Image, int, int, float]] = {}
    for i, n in enumerate(names):
        p = cell(poses, 3, 2, i % 3, i // 3)
        jobs[n] = (p, round(p.width * man), 1, 0)
    rim = round(cart.height * (243 - 93) / (577 - 93))
    jobs["cartBack"] = (cart.crop((0, 0, cart.width, rim)), 112, 1, 0)
    jobs["cartFront"] = (cart.crop((0, rim, cart.width, cart.height)), 112, 1, 0)
    for n, c, r, w in [("sideBeam", 0, 0, 140), ("sideRock", 1, 0, 128), ("topBeam", 0, 1, 256), ("topRock", 1, 1, 288)]:
        jobs[n] = (cell(obstacles, 2, 2, c, r), w, 16, 0.35)
    for i in range(4):
        jobs[f"gold{i}"] = (cell(props, 4, 2, i, 0), 36, 16, 0.1)
    for i, (n, w) in enumerate([("lamp", 27), ("boulders", 66), ("crystals", 46), ("crate", 58)]):
        jobs[n] = (cell(props, 4, 2, i, 1), w, 16, 0.15 if n == "lamp" else 0.85)
    jobs["frame"] = (frame, 304, 16, 0.85)
    front, knock, fall = raw("front"), raw("knock"), raw("fall")
    faces = []
    wave = cell(front, 2, 2, 0, 0)
    for n, p in [
        ("wave0", wave),
        ("wave1", swing(wave, (0, 0, 0.27, 0.41), (0.2, 0.41), -16)),
        ("win0", cell(front, 2, 2, 0, 1)),
        ("win1", cell(front, 2, 2, 1, 1)),
    ]:
        jobs[n] = (p, round(p.width * 0.16), 1, 0)
        faces.append(n)
    for i in range(4):
        p = cell(knock, 2, 2, i % 2, i // 2)
        jobs[f"knock{i}"] = (p, round(p.width * 0.24), 1, 0)
        faces.append(f"knock{i}")
    faces_raw, gags = raw("faces"), raw("gags")
    for i, n in enumerate(["taunt", "oops", "laugh", "doze"]):
        p = cell(faces_raw, 2, 2, i % 2, i // 2)
        if i < 2:
            jobs[n] = (p, round(p.width * 0.24), 1, 0)
            faces.append(n)
        if i > 0:
            # Small ones for the corner of the title screen.
            jobs[f"{n}Small"] = (p, round(p.width * 0.125), 1, 0)
            faces.append(f"{n}Small")
    for i, (n, size, sizes) in enumerate([("hang", 0.2, 1), ("umbrella", 0.2, 1), ("foot", 0.18, 1), ("sulk", 0.115, 1)]):
        p = cell(gags, 2, 2, i % 2, i // 2)
        jobs[n] = (p, round(p.width * size), sizes, 0)
    for i in range(2):
        jobs[f"fall{i}"] = (cell(fall, 2, 2, i, 0), 118, 6, 0.5)
    jobs["gem"] = (cell(fall, 2, 2, 0, 1), 26, 1, 0)
    helmet = cell(fall, 2, 2, 1, 1)
    grey = helmet.convert("L").point(lambda v: v * 0.38).convert("RGBA")
    grey.putalpha(helmet.getchannel("A"))
    jobs["life"] = (helmet, 19, 1, 0)
    jobs["lifeLost"] = (grey, 19, 1, 0)
    top = round(fork.height * 0.02)
    jobs["fork"] = (fork.crop((0, top, fork.width, top + round(fork.width * 215 / 300))), 300, 16, 0.6)

    tiles, index = [], {}
    for name, (img, width, sizes, fade) in jobs.items():
        entry = {"w": width, "h": round(img.height * width / img.width), "levels": []}
        full = shrink(img, entry["w"], entry["h"], True)
        rows = full[-max(2, entry["h"] // 10):, :, 3] > 0
        xs = np.nonzero(rows)[1]
        entry["anchor"] = round(float(xs.min() + xs.max() + 1) / 2, 1) if name in names else entry["w"] / 2
        if name in faces:
            # Held by the helmet or the gem, so that the head stays still between pictures.
            xs = np.nonzero(full[: entry["h"] // 9, :, 3] > 0)[1]
            entry["anchor"] = round(float(xs.min() + xs.max() + 1) / 2, 1)
        levels = []
        for k, scale in enumerate(LEVELS[:sizes]):
            w, h = max(1, round(entry["w"] * scale)), max(1, round(entry["h"] * scale))
            a = full if k == 0 else shrink(img, w, h, scale > 0.6)
            depth = (1 - scale) ** 1.5 * fade
            a[..., :3] = a[..., :3] * (1 - depth) + HAZE * depth
            levels.append(a)
        # One palette for all sizes of a picture, so it never changes colour on the way in.
        flat = np.concatenate([a.reshape(-1, 4) for a in levels])
        solid = flat[:, 3] > 0
        flat[:, :3] = quantize(flat[None, :, :3], solid[None], 48)[0] * solid[:, None]
        start = 0
        for k, a in enumerate(levels):
            end = start + a.shape[0] * a.shape[1]
            tiles.append((name, k, flat[start:end].reshape(a.shape)))
            start = end
        index[name] = entry

    # Shelves, tallest first.
    size, x, y, shelf = 1024, 0, 0, 0
    sheet = np.zeros((2048, size, 4))
    for name, k, a in sorted(tiles, key=lambda t: (-t[2].shape[0], t[0], t[1])):
        h, w = a.shape[:2]
        if x + w > size:
            x, y, shelf = 0, y + shelf + 1, 0
        sheet[y:y + h, x:x + w] = a
        index[name]["levels"].append([k, x, y, w, h])
        x, shelf = x + w + 1, max(shelf, h)
    sheet = sheet[: y + shelf]
    for entry in index.values():
        entry["levels"] = [r[1:] for r in sorted(entry["levels"])]
    Image.fromarray(np.dstack([sheet.astype(np.uint8)])).save(OUT / "ride.webp", lossless=True, quality=100, method=6)
    (OUT / "ride.json").write_text(json.dumps(index, separators=(",", ":")) + "\n", encoding="utf-8")

    for name, side in [("wall", 256), ("floor", 512)]:
        a = shrink(raw(name), side, side, True)[..., :3]
        q = quantize(a, np.ones(a.shape[:2], bool), 48)
        Image.fromarray(q).quantize(48, dither=Image.NONE).save(OUT / f"{name}.png", optimize=True)
    for name in ["abyss", "treasure", "map"]:
        a = shrink(raw(name), 336, 252, True)[..., :3]
        Image.fromarray(quantize(a, np.ones(a.shape[:2], bool), 224)).save(OUT / f"bg_{name}.webp", lossless=True, quality=100, method=6)
    for f in sorted(OUT.iterdir()):
        print(f.name, f.stat().st_size, Image.open(f).size if f.suffix != ".json" else "")


main()
