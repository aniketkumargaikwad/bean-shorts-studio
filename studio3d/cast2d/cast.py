"""The cast of the water-trough Short as flat drawings: original designs in the reference Shorts' style.
draw(canvas, who, pose) paints one character standing at (0, 0); the head is 100 units wide."""
import math

import skia

WIND = [0.0]          # degrees the loose cloth is blown (set per frame)

from ink import (CREAM, INK, MUL, blob, bez, brow, brush, button, col, drop, eye, foot, grainy, hand, head_path, limb, mouth, oval, paint,
                 part, poly, ribbon, rrect, stitch)

HIP = -96
NECK = -112          # body top above the hip
FACE = 0xFDF8F5
SHOULDER = (34, -87)

POSE = dict(x=0, dip=0, lean=0, tilt=0, hx=0, hy=0, feet=((-17, 0), (19, 0)), toes=(-1, 1), hands=((-46, -108), (46, -108)), bend=(1, -1),
            thumb=(1, -1), eyes="lid", look=(0, 0), brows=(4, 0), mouth="flat", open=1.0, turn=0.0, front=(True, True), hammer=None, sweat=0,
            wet=0, blink=False, spread=(False, False), over=False)


def rot(p, deg, o=(0, 0)):
    a = math.radians(deg)
    x, y = p[0] - o[0], p[1] - o[1]
    return o[0] + x * math.cos(a) - y * math.sin(a), o[1] + x * math.sin(a) + y * math.cos(a)


# ------------------------------------------------------------------ bodies (origin at the hip, y up is negative)
def sack(top=27, mid=39, low=43, belly=-30, bottom=6, lean=1.5):
    return blob([(-top * 0.55, NECK - 1), (top * 0.6 + lean, NECK - 1), (top + 4 + lean, NECK + 11), (mid, NECK * 0.55), (low + 1, belly), (low - 6, 0),
                 (low * 0.45, bottom), (-low * 0.45, bottom), (-low + 5, -1), (-low, belly), (-mid + 1, NECK * 0.55), (-top - 3, NECK + 12)])


def body_ganger(c):
    body = sack(28, 38, 43)

    def shirt(c, b):
        c.drawRect(skia.Rect.MakeLTRB(-60, -9, 60, 20), paint(0x39424F))          # trousers
        c.drawLine(-60, -9.5, 60, -8.5, paint(INK, 0.9, 1.6))
        brush(c, bez((-6, NECK), (0, NECK + 12), (4, NECK + 26), 8), 1.6)         # collar opening
        for x0, x1 in ((-36, -30), (31, 36)):                                       # cloth folds
            brush(c, bez((x0, -52), (x0 + 5, -44), (x1 + 6, -46), 8), 1.3, a=0.7)
    part(c, body, 0x3F76B5, "denim", inside=shirt)
    # leather apron: bib, waist tie, skirt with a pocket
    ap = blob([(-19, -92, 1), (0, -90), (20, -92, 1), (24, -68), (37, -56), (41, -32), (38, 5, 1), (0, 10), (-37, 5, 1), (-40, -32), (-36, -56), (-23, -68)])
    for s in (-1, 1):                                                                # straps over the shoulders
        part(c, poly([(s * 14, -93), (s * 20, -93), (s * 24, NECK + 2), (s * 17, NECK - 1)]), 0x6B3A20, "leather", ink=1.7, shade=0.2, light=0)

    def leather(c, b):
        stitch(c, [(-16.5, -88.5), (0, -87), (17.5, -88.5)])
        stitch(c, [(-20, -68)] + bez((-20, -68), (-32, -58), (-35.5, -32), 10) + [(-31.5, 0)], a=0.75)
        stitch(c, [(21, -68)] + bez((21, -68), (33, -58), (36.5, -32), 10) + [(32, 0)], a=0.75)
        for x, y, r in ((-24, -20, 7), (15, -74, 5), (26, -44, 6)):                  # scorch and oil marks
            c.drawPath(oval(x, y, r, r * 0.6, 20), paint(0x2A120A, 0.30, blur=2.2))
        for p0, p1 in (((-27, -45), (-19, -47)), ((20, -14), (28, -17)), ((-6, -71), (1, -73))):
            brush(c, [p0, ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + 1), p1], 1.0, 0xE0A878, 0.6)
    part(c, ap, 0x9A5A30, "leather", ink=2.6, inside=leather, shade=0.4, light=0.6)
    tie = blob([(-40, -53, 1), (0, -48.5), (41, -53, 1), (41, -47, 1), (0, -42.5), (-41, -47, 1)])
    part(c, tie, 0x5E331D, "leather", ink=1.6, shade=0.2, light=0)
    part(c, rrect(-6, -52, 6, -40, 1.5), 0xD9A33A, None, ink=1.8, shade=0.25, light=0.8)
    c.drawPath(rrect(-2.8, -49, 2.8, -43, 1), paint(0x5E331D))

    def pocket(c, b):
        stitch(c, [(-16, -25.5), (18, -25)])
        stitch(c, [(-16, -25.5), (-14.5, -5), (15.5, -5), (18, -25)], a=0.7)
    # a spanner and a chalk pencil stand in the pocket
    c.save(); c.rotate(-9, -7, -20)
    part(c, blob([(-9.5, -20, 1), (-9, -32), (-12.5, -37), (-11, -43, 1), (-8.4, -39), (-5.6, -39), (-3, -43, 1), (-1.8, -37), (-5, -32), (-4.5, -20, 1)]),
         0x9FAAB8, None, ink=1.6, shade=0.35, light=0.9)
    c.restore()
    c.save(); c.rotate(11, 8, -20)
    part(c, poly([(6, -20), (6, -35), (8.2, -41), (10.4, -35), (10.4, -20)]), 0xF0B93A, None, ink=1.5, shade=0.2, light=0.7)
    c.drawPath(poly([(7.3, -38.4), (8.2, -41), (9.1, -38.4)]), paint(INK))
    c.restore()
    part(c, blob([(-19, -29, 1), (0, -27.5), (21, -28.5, 1), (18, -4), (14, -2), (-13, -2), (-17, -4)]), 0x86491F, "leather", ink=1.9, inside=pocket, shade=0.3, light=0)
    for x, y in ((-17, -90.5), (18.5, -90.5)):
        button(c, x, y, 2.5)


