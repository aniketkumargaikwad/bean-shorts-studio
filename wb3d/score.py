"""Scores a Whats Beyond 3D script before any voice or picture is made.

    python wb3d/score.py wb3d/stories/<id>.json     panel; exit 1 when it is under the bar
    python wb3d/score.py --all                       rescore everything and rebuild wb3d/dashboard.json

Skill scorers (unchanged, tools/skillscore): ig-reel and yt-script/yt-shorts hook, yt-package title. They read English, so they get the exact
English meaning (gloss). They count keywords: the owner's approved penicillin film gets 53, channels' hits 40 to 65 (tested 27 Dec 2026), so they
only inform. The real test of a hook is the viewer panel (wb3d/prompts/judge.md): an independent Claude that compares it with real winners, 80 or more.
"""
import argparse, datetime as dt, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOME = ROOT / "wb3d"; STORIES, DASH, IDEAS = HOME / "stories", HOME / "dashboard.json", HOME / "ideas.json"
sys.path[:0] = [str(ROOT / "toonman"), str(ROOT / "tools")]
import shelf  # noqa: E402
import score as ts  # noqa: E402  (ToonMan's scorer: same skill tools)
from english import problems, textbook_note, unknown  # noqa: E402

CPS = 18.0                                             # characters a second: the approved film says 1,180 characters in 65.7 s
BAR = {"judge": 80, "opening": 80, "overall": 80}
# 2 Jan 2027: the keyword score of the hook (needed 50) is shown, it no longer decides. Against the viewer panel on 40 hooks it agrees at r = 0.28 and
# refuses half of the hooks the panel gives 80 or more; eight scripts never reached the panel because of it, and to please it the writer put bones and
# blood into the "exact meaning" of harmless Hindi lines. opening 80 = one of its six checks may miss (85 had meant all six).
GORE = re.compile(r"\b(blood\w*|bleed\w*|bones?|tendons?|flesh|gore|guts|gash\w*|stab\w*|impal\w*|skull|eyeball|खून|ख़ून|हड्डी|हड्डियाँ)\b", re.I)
WEIGHT = {"hook": .15, "judge": .25, "opening": .20, "pacing": .10, "title": .10, "human": .10, "rules": .10}
SHAPES = ("fail_ladder", "small_to_giant", "accident", "rivals", "deadline", "someone_hurt", "wrong_use")
AAP = re.compile(r"^(आप|आपका|आपकी|आपके|आपको|आपने|आपसे|आपकी)(?=\s)")
FUTURE = re.compile(r"(ोगे|ओगे|ऊँगा|ूँगा|ेंगे|ेगा|ेगी|इए)(?=[\s,।!?]|$)")
ME = re.compile(r"(?<!\S)(मैं|मैंने|मुझे|मेरा|मेरी|मेरे|हम|हमने|हमें|हमारा|हमारी)(?=[\s।,]|$)")


def secs(t):
    return len(t) / CPS


def rules(s, story):
    """The owner's fixed story rules (25 and 26 Dec 2026)."""
    out, lines = [], s["lines"]
    if not AAP.search(lines[0]["text"]):
        out.append("line 1 must start with आप / आपके / आपको / आपने")
    if s["hooks"][s.get("pick", 0)]["text"].strip() != lines[0]["text"].strip():
        out.append("line 1 must be exactly the picked hook")
    for l in lines:
        t = l["text"]
        if "?" in t: out.append(f"'{l['shot']}': no questions, the storyteller tells")
        if re.search(r"[\"“”!\[\]]", t): out.append(f"'{l['shot']}': no quotes, shouts or tags")
        if ME.search(t): out.append(f"'{l['shot']}': sounds like a character speaking")
        if FUTURE.search(re.sub(r"चाहिए|इसलिए|(?<!\S)(लिए|दिए|किए|गए|हुए)", "", t)): out.append(f"'{l['shot']}': future or command; tell it as already done")
    name = (s.get("reveal") or "").strip()
    if not name:
        out.append('"reveal" is missing: the word that names the famous thing')
    else:
        early = [l["shot"] for l in lines[:-2] if name.lower() in l["text"].lower()]
        if early: out.append(f"'{name}' is said too early ({', '.join(early)}): only in the last two lines")
        if name.lower() not in " ".join(l["text"] for l in lines[-2:]).lower(): out.append(f"the last two lines must name '{name}'")
    if story.get("shape") not in SHAPES: out.append(f'"shape" must be one of {", ".join(SHAPES)}')
    prev = [x for x in shelf.stories(STORIES) if x["id"] != story["id"]]
    prev = [p.get("shape") for p in sorted(prev, key=lambda p: p.get("order") or 0) if (p.get("order") or 0) < (story.get("order") or 999)][-3:]
    if prev and story.get("shape") == prev[-1]: out.append("same story shape as the film before: YouTube does not pay for template videos")
    if len(story.get("sources") or []) < 2: out.append("needs 2 sources")
    p = s["hooks"][s.get("pick", 0)]; gore = sorted({m.lower() for t in (p["text"], p.get("gloss", ""), p.get("picture", ""), *(l["text"] + " " + (l.get("see") or "") for l in lines)) if "mosquito" not in t.lower() for m in GORE.findall(t)})
    if gore: out.append(f"no wounds or blood ({', '.join(gore)}): show the fall, the crash, the face; YouTube holds such Shorts back")
    return {"score": max(0, 100 - 25 * len(out)), "issues": out}


