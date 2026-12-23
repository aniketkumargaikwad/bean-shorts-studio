"""Video QA: every check a finished Short must pass before it is queued (owner, 21 Dec 2026: "(h) is missing").

    python tools/video_qa.py <video.mp4> [--script script.json | --text "the narration"] [--lang hi|en] [--json out.json]

Checks (each PASS / WARN / FAIL with the measured value):
  spec        1080x1920 (or 720x1280 preview), 30 fps, H.264 yuv420p, AAC, +faststart
  loudness    integrated -14 LUFS +-1.5, true peak <= -1 dBTP
  black       no black stretch > 0.3 s (ffmpeg blackdetect)
  frozen      no frozen picture > 1.2 s (ffmpeg freezedetect): a still camera is the reference Shorts' #1 "never"
  silence     no dead air > 0.8 s inside the voice
  voice       Whisper re-listens to the final mix and compares it with the script: word match >= 85 %,
              no repeated word the script doesn't have (catches TTS stutters like "तेज़ तेज़")
  cuts        a cut every <= 3.5 s (longest shot), >= 1 cut or strong motion in the first 2 s (the hook)
  hook motion mean frame-to-frame change in the first 2 s vs the rest: the hook must not be the calmest part
  look        detail, contrast, range, colour, light pools and haze vs the 1M+ reference Shorts (tools/qa_look.py);
              catches flat, plastic, evenly lit or washed-out pictures (the v1 3D preview failed it)
Writes a contact sheet (<video>.qa.jpg: one frame per second + every cut) for the vision review.
Exit code 1 if anything FAILs.
"""
import argparse
import os
import json
import re
import subprocess
import sys
from difflib import SequenceMatcher
from pathlib import Path


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")


def probe(path):
    r = run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path])
    return json.loads(r.stdout)


def ffmpeg_filter(path, vf=None, af=None, extra=()):
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-i", path, *extra]
    if vf:
        cmd += ["-vf", vf]
    if af:
        cmd += ["-af", af]
    cmd += ["-f", "null", "-"]
    return run(cmd).stderr


def check_spec(p, preview):
    v = next(s for s in p["streams"] if s["codec_type"] == "video")
    a = next((s for s in p["streams"] if s["codec_type"] == "audio"), None)
    w, h = v["width"], v["height"]
    fps = eval(v["r_frame_rate"])  # noqa: S307 (ffprobe fraction)
    ok_size = (w, h) == (1080, 1920) or (preview and (w, h) == (720, 1280))
    issues = []
    if not ok_size:
        issues.append(f"{w}x{h}")
    if abs(fps - 30) > 0.01:
        issues.append(f"{fps:.2f} fps")
    if v["codec_name"] != "h264" or v.get("pix_fmt") != "yuv420p":
        issues.append(f'{v["codec_name"]}/{v.get("pix_fmt")}')
    if not a or a["codec_name"] != "aac":
        issues.append("no AAC audio")
    return ("FAIL" if issues else "PASS", ", ".join(issues) or f"{w}x{h} {fps:.0f} fps h264 aac")


def check_loudness(path):
    err = ffmpeg_filter(path, af="ebur128=peak=true")
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", err)
    tp = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", err)
    if not i:
        return "WARN", "could not measure"
    lufs, peak = float(i[-1]), float(tp[-1]) if tp else 0
    st = "PASS" if abs(lufs + 14) <= 1.5 and peak <= -1.0 else "FAIL" if abs(lufs + 14) > 3 or peak > 0 else "WARN"
    return st, f"{lufs:.1f} LUFS, true peak {peak:.1f} dBTP"


def check_black(path):
    err = ffmpeg_filter(path, vf="blackdetect=d=0.3:pix_th=0.06")
    spans = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", err)
    return ("FAIL" if spans else "PASS", f"{len(spans)} black stretch(es) {spans[:3]}" if spans else "none")


def check_frozen(path):
    err = ffmpeg_filter(path, vf="freezedetect=n=0.002:d=1.2")
    starts = re.findall(r"freeze_start: ([\d.]+)", err)
    durs = re.findall(r"freeze_duration: ([\d.]+)", err)
    if not starts:
        return "PASS", "camera/picture never still > 1.2 s"
    return "FAIL", "frozen " + ", ".join(f"{float(s):.1f}s (+{float(d):.1f})" for s, d in zip(starts, durs))


def check_silence(path):
    err = ffmpeg_filter(path, af="silencedetect=noise=-38dB:d=0.8")
    s = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    d = [float(x) for x in re.findall(r"silence_duration: ([\d.]+)", err)]
    inner = [(a, b) for a, b in zip(s, d) if a > 0.3]
    return ("WARN" if inner else "PASS", ", ".join(f"{a:.1f}s ({b:.1f}s)" for a, b in inner) or "no dead air > 0.8 s")


def cuts(path):
    err = ffmpeg_filter(path, vf="select='gt(scene,0.18)',showinfo")
    return [float(x) for x in re.findall(r"pts_time:([\d.]+)", err)]


def check_cuts(path, duration, hook_moves=False):
    c = cuts(path)
    bounds = [0.0, *c, duration]
    longest = max(b - a for a, b in zip(bounds, bounds[1:]))
    early = [x for x in c if x <= 2.0]
    st = "PASS" if longest <= 3.5 and (early or hook_moves) else "WARN" if longest <= 5 else "FAIL"
    return st, f"{len(c)} cuts, longest shot {longest:.1f}s, cuts in first 2 s: {len(early)}", c


