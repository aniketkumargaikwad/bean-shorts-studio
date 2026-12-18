"""studio/growth/feed.json: what the dashboard's Research and Growth brain tabs show, newest first.

- research: every research cycle (the topic researcher, the growth brain's new topics, the owner's or Claude's
  own additions): what was found (topic, series, first line, score, sources) and what happened to it since
  (made, waiting, dropped and why). Built from studio/topics.json, where each topic carries `added` and `source`.
- brain: each daily growth-brain report (studio/growth/reports/*.md), plus the current plan directions,
  LEARNINGS.md and the one-line summary.
- decisions: strategy commits to this repo (not the automatic "produce:" ones), so owner/Claude decisions show
  next to the brain's.

    python tools/feed.py              # rebuild (cloud runs call this)
    python tools/feed.py --backfill   # one-off: give old topics `added`/`source` from git history
"""

import argparse
import datetime as dt
import json
import re
import subprocess
import sys
from collections import OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GROWTH = ROOT / "studio" / "growth"
TOPICS = ROOT / "studio" / "topics.json"
OUT = GROWTH / "feed.json"
SOURCE_LABEL = {"researcher": "Topic researcher", "growth-brain": "Growth brain", "manual": "Owner / Claude"}


def now():
    return dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def read(p, default):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def stamp(source):
    """Give every topic that has no `added` yet the current time and this source. Returns their ids."""
    t = read(TOPICS, {"topics": []})
    ts, new = now(), []
    for x in t["topics"]:
        if not x.get("added"):
            x["added"] = ts
            x.setdefault("source", source)
            new.append(x["id"])
    if new:
        TOPICS.write_text(json.dumps(t, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    return new


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, encoding="utf-8").stdout


def backfill():
    """Date each old topic by the commit that first added it to topics.json."""
    first = {}
    for line in reversed(git("log", "--format=%H %cI %s", "--", "studio/topics.json").splitlines()):
        sha, when, subj = line.split(" ", 2)
        try:
            ids = {x["id"] for x in json.loads(git("show", f"{sha}:studio/topics.json"))["topics"]}
        except (ValueError, KeyError):
            continue
        for i in ids:
            if i not in first:
                utc = dt.datetime.fromisoformat(when).astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                first[i] = (utc, "researcher" if subj.startswith("produce:") else "manual")
    t = read(TOPICS, {"topics": []})
    n = 0
    for x in t["topics"]:
        if not x.get("added") and x["id"] in first:
            x["added"], src = first[x["id"]]
            x.setdefault("source", "growth-brain" if x.get("source") == "growth-brain" else src)
            n += 1
    TOPICS.write_text(json.dumps(t, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    return n


def outcome(x, made):
    st = x.get("status")
    if st == "done" or x["id"] in made:
        return "made", x.get("title") or ""
    if st in ("dropped", "skipped", "failed"):
        return st, x.get("dropped_why") or x.get("reason") or ""
    if st in ("in_progress", "authored"):
        return "in production", ""
    return "waiting", f"score {x.get('score')}"


def research():
    t = read(TOPICS, {"topics": []})["topics"]
    made = {p.name for p in (ROOT / "studio" / "public" / "episodes").iterdir() if (p / "script.json").exists()}
    cycles = OrderedDict()
    for x in sorted(t, key=lambda x: x.get("added") or "", reverse=True):
        key = ((x.get("added") or "unknown")[:13], x.get("source") or "researcher")
        cycles.setdefault(key, []).append(x)
    out = []
    for (hour, src), xs in cycles.items():
        rows = []
        for x in xs:
            st, why = outcome(x, made)
            rows.append({"id": x["id"], "series": x.get("series"), "format": x.get("format"), "hook": x.get("hook"),
                         "angle": x.get("angle"), "score": x.get("score"), "sources": len(x.get("sources") or []),
                         "status": st, "why": why})
        n = {s: sum(r["status"] == s for r in rows) for s in ("made", "waiting", "dropped", "skipped", "failed")}
        out.append({"at": xs[0].get("added"), "source": src, "label": SOURCE_LABEL.get(src, src), "found": len(rows),
                    "actions": ", ".join(f"{v} {k}" for k, v in n.items() if v) or "added to the backlog",
                    "topics": rows})
    return out


def brain():
    out = []
    for p in sorted((GROWTH / "reports").glob("*.md"), reverse=True):
        out.append({"date": p.stem, "report": p.read_text(encoding="utf-8")})
    plan = read(GROWTH / "plan.json", {})
    learn = (GROWTH / "LEARNINGS.md").read_text(encoding="utf-8") if (GROWTH / "LEARNINGS.md").exists() else ""
    summary = (GROWTH / "last_summary.txt").read_text(encoding="utf-8").strip() if (GROWTH / "last_summary.txt").exists() else ""
    arms = [{k: a.get(k) for k in ("id", "name", "status")} for a in plan.get("arms", [])]
    return out, {"updated": plan.get("updated"), "directions": plan.get("directions", {}), "explore": plan.get("explore"),
                 "arms": arms, "learnings": learn, "summary": summary}


def decisions(old):
    """Strategy commits (everything except the bots' produce/growth ones), merged with what the feed had."""
    seen = {d["sha"]: d for d in old}
    for line in git("log", "-200", "--format=%h%x1f%cI%x1f%s%x1f%b%x1e").split("\x1e"):
        parts = line.strip("\n").split("\x1f")
        if len(parts) < 3:
            continue
        sha, when, subj = parts[0].strip(), parts[1], parts[2]
        body = parts[3] if len(parts) > 3 else ""
        if not sha or re.match(r"(produce|growth|revoice)\b", subj) or "[skip feed]" in subj:
            continue
        body = re.sub(r"\n*Co-Authored-By:.*", "", body, flags=re.S).strip()
        seen[sha] = {"sha": sha, "at": dt.datetime.fromisoformat(when).astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                     "title": subj, "detail": body[:1200]}
    return sorted(seen.values(), key=lambda d: d["at"], reverse=True)[:150]


def build():
    old = read(OUT, {})
    reports, current = brain()
    feed = {"updated": now(), "research": research(), "brain": reports, "brain_now": current,
            "decisions": decisions(old.get("decisions", [])),
            "profiles": read(GROWTH / "profiles.json", None)}   # ig-profile rubric scores (checked by hand)
    OUT.write_text(json.dumps(feed, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    return feed


def main():
    a = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    a.add_argument("--backfill", action="store_true")
    o = a.parse_args()
    if o.backfill:
        print(f"backfilled {backfill()} topics")
    f = build()
    print(f"feed: {len(f['research'])} research cycles, {len(f['brain'])} brain reports, {len(f['decisions'])} decisions")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
