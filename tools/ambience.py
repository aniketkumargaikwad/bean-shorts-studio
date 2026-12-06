"""Synthesize topic-matched ambience beds (royalty-free, no downloads) -> studio/public/amb/*.wav
Each bed is ~60 s stereo and sits under the voice at low level.
"""
import os, wave
import numpy as np
from scipy import signal

SR = 44100
D = 62.0
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "studio", "public", "amb")
rng = np.random.default_rng(42)
N = int(SR * D)
T = np.arange(N) / SR


def save(name, l, r=None):
    os.makedirs(OUT, exist_ok=True)
    r = l if r is None else r
    x = np.stack([l, r], 1)
    # loudness-match every bed to -22 dBFS RMS (peak-normalising made beds differ by ~30 dB), soft-limit peaks
    x = x * (10 ** (-22 / 20) / (np.sqrt(np.mean(x ** 2)) + 1e-12))
    x = np.tanh(x * 1.1) / 1.1
    fade = int(SR * 1.5)
    x[:fade] *= np.linspace(0, 1, fade)[:, None]; x[-fade:] *= np.linspace(1, 0, fade)[:, None]
    with wave.open(os.path.join(OUT, f"{name}.wav"), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    print("amb", name)


def noise(n=N): return rng.normal(0, 1, n)
def bp(x, lo, hi, order=2): b, a = signal.butter(order, [lo / (SR / 2), hi / (SR / 2)], "band"); return signal.lfilter(b, a, x)
def lp(x, f, order=2): b, a = signal.butter(order, f / (SR / 2), "low"); return signal.lfilter(b, a, x)
def hp(x, f, order=2): b, a = signal.butter(order, f / (SR / 2), "high"); return signal.lfilter(b, a, x)
def lfo(rate, depth=0.5, phase=0.0): return 1 - depth + depth * (0.5 + 0.5 * np.sin(2 * np.pi * rate * T + phase))
def brown(n=N): b = np.cumsum(noise(n)); return hp(b - b.mean(), 20)


def place(dst, src, at):
    i = int(at * SR); j = min(len(dst), i + len(src))
    if i < len(dst): dst[i:j] += src[: j - i]


def tt(d): return np.arange(int(SR * d)) / SR


def wind(strength=1.0, lo=200, hi=900):
    w = bp(noise(), lo, hi) * (lfo(0.07, 0.6) * lfo(0.23, 0.3, 1.3))
    return w * strength


def chirp_bird(base=3200):
    d = 0.08 + rng.random() * 0.12; t = tt(d)
    f = base * (1 + 0.5 * np.sin(2 * np.pi * (8 + rng.random() * 12) * t)) * (1 + rng.random() * 0.4)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2


def birds(n=40, base=3200):
    out = np.zeros(N)
    for _ in range(n):
        at = rng.random() * (D - 2)
        for k in range(rng.integers(2, 6)): place(out, chirp_bird(base), at + k * (0.12 + rng.random() * 0.1))
    return out


def gull():
    d = 0.9; t = tt(d); f = 1400 * np.exp(-t * 1.2) + 500
    s = np.sin(2 * np.pi * np.cumsum(f) / SR + 2 * np.sin(2 * np.pi * 30 * t))
    return s * np.sin(np.pi * t / d) ** 1.5 * (0.6 + 0.4 * np.sin(2 * np.pi * 6 * t))


def horn(f0=110, d=2.4):
    t = tt(d); s = sum(np.sin(2 * np.pi * f0 * k * t) / k for k in range(1, 8))
    env = np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.5)
    return lp(s * env, 1200)


def clank():
    d = 1.2; t = tt(d)
    return (np.sin(2 * np.pi * 420 * t) + 0.6 * np.sin(2 * np.pi * 1130 * t) + 0.3 * np.sin(2 * np.pi * 2470 * t)) * np.exp(-t * 5) + lp(noise(len(t)), 800) * np.exp(-t * 30)


