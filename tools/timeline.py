"""The production timeline of the dashboard: every try of every film (script, voice, preview, review, repair, HD render, final check), read from
the log lines the two producers print anyway (toonman/build.py, wb3d/make.py). No AI, no change of what they do.
    python tools/timeline.py build <out.json>    on GitHub (timeline.yml): reads new finished runs, adds them to the old <out.json>
    live(line)                                   called by the producers' log(): the running film, on Drive for the dashboard, about once a minute
"""
import ast, datetime as dt, json, os, re, subprocess, sys, tempfile, threading, time, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import shelf
ROOT = Path(__file__).resolve().parent.parent
LIVE = "gdrive:YoutubeAutomation/StudioShorts/_live"
iso = lambda t: t.strftime("%Y-%m-%dT%H:%M:%SZ")
cut = lambda s, n=420: s.strip() if len(s.strip()) <= n else s.strip()[:n].rsplit(" ", 1)[0] + " …"
STEP = {"topic": "topic", "script": "script", "facts": "script", "listen": "script", "rewrite": "script", "voice": "voice", "spoken": "voice", "subs": "subs", "scenes": "scenes", "preview": "preview", "review": "preview", "fix": "preview", "fixed": "preview", "render": "render", "check": "check"}


def lit(t):
    try: return ast.literal_eval(t)
    except (ValueError, SyntaxError): return None


def parse(lines):
    """[(time, text)] of one job -> {"film", "events", "now"}. `text` is the line without the [ 12.3 min] in front."""
    film, E, wait, panel, now, fix, built = None, [], [], {}, None, None, False
    def add(at, k, **v):
        nonlocal now
        E.append({"k": k, "st": STEP.get(k), "at": at, **{a: b for a, b in v.items() if b not in (None, "", [])}}); now = None
    for at, t in lines:
        t = t.rstrip()
        if m := re.match(r"(?:story|film) '([\w-]+)' \((\w+)\)", t): film = m[1]; built = m[2] != "scripted"; add(at, "start", was=m[2])
        elif m := re.match(r"now: (\w+) (.+)", t): now = {"st": m[1], "text": m[2], "at": at}
        elif m := re.match(r"(\d+) ideas; best", t): add(at, "topic", text=f"{m[1]} ideas on the list")
        elif t == "topic research": now = {"st": "topic", "text": "Looking for topics people comment on", "at": at}
        elif m := re.match(r"panel: picked hook (\d+), best is (\d+) with (\d+), story (\d+)(?:, retention (\w+), comments (\w+))?; (.*)", t):
            panel = {"panel": int(m[1]), "story": int(m[4]), "retention": int(m[5]) if (m[5] or "").isdigit() else None, "comments": int(m[6]) if (m[6] or "").isdigit() else None, "change": cut(m[7])}
        elif m := re.match(r"script (\d+): overall (\d+), hook (\d+), panel (\w+): (.*)", t):
            bad = lit(m[5]) if m[5].startswith("[") else []; add(at, "script", overall=int(m[2]), hook=int(m[3]), ok=m[5] == "passes", bad=[cut(str(b), 260) for b in (bad if bad is not None else [m[5]])][:8], **panel); panel = {}
        elif m := re.match(r"fact check: (\d+) wrong", t): add(at, "facts", wrong=int(m[1]), ok=m[1] == "0")
        elif m := re.match(r"listener (\d+): (\d+) line", t): add(at, "listen", n=int(m[2]), ok=m[2] == "0", text=cut(t.split(":", 2)[-1], 300) if m[2] != "0" else None)
        elif m := re.match(r"voice(?: \w\w)?: (\d+) characters(?:, take (\d+) swings ([\d.]+)|, pitch swing ([\d.]+))?", t): add(at, "voice", chars=int(m[1]), swing=float(m[3] or m[4] or 0) or None)
        elif m := re.match(r"voice(?: \w\w)?:? ([\d.]+) s, (\d+) words", t): built = True; add(at, "spoken", sec=float(m[1]), words=int(m[2]))
        elif m := re.match(r"(\d+) subtitle moments", t): add(at, "subs", n=int(m[1]))
        elif m := re.match(r"preview(?: \w\w)?(?:: (\d+)(?: of (\d+))? frames(?: new)? in| rendered in) (\d+) min", t): add(at, "preview", min=int(m[3]), new=int(m[1]) if m[1] else None, of=int(m[2]) if m[2] else None)
        elif (m := re.match(r"preview kept as (\w+)", t)) and E: E[-1]["v"] = m[1]
        elif m := re.match(r"review (\d+): (\{.*?\}),? (?:(\d+) faults|faults: (\d+)): ?(.*)", t):
            n = int(m[3] or m[4]); add(at, "review", scores=lit(m[2]), n=n, ok=n == 0, verdict=cut(m[5], 700))
        elif m := re.match(r"(s_\w+): (\d+) edits fit, (\d+) did not \| ?(.*)", t): add(at, "fix", scene=re.sub(r"^s_.+_(\w+)$", r"\1", m[1]), fits=int(m[2]), text=cut(m[4], 500), ok=int(m[2]) > 0); fix = E[-1]
        elif re.match(r"s_\w+: does not build, taken back", t) and fix: fix["ok"] = False; fix["back"] = True
        elif m := re.match(r"(\d+) of (\d+) scenes repaired", t): add(at, "fixed", n=int(m[1]), of=int(m[2]))
        elif re.match(r"the repair made it worse", t): add(at, "fixed", back=True, text="The repair made it worse, so the best earlier version came back")
        elif m := re.match(r"claude \(\d+\): ?(.*)", t):
            if film and len(m[1]) > 30: add(at, "scenes" if built else "rewrite", text=cut(m[1], 500))
        elif m := re.match(r"(warn|error): (.*)", t): add(at, "stop", bad=m[1] == "error", text=cut(re.sub(r"^Whats Beyond 3D: ", "", m[2]), 360))
        elif (m := re.match(r"(PASS|WARN|FAIL|SKIP)\s+([^:{]{2,30}): (.*)", t)): wait.append([m[1], m[2], cut(m[3], 220)])
        elif m := re.match(r"(PASS|HELD)\s+average (\d+)\s+(\{.*\})", t): add(at, "check", score=int(m[2]), scores=lit(m[3]), ok=m[1] == "PASS", checks=wait); wait = []
        elif (m := re.match(r"  - (.*)", t)) and E and E[-1]["k"] == "check": E[-1].setdefault("why", []).append(cut(m[1], 260))
    return {"film": film, "events": E, "now": now}


