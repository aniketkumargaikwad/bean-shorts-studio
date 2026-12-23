"""Voice + effects + ambience + soft music for one language of a story, nothing downloaded.
    python toonman/mix.py <code dir> <id> <lang>
Reads public/<id>_<lang>/voice.wav, the story's sfx.json / mix.json / cues.json / timeline.ts; writes public/<id>_<lang>/mix.wav:
48 kHz stereo, -14 LUFS, true peak under -1.2 dB. The voice is never cut, sped up or covered (effects and music duck under it)."""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR, ROOT = 48000, Path(__file__).resolve().parent.parent
rng = np.random.default_rng(5)
tt = lambda d: np.arange(int(d * SR)) / SR
def bp(x, lo, hi): return signal.sosfilt(signal.butter(2, [lo / (SR / 2), hi / (SR / 2)], "band", output="sos"), x)
def lp(x, f): return signal.sosfilt(signal.butter(2, f / (SR / 2), "low", output="sos"), x)
def N(d): return rng.standard_normal(int(d * SR))
def ring(fs, d, k): t = tt(d); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k * (1 + i * .35)) for i, f in enumerate(fs))
def env(d, a, k): t = tt(d); return np.minimum(1, t / a) * np.exp(-t * k)

SYNTH = {   # name: maker. Listed for the scene builder.
    "metal_snap": lambda: ring([523, 1211, 2380, 3710], .9, 9) + 1.6 * bp(N(.9), 1500, 9000) * env(.9, .001, 30) + ring([90], .9, 14) * 2,
    "clang": lambda: ring([311, 829, 1493, 2217, 3301], 1.4, 5) + bp(N(1.4), 2000, 9000) * env(1.4, .001, 60),
    "lever": lambda: np.concatenate([bp(N(.12), 700, 4000) * env(.12, .001, 40), ring([240, 610, 1300], .5, 12)]),
    "horn_train": lambda: lp(sum(np.sign(np.sin(2 * np.pi * f * tt(1.5))) for f in (311, 370, 466)), 1800) * np.minimum(1, np.minimum(tt(1.5) * 14, (1.5 - tt(1.5)) * 6)),
    "brake_squeal": lambda: (np.sin(2 * np.pi * np.cumsum(2900 - 700 * tt(1.3) + 60 * np.sin(2 * np.pi * 23 * tt(1.3))) / SR) * .5 + bp(N(1.3), 2200, 6000) * .7) * np.minimum(1, tt(1.3) * 9) * np.exp(-tt(1.3) * 1.1),
    "train_roll": lambda: sum(np.roll(np.pad(bp(N(.12), 90, 700) * env(.12, .002, 34), (0, int(1.8 * SR) - int(.12 * SR))), int(o * SR)) for o in (0, .11, .6, .71, 1.2, 1.31)) + lp(N(1.8), 140) * .5,
    "steam": lambda: bp(N(1.0), 2500, 9500) * np.minimum(1, tt(1.0) * 14) * np.exp(-tt(1.0) * 2.8),
    "air_hiss": lambda: bp(N(.8), 3000, 11000) * env(.8, .005, 4),
    "splash": lambda: bp(N(1.1), 400, 6000) * env(1.1, .02, 4.5) + lp(N(1.1), 300) * env(1.1, .01, 9),
    "drip": lambda: np.sin(2 * np.pi * (620 * tt(.22) + 3000 * tt(.22) ** 2)) * np.exp(-tt(.22) * 26),
    "spark": lambda: bp(N(.7), 1800, 9000) * (rng.random(int(.7 * SR) // 240 + 1).repeat(240)[:int(.7 * SR)] > .55) * np.exp(-tt(.7) * 3),
    "boom": lambda: np.sin(2 * np.pi * (70 * tt(1.0) - 22 * tt(1.0) ** 2)) * np.exp(-tt(1.0) * 5) + lp(N(1.0), 400) * env(1.0, .002, 7),
    "wood_creak": lambda: np.sin(2 * np.pi * np.cumsum(210 + 120 * np.sin(2 * np.pi * 3.1 * tt(.7))) / SR) * (np.sin(2 * np.pi * 31 * tt(.7)) > .2) * env(.7, .03, 3) + bp(N(.7), 300, 1400) * env(.7, .03, 5) * .4,
    "snort": lambda: bp(N(.45), 180, 1500) * (.6 + .4 * np.sin(2 * np.pi * 38 * tt(.45))) * env(.45, .02, 7),
    "hooves": lambda: sum(np.pad((bp(N(.07), 200, 1500) * env(.07, .001, 60)), (int(o * SR), int(1.0 * SR) - int(.07 * SR) - int(o * SR))) for o in (0, .17, .4, .57, .8)),
    "radio": lambda: np.sin(2 * np.pi * (900 + 500 * np.sign(np.sin(2 * np.pi * 9 * tt(.6)))) * tt(.6)) * .5 * env(.6, .01, 3) + bp(N(.6), 1200, 5000) * .3 * env(.6, .01, 4),
    "rocket": lambda: lp(N(2.4), 900) * np.minimum(1, tt(2.4) * 2) * np.exp(-tt(2.4) * .5) * 1.4,
    "gasp": lambda: bp(N(.35), 900, 4200) * np.sin(np.pi * tt(.35) / .35) ** 2,
    "engine_air": lambda: bp(N(1.6), 300, 2600) * np.sin(np.pi * tt(1.6) / 1.6),
    "ship_horn": lambda: lp(np.sign(np.sin(2 * np.pi * 98 * tt(1.8))) + np.sign(np.sin(2 * np.pi * 147 * tt(1.8))), 700) * np.minimum(1, np.minimum(tt(1.8) * 6, (1.8 - tt(1.8)) * 4)),
}


def read(p):
    s, x = wavfile.read(p)
    x = x.astype(np.float64) / (32768 if x.dtype == np.int16 else 1)
    x = x if x.ndim == 1 else x.mean(1)
    return signal.resample_poly(x, SR, s) if s != SR else x


def main(code, i, lang):
    st, pub = Path(code) / f"src/videos/{i}_{lang}", Path(code) / f"public/{i}_{lang}"
    tl = (st / "timeline.ts").read_text(encoding="utf-8")
    shot = json.loads(re.search(r"SHOT_REAL[^=]*= (\{.*?\});", tl).group(1))
    from build import cue_times
    cue = cue_times(st, lang)
    v = read(pub / "voice.wav"); n = len(v); out = np.zeros((n, 2))
    rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > np.abs(x).max() * .05] ** 2)) + 1e-9
    vr = rms(v)
    # how loud the voice is right now (0..1): everything else steps back under it
    talk = np.convolve(np.abs(v), np.ones(4800) / 4800, "same"); talk = np.clip(talk / (np.percentile(talk, 85) + 1e-9), 0, 1)
    def put(x, t, g, pan):
        k = max(0, int(t * SR)); x = x[:max(0, n - k)]
        out[k:k + len(x), 0] += x * g * np.sqrt((1 - pan) / 2) * 1.414; out[k:k + len(x), 1] += x * g * np.sqrt((1 + pan) / 2) * 1.414
    fx = json.loads((st / "sfx.json").read_text(encoding="utf-8"))
    for s, at, off, name, gain, _ in fx:
        x = SYNTH[name]() if name in SYNTH else read(Path(code) / f"public/sfx/{name}.wav")
        put(x, (cue[at[1:]] if at else shot[s]) + off, .32 * vr / rms(x) * min(1.8, gain), float(rng.uniform(-.3, .3)))
    out *= (1 - .45 * talk)[:, None]
    beds = json.loads((st / "mix.json").read_text(encoding="utf-8"))["ambience"]; t = np.arange(n) / SR
    for k, (s, bed) in enumerate(beds):
        a, b = (0 if k == 0 else shot[s]), (shot[beds[k + 1][0]] if k + 1 < len(beds) else n / SR + 1)
        x = np.resize(read(ROOT / f"studio/public/amb/{bed}.wav")[SR:], n); w = np.clip((t - a) * 5 + (k == 0), 0, 1) * np.clip((b - t) * 5, 0, 1)
        out += (x * w * .075 * vr / rms(x) * (1 - .3 * talk))[:, None]
    # music: light plucked loop, 104 bpm, far under the voice
    beat, mus = 60 / 104, np.zeros(n)
    for q in range(int(n / SR / beat * 2)):
        m = [62, 66, 69, 74, 71, 69, 66, 64, 62, 66, 69, 78, 76, 74, 69, 66][q % 16]; f = 440 * 2 ** ((m - 69) / 12); p = tt(.5)
        x = sum(np.sin(2 * np.pi * f * h * p) * np.exp(-p * (5 + 3 * h)) / h ** 1.3 for h in range(1, 6)); k = int(q * beat / 2 * SR); mus[k:k + len(x)] += x[:max(0, n - k)]
        if q % 4 == 0: y = np.sin(2 * np.pi * (95 * tt(.25) - 90 * tt(.25) ** 2)) * np.exp(-tt(.25) * 16) * 1.3; mus[k:k + len(y)] += y[:max(0, n - k)]
    out += (mus * .1 * vr / rms(mus) * (1 - .35 * talk))[:, None]
    out += v[:, None]
    tmp = pub / "mix_raw.wav"; pk = np.abs(out).max(); wavfile.write(tmp, SR, (out / max(1, pk / .95) * 32767).astype(np.int16))
    # two passes: measure, then bring to -14 LUFS with a true-peak limiter
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    gain = -14 - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.84:attack=3:release=60:level=false,aresample=48000", "-ar", "48000", pub / "mix.wav"], check=True)
    tmp.unlink(); print(f"mix {i}_{lang}: {len(fx)} effects, {len(beds)} ambience, gain {gain:+.1f} dB")


if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).resolve().parent)); main(*sys.argv[1:4])
