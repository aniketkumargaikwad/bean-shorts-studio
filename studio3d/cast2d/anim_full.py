"""Acting for the second part of the story (after the opening), same cast and same files as anim.py:
    python studio3d/cast2d/anim_full.py --lang en --range 454 1274 --step 17 --out out/cast
Files: <out>/<who>/<1000 + frame>.png; frames go on counting from the opening."""
import argparse
import math
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import skia

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1])]
from anim import blink, drips, ease, laughing, mix, swing, track  # noqa: E402
from beats import FPS, Full  # noqa: E402
from cast import draw, hat_top, surface  # noqa: E402
from geom import CARD, PX  # noqa: E402
from ink import INK, bez, blob, brush, oval, paint, part, ribbon  # noqa: E402

pop = lambda u: 0.0 if u <= 0 else 1 + 0.35 * math.exp(-6 * u) * math.cos(16 * u) - math.exp(-14 * u) * 1.35 if u < 1 else 1.0      # springy arrival


# ------------------------------------------------------------------ small drawn props and marks
def question(c, x, y, s, rot=0):
    """A hand-drawn question mark, cream with a dark outline."""
    if s <= 0.02:
        return
    c.save(); c.translate(x, y); c.scale(s, s); c.rotate(rot)
    q = bez((-13, -16), (-10, -36), (6, -34), 12) + bez((6, -34), (21, -30), (15, -14), 12)[1:] + bez((15, -14), (4, -6), (3, 6), 12)[1:]
    c.drawPath(ribbon(q, lambda u: 16), paint(INK)); c.drawCircle(3, 21, 8.6, paint(INK))
    c.drawPath(ribbon(q, lambda u: 8.6), paint(0xFFD24A)); c.drawCircle(3, 21, 4.9, paint(0xFFD24A))
    c.restore()


def rays(c, x, y, r0, r1, k, n=9, a0=-200, a1=20):
    """Short bright strokes around a thing that has just been understood."""
    if k <= 0 or k >= 1:
        return
    for i in range(n):
        a = math.radians(a0 + (a1 - a0) * i / (n - 1))
        lo, hi = r0 + (r1 - r0) * k * 0.7, r0 + (r1 - r0) * min(1, k * 1.5)
        p = [(x + math.cos(a) * lo, y + math.sin(a) * lo), (x + math.cos(a) * hi, y + math.sin(a) * hi)]
        w = 6.5 * (1 - k) + 1
        c.drawPath(ribbon(p, lambda u: w + 3.4), paint(INK, 1 - k * k)); c.drawPath(ribbon(p, lambda u: w), paint(0xFFE27A, 1 - k * k))


def spoon(c, h, ang, gleam=0.0):
    """A soup spoon held by the end of its handle at h, bowl up (ang = lean in degrees)."""
    c.save(); c.translate(*h); c.rotate(ang)
    part(c, blob([(-3.4, 14), (-2.6, -8), (-2.8, -46), (2.8, -46), (2.6, -8), (3.4, 14), (0, 18)]), 0xB9C2D0, None, ink=2.6, shade=0.3, light=0.9)
    part(c, blob([(0, -44), (-9, -52), (-13, -67), (-8, -82), (0, -86), (8, -82), (13, -67), (9, -52)]), 0xC7D0DE, None, ink=3.0, shade=0.45, light=0.9)
    c.drawPath(oval(0.5, -67, 7.6, 12.5), paint(0x6C778C, 0.55)); c.drawPath(oval(2.6, -70, 3.2, 7.6, 12), paint(0xFFFFFF, 0.85))
    if gleam > 0:
        for a in (0, 90):
            c.save(); c.translate(-6, -80); c.rotate(a + 18)
            c.drawPath(blob([(-22 * gleam, 0, 1), (0, -2.6), (22 * gleam, 0, 1), (0, 2.6)]), paint(0xFFFFFF)); c.restore()
    c.restore()


