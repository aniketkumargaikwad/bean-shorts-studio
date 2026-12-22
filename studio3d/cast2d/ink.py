"""Drawing tools for the flat 2D cast (the reference Shorts' look): thick warm-dark outlines that are heavier underneath,
airbrushed edge shading, a cream light line down one side, drawn cloth, thin dark curved limbs.
Units: the head is 100 wide; y goes down and the ground is y = 0."""
import math

import numpy as np
import skia

INK = 0xFF2A1A1D
CREAM = 0xFFFFE9C4


def col(c, a=1.0):
    c = int(c) & 0xFFFFFF
    return skia.Color(c >> 16, (c >> 8) & 255, c & 255, int(round(255 * a)))


def paint(c, a=1.0, w=None, blur=0, cap=True, mode=None, dash=None, shader=None):
    p = skia.Paint(AntiAlias=True, Color=col(c, a))
    if w is not None:
        p.setStyle(skia.Paint.kStroke_Style)
        p.setStrokeWidth(w)
        p.setStrokeJoin(skia.Paint.kRound_Join)
        p.setStrokeCap(skia.Paint.kRound_Cap if cap else skia.Paint.kButt_Cap)
    if blur:
        p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    if mode:
        p.setBlendMode(mode)
    if dash:
        p.setPathEffect(skia.DashPathEffect.Make(list(dash), 0))
    if shader:
        p.setShader(shader)
    return p


MUL, SCR, OVR = skia.BlendMode.kMultiply, skia.BlendMode.kScreen, skia.BlendMode.kOverlay


# ------------------------------------------------------------------ paths
def blob(pts, closed=True, k=0.5):
    """Smooth curve through the points; a point (x, y, 1) is a sharp corner."""
    P = [(q[0], q[1]) for q in pts]
    S = [len(q) > 2 and q[2] for q in pts]
    n = len(P)
    path = skia.Path()
    path.moveTo(*P[0])

    def tan(i):
        if S[i % n] or (not closed and i in (0, n - 1)):
            return 0.0, 0.0
        a, b = P[(i - 1) % n], P[(i + 1) % n]
        return (b[0] - a[0]) * k / 1.5, (b[1] - a[1]) * k / 1.5

    for i in range(n if closed else n - 1):
        a, b = P[i], P[(i + 1) % n]
        ta, tb = tan(i), tan((i + 1) % n)
        path.cubicTo(a[0] + ta[0], a[1] + ta[1], b[0] - tb[0], b[1] - tb[1], b[0], b[1])
    if closed:
        path.close()
    return path


def oval(cx, cy, rx, ry, rot=0):
    p = skia.Path()
    p.addOval(skia.Rect.MakeLTRB(cx - rx, cy - ry, cx + rx, cy + ry))
    if rot:
        p.transform(skia.Matrix.RotateDeg(rot, skia.Point(cx, cy)))
    return p


def poly(pts, closed=True):
    p = skia.Path()
    p.addPoly([skia.Point(*q) for q in pts], closed)
    return p


def rrect(x0, y0, x1, y1, r):
    p = skia.Path()
    p.addRoundRect(skia.Rect.MakeLTRB(x0, y0, x1, y1), r, r)
    return p


