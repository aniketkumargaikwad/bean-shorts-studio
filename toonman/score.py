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
import shelf  # noqa: E402
WPS = {"en": 3.3, "hi": 3.6}                      # words a second inside a line, measured on the natural voices of 23 Dec 2026
BAR = {"hook": 65, "opening": 80, "overall": 75}  # a story under any of these is rewritten, not voiced
# 24 Dec 2026: the two hook scorers read keywords and give 57 to the opening of a 4.6M-view Short ("He scratches four lines into
# his freshly poured driveway. You just paid for that!"). A story with the full winning shape (shape = 100) therefore needs less than 65.
# 25 Dec 2026: they reward "you" and a speaker in quotes, which the owner's storyteller rule forbids. Nine told openings with names scored 25 to 42
# (weak ones without danger or number 25, good ones 32 to 42), so 30 is the line for them.
HOOK_WITH_SHAPE = 30
WEIGHT = {"hook": .20, "opening": .20, "shape": .25, "pacing": .15, "title": .10, "human": .10, "narrator": 0, "comment": 0, "series": 0}   # the last three: pass or refuse
# Owner, 2 Jan 2027, for stories from number 18 on (the films already in production keep the old rules): the same two people in every film of a
# channel, English about 60 s, no Hindi explaining in the first 13 s, and every second film ends by asking the viewer to pick a side.
SERIES_FROM, PAIR = 18, {"en": ["Jake", "Blake"], "hi": ["रमेश", "सुरेश"]}
SECONDS, REASON_FROM = {"en": (50, 68), "hi": (30, 48)}, 13
in_series = lambda story: (story.get("order") or 999) >= SERIES_FROM
MOTION = re.compile(r"\b(snaps?|breaks?|falls?|drops?|swings?|runs?|jumps?|slams?|rolls?|spins?|flies|flying|splash\w*|sparks?|pulls?|"
                    r"tears?|crash\w*|leans?|grabs?|throws?|shakes?|bursts?|races?|rush\w*|tilts?|laugh\w*|scream\w*|points?|whips?|drips?|fires?|cuts?)\b", re.I)
DULL = re.compile(r"^\s*(in \d{4}|did you know|hello|hi |welcome|today|once upon|this is (a|the)|क्या आप जानते|नमस्ते|आज हम|\d{4} (में|की))", re.I)


def langs(story):
    """Since 25 Dec 2026 each channel has its own stories (owner): a new story has one language block, "en" or "hi"."""
    return [l for l in ("en", "hi") if story.get(l)]


QUOTE = re.compile(r"[\"“”„«»‹›]|(?<!\w)['‘][^'’]{2,}['’](?!\w)")
SELF = {"en": re.compile(r"\b(I|I'm|I'll|I've|me|my|mine|we|we're|we'll|us|our)\b"),
        "hi": re.compile(r"(?<!\S)(मैं|मैंने|मेरा|मेरी|मेरे|मुझे|मुझको|हम|हमने|हमें|हमारा|हमारी|हमारे)(?=[\s।,?.…]|$)")}
NOBODY = {"en": re.compile(r"^\W*(he|she|they|this|that|these|someone|a|an|the)\b", re.I),
          "hi": re.compile(r"^\W*(इसने|उसने|ये|यह|वो|वह|इस|उस|किसी|एक)(?=\s)")}


def narrator(s, lang):
    """Owner, 25 Dec 2026: one storyteller tells the whole film in the third person, about people with easy rhyming names.
    A character's own words ("Are you mad?") sound like a second speaker, because one voice reads everything."""
    cast, lines, out = s.get("cast") or [], s["lines"], []
    for l in [{"shot": "the picked hook", "text": s["hooks"][s.get("pick", 0)]["text"]}, *lines]:
        if QUOTE.search(l["text"]):
            out.append(f"'{l['shot']}': a character speaks in quotes, let the storyteller say it")
        if SELF[lang].search(l["text"]):
            out.append(f"'{l['shot']}': '{SELF[lang].search(l['text']).group(1)}' sounds like a character speaking")
    if len(cast) != 2:
        return {"score": 0, "issues": out + ['"cast" must name the two people of the story, spelled as in the lines']}
    said = lambda n, t: re.search(rf"(?<!\w){re.escape(n)}(?![\w\u0900-\u097f])", t)
    if NOBODY[lang].search(lines[0]["text"]) or not said(cast[0], re.split(r"(?<=[.!?।])\s", lines[0]["text"])[0]):
        out.append(f"line 1 must name {cast[0]} in its first sentence, not 'he', 'this man' or इसने")
    if not said(cast[1], " ".join(l["text"] for l in lines[:2])):
        out.append(f"{cast[1]} must be named in the first two lines")
    you = [l["shot"] for l in lines if "?" in l["text"]]
    if len(you) > 2:
        out.append(f"{len(you)} lines ask a question ({', '.join(you)}): at most 2, the rest is told")
    return {"score": 0 if out else 100, "issues": out}


