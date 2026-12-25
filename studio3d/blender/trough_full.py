"""The rest of the water-trough story, after the opening (trough_v2.py): same world, engine and drawn cast, ten more shots.
Frames go on counting from the opening, so both renders join into one film (studio3d/beats.py: Full).

    blender --background --factory-startup --python trough_full.py -- <out dir> --fast --use-cycles --lang en --range 454 1274 --step 17
            --cast <folder drawn by cast2d/anim_full.py>

The set, materials, engine and cards come from trough_v2.py itself (its text up to the effects is run here with a calendar in which the
storm never comes); this file adds a bright winter day, the water tower at work, the cutaway tender and the shots."""
import sys
from pathlib import Path
from types import SimpleNamespace

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent), str(HERE.parent / "cast2d")]
_args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
_lang = _args[_args.index("--lang") + 1] if "--lang" in _args else "hi"
from beats import FPS as _FPS, SHOTS, Full  # noqa: E402

FB = Full(_lang)
FAR = 1e4            # seconds: long after the last frame
_calendar = SimpleNamespace(words=FB.words, end=FB.end, s2=FAR, s3=FAR + 1, s3b=FAR + 2, storm=FAR + 3, head=FAR + 4, s5=FAR + 5, s6=FAR + 45, hits=[])
_src = (HERE / "trough_v2.py").read_text(encoding="utf-8")


def part(start, stop, swap=()):
    """Run a stretch of trough_v2.py here, from one marker line up to another."""
    a = _src.index(start) if start else 0
    text = "\n" * _src.count("\n", 0, a) + _src[a:_src.index(stop, a) if stop else None]
    for old, new in swap:
        assert text.count(old) == 1, old
        text = text.replace(old, new)
    exec(compile(text, str(HERE / "trough_v2.py"), "exec"), globals())


part(None, "# ======================================================================= deterministic effects",
     [("B = Beats(LANG)  ", "B = _calendar  ")])
S = {k: FB.span[k] for k in SHOTS}                    # first frame, first frame after it
T0 = {k: v[0] / FPS for k, v in S.items()}
LAST = FB.last
DAY = ("station", "tank", "scoop", "tank_cut", "cheer", "never", "mockers")
DUSK = ("think", "idea", "away", "respect")
CUT = ("scoop", "tank_cut")
MOVING = ("scoop", "tank_cut", "cheer", "never", "mockers", "away")


def shot_at(t):
    return FB.shot(int(round(t * FPS)))


def runs(names):
    """Frame ranges of these shots, neighbours joined."""
    out = []
    for k in SHOTS:
        if k in names:
            if out and out[-1][1] == S[k][0]:
                out[-1] = (out[-1][0], S[k][1])
            else:
                out.append(S[k])
    return out


def show(o, names):
    """Seen only in these shots, with everything under it."""
    for ob in [o, *o.children_recursive]:
        for path in ("hide_render", "hide_viewport"):
            for fc in all_curves(ob):             # an earlier, wider choice for the whole engine must not shine through
                if fc.data_path == path:
                    fc.keyframe_points.clear()
            for fr, v in [(0, True)] + [x for a_, z_ in runs(names) for x in ((a_, False), (z_, True))]:
                setattr(ob, path, v)
                ob.keyframe_insert(path, frame=fr)
            interp(ob, "CONSTANT", path)


def per_shot(idblock, path, values, owner=None, index=-1):
    """Key a value per shot, held until the next one: values = {shot: value}."""
    for k, v in values.items():
        if index >= 0:
            getattr(idblock, path)[index] = v
        else:
            setattr(idblock, path, v)
        idblock.keyframe_insert(path, frame=S[k][0], index=index)
    interp(owner or idblock, "CONSTANT", None if owner else path)


# ======================================================================= light: a bright winter day, and the ganger's dusk
def day_dusk(sock, day, dusk, owner):
    per_shot(sock, "default_value", {k: day if k in DAY else dusk for k in SHOTS}, owner)


blue = WN.new("ShaderNodeValToRGB"); WL.new(sep.outputs["Z"], blue.inputs[0])      # clear blue over a pale horizon, a few thin clouds
be = blue.color_ramp.elements
be[0].position, be[0].color = 0.0, (0.52, 0.76, 0.98, 1)
be[1].position, be[1].color = 0.75, (0.008, 0.06, 0.36, 1)
for pos_, col_ in ((0.09, (0.26, 0.55, 0.95, 1)), (0.30, (0.045, 0.22, 0.74, 1))):
    be.new(pos_).color = col_
squash = WN.new("ShaderNodeMapping"); squash.inputs["Scale"].default_value = (1.6, 1.6, 7.0); WL.new(wtc.outputs["Generated"], squash.inputs["Vector"])
puffs = WN.new("ShaderNodeTexNoise"); puffs.inputs["Scale"].default_value, puffs.inputs["Detail"].default_value = 1.7, 9; WL.new(squash.outputs["Vector"], puffs.inputs["Vector"])
wisps = WN.new("ShaderNodeMapRange"); WL.new(puffs.outputs["Fac"], wisps.inputs["Value"])
for nm_, v_ in (("From Min", 0.55), ("From Max", 0.78), ("To Min", 0.0), ("To Max", 0.75)):
    wisps.inputs[nm_].default_value = v_
