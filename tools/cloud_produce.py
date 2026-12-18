"""Cloud producer: runs on GitHub Actions (.github/workflows/produce.yml), never on a laptop.

Each run:
  1. counts the Shorts waiting in Drive StudioShorts/<channel>/queue/ (one .mp4 per queued Short)
  2. if a channel has fewer than TARGET_DAYS of posts waiting, makes up to MAX_TOPICS new topics:
     research (Claude + web search, when the backlog is low) -> author EN + HI (Claude, fact-checked,
     self-reviewed stills) -> render + master + QA (tools/render_all.sh)
  3. uploads each finished video to StudioShorts/<channel>/queue/:
     <ep>.mp4, <ep>.jpg, <ep>.sm.jpg, then <ep>.post.json last (the signal that it is complete)
  4. the YTAutomation hourly tick picks those up (engine/studio_ingest.py), posts them at the slots,
     and shows this run's result on the dashboard (from StudioShorts/_studio_runs.json).

    python tools/cloud_produce.py              normal run
    python tools/cloud_produce.py --force 1    make 1 topic even if the queue is full
    python tools/cloud_produce.py --dry-run    only report the queue
Env: DRIVE_REMOTE (gdrive), STUDIO_DRIVE_ROOT (YoutubeAutomation/StudioShorts), PER_DAY (2),
     TARGET_DAYS (5), MAX_TOPICS (2), CLAUDE_CODE_OAUTH_TOKEN, REMOTION_GL=swangle.
"""
import argparse, datetime as dt, json, os, subprocess, sys, tempfile, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import autopilot as ap  # noqa: E402  (shares topic handling, Claude calls and the render/QA gate)
import chanlib  # noqa: E402
import perf_brief  # noqa: E402
import growth  # noqa: E402

REMOTE = os.environ.get("DRIVE_REMOTE", "gdrive")
DRIVE_ROOT = os.environ.get("STUDIO_DRIVE_ROOT", "YoutubeAutomation/StudioShorts")
PER_DAY = int(os.environ.get("PER_DAY", "2"))
TARGET_DAYS = float(os.environ.get("TARGET_DAYS", "5"))
MAX_TOPICS = int(os.environ.get("MAX_TOPICS", "2"))
RENDER_TRIES = int(os.environ.get("RENDER_TRIES", "3"))  # renders a written episode may have before it is given up
RUN_BUDGET = float(os.environ.get("RUN_BUDGET_MIN", "320")) * 60  # stop starting work after this (job limit 350 min)
REPAIR_MIN = 25 * 60  # time a repair by the writer may take
T0 = time.monotonic()
RUNS_FILE = f"{REMOTE}:{DRIVE_ROOT}/_studio_runs.json"
ROOT_SHARED = Path(__file__).resolve().parent.parent / "channels" / "_shared"
PERF_FILE = f"{REMOTE}:{DRIVE_ROOT}/_performance.json"  # YouTube Analytics per Short, written by the YTAutomation tick

_claude = ap.claude


def guarded_claude(*args, **kw):
    """The writer browses the web and runs commands, so the Drive login file is moved out of reach
    while it works (this repo is public; a hostile page must not be able to read it)."""
    conf = os.environ.get("RCLONE_CONFIG")
    hidden = f"{conf}.away" if conf else None
    if conf and os.path.exists(conf):
        os.replace(conf, hidden)
    try:
        return _claude(*args, **kw)
    finally:
        if hidden and os.path.exists(hidden):
            os.replace(hidden, conf)


ap.claude = guarded_claude


