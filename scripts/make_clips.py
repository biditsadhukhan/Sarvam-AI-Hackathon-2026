"""Make the fixed voice clips in public/clips and list them in data/clips.json.

Needs SARVAM_API_KEY, the sarvamai package and ffmpeg. Existing clips are kept.
To redo one after an ear check, name it:  python3 scripts/make_clips.py ক "ক-এ কলা"
"""
import base64, json, os, re, subprocess, sys, tempfile, time, unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from sarvamai import SarvamAI

ROOT = Path(__file__).resolve().parent.parent
client = SarvamAI(api_subscription_key=os.environ["SARVAM_API_KEY"])
words = json.loads((ROOT / "data/letters.json").read_text())["bn"]
manifest_path = ROOT / "data/clips.json"
nfc = lambda s: unicodedata.normalize("NFC", s)
VOWELS = "অআইঈউঊঋএঐওঔ"
# Letters that sound the same in Bengali count as a match for each other.
SAME = {"ঈ": "ই", "ঊ": "উ", "ণ": "ন", "য": "জ", "শ": "স", "ষ": "স"}

# Said by sound: Bulbul gets these right only when they are spelled out.
SPOKEN = {"ঈ": "ই", "ঊ": "উ", "ঋ": "রি", "ঐ": "ওই", "ঔ": "ওউ"}


def phrase(word):
    return f"{word[0]}-{'তে' if word[0] in VOWELS else 'এ'} {word}"


def plain(text):
    text = re.sub(r"[^\u0980-\u09e3]", "", nfc(text))
    return "".join(SAME.get(c, c) for c in text)


def call(fn):
    for attempt in range(6):
        try:
            return fn()
        except Exception:
            if attempt == 5:
                raise
            time.sleep(2 * (attempt + 1))


def make(text):
    path = ROOT / "public/clips" / ("-".join(f"{ord(c):x}" for c in text) if len(text) < 14 else f"r{ord(text[0]):x}")
    path = path.with_suffix(".mp3")
    heard = []
    first = None
    for take in range(6):
        with tempfile.TemporaryDirectory() as d:
            wav = Path(d) / "a.wav"
            # A closing danda matters: bare single letters drift (ক was heard as কো).
            said = SPOKEN.get(text, text)
            spoken = said if said.endswith("।") else said + "।"
            r = call(lambda: client.text_to_speech.convert(
                text=spoken, language_code="bn-IN", model="bulbul:v4-flash",
                speaker="roopa_bn_conversational", pace=0.8, temperature=0.2))
            wav.write_bytes(base64.b64decode(r.audios[0]))
            secs = float(subprocess.check_output(
                ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav]))
            t = call(lambda: client.speech_to_text.transcribe(
                file=wav.open("rb"), model="saaras:v4", language_code="bn-IN", mode="verbatim")).transcript
            heard.append(t)
            ok = plain(t) in (plain(text), plain(said)) and (len(text) > 1 or secs < 1.3)
            if ok or first is None:
                subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-af", "loudnorm=I=-16:TP=-1.5",
                                "-ar", "24000", "-b:a", "64k", path], check=True)
                first = t
            if ok:
                break
    return text, {"file": f"/clips/{path.name}", "heard": heard[-1] if ok else heard[0], "match": ok}


manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
abc = json.loads((ROOT / "data/alphabets.json").read_text())["bn"]
todo = [l for l in [*abc["vowels"], *abc["consonants"]] if l not in abc["said"]]  # the ones with a name are said by the app
for s in words["starters"]:
    todo += [phrase(w) for w in s["words"]] + [s["rhyme"].replace("\n", " ")]
todo += [phrase(w) for w in words["extras"]]
todo = [nfc(t) for t in todo]
redo = [nfc(a) for a in sys.argv[1:]]
with ThreadPoolExecutor(8) as pool:
    for text, entry in pool.map(make, [t for t in todo if t in redo or (not redo and t not in manifest)]):
        manifest[text] = entry
        if not entry["match"]:
            print("CHECK BY EAR", text, "heard as", entry["heard"])
manifest_path.write_text(json.dumps({t: manifest[t] for t in todo if t in manifest}, ensure_ascii=False, indent=1) + "\n")
print(len(manifest), "clips")