sky = WN.new("ShaderNodeMix"); sky.data_type = "RGBA"
WL.new(wisps.outputs[0], sky.inputs[0]); WL.new(blue.outputs[0], sky.inputs[6]); sky.inputs[7].default_value = (0.95, 0.97, 1.0, 1)
WL.new(sky.outputs[2], wmix.inputs[7])
day_dusk(wmix.inputs[0], 1.0, 0.0, world.node_tree)
day_dusk(bg.inputs["Strength"], 0.80, 0.85, world.node_tree)
sun.data.keyframe_insert("color", frame=0)
per_shot(sun.data, "energy", {k: 5.0 if k in DAY else 5.5 for k in SHOTS})
per_shot(sun.data, "color", {k: (1.0, 0.86, 0.68) if k in DAY else (1.0, 0.5, 0.24) for k in SHOTS})
per_shot(sun.data, "angle", {k: math.radians(0.9 if k in DAY else 1.2) for k in SHOTS})
_dusk_sun = Euler((math.radians(86), 0, math.radians(170)))
_to = lambda d: Vector(d).to_track_quat("-Z", "Y").to_euler()
_day_sun = {"station": _to((-0.55, -0.62, -0.55)), "tank": _to((-0.62, -0.50, -0.60)), "mockers": _to((0.62, -0.42, -0.62))}
per_shot(sun, "rotation_euler", {k: _day_sun.get(k, _to((-0.66, -0.30, -0.62))) if k in DAY else _dusk_sun for k in SHOTS})
show(fog, DUSK)
for lo_ in LAMPS:
    per_shot(lo_.data, "energy", {k: 0.0 if k in DAY else 90.0 for k in SHOTS})
for m_ in bpy.data.materials:           # the drawings' own light
    if m_.name.endswith("_drawing"):
        for n_ in m_.node_tree.nodes:
            if n_.type == "MATH" and n_.operation == "MULTIPLY":
                per_shot(n_.inputs[1], "default_value", {k: 0.24 if k in DAY else GLOW_DUSK for k in SHOTS}, m_.node_tree)
for o_ in POLE_OBJECTS:                 # they would flash past right in front of the tracking cameras
    show(o_, [k for k in SHOTS if k not in ("scoop", "tank_cut", "cheer", "never", "away")])

# ======================================================================= the engine's day
eng.animation_data_clear()
scoop_p.animation_data_clear()
for piv_, _r in WHEELS:
    piv_.animation_data_clear()
STOP_Y = 52.0                           # the tender's filler stands under the tower's spout at y 44
T_STOP = FB.stop + 0.10
GENT_Y = 30.9
RUN0 = {"scoop": 14.0, "tank_cut": 40.0, "cheer": 108.0, "never": 62.0, "away": 60.0}         # where it is on the first frame of each shot
T_PASS = FB.splash - 0.10                 # the engine's front reaches the mockers


def engine_at(k, t):
    """Position along the line at time t, as shot k has it (also before the shot starts: water thrown up earlier must be there)."""
    if k in ("station", "tank"):
        return STOP_Y - (2.15 * max(0.0, T_STOP - t) ** 2 if t < T_STOP else 0.0)
    if k == "mockers":
        return GENT_Y - 4.4 + V * (t - T_PASS)
    if k in RUN0:
        return RUN0[k] + V * (t - T0[k])
    return -900.0


def engine_y(t):
    return engine_at(shot_at(t), t)


for k in SHOTS:                         # placed between two frames, while no shutter is open
    a_, z_ = S[k]
    frs = [a_ - 0.45, *range(a_, z_, 1 if k == "station" else 400), z_ - 0.55]
    for fr in frs:
        y_ = engine_at(k, fr / FPS)
        eng.location = (0, y_, 0)
        eng.keyframe_insert("location", frame=fr)
        for piv_, r_ in WHEELS:
            piv_.rotation_euler = Euler((y_ / r_, 0, 0))
            piv_.keyframe_insert("rotation_euler", frame=fr)
for ob_ in [eng, *(p_ for p_, _ in WHEELS)]:
    interp(ob_, "LINEAR")
show(eng, ("station", "tank", *MOVING))
UP, DOWN = Euler((math.radians(-20), 0, 0)), Euler((0, 0, 0))
fd = F(FB.drop)
scoop_p.location.z = 0.70
for fr, r_ in ((0, UP), (fd - 2, UP), (fd + 3, Euler((math.radians(5), 0, 0))), (fd + 6, DOWN), (S["think"][0], UP)):
    scoop_p.rotation_euler = r_
    scoop_p.keyframe_insert("rotation_euler", frame=fr)

# the water tower at work: a hose over the tender, water falling into the filler
for nm in ("tower_arm", "tower_arm_j0", "tower_arm_j1", "tower_spout", "tower_spout_j0", "tower_spout_j1"):
    show(bpy.data.objects[nm], [k for k in SHOTS if k != "tank"])
for o_ in list(sc.objects):              # a frozen puddle right under the camera of the mockers' shot
    if o_.type == "MESH" and o_.name.startswith("Circle") and o_.location.x < 0 and abs(o_.location.y - 30) < 6:
        show(o_, [k for k in SHOTS if k != "mockers"])
