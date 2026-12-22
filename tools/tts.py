"""Narration with word-level timings via Edge neural TTS (free).
Usage: python tools/tts.py <episode_dir>   (reads script.json, writes vo.mp3 + words.json)

Hindi (and any script with "breath": <seconds>) is synthesized sentence by sentence and re-joined with that breath.
English without "breath" keeps one natural pass (the Bean channels' tested pacing).
"""
import asyncio, json, sys, os, re, subprocess, tempfile, time
if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
import numpy as np
import edge_tts

VOICES = {"en": ("en-US-AndrewMultilingualNeural", "+20%"), "hi": ("hi-IN-MadhurNeural", "+22%")}
SR = 24000
# Pause between sentences. Bean channels keep their tested pacing (EN: one pass, HI: 0.3 s).
# The new channels opt in to reference-style breaths with "breath": 0.4 in script.json (2026-12-11).
BREATH = {"hi": 0.3}


async def synth(text, voice, rate, mp3):
    comm = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    words = []
    with open(mp3, "wb") as f:
        async for ch in comm.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append({"w": ch["text"], "s": ch["offset"] / 1e7, "e": (ch["offset"] + ch["duration"]) / 1e7})
    return words


def synth_retry(text, voice, rate, mp3):
    for attempt in range(5):  # the free endpoint occasionally drops a request
        try:
            w = asyncio.run(synth(text, voice, rate, mp3))
            if w: return w
        except Exception as e:
            print("tts retry", attempt + 1, e)
        time.sleep(3 * (attempt + 1))
    raise SystemExit("TTS failed")


def decode(mp3):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", mp3, "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32)


def channel_tts(ep, spec):
    """The channel's "tts" block from channels/<slug>/channel.json ({} if none)."""
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import chanlib
        cfg = dict(chanlib.all_channels()[chanlib.channel_of(os.path.basename(os.path.normpath(ep)))].get("tts") or {})
    except Exception as exc:  # noqa: BLE001
        print("tts: no channel voice settings:", exc)
        cfg = {}
    if (spec or {}).get("tts_override"):  # one episode voiced differently (voice comparisons)
        cfg = dict(spec["tts_override"])
    if (spec or {}).get("_tts_fallback"):  # the AI Awaaz voice failed this run
        cfg = dict(spec["_tts_fallback"])
    return cfg


def script_spelling(words, text):
    """ElevenLabs' timing data sometimes respells a letter (ऑस्ट्रिया came back as oNस्ट्रिया), which breaks
    shot anchors and captions. Keep its timings but put the script's own words back wherever they line up."""
    import difflib
    strip = lambda x: x.strip(",.!?;:\"'()[]…—–-।॥“”‘’")  # \w would also drop Devanagari vowel signs
    key = lambda x: strip(x).lower()
    sw = text.split()
    sm = difflib.SequenceMatcher(None, [key(x) for x in sw], [key(w["w"]) for w in words], autojunk=False)
    fixed = 0
    for op, a0, a1, b0, b1 in sm.get_opcodes():
        if op == "replace" and a1 - a0 == b1 - b0:
            for k in range(a1 - a0):
                words[b0 + k]["w"] = strip(sw[a0 + k]) or words[b0 + k]["w"]
                fixed += 1
    if fixed: print(f"tts: {fixed} word(s) respelled from the script")
    return words


TAG = r"\[[^\]]*\]"


