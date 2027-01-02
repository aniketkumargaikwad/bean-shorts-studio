"""A capable model that works like a person at the desk: it opens the files, changes them, runs our checks, reads the error and goes on
(OpenCode, headless, on GitHub's machines). Its free model DeepSeek V4.1 Flash 1214 keeps no data and does not train on it (opencode.ai/docs/zen,
2 Jan 2027) and is ranked 5th in code-to-video; the free models of OpenRouter are ranked 113th and 115th in 3D and get one blind answer.

  run(task, cwd, minutes)          works in the folder until it is done; returns its last words, or None when it could not work
  ask(prompt, images, minutes)     one answer, no tools

It never sees a key: its environment is empty, other processes are hidden, and the Drive login is taken away while it works."""
import json, os, re, shutil, subprocess, sys, tempfile, threading, time
from pathlib import Path

VERSION = "1.19.6"
ASK_MODELS = [m.strip() for m in os.environ.get("AGENT_ASK_MODELS", "").split(",") if m.strip()]   # empty = the same as for work
MODELS = [m.strip() for m in (os.environ.get("AGENT_MODELS") or "opencode/deepseek-v4.1-flash-free").split(",") if m.strip()]
LEVEL = os.environ.get("AGENT_ASK_LEVEL", "low")   # how long it thinks about a question
RCLONE = Path.home() / ".config/rclone/rclone.conf"
PAUSE, STALL, TRIES = 30, {True: 6, False: 12}, {True: 3, False: 2}   # seconds between tries; minutes of silence; tries (True = a question)
OPTIONS = {"headerTimeout": 150000, "chunkTimeout": 120000}   # ms without a first sign / between two pieces of an answer: OpenCode itself breaks off and asks again (its own limit is 5 minutes each)
LONG = 90   # seconds. The free model has a daily limit per machine; OpenCode is then told to come back at 00:00 UTC and waits for it without a word, which looked like a hang
# a plugin of OpenCode: every wait before a new try is written down, with its reason and its end
PLUGIN = """import { appendFileSync } from "node:fs"
export const Waits = async () => ({ event: async ({ event }) => {
  const s = event.type === "session.status" ? event.properties.status : null
  if (s && s.type === "retry") appendFileSync(process.env.HOME + "/waits.txt", JSON.stringify({ until: s.next, why: (s.action && s.action.reason) || "", text: s.message || "" }) + "\\n")
} })
"""
_lock, _login = threading.RLock(), {"n": 0, "b": None}   # several questions can run side by side: the login comes back when the last one is done
_s = {"dead": "", "fails": {}}   # fails: counted apart for work and for questions; two silent reviews must not stop the repairs


def log(m):
    print(f"[agent] {m}", flush=True)


def wanted():
    return sys.platform.startswith("linux") and os.environ.get("AGENT", "on") != "off"


def available():
    return wanted() and not _s["dead"]


def _install():
    with _lock: return _install_()


def _install_():
    if shutil.which("opencode"): return True
    r = subprocess.run(["npm", "i", "-g", "--no-audit", "--no-fund", "--loglevel=error", f"opencode-ai@{VERSION}"], capture_output=True, text=True, timeout=300)
    if not shutil.which("opencode"):
        _s["dead"] = "OpenCode did not install"; log(_s["dead"] + ": " + (r.stdout + r.stderr)[-300:]); return False
    return True


def _tree(pid):
    kids = {}
    for l in subprocess.run(["ps", "-eo", "pid=,ppid="], capture_output=True, text=True).stdout.splitlines(): a, b = map(int, l.split()); kids.setdefault(b, []).append(a)
    out = [pid]
    for x in out: out += kids.get(x, [])
    return out


def _hide():
    with _lock:
        if not _login["n"] and RCLONE.exists(): _login["b"] = RCLONE.read_bytes(); RCLONE.unlink()
        _login["n"] += 1


def _show():
    with _lock:
        _login["n"] -= 1
        if not _login["n"] and _login["b"]: RCLONE.parent.mkdir(parents=True, exist_ok=True); RCLONE.write_bytes(_login["b"]); _login["b"] = None


