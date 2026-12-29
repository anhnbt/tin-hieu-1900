"""Mixes the recordings in assets/sounds/raw into the sounds of the game, src/sounds/*.mp3.

Run with .venv-art/Scripts/python tools/build_sounds.py. Needs ffmpeg. Never edit src/sounds by hand.
"""
import subprocess
from pathlib import Path

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "assets/sounds/raw"
OUT = ROOT / "src/sounds"
SR = 44100
rng = np.random.default_rng(1900)


def load(name, rate=1.0):
    """A recording at another speed: 2 is an octave higher and half as long."""
    cmd = ["ffmpeg", "-v", "error", "-i", str(RAW / f"{name}.ogg"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    x = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).astype(float)
    x = x / np.abs(x).max()
    return np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)


def band(x, low, high):
    if low:
        x = sosfilt(butter(2, low, "highpass", fs=SR, output="sos"), x)
    return sosfilt(butter(2, high, "lowpass", fs=SR, output="sos"), x) if high else x


def mix(seconds, *layers):
    """Layers are (start in seconds, gain, sound)."""
    out = np.zeros(int(seconds * SR))
    for at, gain, x in layers:
        i = int(at * SR)
        x = x[: len(out) - i]
        out[i : i + len(x)] += gain * x
    return out


def cave(seconds=0.9):
    """The answer of a rock tunnel: a few hard echoes, then a dark tail."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    tail = band(rng.standard_normal(n), 180, 2600) * np.exp(-t * 6.9 / seconds) * (t > 0.02)
    tail /= np.sqrt((tail**2).sum())
    for at, gain in ((0.017, 0.5), (0.029, 0.4), (0.043, 0.3)):
        tail[int(at * SR)] += gain
    return tail


CAVE = cave()


def finish(x, wet, peak, drive=1.8, fade=0.06):
    if wet:
        x = np.concatenate([x, np.zeros(int(0.5 * SR))])
        x = x + wet * fftconvolve(x, CAVE)[: len(x)]
    # Round off peaks, so that a sound is loud and not just spiky.
    x = np.tanh(drive * x / np.abs(x).max())
    n = int(fade * SR)
    x[-n:] *= np.linspace(1, 0, n)
    return x / np.abs(x).max() * peak


def wind(seconds):
    n = int(seconds * SR)
    t = np.arange(n) / n
    x = rng.standard_normal(n)
    low, high = band(x, 200, 700), band(x, 500, 2200)
    return (low * (1 - t) + high * 1.6 * t) * np.minimum(1, t * 6) * (0.4 + t)


def rolling(seconds):
    """Wheels on rails: noise that joins up with itself."""
    n = int(seconds * SR)
    f = np.fft.rfftfreq(n, 1 / SR)
    shape = np.exp(-(((np.log2(np.maximum(f, 1)) - np.log2(260)) / 1.3) ** 2)) + 0.12 * np.exp(-(((f - 1700) / 500) ** 2))
    x = np.fft.irfft(shape * np.exp(2j * np.pi * rng.random(len(f))), n)
    return x / np.abs(x).max()


def wheels():
    """Two seconds of track that repeat without a seam, written one and a half times round."""
    n = 2 * SR
    loop = 0.5 * rolling(2)
    for joint in range(4):
        for k, (after, gain) in enumerate(((0, 1), (0.13, 0.8))):
            hit = 0.5 * load(f"impactMetal_medium_00{(joint + k) % 4}", 0.62 + 0.04 * (joint % 2))
            hit = mix(0.45, (0, gain, hit), (0, 0.5 * gain, load(f"impactWood_heavy_00{joint}", 1.3)), (0, 0.10 * gain, load("impactMetal_light_003", 0.8)))
            wet = fftconvolve(hit, CAVE) * 0.25
            wet[: len(hit)] += hit
            i = int((joint * 0.5 + after) * SR)
            np.add.at(loop, (i + np.arange(len(wet))) % n, wet)
    loop = np.tanh(1.5 * loop / np.abs(loop).max())
    return np.concatenate([loop, loop[: n // 2]]) * 0.8


def sounds():
    stones, rock, mining = load("stonesHit1"), load("rockHit1"), load("impactMining_001")
    yield "hit", finish(mix(1.1, (0, 0.9, stones), (0, 0.8, rock), (0, 1, mining), (0.01, 0.5, load("impactPlank_medium_000")), (0.09, 0.45, load("stoneDragHit3")), (0.03, 0.3, load("metalPot3"))), 0.3, 0.95)
    yield "bonk", finish(mix(0.7, (0, 0.9, load("hitHelmet4")), (0, 0.7, load("impactMetal_medium_000", 0.8)), (0, 0.9, load("impactWood_heavy_003", 1.4)), (0.03, 0.4, load("rockHit2"))), 0.3, 0.95)
    bell = load("impactBell_heavy_000", 2.6)
    yield "gold", finish(mix(0.9, (0, 0.55, load("handleCoins")), (0.02, 0.5, bell), (0.11, 0.6, load("impactBell_heavy_000", 3.47)), (0.02, 0.25, load("glass_004"))), 0.2, 0.6, 0.8)
    crash = mix(1.2, (0, 1, load("impactMining_003")), (0, 0.8, stones), (0.02, 0.6, load("metalPot1")), (0.12, 0.7, load("stoneDragHit1")), (0.3, 0.4, load("metalPot2")))
    yield "fall", finish(mix(2.9, (0, 0.5, load("metalPot2", 0.8)), (0, 0.7, load("woosh7", 0.55)), (0.1, 0.22, wind(1.65)), (1.7, 1, band(crash, 0, 2600))), 0.55, 0.9)
    yield "knock", finish(mix(0.35, (0, 0.8, load("impactPunch_heavy_003", 1.3)), (0, 0.9, load("impactGlass_medium_001", 0.9)), (0, 0.35, load("impactGlass_light_000"))), 0, 0.85)
    shards = []
    for i in range(16):
        shards.append((0.05 + 1.1 * (i / 16) ** 1.5 + 0.03 * rng.random(), 0.45 * (1 - i / 19), load(f"impactGlass_light_00{i % 5}", 1.7 + 1.7 * rng.random())))
    burst = band(rng.standard_normal(int(0.3 * SR)), 3000, 11000) * np.exp(-np.arange(int(0.3 * SR)) / SR * 17)
    yield "smash", finish(mix(1.6, (0, 1, load("impactGlass_heavy_001")), (0.01, 0.9, load("impactGlass_heavy_004", 1.2)), (0, 0.28, burst), (0.02, 0.7, load("impactGlass_medium_003", 1.5)), (0.05, 0.6, load("impactGlass_medium_004", 1.9)), (0.04, 0.3, load("glass_004")), *shards), 0, 0.95)
    yield "forkSeen", finish(mix(0.5, (0, 0.5, load("metalLatch")), (0.02, 0.8, load("impactMetal_heavy_001", 1.2)), (0.12, 0.6, load("impactMetal_medium_003", 0.75))), 0.3, 0.7)
    yield "forkRight", finish(mix(0.6, (0, 1, load("jingles-pizzicato_08", 1.5))), 0.15, 0.4, 0.6)
    # D E F# G, then the same a fourth higher, and coins on the last note.
    yield "win", finish(mix(1.7, (0, 0.9, load("jingles-steel_08")), (0.56, 1, load("jingles-steel_08", 1.3348)), (0.86, 0.3, load("handleCoins"))), 0.2, 0.5, 0.6)
    yield "lean", finish(mix(0.4, (0, 0.8, load("cloth1", 1.4)), (0, 0.5, load("woosh4", 1.1)), (0.05, 0.12, load("creak3"))), 0.15, 0.5)
    yield "tvOn", finish(mix(0.6, (0, 0.8, load("switch_007")), (0.03, 0.7, load("impactPlate_light_000", 0.7)), (0.05, 0.12, band(rng.standard_normal(int(0.45 * SR)), 800, 6000) * np.linspace(1, 0, int(0.45 * SR)))), 0, 0.6)
    yield "pickUp", finish(mix(0.35, (0, 0.9, load("toggle_001")), (0.02, 0.6, load("switch_002")), (0.1, 0.5, load("impactPlank_medium_004", 1.5))), 0, 0.6)
    yield "wheels", wheels()


OUT.mkdir(parents=True, exist_ok=True)
total = 0
for name, x in sounds():
    path = OUT / f"{name}.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-q:a", "5", "-map_metadata", "-1", str(path)], input=x.astype(np.float32).tobytes(), check=True)
    total += path.stat().st_size
    loud = 20 * np.log10(np.sqrt((x[: int(0.3 * SR)] ** 2).mean()))
    small = band(x, 350, 8000)
    print(f"{name:10s} {len(x) / SR:4.2f}s  first 0.3 s {loud:6.1f} dB, on a phone speaker {20 * np.log10(np.sqrt((small[: int(0.3 * SR)] ** 2).mean())):6.1f} dB  {path.stat().st_size // 1024} kB")
print("total", total // 1024, "kB")