def rclone(*args, timeout=900, check=True):
    p = subprocess.run(["rclone", *args, "--contimeout", "60s", "--timeout", "120s", "--retries", "3"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout)
    if check and p.returncode != 0:
        raise RuntimeError(f"rclone {args[0]} failed: {p.stderr[-400:]}")
    return p.stdout


def folder(slug):
    return f"{REMOTE}:{DRIVE_ROOT}/{slug}"


def queued_days():
    out = {}
    for slug in chanlib.all_channels():
        names = rclone("lsf", "--files-only", f"{folder(slug)}/queue", check=False).split()
        out[slug] = sum(1 for n in names if n.endswith(".mp4")) / PER_DAY
    return out


PERF = [{}]


def load_performance():
    """Give the researcher and writer the retention brief (tools/perf_brief.py). Never fatal."""
    try:
        perf = json.loads(rclone("cat", PERF_FILE, check=False) or "{}")
        PERF[0] = perf
        ap.PERF_BRIEF = "\n\n".join(x for x in (perf_brief.brief(perf), growth.context()) if x)
        ap.WINNER_FORMAT = None  # Bean is 2D only (owner, 14 Dec 2026): there is no format to pick between
        n = len(perf_brief.topics(perf))
        ap.log(f"performance brief: {n} topics with analytics (through {perf.get('through')})")
    except Exception as exc:  # noqa: BLE001
        ap.log(f"no performance brief: {exc}")


def report(status, msg):
    """Add a line to StudioShorts/_studio_runs.json; the tick copies new lines to the dashboard's Pipeline page."""
    ap.log(f"report {status}: {msg}")
    try:
        runs = json.loads(rclone("cat", RUNS_FILE, check=False) or "[]")
    except ValueError:
        runs = []
    runs.insert(0, {"at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "status": status,
                    "message": msg[:300], "run": os.environ.get("GITHUB_RUN_ID", "")})
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as f:
        json.dump(runs[:40], f, ensure_ascii=False, indent=1)
    try:
        rclone("copyto", f.name, RUNS_FILE)
    except Exception as exc:  # noqa: BLE001
        ap.log(f"report upload failed: {exc}")
    finally:
        os.unlink(f.name)


def upload(ep):
    """Send one finished episode to its channel's Drive queue folder (post.json last)."""
    slug = chanlib.channel_of(ep)
    d = Path(chanlib.video_dir(ep))
    mp4, thumb = d / f"{ep}.mp4", d / "thumb.jpg"
    post = json.loads((d / "post.json").read_text(encoding="utf-8"))
    dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp4)],
                         capture_output=True, text=True).stdout.strip()
    post["seconds"] = round(float(dur), 2) if dur else None
    post["made_by"] = "cloud-studio"
    dest = f"{folder(slug)}/queue"
    rclone("copyto", str(mp4), f"{dest}/{ep}.mp4", timeout=1800)
    if thumb.exists():
        rclone("copyto", str(thumb), f"{dest}/{ep}.jpg")
        from PIL import Image
        sm = d / "thumb.sm.jpg"
        with Image.open(thumb) as im:
            im = im.convert("RGB")
            im.thumbnail((360, 640))
            im.save(sm, "JPEG", quality=72, optimize=True, progressive=True)
        rclone("copyto", str(sm), f"{dest}/{ep}.sm.jpg")
    pj = d / "post.cloud.json"
    pj.write_text(json.dumps(post, ensure_ascii=False, indent=1), encoding="utf-8")
    rclone("copyto", str(pj), f"{dest}/{ep}.post.json")
    ap.log(f"uploaded {ep} -> {dest}")


def waiting_render():
    return [x for x in ap.load_topics()["topics"] if x["status"] == "authored"]


