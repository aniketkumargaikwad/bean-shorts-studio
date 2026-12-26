"""The quality gate: no ToonMan video reaches the posting queue without passing it (runs in the cloud, toon_gate.yml).

    python toonman/gate.py <video.mp4> --story toonman/stories/<id>.json --lang hi --out report.json

1. Measured checks (exact, on every frame): file, loudness, voice re-heard word by word against the script, dead air,
   black patches, frozen frames, cuts, movement in the first 2 s, picture detail/contrast/light against the 1M+ references.
2. Looked-at checks: Claude looks at the first 2.4 s frame by frame and at the whole video, against toonman/QUALITY_BAR.md,
   and scores hook, story, picture, detail and subtitles. Each serious fault must name a second; those frames are then
   looked at again at full size, and only confirmed faults count.
Two independent reviews; their scores are averaged and their confirmed faults added up.
Pass = no measured FAIL, no confirmed serious fault, every category at 75 or more, average at 80 or more.
"""
import argparse, datetime as dt, json, os, re, subprocess, sys, tempfile, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT / "toonman"), str(ROOT / "tools")]
import video_qa as vq  # noqa: E402
CATS, MIN_CAT, MIN_AVG = ("hook", "story", "picture", "detail", "sound", "subtitles"), 75, 80


def ff(*a):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, a)], check=True)


def tiles(video, out, start, step, n, cols, w=360):
    """n frames from `start`, one every `step` s, each stamped with its second."""
    font = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
    ff("-ss", start, "-i", video, "-vf", f"fps={1 / step:.5f}:round=down,trim=end_frame={n},scale={w}:-2,drawtext=fontfile={font}:"
       f"text='%{{pts\\:hms\\:{start}}}':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.7,tile={cols}x{-(-n // cols)}",
       "-frames:v", 1, "-q:v", 3, out)


def until_reset(text):
    """Seconds until Claude's 5-hour limit ends ("resets 4:10pm (UTC)"), or None when the text says nothing like that."""
    m = re.search(r"limit.{0,20}resets (\d{1,2})(?::(\d\d))?\s*(am|pm) \(UTC\)", text)
    if not m:
        return None
    now = dt.datetime.now(dt.timezone.utc); h = int(m[1]) % 12 + (12 if m[3] == "pm" else 0)
    at = now.replace(hour=h, minute=int(m[2] or 0), second=0, microsecond=0)
    if at < now - dt.timedelta(minutes=30):
        at += dt.timedelta(days=1)
    return max(60, (at - now).total_seconds() + 120)


def claude(prompt, cwd, timeout=900):
    env = {k: v for k, v in os.environ.items() if not re.search(r"RCLONE|GITHUB_TOKEN|GH_TOKEN|AIAWAAZ|ELEVEN|YT_", k)}
    attempt, waits = 0, 0
    while attempt < 2:
        p = subprocess.run(["claude", "-p", "--model", os.environ.get("REVIEW_MODEL", "opus"), "--allowedTools", "Read", "--max-turns", "40"],
                           input=prompt, cwd=cwd, capture_output=True, text=True, encoding="utf-8", timeout=timeout, env=env)
        m = re.search(r"\{.*\}", p.stdout, re.S)
        if m:
            try:
                return json.loads(m.group(0))
            except ValueError:
                pass
        w = until_reset(p.stdout + p.stderr)   # jobs that only check a finished film wait for the limit to end (WAIT_MIN)
        if w and waits < 3 and w <= 60 * float(os.environ.get("WAIT_MIN", "0")):
            print(f"Claude's limit is reached: waiting {w / 60:.0f} min", flush=True); time.sleep(w); waits += 1; continue
        attempt += 1
        print(f"reviewer answer {attempt} not usable (exit {p.returncode}): {(p.stdout + p.stderr)[-300:]}", flush=True)
    raise RuntimeError("the reviewer gave no usable answer")