M["jet"] = mat("jet", (0.55, 0.80, 0.98), 0.08, emit=(0.45, 0.72, 0.95), emit_strength=0.28, alpha=0.82, spec=0.9)
TOWER = [limb("work_arm", (-9.2, 44.0, 6.0), (-0.1, 44.0, 5.75), 0.13, M["iron"]), limb("work_hose", (-0.1, 44.0, 5.8), (0.0, 44.0, 3.55), 0.17, M["leather_dk"], r1=0.2),
         torus("hose_ring", 0.2, 0.035, (0.0, 44.0, 3.55), M["brass"]), cyl("hose_jet", 0.15, 1.15, (0.0, 44.0, 3.0), M["jet"], verts=20, r2=0.11)]
for nm in ("work_arm_j0", "work_arm_j1", "work_hose_j0", "work_hose_j1"):
    TOWER.append(bpy.data.objects[nm])
for o_ in TOWER:
    show(o_, ("tank",))
filler = cyl("filler", 0.42, 0.16, (0, TY + 1.6, 2.56), M["eng_black"], eng, verts=28)
torus("filler_rim", 0.42, 0.04, (0, TY + 1.6, 2.64), M["brass"], eng)

# ======================================================================= the cutaway tender: its near side is sliced off
full_side = [o_ for o_ in eng.children if o_.name in ("tender_frame", "tender_tank", "tender_coping", "tender_tool", "filler", "filler_rim") or o_.name.startswith("coal")]
full_side += [bpy.data.objects[f"tw{sx}_{TY:.1f}"] for sx in (-1, 1)]            # the middle wheels stand in front of the scoop
for o_ in full_side + [bpy.data.objects["scoop"], bpy.data.objects["scoop_pipe"], bpy.data.objects["scoop_pipe_j0"], bpy.data.objects["scoop_pipe_j1"]]:
    show(o_, ("station", "tank", "cheer", "never", "mockers", "away"))
M["section"] = mat("section", (0.62, 0.025, 0.012), 0.5)
M["tank_in"] = painted("tank_in", (0.34, 0.36, 0.35), 0.6, (0.20, 0.17, 0.14), 0.4, scale=7)
M["tank_water"] = mat("tank_water", (0.006, 0.13, 0.36), 0.06, emit=(0.01, 0.22, 0.55), emit_strength=0.10, spec=1.0)
M["spray_day"] = mat("spray_day", (0.70, 0.85, 1.0), 0.08, emit=(0.6, 0.8, 1.0), emit_strength=0.10, alpha=0.62, spec=1.0)
M["mist_day"] = puff("mist_day", (0.86, 0.92, 1.0), 0.10)
M["glass"] = mat("glass", (0.80, 0.92, 1.0), 0.04, alpha=0.20, spec=1.0)
M["spoon"] = painted("spoon_steel", (0.86, 0.89, 0.93), 0.16, (0.55, 0.58, 0.63), 0.2, scale=3)      # silver, like the spoon he holds in the shot before
cutaway = empty("cutaway", (0, 0, 0), eng)
NEAR = -1.12                              # the engine is turned round: its local -x side faces the camera
TOP, FLOOR, HL = 2.98, 1.70, 2.6          # raised a little, so the wheels stay under the tank
box("c_frame", (0.12, 5.4, 0.34), (0.95, TY, 1.42), M["eng_black"], cutaway)
box("c_back", (0.05, 5.2, 1.3), (1.12, TY, (TOP + FLOOR) / 2), M["tank_in"], cutaway)
box("c_floor", (2.24, 5.2, 0.06), (0, TY, FLOOR - 0.03), M["tank_in"], cutaway)
for s_ in (-1, 1):
    box(f"c_end{s_}", (2.24, 0.05, 1.3), (0, TY + s_ * HL, (TOP + FLOOR) / 2), M["tank_in"], cutaway)
    box(f"c_cut_end{s_}", (0.07, 0.10, 1.40), (NEAR, TY + s_ * HL, (TOP + FLOOR) / 2), M["section"], cutaway, bevel=0.012)
box("c_cut_floor", (0.07, 5.3, 0.10), (NEAR, TY, FLOOR - 0.03), M["section"], cutaway, bevel=0.012)
for k_ in range(-3, 4):                   # ribs and rivets inside the tank
    box(f"c_rib{k_}", (0.05, 0.07, 1.28), (1.07, TY + k_ * 0.75, (TOP + FLOOR) / 2), M["iron"], cutaway, bevel=0.01)
    for j_ in range(6):
        sphere(f"c_riv{k_}_{j_}", 0.022, (1.04, TY + k_ * 0.75, FLOOR + 0.12 + j_ * 0.21), M["iron"], cutaway, segs=8)
box("c_deck", (1.35, 5.3, 0.07), (0.46, TY, TOP + 0.03), M["eng_green"], cutaway, bevel=0.01)
box("c_cut_deck", (0.05, 5.3, 0.10), (-0.24, TY, TOP + 0.03), M["section"], cutaway, bevel=0.01)
for k_ in range(26):
    r_ = random.Random(k_)
    sphere(f"c_coal{k_}", r_.uniform(0.12, 0.24), (r_.uniform(0.1, 0.95), TY - 2.3 + r_.uniform(0, 0.75), TOP + 0.10 + r_.uniform(0, 0.14)), M["coal"], cutaway, scale=(1, 1, 0.7), segs=8)
