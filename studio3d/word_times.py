"""Word times for the lines after the opening (the opening keeps its own, so its picture still fits). Each line is heard on its own and its
script words are matched in order to what Whisper heard.     python -X utf8 studio3d/word_times.py"""
import json
import sys
from difflib import SequenceMatcher
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel

V = Path(__file__).with_name("voice_samples")
SCRIPT = {
    "en": ("en_brian_v2", ["1860. Steam engines had to stop every few miles… just to drink.", "So how do you fill a train… without stopping it?",
                           "A scoop, like a giant spoon, drops under the engine… and speed alone pushes the water up.",
                           "Thousands of litres in seconds… and the train never slowed.",
                           "The \"mad\" man's trough let the Irish Mail run 84 miles without a single stop."]),
    "hi": ("hi_bunty_v2", ["1860। भाप के इंजन को हर थोड़ी दूर पर रुकना पड़ता था… सिर्फ़ पानी भरने के लिए।", "पर बिना रुके… चलती ट्रेन में पानी आएगा कैसे?",
                           "इंजन के नीचे एक चम्मच जैसा स्कूप नीचे गिरता है… और रफ़्तार ही पानी को ऊपर धकेल देती है।",
                           "कुछ ही सेकंड में हज़ारों लीटर… और ट्रेन रुकी तक नहीं।",
                           "जिसे सब पागल कह रहे थे… उसी की नाली पर आयरिश मेल 135 किलोमीटर बिना रुके दौड़ी।"]),
}
strip = lambda w: "".join(ch for ch in w.lower() if ch.isalnum() or "\u0900" <= ch <= "\u097f")


def audio(p):
    import subprocess
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)


def match(words, heard):
    """Cheapest in-order match of script words to heard words; words without a partner share the time between their neighbours."""
    n, m = len(words), len(heard)
    sim = [[SequenceMatcher(None, strip(a), strip(b["w"])).ratio() for b in heard] for a in words]
    D = np.zeros((n + 1, m + 1)); B = np.zeros((n + 1, m + 1), int)
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            o = (D[i - 1, j - 1] + sim[i - 1][j - 1] - 0.25, D[i - 1, j], D[i, j - 1])
            B[i, j] = int(np.argmax(o)); D[i, j] = max(o)
    pair, i, j = {}, n, m
    while i and j:
        if B[i, j] == 0:
            pair[i - 1] = j - 1; i -= 1; j -= 1
        elif B[i, j] == 1:
            i -= 1
        else:
            j -= 1
    return pair


def pauses(x, a):
    """[(start, end), ...] of the silences over 0.25 s inside a line."""
    n = 160
    q = np.array([np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, len(x) - n, n)]) < 0.008
    out, i = [], 0
    while i < len(q):
        j = i
        while j < len(q) and q[j]:
            j += 1
        if j - i >= 25 and i > 0 and j < len(q) - 5:
            out.append((a + i / 100, a + j / 100))
        i = max(j, i + 1)
    return out


def anchor(got, gaps):
    """A pause sits after a word that ends in punctuation: end that word where the pause starts, start the next where it ends."""
    for g0, g1 in gaps:
        c = [i for i in range(len(got) - 1) if got[i]["w"][-1] in "….,।?"]
        if not c:
            continue
        i = min(c, key=lambda i: abs(got[i]["e"] - g0) + abs(got[i + 1]["s"] - g1))
        if abs(got[i]["e"] - g0) + abs(got[i + 1]["s"] - g1) > 1.8:
            continue
        got[i]["e"], got[i + 1]["s"] = g0, g1
        for k in range(i, -1, -1):                       # words before the pause may not run into it, words after it may not start in it
            got[k]["e"] = min(got[k]["e"], got[k + 1]["s"] if k < i else g0)
            got[k]["s"] = min(got[k]["s"], got[k]["e"] - 0.08)
        for k in range(i + 1, len(got)):
            got[k]["s"] = max(got[k]["s"], got[k - 1]["e"] if k > i + 1 else g1)
            got[k]["e"] = max(got[k]["e"], got[k]["s"] + 0.08)
    for g0, g1 in gaps:                                  # and no word starts inside any other silence
        for i in range(1, len(got)):
            if g0 - 0.6 < got[i]["s"] < g1 and got[i]["e"] > g1 - 0.05:
                got[i]["s"] = g1
                got[i - 1]["e"] = min(got[i - 1]["e"], g0)


def main():
    model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=2)
    for lang, (name, lines) in SCRIPT.items():
        if len(sys.argv) > 1 and lang not in sys.argv[1:]:
            continue
        wav, starts = audio(V / f"{name}_full.wav"), json.loads((V / f"{name}_full.lines.json").read_text())
        out = json.loads((V / f"{name}_cut.whisper.json").read_text(encoding="utf-8"))
        first = len(out)
        for k, line in enumerate(lines):
            a = starts[k] - 0.05
            b = starts[k + 1] - 0.05 if k + 1 < len(starts) else len(wav) / 16000
            piece = wav[int(a * 16000):int(b * 16000)]
            loud = np.nonzero(np.abs(piece) > 0.012)[0]
            t0, t1 = a + loud[0] / 16000, a + loud[-1] / 16000
            segs, _ = model.transcribe(np.concatenate([np.zeros(3200, np.float32), piece]), language=lang, beam_size=5, word_timestamps=True, initial_prompt=None if line.startswith("1860") else line)
            heard = [dict(w=w.word, s=a + w.start - 0.2, e=a + w.end - 0.2) for s in segs for w in s.words]
            words = line.split()
            pair = match(words, heard)
            got = [dict(w=w, s=heard[pair[i]]["s"], e=heard[pair[i]]["e"]) if i in pair else dict(w=w, s=None, e=None) for i, w in enumerate(words)]
            i = 0
            while i < len(got):
                if got[i]["s"] is None:
                    j = i
                    while j < len(got) and got[j]["s"] is None:
                        j += 1
                    lo = got[i - 1]["e"] if i else t0
                    hi = got[j]["s"] if j < len(got) else t1
                    size = [len(strip(g["w"])) + 1 for g in got[i:j]]
                    x = lo
                    for g, z in zip(got[i:j], size):
                        g["s"] = x; x += (hi - lo) * z / sum(size); g["e"] = x
                    i = j
                i += 1
            anchor(got, pauses(piece, a))
            got[0]["s"] = t0; got[-1]["e"] = min(max(got[-1]["e"], t1 - 0.05), t1 + 0.1)
            print(lang, k + 4, f"{len(pair)}/{len(words)} heard  ", [(round(p, 2), round(q, 2)) for p, q in pauses(piece, a)], " ".join(f"{g['w']}@{g['s']:.2f}" for g in got), flush=True)
            out += [dict(w=g["w"], s=round(float(g["s"]), 3), e=round(float(g["e"]), 3)) for g in got]
        (V / f"{name}_full.whisper.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
        print(lang, first, "+", len(out) - first, "words")


main()