def tagged_text(spec, tag_map=None):
    """The voice-only copy of the lines with audio tags ([laughs], [sighs]...): captions and anchors keep `lines`.
    Per line: the tagged copy if it still matches; otherwise (hinglish.py swapped words) the current line
    with that copy's leading and trailing tags. tag_map renames tags for another provider ({"sighs": "sighing"}).
    Returns (spoken text, set of tag words)."""
    text = " ".join(spec["lines"])
    if len(spec.get("tts_lines") or []) != len(spec["lines"]):
        return text, set()
    norm = lambda x: re.sub(r"\s+", " ", re.sub(TAG, " ", x)).strip()
    out = []
    for line, tl in zip(spec["lines"], spec["tts_lines"]):
        if norm(tl) == norm(line):
            out.append(tl)
        else:
            lead = " ".join(re.findall(rf"^(?:\s*{TAG})+", tl))
            trail = " ".join(re.findall(rf"(?:{TAG}\s*)+$", tl))
            out.append(" ".join(x for x in (lead.strip(), line, trail.strip()) if x))
    spoken = " ".join(out)
    # owner, 21 Dec 2026: upbeat tags only; a calm or slow one ([calm], [serious], [whispers]...) is dropped
    spoken = re.sub(rf"\s*{TAG}", lambda m: m.group(0) if m.group(0).strip()[1:-1].strip().lower() in UPBEAT_TAGS else "",
                    spoken).strip()
    if tag_map:
        spoken = re.sub(TAG, lambda m: "[" + tag_map.get(m.group(0)[1:-1].strip().lower(), m.group(0)[1:-1]) + "]", spoken)
    tags = {w.strip("[]").lower() for t in re.findall(TAG, spoken) for w in t.strip("[]").split()}
    return spoken, tags


UPBEAT_TAGS = {"excited", "amused", "chuckles", "laughs", "happy", "playful", "curious"}  # = tools/voices/check_tags.py