M["coal"].node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.55      # broken lumps, not marbles
for o_ in [o for o in sc.objects if o.type == "MESH" and (o.name.startswith("coal") or o.name.startswith("c_coal"))]:
    lump_ = random.Random(o_.name)
    for v_ in o_.data.vertices:
        v_.co *= lump_.uniform(0.72, 1.12)
    for p_ in o_.data.polygons:
        p_.use_smooth = False
# the scoop: a giant spoon on a pipe that turns up through the floor of the tank
LEAN = -38                                # degrees the bowl leans towards the camera
SY = 0.2                                  # its hinge, along the tender
bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, segments=36, ring_count=20, location=(0, 0, 0))
bowl = bpy.context.object
bm = bmesh.new(); bm.from_mesh(bowl.data)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0.10), plane_no=(0, 0, 1), clear_outer=True)
for v_ in bm.verts:
    v_.co = Vector((v_.co.x * 0.25, v_.co.y * 0.50, v_.co.z * 0.17))
bm.to_mesh(bowl.data); bm.free()
bowl.name = "spoon_bowl"
add(bowl, M["spoon"], scoop_p, smooth=True)
so_ = bowl.modifiers.new("thick", "SOLIDIFY"); so_.thickness = 0.022
# one piece, seen as a spoon (25 Dec 2026: the gate saw "two loose yellow bananas"): the bowl leans to the camera so its hollow shows,
# and a handle runs from the pipe over the rim into the bowl, held by two brass bands
bowl.location, bowl.rotation_euler = (0, -0.74, -0.25), (math.radians(-9), math.radians(LEAN), 0)
HANDLE = [((0, 0.0, 0.16), 0.12), ((0, -0.13, -0.10), 0.095), ((0, -0.30, -0.215), 0.075), ((0, -0.52, -0.30), 0.06), ((0, -0.72, -0.375), 0.045)]
spoon = [bowl]
for i_, ((p_, a_), (q_, b_)) in enumerate(zip(HANDLE, HANDLE[1:])):
    spoon.append(limb(f"spoon_h{i_}", q_, p_, b_, M["spoon"], scoop_p, r1=a_))
    spoon += [bpy.data.objects[f"spoon_h{i_}_j0"], bpy.data.objects[f"spoon_h{i_}_j1"]]
for i_, (p_, d_, r_) in enumerate((((0, -0.02, 0.10), (0, 0.13, 0.26), 0.125), ((0, -0.22, -0.165), (0, 0.17, 0.115), 0.09))):
    ring_ = torus(f"spoon_band{i_}", r_, 0.022, p_, M["brass"], scoop_p)
    ring_.rotation_euler = Vector(d_).to_track_quat("Z", "Y").to_euler()
    spoon.append(ring_)
for o_ in spoon:
    show(o_, CUT)
PY, PIPE_TOP = TY + SY, 2.70
cyl("c_pipe", 0.17, PIPE_TOP - 0.80, (0, PY, (PIPE_TOP + 0.80) / 2), M["glass"], cutaway, verts=36)
for z_ in (0.82, FLOOR + 0.02, PIPE_TOP):
    torus(f"c_ring{z_:.2f}", 0.18, 0.03, (0, PY, z_), M["copper"], cutaway)
cyl("c_cap", 0.40, 0.14, (0, PY, PIPE_TOP + 0.17), M["copper"], cutaway, verts=36, r2=0.05)


def column(name, size, m, base):
    """A body of water that grows upward from its base (scale z = height in metres)."""
    if len(size) == 1:
        o = cyl(name, size[0], 1.0, (0, 0, 0.5), m, verts=28)
    else:
        o = box(name, (*size, 1.0), (0, 0, 0.5), m)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.parent, o.location = cutaway, base
    return o


rise = column("c_rise", (0.145,), M["tank_water"], (0, PY, 0.80))
level = column("c_level", (2.16, 5.12), M["tank_water"], (0.02, TY, FLOOR))
f_rise, f_top, f_cut_end = F(FB.rise), F(FB.top), S["tank_cut"][1]
for fr, v in ((0, 0.02), (fd + 4, 0.02), (fd + 10, 0.16), (f_rise, 0.22), (f_rise + 8, 0.55), (f_top - 2, PIPE_TOP - 0.80), (LAST, PIPE_TOP - 0.80)):
    rise.scale.z = v
    rise.keyframe_insert("scale", frame=fr)
for fr, v in ((0, 0.07), (f_top + 2, 0.07), (f_cut_end + 6, 0.98)):
    level.scale.z = v
    level.keyframe_insert("scale", frame=fr)
interp(level, "LINEAR")
show(cutaway, CUT)
RISE_RATE = (0.98 - 0.07) / max(1, f_cut_end + 4 - f_top)
level_z = lambda t: FLOOR + 0.07 + RISE_RATE * max(0.0, t * FPS - f_top - 2)

# ======================================================================= who stands where
hero.animation_data_clear()
hero.location = (HIT_POINT.x - sx_ * UNIT, HIT_POINT.y, HIT_POINT.z + sy_ * UNIT)
HERO_AT = hero.location.copy()
show(hero, ("think", "idea", "respect"))
for p_ in (gent, porter, driver, fireman):
    p_.animation_data_clear()
