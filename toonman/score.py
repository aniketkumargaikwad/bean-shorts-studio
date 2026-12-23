"""Scores a ToonMan story before any voice or picture is made (owner, 23 Dec 2026: "I want to see its scores").

    python toonman/score.py toonman/stories/<id>.json     panel; exit 1 when a language is under the bar
    python toonman/score.py --all                         rescore every story and rebuild toonman/dashboard.json

Uses the owner's installed skills' own scorers, unchanged (tools/skillscore): ig-reel hookscore, yt-script hookscore
(the one yt-shorts uses too), yt-package title, ig-human detect. They read English, so a Hindi hook and title are scored
on their exact English meaning ("gloss"); timing, opening and spoken-Hindi checks run on the Hindi itself.
The skills' authors measured that these scores catch weak openings well and hardly predict hits: a gate, not a promise.
"""
import argparse, datetime as dt, json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SK, STORIES, DASH = ROOT / "tools" / "skillscore", ROOT / "toonman" / "stories", ROOT / "toonman" / "dashboard.json"
sys.path[:0] = [str(ROOT / "toonman"), str(ROOT / "tools")]
WPS = {"en": 2.75, "hi": 2.75}                    # words a second of Brian V2 / Bunty V2 with natural pauses
BAR = {"hook": 65, "opening": 80, "overall": 75}  # a story under any of these is rewritten, not voiced
WEIGHT = {"hook": .35, "opening": .20, "pacing": .20, "title": .15, "human": .10}
MOTION = re.compile(r"\b(snaps?|breaks?|falls?|drops?|swings?|runs?|jumps?|slams?|rolls?|spins?|flies|flying|splash\w*|sparks?|pulls?|"
                    r"tears?|crash\w*|leans?|grabs?|throws?|shakes?|bursts?|races?|rush\w*|tilts?|laugh\w*|scream\w*|points?|whips?|drips?|fires?|cuts?)\b", re.I)
DULL = re.compile(r"^\s*(in \d{4}|did you know|hello|hi |welcome|today|once upon|this is (a|the)|क्या आप जानते|नमस्ते|आज हम|\d{4} (में|की))", re.I)


def tool(rel, *args, stdin=None):
    r = subprocess.run([sys.executable, "-I", "-X", "utf8", str(SK / rel), *args, "--json"], input=stdin,
                       capture_output=True, text=True, encoding="utf-8", timeout=60)
    try:
        return json.loads(r.stdout)
    except ValueError:
        raise RuntimeError(f"{rel}: {r.stderr[-300:]}") from None


def hook_score(text):
    y, i = tool("yt-script/hookscore.py", "--hook", text)[0], tool("ig-reel/hookscore.py", "--hook", text)
    return {"score": round((y["verdict"] + i["score"]) / 2), "yt": y["verdict"], "ig": round(i["score"]),
            "weakest": min(y["properties"], key=y["properties"].get).lower()}


def secs(text, lang):
    return len(text.split()) / WPS[lang]


def opening(h, lang):
    """The first two seconds as a list of yes/no checks, 20 points each."""
    first = re.split(r"(?<=[.!?।…])\s+", h["text"].strip())[0]
    screen, pic = h.get("screen", ""), h.get("picture", "")
    c = {"first sentence spoken in 2.8 s or less": secs(first, lang) <= 2.8,
         "no slow opener (year, definition, greeting)": not DULL.search(h["text"]),
         "picture starts in the middle of an action": bool(MOTION.search(pic)),
         "on-screen words: 1 to 5, not the spoken line": 1 <= len(screen.split()) <= 5 and screen.strip().lower() != h["text"].strip().lower(),
         "a sound hits at 0.0 s": bool(h.get("sound"))}
    return {"score": 20 * sum(c.values()), "checks": c}


def pacing(lines, lang):
    d = [secs(l["text"], lang) + .35 for l in lines]   # .35 s: the voice's own breath between lines
    total, issues, gap, t = sum(d), [], 0, 0
    for l, x in zip(lines, d):
        t += x
        if x > 5.5:
            issues.append(f"'{l['shot']}' runs {x:.1f} s: split it")
        gap = 0 if "?" in l["text"] else gap + x
        if gap > 14:
            issues.append(f"no question to the viewer for {gap:.0f} s (at {t:.0f} s)")
            gap = 0
    if any(re.search(r"\[[a-z ]+\]|<|!", l["text"]) or l.get("tag") or l.get("pause") for l in lines):
        issues.append("voice text must be plain: no [tags], no <break>, no exclamation marks")
    if not 30 <= total <= 60:
        issues.append(f"{total:.0f} s long, aim 32 to 55")
    return {"score": max(0, 100 - 12 * len(issues)), "seconds": round(total, 1), "issues": issues}


