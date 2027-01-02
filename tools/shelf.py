"""The story files of a channel, read so that one bad file or one film that keeps crashing never stops the others (2 Jan 2027: a broken
icecubetray.json stopped every 3D run; a story that crashes was picked again every hour)."""
import datetime as dt, json
from pathlib import Path

CRASHES, REST_H = 3, 24   # after 3 crashes in a row a film rests a day, the next one takes its place, then it gets one try a day
SCRIPT_TRIES = 3          # runs a script may need to reach the bar before it is given up


def stories(folder):
    out = []
    for p in sorted(Path(folder).glob("*.json")):
        try:
            s = json.loads(p.read_text(encoding="utf-8"))
            if isinstance(s, dict) and s.get("id") == p.stem: out.append(s); continue
            why = "its id is not its file name"
        except (ValueError, OSError) as e: why = str(e)[:120]
        print(f"[shelf] {p.name} cannot be used and is left out: {why}", flush=True)
    return out


_utc = lambda: dt.datetime.now(dt.timezone.utc)


def parked(s, at=None):
    c = s.get("crash") or {}
    return c.get("n", 0) >= CRASHES and c.get("at", "") > ((at or _utc()) - dt.timedelta(hours=REST_H)).strftime("%Y-%m-%dT%H:%M:%SZ")


def crashed(s, e):
    """Counts a crash on the film; the caller saves it."""
    s["crash"] = {"n": (s.get("crash") or {}).get("n", 0) + 1, "at": _utc().strftime("%Y-%m-%dT%H:%M:%SZ"), "why": str(e)[:240]}
    return s
