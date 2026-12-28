"""Growth loop: experiments on how each Short is written, measured on real numbers, decided daily.

Pieces (all in studio/growth/, committed, so every decision has a history):
  plan.json         arms (hook / storytelling strategies with the writer's instructions), exploration share,
                    topic directions for the researcher. Rewritten daily by the growth brain.
  experiments.json  {topic id: {"arm": ..., "at": ...}}: which arm each episode was written with.
  LEARNINGS.md      short, evidence-backed rules the researcher and writer read before every episode.
  topic_scores.json {topic id: {"score": n, "skip": bool, "why": ...}}: the brain's re-ranking of the backlog.
  new_topics.json   [topic, ...]: topics the brain found (trends), merged into studio/topics.json by the producer.
  reports/<date>.md the daily report; last_summary.txt is its one line (also shown on the dashboard).

The brain only writes these files; tools/cloud_produce.py applies them (merge_brain) before it picks a
topic, so the two jobs never edit studio/topics.json at the same time.

    python tools/growth.py brain [--dry-run]   the daily review (GitHub Actions: .github/workflows/growth.yml)
    python tools/growth.py stats perf.json     per-arm numbers for a local copy of _performance.json
"""
import argparse
import datetime as dt
import json
import os
import random
import re
import statistics
import subprocess
import sys
from pathlib import Path

BEAN_FORMATS = ("story-2d",)  # owner 14 Dec 2026: Bean channels are 2D only, never build-up-3d or other 3D
ROOT = Path(__file__).resolve().parent.parent
G = ROOT / "studio" / "growth"
PLAN, EXPS, LEARN = G / "plan.json", G / "experiments.json", G / "LEARNINGS.md"
SCORES, NEW_TOPICS, REPORTS = G / "topic_scores.json", G / "new_topics.json", G / "reports"
TOPICS = ROOT / "studio" / "topics.json"
START = dt.date(2026, 12, 13)  # day 1 of the 30-day push the owner set on 13 Dec 2026
TARGETS = {"youtube_subscribers": 10000, "instagram_followers": 10000, "views": 50_000_000, "watch_hours": 40000}


def _read(p, default):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def _write(p, data):
    Path(p).parent.mkdir(parents=True, exist_ok=True)
    Path(p).write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def plan():
    return _read(PLAN, {"arms": [], "explore": 0.3})


def active_arms():
    return [a for a in plan().get("arms", []) if a.get("status", "active") == "active"]


# ---------- per-arm results ----------

def arm_stats(perf):
    """{arm: {"n", "stayed", "ig_views", "subs"}} over topics written with that arm (YouTube + Instagram)."""
    import perf_brief  # noqa: E402  (same folder)
    exps = _read(EXPS, {})
    by = {}
    for t in perf_brief.topics(perf):
        arm = (exps.get(t["id"]) or {}).get("arm")
        if arm:
            by.setdefault(arm, []).append(t)
    ig = {}
    for r in perf.get("shorts", []):
        tid = r["episode"][:-3] if r["episode"].endswith("_hi") else r["episode"]
        arm = (exps.get(tid) or {}).get("arm")
        if arm and r.get("ig_views") is not None:
            ig.setdefault(arm, []).append(r["ig_views"])
    return {a: {"n": len(ts), "stayed": round(statistics.mean(t["stayed"] for t in ts), 3),
                "subs": sum(t["subs"] for t in ts),
                "ig_views": round(statistics.mean(ig[a])) if ig.get(a) else None} for a, ts in by.items()}


def pick_arm(perf, rng=random):
    """Thompson-style choice: each arm's stayed share gets noise that shrinks with more samples; an untried
    arm is tried first. A share of picks (plan.explore) is uniform, so no arm is starved."""
    arms = active_arms()
    if not arms:
        return None
    stats = arm_stats(perf) if perf else {}
    untried = [a for a in arms if a["id"] not in stats]
    if untried:
        return rng.choice(untried)
    if rng.random() < float(plan().get("explore", 0.3)):
        return rng.choice(arms)
    def draw(a):
        s = stats[a["id"]]
        return rng.gauss(s["stayed"], 0.12 / (s["n"] ** 0.5))
    return max(arms, key=draw)


def assign(topic_id, perf):
    """Arm for a topic about to be written (kept if it already has one). Returns the arm dict or None."""
    exps = _read(EXPS, {})
    arms = {a["id"]: a for a in plan().get("arms", [])}
    if topic_id in exps and exps[topic_id].get("arm") in arms:
        return arms[exps[topic_id]["arm"]]
    arm = pick_arm(perf)
    if arm:
        exps[topic_id] = {"arm": arm["id"], "at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")}
        _write(EXPS, exps)
    return arm


