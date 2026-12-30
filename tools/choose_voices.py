"""Listens to the takes of build_voices.py with Whisper and keeps the one it understands best."""
import difflib, json, re, shutil, sys, unicodedata
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
import whisper

from measure_voices import measure

OUT = Path(__file__).resolve().parent.parent / "src" / "sounds"
BOOK = OUT / "voices.json"


def lines():
    text = (OUT.parent / "text.ts").read_text(encoding="utf-8")
    block = text[text.index("export const LINES = {"):text.index("} satisfies Record<string, string[]>")]
    for key, body in re.findall(r"^  (\w+): \[(.*?)\],$", block, re.S | re.M):
        for i, line in enumerate(re.findall(r"'([^']*)'", body)):
            yield f"voice-{key}-{i + 1}", line


def plain(t):
    t = re.sub(r"(\w)\1{2,}", r"\1", unicodedata.normalize("NFC", t.lower())).replace("1900", "một chín không không")
    return "".join(re.findall(r"\w", t))


takes = Path(sys.argv[1])
book = json.loads(BOOK.read_text(encoding="utf-8")) if BOOK.exists() else {}
model = whisper.load_model("small")
all_lines = dict(lines())
for name, line in all_lines.items():
    if book.get(name) == line and (OUT / f"{name}.mp3").exists():
        continue
    best = (-1.0, None, "")
    for path in sorted(takes.glob(f"{name}.*.mp3")):
        heard = model.transcribe(str(path), language="vi", temperature=0, fp16=False, condition_on_previous_text=False)["text"].strip()
        score = difflib.SequenceMatcher(None, plain(line), plain(heard)).ratio()
        if score > best[0]:
            best = (score, path, heard)
        if score > 0.95:
            break
    if best[1] is None:
        print("NONE", name, flush=True)
        continue
    shutil.copyfile(best[1], OUT / f"{name}.mp3")
    book[name] = line
    print(f"{best[0]:.2f}\t{name}\t{line}\t{best[2]}", flush=True)
for name in [n for n in book if n not in all_lines]:
    (OUT / f"{name}.mp3").unlink(missing_ok=True)
    del book[name]
BOOK.write_text(json.dumps(dict(sorted(book.items())), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
measure()
print("END", flush=True)