def check_voice(video, text, lang, sounds=None):
    """Every word of the script is really heard in the final mix. Whisper listens in 12 s windows (on a whole film it can
    silently stop half way, 23 Dec 2026) and letters are compared, because it spells Hindi loosely (भीछ for बीच)."""
    import numpy as np
    from faster_whisper import WhisperModel
    sys.path.insert(0, str(ROOT / "tools" / "voices"))
    from aiawaaz_tts import _letters, lcs_pairs
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                                     capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
    if lang == "hi":   # Whisper writes "war" in Hindi letters: compare with how it sounds, leave out words we don't know
        from english import heard as sounds_like
        text = " ".join(w for w in sounds_like(text, sounds).split() if not re.search(r"[A-Za-z]", w))
    want, best = _letters(text), 0.0
    for size in ("small", "medium"):
        m = WhisperModel(size, device="cpu", compute_type="int8"); heard = []
        for a in range(0, len(x), int(10.5 * 16000)):   # 1.5 s overlap, so no word is cut in two
            part = x[a:a + 12 * 16000]
            if len(part) > 8000:
                heard += [s.text for s in m.transcribe(part, language=lang, beam_size=5, condition_on_previous_text=False)[0]]
        got = _letters(" ".join(heard)); hit = {i for i, _ in lcs_pairs(want, got)}
        # the longest stretch of script that was not heard at all: a covered or missing sentence
        gap = run = 0
        for i in range(len(want)):
            run = 0 if i in hit else run + 1; gap = max(gap, run)
        ratio = len(hit) / max(1, len(want)); best = max(best, ratio)
        if ratio >= 0.85 and gap < 14:
            return "PASS", f"{ratio:.0%} of the script heard, in order"
    st = "FAIL" if best < 0.72 or gap >= 25 else "WARN"
    return st, f"{best:.0%} of the script heard, longest unheard stretch {gap} letters"


def measured(video, text, lang, sounds=None):
    dur = float(vq.probe(video)["format"]["duration"]); r = {}
    r["file"] = vq.check_spec(vq.probe(video), False)
    r["loudness"] = vq.check_loudness(video)
    r["dead air"] = vq.check_silence(video)
    r["voice"] = check_voice(video, text, lang, sounds)
    r["black screens"] = vq.check_black(video)
    r["frozen picture"] = vq.check_frozen(video)
    r["first 2 s move"] = vq.check_hook_motion(video, dur)
    st, note, _ = vq.check_cuts(video, dur, hook_moves=r["first 2 s move"][0] == "PASS"); r["cuts"] = (st, note)
    from qa_look import check_look
    st, note, _ = check_look(video); r["look vs references"] = (st, note)
    return dur, {k: {"status": s, "note": n} for k, (s, n) in r.items()}


