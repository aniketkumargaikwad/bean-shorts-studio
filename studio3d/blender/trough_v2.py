"""BeanSamjhaye3D "water trough" preview, v2: a lived-in world instead of primitives.

What changed from v1 (owner's review, 21 Dec: "where is the detailing, where is the lighting"):
- Characters: costumed per role (ganger with apron, neckerchief, flat cap and a two-hand sledge swing; a gentleman
  in frock coat, top hat and cane; a porter in a bowler; the driver and the fireman on an open footplate), elbows,
  boots, gloves, ears, hair, flat drawn faces that change on the key word.
- Environment: CC0 Poly Haven sky maps, PBR snow, gravel, rusty iron, weathered timber and brick; a displaced snow
  field, drifts and hills, distant mountains, forest, fence, telegraph poles with sagging wires, a lit signal cabin
  with a nameboard, a water tower, gas lamps, the ganger's work site (brazier, lantern, tool box, plates, buckets).
- Light: low dusk sun with long shadows, gas lamps and lit windows, a flickering brazier and lantern, hammer-strike
  flashes, a fog volume so lamps glow and the headlamp beam shows, moonlight and lightning in the storm, wet ground.
- Effects are deterministic (computed from time, not simulated), so any frame renders on its own: sparks, snow
  dust, falling snow, rain, chimney smoke, drain-cock steam and the scoop's water eruption. That also lets the
  cloud split a render across many machines.

    blender --background --factory-startup --python trough_v2.py -- <out dir> [--fast|--medium] [--still N ...]
            [--res 720|1080] [--use-cycles] [--range A B] [--no-render]
Needs studio3d/assets/fetch.py to have run (CC0 assets) and voice_samples/hi_vikram_v3.whisper.json (word times).
"""
import json
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector, noise

HERE = Path(__file__).resolve().parent
FACES = HERE / "faces"
ASSETS = HERE.parent / "assets" / "cc0"
FPS = 30
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = (Path(ARGS[0]) if ARGS and not ARGS[0].startswith("--") else HERE.parent / "out" / "trough_v2").resolve()

STILLS = [int(a) for a in ARGS[ARGS.index("--still") + 1:] if a.isdigit()] if "--still" in ARGS else []
FAST, MEDIUM, CYCLES = "--fast" in ARGS, "--medium" in ARGS, "--use-cycles" in ARGS
RES = int(ARGS[ARGS.index("--res") + 1]) if "--res" in ARGS else 720
RANGE = (int(ARGS[ARGS.index("--range") + 1]), int(ARGS[ARGS.index("--range") + 2])) if "--range" in ARGS else None
LANG = ARGS[ARGS.index("--lang") + 1] if "--lang" in ARGS else "hi"
# beats: which spoken word each cut, blow, laugh and smile lands on (indices into the Whisper word list)
BEATS = {
    "hi": dict(file="hi_bunty_v2_cut", end=18.0, s2=7, s3=13, s3b=17, storm=19, head=21, s5=23, s6=30, hits=[1, 3, 4, 7, 11, 12, 13],
               laugh=15, porter=14, proud=28),
    "en": dict(file="en_brian_v2_cut", end=15.1, s2=7, s3=11, s3b=14, storm=16, head=18, s5=20, s6=25, hits=[1, 3, 4, 7, 8, 11],
               laugh=13, porter=12, proud=22),
}[LANG]
WORDS = json.loads((HERE.parent / "voice_samples" / f"{BEATS['file']}.whisper.json").read_text(encoding="utf-8"))
END = BEATS["end"]
F = lambda t: int(round(t * FPS))
W = lambda i, k="s": WORDS[i][k]

T_S2 = W(BEATS["s2"])               # "लोहे" / "iron": the trough glide
T_S3 = W(BEATS["s3"], "e") + .2     # after the first sentence: the mockers
T_S3B = W(BEATS["s3b"])             # "पागल" / "He's": laughing close-up
T_STORM = W(BEATS["storm"])         # "पर" / "But": the storm
T_HEAD = W(BEATS["head"])           # "तूफ़ानी" / "stormy": the engine rushes in
T_S5 = W(BEATS["s5"])               # "इसी नाली ने" / "that trough": the scoop drops
T_S6 = W(BEATS["s6"])               # "सबसे" / "fastest": the ganger's face as the mail thunders past
STORM_F = F(T_STORM)
HITS = [W(i) for i in BEATS["hits"]]

