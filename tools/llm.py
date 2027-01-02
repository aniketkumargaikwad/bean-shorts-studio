"""The only AI these jobs use; nothing on the Claude plan (owner, 28 Dec 2026).

ORDER since 2 Jan 2027: the agent (tools/agent.py: free DeepSeek inside OpenCode; it repaired whiteroof and cutrope in 22 minutes each, which the
models below had failed 10 times), Google's free Gemini, a cheap paid model on OpenRouter (only when the repo Variable LLM_PAID names one;
never more than LLM_PAID_DAY dollars a day). OpenRouter's free models and Kaggle are out (owner, 2 Jan 2027: only capable models may write
or judge); when nobody capable answers the film waits. AI_ORDER changes the order (openrouter and kaggle can still be named there).

The free tier allows 50 requests a day for the whole account, shared by every job and every repo. So instead of an agent
that takes hundreds of small turns, each job makes a few BIG requests:
  ask(prompt, role, images)   one request; up to 3 models are tried inside it, failed tries are not counted
  ask_json(...)               the same, the reply read as JSON
  work(task, folder, ...)     the whole job in one request: every file it needs goes in, every file it writes comes back
                              in full; the free checks (score, cues, engine gates) run after it, and only a failed check
                              costs one more request (`rounds`)
  research(task)              one request for search queries; Wikipedia is then read for free and the notes go into the job

Environment: OPENROUTER_API_KEY (the GitHub secret). Optional: LLM_RESERVE = free requests this job must leave for the
others (it stops when fewer remain); LLM_EYES=1 = an answer about pictures counts only when the model really read them; LLM_CODE / LLM_WRITE / LLM_VISION / LLM_REASON = comma-separated model ids that
replace a role's list (set them as repo Variables). GEMINI_API_KEY = Google's free Gemini API is asked first and OpenRouter
is the backup; the producers of all channels pass it (owner, 31 Dec 2026). Stdlib only, so every venv can import it. Never prints the key.
"""
import base64, json, os, re, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import agent   # a capable model that works in the folder and runs our checks itself, asked first since 2 Jan 2027
import brain   # our own model on Kaggle, not asked any more unless AI_ORDER names it

API = "https://openrouter.ai/api/v1"


def order():
    return [x.strip() for x in (os.environ.get("AI_ORDER", "").strip() or "agent,gemini,paid").split(",")]


# Free models. Timed on 2 Jan 2027 with 42,000 tokens in: nemotron-3-ultra (550B) 8 s, nemotron-3.5-super-vl 11 s, particle-1 17 s. intellect-4 and
# glm-5.3 thought until their 8,000 tokens were gone (54 s and 152 s, no answer), so they come last. Three are tried per request.
FAST = ["nvidia/nemotron-3-ultra-550b-a55b:free", "nvidia/nemotron-3.5-super-vl:free", "particle-ai/particle-1:free"]
SLOW = ["prime-intellect/intellect-4:free", "z-ai/glm-5.3:free", "openrouter/free"]
ROLES = {
    "code": FAST + SLOW, "write": FAST + SLOW, "reason": FAST + SLOW,
    "vision": ["nvidia/nemotron-3.5-super-vl:free", "particle-ai/particle-1:free", "google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free",
               "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free", "openrouter/free"],
}
MAX_TOKENS = {"code": 64000, "write": 32000, "vision": 8000, "reason": 16000}
UA = "free-llm-jobs/1.0"


class Unavailable(RuntimeError):
    """No free answer now: today's free requests are used up (or kept for other jobs), or no free model answered.
    Not the job's fault: the next run carries on."""


def log(m):
    print(f"[llm] {m}", flush=True)


def models(role):
    own = os.environ.get(f"LLM_{role.upper()}", "").strip()
    return [m.strip() for m in own.split(",") if m.strip()] if own else list(ROLES[role])


def _key():
    k = os.environ.get("OPENROUTER_API_KEY", "").strip()
    if not k:
        raise Unavailable("no OPENROUTER_API_KEY: add it as a GitHub secret (or to the project's .env)")
    return k


