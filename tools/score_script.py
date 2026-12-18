"""Script score for a Bean episode, from the owner's reviewed agent skills.

The checks are the stdlib scorers of Jakeschincariol/instagram-agent-skill (ig-reel hookscore + beats,
ig-caption, ig-human) and Jakeschincariol/youtube-agent-skill (yt-script hookscore, yt-package title),
vendored unchanged in tools/skillscore/ (MIT; source commits in tools/skillscore/README.md).

    python tools/score_script.py --draft studio/public/episodes/<id>   # writer's check, before the voice
    python tools/score_script.py studio/public/episodes/<id>           # final: real timings, writes score.json
    python tools/score_script.py --all                                 # every episode -> studio/growth/scripts.json

What it can and cannot tell: the hook scorers were measured on 74 real short-form hooks. They catch
weak, vague, slow or third-person openings well and barely separate a creator's hits from misses.
A low score is a reason to look again, never a promise of views. Hindi text can't be read by these
English heuristics, so a Hindi episode takes its hook and title scores from its English twin and gets
its own timing and caption checks.
"""

import argparse
import datetime as dt
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SK = ROOT / "tools" / "skillscore"
EPS = ROOT / "studio" / "public" / "episodes"
OUT = ROOT / "studio" / "growth" / "scripts.json"
HOOK_MAX_S, BEAT_MAX_S, LEN_RANGE = 3.0, 4.5, (30.0, 55.0)
WPM = {"en": 168, "hi": 180}          # measured on our own voices (Edge Andrew +22%, AI Awaaz Bunty)


def tool(rel, args, stdin=None):
    """Run one vendored scorer with --json; its exit code only says pass/fail, the JSON is the result."""
    env = os.environ | {"PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"}   # Windows consoles default to cp1252
    r = subprocess.run([sys.executable, "-I", "-X", "utf8", str(SK / rel), *args, "--json"], input=stdin, capture_output=True,
                       text=True, encoding="utf-8", timeout=60, env=env)
    try:
        return json.loads(r.stdout)
    except ValueError:
        raise RuntimeError(f"{rel}: {r.stderr.strip()[-300:]}")


def narration(script):
    """The lines as the captions show them (numbers as digits), which is what the scorers expect."""
    text = "\n".join(script.get("lines", []))
    for k, v in (script.get("caption_replace") or {}).items():
        text = re.sub(re.escape(k), v, text, flags=re.I)
    return text


def line_times(script, words):
    """(start, end) per line from the real word timings, matching lines to words by word count."""
    lines = script.get("lines", [])
    toks = [len(l.split()) for l in lines]
    total = sum(toks) or 1
    out, cum = [], 0
    for n in toks:
        i0 = round(cum / total * len(words))
        cum += n
        i1 = max(i0 + 1, round(cum / total * len(words)))
        out.append((words[min(i0, len(words) - 1)]["s"], words[min(i1, len(words)) - 1]["e"]))
    return out


def beats(script, words, lang):
    lines = script.get("lines", [])
    if words:
        times, source = line_times(script, words), "voice"
    else:   # draft: estimate from word count at our voice's measured pace
        t, times = 0.0, []
        for l in lines:
            d = len(l.split()) / WPM[lang] * 60
            times.append((t, t + d))
            t += d
        source = "estimate"
    durs = [e - s for s, e in times]
    total = times[-1][1] if times else 0
    long_ = [(i + 1, round(d, 1)) for i, d in enumerate(durs) if d > BEAT_MAX_S]
    hook_s = round(times[0][1], 1) if times else 0
    score = 100
    score -= 25 if hook_s > HOOK_MAX_S else 0
    score -= min(40, 8 * len(long_))
    lo, hi = LEN_RANGE
    score -= round((total - hi) * 2) if total > hi else (15 if total < lo else 0)
    n_words = sum(len(l.split()) for l in lines)
    return {"source": source, "hook_s": hook_s, "total_s": round(total, 1), "lines": len(lines),
            "longest_s": round(max(durs), 1) if durs else 0, "long_beats": long_,
            "wpm": round(n_words / total * 60) if total else None, "score": max(0, min(100, score))}


def caption_check(post):
    text = (post.get("caption") or "") + "\n\n" + " ".join(post.get("hashtags") or [])
    c = tool("ig-caption/caption.py", ["-"], text)
    fails = [x for x in c["checks"] if x["status"] == "FAIL"]
    warns = [x for x in c["checks"] if x["status"] == "WARN"]
    return {"verdict": c["verdict"], "score": max(0, 100 - 20 * len(fails) - 8 * len(warns)),
            "visible": c.get("visible"), "issues": [f'{x["check"]}: {x["detail"]}' for x in fails + warns]}