def neck_ganger(c):
    """Red spotted neckerchief with a side knot."""
    def dots(c, b):
        for i in range(-5, 6):
            for j in range(4):
                c.drawCircle(i * 8.4 + (j % 2) * 4.2, NECK - 8 + j * 7.4, 1.25, paint(0xFFF2E0, 0.9))
        for x0 in (-18, -4, 12):
            brush(c, bez((x0, NECK - 4), (x0 + 5, NECK + 4), (x0 + 8, NECK + 11), 8), 1.3, a=0.6)
    c.save(); c.rotate(WIND[0], 12, NECK + 10)
    for p in ([(9, NECK + 11, 1), (15, NECK + 13), (24, NECK + 35, 1), (14, NECK + 33)], [(10, NECK + 12, 1), (15, NECK + 16), (11, NECK + 41, 1), (3, NECK + 34)]):
        part(c, blob(p), 0xD03A32, None, ink=2.0, inside=dots, shade=0.35, light=0.6)
    c.restore()
    part(c, blob([(-34, NECK - 3), (0, NECK - 8), (35, NECK - 3), (31, NECK + 9), (12, NECK + 16), (-10, NECK + 16), (-30, NECK + 9)]), 0xD8413A, None,
         ink=2.5, inside=dots, shade=0.4, light=0.7)
    part(c, blob([(7, NECK + 8), (15, NECK + 6), (19, NECK + 13), (13, NECK + 19), (6, NECK + 15)]), 0xD8413A, None, ink=2.0, shade=0.3, light=0.6)


def body_gent(c):
    """Frock coat with a satin lapel over a plum brocade waistcoat, watch chain, cravat with a pin."""
    body = blob([(-15, NECK - 1), (17, NECK - 1), (33, NECK + 11), (38, -62), (41, -30), (47, 10, 1), (24, 17), (-24, 17), (-46, 10, 1), (-41, -30), (-37, -62), (-31, NECK + 12)])

    def coat(c, b):
        c.drawPath(blob([(-17, NECK - 6, 1), (18, NECK - 6, 1), (15, -60), (9, -16), (17, 20, 1), (-14, 20, 1), (-8, -16), (-14, -60)]), paint(0x6E2A4E))
        c.save()
        c.clipPath(blob([(-17, NECK - 6, 1), (18, NECK - 6, 1), (15, -60), (9, -16), (3, -4, 1), (-3, -4, 1), (-8, -16), (-14, -60)]), skia.ClipOp.kIntersect, True)
        for j in range(12):                                                         # brocade diamonds
            for i in range(-3, 4):
                x, y = i * 7 + (j % 2) * 3.5, -100 + j * 8.5
                c.drawPath(poly([(x, y - 3), (x + 2.2, y), (x, y + 3), (x - 2.2, y)]), paint(0xC98AA8, 0.5))
        c.restore()
        c.drawPath(poly([(-6, -6), (6, -6), (12, 22), (-12, 22)]), paint(0x4A4752))
        hatch_ = [(x, 0) for x in (-6, 0, 6)]
        for x, _ in hatch_:
            c.drawLine(x * 0.6, -4, x * 1.3, 22, paint(0x15131A, 0.7, 1.4))
        for s in (-1, 1):
            brush(c, bez((s * 26, -30), (s * 33, -26), (s * 38, -28), 8), 1.3, a=0.8)                 # pockets
            brush(c, bez((s * 28, -58), (s * 24, -48), (s * 27, -40), 8), 1.1, a=0.6)
    part(c, body, 0x3A3F52, "wool", inside=coat, shade=0.45, light=0.85)
    for s in (-1, 1):                                                                # satin lapels
        lap = blob([(s * 12, NECK - 1, 1), (s * 25, NECK + 13), (s * 29, -80, 1), (s * 22, -77), (s * 25, -68), (s * 9, -20, 1), (s * 13, -60)])
        part(c, lap, 0x23263A, None, ink=1.9, side=s, shade=0.2, light=0.75)
    for y in (-66, -54, -42, -30):
        button(c, 0.5, y, 2.2)
    c.drawPath(ribbon(bez((1, -44), (12, -26), (17, -46), 16), lambda u: 2.8), paint(INK))
    for i, q in enumerate(bez((1, -44), (12, -26), (17, -46), 11)):
        c.drawCircle(q[0], q[1], 1.15, paint(0xF2C557 if i % 2 else 0xC98A28))
    # handkerchief
    part(c, blob([(19, -78, 1), (21, -85, 1), (24, -80), (27, -86, 1), (29, -77, 1)]), 0xFBF7EE, None, ink=1.4, shade=0.2, light=0)


