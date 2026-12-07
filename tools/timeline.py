"""Build timeline.json for an episode: shot start times + caption chunks.
Usage: python tools/timeline.py <episode_dir>
"""
import json, os, re, sys

# strip punctuation only (keeps Devanagari vowel signs, which are not \w)
norm = lambda s: re.sub(r"[\s.,!?;:\"()\[\]–—।॥…'’-]", "", s.lower())


def merge_replacements(words, rep):
    keys = sorted(((k.split(), v) for k, v in rep.items()), key=lambda kv: -len(kv[0]))
    out, i = [], 0
    while i < len(words):
        for ks, v in keys:
            seg = words[i:i + len(ks)]
            if len(seg) == len(ks) and [norm(w["w"]) for w in seg] == [norm(k) for k in ks]:
                m = re.search(r"[.,!?;:।]+$", seg[-1]["w"]); tail = m.group(0) if m else ""  # keep trailing punctuation only
                out.append({"w": v + tail, "s": seg[0]["s"], "e": seg[-1]["e"], "num": True})
                i += len(ks); break
        else:
            out.append(dict(words[i])); i += 1
    return out


def roman_words(words, roman):
    """Captions in a second script (Roman Hinglish) for a Devanagari voiceover: each Roman line is spread
    over the spoken time of its Devanagari line, word by word, weighted by word length."""
    out = []
    for li, line in enumerate(roman):
        ws = [w for w in words if w.get("line") == li]
        if not ws: continue
        s0, s1 = ws[0]["s"], ws[-1]["e"]
        rw = line.split(); wt = [len(re.sub(r"[^\w]", "", x)) + 2 for x in rw]; tot = sum(wt); acc = 0
        for x, k in zip(rw, wt):
            a = s0 + (s1 - s0) * acc / tot; acc += k; b = s0 + (s1 - s0) * acc / tot
            out.append({"w": x, "s": round(a, 3), "e": round(b - 0.02, 3), "num": False})
    return out


def find(words, phrase, start):
    ps = [norm(p) for p in phrase.split()]
    for i in range(start, len(words)):
        if [norm(w["w"]) for w in words[i:i + len(ps)]] == ps: return i
    raise ValueError(f"anchor not found: {phrase!r}")


def main(ep):
    spec = json.load(open(os.path.join(ep, "script.json"), encoding="utf-8"))
    words = json.load(open(os.path.join(ep, "words.json"), encoding="utf-8"))
    # attach punctuation from script text (edge-tts strips it) by aligning tokens
    toks = " ".join(spec["lines"]).split()
    line_of = [i for i, l in enumerate(spec["lines"]) for _ in l.split()]  # token index -> line index
    j = 0
    for w in words:
        while j < len(toks) and norm(toks[j]) != norm(w["w"]): j += 1
        if j < len(toks): w["w"] = toks[j]; w["line"] = line_of[j]; j += 1
        else: w["line"] = line_of[-1]
    shots, k = [], 0
    for sh in spec["shots"]:
        k = find(words, sh["at"], k)
        shots.append({**sh, "s": round(words[k]["s"], 3)})
    shots[0]["s"] = 0.0
    end = words[-1]["e"]
    for a, b in zip(shots, shots[1:] + [None]): a["e"] = b["s"] if b else round(end + 1.2, 3)
    kw = {norm(x) for x in spec.get("keywords", [])}
    cw = merge_replacements(words, spec.get("caption_replace", {}))
    if spec.get("captions_roman"):
        cw = roman_words(words, spec["captions_roman"])
    # "caption_mode": "word" = one word on screen at a time; "clean" = up to 3 words / 18 characters
    mode = spec.get("caption_mode", "bean"); per_word = mode == "word"; max_chars = 18 if mode == "clean" else 13
    chunks, cur = [], []
    for i, w in enumerate(cw):
        cur.append(w)
        gap = (cw[i + 1]["s"] - w["e"]) if i + 1 < len(cw) else 9
        text = " ".join(x["w"] for x in cur)
        if per_word or re.search(r"[.,?!:;]$", w["w"]) or len(cur) >= 3 or len(text) >= max_chars or gap > 0.25 or i + 1 == len(cw):
            chunks.append({"s": round(cur[0]["s"], 3),
                           "words": [{"t": x["w"], "hi": bool(x.get("num")) or norm(x["w"]) in kw} for x in cur]})
            cur = []
    for a, b in zip(chunks, chunks[1:] + [None]): a["e"] = b["s"] if b else round(end + 0.4, 3)
    # cues: English trigger word -> times of its (translated) phrase, used by wordT() in the visuals
    cues = {}
    for en, phrase in spec.get("cues", {}).items():
        ps = [norm(p) for p in phrase.split()]; ts = []
        for i in range(len(words)):
            if [norm(w["w"]) for w in words[i:i + len(ps)]] == ps: ts.append(round(words[i]["s"], 3))
        if not ts: print("WARNING cue not found:", en, phrase)
        cues[en.lower()] = ts
    tl = dict(id=spec["id"], duration=round(end + 1.2, 3), shots=shots, captions=chunks, cues=cues, text=spec.get("text", {}), ambience=spec.get("ambience"), format=spec.get("format"),
              words=[{"w": w["w"], "s": round(w["s"], 3), "e": round(w["e"], 3)} for w in words])
    json.dump(tl, open(os.path.join(ep, "timeline.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for s in shots: print(f'{s["s"]:6.2f}-{s["e"]:6.2f}  {s["id"]}')
    print(len(chunks), "caption chunks, duration", tl["duration"])


if __name__ == "__main__":
    main(sys.argv[1])
