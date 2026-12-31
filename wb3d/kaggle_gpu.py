"""Scene repairs by our own model on a Kaggle GPU (owner, 31 Dec 2026): qwen3.8:27b first, Gemini and OpenRouter are the backup.
One private notebook loads the model once, answers all requests of a round and stops (about 3 min to start, 10 min per request).
Every failure gives None for that request, and the caller asks the backup: a used-up week, too, is only a refused push.
The key is taken out of the environment at import, so no scene code started later can read it."""
import base64, json, os, shutil, subprocess, tempfile, time, uuid
from pathlib import Path

MODEL = os.environ.get("KAGGLE_MODEL", "").strip() or "qwen3.8:27b"
KEY = {k: os.environ.pop(k, "").strip() for k in ("KAGGLE_USERNAME", "KAGGLE_API_TOKEN", "KAGGLE_KEY")}
EACH = 14   # minutes kept for one answer

KERNEL = '''import base64, json, os, subprocess, time, urllib.request
sh = lambda c: subprocess.run(c, shell=True, capture_output=True, text=True)
T = time.time(); R = {"nonce": "@@N", "answers": []}
def save(): open("answer.json", "w").write(json.dumps(R))
sh("apt-get update -qq; apt-get install -y -qq zstd pciutils"); r = sh("curl -fsSL https://ollama.com/install.sh | sh")   # without the update the package is not found (30 Dec 2026)
if r.returncode:
    R["error"] = "Ollama was not installed: " + (r.stdout + r.stderr)[-300:]; save(); raise SystemExit(0)
os.environ.update(OLLAMA_FLASH_ATTENTION="1", OLLAMA_KV_CACHE_TYPE="q8_0", OLLAMA_NUM_PARALLEL="1", OLLAMA_KEEP_ALIVE="-1", OLLAMA_MODELS="/tmp/models")
subprocess.Popen("ollama serve > /tmp/serve.log 2>&1", shell=True); time.sleep(8); sh("ollama pull @@M || (sleep 20; ollama pull @@M)")
for p in json.loads(base64.b64decode("@@P")):
    if time.time() - T > (@@B - @@E) * 60: break
    t = time.time(); text, d, a = "", {}, {}
    try:
        body = {"model": "@@M", "stream": True, "think": True, "messages": [{"role": "user", "content": p}], "options": {"num_ctx": 81920, "num_predict": 22000}}
        with urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"}), timeout=1800) as r:
            for line in r:
                d = json.loads(line); text += (d.get("message") or {}).get("content", "")
                if d.get("error"): raise RuntimeError(d["error"])
    except Exception as e: a["error"] = str(e)[:300] + " | " + sh("grep -iE 'error|memory' /tmp/serve.log | tail -3").stdout[-400:]
    a.update(text=text if d.get("done_reason") == "stop" else "", out=d.get("eval_count"), minutes=round((time.time() - t) / 60, 1)); R["answers"].append(a); save()
save()
'''


def log(m):
    print(f"[kaggle] {m}", flush=True)


def batch(prompts, name, minutes):
    """The answers in the order of the prompts; None where there is none."""
    none = [None] * len(prompts); u = KEY["KAGGLE_USERNAME"]
    if not prompts or not u or not (KEY["KAGGLE_API_TOKEN"] or KEY["KAGGLE_KEY"]) or minutes < EACH + 6:
        log("not asked: " + ("no key here" if not u else "too little time left in this run")); return none
    d = Path(tempfile.mkdtemp()); slug = f"wb3d-repair-{name}"; nonce = uuid.uuid4().hex; t = time.time()
    env = {**os.environ, **{k: v for k, v in KEY.items() if v}}
    hide = lambda x: x.replace(u, "<user>")

    def k(*a):
        return subprocess.run(["kaggle", "kernels", *a], capture_output=True, text=True, env=env, timeout=600)

    try:
        code = KERNEL.replace("@@N", nonce).replace("@@M", MODEL).replace("@@B", str(int(minutes))).replace("@@E", str(EACH)).replace("@@P", base64.b64encode(json.dumps(prompts).encode()).decode())
        (d / "k").mkdir(); (d / "k/run.py").write_text(code, encoding="utf-8")
        (d / "k/kernel-metadata.json").write_text(json.dumps({"id": f"{u}/{slug}", "title": slug, "code_file": "run.py", "language": "python", "kernel_type": "script", "is_private": True, "enable_gpu": True, "enable_internet": True, "machine_shape": "NvidiaTeslaT4", "dataset_sources": [], "competition_sources": [], "kernel_sources": []}))
        p = k("push", "-p", str(d / "k"), "--accelerator", "NvidiaTeslaT4"); said = p.stdout + p.stderr
        if p.returncode or "error" in said.lower():
            log("the job was not taken: " + hide(said)[-300:]); return none
        log(f"{MODEL} is asked {len(prompts)} request(s)")
        st = ""
        while time.time() - t < (minutes + 15) * 60:   # 15 minutes for waiting in Kaggle's line
            time.sleep(45); st = k("status", f"{u}/{slug}").stdout.lower()
            if any(x in st for x in ("complete", "error", "cancel")):
                break
        k("output", f"{u}/{slug}", "-p", str(d / "out")); f = d / "out/answer.json"
        R = json.loads(f.read_text()) if f.exists() else {}
        if R.get("nonce") != nonce:
            log("no answer came: " + hide(st)[-200:]); return none
        for n, a in enumerate(R["answers"]):
            log(f"answer {n + 1}: {a.get('out')} words out, {a.get('minutes')} min" + (f", {a['error'][:200]}" if a.get("error") else ""))
        if R.get("error"):
            log(R["error"][:300])
        got = [a.get("text") or None for a in R["answers"]]
        return (got + none)[:len(prompts)]
    except Exception as e:  # noqa: BLE001
        log("failed: " + hide(str(e))[:300]); return none
    finally:
        shutil.rmtree(d, ignore_errors=True)
