"""One real scene repair by a model that runs on this machine (Ollama), to measure speed and quality. Changes nothing in the production.
    MODEL=gpt-oss:20b STORY=crickethelmet python wb3d/ollama_test.py"""
import json, os, re, shutil, subprocess, sys, time, urllib.request
from pathlib import Path
R = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(R / "wb3d"), str(R / "tools"), str(R / "toonman")]
import llm, make as m
M, I = os.environ["MODEL"], os.environ["STORY"]; res = {"model": M, "calls": []}; OUT = R / "ollama_out"; OUT.mkdir(exist_ok=True)


def ask(q, role="code", *a, **k):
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


llm.ask = ask; s = m.load(I); a, z = 0, json.loads((m.FILM / f"3D-leg/films/{I}.json").read_text(encoding="utf-8"))["scenes"][0][2]
faults = [f for f in s["build"]["faults"] if (x := re.match(r"frame (\d+)", f)) and int(x[1]) <= z and "(P2)" in f]; F = [int(re.match(r"frame (\d+)", f)[1]) for f in faults]; print(f"{len(faults)} faults in scene 1 at {F}", flush=True)
before = stills("before", F); t = time.time()
try: res["scenes_repaired"] = m.fix_scenes(s, faults)
except Exception as e: res["error"] = str(e)[:300]   # noqa: BLE001
res["minutes"] = round((time.time() - t) / 60, 1)
if res.get("scenes_repaired"):
    after = stills("after", F); subprocess.run(["montage", *sum((["-label", str(f), str(p)] for f, p in zip(F, before)), []), *sum((["-label", f"{f} repaired", str(p)] for f, p in zip(F, after)), []), "-geometry", "360x640+4+4", "-tile", f"{len(F)}x", "-quality", "90", str(OUT / "compare.jpg")], check=True)
    shutil.copy(m.FILM / f"3D-leg/blender/s_{I}_1.py", OUT / "scene.py")
(OUT / "result.json").write_text(json.dumps(res, indent=1), encoding="utf-8"); print("RESULT", json.dumps(res), flush=True)
