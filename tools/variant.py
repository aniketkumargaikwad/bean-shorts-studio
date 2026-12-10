"""Make a look-variant of an existing episode that shares its narration: copies
studio/public/episodes/<src> to <dst> (script, vo, words), sets the new id, rebuilds the timeline.

  python tools/variant.py monalisa monalisa_a
"""
import json, os, shutil, subprocess, sys

src, dst = sys.argv[1], sys.argv[2]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "studio", "public", "episodes")
a, b = os.path.join(root, src), os.path.join(root, dst)
os.makedirs(b, exist_ok=True)
for f in ("script.json", "vo.mp3", "words.json"):
    shutil.copy2(os.path.join(a, f), os.path.join(b, f))
spec = json.load(open(os.path.join(b, "script.json"), encoding="utf-8"))
spec["id"] = dst
spec["variant_of"] = src
json.dump(spec, open(os.path.join(b, "script.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "timeline.py"), b], check=True)