def neck_gent(c):
    for s in (-1, 1):
        part(c, blob([(s * 2, NECK + 7, 1), (s * 22, NECK - 6, 1), (s * 25, NECK + 4), (s * 11, NECK + 15, 1)]), 0xFBF7EE, None, ink=2.0, side=s, shade=0.25, light=0)

    def folds(c, b):
        brush(c, bez((-4, NECK + 10), (-6, NECK + 20), (-3, NECK + 31), 8), 1.2, a=0.7)
        brush(c, bez((5, NECK + 11), (7, NECK + 20), (4, NECK + 30), 8), 1.2, a=0.7)
    part(c, blob([(-9, NECK + 5), (9, NECK + 5), (12, NECK + 20), (8, NECK + 34), (0, NECK + 39), (-8, NECK + 34), (-11, NECK + 20)]), 0xE9DDBE, None,
         ink=2.0, inside=folds, shade=0.35, light=0.6)
    button(c, 0.5, NECK + 17, 3.0, 0xC7304A)


def body_porter(c):
    """A round porter: bottle-green uniform, brass buttons in two rows, a red shoulder band and a key ring."""
    body = blob([(-16, NECK - 1), (18, NECK - 1), (36, NECK + 13), (47, -62), (52, -30), (42, 2), (20, 8), (-20, 8), (-42, 2), (-51, -30), (-46, -62), (-34, NECK + 13)])

    def cloth_(c, b):
        c.drawRect(skia.Rect.MakeLTRB(-60, -7, 60, 20), paint(0x2B2F38))
        c.drawLine(-60, -7.5, 60, -7, paint(INK, 0.9, 1.6))
        c.drawPath(ribbon(bez((3, NECK - 4), (6, -60), (2, -6), 18), lambda u: 2.4), paint(INK, 0.9))
        for s in (-1, 1):
            c.drawPath(rrect(s * 28 - 9, -40, s * 28 + 9, -36, 1), paint(INK, 0.8, 1.2))
            brush(c, bez((s * 40, -66), (s * 33, -58), (s * 38, -50), 8), 1.3, a=0.6)
        stitch(c, [(-50, -11), (50, -11)], 0xE8B84A, 0.8)
    part(c, body, 0x3E7A5A, "wool", inside=cloth_, shade=0.45)

    def strap(c, b):
        stitch(c, [(-35, NECK + 20), (32, -16)], a=0.8)
        stitch(c, [(-31, NECK + 11), (38, -23)], a=0.8)
    c.save()
    c.clipPath(body, skia.ClipOp.kIntersect, True)
    part(c, poly([(-37, NECK + 17), (-29, NECK + 6), (46, -26), (38, -11)]), 0xB23A30, "leather", ink=1.8, inside=strap, shade=0.3, light=0)
    c.restore()
    for s in (-1, 1):
        for y in (-88, -72, -56, -40, -24):
            x = 4 + s * 10 + (s * 1.5 if y > -70 else 0)
            if abs((y - (-100 + (x + 33) * 0.9 * 0.45 * 1.15))) > 8:
                button(c, x, y, 2.5)
    c.save()
    c.clipPath(body, skia.ClipOp.kIntersect, True)
    part(c, blob([(-56, -17, 1), (0, -10), (57, -17, 1), (57, -8, 1), (0, -1), (-56, -8, 1)]), 0x4B2A1B, "leather", ink=1.7, shade=0.2, light=0)
    c.restore()
    part(c, rrect(-7, -15.5, 8, -1.5, 2), 0xE0AA3E, None, ink=1.8, shade=0.25, light=0.9)
    c.drawCircle(31, -4, 6, paint(INK, 1, 3.4)); c.drawCircle(31, -4, 6, paint(0xE0AA3E, 1, 1.6))
    for a in (60, 95, 125):
        p = (31 + 6 * math.cos(math.radians(a)), -4 + 6 * math.sin(math.radians(a)))
        q = (31 + 17 * math.cos(math.radians(a)), -4 + 17 * math.sin(math.radians(a)))
        c.drawLine(*p, *q, paint(INK, 1, 3.6)); c.drawLine(*p, *q, paint(0xC9CCD4, 1, 1.5)); c.drawCircle(*q, 2.2, paint(INK)); c.drawCircle(*q, 1.1, paint(0xC9CCD4))