def look(video, dur, story, lang, m, d):
    tiles(video, d / "hook.jpg", 0, 0.2, 12, 4)
    dur = min(dur, float(vq.probe(video)["format"]["duration"])); sheets, t = [], 0.0
    while t < dur - 0.3:
        a = max(0.0, min(t, dur - 2.4))   # the last sheet starts a little earlier: one that began 0.7 s before the end got no picture and stopped the run (25 Dec 2026)
        n = min(12, max(1, int((dur - a) / 0.75)))
        tiles(video, d / f"sheet{len(sheets) + 1}.jpg", round(a, 2), 0.75, n, 4); sheets.append(f"sheet{len(sheets) + 1}.jpg"); t += 9.0
    s = story[lang]
    script = "\n".join(l["text"] for l in s["lines"])
    r = claude(f"""You are the strict final reviewer of a cartoon Shorts channel. Decide if this video may be published.
Look at every image with Read: hook.jpg (first 2.4 seconds, one frame every 0.2 s), then {', '.join(sheets)} (the whole video, one frame every 0.75 s; the time is stamped on each frame).

THE QUALITY BAR:
{(ROOT / 'toonman' / 'QUALITY_BAR.md').read_text(encoding='utf-8')}

TITLE: {s['title']}
DESCRIPTION UNDER THE VIDEO (the owner wants invented people with easy names in every story; when the event is real, this text says who is invented): {s.get('description', '')[:700]}
LANGUAGE: {lang}. SPOKEN WORDS (for checking what the picture should show and the subtitle spelling; subtitles may be in Roman letters or show numbers as digits):
{script}

MEASURED ALREADY (you cannot hear the audio; use these for the sound score): {json.dumps(m, ensure_ascii=False)}

Score each category 0-100: 90+ outstanding, 80 good enough for a channel with millions of views, 70 has visible weaknesses, under 60 not publishable. Be honest: no politeness, no invented faults. Caption style may differ from the bar as long as it is readable, correct and steady; words appear one after another, so a frame can show half a phrase.
A "serious" fault is one that breaks a hard rule or that a normal viewer would notice and dislike. Give its exact second.
Answer with JSON only:
{{"hook":0,"story":0,"picture":0,"detail":0,"sound":0,"subtitles":0,"verdict":"one sentence","best":"one sentence","faults":[{{"t":0.0,"serious":true,"rule":"P3","what":"..."}}],"improve":["what would raise the weakest score"]}}""", d)
    serious = [f for f in r.get("faults", []) if f.get("serious")][:6]
    if serious:  # look again, at full size, at the moment named
        for i, f in enumerate(serious):
            t = min(max(0.0, float(f["t"])), dur - 0.2)
            for j, off in enumerate((-0.3, 0, 0.3)):
                ff("-ss", max(0, t + off), "-i", video, "-frames:v", 1, "-vf", "scale=720:-2", "-q:v", 3, d / f"f{i}_{j}.jpg")
        v = claude("A first reviewer saw small frames of a cartoon Short and reported the faults below. For each, Read its three larger frames "
                   "(f<number>_0.jpg just before, _1 at the moment, _2 just after) and decide if the fault is really there and a normal viewer would notice it. "
                   "Deliberate style (motion blur on a fast move, a hand partly out of frame, words appearing one by one) is not a fault.\n"
                   + "\n".join(f"{i}: at {f['t']} s: {f['what']}" for i, f in enumerate(serious))
                   + '\nAnswer with JSON only: {"confirmed":[numbers],"why":{"0":"..."}}', d)
        ok = {int(x) for x in v.get("confirmed", [])}
        for i, f in enumerate(serious):
            f["confirmed"], f["check"] = i in ok, (v.get("why") or {}).get(str(i))
    return r


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("--story", required=True); ap.add_argument("--lang", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--frames-note", help="output of the engine's every-frame check for black patches")
    a = ap.parse_args()
    story = json.loads(Path(a.story).read_text(encoding="utf-8"))
    text = " ".join(l["text"] for l in story[a.lang]["lines"])
    dur, m = measured(a.video, text, a.lang, story[a.lang].get("sounds"))
    if a.frames_note:
        note = Path(a.frames_note).read_text(encoding="utf-8").strip()
        m["every frame"] = {"status": "PASS" if note.endswith("none") else "FAIL", "note": note[:200]}
    for k, v in m.items():
        print(f"{v['status']:5} {k}: {v['note']}", flush=True)
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    # two reviewers who don't see each other's notes: one alone gave the same video 80 and 82, held and passed (23 Dec 2026)
    views = []
    for _ in range(2):
        with tempfile.TemporaryDirectory() as tmp:
            views.append(look(a.video, dur, story, a.lang, m, Path(tmp)))
    r = min(views, key=lambda v: sum(int(v.get(c, 0)) for c in CATS))   # the stricter one speaks
    for f in (f for v in views if v is not r for f in v.get("faults", [])):
        near = [g for g in r["faults"] if abs(float(g["t"]) - float(f["t"])) < 1 and g.get("confirmed")]
        if not (near and f.get("confirmed")):   # the same moment reported by both counts once
            r["faults"].append(f)
    r["faults"].sort(key=lambda f: float(f["t"]))
    scores = {c: round(sum(int(v.get(c, 0)) for v in views) / len(views)) for c in CATS}
    avg = round(sum(scores.values()) / len(CATS))
    why = [f"{k}: {v['note']}" for k, v in m.items() if v["status"] == "FAIL"]
    why += [f"{f['t']} s: {f['what']}" for f in r.get("faults", []) if f.get("confirmed")]
    why += [f"{c} scored {s}, needs {MIN_CAT}" for c, s in scores.items() if s < MIN_CAT]
    if avg < MIN_AVG:
        why.append(f"average {avg}, needs {MIN_AVG}")
    owner = bool(story[a.lang].get("owner_approved"))   # the owner watched it and said it can go live
    blocking = [w for w in why if w.startswith(("file:", "loudness:", "voice:", "black screens:"))] if owner else why
    out = {"score": avg, "pass": not blocking, "owner_approved": owner, "scores": scores, "why": why, "verdict": r.get("verdict"),
           "best": r.get("best"), "improve": r.get("improve", []), "faults": r.get("faults", []), "measured": m, "seconds": round(dur, 2)}
    Path(a.out).write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\n{'PASS' if out['pass'] else 'HELD'}  average {avg}  {scores}\n{r.get('verdict')}\n" + "\n".join("  - " + w for w in why))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