def murmur(voices=14, level=1.0):
    out = np.zeros(N)
    for _ in range(voices):
        f = 300 + rng.random() * 600
        v = bp(noise(), f, f * 2.6)
        syl = (np.sin(2 * np.pi * (3 + rng.random() * 3) * T + rng.random() * 6) > 0.2).astype(float)
        syl = lp(syl, 12)
        gate = lp((np.sin(2 * np.pi * (0.05 + rng.random() * 0.1) * T + rng.random() * 6) > -0.3).astype(float), 2)
        out += v * syl * gate
    return out * level


def pad(freqs, d=D, bright=900):
    t = np.arange(int(SR * d)) / SR
    s = sum(signal.sawtooth(2 * np.pi * f * t * (1 + 0.002 * k)) for k, f in enumerate(freqs))
    return lp(s, bright) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.1 * t))


def pluck(f, d=0.7):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t) + 0.2 * np.sin(6 * np.pi * f * t)) * np.exp(-t * 6)


def drum(f=90, d=0.35):
    t = tt(d); return np.sin(2 * np.pi * (f + 60 * np.exp(-t * 30)) * t) * np.exp(-t * 10) + lp(noise(len(t)), 2000) * np.exp(-t * 40) * 0.3


def mf(m): return 440 * 2 ** ((m - 69) / 12)


# ---------------- beds ----------------
def outback():  # Emu War: hot dry wind, birds, cicadas
    cic = np.sin(2 * np.pi * 4600 * T) * (0.5 + 0.5 * np.sin(2 * np.pi * 45 * T)) * lfo(0.1, 0.8)
    l = wind(1.0, 250, 1100) + 0.25 * birds(30, 2600) + 0.05 * cic
    r = wind(1.0, 230, 1000) + 0.25 * birds(30, 2900) + 0.05 * np.roll(cic, 3000)
    save("outback", l, r)


def cabin():  # aircraft cabin drone
    b = lp(brown(), 220) * 0.6 + lp(noise(), 1800) * 0.08 + 0.05 * np.sin(2 * np.pi * 115 * T)
    save("cabin", b, np.roll(b, 900))


def medieval():  # 1518 town: drone, frame drum, modal lute line, faint crowd
    dr = pad([mf(50), mf(57), mf(62)], bright=700) * 0.25
    mel = np.zeros(N); beat = 60 / 96
    scale = [62, 64, 65, 67, 69, 71, 72, 74]
    k = 0
    for i in range(int(D / beat * 2)):
        if rng.random() < 0.75: place(mel, pluck(mf(scale[(k + rng.integers(-2, 3)) % 8] + 12)) * 0.35, i * beat / 2); k += 1
    dm = np.zeros(N)
    for i in range(int(D / beat)):
        place(dm, drum(85) * (0.6 if i % 4 else 1.0), i * beat)
        if i % 2: place(dm, drum(140, 0.2) * 0.35, i * beat + beat / 2)
    cr = murmur(10, 0.08)
    save("medieval", dr + mel + 0.5 * dm + cr, dr + np.roll(mel, 500) + 0.5 * dm + np.roll(cr, 4000))


def station():  # Japanese platform: crowd, chime melody, passing train swell
    cr = murmur(16, 0.25)
    ch = np.zeros(N)
    melody = [76, 72, 74, 67, 67, 74, 76, 72]  # original 8-note chime
    for start in [3.0, 33.0]:
        for i, m in enumerate(melody):
            t = tt(1.2); place(ch, (np.sin(2 * np.pi * mf(m) * t) + 0.3 * np.sin(4 * np.pi * mf(m) * t)) * np.exp(-t * 3) * 0.35, start + i * 0.32)
    tr = lp(brown(), 300) * np.exp(-((T - 18) / 4) ** 2) * 1.2
    save("station", cr + ch + tr, np.roll(cr, 5000) + ch + tr)