def _http(path, body=None, timeout=900):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": f"Bearer {_key()}", "Content-Type": "application/json",
                                          "X-Title": UA})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read().decode("utf-8", "replace"))
        except ValueError:
            return e.code, {"error": {"message": str(e)}}
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        return 599, {"error": {"message": f"network: {e}"}}


def remaining():
    """Free requests left today (UTC day) for the whole account, or None when OpenRouter does not say. Free to ask."""
    code, d = _http("/key", timeout=60)
    try:
        return int(d["data"]["free_model_daily_requests"]["remaining"]) if code == 200 else None
    except (KeyError, TypeError, ValueError):
        return None


def _guard():
    keep = int(os.environ.get("LLM_RESERVE", "0") or 0)
    left = remaining()
    if left is not None and left <= keep:
        raise Unavailable(f"{left} free requests left today and this job keeps {keep} for the others; "
                          f"they return at 00:00 UTC")


# ---------------------------------------------------------------- Google Gemini, free tier
GEMINI = "https://generativelanguage.googleapis.com/v1beta/"
_gem = {"models": None, "out": {}}   # the models this key can use, best first; "out": model -> why it is not asked again in this run


def _gemini_http(path, body=None, timeout=900):
    req = urllib.request.Request(GEMINI + path, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"x-goog-api-key": os.environ["GEMINI_API_KEY"].strip(), "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read().decode("utf-8", "replace"))
        except ValueError:
            return e.code, {"error": {"message": str(e)}}
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        return 599, {"error": {"message": f"network: {e}"}}


def _rank(name):
    """Sort key of a full-size text model (newest first), or None: small, picture, voice and live models are not for this work."""
    m = re.fullmatch(r"gemini-(\d+(?:\.\d+)?)-(flash|hydrogen)(-preview)?", name)
    return (bool(m[3]), -float(m[1]), name) if m and float(m[1]) >= 3 else None


def gemini_models():
    if not os.environ.get("GEMINI_API_KEY", "").strip():
        return []
    if _gem["models"] is None:
        own = os.environ.get("LLM_GEMINI", "").strip()
        code, d = (200, {}) if own else _gemini_http("models?pageSize=1000", timeout=60)
        if code != 200:
            log(f"gemini: the list of models did not come ({code}): {str((d.get('error') or {}).get('message'))[:160]}")
            return []
        N = [m["name"].split("/")[-1] for m in d.get("models", []) if "generateContent" in m.get("supportedGenerationMethods", [])]
        _gem["models"] = [m.strip() for m in own.split(",") if m.strip()] if own else sorted(filter(_rank, N), key=_rank)
    return [m for m in _gem["models"] if m not in _gem["out"]]


def _quota(d):
    """What a 429 says: (is the day used up, seconds to wait)."""
    ids, wait = [], 30.0
    for x in (d.get("error") or {}).get("details") or []:
        ids += [v.get("quotaId", "") for v in x.get("violations") or []]
        if re.fullmatch(r"[\d.]+s", str(x.get("retryDelay", ""))):
            wait = float(x["retryDelay"][:-1])
    return any("PerDay" in i for i in ids), min(wait + 2, 70)


def _gemini(prompt, images, mt, system, role):
    """The answer of the first free Gemini model that gives one, or None: then OpenRouter is asked."""
    parts = [{"text": prompt}] + [{"inline_data": {"mime_type": "image/png" if Path(p).suffix.lower() == ".png" else "image/jpeg",
                                                   "data": base64.b64encode(Path(p).read_bytes()).decode()}} for p in images]
    # thinking counts as output: with no limit it used 61,000 of 64,000 tokens and the files never came (1 Jan 2027)
    body = {"contents": [{"role": "user", "parts": parts}], "generationConfig": {"maxOutputTokens": max(mt, 16000), "thinkingConfig": {"thinkingLevel": "low" if role == "code" else "medium"}}}
    if system:
        body["systemInstruction"] = {"parts": [{"text": system}]}
    TURNS, bad = 3, set()   # a busy model costs nothing: go round the good ones for a while, an older "-preview" model is asked in the last turns
    for turn in range(TURNS):
        M = [m for m in gemini_models() if m not in bad]
        if role == "code":   # on long scene files it thinks until its answer is cut off (29 Dec 2026): it is for reviews and texts, here only the last choice
            M.sort(key=lambda m: "hydrogen" in m)
        if not M:
            return None
        for m in [m for m in M if turn >= TURNS - 1 or not m.endswith("-preview")]:
            code, d = _gemini_http(f"models/{m}:generateContent", body); why = str((d.get("error") or {}).get("message", ""))[:120]
            if code == 200:
                c = (d.get("candidates") or [{}])[0]; u = d.get("usageMetadata") or {}
                text = "".join(p.get("text", "") for p in (c.get("content") or {}).get("parts") or [] if not p.get("thought")).strip()
                log(f"{role}: answered by {m} ({u.get('promptTokenCount', '?')} in, {u.get('candidatesTokenCount', 0)} + "
                    f"{u.get('thoughtsTokenCount', 0)} thinking out, {c.get('finishReason')})")
                if text:
                    return text if c.get("finishReason") != "MAX_TOKENS" else text + "\n<<<CUT>>>"
                bad.add(m); continue
            if code == 429 and _quota(d)[0]:
                _gem["out"][m] = "used up today"; log(f"{role}: {m} is used up for today")
            elif code in (400, 403, 404):
                log(f"{role}: {m} refused ({code}): {why}"); bad.add(m)
                if code != 400: _gem["out"][m] = f"refused {code}"
            else:
                log(f"{role}: {m} is busy ({code})")
        if turn < TURNS - 1:
            time.sleep(60 + 45 * turn)
    return None


def ready():
    """Raises Unavailable when no model can be asked now (checked before long work that needs an answer)."""
    O = order()
    if ("agent" in O and agent.available()) or ("gemini" in O and gemini_models()) or ("paid" in O and os.environ.get("LLM_PAID", "").strip()) or ("kaggle" in O and brain.available()): return
    if "openrouter" in O: return _guard()
    raise Unavailable("no capable AI answers right now; the film waits for the next run")


def _err(d):
    e = d.get("error") or {}
    raw = ((e.get("metadata") or {}).get("raw") or "") if isinstance(e, dict) else ""
    return f"{e.get('message', '') if isinstance(e, dict) else e} {raw}".strip()


def _image(p):
    p = Path(p); kind = "png" if p.suffix.lower() == ".png" else "jpeg"
    return {"type": "image_url", "image_url": {"url": f"data:image/{kind};base64," + base64.b64encode(p.read_bytes()).decode()}}


def _paid(msgs, role, want):
    """A cheap paid model, only when the owner switched it on (repo Variable LLM_PAID = model ids, best first) and under the day's limit."""
    M = [m.strip() for m in os.environ.get("LLM_PAID", "").split(",") if m.strip()]
    if not M:
        return None
    cap = float(os.environ.get("LLM_PAID_DAY", "") or 0.5)
    code, d = _http("/key", timeout=60)
    try:
        spent = float(d["data"]["usage_daily"])
    except (KeyError, TypeError, ValueError):
        log("paid: the amount spent today is not known, so nothing is bought"); return None
    if code != 200 or spent >= cap:
        log(f"paid: today's limit of ${cap:.2f} is reached"); return None
    for m in M:
        code, d = _http("/chat/completions", {"model": m, "messages": msgs, "max_tokens": want, "reasoning": {"effort": "medium"}})
        if code == 200:
            ch = (d.get("choices") or [{}])[0]; text = ((ch.get("message") or {}).get("content") or "").strip(); u = d.get("usage") or {}
            log(f"{role}: answered by {m}, paid ({u.get('prompt_tokens', '?')} in, {u.get('completion_tokens', '?')} out, {ch.get('finish_reason')}, ${float(u.get('cost') or 0):.4f})")
            if text:
                return text if ch.get("finish_reason") != "length" else text + "\n<<<CUT>>>"
        else:
            log(f"paid: {m} did not answer ({code}): {_err(d)[:160]}")
            if code in (401, 402):
                return None
    return None


def ask(prompt, role="write", images=(), max_tokens=None, system=None, gemini_first=False):
    """The first answer, asked in the order at the top of this file. Raises Unavailable when nobody answers.
    gemini_first is kept for the callers of 31 Dec 2026; Gemini is first for everything now."""
    want = max_tokens or MAX_TOKENS[role]
    content = [{"type": "text", "text": prompt}, *map(_image, images)] if images else prompt
    msgs = ([{"role": "system", "content": system}] if system else []) + [{"role": "user", "content": content}]
    why = []

    def free():
        try:
            return _free(prompt, msgs, role, images, want)
        except Unavailable as e:
            why.append(str(e)); log(f"{role}: no free OpenRouter answer: {e}"); return None

    who = {"agent": lambda: agent.ask((system + "\n\n" if system else "") + prompt, images, 20 if role == "code" else 12), "gemini": lambda: gemini_models() and _gemini(prompt, images, min(want * (1 if role == "code" else 2), 64000), system, role),
           "openrouter": free, "paid": lambda: _paid(msgs, role, want),
           "kaggle": lambda: brain.ask(prompt, images, want, system) if len(prompt) < 450000 else None}   # more does not fit its memory
    for name in order():
        text = who[name]()
        if text:
            return text
    raise Unavailable("no AI answered: " + ("; ".join(why) or "every provider is used up or busy"))


def _free(prompt, msgs, role, images, want):
    """OpenRouter's free models: one request (3 models tried inside it); if every model of every group is busy, waits and goes round again.
    Requests that fail are not counted by OpenRouter, so going round costs nothing."""
    _guard()
    chain = models(role); groups = [chain[i:i + 3] for i in range(0, len(chain), 3)]
    last = "nothing tried"
    for rnd in range(3):
        for g in groups:
            mt = want
            for _ in range(3):
                code, d = _http("/chat/completions", {"models": g, "messages": msgs, "max_tokens": mt, "reasoning": {"effort": "medium"}}, timeout=600 if role == "code" else 300)
                err = _err(d) if code != 200 else ""
                if code == 400 and re.search(r"max_tokens|maximum|context length|too (long|large)", err, re.I) and mt > 4000:
                    mt //= 2; continue   # this model allows less output: ask again smaller (a 400 costs nothing)
                break
            if code == 200:
                ch = (d.get("choices") or [{}])[0]; text = ((ch.get("message") or {}).get("content") or "").strip()
                u = d.get("usage") or {}
                log(f"{role}: answered by {d.get('model')} ({u.get('prompt_tokens', '?')} in, {u.get('completion_tokens', '?')} out, "
                    f"{ch.get('finish_reason')})")
                blind = images and os.environ.get("LLM_EYES") and (u.get("prompt_tokens") or 0) - len(prompt) / 3 < 500 * len(images)
                if blind:   # it got the pictures so small that it guesses (28 faults that were not there, 28 Dec 2026)
                    log(f"{role}: {d.get('model')} hardly saw the {len(images)} pictures, its answer does not count"); last = "only models that hardly see the pictures"; continue
                if text:
                    return text if ch.get("finish_reason") != "length" else text + "\n<<<CUT>>>"
                last = f"{d.get('model')} gave an empty answer ({ch.get('finish_reason')})"; continue
            if code == 429 and re.search(r"per.?day|daily|free-models-per", err, re.I):
                raise Unavailable("today's free requests are used up; they return at 00:00 UTC")
            if code in (401, 402):
                raise Unavailable(f"OpenRouter refused the key ({code}): {err[:200]}")
            last = f"{code} from {', '.join(g)}: {err[:200]}"
            log(f"{role}: no answer from {', '.join(g)} ({code}): {err[:160]}")
        if rnd < 2:
            time.sleep(45 * (rnd + 1))
    raise Unavailable(f"no free model answered ({last})")


def parse_json(text):
    t = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.replace("<<<CUT>>>", "").strip(), flags=re.M)
    for a, b in (("{", "}"), ("[", "]")):
        i, j = t.find(a), t.rfind(b)
        if i != -1 and j > i:
            try:
                return json.loads(t[i:j + 1])
            except ValueError:
                pass
    raise ValueError(f"the answer is not JSON: {text[:300]}")


