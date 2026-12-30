"""Once: brings back the previews that were made before every one was kept (30 Dec 2026). Google Drive still holds the older versions of the files.
    plan      copies the old scenes and videos to versions/, prints the previews that have to be drawn again
    draw      FILM, V: draws the pictures of one old preview again and makes its video"""
import json, os, re, subprocess, sys, time, urllib.request
from pathlib import Path
import timeline as tl
D = "gdrive:YoutubeAutomation/StudioShorts"; R = Path(__file__).resolve().parent.parent
rc = lambda *a: subprocess.run(["rclone", *a, "--retries", "5"], capture_output=True, text=True, check=True).stdout
stamp = lambda t: t[:19].replace("-", "").replace(":", "") + "Z"


def token():
    subprocess.run(["rclone", "about", "gdrive:"], capture_output=True); c = (Path.home() / ".config/rclone/rclone.conf").read_text()
    return json.loads(re.search(r"^token\s*=\s*(.+)$", c[c.index("[gdrive]"):], re.M)[1])["access_token"]


def drive(p, to=None):
    q = urllib.request.Request("https://www.googleapis.com/drive/v3/" + p, headers={"Authorization": "Bearer " + TOK})
    with urllib.request.urlopen(q, timeout=300) as r:
        if to: Path(to).write_bytes(r.read()); return to
        return json.load(r)


def files(folder, rx): return [x for x in json.loads(rc("lsjson", "--files-only", folder)) if re.fullmatch(rx, x["Name"])]
def revs(i): return [(tl.secs(v["modifiedTime"][:19] + "Z"), v["id"], v["modifiedTime"]) for v in drive(f"files/{i}/revisions?pageSize=200&fields=revisions(id,modifiedTime)")["revisions"]]


def plan():
    T, todo = json.loads(Path("/tmp/timeline.json").read_text(encoding="utf-8")), []
    for f in T["films"]:
        if f["channel"] != "whatsbeyond3d": continue
        A = [tl.secs(e["at"]) for e in f["events"] if e["k"] == "review"]
        if not A: continue
        w = f"{D}/_work3d/{f['id']}"; X = {x["Name"]: x["ID"] for x in files(w, r"story\.tgz|preview\.tar")}; S = revs(X["story.tgz"]); P = revs(X["preview.tar"]) if "preview.tar" in X else []; have = rc("lsf", w, "--include", "versions/*", "-R")
        for n, a in enumerate(A):
            s = min(S, key=lambda r: abs(r[0] - a)); v = stamp(time.strftime("%Y-%m-%dT%H:%M:%S", time.gmtime(a)))
            if abs(s[0] - a) > 150 or f"versions/{v}.mp4" in have or f"versions/{v}.smooth.mp4" in have: print(f["id"], v, "skipped"); continue
            if f"versions/{v}.tgz" in have: todo.append({"film": f["id"], "v": v}); continue
            drive(f"files/{X['story.tgz']}/revisions/{s[1]}?alt=media", "/tmp/s.tgz"); rc("copyto", "/tmp/s.tgz", f"{w}/versions/{v}.tgz"); p = [r for r in P if (A[n - 1] if n else 0) - 3000 < r[0] < a]
            if p:
                import quick_video
                d = Path(f"/tmp/{f['id']}_{v}"); d.mkdir(exist_ok=True); (d / "t").mkdir(exist_ok=True); drive(f"files/{X['preview.tar']}/revisions/{max(p)[1]}?alt=media", d / "p.tar"); subprocess.run(["tar", "xf", d / "p.tar", "-C", d / "t"], check=True); subprocess.run(["tar", "xzf", "/tmp/s.tgz", "-C", d], check=True)
                quick_video.make(d / "t", d / f"code/public/{f['id']}/voice.wav", d / "q.mp4"); rc("copyto", str(d / "q.mp4"), f"{w}/versions/{v}.mp4"); print(f["id"], v, "video from the old pictures"); subprocess.run(["rm", "-rf", d])
            else: todo.append({"film": f["id"], "v": v}); print(f["id"], v, "has to be drawn again")
    for film in rc("lsf", "--dirs-only", f"{D}/_work").split():
        for x in files(f"{D}/_work/{film}", r"preview_(en|hi)\.mp4"):
            have = rc("lsf", f"{D}/_work/{film}", "--include", "versions/*", "-R")
            for _, rid, t in revs(x["ID"]):
                if stamp(t) in have: continue
                drive(f"files/{x['ID']}/revisions/{rid}?alt=media", "/tmp/p.mp4"); rc("copyto", "/tmp/p.mp4", f"{D}/_work/{film}versions/{stamp(t)}.{x['Name'][8:10]}.mp4"); print(film, stamp(t), "old video copied")
    with open(os.environ["GITHUB_OUTPUT"], "a") as o: o.write("todo=" + json.dumps(todo) + "\n")


def draw():
    import quick_video
    i, v = os.environ["FILM"], os.environ["V"]; w = f"{D}/_work3d/{i}/versions/{v}"; rc("copyto", f"{w}.tgz", "/tmp/s.tgz"); subprocess.run(["tar", "xzf", "/tmp/s.tgz", "-C", R / "film"], check=True)
    n = json.loads((R / f"film/code/src/videos/{i}/beats.json").read_text(encoding="utf-8"))["total"]
    subprocess.run(["blender", "-b", "--factory-startup", "--python-exit-code", "1", "-P", R / "film/3D-leg/blender/film_any.py", "--", "render", ",".join(map(str, range(0, n, 6))), "33", "8", "/tmp/fr"], check=True, stdout=subprocess.DEVNULL)
    quick_video.make("/tmp/fr", R / f"film/code/public/{i}/voice.wav", "/tmp/q.mp4"); rc("copyto", "/tmp/q.mp4", f"{w}.mp4"); print("done")


if __name__ == "__main__":
    if sys.argv[1] == "plan": TOK = token(); plan()
    else: draw()
