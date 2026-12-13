"""Blind voice comparison: copy finished episodes and voice each copy with one provider (tools/voices/compare.json).
Same lines, same cues, same pictures, music and effects; only the narration differs. Nothing is uploaded or queued.

  python tools/voices/compare.py prepare elevenlabs     # -> studio/public/episodes/vc_<src>_<provider>, prints ids
  python tools/voices/compare.py collect OUT_DIR        # rendered vc_* videos -> OUT_DIR

AI Awaaz without an API key: put the Studio-made MP3 at tools/voices/compare_audio/<src>.mp3 (Bunty, the tagged
text printed by `python tools/voices/compare.py text aiawaaz`).
"""
import glob, json, os, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
EPS = ROOT / "studio" / "public" / "episodes"
CFG = json.loads((ROOT / "tools" / "voices" / "compare.json").read_text(encoding="utf-8"))
sys.path.insert(0, str(ROOT / "tools"))


def build_spec(src, provider):
    import chanlib
    spec = json.loads((EPS / src / "script.json").read_text(encoding="utf-8"))
    over = CFG["scripts"][src]["tts_lines"]
    spec["tts_lines"] = [over.get(str(i), line) for i, line in enumerate(spec["lines"])]
    pcfg = CFG["providers"][provider]
    spec["tts_override"] = dict(pcfg[spec.get("lang", "en")])
    if pcfg.get("tag_map"):
        spec["tts_override"]["tag_map"] = pcfg["tag_map"]
    spec["channel"] = chanlib.channel_of(src)
    spec.pop("voice_used", None)
    return spec


def prepare(provider):
    ids = []
    for src in CFG["scripts"]:
        spec = build_spec(src, provider)
        new = f"vc_{src}_{provider}"
        dst = EPS / new
        shutil.rmtree(dst, ignore_errors=True)
        dst.mkdir(parents=True)
        for f in ("timeline.json",):
            if (EPS / src / f).exists():
                shutil.copy(EPS / src / f, dst / f)
        spec["id"] = new
        (dst / "script.json").write_text(json.dumps(spec, ensure_ascii=False, indent=2), encoding="utf-8")
        hand = ROOT / "tools" / "voices" / "compare_audio" / f"{src}.mp3"
        if provider == "aiawaaz" and hand.exists():
            shutil.copy(hand, dst / "vo_source.mp3")
        ids.append(new)
    print(" ".join(ids))


def text(provider):
    import tts
    for src in CFG["scripts"]:
        spec = build_spec(src, provider)
        spoken, _ = tts.tagged_text(spec, spec["tts_override"].get("tag_map"))
        print(f"== {src} ({len(spoken)} characters)\n{spoken}\n")


def collect(out):
    os.makedirs(out, exist_ok=True)
    for f in glob.glob(str(ROOT / "channels" / "*" / "videos" / "vc_*" / "vc_*.mp4")):
        if not f.endswith("_raw.mp4"):
            shutil.copy(f, out)
            print("collected", os.path.basename(f))


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
    cmd = sys.argv[1]
    {"prepare": lambda: prepare(sys.argv[2]), "text": lambda: text(sys.argv[2]),
     "collect": lambda: collect(sys.argv[2])}[cmd]()
