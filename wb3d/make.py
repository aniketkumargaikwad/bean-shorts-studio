"""Whats Beyond 3D, from idea to finished film, in the cloud (.github/workflows/wb3d.yml). No laptop, no person.

    python wb3d/make.py run          take the next film as far as this run can: topic -> script -> scores -> voice -> scenes -> preview -> review
    python wb3d/make.py check <id>   scenes build, film covers every frame, sounds exist (the scene builder uses it)
    python wb3d/make.py finish <id> <frames folder>   subtitles + sound + film + quality gate + posting queue
    python wb3d/make.py save <report.json>            put the gate's result in the story file

Stages: scripted -> voiced -> building -> rendering -> queued (or held -> building again, failed = waits for a person).
The work of every stage is kept on Drive (_work3d/<id>/), so the next run carries on and no voice is paid for twice."""
import datetime as dt, hashlib, json, math, os, re, shutil, subprocess, sys, time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parent.parent; HOME, STORIES, FILM, CODE = ROOT / "wb3d", ROOT / "wb3d/stories", ROOT / "film", ROOT / "film/code"
sys.path[:0] = [str(HOME), str(ROOT / "tools"), str(ROOT / "tools/voices")]
import shelf
import brain   # first: it takes the Kaggle key out of the environment
import importlib.util
def _load(name, path):   # ToonMan's producer and gate: same names as ours, so loaded under their own
    sp = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(sp); sys.modules[name] = m; sp.loader.exec_module(m); return m
sys.path.remove(str(HOME)); sys.path.insert(0, str(ROOT / "toonman"))   # a plain "import score" means ToonMan's scorer
ws = _load("wb_score", HOME / "score.py"); tb = _load("tb", ROOT / "toonman/build.py"); tg = _load("gate", ROOT / "toonman/gate.py")
log, sh, rclone, Limit, now, left = tb.log, tb.sh, tb.rclone, tb.Limit, tb.now, tb.left
DRIVE, SLUG, WORK = tb.DRIVE, "whats-beyond-3d", tb.DRIVE + "/_work3d"
LANE = os.environ.get("LANE") or "a"   # two production lines work side by side; a film stays in the lane that started it
STOCK, SHARDS, MAX_ROUNDS = int(os.environ.get("STOCK", "5")), int(os.environ.get("SHARDS", "40")), 10
VOICE = ("AIA-58TP-ZDZK-V752", "hi-IN")   # Bunty V2, flat, locked by the owner
BUILD_TOOLS = "Read,Write,Edit,Glob,Grep,Bash(python:*),Bash(python3:*),Bash(blender:*),Bash(bash look.sh:*),Bash(ls:*),Bash(cat:*),Bash(cd:*),Bash(mkdir:*),Bash(cp:*),Bash(grep:*),Bash(sed:*),Bash(montage:*)"
P = lambda i: STORIES / f"{i}.json"
load = lambda i: json.loads(P(i).read_text(encoding="utf-8"))
vid = lambda i: CODE / f"src/videos/{i}"