def neck_porter(c):
    part(c, blob([(-24, NECK - 4), (0, NECK - 8), (26, NECK - 4), (24, NECK + 7), (3, NECK + 11), (-22, NECK + 7)]), 0x2F5F46, "wool", ink=2.2, shade=0.3, light=0.6)
    c.drawLine(3, NECK + 1, 3.4, NECK + 11, paint(INK, 1, 1.8))
    for s in (-1, 1):
        button(c, 3 + s * 9, NECK + 3.4, 1.9)


def body_driver(c):
    body = sack(28, 38, 42)

    def overalls(c, b):
        c.drawPath(blob([(-17, -90, 1), (18, -90, 1), (21, -66), (50, -52, 1), (50, 20, 1), (-50, 20, 1), (-50, -52, 1), (-20, -66)]), paint(0x35507E))
        c.save(); c.clipRect(skia.Rect.MakeLTRB(-60, -92, 60, 20)); c.restore()
        c.drawPath(blob([(-17, -90, 1), (18, -90, 1), (21, -66), (50, -52, 1), (50, 20, 1), (-50, 20, 1), (-50, -52, 1), (-20, -66)]), paint(INK, 1, 2.2))
        for x in range(-40, 44, 6):
            c.drawLine(x, -88 if abs(x) < 17 else -52, x, 12, paint(0xFFFFFF, 0.14, 0.8))
        stitch(c, [(-14, -86), (15, -86)])
        c.drawPath(rrect(-9, -76, 11, -58, 2), paint(INK, 0.9, 1.6))
        stitch(c, [(-6, -73), (8, -73)])
        c.drawLine(-45, -40, 45, -40, paint(INK, 0.6, 1.2))
    part(c, body, 0xE8DFCB, "wool", inside=overalls)
    for s in (-1, 1):
        part(c, poly([(s * 12, -92), (s * 17, -92), (s * 23, NECK + 2), (s * 17, NECK)]), 0x35507E, "denim", ink=1.6, shade=0.2, light=0)
        button(c, s * 14, -88, 2.6)


def body_fireman(c):
    body = sack(28, 38, 42)

    def shirt(c, b):
        c.drawRect(skia.Rect.MakeLTRB(-60, -9, 60, 20), paint(0x3A3230))
        for y in range(-110, -8, 9):
            c.drawLine(-60, y, 60, y + 1, paint(0x7D1F1C, 0.55, 3.0))
        for x in range(-45, 50, 10):
            c.drawLine(x, -112, x, -9, paint(0xFFD9C0, 0.16, 1.6))
        c.drawLine(-60, -9.5, 60, -9, paint(INK, 0.9, 1.6))
        c.drawPath(ribbon(bez((2, NECK), (4, -80), (3, -60), 8), lambda u: 1.6), paint(INK))
        for x, y, r in ((-20, -40, 8), (18, -72, 6), (24, -28, 7)):
            c.drawPath(oval(x, y, r, r * 0.7, 10), paint(0x1A1012, 0.35, blur=2.4))
    part(c, body, 0xB4423A, "wool", inside=shirt)
    for s in (-1, 1):
        part(c, poly([(s * 14 - 3, -9), (s * 14 + 3, -9), (s * 18 + 3, NECK + 1), (s * 18 - 3, NECK)]), 0xC9A25C, None, ink=1.6, shade=0.2, light=0)
        button(c, s * 14, -9, 2.6)
    for y in (-92, -78, -64):
        c.drawCircle(3.4, y, 1.7, paint(0xFFF6E4))


def neck_scarf(c, colour=0xD8413A):
    part(c, blob([(-30, NECK - 3), (0, NECK - 8), (31, NECK - 3), (27, NECK + 9), (2, NECK + 19), (-24, NECK + 9)]), colour, "wool", ink=2.3, shade=0.4, light=0.6)


# ------------------------------------------------------------------ heads (origin at the head centre)
def hair_side(c, H, colour, s, pts):
    c.save()
    c.clipPath(H, skia.ClipOp.kIntersect, True)
    c.drawPath(blob(pts), paint(colour))
    c.drawPath(blob(pts), paint(INK, 1, 2.0))
    c.restore()


def tash(c, x, y, colour, s=1.0, up=1.0, grey=False, wob=0.0):
    """A handlebar moustache in two brushed halves."""
    for d in (-1, 1):
        k = up + wob * d
        p = blob([(x + d * 0.5 * s, y - 3.4 * s, 1), (x + d * 9 * s, y - 6.4 * s), (x + d * 19 * s, y - 1.0 * s), (x + d * 27 * s, y - (3.0 + 5 * k) * s),
                  (x + d * 31 * s, y - (7 + 7 * k) * s, 1), (x + d * 29 * s, y + (3.5 - 3 * k) * s), (x + d * 19 * s, y + 7.0 * s), (x + d * 8 * s, y + 5.6 * s), (x + d * 0.5 * s, y + 1.6 * s, 1)])
        part(c, p, colour, None, ink=1.7 * s, side=1, shade=0.25, light=0)
        for i in range(3):
            q = bez((x + d * (4 + 2 * i) * s, y - (2.8 - 2.1 * i) * s), (x + d * (13 + i) * s, y - (3.6 - 3.0 * i) * s), (x + d * (22 + i) * s, y + (1.0 + 1.0 * i - 1.5 * k) * s), 10)
            brush(c, q, 1.0 * s, 0xFFFFFF if grey else 0xC98B5C, 0.75 if grey else 0.65)