def writer_block(arm):
    """Text appended to the writer's prompt for this episode."""
    if not arm:
        return ""
    return (f"## This episode's experiment: {arm['id']} ({arm.get('name', '')})\n\n"
            f"Write the hook and the story this way, in BOTH languages:\n{arm['instruction']}\n\n"
            "Everything else in these instructions still applies (facts, length, style). The result is measured "
            "on how many viewers stay past the first seconds, how much of the Short they watch, and follows.")


def context():
    """Lessons + directions the researcher and writer read (appended after the performance brief)."""
    parts = []
    if LEARN.exists():
        parts.append("## Lessons from our own numbers (growth brain, updated daily)\n\n" + LEARN.read_text(encoding="utf-8").strip())
    if (G / "MARKET.md").exists():
        parts.append((G / "MARKET.md").read_text(encoding="utf-8").strip())
    ft = plan().get("format_test") or {}
    if ft.get("share"):
        mix = ", ".join(f"{k} {round(v * 100)}%" for k, v in ft["share"].items())
        parts.append(f"## Format\n\nBean channels are 2D only ({mix}). Owner's decision on 14 Dec 2026: never propose "
                     "build-up-3d or any other 3D style.")
    d = plan().get("directions") or {}
    if d:
        parts.append("## Topic directions (growth brain)\n\n" + "\n".join(f"- **{k}**: {v}" for k, v in d.items()))
    return "\n\n".join(parts)


# ---------- the producer applies the brain's topic decisions ----------

