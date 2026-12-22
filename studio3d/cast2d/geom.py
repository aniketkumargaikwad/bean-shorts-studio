"""Sizes shared by the drawn cast and the Blender scene (no imports, so both can load it)."""
import math

UNIT = 0.0066                     # metres per drawing unit: the head is 0.66 m wide
PX = 4.5                          # pixels per unit
# drawing area of each card: x from, x to, y from (top), y to (below the ground line)
CARD = {"hero": (-200, 180, -392, 16), "gent": (-120, 212, -392, 16), "porter": (-120, 130, -350, 16), "driver": (-130, 130, -350, 16), "fireman": (-150, 150, -350, 16)}
WINDUP = ((66, -262), -58)        # the hammer: top hand, direction to the iron (degrees)
STRIKE = ((-46, -104), -200)
HANDLE, FACE = 116, 21


def strike_point():
    """Where the hammer's striking face lands, in drawing units from the ganger's feet."""
    (x, y), a = STRIKE
    a, p = math.radians(a), math.radians(a - 90)
    return x + HANDLE * math.cos(a) + FACE * math.cos(p), y + HANDLE * math.sin(a) + FACE * math.sin(p)