def human(s, lang):
    text = "\n".join(l["text"] for l in s["lines"])
    if lang == "en":
        r = tool("ig-human/detect.py", "-", stdin=text)
        return {"score": round(r["human_score"]), "note": r["verdict"]}
    from hinglish import SWAP
    from english import problems, unknown
    done = s.get("owner_approved")   # a finished video the owner accepted is not refused afterwards
    wrong, new = ([], []) if done else (problems(text), unknown(text, s.get("sounds")))
    if wrong or new:   # the owner's rule, so not a matter of points: the script is refused
        return {"score": 0, "refused": True, "note": "; ".join(filter(None, [
            "write in English letters: " + ", ".join(f"{a} -> {b}" for a, b in dict(wrong).items()) if wrong else "",
            "add to hi.sounds how these sound in Hindi letters: " + ", ".join(new) if new else ""]))}
    bad = [w for w in SWAP if re.search(rf"(?<!\S){re.escape(w)}(?=[\s।,!?…]|$)", text)]
    return {"score": max(0, 100 - 15 * len(bad)), "note": "textbook words: " + ", ".join(bad) if bad else "everyday Hindi"}


def score_lang(s, lang):
    hooks = [dict(h, **hook_score(h["text"] if lang == "en" else h["gloss"])) for h in s["hooks"]]
    h = hooks[s.get("pick", 0)]
    t = tool("yt-package/title.py", "--title", s["title"] if lang == "en" else s["title_gloss"])[0]
    parts = {"hook": {"score": h["score"]}, "opening": opening(h, lang), "pacing": pacing(s["lines"], lang),
             "title": {"score": t["score"], "issues": [f"{a}: {b}" for a, b in t.get("issues", [])]}, "human": human(s, lang)}
    overall = round(sum(WEIGHT[k] * v["score"] for k, v in parts.items()))
    got = {"hook": h["score"], "opening": parts["opening"]["score"], "overall": overall}
    under = [f"{k} {got[k]} (needs {v})" for k, v in BAR.items() if got[k] < v]
    if parts["human"].get("refused"):
        under.append(parts["human"]["note"])
    return {"overall": overall, "pass": not under, "under": under, "hook": h["text"], "parts": parts,
            "hooks": sorted(({"text": x["text"], "gloss": x.get("gloss"), "score": x["score"], "yt": x["yt"], "ig": x["ig"],
                              "weakest": x["weakest"], "picked": x is h} for x in hooks), key=lambda x: -x["score"])}


def score(story):
    return {l: score_lang(story[l], l) for l in ("en", "hi") if story.get(l)}


def panel(story, r):
    out = []
    for l, x in r.items():
        out.append(f"{story['id']} [{l}] {x['overall']} {'PASS' if x['pass'] else 'REWRITE: ' + ', '.join(x['under'])}")
        for k, v in x["parts"].items():
            bad = v.get("issues") or [c for c, ok in v.get("checks", {}).items() if not ok] or ([v["note"]] if v.get("note") and v["score"] < 70 else [])
            out.append(f"   {k:8}{v['score']:>4}  {'; '.join(bad)}")
        out += [f"   {'>' if h['picked'] else ' '} {h['score']:>3} (yt {h['yt']}, ig {h['ig']})  {h['text']}" for h in x["hooks"]]
    return "\n".join(out)


def rebuild():
    rows = []
    for p in sorted(STORIES.glob("*.json")):
        s = json.loads(p.read_text(encoding="utf-8"))
        s["scores"] = score(s)
        p.write_text(json.dumps(s, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
        rows.append({k: s.get(k) for k in ("id", "status", "topic", "why", "series", "sources", "scores", "qa", "note", "updated", "order")}
                    | {l: {k: s[l].get(k) for k in ("title", "lines")} for l in ("en", "hi") if s.get(l)})
    rows.sort(key=lambda r: r.get("order") or 999)
    DASH.write_text(json.dumps({"updated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "bar": BAR,
                                "stories": rows}, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    return rows


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(); ap.add_argument("story", nargs="?"); ap.add_argument("--all", action="store_true")
    a = ap.parse_args()
    if a.all:
        for r in rebuild():
            print(r["id"], r["status"], {l: x["overall"] for l, x in r["scores"].items()})
        sys.exit()
    st = json.loads(Path(a.story).read_text(encoding="utf-8")); res = score(st); print(panel(st, res))
    sys.exit(0 if all(x["pass"] for x in res.values()) else 1)
