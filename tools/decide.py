"""The owner's own decision about a video in production (dashboard, Production tab; workflow decide.yml). All channels.
    CHANNEL, STORY, STEP = script|preview|check, CHOICE = accept|rework, VERSION = which preview, NOTE = what to change
A film that is being repaired right now is stopped first. Accept: that very version goes on. Rework: his words are the next repair list."""
import datetime as dt, json, os, re, subprocess, sys, time, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent; D = "gdrive:YoutubeAutomation/StudioShorts"
SLUG = {"whatsbeyond3d": "whats-beyond-3d", "toonmanexplains": "toonman-explains", "toonmanexplainshindi": "toonman-explains-hindi"}
rc = lambda *a, check=True: subprocess.run(["rclone", *a, "--retries", "5"], capture_output=True, text=True, check=check).stdout


def when(note, wb):
    """'0:31 fingers in the pot' -> the way each producer writes a fault with a time."""
    out = []
    for l in [x.strip(" -*\t") for x in re.split(r"[\n;]+", note) if x.strip(" -*\t")]:
        m = re.search(r"(?<!\d)(\d{1,2}):([0-5]\d)(?!\d)", l); t = int(m[1]) * 60 + int(m[2]) if m else None
        out.append(f"(owner) {l}" if t is None else f"frame {t * 30} (owner): {l}" if wb else f"at {t} s (owner): {l}")
    return out


def decide(s, step, choice, v, note, lang, wb, at):
    """Changes the story; returns what has to happen on Drive: list of ("version", v) / ("queue",)."""
    b, todo = s.setdefault("build", {"rounds": 0, "fixes": 0, "faults": []}), []; s.setdefault("owner", {}); s.pop("note", None)
    s["owner"].update({"at": at, "step": step, "choice": choice, **({"v": v} if v else {}), **({"note": note} if note else {})}); s["owner"].pop("v" if not v else "", None); s["owner"].pop("note" if not note else "", None)
    if choice == "rework":
        assert note, "say what should be changed"
        s.pop("owner_approved", None); s[lang].pop("owner_approved", None)
        if step == "script": s["status"] = "scripted"; s.pop("script_ok", None); s.pop("judge", None); s["owner"]["wish"] = note
        else:
            if v: todo.append(("version", v))
            b.update(faults=when(note, wb), fix_first=True, rounds=min(b.get("rounds", 0), 5), fixes=min(b.get("fixes", 0), 6)); b.pop("best", None); s["status"] = "building"
            if b.get("last"): b["last"]["minor"], b["last"]["improve"] = [], []
            (s.get("qa") or {}).pop(lang, None)
    elif step == "script": s["owner"]["script"] = True; s["script_ok"] = at; s["status"] = "scripted"
    elif step == "preview":
        if v: todo.append(("version", v))
        s["owner_approved"] = s[lang]["owner_approved"] = True; b.update(faults=[], fix_first=False); s["status"] = "rendering"; (s.get("qa") or {}).pop(lang, None)
    elif step == "check":
        q = (s.get("qa") or {}).get(lang); assert s["status"] == "held" or q, "there is no finished video yet"; q["pass"] = q["owner_approved"] = True; s["owner_approved"] = s[lang]["owner_approved"] = True; s["status"] = "queued"; todo.append(("queue",))
    return todo


def gh(path, data=None, method=None):
    r = urllib.request.Request(f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/actions/{path}", json.dumps(data).encode() if data is not None else None, {"Authorization": f"Bearer {os.environ['GH_TOKEN']}", "Accept": "application/vnd.github+json", "User-Agent": "decide"}, method=method)
    with urllib.request.urlopen(r, timeout=60) as x: t = x.read(); return json.loads(t) if t else {}


def stop_running(story, wf):
    for f in rc("lsf", f"{D}/_live", check=False).split():
        if not f.startswith(wf): continue
        try: L = json.loads(rc("cat", f"{D}/_live/{f}", check=False) or "{}")
        except ValueError: continue
        if L.get("film") != story: continue
        r = gh(f"runs/{L['run']}")
        if r["status"] == "completed": continue
        print("stopping the repair that is running"); gh(f"runs/{L['run']}/cancel", {}, "POST")
        for n in range(60):
            time.sleep(10)
            if gh(f"runs/{L['run']}")["status"] == "completed": return
            if n == 30: gh(f"runs/{L['run']}/force-cancel", {}, "POST")
        raise SystemExit("the running repair did not stop")


def main():
    e = os.environ; ch, i, step, choice, v, note = e["CHANNEL"], e["STORY"], e["STEP"], e["CHOICE"], e.get("VERSION", ""), e.get("NOTE", "").strip()[:900]
    assert ch in SLUG and re.fullmatch(r"[\w-]{1,60}", i) and step in ("script", "preview", "check") and choice in ("accept", "rework") and re.fullmatch(r"(\d{8}T\d{6}Z)?", v), "unknown decision"
    wb = ch == "whatsbeyond3d"; wf, lang = ("wb3d", "hi") if wb else ("toon", "hi" if ch.endswith("hindi") else "en"); f = ROOT / ("wb3d" if wb else "toonman") / f"stories/{i}.json"; work = f"{D}/{'_work3d' if wb else '_work'}/{i}"
    git = lambda *a: subprocess.run(["git", *a], cwd=ROOT, check=True, capture_output=True, text=True).stdout
    stop_running(i, wf); at = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    if v and step == "preview": assert rc("lsf", f"{work}/versions/{v}.tgz", check=False).strip(), "the scenes of this preview are not on Drive"
    git("fetch", "-q", "origin", "main"); git("reset", "-q", "--hard", "origin/main"); s = json.loads(f.read_text(encoding="utf-8")); assert s.get(lang) and s["status"] != "queued", "this video is finished already"
    todo = decide(s, step, choice, v, note, lang, wb, at)
    for t in todo:
        if t[0] == "version": rc("copyto", f"{work}/versions/{t[1]}.tgz", "/tmp/v.tgz"); os.utime("/tmp/v.tgz"); rc("copyto", "/tmp/v.tgz", f"{work}/story.tgz")   # a new time: old HD pieces count as out of date
        if t[0] == "queue":
            L = [x for x in rc("lsf", f"{D}/{SLUG[ch]}/held").split() if x.startswith(i + ".")]; assert f"{i}.mp4" in L, "the finished video is not in the held folder"
            for x in sorted(L, key=lambda x: x.endswith(".post.json")): rc("moveto", f"{D}/{SLUG[ch]}/held/{x}", f"{D}/{SLUG[ch]}/queue/{x}")
    if step == "preview" or choice == "rework":
        for x in ("frames", "parts"): rc("purge", f"{work}/{x}", check=False)
    for n in range(5):
        f.write_text(json.dumps(s, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n"); git("add", str(f)); git("commit", "-qm", f"Owner's decision: {i} {step} {choice}")
        if subprocess.run(["git", "push", "-q", e["PUSH_URL"], "HEAD:main"], cwd=ROOT).returncode == 0: break
        time.sleep(4); git("fetch", "-q", "origin", "main"); git("reset", "-q", "--hard", "origin/main")
    else: raise SystemExit("the decision could not be saved")
    if s["status"] != "queued": gh(f"workflows/{wf}.yml/dispatches", {"ref": "main", "inputs": {"story": i, **({"lane": s.get("lane") or "a"} if wb else {"lang": lang})}}, "POST")
    print(f"{i}: {step} {choice}, now {s['status']}")


if __name__ == "__main__": main()
