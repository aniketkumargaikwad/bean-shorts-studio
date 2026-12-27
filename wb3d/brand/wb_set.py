"""Channel art of Whats Beyond 3D: the hero ("आप") leans out of a glowing portal in a dark wall. Used by wb_avatar and wb_banner."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
LIME = '#b4ee0a'; R0 = .235


def size(w, h):
    c = person.cycles
    def f(spp, pct): c(spp, pct); sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.use_motion_blur = False
    person.cycles = f


def wall(e, cx=0, half=(4, 3)):
    """A dark wall with a round hole at (cx, 0, e), thick enough to show its edge, and a glowing lime ring around the hole."""
    n = 96; vs, fs = [], []
    for y in (0, .10):
        for k in range(n):
            a = k / n * math.tau; c, s = math.cos(a), math.sin(a); q = min(half[0] / max(1e-6, abs(c)), half[1] / max(1e-6, abs(s)))
            vs += [(cx + c * R0, y, e + s * R0), (cx + c * q, y, e + s * q)]
    for k in range(n):
        j = (k + 1) % n; fs += [(k * 2, j * 2, j * 2 + 1, k * 2 + 1), (k * 2, 2 * n + k * 2, 2 * n + j * 2, j * 2)]
    mesh('wall', vs, fs, mat('wall', '#0b1430', '#16224a', 2.2, .55, bmp=.004), False)
    for r, t, g in ((R0 + .010, .017, 1.25), (R0 + .052, .0045, 1.0)):
        b = Bag(); b.tube([V((cx + math.cos(k / 128 * math.tau) * r, -.012, e + math.sin(k / 128 * math.tau) * r)) for k in range(129)], t, seg=14, caps=False); b.make('ring', mat(f'ring{t}', LIME, rough=.3, glow=g))
    back = lathe([(.0001, 0), (3, 0)], mat('beyond', '#1689e6', glow=.62), 'beyond'); back.rotation_euler = (math.pi / 2, 0, 0); back.location = (cx, 2.2, e)
    g = Bag()                                                     # rays of the world behind the wall
    for k in range(18):
        a0 = k / 18 * math.tau; a1 = a0 + math.tau / 36; g.add([V((cx, 2.15, e)), V((cx + math.cos(a0) * 3, 2.15, e + math.sin(a0) * 3)), V((cx + math.cos(a1) * 3, 2.15, e + math.sin(a1) * 3))], [(0, 1, 2)])
    g.make('rays', mat('rays', '#35b6ff', glow=.75), False)


def hero(e_, cx, L, looks, pose, up=.05, y=.26):
    d = Person('doctor', '.b')
    for o in list(d.meshes):
        if any(k in o.name.lower() for k in ('steth', 'chestpiece')): o.hide_render = True
    print('INFO parts', [o.name for o in d.meshes], 'eye', [round(x, 3) for x in d.w('eye.L')])
    place(d, (cx, y, e_ - d.w('eye.L').z + up), 0); act(d, pose, [(0, 0), (.1, min(1, len(pose) - 1))], lambda p, t: p.gaze(looks)); faces(d, L); return d


def lean(p, deg=5, tilt=0):
    for b in ('spine04', 'spine02', 'neck01'): p.turn(b, (1, 0, 0), deg)
    p.turn('head', (1, 0, 0), -deg * 3.4); p.turn('head', (0, 1, 0), tilt)


def grip(p, side, cx, e, a, out=-.045):
    """The hand holds the ring at angle a (degrees, 0 = right in the picture)."""
    s = 1 if side == 'L' else -1; a = math.radians(a); x, z = cx + math.cos(a) * (R0 + .0), e + math.sin(a) * (R0 + .0)
    p.reach(side, (x, .055, z), (s, .2, -.8)); p.hand(side, (math.cos(a) * .45, -1, math.sin(a) * .45), (math.cos(a), .15, math.sin(a))); p.curl(side, (38, 40, 42, 44), 14)


def lights(e, cx=0):
    flat_world('#1a2450', .35); lamp((cx - .7, -1.3, e + .55), 30, (1, .93, .84), .6, (cx, 0, e)); lamp((cx + .9, -.9, e - .1), 7, (.75, 1, .4), .7, (cx, 0, e)); lamp((cx + .5, 1.0, e + .7), 20, (.55, .85, 1), .6, (cx, .2, e + .05)); lamp((cx - .6, 1.0, e + .5), 14, (.6, .9, 1), .6, (cx, .2, e))