def ask_json(prompt, role="write", images=(), max_tokens=None):
    return parse_json(ask(prompt + "\n\nAnswer with the JSON only, no other text.", role, images, max_tokens))


# ---------------------------------------------------------------- research: Wikipedia, read for free
def _wiki(q, n=2):
    base = "https://en.wikipedia.org/w/api.php?"
    get = lambda p: json.load(urllib.request.urlopen(urllib.request.Request(base + urllib.parse.urlencode({**p, "format": "json"}),
                                                                           headers={"User-Agent": UA}), timeout=60))
    try:
        hits = get({"action": "query", "list": "search", "srsearch": q, "srlimit": n})["query"]["search"]
        out = []
        for h in hits:
            pages = get({"action": "query", "prop": "extracts", "explaintext": 1, "titles": h["title"]})["query"]["pages"]
            text = next(iter(pages.values())).get("extract", "")
            out.append((h["title"], text[:7000]))
        return out
    except Exception as e:  # noqa: BLE001
        log(f"wikipedia '{q}': {e}")
        return []


def research(task, n=6):
    """One request for the searches that would check this task's facts, then Wikipedia (free) for each."""
    try:
        q = ask_json("Before doing the task below, you may look things up. List up to "
                     f"{n} short English web searches whose answers would let you do it with checked facts, numbers and "
                     'dates. JSON: {"queries": ["...", "..."]}\n\nTHE TASK:\n' + task[:14000], "write", max_tokens=1500)
        queries = [str(x) for x in (q.get("queries") or [])][:n]
    except (ValueError, AttributeError):
        queries = []
    seen, notes = set(), []
    for qq in queries:
        for title, text in _wiki(qq):
            if title not in seen and text:
                seen.add(title)
                notes.append(f"## {title} (https://en.wikipedia.org/wiki/{urllib.parse.quote(title.replace(' ', '_'))})\n{text}")
    log(f"research: {len(queries)} searches, {len(notes)} Wikipedia articles")
    return ("WEB NOTES (Wikipedia, read just now; use them to check every fact, number and date):\n\n" + "\n\n".join(notes))[:60000] if notes else ""


