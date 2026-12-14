"""Turns StudioShorts/_performance.json (written by the YTAutomation tick from YouTube Analytics) into a
short brief that the topic researcher and the episode writer read, so the autopilot learns from what
viewers actually watched, not from raw views.

    python tools/perf_brief.py perf.json      print the brief for a local copy of the file

The key number is "stayed": the share of viewers who didn't swipe away (YouTube's engaged views / views).
YouTube pushes a Short past its first ~1,000-viewer test when many viewers stay; ~70% is the usual
rule of thumb. "watched" is the average share of the Short watched (over 100% means replays).
"""
import json
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EPISODES = ROOT / "studio" / "public" / "episodes"
LANG = {"beanexplains": "EN", "beansamjhaye": "HI"}


def _hook(ep):
    try:
        lines = json.loads((EPISODES / ep / "script.json").read_text(encoding="utf-8")).get("lines") or []
        return str(lines[0]).strip()[:140] if lines else ""
    except (OSError, ValueError):
        return ""


def _pct(x):
    return "–" if x is None else f"{x * 100:.0f}%" if x <= 1.5 else f"{x:.0f}%"


MIN_VIEWS = 50  # a language version with fewer views says nothing (1 view can read as 100% stayed)


def _formats():
    try:
        t = json.loads((ROOT / "studio" / "topics.json").read_text(encoding="utf-8"))
        return {x["id"]: x.get("format") for x in t.get("topics", [])}
    except (OSError, ValueError):
        return {}


def _script_format(tid):
    try:
        return json.loads((EPISODES / tid / "script.json").read_text(encoding="utf-8")).get("format")
    except (OSError, ValueError):
        return None


def topics(perf):
    """One entry per topic (EN + HI together, weighted by views); only versions with analytics and
    at least MIN_VIEWS views count."""
    out, fmt = {}, _formats()
    for r in perf.get("shorts", []):
        if r.get("engaged_rate") is None or r.get("channel") not in LANG or (r.get("views") or 0) < MIN_VIEWS:
            continue
        tid = r["episode"][:-3] if r["episode"].endswith("_hi") else r["episode"]
        t = out.setdefault(tid, {"id": tid, "format": fmt.get(tid) or _script_format(tid) or r.get("format"), "langs": {}})
        t["langs"][LANG[r["channel"]]] = r
    for t in out.values():
        w = [(x.get("views") or 0) for x in t["langs"].values()]
        t["stayed"] = sum(x["engaged_rate"] * v for x, v in zip(t["langs"].values(), w)) / sum(w)
        t["watched"] = sum((x.get("avg_pct_viewed") or 0) * v for x, v in zip(t["langs"].values(), w)) / sum(w)
        t["subs"] = sum(x.get("subs_gained") or 0 for x in t["langs"].values())
        t["views"] = sum(x.get("views") or 0 for x in t["langs"].values())
    return sorted(out.values(), key=lambda t: -t["stayed"])


def format_winner(perf, min_n=4, margin=0.04):
    """The format whose Shorts clearly keep more viewers (None if it's close or there's too little data)."""
    by = {}
    for t in topics(perf):
        if t["format"] in ("story-2d", "build-up-3d"):
            by.setdefault(t["format"], []).append(t["stayed"])
    if len(by) < 2 or any(len(v) < min_n for v in by.values()):
        return None
    (f1, m1), (_, m2) = sorted(((f, statistics.mean(v)) for f, v in by.items()), key=lambda x: -x[1])
    return f1 if m1 - m2 >= margin else None


def brief(perf):
    ts = topics(perf)
    if not ts:
        return ""
    out = ["## How our published Shorts did (YouTube Analytics, through " + str(perf.get("through")) + ")", "",
           "**stayed** = share of viewers who didn't swipe away (the number that decides whether YouTube pushes a "
           "Short past its first ~1,000 viewers; aim for 70%+). **watched** = average share of the Short watched. "
           "Treat these as the goal, not raw views.", ""]
    for key, c in (perf.get("channels") or {}).items():
        if c.get("views"):
            out.append(f"- {LANG.get(key, key)} channel, last 28 days: {c['views']:,} views, stayed "
                       f"{_pct(c['engagedViews'] / c['views'])}, watched {_pct(c.get('averageViewPercentage'))}, "
                       f"subscribers +{c.get('subscribersGained', 0)} / -{c.get('subscribersLost', 0)}")
    by = {}
    for t in ts:
        by.setdefault(t["format"], []).append(t)
    for f, items in sorted(by.items()):
        out.append(f"- format {f}: {len(items)} topics, average stayed {_pct(statistics.mean(t['stayed'] for t in items))}, "
                   f"watched {_pct(statistics.mean(t['watched'] for t in items))}")
    if "build-up-3d" in by:
        out.append("- The Bean channels are 2D only since 14 Dec 2026 (owner decision): the build-up-3d rows are "
                   "history, not an option. Learn from their first lines and length, never from their format.")
    try:
        exps = json.loads((ROOT / "studio" / "growth" / "experiments.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        exps = {}
    out += ["", "| topic | format | arm | stayed | watched | views | subs | length | first line (EN) |", "|---|---|---|---|---|---|---|---|---|"]
    for t in ts:
        secs = next((x.get("seconds") for x in t["langs"].values() if x.get("seconds")), None)
        langs = " ".join(f"{k} {_pct(v['engaged_rate'])}" for k, v in sorted(t["langs"].items()))
        hook = _hook(t["id"]).replace("|", "/")
        out.append(f"| {t['id']} | {t['format']} | {(exps.get(t['id']) or {}).get('arm', '–')} | {_pct(t['stayed'])} ({langs}) | {_pct(t['watched'])} | {t['views']:,} | "
                   f"{t['subs']} | {f'{secs:.0f}s' if secs else '–'} | {hook} |")
    n = max(1, min(3, len(ts) // 3))
    out += ["", "Best at keeping viewers: " + ", ".join(t["id"] for t in ts[:n]) +
            ". Worst: " + ", ".join(t["id"] for t in ts[-n:]) + ".",
            "Before you start, compare the best and the worst: their subject, how fast the first line lands, "
            "how concrete the first image is, and their length. Do more of what the best share and avoid what "
            "the worst share. The numbers are real but small samples: weigh patterns, not single Shorts."]
    return "\n".join(out)


if __name__ == "__main__":
    print(brief(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))))
