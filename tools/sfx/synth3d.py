"""Synthesize the 3D story's sound effects locally (no paid service): rain, thunder, hammer clang on iron,
steam-engine chuffs, the scoop's water rush, cold wind and a brazier crackle. 48 kHz mono WAV.

    python tools/sfx/synth3d.py [out dir]      (default studio/public/sfx3d)
"""
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48000
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "studio" / "public" / "sfx3d")
rng = np.random.default_rng(7)


def bp(x, lo, hi, order=4):
    return sosfilt(butter(order, [lo, hi], "bandpass", fs=SR, output="sos"), x)


def lp(x, f, order=4):
    return sosfilt(butter(order, f, "lowpass", fs=SR, output="sos"), x)


def hp(x, f, order=4):
    return sosfilt(butter(order, f, "highpass", fs=SR, output="sos"), x)


def save(name, x, peak=0.89):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    OUT.mkdir(parents=True, exist_ok=True)
    wavfile.write(OUT / f"{name}.wav", SR, (x * 32767).astype(np.int16))
    print(name, f"{len(x) / SR:.1f}s")


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


# rain: dense hiss + random droplet ticks, slow swell
n = SR * 8
rain = hp(rng.normal(0, 1, n), 900) * 0.5 + bp(rng.normal(0, 1, n), 300, 2500) * 0.4
ticks = np.zeros(n)
for i in rng.integers(0, n - 2000, 2500):
    ticks[i:i + 600] += rng.uniform(0.3, 1.0) * np.exp(-np.arange(600) / 60) * rng.normal(0, 1, 600)
rain += hp(ticks, 2000) * 0.6
rain *= 0.85 + 0.15 * np.sin(np.arange(n) / SR * 0.7)
save("rain", rain, 0.6)

# thunder: a crack, then a long rolling rumble
n = SR * 5
crack = hp(rng.normal(0, 1, n), 1500) * env(n, 0.002, 0.08)
rumble = lp(rng.normal(0, 1, n), 140) * env(n, 0.15, 1.6)
rumble *= 1 + 0.6 * np.abs(lp(rng.normal(0, 1, n), 3))
save("thunder", crack * 0.6 + rumble * 4.0)

# hammer clang on an iron trough: inharmonic partials, fast attack, metallic ring + a dull thud
n = int(SR * 1.4)
t = np.arange(n) / SR
clang = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in
            ((523, 1.0, 0.35), (1187, 0.7, 0.22), (1943, 0.5, 0.15), (2877, 0.35, 0.1), (4100, 0.25, 0.06)))
thud = lp(rng.normal(0, 1, n), 300) * env(n, 0.001, 0.05) * 3
hit = hp(rng.normal(0, 1, n), 3000) * env(n, 0.0005, 0.01) * 2
save("clang", clang + thud + hit)

# steam engine passing: chuffs speeding up, swelling and receding, with a rail clatter
n = SR * 5
x = np.zeros(n)
pos, k = 0, 0
while pos < n - SR // 4:
    rate = 3.5 + 6 * pos / n
    ln = int(SR * 0.16)
    x[pos:pos + ln] += bp(rng.normal(0, 1, ln), 150, 1800) * env(ln, 0.01, 0.06) * (1.2 if k % 4 == 0 else 0.8)
    pos += int(SR / rate)
    k += 1
clat = np.zeros(n)
for i in range(0, n - 3000, int(SR * 0.11)):
    clat[i:i + 2400] += hp(rng.normal(0, 1, 2400), 2500) * np.exp(-np.arange(2400) / 300)
tt = np.arange(n) / SR
swell = np.exp(-((tt - 2.2) ** 2) / 1.2)
save("chuff_pass", (x + 0.35 * clat + 0.3 * lp(rng.normal(0, 1, n), 90)) * (0.25 + swell))

# scoop water rush: a roaring white-water swell
n = SR * 4
roar = bp(rng.normal(0, 1, n), 200, 6000) * env(n, 0.25, 2.2)
roar += lp(rng.normal(0, 1, n), 250) * env(n, 0.1, 1.5) * 2
save("water_rush", roar)

# cold wind: slow-moving filtered noise
n = SR * 9
w = bp(rng.normal(0, 1, n), 250, 900) * (0.6 + 0.4 * np.sin(np.arange(n) / SR * 0.9)) + lp(rng.normal(0, 1, n), 120) * 0.6
save("wind", w, 0.5)

# brazier crackle
n = SR * 9
cr = lp(rng.normal(0, 1, n), 400) * 0.4
for i in rng.integers(0, n - 1500, 260):
    cr[i:i + 900] += rng.uniform(0.3, 1) * hp(rng.normal(0, 1, 900), 1800) * np.exp(-np.arange(900) / 90)
save("crackle", cr, 0.5)