def bez(p0, c, p1, n=26):
    return [((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * c[0] + t * t * p1[0],
             (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * c[1] + t * t * p1[1]) for t in (i / n for i in range(n + 1))]


def ribbon(pts, width):
    """A brush stroke: width(u) along the points."""
    n = len(pts) - 1
    L, R = [], []
    for i, (x, y) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(n, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        d = math.hypot(dx, dy) or 1
        w = width(i / n) / 2
        L.append((x - dy / d * w, y + dx / d * w))
        R.append((x + dy / d * w, y - dx / d * w))
    return poly(L + R[::-1])


def brush(c, pts, w, color=INK, a=1.0, peak=0.4, tip=0.15, start=None):
    """Tapered ink line: thickest at `peak`, pointed ends (start = blunt width at the beginning)."""
    def width(u):
        v = tip + (1 - tip) * math.sin(math.pi * u ** (math.log(0.5) / math.log(peak))) ** 0.75
        return w * (max(v, start * (1 - u / peak) + v * u / peak) if start and u < peak else v)
    c.drawPath(ribbon(pts, width), paint(color, a))


# ------------------------------------------------------------------ cloth, drawn inside the current clip
def noise(freq, oct_=3, seed=1, stretch=(1, 1)):
    return skia.PerlinNoiseShader.MakeFractalNoise(freq * stretch[0], freq * stretch[1], oct_, seed)


def grainy(c, box, freq, amount, seed=1, stretch=(1, 1), oct_=3):
    p = skia.Paint(AntiAlias=True, Shader=noise(freq, oct_, seed, stretch), 
                   ColorFilter=skia.ColorFilters.Matrix([0.9, 0, 0, 0, 0.05] * 3 + [0, 0, 0, 0, amount]), BlendMode=skia.BlendMode.kSoftLight)
    c.drawRect(box, p)


def hatch(c, box, step, ang, color, a, w):
    c.save()
    cx, cy = box.centerX(), box.centerY()
    c.rotate(ang, cx, cy)
    r = max(box.width(), box.height())
    x = cx - r
    while x < cx + r:
        c.drawLine(x, cy - r, x, cy + r, paint(color, a, w))
        x += step
    c.restore()


def folds(c, b, seed, n=7, a=0.16):
    """Soft painted folds: broad airbrushed strokes, light beside dark, as on a hand-painted cel."""
    r = np.random.default_rng(seed)
    w, h = b.width(), b.height()
    for i in range(n):
        x, y = b.left() + w * r.uniform(0.08, 0.92), b.top() + h * r.uniform(0.05, 0.85)
        dx, dy = w * r.uniform(-0.10, 0.10), h * r.uniform(0.16, 0.34)
        q = bez((x, y), (x + dx * 1.6, y + dy * 0.5), (x + dx, y + dy), 12)
        s = min(w, h) * r.uniform(0.05, 0.10)
        c.drawPath(ribbon(q, lambda u: s * math.sin(math.pi * u) ** 0.8), paint(0x1A0F2A, a, blur=s * 0.35))
        c.drawPath(ribbon([(px + s * 0.8, py) for px, py in q], lambda u: s * 0.6 * math.sin(math.pi * u) ** 0.8), paint(0xFFF0D8, a * 0.8, blur=s * 0.3))


def cloth(kind):
    def fn(c, b):
        if kind == "denim":
            hatch(c, b, 1.5, 32, 0xFFFFFF, 0.10, 0.45)
            hatch(c, b, 1.5, -58, 0x000022, 0.07, 0.4)
            folds(c, b, 3)
        elif kind == "tweed":
            hatch(c, b, 2.6, 45, 0x000000, 0.16, 0.7)
            hatch(c, b, 2.6, -45, 0xFFF0D0, 0.13, 0.6)
            grainy(c, b, 0.22, 0.3, 5)
            folds(c, b, 5, 6, 0.13)
        elif kind == "leather":
            folds(c, b, 7, 8, 0.15)
            grainy(c, b, 0.34, 0.28, 9)
        elif kind == "wool":
            hatch(c, b, 1.9, 20, 0x000000, 0.06, 0.6)
            hatch(c, b, 1.9, -70, 0xFFFFFF, 0.05, 0.5)
            folds(c, b, 12)
        elif kind == "pinstripe":
            hatch(c, b, 5.2, 2, 0xFFFFFF, 0.17, 0.6)
            folds(c, b, 13)
        elif kind == "ribbed":
            hatch(c, b, 2.4, 1, 0x000000, 0.17, 0.8)
            folds(c, b, 15)
        elif kind == "felt":
            grainy(c, b, 0.02, 0.4, 17, (1.6, 0.3), oct_=2)
        elif kind == "wood":
            grainy(c, b, 0.03, 1.0, 19, (0.4, 6.0))
    return fn


# ------------------------------------------------------------------ one inked, shaded part
def part(c, path, fill, tex=None, ink=4.2, shade=0.42, light=0.75, inside=None, side=1, face=False, dark=0x3A2348):
    """Outline (heavier lower-left), flat colour, cloth, airbrushed shade on the far side and below, cream light line on `side`."""
    if ink:
        c.drawPath(path, paint(INK, 1, ink * 1.5))
        c.save()
        c.translate(-side * ink * 0.22, ink * 0.34)
        c.drawPath(path, paint(INK, 1, ink * 1.75))
        c.restore()
    b = path.computeTightBounds()
    w, h = b.width(), b.height()
    size = min(w, h)
    c.save()
    c.clipPath(path, skia.ClipOp.kIntersect, True)
    big = skia.Rect.MakeLTRB(b.left() - 4, b.top() - 4, b.right() + 4, b.bottom() + 4)
    c.drawRect(big, paint(fill))
    if tex:
        cloth(tex)(c, big)
    if inside:
        inside(c, b)
    if shade:   # airbrush: a wide soft band hugging the far edge and the bottom
        c.save()
        c.translate(side * size * 0.07, -size * 0.09)
        inv = skia.Path(path)
        inv.setFillType(skia.PathFillType.kInverseWinding)
        c.drawPath(inv, paint(0x8C7FB8 if face else dark, shade * (0.95 if face else 0.85), blur=size * 0.075, mode=MUL))
        c.restore()
        g = skia.GradientShader.MakeLinear([skia.Point(b.centerX() - side * w * 0.5, b.top() + h * 0.7), skia.Point(b.centerX() + side * w * 0.25, b.top() + h * 0.35)],
                                           [col(0xB9AEDA if face else dark, shade * (0.55 if face else 0.7)), col(0xFFFFFF, 0)])
        c.drawRect(big, paint(0, 1, mode=MUL, shader=g))
    if light:   # the cream light line, just inside the lit edge
        c.saveLayer(big)
        off = max(2.0, ink * 0.95)
        c.save()
        c.translate(-side * off, off * 0.35)
        c.drawPath(path, paint(CREAM, light, max(0.9, ink * 0.42)))
        c.restore()
        g = skia.GradientShader.MakeLinear([skia.Point(b.centerX() + side * w * 0.12, 0), skia.Point(b.centerX() + side * w * 0.36, 0)],
                                           [col(0, 0), col(0, 1)])
        c.drawRect(big, paint(0, 1, mode=skia.BlendMode.kDstIn, shader=g))
        g = skia.GradientShader.MakeLinear([skia.Point(0, b.top()), skia.Point(0, b.top() + h * 0.88)],
                                           [col(0, 0.2), col(0, 1), col(0, 1), col(0, 0)], [0, 0.14, 0.68, 1])
        c.drawRect(big, paint(0, 1, mode=skia.BlendMode.kDstIn, shader=g))
        c.restore()
    c.restore()


def stitch(c, pts, color=0xF3DDA8, a=0.9, w=0.9, dash=(2.6, 1.8)):
    p = skia.Path()
    p.addPoly([skia.Point(*q) for q in pts], False)
    c.drawPath(p, paint(color, a, w, dash=dash))


def button(c, x, y, r, color=0xD9A33A, ink=1.3):
    c.drawCircle(x, y, r + ink * 0.7, paint(INK))
    c.drawCircle(x, y, r, paint(color))
    c.drawCircle(x - r * 0.1, y + r * 0.2, r * 0.75, paint(0x7A4A10, 0.35, w=r * 0.3))
    c.drawCircle(x + r * 0.3, y - r * 0.35, r * 0.32, paint(0xFFF6D8, 0.95))


# ------------------------------------------------------------------ limbs
def elbow(a, b, l1, l2, bend):
    dx, dy = b[0] - a[0], b[1] - a[1]
    d = max(1e-3, min(math.hypot(dx, dy), (l1 + l2) * 0.999))
    k = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(0.0, l1 * l1 - k * k)) * bend
    n = math.hypot(dx, dy) or 1
    ux, uy = dx / n, dy / n
    return a[0] + ux * k - uy * h, a[1] + uy * k + ux * h


def limb(c, a, b, l1, l2, bend, w0=7.0, w1=5.6):
    """A thin dark curved limb from a to b with a soft joint; returns the direction it arrives in."""
    e = elbow(a, b, l1, l2, bend)
    pa = (a[0] + (e[0] - a[0]) * 0.72, a[1] + (e[1] - a[1]) * 0.72)
    pb = (e[0] + (b[0] - e[0]) * 0.28, e[1] + (b[1] - e[1]) * 0.28)
    pts = [(a[0] + (pa[0] - a[0]) * i / 8, a[1] + (pa[1] - a[1]) * i / 8) for i in range(8)] + bez(pa, e, pb, 14) + \
          [(pb[0] + (b[0] - pb[0]) * i / 8, pb[1] + (b[1] - pb[1]) * i / 8) for i in range(1, 9)]
    c.drawPath(ribbon(pts, lambda u: w0 + (w1 - w0) * u), paint(INK))
    for q, w in ((a, w0), (b, w1)):
        c.drawCircle(q[0], q[1], w / 2, paint(INK))
    c.save()
    c.translate(w1 * 0.2, 0)
    c.drawPath(ribbon(pts[3:-3], lambda u: 0.9 * math.sin(math.pi * u)), paint(0xB98A6E, 0.55))
    c.restore()
    return math.atan2(b[1] - pb[1], b[0] - pb[0])


def hand(c, p, ang, r=6.2, thumb=1, spread=False):
    """A ball mitten; `thumb` picks the side."""
    c.save()
    c.translate(*p)
    c.rotate(math.degrees(ang))
    c.drawPath(blob([(-4, -r * 0.75), (r * 0.6, -r), (r * 1.55, -r * 0.1), (r * 0.7, r), (-4, r * 0.75)]), paint(INK))
    c.drawPath(ribbon(bez((1, thumb * r * 0.5), (r * 0.6, thumb * r * 1.5), (r * 1.5, thumb * r * 1.35), 10), lambda u: 4.4 - u * 1.4), paint(INK))
    if spread:
        c.drawPath(ribbon([(r * 0.6, -r * 0.45), (r * 2.0, -r * 0.5), (r * 3.0, -r * 0.35)], lambda u: 5.0 - 1.2 * u), paint(INK))
        c.drawCircle(r * 3.0, -r * 0.35, 1.9, paint(INK))
    c.drawPath(ribbon(bez((0, -r * 0.55), (r * 0.6, -r * 0.8), (r * 1.1, -r * 0.35), 8), lambda u: 1.1 * math.sin(math.pi * u)), paint(0xB98A6E, 0.6))
    c.restore()


def foot(c, p, d, w=6.4, lift=0.0):
    """A hooked foot pointing to side d."""
    x, y = p
    pts = bez((x, y - 5), (x - d * 0.5, y - 1.5), (x + d * 5, y - 2.4), 8) + bez((x + d * 5, y - 2.4), (x + d * 11, y - 2.8), (x + d * 16, y - 4.6 - lift), 8)[1:]
    c.drawPath(ribbon(pts, lambda u: w + 1.2 * math.sin(math.pi * min(1, u * 1.2)) - u * 1.6), paint(INK))
    c.drawCircle(pts[-1][0], pts[-1][1], (w - 1.6) / 2, paint(INK))
    c.drawCircle(x, y - 4, w / 2 + 0.3, paint(INK))


# ------------------------------------------------------------------ faces
def head_path(rx=50, ry=48, jaw=0.06, sq=2.25, shear=0.02):
    pts = []
    for i in range(48):
        a = 2 * math.pi * i / 48
        ca, sa = math.cos(a), math.sin(a)
        x = math.copysign(abs(ca) ** (2 / sq), ca) * rx
        y = math.copysign(abs(sa) ** (2 / sq), sa) * ry
        x *= 1 + jaw * (y / ry) * (1 if y > 0 else 0.6)
        pts.append((x + shear * y, y))
    return blob(pts)


def eye(c, x, y, kind, s=1.0, look=(0, 0), d=1):
    """d = -1 for the left eye, 1 for the right one."""
    lx, ly = look
    if kind == "lid":          # tall oval under a heavy flat lid
        c.save()
        c.clipRect(skia.Rect.MakeLTRB(x - 12 * s, y - 1.6 * s, x + 12 * s, y + 14 * s))
        c.drawOval(skia.Rect.MakeXYWH(x - 4.5 * s + lx, y - 6 * s + ly, 9 * s, 13 * s), paint(INK))
        c.restore()
        c.drawCircle(x + 1.6 * s + lx, y + 1.2 * s + ly, 1.2 * s, paint(0xFFFFFF, 0.9))
        brush(c, [(x - 8.5 * s, y - 1.2 * s - d * 0.8 * s), (x, y - 1.9 * s), (x + 8.5 * s, y - 1.2 * s + d * 0.8 * s)], 3.4 * s, peak=0.5, tip=0.5)
    elif kind == "dot":
        c.drawOval(skia.Rect.MakeXYWH(x - 4.2 * s + lx, y - 6 * s + ly, 8.4 * s, 12 * s), paint(INK))
        c.drawCircle(x + 1.3 * s + lx, y - 2.4 * s + ly, 1.6 * s, paint(0xFFFFFF, 0.95))
    elif kind == "wide":
        c.drawCircle(x, y, 10.5 * s, paint(0xFFFFFF))
        c.drawCircle(x, y, 10.5 * s, paint(INK, 1, 2.7 * s))
        c.drawCircle(x + lx * 1.3, y + ly * 1.3, 4.0 * s, paint(INK))
        c.drawCircle(x + 1.3 * s + lx * 1.3, y - 1.4 * s + ly * 1.3, 1.2 * s, paint(0xFFFFFF))
    elif kind == "squeeze":
        for sy in (-1, 1):
            brush(c, [(x + d * 7 * s, y + sy * 6 * s), (x + d * 1 * s, y + sy * 2.6 * s), (x - d * 6 * s, y)], 3.4 * s, peak=0.5, tip=0.5)
    elif kind == "happy":
        brush(c, bez((x - 8 * s, y + 3 * s), (x, y - 9 * s), (x + 8 * s, y + 3 * s), 14), 3.6 * s, peak=0.5, tip=0.4)


def brow(c, x, y, ang, s=1.0, d=1, w=5.2, arch=2.2, color=INK):
    """Heavy wedge: blunt at the nose, pointed outside. ang > 0 = angry (inner end down)."""
    a = math.radians(ang) * d
    pts = [(-d * 9 * s, 0), (-d * 2 * s, -arch * s), (d * 5 * s, -arch * 0.7 * s), (d * 11 * s, 1.2 * s)]
    ca, sa = math.cos(-a), math.sin(-a)
    q = [(x + px * ca - py * sa, y + px * sa + py * ca) for px, py in pts]
    p = bez(q[0], q[1], ((q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2), 8) + bez(((q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2), q[2], q[3], 8)[1:]
    c.drawPath(ribbon(p, lambda u: w * s * (0.92 if u < 0.45 else 0.92 - 0.78 * (u - 0.45) / 0.55)), paint(color))


def mouth(c, x, y, kind, s=1.0, open_=1.0, d=1):
    if kind == "flat":
        c.drawPath(blob([(x - 8 * s, y + 1.4 * s, 1), (x - 1 * s, y - 2.6 * s), (x + 8 * s, y - 1.8 * s, 1), (x + 2 * s, y + 2.2 * s)]), paint(INK))
    elif kind == "smile":
        brush(c, bez((x - 10 * s, y - 2 * s), (x, y + 7 * s), (x + 10 * s, y - 2 * s), 14), 3.0 * s, peak=0.5, tip=0.3)
    elif kind == "smirk":
        brush(c, bez((x - 9 * s, y + 1.5 * s), (x + 2 * s, y + 5 * s), (x + 11 * s, y - 4.5 * s), 14), 3.2 * s, peak=0.55, tip=0.3)
        brush(c, bez((x + 9 * s, y - 7 * s), (x + 13 * s, y - 5.4 * s), (x + 12.6 * s, y - 1.6 * s), 8), 1.8 * s)
    elif kind == "grit":
        m = blob([(x - 12 * s, y - 4 * s), (x, y - 5.6 * s), (x + 12 * s, y - 4.6 * s), (x + 11 * s, y + 5 * s), (x, y + 6 * s), (x - 11.5 * s, y + 5 * s)])
        c.drawPath(m, paint(INK, 1, 3.4 * s))
        c.save()
        c.clipPath(m, skia.ClipOp.kIntersect, True)
        c.drawPath(m, paint(0xFDFBF4))
        for k in (-6.5, -0.4, 5.8):
            c.drawLine(x + k * s, y - 9 * s, x + k * 1.04 * s, y + 9 * s, paint(INK, 0.9, 1.0 * s))
        c.drawLine(x - 14 * s, y + 0.4 * s, x + 14 * s, y + 0.1 * s, paint(INK, 0.9, 1.1 * s))
        c.restore()
    elif kind in ("laugh", "o"):
        h = (15 if kind == "laugh" else 10) * open_
        hw = 13 if kind == "laugh" else 6.5
        if kind == "laugh":
            m = blob([(x - hw * s, y - 5 * s, 1), (x, y - 3.4 * s), (x + hw * s, y - 6 * s, 1), (x + 9.5 * s, y + h * 0.55 * s), (x, y + h * s), (x - 8.5 * s, y + h * 0.6 * s)])
        else:
            m = oval(x, y, hw * s, h * 0.9 * s, 6)
        c.drawPath(m, paint(INK, 1, 3.2 * s))
        c.save()
        c.clipPath(m, skia.ClipOp.kIntersect, True)
        c.drawPath(m, paint(0x4A1420))
        c.drawPath(oval(x + 1 * s, y + (h + 1.5) * s, 9 * s, 7.5 * s), paint(0xE0667A))
        if kind == "laugh":
            c.drawPath(blob([(x - 12 * s, y - 7 * s), (x + 12 * s, y - 8 * s), (x + 10 * s, y - 0.6 * s), (x - 10 * s, y + 0.2 * s)]), paint(0xFDFBF4))
        c.restore()


def drop(c, x, y, s=1.0):
    p = blob([(x, y - 9 * s, 1), (x + 5 * s, y + 1 * s), (x, y + 6 * s), (x - 5 * s, y + 1 * s)])
    part(c, p, 0x8FD0F2, ink=1.7 * s, shade=0.2, light=0)
    c.drawPath(oval(x + 1.6 * s, y - 0.2 * s, 1.2 * s, 2.4 * s, 12), paint(0xFFFFFF, 0.95))
