"""AI Awaaz narration (https://docs.aiawaaz.io) with word timings.

Audio comes from one of:
  * vo_source.mp3 in the episode folder (made by hand in AI Awaaz Studio: lifetime plans have no API), or
  * the API (POST /v1/text-to-speech/{voice_id}), when AIAWAAZ_API_KEY is set (needs the API add-on plan).
AI Awaaz only gives sentence-level SRT, so word timings come from ElevenLabs' forced alignment
(POST /v1/forced-alignment: the audio + the script text -> exact word start/end).

channel.json / script.json "tts_override":
  {"provider": "aiawaaz", "voice_id": "AIA-58TP-ZDZK-V752", "voice_name": "Bunty", "model": "v2",
   "language_code": "hi-IN", "speed": 1.0}
Keys (never printed): AIAWAAZ_API_KEY, ELEVENLABS_API_KEY.

  python tools/voices/aiawaaz_tts.py --user      # plan, balance and limits of the key
"""
import hashlib, json, os, sys, time, urllib.error, urllib.request, uuid

API = "https://app.aiawaaz.io/api/v1"
EL = "https://api.elevenlabs.io/v1"
PUNCT = "।॥.,!?;:\"'()[]…–—“”‘’"


class AIAError(RuntimeError):
    pass


def key():
    return os.environ.get("AIAWAAZ_API_KEY", "").strip()


def _req(method, path, body=None, accept="application/json", timeout=300):
    data = json.dumps(body).encode() if body is not None else None
    h = {"X-API-Key": key(), "Content-Type": "application/json", "Accept": accept, "User-Agent": "bean-studio/1.0"}
    if body is not None:  # same request again within 24 h = same audio, never charged twice
        h["Idempotency-Key"] = hashlib.sha256(json.dumps(body, sort_keys=True).encode()).hexdigest()[:40]
    r = urllib.request.Request(API + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            return resp.read(), dict(resp.headers)
    except urllib.error.HTTPError as e:
        raise AIAError(f"{method} {path} -> {e.code}: {e.read()[:300].decode(errors='replace')}") from None


def user():
    return json.loads(_req("GET", "/user")[0])


def synth(text, out_mp3, voice_id, model="v2", language_code="auto", speed=1.0):
    """Make the audio through the API. Returns the response headers (Character-Cost, Characters-Remaining)."""
    if not key():
        raise AIAError("AIAWAAZ_API_KEY not set")
    if len(text) > 5000:
        raise AIAError(f"script is {len(text)} characters; one request takes 5,000")
    body = {"text": text, "model_id": model, "language_code": language_code, "speed": speed,
            "output_format": "mp3_44100_192", "title": "bean-studio " + text[:30]}
    last = None
    for attempt in range(3):
        try:
            audio, hdr = _req("POST", f"/text-to-speech/{voice_id}", body, accept="audio/mpeg")
            if len(audio) < 2000:
                raise AIAError(f"tiny answer ({len(audio)} bytes)")
            open(out_mp3, "wb").write(audio)
            return hdr
        except AIAError as e:
            last = e
            if " -> 4" in str(e) and " -> 429" not in str(e):
                break
            time.sleep(10 * (attempt + 1))
    raise last


def align(mp3, text):
    """ElevenLabs forced alignment: [{"w", "s", "e"}] for the words of `text` (no tags) in `mp3`."""
    k = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not k:
        raise AIAError("ELEVENLABS_API_KEY not set (needed for word timings)")
    b = uuid.uuid4().hex
    body = (f"--{b}\r\nContent-Disposition: form-data; name=\"text\"\r\n\r\n{text}\r\n"
            f"--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"vo.mp3\"\r\nContent-Type: audio/mpeg\r\n\r\n"
            ).encode() + open(mp3, "rb").read() + f"\r\n--{b}--\r\n".encode()
    r = urllib.request.Request(EL + "/forced-alignment", data=body, method="POST",
                               headers={"xi-api-key": k, "Content-Type": f"multipart/form-data; boundary={b}"})
    try:
        with urllib.request.urlopen(r, timeout=300) as resp:
            d = json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        raise AIAError(f"forced alignment -> {e.code}: {e.read()[:300].decode(errors='replace')}") from None
    out = []
    for w in d.get("words", []):
        t = w.get("text", "").strip().strip(PUNCT)
        if t:
            out.append({"w": t, "s": round(float(w["start"]), 3), "e": round(float(w["end"]), 3)})
    if not out:
        raise AIAError("forced alignment returned no words")
    print(f"aiawaaz: aligned {len(out)} words (loss {d.get('loss', '?')})")
    return out


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
    if "--user" in sys.argv:
        u = user()
        print(json.dumps({k: v for k, v in u.items() if "key" not in k.lower() or isinstance(v, dict)}, indent=1)[:2000])