def cap_flat(c, colour, tex, tilt=-6, dark=0x5A3C24):
    """An oversized flat cap pulled down on one side, with a stitched peak and a button."""
    c.save()
    c.rotate(tilt, 0, -20)
    c.translate(0, -5)

    def seams(c, b):
        for q in (bez((2, -66), (-16, -52), (-34, -27), 12), bez((2, -66), (8, -48), (14, -27), 12), bez((2, -66), (32, -58), (50, -34), 12)):
            brush(c, q, 1.5, a=0.8, peak=0.6)
        c.drawPath(oval(-30, -48, 14, 6, -30), paint(0xFFE9C4, 0.16, blur=3))
    part(c, blob([(-52, -24), (-59, -36), (-44, -57), (-8, -68), (28, -66), (54, -51), (62, -35), (52, -24), (0, -20)]), colour, tex, inside=seams, shade=0.42, light=0.8)
    part(c, blob([(-4, -70), (2, -72.5), (8, -70), (6, -66.5), (-2, -66.5)]), colour, tex, ink=1.8, shade=0.2, light=0)

    def peak(c, b):
        stitch(c, bez((-50, -20), (-2, -27), (47, -20), 16), a=0.7)
    part(c, blob([(-61, -13, 1), (-52, -27), (0, -34), (50, -27), (58, -15, 1), (30, -21.5), (0, -23), (-32, -21)]), dark, tex, ink=3.0, inside=peak, shade=0.35, light=0.5)
    c.restore()


def hat_top(c, tilt=5):
    c.save()
    c.rotate(tilt, 0, -20)
    c.translate(0, -5)

    def silk(c, b):
        for x, w, a in ((-24, 5, 0.22), (-16, 2, 0.25), (25, 3, 0.20)):
            c.drawPath(ribbon([(x * 1.05, -96), (x, -66), (x * 1.02, -38)], lambda u: w), paint(0xCFD6F4, a, blur=1.6))
        c.drawPath(poly([(-60, -45), (60, -45), (60, -33), (-60, -33)]), paint(0x7A2F4F))
        c.drawLine(-60, -45, 60, -45, paint(INK, 1, 1.5))
        c.drawPath(ribbon([(-60, -42.4), (60, -42.4)], lambda u: 1.2), paint(0xD991B0, 0.5))
    part(c, blob([(-39, -100, 1), (0, -104), (41, -100, 1), (36.5, -66), (39, -32, 1), (0, -29), (-38, -32, 1), (-35, -66)]), 0x2B2E40, "felt", inside=silk, shade=0.45, light=0.9)
    part(c, blob([(-64, -40, 1), (-50, -33), (0, -35.5), (50, -33), (66, -41, 1), (57, -27), (0, -21.5), (-56, -26)]), 0x2B2E40, "felt", ink=3.2, shade=0.4, light=0.7)
    c.restore()


def cap_porter(c, tilt=-7):
    c.save()
    c.rotate(tilt, 0, -20)
    c.translate(0, -5)
    part(c, blob([(-45, -52, 1), (-20, -62), (20, -63), (47, -53, 1), (49, -46), (45, -24, 1), (0, -21), (-43, -24, 1), (-47, -46)]), 0x3E7A5A, "wool", shade=0.42, light=0.8)
    part(c, blob([(-45, -39), (0, -36), (47, -39), (45.5, -24), (0, -21), (-43.5, -24)]), 0xB23A30, "wool", ink=1.9, shade=0.3, light=0.5)
    c.drawPath(ribbon(bez((-43, -25.6), (0, -22), (45, -25.6), 16), lambda u: 1.6), paint(0xE0AA3E))
    part(c, blob([(-47, -14, 1), (-41, -26), (0, -24), (43, -26), (50, -15, 1), (28, -15.5), (0, -14.5), (-26, -15)]), 0x23222B, None, ink=2.6, shade=0.2, light=0.95)
    part(c, oval(0.5, -37, 10, 10.5), 0xE8B84A, None, ink=2.0, shade=0.3, light=0.9)
    c.drawPath(oval(0.5, -37, 4.6, 5.2), paint(INK, 1, 1.3)); c.drawPath(ribbon([(-4, -37), (5, -37)], lambda u: 1.4), paint(INK))
    c.restore()


def cap_driver(c, tilt=-4):
    c.save()
    c.rotate(tilt, 0, -20)
    c.translate(0, -5)
    part(c, blob([(-47, -30), (-52, -46), (-34, -60), (0, -65), (36, -60), (54, -46), (48, -30), (0, -26)]), 0x2C3550, "wool", shade=0.42, light=0.85)
    part(c, blob([(-47, -37), (0, -34), (48, -37), (47, -24), (0, -20), (-46, -24)]), 0x1F2638, "wool", ink=1.9, shade=0.3, light=0)
    part(c, blob([(-46, -13, 1), (-42, -25), (0, -23), (43, -25), (48, -14, 1), (0, -14)]), 0x17161C, None, ink=2.6, shade=0.2, light=0.95)
    for s in (-1, 1):                                                                # goggles pushed up on the band
        c.drawCircle(s * 13, -39, 11.4, paint(INK)); c.drawCircle(s * 13, -39, 9.4, paint(0xD9A33A)); c.drawCircle(s * 13, -39, 7.2, paint(INK))
        c.drawCircle(s * 13, -39, 6.0, paint(0x86B9CF)); c.drawPath(oval(s * 13 + 1.8, -41.4, 2.4, 1.4, 25), paint(0xFFFFFF, 0.95))
    c.restore()