random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = (RANGE if RANGE else (0, F(END)))
sc.render.resolution_x, sc.render.resolution_y = (RES, RES * 16 // 9)
sc.render.use_motion_blur = True
sc.render.motion_blur_shutter = 0.5
sc.render.use_lock_interface = True          # handlers edit meshes during render
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = 0.0
if CYCLES:
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 24 if FAST else 64
    sc.cycles.use_denoising = True
    sc.cycles.volume_step_rate = 4.0
    sc.cycles.max_bounces = 6
    sc.cycles.transparent_max_bounces = 14
else:
    sc.render.engine = "BLENDER_EEVEE"
    ee = sc.eevee
    ee.taa_render_samples = 8 if FAST else 16 if MEDIUM else 48
    ee.volumetric_end = 70.0
    ee.volumetric_tile_size = "8" if not FAST else "16"
    ee.volumetric_samples = 48 if not FAST else 24
    for attr, val in (("shadow_pool_size", "512"), ("use_shadows", True), ("use_raytracing", not (FAST or MEDIUM)), ("use_volumetric_shadows", True),
                      ("shadow_ray_count", 2), ("shadow_step_count", 8)):
        try:
            setattr(ee, attr, val)
        except (AttributeError, TypeError):
            pass

# ======================================================================= helpers
def add(obj, m=None, parent=None, smooth=False, bevel=0.0, segs=3):
    if m:
        obj.data.materials.append(m)
    if parent:
        obj.parent = parent
    if smooth and obj.type == "MESH":
        for p in obj.data.polygons:
            p.use_smooth = True
    if bevel:
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments, mod.limit_method = bevel, segs, "ANGLE"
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


def sphere(name, r, loc, m=None, parent=None, scale=(1, 1, 1), segs=32):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=segs, ring_count=max(8, segs // 2))
    o = bpy.context.object
    o.name, o.scale = name, scale
    return add(o, m, parent, smooth=True)


def torus(name, R, r, loc, m=None, parent=None, rot=(0, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=40, minor_segments=10,
                                     location=loc, rotation=rot)
    o = bpy.context.object
    o.name, o.scale = name, scale
    return add(o, m, parent, smooth=True)


def limb(name, p0, p1, r0, m, parent=None, r1=None, verts=18, caps=True):
    """A tapered tube from p0 to p1 (parent space), with rounded ends."""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(radius1=r0, radius2=r0 if r1 is None else r1, depth=d.length, vertices=verts)
    o = bpy.context.object
    o.name = name
    o.rotation_euler = d.normalized().to_track_quat("Z", "Y").to_euler()
    o.location = (p0 + p1) / 2
    add(o, m, parent, smooth=True)
    if caps:
        sphere(name + "_j0", r0, p0, m, parent, segs=16)
        sphere(name + "_j1", r0 if r1 is None else r1, p1, m, parent, segs=16)
    return o


def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    sc.collection.objects.link(o)
    o.parent = parent
    o.location = loc
    return o


def light(name, kind, loc, energy, color, radius=0.1, parent=None, **kw):
    ld = bpy.data.lights.new(name, kind)
    ld.energy, ld.color = energy, color
    if hasattr(ld, "shadow_soft_size"):
        ld.shadow_soft_size = radius
    for k, v in kw.items():
        try:
            setattr(ld, k, v)
        except AttributeError:
            pass
    if kind == "POINT" and not kw.get("shadow", False) and name not in SHADOW_LIGHTS:
        ld.use_shadow = False
    lo = bpy.data.objects.new(name, ld)
    sc.collection.objects.link(lo)
    lo.parent = parent
    lo.location = loc
    return lo


SHADOW_LIGHTS = {"brazier", "lantern", "gaslamp0", "gaslamp1", "gaslamp2", "cabin_in", "firebox_glow", "storm_lantern"}


def all_curves(idblock):
    ad = idblock.animation_data
    if not ad or not ad.action:
        return []
    act = ad.action
    c = getattr(act, "fcurves", None)
    if c is None or len(c) == 0:
        c = [fc for layer in act.layers for strip in layer.strips for bag in strip.channelbags for fc in bag.fcurves]
    return list(c)


def interp(idblock, kind, path=None):
    for fc in all_curves(idblock):
        if path is None or fc.data_path == path:
            for kp in fc.keyframe_points:
                kp.interpolation = kind


def keys(o, path, pairs, kind="BEZIER"):
    for fr, v in pairs:
        setattr(o, path, v)
        o.keyframe_insert(data_path=path, frame=fr)
    interp(o, kind, path)


def keyval(sock, pairs, owner=None, kind="CONSTANT"):
    """Key a node socket's default_value."""
    for fr, v in pairs:
        sock.default_value = v
        sock.keyframe_insert("default_value", frame=fr)
    if owner is not None:
        interp(owner, kind)


def visible_between(o, f0, f1):
    """Visible only in frames [f0, f1), for the object and everything under it."""
    for ob in [o, *o.children_recursive]:
        for fr, v in ((min(0, f0 - 1), True), (f0, False), (f1, True)):
            ob.hide_render = v
            ob.keyframe_insert("hide_render", frame=fr)
            ob.hide_viewport = v
            ob.keyframe_insert("hide_viewport", frame=fr)
        interp(ob, "CONSTANT", "hide_render")     # only these two curves: never the object's movement
        interp(ob, "CONSTANT", "hide_viewport")


def face_toward(root, target):
    d = Vector(target) - root.location
    root.rotation_euler.z = math.atan2(-d.x, d.y) + math.pi   # front = local -Y


def aim(cam, target):
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()


# ======================================================================= materials
def mat(name, color, rough=0.5, metal=0.0, emit=None, emit_strength=0.0, alpha=1.0, sss=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Specular IOR Level"].default_value = spec
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_strength
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (0.9, 0.35, 0.2)
        b.inputs["Subsurface Scale"].default_value = 0.02
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        m.surface_render_method = "DITHERED"
    return m


def puff(name, color, alpha, power=1.7, **kw):
    """Smoke, steam, mist, dust: a lumpy ball whose edge fades to nothing."""
    m = mat(name, color, 1.0, alpha=0.5, spec=0.0, **kw)
    N, L = m.node_tree.nodes, m.node_tree.links
    lw = N.new("ShaderNodeLayerWeight")
    inv = N.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1.0
    po = N.new("ShaderNodeMath"); po.operation = "POWER"; po.inputs[1].default_value = power
    mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = alpha
    L.new(lw.outputs["Facing"], inv.inputs[1]); L.new(inv.outputs[0], po.inputs[0])
    L.new(po.outputs[0], mu.inputs[0]); L.new(mu.outputs[0], N["Principled BSDF"].inputs["Alpha"])
    return m


def pbr(name, tex, scale=1.0, tint=(1, 1, 1), bump=0.3, rough=None, metal=None, vary=0.0):
    """Poly Haven texture set, box-projected in object space (no UVs needed), `scale` = tiles per metre."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord")
    mp = N.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale)
    L.new(tc.outputs["Object"], mp.inputs["Vector"])
    d = ASSETS / "tex" / tex

    def img(stem, noncolor):
        for ext in ("jpg", "png"):
            p = d / f"{stem}.{ext}"
            if p.exists():
                n = N.new("ShaderNodeTexImage")
                n.image = bpy.data.images.load(str(p), check_existing=True)
                if noncolor:
                    n.image.colorspace_settings.name = "Non-Color"
                n.projection, n.projection_blend = "BOX", 0.3
                L.new(mp.outputs["Vector"], n.inputs["Vector"])
                return n
        return None

    diff, arm, disp = img("diff", False), img("arm", True), img("disp", True)
    col = diff.outputs["Color"] if diff else None
    if col is None:
        print("MISSING texture", tex)
        b.inputs["Base Color"].default_value = (*tint, 1)
    else:
        if tint != (1, 1, 1):
            mx = N.new("ShaderNodeMix")
            mx.data_type, mx.blend_type = "RGBA", "MULTIPLY"
            mx.inputs[0].default_value = 1.0
            L.new(col, mx.inputs[6])
            mx.inputs[7].default_value = (*tint, 1)
            col = mx.outputs[2]
        if vary:   # break up tiling with a large-scale noise
            nz = N.new("ShaderNodeTexNoise")
            nz.inputs["Scale"].default_value = 0.08
            L.new(tc.outputs["Object"], nz.inputs["Vector"])
            rp = N.new("ShaderNodeValToRGB")
            rp.color_ramp.elements[0].color = (1 - vary, 1 - vary, 1 - vary, 1)
            rp.color_ramp.elements[1].color = (1.05, 1.05, 1.05, 1)
            L.new(nz.outputs["Fac"], rp.inputs["Fac"])
            mx2 = N.new("ShaderNodeMix")
            mx2.data_type, mx2.blend_type = "RGBA", "MULTIPLY"
            mx2.inputs[0].default_value = 1.0
            L.new(col, mx2.inputs[6])
            L.new(rp.outputs["Color"], mx2.inputs[7])
            col = mx2.outputs[2]
        L.new(col, b.inputs["Base Color"])
    if arm:
        sep = N.new("ShaderNodeSeparateColor")
        L.new(arm.outputs["Color"], sep.inputs[0])
        if rough is None:
            L.new(sep.outputs[1], b.inputs["Roughness"])
        if metal is None:
            L.new(sep.outputs[2], b.inputs["Metallic"])
    if rough is not None:
        b.inputs["Roughness"].default_value = rough
    if metal is not None:
        b.inputs["Metallic"].default_value = metal
    h = disp or diff
    if h is not None and bump:
        bn = N.new("ShaderNodeBump")
        bn.inputs["Strength"].default_value = bump
        bn.inputs["Distance"].default_value = 0.02
        L.new(h.outputs["Color"], bn.inputs["Height"])
        L.new(bn.outputs["Normal"], b.inputs["Normal"])
    return m


def painted(name, color, rough=0.3, grime=(0.05, 0.05, 0.04), amount=0.45, metal=0.0, scale=2.5):
    """Paint or metal with noise grime: glossy where clean, dull and dark where dirty."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord")
    nz = N.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = 10
    L.new(tc.outputs["Object"], nz.inputs["Vector"])
    rp = N.new("ShaderNodeValToRGB")
    rp.color_ramp.elements[0].position = 0.5 - amount * 0.3
    rp.color_ramp.elements[1].position = 0.75
    L.new(nz.outputs["Fac"], rp.inputs["Fac"])
    mx = N.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    L.new(rp.outputs["Color"], mx.inputs[0])
    mx.inputs[6].default_value = (*grime, 1)
    mx.inputs[7].default_value = (*color, 1)
    L.new(mx.outputs[2], b.inputs["Base Color"])
    mr = N.new("ShaderNodeMapRange")
    L.new(rp.outputs["Color"], mr.inputs["Value"])
    mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = 0.75, rough
    L.new(mr.outputs[0], b.inputs["Roughness"])
    b.inputs["Metallic"].default_value = metal
    bn = N.new("ShaderNodeBump")
    bn.inputs["Strength"].default_value = 0.12
    L.new(nz.outputs["Fac"], bn.inputs["Height"])
    L.new(bn.outputs["Normal"], b.inputs["Normal"])
    return m


def wetify(m, amount=0.85, dark=(0.5, 0.52, 0.58)):
    """From the storm on: glossier and darker (rain-soaked)."""
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N["Principled BSDF"]
    v = N.new("ShaderNodeValue")
    keyval(v.outputs[0], ((0, 0.0), (STORM_F, 1.0)))
    fac = N.new("ShaderNodeMath")
    fac.operation = "MULTIPLY"
    fac.inputs[1].default_value = amount
    L.new(v.outputs[0], fac.inputs[0])
    ri = b.inputs["Roughness"]
    mr = N.new("ShaderNodeMix")
    mr.data_type = "FLOAT"
    L.new(fac.outputs[0], mr.inputs[0])
    if ri.is_linked:
        L.new(ri.links[0].from_socket, mr.inputs[2])
    else:
        mr.inputs[2].default_value = ri.default_value
    mr.inputs[3].default_value = 0.08
    L.new(mr.outputs[0], ri)
    ci = b.inputs["Base Color"]
    mc = N.new("ShaderNodeMix")
    mc.data_type, mc.blend_type = "RGBA", "MULTIPLY"
    L.new(fac.outputs[0], mc.inputs[0])
    if ci.is_linked:
        L.new(ci.links[0].from_socket, mc.inputs[6])
    else:
        mc.inputs[6].default_value = ci.default_value[:]
    mc.inputs[7].default_value = (*dark, 1)
    L.new(mc.outputs[2], ci)
    interp(nt, "CONSTANT")
    return m


M = {
    "snow": wetify(pbr("snow", "snow_02", 0.5, tint=(0.93, 0.96, 1.04), bump=0.8, vary=0.18), 0.6, (0.42, 0.45, 0.52)),
    "gravel": wetify(pbr("gravel", "gravel_stones", 1.1, tint=(0.75, 0.72, 0.7), bump=0.9, vary=0.2), 0.45, (0.75, 0.75, 0.78)),
    "sleeper": wetify(pbr("sleeper", "weathered_brown_planks", 0.9, tint=(0.62, 0.5, 0.42), bump=0.6)),
    "rust": wetify(pbr("rust", "rusty_metal_02", 1.6, tint=(0.62, 0.55, 0.5), bump=0.5)),
    "trough": wetify(pbr("trough", "rusty_metal_02", 1.2, tint=(0.45, 0.38, 0.34), bump=0.45)),
    "railhead": wetify(painted("railhead", (0.62, 0.62, 0.64), 0.22, (0.18, 0.12, 0.08), 0.25, metal=1.0, scale=6)),
    "brick": wetify(pbr("brick", "red_brick_03", 0.6, bump=0.7)),
    "planks": wetify(pbr("planks", "weathered_brown_planks", 0.7, tint=(0.55, 0.47, 0.4), bump=0.5)),
    "roof": wetify(pbr("roof", "rough_wood", 0.8, tint=(0.3, 0.27, 0.26), bump=0.5)),
    "post": wetify(pbr("post", "rough_wood", 1.5, tint=(0.5, 0.42, 0.34), bump=0.5)),
    "plate": pbr("plate", "metal_plate", 1.5, tint=(0.5, 0.48, 0.46), bump=0.3),
    "denim": pbr("denim", "denim_fabric", 4.0, tint=(0.55, 0.62, 0.85), bump=0.25),
    "denim_dk": pbr("denim_dk", "denim_fabric", 4.0, tint=(0.25, 0.28, 0.42), bump=0.25),
    "wool_char": pbr("wool_char", "poly_wool_herringbone", 5.0, tint=(0.3, 0.3, 0.33), bump=0.2),
    "wool_brown": pbr("wool_brown", "poly_wool_herringbone", 5.0, tint=(0.62, 0.42, 0.28), bump=0.2),
    "wool_green": pbr("wool_green", "poly_wool_herringbone", 5.0, tint=(0.3, 0.42, 0.3), bump=0.2),
    "leather": pbr("leather", "brown_leather", 3.0, tint=(0.75, 0.6, 0.5), bump=0.3),
    "leather_dk": pbr("leather_dk", "brown_leather", 3.0, tint=(0.25, 0.2, 0.18), bump=0.3),
    "skin": mat("skin", (0.8, 0.57, 0.44), 0.5, sss=0.12),
    "hair": mat("hair", (0.06, 0.045, 0.035), 0.55),
    "hair_grey": mat("hair_grey", (0.55, 0.53, 0.5), 0.6),
    "shirt": mat("shirt", (0.86, 0.84, 0.78), 0.7),
    "red": mat("neckerchief", (0.62, 0.06, 0.05), 0.65),
    "black": painted("hat_black", (0.025, 0.025, 0.03), 0.35, (0.06, 0.06, 0.06), 0.2, scale=8),
    "sole": mat("sole", (0.03, 0.025, 0.02), 0.8),
    "brass": painted("brass", (0.86, 0.6, 0.24), 0.18, (0.3, 0.22, 0.1), 0.35, metal=1.0, scale=4),
    "copper": painted("copper", (0.8, 0.38, 0.22), 0.25, (0.25, 0.12, 0.08), 0.4, metal=1.0, scale=4),
    "iron": painted("iron", (0.1, 0.1, 0.11), 0.4, (0.05, 0.04, 0.035), 0.4, metal=0.8, scale=5),
    "handle": pbr("handle", "rough_wood", 5.0, tint=(0.95, 0.75, 0.55), bump=0.2),
    "eng_green": painted("eng_green", (0.03, 0.26, 0.09), 0.16, (0.03, 0.04, 0.025), 0.5, scale=1.6),
    "eng_black": painted("eng_black", (0.02, 0.02, 0.022), 0.3, (0.07, 0.065, 0.06), 0.5, metal=0.2, scale=2),
    "eng_red": painted("eng_red", (0.42, 0.03, 0.02), 0.25, (0.06, 0.03, 0.02), 0.45, scale=2),
    "steel": painted("steel", (0.55, 0.56, 0.58), 0.2, (0.15, 0.13, 0.12), 0.35, metal=1.0, scale=4),
    "coal": mat("coal", (0.015, 0.015, 0.017), 0.3, 0.1),
    "scoop": painted("scoop", (0.92, 0.66, 0.06), 0.3, (0.2, 0.15, 0.05), 0.35, scale=3),
    "glass_warm": mat("glass_warm", (1, 0.8, 0.5), 0.2, emit=(1.0, 0.6, 0.24), emit_strength=3.5),
    "car_window": mat("car_window", (1, 0.75, 0.42), 0.25, emit=(1.0, 0.56, 0.2), emit_strength=2.2),
    "lamp_glass": mat("lamp_glass", (1, 0.9, 0.7), 0.2, emit=(1.0, 0.78, 0.45), emit_strength=25),
    "fire": mat("fire", (1, 0.5, 0.1), 0.5, emit=(1.0, 0.42, 0.08), emit_strength=30),
    "spark": mat("spark", (1, 0.6, 0.2), emit=(1.0, 0.55, 0.15), emit_strength=80),
    "flake": mat("flake", (0.95, 0.97, 1.0), 0.6, emit=(0.85, 0.9, 1.0), emit_strength=0.4),
    "dust": puff("dust", (0.92, 0.94, 0.98), 0.5),
    "rain": mat("rain", (0.75, 0.82, 0.95), 0.1, emit=(0.7, 0.8, 1.0), emit_strength=0.9, alpha=0.6),
    "spray": mat("spray", (0.82, 0.9, 1.0), 0.05, emit=(0.7, 0.85, 1.0), emit_strength=0.9, alpha=0.85),
    "mist": puff("spray_mist", (0.84, 0.91, 1.0), 0.17, emit=(0.6, 0.75, 1.0), emit_strength=0.12),
    "smoke": puff("smoke", (0.3, 0.29, 0.29), 0.5),
    "steam": puff("steam", (0.9, 0.92, 0.95), 0.34),
    "bolt": mat("bolt", (0.8, 0.9, 1.0), emit=(0.75, 0.85, 1.0), emit_strength=150),
    "board": mat("board", (0.04, 0.05, 0.08), 0.5),
    "letters": mat("letters", (0.92, 0.9, 0.84), 0.5),
    "insulator": mat("insulator", (0.85, 0.85, 0.82), 0.15),
    "wire": mat("wire", (0.04, 0.04, 0.04), 0.4, 0.8),
    "ice": mat("ice", (0.5, 0.6, 0.7), 0.04, spec=1.0),
}
# water: dark, glossy, with animated ripples (stronger once the rain starts)
M["water"] = mat("water", (0.06, 0.12, 0.16), 0.03, spec=1.0)
_wn = M["water"].node_tree
_nz = _wn.nodes.new("ShaderNodeTexNoise")
_nz.noise_dimensions = "4D"
_nz.inputs["Scale"].default_value = 9.0
keyval(_nz.inputs["W"], ((0, 0.0), (F(END), 18.0)), _wn, "LINEAR")
_bn = _wn.nodes.new("ShaderNodeBump")
keyval(_bn.inputs["Strength"], ((0, 0.12), (STORM_F, 0.45)), _wn)
_wn.links.new(_nz.outputs["Fac"], _bn.inputs["Height"])
_wn.links.new(_bn.outputs["Normal"], _wn.nodes["Principled BSDF"].inputs["Normal"])


def face_material(name, faces, switches, R):
    """Skin with the drawn faces projected on the front of the head; switches = [(frame, face)] (constant)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.8, 0.57, 0.44, 1)
    b.inputs["Roughness"].default_value = 0.5
    b.inputs["Subsurface Weight"].default_value = 0.12
    b.inputs["Subsurface Scale"].default_value = 0.02
    tc = N.new("ShaderNodeTexCoord")
    sep = N.new("ShaderNodeSeparateXYZ")
    L.new(tc.outputs["Object"], sep.inputs[0])
    k = 1.0 / (2 * R)
    ux = N.new("ShaderNodeMath"); ux.operation = "MULTIPLY_ADD"
    ux.inputs[1].default_value, ux.inputs[2].default_value = k, 0.5
    uz = N.new("ShaderNodeMath"); uz.operation = "MULTIPLY_ADD"
    uz.inputs[1].default_value, uz.inputs[2].default_value = k, 0.47
    L.new(sep.outputs["X"], ux.inputs[0]); L.new(sep.outputs["Z"], uz.inputs[0])
    comb = N.new("ShaderNodeCombineXYZ")
    L.new(ux.outputs[0], comb.inputs["X"]); L.new(uz.outputs[0], comb.inputs["Y"])
    front = N.new("ShaderNodeMath"); front.operation = "LESS_THAN"
    front.inputs[1].default_value = -0.05 * R
    L.new(sep.outputs["Y"], front.inputs[0])
    sel = N.new("ShaderNodeValue")
    col = None
    for i, f in enumerate(faces):
        im = N.new("ShaderNodeTexImage")
        im.image = bpy.data.images.load(str(FACES / f"{f}.png"), check_existing=True)
        im.extension = "CLIP"
        L.new(comb.outputs[0], im.inputs["Vector"])
        cmp = N.new("ShaderNodeMath"); cmp.operation = "COMPARE"
        cmp.inputs[1].default_value, cmp.inputs[2].default_value = i, 0.1
        L.new(sel.outputs[0], cmp.inputs[0])
        a = N.new("ShaderNodeMath"); a.operation = "MULTIPLY"
        L.new(im.outputs["Alpha"], a.inputs[0]); L.new(cmp.outputs[0], a.inputs[1])
        a2 = N.new("ShaderNodeMath"); a2.operation = "MULTIPLY"
        L.new(a.outputs[0], a2.inputs[0]); L.new(front.outputs[0], a2.inputs[1])
        mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"
        L.new(a2.outputs[0], mx.inputs[0])
        if col is None:
            mx.inputs[6].default_value = (0.8, 0.57, 0.44, 1)
        else:
            L.new(col, mx.inputs[6])
        L.new(im.outputs["Color"], mx.inputs[7])
        col = mx.outputs[2]
    L.new(col, b.inputs["Base Color"])
    keyval(sel.outputs[0], [(F(t), faces.index(f)) for t, f in switches], nt, "CONSTANT")
    return m


# ======================================================================= CC0 models
_TPL = {}


def model(name, size, axis="z"):
    """Import a Poly Haven glTF once, join it, origin at bottom centre, scaled so `axis` extent = size. Template only."""
    if name in _TPL:
        return _TPL[name]
    path = ASSETS / "models" / name / f"{name}.gltf"
    if not path.exists():
        print("MISSING model", name)
        _TPL[name] = None
        return None
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH"]
    for o in meshes:
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = mw
    for o in new:
        if o.type != "MESH":
            bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    vs = [v.co for v in o.data.vertices]
    mn = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    mx = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    ext = mx - mn
    s = size / (max(ext) if axis == "max" else ext["xyz".index(axis)])
    o.data.transform(Matrix.Scale(s, 4) @ Matrix.Translation(-Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))))
    o.location = (0, 0, 0)
    o.name = "tpl_" + name
    for c in list(o.users_collection):
        c.objects.unlink(o)
    _TPL[name] = o
    return o


def place(name, size, loc, rz=0.0, scale=1.0, axis="z", parent=None):
    t = model(name, size, axis)
    if t is None:
        return None
    o = t.copy()
    sc.collection.objects.link(o)
    o.parent = parent
    o.location, o.rotation_euler, o.scale = loc, (0, 0, rz), (scale, scale, scale)
    return o


def top_point(tpl, frac=0.1):
    vs = [v.co for v in tpl.data.vertices]
    zmax = max(v.z for v in vs)
    sel = [v for v in vs if v.z > zmax * (1 - frac)]
    return Vector((sum(v.x for v in sel) / len(sel), sum(v.y for v in sel) / len(sel), zmax))


# ======================================================================= world: dusk sky, then the night storm
world = bpy.data.worlds.new("World")
sc.world = world
world.use_nodes = True
WN, WL = world.node_tree.nodes, world.node_tree.links
wtc = WN.new("ShaderNodeTexCoord")
wmap = WN.new("ShaderNodeMapping")
wmap.inputs["Rotation"].default_value = (0, 0, math.radians(90))   # sunset glow down the line (+Y)
WL.new(wtc.outputs["Generated"], wmap.inputs["Vector"])
env_d = WN.new("ShaderNodeTexEnvironment")
env_d.image = bpy.data.images.load(str(ASSETS / "hdri" / "qwantani_dusk_2_puresky.hdr"))
env_s = WN.new("ShaderNodeTexEnvironment")
env_s.image = bpy.data.images.load(str(ASSETS / "hdri" / "snow_field_puresky.hdr"))
for e in (env_d, env_s):
    WL.new(wmap.outputs["Vector"], e.inputs["Vector"])
tint = WN.new("ShaderNodeMix"); tint.data_type, tint.blend_type = "RGBA", "MULTIPLY"
tint.inputs[0].default_value = 1.0
WL.new(env_s.outputs["Color"], tint.inputs[6])
tint.inputs[7].default_value = (0.28, 0.36, 0.62, 1)
wmix = WN.new("ShaderNodeMix"); wmix.data_type = "RGBA"
SUN_DIR = Vector((0.17, 0.98, 0.07)).normalized()       # where the low sun stands: down the line
sep = WN.new("ShaderNodeSeparateXYZ"); WL.new(wtc.outputs["Generated"], sep.inputs[0])
ramp = WN.new("ShaderNodeValToRGB"); WL.new(sep.outputs["Z"], ramp.inputs[0])
el = ramp.color_ramp.elements
el[0].position, el[0].color = 0.0, (1.0, 0.27, 0.06, 1)
el[1].position, el[1].color = 0.75, (0.012, 0.03, 0.15, 1)
for pos_, col_ in ((0.10, (0.72, 0.15, 0.10, 1)), (0.24, (0.24, 0.075, 0.23, 1)), (0.45, (0.045, 0.055, 0.24, 1))):
    el.new(pos_).color = col_
dot = WN.new("ShaderNodeVectorMath"); dot.operation = "DOT_PRODUCT"
WL.new(wtc.outputs["Generated"], dot.inputs[0]); dot.inputs[1].default_value = SUN_DIR
clampd = WN.new("ShaderNodeMath"); clampd.operation = "MAXIMUM"; clampd.inputs[1].default_value = 0.0
WL.new(dot.outputs["Value"], clampd.inputs[0])
glow_sum = ramp.outputs[0]
for pw, col_ in ((14.0, (0.9, 0.36, 0.1, 1)), (900.0, (9.0, 5.0, 2.2, 1))):      # wide glow, then the disc
    po = WN.new("ShaderNodeMath"); po.operation = "POWER"; po.inputs[1].default_value = pw
    WL.new(clampd.outputs[0], po.inputs[0])
    ad_ = WN.new("ShaderNodeMix"); ad_.data_type, ad_.blend_type = "RGBA", "ADD"
    WL.new(po.outputs[0], ad_.inputs[0]); WL.new(glow_sum, ad_.inputs[6]); ad_.inputs[7].default_value = col_
    glow_sum = ad_.outputs[2]
cloud = WN.new("ShaderNodeMix"); cloud.data_type, cloud.blend_type = "RGBA", "ADD"
cloud.inputs[0].default_value = 0.14
WL.new(glow_sum, cloud.inputs[6]); WL.new(env_d.outputs["Color"], cloud.inputs[7])
WL.new(cloud.outputs[2], wmix.inputs[6]); WL.new(tint.outputs[2], wmix.inputs[7])
bg = WN["Background"]
WL.new(wmix.outputs[2], bg.inputs["Color"])
keyval(wmix.inputs[0], ((0, 0.0), (STORM_F, 1.0)))
keyval(bg.inputs["Strength"], ((0, 0.85), (STORM_F, 0.12)))
interp(world.node_tree, "CONSTANT")
world.mist_settings.start, world.mist_settings.depth, world.mist_settings.falloff = 15.0, 260.0, "QUADRATIC"
sc.view_layers[0].use_pass_mist = True

sun = light("sun", "SUN", (0, 0, 20), 5.5, (1.0, 0.5, 0.24), angle=math.radians(1.2), volume_factor=0.25)
sun.rotation_euler = Euler((math.radians(86), 0, math.radians(170)))   # low, from down the line, rims the ganger
for fr, v in ((0, 5.5), (STORM_F, 0.0)):
    sun.data.energy = v
    sun.data.keyframe_insert("energy", frame=fr)
moon = light("moon", "SUN", (0, 0, 20), 0.0, (0.55, 0.68, 1.0), angle=math.radians(3), volume_factor=0.6)
moon.rotation_euler = Euler((math.radians(60), 0, math.radians(35)))
for fr, v in ((0, 0.0), (STORM_F, 0.75)):
    moon.data.energy = v
    moon.data.keyframe_insert("energy", frame=fr)
for lo in (sun, moon):
    interp(lo.data, "CONSTANT")

# fog volume: lamps glow, the headlamp beam shows; thin at dusk, thick and cold in the storm
fog_m = bpy.data.materials.new("fog")
fog_m.use_nodes = True
FN = fog_m.node_tree.nodes
FN.remove(FN["Principled BSDF"])
pv = FN.new("ShaderNodeVolumePrincipled")
fog_m.node_tree.links.new(pv.outputs[0], FN["Material Output"].inputs["Volume"])
pv.inputs["Anisotropy"].default_value = 0.45
keyval(pv.inputs["Density"], ((0, 0.0009), (STORM_F, 0.012)))
keyval(pv.inputs["Color"], ((0, (1.0, 0.86, 0.75, 1)), (STORM_F, (0.7, 0.8, 0.95, 1))))
interp(fog_m.node_tree, "CONSTANT")
fog = box("fog_volume", (90, 260, 28), (0, 40, 13.9), fog_m)
fog.visible_shadow = False

# ======================================================================= ground: snow field, drifts, hills, mountains
def terrain(name, x0, x1, y0, y1, nx, ny, hfn, m):
    bm = bmesh.new()
    vs = [[bm.verts.new((x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, 0)) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny):
            bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
    for v in bm.verts:
        v.co.z = hfn(v.co.x, v.co.y)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    return add(o, m, smooth=True)


def ground_h(x, y):
    ax = abs(x)
    near = min(1.0, max(0.0, (ax - 2.4) / 10.0)) ** 2
    drifts = 0.55 * noise.noise(Vector((x / 7, y / 7, 0.3)))
    rolls = 3.0 * noise.noise(Vector((x / 45, y / 45, 1.7))) * min(1.0, ax / 50)
    hills = 26.0 * max(0.0, noise.noise(Vector((x / 140, y / 140, 4.1))) + 0.35) * min(1.0, max(0.0, (ax - 50) / 120))
    return near * (drifts + rolls + hills) - 0.02


terrain("ground", -260, 260, -140, 640, 150, 220, ground_h, M["snow"])


def mountain_h(x, y):
    n = sum(noise.noise(Vector((x / s, y / s, 9.3))) * a for s, a in ((420, 1.0), (160, 0.45), (60, 0.18)))
    return max(-5.0, 190 * (n + 0.25))


terrain("mountains", -1200, 1200, 760, 1200, 120, 40, mountain_h, M["snow"])

# ======================================================================= the line: ballast, sleepers, chairs, rails
GAUGE = 1.435
RX = GAUGE / 2 + 0.0325
Y0, Y1 = -160.0, 520.0
YL, YC = Y1 - Y0, (Y0 + Y1) / 2
box("ballast", (3.8, YL, 0.3), (0, YC, 0.0), M["gravel"], bevel=0.12)
SP = 0.7
sl = box("sleeper", (2.6, 0.25, 0.15), (0, Y0, 0.15), M["sleeper"], bevel=0.015)
a = sl.modifiers.new("arr", "ARRAY"); a.count, a.relative_offset_displace = int(YL / SP), (0, SP / 0.25, 0)
for sx in (-1, 1):
    ch = box(f"chair{sx}", (0.2, 0.24, 0.07), (sx * RX, Y0, 0.255), M["iron"], bevel=0.01)
    a = ch.modifiers.new("arr", "ARRAY"); a.count, a.relative_offset_displace = int(YL / SP), (0, SP / 0.24, 0)
    box(f"rail_foot{sx}", (0.11, YL, 0.022), (sx * RX, YC, 0.3), M["rust"])
    box(f"rail_web{sx}", (0.02, YL, 0.09), (sx * RX, YC, 0.355), M["rust"])
    box(f"rail_head{sx}", (0.066, YL, 0.045), (sx * RX, YC, 0.42), M["railhead"], bevel=0.006)
RAIL_TOP = 0.4425

# stones spilled on the shoulders (hair instancing: static, no simulation)
bpy.ops.mesh.primitive_ico_sphere_add(radius=0.05, subdivisions=1, location=(0, 0, -50))
stone = add(bpy.context.object, M["gravel"])
stone.name = "stone"
for sx in (-1, 1):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(sx * 2.05, 60, 0.03))
    sh = bpy.context.object
    sh.name, sh.scale = f"shoulder{sx}", (0.9, 300, 1)
    bpy.ops.object.transform_apply(scale=True)
    ps = sh.modifiers.new("stones", "PARTICLE_SYSTEM").particle_system.settings
    ps.type, ps.count, ps.use_advanced_hair = "HAIR", 9000, True
    ps.render_type, ps.instance_object = "OBJECT", stone
    ps.particle_size, ps.size_random = 1.0, 0.8
    ps.use_rotations, ps.rotation_mode, ps.phase_factor_random = True, "GLOB_X", 2.0
    sh.show_instancer_for_render = False
    sh.show_instancer_for_viewport = False

# ======================================================================= the trough (from y = -3 onward) and its rivets
TR0, TR1 = -3.0, 300.0
TL, TC = TR1 - TR0, (TR0 + TR1) / 2
box("trough_floor", (0.64, TL, 0.025), (0, TC, 0.24), M["trough"])
for sx in (-1, 1):
    box(f"trough_wall{sx}", (0.025, TL, 0.15), (sx * 0.32, TC, 0.305), M["trough"], bevel=0.004)
    box(f"trough_lip{sx}", (0.05, TL, 0.012), (sx * 0.32, TC, 0.383), M["trough"], bevel=0.003)
    rv = sphere(f"rivet{sx}", 0.012, (sx * 0.334, TR0 + 0.1, 0.35), M["iron"], segs=8)
    a = rv.modifiers.new("arr", "ARRAY"); a.count, a.relative_offset_displace = int(TL / 0.3), (0, 0.3 / 0.024, 0)
    seam = box(f"seam{sx}", (0.035, 0.04, 0.15), (sx * 0.335, TR0 + 1.2, 0.305), M["iron"])
    a = seam.modifiers.new("arr", "ARRAY"); a.count, a.relative_offset_displace = int(TL / 2.4), (0, 2.4 / 0.04, 0)
box("trough_water", (0.6, TL, 0.01), (0, TC, 0.355), M["water"])

# ======================================================================= the ganger's work site (the unfinished end)
WX, WY = 2.4, -3.6
place("barrel_stove", 1.0, (WX + 0.5, WY - 1.2, 0.12), 0.4)
fire = light("brazier", "POINT", (WX + 0.5, WY - 1.2, 1.15), 160, (1.0, 0.45, 0.12), 0.25)
place("metal_toolbox", 0.32, (WX - 0.2, WY + 1.4, 0.15), 1.2, axis="z")
place("sledgehammer_01", 0.95, (WX + 0.9, WY + 0.6, 0.15), 0.9, axis="max")
place("wooden_bucket_01", 0.34, (WX + 0.1, WY + 2.2, 0.15), 0.2)
lan = place("wooden_lantern_01", 0.42, (0.95, -2.0, 0.15), 0.3)
lantern_light = light("lantern", "POINT", (0.95, -2.0, 0.42), 45, (1.0, 0.66, 0.3), 0.06)
place("wooden_crate_01", 0.55, (WX + 1.4, WY + 0.2, 0.15), 0.25)
place("wooden_barrels_01", 1.1, (WX + 2.3, WY - 2.6, 0.0), -0.5)
for i in range(5):   # trough plates waiting to be laid, stacked on the sleepers
    box(f"spare_plate{i}", (0.64, 2.4, 0.02), (WX + 0.4, WY + 3.2, 0.16 + 0.025 * i), M["trough"],
        rot=(0, 0, random.uniform(-0.06, 0.06)))
for i in range(3):   # loose U-sections near the end, half in the snow
    box(f"loose{i}", (0.64, 1.6, 0.15), (random.uniform(-2.8, -1.8), -5.5 - i * 2.1, 0.06), M["trough"],
        rot=(0, random.uniform(-0.2, 0.2), random.uniform(-0.5, 0.5)))
flicker_lights = [fire, lantern_light]
for lo in flicker_lights:
    base = lo.data.energy
    rr = random.Random(hash(lo.name) % 1000)
    for fr in range(0, F(END) + 1, 3):
        lo.data.energy = base * rr.uniform(0.75, 1.15)
        lo.data.keyframe_insert("energy", frame=fr)

# ======================================================================= signal cabin, nameboard, water tower, lamps
CX, CY = -8.6, 13.5
box("cabin_base", (3.2, 3.6, 1.7), (CX, CY, 0.85), M["brick"], bevel=0.03)
box("cabin_top", (3.4, 3.8, 1.9), (CX, CY, 2.65), M["planks"], bevel=0.02)
for j, wy in enumerate((-1.1, 0.0, 1.1)):
    box(f"cab_win{j}", (0.05, 0.85, 1.0), (CX + 1.71, CY + wy, 2.75), M["glass_warm"])
    box(f"cab_sill{j}", (0.12, 0.95, 0.06), (CX + 1.74, CY + wy, 2.22), M["post"])
    box(f"cab_mull{j}", (0.07, 0.05, 1.0), (CX + 1.73, CY + wy, 2.75), M["post"])
    box(f"cab_bar{j}", (0.07, 0.85, 0.04), (CX + 1.73, CY + wy, 2.85), M["post"])
box("cab_win_side", (0.9, 0.05, 0.8), (CX, CY - 1.91, 2.75), M["glass_warm"])
bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=3.0, radius2=0.05, depth=1.3, location=(CX, CY, 4.25),
                                rotation=(0, 0, math.radians(45)))
roof = add(bpy.context.object, M["roof"])
roof.scale = (1.0, 1.1, 1.0)
box("cab_chimney", (0.4, 0.4, 1.3), (CX - 0.8, CY + 0.7, 4.4), M["brick"], bevel=0.02)
for k in range(6):
    box(f"cab_step{k}", (1.0, 0.3, 0.12), (CX + 0.3, CY + 2.0 + k * 0.28, 0.12 + k * 0.3), M["post"])
light("cabin_in", "POINT", (CX, CY, 2.7), 220, (1.0, 0.62, 0.3), 0.4)
board = box("nameboard", (0.08, 3.4, 0.75), (-3.6, 17.0, 1.7), M["board"], bevel=0.01)
for sy in (-1.3, 1.3):
    box(f"nb_post{sy}", (0.1, 0.1, 1.7), (-3.62, 17.0 + sy, 0.85), M["post"])
txt = bpy.data.curves.new("nb_text", "FONT")
txt.body, txt.size, txt.extrude, txt.align_x, txt.align_y = "MOCHDRE", 0.5, 0.012, "CENTER", "CENTER"
to = bpy.data.objects.new("nb_text", txt)
sc.collection.objects.link(to)
to.location, to.rotation_euler = (-3.55, 17.0, 1.7), (math.radians(90), 0, math.radians(90))
to.data.materials.append(M["letters"])
# water tower: the old way of watering engines
cyl("tower_base", 2.0, 5.0, (-11.0, 44.0, 2.5), M["brick"], verts=40)
cyl("tower_tank", 2.7, 2.6, (-11.0, 44.0, 6.3), M["rust"], verts=48)
cyl("tower_cap", 2.85, 0.2, (-11.0, 44.0, 7.7), M["iron"], verts=48)
limb("tower_arm", (-9.2, 44.0, 6.0), (-3.0, 44.0, 5.6), 0.12, M["iron"])
limb("tower_spout", (-3.0, 44.0, 5.6), (-2.2, 44.0, 4.5), 0.13, M["iron"], r1=0.16)
# gas lamps down the left of the line, lit
lamp_tpl = model("street_lamp_02", 3.9)
LAMPS = []
if lamp_tpl is not None:
    head = top_point(lamp_tpl, 0.18)
    for i, ly in enumerate((-12.0, 3.0, 21.0, 39.0, 57.0, 75.0, 93.0)):
        lo = place("street_lamp_02", 3.9, (-3.1, ly, 0.0), math.radians(-90))
        hx, hy = head.y, -head.x   # rotated -90 about Z
        LAMPS.append(light(f"gaslamp{i}", "POINT", (-3.1 + hx, ly + hy, head.z - 0.45), 90, (1.0, 0.68, 0.36), 0.1))
        sphere(f"gasglow{i}", 0.09, (-3.1 + hx, ly + hy, head.z - 0.45), M["lamp_glass"], segs=12)

# telegraph poles and sagging wires on the right
poles = []
for i in range(16):
    py = -60 + i * 32
    cyl(f"pole{i}", 0.11, 7.6, (4.6, py, 3.8), M["post"], verts=12, r2=0.08)
    box(f"parm{i}", (1.6, 0.1, 0.1), (4.6, py, 7.1), M["post"])
    box(f"parm2_{i}", (1.6, 0.1, 0.1), (4.6, py, 6.5), M["post"])
    for zz in (7.18, 6.58):
        for xx in (-0.65, -0.22, 0.22, 0.65):
            cyl(f"ins{i}_{zz}_{xx}", 0.035, 0.12, (4.6 + xx, py, zz + 0.07), M["insulator"], verts=10)
    poles.append(py)
wc = bpy.data.curves.new("wires", "CURVE")
wc.dimensions, wc.bevel_depth, wc.bevel_resolution = "3D", 0.007, 1
for zz in (7.32, 6.72):
    for xx in (-0.65, -0.22, 0.22, 0.65):
        for a_, b_ in zip(poles, poles[1:]):
            spl = wc.splines.new("POLY")
            n = 10
            spl.points.add(n)
            for k in range(n + 1):
                u = k / n
                spl.points[k].co = (4.6 + xx, a_ + (b_ - a_) * u, zz - 0.9 * 4 * u * (1 - u), 1)
wo = bpy.data.objects.new("wires", wc)
sc.collection.objects.link(wo)
wo.data.materials.append(M["wire"])
# post-and-rail fence further out on the right
fp = box("fence_post", (0.12, 0.12, 1.3), (7.4, -40, 0.65), M["post"])
a = fp.modifiers.new("arr", "ARRAY"); a.count, a.relative_offset_displace = 70, (0, 2.6 / 0.12, 0)
for zz in (0.55, 1.05):
    box(f"fence_rail{zz}", (0.05, 180, 0.12), (7.36, 50, zz), M["post"])

# forest bands: snow-laden firs (tiers of needles, each with a snow cap), dead trees, stumps, rocks
M["needles"] = painted("needles", (0.035, 0.11, 0.06), 0.75, (0.01, 0.03, 0.02), 0.6, scale=1.5)


def fir_template():
    parts = [cyl("fir_trunk", 0.2, 2.4, (0, 0, 1.2), M["post"], verts=10)]
    tiers = 6
    for i in range(tiers):
        z = 1.3 + i * 1.45
        r = 2.4 * (1 - i / tiers * 0.8)
        parts.append(cyl(f"fir_t{i}", r, 2.4, (0, 0, z + 1.2), M["needles"], verts=16, r2=0.08))
        parts.append(cyl(f"fir_s{i}", r * 0.78, 1.0, (0, 0, z + 1.95), M["snow"], verts=16, r2=0.1))
    bpy.ops.object.select_all(action="DESELECT")
    for p_ in parts:
        p_.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    jr = random.Random(3)
    for v in o.data.vertices:   # break the perfect cones
        if v.co.z > 2.0:
            n = noise.noise(v.co * 0.9)
            v.co.x *= 1 + 0.18 * n + jr.uniform(-0.05, 0.05)
            v.co.y *= 1 + 0.18 * n + jr.uniform(-0.05, 0.05)
            v.co.z += 0.15 * n
    o.name = "tpl_fir"
    for c in list(o.users_collection):
        c.objects.unlink(o)
    return o


_TPL["fir"] = fir_template()
for i in range(130):
    side = random.choice((-1, 1))
    x = side * random.uniform(13, 70 if i < 95 else 150)
    y = random.uniform(-80, 420)
    if side < 0 and abs(y - 44) < 10 and abs(x) < 20:
        continue
    t_ = _TPL["fir"].copy()
    sc.collection.objects.link(t_)
    s_ = random.uniform(0.7, 1.4)
    t_.location, t_.rotation_euler, t_.scale = (x, y, ground_h(x, y) - 0.3), (0, 0, random.uniform(0, 6.28)), (s_, s_, s_ * random.uniform(0.9, 1.2))
for (x, y) in ((-6.5, -9.0), (9.5, 4.0), (-12.0, 24.0), (10.0, 34.0), (-9.0, 60.0)):
    place("dead_tree_trunk", 4.0, (x, y, ground_h(x, y) - 0.05), random.uniform(0, 6.28), random.uniform(0.8, 1.2), axis="max")
for (x, y) in ((5.5, -6.0), (-5.0, 2.0), (6.0, 14.0), (-4.6, 26.0)):
    place("tree_stump_01", 0.55, (x, y, ground_h(x, y) - 0.05), random.uniform(0, 6.28))
for (x, y) in ((3.4, 6.0), (-3.6, -4.0), (3.8, 20.0), (-4.2, 36.0), (6.2, -14.0)):
    place("rock_moss_set_02", 0.9, (x, y, ground_h(x, y) - 0.1), random.uniform(0, 6.28), axis="z")

# frozen puddles on the snow, they turn to rain puddles in the storm
for i in range(14):
    x = random.choice((-1, 1)) * random.uniform(2.3, 6.0)
    y = random.uniform(-14, 40)
    bpy.ops.mesh.primitive_circle_add(vertices=24, radius=random.uniform(0.35, 1.1), fill_type="NGON",
                                      location=(x, y, ground_h(x, y) + 0.015))
    pd = add(bpy.context.object, M["water"])
    pd.scale = (1.0, random.uniform(0.5, 1.0), 1)


# ======================================================================= characters
def body_r(z, b):
    """Radii (x, y) of the clothed body at height z above the hips: skirt below the belt, blending into the chest."""
    k = math.sqrt(max(0.0, 1 - ((z - 0.3) / 0.33) ** 2)) * 1.015 * b
    tx, ty = 0.285 * k, 0.222 * k
    lo = (0.292 + 0.09 * max(0.0, 0.14 - z)) * b
    if z <= 0.14:
        return lo, lo * 0.93
    u = min(1.0, (z - 0.14) / 0.2)
    u = u * u * (3 - 2 * u)
    return lo + (tx - lo) * u, lo * 0.93 + (ty - lo * 0.93) * u


def wrap(name, m, parent, z0, z1, ang, off, b, thick=0.012, n=28, rows=16):
    """A piece of cloth lying on the body from z0 to z1; ang(u) = (from, to) in degrees around the front, u = 0..1 upward."""
    me = bpy.data.meshes.new(name)
    vs, fs = [], []
    for j in range(rows + 1):
        u = j / rows
        z = z0 + (z1 - z0) * u
        rx, ry = body_r(z, b)
        a0, a1 = ang(u)
        for i in range(n + 1):
            a_ = math.radians(a0 + (a1 - a0) * i / n)
            vs.append(((rx + off) * math.sin(a_), -(ry + off) * math.cos(a_), z))
    for j in range(rows):
        for i in range(n):
            q = j * (n + 1) + i
            fs.append((q, q + 1, q + n + 2, q + n + 1))
    me.from_pydata(vs, [], fs)
    ob = bpy.data.objects.new(name, me)
    sc.collection.objects.link(ob)
    add(ob, m, parent, smooth=True)
    so = ob.modifiers.new("cloth", "SOLIDIFY")
    so.thickness, so.offset = thick, 1.0
    return ob


def person(name, loc, rz, o, faces, switches, R=0.33):
    """A costumed bean: legs, boots, coat, belt, buttons, collar, sleeves with elbows, gloves, head with a drawn face."""
    root = empty(name, loc)
    root.rotation_euler.z = rz
    hips = empty(name + "_hips", (0, 0, 0.9), root)
    for sx in (-1, 1):
        limb(f"{name}_leg{sx}", (sx * 0.12, 0, 0.92), (sx * 0.13, -0.01, 0.16), 0.105, o["trousers"], root, r1=0.085)
        sphere(f"{name}_boot{sx}", 0.1, (sx * 0.13, -0.07, 0.08), o.get("boots", M["leather_dk"]), root, scale=(0.95, 1.6, 0.8))
        box(f"{name}_sole{sx}", (0.18, 0.33, 0.03), (sx * 0.13, -0.07, 0.016), M["sole"], root, bevel=0.01)
    belly = o.get("belly", 1.0)
    sphere(f"{name}_torso", 0.3, (0, 0, 0.3), o["coat"], hips, scale=(0.95 * belly, 0.74 * belly, 1.1))
    full = lambda u: (-180.0, 180.0)
    wrap(f"{name}_skirt", o["coat"], hips, -0.47 if o.get("long") else -0.08, 0.36, full, 0.0, belly, n=48)
    wrap(f"{name}_belt", M["leather_dk"], hips, 0.075, 0.135, full, 0.012, belly, n=48, rows=2)
    front = lambda z, off: -(body_r(z, belly)[1] + off)
    if not o.get("apron"):
        box(f"{name}_buckle", (0.075, 0.02, 0.065), (0, front(0.105, 0.03), 0.105), M["brass"], hips, bevel=0.005)
    if o.get("waistcoat"):      # the coat hangs open over a waistcoat, with lapels, buttons and a watch chain
        wrap(f"{name}_vest", o["waistcoat"], hips, 0.14, 0.56, lambda u: (-16 - 22 * u, 16 + 22 * u), 0.008, belly)
        for sx in (-1, 1):
            wrap(f"{name}_lapel{sx}", M["black"], hips, 0.17, 0.56,
                 lambda u, sx=sx: tuple(sorted((sx * (16 + 22 * u), sx * (20 + 44 * u)))), 0.016, belly, n=8)
        for k, bz in enumerate((0.2, 0.28, 0.36, 0.44)):
            sphere(f"{name}_btn{k}", 0.014, (0, front(bz, 0.024), bz), M["brass"], hips, segs=10)
        limb(f"{name}_chain", (-0.075, front(0.3, 0.024), 0.31), (0.0, front(0.27, 0.03), 0.265), 0.006, M["brass"], hips, caps=False)
        limb(f"{name}_chain2", (0.0, front(0.27, 0.03), 0.265), (0.075, front(0.3, 0.024), 0.31), 0.006, M["brass"], hips, caps=False)
    elif o.get("apron"):        # a leather work apron wrapped round the front, bib on top, tied over the belt
        wrap(f"{name}_apron", M["leather"], hips, -0.36, 0.17, lambda u: (-62, 62), 0.026, belly)
        wrap(f"{name}_bib", M["leather"], hips, 0.16, 0.5, lambda u: (-50 + 12 * u, 50 - 12 * u), 0.02, belly)
        wrap(f"{name}_tie", M["leather_dk"], hips, 0.13, 0.155, lambda u: (-62, 62), 0.036, belly, thick=0.008, rows=2)
        wrap(f"{name}_tieback", M["leather_dk"], hips, 0.13, 0.155, lambda u: (62, 298), 0.004, belly, n=40, rows=2)
        wrap(f"{name}_pocket", M["leather_dk"], hips, -0.2, 0.0, lambda u: (-34, 34), 0.04, belly, thick=0.008)
        for sx in (-1, 1):
            wrap(f"{name}_strap{sx}", M["leather_dk"], hips, 0.42, 0.6, lambda u, sx=sx: tuple(sorted((sx * 32, sx * 42))), 0.03, belly, n=4)
            sphere(f"{name}_rivet{sx}", 0.016, (sx * 0.12, front(0.46, 0.022), 0.45), M["brass"], hips, segs=10)
    else:
        for k, bz in enumerate((0.22, 0.32, 0.42, 0.51)):
            sphere(f"{name}_btn{k}", 0.018, (0.0, front(bz, 0.012), bz), M["brass"], hips, segs=10)
    torus(f"{name}_collar", 0.13, 0.045, (0, 0, 0.62), o.get("collar", o["coat"]), hips)
    if o.get("scarf"):
        torus(f"{name}_scarf", 0.14, 0.055, (0, 0, 0.6), o["scarf"], hips)
        box(f"{name}_scarf_tail", (0.09, 0.03, 0.28), (0.07, -0.2, 0.42), o["scarf"], hips, bevel=0.02, rot=(0.15, 0, 0.2))
    neck = empty(name + "_neck", (0, 0, 0.66), hips)
    cyl(f"{name}_neckc", 0.08, 0.12, (0, 0, 0.02), M["skin"], neck, verts=16)
    sphere(f"{name}_head", R, (0, 0, R * 0.95), face_material(f"{name}_face", faces, switches, R), neck,
           scale=(1, 0.95, 1.02), segs=48)
    for sx in (-1, 1):
        sphere(f"{name}_ear{sx}", R * 0.17, (sx * R * 0.98, 0.02, R * 0.9), M["skin"], neck, scale=(0.5, 1, 1.2), segs=12)
        if o.get("sideburns"):
            sphere(f"{name}_sb{sx}", R * 0.22, (sx * R * 0.9, -0.05, R * 0.6), o["sideburns"], neck, scale=(0.5, 0.9, 1.4), segs=12)
    sphere(f"{name}_hair", R * 1.03, (0, R * 0.12, R * 1.08), o.get("hair", M["hair"]), neck, scale=(1, 0.95, 0.86))
    hat, HZ = o.get("hat"), R * 1.72
    if hat == "flat":
        cyl(f"{name}_cap", R * 1.04, 0.12, (0, 0.02, HZ), o.get("hatm", M["wool_char"]), neck, verts=40, bevel=0.03)
        box(f"{name}_peak", (R * 1.2, R * 0.75, 0.025), (0, -R * 0.95, HZ - 0.05), o.get("hatm", M["wool_char"]), neck,
            bevel=0.01, rot=(0.18, 0, 0))
    elif hat == "top":
        cyl(f"{name}_crown", R * 0.8, 0.46, (0, 0.02, HZ + 0.2), M["black"], neck, verts=40, r2=R * 0.86)
        cyl(f"{name}_brim", R * 1.3, 0.025, (0, 0.02, HZ - 0.03), M["black"], neck, verts=40, bevel=0.008)
        cyl(f"{name}_band", R * 0.82, 0.07, (0, 0.02, HZ + 0.02), M["wool_char"], neck, verts=40)
    elif hat == "bowler":
        sphere(f"{name}_bowl", R * 0.88, (0, 0.02, HZ - 0.02), M["black"], neck, scale=(1, 1, 0.8))
        cyl(f"{name}_brim", R * 1.25, 0.025, (0, 0.02, HZ - 0.06), M["black"], neck, verts=40, bevel=0.01)
    elif hat == "driver":
        cyl(f"{name}_cap", R * 1.0, 0.16, (0, 0.02, HZ), M["denim_dk"], neck, verts=40, bevel=0.03)
        box(f"{name}_peak", (R * 1.1, R * 0.7, 0.025), (0, -R * 0.95, HZ - 0.06), M["black"], neck, bevel=0.01, rot=(0.25, 0, 0))
        for sx in (-1, 1):
            torus(f"{name}_goggle{sx}", 0.06, 0.016, (sx * 0.08, -R * 0.9, HZ + 0.07), M["brass"], neck, rot=(math.radians(80), 0, 0))
    arms = {}
    for sx in (-1, 1):
        sh = empty(f"{name}_sh{sx}", (sx * 0.31, 0, 0.52), hips)
        limb(f"{name}_upper{sx}", (0, 0, 0), (0, 0, -0.3), 0.078, o["coat"], sh, r1=0.068)
        el = empty(f"{name}_el{sx}", (0, 0, -0.3), sh)
        fore = o.get("forearm", o["coat"])
        limb(f"{name}_fore{sx}", (0, 0, 0), (0, 0, -0.26), 0.066, fore, el, r1=0.058)
        if o.get("forearm"):
            torus(f"{name}_roll{sx}", 0.07, 0.025, (0, 0, -0.02), o["coat"], el)
        else:
            torus(f"{name}_cuff{sx}", 0.064, 0.018, (0, 0, -0.25), o.get("collar", M["shirt"]), el)
        hand = empty(f"{name}_hand{sx}", (0, 0, -0.32), el)
        sphere(f"{name}_palm{sx}", 0.068, (0, 0, 0), o.get("gloves", M["skin"]), hand, scale=(0.75, 1.0, 1.15), segs=16)
        sphere(f"{name}_thumb{sx}", 0.028, (-sx * 0.04, -0.04, 0.02), o.get("gloves", M["skin"]), hand, segs=10)
        arms[sx] = (sh, el, hand)
    return {"root": root, "hips": hips, "neck": neck, "arms": arms}


def pose_arm(p, sx, fr, sh=(0, 0, 0), el=(0, 0, 0)):
    s, e, _ = p["arms"][sx]
    s.rotation_euler = Euler([math.radians(v) for v in sh])
    s.keyframe_insert("rotation_euler", frame=fr)
    e.rotation_euler = Euler([math.radians(v) for v in el])
    e.keyframe_insert("rotation_euler", frame=fr)


GANGER = {"coat": M["denim"], "trousers": M["denim_dk"], "forearm": M["skin"], "apron": True, "scarf": M["red"],
          "hat": "flat", "hatm": M["wool_brown"], "gloves": M["leather"], "collar": M["shirt"]}
GENT = {"coat": M["wool_char"], "trousers": M["wool_char"], "long": True, "waistcoat": M["wool_brown"], "hat": "top",
        "collar": M["shirt"], "gloves": M["leather_dk"], "sideburns": M["hair_grey"], "hair": M["hair_grey"], "boots": M["black"]}
PORTER = {"coat": M["wool_brown"], "trousers": M["denim_dk"], "hat": "bowler", "scarf": M["wool_green"], "belly": 1.18,
          "collar": M["shirt"]}
DRIVER = {"coat": M["denim_dk"], "trousers": M["denim_dk"], "hat": "driver", "scarf": M["red"], "gloves": M["leather"],
          "collar": M["shirt"]}
FIREMAN = {"coat": M["denim"], "trousers": M["denim_dk"], "forearm": M["skin"], "hat": "flat", "hatm": M["wool_char"],
           "collar": M["shirt"]}

# --- the ganger: two-hand sledge swing on a chest pivot; strikes land on the stressed syllables
hero = person("hero", (1.4, -2.3, 0.15), math.radians(-90), GANGER, ["determined", "proud", "shock"],
              [(0, "determined"), (T_S5, "proud")])
swing = empty("hero_swing", (0, 0, 0.52), hero["hips"])
for sx in (-1, 1):   # the generic arms are replaced by arms that hold the handle
    for ob in [hero["arms"][sx][0], *hero["arms"][sx][0].children_recursive]:
        ob.hide_render = ob.hide_viewport = True
GRIP = [Vector((0.0, -0.06, -0.58)), Vector((0.0, -0.06, -0.74))]
for sx, g in zip((-1, 1), GRIP):
    s0 = Vector((sx * 0.31, 0, 0))
    elbow = (s0 + g) / 2 + Vector((sx * 0.1, 0.06, 0.02))
    limb(f"hero_upperS{sx}", s0, elbow, 0.078, M["denim"], swing, r1=0.068)
    limb(f"hero_foreS{sx}", elbow, g + Vector((sx * 0.05, 0, 0)), 0.064, M["skin"], swing, r1=0.056)
    sphere(f"hero_gloveS{sx}", 0.07, g + Vector((sx * 0.03, 0, 0)), M["leather"], swing, scale=(1.1, 1.0, 0.9), segs=16)
hammer = empty("hammer", (0, -0.06, -0.5), swing)
limb("hammer_handle", (0, 0, 0), (0, 0, -0.95), 0.022, M["handle"], hammer, r1=0.026)
box("hammer_head", (0.11, 0.3, 0.11), (0, 0, -1.0), M["iron"], hammer, bevel=0.012)
tip = empty("hammer_face", (0, -0.15, -1.0), hammer)
hero["hips"].rotation_euler.x = math.radians(22)


def tip_at(angle):
    swing.rotation_euler = Euler((angle, 0, 0))
    bpy.context.view_layer.update()
    return tip.matrix_world.translation.copy()


lo_a, hi_a = math.radians(-20), math.radians(-120)   # find the swing angle where the face meets the trough lip
for _ in range(40):
    mid = (lo_a + hi_a) / 2
    if tip_at(mid).z > 0.4:
        hi_a = mid      # too high: swing less far
    else:
        lo_a = mid
STRIKE = (lo_a + hi_a) / 2
hit_p = tip_at(STRIKE)
hero["root"].location.x += 0.37 - hit_p.x     # step so the blow lands on the outer lip of the trough wall
bpy.context.view_layer.update()
HIT_POINT = tip_at(STRIKE)
print("strike", round(math.degrees(STRIKE), 1), "at", tuple(round(c, 2) for c in HIT_POINT))
WIND = math.radians(-205)
sw_pairs, hip_pairs, dip_pairs = [(0, WIND + math.radians(6))], [(0, -6)], []    # hammer already up: a sharp first frame
for t in HITS:
    fh = F(t)
    sw_pairs += [(fh - 8, WIND), (fh, STRIKE), (fh + 3, STRIKE + math.radians(9)), (fh + 6, STRIKE + math.radians(4))]
    hip_pairs += [(fh - 8, -8), (fh, 22), (fh + 5, 18)]
    dip_pairs += [(fh - 8, 0.15), (fh, 0.11), (fh + 6, 0.14)]
sw_pairs = sorted({fr: v for fr, v in sw_pairs if fr >= 0}.items())
for fr, v in sw_pairs:
    swing.rotation_euler = Euler((v, 0, 0))
    swing.keyframe_insert("rotation_euler", frame=fr)
for fr, v in sorted({fr: v for fr, v in hip_pairs if fr >= 0}.items()):
    hero["hips"].rotation_euler = Euler((math.radians(v), 0, 0))
    hero["hips"].keyframe_insert("rotation_euler", frame=fr)
for fr, z in sorted({fr: z for fr, z in dip_pairs if fr >= 0}.items()):
    hero["root"].location.z = z
    hero["root"].keyframe_insert("location", frame=fr)
# in the storm: he stands back at the lineside with his hammer, watching (proud on "इसी नाली ने")
HY = 8.0 + 26.0 * (T_S6 + 0.3 - T_S5)      # the engine (26 m/s from y 8 at T_S5) reaches him just after the cut
HY = -60 + 32 * math.floor((HY + 60) / 32) + min(26, max(9, (HY + 60) % 32))     # clear of the telegraph poles
hero_storm = Vector((3.4, HY, 0.0))
for path in ("location", "rotation_euler"):
    hero["root"].keyframe_insert(path, frame=STORM_F - 1)
hero["root"].location = (hero_storm.x, hero_storm.y, ground_h(3.4, HY))
face_toward(hero["root"], (5.2, HY + 2.6, 0))       # three-quarter to the camera, the line behind him
hero["root"].keyframe_insert("location", frame=STORM_F)
hero["root"].keyframe_insert("rotation_euler", frame=STORM_F)
swing.rotation_euler = Euler((math.radians(-40), 0, 0))
swing.keyframe_insert("rotation_euler", frame=STORM_F)
hero["hips"].rotation_euler = Euler((math.radians(4), 0, 0))
hero["hips"].keyframe_insert("rotation_euler", frame=STORM_F)
for ob in (hero["root"], swing, hero["hips"]):
    for fc in all_curves(ob):
        for kp in fc.keyframe_points:
            if kp.co.x in (STORM_F - 1, STORM_F):
                kp.interpolation = "CONSTANT"
light("storm_lantern", "POINT", (4.15, HY + 0.75, 0.75), 60, (1.0, 0.66, 0.3), 0.16)
place("wooden_lantern_01", 0.42, (4.15, HY + 0.6, ground_h(4.15, HY + 0.6)), 0.4)

# the strike: a plate jolts, a flash
jolt = box("struck_plate", (0.025, 1.0, 0.15), (0.32, HIT_POINT.y, 0.305), M["trough"])
for t in HITS:
    fh = F(t)
    keys(jolt, "location", [(fh - 1, Vector((0.32, HIT_POINT.y, 0.305))), (fh, Vector((0.315, HIT_POINT.y, 0.318))),
                            (fh + 3, Vector((0.32, HIT_POINT.y, 0.305)))])
    fl = light(f"flash{fh}", "POINT", HIT_POINT + Vector((0.15, 0, 0.12)), 0, (1, 0.6, 0.25), 0.05)
    for fr, v in ((fh - 1, 0), (fh, 260), (fh + 2, 90), (fh + 5, 0)):
        fl.data.energy = v
        fl.data.keyframe_insert("energy", frame=fr)

# --- the mockers by the cabin: the gentleman points with his cane hand, the porter holds his belly
gent = person("gent", (-3.5, 5.4, 0.0), 0, GENT, ["smirk", "laugh"], [(0, "smirk"), (W(BEATS["laugh"]) - 0.05, "laugh")])
porter = person("porter", (-4.75, 5.0, 0.0), 0, PORTER, ["smirk", "laugh"], [(0, "laugh"), (W(BEATS["porter"]), "smirk"), (W(BEATS["laugh"]) - 0.1, "laugh")])
face_toward(gent["root"], (hero["root"].location.x, -2.3, 0))
face_toward(porter["root"], (-1.5, 1.0, 0))
cane_hand = gent["arms"][-1][2]
limb("cane", (0, 0, 0), (0, -0.05, -0.95), 0.016, M["black"], cane_hand)
sphere("cane_knob", 0.03, (0, 0, 0.02), M["brass"], cane_hand, segs=10)
pose_arm(gent, -1, 0, sh=(-12, 0, -6), el=(-20, 0, 0))
pose_arm(gent, 1, 0, sh=(-15, 0, 8), el=(-25, 0, 0))
pose_arm(gent, 1, F(T_S3) + 4, sh=(-88, 0, -12), el=(-8, 0, 0))     # points at the ganger
pose_arm(porter, -1, 0, sh=(-28, 0, -25), el=(-95, 0, 0))
pose_arm(porter, 1, 0, sh=(-28, 0, 25), el=(-95, 0, 0))
for p, ph in ((gent, 0.0), (porter, 1.3)):
    for fr in range(F(W(BEATS["laugh"])), STORM_F + 2, 2):
        k = (fr - F(W(BEATS["laugh"]))) * 0.95 + ph
        p["neck"].rotation_euler = Euler((math.radians(-12 - 9 * abs(math.sin(k))), 0, math.radians(4 * math.sin(k * 0.5))))
        p["neck"].keyframe_insert("rotation_euler", frame=fr)
        p["hips"].rotation_euler = Euler((math.radians(-4 - 5 * abs(math.sin(k))), 0, 0))
        p["hips"].keyframe_insert("rotation_euler", frame=fr)
        p["root"].location.z = 0.03 * abs(math.sin(k))
        p["root"].keyframe_insert("location", frame=fr)
    visible_between(p["root"], 0, STORM_F)

# ======================================================================= the engine (a 2-2-2 single, open footplate) and tender
eng = empty("engine", (0, -60, 0))
eng.rotation_euler.z = math.pi            # built with the smokebox at local -Y; travels +Y


def spoked_wheel(name, r, loc, n, parent):
    piv = empty(name, loc, parent)
    torus(name + "_rim", r - 0.07, 0.05, (0, 0, 0), M["eng_green"], piv, rot=(0, math.pi / 2, 0))
    torus(name + "_tyre", r - 0.025, 0.04, (0, 0, 0), M["steel"], piv, rot=(0, math.pi / 2, 0), scale=(1, 1, 1.7))
    cyl(name + "_hub", 0.13, 0.24, (0, 0, 0), M["eng_green"], piv, rot=(0, math.pi / 2, 0), verts=20)
    cyl(name + "_cap", 0.07, 0.3, (0, 0, 0), M["brass"], piv, rot=(0, math.pi / 2, 0), verts=16)
    for k in range(n):
        a_ = 2 * math.pi * k / n
        limb(f"{name}_sp{k}", (0, 0.1 * math.cos(a_), 0.1 * math.sin(a_)),
             (0, (r - 0.09) * math.cos(a_), (r - 0.09) * math.sin(a_)), 0.026, M["eng_green"], piv, r1=0.018, verts=8, caps=False)
    return piv


WHEELS = []
WX0 = 0.72
for sx in (-1, 1):
    for (y, r, n) in ((-2.6, 0.55, 10), (0.3, 1.15, 18), (2.3, 0.62, 12)):
        WHEELS.append((spoked_wheel(f"w{sx}_{y}", r, (sx * WX0, y, RAIL_TOP + r), n, eng), r))
for sx in (-1, 1):
    box(f"frame{sx}", (0.05, 7.4, 0.75), (sx * 0.6, -0.1, 0.95), M["eng_red"], eng, bevel=0.01)
    bpy.ops.mesh.primitive_cylinder_add(radius=1.27, depth=0.14, vertices=48, location=(0, 0, 0), rotation=(0, math.pi / 2, 0))
    spl_ = bpy.context.object
    bm = bmesh.new(); bm.from_mesh(spl_.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, -1), clear_outer=True)
    bmesh.ops.contextual_create(bm, geom=[e for e in bm.edges if e.is_boundary])
    bm.to_mesh(spl_.data); bm.free()
    spl_.name = f"splasher{sx}"
    add(spl_, M["eng_green"], eng, smooth=True)
    spl_.location = (sx * 0.78, 0.3, RAIL_TOP + 1.15)
    torus(f"splasher_bead{sx}", 1.26, 0.025, (sx * 0.86, 0.3, RAIL_TOP + 1.15), M["brass"], eng, rot=(0, math.pi / 2, 0))
box("running_plate", (2.3, 7.4, 0.05), (0, -0.1, RAIL_TOP + 1.0), M["eng_black"], eng, bevel=0.01)
box("buffer_beam", (2.35, 0.25, 0.5), (0, -3.85, 1.05), M["eng_red"], eng, bevel=0.02)
for sx in (-1, 1):
    cyl(f"buffer{sx}", 0.1, 0.45, (sx * 0.85, -4.2, 1.05), M["eng_black"], eng, rot=(math.pi / 2, 0, 0), verts=16)
    cyl(f"buffer_head{sx}", 0.2, 0.05, (sx * 0.85, -4.45, 1.05), M["steel"], eng, rot=(math.pi / 2, 0, 0), verts=24, bevel=0.01)
    box(f"oil_lamp{sx}", (0.22, 0.2, 0.3), (sx * 0.55, -3.9, 1.45), M["eng_black"], eng, bevel=0.02)
    cyl(f"oil_lens{sx}", 0.08, 0.04, (sx * 0.55, -4.01, 1.46), M["lamp_glass"], eng, rot=(math.pi / 2, 0, 0), verts=16)
    light(f"oil_light{sx}", "POINT", (sx * 0.55, -4.15, 1.46), 40, (1.0, 0.75, 0.45), 0.05, eng)
cyl("coupling", 0.04, 0.3, (0, -4.15, 0.95), M["iron"], eng, rot=(math.pi / 2, 0, 0), verts=10)
BZ = RAIL_TOP + 1.85
cyl("boiler", 0.64, 4.4, (0, -0.2, BZ), M["eng_green"], eng, rot=(math.pi / 2, 0, 0), verts=56)
for k, y in enumerate((-1.6, -0.4, 0.8, 1.9)):
    cyl(f"band{k}", 0.655, 0.07, (0, y, BZ), M["brass"], eng, rot=(math.pi / 2, 0, 0), verts=56)
cyl("smokebox", 0.68, 0.9, (0, -2.85, BZ), M["eng_black"], eng, rot=(math.pi / 2, 0, 0), verts=56)
cyl("smokebox_door", 0.6, 0.08, (0, -3.32, BZ), M["eng_black"], eng, rot=(math.pi / 2, 0, 0), verts=48, bevel=0.03)
torus("door_rim", 0.6, 0.025, (0, -3.34, BZ), M["brass"], eng, rot=(math.pi / 2, 0, 0))
limb("door_dart", (0, -3.38, BZ - 0.12), (0, -3.38, BZ + 0.12), 0.025, M["steel"], eng)
box("number_plate", (0.5, 0.02, 0.18), (0, -3.37, BZ + 0.38), M["brass"], eng, bevel=0.005)
cyl("chimney", 0.2, 1.15, (0, -2.85, BZ + 1.15), M["eng_black"], eng, verts=28, r2=0.17)
cyl("chimney_cap", 0.17, 0.18, (0, -2.85, BZ + 1.8), M["copper"], eng, verts=28, r2=0.26)
torus("chimney_lip", 0.25, 0.03, (0, -2.85, BZ + 1.89), M["copper"], eng)
cyl("dome_base", 0.3, 0.3, (0, 0.2, BZ + 0.62), M["brass"], eng, verts=32)
sphere("dome", 0.36, (0, 0.2, BZ + 0.75), M["brass"], eng, scale=(1, 1, 0.9))
for k, x_ in enumerate((-0.09, 0.09)):
    cyl(f"safety{k}", 0.06, 0.4, (x_, 1.65, BZ + 0.82), M["brass"], eng, verts=16, r2=0.09)
cyl("whistle", 0.05, 0.3, (0, 2.0, BZ + 0.85), M["brass"], eng, verts=16)
for sx in (-1, 1):
    limb(f"handrail{sx}", (sx * 0.72, -2.4, BZ + 0.25), (sx * 0.72, 1.9, BZ + 0.25), 0.014, M["brass"], eng, caps=False)
    box(f"sandbox{sx}", (0.22, 0.4, 0.35), (sx * 0.85, -1.4, RAIL_TOP + 1.2), M["eng_green"], eng, bevel=0.03)
box("firebox", (1.3, 1.0, 1.1), (0, 2.15, BZ - 0.3), M["eng_green"], eng, bevel=0.04)
box("weatherboard", (2.2, 0.07, 1.25), (0, 2.65, BZ + 0.45), M["eng_green"], eng, bevel=0.02)
for sx in (-1, 1):
    torus(f"spectacle{sx}", 0.19, 0.03, (sx * 0.5, 2.61, BZ + 0.7), M["brass"], eng, rot=(math.pi / 2, 0, 0))
    cyl(f"spec_glass{sx}", 0.18, 0.02, (sx * 0.5, 2.62, BZ + 0.7), M["glass_warm"], eng, rot=(math.pi / 2, 0, 0), verts=24)
box("firehole", (0.36, 0.03, 0.28), (0, 2.67, BZ - 0.3), M["fire"], eng)
light("firebox_glow", "POINT", (0, 3.1, BZ - 0.2), 300, (1.0, 0.45, 0.12), 0.2, eng)
box("footplate", (2.2, 1.2, 0.06), (0, 3.2, RAIL_TOP + 1.0), M["planks"], eng)
for sx in (-1, 1):
    box(f"cabside{sx}", (0.05, 1.2, 0.5), (sx * 1.08, 3.2, RAIL_TOP + 1.28), M["eng_green"], eng, bevel=0.01)
    box(f"name_brass{sx}", (0.02, 0.6, 0.14), (sx * 1.11, 3.2, RAIL_TOP + 1.33), M["brass"], eng)
hl = light("headlight", "SPOT", (0, -4.0, BZ - 0.4), 14000, (1.0, 0.84, 0.6), 0.15, eng,
           spot_size=math.radians(42), spot_blend=0.45, volume_factor=2.5)
hl.rotation_euler = Euler((math.radians(93), 0, 0))
cyl("headlamp", 0.2, 0.3, (0, -3.62, BZ - 0.4), M["eng_black"], eng, rot=(math.pi / 2, 0, 0), verts=24)
cyl("headlamp_lens", 0.17, 0.05, (0, -3.78, BZ - 0.4), M["lamp_glass"], eng, rot=(math.pi / 2, 0, 0), verts=24)
# tender
TY = 6.4
box("tender_frame", (2.2, 5.4, 0.35), (0, TY, 0.95), M["eng_black"], eng, bevel=0.02)
box("tender_tank", (2.3, 5.2, 1.3), (0, TY, 1.8), M["eng_green"], eng, bevel=0.04)
box("tender_coping", (2.42, 5.3, 0.08), (0, TY, 2.48), M["eng_black"], eng, bevel=0.01)
for i in range(70):
    sphere(f"coal{i}", random.uniform(0.12, 0.26), (random.uniform(-0.9, 0.9), TY - 2.2 + random.uniform(0, 2.8), 2.5 + random.uniform(0, 0.25)),
           M["coal"], eng, scale=(1, random.uniform(0.7, 1.2), 0.7), segs=8)
for sx in (-1, 1):
    for y in (TY - 1.9, TY, TY + 1.9):
        WHEELS.append((spoked_wheel(f"tw{sx}_{y:.1f}", 0.6, (sx * WX0, y, RAIL_TOP + 0.6), 10, eng), 0.6))
box("tender_tool", (1.0, 0.3, 0.25), (0, TY + 2.7, 2.6), M["iron"], eng, bevel=0.02)
cyl("tail_lamp", 0.1, 0.18, (0.6, TY + 2.72, 1.9), M["fire"], eng, rot=(math.pi / 2, 0, 0), verts=16)
for c_ in range(6):          # long enough to still be passing on the last frame
    cy_c = TY + 8.4 + c_ * 10.2
    box(f"car{c_}_frame", (2.2, 9.7, 0.3), (0, cy_c, 0.95), M["eng_black"], eng, bevel=0.02)
    box(f"car{c_}_lower", (2.5, 9.5, 1.0), (0, cy_c, 1.6), M["eng_red"], eng, bevel=0.04)
    box(f"car{c_}_upper", (2.46, 9.4, 1.05), (0, cy_c, 2.6), M["planks"], eng, bevel=0.04)
    box(f"car{c_}_waist", (2.56, 9.5, 0.06), (0, cy_c, 2.12), M["brass"], eng)
    cyl(f"car{c_}_roof", 1.35, 9.8, (0, cy_c, 2.95), M["eng_black"], eng, rot=(math.pi / 2, 0, 0), verts=40).scale = (1, 0.42, 1)
    for k in range(7):
        box(f"car{c_}_win{k}", (2.5, 0.8, 0.68), (0, cy_c - 3.9 + k * 1.3, 2.62), M["car_window"], eng)
    for k in range(4):
        for sx in (-1, 1):
            cyl(f"car{c_}_wh{k}{sx}", 0.5, 0.12, (sx * WX0, cy_c - 3.6 + k * 2.4, RAIL_TOP + 0.5), M["eng_black"], eng, rot=(0, math.pi / 2, 0), verts=28)
    light(f"car{c_}_glow", "POINT", (2.4, cy_c, 2.2), 90, (1.0, 0.7, 0.38), 0.6, eng)
light("scoop_light", "POINT", (-4.6, TY - 1.5, 3.4), 220, (0.75, 0.88, 1.0), 0.5, eng, volume_factor=0.0).visible_volume_scatter = False
scoop_p = empty("scoop_pivot", (0, TY + 0.2, 0.8), eng)
box("scoop", (0.5, 0.9, 0.06), (0, -0.42, -0.2), M["scoop"], scoop_p, bevel=0.02, rot=(math.radians(-25), 0, 0))
limb("scoop_pipe", (0, -0.1, 0), (0, 0.0, 0.9), 0.1, M["scoop"], scoop_p)
keys(scoop_p, "rotation_euler", [(0, Euler((math.radians(35), 0, 0))), (F(T_S5), Euler((math.radians(35), 0, 0))),
                                 (F(T_S5) + 6, Euler((0, 0, 0)))])
# crew on the open footplate
driver = person("driver", (0.55, 3.0, RAIL_TOP + 1.03), math.radians(100), DRIVER, ["determined", "proud"],
                [(0, "determined"), (W(BEATS["proud"]) - 0.1, "proud")], R=0.3)
driver["root"].parent = eng
driver["root"].scale = (0.92, 0.92, 0.92)
pose_arm(driver, 1, 0, sh=(-150, 0, 20), el=(-30, 0, 0))     # hand up on the weatherboard
pose_arm(driver, -1, 0, sh=(-40, 0, -10), el=(-70, 0, 0))
driver["hips"].rotation_euler = Euler((math.radians(10), math.radians(-14), 0))
fireman = person("fireman", (-0.5, 3.35, RAIL_TOP + 1.03), math.radians(180), FIREMAN, ["determined", "proud"],
                 [(0, "determined")], R=0.3)
fireman["root"].parent = eng
fireman["root"].scale = (0.92, 0.92, 0.92)
shovel = empty("shovel", (0, 0, -0.32), fireman["arms"][1][1])
limb("shovel_shaft", (0, 0, 0), (0, -0.05, -0.7), 0.018, M["handle"], shovel)
box("shovel_blade", (0.24, 0.05, 0.28), (0, -0.07, -0.82), M["iron"], shovel, bevel=0.01)
for fr in range(0, F(END) + 1, 10):
    ph = (fr // 10) % 2
    pose_arm(fireman, 1, fr, sh=(-30 if ph else -75, 0, 10), el=(-40 if ph else -10, 0, 0))
    pose_arm(fireman, -1, fr, sh=(-40 if ph else -80, 0, -10), el=(-50 if ph else -15, 0, 0))
    fireman["hips"].rotation_euler = Euler((math.radians(28 if ph else 8), 0, 0))
    fireman["hips"].keyframe_insert("rotation_euler", frame=fr)

eng_key = light("engine_key", "AREA", (-5.0, -1.0, 5.5), 1500, (0.62, 0.74, 1.0), 4.0, eng, volume_factor=0.0)
eng_key.visible_volume_scatter = False
eng_key.data.size = 5.0
eng_key.rotation_euler = Euler((math.radians(-40), math.radians(-35), 0))
V = 26.0   # m/s (~95 km/h)
ENG_KEYS = [(T_HEAD - 2 / FPS, -60.0), (T_S5 - 1 / FPS, -16.0), (T_S5, 8.0), (END, 8.0 + V * (END - T_S5))]


def engine_y(t):
    if t <= ENG_KEYS[0][0]:
        return ENG_KEYS[0][1]
    for (t0, y0), (t1, y1) in zip(ENG_KEYS, ENG_KEYS[1:]):
        if t <= t1:
            return y0 + (y1 - y0) * (t - t0) / (t1 - t0)
    return ENG_KEYS[-1][1]


keys(eng, "location", [(F(t), Vector((0, y, 0))) for t, y in ENG_KEYS], "LINEAR")
for piv, r in WHEELS:   # wheels turn with the distance run
    keys(piv, "rotation_euler", [(F(t), Euler(((y - ENG_KEYS[0][1]) / r, 0, 0))) for t, y in ENG_KEYS], "LINEAR")
visible_between(eng, F(T_HEAD) - 2, F(END) + 2)

# ======================================================================= deterministic effects (computed from time)
CLOUDS = []


class Cloud:
    """Many copies of one small object at positions computed for each frame (instancing on a point mesh)."""

    def __init__(self, name, n, inst):
        me = bpy.data.meshes.new(name)
        me.vertices.add(n)
        o = bpy.data.objects.new(name, me)
        sc.collection.objects.link(o)
        o.instance_type = "VERTS"
        inst.parent = o
        inst.location = (0, 0, 0)
        o.show_instancer_for_render = o.show_instancer_for_viewport = False
        self.me, self.n = me, n

    def set(self, pts):
        pts = pts[: self.n]
        flat = [c for p in pts for c in p] + [0.0, 0.0, -500.0] * (self.n - len(pts))
        self.me.vertices.foreach_set("co", flat)
        self.me.update()


def inst(name, kind, r, m):
    if kind == "ico":
        bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=2, location=(0, 0, 0))
    elif kind == "puff":
        bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=4, location=(0, 0, 0))
        lump = random.Random(name)
        ph = [lump.uniform(0, 6.28) for _ in range(6)]
        for v in bpy.context.object.data.vertices:
            d_ = v.co.normalized()
            v.co *= 1 + 0.10 * (math.sin(3.1 * d_.x + ph[0]) + math.sin(3.7 * d_.y + ph[1]) + math.sin(4.3 * d_.z + ph[2])) \
                + 0.05 * (math.sin(7.0 * d_.x + ph[3]) + math.sin(8.0 * d_.y + ph[4]) + math.sin(9.0 * d_.z + ph[5]))
    else:   # streak
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=0.7, vertices=6, location=(0, 0, 0), rotation=(0.08, -0.12, 0))
    o = bpy.context.object
    o.name = name
    o.visible_shadow = False       # thousands of tiny shadows only read as dirt on faces and snow
    return add(o, m, smooth=True)


def ballistic(p0, v0, tau, k=0.0, g=9.81):
    if k < 1e-6:
        return (p0[0] + v0[0] * tau, p0[1] + v0[1] * tau, p0[2] + v0[2] * tau - 0.5 * g * tau * tau)
    e = (1 - math.exp(-k * tau)) / k
    return (p0[0] + v0[0] * e, p0[1] + v0[1] * e, p0[2] + (v0[2] + g / k) * e - g * tau / k)


rng = random.Random(5)
# sparks on every strike
SPARKS = []
for t in HITS:
    for _ in range(36):
        a_ = rng.uniform(0, 2 * math.pi)
        sp = rng.uniform(1.5, 5.5)
        SPARKS.append((t, (math.cos(a_) * sp * 0.8 + 0.8, math.sin(a_) * sp, rng.uniform(1.0, 4.5)), rng.uniform(0.25, 0.6)))
spark_c = Cloud("sparks", len(SPARKS), inst("spark_i", "ico", 0.011, M["spark"]))


def f_sparks(t):
    out = []
    for tb, v0, life in SPARKS:
        tau = t - tb
        if 0 <= tau < life and t < T_STORM:
            x, y, z = ballistic(HIT_POINT, v0, tau, 0.6)
            out.append((x, y, max(z, 0.16)))
    return out


CLOUDS.append((spark_c, f_sparks))
# snow dust kicked up by each blow
DUST = [(t, (rng.uniform(-0.6, 1.2), rng.uniform(-0.9, 0.9), rng.uniform(0.3, 1.4)), rng.uniform(0.5, 0.9)) for t in HITS for _ in range(14)]
dust_c = Cloud("dust", len(DUST), inst("dust_i", "puff", 0.07, M["dust"]))
CLOUDS.append((dust_c, lambda t: [ballistic(HIT_POINT, v, t - tb, 2.5, 1.5) for tb, v, life in DUST if 0 <= t - tb < life and t < T_STORM]))
# falling snow at dusk
FLAKES = [(rng.uniform(-14, 14), rng.uniform(-14, 24), rng.uniform(0, 12), rng.uniform(0, 6.28)) for _ in range(7000)]
flake_c = Cloud("snowfall", len(FLAKES), inst("flake_i", "ico", 0.012, M["flake"]))


def f_flakes(t):
    if t >= T_STORM:
        return []
    return [(x + 0.25 * math.sin(t * 1.3 + ph), y + 0.2 * math.cos(t * 1.1 + ph), (z0 - 0.75 * t) % 12) for x, y, z0, ph in FLAKES]


CLOUDS.append((flake_c, f_flakes))
# rain in the storm, around wherever the action is
DROPS = [(rng.uniform(-16, 16), rng.uniform(-26, 26), rng.uniform(0, 20)) for _ in range(10000)]
rain_c = Cloud("rain", len(DROPS), inst("rain_i", "streak", 0.004, M["rain"]))


def cam_pos(t):
    if t < T_HEAD:
        return (3.1, -3.6, 1.45)
    if t < T_S5:
        return (1.4, -8.5, 0.6)
    if t >= T_S6:
        return (6.0, HY + 2.3, 1.75)
    u = t - T_S5
    return (7.4, engine_y(t) + 9.5 + 0.3 * u, 2.9 + 0.2 * u)


def clear_of_lens(pts, t, r):
    """Drop points within r of the camera: puffs on the lens hide the shot and cost minutes a frame."""
    cx_, cy_, cz_ = cam_pos(t)
    return [p for p in pts if (p[0] - cx_) ** 2 + (p[1] - cy_) ** 2 + (p[2] - cz_) ** 2 > r * r]


def f_rain(t):
    if t < T_STORM:
        return []
    cy = 8.0 if t < T_HEAD else (-24.0 if t < T_S5 else engine_y(t) + 6 if t < T_S6 else HY)
    off = 14.0 * t
    cx_, cy_, cz_ = cam_pos(t)
    out = []
    for x, y, z0 in DROPS:
        z = (z0 - off) % 20
        p = (x + 1.5 * z / 20, cy + y, z)
        if (p[0] - cx_) ** 2 + (p[1] - cy_) ** 2 + (p[2] - cz_) ** 2 > 14.0:
            out.append(p)
    return out


CLOUDS.append((rain_c, f_rain))
# chimney smoke and drain-cock steam from the moving engine
PUFFS = [(T_HEAD - 0.6 + i / 28.0, (rng.uniform(-0.6, 0.6), rng.uniform(-1.0, 1.0), rng.uniform(2.5, 4.0))) for i in range(int((END - T_HEAD + 0.6) * 28))]
smoke_young = Cloud("smoke_young", len(PUFFS), inst("smoke_y", "puff", 0.42, M["smoke"]))
smoke_old = Cloud("smoke_old", len(PUFFS), inst("smoke_o", "puff", 1.0, M["smoke"]))
STEAM = [(T_HEAD - 0.4 + i / 24.0, rng.choice((-1, 1)), (rng.uniform(0.8, 2.2), rng.uniform(-1, 1), rng.uniform(0.2, 0.8))) for i in range(int((END - T_HEAD + 0.4) * 24))]
steam_c = Cloud("steam", len(STEAM), inst("steam_i", "puff", 0.42, M["steam"]))


def f_smoke(age_lo, age_hi):
    def fn(t):
        out = []
        for tb, v in PUFFS:
            tau = t - tb
            if age_lo <= tau < age_hi:
                y0 = engine_y(tb) + 2.85
                p = ballistic((0, y0, BZ + 1.95), v, tau, 1.4, -0.6)
                out.append(p)
        return clear_of_lens(out, t, 4.0)
    return fn


CLOUDS += [(smoke_young, f_smoke(0.0, 0.5)), (smoke_old, f_smoke(0.5, 2.8))]


def f_steam(t):
    out = []
    for tb, sx, v in STEAM:
        tau = t - tb
        if 0 <= tau < 0.9:
            p0 = (sx * 1.0, engine_y(tb) + 2.6, 0.7)
            out.append(ballistic(p0, (sx * v[0], v[1], v[2]), tau, 2.0, -0.3))
    return clear_of_lens(out, t, 4.0)


CLOUDS.append((steam_c, f_steam))
# the scoop: a wall of water thrown up and out on both sides, plus a fine mist
T_SPRAY = T_S5 + 5 / FPS
NS = 15000
SPRAY = []
for i in range(NS):
    tb = T_SPRAY + (END - T_SPRAY) * i / NS
    side = rng.choice((-1, 1))
    sxv = rng.uniform(1.0, 4.6) if side > 0 else rng.uniform(1.0, 6.5)   # a little less toward the camera side
    # carried along with the train, so the wall of water stands beside the tender instead of far behind it
    SPRAY.append((tb, (side * sxv, V * rng.uniform(0.55, 1.0), 2.5 + 10.5 * rng.random() ** 1.5), rng.uniform(0.7, 1.4)))
spray_c = Cloud("spray", NS, inst("drop_i", "ico", 0.09, M["spray"]))
MIST = SPRAY[::14]
mist_c = Cloud("spray_mist", len(MIST), inst("mist_i", "puff", 0.75, M["mist"]))


def f_spray(src, scale_life=1.0, near=2.2):
    def fn(t):
        out = []
        for tb, v, life in src:
            tau = t - tb
            if 0 <= tau < life * scale_life:
                p0 = (math.copysign(0.9, v[0]), engine_y(tb) - TY + 0.6, 0.4)
                x, y, z = ballistic(p0, v, tau, 0.35)
                if z > 0.05:
                    out.append((x, y, z))
        return clear_of_lens(out, t, near)
    return fn


CLOUDS += [(spray_c, f_spray(SPRAY)), (mist_c, f_spray(MIST, 1.3, 3.8))]


def on_frame(scene, depsgraph=None):
    t = (scene.frame_current + scene.frame_subframe) / FPS
    for c, fn in CLOUDS:
        c.set(fn(t))


bpy.app.handlers.frame_change_pre.append(on_frame)

# lightning: two strikes in the storm
pts = [Vector((0, 0, 0))]
for i in range(16):
    pts.append(pts[-1] + Vector((rng.uniform(-2.5, 2.5), rng.uniform(-1, 1), -2.4)))
cu = bpy.data.curves.new("bolt", "CURVE")
cu.dimensions, cu.bevel_depth = "3D", 0.14
spl = cu.splines.new("POLY")
spl.points.add(len(pts) - 1)
for p_, c_ in zip(spl.points, pts):
    p_.co = (*c_, 1)
bolt = bpy.data.objects.new("bolt", cu)
sc.collection.objects.link(bolt)
bolt.location = (-22, 80, 40)
bolt.data.materials.append(M["bolt"])
STRIKES = [STORM_F + 6, F(END) - 10]
bolt.hide_render = True
bolt.keyframe_insert("hide_render", frame=0)
for s_ in STRIKES[:1]:       # the second strike lands behind the camera: light only
    for fr, h in ((s_, False), (s_ + 3, True)):
        bolt.hide_render = h
        bolt.keyframe_insert("hide_render", frame=fr)
lf = light("lightning", "SUN", (0, 0, 30), 0, (0.75, 0.85, 1.0), angle=math.radians(4), volume_factor=0.6)
lf.rotation_euler = Euler((math.radians(35), 0, math.radians(-40)))
lf.data.keyframe_insert("energy", frame=0)
for s_, g_ in zip(STRIKES, (1.0, 0.45)):
    for fr, e in ((s_ - 1, 0), (s_, 7), (s_ + 1, 1.5), (s_ + 2, 5), (s_ + 4, 0)):
        lf.data.energy = e * g_
        lf.data.keyframe_insert("energy", frame=fr)

# ======================================================================= cameras: one per shot, cut on the voice
def camera(name, lens=28, f_stop=None, focus=None, dist=None):
    cd = bpy.data.cameras.new(name)
    cd.lens, cd.sensor_width, cd.clip_end = lens, 36, 3000
    if f_stop:
        cd.dof.use_dof, cd.dof.aperture_fstop = True, f_stop
        if focus is not None:
            cd.dof.focus_object = focus
        if dist is not None:
            cd.dof.focus_distance = dist
    co = bpy.data.objects.new(name, cd)
    sc.collection.objects.link(co)
    return co


def fly(cam, f0, f1, path, look, steps=14, shake=0.0):
    for i in range(steps + 1):
        u = i / steps
        e = u * u * (3 - 2 * u)
        cam.location = Vector(path(e))
        aim(cam, look(e))
        if shake:
            cam.rotation_euler.x += rng.uniform(-shake, shake)
            cam.rotation_euler.z += rng.uniform(-shake, shake)
        fr = round(f0 + (f1 - f0) * u)
        cam.keyframe_insert("location", frame=fr)
        cam.keyframe_insert("rotation_euler", frame=fr)


lerp = lambda a, b, u: tuple(x + (y - x) * u for x, y in zip(a, b))
sc.frame_set(4)
head_obj = bpy.data.objects["hero_head"]
HC = head_obj.matrix_world.translation.copy()
shots = []
# S1 hook: on the ganger's face mid-swing (brazier and lamps as bokeh), then a pull-back and crane that reveals the trough
c1 = camera("cam_hook", 40, 4.0, head_obj)
# warm key lights on the faces at dusk (firelight side), off in the storm
for nm, at_, to_, en_ in (("hero_key", (HC.x - 2.3, HC.y + 1.3, HC.z + 0.9), HC, 95.0),
                          ("mock_key", (-1.5, 4.0, 2.7), (-4.2, 6.0, 1.6), 110.0)):
    kl = light(nm, "AREA", at_, en_, (1.0, 0.68, 0.42), volume_factor=0.0)
    kl.data.size = 1.0
    kl.visible_glossy = kl.visible_volume_scatter = False
    aim(kl, to_)
    for fr, v in ((0, en_), (STORM_F, 0.0)):
        kl.data.energy = v
        kl.data.keyframe_insert("energy", frame=fr)
    interp(kl.data, "CONSTANT")
fly(c1, 0, F(T_S2),
    lambda u: lerp((HC.x - 2.7, HC.y - 0.95, HC.z - 0.1), (-0.9, -11.5, 3.5), u ** 1.5),
    lambda u: lerp((HC.x, HC.y, HC.z - 0.22), (1.5, 6.0, 0.9), u ** 2.2))
shots.append((0, c1))
# S2 low over the water in the trough, gliding to the blows
c2 = camera("cam_trough", 21, 3.5, None, 6.0)
fly(c2, F(T_S2), F(T_S3), lambda u: lerp((0.3, 13.0, 0.95), (0.35, 2.6, 0.85), u), lambda u: (1.0, -2.3, 0.9))
c2.data.dof.focus_object = tip
shots.append((F(T_S2), c2))
# S3 over the mockers' shoulders, the ganger small and lit beyond them
sc.frame_set(F(T_S3B))
gh = bpy.data.objects["gent_head"].matrix_world.translation.copy()
c3 = camera("cam_mock", 32, 5.6, bpy.data.objects["gent_head"])
fly(c3, F(T_S3), F(T_S3B), lambda u: lerp((-1.5, 2.2, 1.75), (-1.9, 2.75, 1.7), u), lambda u: lerp((-4.4, 6.0, 1.6), (-4.4, 6.0, 1.55), u))
shots.append((F(T_S3), c3))
# S3b the gentleman's laugh, close: "पागल है!"
d = (Vector((hero["root"].location.x, -2.3, gh.z)) - gh).normalized()
c3b = camera("cam_laugh", 50, 4.0, bpy.data.objects["gent_head"])
fly(c3b, F(T_S3B), STORM_F, lambda u: tuple(gh + d * (2.35 - 0.3 * u) + Vector((0.35, 0, 0.0))),
    lambda u: tuple(gh + Vector((0, 0, -0.16))))
shots.append((F(T_S3B), c3b))
# S4 the storm: low and wide down the line, the cabin lit, wires against the sky, the bolt lands
c4 = camera("cam_storm", 22, None)
fly(c4, STORM_F, F(T_HEAD), lambda u: lerp((3.2, -4.0, 1.4), (3.0, -3.2, 1.5), u), lambda u: (-9.0, 60.0, 9.0))
shots.append((STORM_F, c4))
# S4b the engine's lamp rushing at a camera on the ballast
c5 = camera("cam_rush", 26, 4.0, None, 14.0)
fly(c5, F(T_HEAD), F(T_S5), lambda u: lerp((1.35, -8.0, 0.62), (1.45, -9.0, 0.58), u), lambda u: lerp((0, -45, 2.0), (0, -22, 1.8), u),
    steps=16, shake=0.004)
shots.append((F(T_HEAD), c5))
# S5 tracking with the tender as the scoop drops and the water erupts; the ganger stands in the spray
c6 = camera("cam_scoop", 24, None)
for fr in range(F(T_S5), F(T_S6) + 2, 2):
    t = (fr - F(T_S5)) / FPS
    y = engine_y(T_S5 + t)
    c6.location = Vector((7.4, y + 9.5 + 0.3 * t, 2.9 + 0.2 * t))   # front three-quarter, high: engine first, the eruption behind
    aim(c6, (0, y - 0.5 - 0.7 * t, 1.9))
    c6.rotation_euler.x += rng.uniform(-0.004, 0.004)
    c6.keyframe_insert("location", frame=fr)
    c6.keyframe_insert("rotation_euler", frame=fr)
shots.append((F(T_S5), c6))
# S6 the ganger, soaked and proud, as the engine, the water and the lit carriages tear past behind him
c7 = camera("cam_proud", 34, 3.2, head_obj)
fly(c7, F(T_S6), F(END), lambda u: lerp((6.3, HY + 2.9, 1.75), (5.75, HY + 2.35, 1.7), u), lambda u: (3.1, HY - 0.1, 1.5), shake=0.003)
shots.append((F(T_S6), c7))
for fr, cam in shots:
    mk = sc.timeline_markers.new(cam.name, frame=fr)
    mk.camera = cam
sc.camera = c1

# ======================================================================= compositor: distance haze + bloom
try:
    tree = bpy.data.node_groups.new("comp", "CompositorNodeTree")
    sc.compositing_node_group = tree
    rl = tree.nodes.new("CompositorNodeRLayers")
    out = tree.nodes.new("NodeGroupOutput")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    glare = tree.nodes.new("CompositorNodeGlare")
    for name, val in (("Type", "Fog Glow"), ("Threshold", 1.0), ("Strength", 0.4), ("Size", 0.7)):
        if name in glare.inputs:
            try:
                glare.inputs[name].default_value = val
            except Exception:  # noqa: BLE001
                pass
    if hasattr(glare, "glare_type"):
        glare.glare_type = "FOG_GLOW"
    haze = tree.nodes.new("CompositorNodeRGB")
    for fr, col in ((0, (0.78, 0.36, 0.26, 1)), (STORM_F, (0.03, 0.04, 0.07, 1))):
        haze.outputs[0].default_value = col
        haze.outputs[0].keyframe_insert("default_value", frame=fr)
    amt = tree.nodes.new("ShaderNodeMath")
    amt.operation = "MULTIPLY"
    for fr, v_ in ((0, 0.12), (STORM_F, 0.45)):
        amt.inputs[1].default_value = v_
        amt.inputs[1].keyframe_insert("default_value", frame=fr)
    tree.links.new(rl.outputs["Mist"], amt.inputs[0])
    mixh = tree.nodes.new("ShaderNodeMix")
    mixh.data_type = "RGBA"
    tree.links.new(amt.outputs[0], mixh.inputs[0])
    tree.links.new(rl.outputs["Image"], mixh.inputs[6])
    tree.links.new(haze.outputs[0], mixh.inputs[7])
    tree.links.new(mixh.outputs[2], glare.inputs["Image"])
    tree.links.new(glare.outputs["Image"], out.inputs[0])
    interp(tree, "CONSTANT")
except Exception as exc:  # noqa: BLE001
    print("compositor skipped:", exc)

# ======================================================================= render
OUT.mkdir(parents=True, exist_ok=True)
if "--use-cycles" in ARGS:      # the last close-up has many small lights: more samples there, or the denoiser leaves spots
    base_ = sc.cycles.samples
    for fr, v in ((0, base_), (F(T_S6), base_ * 2)):
        sc.cycles.samples = v
        sc.cycles.keyframe_insert("samples", frame=fr)
    interp(sc, "CONSTANT", "cycles.samples")
if "--step" in ARGS:            # every Nth frame of --range: cloud machines share slow and quick shots evenly
    sc.frame_step = int(ARGS[ARGS.index("--step") + 1])
sc.render.image_settings.file_format = "PNG"
print("SHOTS", [(c.name, fr) for fr, c in shots], "STORM_F", STORM_F, "END", F(END))
if "--save" in ARGS:
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "trough_v2.blend"))
if STILLS:
    for fr in sorted(STILLS):
        sc.frame_set(fr)
        sc.render.filepath = str(OUT / "stills" / f"still_{fr:04d}.png")
        bpy.ops.render.render(write_still=True)
    print("STILLS DONE", STILLS)
elif "--no-render" not in ARGS:
    sc.render.filepath = str(OUT / "frames" / "####")
    bpy.ops.render.render(animation=True)
    print("ANIMATION DONE")
