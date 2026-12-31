"""Our own AI for the producers: Ollama on a Kaggle GPU (owner, 31 Dec 2026). Rendering stays on GitHub.

The producer (GitHub) opens a small job server behind a Cloudflare quick tunnel, then starts a private Kaggle notebook.
The notebook loads the model once, fetches the jobs, and sends the answers back. It stops when the producer has asked
nothing for IDLE minutes (the week's GPU hours are limited) or is gone; the next question starts it again.
Every request needs a random token that only this run and its private notebook know.

ask() returns None when Kaggle cannot answer (no key, week used up, no notebook); the caller then asks the backup.
The key is taken out of the environment at import, so no scene code started later can read it."""
import atexit, base64, json, os, queue, re, secrets, shutil, subprocess, sys, tempfile, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

KEY = {k: os.environ.pop(k, "").strip() for k in ("KAGGLE_USERNAME", "KAGGLE_API_TOKEN", "KAGGLE_KEY")}
MODEL = os.environ.get("KAGGLE_MODEL", "").strip() or "qwen3.8:27b"   # the strongest that fits two T4; reads pictures too
IDLE = int(os.environ.get("KAGGLE_IDLE_MIN", "6")) * 60
CTX = 196608   # ToonMan's scene builds send about 150K tokens (31 Dec 2026: at 131K they came back empty)

KERNEL = '''import json, os, subprocess, threading, time, urllib.request
URL, TOKEN, MODEL = "@@URL", "@@TOKEN", "@@MODEL"
sh = lambda c: subprocess.run(c, shell=True, capture_output=True, text=True)
T = SEEN = time.time()
def call(path, body=None):
    global SEEN
    req = urllib.request.Request(URL + path, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": "Bearer " + TOKEN, "Content-Type": "application/json", "User-Agent": "brain/1.0"})
    with urllib.request.urlopen(req, timeout=90) as r:
        out = json.load(r)
    SEEN = time.time(); return out
def beat():
    while True:
        try:
            if call("/ping").get("stop"): os._exit(0)
        except Exception:
            if time.time() - SEEN > 300: os._exit(0)   # the producer is gone
        time.sleep(30)
threading.Thread(target=beat, daemon=True).start()
sh("apt-get update -qq; apt-get install -y -qq zstd pciutils"); r = sh("curl -fsSL https://ollama.com/install.sh | sh")
os.environ.update(OLLAMA_FLASH_ATTENTION="1", OLLAMA_KV_CACHE_TYPE="q8_0", OLLAMA_NUM_PARALLEL="1", OLLAMA_KEEP_ALIVE="-1", OLLAMA_MODELS="/tmp/models")
subprocess.Popen("ollama serve > /tmp/serve.log 2>&1", shell=True); time.sleep(8)
p = sh("ollama pull " + MODEL + " || (sleep 30; ollama pull " + MODEL + ")")
broken = "" if not r.returncode and not p.returncode else "Ollama or the model did not install: " + (r.stderr + p.stderr)[-300:]
while time.time() - T < 9 * 3600:
    try:
        job = call("/job")
    except Exception:
        time.sleep(10); continue
    if job.get("stop"): break
    if "id" not in job: continue
    a, text, d = {"id": job["id"]}, "", {}
    if broken:
        a["error"] = broken
    else:
        try:
            msg = [{"role": "system", "content": job["system"]}] if job.get("system") else []
            msg.append({"role": "user", "content": job["prompt"], "images": job["images"]})
            body = {"model": MODEL, "stream": True, "think": job["think"], "messages": msg, "options": {"num_ctx": @@CTX, "num_predict": job["predict"]}}
            with urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"}), timeout=3600) as s:
                for line in s:
                    d = json.loads(line); text += (d.get("message") or {}).get("content", "")
                    if d.get("error"): raise RuntimeError(d["error"])
        except Exception as e:
            a["error"] = str(e)[:300] + " | " + sh("grep -iE 'error|memory' /tmp/serve.log | tail -3").stdout[-400:]
    a.update(text=text.strip(), end=d.get("done_reason"), seen=d.get("prompt_eval_count"), out=d.get("eval_count"))
    for _ in range(10):
        try:
            call("/answer", a); break
        except Exception:
            time.sleep(15)
    if broken: break
'''


