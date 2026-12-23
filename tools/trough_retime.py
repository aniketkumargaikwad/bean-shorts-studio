"""Re-cuts the finished water-trough film to a new, natural voice (owner, 23 Dec 2026). The voice is never touched; the picture follows it.

    python tools/trough_retime.py <en|hi> <voice.mp3> <words.json> <out dir> [--plan]

Every shot starts on the same word as before. A shot that now has less time plays up to SPEED times faster, what is left is cut
off its end, so nothing jumps inside a shot. Writes voice.wav (with a short breath after each line), map.json (source frame of every
new frame) and trough_full_<lang>.json (the calendar for captions and sounds)."""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
FPS, SR, SPEED, BREATH = 30, 48000, 1.22, {"en": .22, "hi": .30}
LINE = {"en": [12, 16, 28, 40, 50, 67, 77], "hi": [14, 19, 37, 54, 63, 82, 93]}   # first word of lines 2..8
OPEN = {"en": dict(s2=7, s3=(11, .2), s3b=14, storm=16, head=18, s5=20, s6=25), "hi": dict(s2=7, s3=(13, .2), s3b=17, storm=19, head=21, s5=23, s6=30)}


def main(lang, mp3, words, out, plan):
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    old = json.loads((ROOT / f"studio/src/engine/trough_full_{lang}.json").read_text(encoding="utf-8"))
    raw = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", mp3, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
    W = json.loads(Path(words).read_text(encoding="utf-8")); O = old["words"]
    # a breath after each line, inserted in the middle of the pause that is already there
    starts = LINE[lang]; parts, prev, shift = [], 0, np.zeros(len(W))
    quiet = lambda a, b: a + int(np.argmin(np.convolve(np.abs(raw[int(a * SR):int(b * SR)]), np.ones(2400) / 2400, "same"))) / SR
    for n, i in enumerate(starts):
        cut = quiet(W[i]["s"] - .45, W[i]["s"] + .05); parts += [raw[int(prev * SR):int(cut * SR)], np.zeros(int(BREATH[lang] * SR), np.float32)]
        prev = cut; shift[i:] += BREATH[lang]
    parts.append(raw[int(prev * SR):]); voice = np.concatenate(parts)
    new = [dict(w=w["w"], s=round(w["s"] + d, 3), e=round(w["e"] + d, 3)) for w, d in zip(W, shift)]
    end_old, end_new = old["end"], new[-1]["e"] + 1.0
    ko = [0.0] + [w["s"] for w in O[1:]] + [O[-1]["e"], end_old + 1 / FPS]; kn = [0.0] + [w["s"] for w in new[1:]] + [new[-1]["e"], end_new]
    M = lambda t: float(np.interp(t, ko, kn))
    o = {k: (O[v]["s"] if isinstance(v, int) else O[v[0]]["e"] + v[1]) for k, v in OPEN[lang].items()}
    shots = [("hook", 0)] + [(k, round(t * FPS)) for k, t in o.items()] + [(k, round(t * FPS)) for k, t in old["start"].items()] + [("", old["frames"])]
    total = round(end_new * FPS); src = []; cuts = {}
    LATE = {"away": .4, "storm": .12, "s5": .3}   # the soaked faces and the laugh stay a moment longer: the next shot starts a little after its word
    begin, last = {}, -99
    for k, f in shots[:-1]:   # no shot shorter than 0.6 s: the next one waits
        last = begin[k] = 0 if f == 0 else max(last + 18, round((M(f / FPS) + LATE.get(k, 0)) * FPS))
    new_at = lambda k, f: begin[k]
    for (k, a), (k2, b) in zip(shots, shots[1:]):
        na, nb = new_at(k, a), (total if b == old["frames"] else new_at(k2, b))
        sp = (b - a) / max(1, nb - na); use = min(SPEED, sp) if sp > 1 else max(.85, sp)
        fr = [min(b - 1, a + int(j * use + .5)) for j in range(nb - na)]; src += fr; cuts[k] = na / FPS
        print(f"{lang} {k:9} {a / FPS:5.1f}-{b / FPS:5.1f} -> {na / FPS:5.1f}-{nb / FPS:5.1f}  needs x{sp:.2f}, plays x{use:.2f}, cut from its end {max(0, (b - 1 - fr[-1]) / FPS):.1f} s")
    if plan:
        return
    at = lambda t: next((n for n, f in enumerate(src) if f >= round(t * FPS)), total - 1) / FPS   # when a source moment is seen now
    d = dict(words=new, f0=round(cuts["station"] * FPS), frames=total, start={k: round(cuts[k], 4) for k in old["start"]}, **{k: round(at(old[k]), 3) for k in ("stop", "drop", "rise", "top", "splash")},
             end=round(end_new, 3), openingEnd=round(cuts["station"] - 1 / FPS, 3))
    hits = {"en": [1, 3, 4, 7, 8, 11], "hi": [1, 3, 4, 7, 11, 12, 13]}[lang]
    d["open"] = {"hits": [round(at(O[i]["s"]), 3) for i in hits], **{k: round(cuts[k], 4) for k in ("storm", "head", "s5", "s6")}, "end": d["openingEnd"]}
    (out / f"trough_nat_{lang}.json").write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "map.json").write_text(json.dumps(src))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"loudnorm=I=-16:TP=-2:LRA=11,apad=whole_dur={end_new:.3f}", "-ar", str(SR), str(out / "voice.wav")], input=voice.tobytes(), check=True)
    # the graded picture, frame by frame in the new order
    size = 1080 * 1920 * 3 // 2
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(ROOT / f"studio/public/3d/trough_full_{lang}.mp4"), "-f", "rawvideo", "-pix_fmt", "yuv420p", "-"], stdout=subprocess.PIPE, bufsize=size)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", "1080x1920", "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "12", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(out / "plate.mp4")], stdin=subprocess.PIPE)
    n, k = -1, 0; buf = None
    while k < total:
        while n < src[k]:
            buf = dec.stdout.read(size); n += 1
            assert len(buf) == size, f"film ends at frame {n}"
        enc.stdin.write(buf); k += 1
    enc.stdin.close(); dec.stdout.close(); dec.terminate(); assert enc.wait() == 0
    print("events", d["open"], {k: d[k] for k in ("stop", "drop", "rise", "top", "splash")}, "frames", total)


if __name__ == "__main__":
    main(*sys.argv[1:5], "--plan" in sys.argv)