def channel_comment(s, lang):
    """The channel's own first comment, written for this video (owner, 26 Dec 2026): one easy question about it, then a reason to subscribe."""
    t, out = (s.get("comment") or "").strip(), []
    if not t:
        return {"score": 0, "issues": ['"comment" is missing: the channel\'s first comment for this video']}
    if not 60 <= len(t) <= 260:
        out.append(f"comment has {len(t)} characters, needs 60 to 260")
    if t.count("?") != 1:
        out.append("comment needs exactly one question")
    if "subscribe" not in t.lower():
        out.append("comment gives no reason to subscribe")
    if re.search(r"https?:|www\.|#|!!", t):
        out.append("comment has a link, a hashtag or !!")
    if lang == "hi":
        from english import problems
        out += [f"comment: write {b} in English letters, not {a}" for a, b in dict(problems(t)).items()]
    return {"score": 0 if out else 100, "issues": out}


def side_due(story, lang):
    """Every second film of a channel ends with the pick-a-side question, so the likes of both kinds can be compared. First in line: Hindi with, English without."""
    old = [x for x in shelf.stories(STORIES) if x["id"] != story.get("id") and x.get(lang) and SERIES_FROM <= (x.get("order") or 0) < (story.get("order") or 999) and x.get("status") != "failed"]
    return not max(old, key=lambda x: x["order"])[lang].get("side") if old else lang == "hi"


def series(story, lang):
    s, out, t, at = story[lang], [], 0.0, {}
    for l in s["lines"]:
        at[l["shot"]] = t; t += secs(l["text"], lang) + .35
    lo, hi = SECONDS[lang]; pair = PAIR[lang]; side = bool(s.get("side"))
    if sorted(s.get("cast") or []) != sorted(pair):
        out.append(f"the two people are always {pair[0]} and {pair[1]} (either one may do the odd act)")
    if not lo <= t <= hi:
        out.append(f"{t:.0f} s long, this channel needs {lo} to {hi}")
    if lang == "hi" and at.get((s.get("shape") or {}).get("reason"), 99) < REASON_FROM:
        out.append(f"the reason starts before {REASON_FROM} s: only the trouble may grow there")
    asks = [l for l in s["lines"][-2:] if "?" in l["text"] and all(n in l["text"] for n in pair)]
    if story.get("status") == "scripted" and side != side_due(story, lang):
        out.append(f'"side" must be {str(side_due(story, lang)).lower()} this time: every second film ends with the pick-a-side question')
    if side and not asks:
        out.append(f"one of the last two lines must ask who was right, {pair[0]} or {pair[1]}")
    if not side and any("?" in l["text"] for l in s["lines"][-2:]):
        out.append("this film has no question in its last two lines (\"side\" is false)")
    return {"score": 0 if out else 100, "issues": out}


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


def pacing(lines, lang, span=(28, 48)):
    d = [secs(l["text"], lang) + .35 for l in lines]   # .35 s: the voice's own breath between lines
    total, issues = sum(d), []
    for l, x in zip(lines, d):
        if x > 5.5:
            issues.append(f"'{l['shot']}' runs {x:.1f} s: split it")
    if not any("?" in l["text"] for l in lines):
        issues.append("no line asks the viewer something")
    if any(re.search(r"\[[a-z ]+\]|<|!", l["text"]) or l.get("tag") or l.get("pause") for l in lines):
        issues.append("voice text must be plain: no [tags], no <break>, no exclamation marks")
    if not span[0] <= total <= span[1]:
        issues.append(f"{total:.0f} s long, aim {span[0]} to {span[1]}")
    return {"score": max(0, 100 - 12 * len(issues)), "seconds": round(total, 1), "issues": issues}


def shape(s, lang):
    """The story shape of the small channels that broke out (toonman/LEARNINGS.md), checked on this script: story["shape"] names its shots."""
    sh = s.get("shape")
    if not sh:
        return None
    lines, t, at = s["lines"], 0.0, {}
    for l in lines:
        at[l["shot"]] = t
        t += secs(l["text"], lang) + .35
    first = lines[0]["text"]
    two = first + " " + (lines[1]["text"] if at[lines[1]["shot"]] < 5 else "")
    c = {"line 1: someone does an odd thing, now (no question, no 'your')": "?" not in re.split(r"(?<=[.!?।])\s", first)[0],
         "someone doubts it within 6 s": s["cast"][1] in two if len(s.get("cast") or []) == 2 else bool(re.search(r"[\"“”]", two)),
         "the reason starts between 25 % and 55 % of the film": .25 <= at.get(sh["reason"], 0) / t <= .55,
         "an everyday comparison the viewer has felt": sh.get("compare") in at,
         "a surprise or joke in the last 6 s, and the last line runs into line 1": t - at.get(sh["joke"], 0) <= 7.5 and lines[-1]["text"].rstrip().endswith("...")}
    return {"score": 20 * sum(c.values()), "checks": c}


