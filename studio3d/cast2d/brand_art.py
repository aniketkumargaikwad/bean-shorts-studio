"""Character art for the two story channels' profile pictures and banners: transparent PNGs in studio/public/storybrand.
    python studio3d/cast2d/brand_art.py        (needs skia-python)"""
import math
import sys
from pathlib import Path

import skia

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1])]
import anim_full as A  # noqa: E402
from beats import Full  # noqa: E402
from cast import draw, surface  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / "studio" / "public" / "storybrand"
B = Full("en")


def fig(name, who, pose, box, scale):
    """box = x from, x to, y from (top), y to, in drawing units."""
    x0, x1, y0, y1 = box
    s, c = surface(round((x1 - x0) * scale), round((y1 - y0) * scale), scale, -x0 * scale, -y0 * scale)
    draw(c, who, pose)
    s.makeImageSnapshot().save(str(OUT / f"{name}.png"), skia.kPNG)


def at(who, shot, u):
    return A.ACTS[who](B.start[shot] / 30 + u, B, shot)


idea = at("hero", "idea", 1.5)
plain = {**idea, "fx": lambda c: A.spoon(c, (82, -200), 10, 0.9)}
FULL = (-150, 200, -400, 20)
fig("hero_spoon", "hero", plain, FULL, 5)
think = at("hero", "think", 1.3)
fig("hero_think", "hero", {**think, "fx": None}, FULL, 5)
fig("gent_smug", "gent", at("gent", "mockers", 0.1), FULL, 5)
fig("porter_laugh", "porter", at("porter", "mockers", 0.1), FULL, 5)
fig("driver_cheer", "driver", {**at("driver", "never", 0.6), "wind": 0}, FULL, 5)
fig("fireman_cheer", "fireman", {**at("fireman", "never", 0.35), "wind": 0, "fx": None}, FULL, 5)
# faces for the round profile pictures
HEAD = (-85, 85, -345, -150)
fig("face_hero", "hero", {**plain, "fx": None, "hands": ((-46, -108), (46, -108)), "lean": 0, "tilt": -5, "hy": 0, "turn": 0.1, "look": (0.0, 0.0), "spread": (False, False), "bend": (1, -1)}, HEAD, 9)
fig("face_driver", "driver", {**at("driver", "never", 0.6), "lean": 0, "tilt": 5, "hy": 0, "turn": -0.1, "look": (0, 0), "eyes": "dot", "wind": 0, "hands": ((-46, -108), (46, -108)), "spread": (False, False)}, HEAD, 9)
s = skia.Surface(500, 700)
c = s.getCanvas(); c.clear(0); c.translate(250, 380); A.question(c, 0, 0, 8.6, 8)
s.makeImageSnapshot().save(str(OUT / "question.png"), skia.kPNG)
print("done", [p.name for p in OUT.glob("*.png")])
