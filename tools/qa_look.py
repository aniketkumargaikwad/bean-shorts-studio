"""Look QA: does the picture carry as much detail, contrast and light as the reference Shorts that hit 1M+?
(Owner, 21 Dec 2026: "what did QA do, it missed so many detailing, lighting".)

Each frame (2 per second, 360 px wide) is measured on six things a viewer feels before they can name them:
  detail      fine texture energy: luma minus its 5 px blur (flat plastic surfaces score low)
  contrast    spread of brightness (std of luma)
  range       p97 - p3 of luma: real darks and real highlights in the same frame
  colour      Hasler-Suesstrunk colourfulness
  light pools how uneven the light is across the frame (std of 16x16 block means): lamps, windows, rim light;
              flat, evenly lit frames score low
  haze        mean dark channel (min RGB under a 15 px min filter): washed-out, milky frames score HIGH (bad)
The reference band comes from the videos in "Short video references/" (built once, cached in tools/qa_look_baseline.json).
A metric whose median is below the references' 25th percentile WARNs, below 70 % of it FAILs (haze: above the 75th).
It also counts "flat frames" (detail below the references' 10th percentile): over 25 % of the video FAILs.

    python tools/qa_look.py <video.mp4>            # report
    python tools/qa_look.py --rebuild-baseline     # re-measure the references
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import minimum_filter, uniform_filter

ROOT = Path(__file__).resolve().parents[1]
REFS = ROOT / "Short video references"
BASE = Path(__file__).with_name("qa_look_baseline.json")
W, H = 360, 640
METRICS = ("detail", "contrast", "range", "colour", "light pools", "haze")


def frames(path, fps=2):
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"fps={fps},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    raw = subprocess.run(cmd, capture_output=True).stdout
    n = len(raw) // (W * H * 3)
    return np.frombuffer(raw[: n * W * H * 3], np.uint8).reshape(n, H, W, 3).astype(np.float32) / 255.0


def measure(f):
    luma = 0.2126 * f[..., 0] + 0.7152 * f[..., 1] + 0.0722 * f[..., 2]
    detail = float(np.mean(np.abs(luma - uniform_filter(luma, 5))))
    rg, yb = f[..., 0] - f[..., 1], 0.5 * (f[..., 0] + f[..., 1]) - f[..., 2]
    colour = float(np.hypot(rg.std(), yb.std()) + 0.3 * np.hypot(rg.mean(), yb.mean()))
    blocks = luma[: H // 16 * 16, : W // 16 * 16].reshape(H // 16, 16, W // 16, 16).mean(axis=(1, 3))
    haze = float(minimum_filter(f.min(axis=2), 15).mean())
    p3, p97 = np.percentile(luma, [3, 97])
    return {"detail": detail, "contrast": float(luma.std()), "range": float(p97 - p3), "colour": colour,
            "light pools": float(blocks.std()), "haze": haze}


def video_metrics(path):
    return [measure(f) for f in frames(path)]


def baseline(rebuild=False):
    if BASE.exists() and not rebuild:
        return json.loads(BASE.read_text())
    rows = []
    for v in sorted(REFS.glob("*.mp4")):
        rows += video_metrics(v)
    out = {m: {p: float(np.percentile([r[m] for r in rows], p)) for p in (10, 25, 50, 75)} for m in METRICS}
    out["_videos"] = [v.name for v in sorted(REFS.glob("*.mp4"))]
    out["_frames"] = len(rows)
    BASE.write_text(json.dumps(out, indent=1))
    return out


def check_look(path):
    """-> (status, note, per-metric dict) for video_qa."""
    b = baseline()
    rows = video_metrics(path)
    if not rows:
        return "FAIL", "no frames decoded", {}
    worst, parts, detail = "PASS", [], {}
    for m in METRICS:
        med = float(np.median([r[m] for r in rows]))
        p25, p75 = b[m]["25"], b[m]["75"]
        if m == "haze":
            st = "PASS" if med <= p75 else ("WARN" if med <= p75 * 1.3 else "FAIL")
        else:
            st = "PASS" if med >= p25 else ("WARN" if med >= 0.7 * p25 else "FAIL")
        detail[m] = {"median": round(med, 4), "ref_p25": round(b[m]["25"], 4), "ref_p50": round(b[m]["50"], 4), "status": st}
        if st != "PASS":
            parts.append(f"{m} {med:.3f} (refs p25 {p25:.3f})" if m != "haze" else f"haze {med:.3f} (refs p75 {p75:.3f})")
        worst = max(worst, st, key=["PASS", "WARN", "FAIL"].index)
    flat = sum(r["detail"] < b["detail"]["10"] for r in rows) / len(rows)
    detail["flat frames"] = round(flat, 3)
    if flat > 0.25:
        worst = "FAIL"
        parts.append(f"{flat:.0%} flat frames")
    elif flat > 0.1:
        worst = max(worst, "WARN", key=["PASS", "WARN", "FAIL"].index)
        parts.append(f"{flat:.0%} flat frames")
    return worst, ("; ".join(parts) or "at or above the reference band on all six") + f" [{len(rows)} frames]", detail


if __name__ == "__main__":
    if "--rebuild-baseline" in sys.argv:
        print(json.dumps(baseline(True), indent=1))
    else:
        st, note, d = check_look(sys.argv[1])
        print(st, note)
        for k, v in d.items():
            print(f"  {k:12s} {v}")