# ---------------------------------------------------------------- the running film
_L = {"lines": [], "seen": 0, "sent": 0.0, "busy": None, "media": []}


def live(text):
    """Never disturbs a producer: any trouble is swallowed by the caller, the upload runs beside the work."""
    if not os.environ.get("GITHUB_RUN_ID") or os.environ.get("GITHUB_REF_NAME", "main") != "main": return   # a test run never shows on the dashboard
    _L["lines"].append((iso(dt.datetime.now(dt.timezone.utc)), text[:900]))
    if _L["busy"] is None: _L["busy"] = threading.Thread(target=_loop, daemon=True); _L["busy"].start()


def keep(kind, path, v=None, lang=None):
    """A file on Drive the dashboard may show at once, not only after the run (previews while the rework is already going on)."""
    r = subprocess.run(["rclone", "lsjson", path], capture_output=True, text=True, timeout=60); x = json.loads(r.stdout or "[]")
    if x: _L["media"].append({"kind": kind, "id": x[0]["ID"], "at": x[0]["ModTime"][:19] + "Z", "v": v, **({"lang": lang} if lang else {})}); _L["lines"].append((iso(dt.datetime.now(dt.timezone.utc)), ""))


def flush(wait=45):
    """Before the agent starts: the last lines go to the dashboard while the Drive login is still there."""
    end = time.monotonic() + wait; _L["now"] = True
    while _L["busy"] and _L["seen"] != len(_L["lines"]) and time.monotonic() < end: time.sleep(1)


