"""BeanSamjhaye3D preview: "the water trough" hook (14 s), built and rendered by script in Blender 5.3.

Reverse-engineered rules it follows (ReversedEngineered/video1 + Short video references):
- 3D world with real light (low sun at winter dusk, then a night storm), flat drawn faces on simple 3D bodies.
- Open on a face mid-action, then one continuous pull-back that reveals the odd thing (the trough).
- A cut every 1-3 s, fast sub-second cuts at the "stormy night" turn, the camera never still.
- Faces change on the key word; every hammer strike, laugh and splash lands on a spoken word.

    blender --background --factory-startup --python trough_preview.py -- <out dir> [--still N ...] [--fast]
Frames go to <out dir>/frames/####.png. Word times come from voice_samples/hi_vikram_v3.whisper.json.
"""
import json
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Euler, Vector

HERE = Path(__file__).resolve().parent
FACES = HERE / "faces"
FPS = 30
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = (Path(ARGS[0]) if ARGS else HERE.parent / "out" / "trough_hi").resolve()
STILLS = [int(a) for a in ARGS[ARGS.index("--still") + 1:] if a.isdigit()] if "--still" in ARGS else []
FAST = "--fast" in ARGS
MEDIUM = "--medium" in ARGS   # full particles, 16 samples, no ray tracing (~3 s/frame on an MX250)
WORDS = json.loads((HERE.parent / "voice_samples" / "hi_vikram_v3.whisper.json").read_text(encoding="utf-8"))
END = 14.1
F = lambda t: int(round(t * FPS))       # seconds -> frame
W = lambda i, k="s": WORDS[i][k]        # word i start/end

# ---------- shot list (seconds), cut on the voice ----------
T_S2 = W(7)            # लोहे
T_S3 = W(13, "e") + .2  # after रहा
T_S3B = W(17)          # पागल
T_STORM = W(19)        # पर (एक तूफ़ानी रात)
T_HEAD = W(21)         # तूफ़ानी: engine rushes in
T_S5 = W(23)           # इसी नाली ने...
STORM_F = F(T_STORM)

random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 0, F(END)
sc.render.resolution_x, sc.render.resolution_y = 720, 1280
sc.render.engine = "BLENDER_EEVEE"
sc.eevee.volumetric_end = 120.0
sc.eevee.taa_render_samples = 8 if FAST else 16 if MEDIUM else 32
sc.render.use_motion_blur = True
sc.render.motion_blur_shutter = 0.45
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
try:
    sc.eevee.use_shadows = True
    sc.eevee.use_raytracing = not (FAST or MEDIUM)
except AttributeError:
    pass