# ---------------------------------------------------------------- work: a whole job in one request
SKIP = {"node_modules", ".git", "out", "dist", "__pycache__", ".venv", "venv", ".next", "build", ".cache"}
TEXT = {".md", ".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", ".py", ".txt", ".yml", ".yaml", ".css", ".html", ".sh", ".csv", ".toml", ".ini", ".srt", ".ass"}
PREFACE = """HOW YOU WORK IN THIS RUN
You have no tools: you cannot run commands, search, open files or look at renders. Everything you need from the project
is copied below (FILES FROM THE PROJECT), together with web notes where facts matter. Where the task tells you to read a
file, use its copy below; where it tells you to run a check or look at frames, those checks run automatically after you
answer and any failure comes back to you. Plan the whole job first, then do ALL of it in this one answer, to the
quality bar: there is no second look around.

HOW TO ANSWER
Write every file you create or change IN FULL (never a diff, never "unchanged parts here"), each as:
<<<FILE path/relative/to/the/working/folder>>>
the whole file
<<<END>>>
Only files inside the working folder can be written. End with one line: SUMMARY: what you did, or what is missing.
"""


def _within(p, root):
    try:
        p.resolve().relative_to(root.resolve()); return True
    except ValueError:
        return False


def _find(name, cwd, limit=40000):
    n = 0
    for dp, dns, fns in os.walk(cwd):
        dns[:] = [d for d in dns if d not in SKIP]
        if name in fns:
            return Path(dp) / name
        n += len(fns)
        if n > limit:
            return None
    return None


