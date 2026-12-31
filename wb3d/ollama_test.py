"""One real scene repair by a model that runs on this machine (Ollama), to measure speed and quality. Changes nothing in the production.
    MODEL=gpt-oss:20b STORY=crickethelmet python wb3d/ollama_test.py"""
import json, os, re, shutil, subprocess, sys, time, urllib.request
from pathlib import Path
R = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(R / "wb3d"), str(R / "tools"), str(R / "toonman")]
import llm, make as m
M, I = os.environ["MODEL"], os.environ["STORY"]; res = {"model": M, "calls": []}; OUT = R / "ollama_out"; OUT.mkdir(exist_ok=True)


KERNEL = '''import base64, json, os, subprocess, time, urllib.request
sh = lambda c: subprocess.run(c, shell=True, capture_output=True, text=True)
R = {"gpu": sh("nvidia-smi --query-gpu=name,memory.total --format=csv,noheader").stdout.strip()}; t = time.time()
sh("apt-get update -qq; apt-get install -y -qq zstd pciutils"); r = sh("curl -fsSL https://ollama.com/install.sh | sh"); R["install"] = r.returncode   # without the update the package is not found (30 Dec 2026)
if r.returncode:
    open("answer.json", "w").write(json.dumps({"text": "", "error": "Ollama was not installed: " + (r.stdout + r.stderr)[-300:], **R})); raise SystemExit(0)
os.environ.update(OLLAMA_FLASH_ATTENTION="1", OLLAMA_KV_CACHE_TYPE="q8_0", OLLAMA_NUM_PARALLEL="1", OLLAMA_KEEP_ALIVE="-1", OLLAMA_MODELS="/tmp/models")
subprocess.Popen("ollama serve > /tmp/serve.log 2>&1", shell=True); time.sleep(8); R["pull"] = sh("ollama pull @@M || (sleep 20; ollama pull @@M)").returncode; R["ready_min"] = round((time.time() - t) / 60, 1); d = {}; text = ""
try:
    body = {"model": "@@M", "stream": True, "think": True, "messages": [{"role": "user", "content": base64.b64decode("@@P").decode()}], "options": {"num_ctx": 81920, "num_predict": 22000}}
    with urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"}), timeout=7200) as r:
        for line in r:
            d = json.loads(line); text += (d.get("message") or {}).get("content", "")
            if d.get("error"): raise RuntimeError(d["error"])
except Exception as e: R["error"] = str(e)[:300] + " | " + sh("grep -iE 'error|memory' /tmp/serve.log | tail -3").stdout[-400:]
R["split"] = sh("ollama ps").stdout; R["last"] = {k: v for k, v in d.items() if k != "message"}
open("answer.json", "w").write(json.dumps({"text": text, **R}))
'''


def kaggle(q):
    """The same request on a Kaggle GPU: a private notebook is started, answers once and stops."""
    import base64
    u = os.environ["KAGGLE_USERNAME"].strip(); slug = "wb3d-ai-test-" + re.sub(r"[^a-z0-9]+", "-", M.lower()); d = OUT / "kernel"; shutil.rmtree(d, ignore_errors=True); d.mkdir(); t = time.time()
    (d / "run.py").write_text(KERNEL.replace("@@M", M).replace("@@P", base64.b64encode(q.encode()).decode()), encoding="utf-8")
    (d / "kernel-metadata.json").write_text(json.dumps({"id": f"{u}/{slug}", "title": slug, "code_file": "run.py", "language": "python", "kernel_type": "script", "is_private": True, "enable_gpu": True, "enable_internet": True, "machine_shape": "NvidiaTeslaT4", "dataset_sources": [], "competition_sources": [], "kernel_sources": []}))
    k = lambda *a: subprocess.run(["kaggle", "kernels", *a], capture_output=True, text=True); p = k("push", "-p", str(d), "--accelerator", "NvidiaTeslaT4"); print((p.stdout + p.stderr).replace(u, "<user>")[-400:], flush=True); assert p.returncode == 0 and "error" not in (p.stdout + p.stderr).lower(), "Kaggle did not take the job"
    time.sleep(45); st = ""
    for _ in range(300):
        st = k("status", f"{u}/{slug}").stdout.lower()
        if any(x in st for x in ("complete", "error", "cancel")): break
        time.sleep(30)
    o = OUT / "kout"; shutil.rmtree(o, ignore_errors=True); k("output", f"{u}/{slug}", "-p", str(o)); f = o / "answer.json"
    if not f.exists(): print(st.replace(u, "<user>")[-300:], "".join(x.read_text(errors="replace")[-1200:] for x in o.glob("*.log")).replace(u, "<user>")); raise RuntimeError("no answer from Kaggle")
    a = json.loads(f.read_text()); L = a.get("last") or {}; g = lambda n, t_: round(L.get(n, 0) / max(1e-9, L.get(t_, 1) / 1e9), 1)
    c = {"where": "kaggle", "install": a.get("install"), "pull": a.get("pull"), "gpu": a.get("gpu"), "in": L.get("prompt_eval_count"), "out": L.get("eval_count"), "in_per_s": g("prompt_eval_count", "prompt_eval_duration"), "out_per_s": g("eval_count", "eval_duration"), "ready_min": a.get("ready_min"), "minutes": round((time.time() - t) / 60, 1), "end": L.get("done_reason"), "edits": len(m.EDIT.findall(a["text"])), "error": a.get("error"), "split": (a.get("split") or "")[-160:]}
    res["calls"].append(c); print(c, flush=True)
    if a.get("error"): raise RuntimeError(a["error"][:200])
    return a["text"]