GENT_AT = {"tank": (4.35, 46.65, ground_h(4.35, 46.65)), "mockers": (-3.35, GENT_Y, ground_h(-3.35, GENT_Y)), "respect": (-1.02, -2.55, 0.16)}
per_shot(gent, "location", GENT_AT)
show(gent, tuple(GENT_AT))
porter.location = (-3.55, GENT_Y - 1.55, ground_h(-3.55, GENT_Y - 1.55))
show(porter, ("mockers",))
FM = {"tank": (-0.30, TY + 0.55, 2.52), "tank_cut": (0.35, TY - 0.95, 3.04), "cheer": (-0.35, TY - 1.7, 2.66), "never": (-0.35, TY - 1.7, 2.62), "away": (-0.35, TY - 1.7, 2.62)}
per_shot(fireman, "location", FM)
show(fireman, tuple(FM))
show(driver, ("station", "never", "away"))
light("day_fill", "AREA", (-5.5, TY - 0.5, 3.0), 260, (1.0, 0.95, 0.88), parent=eng, volume_factor=0.0).data.size = 3.0
fill = bpy.data.objects["day_fill"]
fill.rotation_euler = _to((1, 0, -0.35))
per_shot(fill.data, "energy", {k: 110.0 if k in CUT else 0.0 for k in SHOTS})
show(bpy.data.objects["engine_key"], ("away",))
show(bpy.data.objects["scoop_light"], ("away",))
bpy.data.objects["engine_key"].data.energy = 500

# ======================================================================= effects, computed from time
CLOUDS = []
part("class Cloud:", "rng = random.Random(5)")
rng = random.Random(29)
CAM = {}                                  # shot -> (where the camera is, what it looks at), both functions of time


def clear_of(pts, t, r):
    cx_, cy_, cz_ = CAM[shot_at(t)][0](t)
    return [p if p and (p[0] - cx_) ** 2 + (p[1] - cy_) ** 2 + (p[2] - cz_) ** 2 > r * r else None for p in pts]


def cloud_of(name, n, obj, fn, shots_):
    """fn(shot, time) -> one entry per particle; nothing outside its shots."""
    CLOUDS.append((Cloud(name, n, obj), lambda t: fn(shot_at(t), t) if shot_at(t) in shots_ else []))


# chimney smoke and cylinder steam: births on a steady clock over the whole film
PUFF_N, STEAM_N = 90, 60
PV = [(rng.uniform(-0.6, 0.6), rng.uniform(-1.0, 1.0), rng.uniform(2.5, 4.0)) for _ in range(997)]
SV = [(rng.choice((-1, 1)), rng.uniform(0.8, 2.2), rng.uniform(-1, 1), rng.uniform(0.2, 0.9)) for _ in range(997)]


def f_smoke(lo, hi):
    def fn(k, t):
        rate = 28.0
        out = [None] * PUFF_N
        n0 = int(t * rate)
        for n in range(n0 - PUFF_N + 1, n0 + 1):
            tb = n / rate
            tau = t - tb
            if lo <= tau < hi and not (k in ("station", "tank") and tb > T_STOP - 0.4 and n % 6):       # standing still: just a wisp
                out[n % PUFF_N] = ballistic((0, engine_at(k, tb) + 2.85, BZ + 1.95), PV[n % 997], tau, 1.4, -0.6)
        return clear_of(out, t, 3.5)
    return fn


cloud_of("smoke_young", PUFF_N, inst("smoke_y", "puff", 0.42, M["smoke"]), f_smoke(0.0, 0.5), ("station", "tank", *MOVING))
cloud_of("smoke_old", PUFF_N, inst("smoke_o", "puff", 1.0, M["smoke"]), f_smoke(0.5, 2.8), ("station", "tank", *MOVING))


def f_steam(k, t):
    rate, life = 34.0, 1.3 if k in ("station", "tank") else 0.9
    out = [None] * STEAM_N
    n0 = int(t * rate)
    for n in range(n0 - STEAM_N + 1, n0 + 1):
        tb = n / rate
        tau = t - tb
        if 0 <= tau < life:
            sx, a_, b_, c_ = SV[n % 997]
            g_ = 1.7 if k == "station" else 0.8 if k == "tank" else 1.0         # the brakes: great clouds from the cylinders
            out[n % STEAM_N] = ballistic((sx, engine_at(k, tb) + 2.6, 0.7), (sx * a_ * g_, b_, c_), tau, 2.0, -0.3)
    return clear_of(out, t, 2.6)


cloud_of("steam", STEAM_N, inst("steam_i", "puff", 0.42, M["steam"]), f_steam, ("station", "tank", "never", "mockers", "away"))

# the great plume behind the scoop when the train is seen whole
NS = 6500
SPAN = 1.7                                # seconds of water in the air
PLUME = []
for i_ in range(NS):
    s_ = rng.choice((-1, 1))
    PLUME.append((SPAN * i_ / NS, (s_ * rng.uniform(1.0, 5.2), V * rng.uniform(0.55, 1.0), 2.5 + 9.5 * rng.random() ** 1.5), rng.uniform(0.7, 1.4)))


