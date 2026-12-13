"""ElevenLabs narration with word timings (used by tools/tts.py when a channel's channel.json asks for it).

channel.json:  "tts": {"provider": "elevenlabs", "voice_id": "...", "voice_name": "Viraj", "model": "eleven_multilingual_v2"}
Key: ELEVENLABS_API_KEY (GitHub secret in the cloud; never printed). If the key is missing, the account has too
few characters left, or the API fails, tts.py falls back to the Edge voice so production never stops.

  python tools/voices/elevenlabs_tts.py --credits     # characters left this month + plan tier
"""
import base64, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

API = "https://api.elevenlabs.io/v1"
PUNCT = "।॥.,!?;:\"'()[]…–—"


class ELError(RuntimeError):
    pass


def key():
    return os.environ.get("ELEVENLABS_API_KEY", "").strip()


def _req(method, path, body=None, timeout=300):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(API + path, data=data, method=method,
                               headers={"xi-api-key": key(), "Content-Type": "application/json", "Accept": "application/json"})
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            return json.loads(resp.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        raise ELError(f"{method} {path.split('?')[0]} -> {e.code}: {e.read()[:300].decode(errors='replace')}") from None


def credits():
    """(characters left this period, tier)."""
    s = _req("GET", "/user/subscription", timeout=60)
    return int(s.get("character_limit", 0)) - int(s.get("character_count", 0)), s.get("tier", "?")


def ensure_voice(voice_id, name):
    """Library voices must be in the account's voices before the API can use them; add it once if needed."""
    try:
        _req("GET", f"/voices/{voice_id}", timeout=60)
        return
    except ELError:
        pass
    q = urllib.parse.quote(name or "")
    found = _req("GET", f"/shared-voices?page_size=30&search={q}", timeout=60).get("voices", [])
    v = next((x for x in found if x.get("voice_id") == voice_id), None)
    if not v:
        raise ELError(f"voice {voice_id} not found in the library")
    _req("POST", f"/voices/add/{v['public_owner_id']}/{voice_id}", {"new_name": name or voice_id}, timeout=60)


def words_from_alignment(al):
    """Character timings -> [{"w", "s", "e"}] split on whitespace, punctuation stripped (like Edge word boundaries)."""
    chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    out, cur, s0, e0 = [], "", None, None
    for c, s, e in zip(chars, st, en):
        if c.isspace():
            if cur.strip(PUNCT):
                out.append({"w": cur.strip(PUNCT), "s": round(s0, 3), "e": round(e0, 3)})
            cur, s0, e0 = "", None, None
            continue
        if s0 is None and c not in PUNCT:
            s0 = s
        if c not in PUNCT:
            e0 = e
        cur += c
    if cur.strip(PUNCT) and s0 is not None:
        out.append({"w": cur.strip(PUNCT), "s": round(s0, 3), "e": round(e0, 3)})
    return out


def synth(text, out_mp3, voice_id, model="eleven_multilingual_v2", voice_name=""):
    """Write the MP3 and return word timings. Raises ELError on any failure."""
    if not key():
        raise ELError("ELEVENLABS_API_KEY not set")
    ensure_voice(voice_id, voice_name)
    if model.startswith("eleven_v3"):
        # v3 reads audio tags ([laughs], [sighs], [whispers]...) for real emotion; stability 0.5 = "Natural"
        # (0.0 "Creative" is more expressive but can drift; 1.0 "Robust" ignores most tags)
        body = {"text": text, "model_id": model, "voice_settings": {"stability": 0.5, "similarity_boost": 0.8}}
    else:
        body = {"text": text, "model_id": model,
                "voice_settings": {"stability": 0.5, "similarity_boost": 0.8, "style": 0.15, "use_speaker_boost": True}}
    last = None
    for attempt in range(3):
        try:
            d = _req("POST", f"/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128", body)
            open(out_mp3, "wb").write(base64.b64decode(d["audio_base64"]))
            al = d.get("normalized_alignment") or d.get("alignment")
            words = words_from_alignment(al)
            if not words:
                raise ELError("no word timings returned")
            return words
        except ELError as e:
            last = e
            if re.search(r"-> 4(?!29)\d\d", str(e)):   # bad key / voice / text: retrying won't help
                break
            time.sleep(10 * (attempt + 1))
    raise last


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
    if "--credits" in sys.argv:
        left, tier = credits(); print(f"{left} characters left ({tier})")