def _resolve(word, cwd):
    w = word.strip("'\"`,;:()[]").rstrip(".")
    if not w or re.search(r"[{}<>*$|]", w) or w.startswith(("http", "-")) or len(w) > 200:
        return None
    tries = [w, w[5:] if w.startswith("code/") else None, w[3:] if w.startswith("../") else None]
    for t in filter(None, tries):
        for base in (cwd, cwd.parent):
            p = base / t
            if p.exists() and _within(p, cwd.parent):
                return p
    if "/" not in w and "." in w:
        return _find(w, cwd)
    return None


def gather(task, cwd, also=(), cap=None):
    """The project files the task names (in `backticks` or as paths), whole folders included, within a size budget."""
    cap = cap or int(os.environ.get("LLM_MAX_CONTEXT", "550000"))
    words = []
    for tok in re.findall(r"`([^`\n]{1,300})`", task) + re.findall(r"(?<![\w/])(?:\.\./|code/)?[\w.-]+(?:/[\w.-]+)+/?", task):
        words += tok.split()
    paths, seen = [Path(a) for a in also], set()
    for w in words:
        p = _resolve(w, cwd)
        if p:
            paths.append(p)
    files, listed = [], []
    for p in paths:
        p = p if p.is_absolute() else cwd / p
        if not p.exists():
            continue
        if p.is_dir():
            for dp, dns, fns in os.walk(p):
                dns[:] = sorted(d for d in dns if d not in SKIP)
                if Path(dp).relative_to(p).parts.__len__() > 3:
                    continue
                for f in sorted(fns):
                    files.append(Path(dp) / f)
        else:
            files.append(p)
    out, size = [], 0
    for f in files:
        k = str(f.resolve())
        if k in seen:
            continue
        seen.add(k)
        rel = os.path.relpath(f, cwd).replace("\\", "/")
        big = f.stat().st_size > 150000
        if f.suffix.lower() not in TEXT or big or size > cap:
            listed.append(rel + (" (large)" if big and f.suffix.lower() in TEXT else "")); continue
        t = f.read_text(encoding="utf-8", errors="replace")
        size += len(t); out.append(f"----- BEGIN {rel} -----\n{t}\n----- END {rel} -----")
    if listed:
        out.append("OTHER FILES THAT EXIST (names only): " + ", ".join(listed[:400]))
    return "\n\n".join(out)