def watch(c, h, t):
    """A gold pocket watch on its chain, open in the hand."""
    x, y = h[0] + 2, h[1] - 14
    c.drawPath(ribbon(bez((x, y + 8), (x - 20, y + 52), (6, -142), 18), lambda u: 3.0), paint(INK))
    for i, q in enumerate(bez((x, y + 8), (x - 20, y + 52), (6, -142), 15)):
        c.drawCircle(q[0], q[1], 1.4, paint(0xF2C557 if i % 2 else 0xC98A28))
    c.drawCircle(x, y, 17, paint(INK)); c.drawCircle(x, y, 14.6, paint(0xE8B84A)); c.drawCircle(x, y, 11.4, paint(INK)); c.drawCircle(x, y, 10.4, paint(0xFFFBF0))
    c.drawCircle(x, y - 18.5, 4.0, paint(INK)); c.drawCircle(x, y - 18.5, 2.1, paint(0xE8B84A))
    for k in range(12):
        a = math.radians(30 * k)
        c.drawCircle(x + 8.2 * math.sin(a), y - 8.2 * math.cos(a), 0.75, paint(INK))
    for ang, ln, w in ((t * 200, 7.4, 1.5), (t * 17 + 60, 5.2, 2.1)):          # the hands race: it takes forever
        a = math.radians(ang)
        c.drawLine(x, y, x + ln * math.sin(a), y - ln * math.cos(a), paint(INK, 1, w))


def running_wet(t, xs, y0, fall, k=1.0, n=1.6):
    """Water running off a hat brim: drops that swell and fall."""
    def fn(c):
        for i, x in enumerate(xs):
            u = (t * n + i * 0.37) % 1
            y = y0 + fall * u * u
            s = 1.0 + 0.5 * k
            p = blob([(x, y - 6 * s, 1), (x + 2.7 * s, y + 1), (x, y + 3.8 * s), (x - 2.7 * s, y + 1)])
            c.drawPath(p, paint(INK, (1 - u) * k, 1.8)); c.drawPath(p, paint(0xBFE4F6, (1 - 0.7 * u) * k))
    return fn


# ------------------------------------------------------------------ the acts: who does what in which shot
def hero(t, b, shot):
    s0 = b.start[shot] / FPS
    u, br = t - s0, math.sin(t * 2.4)
    if shot == "think":                    # hand on the chin, eyes up, a question mark over his cap
        k = pop((u - 0.42) / 0.5)
        look = track(u, [(0, (-0.7, 0.1)), (0.55, (-0.7, 0.1)), (0.8, (0.75, -0.75)), (1.5, (0.75, -0.75)), (1.75, (-0.5, -0.75))])

        def fx(c):
            question(c, 92, -322 + 3 * math.sin(t * 3), 1.0 * k, 8 + 5 * math.sin(t * 2.2))
        return dict(hands=((-37, -112), (20 + 3.2 * math.sin(t * 11), -190 + br)), bend=(1, -1), lean=2 + br * 0.6, tilt=track(u, [(0, -3), (0.6, -3), (0.9, 7), (1.6, 7), (1.9, -5)]),
                    hy=br, turn=track(u, [(0, -0.2), (0.6, -0.2), (0.9, 0.35), (1.6, 0.35), (1.9, -0.3)]), look=look, eyes="lid", brows=(3, 0, 5.5), mouth="flat",
                    blink=blink(t, 0.4), feet=((-20, 0), (23, 0)), wind=5 + 5 * math.sin(t * 3), tash=0.5 + 0.1 * math.sin(t * 11), fx=fx)
    if shot == "idea":                     # he looks at his soup spoon, and sees it
        a = 0.42
        k = pop((u - a) / 0.6)
        got = u > a
        h = (82, -196 - 6 * max(0, k))

        def fx(c):
            spoon(c, h, 8 + 3 * math.sin(t * 4), max(0.0, 1 - abs(u - a - 0.18) / 0.22))
            rays(c, h[0] + 9, h[1] - 68, 24, 52, (u - a) / 0.55, a0=-215, a1=35)
        return dict(hands=(mix((-46, -108), (-74, -160 - 4 * math.sin(t * 9)), ease(min(1, max(0, (u - a) / 0.2)))), h), bend=(1, 1), spread=(got, False),
                    lean=mix(3, -3, min(1, max(0, k))), tilt=mix(9, -4, min(1, max(0, k))) + br, hy=-5 * max(0, k) * (1 if got else 0), dip=4 * (1 - k) if got else 3, turn=0.42,
                    look=(1.0, -0.15), eyes="wide" if got else "lid", brows=(-10, 7) if got else (6, 0, 4), mouth="laugh" if u > a + 0.35 else "o" if got else "flat", open=0.85,
                    feet=((-21, 0), (23, 0)), wind=8 + 6 * math.sin(t * 4), tash=0.95 if got else 0.5, fx=fx)
    # respect: leaning on his hammer, smiling; in the last moments he lifts it for the next blow (the opening starts there)
    e = b.end - 0.12
    k = ease(min(1, max(0, (t - (e - 0.52)) / 0.5)))
    (g0, a0), (g1, a1) = ((10, -119 + br * 0.6), 96), swing(0.0)
    mid = (74, -176)
    g = tuple((1 - k) ** 2 * p + 2 * k * (1 - k) * q + k * k * r for p, q, r in zip(g0, mid, g1))
    return dict(hammer=(g, a0 + (a1 - a0) * k), over=g[1] < -200, lean=mix(3.0, 6, k), hy=br * 1.2 * (1 - k), tilt=mix(-5, 3, k) + math.sin(t * 1.7), turn=mix(-0.45, -0.25, k),
                look=mix((-0.8, 0.0), (-0.6, 0.5), k), eyes="lid", brows=(mix(-4, 17, k), mix(0, -1.5, k), mix(5, -1.5, k)), mouth="grit" if k > 0.6 else "smirk", blink=blink(t, 2.2) and k == 0,
                feet=(mix((-20, 0), (-34, 0), k), mix((22, 0), (27, 0), k)), wind=6 + 6 * math.sin(t * 5), tash=0.85 - 0.3 * k, knee=0.35 + 0.8 * k)