def merge_brain(topics_path=TOPICS):
    """New topics in, re-scores and skips applied. Returns a short note."""
    t = _read(topics_path, {"topics": []})
    have = {x["id"] for x in t["topics"]}
    added = 0
    for x in _read(NEW_TOPICS, []):
        if x.get("id") and x["id"] not in have and x.get("format") in BEAN_FORMATS and x.get("hook"):
            t["topics"].append({**x, "status": "new", "source": "growth-brain",
                                "added": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")})
            have.add(x["id"])
            added += 1
    scored = 0
    for x in t["topics"]:
        s = _read(SCORES, {}).get(x["id"]) if x["status"] == "new" else None
        if s:
            if s.get("skip"):
                x["status"], x["reason"] = "skipped", s.get("why", "growth brain")
            elif isinstance(s.get("score"), (int, float)):
                x["score"] = s["score"]
            scored += 1
    Path(topics_path).write_text(json.dumps(t, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return f"growth brain: {added} new topics, {scored} re-scored"


# ---------- the daily brain ----------

def data_pack(perf):
    import perf_brief  # noqa: E402
    exps = _read(EXPS, {})
    day = (dt.date.today() - START).days + 1
    tot = perf.get("totals") or {}
    subs = sum((v or {}).get("youtube_subscribers") or 0 for v in tot.values())
    fol = sum((v or {}).get("instagram_followers") or 0 for v in tot.values())
    views = sum(r.get("views") or 0 for r in perf.get("shorts", [])) + \
        sum((r.get("ig_views") or 0) + (r.get("fb_views") or 0) for r in perf.get("shorts", []))
    rows = []
    for r in perf.get("shorts", []):
        tid = r["episode"][:-3] if r["episode"].endswith("_hi") else r["episode"]
        r = {**r, "format": episode_format(r["episode"])}
        rows.append({**{k: r.get(k) for k in ("episode", "channel", "format", "seconds", "published_at", "slot_hour",
                                              "views", "engaged_rate", "avg_pct_viewed", "subs_gained", "shares",
                                              "ig_views", "ig_reach", "ig_shares", "ig_saves", "ig_likes", "fb_views")},
                     "arm": (exps.get(tid) or {}).get("arm"), "first_line": perf_brief._hook(tid)})
    return {"today": dt.date.today().isoformat(), "day_of_30": day, "targets": TARGETS,
            "progress": {"youtube_subscribers": subs, "instagram_followers": fol, "views_all_platforms": views},
            "totals": tot, "channels_28d": perf.get("channels"), "analytics_through": perf.get("through"),
            "arms": arm_stats(perf), "plan": plan(), "format_compare": format_compare(rows), "shorts": rows}


def episode_format(ep):
    """story-2d / build-up-3d from the episode's script.json (the performance file only says "studio")."""
    base = ep[:-3] if ep.endswith("_hi") else ep
    for e in (ep, base):
        f = ROOT / "studio" / "public" / "episodes" / e / "script.json"
        if f.exists():
            fmt = _read(f, {}).get("format")
            if fmt:
                return fmt
    for x in _read(TOPICS, {}).get("topics", []):
        if x.get("id") == base:
            return x.get("format")
    return None


def format_compare(rows):
    """Per channel and format: Shorts, median views, median stayed rate, median % viewed, subs gained."""
    import statistics as st
    out = {}
    for r in rows:
        if r.get("format") not in ("story-2d", "build-up-3d"):
            continue
        out.setdefault(r["channel"], {}).setdefault(r["format"], []).append(r)
    res = {}
    for ch, fm in out.items():
        res[ch] = {}
        for f, g in fm.items():
            er = [x["engaged_rate"] for x in g if x.get("engaged_rate") is not None]
            av = [x["avg_pct_viewed"] for x in g if x.get("avg_pct_viewed") is not None]
            res[ch][f] = {"shorts": len(g), "median_views": st.median([x.get("views") or 0 for x in g]),
                          "median_stayed": round(st.median(er), 3) if er else None,
                          "median_pct_viewed": round(st.median(av), 1) if av else None,
                          "subs": sum(x.get("subs_gained") or 0 for x in g),
                          "median_ig_views": st.median([x.get("ig_views") or 0 for x in g])}
    return res


def validate():
    """The brain's files must parse and keep the expected shape; returns a list of problems."""
    errs = []
    p = _read(PLAN, None)
    if not isinstance(p, dict) or not isinstance(p.get("arms"), list) or not p["arms"]:
        errs.append("plan.json: missing arms")
    else:
        for a in p["arms"]:
            if not (a.get("id") and a.get("instruction")):
                errs.append(f"plan.json: arm without id/instruction: {a}")
        if not any(a.get("status", "active") == "active" for a in p["arms"]):
            errs.append("plan.json: no active arm")
        ft = p.get("format_test")
        if ft is not None:
            sh = (ft or {}).get("share") or {}
            if sh != {"story-2d": 1.0}:
                errs.append(f"plan.json: format_test.share must stay {{'story-2d': 1.0}} (owner: Bean is 2D only): {sh}")
    for f, typ in ((EXPS, dict), (SCORES, dict), (NEW_TOPICS, list)):
        if f.exists() and not isinstance(_read(f, None), typ):
            errs.append(f"{f.name}: not valid JSON {typ.__name__}")
    for x in _read(NEW_TOPICS, []):
        if not (x.get("id") and x.get("hook") and x.get("format") in BEAN_FORMATS and len(x.get("sources") or []) >= 2):
            errs.append(f"new_topics.json: incomplete topic {x.get('id')}")
    return errs


def brain(dry=False):
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import autopilot as ap  # noqa: E402
    import cloud_produce as cp  # noqa: E402
    perf = json.loads(cp.rclone("cat", cp.PERF_FILE, check=False) or "{}")
    if not perf.get("shorts"):
        cp.report("warn", "growth brain: no performance data yet")
        return
    pack = data_pack(perf)
    REPORTS.mkdir(parents=True, exist_ok=True)
    (G / "data_pack.json").write_text(json.dumps(pack, ensure_ascii=False, indent=1), encoding="utf-8")
    prompt = (ROOT / "tools" / "prompts" / "growth.md").read_text(encoding="utf-8").replace("{today}", pack["today"])
    if dry:
        print(prompt[:1500], "\n...\n", json.dumps(pack["progress"]), json.dumps(pack["arms"]))
        return
    before = {f: f.read_text(encoding="utf-8") if f.exists() else None for f in (PLAN, EXPS, LEARN, SCORES, NEW_TOPICS)}
    ap.claude(prompt, research=False)   # numbers in, decisions out: no web needed
    # experiments.json belongs to the producer (which arm each episode was written with): never the brain's to change
    if before[EXPS] is None:
        EXPS.unlink(missing_ok=True)
    else:
        EXPS.write_text(before[EXPS], encoding="utf-8")
    errs = validate()
    if errs:  # put the previous versions back; a broken plan must never reach the producer
        for f, text in before.items():
            if text is None:
                f.unlink(missing_ok=True)
            else:
                f.write_text(text, encoding="utf-8")
        cp.report("error", "growth brain: rejected its own output: " + "; ".join(errs)[:250])
        return
    summary = (G / "last_summary.txt").read_text(encoding="utf-8").strip() if (G / "last_summary.txt").exists() else "done"
    cp.report("ok", f"growth brain day {pack['day_of_30']}: {summary}"[:300])


def main():
    a = argparse.ArgumentParser()
    a.add_argument("cmd", choices=["brain", "stats", "validate"])
    a.add_argument("file", nargs="?")
    a.add_argument("--dry-run", action="store_true")
    o = a.parse_args()
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    if o.cmd == "brain":
        brain(o.dry_run)
    elif o.cmd == "stats":
        print(json.dumps(arm_stats(_read(o.file, {})), indent=1))
    else:
        print(validate() or "ok")


if __name__ == "__main__":
    main()
