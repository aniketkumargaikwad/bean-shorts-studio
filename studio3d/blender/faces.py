"""Flat drawn faces for the 3D Bean characters (the reference Shorts' look: 2D line faces on 3D heads).

Each face is a 1024x1024 transparent PNG laid on the front of a sphere head in Blender (faces/<name>.png).
Ink is near-black, drawn with round caps; the head's own skin colour shows through.

    python studio3d/blender/faces.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent / "faces"
INK, WHITE, MOUTH, TONGUE, TEETH = (25, 20, 22, 255), (255, 255, 255, 255), (70, 22, 30, 255), (214, 92, 96, 255), (250, 248, 240, 255)
S = 1024
W = 22  # line width


def canvas():
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def arc(d, box, a0, a1, w=W):
    d.arc(box, a0, a1, fill=INK, width=w)


def dot_eye(d, cx, cy, r=34, look=(0, 0)):
    d.ellipse((cx - r, cy - r * 1.25, cx + r, cy + r * 1.25), fill=INK)
    hx, hy = cx - r * 0.35 + look[0], cy - r * 0.5 + look[1]
    d.ellipse((hx - 9, hy - 9, hx + 9, hy + 9), fill=WHITE)


def moustache(d, cy=640, wide=1.0):
    # a big ginger-free ink moustache: two teardrop lobes
    for sx in (-1, 1):
        pts = [(512, cy - 10)]
        for i in range(0, 41):
            t = i / 40
            x = 512 + sx * (20 + 190 * wide * t)
            y = cy - 10 + 70 * t * t - 40 * (1 - t) * t
            pts.append((x, y))
        for i in range(40, -1, -1):
            t = i / 40
            x = 512 + sx * (20 + 190 * wide * t)
            y = cy - 10 + 70 * t * t - 40 * (1 - t) * t - 46 * (1 - t) - 6
            pts.append((x, y))
        d.polygon(pts, fill=INK)


def determined():
    """Gritted teeth, brows down: hammering hard."""
    im, d = canvas()
    for sx in (-1, 1):
        cx = 512 + sx * 150
        dot_eye(d, cx, 470, 30)
        d.line((cx - sx * 85, 365, cx + sx * 55, 405), fill=INK, width=W + 8)  # angry brow
    moustache(d, 625, 0.9)
    d.rounded_rectangle((420, 680, 604, 735), 18, fill=TEETH, outline=INK, width=12)
    for x in (466, 512, 558):
        d.line((x, 684, x, 731), fill=INK, width=6)
    return im


def proud():
    """Quiet smug smile, one brow up: the man who knows."""
    im, d = canvas()
    dot_eye(d, 362, 470, 30)
    dot_eye(d, 662, 470, 30)
    d.line((290, 392, 420, 382), fill=INK, width=W)
    arc(d, (600, 340, 730, 420), 200, 340)
    moustache(d, 625, 0.95)
    arc(d, (440, 640, 620, 730), 10, 120, W - 4)
    return im


def laugh():
    """Eyes squeezed shut (^ ^), mouth wide open: 'पागल है!'"""
    im, d = canvas()
    for cx in (362, 662):
        arc(d, (cx - 70, 430, cx + 70, 530), 200, 340, W + 4)
    d.chord((352, 560, 672, 800), 0, 180, fill=MOUTH, outline=INK, width=16)
    d.chord((430, 700, 594, 800), 180, 360, fill=TONGUE)
    d.rectangle((372, 683, 652, 716), fill=TEETH)
    d.chord((352, 560, 672, 800), 0, 180, outline=INK, width=16)
    return im


def smirk():
    """Half-lidded, side grin: the mockers."""
    im, d = canvas()
    for cx in (362, 662):
        d.ellipse((cx - 34, 452, cx + 34, 532), fill=INK)
        d.rectangle((cx - 46, 430, cx + 46, 478), fill=(0, 0, 0, 0))
        d.line((cx - 50, 478, cx + 50, 470), fill=INK, width=W)
    arc(d, (420, 600, 650, 700), 0, 150, W)
    return im


def shock():
    """Wide eyes, small o mouth."""
    im, d = canvas()
    for cx in (362, 662):
        d.ellipse((cx - 62, 410, cx + 62, 534), fill=WHITE, outline=INK, width=14)
        d.ellipse((cx - 20, 452, cx + 20, 492), fill=INK)
        d.line((cx - 60, 360, cx + 60, 350), fill=INK, width=W)
    d.ellipse((480, 640, 544, 712), fill=MOUTH, outline=INK, width=12)
    return im


FACES = {"determined": determined, "proud": proud, "laugh": laugh, "smirk": smirk, "shock": shock}

if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for name, fn in FACES.items():
        fn().save(OUT / f"{name}.png")
    sheet = Image.new("RGBA", (S * len(FACES) // 2, S // 2), (238, 214, 190, 255))
    for i, name in enumerate(FACES):
        sheet.alpha_composite(Image.open(OUT / f"{name}.png").resize((S // 2, S // 2)), (i * S // 2, 0))
    sheet.save(OUT / "_sheet.png")
    print("faces:", ", ".join(FACES))