def gent(t, b, shot):
    s0 = b.start[shot] / FPS
    u = t - s0
    if shot == "tank":                     # watch in hand, foot tapping: still filling
        tap = abs(math.sin(t * 9.5))
        sh = track(u, [(0, 0.0), (0.7, 0.0), (0.85, 1.0), (1.15, 1.0), (1.3, 0.0)])
        h = (50 + 3 * sh * math.sin(t * 34), -152 - 12 * sh)
        return dict(hands=((-54, -92), h), cane=(-62, 0), bend=(1, -1), lean=2 + 1.2 * math.sin(t * 2), tilt=track(u, [(0, 9), (1.4, 9), (1.6, -6), (2.1, -6), (2.3, 9)]) + 1.6 * math.sin(t * 9.5),
                    hy=1.2 * tap, turn=0.35, look=track(u, [(0, (0.6, 0.9)), (1.4, (0.6, 0.9)), (1.55, (-0.9, -0.2)), (2.1, (-0.9, -0.2)), (2.25, (0.6, 0.9))]), eyes="lid",
                    brows=(15, -1.5), mouth="grit" if u > 1.45 else "flat", blink=blink(t, 1.1), feet=((-19, 0), (22, -4.5 * tap)), tash=0.6 + 0.3 * tap, fx=lambda c: watch(c, h, t))
    if shot == "mockers":
        w = t - b.splash
        if w < 0.30:                       # still enjoying himself
            k, s = laughing(t, s0 - 0.6)
            return dict(hands=((-54, -92 - 3 * s), (74, -170 - 3 * s)), cane=(-62, 0), bend=(1, -1), spread=(False, True), lean=-6, tilt=-8 + 5 * s, hy=-3 * s, dip=2 * s, turn=-0.2, look=(-0.6, 0),
                        eyes="happy", brows=(-8, 4, 7), mouth="laugh", open=0.7 + 0.45 * s, feet=((-19, 0), (21, 0)), tash=0.8)
        q = ease(min(1, (w - 0.30) / 0.14))
        sag = ease(min(1, max(0, (w - 0.55) / 0.5)))
        return dict(hands=((-52, -96), mix((74, -170), (47, -100), sag)), cane=(-62, 0), bend=(1, -1), spread=(False, sag < 0.5), lean=mix(-6, 1, q), tilt=mix(-8, 3, sag), hy=mix(0, 4, sag),
                    dip=4 * sag, turn=0.05, look=(0, 0.15), eyes="wide" if w < 1.15 else "lid", brows=(-9, 8) if w < 1.15 else (4, 0, 2), mouth="o" if w < 1.15 else "flat", open=0.9,
                    blink=0.9 < w < 1.0, hat=mix(5, 21, q) + 2 * math.sin(t * 6) * (1 - sag), feet=((-19, 0), (21, 0)), tash=mix(0.8, -1.25, sag), wind=0,
                    fx=running_wet(t, (-63, -40, -12, 16, 45, 66), -278, 190, q, 2.0))
    # respect: he lifts his hat to the "mad" man
    k = track(u, [(0.10, 0.0), (0.34, 0.42), (0.75, 1.0)])
    lift = min(1, k / 0.42)
    dn = max(0.0, (k - 0.42) / 0.58)
    h = mix(mix((52, -120), (50, -268), lift), (86, -172), ease(dn)) if k < 1 else (86, -172)
    head = (0, -248)
    bow = ease(dn)

    def fx(c):
        c.save()
        o = mix(head, (h[0] + 2, h[1] + 30), ease(dn))
        c.translate(*o); c.rotate(24 * ease(dn)); c.scale(1 - 0.08 * dn, 1 - 0.08 * dn)
        if dn > 0:
            hat_top(c, 5)
        c.restore()
        running_wet(t, (-30, 22), -282, 170, 0.8, 1.2)(c)
    return dict(hands=((-52, -96), h), cane=(-62, 0), bend=(1, -1 if dn > 0.3 or lift < 0.2 else -1), lean=mix(0, 9, bow), tilt=mix(2, 9, bow) + math.sin(t * 2), hy=3 * bow, dip=3 * bow, turn=0.55,
                look=(0.8, 0.1), eyes="happy" if bow > 0.6 else "lid", brows=(-5, 3), mouth="smile", feet=((-19, 0), (21, 0)), hat_off=dn > 0, hat=5, tash=mix(-0.3, 0.5, bow), fx=fx)


