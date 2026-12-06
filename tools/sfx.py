"""Synthesize a royalty-free SFX + music-bed library (no downloads, no licences).
Writes WAVs to studio/public/sfx/ and studio/public/music/.
"""
import numpy as np, os, wave

SR = 44100
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "studio", "public")
rng = np.random.default_rng(7)


def save(path, x):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1: x = np.stack([x, x], 1)
    x = x / (np.abs(x).max() + 1e-9) * 0.89
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def t(d): return np.arange(int(SR * d)) / SR
def env(n, a, r):  # attack/release in samples-fraction
    e = np.ones(n); ai = max(1, int(n * a)); ri = max(1, int(n * r))
    e[:ai] = np.linspace(0, 1, ai); e[-ri:] *= np.linspace(1, 0, ri) ** 2; return e
def lowpass(x, a):  # one-pole, a in (0,1): smaller = darker
    y = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x): acc += a * (v - acc); y[i] = acc
    return y
def sweep(f0, f1, d, shape=np.sin):
    tt = t(d); f = f0 * (f1 / f0) ** (tt / d); return shape(2 * np.pi * np.cumsum(f) / SR)


def pop():
    d = 0.12; x = sweep(900, 350, d) * np.exp(-t(d) * 35); return x
def blip():
    d = 0.09; x = sweep(1400, 1800, d) * np.exp(-t(d) * 40); return x
def thud():
    d = 0.45; tt = t(d)
    x = sweep(120, 40, d) * np.exp(-tt * 9) + lowpass(rng.normal(0, 1, len(tt)), 0.05) * np.exp(-tt * 25) * 0.8
    return x
def impact():
    d = 1.4; tt = t(d)
    boom = sweep(90, 30, d) * np.exp(-tt * 3.2)
    crack = lowpass(rng.normal(0, 1, len(tt)), 0.25) * np.exp(-tt * 14)
    return boom + 0.6 * crack
def whoosh():
    d = 0.45; tt = t(d); n = rng.normal(0, 1, len(tt))
    a = 0.02 + 0.35 * np.sin(np.pi * tt / d) ** 2
    y = np.zeros_like(n); acc = 0.0
    for i, v in enumerate(n): acc += a[i] * (v - acc); y[i] = acc
    return y * np.sin(np.pi * tt / d) ** 1.5
def riser():
    d = 1.6; tt = t(d)
    tone = sweep(200, 1600, d, lambda p: np.sign(np.sin(p)) * 0.3 + np.sin(p))
    noise = lowpass(rng.normal(0, 1, len(tt)), 0.3)
    return (0.5 * tone + noise) * (tt / d) ** 2.2
def tick():
    d = 0.03; return rng.normal(0, 1, int(SR * d)) * np.exp(-t(d) * 200)
def ding():
    d = 1.0; tt = t(d)
    return (np.sin(2 * np.pi * 1318 * tt) + 0.5 * np.sin(2 * np.pi * 2637 * tt)) * np.exp(-tt * 5)
def stamp():
    d = 0.3; tt = t(d)
    return lowpass(rng.normal(0, 1, len(tt)), 0.4) * np.exp(-tt * 30) + 0.7 * sweep(160, 60, d) * np.exp(-tt * 18)
def swoosh_up():
    return whoosh()[::-1]


def music_bed(bpm=100, bars=32):
    """Curious, light 'explainer' bed: plucked arps over soft bass + muted kick/hat. ~77 s at 100 bpm."""
    beat = 60 / bpm; total = int(SR * beat * 4 * bars); out = np.zeros(total)
    prog = [(57, [57, 60, 64, 69]), (53, [53, 57, 60, 65]), (48, [48, 52, 55, 60]), (55, [55, 59, 62, 67])]  # Am F C G
    mf = lambda m: 440 * 2 ** ((m - 69) / 12)
    def add(sig, at):
        i = int(at * SR); j = min(total, i + len(sig)); out[i:j] += sig[: j - i]
    for bar in range(bars):
        root, chord = prog[bar % 4]; b0 = bar * 4 * beat
        for k in range(8):  # 8th-note arp
            m = chord[[0, 1, 2, 3, 2, 1, 3, 2][k]] + 12
            d = 0.35; tt = t(d)
            pl = (np.sin(2 * np.pi * mf(m) * tt) + 0.3 * np.sin(4 * np.pi * mf(m) * tt)) * np.exp(-tt * 9)
            add(pl * 0.22, b0 + k * beat / 2)
        tt = t(beat * 4)
        bass = np.sin(2 * np.pi * mf(root - 12) * tt) * env(len(tt), 0.02, 0.3)
        add(bass * 0.35, b0)
        if bar >= 2:
            for k in range(4):
                kt = t(0.25); add(np.sin(2 * np.pi * (60 + 80 * np.exp(-kt * 30)) * kt) * np.exp(-kt * 14) * 0.5, b0 + k * beat)
                ht = t(0.04); add(rng.normal(0, 1, len(ht)) * np.exp(-ht * 120) * 0.06, b0 + k * beat + beat / 2)
    # gentle stereo width + fade
    l = out; r = np.roll(out, int(SR * 0.012))
    f = np.ones(total); fi = int(SR * 1.5); f[-fi:] = np.linspace(1, 0, fi)
    return np.stack([l * f, r * f], 1)


if __name__ == "__main__":
    lib = dict(pop=pop, blip=blip, thud=thud, impact=impact, whoosh=whoosh, riser=riser, tick=tick,
               ding=ding, stamp=stamp, swoosh_up=swoosh_up)
    for k, fn in lib.items(): save(os.path.join(ROOT, "sfx", f"{k}.wav"), fn())
    save(os.path.join(ROOT, "music", "curious_100bpm.wav"), music_bed())
    print("sfx:", list(lib), "+ music bed")
