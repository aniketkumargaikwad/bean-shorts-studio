"""Autopilot: keeps both studio channels stocked with new Shorts, with no human in the loop.

Runs on the laptop (Windows Task Scheduler, daily + when the laptop comes back after a missed run):
  1. sync a private worktree of YTAutomation at origin/main
  2. queue any finished studio videos that aren't queued yet (Drive StudioShorts/<channel>/queue + state/queue.json, pushed)
  3. if a channel has fewer than TARGET_DAYS of approved Shorts waiting, produce new topics:
       research (Claude + web search, when the backlog is low) -> author EN + HI episode (Claude, fact-checked,
       self-reviewed stills) -> render + master + QA (deterministic) -> queue + push
  4. the cloud tick (YTAutomation, hourly) posts them at the reserved slots; the dashboard shows everything.

    python tools/autopilot.py               normal run
    python tools/autopilot.py --dry-run     report what it would do
    python tools/autopilot.py --produce 1   force producing N topics now
Log: channels/_shared/autopilot.log
"""
import argparse, datetime as dt, json, os, re, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHARED = ROOT / "channels" / "_shared"
LOG = SHARED / "autopilot.log"
LOCK = SHARED / "autopilot.lock"
TOPICS = ROOT / "studio" / "topics.json"
YTA = Path(os.environ.get("YTA_REPO", ROOT.parent / "Short3DVideo" / "YTAutomation"))
AUTO = Path(os.environ.get("YTA_AUTO", ROOT.parent / "Short3DVideo" / "YTAutomation-auto"))
BASH = os.environ.get("GIT_BASH", r"C:\Program Files\Git\bin\bash.exe" if os.name == "nt" else "bash")
STUDIO_CHANNELS = ["beanexplains", "beansamjhaye"]
TARGET_DAYS = 5          # keep at least this many approved Shorts queued per channel
MAX_PER_RUN = 3          # topics produced per run at most (each = EN + HI video); stops once TARGET_DAYS is reached
CLAUDE_TIMEOUT = 75 * 60
ALLOWED = ("Read,Write,Edit,Glob,Grep,WebSearch,WebFetch,"
           "Bash(python:*),Bash(python3:*),Bash(node:*),Bash(npx:*),Bash(ffmpeg:*),Bash(ffprobe:*),"
           "Bash(ls:*),Bash(cat:*),Bash(cd:*),Bash(mkdir:*),Bash(grep:*)")


def log(msg):
    SHARED.mkdir(parents=True, exist_ok=True)
    line = f"[{dt.datetime.now():%Y-%m-%d %H:%M:%S}] {msg}"
    print(line, flush=True)
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(line + "\n")


def run(cmd, cwd=ROOT, timeout=None, input=None, check=True, env=None):
    p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout, input=input,
                       shell=isinstance(cmd, str), encoding="utf-8", errors="replace",
                       env={**(os.environ if env is None else env), "PYTHONIOENCODING": "utf-8"})
    if check and p.returncode != 0:
        raise RuntimeError(f"{cmd if isinstance(cmd, str) else ' '.join(map(str, cmd))[:200]} -> exit {p.returncode}: {(p.stderr or p.stdout)[-800:]}")
    return p


# ---------- lock ----------
def take_lock():
    if LOCK.exists() and time.time() - LOCK.stat().st_mtime < 6 * 3600:
        log("another autopilot run is active (lock); exiting")
        return False
    LOCK.write_text(str(os.getpid()))
    return True


# ---------- YTAutomation worktree ----------
def sync_auto():
    if not AUTO.exists():
        run(["git", "-C", str(YTA), "fetch", "-q", "origin"])
        run(["git", "-C", str(YTA), "worktree", "add", "--detach", str(AUTO), "origin/main"])
    run(["git", "fetch", "-q", "origin"], cwd=AUTO)
    run(["git", "checkout", "-q", "--detach", "-f", "origin/main"], cwd=AUTO)


def yta_state(name, default):
    p = AUTO / "state" / f"{name}.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default


def queued_days():
    q = yta_state("queue", [])
    cfg = json.loads((AUTO / "config" / "settings.json").read_text(encoding="utf-8"))
    out = {}
    for ch in STUDIO_CHANNELS:
        per_day = max(1, int(cfg["channels"].get(ch, {}).get("per_day_after_ramp", 1)))
        n = sum(1 for x in q if x.get("channel") == ch and x.get("review") == "approved" and not x.get("hold"))
        out[ch] = n / per_day
    return out