def tree(cwd, depth=2):
    lines = []
    for dp, dns, fns in os.walk(cwd):
        rel = Path(dp).relative_to(cwd)
        dns[:] = sorted(d for d in dns if d not in SKIP and not d.startswith("."))
        if len(rel.parts) >= depth:
            dns[:] = []
        lines.append(f"{rel.as_posix() or '.'}/: " + ", ".join(sorted(fns)[:30]) + (" ..." if len(fns) > 30 else ""))
        if len(lines) > 150:
            break
    return "\n".join(lines)


BLOCK = re.compile(r"^[ \t`*]*<<<[ ]*FILE:?[ ]+([^\n<>]{1,200}?)[ ]*>{2,3}[^\n]*\n(.*?)(?:^[ \t`*]*<<<[ ]*/?END[^\n>]*>{1,3}|(?=^[ \t`*]*<<<[ ]*FILE[: ])|(\Z))", re.S | re.M)


def apply(text, cwd, keep=(), faults=None):
    """Write the files of an answer. Inside the working folder only; never .git, .github, node_modules or .env files, never a file named in
    `keep` (made from the voice). A JSON file that cannot be read is not written; its error goes into `faults` (1 Jan 2027: one stray
    comma stopped a channel for a day, and our own <<<END>>> mark inside a scene stopped a film)."""
    done, cut = [], "<<<CUT>>>" in text
    text = text.replace("\r\n", "\n").replace("<<<CUT>>>", "")
    for rel, body, end in ((m[1], m[2], m[3] is not None) for m in BLOCK.finditer(text)):
        if end and cut:   # the answer stopped inside this file
            continue
        rel = rel.strip().strip("`'\"")
        rel = rel[2:] if rel.startswith("./") else rel
        rel = rel[5:] if rel.startswith("code/") and not (cwd / rel).parent.exists() else rel
        p = (cwd / rel)
        if not _within(p, cwd) or {".git", ".github", "node_modules"} & set(Path(rel).parts) or Path(rel).name.startswith(".env"):
            log(f"refused to write {rel}"); continue
        if Path(rel).name in keep:
            log(f"{rel} is made from the voice, the answer's version is ignored"); continue
        body = "\n".join(l for l in body.split("\n") if not re.match(r"\s*<<<", l)).strip("\n")
        fence = re.fullmatch(r"\s*```[\w-]*\n(.*?)\n```\s*", body, re.S)
        body = (fence[1] if fence else body) + "\n"
        if p.suffix == ".json":
            try:
                json.loads(body)
            except ValueError as e:
                log(f"{rel} is not JSON ({e}), not written")
                if faults is not None: faults.append(f"{rel} was NOT saved, it is not valid JSON: {e}. Near there: {body[max(0, getattr(e, 'pos', 0) - 120):getattr(e, 'pos', 0) + 60]!r}")
                continue
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(body, encoding="utf-8", newline="\n")
        done.append(rel)
    return done