def porter(t, b, shot):
    s0 = b.start[shot] / FPS
    w = t - b.splash - 0.04
    if w < 0.30:
        k, s = laughing(t, s0 - 0.6, 1.3)
        return dict(hands=((-27, -106 - 2 * s), (24, -103 - 2 * s)), bend=(1, -1), lean=-8 + 2 * s, tilt=-9 + 6 * s, hy=-4 * s, dip=3.5 * s, turn=0.25, look=(0.6, 0), eyes="squeeze",
                    brows=(-9, 3), mouth="laugh", open=0.75 + 0.5 * s, feet=((-20, 0), (22, 0)))
    q = ease(min(1, (w - 0.30) / 0.14))
    j = min(1.0, max(0.0, (w - 0.95) / 0.12)) * min(1.0, max(0.0, (1.75 - w) / 0.15))         # and spits out a mouthful

    def fx(c):
        running_wet(t, (-47, -20, 10, 44), -274, 170, q, 1.9)(c)
        if j > 0:
            m = [(12 + 78 * v * j, -220 - 34 * v * j + 74 * (v * j) ** 2) for v in [i / 14 for i in range(15)]]
            c.drawPath(ribbon(m, lambda u: 5 + 5 * u), paint(INK)); c.drawPath(ribbon(m, lambda u: 2.4 + 4 * u), paint(0xBFE4F6))
    return dict(hands=(mix((-27, -106), (-56, -112), q), mix((24, -103), (57, -112), q)), bend=(1, -1), spread=(True, True), lean=mix(-8, 0, q), tilt=mix(-9, 2, q), hy=2 * q, dip=3 * q, turn=0.12, look=(0.2, 0.1),
                eyes="wide" if w < 0.95 else "lid", brows=(-10, 7) if w < 0.95 else (-6, 2), mouth="o", open=0.65 if j > 0 else 0.95, blink=1.8 < w < 1.92, feet=((-20, 0), (22, 0)), fx=fx)


def driver(t, b, shot):
    j = math.sin(t * 31) * (0.7 if shot != "station" else 0.7 * max(0, min(1, b.stop - t)))
    if shot in ("station", "tank"):
        k = track(t, [(b.stop - 0.1, 0.0), (b.stop + 0.35, 1.0)])
        return dict(hands=((-44, -118 + j), mix((92, -152 + j), (62, -104), k)), bend=(1, 1), lean=mix(-9, 5, k) + j, tilt=mix(-3, 10, k) + j, hy=mix(0, 4, k) + j, turn=0.4, look=(0.7, 0.2), eyes="lid",
                    brows=(mix(14, -9, k), -1), mouth="grit" if k < 0.5 else "flat", wind=-20 * (1 - k))
    return dict(hands=((-44, -118 + j), (88, -196 + 8 * math.sin(t * 9))), bend=(1, 1), spread=(False, True), lean=6 + j, tilt=-5 + j, hy=j, turn=0.45, look=(0.7, 0), eyes="happy", brows=(-4, 3), mouth="laugh",
                open=0.85, wind=-30 + 10 * math.sin(t * 19))


