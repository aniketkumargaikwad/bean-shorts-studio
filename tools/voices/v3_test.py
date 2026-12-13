"""Voice test (cloud): speak one finished episode with the channel's ElevenLabs voice and model, using the
episode's tts_lines or a sample from tools/voices/v3_samples.json, on a copy (the episode itself is untouched).

    python tools/voices/v3_test.py elevator_hi OUT_DIR
"""
import json, os, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "tools"))
ep, out = sys.argv[1], Path(sys.argv[2])
src = ROOT / "studio" / "public" / "episodes" / ep
work = out / ep
shutil.rmtree(work, ignore_errors=True)
shutil.copytree(src, work)
spec = json.loads((work / "script.json").read_text(encoding="utf-8"))
if not spec.get("tts_lines"):
    spec["tts_lines"] = json.loads((ROOT / "tools" / "voices" / "v3_samples.json").read_text(encoding="utf-8"))[ep]
(work / "script.json").write_text(json.dumps(spec, ensure_ascii=False, indent=2), encoding="utf-8")
import tts  # noqa: E402
tts.main(str(work))
spec = json.loads((work / "script.json").read_text(encoding="utf-8"))
print("voice_used:", spec.get("voice_used"))
words = json.loads((work / "words.json").read_text(encoding="utf-8"))
print(f"{len(words)} caption words, {words[-1]['e']:.1f} s; first: {' '.join(w['w'] for w in words[:8])}")