def _loop():
    name = f"{'wb3d' if os.environ.get('LANE') else 'toon'}-{os.environ.get('LANE') or os.environ.get('TOON_LANG') or 'x'}.json"; f = Path(tempfile.gettempdir()) / name; seen = -1
    while True:
        n = len(_L["lines"])
        if n != seen:
            d = parse(list(_L["lines"])); f.write_text(json.dumps({**d, "media": _L["media"], "run": os.environ["GITHUB_RUN_ID"], "at": iso(dt.datetime.now(dt.timezone.utc))}, ensure_ascii=False), encoding="utf-8")
            try:   # the agent works without the Drive login: what could not be sent is sent afterwards (2 Jan 2027: reviews never showed up)
                if not subprocess.run(["rclone", "copyto", str(f), f"{LIVE}/{name}"], capture_output=True, timeout=90).returncode: seen = _L["seen"] = n
            except (subprocess.TimeoutExpired, OSError): pass
        for _ in range(30):
            time.sleep(1)
            if _L.pop("now", None): break


# ---------------------------------------------------------------- finished runs
class _Bare(urllib.request.HTTPRedirectHandler):
    """Logs are handed out by another server, which refuses a request that still carries GitHub's login."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return urllib.request.Request(newurl, headers={"User-Agent": "timeline"})


_open = urllib.request.build_opener(_Bare).open


def api(path, raw=False):
    r = urllib.request.Request(f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/{path}", headers={"Authorization": f"Bearer {os.environ['GH_TOKEN']}", "Accept": "application/vnd.github+json", "User-Agent": "timeline"})
    for n in range(3):
        try:
            with _open(r, timeout=90) as x: return x.read().decode("utf-8", "replace") if raw else json.load(x)
        except Exception:   # noqa: BLE001  (an old log that is gone, or a hiccup)
            if n == 2: return "" if raw else {}
            time.sleep(3)


def lines_of(job):
    out = []
    for l in api(f"actions/jobs/{job}/logs", raw=True).splitlines():
        m = re.match(r"(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)\.\d+Z (.*)", l.lstrip("\ufeff"))
        if m: out.append((m[1] + "Z", re.sub(r"^\[ *[\d.]+ min\] ", "", m[2])))
    return out


def one(run, wf):
    J = [j for p in (1, 2) for j in api(f"actions/runs/{run['id']}/jobs?per_page=100&page={p}").get("jobs", [])]; film, E = None, []
    for j in J:
        if j["name"].startswith(("make", "finish", "gate")) and j.get("conclusion") not in (None, "skipped"):
            d = parse(lines_of(j["id"])); film = film or d["film"]; E += d["events"]
    if not film:
        for j in J:
            if j["name"].startswith("make"):
                m = re.search(r"'id': '([\w-]+)'", " ".join(t for _, t in lines_of(j["id"]))); film = m[1] if m else None
    H = [j for j in J if j["name"].startswith("render") and j.get("conclusion") not in (None, "skipped")]
    if H: E.append({"k": "render", "st": "render", "at": max(j["completed_at"] for j in H), "from": min(j["started_at"] for j in H), "n": sum(j["conclusion"] == "success" for j in H), "of": len(H), "ok": all(j["conclusion"] == "success" for j in H)})
    E = [dict(e, run=run["id"]) for e in sorted(E, key=lambda e: e["at"]) if e["k"] != "start"]
    return {"id": run["id"], "wf": wf, "film": film, "from": run["run_started_at"], "to": run["updated_at"], "end": run["conclusion"], "events": E}


def git(*a):
    return subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True, encoding="utf-8").stdout


def reviews(path):
    """The full fault lists: the logs only count them, the story file keeps the last one, so every saved version is read."""
    out = {}
    for h in git("log", "--format=%H", "-60", "--", path).split():
        try: b = (json.loads(git("show", f"{h}:{path}")).get("build") or {}).get("last") or {}
        except ValueError: continue
        if b.get("at") and b["at"] not in out: out[b["at"]] = {"faults": [cut(str(x), 300) for x in b.get("faults") or []][:20], "minor": [cut(str(x), 240) for x in b.get("minor") or []][:8], "improve": [cut(str(x), 240) for x in b.get("improve") or []][:6]}
    return out


secs = lambda t: dt.datetime.fromisoformat(t.replace("Z", "+00:00")).timestamp()


def media():
    """Voices, preview videos and preview pictures on Drive, by film."""
    out = {}
    for base in ("_work3d", "_work"):
        r = subprocess.run(["rclone", "lsjson", "-R", "--files-only", f"gdrive:YoutubeAutomation/StudioShorts/{base}", "--include", "*/voice*.mp3", "--include", "*/show/film.mp4", "--include", "*/shots/*.jpg", "--include", "*/versions/*"], capture_output=True, text=True)
        for x in json.loads(r.stdout or "[]"):
            film, name = x["Path"].split("/", 1); kind = ("version" if name.endswith(".tgz") else "smooth" if ".smooth." in name else "preview") if name.startswith("versions/") else "voice" if name.endswith(".mp3") else "video" if name.endswith(".mp4") else "shot"
            out.setdefault(film, []).append({"kind": kind, "id": x["ID"], "at": x["ModTime"][:19] + "Z", "name": Path(name).name, **({"v": Path(name).name.split(".")[0]} if name.startswith("versions/") else {}), **({"lang": name.split(".")[1]} if re.search(r"\.(en|hi)\.mp4$", name) else {})})
    return out


def build(out):
    from concurrent.futures import ThreadPoolExecutor
    f = Path(out); D = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}; R = {r["id"]: r for r in D.get("runs", [])} if D.get("v") == 3 else {}; todo = []
    for wf, pages in (("toon.yml", 3), ("wb3d.yml", 3), ("toon_gate.yml", 1)):
        for p in range(1, (pages if len(R) < 20 else 1) + 1):
            for r in api(f"actions/workflows/{wf}/runs?per_page=100&page={p}&created=%3E2026-12-20").get("workflow_runs", []):
                if r["status"] == "completed" and r["id"] not in R and r["conclusion"] != "skipped": todo.append((r, wf[:-4]))
    with ThreadPoolExecutor(16) as ex:
        for x in ex.map(lambda a: one(*a), todo): R[x["id"]] = x
    M, films = media(), []
    for ch, folder in ((None, "toonman"), ("whatsbeyond3d", "wb3d")):
        for s in shelf.stories(ROOT / folder / "stories"):
            i = s["id"]; E = [dict(e) for r in R.values() if r["film"] == i and (r["wf"] == "wb3d") == (folder == "wb3d") for e in r["events"]]; E.sort(key=lambda e: e["at"]); V = reviews(f"{folder}/stories/{i}.json")
            for e in E:
                if e["k"] == "review":
                    near = min(V, key=lambda t: abs(secs(t) - secs(e["at"])), default=None)
                    if near and abs(secs(near) - secs(e["at"])) < 240: e.update({k: v for k, v in V[near].items() if v})
            for l in [x for x in ("hi", "en") if s.get(x)]:
                films.append({"id": i, "lang": l, "channel": ch or ("toonmanexplainshindi" if l == "hi" else "toonmanexplains"), "title": s[l].get("title"), "topic": s.get("topic"), "why": s.get("why"), "status": s.get("status"), "note": s.get("note"), "order": s.get("order") or 0, "lane": s.get("lane"), "owner": s.get("owner"), "updated": s.get("updated"),
                              "lines": [x["text"] for x in s[l].get("lines", [])], "media": M.get(i, []), "events": E, "bar": {"hook": 82, "story": 78, "picture": 78, "people": 78} if ch else None,
                              "script": {k: ((s.get("scores") or {}).get(l) or {}).get(k) for k in ("overall", "hook")} if s.get("scores") else None, "qa": {k: ((s.get("qa") or {}).get(l) or {}).get(k) for k in ("score", "scores", "pass", "why", "verdict", "at", "owner_approved")} if (s.get("qa") or {}).get(l) else None})
    keep = sorted(R.values(), key=lambda r: r["from"], reverse=True)[:500]
    f.write_text(json.dumps({"v": 3, "updated": iso(dt.datetime.now(dt.timezone.utc)), "films": films, "runs": keep}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(todo)} new runs, {len(films)} films, {sum(len(x['events']) for x in films)} events, {f.stat().st_size // 1024} KB")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if sys.argv[1] == "build": build(sys.argv[2])