def opening(h):
    first = re.split(r"(?<=[।.…])\s+", h["text"].strip())[0]
    c = {"first sentence spoken in 3.6 s or less": secs(first) <= 3.6, "starts with आप": bool(AAP.search(h["text"])),
         "no slow opener (year, definition, greeting)": not ts.DULL.search(h["text"]), "picture starts in the middle of an action": bool(ts.MOTION.search(h.get("picture", ""))),
         "the picture shows a face and the thing the sentence names": bool(h.get("face")) and bool(h.get("thing")), "a sound hits at 0.0 s": bool(h.get("sound"))}
    return {"score": round(100 * sum(c.values()) / len(c)), "checks": c}


def pacing(lines):
    d = [secs(l["text"]) for l in lines]; total, out = sum(d) + .25 * len(d), []
    out += [f"'{l['shot']}' has a sentence of {secs(x):.1f} s: split it" for l in lines for x in re.split("।", l["text"]) if secs(x) > 6.5]
    if not 32 <= total <= 62: out.append(f"{total:.0f} s long, aim 35 to 55")
    if not 8 <= len(lines) <= 16: out.append(f"{len(lines)} lines, needs 8 to 16")
    return {"score": max(0, 100 - 15 * len(out)), "seconds": round(total, 1), "issues": out}


def human(s, fresh=False):
    text = "\n".join([l["text"] for l in s["lines"]] + [s["title"]]); wrong, new = problems(text), unknown(text, s.get("sounds"))
    say = textbook_note(text + "\n" + (s.get("comment") or "")) if fresh else ""   # owner, 2 Jan 2027: "school", never "पाठशाला"
    if wrong or new or say:
        return {"score": 0, "refused": True, "note": "; ".join(filter(None, ["write in English letters: " + ", ".join(f"{a} -> {b}" for a, b in dict(wrong).items()) if wrong else "",
                                                                            "add to sounds how these sound in Hindi letters: " + ", ".join(new) if new else "", say]))}
    from hinglish import SWAP
    bad = [w for w in SWAP if re.search(rf"(?<!\S){re.escape(w)}(?=[\s।,!?…]|$)", text)]
    return {"score": max(0, 100 - 15 * len(bad)), "note": "textbook words: " + ", ".join(bad) if bad else "everyday Hindi"}


def score(story):
    s = story["hi"]; hooks = [dict(h, **ts.hook_score(h["gloss"])) for h in s["hooks"]]; h = hooks[s.get("pick", 0)]; j = story.get("judge") or {}
    t = ts.tool("yt-package/title.py", "--title", s["title_gloss"])[0]
    parts = {"hook": {"score": h["score"]}, "opening": opening(h), "pacing": pacing(s["lines"]), "title": {"score": t["score"], "issues": [f"{a}: {b}" for a, b in t.get("issues", [])]},
             "human": human(s, story.get("status") == "scripted"), "rules": rules(s, story), "comment": ts.channel_comment(s, "hi")}
    if j.get("hook") == h["text"]:
        parts["judge"] = {"score": j["score"], "note": j.get("why", "")}
    overall = round(sum(WEIGHT[k] * parts[k]["score"] for k in WEIGHT if k in parts) / sum(WEIGHT[k] for k in WEIGHT if k in parts))
    got = {"opening": parts["opening"]["score"], **({"judge": j["score"], "overall": overall} if "judge" in parts else {})}   # overall counts once the panel has read it
    under = [f"{k} {v} (needs {BAR[k]})" for k, v in got.items() if v < BAR[k]] + parts["rules"]["issues"] + parts["comment"]["issues"]
    if parts["human"].get("refused"): under.append(parts["human"]["note"])
    if len(hooks) < 8: under.append(f"{len(hooks)} hook options, needs 8")
    return {"overall": overall, "pass": not under, "judged": "judge" in parts, "under": under, "hook": h["text"], "parts": parts,
            "hooks": sorted(({"text": x["text"], "gloss": x["gloss"], "score": x["score"], "yt": x["yt"], "ig": x["ig"], "weakest": x["weakest"], "picked": x is h} for x in hooks), key=lambda x: -x["score"])}


def panel(story, x):
    out = [f"{story['id']} {x['overall']} {'PASS' if x['pass'] else 'REWRITE: ' + '; '.join(x['under'])}"]
    for k, v in x["parts"].items():
        bad = v.get("issues") or [c for c, ok in v.get("checks", {}).items() if not ok] or ([v["note"]] if v.get("note") else [])
        out.append(f"   {k:8}{v['score']:>4}  {'; '.join(bad)}")
    return "\n".join(out + [f"   {'>' if h['picked'] else ' '} {h['score']:>3} (yt {h['yt']}, ig {h['ig']})  {h['text']}  = {h['gloss']}" for h in x["hooks"]])


def rebuild():
    rows = []
    for s in shelf.stories(STORIES):
        r = score(s)
        rows.append({k: s.get(k) for k in ("id", "status", "topic", "why", "sources", "qa", "note", "updated", "order")}
                    | {"channel": "whatsbeyond3d", "scores": {"hi": r}, "hi": {k: s["hi"].get(k) for k in ("title", "lines", "comment")}})
    rows.sort(key=lambda r: -(r.get("order") or 0)); have = {r["id"] for r in rows}
    ideas = [dict(x, lang="hi", channel="whatsbeyond3d") for x in (json.loads(IDEAS.read_text(encoding="utf-8")) if IDEAS.exists() else []) if x["id"] not in have]
    DASH.write_text(json.dumps({"updated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "bar": BAR, "stories": rows, "ideas": ideas}, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    return rows


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); ap = argparse.ArgumentParser(); ap.add_argument("story", nargs="?"); ap.add_argument("--all", action="store_true"); a = ap.parse_args()
    if a.all:
        print([(r["id"], r["status"], r["scores"]["hi"]["overall"]) for r in rebuild()]); sys.exit()
    st = json.loads(Path(a.story).read_text(encoding="utf-8")); res = score(st); print(panel(st, res)); sys.exit(0 if res["pass"] else 1)