def enqueue(dry=False):
    args = [sys.executable, "tools/enqueue_studio.py"] + (["--dry-run"] if dry else ["--push"])
    p = run(args, cwd=AUTO, timeout=4 * 3600, check=False)
    tail = (p.stdout or "").strip().splitlines()[-1:] or [p.stderr[-300:]]
    log(f"enqueue: {tail[0]}")
    if p.returncode != 0:
        raise RuntimeError(f"enqueue failed: {(p.stderr or p.stdout)[-600:]}")


def report(status, msg):
    """Put a line on the dashboard's Pipeline page (state/runs.json on YTAutomation main)."""
    code = ("from engine.core import record_run; import sys; record_run('studio', sys.argv[1], sys.argv[2])")
    for _ in range(3):
        try:
            sync_auto()
            run([sys.executable, "-c", code, status, msg[:300]], cwd=AUTO)
            run(["git", "add", "state/runs.json"], cwd=AUTO)
            run(["git", "commit", "-q", "-m", f"studio: autopilot {status}"], cwd=AUTO)
            if run(["git", "push", "-q", "origin", "HEAD:main"], cwd=AUTO, check=False).returncode == 0:
                return
        except Exception as exc:  # noqa: BLE001
            log(f"report failed: {exc}")
    log("could not report to the dashboard")


# ---------- topics ----------
def load_topics():
    return json.loads(TOPICS.read_text(encoding="utf-8"))