def save(s):
    s["updated"] = now(); P(s["id"]).write_text(json.dumps(s, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n"); ws.rebuild()


def report(st, m):
    tb.report(st, "Whats Beyond 3D: " + m)


def prompt(name, **kw):
    t = (HOME / "prompts" / f"{name}.md").read_text(encoding="utf-8")
    for k, v in kw.items():
        t = t.replace("{" + k + "}", str(v))
    return t


def out(**kw):
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
            f.writelines(f"{k}={v}\n" for k, v in kw.items())
    log(str(kw)[:300])


# ---------------------------------------------------------------- topic and script
def numbers():
    """How our own Shorts did, for the researcher and the writer."""
    try:
        d = json.loads(rclone("cat", f"{DRIVE}/_performance.json", check=False) or "{}")
        d = {k: [x for x in v if isinstance(x, dict) and x.get("channel") == "whatsbeyond3d"] if isinstance(v, list) else {c: x for c, x in v.items() if c == "whatsbeyond3d"} for k, v in d.items() if isinstance(v, (dict, list))}   # "shorts" is a list: every film with its views and how long people watched
        t = json.dumps({k: v for k, v in d.items() if v}, ensure_ascii=False)[:6000]
        return "How our posted films did (YouTube Analytics; make more of what kept viewers watching and brought subscribers): " + t if len(t) > 5 else ""
    except ValueError:
        return ""


def research():
    f = HOME / "ideas.json"; ideas = json.loads(f.read_text(encoding="utf-8")) if f.exists() else []; have = {p.stem for p in STORIES.glob("*.json")}
    if sum(x["id"] not in have for x in ideas) >= 6:
        return
    log("topic research"); tb.claude(prompt("research", perf=numbers()), 40, tools="Read,Write,Edit,Glob,Grep,WebSearch,WebFetch,Bash(ls:*),Bash(cat:*)")
    ideas = json.loads(f.read_text(encoding="utf-8")) if f.exists() else []; log(f"{len(ideas)} ideas; best: {[(x['id'], x.get('score')) for x in ideas[:4]]}")
    if not ideas:
        raise RuntimeError("the researcher left no ideas")


def judge(s):
    """The viewer panel. It may choose a better hook; its problems go back to the writer."""
    h = s["hi"]["hooks"]
    r = tg.claude(prompt("judge", hooks="\n".join(f"{n}: {x['text']} | seen: {x.get('picture', '')}" for n, x in enumerate(h)), pick=s["hi"].get("pick", 0), title=s["hi"]["title"],
                         story="\n".join(f"{l['shot']}: {l['text']}" for l in s["hi"]["lines"])), ROOT)
    p = s["hi"].get("pick", 0); s["judge"] = {"hook": h[p]["text"], "score": int(r["scores"][p]), "scores": r["scores"], "best": r["best"], "story": int(r["story"]), "retention": int(r.get("retention") or 0), "comments": int(r.get("comments") or 0), "drop": r.get("drop"), "jumps": r.get("jumps") or [], "would_comment": r.get("would_comment"), "why": r.get("why"), "change": r.get("change"), "problems": r.get("problems", [])}
    log(f"panel: picked hook {r['scores'][p]}, best is {r['best']} with {max(r['scores'])}, story {r['story']}, retention {r.get('retention')}, comments {r.get('comments')}; {r.get('change')}"); return s


def lint(have=(), i=None):
    """The free checks right after an answer, so that the writer sees what is wrong in the same run."""
    N = [i] if i else sorted({p.stem for p in STORIES.glob("*.json")} - set(have))
    if not N: return False, "no new file wb3d/stories/<id>.json was written"
    try: bad = ws.score(load(N[0]))["under"]
    except (KeyError, TypeError, IndexError, AttributeError, ValueError) as e: bad = [f"wb3d/stories/{N[0]}.json misses a field or has the wrong shape: {type(e).__name__} {e}. Use exactly the fields of penicillin.json"]
    return not bad, "\n".join(bad)


def script():
    have = {p.stem for p in STORIES.glob("*.json")}; research(); log("now: script Writing a new script")
    tb.claude(prompt("write", perf=numbers()), 50, tools="Read,Write,Edit,Glob,Grep,WebSearch,WebFetch,Bash(python:*),Bash(python3:*),Bash(ls:*),Bash(cat:*)", check=lambda: lint(have), rounds=2)
    new = sorted({p.stem for p in STORIES.glob("*.json")} - have)
    if not new:
        raise RuntimeError("the writer left no new story")
    s = load(new[0]); s["lane"] = LANE; save(s); return s


PANEL = {"story": 80, "retention": 75, "comments": 75}   # retention was 80: the owner's approved film gets 78 (2 Jan 2027)   # on top of the hook (80); retention = they stay to the end, comments = they write something


def facts(s):
    """The finished script against Wikipedia: only what is clearly wrong comes back (an own request, not the writer's memory)."""
    import llm
    told = json.dumps({k: s.get(k) for k in ("topic", "facts", "sources")} | {"lines": {l["shot"]: l["text"] for l in s["hi"]["lines"]}, "title": s["hi"]["title"], "description": s["hi"]["description"]}, ensure_ascii=False)
    r = llm.ask_json(f"""You check the facts of a Hindi Short before it is made. The viewer ("आप") plays the inventor on purpose, small everyday scenes are invented on purpose, and a legend may be told with "कहते हैं": none of that is an error.
Wrong is: a false claim about how the real thing came to be, a wrong number, date, name or country, a cause that is not the real cause, physics that does not work, a description that credits the wrong person.
{llm.research("Check every claim of this story: " + told)}
THE STORY:
{told}
JSON only: {{"wrong": [{{"shot": "<name, title or description>", "claim": "...", "truth": "..."}}]}}. Only what the notes or certain knowledge prove wrong; an empty list when all is right.""", "write")
    W = [f"{x.get('shot')}: {x.get('claim')} (true: {x.get('truth')})" for x in r.get("wrong") or [] if isinstance(x, dict)]; s["facts_checked"] = {"at": now(), "wrong": W}; log(f"fact check: {len(W)} wrong"); return W


def approve_script(s):
    """Skill scorers + rules + viewer panel. Up to five rewrites, then the film waits for a person."""
    for n in range(6):
        r = ws.score(s)
        if r["pass"] and not r["judged"]:
            log("now: script The viewer panel reads the script"); s = judge(s); save(s); r = ws.score(s); j = s["judge"]; top = j["scores"].index(max(j["scores"]))
            if j["score"] < ws.BAR["judge"] <= j["scores"][top]:   # one of the other hooks is good enough: take it, no rewrite; the panel reads the story with it
                log(f"hook {top} has {j['scores'][top]} from the panel: taken"); s["hi"]["pick"] = top; s["hi"]["lines"][0]["text"] = s["hi"]["hooks"][top]["text"]; r = ws.score(s)
                if not r["under"]: s = judge(s); r = ws.score(s)
                save(s)
        j = s.get("judge") or {}; bad = list(r["under"])
        if r["judged"]:
            bad += [f"{k} {j.get(k, 0)} of the viewer panel (needs {v})" for k, v in PANEL.items() if j.get(k, 0) < v]
            if len(j.get("jumps") or []) > 3: bad.append("lines that do not follow from the ones before: " + "; ".join(map(str, j["jumps"][:5])))
            if not bad: bad = [f"not true: {x}" for x in facts(s)]
        w = (s.get("owner") or {}).pop("wish", None)
        if w: bad.append(f"the owner wants this changed, it comes first: {w}"); s.pop("judge", None); save(s)
        log(f"script {n + 1}: overall {r['overall']}, hook {r['parts']['hook']['score']}, panel {j.get('score')}: {bad or 'passes'}")
        if not bad and r["judged"]:
            s["script_ok"] = now(); save(s); return s
        if n == 5:
            s["status"], s["note"] = "failed", "script under the bar: " + "; ".join(bad)[:300]; save(s); raise Limit(s["note"])
        note = f"The viewer panel's words: {json.dumps({k: j.get(k) for k in ('scores', 'best', 'why', 'change', 'problems', 'jumps', 'drop', 'would_comment')}, ensure_ascii=False)}. If hook number {j.get('best')} is better, pick it and make line 1 the same; when none reaches 80, write new hooks with a stronger accident." if r["judged"] else ""
        tb.claude(f"The script `wb3d/stories/{s['id']}.json` does not pass: {json.dumps(bad, ensure_ascii=False)}. {note} Rewrite it by the rules in wb3d/prompts/write.md; keep id, order and the facts true. Then run `python wb3d/score.py wb3d/stories/{s['id']}.json`. Change only that file.",
                  25, tools="Read,Write,Edit,Bash(python:*),Bash(python3:*)", check=lambda: lint(i=s["id"]), rounds=1)
        s = load(s["id"]); s.pop("judge", None); save(s)   # a new text gets a new panel: the old story score stayed until 29 Dec 2026, so no rewrite could pass


# ---------------------------------------------------------------- voice
def voice(s):
    i, lines, st = s["id"], s["hi"]["lines"], vid(s["id"]); pub, d = CODE / f"public/{i}", CODE / f"data/{i}"
    for p in (st, pub, d): p.mkdir(parents=True, exist_ok=True)
    spoken = tb.plain(lines); key = hashlib.sha1((VOICE[0] + spoken).encode()).hexdigest()[:10]
    if (st / "timeline.ts").exists() and (st / "voice.key").exists() and (st / "voice.key").read_text() == key:
        return
    mp3, far = pub / "voice.mp3", f"{WORK}/{i}/voice.{key}.mp3"; mp3.unlink(missing_ok=True); rclone("copyto", far, mp3, check=False)
    if not mp3.exists():
        from aiawaaz_tts import synth_mcp
        log("now: voice Recording the voice")
        synth_mcp(spoken, str(mp3), VOICE[0], "v2", VOICE[1]); rclone("copyto", mp3, far); s["voice_characters"] = s.get("voice_characters", 0) + len(spoken); log(f"voice: {len(spoken)} characters, pitch swing {tb.swing(mp3):.1f} semitones")
    wav = pub / "voice.wav"; sh("ffmpeg", "-v", "error", "-y", "-i", mp3, "-af", "loudnorm=I=-16:TP=-2:LRA=11", "-ar", 48000, "-ac", 1, "-c:a", "pcm_s16le", wav)
    from aiawaaz_tts import align_whisper, PUNCT
    from english import heard
    text = " ".join(l["text"] for l in lines); toks = [w for w in text.split() if w.strip(PUNCT)]; W = align_whisper(str(mp3), heard(text, s["hi"].get("sounds")), "hi"); assert len(W) == len(toks), (len(W), len(toks))
    W = [dict(x, w=t) for x, t in zip(W, toks)]; (d / "words.json").write_text(json.dumps(W, ensure_ascii=False), encoding="utf-8"); (d / "script.txt").write_text(" ".join(f"[{l['shot']}] {l['text']}" for l in lines), encoding="utf-8")
    before = (d / "words.json").read_text(encoding="utf-8")
    if sh(sys.executable, CODE / "tools/snap_words.py", wav, d / "script.txt", d / "words.json", check=False).returncode:
        (d / "words.json").write_text(before, encoding="utf-8"); log("pauses not matched, keeping the recogniser's times")
    elif why := tb.unsnapped(before, (d / "words.json").read_text(encoding="utf-8")):
        (d / "words.json").write_text(before, encoding="utf-8"); log(f"snapping to the pauses went wrong ({why}), keeping the recogniser's times")
    W = json.loads((d / "words.json").read_text(encoding="utf-8")); assert [w["w"] for w in W] == toks
    dur = float(sh("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav).stdout); total = math.ceil(max(dur, W[-1]["e"] + .45) * 30)
    (st / "timeline.ts").write_text(f"// GENERATED by wb3d/make.py from the real voice\nexport const FPS = 30;\nexport const OLD_TOTAL = {total};\nexport const WORDS: [string, number, number][] = {json.dumps([[w['w'], round(w['s'], 3), round(w['e'], 3)] for w in W], ensure_ascii=False)};\n", encoding="utf-8")
    B, k = [], 0
    for l in lines:
        n = len([w for w in l["text"].split() if w.strip(PUNCT)]); q = W[k:k + n]; k += n
        B.append({"shot": l["shot"], "text": l["text"], "see": l.get("see"), "from": round(q[0]["s"] * 30), "to": round(q[-1]["e"] * 30), "words": [[w["w"], round(w["s"] * 30)] for w in q]})
    (st / "beats.json").write_text(json.dumps({"total": total, "lines": B}, ensure_ascii=False, indent=0), encoding="utf-8"); (st / "voice.key").write_text(key); s["seconds"] = round(total / 30, 2); log(f"voice {total / 30:.1f} s, {len(W)} words")


# ---------------------------------------------------------------- subtitles
ICONS = lambda: re.findall(r"^  ([a-z]+):", (CODE / "src/captions3d/icons.tsx").read_text(encoding="utf-8"), re.M)
nw = lambda t: re.sub(r"[\s,।~.…\"“”]", "", t)


def caption_faults(i, L):
    W = [w for w, _, _ in json.loads(re.search(r"WORDS[^=]*= (\[.*\]);", (vid(i) / "timeline.ts").read_text(encoding="utf-8"), re.S)[1])]; bad, k, ic = [], 0, ICONS()
    for n, l in enumerate(L):
        if not (isinstance(l, list) and len(l) == 5 and l[4] in (0, 1) and l[1].strip()): bad.append(f"entry {n}: needs [above, KEY, below, symbol, 0 or 1]"); continue
        if l[3] not in ic: bad.append(f"entry {n}: no symbol '{l[3]}'")
        for w in " ".join(l[:3]).split():
            if k >= len(W) or nw(w) != nw(W[k]): return bad + [f"entry {n}: '{w}' but the voice says '{W[k] if k < len(W) else 'nothing more'}' (word {k + 1})"]
            k += 1
        if len(" ".join(l[:3]).split()) > 8: bad.append(f"entry {n}: more than 8 words")
    return bad + ([] if k == len(W) else [f"{len(W) - k} words at the end have no subtitle"])


def captions(s):
    i, f, to = s["id"], FILM / "captions.json", vid(s["id"]) / "lines.ts"
    if to.exists() and to.read_text(encoding="utf-8").startswith("// " + (vid(i) / "voice.key").read_text()): return
    f.unlink(missing_ok=True); ask = prompt("captions", icons=", ".join(ICONS()))
    for n in range(4):
        tb.claude(ask, 15, tools="Read,Write,Edit", cwd=FILM); L = json.loads(f.read_text(encoding="utf-8")) if f.exists() else []; bad = caption_faults(i, L)
        if not bad:
            to.write_text("// " + (vid(i) / "voice.key").read_text() + "\nexport const LINES = " + json.dumps(L, ensure_ascii=False) + " as any;\n", encoding="utf-8"); log(f"{len(L)} subtitle moments"); return
        ask = f"`captions.json` is not right yet: {bad[:6]}. Fix it (rules below). \n\n" + prompt("captions", icons=", ".join(ICONS()))
    raise RuntimeError(f"subtitles: {bad[:3]}")


# ---------------------------------------------------------------- pictures
def mine(i):
    """The files that belong to this film, as paths inside film/."""
    g = [*(FILM / "3D-leg/blender").glob(f"s_{i}_*.py"), *(FILM / "3D-leg/labels").glob(f"{i}_*"), *(FILM / "3D-leg/sound").glob(f"{i}*.json"), FILM / f"3D-leg/films/{i}.json", vid(i), CODE / f"data/{i}", CODE / f"public/{i}"]
    return [str(p.relative_to(FILM)).replace("\\", "/") for p in g if p.exists()]


def pack(i):
    sh("tar", "czf", ROOT / "story.tgz", *mine(i), cwd=FILM); rclone("copyto", ROOT / "story.tgz", f"{WORK}/{i}/story.tgz")


def broken(i):
    """Deletes the scene list and sound files that are not JSON, so that the build writes them again (1 Jan 2027: one such file
    crashed every run of its film). Returns their names."""
    out = []
    for p in [FILM / f"3D-leg/films/{i}.json", *(FILM / "3D-leg/sound").glob(f"{i}*.json")]:
        if p.exists():
            try: json.loads(p.read_text(encoding="utf-8"))
            except ValueError as e: log(f"{p.name} is broken ({e}): it will be written again"); p.unlink(); out.append(p.name)
    return out


NEAR = {"snap": "crack break twig", "metal": "clang clank iron hit", "crash": "boom smash fall", "splash": "water drip", "scream": "gasp crowd", "thud": "hit boom fall", "whoosh": "swish wind"}


def sounds(i):
    """A sound name that does not exist gets the nearest one that does, or goes. 'towercrane' (panel 92) was given up after 20 repairs
    over "snap" and "metal": the scene repair cannot change a sound list."""
    import difflib
    p = FILM / f"3D-leg/sound/{i}.json"
    if not p.exists(): return
    mix = (FILM / "3D-leg/tools/mix3d.py").read_text(encoding="utf-8"); have = sorted((set(re.findall(r"^def (\w+)\(", mix, re.M)) - {"put", "note", "load", "rms", "db"}) | {x.stem for x in (CODE / "public/sfx").glob("*.wav")})
    def near(n):
        for w in [n, *NEAR.get(n.lower(), "").split()]:
            hit = [h for h in have if w.lower() in re.split(r"[_\W\d]+", h.lower())] or [h for h in have if len(w) > 3 and w.lower() in h.lower()]
            if hit: return hit[0]
        return next(iter(difflib.get_close_matches(n, have, 1, .75)), None)
    L, out = json.loads(p.read_text(encoding="utf-8")), []
    for x in L:
        n = x[1] if x[1] in have else near(str(x[1]))
        if n != x[1]: log(f"sound '{x[1]}' does not exist: {n or 'left out'}")
        if n: out.append([x[0], n, *x[2:]])
    if out and out[0][0] > .1: out[0][0] = 0.0
    if out and out != L: p.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")


def checks(i, build=True):
    sounds(i)
    f = FILM / f"3D-leg/films/{i}.json"
    if not f.exists(): return [f"3D-leg/films/{i}.json is missing"]
    F, bad = json.loads(f.read_text(encoding="utf-8")), []; total = json.loads((vid(i) / "beats.json").read_text(encoding="utf-8"))["total"]; S = sorted(F["scenes"], key=lambda s: s[1])
    if S[0][1] != 0 or S[-1][2] < total - 1: bad.append(f"the scenes must cover frames 0 to {total - 1}")
    for a, b in zip(S, S[1:]):
        if not 2 <= a[2] - b[1] + 1 <= 16: bad.append(f"{a[0]} and {b[0]} overlap by {a[2] - b[1] + 1} frames, needs 6 to 10")
    for x in range(total):
        if not 0 < sum(a <= x <= b for _, a, b in S) < 3: bad.append(f"frame {x} belongs to no scene, or to three"); break
    mix = (FILM / "3D-leg/tools/mix3d.py").read_text(encoding="utf-8"); syn = set(re.findall(r"^def (\w+)\(", mix, re.M)) - {"put", "note", "load", "rms", "db"}
    for name in (i, f"{i}_music"):
        p = FILM / f"3D-leg/sound/{name}.json"
        if not p.exists(): bad.append(f"3D-leg/sound/{name}.json is missing"); continue
        L = json.loads(p.read_text(encoding="utf-8")); bad += [f"{name}.json: must start at 0"] if not L or L[0][0] > .1 else []
        bad += [f"{name}.json: no sound '{x[1]}'" for x in L if name == i and x[1] not in syn and not (CODE / f"public/sfx/{x[1]}.wav").exists()][:5] + [f"{name}.json: mood '{x[1]}' is not sad, hope or joy" for x in L if name != i and x[1] not in ("sad", "hope", "joy")][:3]
    T = []
    for s_, a, b in S:
        p = FILM / f"3D-leg/blender/{s_}.py"
        if not p.exists(): bad.append(f"{s_}.py is missing"); continue
        src = p.read_text(encoding="utf-8")
        if re.search(r"subprocess|urllib|requests|socket|os\.environ|shutil\.rmtree|os\.remove|open\([^)]*['\"]w", src): bad.append(f"{s_}.py: only scene code, no files, network or environment")
        elif build:
            r = sh("blender", "-b", "--factory-startup", "--python-exit-code", 1, "-P", p, "--", "build", check=False, timeout=900)
            if r.returncode: bad.append(f"{s_}.py does not build: " + "\n".join([l for l in (r.stdout + r.stderr).splitlines() if re.search(r"Error|line \d+|assert", l)][-5:]))
    if not bad and build:
        for t in F.get("tags", []):
            o = ROOT / "tag.json"; r = sh("blender", "-b", "--factory-startup", "--python-exit-code", 1, "-P", FILM / "3D-leg/tools/track.py", "--", "track", t["scene"], t["who"], f"{t['from']}-{t['to']}", 3, o, check=False)
            if r.returncode: bad.append(f"tag '{t['text']}' in {t['scene']}: " + (r.stdout + r.stderr)[-300:]); continue
            pts = json.loads(o.read_text()); T.append({"text": t["text"], "you": t["text"] == "आप", "side": bool(t.get("side")), "p": pts})
            if not all(.02 < p[1] < .98 and .0 < p[2] < .6 for p in pts): bad.append(f"tag '{t['text']}' in {t['scene']}: the head leaves the upper picture between frames {t['from']} and {t['to']}")
        if not bad: (vid(i) / "tags.json").write_text(json.dumps(T, ensure_ascii=False), encoding="utf-8")
    return bad


def desk(s):
    i, total = s["id"], json.loads((vid(s["id"]) / "beats.json").read_text(encoding="utf-8"))["total"]
    (FILM / "story.json").write_text(json.dumps({k: s[k] for k in ("id", "topic", "shape", "facts", "notes", "hi") if k in s}, ensure_ascii=False, indent=1), encoding="utf-8"); shutil.copy(vid(i) / "beats.json", FILM / "beats.json"); shutil.copy(HOME / "QUALITY_BAR.md", FILM / "QUALITY_BAR.md")
    (FILM / "BUILD_RULES.md").write_text(prompt("build", id=i, total=total), encoding="utf-8"); return total


STEP, SHEET = 6, 6   # every 6th frame, 6 pictures a sheet: a reviewer gets about 1,100 tokens a sheet, and with 20 on one he missed hands and faces


def keep_version(i, O):
    """Every preview stays: a small video for the owner to watch at once, and the scenes as they were, so that he can still choose it later."""
    v = now().replace("-", "").replace(":", ""); far = f"{WORK}/{i}/versions/{v}"
    try:
        import quick_video, timeline
        pack(i); rclone("copyto", ROOT / "story.tgz", f"{far}.tgz"); quick_video.make(O, CODE / f"public/{i}/voice.wav", ROOT / "quick.mp4"); rclone("copyto", ROOT / "quick.mp4", f"{far}.mp4")
        timeline.keep("preview", f"{far}.mp4", v); timeline.keep("version", f"{far}.tgz", v)
    except Exception as e: log(f"the preview video could not be kept: {str(e)[:160]}"); return   # noqa: BLE001  the film matters more
    return v


def scene_keys(i):
    """What the picture of each scene depends on: its own file, and everything the scenes share."""
    J = FILM / f"3D-leg/films/{i}.json"; S = json.loads(J.read_text(encoding="utf-8"))["scenes"]; D = FILM / "3D-leg/blender"; own = {f"{x[0]}.py" for x in S}; h = hashlib.sha256(J.read_bytes())
    for p in sorted(D.glob("*.py")):
        if p.name not in own: h.update(p.name.encode() + p.read_bytes())
    return {x[0]: [x[1], x[2], hashlib.sha256(h.digest() + (D / f"{x[0]}.py").read_bytes()).hexdigest()] for x in S}


def stale(i, O, fr):
    p = O / "keys.json"; old = json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}; p.unlink(missing_ok=True); K = scene_keys(i)
    same = [(a, z) for n, (a, z, k) in K.items() if old.get(n) == [a, z, k]]; new = [f for f in fr if not (any(a <= f <= z for a, z in same) and (O / f"{f:05d}.jpg").exists())]
    for f in new: (O / f"{f:05d}.jpg").unlink(missing_ok=True)
    return new


def remember(i, O):
    (O / "keys.json").write_text(json.dumps(scene_keys(i)), encoding="utf-8")


def preview(s):
    """Every 6th frame, small, on sheets with the spoken words, for the reviewer."""
    i = s["id"]; total = json.loads((vid(i) / "beats.json").read_text(encoding="utf-8"))["total"]; O = FILM / "out/preview"; O.mkdir(parents=True, exist_ok=True); far = f"{WORK}/{i}/preview.tar"
    if not (O / "keys.json").exists() and rclone("lsf", far, check=False).strip(): rclone("copyto", far, ROOT / "preview.tar", check=False); sh("tar", "xf", ROOT / "preview.tar", "-C", O, check=False)
    fr = sorted(set(range(0, total, STEP)) | set(range(0, 48, 3))); t = time.monotonic()
    want = stale(i, O, fr)   # frames of scenes that did not change since the last preview of this run are kept
    if want: log(f"now: preview Drawing the preview ({len(want)} pictures)")
    if want: sh("blender", "-b", "--factory-startup", "--python-exit-code", 1, "-P", FILM / "3D-leg/blender/film_any.py", "--", "render", ",".join(map(str, want)), 28, 8, O, env={"FILM": i}, timeout=int(max(600, left() - 25 * 60)))
    remember(i, O)
    kept = keep_version(i, O)
    pick12 = [fr[round(k * (len(fr) - 1) / 11)] for k in range(12)]; sh("montage", *[O / f"{f:05d}.jpg" for f in pick12], "-geometry", "180x320+3+3", "-tile", "6x", "-quality", 82, ROOT / "shot.jpg", check=False); rclone("copyto", ROOT / "shot.jpg", f"{WORK}/{i}/shots/{now().replace(':', '')}.jpg", check=False)   # for the dashboard
    if want: sh("tar", "cf", ROOT / "preview.tar", "-C", O, "."); rclone("copyto", ROOT / "preview.tar", far, check=False)
    log(f"preview: {len(want)} of {len(fr)} frames new in {(time.monotonic() - t) / 60:.0f} min")
    if kept: log(f"preview kept as {kept}")
    R = FILM / "review"; shutil.rmtree(R, ignore_errors=True); R.mkdir(); B = json.loads((vid(i) / "beats.json").read_text(encoding="utf-8"))["lines"]; n = 0
    for a in range(0, len(fr), SHEET):
        n += 1; q = fr[a:a + SHEET]; sh("montage", *sum((["-label", str(f), str(O / f"{f:05d}.jpg")] for f in q), []), "-geometry", "360x640+4+4", "-tile", "3x", "-quality", 88, R / f"sheet{n}.jpg")
    rclone("sync", R, f"{WORK}/{i}/review", check=False)   # private: the sheets of the last preview, to look at
    return R, [fr[a:a + SHEET] for a in range(0, len(fr), SHEET)], B


PART = 15   # sheets per request: with all 17 in one the good free models refused (422) and a small one guessed 28 faults (28 Dec 2026)


def look(s, R, sheets, B):
    log("now: preview The reviewer looks at the preview"); says = "\n".join(f"frames {b['from']}-{b['to']}: {b['text']}  [planned: {b['see']}]" for b in B); size = -(-len(sheets) // -(-len(sheets) // PART)); parts = [list(range(k, min(k + size, len(sheets)))) for k in range(0, len(sheets), size)]
    K = s["build"].setdefault("parts", {})

    def one(no, part):   # the parts are looked at side by side: one after the other they took 51 minutes (2 Jan 2027)
        of, a, z = len(parts), sheets[part[0]][0], sheets[part[-1]][-1]; key = hashlib.sha256(b"".join((R / f"sheet{k + 1}.jpg").read_bytes() for k in part) + says.encode()).hexdigest()[:16]
        if key in K: log(f"part {no} of {of} was reviewed already"); return a, z, len(part), K[key]
        r = tg.claude(f"""You are the strict reviewer of a 3D animated Shorts channel. This is the small, rough preview of a film: judge content, action, framing and faults, not noise or sharpness. Subtitles are added later between 54 % and 81 % of the height.
Look with Read at every sheet: {', '.join(f'sheet{k + 1}.jpg' for k in part)}. You see part {no} of {of} of the film, frames {a} to {z}; other reviewers see the rest, so judge only what is on these sheets and never call something missing that belongs to other frames. The frame number stands under each picture (30 frames = 1 second).
WHAT THE VOICE SAYS, with frames:
{says}
THE FAMOUS THING (must not be seen or hinted at before the last two lines): {s['hi'].get('reveal')}
{people(s)}A wipe, a dissolve or a whip of the camera is meant: one blurred or double frame at a change of shot is no fault, several in a row are.
THE QUALITY BAR:
{(HOME / 'QUALITY_BAR.md').read_text(encoding='utf-8')}
Score 0-100: hook, story (does the picture tell it without sound), picture (rich places, light, composition), people (poses, hands, faces, nobody floats). 90 outstanding, 80 as good as a channel with millions of views, 70 visible weaknesses. Name every fault with its frame; "serious" = breaks a hard rule or a normal viewer notices it. No politeness, no invented faults.
JSON only: {{"hook":0,"story":0,"picture":0,"people":0,"verdict":"one sentence","faults":[{{"frame":0,"serious":true,"rule":"P2","what":"..."}}],"improve":["..."]}}""", R, timeout=1500); K[key] = r; return a, z, len(part), r

    with ThreadPoolExecutor(3) as T: F = [T.submit(one, n, p) for n, p in enumerate(parts, 1)]   # waits for all of them
    save(s); got = [f.result() for f in F]   # a part without an answer stops here, the finished ones are kept for the next run
    s["build"].pop("parts"); return merge(got)


def merge(got):
    """One verdict out of the parts: the hook is judged where the film starts, the other scores are averaged by length, and a fault at a
    frame that reviewer was not shown is dropped."""
    n = sum(g[2] for g in got); sc = {c: round(sum(int(r.get(c) or 0) * k for _, _, k, r in got) / n) for c in ("story", "picture", "people")}; sc = {"hook": int(got[0][3].get("hook") or 0), **sc}
    L = [f for a, z, _, r in got for f in r.get("faults") or [] if isinstance(f, dict) and f.get("what") and re.fullmatch(r"\d+", str(f.get("frame"))) and a <= int(f["frame"]) <= z]
    F = [f"frame {f['frame']} ({f.get('rule', '')}): {f['what']}" for f in L if f.get("serious")] + [f"{c} scored {v}, needs {82 if c == 'hook' else 78}" for c, v in sc.items() if v < (82 if c == "hook" else 78)]
    return {"scores": sc, "faults": F, "minor": [f"frame {f['frame']}: {f['what']}" for f in L if not f.get("serious")][:8], "improve": [x for *_, r in got for x in r.get("improve") or []][:8], "verdict": " | ".join(str(r.get("verdict") or "") for *_, r in got)}


def keep_best(s, r):
    """The best reviewed version stays on Drive; when a repair made the film clearly worse, the best one and its faults come back."""
    i, b = s["id"], s["build"]; avg = sum(r["scores"].values()) / 4; best = b.get("best"); drop = best and best["avg"] - avg
    if not best or avg >= best["avg"]:
        pack(i); rclone("copyto", ROOT / "story.tgz", f"{WORK}/{i}/story-best.tgz"); b["best"] = {"avg": avg, "round": b["rounds"], "faults": r["faults"], "minor": r["minor"]}
    elif drop >= 6:
        rclone("copyto", f"{WORK}/{i}/story-best.tgz", ROOT / "best.tgz"); sh("tar", "xzf", ROOT / "best.tgz", "-C", FILM); log(f"the repair made it worse ({avg:.0f} after {best['avg']:.0f}): back to the version of review {best['round']}")
        return best["faults"], best["minor"]
    return r["faults"], r["minor"]


EDIT = re.compile(r"<<<FIND>>>\r?\n(.*?)\r?\n<<<REPLACE>>>\r?\n(.*?)\r?\n?<<<END>>>", re.S)


def edit(src, text):
    """Small exact replacements from an answer: (new source, how many fitted, how many did not)."""
    ok = no = 0
    for a, b in EDIT.findall(text):
        if a.strip() and src.count(a) == 1: src, ok = src.replace(a, b), ok + 1
        else: no += 1
    return src, ok, no


def people(s):
    """What each person looks like, so that nobody is "repaired" into somebody else (a small model made the hero bald, 28 Dec 2026)."""
    return f"WHO IS WHO (never change how a person looks): {s['who']}\n" if s.get("who") else ""


def fix_scenes(s, faults, minor=()):
    """Repairs scene by scene with free models: one request per faulty scene, exact small edits instead of whole files, and a scene that
    no longer builds goes back to what it was (28 Dec 2026: the models never saw the scene files and would have rewritten them blind)."""
    import llm
    i = s["id"]; S = json.loads((FILM / f"3D-leg/films/{i}.json").read_text(encoding="utf-8"))["scenes"]; B = json.loads((vid(i) / "beats.json").read_text(encoding="utf-8"))["lines"]; G, rest = {}, []
    for f in faults:
        m = re.match(r"frame (\d+)", f); hit = [x[0] for x in S if x[1] <= int(m[1]) <= x[2]][:1] if m else [n for n in dict.fromkeys(re.findall(rf"s_{i}_\w+", f)) if (FILM / f"3D-leg/blender/{n}.py").exists()]
        for n in hit: G.setdefault(n, []).append(f)
        if not hit: rest.append(f)
    for f in minor:
        m = re.match(r"frame (\d+)", f); n = next((x[0] for x in S if m and x[1] <= int(m[1]) <= x[2]), None)
        if n in G: G[n].append("(smaller) " + f)
    if not G: G.update({x[0]: [] for x in S} if any("(owner)" in f for f in rest) else {S[0][0]: []})   # a wish of the owner without a time is for every scene
    kit = "\n\n".join(f"----- {n} -----\n" + (FILM / f"3D-leg/blender/{n}").read_text(encoding="utf-8") for n in ("kit.py", "person.py", *(["cricket.py"] if "cricket" in i else []), f"s_{i}_parts.py") if (FILM / f"3D-leg/blender/{n}").exists()); done = 0
    path = lambda n: FILM / f"3D-leg/blender/{n}.py"
    span = lambda n: next(((x[1], x[2]) for x in S if x[0] == n), (0, 0))

    def ask_for(n, err=""):
        (a, z), L = span(n), G[n]
        return f"""You repair ONE Blender 5.3 Python scene of a 3D animated Short. The rest of the film is fine and must stay as it is.
FAULTS A REVIEWER SAW (30 frames = 1 second; this scene is on at frames {a} to {z}):
- """ + "\n- ".join(L + rest) + f"""
{err}
""" + people(s) + """WHAT THE VOICE SAYS IN THIS SCENE:
""" + "\n".join(f"frames {b['from']}-{b['to']}: {b['text']} [planned: {b['see']}]" for b in B if b["to"] >= a and b["from"] <= z) + f"""

Answer with small exact edits only, never the whole file. For each edit:
<<<FIND>>>
(text copied character by character from {n}.py, long enough to occur exactly once)
<<<REPLACE>>>
(the new text)
<<<END>>>
Change only what the faults need: a pose, a time, a position, a size, a face. Keep names, indentation and all other lines. Times in kit functions are seconds (frame / 30). End with one line SUMMARY: what you changed.

THE SCENE FILE {n}.py:
{path(n).read_text(encoding='utf-8')}

THE TOOLKIT IT USES (do not change it):
{kit}"""

    if llm.agent.available():   # it sees what it repairs: builds the scene, draws frames, looks, goes on (2 Jan 2027); a scene that does not build goes back
        was = {n: path(n).read_text(encoding="utf-8") for n in G if path(n).exists()}; log(f"now: preview The agent repairs {len(G)} scenes"); listed = "\n".join(f"{n}.py (frames {span(n)[0]} to {span(n)[1]}):\n- " + "\n- ".join(L) for n, L in G.items())
        said = llm.work(f"""Repair scenes of a 3D animated Short (Blender 5.3 Python, files in `3D-leg/blender/`). Rules: `BUILD_RULES.md` and `QUALITY_BAR.md`. What is told: `story.json`; every word with its frame: `beats.json`. Toolkit, never change it: `3D-leg/blender/kit.py`, `3D-leg/blender/person.py`.
{people(s)}FAULTS A REVIEWER SAW (30 frames = 1 second):
{listed}
{("FOR THE WHOLE FILM:" + chr(10) + chr(10).join(rest)) if rest else ""}
For each scene: draw the frames named above with `bash look.sh <scene> <frame,frame,...>`, look at the sheet with your read tool, repair the cause in the scene file, draw and look again until the fault is gone and nothing else got worse. Build test: `blender -b --factory-startup --python-exit-code 1 -P 3D-leg/blender/<scene>.py -- build`. Change only the scene files named here; keep everything that is fine.""", FILM,
                        check=lambda: (not (q := [n for n in was if sh("blender", "-b", "--factory-startup", "--python-exit-code", 1, "-P", path(n), "--", "build", check=False, timeout=900).returncode]), "these scenes do not build: " + ", ".join(q)), rounds=1)
        bad = [n for n in was if sh("blender", "-b", "--factory-startup", "--python-exit-code", 1, "-P", path(n), "--", "build", check=False, timeout=900).returncode]
        for n in bad: path(n).write_text(was[n], encoding="utf-8", newline="\n"); log(f"{n}: does not build, taken back")
        done = sum(path(n).read_text(encoding="utf-8") != o for n, o in was.items())
        if done: log(f"{done} of {len(G)} scenes repaired by the agent: {said[-160:]}"); return done
    todo, off = dict(G), None
    for k, n in enumerate(G):
        if off: break
        p = path(n); old = p.read_text(encoding="utf-8"); log(f"now: preview Repairing scene {n.rsplit('_', 1)[-1]} ({k + 1} of {len(G)})"); err = ""
        for turn in range(2):
            try: text = llm.ask(ask_for(n, err), "code")
            except llm.Unavailable as e: off = e; break
            new, ok, no = edit(p.read_text(encoding="utf-8"), text); log(f"{n}: {ok} edits fit, {no} did not | {(re.findall(r'SUMMARY:(.+)', text) or [''])[-1].strip()[:200]}")
            if not ok: err = "YOUR LAST EDITS DID NOT FIT: the FIND text must be copied exactly and occur once."; continue
            p.write_text(new, encoding="utf-8", newline="\n"); q = sh("blender", "-b", "--factory-startup", "--python-exit-code", 1, "-P", p, "--", "build", check=False, timeout=900)
            if not q.returncode: done += 1; todo.pop(n); break
            err = "YOUR LAST EDITS BROKE THE SCENE AND WERE TAKEN BACK:\n" + "\n".join([l for l in (q.stdout + q.stderr).splitlines() if re.search(r"Error|line \d+|assert", l)][-6:]); p.write_text(old, encoding="utf-8", newline="\n"); log(f"{n}: does not build, taken back")
    if off:   # what is repaired is kept, the next run does the rest
        b = s["build"]; b["faults"] = [f for L_ in todo.values() for f in L_ if not f.startswith("(smaller)")] + rest; pack(i); save(s); log(f"{done} of {len(G)} scenes repaired and kept"); raise off
    log(f"{done} of {len(G)} scenes repaired"); return done


def build(s):
    i, b = s["id"], s.setdefault("build", {"rounds": 0, "fixes": 0, "faults": []}); total = desk(s); note = "\n\nThe text calls it the working folder: it is the folder you are in."
    if broken(i): b["open"] = True
    if not (FILM / f"3D-leg/films/{i}.json").exists() or b.get("open"):
        s["status"], b["open"] = "building", True; save(s); more = " Part of the work is there already from an earlier session: look at the files s_" + i + "_*.py and carry on." if mine(i) and list((FILM / "3D-leg/blender").glob(f"s_{i}_*.py")) else ""
        tb.claude(prompt("build", id=i, total=total) + note + more, min(170, left() / 60 - 40), tools=BUILD_TOOLS, cwd=FILM); pack(i)
        if not (FILM / f"3D-leg/films/{i}.json").exists(): raise Limit("the scenes are not finished yet, the next run carries on")
        if broken(i): b["open"] = True; save(s); pack(i); raise Limit("a scene list or sound file came out broken, the next run writes it again")
        b["open"] = False; save(s)
    while True:
        if broken(i): b["open"] = True; save(s); pack(i); raise Limit("a scene list or sound file is broken, the next run writes it again")
        log("now: scenes Checking that every scene builds"); bad = checks(i)
        if bad: faults = ["The checks fail:\n" + "\n".join(bad)]
        elif b.get("fix_first") and b["faults"]: faults = b["faults"]
        else:
            if left() < 75 * 60: pack(i); raise Limit("no time left for a preview, the next run carries on")
            __import__("llm").ready()   # no half hour of preview when nobody can review it today
            r = look(s, *preview(s)); b["rounds"] += 1; b["last"] = {**r, "at": now()}; faults = r["faults"]; log(f"review {b['rounds']}: {r['scores']}, {len(faults)} faults: {r['verdict']}")
            if not faults: b["faults"], b["fix_first"] = [], False; save(s); pack(i); return
            faults, b["last"]["minor"] = keep_best(s, r)
        b["faults"], b["fix_first"] = faults, True; save(s); pack(i)
        if b["rounds"] >= MAX_ROUNDS or b["fixes"] >= 20:
            s["status"], s["note"] = "failed", "Not good enough after several rounds: " + "; ".join(faults)[:300]; save(s); raise Limit(s["note"])   # not a bug of the producer: no code repair, the next run starts another film
        if left() < 60 * 60: raise Limit("no time left for another repair, the next run carries on")
        L = b.get("last", {})
        if bad and not re.search(rf"s_{i}_\w+", "\n".join(bad)):   # the fault is in the scene list or the music, which the scene repair never changes
            tb.claude(f"The film '{i}' has a fault in its lists, not in its scenes. Repair `3D-leg/films/{i}.json`, `3D-leg/sound/{i}.json` or `3D-leg/sound/{i}_music.json` (formats: `BUILD_RULES.md`; times: `beats.json`). Change no other file.\n" + "\n".join(bad), cwd=FILM, check=lambda: (not (q := checks(i, False)), "\n".join(q)), rounds=1)
        else: fix_scenes(s, faults, L.get("minor", []))
        b["fix_first"], b["fixes"] = False, b["fixes"] + 1; save(s); pack(i)


# ---------------------------------------------------------------- the run
def pick():
    S = sorted(shelf.stories(STORIES), key=lambda s: s.get("order") or 999)
    for st in ("held", "building", "voiced", "rendering", "scripted"):
        for s in S:
            if s["status"] == st and not shelf.parked(s) and s.get("lane", "a") == LANE and (st != "held" or s.get("build", {}).get("rounds", 0) < MAX_ROUNDS): return s


OPEN = ("scripted", "voiced", "building", "rendering", "held")   # films that are being made


def waiting():
    """Finished films the owner has not approved yet (29 Dec 2026: at 5 or more nothing new is made). APPROVED = ids approved but not posted yet."""
    ok = set(os.environ.get("APPROVED", "").split(",")); return [x[:-4] for x in rclone("lsf", f"{DRIVE}/{SLUG}/queue", check=False).splitlines() if x.endswith(".mp4") and x[:-4] not in ok]


def state(lane=None):
    S = shelf.stories(STORIES); return [s for s in S if s.get("status") in OPEN and not shelf.parked(s) and (s["status"] != "held" or s.get("build", {}).get("rounds", 0) < MAX_ROUNDS) and (lane is None or s.get("lane", "a") == lane)]


def run():
    want = os.environ.get("STORY", "").strip(); n = len(waiting()); log(f"{n} films are not approved yet; at {STOCK} nothing new is made")
    if not want and n >= STOCK: return out(render="false")
    if not want and not pick() and n + len(state()) >= STOCK:
        log(f"{n} not approved and {len(state())} being made: no new film is started"); return out(render="false")
    s = None
    try:
        s = load(want) if want else pick() or script(); i = s["id"]; log(f"film '{i}' ({s['status']})")
        if not s.get("script_ok"): s = approve_script(s)
        if rclone("lsf", f"{WORK}/{i}/story.tgz", check=False).strip(): rclone("copyto", f"{WORK}/{i}/story.tgz", ROOT / "story.tgz"); sh("tar", "xzf", ROOT / "story.tgz", "-C", FILM)
        if s["status"] == "held":
            b = s.setdefault("build", {"rounds": 0, "fixes": 0}); b["faults"], b["fix_first"] = (s.get("qa", {}).get("hi") or {}).get("why", []), True; s["status"] = "building"
        voice(s); desk(s); s["status"] = "voiced" if s["status"] == "scripted" else s["status"]; save(s); captions(s)
        if s["status"] != "rendering":   # a new story.tgz makes every rendered frame out of date, so a film whose render stopped is not packed again
            pack(i); build(s); s["status"] = "rendering"; save(s); pack(i)
        total = json.loads((vid(i) / "beats.json").read_text(encoding="utf-8"))["total"]
        if s.pop("crash", None): save(s)
        report("ok", f"'{s['hi']['title']}': preview passed the review ({s.get('build', {}).get('last', {}).get('scores')}), rendering in full HD")
        out(render="true", id=i, matrix=json.dumps([{"k": f"{k:02d}", "f": ",".join(map(str, range(k, total, SHARDS)))} for k in range(SHARDS)]))
    except (Limit, __import__("llm").Unavailable) as e:   # Unavailable: no free OpenRouter answer left today
        if s and s.pop("crash", None): save(s)
        report("warn", f"'{s['id'] if s else 'new film'}': {e}"); out(render="false")
    except Exception as e:  # noqa: BLE001
        if s and s.get("status") != "failed": save(shelf.crashed(s, e))
        report("error", f"'{s['id'] if s else 'new film'}': {str(e)[:240]}"); out(render="false"); raise


# ---------------------------------------------------------------- after the full HD render
def finish(i, frames):
    s = load(i); total = json.loads((vid(i) / "beats.json").read_text(encoding="utf-8"))["total"]; O = ROOT / "out"; O.mkdir(exist_ok=True)
    miss = [f for f in range(total) if not (Path(frames) / f"{f:05d}.jpg").exists()]; assert not miss, f"{len(miss)} frames are missing: {miss[:8]}"
    sh("npx", "remotion", "render", "src/captions3d/any.tsx", "Cap", "out/cap", "--sequence", "--image-format=png", f"--frames=0-{total - 1}", f"--concurrency={os.cpu_count()}", cwd=CODE, env={"VIDEO": i}); log("subtitles done")
    print(sh(sys.executable, "3D-leg/tools/mix3d.py", i, i, total / 30, ROOT / "mix.wav", cwd=FILM).stdout.strip())
    sh(sys.executable, "3D-leg/tools/compose3d.py", Path(frames).resolve(), CODE / "out/cap", f"0-{total - 1}", ROOT / "mix.wav", O / "film", cwd=FILM, env={"FILM": i}); v = O / "film/film.mp4"; log("film done")
    r = gate(s, str(v)); (O / f"{i}.report.json").write_text(json.dumps(r, ensure_ascii=False, indent=1), encoding="utf-8"); dest = f"{DRIVE}/{SLUG}/{'queue' if r['pass'] else 'held'}"
    B = {b["shot"]: b for b in json.loads((vid(i) / "beats.json").read_text(encoding="utf-8"))["lines"]}; th = s["hi"].get("thumb") or {}; at = min(total / 30 - .2, (B[th["shot"]]["from"] / 30 if th.get("shot") in B else 0) + float(th.get("offset") or .5))
    for name, w in ((f"{i}.jpg", 1080), (f"{i}.sm.jpg", 360)):
        sh("ffmpeg", "-v", "error", "-y", "-ss", at, "-i", v, "-frames:v", 1, "-vf", f"scale={w}:-2", "-q:v", 3, O / name); rclone("copyto", O / name, f"{dest}/{name}")
    rclone("copyto", v, f"{dest}/{i}.mp4"); h = s["hi"]
    post = {"title": h["title"], "description": h["description"] + "\n\n" + " ".join(h["hashtags"]), "hashtags": h["hashtags"], "tags": h["tags"], "comment": h.get("comment"), "format": "film-3d", "score": r["score"], "seconds": r["seconds"], "made_by": "wb3d-cloud", "qa": {"score": r["score"], "scores": r["scores"]}}
    (O / "post.json").write_text(json.dumps(post, ensure_ascii=False, indent=1), encoding="utf-8"); rclone("copyto", O / "post.json", f"{dest}/{i}.post.json")   # last: it tells the posting job the film is complete
    if r["pass"]:
        rclone("delete", f"{DRIVE}/{SLUG}/held", "--include", f"{i}.*", check=False); rclone("purge", f"{WORK}/{i}/frames", "--drive-use-trash=false", check=False)
        rclone("copyto", f"{WORK}/{i}/story.tgz", f"{DRIVE}/_engine/library3d/{i}.tgz")   # its places and props are there for the next films
    report("ok" if r["pass"] else "warn", f"'{h['title']}': " + (f"passed the gate with {r['score']}, waiting for your OK" if r["pass"] else "held by the gate: " + "; ".join(r["why"])[:200]))


def gate(s, v):
    """Measured on every frame + two independent reviewers who look at the finished film."""
    import tempfile
    vq = tg.vq; dur = float(vq.probe(v)["format"]["duration"]); text = " ".join(l["text"] for l in s["hi"]["lines"])
    m = {"file": vq.check_spec(vq.probe(v), False), "loudness": vq.check_loudness(v), "dead air": vq.check_silence(v), "voice": tg.check_voice(v, text, "hi", s["hi"].get("sounds")), "black screens": vq.check_black(v), "frozen picture": vq.check_frozen(v), "first 2 s move": vq.check_hook_motion(v, dur)}
    m = {k: {"status": a, "note": b} for k, (a, b) in m.items()}; [print(f"{x['status']:5} {k}: {x['note']}", flush=True) for k, x in m.items()]; V = []; C = ("hook", "story", "retention", "picture", "detail", "sound", "subtitles")
    for _ in range(2):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp); tg.tiles(v, d / "hook.jpg", 0, .2, 12, 4); sheets, t = [], 0.0
            while t < dur - .3: a = max(0.0, min(t, dur - 2.4)); n = min(6, max(1, int((dur - a) / .6))); sheets.append(f"sheet{len(sheets) + 1}.jpg"); tg.tiles(v, d / sheets[-1], round(a, 2), .6, n, 3); t += 3.6
            r = tg.claude(f"""You are the final reviewer of a 3D animated Shorts channel. Decide if this film may be shown to its owner.
Look with Read at hook.jpg (first 2.4 s, every 0.2 s), then {', '.join(sheets)} (the whole film, every 0.6 s; the time is stamped on each picture).
{people(s)}A wipe, a dissolve or a whip of the camera is meant: one blurred or double frame at a change of shot is no fault, several in a row are.
THE QUALITY BAR:
{(HOME / 'QUALITY_BAR.md').read_text(encoding='utf-8')}
TITLE: {s['hi']['title']}
SPOKEN WORDS (subtitles show the same words, one after the other):
{chr(10).join(l['text'] for l in s['hi']['lines'])}
MEASURED (you cannot hear; use it for the sound score): {json.dumps(m, ensure_ascii=False)}
Score 0-100: hook, story, retention (would a scrolling viewer stay to the last second? Look for a stretch over 2 s in which nothing new happens, a payoff given away early, a weak second 5 to 12, a slow end), picture, detail, sound, subtitles. 90 outstanding, 80 as good as a channel with millions of views, 70 visible weaknesses. Motion blur and half-drawn subtitle words are style, not faults. "serious" = breaks a hard rule or a normal viewer notices and dislikes it. Honest, no invented faults.
JSON only: {{"hook":0,"story":0,"retention":0,"picture":0,"detail":0,"sound":0,"subtitles":0,"verdict":"one sentence","faults":[{{"t":0.0,"serious":true,"rule":"P2","what":"..."}}],"improve":["..."]}}""", d, timeout=1500)
            sr = [f for f in r.get("faults", []) if f.get("serious")][:6]
            for n, f in enumerate(sr):
                for j, o in enumerate((-.2, 0, .2)): tg.ff("-ss", max(0, min(dur - .1, float(f["t"]) + o)), "-i", v, "-frames:v", 1, "-vf", "scale=720:-2", "-q:v", 3, d / f"f{n}_{j}.jpg")
            if sr:
                q = tg.claude("Faults reported from small pictures of a Short. For each, Read its three large frames (f<number>_0, _1, _2.jpg) and decide if it is really there and a normal viewer would notice it.\n" + "\n".join(f"{n}: at {f['t']} s: {f['what']}" for n, f in enumerate(sr)) + '\nJSON only: {"confirmed":[numbers]}', d); ok = {int(x) for x in q.get("confirmed", [])}
                for n, f in enumerate(sr): f["confirmed"] = n in ok
            V.append(r)
    sc = {c: round(sum(int(r.get(c, 0)) for r in V) / 2) for c in C}; avg = round(sum(sc.values()) / len(C)); F = [f for r in V for f in r.get("faults", [])]
    why = [f"{k}: {x['note']}" for k, x in m.items() if x["status"] == "FAIL"] + [f"{f['t']} s: {f['what']}" for f in F if f.get("confirmed")] + [f"{c} scored {x}, needs 75" for c, x in sc.items() if x < 75] + ([f"average {avg}, needs 80"] if avg < 80 else [])
    owner = bool(s.get("owner_approved")); stop = [w for w in why if w.startswith(("file:", "loudness:", "voice:", "black screens:"))] if owner else why   # he chose this version himself: only a broken file stops it
    print(f"{'PASS' if not stop else 'HELD'} average {avg} {sc}\n" + "\n".join("  - " + w for w in why)); w = min(V, key=lambda r: sum(int(r.get(c, 0)) for c in C))
    return {"score": avg, "pass": not stop, "owner_approved": owner, "scores": sc, "why": why, "verdict": w.get("verdict"), "improve": w.get("improve", []), "faults": F, "measured": m, "seconds": round(dur, 2)}


def save_report(f):
    r = json.loads(Path(f).read_text(encoding="utf-8")); s = load(Path(f).name.split(".")[0]); r["at"] = now(); s.setdefault("qa", {})["hi"] = r; s["status"] = "queued" if r["pass"] else "held"; save(s)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); a = sys.argv
    if a[1] == "run": run()
    elif a[1] == "check": b = checks(a[2]); print("\n".join(b) or "ALL CHECKS PASS"); sys.exit(bool(b))
    elif a[1] == "finish": finish(a[2], a[3])
    elif a[1] == "save": save_report(a[2])
