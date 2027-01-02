"""Makes one ToonMan story from idea to "ready to render", in the cloud (.github/workflows/toon.yml). No laptop, no person.

    python toonman/build.py run            pick the channel's next story (TOON_LANG = en or hi) and take it as far as it can go
    python toonman/build.py check <id>     cues + the engine's own checks (used by the scene builder)
    python toonman/build.py cues <id>      (used by the scene builder) check cues.json, write cues.ts

Stages kept in the story file: scripted -> voiced -> building -> rendering -> queued (or held -> building again).
Each stage's work is saved on Drive (_work/<id>/), so a run that stops is continued by the next one and a voice is
never paid for twice. The full HD render starts only after a strict reviewer has passed a full preview.
"""
import datetime as dt, hashlib, json, math, os, re, shutil, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TM, STORIES, CODE = ROOT / "toonman", ROOT / "toonman" / "stories", ROOT / "code"
sys.path[:0] = [str(TM), str(ROOT / "tools"), str(ROOT / "tools" / "voices")]
import shelf
import brain   # first: it takes the Kaggle key out of the environment
from score import langs  # noqa: E402
DRIVE = "gdrive:YoutubeAutomation/StudioShorts"
SLUG = {"en": "toonman-explains", "hi": "toonman-explains-hindi"}
VOICE = {"en": ("AIA-64WK-HKJE-3DC3", "en-US"), "hi": ("AIA-58TP-ZDZK-V752", "hi-IN")}   # locked by the owner: Brian V2, Bunty V2
STOCK = int(os.environ.get("STOCK", "4"))           # finished videos to keep waiting per channel
CHUNKS = int(os.environ.get("CHUNKS", "9"))         # render machines per language (2 x 9 + posting job <= 20)
LANG = os.environ.get("TOON_LANG") or "hi"          # the channel this run works for
MAX_ROUNDS = 6                                      # reviews a story may need before it waits for a person
T0, BUDGET = time.monotonic(), float(os.environ.get("BUDGET_MIN", "320")) * 60
TOOLS = "Read,Write,Edit,Glob,Grep,Bash(python:*),Bash(python3:*),Bash(node:*),Bash(npx:*),Bash(ffmpeg:*),Bash(ffprobe:*),Bash(bash tools/shots.sh:*),Bash(ls:*),Bash(cat:*),Bash(cd:*),Bash(mkdir:*),Bash(cp:*),Bash(grep:*),Bash(sed:*)"
left = lambda: BUDGET - (time.monotonic() - T0)
now = lambda: dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def log(m):
    print(f"[{(time.monotonic() - T0) / 60:5.1f} min] {m}", flush=True)
    try:   # the dashboard's Production tab (tools/timeline.py); never disturbs the work
        __import__("timeline").live(str(m))
    except Exception:  # noqa: BLE001
        pass


def sh(*a, cwd=ROOT, check=True, env=None, timeout=None):
    p = subprocess.run([str(x) for x in a], cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout,
                       env={**os.environ, **(env or {})})
    if check and p.returncode:
        raise RuntimeError(f"{' '.join(map(str, a))[:140]} -> {p.returncode}: {(p.stdout + p.stderr)[-1500:]}")
    return p


def rclone(*a, check=True):
    return sh("rclone", *a, "--retries", "5", "--timeout", "300s", check=check).stdout


def load(i):
    return json.loads((STORIES / f"{i}.json").read_text(encoding="utf-8"))


