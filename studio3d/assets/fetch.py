"""Download the CC0 assets the Blender scenes use into studio3d/assets/cc0/ (git-ignored; re-run in the cloud).

    python studio3d/assets/fetch.py

Source: Poly Haven (polyhaven.com), everything CC0 1.0. Existing files are skipped.
"""
import json
import os
import urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cc0")
UA = {"User-Agent": "bean-studio-asset-fetch/1.0"}

HDRIS = {"qwantani_dusk_2_puresky": "2k", "snow_field_puresky": "2k"}
TEXTURES = ["snow_02", "gravel_stones", "rusty_metal_02", "weathered_brown_planks", "red_brick_03", "denim_fabric",
            "brown_leather", "poly_wool_herringbone", "green_metal_rust", "metal_plate", "muddy_tracks", "rough_wood"]
MODELS = ["dead_tree_trunk", "tree_stump_01", "sledgehammer_01", "wooden_lantern_01",
          "vintage_oil_lamp", "wooden_barrels_01", "wooden_crate_01", "wooden_bucket_01", "street_lamp_02", "metal_toolbox",
          "rusted_wheel_rim_01", "rock_moss_set_02", "barrel_03", "old_military_crate", "barrel_stove"]


def get(url, dst):
    if os.path.exists(dst) and os.path.getsize(dst) > 0:
        return 0
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180).read()
    with open(dst, "wb") as f:
        f.write(data)
    return len(data)


def files(asset):
    req = urllib.request.Request(f"https://api.polyhaven.com/files/{asset}", headers=UA)
    return json.load(urllib.request.urlopen(req, timeout=60))


def main():
    total = 0
    for h, res in HDRIS.items():
        total += get(files(h)["hdri"][res]["hdr"]["url"], os.path.join(ROOT, "hdri", f"{h}.hdr"))
    for t in TEXTURES:
        f = files(t)
        for key, name in (("Diffuse", "diff"), ("nor_gl", "nor"), ("arm", "arm"), ("Displacement", "disp")):
            if key in f:
                fmt = "png" if key == "Displacement" and "png" in f[key]["1k"] else "jpg"
                total += get(f[key]["1k"][fmt]["url"], os.path.join(ROOT, "tex", t, f"{name}.{fmt}"))
    for m in MODELS:
        g = files(m)["gltf"]["1k"]["gltf"]
        d = os.path.join(ROOT, "models", m)
        total += get(g["url"], os.path.join(d, m + ".gltf"))
        for rel, inc in g.get("include", {}).items():
            total += get(inc["url"], os.path.join(d, rel))
    with open(os.path.join(ROOT, "LICENSES.md"), "w", encoding="utf-8") as f:
        f.write("# CC0 assets\n\nAll from Poly Haven (https://polyhaven.com), CC0 1.0:\n\n"
                + "\n".join(f"- {a}" for a in [*HDRIS, *TEXTURES, *MODELS]) + "\n")
    print(f"done, {total / 1e6:.1f} MB downloaded")


if __name__ == "__main__":
    main()
