"""Writes how long every recorded line lasts, in ms, to src/sounds/lengths.json, so that nobody is cut off.

    python tools/measure_voices.py      after any voice-*.mp3 has changed; needs ffprobe
"""
import json, subprocess
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "src" / "sounds"


def measure():
    ms = {}
    for path in sorted(OUT.glob("voice-*.mp3")):
        seconds = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], capture_output=True, text=True, check=True).stdout
        ms[path.stem[len("voice-"):]] = round(float(seconds) * 1000)
    (OUT / "lengths.json").write_text(json.dumps(ms, indent=1) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    measure()