def save_topics(t):
    TOPICS.write_text(json.dumps(t, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


class ClaudeLoginError(RuntimeError):
    """Claude Code can't sign in (expired login): not the topic's fault, retry it next run."""


def claude(prompt, timeout=CLAUDE_TIMEOUT):
    exe = "claude.cmd" if os.name == "nt" else "claude"
    # the writer browses the web: keep Drive/GitHub credentials out of its environment
    env = {k: v for k, v in os.environ.items() if k not in ("RCLONE_CONF", "RCLONE_CONFIG", "GITHUB_TOKEN", "GH_TOKEN")}
    p = run([exe, "-p", "--permission-mode", "acceptEdits", "--allowedTools", ALLOWED, "--max-turns", "150",
             "--output-format", "text"], input=prompt, timeout=timeout, check=False, env=env)
    out = (p.stdout or "").strip()
    log(f"claude exit {p.returncode}: {out[-300:]}")
    text = out + (p.stderr or "")
    if p.returncode != 0 and re.search(r"hit your .{0,20}limit|usage limit|rate.?limit|overloaded", text, re.I):
        raise ClaudeLoginError(f"Claude usage limit reached, retrying next run ({out[-120:]})")
    if p.returncode != 0 and re.search(r"authenticat|OAuth|/login|API key", text, re.I):
        raise ClaudeLoginError("Claude Code login expired. Fix once: run `claude setup-token` and save the token as "
                               "the GitHub secret CLAUDE_CODE_OAUTH_TOKEN of bean-shorts-studio (see README)")
    return p.returncode, out


# Set by tools/cloud_produce.py from StudioShorts/_performance.json (tools/perf_brief.py): how our published
# Shorts did on YouTube Analytics. Appended to the research and writing prompts; empty = nothing to learn from.
PERF_BRIEF = ""
EXPERIMENT = ""   # set per topic by tools/cloud_produce.py (tools/growth.py writer_block): the hook arm to test
BEAN_FORMATS = ("story-2d",)  # owner 14 Dec 2026: Bean channels are 2D only, never build-up-3d or other 3D
WINNER_FORMAT = None  # a format that clearly keeps more viewers may run twice in a row


def with_perf(prompt):
    return prompt + ("\n\n" + PERF_BRIEF if PERF_BRIEF else "")


def ensure_backlog():
    t = load_topics()
    new = [x for x in t["topics"] if x["status"] == "new"]
    if len(new) >= 4:
        return
    log(f"backlog low ({len(new)} new topics): researching 10 more")
    prompt = (ROOT / "tools" / "prompts" / "research.md").read_text(encoding="utf-8").replace("{n}", "10")
    claude(with_perf(prompt), timeout=40 * 60)
    try:  # date the new topics for the dashboard's Research tab (studio/growth/feed.json)
        import feed  # noqa: E402
        log(f"research: added {feed.stamp('researcher') or 'nothing'}")
    except Exception as exc:  # noqa: BLE001
        log(f"research log skipped: {exc}")


def next_topic():
    t = load_topics()
    done = [x for x in t["topics"] if x["status"] == "done"]
    last_fmt = done[-1]["format"] if done else None
    new = [x for x in t["topics"] if x["status"] == "new" and not (ROOT / "studio" / "public" / "episodes" / x["id"]).exists()]
    if not new:
        return None
    # Bean channels are 2D only (owner, 14 Dec 2026: the build-up-3d test lost on views and was ended).
    # No 3D style of any kind is made here.
    new = [x for x in new if x.get("format") in BEAN_FORMATS]
    if not new:
        return None
    try:
        share = json.loads((ROOT / "studio" / "growth" / "plan.json").read_text(encoding="utf-8")).get("format_test", {}).get("share")
    except Exception:  # noqa: BLE001
        share = None
    if share:
        allowed = [x for x in new if share.get(x["format"], 0) > 0] or new
        recent = [x["format"] for x in done[-8:]]
        gap = lambda f: share.get(f, 0) - (recent.count(f) / len(recent) if recent else 0)  # how far below its share
        allowed.sort(key=lambda x: (-round(gap(x["format"]), 2), -x.get("score", 0)))
        return allowed[0]
    new.sort(key=lambda x: (x["format"] == last_fmt and x["format"] != WINNER_FORMAT, -x.get("score", 0)))
    return new[0]


def set_status(tid, status, **extra):
    t = load_topics()
    for x in t["topics"]:
        if x["id"] == tid:
            x["status"] = status
            x.update(extra)
    save_topics(t)


# ---------- produce ----------
class RenderError(RuntimeError):
    """The episode is written but did not render; it can be rendered again without re-writing it.
    fixable: the episode itself is at fault (broken frames, a crash in its code), so rendering it again
    unchanged would fail the same way; repair() hands the problem to the writer first."""

    def __init__(self, msg, fixable=False):
        super().__init__(msg)
        self.fixable = fixable


def author(topic):
    """Claude researches, fact-checks and writes the EN + HI episode. Ends with status 'authored'."""
    tid = topic["id"]
    log(f"producing '{tid}' ({topic['format']}): {topic['hook']}")
    set_status(tid, "in_progress", started=dt.datetime.now().isoformat(timespec="seconds"))
    prompt = (ROOT / "tools" / "prompts" / "author.md").read_text(encoding="utf-8")
    prompt = prompt.replace("{id}", tid).replace("{format}", topic["format"]).replace("{topic}", json.dumps(topic, ensure_ascii=False))
    claude(with_perf(prompt) + ("\n\n" + EXPERIMENT if EXPERIMENT else ""))
    authored_ok(tid)
    set_status(tid, "authored")


def authored_ok(tid):
    status_f = ROOT / "studio" / "public" / "episodes" / tid / "autopilot.json"
    if not status_f.exists():
        raise RuntimeError("authoring did not finish (no autopilot.json)")
    st = json.loads(status_f.read_text(encoding="utf-8"))
    if not st.get("ok"):
        raise RuntimeError(f"authoring rejected the topic: {st.get('reason')}")
    for ep in (tid, f"{tid}_hi"):
        if not (ROOT / "studio" / "public" / "episodes" / ep / "timeline.json").exists():
            raise RuntimeError(f"{ep}: no timeline.json")
    return st


def shot_at(ep, sec):
    """The timeline shot that is on screen at `sec` seconds: (id, start) or (None, None)."""
    f = ROOT / "studio" / "public" / "episodes" / ep / "timeline.json"
    try:
        shots = json.loads(f.read_text(encoding="utf-8")).get("shots", [])
    except (OSError, ValueError):
        return None, None
    cur = None
    for s in shots:
        if s.get("s", 0) <= sec:
            cur = s
    return (cur["id"], cur["s"]) if cur else (None, None)


def render(tid):
    """Deterministic render + master + QA into the channel folders. Raises RenderError on failure."""
    st = authored_ok(tid)
    rlog_f = SHARED / "render_log.txt"
    start = rlog_f.stat().st_size if rlog_f.exists() else 0  # judge only what this render writes
    p = run([BASH, "tools/render_all.sh", tid, f"{tid}_hi"], timeout=int(os.environ.get("RENDER_ALL_TIMEOUT", 4 * 3600)), check=False)
    if p.returncode != 0:
        raise RenderError(f"render_all.sh exit {p.returncode}: {(p.stderr or p.stdout)[-300:]}")
    with open(rlog_f, "rb") as fh:
        fh.seek(start)
        rlog = fh.read().decode("utf-8", errors="replace")
    for ep in (tid, f"{tid}_hi"):
        qa = re.findall(rf"^{re.escape(ep)}: 1080x1920 .*$", rlog, re.M)
        fl = re.search(rf"^{re.escape(ep)}: frames=\d+ broken=(\d+)(?: first@([\d.]+)s ranges=\[([\d, ]*)\])?", rlog, re.M)
        if not qa:
            failed = re.search(rf"^FAILED {re.escape(ep)} exit (\d+)", rlog, re.M)
            code = int(failed.group(1)) if failed else None
            if code == 124:
                raise RenderError(f"{ep}: render hit the time limit")
            elog = SHARED / f".render_{ep}.log"
            tail = elog.read_text(encoding="utf-8", errors="replace")[-1500:] if elog.exists() else ""
            raise RenderError(f"{ep}: render crashed (exit {code}). End of its log:\n{tail}", fixable=bool(tail))
        if fl and int(fl.group(1)) > 0 and not st.get("allow_flash"):
            first = float(fl.group(2) or 0)
            secs = [int(x) for x in (fl.group(3) or "").replace(" ", "").split(",") if x]
            where = sorted({f"'{sid}' (starts {ss:.2f}s)" for sid, ss in (shot_at(ep, s + 0.5) for s in secs or [first]) if sid})
            raise RenderError(f"{ep}: {fl.group(1)} broken (near-white/near-black) frames from {first:.2f}s "
                              f"(seconds {secs}), in shot {', '.join(where) or '?'}", fixable=True)
        log(f"rendered {qa[-1]}")
    set_status(tid, "done", finished=dt.datetime.now().isoformat(timespec="seconds"), title=st.get("title"))


def repair(tid, problem):
    """The writer fixes an episode that rendered badly, from the render problem. Keeps status 'authored'."""
    log(f"repairing '{tid}': {problem[:200]}")
    prompt = (ROOT / "tools" / "prompts" / "repair.md").read_text(encoding="utf-8")
    claude(prompt.replace("{id}", tid).replace("{problem}", problem))
    authored_ok(tid)


def produce(topic):
    author(topic)
    render(topic["id"])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--produce", type=int, default=None, help="force producing N topics")
    opts = ap.parse_args()
    if not take_lock():
        return
    try:
        log("autopilot start")
        sync_auto()
        enqueue(dry=opts.dry_run)            # 1. anything finished but not queued yet
        days = queued_days()
        log("queued days: " + ", ".join(f"{k} {v:.0f}" for k, v in days.items()))
        todo = opts.produce if opts.produce is not None else (MAX_PER_RUN if min(days.values()) < TARGET_DAYS else 0)
        if opts.dry_run:
            log(f"DRY: would produce {todo} topic(s); next: {(next_topic() or {}).get('id')}")
            return
        for i in range(todo):
            topic = None
            if i and opts.produce is None:
                days = queued_days()  # each topic adds 1 Short per channel; stop once stocked
                if min(days.values()) >= TARGET_DAYS:
                    log("queued days: " + ", ".join(f"{k} {v:.1f}" for k, v in days.items()) + " (stocked)")
                    break
            try:
                ensure_backlog()
                topic = next_topic()
                if not topic:
                    log("no topic available"); break
                produce(topic)
                sync_auto()
                enqueue()
            except ClaudeLoginError as exc:
                log(f"PAUSED: {exc}")
                if topic:
                    set_status(topic["id"], "new")
                report("error", f"autopilot paused: {exc}")
                break
            except Exception as exc:  # noqa: BLE001
                tid = topic["id"] if topic else "?"
                log(f"FAILED {tid}: {str(exc)[:500]}")
                if topic:
                    set_status(tid, "failed", reason=str(exc)[:300])
                report("error", f"autopilot {tid}: {str(exc)[:250]}")
        log("autopilot done")
    except Exception as exc:  # noqa: BLE001
        log(f"autopilot error: {str(exc)[:800]}")
    finally:
        LOCK.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