def fireman(t, b, shot):
    s0 = b.start[shot] / FPS
    u = t - s0
    if shot == "tank":                     # one hand on the hose, half asleep
        n = math.sin(t * 1.9)
        return dict(hands=((-72, -226), (47, -104)), bend=(-1, -1), lean=-3 + n, tilt=-9 + 5 * n, hy=3 + 2 * n, turn=-0.2, look=(-0.4, 0.5), eyes="lid", brows=(-9, -2), mouth="flat",
                    blink=(t % 1.5) < 0.6, feet=((-20, 0), (22, 0)))
    if shot == "tank_cut" and t < b.top - 0.05:       # feels it coming under his boots
        q = ease(min(1, max(0, (t - b.rise) / 0.25)))
        sh = math.sin(t * 60) * 1.6 * q
        return dict(hands=((-60, -122 - 14 * q), (60, -122 - 14 * q)), bend=(1, -1), spread=(True, True), lean=sh, tilt=6 - sh, hy=sh, turn=-0.45, look=(-0.8, 0.8), eyes="wide" if q > 0.5 else "lid",
                    brows=(-9, 6 * q), mouth="o" if q > 0.5 else "flat", open=0.8, feet=((-26, 0), (28, 0)), wind=-22)
    if shot == "tank_cut":
        u = t - b.top + 0.05
    k = pop(u / 0.45) if shot == "tank_cut" else 1.0
    s = abs(math.sin(t * 8.5))
    wet = running_wet(t, (-50, -22, 14, 46), -276, 150, 1.0, 1.8) if shot == "cheer" else None
    return dict(hands=(mix((-60, -136), (-72 - 5 * s, -244 - 6 * s), k), mix((60, -136), (74 + 5 * s, -246 - 6 * s), k)), bend=(-1, 1), spread=(True, True), lean=4 * math.sin(t * 4.2), tilt=-5 * math.sin(t * 4.2),
                hy=-3 * s, dip=4 * (1 - s), turn=0.15, look=(0.1, -0.4), eyes="happy" if shot != "cheer" or s > 0.25 else "squeeze", brows=(-8, 5), mouth="laugh", open=0.8 + 0.3 * s,
                feet=((-24, 0), (25, 0)), wind=-24 + 10 * math.sin(t * 17), fx=wet)


ACTS = {"hero": hero, "gent": gent, "porter": porter, "driver": driver, "fireman": fireman}
STAGE = {"hero": ("think", "idea", "respect"), "gent": ("tank", "mockers", "respect"), "porter": ("mockers",),
         "driver": ("station", "tank", "never", "away"), "fireman": ("tank", "tank_cut", "cheer", "never", "away")}


def render(who, fr, b, scale=PX):
    x0, x1, y0, y1 = CARD[who]
    s, c = surface(round((x1 - x0) * scale), round((y1 - y0) * scale), scale, -x0 * scale, -y0 * scale)
    draw(c, who, ACTS[who](fr / FPS, b, b.shot(fr)))
    return s.makeImageSnapshot()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", default="en")
    ap.add_argument("--range", nargs=2, type=int, required=True)
    ap.add_argument("--step", type=int, default=1)
    ap.add_argument("--out", type=Path, default=Path("out/cast"))
    a = ap.parse_args()
    b = Full(a.lang)
    jobs = [(w, fr) for fr in range(a.range[0], a.range[1] + 1, a.step) for w in ACTS if b.shot(fr) in STAGE[w]]
    for w in ACTS:
        (a.out / w).mkdir(parents=True, exist_ok=True)

    def one(j):
        render(j[0], j[1], b).save(str(a.out / j[0] / f"{1000 + j[1]}.png"), skia.kPNG)
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(one, jobs))
    print(f"cast: {len(jobs)} drawings in {a.out}")


if __name__ == "__main__":
    main()