def face(c, p, ex=17, ey=2, my=26, s=1.0, brow_w=5.2, bcol=INK, squash=1.0, tashy=None):
    t = p["turn"] * 13
    lx, ly = p["look"]
    ang, up = p["brows"][:2]
    up2 = p["brows"][2] if len(p["brows"]) > 2 else up
    kind = "lid" if p["blink"] and p["eyes"] != "lid" else p["eyes"]
    for d in (-1, 1):
        x = t + d * ex * (1 - 0.10 * abs(p["turn"]) * (1 if d * p["turn"] > 0 else -0.4))
        if p["blink"]:
            brush(c, bez((x - 8, ey + 1), (x, ey + 5), (x + 8, ey + 1), 10), 3.2, peak=0.5, tip=0.5)
        else:
            eye(c, x, ey, kind, s * 1.14, (lx * 2.6, ly * 2.2), d)
        lift = {"lid": 12.5, "wide": 18, "dot": 15, "squeeze": 14, "happy": 14}[kind]
        brow(c, x + d * 0.5, ey - lift - (up2 if d > 0 else up), ang, s, d, brow_w, color=bcol)
    if tashy:
        pass
    mouth(c, t * 1.1 + 0.5, my, p["mouth"], s, p["open"])


def cheeks(c, p, col_=0xF08A7A, a=0.28, y=14, x=31):
    for d in (-1, 1):
        c.drawPath(oval(p["turn"] * 13 + d * x, y, 9, 5.5), paint(col_, a, blur=3.4))


def head_ganger(c, p):
    H = head_path(50, 48, 0.09, 2.3, 0.02)

    def skin(c, b):
        cheeks(c, p, a=0.34)
        c.drawPath(oval(-30, 27, 10, 6, 25), paint(0x3A2A2A, 0.20, blur=2.6))                       # soot
        c.drawPath(oval(34, -2, 6, 4, -20), paint(0x3A2A2A, 0.14, blur=2.2))
        for x, y in ((-12, 39), (-5, 42), (3, 42), (10, 40), (-19, 35), (18, 35), (0, 38), (24, 30)):      # stubble
            c.drawCircle(x + p["turn"] * 10, y, 0.65, paint(INK, 0.55))
    part(c, H, FACE, None, ink=4.7, inside=skin, face=True, shade=0.55, light=0)
    for s in (-1, 1):
        hair_side(c, H, 0x4A2C1C, s, [(s * 58, -40), (s * 38, -36), (s * 40, -20), (s * 37.5, -10), (s * 43, 3, 1), (s * 58, 4)])
        for k in range(2):
            brush(c, bez((s * (41 + 3 * k), -20), (s * (41.5 + 3 * k), -10), (s * (44 + 2 * k), -2), 8), 0.9, 0xC98B5C, 0.7)
    t = p["turn"] * 13
    face(c, p, my=33 if p["mouth"] in ("grit", "smile", "smirk", "flat") else 32, s=1.0)
    tash(c, t * 1.15, 17.5, 0x4A2C1C, 0.98, up=p.get("tash", 0.55))
    cap_flat(c, 0x8A6A45, "tweed", dark=0x6A4C2E)
    if p["sweat"]:
        drop(c, 37, -4 + 16 * (p["sweat"] % 1), 0.95)


def head_gent(c, p):
    H = head_path(47, 49, 0.02, 2.15, -0.02)
    part(c, H, FACE, None, ink=4.7, inside=lambda c, b: cheeks(c, p, 0xE8707A, 0.34, 13, 29), face=True, shade=0.55, light=0)
    for s in (-1, 1):                                                                # mutton chops
        ch = [(s * 56, -34), (s * 37, -32), (s * 37, -14), (s * 34, 2), (s * 27, 15, 1), (s * 33, 24), (s * 41, 26), (s * 54, 14)]
        hair_side(c, H, 0xA9A6B2, s, ch)
        for k in range(4):
            brush(c, bez((s * (39 + 2 * k), -22 + 4 * k), (s * (38 + k), -4 + 4 * k), (s * (33 + 2.4 * k), 14 + 2 * k), 8), 1.1, 0xF2F0F6 if k % 2 else 0x6B6876, 0.85)
    t = p["turn"] * 13
    face(c, p, ex=16.5, my=32, s=0.98, bcol=0x5C5866, brow_w=5.6)
    tash(c, t * 1.15, 17, 0xA9A6B2, 0.86, up=p.get("tash", 0.9), grey=True)
    mx, my = t + 16.5 * (1 - 0.1 * max(0, p["turn"])), 3                                       # monocle on a cord
    c.drawPath(ribbon(bez((mx + 9, my + 9), (mx + 24, my + 28), (30, 52), 14), lambda u: 1.3), paint(INK))
    c.drawCircle(mx, my, 13.4, paint(INK, 1, 4.4)); c.drawCircle(mx, my, 13.4, paint(0xE8B84A, 1, 2.2))
    c.drawPath(ribbon([(mx + 2, my - 10), (mx + 9, my - 4)], lambda u: 2.4), paint(0xFFFFFF, 0.8))
    if p.get("hat_off"):       # bare-headed: a shine and three proud hairs
        c.drawPath(oval(-12, -37, 13, 5, -18), paint(0xFFFFFF, 0.9, blur=1.5))
        for x0, x1 in ((-5, -15), (1, 1), (7, 17)):
            brush(c, bez((x0, -47), ((x0 + x1) / 2, -60), (x1, -62), 10), 2.2, 0x6B6876, 1.0)
    else:
        hat_top(c, p.get("hat", 5))


