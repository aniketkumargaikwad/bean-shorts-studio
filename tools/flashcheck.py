"""Detect broken (near-white / near-black) frames in rendered episodes. Usage: python tools/flashcheck.py id1 id2 ..."""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chanlib  # noqa: E402
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 18, 32
for ep in sys.argv[1:]:
    f = chanlib.video_path(ep)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, H * W).astype(float)
    m = fr.mean(1); std = fr.std(1)
    bad = np.where(((m > 238) & (std < 12)) | ((m < 8) & (std < 4)))[0]
    print(f"{ep}: frames={len(m)} broken={len(bad)}" + (f" first@{bad[0] / 30:.2f}s ranges={sorted(set((bad // 30).tolist()))[:12]}" if len(bad) else ""))