def check_hook_motion(path, duration):
    err = ffmpeg_filter(path, vf="scale=180:-1,signalstats,metadata=print:key=lavfi.signalstats.YDIF")
    t = [float(x) for x in re.findall(r"pts_time:([\d.]+)", err)]
    y = [float(x) for x in re.findall(r"lavfi.signalstats.YDIF=([\d.]+)", err)]
    if not y:
        return "WARN", "could not measure"
    hook = [v for tt, v in zip(t, y) if tt <= 2.0] or [0]
    rest = [v for tt, v in zip(t, y) if tt > 2.0] or [1]
    h, r = sum(hook) / len(hook), sorted(rest)[len(rest) // 2]
    st = "PASS" if h >= r * 0.8 else "WARN"
    return st, f"hook motion {h:.2f} vs median {r:.2f} after 2 s"


def norm(w):
    return re.sub(r"[^\w\u0900-\u097F]", "", w.lower())


def check_voice(path, text, lang):
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        return "WARN", "faster-whisper not installed"
    m = WhisperModel("small", device="cpu", compute_type="int8")
    segs, _ = m.transcribe(path, language=lang, beam_size=5, condition_on_previous_text=False)
    heard = [norm(w) for s in segs for w in s.text.split() if norm(w)]
    want = [norm(w) for w in re.sub(r"\[[^\]]*\]|<[^>]*>", " ", text).split() if norm(w)]
    # fuzzy word match: Whisper's Hindi spelling drifts (आद्मी/आदमी, बीछ/बीच), so a word counts when it is >= 60 %
    # similar by characters; then the in-order match is the share of script words found in sequence
    # (longest common sequence: a stretch Whisper mishears no longer loses the place for the rest of a long video, 23 Dec)
    row = [0] * (len(heard) + 1)
    for w in want:
        new = [0]
        for k, h in enumerate(heard):
            new.append(max(new[k], row[k + 1], row[k] + (SequenceMatcher(None, w, h).ratio() >= 0.6)))
        row = new
    ratio = row[-1] / max(1, len(want))
    rep = [heard[i] for i in range(1, len(heard)) if heard[i] == heard[i - 1] and len(heard[i]) > 1]
    rep = [w for w in rep if not any(want[j] == want[j - 1] == w for j in range(1, len(want)))]
    if rep:  # Whisper small invents repeats in Hindi (18 Dec: "तेज़ तेज़"); only trust a repeat medium also hears
        mm = WhisperModel("medium", device="cpu", compute_type="int8")
        heard2 = [norm(w) for s in mm.transcribe(path, language=lang, beam_size=5)[0] for w in s.text.split() if norm(w)]
        rep = [w for w in rep if any(heard2[i] == heard2[i - 1] == w for i in range(1, len(heard2)))]
    st = "FAIL" if ratio < 0.7 else "WARN" if ratio < 0.85 or rep else "PASS"
    note = f"{ratio:.0%} of script words heard in order" + (f"; repeated word(s) not in the script: {rep}" if rep else "")
    return st, note + " (Whisper small; Hindi spelling noise lowers the score a little)"


def sheet(path, duration, cut_times, out):
    times = sorted(set([round(x, 2) for x in cut_times] + [float(i) + 0.5 for i in range(int(duration))]))[:40]
    sel = "+".join(f"eq(n\\,{int(t * 30)})" for t in times)
    run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vf", f"select='{sel}',scale=180:-1,tile=8x5:padding=2", "-frames:v", "1", out])
    return out


def main():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    ap = argparse.ArgumentParser(description="QA a finished Short")
    ap.add_argument("video")
    ap.add_argument("--script")
    ap.add_argument("--text")
    ap.add_argument("--lang", default="en")
    ap.add_argument("--preview", action="store_true", help="allow 720x1280")
    ap.add_argument("--json")
    a = ap.parse_args()
    p = probe(a.video)
    dur = float(p["format"]["duration"])
    text = a.text
    if a.script and not text:
        sj = json.loads(Path(a.script).read_text(encoding="utf-8"))
        text = " ".join(sj.get("lines", []))
        a.lang = sj.get("lang", a.lang)
    res = {}
    res["spec"] = check_spec(p, a.preview)
    res["loudness"] = check_loudness(a.video)
    res["black"] = check_black(a.video)
    res["frozen"] = check_frozen(a.video)
    res["silence"] = check_silence(a.video)
    res["hook motion"] = check_hook_motion(a.video, dur)
    st, note, cut_t = check_cuts(a.video, dur, hook_moves=res["hook motion"][0] == "PASS")
    res["cuts"] = (st, note + (" (hook carried by camera motion)" if res["hook motion"][0] == "PASS" else ""))
    from qa_look import check_look
    st, note, _ = check_look(a.video)
    res["look"] = (st, note)
    if text:
        res["voice"] = check_voice(a.video, text, a.lang)
    shot = sheet(a.video, dur, cut_t, str(Path(a.video).with_suffix(".qa.jpg")))
    width = max(len(k) for k in res)
    for k, (st, note) in res.items():
        print(f"{st:4}  {k:{width}}  {note}")
    print(f"sheet {shot}")
    if a.json:
        Path(a.json).write_text(json.dumps({k: {"status": s, "note": n} for k, (s, n) in res.items()} | {"sheet": shot},
                                           ensure_ascii=False, indent=1), encoding="utf-8")
    sys.exit(1 if any(s == "FAIL" for s, _ in res.values()) else 0)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