def aiawaaz(ep, spec, out_mp3):
    """AI Awaaz narration: vo_source.mp3 made in AI Awaaz Studio, else the API. Word timings from ElevenLabs'
    forced alignment. Returns True when vo.mp3 + words.json were written."""
    cfg = channel_tts(ep, spec)
    if cfg.get("provider") != "aiawaaz":
        return False
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "voices"))
    import aiawaaz_tts as aia
    text = " ".join(spec["lines"])
    spoken, tags = tagged_text(spec, cfg.get("tag_map"))
    if cfg.get("model", "v2") == "v1":  # V1 has no emotion tags (Studio disables them): send the plain lines
        spoken, tags = text, set()
    src = os.path.join(ep, "vo_source.mp3")
    try:
        if os.path.exists(src):
            how = "made in AI Awaaz Studio"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ac", "1", "-b:a", "192k", out_mp3], check=True)
        elif aia.key():
            how = "AI Awaaz API"
            hdr = aia.synth(spoken, out_mp3, cfg["voice_id"], cfg.get("model", "v2"), cfg.get("language_code", "auto"),
                            float(cfg.get("speed", 1.0)))
            print(f"tts: AI Awaaz cost {hdr.get('Character-Cost', '?')} characters, {hdr.get('Characters-Remaining', '?')} left")
        else:
            how = "AI Awaaz MCP"
            aia.synth_mcp(spoken, out_mp3, cfg["voice_id"], cfg.get("model", "v2"), cfg.get("language_code", "auto"),
                          float(cfg.get("speed", 1.0)))
        words = script_spelling(aia.align(out_mp3, text, spec.get("lang", "en")), text)
    except Exception as exc:  # noqa: BLE001
        print(f"tts: AI Awaaz unavailable ({exc})")
        if cfg.get("fallback"):  # e.g. the ElevenLabs voice; then Edge
            print("tts: using the fallback voice")
            spec["_tts_fallback"] = cfg["fallback"]  # this run only; popped before script.json is written
        return False
    json.dump(words, open(os.path.join(ep, "words.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    spec["voice_used"] = {"provider": "aiawaaz", "voice": cfg.get("voice_name") or cfg["voice_id"], "how": how,
                          "model": cfg.get("model", "v2"), "tags": sorted(tags)}
    json.dump(spec, open(os.path.join(ep, "script.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    dur = words[-1]["e"]
    print(f"{len(words)} words, {dur:.1f}s, {len(words) / dur * 60:.0f} wpm (AI Awaaz {spec['voice_used']['voice']}, {how})")
    return True


def eleven(ep, spec, out_mp3):
    """ElevenLabs narration when the channel asks for it and the account has characters left.
    Returns True when vo.mp3 + words.json were written; False = use the Edge voice instead."""
    cfg = channel_tts(ep, spec)
    if cfg.get("provider") != "elevenlabs" or spec.get("voice_provider") == "edge":
        return False
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "voices"))
    import elevenlabs_tts as el
    text = " ".join(spec["lines"])
    model = cfg.get("model", "eleven_multilingual_v2")
    spoken, tags = text, set()
    if model.startswith("eleven_v3"):
        spoken, tags = tagged_text(spec)
    try:
        left, tier = el.credits()
        if left < len(spoken) + 50:
            print(f"tts: ElevenLabs has {left} characters left, this script needs {len(spoken)}: using the Edge voice")
            return False
        try:
            words = el.synth(spoken, out_mp3, cfg["voice_id"], model, cfg.get("voice_name", ""))
        except Exception as exc:  # noqa: BLE001
            if not model.startswith("eleven_v3"):
                raise
            print(f"tts: {model} failed ({exc}): retrying with eleven_multilingual_v2 without tags")
            spoken, tags, model = text, set(), "eleven_multilingual_v2"
            words = el.synth(spoken, out_mp3, cfg["voice_id"], model, cfg.get("voice_name", ""))
    except Exception as exc:  # noqa: BLE001
        print(f"tts: ElevenLabs unavailable ({exc}): using the Edge voice")
        return False
    if tags:  # tag words come back in the timings like spoken words: drop them, they're never shown
        n = len(words)
        words = [w for w in words if w["w"].strip("[]").lower() not in tags]
        print(f"tts: {n - len(words)} audio-tag word(s) dropped from the timings ({', '.join(sorted(tags))})")
    words = script_spelling(words, text)
    json.dump(words, open(os.path.join(ep, "words.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    spec.pop("_tts_fallback", None)
    spec["voice_used"] = {"provider": "elevenlabs", "voice": cfg.get("voice_name") or cfg["voice_id"], "tier": tier,
                          "model": model, "tags": sorted(tags)}
    json.dump(spec, open(os.path.join(ep, "script.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    dur = words[-1]["e"]
    print(f"{len(words)} words, {dur:.1f}s, {len(words) / dur * 60:.0f} wpm (ElevenLabs {spec['voice_used']['voice']}, {tier}; about {left - len(text)} characters left)")
    return True


def main(ep):
    spec = json.load(open(os.path.join(ep, "script.json"), encoding="utf-8"))
    lang = spec.get("lang", "en")
    if lang == "hi" and spec.get("hinglish", True):
        # everyday Hinglish, not textbook Hindi (user feedback 2026-12-10); rewrites script.json in place
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import hinglish
        if hinglish.main(ep):
            spec = json.load(open(os.path.join(ep, "script.json"), encoding="utf-8"))
    voice, rate = VOICES[lang]
    voice = spec.get("voice", voice); rate = spec.get("rate", rate)
    out_mp3 = os.path.join(ep, "vo.mp3")
    if aiawaaz(ep, spec, out_mp3) or eleven(ep, spec, out_mp3):
        return
    if spec.get("breath") is not None: BREATH[lang] = float(spec["breath"])
    if lang not in BREATH:
        words = synth_retry(" ".join(spec["lines"]), voice, rate, out_mp3)
    else:
        text = " ".join(spec["lines"])
        if lang == "hi": text = text.replace(",", " ")  # Madhur over-pauses at commas
        sents = [s.strip() for s in re.split(r"(?<=[।.?!])\s+", text) if s.strip()]
        pieces, words, cursor = [], [], 0.0
        gap = np.zeros(int(SR * BREATH[lang]), dtype=np.float32)
        with tempfile.TemporaryDirectory() as td:
            for i, s in enumerate(sents):
                mp3 = os.path.join(td, f"s{i}.mp3")
                w = synth_retry(s, voice, rate, mp3)
                pcm = decode(mp3)
                a = max(0, int((w[0]["s"] - 0.04) * SR)); b = min(len(pcm), int((w[-1]["e"] + 0.14) * SR))
                seg = pcm[a:b]
                for x in w: words.append({"w": x["w"], "s": round(cursor + x["s"] - a / SR, 3), "e": round(cursor + x["e"] - a / SR, 3)})
                pieces += [seg, gap]; cursor += len(seg) / SR + len(gap) / SR
        pcm = np.concatenate(pieces[:-1]).astype(np.int16)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "128k", out_mp3], input=pcm.tobytes(), check=True)
    json.dump(words, open(os.path.join(ep, "words.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    dur = words[-1]["e"] if words else 0
    print(f"{len(words)} words, {dur:.1f}s, {len(words) / dur * 60:.0f} wpm")


if __name__ == "__main__":
    main(sys.argv[1])