def _check(check, cwd):
    if callable(check):
        return check()
    p = subprocess.run([str(c) for c in check], cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=1800)
    return p.returncode == 0, (p.stdout + p.stderr)[-8000:]


OURS = {   # the only files an agent may leave changed; everything else is put back, above all the checks that judge its work
    "root": r"(toonman|wb3d)/(stories/[\w-]+\.json|ideas[\w.]*\.json)$",
    "code": r"(src/videos/(?!0\d_)[\w-]+/|public/(?!sfx/)|src/engine/chars_pro/cast\.ts$|src/engine/chars_pro/[\w-]+\.tsx?$)",
    "film": r"(captions\.json$|3D-leg/(blender/s_\w+\.py|labels/|films/[\w-]+\.json|sound/[\w-]+\.json))"}


class Guard:
    """Remembers every small file of the folder; done() puts back what the agent had no business changing, and JSON it broke."""
    def __init__(self, cwd, keep=()):
        self.cwd, self.keep = cwd, set(keep); kind = "code" if (cwd / "remotion.config.ts").exists() else "film" if (cwd / "3D-leg").exists() else "root"
        self.ok, self.was = re.compile(OURS[kind]), {p: p.read_bytes() for p in self._files()}

    def _files(self):
        for dp, dns, fns in os.walk(self.cwd):
            dns[:] = [d for d in dns if d not in SKIP and not (Path(dp) == self.cwd and d in ("film", "code"))]
            for f in fns:
                p = Path(dp) / f
                if p.suffix.lower() in TEXT and p.stat().st_size < 3_000_000: yield p

    def done(self):
        now, back, new, faults = set(self._files()), [], [], []
        for p in sorted(now | set(self.was)):
            rel = p.relative_to(self.cwd).as_posix(); old = self.was.get(p); cur = p.read_bytes() if p in now else None
            if cur == old: continue
            allowed = self.ok.match(rel) and p.name not in self.keep
            if allowed and cur is not None and p.suffix == ".json":
                try: json.loads(cur.decode("utf-8"))
                except ValueError as e: faults.append(f"{rel} is not valid JSON ({e}); your version was taken back"); allowed = False
            if allowed: new.append(rel); continue
            if old is None:
                if self.ok.match(rel) or p.suffix in (".json", ".ts", ".tsx"): p.unlink(missing_ok=True)   # scratch files elsewhere do no harm
            else: p.parent.mkdir(parents=True, exist_ok=True); p.write_bytes(old); back.append(rel)
        if back: log(f"put back, not for the agent to change: {', '.join(back)[:300]}")
        return new, faults