def head_porter(c, p):
    H = head_path(51, 46, 0.15, 2.2, 0.0)
    part(c, H, FACE, None, ink=4.7, inside=lambda c, b: cheeks(c, p, 0xF0806E, 0.42, 14, 32), face=True, shade=0.55, light=0)
    for s in (-1, 1):
        hair_side(c, H, 0xC4632B, s, [(s * 58, -36), (s * 38, -30), (s * 42, -16), (s * 39, -6), (s * 46, 5, 1), (s * 60, 2)])
        brush(c, bez((s * 44, -20), (s * 43, -10), (s * 47, -2), 8), 1.0, 0xF4B37C, 0.8)
    for x, y in ((-33, 9), (-28, 12), (-35, 15), (31, 9), (36, 12), (30, 15)):
        c.drawCircle(x + p["turn"] * 8, y, 1.0, paint(0xB5603A, 0.75))
    face(c, p, ex=17.5, my=22, s=1.0, bcol=0x8A3F18)
    cap_porter(c)


def head_driver(c, p):
    H = head_path(49, 48, 0.05, 2.35, 0.02)
    part(c, H, FACE, None, ink=4.7, inside=lambda c, b: cheeks(c, p), face=True, shade=0.55, light=0)
    for s in (-1, 1):
        hair_side(c, H, 0x2B2226, s, [(s * 58, -36), (s * 37, -30), (s * 40, -14), (s * 38, -4), (s * 44, 6, 1), (s * 60, 2)])
    face(c, p, my=25)
    c.drawPath(oval(-26, 20, 9, 5, 20), paint(0x2A2024, 0.22, blur=2.4))
    cap_driver(c)


def head_fireman(c, p):
    H = head_path(48, 49, 0.12, 2.3, -0.02)
    part(c, H, FACE, None, ink=4.7, inside=lambda c, b: cheeks(c, p), face=True, shade=0.55, light=0)
    c.save()
    c.clipPath(H, skia.ClipOp.kIntersect, True)
    beard = blob([(-60, -12, 1), (-41, -8), (-36, 10), (-20, 15), (-10, 11), (0, 14), (11, 11), (21, 15), (37, 10), (42, -8), (60, -12, 1), (60, 60, 1), (-60, 60, 1)])
    c.drawPath(beard, paint(0x3A2620)); c.drawPath(beard, paint(INK, 1, 2.4))
    for i in range(-5, 6):
        brush(c, bez((i * 7, 22 + abs(i)), (i * 7.6, 31), (i * 6.6, 41 - abs(i)), 8), 1.1, 0xA8714E, 0.6)
    c.restore()
    face(c, p, my=25, ey=0)
    cap_flat(c, 0x55606E, "tweed", tilt=5, dark=0x3C4550)


CAST = {
    "hero": dict(body=body_ganger, neck=neck_ganger, head=head_ganger),
    "gent": dict(body=body_gent, neck=neck_gent, head=head_gent),
    "porter": dict(body=body_porter, neck=neck_porter, head=head_porter),
    "driver": dict(body=body_driver, neck=neck_scarf, head=head_driver),
    "fireman": dict(body=body_fireman, neck=lambda c: neck_scarf(c, 0x3E6A8C), head=head_fireman),
}


# ------------------------------------------------------------------ props held in the hands
HANDLE = 116


def hammer(c, grip, ang):
    """A sledge: grip = the top hand, ang = the direction from the grip to the iron head (degrees, 0 = right, 90 = down)."""
    c.save()
    c.translate(*grip)
    c.rotate(ang)
    part(c, rrect(-15, -3.8, HANDLE, 3.8, 3), 0xC98F4E, "wood", ink=2.4, shade=0.35, light=0.6)
    for x in (18, 47, 79):
        brush(c, bez((x, 0.6), (x + 9, -1.4), (x + 19, 0.6), 8), 0.9, 0x6B3E1C, 0.7)

    def iron(c, b):
        grainy(c, b, 0.12, 0.7, 23)
        c.drawPath(ribbon([(HANDLE - 6, -18), (HANDLE - 6, 18)], lambda u: 3.0), paint(0xE6EDF8, 0.55, blur=0.8))
        c.drawLine(HANDLE - 14, -13.5, HANDLE + 14, -13.5, paint(INK, 0.55, 1.0)); c.drawLine(HANDLE - 14, 13.5, HANDLE + 14, 13.5, paint(INK, 0.55, 1.0))
    part(c, blob([(HANDLE - 9, -21, 1), (HANDLE + 10, -21, 1), (HANDLE + 12, -14), (HANDLE + 10, 0), (HANDLE + 12, 14), (HANDLE + 10, 21, 1), (HANDLE - 9, 21, 1),
                  (HANDLE - 11, 14), (HANDLE - 9, 0), (HANDLE - 11, -14)]), 0x79859A, None, ink=3.4, inside=iron, shade=0.45, light=0.9)
    c.restore()