def somber():  # Yamaguchi: soft wind + low minor pad + distant bell
    p = pad([mf(45), mf(52), mf(57), mf(60)], bright=500) * 0.15
    bell = np.zeros(N)
    for at in [4, 24, 44]:
        t = tt(6); bell += 0
        place(bell, (np.sin(2 * np.pi * 220 * t) + 0.5 * np.sin(2 * np.pi * 553 * t) + 0.25 * np.sin(2 * np.pi * 1210 * t)) * np.exp(-t * 0.8) * 0.25, at)
    w = wind(0.5, 150, 600)
    save("somber", p + bell + w, p + bell + np.roll(w, 7000))


def shaft():  # elevator shaft: motor hum, air, cable creaks, clanks
    hum = sum(np.sin(2 * np.pi * 60 * k * T) / k for k in (1, 2, 3, 5)) * 0.08
    air = lp(noise(), 600) * 0.15 * lfo(0.05, 0.5)
    ck = np.zeros(N)
    for _ in range(9): place(ck, clank() * 0.25, rng.random() * (D - 2))
    save("shaft", hum + air + ck, hum + np.roll(air, 3000) + np.roll(ck, 1500))


def sky():  # aviation: high wind rush + distant jet roar
    rush = hp(noise(), 900) * 0.12 * lfo(0.08, 0.5)
    jet = lp(brown(), 180) * 0.7 * lfo(0.03, 0.3)
    save("sky", rush + jet, np.roll(rush, 4000) + jet)


def workshop():  # lock: quiet workshop room tone, soft metal ticks, tiny shimmer
    room = lp(noise(), 500) * 0.05
    tk = np.zeros(N)
    for i in range(int(D)): place(tk, np.exp(-tt(0.02) * 300) * hp(noise(int(SR * 0.02)), 2000) * 0.25, i + 0.5)
    sh = pad([mf(69), mf(76)], bright=2500) * 0.03
    save("workshop", room + tk + sh, room + np.roll(tk, 2000) + sh)


def port():  # Panama: waves, gulls, ship horn
    wav = lp(noise(), 700) * (0.3 + 0.7 * (0.5 + 0.5 * np.sin(2 * np.pi * T / 6.5)) ** 3)
    wav2 = lp(noise(), 500) * (0.3 + 0.7 * (0.5 + 0.5 * np.sin(2 * np.pi * T / 8.3 + 2)) ** 3)
    g = np.zeros(N)
    for _ in range(10): place(g, gull() * 0.18, rng.random() * (D - 2))
    hn = np.zeros(N)
    for at in [6, 40]: place(hn, horn(98, 2.6) * 0.3, at)
    save("port", wav + g + hn, wav2 + np.roll(g, 3000) + hn)


def railway():  # ballast: open-air wind, birds, distant train rumble & clacks
    w = wind(0.6, 200, 800); b = birds(20, 3000) * 0.2
    rum = lp(brown(), 250) * np.exp(-((T - 20) / 6) ** 2) * 1.5
    cl = np.zeros(N)
    for i in range(24): place(cl, drum(200, 0.08) * 0.25 * np.exp(-((14 + i * 0.5 - 20) / 6) ** 2), 14 + i * 0.5 + (0.12 if i % 2 else 0))
    save("railway", w + b + rum + cl, np.roll(w, 5000) + b + rum + cl)


def highrise():  # Taipei: high-altitude wind + distant city hum
    w = wind(1.0, 180, 700); city = lp(brown(), 400) * 0.25
    hn = np.zeros(N)
    for at in [9, 27, 48]: place(hn, lp(signal.square(2 * np.pi * 440 * tt(0.4)), 2000) * 0.03, at)
    save("highrise", w + city + hn, np.roll(w, 6000) + city + hn)


if __name__ == "__main__":
    for f in [outback, cabin, medieval, station, somber, shaft, sky, workshop, port, railway, highrise]: f()