def _wait(home):
    """The last wait OpenCode began: (seconds still to wait, is it the free limit, reason)."""
    try: w = json.loads((home / "waits.txt").read_text(encoding="utf-8").splitlines()[-1]); return w["until"] / 1000 - time.time(), w["why"] == "free_tier_limit", w["text"]
    except (OSError, ValueError, IndexError, KeyError, TypeError): return 0, False, ""


def _watch(cmd, cwd, prompt, minutes, stall, home):
    """Runs it and stops it when nothing came for `stall` minutes: the free model sometimes hangs (2 Jan 2027: 12 minutes on one review, and the
    finished half of that review was lost). The whole process tree ends, not only sudo: a stopped agent went on writing in the folder."""
    o, e = Path(str(home) + ".out"), Path(str(home) + ".err"); why = ""
    with open(o, "wb") as fo, open(e, "wb") as fe:
        p = subprocess.Popen(cmd, cwd=cwd, stdin=subprocess.PIPE, stdout=fo, stderr=fe); start = last = time.monotonic(); size = 0
        try: p.stdin.write(prompt.encode("utf-8")); p.stdin.close()
        except BrokenPipeError: pass
        while p.poll() is None:
            time.sleep(1); n, t = o.stat().st_size, time.monotonic()
            if n != size: size, last = n, t
            if t - start > minutes * 60: why = f"stopped after {minutes:.0f} minutes"
            elif t - last > stall * 60: why = f"stopped: it hung, nothing came for {stall:g} minutes"
            left, limit, text = _wait(home)
            if left > LONG: why = ("LIMIT: the free model's limit for this machine is used up" if limit else f"stopped: it was told to wait ({text[:120]})") + f", back in {left / 3600:.1f} h"
            if why:
                subprocess.run(["sudo", "kill", "-KILL", *map(str, _tree(p.pid))], capture_output=True)
                try: p.wait(20)
                except subprocess.TimeoutExpired: p.kill()
                break
    out, err = o.read_text(encoding="utf-8", errors="replace"), why or e.read_text(encoding="utf-8", errors="replace"); o.unlink(); e.unlink(); return out, err


def _go(model, prompt, cwd, minutes, steps=0):
    home = Path(tempfile.mkdtemp(prefix="agent-")); cfg = home / ".config/opencode"; cfg.mkdir(parents=True); yes, no = "allow", "deny"
    (cfg / "opencode.json").write_text(json.dumps({"$schema": "https://opencode.ai/config.json", "autoupdate": False, "share": "disabled",
        "provider": {"opencode": {"options": OPTIONS}},
        **({"agent": {"build": {"steps": steps}}} if steps else {}),
        "permission": {"edit": yes, "bash": no if steps else yes, "webfetch": no, "websearch": no, "external_directory": yes, "doom_loop": no}}), encoding="utf-8")
    (cfg / "plugins").mkdir(); (cfg / "plugins/waits.js").write_text(PLUGIN, encoding="utf-8")
    keep = {k: os.environ[k] for k in ("PATH", "LANG", "LD_LIBRARY_PATH", "TOON_LANG", "LANE", "FILM", "VIDEO", "pythonLocation") if k in os.environ}
    env = [f"{k}={v}" for k, v in {**keep, "HOME": str(home), "PYTHONUTF8": "1", "CI": "1"}.items()]
    cmd = ["sudo", "unshare", "--pid", "--fork", "--mount-proc", "--kill-child", "setpriv", f"--reuid={os.getuid()}", f"--regid={os.getgid()}", "--clear-groups", "--no-new-privs",
           "env", "-i", *env, shutil.which("opencode"), "run", "-m", model, "--format", "json", *(["--variant", LEVEL] if steps and LEVEL else [])]
    try: __import__("timeline").flush()   # what happened so far goes to the dashboard first
    except Exception: pass   # noqa: BLE001
    t = time.time(); steps0, (texts, tin, tout, steps, err), hit = steps, ([], 0, 0, 0, ""), 0
    _hide()
    try:
        out, err = _watch(cmd, cwd, prompt, minutes, STALL[bool(steps0)], home); w = home / "waits.txt"
        if w.exists(): L = w.read_text(encoding="utf-8", errors="replace").splitlines(); log(f"it had to ask again {len(L)} time(s), last reason: {L[-1][:220]}")
    finally:
        _show()
        shutil.rmtree(home, ignore_errors=True)
    for l in out.splitlines():
        try: e = json.loads(l)
        except ValueError: continue
        part = e.get("part") or {}
        if e.get("type") == "text" and part.get("text"): texts.append(part["text"])
        elif e.get("type") == "step_finish": u = part.get("tokens") or {}; steps += 1; hit += (u.get("cache") or {}).get("read") or 0; tin += (u.get("input") or 0) + ((u.get("cache") or {}).get("read") or 0); tout += (u.get("output") or 0) + (u.get("reasoning") or 0)
        elif e.get("type") == "error": err = json.dumps(e.get("error") or e)[:400]
    log(f"{model}: {steps} steps, {tin} in ({hit} from the cache), {tout} out, {(time.time() - t) / 60:.1f} min{' | ' + re.sub(chr(10), ' ', err)[-300:] if err.strip() else ''}")
    return texts, steps, err