def ask(q, role="code", *a, **k):
    if os.environ.get("WHERE") == "kaggle": return kaggle(q)
    body = {"model": M, "stream": True, "think": "medium" if "gpt-oss" in M else True, "messages": [{"role": "user", "content": q}], "options": {"num_ctx": 81920, "num_predict": 22000}}
    t = time.time(); text, first, d = "", None, {}
    with urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"}), timeout=7200) as r:
        for line in r:
            d = json.loads(line)
            if d.get("error"): raise RuntimeError(d["error"])
            if first is None: first = time.time() - t; print(f"first word after {first / 60:.1f} min", flush=True)
            text += (d.get("message") or {}).get("content", "")
    c = {"in": d.get("prompt_eval_count"), "out": d.get("eval_count"), "in_per_s": round(d.get("prompt_eval_count", 0) / max(1, d.get("prompt_eval_duration", 1) / 1e9), 1), "out_per_s": round(d.get("eval_count", 0) / max(1, d.get("eval_duration", 1) / 1e9), 1), "minutes": round((time.time() - t) / 60, 1), "end": d.get("done_reason"), "edits": len(m.EDIT.findall(text))}
    res["calls"].append(c); print(c, flush=True); return text


def stills(tag, F):
    o = OUT / tag; shutil.rmtree(o, ignore_errors=True)
    subprocess.run(["blender", "-b", "--factory-startup", "--python-exit-code", "1", "-P", str(m.FILM / "3D-leg/blender/film_any.py"), "--", "render", ",".join(map(str, F)), "50", "10", str(o)], env={**os.environ, "FILM": I}, check=True, capture_output=True); return [o / f"{f:05d}.jpg" for f in F]


llm.ask = ask; s = m.load(I); S = json.loads((m.FILM / f"3D-leg/films/{I}.json").read_text(encoding="utf-8"))["scenes"]
# the scene with the most open picture faults (31 Dec 2026: with only scene 1 the test had nothing to repair once that scene was clean)
G = {}
for f in s["build"].get("faults") or []:
    if x := re.match(r"frame (\d+)", f):
        if n := next((c[0] for c in S if c[1] <= int(x[1]) <= c[2]), None): G.setdefault(n, []).append(f)
if not G: sys.exit(f"{I} has no open fault with a frame number: run the test on another story")
scene = max(G, key=lambda n: len(G[n])); faults = G[scene]; F = [int(re.match(r"frame (\d+)", f)[1]) for f in faults]; res["scene"], res["faults"] = scene, faults; print(f"{len(faults)} faults in {scene} at {F}", flush=True)
before = stills("before", F); t = time.time()
try: res["scenes_repaired"] = m.fix_scenes(s, faults)
except Exception as e: res["error"] = str(e)[:300]   # noqa: BLE001
res["minutes"] = round((time.time() - t) / 60, 1)
if res.get("scenes_repaired"):
    after = stills("after", F); subprocess.run(["montage", *sum((["-label", str(f), str(p)] for f, p in zip(F, before)), []), *sum((["-label", f"{f} repaired", str(p)] for f, p in zip(F, after)), []), "-geometry", "360x640+4+4", "-tile", f"{len(F)}x", "-quality", "90", str(OUT / "compare.jpg")], check=True)
    shutil.copy(m.FILM / f"3D-leg/blender/{scene}.py", OUT / "scene.py")
(OUT / "result.json").write_text(json.dumps(res, indent=1), encoding="utf-8"); print("RESULT", json.dumps(res), flush=True)