def english_checks(script):
    first = (script.get("lines") or [""])[0]
    for k, v in (script.get("caption_replace") or {}).items():
        first = re.sub(re.escape(k), v, first, flags=re.I)
    yt = tool("yt-script/hookscore.py", ["--hook", first])[0]
    ig = tool("ig-reel/hookscore.py", ["--hook", first])
    title = (script.get("post") or {}).get("hook_text") or script.get("title") or ""
    tt = tool("yt-package/title.py", ["--title", title])[0]
    hu = tool("ig-human/detect.py", ["-"], narration(script))
    weak_yt = min(yt["properties"], key=yt["properties"].get)
    return {
        "hook": {"line": first, "score": round((yt["verdict"] + ig["score"]) / 2),
                 "yt": {"verdict": yt["verdict"], "band": yt["band"], "formula": yt.get("formula"), "weakest": weak_yt,
                        "props": yt["properties"]},
                 "ig": {"score": round(ig["score"]), "verdict": ig["verdict"], "weakest": ig.get("weakest"),
                        "weakest_detail": (ig["checks"].get(ig.get("weakest")) or {}).get("detail")}},
        "title": {"text": title, "score": tt["score"], "chars": tt["chars"],
                  "issues": [f"{a}: {b}" for a, b in tt.get("issues", [])]},
        "human": {"score": round(hu["human_score"]), "verdict": hu["verdict"],
                  "weakest": min(hu["checks"], key=lambda k: hu["checks"][k]["score"]),
                  "detail": min(hu["checks"].values(), key=lambda c: c["score"])["detail"]},
    }


YT_ADVICE = {"ADDRESS": "say 'you' or 'your' in the first six words", "STAKES": "put something at stake "
             "(what you'd lose, break, never get back)", "SPECIFICITY": "add a concrete number or name",
             "CURIOSITY": "open a question the viewer can't close without watching", "BREVITY": "cut it under 10 words"}


def fixes(r):
    out = []
    h = r.get("hook") or {}
    if h and not h.get("inherited") and h["score"] < 60:
        out.append(f'Hook {h["score"]}: {YT_ADVICE.get(h["yt"]["weakest"], h["yt"]["weakest"])}'
                   + (f'; {h["ig"]["weakest_detail"]}' if h["ig"].get("weakest_detail") else ""))
    b = r["beats"]
    if b["hook_s"] > HOOK_MAX_S:
        out.append(f'Line 1 takes {b["hook_s"]} s: say the question in under {HOOK_MAX_S:g} s')
    for n, d in b["long_beats"][:2]:
        out.append(f"Line {n} runs {d} s with one picture: split it or change the visual mid-line")
    if b["total_s"] > LEN_RANGE[1]:
        out.append(f'{b["total_s"]} s long: cut to {LEN_RANGE[1]:g} s or less')
    t = r.get("title") or {}
    if t and not t.get("inherited"):
        out += [f"Title: {i}" for i in t["issues"][:1]]
    out += [f"Caption: {i}" for i in r["caption"]["issues"] if i.startswith(("HASHTAGS", "FIRST LINE"))][:1]
    hu = r.get("human")
    if hu and hu["score"] < 50:
        out.append(f'Reads machine-written ({hu["score"]}): {hu["detail"]}')
    return out


