"""More synthesized sounds for the full trough story (same free, local method as synth3d.py): whistle, braking engine, water poured into a
tank, a tank filling fast, a big splash, a train at speed, a drip.      python tools/sfx/synth3d_full.py"""
import re
from pathlib import Path

import numpy as np

_src = Path(__file__).with_name("synth3d.py").read_text(encoding="utf-8")
exec(_src[:_src.index("# rain: dense hiss")])          # its filters and save()
rng = np.random.default_rng(23)
T = lambda s: np.arange(int(SR * s)) / SR
noise = lambda s: rng.normal(0, 1, int(SR * s))
fade = lambda x, a, b: x * np.minimum(1, np.arange(len(x)) / (a * SR)) * np.minimum(1, np.arange(len(x))[::-1] / (b * SR))

# steam whistle: a three-note chord that slides up into pitch, breathy
t = T(1.5)
bend = 1 - 0.10 * np.exp(-t / 0.05) - 0.05 * np.clip((t - 1.25) / 0.25, 0, 1)
ph = 2 * np.pi * np.cumsum(bend) / SR
w = sum(a * np.sin(f * ph * (1 + 0.0012 * np.sin(2 * np.pi * 5.5 * t))) for f, a in ((587, 1), (740, 0.8), (880, 0.7), (1760, 0.18), (1174, 0.25)))
save("whistle", fade(w + 0.35 * bp(noise(1.5), 500, 4000), 0.04, 0.22), 0.7)

# braking: slower and slower chuffs, a squeal that falls, then a long sigh of steam
n = int(SR * 4.4); t = T(4.4); x = np.zeros(n)
at, gap = 0.02, 0.13
while at < 2.7:
    m = int(0.16 * SR); i = int(at * SR)
    x[i:i + m] += bp(noise(0.16), 90, 1500) * np.exp(-np.arange(m) / (0.05 * SR)) * 1.4
    at += gap; gap *= 1.13
sq = np.sin(2 * np.pi * np.cumsum(2300 - 420 * np.clip(t / 2.9, 0, 1) + 25 * np.sin(2 * np.pi * 31 * t)) / SR) * np.clip(t / 0.8, 0, 1) * np.clip((3.0 - t) / 0.25, 0, 1)
hiss = hp(noise(4.4), 2200) * np.where(t > 2.85, np.exp(-(t - 2.85) / 0.7), 0.05)
save("brake", x + 0.13 * sq + 0.75 * hiss, 0.8)

# water falling into an iron tank (loops)
t = T(4.0)
p = bp(noise(4.0), 250, 3200) * (0.8 + 0.2 * np.sin(2 * np.pi * 3.1 * t))
for _ in range(150):
    i = rng.integers(0, len(p) - 4000); f = rng.uniform(300, 900); k = np.arange(3600) / SR
    p[i:i + 3600] += 1.2 * np.sin(2 * np.pi * (f + 900 * k) * k) * np.exp(-k / 0.018)
save("pour", fade(p, 0.01, 0.01), 0.55)

# a tank filling in seconds: the hollow roar climbs in pitch as it fills
t = T(3.2); x = noise(3.2); y = np.zeros_like(x)
for i, (a, b) in enumerate(zip(np.linspace(0, 2.8, 15), np.linspace(0.4, 3.2, 15))):
    f = 260 * 1.13 ** i; s0, s1 = int(a * SR), min(len(x), int(b * SR))
    y[s0:s1] += bp(x, f * 0.8, f * 1.5, 2)[s0:s1] * np.hanning(s1 - s0) * 2.6
save("tank_fill", fade(y + 0.35 * hp(noise(3.2), 1500) * np.clip(t / 1.2, 0, 1), 0.05, 0.3), 0.8)

# a wall of water hits people: a slap, then falling water
t = T(1.8)
save("splash_big", lp(noise(1.8), 420) * np.exp(-t / 0.10) * 2.4 + bp(noise(1.8), 500, 6000) * np.exp(-t / 0.34) + 0.25 * hp(noise(1.8), 2500) * np.exp(-t / 0.8), 0.89)

# a train at full speed (loops): quick chuffs over a rolling rumble, wheels over rail joints
n = SR * 6; t = T(6); x = lp(noise(6), 130) * 2.2 + 0.10 * bp(noise(6), 800, 3000)
for i in np.arange(0, 6, 0.125):
    m = int(0.11 * SR); a = int(i * SR); k = min(m, n - a)
    x[a:a + k] += (bp(noise(0.11), 110, 1700) * np.exp(-np.arange(m) / (0.035 * SR)))[:k] * (1.15 if int(i / 0.125) % 4 == 0 else 0.8)
for i in np.arange(0.05, 6, 0.75):
    for d in (0, 0.09):
        a = int((i + d) * SR); m = int(0.05 * SR); k = min(m, n - a)
        x[a:a + k] += (bp(noise(0.05), 400, 2600) * np.exp(-np.arange(m) / (0.009 * SR)))[:k] * 1.5
save("train_run", x, 0.7)

# one fat drop
t = T(0.16); save("drip", np.sin(2 * np.pi * (900 + 5200 * t) * t) * np.exp(-t / 0.03), 0.6)