def f_plume(src, near, stretch=1.0, born=-99.0):
    n = len(src)

    def fn(k, t):
        out = [None] * n
        for i, (ph, v, life) in enumerate(src):
            tau = (t - ph) % SPAN
            if tau < life * stretch and t - tau > born:
                p = ballistic((math.copysign(0.9, v[0]), engine_at(k, t - tau) - TY + 0.6, 0.4), v, tau, 0.35)
                out[i] = p if p[2] > 0.05 else None
        return clear_of(out, t, near)
    return fn


cloud_of("plume", NS, inst("plume_i", "splash", 0.026, M["spray_day"]), f_plume(PLUME, 2.4), ("cheer", "never", "away"))
cloud_of("plume_fine", NS, inst("plume_f", "splash", 0.012, M["spray_day"]), f_plume(PLUME, 4.4), ("mockers",))
MISTY = PLUME[::9]
cloud_of("plume_mist", len(MISTY), inst("plume_m", "puff", 0.75, M["mist_day"]), f_plume(MISTY, 5.2, 1.25), ("cheer", "never", "mockers", "away"))

# the wave that hits the mockers: thrown sideways from the line as the scoop goes by
T_WAVE = FB.splash + 0.06
NW = 1700
WAVE = [(T_WAVE + rng.uniform(0.0, 0.46), GENT_Y - 0.7 + rng.uniform(-3.2, 2.2), (-rng.uniform(2.6, 6.4), rng.uniform(-0.8, 3.2), 1.6 + 5.0 * rng.random() ** 1.2), rng.uniform(0.8, 1.35)) for _ in range(NW)]


def f_wave(src, near):
    def fn(k, t):
        out = [None] * len(src)
        for i, (tb, y_, v, life) in enumerate(src):
            tau = t - tb
            if 0 <= tau < life:
                p = ballistic((-0.95, y_, 0.55), v, tau, 0.25)
                out[i] = p if p[2] > 0.03 else None
        return clear_of(out, t, near)
    return fn


cloud_of("wave", NW, inst("wave_i", "splash", 0.015, M["spray_day"]), f_wave(WAVE, 2.7), ("mockers",))
cloud_of("wave_mist", 70, inst("wave_m", "puff", 0.40, M["mist_day"]), f_wave(WAVE[:70], 3.6), ("mockers",))

# close under the tender: two sheets of water peeling off the spoon
NC = 2600
CURL = [(0.6 * i_ / NC, (rng.choice((-1, 1)) * rng.uniform(0.7, 2.6), V * rng.uniform(0.80, 0.985), 0.5 + 2.0 * rng.random() ** 1.6), rng.uniform(0.28, 0.6)) for i_ in range(NC)]


def f_curl(k, t):
    out = [None] * NC
    for i, (ph, v, life) in enumerate(CURL):
        tau = (t - ph) % 0.6
        if tau < life and t - tau > FB.drop + 0.10:
            p = ballistic((math.copysign(0.24, v[0]), engine_at(k, t - tau) - PY + 0.34, 0.40), v, tau, 0.4)
            out[i] = p if p[2] > 0.12 else None
    return clear_of(out, t, 1.2)


cloud_of("curl", NC, inst("curl_i", "splash", 0.0085, M["spray_day"]), f_curl, CUT)
CURL_M = [(0.6 * i_ / 70, (rng.choice((-1, 1)) * rng.uniform(0.6, 1.8), V * rng.uniform(0.70, 0.95), rng.uniform(0.5, 1.7)), rng.uniform(0.3, 0.55)) for i_ in range(70)]


def f_curl_m(k, t):
    out = [None] * 70
    for i, (ph, v, life) in enumerate(CURL_M):
        tau = (t - ph) % 0.6
        if tau < life and t - tau > FB.drop + 0.10:
            out[i] = ballistic((math.copysign(0.3, v[0]), engine_at(k, t - tau) - PY + 0.15, 0.42), v, tau, 0.5)
    return clear_of(out, t, 1.8)


cloud_of("curl_mist", 70, inst("curl_m", "puff", 0.20, M["mist_day"]), f_curl_m, CUT)

# inside the tank: the water bursts from the top of the pipe, hits the cap and falls all round
NG = 2200
GUSH = []
for i_ in range(NG):
    a_ = rng.uniform(0, 2 * math.pi)
    v_ = rng.uniform(0.5, 2.5)
    GUSH.append((0.7 * i_ / NG, (math.cos(a_) * v_, math.sin(a_) * v_, rng.uniform(-0.5, 0.9))))


def f_gush(k, t):
    out = [None] * NG
    floor_ = level_z(t)
    y0 = engine_at(k, t) - PY             # it rides with the train
    for i, (ph, v) in enumerate(GUSH):
        tau = (t - ph) % 0.7
        if t - tau > FB.top - 0.02:
            x_, y_, z_ = ballistic((v[0] * 0.09, v[1] * 0.09, PIPE_TOP + 0.04), v, tau, 0.2)
            if z_ > floor_ and abs(x_) < 1.08:
                out[i] = (x_, y0 + y_, z_)
    return out


cloud_of("gush", NG, inst("gush_i", "splash", 0.011, M["spray_day"]), f_gush, ("tank_cut",))
FOAM = [(0.35 * i_ / 70, rng.uniform(0, 6.28), rng.uniform(0.25, 0.95)) for i_ in range(70)]


