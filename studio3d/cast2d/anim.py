"""Acts and draws the 2D cast, one transparent PNG per character per frame; Blender shows them as cards in the 3D set.
    python studio3d/cast2d/anim.py --lang hi --range 0 540 --step 17 --out out/cast        (needs: pip install skia-python)
Files: <out>/<who>/<1000 + frame>.png. Everything is a function of time, so any frame draws on its own."""
import argparse
import math
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import skia

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1])]
from beats import FPS, Beats, F  # noqa: E402
from cast import draw, surface  # noqa: E402
from geom import CARD, PX, STRIKE, WINDUP  # noqa: E402

ease = lambda u: u * u * (3 - 2 * u)


def mix(a, b, u):
    return tuple(mix(x, y, u) for x, y in zip(a, b)) if isinstance(a, (tuple, list)) else a + (b - a) * u


def track(t, keys, fn=ease):
    """Value at time t from [(time, value), ...]."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t <= t1:
            return mix(a, b, fn((t - t0) / max(1e-6, t1 - t0)))
    return keys[-1][1]


def blink(t, seed):
    return ((t + seed) % 2.7) < 0.12


def swing(u):
    """0 = hammer raised, 1 = on the plate."""
    (g0, a0), (g1, a1) = WINDUP, STRIKE
    c = (-66, -232)
    g = tuple((1 - u) ** 2 * p + 2 * u * (1 - u) * q + u * u * r for p, q, r in zip(g0, c, g1))
    return g, a0 + (a1 - a0) * u


def swing_u(t, hits):
    """The blow lands on the hit time: fast down, a short rebound, then the lift for the next one."""
    prev = max((h for h in hits if h <= t), default=None)
    nxt = min((h for h in hits if h > t), default=None)
    if nxt is not None and nxt - t < 5 / FPS:
        return (1 - (nxt - t) / (5 / FPS)) ** 2.2
    if prev is None:
        return 0.0
    s = t - prev
    if s < 6 / FPS:
        return 1 - 0.10 * math.sin(math.pi * min(1, s / (6 / FPS)))
    lift = min(12 / FPS, (nxt - 5 / FPS - prev - 6 / FPS) if nxt else 14 / FPS)
    return 1 - ease(min(1, (s - 6 / FPS) / max(lift, 2 / FPS)))


def hero(t, b):
    if t < b.storm:
        u = swing_u(t, b.hits)
        ham = swing(u)
        since = min((t - h for h in b.hits if h <= t), default=9)
        hit = max(0.0, 1 - since / 0.2)                                              # squash right after the blow
        ghosts = []
        for k, al in ((0.7, 0.30), (1.4, 0.16)):
            v = swing_u(t - k / FPS, b.hits)
            if u - v > 0.10:
                ghosts.append((*swing(v), al))
        return dict(hammer=ham, over=ham[0][1] < -200, ghosts=ghosts, lean=track(u, [(0, 6), (0.5, -2), (1, -15)]), dip=2 + 5 * u + 3 * hit,
                    hy=5 * hit, tilt=track(u, [(0, 3), (1, -5)]) + 2 * math.sin(t * 5), eyes="squeeze" if hit > 0.25 else "lid", mouth="grit",
                    brows=(17, -1.5 * u), feet=((-34, 0), (27, 0)), toes=(-1, 1), knee=1.2 + 2.5 * u, turn=-0.25 - 0.2 * u, look=(-0.6, 0.5),
                    sweat=0.001 + (t * 0.9) % 1, wind=5 + 9 * math.sin(t * 7) + 14 * hit, fist=1, tash=0.55 - 0.5 * hit)
    # the storm: soaked, watching the mail thunder past, then proud
    k = track(t, [(b.s6 - 0.1, 0.0), (b.s6 + 0.45, 1.0)])
    br = math.sin(t * 2.4)
    return dict(hammer=((10, -119 + br * 0.6), 96), lean=1.5 + 2.5 * k, hy=br * 1.2 - 1.5 * k, tilt=mix(7, -4, k) + math.sin(t * 1.7), turn=mix(0.75, 0.12, k), look=mix((0.8, 0.0), (-0.1, 0.0), k),
                eyes="lid", brows=(mix(6, -4, k), mix(0, 0, k), mix(0, 5.5, k)), mouth="smirk", blink=blink(t, 1.9), feet=((-20, 0), (22, 0)),
                wind=-24 + 16 * math.sin(t * 9) + 7 * math.sin(t * 17), tash=0.55 + 0.35 * k, fx=drips(t))


def drips(t):
    def fn(c):          # rain running off the peak of the cap
        from ink import INK, blob, paint
        for i, x in enumerate((-47, -18, 14, 43)):
            u = (t * 1.6 + i * 0.37) % 1
            y = -276 + (4 if x < 0 else -3) + 34 * u * u
            p = blob([(x, y - 5, 1), (x + 2.4, y + 1), (x, y + 3.4), (x - 2.4, y + 1)])
            c.drawPath(p, paint(INK, 1 - u, 1.6)); c.drawPath(p, paint(0xBFE4F6, 1 - 0.7 * u))
    return fn


def laughing(t, t0, ph=0.0):
    """0..1 strength and the shake of a belly laugh that starts at t0."""
    k = ease(min(1, max(0, (t - t0) / 0.18)))
    return k, abs(math.sin((t - t0) * 13 + ph)) * k


def gent(t, b):
    k, s = laughing(t, b.laugh - 0.05)
    pt = track(t, [(b.s3 + 0.08, 0.0), (b.s3 + 0.32, 1.0)])
    over = math.sin(min(1, max(0, (t - b.s3 - 0.32) / 0.25)) * math.pi) * 5
    arm_ = mix((58, -96), (110 + over, -196 - 3 * s), pt)
    return dict(hands=((-54, -92 - 3 * s), arm_), cane=(-62, 0), bend=(1, -1), spread=(False, pt > 0.4), lean=mix(2, -7, k) + 1.5 * math.sin(t * 2),
                tilt=mix(5, -9, k) + 5 * s * k, hy=-3 * s, dip=2 * s, turn=0.35, look=(0.7, 0.1), eyes="happy" if k > 0.5 else "lid", brows=(mix(8, -8, k), 4 * k, 4 + 3 * k),
                mouth="laugh" if k > 0.35 else "smirk", open=0.7 + 0.45 * s, blink=blink(t, 0.6) and k < 0.1, feet=((-19, 0), (21, 0)), tash=0.9 - 0.5 * s)


def porter(t, b):
    k1, s1 = laughing(t, b.s3 - 0.6, 1.3)
    k1 *= 1 - ease(min(1, max(0, (t - b.porter) / 0.15)))
    k2, s2 = laughing(t, b.laugh - 0.1, 1.3)
    k, s = max(k1, k2), s1 * k1 + s2 * k2
    return dict(hands=((-27, -106 - 2 * s), (24, -103 - 2 * s)), bend=(1, -1), lean=mix(1, -8, k) + 2 * s, tilt=mix(4, -11, k) + 6 * s, hy=-4 * s, dip=3.5 * s, turn=0.3,
                look=(0.7, 0), eyes="squeeze" if k > 0.45 else "lid", brows=(mix(6, -9, k), 3 * k), mouth="laugh" if k > 0.35 else "smirk", open=0.75 + 0.5 * s,
                blink=blink(t, 1.4) and k < 0.1, feet=((-20, 0), (22, 0)), sweat=0)


def driver(t, b):
    k = track(t, [(b.proud - 0.15, 0.0), (b.proud + 0.1, 1.0)])
    j = math.sin(t * 31) * 0.7
    return dict(hands=((-44, -118 + j), (58, -178 + j)), bend=(1, -1), lean=6 + j, tilt=mix(3, -5, k) + j, hy=j, turn=0.45, look=(0.7, 0), eyes="lid" if k < 0.5 else "happy",
                brows=(mix(13, -4, k), 3 * k), mouth="grit" if k < 0.5 else "laugh", open=0.8, wind=-30 + 10 * math.sin(t * 19))


def fireman(t, b):
    u = 0.5 - 0.5 * math.cos(t * 2 * math.pi / 0.72)
    return dict(hands=mix(((-52, -78), (-4, -124)), ((44, -112), (4, -150)), u), bend=(1, -1), shovel=1, lean=mix(-9, 9, u), dip=mix(5, 0, u), tilt=mix(-5, 5, u), turn=mix(-0.4, 0.45, u),
                look=(mix(-0.6, 0.6, u), 0.3), eyes="lid", brows=(12, 0), mouth="grit", feet=((-24, 0), (24, 0)), sweat=0)


ACTS = {"hero": hero, "gent": gent, "porter": porter, "driver": driver, "fireman": fireman}


def on_stage(who, fr, b):
    if who in ("gent", "porter"):
        return fr <= F(b.storm) + 1
    if who in ("driver", "fireman"):
        return fr >= F(b.head) - 3
    return True


def render(who, fr, b, scale=PX):
    x0, x1, y0, y1 = CARD[who]
    s, c = surface(round((x1 - x0) * scale), round((y1 - y0) * scale), scale, -x0 * scale, -y0 * scale)
    draw(c, who, ACTS[who](fr / FPS, b))
    return s.makeImageSnapshot()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", default="hi")
    ap.add_argument("--range", nargs=2, type=int, default=(0, 540))
    ap.add_argument("--step", type=int, default=1)
    ap.add_argument("--out", type=Path, default=Path("out/cast"))
    a = ap.parse_args()
    b = Beats(a.lang)
    jobs = [(w, fr) for fr in range(a.range[0], a.range[1] + 1, a.step) for w in ACTS if on_stage(w, fr, b)]
    for w in ACTS:
        (a.out / w).mkdir(parents=True, exist_ok=True)

    def one(j):
        render(j[0], j[1], b).save(str(a.out / j[0] / f"{1000 + j[1]}.png"), skia.kPNG)
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(one, jobs))
    print(f"cast: {len(jobs)} drawings in {a.out}")


if __name__ == "__main__":
    main()