def _agent_work(task, cwd, notes, check, rounds, keep):
    """The job done by the agent, or None when it cannot work now. Our own check has the last word, run again after the guard."""
    say, changed = "", False
    for r in range(rounds + 1):
        g = Guard(cwd, keep)
        said = agent.run(task + (f"\n\n{notes}" if notes else "") + "\n\nWork until it is finished and check it yourself. Never change the checks, tools, prompts or other films: such changes are undone. "
                         + (f"Never write {', '.join(keep)}: they are made from the voice. " if keep else "") + say, cwd, 45 if cwd != ROOT_ else 15)
        new, faults = g.done()
        if said is None and not new: return None
        log(f"the agent changed {len(new)} file(s): {', '.join(new)[:300]} | {(said or '')[-200:]}")
        ok, out = _check(check, cwd) if check else (True, "")
        if faults: ok, out = False, "\n".join(faults) + "\n" + out
        if not new and not changed: ok, out = False, "no file of this film was changed, so nothing is repaired" + (f"\n{out}" if out else "")
        changed = changed or bool(new)
        if ok: log("check passed"); return said or "done"
        log(f"check failed (round {r + 1}): {out[-400:]}"); say = f"YOUR LAST WORK IS SAVED, BUT OUR CHECK FAILS:\n{out[-6000:]}"
    return said or "not finished"


ROOT_ = Path(__file__).resolve().parent.parent


def work(task, cwd, role="code", research_first=False, check=None, rounds=1, also=(), gemini_first=False, keep=()):
    """The whole job in as few requests as possible: 1 (+1 for research) (+1 per failed check, at most `rounds`)."""
    cwd = Path(cwd).resolve()
    notes = research(task) if research_first else ""
    if "agent" in order() and agent.available():
        done = _agent_work(task, cwd, notes, check, max(rounds, 1), keep)
        if done is not None: return done
    if cwd != ROOT_ and agent.wanted() and not os.environ.get("AI_ORDER", "").strip() and not os.environ.get("LLM_PAID", "").strip():
        # scenes: the weaker free models never repaired one film but used up its rounds, so it ended as "failed". It waits instead
        raise Unavailable("the strong free AI (DeepSeek in OpenCode) does not answer right now; the film waits for the next run and loses no round")
    written, feedback, summary = [], "", ""
    for r in range(max(rounds, 1) + 1):
        ctx = gather(task, cwd, also=[*also, *(cwd / w for w in written)])
        prompt = (f"{PREFACE}\nWORKING FOLDER: {cwd.name}\nFOLDER MAP:\n{tree(cwd)}\n\nTHE TASK:\n{task}\n\n{feedback}"
                  f"{notes}\n\nFILES FROM THE PROJECT:\n{ctx}")
        faults = []; text = ask(prompt, role, gemini_first=gemini_first)
        if text.endswith("<<<CUT>>>"):   # the answer ran out of room: one more request for the files that are missing
            got = apply(text, cwd, keep); written += got
            more = ask(prompt + f"\n\nYOUR ANSWER WAS CUT OFF. You already wrote, and they are saved: {', '.join(got) or 'nothing'}. "
                       "Now write only the files you had not finished or not started, in full, in the same format.", role, gemini_first=gemini_first)
            text = more
        got = apply(text, cwd, keep, faults); written += [g for g in got if g not in written]
        m = re.findall(r"SUMMARY:\s*(.+)", text); summary = (m[-1] if m else text[-300:]).strip()
        log(f"wrote {len(got)} file(s): {', '.join(got)[:300]} | {summary[:200]}")
        if not got and not faults:   # a model that only says what it did (2 Jan 2027: that counted as "check passed")
            log(f"no file in the answer, it starts: {text[:160]!r}")
            faults.append("YOUR ANSWER HELD NO FILE, so nothing was changed. Write each file in full between a line <<<FILE path>>> and a line <<<END>>>, as told above.")
        if not check and not faults:
            break
        ok, out = _check(check, cwd) if check else (True, "")
        if faults:
            ok, out = False, "\n".join(faults) + "\n" + out
        if ok:
            log("check passed"); break
        log(f"check failed (round {r + 1}): {out[-400:]}")
        if r >= max(rounds, 1 if faults else 0):
            break
        feedback = ("YOUR LAST ANSWER IS SAVED (its files are in FILES FROM THE PROJECT below), BUT THE CHECK FAILED. "
                    f"Fix the cause; write every file you change in full.\nCHECK OUTPUT:\n{out}\n\n")
    return summary


if __name__ == "__main__":   # python llm.py  -> how many free requests are left today
    print(f"free requests left today: {remaining()}")
    sys.exit(0)