def _try(prompt, cwd, minutes, steps=0, good=None):
    """`good`: a question counts as answered only when its answer is there. A hang or a busy moment gets another try."""
    kind = "questions" if steps else "work"
    if not available() or _s["fails"].get(kind, 0) >= 2 or not _install(): return None
    L = ASK_MODELS if steps and ASK_MODELS else MODELS
    for n in range(TRIES[bool(steps)]):
        if n: time.sleep(PAUSE); log(f"try {n + 1}")
        texts, did, err = _go(L[n % len(L)], prompt, cwd, minutes, steps)
        if good() if good else texts or did > 1:
            _s["fails"][kind] = 0; return texts[-1] if texts else ""
        if err.startswith("LIMIT"): _s["dead"] = err; log("not asked again in this run; the work is saved and the next run goes on"); return None
    _s["fails"][kind] = _s["fails"].get(kind, 0) + 1
    if _s["fails"][kind] == 2: log(f"no answer twice in a row: no more {kind} for the agent in this run")
    return None


def run(task, cwd, minutes=45):
    return _try(task, cwd, minutes)


def ask(prompt, images=(), minutes=12):
    """One answer. The question and the pictures lie in a folder and the answer is written to a file: OpenCode's free model only works for its
    agent, a bare question without tools is refused (2 Jan 2027)."""
    d = Path(tempfile.mkdtemp(prefix="ask-"))
    try:
        names = []
        for n, p in enumerate(images):
            q = d / (Path(p).name if not (d / Path(p).name).exists() else f"{n}_{Path(p).name}"); shutil.copy(p, q); names.append(q.name)
        (d / "TASK.md").write_text(prompt, encoding="utf-8")
        f = d / "answer.txt"; r = _try("Read TASK.md and do what it asks." + (f" If notes.txt is there already, it holds your notes of an earlier start: go on after them. Look at every picture with your read tool first: {', '.join(names)}." if names else "") +
                 (" Work picture by picture: look at ONE picture, at once write what you see in it in one or two short lines at the end of notes.txt, then take the next one. Do not think long in between." if names else "") +
                 " At the end write your complete answer, exactly in the form TASK.md wants and nothing else, to the file answer.txt, and stop. A first judgement is enough: decide, write, done. Work only in this folder, no scripts.", d, minutes, 3 * len(names) + 10, lambda: f.exists() and f.stat().st_size > 1)   # all pictures at once: it thought until its 32,000 tokens were gone and never answered (2 Jan 2027)
        return (f.read_text(encoding="utf-8", errors="replace").strip() or None) if r is not None and f.exists() else None
    finally: shutil.rmtree(d, ignore_errors=True)