# ---------- helpers ----------
def mat(name, color, rough=0.5, metal=0.0, emit=None, emit_strength=0.0, alpha=1.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if "Specular IOR Level" in b.inputs:
        b.inputs["Specular IOR Level"].default_value = spec
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
    return m


def add(obj, m=None, parent=None, smooth=False, bevel=0.0):
    if m:
        obj.data.materials.append(m)
    if parent:
        obj.parent = parent
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
    if bevel:
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments = bevel, 3
        obj.modifiers.new("wn", "WEIGHTED_NORMAL")
    return obj


def box(name, size, loc, m=None, parent=None, bevel=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name, o.scale = name, size
    bpy.ops.object.transform_apply(scale=True)
    return add(o, m, parent, bevel=bevel)


def cyl(name, r, depth, loc, m=None, parent=None, rot=(0, 0, 0), verts=32, bevel=0.0, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
    else:
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot, vertices=verts)
    o = bpy.context.object
    o.name = name
    return add(o, m, parent, smooth=True, bevel=bevel)


def sphere(name, r, loc, m=None, parent=None, scale=(1, 1, 1), segs=48):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=segs, ring_count=segs // 2)
    o = bpy.context.object
    o.name, o.scale = name, scale
    return add(o, m, parent, smooth=True)


def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    sc.collection.objects.link(o)
    o.location, o.parent = loc, parent
    return o


def key(o, path, frame, value, interp="BEZIER"):
    setattr(o, path, value) if not isinstance(path, tuple) else None
    o.keyframe_insert(data_path=path, frame=frame)
    if o.animation_data and o.animation_data.action:
        for fc in getattr(o.animation_data.action, "fcurves", []):
            if fc.data_path == path:
                for kp in fc.keyframe_points:
                    if kp.co.x == frame:
                        kp.interpolation = interp


def keys(o, path, pairs, interp="BEZIER"):
    for fr, v in pairs:
        setattr(o, path, v)
        o.keyframe_insert(data_path=path, frame=fr)
    set_interp(o, interp)


def set_interp(o, interp):
    ad = o.animation_data
    if not ad or not ad.action:
        return
    curves = getattr(ad.action, "fcurves", None)
    if curves is None:  # Blender 5 layered actions
        curves = [fc for layer in ad.action.layers for strip in layer.strips for bag in strip.channelbags for fc in bag.fcurves]
    for fc in curves:
        for kp in fc.keyframe_points:
            kp.interpolation = interp


def hide_between(o, f0, f1):
    """Visible only in frames [f0, f1)."""
    for fr, v in ((0, True), (f0, False), (f1, True)):
        o.hide_render = v
        o.keyframe_insert("hide_render", frame=fr)
        o.hide_viewport = v
        o.keyframe_insert("hide_viewport", frame=fr)


# ---------- world: winter dusk, then night storm ----------
world = bpy.data.worlds.new("World")
sc.world = world
world.use_nodes = True
wn = world.node_tree.nodes
sky = wn.new("ShaderNodeTexSky")
sky.sky_type = "MULTIPLE_SCATTERING"   # Blender 5.x physical sky (was NISHITA)
sky.sun_elevation = math.radians(2.5)
sky.sun_rotation = math.radians(200)
sky.air_density, sky.aerosol_density = 1.6, 3.0
storm_col = wn.new("ShaderNodeRGB")
storm_col.outputs[0].default_value = (0.012, 0.018, 0.035, 1)
mix = wn.new("ShaderNodeMix")
mix.data_type = "RGBA"
world.node_tree.links.new(sky.outputs["Color"], mix.inputs[6])
world.node_tree.links.new(storm_col.outputs[0], mix.inputs[7])
bg = wn["Background"]
world.node_tree.links.new(mix.outputs[2], bg.inputs["Color"])
fac = mix.inputs[0]
for fr, v in ((0, 0.0), (STORM_F - 1, 0.0), (STORM_F, 1.0)):
    fac.default_value = v
    fac.keyframe_insert("default_value", frame=fr)
for fr, v in ((0, 0.55), (STORM_F - 1, 0.55), (STORM_F, 1.0)):
    bg.inputs["Strength"].default_value = v
    bg.inputs["Strength"].keyframe_insert("default_value", frame=fr)

# depth haze comes from the mist pass in the compositor (a world volume blocks the sky in EEVEE 5)
world.mist_settings.start, world.mist_settings.depth, world.mist_settings.falloff = 8.0, 140.0, "QUADRATIC"
sc.view_layers[0].use_pass_mist = True
sun_data = bpy.data.lights.new("sun", "SUN")
sun = bpy.data.objects.new("sun", sun_data)
sc.collection.objects.link(sun)
sun.rotation_euler = Euler((math.radians(87), 0, math.radians(-160)))
sun_data.color = (1.0, 0.62, 0.38)
sun_data.angle = math.radians(2)
for fr, v in ((0, 3.2), (STORM_F - 1, 3.2), (STORM_F, 0.0)):
    sun_data.energy = v
    sun_data.keyframe_insert("energy", frame=fr)
moon_data = bpy.data.lights.new("moon", "SUN")
moon = bpy.data.objects.new("moon", moon_data)
sc.collection.objects.link(moon)
moon.rotation_euler = Euler((math.radians(55), 0, math.radians(30)))
moon_data.color = (0.55, 0.68, 1.0)
for fr, v in ((0, 0.0), (STORM_F - 1, 0.0), (STORM_F, 0.45)):
    moon_data.energy = v
    moon_data.keyframe_insert("energy", frame=fr)
fill_data = bpy.data.lights.new("skyfill", "SUN")
fill = bpy.data.objects.new("skyfill", fill_data)
sc.collection.objects.link(fill)
fill.rotation_euler = Euler((math.radians(20), 0, math.radians(40)))
fill_data.color, fill_data.energy = (0.55, 0.65, 1.0), 0.35

# ---------- ground, rails, sleepers, the trough ----------
M = {
    "snow": mat("snow", (0.80, 0.84, 0.92), 0.85),
    "ballast": mat("ballast", (0.22, 0.20, 0.19), 0.9),
    "rail": mat("rail", (0.55, 0.55, 0.58), 0.25, 1.0),
    "sleeper": mat("sleeper", (0.20, 0.12, 0.07), 0.8),
    "iron": mat("iron", (0.10, 0.10, 0.11), 0.45, 0.8),
    "water": mat("water", (0.15, 0.32, 0.45), 0.05, 0.0, spec=1.0),
    "skin": mat("skin", (0.93, 0.80, 0.66), 0.55),
    "hair": mat("hair", (0.06, 0.05, 0.05), 0.6),
    "ink": mat("ink", (0.03, 0.03, 0.03), 0.5),
    "blue": mat("shirt_blue", (0.08, 0.22, 0.62), 0.6),
    "navy": mat("cap_navy", (0.04, 0.05, 0.12), 0.5),
    "red": mat("coat_red", (0.55, 0.05, 0.05), 0.55),
    "olive": mat("coat_olive", (0.20, 0.28, 0.10), 0.6),
    "wood": mat("handle", (0.45, 0.28, 0.14), 0.6),
    "green": mat("engine_green", (0.02, 0.36, 0.12), 0.18, 0.0, spec=0.9),
    "brass": mat("brass", (0.85, 0.60, 0.20), 0.2, 1.0),
    "black": mat("smokebox", (0.03, 0.03, 0.035), 0.35, 0.3),
    "redframe": mat("frame_red", (0.45, 0.03, 0.02), 0.3),
    "coal": mat("coal", (0.02, 0.02, 0.02), 0.35, 0.2),
    "scoop": mat("scoop", (0.95, 0.70, 0.05), 0.35, 0.3),
    "lamp": mat("lamp", (1, 0.9, 0.7), 0.2, emit=(1, 0.85, 0.55), emit_strength=40),
    "brick": mat("brick", (0.42, 0.16, 0.10), 0.85),
    "spark": mat("spark", (1, 0.6, 0.2), emit=(1, 0.55, 0.15), emit_strength=60),
    "spray": mat("spray", (0.85, 0.93, 1.0), 0.05, emit=(0.75, 0.88, 1.0), emit_strength=1.2),
    "rain": mat("rain", (0.7, 0.8, 1.0), emit=(0.7, 0.8, 1.0), emit_strength=1.5),
    "bolt": mat("bolt", (0.8, 0.9, 1.0), emit=(0.75, 0.85, 1.0), emit_strength=120),
    "hill": mat("hill", (0.12, 0.16, 0.20), 0.9),
    "tree": mat("tree", (0.06, 0.05, 0.05), 0.9),
}
# snow gets a soft noise so it reads at dusk
nt = M["snow"].node_tree
noise = nt.nodes.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value = 0.6
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = (0.62, 0.66, 0.76, 1)
ramp.color_ramp.elements[1].color = (0.92, 0.94, 0.99, 1)
nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])

bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 150, 0))
ground = bpy.context.object
ground.scale = (900, 900, 1)
add(ground, M["snow"])
box("ballast", (3.4, 700, 0.18), (0, 150, 0.05), M["ballast"], bevel=0.05)
GAUGE = 1.435
for sx in (-1, 1):
    box(f"rail{sx}", (0.07, 700, 0.15), (sx * GAUGE / 2, 150, 0.28), M["rail"], bevel=0.01)
sl = box("sleeper", (2.6, 0.24, 0.14), (0, -200, 0.17), M["sleeper"], bevel=0.02)
arr = sl.modifiers.new("arr", "ARRAY")
arr.count, arr.relative_offset_displace = 1000, (0, 2.9, 0)  # 0.7 m spacing
# the trough: an iron U channel with water, between the rails from y=-6 to y=140
TR0, TR1 = -6.0, 140.0
tl = TR1 - TR0
box("trough_floor", (0.62, tl, 0.04), (0, (TR0 + TR1) / 2, 0.22), M["iron"])
for sx in (-1, 1):
    box(f"trough_wall{sx}", (0.04, tl, 0.16), (sx * 0.31, (TR0 + TR1) / 2, 0.3), M["iron"], bevel=0.008)
box("trough_water", (0.58, tl, 0.01), (0, (TR0 + TR1) / 2, 0.34), M["water"])
# unfinished section near the hero: loose iron plates on the snow
for i in range(4):
    pl = box(f"plate{i}", (0.62, 1.2, 0.04), (random.uniform(1.6, 2.6), -8 - i * 1.5, 0.05), M["iron"],
             rot=(0, 0, random.uniform(-0.6, 0.6)))
    hide_between(pl, 0, STORM_F)
# telegraph poles, a brick water tower, distant hills and bare trees for depth
for i in range(22):
    y = -40 + i * 28
    cyl(f"pole{i}", 0.09, 7, (3.6, y, 3.5), M["sleeper"], verts=12)
    box(f"arm{i}", (1.2, 0.08, 0.08), (3.6, y, 6.6), M["sleeper"])
tower = box("tower", (3.2, 3.2, 6), (-7, 42, 3), M["brick"], bevel=0.05)
box("tank", (4.2, 4.2, 2.4), (-7, 42, 7.2), M["iron"], bevel=0.05)
for i in range(9):
    sphere(f"hill{i}", 60, (random.uniform(-300, 300), random.uniform(380, 520), -32), M["hill"],
           scale=(random.uniform(1.5, 3), 1, random.uniform(0.6, 1.0)), segs=24)
for i in range(40):
    x = random.choice((-1, 1)) * random.uniform(8, 60)
    y = random.uniform(-30, 300)
    h = random.uniform(4, 8)
    cyl(f"tree{i}", 0.12, h, (x, y, h / 2), M["tree"], verts=8, r2=0.03)
    for j in range(4):
        a = random.uniform(0, 6.28)
        cyl(f"br{i}_{j}", 0.05, h * 0.45, (x + math.cos(a) * 0.6, y + math.sin(a) * 0.6, h * random.uniform(0.5, 0.85)),
            M["tree"], verts=6, r2=0.01, rot=(math.cos(a) * 0.9, math.sin(a) * 0.9, 0))