def f_foam(k, t):
    out = [None] * 70
    y0 = engine_at(k, t) - PY
    for i, (ph, a_, r_) in enumerate(FOAM):
        tau = (t - ph) % 0.35
        if t - tau > FB.top + 0.18:
            q_ = r_ * (0.7 + tau)
            out[i] = (max(-1.0, min(1.0, math.cos(a_) * q_)), y0 + math.sin(a_) * q_ * 1.4, level_z(t) + 0.03)
    return out


cloud_of("foam", 70, inst("foam_i", "puff", 0.13, M["dust"]), f_foam, ("tank_cut",))

# the tender runs over: a fountain from its filler, blown back over the train; and the splash at the tower's filler
NO = 3800
OVER = []
for i_ in range(NO):
    a_ = rng.uniform(0, 2 * math.pi)
    OVER.append((1.1 * i_ / NO, (math.cos(a_) * rng.uniform(0.2, 1.9), V + math.sin(a_) * rng.uniform(0.2, 1.9) - rng.uniform(0.0, 2.6), rng.uniform(3.0, 6.6)), rng.uniform(0.7, 1.1)))


def f_over(k, t):
    out = [None] * NO
    for i, (ph, v, life) in enumerate(OVER):
        tau = (t - ph) % 1.1
        if tau < life:
            p = ballistic((v[0] * 0.12, engine_at(k, t - tau) - TY - 1.6, 2.62), v, tau, 0.12)
            out[i] = p if p[2] > 1.9 else None
    return clear_of(out, t, 1.5)


cloud_of("overflow", NO, inst("over_i", "splash", 0.015, M["spray_day"]), f_over, ("cheer", "never"))
NT = 700
FILL = [(0.5 * i_ / NT, (rng.gauss(0, 0.75), rng.gauss(0, 0.75), rng.uniform(0.8, 2.6))) for i_ in range(NT)]
cloud_of("fill_splash", NT, inst("fill_i", "splash", 0.010, M["spray_day"]),
         lambda k, t: [(lambda p: p if p[2] > 2.45 else None)(ballistic((0, 44.0, 2.62), v, (t - ph) % 0.5)) for ph, v in FILL], ("tank",))
# falling snow at dusk around the ganger, as in the opening
FLAKES = [(rng.uniform(-14, 14), rng.uniform(-14, 24), rng.uniform(0, 12), rng.uniform(0, 6.28)) for _ in range(7000)]
cloud_of("snowfall", len(FLAKES), inst("flake_i", "ico", 0.012, M["flake"]),
         lambda k, t: [(x + 0.25 * math.sin(t * 1.3 + ph), y + 0.2 * math.cos(t * 1.1 + ph), (z0 - 0.75 * t) % 12) for x, y, z0, ph in FLAKES], ("think", "idea", "respect"))
part("_AT_FRAME = {}", "# lightning: two strikes")

# ======================================================================= cameras
part("def camera(name", "sc.frame_set(4)")
HC = HERO_AT + Vector((0, 0, 248 * UNIT))
kl = light("hero_key", "AREA", (HC.x - 1.5, HC.y - 2.6, HC.z + 0.9), 95.0, (1.0, 0.68, 0.42), volume_factor=0.0)
kl.data.size = 1.0
kl.visible_glossy = kl.visible_volume_scatter = False
aim(kl, HC)
show(kl, ("think", "idea", "respect"))
smooth = lambda u: max(0.0, min(1.0, u)) ** 2 * (3 - 2 * max(0.0, min(1.0, u)))


def along(k, t):
    """0 at the start of a shot, 1 at its end."""
    a_, z_ = S[k]
    return (t * FPS - a_) / max(1, z_ - 1 - a_)


def still(k, p0, p1, q0, q1):
    CAM[k] = (lambda t: lerp(p0, p1, smooth(along(k, t))), lambda t: lerp(q0, q1, smooth(along(k, t))))


def riding(k, p0, p1, q0, q1):
    """The same, but relative to the running train (y counts from the engine)."""
    CAM[k] = (lambda t: (lambda p: (p[0], p[1] + engine_at(k, t), p[2]))(lerp(p0, p1, smooth(along(k, t)))),
              lambda t: (lambda p: (p[0], p[1] + engine_at(k, t), p[2]))(lerp(q0, q1, smooth(along(k, t)))))