def left():
    return RUN_BUDGET - (time.monotonic() - T0)


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--force", type=int, default=0, help="make N topics even if the queue is full")
    a.add_argument("--dry-run", action="store_true")
    opts = a.parse_args()
    days = queued_days()
    ap.log("queued days: " + ", ".join(f"{k} {v:.1f}" for k, v in days.items()))
    todo = opts.force or (MAX_TOPICS if min(days.values()) < TARGET_DAYS else 0)
    if opts.dry_run or not todo:
        ap.log(f"{'DRY: ' if opts.dry_run else ''}nothing to make" if not todo else f"DRY: would make {todo}")
        return
    try:
        ap.log(growth.merge_brain())  # the growth brain's new topics and re-scores
    except Exception as exc:  # noqa: BLE001
        ap.log(f"growth merge skipped: {exc}")
    load_performance()
    made, render_took = [], 0.0
    while len(made) < todo:
        if made and not opts.force and min(queued_days().values()) >= TARGET_DAYS:
            break
        topic = None
        try:
            topic = next(iter(waiting_render()), None)  # written earlier, only a good render is missing
            if topic:
                need = (REPAIR_MIN if topic.get("fix") else 0) + max(render_took * 1.3, 20 * 60)
                if render_took and left() < need:
                    ap.log(f"'{topic['id']}' waits for the next run ({left() / 60:.0f} min left here)")
                    break
                if topic.get("fix"):
                    ap.repair(topic["id"], topic["fix"])
                    ap.set_status(topic["id"], "authored", fix=None)
                ap.log(f"rendering '{topic['id']}' (written earlier, render try {topic.get('render_tries', 0) + 1})")
            else:
                if made and left() < 3 * 3600:
                    break  # a new topic (write + 3D render) needs about 3 hours
                ap.ensure_backlog()
                topic = ap.next_topic()
                if not topic:
                    report("warn", "cloud studio: no topic available")
                    break
                arm = growth.assign(topic["id"], PERF[0])
                ap.EXPERIMENT = growth.writer_block(arm)
                ap.log(f"experiment for '{topic['id']}': {arm['id'] if arm else 'none'}")
                ap.author(topic)
            t = time.monotonic()
            try:
                ap.render(topic["id"])
            finally:
                render_took = time.monotonic() - t
            for ep in (topic["id"], f"{topic['id']}_hi"):
                upload(ep)
            made.append(topic["id"])
            report("ok", f"cloud studio: made '{topic['id']}' (EN + HI) and queued it")
        except ap.ClaudeLoginError as exc:
            if topic:
                ap.set_status(topic["id"], "authored" if topic.get("status") == "authored" else "new")
            report("error", f"cloud studio paused: {exc}")
            break
        except ap.RenderError as exc:
            tries = (topic.get("render_tries") or 0) + 1
            if tries >= RENDER_TRIES:
                ap.set_status(topic["id"], "failed", reason=str(exc)[:300], render_tries=tries, fix=None)
                report("error", f"cloud studio {topic['id']}: gave up after {tries} renders: {str(exc)[:200]}")
                break
            ap.set_status(topic["id"], "authored", reason=str(exc)[:300], render_tries=tries,
                          fix=str(exc)[:2000] if exc.fixable else None)
            if exc.fixable:
                report("warn", f"cloud studio {topic['id']}: render check failed ({str(exc)[:160]}); repairing it")
                continue  # repaired and rendered again right away if time allows, else by the next run
            report("error", f"cloud studio {topic['id']}: render failed (try {tries} of {RENDER_TRIES}), next run renders it again")
            break  # a render problem will hit the next topic too
        except Exception as exc:  # noqa: BLE001
            tid = topic["id"] if topic else "?"
            if topic:
                ap.set_status(tid, "failed", reason=str(exc)[:300])
            report("error", f"cloud studio {tid}: {str(exc)[:250]}")
            break
    ap.log(f"done: made {made or 'nothing'}")
    dashboard_files()
    again_if_low(made)


def dashboard_files():
    """Script scores (tools/score_script.py, the owner's ig-/yt- skill checks) and the Research / Growth brain
    feed (tools/feed.py) that the Shorts Control Room shows. Cached and fast; never fatal."""
    for name, fn in (("script scores", lambda: len(__import__("score_script").collect())),
                     ("feed", lambda: len(__import__("feed").build()["research"]))):
        try:
            ap.log(f"{name}: {fn()}")
        except Exception as exc:  # noqa: BLE001
            ap.log(f"{name} skipped: {exc}")


def again_if_low(made):
    """GitHub drops most scheduled runs (one a day ran, of three, for a week in Dec 2026), so a run that made
    something (or left a written episode to render) asks for the next run itself while a live channel is below
    TARGET_DAYS. The workflow's last step starts it; a run that made nothing never re-triggers (no loops)."""
    live = [s for s in os.environ.get("LIVE_CHANNELS", "").split(",") if s]
    if not live or not (made or waiting_render()):
        return
    days = queued_days()
    low = {s: round(days.get(s, 0), 1) for s in live if days.get(s, 0) < TARGET_DAYS}
    if low:
        Path(ROOT_SHARED, ".produce_again").write_text(json.dumps(low), encoding="utf-8")
        ap.log(f"queue still low {low}: asking for another run now")


if __name__ == "__main__":
    main()