# ---------- Bean characters: 3D pill body, stick limbs, flat drawn face ----------
def face_material(name, faces, switches):
    """Skin with the drawn faces projected on the front; `switches` = [(frame, face name)] (constant)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.93, 0.80, 0.66, 1)
    bsdf.inputs["Roughness"].default_value = 0.55
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    # face plane = object X/Z, front = -Y; map [-0.42, 0.42] -> [0, 1]
    ux = nt.nodes.new("ShaderNodeMath"); ux.operation = "MULTIPLY_ADD"
    ux.inputs[1].default_value, ux.inputs[2].default_value = 1.19, 0.5
    uz = nt.nodes.new("ShaderNodeMath"); uz.operation = "MULTIPLY_ADD"
    uz.inputs[1].default_value, uz.inputs[2].default_value = 1.19, 0.47
    nt.links.new(sep.outputs["X"], ux.inputs[0]); nt.links.new(sep.outputs["Z"], uz.inputs[0])
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(ux.outputs[0], comb.inputs["X"]); nt.links.new(uz.outputs[0], comb.inputs["Y"])
    front = nt.nodes.new("ShaderNodeMath"); front.operation = "LESS_THAN"
    front.inputs[1].default_value = -0.05
    nt.links.new(sep.outputs["Y"], front.inputs[0])
    sel = nt.nodes.new("ShaderNodeValue")
    sel.name = "face_index"
    color, alpha = bsdf.inputs["Base Color"].default_value[:], None
    col_socket, a_socket = None, None
    for i, f in enumerate(faces):
        img = nt.nodes.new("ShaderNodeTexImage")
        img.image = bpy.data.images.load(str(FACES / f"{f}.png"), check_existing=True)
        img.extension = "CLIP"
        nt.links.new(comb.outputs[0], img.inputs["Vector"])
        cmp = nt.nodes.new("ShaderNodeMath"); cmp.operation = "COMPARE"
        cmp.inputs[1].default_value, cmp.inputs[2].default_value = i, 0.1
        nt.links.new(sel.outputs[0], cmp.inputs[0])
        a = nt.nodes.new("ShaderNodeMath"); a.operation = "MULTIPLY"
        nt.links.new(img.outputs["Alpha"], a.inputs[0]); nt.links.new(cmp.outputs[0], a.inputs[1])
        a2 = nt.nodes.new("ShaderNodeMath"); a2.operation = "MULTIPLY"
        nt.links.new(a.outputs[0], a2.inputs[0]); nt.links.new(front.outputs[0], a2.inputs[1])
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"
        nt.links.new(a2.outputs[0], mx.inputs[0])
        if col_socket is None:
            mx.inputs[6].default_value = color
        else:
            nt.links.new(col_socket, mx.inputs[6])
        nt.links.new(img.outputs["Color"], mx.inputs[7])
        col_socket = mx.outputs[2]
    nt.links.new(col_socket, bsdf.inputs["Base Color"])
    for fr, f in switches:
        sel.outputs[0].default_value = faces.index(f)
        sel.outputs[0].keyframe_insert("default_value", frame=fr)
    if m.node_tree.animation_data and m.node_tree.animation_data.action:
        act = m.node_tree.animation_data.action
        curves = getattr(act, "fcurves", None) or [fc for l in act.layers for s in l.strips for b in s.channelbags for fc in b.fcurves]
        for fc in curves:
            for kp in fc.keyframe_points:
                kp.interpolation = "CONSTANT"
    return m


def bean(name, loc, rot_z, shirt, faces, switches, cap=True):
    root = empty(name, loc)
    root.rotation_euler = (0, 0, rot_z)
    body = sphere(f"{name}_body", 0.3, (0, 0, 0.95), shirt, root, scale=(1, 0.8, 1.75))
    head_pivot = empty(f"{name}_neck", (0, 0, 1.55), root)
    head = sphere(f"{name}_head", 0.42, (0, 0, 0.36), face_material(f"{name}_face", faces, switches), head_pivot,
                  scale=(1, 0.95, 1.02))
    sphere(f"{name}_hair", 0.43, (0, 0.06, 0.48), M["hair"], head_pivot, scale=(1.02, 0.98, 0.62))
    if cap:
        cyl(f"{name}_cap", 0.4, 0.16, (0, 0.03, 0.72), M["navy"], head_pivot, verts=40, bevel=0.02)
        box(f"{name}_brim", (0.5, 0.32, 0.03), (0, -0.36, 0.64), M["navy"], head_pivot, bevel=0.01, rot=(0.25, 0, 0))
    for sx in (-1, 1):  # stick legs + feet
        cyl(f"{name}_leg{sx}", 0.035, 0.62, (sx * 0.13, 0, 0.31), M["ink"], root, verts=12)
        sphere(f"{name}_foot{sx}", 0.08, (sx * 0.13, -0.05, 0.04), M["ink"], root, scale=(1, 1.6, 0.6), segs=16)
    arms = {}
    for sx in (-1, 1):  # stick arms on a shoulder pivot
        sh = empty(f"{name}_shoulder{sx}", (sx * 0.3, 0, 1.3), root)
        cyl(f"{name}_arm{sx}", 0.03, 0.55, (0, 0, -0.27), M["ink"], sh, verts=12)
        hand = sphere(f"{name}_hand{sx}", 0.06, (0, 0, -0.56), M["skin"], sh, segs=16)
        arms[sx] = (sh, hand)
    return root, head_pivot, body, arms


def face_toward(root, target):
    """Turn a character (front = local -Y) to look at a world point on the ground plane."""
    d = Vector(target) - root.location
    root.rotation_euler.z = math.atan2(-d.x, d.y) + math.pi


def face_switches(pairs):
    return [(F(t), f) for t, f in pairs]


# the hero: hammering the trough at y=-4, facing the camera (-Y)
hero, hero_head, hero_body, hero_arms = bean(
    "hero", (0.75, -4.6, 0.32), math.radians(10), M["blue"], ["determined", "proud", "shock"],
    face_switches([(0, "determined"), (T_S3, "determined"), (T_S5, "proud")]))
hero.rotation_euler.x = math.radians(16)  # bent over the work
sh, hand = hero_arms[1]
hammer = empty("hammer", (0, 0, -0.56), sh)
cyl("hammer_handle", 0.025, 0.7, (0, -0.3, 0), M["wood"], hammer, rot=(math.radians(90), 0, 0), verts=12)
box("hammer_head", (0.12, 0.12, 0.26), (0, -0.62, 0), M["iron"], hammer, bevel=0.01)
sh2, _ = hero_arms[-1]
sh2.rotation_euler = Euler((math.radians(-40), 0, math.radians(-25)))
# strikes on stressed syllables, wind-ups between
HITS = [W(1), W(3), W(4), W(7), W(11), W(12), W(13)]
pairs = [(0, math.radians(-150))]
for t in HITS:
    pairs += [(F(t) - 6, math.radians(-155)), (F(t), math.radians(-35)), (F(t) + 3, math.radians(-48))]
pairs.sort()
for fr, v in pairs:
    sh.rotation_euler = Euler((v, 0, math.radians(-10)))
    sh.keyframe_insert("rotation_euler", frame=max(0, fr))
for fr in range(0, F(T_S5), 5):  # body breathes and rocks with each swing
    hero_body.scale = (1, 0.8, 1.75 + 0.03 * math.sin(fr * 0.4))
    hero_body.keyframe_insert("scale", frame=fr)

# sparks: a burst on every strike, at the trough wall under the hammer
for i, t in enumerate(HITS):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=0.02, subdivisions=1, location=(0.55, -4.95, 0.42))
    em = bpy.context.object
    em.name = f"spark_emitter{i}"
    ps = em.modifiers.new("sparks", "PARTICLE_SYSTEM").particle_system.settings
    ps.count, ps.frame_start, ps.frame_end, ps.lifetime = 40, F(t), F(t) + 1, 9
    ps.normal_factor, ps.factor_random, ps.effector_weights.gravity = 3.0, 2.5, 0.8
    ps.render_type = "OBJECT"
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.012, segments=8, ring_count=4, location=(0, 0, -50))
    dot = bpy.context.object
    dot.name = f"spark_dot{i}"
    add(dot, M["spark"])
    ps.instance_object = dot
    ps.particle_size = 1.0
    em.show_instancer_for_render = False
    fl = bpy.data.lights.new(f"flash{i}", "POINT")
    flo = bpy.data.objects.new(f"flash{i}", fl)
    sc.collection.objects.link(flo)
    flo.location = (0.55, -5.0, 0.6)
    fl.color = (1, 0.6, 0.25)
    for fr, v in ((F(t) - 1, 0), (F(t), 220), (F(t) + 4, 0)):
        fl.energy = v
        fl.keyframe_insert("energy", frame=fr)

# the mockers, by the line at y=+6, laughing (bodies shake, heads tip back)
mockers = []
for i, (x, col, rz) in enumerate(((-2.6, M["red"], 0.0), (-3.6, M["olive"], 0.0))):
    root, head_p, body, arms = bean(f"mocker{i}", (x, 7.5 + i * 1.1, 0.0), rz, col, ["smirk", "laugh"],
                                    face_switches([(0, "smirk"), (W(15) - 0.05, "laugh")]), cap=(i == 0))
    face_toward(root, (-6.0, 2.6, 0) if i == 0 else (-5.0, 3.2, 0))
    mockers.append((root, head_p, body, arms))
    point_sh = arms[1][0]
    keys(point_sh, "rotation_euler", [(F(T_S3) - 2, Euler((math.radians(-20), 0, 0))),
                                      (F(W(15)), Euler((math.radians(-95), 0, math.radians(15))))])
    other = arms[-1][0]
    other.rotation_euler = Euler((math.radians(-30), 0, math.radians(30)))  # hand on belly
    for fr in range(F(W(15)), F(T_STORM), 2):
        k = (fr - F(W(15))) * 0.9
        head_p.rotation_euler = Euler((math.radians(-14 - 8 * abs(math.sin(k))), 0, 0))
        head_p.keyframe_insert("rotation_euler", frame=fr)
        body.location.z = 0.95 + 0.04 * abs(math.sin(k))
        body.keyframe_insert("location", frame=fr)

# ---------- the green engine "the Duck" + tender with the scoop ----------
eng = empty("engine", (0, -60, 0))
eng.rotation_euler.z = math.pi   # smokebox (local -Y) leads, travelling +Y
cyl("boiler", 0.78, 5.0, (0, 0, 2.05), M["green"], eng, rot=(math.radians(90), 0, 0), verts=48, bevel=0.02)
cyl("smokebox", 0.82, 1.1, (0, -2.9, 2.05), M["black"], eng, rot=(math.radians(90), 0, 0), verts=48, bevel=0.03)
for k, y in enumerate((-1.2, 0.0, 1.2)):
    cyl(f"band{k}", 0.8, 0.07, (0, y, 2.05), M["brass"], eng, rot=(math.radians(90), 0, 0), verts=48)
cyl("chimney", 0.24, 1.2, (0, -2.95, 3.25), M["black"], eng, verts=24, r2=0.3)
sphere("dome", 0.45, (0, -0.2, 2.85), M["brass"], eng, scale=(1, 1, 0.9))
cyl("safety", 0.12, 0.4, (0, 1.3, 2.95), M["brass"], eng, verts=16)
box("cab", (2.2, 1.9, 2.2), (0, 3.4, 2.4), M["green"], eng, bevel=0.06)
box("cab_roof", (2.5, 2.3, 0.12), (0, 3.4, 3.56), M["black"], eng, bevel=0.03)
box("cab_window_l", (0.05, 0.7, 0.7), (-1.11, 3.2, 2.9), M["black"], eng)
box("cab_window_r", (0.05, 0.7, 0.7), (1.11, 3.2, 2.9), M["black"], eng)
box("frame", (1.6, 8.2, 0.45), (0, 0.2, 0.95), M["redframe"], eng, bevel=0.03)
box("buffer_beam", (2.4, 0.3, 0.55), (0, -3.8, 0.95), M["redframe"], eng, bevel=0.03)
for sx in (-1, 1):
    cyl(f"buffer{sx}", 0.16, 0.5, (sx * 0.85, -4.15, 0.95), M["black"], eng, rot=(math.radians(90), 0, 0), verts=16)
    for k, (y, r) in enumerate(((-2.2, 0.55), (0.4, 1.05), (2.6, 0.55))):
        w = cyl(f"wheel{sx}_{k}", r, 0.16, (sx * 0.86, y, r), M["green"], eng, rot=(0, math.radians(90), 0), verts=40, bevel=0.02)
        cyl(f"tyre{sx}_{k}", r + 0.04, 0.12, (sx * 0.86, y, r), M["black"], eng, rot=(0, math.radians(90), 0), verts=40)
        cyl(f"hub{sx}_{k}", 0.16, 0.2, (sx * 0.95, y, r), M["brass"], eng, rot=(0, math.radians(90), 0), verts=16)
lampo = cyl("headlamp", 0.2, 0.25, (0.5, -3.55, 1.45), M["lamp"], eng, rot=(math.radians(90), 0, 0), verts=24)
hl = bpy.data.lights.new("headlight", "SPOT")
hl.energy, hl.spot_size, hl.color, hl.shadow_soft_size = 9000, math.radians(60), (1, 0.85, 0.6), 0.2
hlo = bpy.data.objects.new("headlight", hl)
sc.collection.objects.link(hlo)
hlo.parent, hlo.location, hlo.rotation_euler = eng, (0.5, -3.8, 1.5), Euler((math.radians(95), 0, 0))
cabl = bpy.data.lights.new("cablight", "POINT")
cabl.energy, cabl.color = 120, (1, 0.6, 0.3)
cablo = bpy.data.objects.new("cablight", cabl)
sc.collection.objects.link(cablo)
cablo.parent, cablo.location = eng, (0, 3.4, 2.8)
# tender behind the cab, the yellow scoop under it, the driver leaning out
box("tender", (2.3, 4.0, 1.9), (0, 6.6, 1.75), M["green"], eng, bevel=0.06)
box("coal", (2.0, 3.4, 0.4), (0, 6.6, 2.8), M["coal"], eng)
for sx in (-1, 1):
    for k, y in enumerate((5.4, 7.8)):
        cyl(f"twheel{sx}_{k}", 0.5, 0.14, (sx * 0.86, y, 0.5), M["green"], eng, rot=(0, math.radians(90), 0), verts=32)
scoop_p = empty("scoop_pivot", (0, 6.0, 0.8), eng)
box("scoop", (0.5, 0.9, 0.08), (0, -0.4, -0.25), M["scoop"], scoop_p, bevel=0.02, rot=(math.radians(-25), 0, 0))
keys(scoop_p, "rotation_euler", [(F(T_S5), Euler((math.radians(25), 0, 0))), (F(T_S5) + 8, Euler((0, 0, 0)))])
driver, d_head, _, d_arms = bean("driver", (1.05, 3.1, 1.65), math.radians(-70), M["blue"], ["determined", "proud"],
                                 face_switches([(0, "determined"), (W(28) - 0.1, "proud")]))
driver.parent = eng
driver.scale = (0.85, 0.85, 0.85)
# engine path: far back in the storm, rushes at the camera at तूफ़ानी, then at speed over the trough
v = 26.0  # m/s (~95 km/h)
keys(eng, "location", [(F(T_HEAD) - 2, Vector((0, -60, 0))), (F(T_S5) - 1, Vector((0, -16, 0))),
                       (F(T_S5), Vector((0, 8, 0))), (F(END), Vector((0, 8 + v * (END - T_S5), 0)))], interp="LINEAR")
hide_between(eng, F(T_HEAD) - 2, F(END) + 1)
for o in eng.children_recursive:
    hide_between(o, F(T_HEAD) - 2, F(END) + 1)

# water spray from the scoop: a dense fan of droplets thrown up and back
bpy.ops.mesh.primitive_plane_add(size=0.5, location=(0, 0, 0))
sp = bpy.context.object
sp.name = "spray_emitter"
sp.parent, sp.location, sp.rotation_euler = eng, (0, 5.6, 0.45), Euler((math.radians(-35), 0, 0))
sp.scale = (2.2, 1.2, 1)
pss = sp.modifiers.new("spray", "PARTICLE_SYSTEM").particle_system.settings
pss.count, pss.frame_start, pss.frame_end, pss.lifetime = 9000, F(T_S5) + 4, F(END), 26
pss.normal_factor, pss.factor_random = 13.0, 4.5
pss.use_rotations = False
pss.render_type = "OBJECT"
bpy.ops.mesh.primitive_ico_sphere_add(radius=0.07, subdivisions=1, location=(0, 0, -60))
drop = bpy.context.object
drop.name = "drop"
add(drop, M["spray"])
pss.instance_object, pss.particle_size, pss.size_random = drop, 1.9, 0.7
sp.show_instancer_for_render = False

# rain over the storm shots, and a lightning bolt over the line
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 30))
rain = bpy.context.object
rain.name, rain.scale = "rain_emitter", (80, 120, 1)
rain.rotation_euler = Euler((math.radians(180), 0, 0))
prs = rain.modifiers.new("rain", "PARTICLE_SYSTEM").particle_system.settings
prs.count, prs.frame_start, prs.frame_end, prs.lifetime = 9000 if not FAST else 2000, STORM_F - 40, F(END), 30
prs.normal_factor, prs.effector_weights.gravity = 18.0, 1.0
prs.render_type = "OBJECT"
bpy.ops.mesh.primitive_cylinder_add(radius=0.008, depth=0.9, vertices=6, location=(0, 0, -70))
streak = bpy.context.object
streak.name = "rain_streak"
add(streak, M["rain"])
prs.instance_object, prs.particle_size = streak, 1.0
rain.show_instancer_for_render = False
hide_between(rain, STORM_F, F(END) + 1)
rain.parent = None
pts = [Vector((0, 0, 0))]
for i in range(14):
    pts.append(pts[-1] + Vector((random.uniform(-2.5, 2.5), random.uniform(-1, 1), -2.6)))
cu = bpy.data.curves.new("bolt", "CURVE")
cu.dimensions, cu.bevel_depth = "3D", 0.12
spl = cu.splines.new("POLY")
spl.points.add(len(pts) - 1)
for p, c in zip(spl.points, pts):
    p.co = (*c, 1)
bolt = bpy.data.objects.new("bolt", cu)
sc.collection.objects.link(bolt)
bolt.location = (-14, 70, 38)
bolt.data.materials.append(M["bolt"])
STRIKES = [STORM_F + 7, F(END) - 9]
for o in (bolt,):
    o.hide_render = True
    o.keyframe_insert("hide_render", frame=0)
    for s_ in STRIKES:
        for fr, h in ((s_, False), (s_ + 3, True)):
            o.hide_render = h
            o.keyframe_insert("hide_render", frame=fr)
lf = bpy.data.lights.new("lightning", "SUN")
lfo = bpy.data.objects.new("lightning", lf)
sc.collection.objects.link(lfo)
lfo.rotation_euler = Euler((math.radians(30), 0, math.radians(-40)))
lf.color = (0.75, 0.85, 1.0)
lf.energy = 0
lf.keyframe_insert("energy", frame=0)
for s_ in STRIKES:
    for fr, e in ((s_ - 1, 0), (s_, 9), (s_ + 1, 2), (s_ + 2, 7), (s_ + 4, 0)):
        lf.energy = e
        lf.keyframe_insert("energy", frame=fr)


# ---------- cameras, one per shot, cut with timeline markers ----------
def camera(name, lens=28, f_stop=None, focus=None):
    cd = bpy.data.cameras.new(name)
    cd.lens, cd.sensor_width = lens, 36
    if f_stop:
        cd.dof.use_dof, cd.dof.aperture_fstop = True, f_stop
        if focus is not None:
            cd.dof.focus_object = focus
    co = bpy.data.objects.new(name, cd)
    sc.collection.objects.link(co)
    return co


def aim(cam, target):
    d = Vector(target) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def fly(cam, f0, f1, path, look, steps=12):
    """Ease the camera along `path(u)` looking at `look(u)`, u in [0,1] (ease in-out)."""
    for i in range(steps + 1):
        u = i / steps
        e = u * u * (3 - 2 * u)
        cam.location = Vector(path(e))
        aim(cam, look(e))
        cam.keyframe_insert("location", frame=round(f0 + (f1 - f0) * u))
        cam.keyframe_insert("rotation_euler", frame=round(f0 + (f1 - f0) * u))


lerp = lambda a, b, u: tuple(x + (y - x) * u for x, y in zip(a, b))
shots = []
# S1 hook: face close-up mid-swing, then one pull-back + crane up that reveals the trough to the horizon
c1 = camera("cam_hook", 30, 2.8, hero_head)
bpy.context.view_layer.update()
HC = hero_head.matrix_world @ Vector((0, 0, 0.36))
fly(c1, 0, F(T_S2), lambda u: lerp((HC.x - 0.15, HC.y - 1.55, HC.z + 0.05), (2.9, -13.5, 4.6), u ** 1.4),
    lambda u: lerp((HC.x, HC.y, HC.z), (0.2, 30, 0.3), u ** 1.6))
shots.append((0, c1))
# S2 ground level, gliding along the water in the trough toward the strikes
c2 = camera("cam_trough", 22, 4.0, hero)
fly(c2, F(T_S2), F(T_S3), lambda u: lerp((0.05, 22, 0.55), (0.05, 6, 0.48), u), lambda u: (0.3, -4.8, 0.7))
shots.append((F(T_S2), c2))
# S3 the mockers laughing, hero small behind them
m0 = mockers[0][0]
c3 = camera("cam_mock", 32, 3.2, m0)
fly(c3, F(T_S3), F(T_S3B), lambda u: lerp((-6.2, 2.4, 1.6), (-5.2, 3.6, 1.7), u), lambda u: (-2.9, 7.6, 1.55))
shots.append((F(T_S3), c3))
# S3b close on the laughing face: "पागल है!"
c3b = camera("cam_laugh", 55, 2.0, mockers[0][1])
fly(c3b, F(T_S3B), STORM_F, lambda u: lerp((-3.75, 6.55, 2.0), (-3.55, 6.75, 2.02), u), lambda u: (-2.6, 7.5, 1.85))
shots.append((F(T_S3B), c3b))
# S4a storm: wide on the sky, the bolt lands
c4 = camera("cam_storm", 24)
fly(c4, STORM_F, F(T_HEAD), lambda u: lerp((6, 20, 2.2), (6, 22, 2.4), u), lambda u: (-8, 70, 14))
shots.append((STORM_F, c4))
# S4b the engine's lamp rushing at a low camera through the rain
c5 = camera("cam_rush", 26)
fly(c5, F(T_HEAD), F(T_S5), lambda u: lerp((2.2, -7.5, 1.0), (2.4, -8.8, 0.9), u), lambda u: lerp((0, -45, 1.9), (0, -22, 1.7), u))
shots.append((F(T_HEAD), c5))
# S5 tracking beside the tender at speed: the scoop drops, the water erupts
c6 = camera("cam_scoop", 24, 3.5, None)
for fr in range(F(T_S5), F(END) + 1, 3):
    t = (fr - F(T_S5)) / FPS
    y = 8 + v * t            # engine origin; tender ~6.6 m behind it, scoop ~6 m behind
    c6.location = Vector((8.5 - 0.3 * t, y + 4.0 - 1.6 * t, 1.2 + 0.3 * t))   # ahead and beside, train overtakes
    aim(c6, (0, y - 4.5, 1.7))
    c6.keyframe_insert("location", frame=fr)
    c6.keyframe_insert("rotation_euler", frame=fr)
shots.append((F(T_S5), c6))
for fr, cam in shots:
    mk = sc.timeline_markers.new(cam.name, frame=fr)
    mk.camera = cam
sc.camera = c1

# ---------- compositor: bloom + a little vignette ----------
try:
    tree = bpy.data.node_groups.new("comp", "CompositorNodeTree")
    sc.compositing_node_group = tree
    rl = tree.nodes.new("CompositorNodeRLayers")
    out = tree.nodes.new("NodeGroupOutput")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    glare = tree.nodes.new("CompositorNodeGlare")
    for name, val in (("Type", "Fog Glow"), ("Threshold", 0.9), ("Strength", 0.6), ("Size", 0.6)):
        if name in glare.inputs:
            try:
                glare.inputs[name].default_value = val
            except Exception:  # noqa: BLE001
                pass
    if hasattr(glare, "glare_type"):
        glare.glare_type = "FOG_GLOW"
    haze = tree.nodes.new("CompositorNodeRGB")
    haze.outputs[0].default_value = (0.78, 0.74, 0.80, 1)
    storm_haze_v = (0.05, 0.07, 0.12, 1)
    for fr, col in ((0, (0.78, 0.74, 0.80, 1)), (STORM_F - 1, (0.78, 0.74, 0.80, 1)), (STORM_F, storm_haze_v)):
        haze.outputs[0].default_value = col
        haze.outputs[0].keyframe_insert("default_value", frame=fr)
    amt = tree.nodes.new("ShaderNodeMath")
    amt.operation = "MULTIPLY"
    amt.inputs[1].default_value = 0.55
    tree.links.new(rl.outputs["Mist"], amt.inputs[0])
    mixh = tree.nodes.new("ShaderNodeMix")
    mixh.data_type = "RGBA"
    tree.links.new(amt.outputs[0], mixh.inputs[0])
    tree.links.new(rl.outputs["Image"], mixh.inputs[6])
    tree.links.new(haze.outputs[0], mixh.inputs[7])
    tree.links.new(mixh.outputs[2], glare.inputs["Image"])
    tree.links.new(glare.outputs["Image"], out.inputs[0])
except Exception as exc:  # noqa: BLE001  (bloom is optional)
    print("compositor skipped:", exc)

# ---------- render ----------
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "frames").mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "trough_preview.blend"))
sc.render.image_settings.file_format = "PNG"
if STILLS:
    done = 0
    for fr in sorted(STILLS):
        for f_ in range(done, fr + 1):  # particles (sparks, spray, rain) only simulate frame by frame
            sc.frame_set(f_)
        done = fr
        sc.render.filepath = str(OUT / "stills" / f"still_{fr:04d}.png")
        bpy.ops.render.render(write_still=True)
    print("STILLS DONE", STILLS)
elif "--no-render" not in ARGS:
    sc.render.filepath = str(OUT / "frames" / "####")
    bpy.ops.render.render(animation=True)
    print("ANIMATION DONE")