def save(s):
    s["updated"] = now()
    (STORIES / f"{s['id']}.json").write_text(json.dumps(s, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    from score import rebuild
    rebuild()


def report(status, msg):
    """One line on the dashboard's Pipeline page (the posting job copies _studio_runs.json)."""
    log(f"{status}: {msg}")
    f = f"{DRIVE}/_studio_runs.json"
    try:
        runs = json.loads(rclone("cat", f, check=False) or "[]")
    except ValueError:
        runs = []
    runs.insert(0, {"at": now(), "status": status, "message": msg[:300], "run": os.environ.get("GITHUB_RUN_ID", "")})
    p = ROOT / "_runs.json"; p.write_text(json.dumps(runs[:40], ensure_ascii=False), encoding="utf-8")
    rclone("copyto", p, f, check=False); p.unlink()


class Limit(RuntimeError):
    """No free AI right now (today's free requests used up or kept for other jobs): not the story's fault, the next run carries on."""


FROM_VOICE = ("timeline.ts", "captions.ts", "cues.ts", "voice.key", "words.json", "script.txt", "tsconfig.json")   # made by this file; an answer never replaces them


def claude(prompt, minutes=None, tools=TOOLS, cwd=ROOT, check=None, rounds=1):
    """The writer/builder: a free OpenRouter model (tools/llm.py), owner's rule of 28 Dec 2026: nothing on the Claude plan.
    The whole job goes in ONE request (every file it needs in, every file it writes back in full); `check` runs free after
    it and only a failure costs another request. A task that searches the web gets Wikipedia notes first (one request).
    The name stays `claude` because wb3d/make.py calls it; `minutes` is kept for those calls and no longer used."""
    import llm
    made = {f: f.read_bytes() for n in ("timeline.ts", "captions.ts", "voice.key") for f in CODE.glob(f"src/videos/*/{n}")} if Path(cwd) == CODE else {}
    try:
        return llm.work(prompt, cwd, role="code" if Path(cwd) != ROOT else "write", gemini_first=Path(cwd) == CODE,   # scene building
                         research_first="WebSearch" in tools,
                        check=check, rounds=rounds, keep=FROM_VOICE if Path(cwd) == CODE else ())
    except llm.Unavailable as e:
        raise Limit(str(e)) from e
    finally:
        for f, b in made.items():   # generated from the voice: an answer that rewrote one broke every later run (1 Jan 2027)
            f.write_bytes(b)


# ---------------------------------------------------------------- cues: one scene source for two voices
norm = lambda s: re.sub(r"[\s\"'“”‘’,.?!;:।…\-—()]", "", s.lower())


def tl(st):
    t = (Path(st) / "timeline.ts").read_text(encoding="utf-8")
    g = lambda k, pat: json.loads(re.search(rf"{k}[^=]*= ({pat});", t, re.S).group(1))
    return g("SHOT_REAL", r"\{.*?\}"), g("WORDS_REAL", r"\[.*?\]"), int(re.search(r"OLD_TOTAL = (\d+)", t).group(1))


def cue_times(st, lang):
    shots, words, total = tl(st); order = sorted(shots.items(), key=lambda x: x[1]); out = {}
    for name, d in json.loads((Path(st) / "cues.json").read_text(encoding="utf-8")).items():
        shot, word = d[lang][:2]
        if shot not in shots:
            raise SystemExit(f"cue '{name}' ({lang}): no shot '{shot}'. Shots: {', '.join(k for k, _ in order)}")
        a = shots[shot]; b = next((t for _, t in order if t > a), 1e9)
        inside = [w for w in words if a - .01 <= w[1] < b - .01]
        hit = [w[1] for w in inside if norm(w[0]) == norm(word)]
        if not hit:
            raise SystemExit(f"cue '{name}' ({lang}): '{word}' is not said in shot '{shot}'. Words there: {' '.join(w[0] for w in inside)}")
        out[name] = hit[(d[lang][2] if len(d[lang]) > 2 else 1) - 1]
    return out


def cues(i):
    for lang in langs(load(i)):
        st = CODE / f"src/videos/{i}_{lang}"
        t = cue_times(st, lang)
        (st / "cues.ts").write_text("// GENERATED by toonman/build.py cues: seconds of each named moment in this language\n"
                                    f"export const ID = '{i}_{lang}';\nconst T: Record<string, number> = {json.dumps(t)};\n"
                                    "export const CUE = (n: string) => { if (!(n in T)) throw new Error('unknown cue ' + n); return T[n]; };\n", encoding="utf-8")
        shots = tl(st)[0]
        for s, at, off, name, g, _ in json.loads((st / "sfx.json").read_text(encoding="utf-8")) if (st / "sfx.json").exists() else []:
            from mix import SYNTH
            if s not in shots or (at and at[1:] not in t) or not (name in SYNTH or (CODE / f"public/sfx/{name}.wav").exists()):
                raise SystemExit(f"sfx.json: check shot '{s}', cue '{at}', sound '{name}'")
        print(f"{i}_{lang}: {len(t)} cues ok")


# ---------------------------------------------------------------- voice
def plain(lines):
    """The owner's favourite voice (Onoda, 23 Dec 2026) was sent as plain sentences, one per line: no emotion tags, no
    <break> codes, no exclamation marks. Tags and "!" made the same speaker sound forced (188 Hz, 14 semitones of swing
    against 138 Hz and 12). Pauses come from full stops, commas and "..." only."""
    t = "\n".join(re.sub(r"\s*\[[a-z ]+\]\s*|<[^>]*>", " ", l["text"]).replace("…", "...").strip() for l in lines)
    t = re.sub(r"(?<=[\u0900-\u097f])!", "।", t).replace("!", ".")
    return re.sub(r"[ \t]+", " ", t)


def swing(mp3):
    """How theatrical a voice is: pitch range (10-90 %) in semitones. Onoda 12.0, the rejected train voices 14.0 to 16.3."""
    import numpy as np
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout, np.int16).astype(float) / 32768
    f = []
    for i in range(0, len(x) - 800, 320):
        w = x[i:i + 800] - x[i:i + 800].mean()
        if np.sqrt((w ** 2).mean()) < .02:
            continue
        a = np.correlate(w, w, "full")[799:]; k = 40 + int(np.argmax(a[40:230]))
        if a[k] > .45 * a[0]:
            f.append(16000 / k)
    s = 12 * np.log2(np.array(f)); return float(np.percentile(s, 90) - np.percentile(s, 10))


def voice(s, lang):
    i, st = s["id"], CODE / f"src/videos/{s['id']}_{lang}"; pub = CODE / f"public/{s['id']}_{lang}"
    st.mkdir(parents=True, exist_ok=True); pub.mkdir(parents=True, exist_ok=True)
    lines = s[lang]["lines"]
    spoken = plain(lines)
    vid, code = VOICE[lang]; key = hashlib.sha1((vid + spoken).encode()).hexdigest()[:10]
    mp3, far = pub / "voice.mp3", f"{DRIVE}/_work/{i}/voice.{lang}.{key}.mp3"
    if (st / "timeline.ts").exists() and (st / "voice.key").exists() and (st / "voice.key").read_text() == key:
        try:
            tl(st)
            if why := untimed(st): raise ValueError(why)
            (st / "captions.ts").write_text(captions([w for w in " ".join(l["text"] for l in lines).split() if w.strip(__import__("aiawaaz_tts").PUNCT)], lang), encoding="utf-8"); return
        except (ValueError, AttributeError) as e:   # a broken timeline is made again from the kept voice
            log(f"voice {lang}: timeline.ts is broken ({e}), making it again")
    mp3.unlink(missing_ok=True); rclone("copyto", far, mp3, check=False)
    if not mp3.exists():
        from aiawaaz_tts import synth_mcp
        takes = []
        for n in (1, 2):   # a take that still sounds acted gets one more try, the calmer of the two is kept
            t = mp3.with_suffix(f".{n}.mp3"); synth_mcp(spoken, str(t), vid, "v2", code); takes.append((swing(t), t))
            log(f"voice {lang}: {len(spoken)} characters, take {n} swings {takes[-1][0]:.1f} semitones")
            if takes[-1][0] <= 13.2:
                break
        shutil.copy2(min(takes)[1], mp3); rclone("copyto", mp3, far)
        for _, t in takes:
            t.unlink()
        s.setdefault("voice_characters", {})[lang] = len(spoken) * len(takes)
    wav = pub / "voice.wav"
    sh("ffmpeg", "-v", "error", "-y", "-i", mp3, "-af", "loudnorm=I=-16:TP=-2:LRA=11", "-ar", 48000, "-ac", 1, "-c:a", "pcm_s16le", wav)
    # word times: Whisper hears the voice, the words keep the script's spelling; sentence starts lock to the real pauses
    from aiawaaz_tts import align_whisper, PUNCT
    text = " ".join(l["text"] for l in lines); toks = [w for w in text.split() if w.strip(PUNCT)]
    from english import heard
    W = align_whisper(str(mp3), heard(text, s[lang].get("sounds")) if lang == "hi" else text, lang)
    assert len(W) == len(toks), (len(W), len(toks))
    d = CODE / "data" / f"{i}_{lang}"; d.mkdir(parents=True, exist_ok=True)
    (d / "words.json").write_text(json.dumps([dict(x, w=t) for x, t in zip(W, toks)], ensure_ascii=False), encoding="utf-8")
    (d / "script.txt").write_text(" ".join(f"[{l['shot']}] " + " ".join(w for w in l["text"].split() if w.strip(PUNCT)) for l in lines), encoding="utf-8")
    snap = d / "snap.py"; src = (CODE / "tools/snap_words.py").read_text(encoding="utf-8").replace("[।!?]", "[।!?.…]"); snap.write_text(src, encoding="utf-8")
    before = (d / "words.json").read_text(encoding="utf-8")
    if sh(sys.executable, snap, wav, d / "script.txt", d / "words.json", check=False).returncode:
        (d / "words.json").write_text(before, encoding="utf-8"); log(f"voice {lang}: pauses not matched, keeping Whisper's times")
    elif why := unsnapped(before, (d / "words.json").read_text(encoding="utf-8")):
        (d / "words.json").write_text(before, encoding="utf-8"); log(f"voice {lang}: snapping to the pauses went wrong ({why}), keeping Whisper's times")
    sh(sys.executable, CODE / "src/engine/tools/timeline.py", d / "script.txt", d / "words.json", wav, st / "timeline.ts")
    (st / "captions.ts").write_text(captions(toks, lang), encoding="utf-8")
    if why := untimed(st): raise RuntimeError(f"voice {lang}: the word times are wrong: {why}")   # never build a film on them
    (st / "voice.key").write_text(key)
    log(f"voice {lang}: {tl(st)[2] / 30:.1f} s, {len(toks)} words")


def unsnapped(before, after):
    """Why the snapped word times are worse than the recogniser's own: with fewer clear pauses than sentences the snap tool put every sentence
    on the same pause (cutrope, 69 of 95 words at 1.826 s; found 2 Jan 2027). The recogniser is rarely more than half a second off."""
    a, b = json.loads(before), json.loads(after); same = sum(y["s"] <= x["s"] for x, y in zip(b, b[1:])); far = max((abs(x["s"] - y["s"]) for x, y in zip(a, b)), default=0)
    return f"{same} words start together" if same > max(2, len(b) // 20) else f"a word moved by {far:.1f} s" if far > 1.5 else ""


def untimed(st):
    """Why the word times cannot be right: in 'cutrope' 69 of 95 words started at the same moment (an answer had rewritten them)."""
    W, total = tl(st)[1:]; s = [w[1] for w in W]; same = sum(b <= a for a, b in zip(s, s[1:]))
    if same > max(2, len(W) // 20): return f"{same} of {len(W)} words start together"
    if abs(W[-1][2] - total / 30) > 2.5: return f"the last word ends at {W[-1][2]} s, the film at {total / 30:.1f} s"


SMALL = set("the a an of to in on at and or but is are was it its it's that this so then with for from who you your he she they we i just very no not "
            "का के की को से में पर है हैं था थे थी और तो ये वो ही भी ने एक जो कर हो गए गया गई रहा रही लिए अब फिर पूरी मत".split())


def captions(toks, lang):
    """Frames of 1-4 words, broken at punctuation; the longest meaningful word (or a number) is the big lime one."""
    fr, cur = [], []
    for w in toks:
        cur.append(w)
        if re.search(r"[,.!?।…]$", w) or len(cur) == 4 or len(" ".join(cur)) > 20:
            fr.append(cur); cur = []
    if cur:
        fr.append(cur)
    k = 1
    while k < len(fr):   # no lonely small word at the end of a sentence
        if len(fr[k]) == 1 and len(norm(fr[k][0])) < 4 and len(fr[k - 1]) < 4 and not re.search(r"[.!?।]$", fr[k - 1][-1]):
            fr[k - 1] += fr.pop(k)
        else:
            k += 1
    out = []
    for f in fr:
        key = max(range(len(f)), key=lambda j: (bool(re.search(r"\d", f[j])), norm(f[j]) not in SMALL, len(norm(f[j]))))
        out.append(" ".join(f"*{w}*" if j == key else w for j, w in enumerate(f)))
    return ("// GENERATED by toonman/build.py: one frame per line, spoken order. *word* = the big lime keyword.\n"
            f"export const FRAMES = {json.dumps(out, ensure_ascii=False)};\n"
            "export const show = (w: string) => w.replace(/[*।,.…\"\\u201c\\u201d]/g, '');\n")


# ---------------------------------------------------------------- pictures
def engine():
    if not (CODE / "package.json").exists():
        mine = f"engine.{LANG}.tgz" if rclone("lsf", f"{DRIVE}/_engine/engine.{LANG}.tgz", check=False).strip() else "engine.tgz"   # engine.tgz: the common start
        rclone("copyto", f"{DRIVE}/_engine/{mine}", ROOT / "engine.tgz"); CODE.mkdir(exist_ok=True)
        sh("tar", "xzf", ROOT / "engine.tgz", "-C", CODE)
    if not (CODE / "node_modules").exists():
        sh("npm", "ci", "--no-audit", "--no-fund", cwd=CODE); sh("npx", "remotion", "browser", "ensure", cwd=CODE)


def listen(s):
    """A listener who knows nothing of the story hears every line in one voice, without quote marks, and names the ones that
    sound like a character talking or don't follow from the line before (owner, 25 Dec 2026). Up to two rewrites."""
    import gate
    from score import score
    L = langs(s)[0]; f = f"toonman/stories/{s['id']}.json"
    for n in range(3):
        words = "\n".join(f"{l['shot']}: " + re.sub(r"[\"“”]", "", l["text"]) for l in s[L]["lines"])
        r = gate.claude(prompt("listen", s, words=words), ROOT); bad = r.get("bad", [])
        log(f"listener {n + 1}: {len(bad)} line(s): {bad}"[:900])
        if not bad or (n == 2 and not [b for b in bad if b.get("rule") in (1, 2, None)]):   # after two rewrites only a second speaker or a nameless "he" stops a story
            s["listened"] = now(); return s
        if n < 2:
            claude(f"A listener heard the story in `{f}` read by ONE voice and got stuck here: {json.dumps(bad, ensure_ascii=False)}. Rewrite those lines (and their neighbours when the flow "
                   f"needs it) by the rules in toonman/prompts/write.md, keep the `shot` names, the facts and the hook in `hooks[pick]` equal to line 1. Then run `python toonman/score.py {f}` until it passes. Change only that file.", check=[sys.executable, "toonman/score.py", f])
            s = load(s["id"]); under = score(s)[L]["under"]
            if under:
                raise RuntimeError(f"script under the bar after the listener's rewrite: {under}")
    raise RuntimeError(f"the script still sounds like more than one speaker: {bad}"[:400])


def pack(i):
    """The story's sources and new library parts, for the render machines and the next run."""
    sh("tar", "czf", ROOT / "story.tgz", "--exclude=node_modules", "--exclude=out", "--exclude=public/07_leaking_pot", "package.json", "package-lock.json", "tsconfig.json",
       "remotion.config.ts", "CODE_README.md", "references", "src", "tools", "public", "data", cwd=CODE)
    rclone("copyto", ROOT / "story.tgz", f"{DRIVE}/_work/{i}/story.tgz")


def unpack(i):
    if rclone("lsf", f"{DRIVE}/_work/{i}/story.tgz", check=False).strip():
        rclone("copyto", f"{DRIVE}/_work/{i}/story.tgz", ROOT / "story.tgz"); sh("tar", "xzf", ROOT / "story.tgz", "-C", CODE); return True


def reason(out):
    """What went wrong, without the stack: until 2 Jan 2027 only the last 900 letters went back, which are never the message,
    so the models repaired three films blind (10, 12 and 3 times)."""
    L = [l for l in out.splitlines() if l.strip()]
    say = [l[:400] for l in L if not re.match(r"\s*(at |node:|Node\.js|\^|\}|triggerUncaught|throw )", l) and "node_modules" not in l]
    return "\n".join([*say[:14], *[l.strip()[:200] for l in L if re.match(r"\s*at .*/src/", l)][:3]])


def contract(v):
    """Everything in the story's files that does not fit the engine, at once: exports it reads and does not find, then the type errors."""
    st, std, out, need = CODE / f"src/videos/{v}", CODE / "src/videos/07_leaking_pot", [], {}
    for f in [*(CODE / "src/engine").rglob("*.ts*"), *(CODE / "src").glob("*.ts*")]:
        for names, mod in re.findall(r"import \{([^}]*)\} from '@story/(\w+)'", f.read_text(encoding="utf-8", errors="replace")):
            need.setdefault(mod, set()).update(n.split(" as ")[0].strip() for n in names.split(",") if n.strip() and not n.strip().startswith("type "))
    src = lambda d, m: next(((d / f"{m}{x}").read_text(encoding="utf-8", errors="replace") for x in (".ts", ".tsx") if (d / f"{m}{x}").exists()), None)
    has = lambda t, n: bool(re.search(rf"export (?:const|let|function|class|type) [^\n]*?\b{n}\b|export \{{[^}}]*\b{n}\b|export \* from", t))
    for mod, names in sorted(need.items()):
        good, mine = src(std, mod), src(st, mod)
        if good is None or mod == "timeline": continue
        if mine is None: out.append(f"{mod}.ts is missing; the engine reads from it: {', '.join(sorted(names))}"); continue
        for n in sorted(names):
            if has(good, n) and not has(mine, n):
                line = next((l for l in good.splitlines() if re.search(rf"export .*\b{n}\b", l)), "")
                out.append(f"{mod}.ts must export `{n}`, it does not. In the approved film 07_leaking_pot: {line[:260]}")
    p = sh("npx", "tsc", "--noEmit", "-p", f"src/videos/{v}/tsconfig.json", cwd=CODE, check=False, timeout=600)
    noise = re.compile(r"IntrinsicElements|error TS(7\d{3}|6\d{3})")   # the approved film has these too
    out += [l[:300].replace("error TS", "TS") for l in p.stdout.splitlines() if l.startswith(f"src/videos/{v}/") and not noise.search(l)][:25]
    return out


def house(v):
    """The channel's fixed look, which the engine does not check: the big lime keyword with the small words around it (whiteroof passed every gate with
    small white subtitles, 2 Jan 2027)."""
    src = "\n".join(p.read_text(encoding="utf-8", errors="replace") for p in (CODE / f"src/videos/{v}").glob("*.tsx")); out = []
    if not ("#d6f73a" in src.lower() and "FRAMES" in src and "show(" in src):
        out.append("set.tsx: the subtitles are not in the channel's style. Copy `Fr`, `TL`, `LIME`, `SH` and the whole `Caption` component unchanged from src/videos/07_leaking_pot/set.tsx (big lime keyword, small white words around it) and render that Caption")
    return out


def checks(i):
    """The engine's own gates: feet on the floor, faces in frame, cuts on whole frames."""
    bad = []
    bad += [x for lang in langs(load(i)) for x in house(f"{i}_{lang}")]
    for lang in langs(load(i)):
        shutil.copy(CODE / "src/videos/07_leaking_pot/tsconfig.json", CODE / f"src/videos/{i}_{lang}/tsconfig.json")   # the same for every film; a wrong one stopped whiteroof (2 Jan 2027)
        for c in ("gates", "check_cuts"):
            p = sh("npx", "tsx", "--tsconfig", f"src/videos/{i}_{lang}/tsconfig.json", f"src/engine/check/{c}.ts", cwd=CODE, check=False, env={"VIDEO": f"{i}_{lang}"})
            if p.returncode:
                bad.append(f"{c} {lang}: " + "\n".join([l for l in p.stdout.splitlines() if "FAIL" in l][:12] or [reason(p.stdout + p.stderr)]))
                if c == "gates" and "FAIL" not in p.stdout:   # the film does not even start: name everything that does not fit
                    bad += contract(f"{i}_{lang}")
    return bad


def preview(s, lang):
    """The whole film small (540x960), with its real sound, looked at by the same reviewer that guards the queue."""
    import gate
    i = s["id"]; out = CODE / "out"; out.mkdir(exist_ok=True); raw, mp4 = out / "raw.mp4", out / f"preview_{lang}.mp4"; raw.unlink(missing_ok=True)
    t = time.monotonic()
    sh("npx", "remotion", "render", "src/index.ts", "Preview", raw, "--muted", "--codec", "h264", "--crf", 16, "--concurrency", os.cpu_count(), "--timeout", 400000,
       cwd=CODE, env={"VIDEO": f"{i}_{lang}", "REMOTION_LOOK": "full", "REMOTION_GL": "swangle"}, timeout=100 * 60)
    log(f"preview {lang} rendered in {(time.monotonic() - t) / 60:.0f} min")
    sh(sys.executable, TM / "mix.py", CODE, i, lang)
    sh("ffmpeg", "-v", "error", "-y", "-i", raw, "-i", CODE / f"public/{i}_{lang}/mix.wav", "-c:v", "copy", "-c:a", "aac", "-shortest", mp4)
    rclone("copyto", mp4, f"{DRIVE}/_work/{i}/preview_{lang}.mp4", check=False)
    try:   # every preview stays: its video for the owner to watch at once, and the scenes as they were, so that he can still choose it later
        import timeline
        v = now().replace("-", "").replace(":", ""); far = f"{DRIVE}/_work/{i}/versions/{v}"; pack(i); rclone("copyto", ROOT / "story.tgz", f"{far}.tgz"); rclone("copyto", mp4, f"{far}.{lang}.mp4")
        log(f"preview kept as {v}"); timeline.keep("preview", f"{far}.{lang}.mp4", v, lang); timeline.keep("version", f"{far}.tgz", v)
    except Exception as e:  # noqa: BLE001
        log(f"the preview video could not be kept: {str(e)[:160]}")
    rv = CODE / "review"; shutil.rmtree(rv, ignore_errors=True); rv.mkdir()
    dur = tl(CODE / f"src/videos/{i}_{lang}")[2] / 30
    m = {k: {"status": a, "note": b} for k, (a, b) in {"frozen picture": gate.vq.check_frozen(str(mp4)), "black screens": gate.vq.check_black(str(mp4)),
                                                       "first 2 s move": gate.vq.check_hook_motion(str(mp4), dur), "cuts": gate.vq.check_cuts(str(mp4), dur, True)[:2]}.items()}
    r = gate.look(str(mp4), dur, s, lang, m, rv)
    sc = {c: int(r.get(c, 0)) for c in gate.CATS if c != "sound"}
    faults = [f"{k}: {v['note']}" for k, v in m.items() if v["status"] == "FAIL"]
    faults += [f"at {f['t']} s ({f.get('rule', '')}): {f['what']}" for f in r.get("faults", []) if f.get("confirmed")]
    faults += [f"{c} scored {v}, needs {85 if c == 'hook' else gate.MIN_CAT}" for c, v in sc.items() if v < (85 if c == "hook" else gate.MIN_CAT)]
    return {"scores": sc, "faults": faults, "minor": [f"at {f['t']} s: {f['what']}" for f in r.get("faults", []) if not f.get("confirmed")][:8],
            "improve": r.get("improve", []), "verdict": r.get("verdict")}


def prompt(name, s, **kw):
    t = (TM / "prompts" / f"{name}.md").read_text(encoding="utf-8")
    lang = langs(s)[0] if s else LANG
    for k, v in {"id": s["id"] if s else "", "L": lang, "language": {"en": "English", "hi": "Hindi"}[lang], **kw}.items():
        t = t.replace("{" + k + "}", v)
    return t


def desk(s):
    """What the builder reads, next to the engine, so it works from one folder."""
    (CODE / "story.json").write_text(json.dumps({k: s[k] for k in ("id", "topic", "facts", *langs(s)) if k in s}, ensure_ascii=False, indent=1), encoding="utf-8")
    shutil.copy2(TM / "QUALITY_BAR.md", CODE / "QUALITY_BAR.md")
    (CODE / "BUILD_RULES.md").write_text(prompt("build", s), encoding="utf-8")


HERE = "\n\nYour working folder IS the engine folder that the text calls `code/`: drop that prefix (`src/videos/...`, `references/...`, `public/...`). story.json, QUALITY_BAR.md and BUILD_RULES.md are in it."


def build(s):
    i, L = s["id"], langs(s)[0]; b = s.setdefault("build", {"rounds": 0, "faults": []}); desk(s)
    if not (CODE / f"src/videos/{i}_{L}/takes.ts").exists():
        s["status"] = "building"; save(s)
        claude(prompt("build", s) + HERE, cwd=CODE, check=[sys.executable, TM / "build.py", "check", i], rounds=2); pack(i)
        if not (CODE / f"src/videos/{i}_{L}/takes.ts").exists():
            raise Limit("the scene isn't finished yet, the next run carries on")
    while True:
        try:
            cues(i); bad = checks(i)
        except (SystemExit, ValueError, KeyError, OSError) as e:   # a file the model wrote can be broken: that is a fault to repair
            bad = [str(e) or type(e).__name__]
        if bad:
            faults = ["The engine's checks fail:\n" + "\n".join(bad)] + (b["faults"] if b.get("fix_first") and not str(b["faults"][:1]).startswith("[\"The engine's") else [])
        elif b["faults"] and b.get("fix_first"):
            faults = b["faults"]
        else:
            if left() < 45 * 60:
                pack(i); raise Limit("no time left for a preview, the next run carries on")
            r = preview(s, L); b["rounds"] += 1; b["last"] = {**r, "at": now()}; faults = r["faults"]
            log(f"review {b['rounds']}: {r['scores']} faults: {len(faults)}: {r['verdict']}")
            if not faults:
                b["faults"] = []; save(s); pack(i); return
        b["faults"], b["fix_first"] = faults, True; save(s); pack(i)
        if b["rounds"] >= MAX_ROUNDS or b.get("fixes", 0) >= 12:
            s["status"], s["note"] = "failed", "Not good enough after several rounds: " + "; ".join(faults)[:300]; save(s)
            raise RuntimeError(s["note"])
        if left() < 70 * 60:
            raise Limit("no time left for another repair, the next run carries on")
        extra = b.get("last", {})
        if bad:   # code that does not run: a small request with the working example beside it, not the whole direction again
            v, w = f"src/videos/{i}_{L}", "src/videos/07_leaking_pot"
            claude(f"The film in `{v}/` does not run in the engine yet. Repair the code of its files; keep the story, the places and the actions as they are. Compare every file with the same file of the approved film and use exactly its "
                   f"export names, types and data shapes: `{w}/solids.ts` `{w}/takes.ts` `{w}/stage.ts` `{w}/world.ts` `{w}/look.ts` `{w}/set.tsx` `src/engine/camera/takes_api.ts` `src/engine/check/gates.ts`. "
                   "timeline.ts, captions.ts and cues.ts are generated and right: never write them. Change only files of this film.\nTHE FAULTS, all of them have to go:\n- " + "\n- ".join(map(str, bad)),
                   cwd=CODE, check=[sys.executable, TM / "build.py", "check", i], rounds=2)
            b["fix_first"] = False; b["fixes"] = b.get("fixes", 0) + 1; save(s); pack(i); continue
        claude(prompt("fix", s, faults="FAULTS TO FIX:\n- " + "\n- ".join(faults) + ("\nSMALLER REMARKS:\n- " + "\n- ".join(extra.get("minor", []) + extra.get("improve", [])) if extra else "")) + HERE,
               cwd=CODE, check=[sys.executable, TM / "build.py", "check", i])
        b["fix_first"] = False; b["fixes"] = b.get("fixes", 0) + 1; save(s); pack(i)


# ---------------------------------------------------------------- what to do next
def stock():
    """Finished videos the owner has not approved yet (31 Dec 2026: at 5 per channel nothing new is made)."""
    ok = set(os.environ.get("APPROVED", "").split(","))
    return {l: sum(n.endswith(".mp4") and n[:-4] not in ok for n in rclone("lsf", f"{DRIVE}/{v}/queue", check=False).splitlines()) for l, v in SLUG.items()}


def new_story():
    have = {p.stem for p in STORIES.glob("*.json")}
    try:
        perf = json.loads(rclone("cat", f"{DRIVE}/_performance.json", check=False) or "{}")
        me = {"en": "toonmanexplains", "hi": "toonmanexplainshindi"}[LANG]
        perf = json.dumps({k: {c: x for c, x in v.items() if c == me} for k, v in perf.items() if isinstance(v, dict)}, ensure_ascii=False)[:6000]
    except ValueError:
        perf = ""
    claude(prompt("write", None, perf="How our posted Shorts did (YouTube Analytics; make more of what kept viewers watching): " + perf if "toonman" in perf else ""),
           45, tools=TOOLS + ",WebSearch,WebFetch")
    new = sorted({p.stem for p in STORIES.glob("*.json")} - have)
    if not new:
        raise RuntimeError("the writer left no new story")
    return load(new[0])


def pick():
    S = sorted(shelf.stories(STORIES), key=lambda s: s.get("order") or 999)
    for st in ("held", "building", "voiced", "rendering", "scripted"):
        for s in S:
            if s["status"] == st and not shelf.parked(s) and langs(s) == [LANG] and (st != "held" or s.get("build", {}).get("rounds", 0) < MAX_ROUNDS) and not s.get("made_elsewhere"):
                return s
    return None


def out(**kw):
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
            f.writelines(f"{k}={v}\n" for k, v in kw.items())
    log(str(kw)[:400])


def run():
    want = os.environ.get("STORY", "").strip(); n = stock(); log(f"waiting to be posted: {n}, target {STOCK}")
    global LANG
    if want:
        LANG = langs(load(want))[0]
    log(f"channel: {SLUG[LANG]}")
    if not want and n[LANG] >= STOCK:
        return out(render="false")
    s = None
    try:
        s = load(want) if want else pick() or new_story()
        log(f"story '{s['id']}' ({s['status']})")
        from score import score
        r = score(s); bad = [f"{l}: {', '.join(x['under'])}" for l, x in r.items() if not x["pass"]]
        w = (s.get("owner") or {}).pop("wish", None)
        if w:
            bad.append(f"the owner wants this changed, it comes first: {w}"); save(s)
        if bad and s["status"] == "scripted" and not (s.get("owner") or {}).get("script"):   # the owner may accept a script himself
            claude(f"`python toonman/score.py toonman/stories/{s['id']}.json` does not pass: {bad}. Rewrite the hook and lines (rules: toonman/prompts/write.md) until it passes. Change only that file.", check=[sys.executable, "toonman/score.py", f"toonman/stories/{s['id']}.json"])
            s = load(s["id"]); bad = [l for l, x in score(s).items() if not x["pass"]]
            if bad:   # a script that never passes was picked again every hour and blocked its channel
                s["script_tries"] = s.get("script_tries", 0) + 1; why = f"script still under the bar: {bad}"[:300]
                if s["script_tries"] >= shelf.SCRIPT_TRIES: s["status"], s["note"] = "failed", why
                save(s); raise Limit(why)
        assert len(langs(s)) == 1, "a story is made for one channel"
        if s["status"] == "scripted" and not s.get("listened"):
            s = listen(s); save(s)
        engine(); unpack(s["id"])
        if s["status"] == "held":   # the finished video failed the gate: its reasons are the next repair list
            s.setdefault("build", {"rounds": 0})["faults"] = [w for l in langs(s) for w in (s.get("qa", {}).get(l) or {}).get("why", [])]
            s["build"]["fix_first"] = True; s["status"] = "building"
        for l in langs(s):
            voice(s, l)   # does nothing while the words, tags and pauses are unchanged
        if s["status"] == "scripted":
            s["status"] = "voiced"
        again = s["status"] == "rendering"   # the last run stopped after or during the HD render (Claude's limit, 25 Dec 2026): the pieces on Drive are still good
        save(s)
        if not again:
            pack(s["id"]); build(s)
        s["status"] = "rendering"; save(s)
        todo = [l for l in langs(s) if not (s.get("qa", {}).get(l) or {}).get("pass")]
        if not again:   # a new story.tgz makes every rendered piece out of date
            for l in todo:
                sh(sys.executable, TM / "mix.py", CODE, s["id"], l)
            pack(s["id"])
        m = []
        for l in todo:
            tot = tl(CODE / f"src/videos/{s['id']}_{l}")[2]; step = math.ceil(tot / CHUNKS)
            m += [{"lang": l, "k": f"{k:02d}", "r": f"{a}-{min(tot, a + step) - 1}"} for k, a in enumerate(range(0, tot, step))]
        if s.pop("crash", None): save(s)
        report("ok", f"'{s[LANG]['title']}': preview passed the review ({s.get('build', {}).get('last', {}).get('scores')}), rendering in full HD")
        out(render="true", id=s["id"], matrix=json.dumps(m), langs=json.dumps(todo))
    except (Limit, __import__("llm").Unavailable) as e:   # Unavailable: gate.py's reviewer had no free answer
        if s and s.pop("crash", None): save(s)
        report("warn", f"'{s['id'] if s else 'new story'}': {e}"); out(render="false")
    except Exception as e:  # noqa: BLE001
        if s and s.get("status") != "failed": save(shelf.crashed(s, e))
        report("error", f"'{s['id'] if s else 'new story'}': {str(e)[:240]}"); out(render="false"); raise


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if sys.argv[1] == "run":
        run()
    elif sys.argv[1] == "cues":
        cues(sys.argv[2])
    else:   # check: cues plus the engine's gates in both languages
        cues(sys.argv[2]); bad = checks(sys.argv[2]); print("\n".join(bad) or "ALL CHECKS PASS"); sys.exit(bool(bad))