def cane(c, h, foot_):
    dx, dy = foot_[0] - h[0], foot_[1] - h[1]
    pts = [(h[0] - dx * 0.07, h[1] - dy * 0.07), foot_]
    c.drawPath(ribbon(pts, lambda u: 6.4 - 1.6 * u), paint(INK))
    c.drawPath(ribbon(pts, lambda u: 2.6 - 0.8 * u), paint(0x7A4A2A))
    c.drawPath(ribbon([pts[1], (foot_[0] - dx * 0.09, foot_[1] - dy * 0.09)], lambda u: 2.6), paint(0xE8B84A))
    button(c, pts[0][0], pts[0][1] - 2, 5.4, 0xE8B84A, 1.8)


def shovel(c, a, b):
    ang = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
    c.save(); c.translate(*a); c.rotate(ang)
    part(c, rrect(-22, -2.4, 70, 2.4, 2), 0xC98F4E, "wood", ink=2.0, shade=0.3, light=0)
    part(c, blob([(66, -9, 1), (74, -13), (98, -11), (103, 0), (98, 11), (74, 13), (66, 9, 1)]), 0x79859A, None, ink=2.6, shade=0.4, light=0.8)
    c.restore()


# ------------------------------------------------------------------ the whole figure
def draw(c, who, pose):
    p = {**POSE, **pose}
    parts = CAST[who]
    c.save()
    c.translate(p["x"], 0)
    WIND[0] = p.get("wind", 0)
    hip = (0, HIP + p["dip"])
    # legs
    for i, s in enumerate((-1, 1)):
        a = rot((s * 14, 2), p["lean"] * 0.4)
        fx, fy = p["feet"][i]
        ln = math.hypot(hip[0] + a[0] - fx, hip[1] + a[1] - fy + 4) * 0.5 + p.get("knee", 0.35)
        limb(c, (hip[0] + a[0], hip[1] + a[1]), (fx, fy - 4), max(ln, 30), max(ln, 30), -s if p.get("knees") is None else p["knees"][i], 6.4, 5.6)
        foot(c, (fx, fy), p["toes"][i])
    sh = [rot((s * SHOULDER[0], SHOULDER[1]), p["lean"]) for s in (-1, 1)]
    sh = [(hip[0] + q[0], hip[1] + q[1]) for q in sh]
    hands = [tuple(h) for h in p["hands"]]
    ham = p["hammer"]
    if ham:
        g, ang = ham
        a = math.radians(ang)
        hands = [(g[0] + math.cos(a) * 26, g[1] + math.sin(a) * 26), g]
        if p.get("swap"):
            hands = hands[::-1]

    def arm(i):
        s = (-1, 1)[i]
        ang = limb(c, sh[i], hands[i], 45, 47, p["bend"][i], 6.8, 5.6)
        hand(c, hands[i], ang if not ham else math.radians(ham[1] + 90 * p.get("fist", 1)), 6.8, p["thumb"][i], p["spread"][i])

    def props():
        if ham:
            hammer(c, *ham)
        if p.get("cane"):
            cane(c, hands[0], p["cane"])
        if p.get("shovel"):
            shovel(c, hands[1], hands[0])

    for g_, a_, al in p.get("ghosts", ()):        # smear of a fast swing, behind the figure
        c.saveLayerAlpha(None, int(255 * al)); hammer(c, g_, a_); c.restore()
    behind = p["over"]             # tools lifted overhead pass behind the head
    if not behind:
        for i in (0, 1):
            if not p["front"][i]:
                arm(i)
    c.save()
    c.translate(*hip)
    c.rotate(p["lean"])
    parts["body"](c)
    parts["neck"](c)
    c.restore()
    if behind:
        props()
        arm(0); arm(1)

    def head():
        n = rot((p["hx"], NECK - 40 + p["hy"]), p["lean"])
        c.save()
        c.translate(hip[0] + n[0], hip[1] + n[1])
        c.rotate(p["lean"] * 0.35 + p["tilt"])
        parts["head"](c, p)
        c.restore()
    head()
    if not behind:
        props()
        for i in (0, 1):
            if p["front"][i]:
                arm(i)
    if p.get("fx"):
        p["fx"](c)
    c.restore()


def surface(w, h, scale, cx, ground, bg=None):
    s = skia.Surface(w, h)
    c = s.getCanvas()
    c.clear(bg if bg is not None else 0)
    c.translate(cx, ground)
    c.scale(scale, scale)
    return s, c
