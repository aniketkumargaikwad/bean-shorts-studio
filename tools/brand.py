"""Render a channel's brand kit from channels/<slug>/channel.json -> channels/<slug>/brand/
    python tools/brand.py bean-explains      (or no arg = every channel)
Outputs avatar.png (800x800), banner.png (2560x1440), watermark.png (150x150, transparent).
"""
import json, os, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STUDIO = os.path.join(ROOT, "studio")


def render(slug):
    ch = json.load(open(os.path.join(ROOT, "channels", slug, "channel.json"), encoding="utf-8"))
    b = ch["brand"]
    props = {"name": ch["name"], "nameNative": ch.get("name_native"), "handle": ch["handle"], "tagline": b["tagline"],
             "subline": b["subline"], "schedule": b["schedule_text"], "primary": b["primary"], "secondary": b["secondary"],
             "accent": b["accent"], "background": b["background"], "mascot": b["mascot_body"], "lang": ch["language"]}
    out = os.path.join(ROOT, "channels", slug, "brand"); os.makedirs(out, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as f:
        json.dump(props, f, ensure_ascii=False); pf = f.name
    for comp, name in (("BrandAvatar", "avatar.png"), ("BrandBanner", "banner.png"), ("BrandWatermark", "watermark.png")):
        subprocess.run(f'npx remotion still src/index.ts {comp} "{os.path.join(out, name)}" --props="{pf}" --image-format=png',
                       cwd=STUDIO, shell=True, check=True, stdout=subprocess.DEVNULL)
        print(slug, name)
    os.remove(pf)


if __name__ == "__main__":
    slugs = sys.argv[1:] or sorted(d for d in os.listdir(os.path.join(ROOT, "channels")) if os.path.exists(os.path.join(ROOT, "channels", d, "channel.json")))
    for s in slugs: render(s)
