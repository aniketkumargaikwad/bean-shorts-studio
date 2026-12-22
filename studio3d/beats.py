"""Beats of the water-trough Short: which spoken word each cut, blow, laugh and smile lands on (indices into the Whisper word list).
Shared by the Blender scene (blender/trough_v2.py) and the drawn cast (cast2d/anim.py), so both always agree."""
import json
from pathlib import Path

FPS = 30
_B = {
    "hi": dict(file="hi_bunty_v2_cut", end=18.0, s2=7, s3=13, s3b=17, storm=19, head=21, s5=23, s6=30, hits=[1, 3, 4, 7, 11, 12, 13],
               laugh=15, porter=14, proud=28),
    "en": dict(file="en_brian_v2_cut", end=15.1, s2=7, s3=11, s3b=14, storm=16, head=18, s5=20, s6=25, hits=[1, 3, 4, 7, 8, 11],
               laugh=13, porter=12, proud=22),
}


class Beats:
    def __init__(self, lang):
        b = _B[lang]
        words = json.loads((Path(__file__).resolve().parent / "voice_samples" / f"{b['file']}.whisper.json").read_text(encoding="utf-8"))
        w = lambda i, k="s": words[i][k]
        self.words, self.end = words, b["end"]
        self.s2 = w(b["s2"])                # "लोहे" / "iron": the trough glide
        self.s3 = w(b["s3"], "e") + .2      # after the first sentence: the mockers
        self.s3b = w(b["s3b"])              # "पागल" / "He's": laughing close-up
        self.storm = w(b["storm"])          # "पर" / "But": the storm
        self.head = w(b["head"])            # "तूफ़ानी" / "stormy": the engine rushes in
        self.s5 = w(b["s5"])                # "इसी नाली ने" / "that trough": the scoop drops
        self.s6 = w(b["s6"])                # "सबसे" / "fastest": the ganger's face as the mail thunders past
        self.hits = [F(w(i)) / FPS for i in b["hits"]]      # on a whole frame, so hammer, sparks and flash land together
        self.laugh, self.porter, self.proud = w(b["laugh"]), w(b["porter"]), w(b["proud"])


def F(t):
    return int(round(t * FPS))