LENS = {}
still("station", (4.1, 62.6, 1.35), (4.0, 62.2, 1.5), (-3.7, 47.0, 3.5), (-3.6, 47.0, 3.3)); LENS["station"] = (25, 5.6, None, 9.0)
still("tank", (6.15, 50.35, 1.62), (6.0, 50.15, 1.66), (3.05, 46.25, 1.98), (3.0, 46.25, 2.0)); LENS["tank"] = (25, 5.0, None, 4.1)
still("think", (HC.x - 0.55, HC.y - 3.7, HC.z + 0.02), (HC.x - 0.35, HC.y - 3.5, HC.z + 0.02), (HC.x + 0.14, HC.y, HC.z - 0.06), (HC.x + 0.14, HC.y, HC.z - 0.06)); LENS["think"] = (36, 4.0, None, 3.6)
still("idea", (HC.x + 0.95, HC.y - 2.75, HC.z - 0.12), (HC.x + 0.85, HC.y - 2.6, HC.z - 0.1), (HC.x + 0.22, HC.y, HC.z - 0.06), (HC.x + 0.22, HC.y, HC.z - 0.04)); LENS["idea"] = (38, 4.0, None, 2.75)
riding("scoop", (3.0, -TY + 0.95, 1.20), (2.65, -TY + 0.85, 1.10), (0, -TY + 0.22, 0.74), (0, -TY + 0.30, 0.62)); LENS["scoop"] = (30, 5.6, None, 2.9)
riding("tank_cut", (5.3, -TY + 0.5, 2.55), (5.0, -TY + 0.4, 2.85), (0, -TY + 0.12, 2.15), (0, -TY + 0.15, 2.75)); LENS["tank_cut"] = (28, 8.0, None, 5.2)
riding("cheer", (4.0, -0.7, 4.45), (3.8, -1.0, 4.35), (0.05, -5.9, 3.9), (0.05, -5.8, 4.0)); LENS["cheer"] = (29, 5.6, None, 5.6)
riding("never", (6.6, 25.0, 12.5), (6.4, 17.5, 11.0), (-0.6, -9.0, 0.5), (-0.5, -7.0, 0.8)); LENS["never"] = (29, None, None, None)
still("mockers", (-8.4, GENT_Y - 0.45, 1.62), (-8.15, GENT_Y - 0.55, 1.6), (-3.4, GENT_Y - 0.72, 1.62), (-3.4, GENT_Y - 0.72, 1.58)); LENS["mockers"] = (27, 5.6, None, 4.9)
riding("away", (11.2, 4.6, 1.35), (11.2, 0.2, 1.45), (0.0, 1.4, 2.9), (0.0, -1.6, 2.9)); LENS["away"] = (23, None, None, None)
for o_ in [o for o in sc.objects if o.name.startswith("fence_")]:
    show(o_, [k for k in SHOTS if k != "away"])
still("respect", (0.20, -8.45, 1.60), (0.24, -7.95, 1.62), (0.20, -2.5, 1.55), (0.24, -2.5, 1.58)); LENS["respect"] = (29, 5.6, None, 5.7)
CAMOB, shots = {}, []
for k in SHOTS:
    ln, st_, fo_, di_ = LENS[k]
    c_ = camera("cam_" + k, ln, st_, fo_, di_)
    a_, z_ = S[k]
    for fr in range(a_ - 2, z_ + 2, 2):
        t_ = fr / FPS
        sh_ = 0.0022 if k in MOVING else 0.0
        c_.location = Vector(CAM[k][0](t_))
        aim(c_, CAM[k][1](t_))
        c_.rotation_euler.x += sh_ * math.sin(t_ * 23.0)
        c_.rotation_euler.z += sh_ * math.sin(t_ * 17.0 + 1)
        c_.keyframe_insert("location", frame=fr)
        c_.keyframe_insert("rotation_euler", frame=fr)
    interp(c_, "LINEAR")
    rot = {fc.array_index: fc for fc in all_curves(c_) if fc.data_path == "rotation_euler"}
    pose = [[math.degrees(rot[a].evaluate(f_)) for a in range(3)] for f_ in range(a_, z_)]
    turn = max(abs(q[a] - p[a]) for p, q in zip(pose, pose[1:]) for a in range(3))
    print(f"CAMERA {c_.name} frames {a_}-{z_ - 1}: fastest turn {turn:.2f} degrees a frame")
    assert turn < 12, f"{c_.name} spins"
    sc.timeline_markers.new(c_.name, frame=a_).camera = c_
    CAMOB[k] = c_
    shots.append((a_, c_))
sc.camera = CAMOB[SHOTS[0]]
if "--check-cameras" in ARGS:
    sys.exit(0)


def faces(p, among, on_engine=False):
    """A drawing is turned to each shot's camera (as it stands halfway through the shot)."""
    for k in among:
        a_, z_ = S[k]
        t_ = (a_ + z_) / 2 / FPS
        cam_ = Vector(CAM[k][0](t_))
        at_ = p.location.copy() if p.animation_data is None else Vector([fc.evaluate(a_) for fc in sorted((f for f in all_curves(p) if f.data_path == "location"), key=lambda f: f.array_index)] or p.location)
        if on_engine:
            at_ = Vector((-at_.x, engine_at(k, t_) - at_.y, at_.z))
        d_ = cam_ - at_
        p.rotation_euler = Euler((0, 0, math.atan2(-d_.x, d_.y) + (0 if on_engine else math.pi)))
        p.keyframe_insert("rotation_euler", frame=a_)
    interp(p, "CONSTANT", "rotation_euler")


faces(hero, ("think", "idea"))
hero.rotation_euler = Euler((0, 0, 0)); hero.keyframe_insert("rotation_euler", frame=S["respect"][0]); interp(hero, "CONSTANT", "rotation_euler")
faces(gent, tuple(GENT_AT))
faces(porter, ("mockers",))
faces(driver, ("station", "never", "away"), True)
faces(fireman, tuple(FM), True)

part("# ======================================================================= compositor", "# ======================================================================= render")
day_dusk(haze.outputs[0], (0.62, 0.74, 0.90, 1), (0.78, 0.36, 0.26, 1), tree)
day_dusk(amt.inputs[1], 0.42, 0.12, tree)
part("# ======================================================================= render", None)
