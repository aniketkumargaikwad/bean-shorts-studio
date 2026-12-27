"""Channel art of Whats Beyond 3D: the hero ("आप") leans out of a glowing portal in a dark wall. Used by wb_avatar and wb_banner."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
LIME = '#96e600'; R0 = .235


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
        j = (k + 1) % n; fs += [(k * 2, j * 2, j * 2 + 1, k * 2 + 1), (2 * n + k * 2, 2 * n + j * 2, 2 * n + j * 2 + 1, 2 * n + k * 2 + 1), (k * 2, 2 * n + k * 2, 2 * n + j * 2, j * 2)]
    mesh('wall', vs, fs, mat('wall', '#0a1240', '#142a78', 2.2, .6, bmp=.004), False)
    for r, t, g in ((R0 + .010, .017, 1.0), (R0 + .052, .0045, 1.0)):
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


def lean(p, a=12, head=-25, tilt=0):
    """Bend forward out of the hole, face up to the viewer."""
    p.turn('spine04', (1, 0, 0), a); p.turn('spine02', (1, 0, 0), a); p.turn('neck01', (1, 0, 0), 4); p.turn('head', (1, 0, 0), head); p.turn('head', (0, 1, 0), tilt)


def grip(p, side, cx, e, a, out=-.045):
    """The hand holds the ring at angle a (degrees, 0 = right in the picture)."""
    s = 1 if side == 'L' else -1; a = math.radians(a); x, z = cx + math.cos(a) * (R0 + .0), e + math.sin(a) * (R0 + .0)
    p.reach(side, (x, .055, z), (s, .2, -.8)); p.hand(side, (math.cos(a) * .45, -1, math.sin(a) * .45), (math.cos(a), .15, math.sin(a))); p.curl(side, (38, 40, 42, 44), 14)


def lights(e, cx=0):
    flat_world('#1a2450', .35); lamp((cx - .7, -1.3, e + .55), 30, (1, .93, .84), .6, (cx, 0, e)); lamp((cx + .9, -.9, e - .1), 4, (.8, 1, .6), .7, (cx, 0, e)); lamp((cx + .5, 1.0, e + .7), 20, (.55, .85, 1), .6, (cx, .2, e + .05)); lamp((cx - .6, 1.0, e + .5), 14, (.6, .9, 1), .6, (cx, .2, e))


FONT = os.path.join(HERE, '..', '..', 'code', 'src', 'engine', 'render', 'fonts', 'Poppins-ExtraBold.ttf')
def text(words, x, z, h, m, depth=.025, y=-.10):
    c = bpy.data.curves.new('txt', 'FONT'); c.body = words; c.font = bpy.data.fonts.load(FONT); c.size = h * 1.42; c.extrude = depth; c.bevel_depth = .003; c.bevel_resolution = 2; c.space_character = .97
    o = link(bpy.data.objects.new('txt', c)); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (x, y, z); o.data.materials.append(m); bpy.context.view_layer.update(); print('INFO text', words, 'width', round(o.dimensions.x, 3)); return o


# small things people invented, each about 1 unit high, standing at the origin
def gear(m, n=10):
    g = Bag(); P = []
    for k in range(n * 4): a = k / (n * 4) * math.tau; r = .5 if k % 4 in (0, 1) else .39; P.append((math.cos(a) * r, math.sin(a) * r))
    N = len(P); H = [(math.cos(k / N * math.tau) * .17, math.sin(k / N * math.tau) * .17) for k in range(N)]; vs = [V((x, y, z)) for y in (-.09, .09) for x, z in P + H]
    fs = [(k + o, (k + 1) % N + o, (k + 1) % N + N + o, k + N + o) for o in (0, 2 * N) for k in range(N)] + [(k + a, (k + 1) % N + a, (k + 1) % N + a + 2 * N, k + a + 2 * N) for a in (0, N) for k in range(N)]
    g.add(vs, fs); o = g.make('gear', m, False); b = o.modifiers.new('b', 'BEVEL'); b.width = .018; b.segments = 2; return [o]
def bulb():
    gl = lathe([(.0001, .5), (.12, .485), (.22, .43), (.28, .33), (.29, .22), (.25, .10), (.17, -.02), (.13, -.12), (.12, -.2)], mat('bulb', '#ffe27a', rough=.12, glow=.55), 'bulb'); sc_ = lathe([(.125, -.2)] + [(.13 + .012 * (k % 2), -.22 - k * .028) for k in range(8)] + [(.07, -.46), (.0001, -.5)], mat('brass', '#d9a648', rough=.3, Metallic=.9), 'screw'); return [gl, sc_]
def wheel():
    b = Bag(); b.tube([V((math.cos(k / 48 * math.tau) * .43, 0, math.sin(k / 48 * math.tau) * .43)) for k in range(49)], .065, seg=12, caps=False); w = Bag(); [w.tube([V((0, 0, 0)), V((math.cos(k / 8 * math.tau) * .40, 0, math.sin(k / 8 * math.tau) * .40))], .024, seg=8) for k in range(8)]; w.ball((0, 0, 0), .09, seg=14); return [b.make('tyre', mat('tyre', '#b5723a', '#8a5226', 6, .6)), w.make('spokes', mat('spoke', '#e8b46a', rough=.5))]
def rocket():
    body = lathe([(.0001, .5), (.06, .42), (.115, .28), (.135, .08), (.125, -.15), (.09, -.30), (.0001, -.30)], mat('rk', '#f4f6f8', rough=.3), 'rk'); nose = lathe([(.0001, .505), (.063, .423), (.112, .295), (.117, .28)], mat('rn', '#e6362e', rough=.3), 'rn'); f = Bag()
    for k in range(3): a = k / 3 * math.tau - math.pi / 2; d = V((math.cos(a), math.sin(a), 0)); q = V((-d.y, d.x, 0)) * .014; P = [d * .11 + V((0, 0, -.05)), d * .27 + V((0, 0, -.33)), d * .09 + V((0, 0, -.27))]; f.add([p + s_ * q for s_ in (-1, 1) for p in P], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)])
    return [body, nose, f.make('fins', mat('rn2', '#e6362e', rough=.3), False), lathe([(.0001, -.30), (.075, -.31), (.06, -.42), (.0001, -.58)], mat('fire', '#ffb020', glow=3.0), 'fire')]
def put(kids, x, z, h, rx=0, ry=0, rz=0, y=-.16): return parent(kids, (x, y, z), tuple(math.radians(v) for v in (rx, ry, rz)), h)