def score(d, draft=False):
    d = Path(d)
    script = json.loads((d / "script.json").read_text(encoding="utf-8"))
    if not isinstance(script.get("post"), dict):
        script["post"] = {"caption": script.get("post") if isinstance(script.get("post"), str) else ""}
    lang = script.get("lang") or ("hi" if d.name.endswith("_hi") else "en")
    words = []
    if not draft and (d / "words.json").exists():
        words = [w for w in json.loads((d / "words.json").read_text(encoding="utf-8")) if "s" in w and "e" in w]
    r = {"id": d.name, "lang": lang, "title": (script.get("post") or {}).get("hook_text") or script.get("title"),
         "format": script.get("format"), "at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
         "draft": draft, "src": src_hash(d), "beats": beats(script, words, lang), "caption": caption_check(script.get("post") or {})}
    if lang == "en":
        r |= english_checks(script)
        r["overall"] = round(0.30 * r["hook"]["score"] + 0.15 * r["title"]["score"] + 0.25 * r["beats"]["score"]
                             + 0.10 * r["caption"]["score"] + 0.20 * r["human"]["score"])
    else:
        twin = d.parent / d.name[:-3] / "score.json"
        en = json.loads(twin.read_text(encoding="utf-8")) if twin.exists() else None
        if en:
            r["hook"] = en["hook"] | {"inherited": True}
            r["title"] = en["title"] | {"inherited": True, "text": r["title"]}
            r["overall"] = round(0.30 * en["hook"]["score"] + 0.15 * en["title"]["score"] + 0.35 * r["beats"]["score"]
                                 + 0.20 * r["caption"]["score"])
        else:
            r["overall"] = round(0.6 * r["beats"]["score"] + 0.4 * r["caption"]["score"])
    r["grade"] = "A" if r["overall"] >= 75 else "B" if r["overall"] >= 60 else "C"
    r["fixes"] = fixes(r)
    return r


def src_hash(d):
    """What the score was computed from, so an unchanged episode is never re-scored."""
    h = hashlib.sha1()
    for f in ("script.json", "words.json"):
        if (d / f).exists():
            h.update((d / f).read_bytes().replace(b"\r\n", b"\n"))   # same hash on Windows and in the cloud
    return h.hexdigest()[:12]


def panel(r):
    out = [f'{r["id"]}  overall {r["overall"]} ({r["grade"]}){"  [draft, timings estimated]" if r["draft"] else ""}']
    if r.get("hook"):
        h = r["hook"]
        out.append(f'  hook    {h["score"]:>3}  yt {h["yt"]["verdict"]} {h["yt"]["band"]} (weakest {h["yt"]["weakest"]}), '
                   f'ig {h["ig"]["score"]} {h["ig"]["verdict"]}{"  (from English)" if h.get("inherited") else ""}')
        out.append(f'  title   {r["title"]["score"]:>3}  {"; ".join(r["title"]["issues"]) or "ok"}')
    b = r["beats"]
    out.append(f'  beats   {b["score"]:>3}  line 1 {b["hook_s"]} s, total {b["total_s"]} s, longest line {b["longest_s"]} s, '
               f'{len(b["long_beats"])} over {BEAT_MAX_S:g} s')
    out.append(f'  caption {r["caption"]["score"]:>3}  {r["caption"]["verdict"]}')
    if r.get("human"):
        out.append(f'  human   {r["human"]["score"]:>3}  {r["human"]["verdict"]} ({r["human"]["detail"]})')
    out += [f"  FIX: {f}" for f in r["fixes"]] or ["  nothing to fix"]
    return "\n".join(out)


def collect():
    """Every episode (English first, so Hindi can inherit) -> studio/growth/scripts.json."""
    try:
        topics = {t["id"]: t for t in json.loads((ROOT / "studio" / "topics.json").read_text(encoding="utf-8"))["topics"]}
    except (OSError, ValueError, KeyError):
        topics = {}
    rows = []
    dirs = sorted((p for p in EPS.iterdir() if (p / "script.json").exists()), key=lambda p: (p.name.endswith("_hi"), p.name))
    for d in dirs:
        try:
            old = json.loads((d / "score.json").read_text(encoding="utf-8")) if (d / "score.json").exists() else {}
            r = old if old.get("src") == src_hash(d) else score(d, draft=not (d / "words.json").exists())
        except Exception as exc:  # noqa: BLE001
            print(f"skip {d.name}: {exc}")
            continue
        (d / "score.json").write_text(json.dumps(r, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
        base = d.name[:-3] if d.name.endswith("_hi") else d.name
        r["episode"], r["series"] = base, (topics.get(base) or {}).get("series")
        rows.append(r)
    OUT.write_text(json.dumps({"updated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                               "about": __doc__.split("\n\n")[1].strip(), "episodes": rows},
                              ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    return rows


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("dir", nargs="?")
    ap.add_argument("--draft", action="store_true", help="before the voice exists: timings estimated")
    ap.add_argument("--all", action="store_true")
    a = ap.parse_args()
    if a.all:
        rows = collect()
        print(f"{len(rows)} episodes scored -> {OUT.relative_to(ROOT)}")
        return
    if not a.dir:
        ap.error("give an episode folder or --all")
    r = score(a.dir, a.draft)
    if not a.draft:
        (Path(a.dir) / "score.json").write_text(json.dumps(r, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    print(panel(r))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
