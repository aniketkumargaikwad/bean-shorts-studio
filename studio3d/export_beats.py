"""Hand the story's calendar to the studio (captions and sounds): studio/src/engine/trough_full_<lang>.json"""
import json
from pathlib import Path

from beats import FPS, Beats, Full

OUT = Path(__file__).resolve().parents[1] / "studio" / "src" / "engine"
for lang in ("en", "hi"):
    a, b = Beats(lang), Full(lang)
    d = dict(words=b.words, f0=b.f0, frames=b.last + 1, start={k: round(v / FPS, 4) for k, v in b.start.items()},
             stop=b.stop, drop=b.drop, rise=b.rise, top=b.top, splash=b.splash, end=b.end, openingEnd=a.end)
    (OUT / f"trough_full_{lang}.json").write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    print(lang, d["frames"], "frames")