def human(s, lang, fresh=False):
    text = "\n".join(l["text"] for l in s["lines"])
    if lang == "en":
        r = tool("ig-human/detect.py", "-", stdin=text)
        return {"score": round(r["human_score"]), "note": r["verdict"]}
    from hinglish import SWAP
    from english import problems, textbook_note, unknown
    done = s.get("owner_approved")   # a finished video the owner accepted is not refused afterwards
    wrong, new = ([], []) if done else (problems(text), unknown(text, s.get("sounds")))
    say = textbook_note("\n".join([text, s["title"], s.get("comment") or ""])) if fresh else ""
    if wrong or new or say:   # the owner's rule, so not a matter of points: the script is refused
        return {"score": 0, "refused": True, "note": "; ".join(filter(None, [
            "write in English letters: " + ", ".join(f"{a} -> {b}" for a, b in dict(wrong).items()) if wrong else "",
            "add to hi.sounds how these sound in Hindi letters: " + ", ".join(new) if new else "", say]))}
    bad = [w for w in SWAP if re.search(rf"(?<!\S){re.escape(w)}(?=[\s।,!?…]|$)", text)]
    return {"score": max(0, 100 - 15 * len(bad)), "note": "textbook words: " + ", ".join(bad) if bad else "everyday Hindi"}


def score_lang(s, lang, strict=False, story=None):
    new = bool(story) and in_series(story)
    hooks = [dict(h, **hook_score(h["text"] if lang == "en" else h["gloss"])) for h in s["hooks"]]
    h = hooks[s.get("pick", 0)]
    t = tool("yt-package/title.py", "--title", s["title"] if lang == "en" else s["title_gloss"])[0]
    parts = {"hook": {"score": h["score"]}, "opening": opening(h, lang), "pacing": pacing(s["lines"], lang, SECONDS[lang]) if new else pacing(s["lines"], lang),
             "title": {"score": t["score"], "issues": [f"{a}: {b}" for a, b in t.get("issues", [])]}, "human": human(s, lang, bool(story) and story.get("status") == "scripted")}
    if shape(s, lang):
        parts["shape"] = shape(s, lang)
    if strict:
        parts["narrator"], parts["comment"] = narrator(s, lang), channel_comment(s, lang)
        if new:
            parts["series"] = series(story, lang)
    overall = round(sum(WEIGHT[k] * v["score"] for k, v in parts.items()) / sum(WEIGHT[k] for k in parts))
    got = {"hook": h["score"], "opening": parts["opening"]["score"], "overall": overall}
    bar = {**BAR, "hook": HOOK_WITH_SHAPE} if (parts.get("shape") or {}).get("score") == 100 else BAR
    under = [f"{k} {got[k]} (needs {v})" for k, v in bar.items() if got[k] < v]
    if parts["human"].get("refused"):
        under.append(parts["human"]["note"])
    under += parts.get("narrator", {}).get("issues", []) + parts.get("comment", {}).get("issues", []) + parts.get("series", {}).get("issues", [])
    return {"overall": overall, "pass": not under, "under": under, "hook": h["text"], "parts": parts,
            "hooks": sorted(({"text": x["text"], "gloss": x.get("gloss"), "score": x["score"], "yt": x["yt"], "ig": x["ig"],
                              "weakest": x["weakest"], "picked": x is h} for x in hooks), key=lambda x: -x["score"])}


def score(story):
    strict = story.get("status") != "queued" and not story.get("made_elsewhere")   # films finished before the rule keep their scores
    return {l: score_lang(story[l], l, strict, story) for l in langs(story)}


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
    for s in shelf.stories(STORIES):
        p = STORIES / f"{s['id']}.json"
        s["scores"] = score(s)
        p.write_text(json.dumps(s, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
        rows.append({k: s.get(k) for k in ("id", "status", "topic", "why", "series", "sources", "scores", "qa", "note", "updated", "order")}
                    | {l: {k: s[l].get(k) for k in ("title", "lines", "comment")} for l in langs(s)})
    rows.sort(key=lambda r: r.get("order") or 999)
    have = {r["id"] for r in rows}
    ideas = [dict(x, lang=l) for l in ("hi", "en") for x in json.loads((STORIES.parent / f"ideas.{l}.json").read_text(encoding="utf-8")) if x["id"] not in have]
    DASH.write_text(json.dumps({"updated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "bar": BAR,
                                "stories": rows, "ideas": ideas}, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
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
