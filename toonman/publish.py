"""After the gate: queue a passed video for posting, or hold it, and show the result on the dashboard.

    python toonman/publish.py one <id> <lang> <video.mp4> <report.json>   Drive: queue (pass) or held (fail)
    python toonman/publish.py collect <folder of *.report.json>           story files + toonman/dashboard.json
    python toonman/publish.py finish <id>                                 after a pass: keep the new sets and characters, clean up
"""
import datetime as dt, json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "toonman"))
DRIVE, SLUG = "gdrive:YoutubeAutomation/StudioShorts", {"en": "toonman-explains", "hi": "toonman-explains-hindi"}


def story_path(i):
    return ROOT / "toonman" / "stories" / f"{i}.json"


def rclone(*a):
    subprocess.run(["rclone", *map(str, a), "--retries", "5", "--timeout", "300s"], check=True)


def post_json(story, lang, rep):
    """What the posting job reads. Earlier stories go out first; a better-scored one wins a tie."""
    s = story[lang]
    return {"title": s["title"], "description": s["description"] + "\n\n" + " ".join(s["hashtags"]), "hashtags": s["hashtags"],
            "tags": s["tags"], "comment": s.get("comment"), "format": "story-3d", "score": max(40, 100 - 3 * int(story.get("order") or 15)), "seconds": rep["seconds"],
            "made_by": "toonman-cloud", "qa": {"score": rep["score"], "scores": rep["scores"], "owner_approved": rep["owner_approved"]}}


def one(i, lang, video, report):
    story, rep = json.loads(story_path(i).read_text(encoding="utf-8")), json.loads(Path(report).read_text(encoding="utf-8"))
    dest, tmp = f"{DRIVE}/{SLUG[lang]}/{'queue' if rep['pass'] else 'held'}", Path(report).parent
    at = min(float(story[lang].get("thumb_at", 1)), rep["seconds"] - 1)
    for name, w in ((f"{i}.jpg", 1080), (f"{i}.sm.jpg", 360)):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(at), "-i", video, "-frames:v", "1", "-vf", f"scale={w}:-2", "-q:v", "3" if w > 400 else "5", str(tmp / name)], check=True)
        rclone("copyto", tmp / name, f"{dest}/{name}")
    rclone("copyto", video, f"{dest}/{i}.mp4")
    (tmp / "post.json").write_text(json.dumps(post_json(story, lang, rep), ensure_ascii=False, indent=1), encoding="utf-8")
    rclone("copyto", tmp / "post.json", f"{dest}/{i}.post.json")   # last: it tells the posting job the video is complete
    if rep["pass"]:   # an earlier held copy of this video is out of date now
        subprocess.run(["rclone", "delete", f"{DRIVE}/{SLUG[lang]}/held", "--include", f"{i}.*"], check=False)
    print(f"{i} {lang}: {'queued' if rep['pass'] else 'held'}")


def collect(folder):
    from score import langs, rebuild
    now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    for f in sorted(Path(folder).rglob("*.report.json")):
        i, lang = f.name.split(".")[:2]
        s, r = json.loads(story_path(i).read_text(encoding="utf-8")), json.loads(f.read_text(encoding="utf-8"))
        r["at"] = now
        s.setdefault("qa", {})[lang] = r
        done = [s["qa"][l]["pass"] for l in langs(s) if l in s["qa"]]
        s["status"], s["updated"] = "queued" if all(done) else "held", now
        story_path(i).write_text(json.dumps(s, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
        print(i, lang, r["score"], "pass" if r["pass"] else "held")
    rebuild()


def finish(i):
    """A passed story's sources become the engine for the next ones, so the library of sets and roles grows."""
    s = json.loads(story_path(i).read_text(encoding="utf-8"))
    if s["status"] != "queued":
        return print(f"{i} is {s['status']}: its work stays for the next repair")
    from score import langs
    # each channel has its own engine file: both are made at the same time, and one must not overwrite the other's new sets
    day, mine = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%d"), f"{DRIVE}/_engine/engine.{langs(s)[0]}.tgz"
    if subprocess.run(["rclone", "lsf", mine], capture_output=True, text=True).stdout.strip():
        rclone("moveto", mine, f"{DRIVE}/_engine/old/engine.{langs(s)[0]}-{day}-before-{i}.tgz")
    rclone("moveto", f"{DRIVE}/_work/{i}/story.tgz", mine)
    # only the render pieces this workflow made; deleted for good, because Drive's trash counts as used space (owner, 26 Dec)
    rclone("purge", f"{DRIVE}/_work/{i}/parts", "--drive-use-trash=false")
    print(f"{i}: engine updated")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    {"one": one, "collect": collect, "finish": finish}[sys.argv[1]](*sys.argv[2:])
