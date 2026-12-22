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


# ------------------------------------------------------------------ the rest of the story, after the opening (frames go on counting)
# word numbers count from the first word after the opening; "+x" shifts are seconds
_FULL = {
    "en": dict(file="en_brian_v2_full", opening=28, f0=454, end=42.45,
               stop=5, tank=6, think=(12, -.18), idea=(19, -.12), scoop=(22, -.18), drop=28, tank_cut=(32, -.10), rise=33, top=37,
               cheer=(39, -.14), never=(44, -.10), mockers=(49, -.18), splash=50, away=(53, -.12), respect=(60, -.10)),
    "hi": dict(file="hi_bunty_v2_full", opening=37, f0=541, end=46.80,
               stop=8, tank=9, think=(17, -.18), idea=(20, -.12), scoop=(26, -.18), drop=33, tank_cut=(36, -.10), rise=37, top=41,
               cheer=(45, -.14), never=(51, -.10), mockers=(56, -.18), splash=58, away=(62, -.12), respect=(70, -.10)),
}
SHOTS = ("station", "tank", "think", "idea", "scoop", "tank_cut", "cheer", "never", "mockers", "away", "respect")


class Full:
    """Beats of the second part. Shot starts are on whole frames; everything else is in seconds of the whole video."""

    def __init__(self, lang):
        b = _FULL[lang]
        self.words = json.loads((Path(__file__).resolve().parent / "voice_samples" / f"{b['file']}.whisper.json").read_text(encoding="utf-8"))
        new = self.words[b["opening"]:]

        def at(k):
            v = b[k]
            return new[v]["s"] if isinstance(v, int) else new[v[0]]["s"] + v[1]
        self.f0, self.end, self.last = b["f0"], b["end"], F(b["end"])
        self.start = {"station": b["f0"], **{k: F(at(k)) for k in SHOTS[1:]}}
        f = [self.start[k] for k in SHOTS] + [self.last + 1]
        self.span = {k: (a, z) for k, a, z in zip(SHOTS, f, f[1:])}         # first frame, first frame after it
        self.stop, self.drop, self.rise, self.top, self.splash = (at(k) for k in ("stop", "drop", "rise", "top", "splash"))

    def shot(self, fr):
        return next((k for k in reversed(SHOTS) if fr >= self.start[k]), SHOTS[0])


if __name__ == "__main__":      # python studio3d/beats.py <lang> <1|2>  -> first and last frame of that part
    import sys
    lang_, part = sys.argv[1], sys.argv[2]
    full = Full(lang_)
    print(*((0, full.f0 - 1) if part == "1" else (full.f0, full.last)))