def log(m):
    print(f"[brain] {m}", flush=True)


class _S:
    token = secrets.token_urlsafe(32)
    jobs, answers = queue.Queue(), {}
    got = threading.Condition()
    url, httpd, tunnel = None, None, None
    pushed = polled = used = 0.0
    busy, stop, dead, fails, full = False, False, "", 0, False


class _H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, d, code=200):
        b = json.dumps(d).encode(); self.send_response(code); self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)

    def _mine(self):
        return secrets.compare_digest(self.headers.get("Authorization", ""), "Bearer " + _S.token)

    def do_GET(self):
        if not self._mine():
            return self._send({}, 403)
        _S.polled = time.time()
        idle = _S.stop or (not _S.busy and _S.jobs.empty() and time.time() - _S.used > IDLE)
        if self.path == "/ping":
            return self._send({"stop": _S.stop})
        if idle:
            _S.pushed = 0; return self._send({"stop": True})
        try:
            job = _S.jobs.get(timeout=40)
        except queue.Empty:
            return self._send({})
        _S.busy = True; log("the notebook took the question"); self._send(job)

    def do_POST(self):
        if not self._mine():
            return self._send({}, 403)
        a = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
        with _S.got:
            _S.answers[a.get("id")] = a; _S.busy = False; _S.used = _S.polled = time.time(); _S.got.notify_all()
        self._send({})


def _serve():
    """The job server and its public address."""
    if _S.url:
        return True
    _S.httpd = ThreadingHTTPServer(("127.0.0.1", 0), _H)
    threading.Thread(target=_S.httpd.serve_forever, daemon=True).start()
    exe = shutil.which("cloudflared")
    if not exe:
        exe = str(Path(tempfile.gettempdir()) / "cloudflared")
        urllib.request.urlretrieve("https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64", exe); os.chmod(exe, 0o755)
    for _ in range(3):
        out = Path(tempfile.mkdtemp()) / "tunnel.log"
        _S.tunnel = subprocess.Popen([exe, "tunnel", "--no-autoupdate", "--url", f"http://127.0.0.1:{_S.httpd.server_port}"], stdout=out.open("w"), stderr=subprocess.STDOUT)
        for _ in range(60):
            time.sleep(1)
            if m := re.search(r"https://[a-z0-9-]+\.trycloudflare\.com", out.read_text(errors="replace")):
                _S.url = m[0]; return True
        _S.tunnel.kill(); time.sleep(20)
    log("no tunnel address came"); return False


def _kaggle(*a):
    env = {**os.environ, **{k: v for k, v in KEY.items() if v}}
    return subprocess.run(["kaggle", "kernels", *a], capture_output=True, text=True, env=env, timeout=600)


