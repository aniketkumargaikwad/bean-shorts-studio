"""Shorten silences longer than KEEP seconds in a voiceover, and optionally stop at END. Speech itself is never touched.

usage: python tools/voices/tighten.py in.mp3 out.wav [--end 19.0] [--keep 0.4]
"""
import argparse, subprocess
import numpy as np

a = argparse.ArgumentParser(); a.add_argument("src"); a.add_argument("dst"); a.add_argument("--end", type=float); a.add_argument("--keep", type=float, default=0.4)
o = a.parse_args(); SR = 48000
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", o.src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
if o.end: x = x[:int(o.end * SR)]
H = SR // 100; n = len(x) // H
db = 20 * np.log10(np.sqrt((x[:n * H].reshape(n, H) ** 2).mean(1)) + 1e-9)
loud = db > db.max() - 38
idx = np.flatnonzero(loud); first, last = idx[0], idx[-1]
parts, cuts, i, fade = [], [], max(0, first - 3), int(.008 * SR)
prev = first
for k in idx[1:]:
    if (k - prev) / 100 > o.keep:            # keep half of the allowed pause on each side
        h = int(o.keep * 50); parts.append((i, prev + 1 + h)); cuts.append(((prev + 1) / 100, (k - prev - 1) / 100)); i = k - h
    prev = k
parts.append((i, min(n, last + 25)))
out = []
for s, e in parts:
    c = x[s * H:e * H].copy(); r = np.linspace(0, 1, fade); c[:fade] *= r; c[-fade:] *= r[::-1]; out.append(c)
y = np.concatenate(out)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", o.dst], input=y.tobytes(), check=True)
print(o.dst, round(len(x) / SR, 2), "->", round(len(y) / SR, 2), "s; pauses shortened (at, was):", [(round(t, 2), round(d, 2)) for t, d in cuts])
