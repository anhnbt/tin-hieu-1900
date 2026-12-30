"""Gives every line in src/text.ts a voice with VieNeu-TTS (Apache-2.0), offline, built-in voices only.

    python tools/build_voices.py TAKES_FOLDER 3     with a Python that has vieneu; needs ffmpeg
    python tools/choose_voices.py TAKES_FOLDER      with a Python that has whisper; keeps the clearest take

Only new or changed lines are read again; src/sounds/voices.json remembers what each file says.
To use a real recording instead, put it over the mp3, leave voices.json as it is, and run tools/measure_voices.py.
"""
import json, os, re, subprocess, sys
from pathlib import Path

os.environ.setdefault("HF_HUB_OFFLINE", "1")
sys.stdout.reconfigure(encoding="utf-8")
import librosa
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "sounds"
BOOK = OUT / "voices.json"
SR = 48000
MINER, OPERATOR = "Adam bựa", "Ngọc Huyền"
OPERATED = {"menu", "invite", "bye"}
SHOUTED = {"runBoar", "runBump", "runTrousers", "runHive", "runBoarHit", "runSnatch", "goalOops", "fall", "smash", "treasureOops", "runShouldLeft", "runShouldRight", "runDeadEnd", "hitSide"}
HUSHED = {"runQuiet", "runCamel", "fallHang", "idle"}


def lines():
    text = (ROOT / "src" / "text.ts").read_text(encoding="utf-8")
    block = text[text.index("export const LINES = {"):text.index("} satisfies Record<string, string[]>")]
    for key, body in re.findall(r"^  (\w+): \[(.*?)\],$", block, re.S | re.M):
        for i, line in enumerate(re.findall(r"'([^']*)'", body)):
            yield key, f"voice-{key}-{i + 1}", line


def readable(line):
    """How it is said: drawn-out letters are drawn out afterwards, and the number is read digit by digit."""
    line = re.sub(r"(\w)\1{2,}", r"\1", line)
    return line.replace("1900", "một chín không không").replace("Lêu lêu", "Lêu lêu lêu")


def trim(x):
    y, _ = librosa.effects.trim(x, top_db=38, frame_length=1024, hop_length=256)
    return y


def fits(x, text):
    """The model sometimes babbles or swallows words, so the length has to fit the number of syllables."""
    count = len(re.findall(r"\w+", text))
    pace = len(x) / SR / count
    return 0.13 <= pace <= (0.6 if count < 4 else 0.42)


def scream(tts):
    """One 'Á' held for as long as his breath lasts."""
    x = trim(np.asarray(tts.infer("Á!", voice=MINER), dtype=np.float32).ravel())[: SR // 2]
    return librosa.effects.time_stretch(x, rate=len(x) / SR / 1.7)


def act(x, key):
    """Only faster and higher when he shouts, slower and lower when he whispers: anything more blurs the words."""
    rate = 1.07 if key in SHOUTED or key == "runScream" else 0.96 if key in HUSHED else 1.02
    return librosa.resample(x, orig_sr=round(SR * rate), target_sr=SR)


def level(x):
    """Every line equally loud where it is loudest, whatever its length."""
    w = SR // 20
    rms = np.sqrt(np.mean(x[: len(x) // w * w].reshape(-1, w) ** 2, axis=1))
    x = x * (0.2 / np.percentile(rms, 90))
    x = np.tanh(x * 1.1) / 1.1
    n = SR // 100
    x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    return x.astype(np.float32)


def save(x, key, path):
    x = level(act(x, key) if key not in OPERATED else x)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "highpass=f=80", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "48k", "-map_metadata", "-1", str(path)], input=x.tobytes(), check=True)


def read_all(takes: Path, times: int):
    """Several takes of every new line, for choose_voices.py to listen to."""
    book = json.loads(BOOK.read_text(encoding="utf-8")) if BOOK.exists() else {}
    todo = [t for t in lines() if book.get(t[1]) != t[2] or not (OUT / f"{t[1]}.mp3").exists()]
    print(len(todo), "lines to read", flush=True)
    from vieneu import Vieneu
    tts = Vieneu()
    for key, name, line in todo:
        good = 0
        for _ in range(times * 2):
            path = takes / f"{name}.{good}.mp3"
            if path.exists():
                good += 1
            elif key == "runScream":
                save(scream(tts), key, path)
                good += 1
            else:
                x = trim(np.asarray(tts.infer(readable(line), voice=OPERATOR if key in OPERATED else MINER), dtype=np.float32).ravel())
                if fits(x, readable(line)):
                    save(x, key, path)
                    good += 1
            if good == times:
                break
        print("ok" if good else "CHECK", name, good, flush=True)
    print("END", flush=True)


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    read_all(folder, int(sys.argv[2]) if len(sys.argv) > 2 else 3)
