"""A capable model that works like a person at the desk: it opens the files, changes them, runs our checks, reads the error and goes on
(OpenCode, headless, on GitHub's machines). Its free model DeepSeek V4.1 Flash 1214 keeps no data and does not train on it (opencode.ai/docs/zen,
2 Jan 2027) and is ranked 5th in code-to-video; the free models of OpenRouter are ranked 113th and 115th in 3D and get one blind answer.

  run(task, cwd, minutes)          works in the folder until it is done; returns its last words, or None when it could not work
  ask(prompt, images, minutes)     one answer, no tools

It never sees a key: its environment is empty, other processes are hidden, and the Drive login is taken away while it works."""
import json, os, re, shutil, subprocess, sys, tempfile, time
from pathlib import Path

VERSION = "1.19.6"
ASK_MODELS = [m.strip() for m in os.environ.get("AGENT_ASK_MODELS", "").split(",") if m.strip()]   # empty = the same as for work
MODELS = [m.strip() for m in (os.environ.get("AGENT_MODELS") or "opencode/deepseek-v4.1-flash-free").split(",") if m.strip()]
LEVEL = os.environ.get("AGENT_ASK_LEVEL", "low")   # how long it thinks about a question
RCLONE = Path.home() / ".config/rclone/rclone.conf"
PAUSE = 60
_s = {"dead": "", "fails": {}}   # fails: counted apart for work and for questions; two silent reviews must not stop the repairs


def log(m):
    print(f"[agent] {m}", flush=True)


def wanted():
    return sys.platform.startswith("linux") and os.environ.get("AGENT", "on") != "off"


def available():
    return wanted() and not _s["dead"]


def _install():
    if shutil.which("opencode"): return True
    r = subprocess.run(["npm", "i", "-g", "--no-audit", "--no-fund", "--loglevel=error", f"opencode-ai@{VERSION}"], capture_output=True, text=True, timeout=300)
    if not shutil.which("opencode"):
        _s["dead"] = "OpenCode did not install"; log(_s["dead"] + ": " + (r.stdout + r.stderr)[-300:]); return False
    return True


def _go(model, prompt, cwd, minutes, steps=0):
    home = Path(tempfile.mkdtemp(prefix="agent-")); cfg = home / ".config/opencode"; cfg.mkdir(parents=True); yes, no = "allow", "deny"
    (cfg / "opencode.json").write_text(json.dumps({"$schema": "https://opencode.ai/config.json", "autoupdate": False, "share": "disabled",
        **({"agent": {"build": {"steps": steps}}} if steps else {}),
        "permission": {"edit": yes, "bash": no if steps else yes, "webfetch": no, "websearch": no, "external_directory": yes, "doom_loop": no}}), encoding="utf-8")
    keep = {k: os.environ[k] for k in ("PATH", "LANG", "LD_LIBRARY_PATH", "TOON_LANG", "LANE", "FILM", "VIDEO", "pythonLocation") if k in os.environ}
    env = [f"{k}={v}" for k, v in {**keep, "HOME": str(home), "PYTHONUTF8": "1", "CI": "1"}.items()]
    cmd = ["sudo", "unshare", "--pid", "--fork", "--mount-proc", "--kill-child", "setpriv", f"--reuid={os.getuid()}", f"--regid={os.getgid()}", "--clear-groups", "--no-new-privs",
           "env", "-i", *env, shutil.which("opencode"), "run", "-m", model, "--format", "json", *(["--variant", LEVEL] if steps and LEVEL else [])]
    try: __import__("timeline").flush()   # what happened so far goes to the dashboard first
    except Exception: pass   # noqa: BLE001
    login = RCLONE.read_bytes() if RCLONE.exists() else None; t = time.time(); texts, tin, tout, steps, err = [], 0, 0, 0, ""
    try:
        if login: RCLONE.unlink()
        try:
            p = subprocess.run(cmd, cwd=cwd, input=prompt, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=minutes * 60); out, err = p.stdout, p.stderr
        except subprocess.TimeoutExpired as e:
            out = (e.stdout or b"").decode("utf-8", "replace") if isinstance(e.stdout, bytes) else e.stdout or ""; err = f"stopped after {minutes:.0f} minutes"
    finally:
        if login: RCLONE.parent.mkdir(parents=True, exist_ok=True); RCLONE.write_bytes(login)
        shutil.rmtree(home, ignore_errors=True)
    for l in out.splitlines():
        try: e = json.loads(l)
        except ValueError: continue
        part = e.get("part") or {}
        if e.get("type") == "text" and part.get("text"): texts.append(part["text"])
        elif e.get("type") == "step_finish": u = part.get("tokens") or {}; steps += 1; tin += (u.get("input") or 0) + ((u.get("cache") or {}).get("read") or 0); tout += (u.get("output") or 0) + (u.get("reasoning") or 0)
        elif e.get("type") == "error": err = json.dumps(e.get("error") or e)[:400]
    log(f"{model}: {steps} steps, {tin} in, {tout} out, {(time.time() - t) / 60:.1f} min{' | ' + re.sub(chr(10), ' ', err)[-300:] if err.strip() else ''}")
    return texts, steps, err


def _try(prompt, cwd, minutes, steps=0):
    kind = "questions" if steps else "work"
    if not available() or _s["fails"].get(kind, 0) >= 2 or not _install(): return None
    L = ASK_MODELS if steps and ASK_MODELS else MODELS
    for n, m in enumerate([*L, L[0]]):   # a busy moment of the free model: one more try after a minute
        if n == len(L): time.sleep(PAUSE)
        t = time.monotonic(); texts, did, err = _go(m, prompt, cwd, minutes, steps)
        if texts or did > 1:
            _s["fails"][kind] = 0; return texts[-1] if texts else ""
        if time.monotonic() - t > 240: break   # it worked and wrote nothing: not a busy moment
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
        r = _try("Read TASK.md and do what it asks." + (f" Look at every picture with your read tool first: {', '.join(names)}." if names else "") +
                 (" Work picture by picture: look at ONE picture, at once write what you see in it in one or two short lines at the end of notes.txt, then take the next one. Do not think long in between." if names else "") +
                 " At the end write your complete answer, exactly in the form TASK.md wants and nothing else, to the file answer.txt, and stop. A first judgement is enough: decide, write, done. Work only in this folder, no scripts.", d, minutes, 3 * len(names) + 10)   # all pictures at once: it thought until its 32,000 tokens were gone and never answered (2 Jan 2027)
        f = d / "answer.txt"
        return (f.read_text(encoding="utf-8", errors="replace").strip() or None) if r is not None and f.exists() else None
    finally: shutil.rmtree(d, ignore_errors=True)