def _start():
    """Starts the notebook. A full Kaggle (2 GPU sessions at once, other films hold them) is waited for up to 2.5 hours; a used-up week is not."""
    until = time.time() + 150 * 60; _S.full = False
    if not shutil.which("kaggle"):
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "kaggle"], check=True)
    u = KEY["KAGGLE_USERNAME"]
    name = "-".join(filter(None, ["brain", os.environ.get("GITHUB_WORKFLOW"), os.environ.get("TOON_LANG") or os.environ.get("L"), os.environ.get("LANE"), os.environ.get("GITHUB_JOB"), os.environ.get("ID")]))
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:50]
    d = Path(tempfile.mkdtemp())
    (d / "run.py").write_text(KERNEL.replace("@@URL", _S.url).replace("@@TOKEN", _S.token).replace("@@MODEL", MODEL).replace("@@CTX", str(CTX)), encoding="utf-8")
    (d / "kernel-metadata.json").write_text(json.dumps({"id": f"{u}/{slug}", "title": slug, "code_file": "run.py", "language": "python", "kernel_type": "script", "is_private": True, "enable_gpu": True, "enable_internet": True, "machine_shape": "NvidiaTeslaT4", "dataset_sources": [], "competition_sources": [], "kernel_sources": []}))
    try:
        while True:
            p = _kaggle("push", "-p", str(d), "--accelerator", "NvidiaTeslaT4"); said = (p.stdout + p.stderr).replace(u, "<user>")
            if not p.returncode and "error" not in said.lower():
                _S.pushed, _S.polled, _S.used = time.time(), 0.0, time.time(); log(f"Kaggle notebook '{slug}' started with {MODEL}"); return True
            log("Kaggle did not take the notebook: " + said.strip()[-300:])
            if re.search(r"session count|concurrent|too many|429", said, re.I) and time.time() + 240 < until:
                time.sleep(180); continue
            _S.full = bool(re.search(r"session count|concurrent", said, re.I))
            if re.search(r"quota", said, re.I):
                _S.dead = "this week's Kaggle GPU hours are used up"
            return False
    finally:
        shutil.rmtree(d, ignore_errors=True)


def available():
    return bool(not _S.dead and KEY["KAGGLE_USERNAME"] and (KEY["KAGGLE_API_TOKEN"] or KEY["KAGGLE_KEY"]))


def ask(prompt, images=(), max_tokens=16000, system=None, minutes=120):
    """The model's answer, or None."""
    if not available():
        return None
    until = time.time() + minutes * 60
    try:
        if not _serve():
            _S.dead = "no tunnel"; return None
        think = max_tokens > 2000
        job = {"id": secrets.token_hex(8), "prompt": prompt, "system": system, "think": think,
               "images": [base64.b64encode(Path(p).read_bytes()).decode() for p in images],
               "predict": max_tokens + (16000 if think else 500)}
        _S.used = time.time(); _S.jobs.put(job); starts = 0
        while time.time() < until:
            with _S.got:
                _S.got.wait(15)
                a = _S.answers.pop(job["id"], None)
            if a:
                break
            now = time.time()
            # not started yet, or gone: started a quarter of an hour ago and never (or not for 4 minutes) heard from
            if not _S.pushed or (now - (_S.polled or _S.pushed) > (240 if _S.polled else 900)):
                if starts >= 2 or not _start():
                    a = None; break
                starts += 1; _S.busy = False; until = time.time() + minutes * 60   # waiting for a free session is not answering time
                if not any(j["id"] == job["id"] for j in list(_S.jobs.queue)):
                    _S.jobs.put(job)   # the lost notebook had taken it
        else:
            a = None
        with _S.jobs.mutex:
            _S.jobs.queue.clear()
        _S.busy, _S.used = False, time.time()
        if not a or a.get("error") or not a.get("text"):
            log("no answer" + (f": {a.get('error') or ''} ({a.get('seen')} in, {a.get('out')} out, {a.get('end')})" if a else " in time")); _S.fails += not _S.full   # a full Kaggle is not the model's failure
            if _S.fails >= 3:
                _S.dead = "three questions in a row got no answer"
            return None
        _S.fails = 0
        log(f"answered by {MODEL} on Kaggle ({a.get('seen')} in, {a.get('out')} out, {a.get('end')})")
        return a["text"] + ("\n<<<CUT>>>" if a.get("end") == "length" else "")
    except Exception as e:  # noqa: BLE001
        log("failed: " + str(e).replace(KEY["KAGGLE_USERNAME"] or "\0", "<user>")[:300]); return None


@atexit.register
def _bye():
    """Tells the notebook to stop, so it does not burn GPU hours after the run."""
    if _S.pushed:
        _S.stop = True; t = time.time()
        while _S.polled < t and time.time() - t < 60:
            time.sleep(2)
        time.sleep(2)
    if _S.tunnel:
        _S.tunnel.kill()
