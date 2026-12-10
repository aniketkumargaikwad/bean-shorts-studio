"""Download the CC0 assets the "real assets" look uses into studio/public/assets/cc0/.

  python tools/assets/fetch_cc0.py            # fetch everything missing
  python tools/assets/fetch_cc0.py --list     # show what is used and where it comes from

Sources (all CC0 / public domain, safe to keep in a public repo):
  - Poly Haven (polyhaven.com): HDRIs, PBR textures, glTF models, at 1k resolution
  - Quaternius via poly.pizza: animated low-poly people (only models marked Public Domain (CC0))
Files that already exist are skipped. A LICENSES.md is written next to the assets.
"""
import json, os, sys, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "studio", "public", "assets", "cc0")
UA = {"User-Agent": "shorts-studio-asset-fetch/1.0"}

HDRIS = ["drakensberg_solitary_mountain_puresky", "dikhololo_night", "concrete_tunnel", "entrance_hall", "cobblestone_parish_road"]
BG_2K = {"drakensberg_solitary_mountain_puresky", "dikhololo_night", "cobblestone_parish_road"}  # also shown as visible sky
TEXTURES = ["aerial_rocks_02", "dry_ground_rocks", "brown_mud_rocks_01", "concrete_wall_004",
            "diagonal_parquet", "beige_wall_001", "cobblestone_floor_01", "dark_wooden_planks", "concrete_floor_worn_001", "beige_wall_002"]
MODELS = ["mountainside", "boulder_01", "namaqualand_boulder_02", "rock_moss_set_01", "flood_lights", "portable_generator", "cement_bag",
          "concrete_road_barrier", "fancy_picture_frame_01", "fancy_picture_frame_02", "painted_wooden_bench", "Chandelier_01", "treasure_chest",
          "street_lamp_01", "metal_office_desk", "desk_lamp_arm_01", "marble_bust_01", "vintage_suitcase"]
# Quaternius characters on poly.pizza (CC0 checked on each model page)
PEOPLE = {"worker": ("https://static.poly.pizza/3a5f3056-ffe6-42eb-bd52-122afcbd22b2.glb", "https://poly.pizza/m/Yg2bQZO6Hj"),
          "man": ("https://static.poly.pizza/3746be88-6799-4817-929b-6bc067c47caa.glb", "https://poly.pizza/m/HMnuH5geEG"),
          "woman": ("https://static.poly.pizza/cf08b740-dd48-443e-9fde-6d3d54abf119.glb", "https://poly.pizza/m/9kF7eTDbhO")}


def get(url, dst):
    if os.path.exists(dst) and os.path.getsize(dst) > 0: return 0
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()
    open(dst, "wb").write(data); return len(data)


def files(asset):
    return json.load(urllib.request.urlopen(urllib.request.Request(f"https://api.polyhaven.com/files/{asset}", headers=UA), timeout=60))


def main():
    total = 0
    for h in HDRIS:
        f = files(h)
        total += get(f["hdri"]["1k"]["hdr"]["url"], os.path.join(ROOT, "hdri", h + "_1k.hdr"))
        if h in BG_2K: total += get(f["hdri"]["2k"]["hdr"]["url"], os.path.join(ROOT, "hdri", h + "_2k.hdr"))
    for t in TEXTURES:
        f = files(t)
        for key, name in (("Diffuse", "diff"), ("nor_gl", "nor"), ("arm", "arm")):
            if key in f: total += get(f[key]["1k"]["jpg"]["url"], os.path.join(ROOT, "tex", t, f"{name}.jpg"))
    for m in MODELS:
        g = files(m)["gltf"]["1k"]["gltf"]
        d = os.path.join(ROOT, "models", m)
        total += get(g["url"], os.path.join(d, m + ".gltf"))
        for rel, inc in g.get("include", {}).items():
            total += get(inc["url"], os.path.join(d, rel))
    for name, (url, page) in PEOPLE.items():
        total += get(url, os.path.join(ROOT, "people", name + ".glb"))
    lic = ["# CC0 assets", "", "Everything in this folder is public domain (CC0 1.0).", "",
           "- HDRIs, textures and models: Poly Haven, https://polyhaven.com (" + ", ".join(HDRIS + TEXTURES + MODELS) + ")"]
    lic += [f"- people/{n}.glb: Quaternius, {p}" for n, (_, p) in PEOPLE.items()]
    open(os.path.join(ROOT, "LICENSES.md"), "w", encoding="utf-8").write("\n".join(lic) + "\n")
    print(f"downloaded {total / 1e6:.1f} MB into {os.path.normpath(ROOT)}")


if __name__ == "__main__":
    if "--list" in sys.argv:
        print("\n".join(["HDRI " + h for h in HDRIS] + ["TEX " + t for t in TEXTURES] + ["MODEL " + m for m in MODELS] + ["PEOPLE " + p for p in PEOPLE]))
    else:
        main()
