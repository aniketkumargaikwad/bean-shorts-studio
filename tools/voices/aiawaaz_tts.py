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
from types import SimpleNamespace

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


def synth_mcp(text, out_mp3, voice_id, model="v2", language_code="auto", speed=1.0):
    """Make the audio through the MCP server (lifetime plans include it; key AIAWAAZ_MCP_KEY).
    The text-to-speech tool and its argument names are found from the server's tool list."""
    import base64, re
    from aiawaaz_mcp import Client
    c = Client()
    tools = c.tools()
    tts = next((t for t in tools if re.search(r"text.?to.?speech|tts|speech|voice.?over", t["name"], re.I)
                and not re.search(r"stream|dialog|list|history|clone|design", t["name"], re.I)), None)
    if not tts:
        raise AIAError("no text-to-speech tool on the MCP server: " + ", ".join(t["name"] for t in tools))
    props = (tts.get("inputSchema") or {}).get("properties", {})
    want = {"text": text, "voice_id": voice_id, "model_id": model, "model": model, "language_code": language_code,
            "language": language_code, "speed": speed, "output_format": "mp3_44100_192"}
    args = {k: v for k, v in want.items() if k in props}
    for k in props:  # voice / script under other names
        if k not in args and re.search(r"voice", k, re.I): args[k] = voice_id
        if k not in args and re.search(r"script|input|prompt", k, re.I): args[k] = text
    r = c.call(tts["name"], args)
    blobs, urls = [], []
    for item in r.get("content", []) + [r.get("structuredContent") or {}]:
        if item.get("type") == "audio" and item.get("data"):
            blobs.append(base64.b64decode(item["data"]))
        res = item.get("resource") or {}
        if res.get("blob"):
            blobs.append(base64.b64decode(res["blob"]))
        for v in [item.get("text", ""), item.get("uri", ""), res.get("uri", ""), json.dumps(item)]:
            urls += re.findall(r"https://[^\s\"')\]]+", v or "")
    if not blobs:
        for u in dict.fromkeys(urls):
            if re.search(r"\.(mp3|wav)|audio|download", u, re.I):
                req = urllib.request.Request(u, headers={"User-Agent": "bean-studio/1.0", "Authorization": "Bearer " + c.key})
                try:
                    with urllib.request.urlopen(req, timeout=300) as resp:
                        data = resp.read()
                except urllib.error.HTTPError:
                    with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "bean-studio/1.0"}), timeout=300) as resp:
                        data = resp.read()
                if len(data) > 2000:
                    blobs.append(data); break
    if not blobs:
        raise AIAError(f"{tts['name']} returned no audio: " + json.dumps(r)[:400])
    tmp = out_mp3 + ".src"
    open(tmp, "wb").write(blobs[0])
    import subprocess
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-ac", "1", "-b:a", "192k", out_mp3], check=True)
    os.remove(tmp)
    return {"tool": tts["name"]}


def align(mp3, text, lang="hi"):
    """Word timings for `text` in `mp3`: ElevenLabs forced alignment, else Whisper (free, local)."""
    try:
        return align_eleven(mp3, text)
    except AIAError as e:
        print(f"aiawaaz: {e}; using Whisper alignment instead")
        return align_whisper(mp3, text, lang)


# Whisper's Hindi spelling drifts (प्रफेसर / प्रोफेसर, वफ़दारी / वफ़ादारी): compare letters loosely
_DROP = set("़ंँः्।॥")
_FOLD = str.maketrans({"ी": "ि", "ू": "ु", "ई": "इ", "ऊ": "उ", "ौ": "ो", "ै": "े", "ऐ": "ए", "औ": "ओ", "ा": "",
                       "ढ": "ड", "ठ": "ट", "थ": "त", "ध": "द", "भ": "ब", "फ": "प", "छ": "च",
                       "झ": "ज", "घ": "ग", "ख": "क", "ष": "स", "श": "स", "ण": "न"})


def _clean(ch):
    return (ch.isalnum() or 0x0900 <= ord(ch) <= 0x097F) and ch not in _DROP


def _letters(word):
    return [c for c in word.lower().translate(_FOLD) if _clean(c)]


def lcs_pairs(a, b):
    """Index pairs of an optimal longest common subsequence of two letter lists (dynamic programming)."""
    n, m = len(a), len(b)
    prev = [0] * (m + 1)
    rows = []
    for i in range(n):
        cur = [0] * (m + 1)
        ai = a[i]
        for j in range(m):
            cur[j + 1] = prev[j] + 1 if ai == b[j] else (prev[j + 1] if prev[j + 1] >= cur[j] else cur[j])
        rows.append(cur)
        prev = cur
    pairs, i, j = [], n, m
    L = lambda r, c: rows[r - 1][c] if r > 0 else 0   # LCS length of a[:r], b[:c]
    while i > 0 and j > 0:
        if a[i - 1] == b[j - 1]:
            pairs.append((i - 1, j - 1)); i -= 1; j -= 1
        elif L(i - 1, j) >= L(i, j - 1):
            i -= 1
        else:
            j -= 1
    return pairs[::-1]


def _windows(mp3, sr=16000):
    """The voice in pieces of 9 to 13 s, cut at the quietest moment: [(start in seconds, samples)]."""
    import numpy as np
    from faster_whisper.audio import decode_audio
    x, a, out = decode_audio(mp3, sampling_rate=sr), 0, []
    while len(x) - a > 13 * sr:
        z = x[a + 9 * sr:a + 13 * sr]; n = sr // 10
        a2 = a + 9 * sr + (int(np.argmin([np.abs(z[k:k + n]).mean() for k in range(0, len(z) - n, n // 2)])) * (n // 2)) + n // 2
        out.append((a / sr, x[a:a2])); a = a2
    return out + [(a / sr, x[a:])]


def align_whisper(mp3, text, lang="hi"):
    """Whisper word timestamps, then a letter-by-letter match of its transcript to the script: each script word
    starts at the time of its first matched letter; words with no match share the gap between their neighbours by
    length. Whisper sometimes skips a stretch (13 Dec: the first 26 s of a Hindi clip when the prompt was long),
    so it tries a few settings and keeps the best match."""
    from faster_whisper import WhisperModel
    model = WhisperModel(os.environ.get("WHISPER_MODEL", "small"), device="cpu", compute_type="int8")
    best = None
    # cloud test 13 Dec (Hachiko, Hindi): no carry-over 92%, short prompt 75%, plain 68%
    tries = [dict(condition_on_previous_text=False), dict(initial_prompt=text[:120]),
             dict(vad_filter=True, condition_on_previous_text=False), dict()]
    # 25 Dec: on 'sandtrain' every whole-clip try lost part of the voice (57% at best), so short pieces go first
    for k, opts in enumerate([None] + tries):
        if opts is None:
            segs = []
            for t0, part in _windows(mp3):
                for sg in model.transcribe(part, language=lang, word_timestamps=True, beam_size=5, condition_on_previous_text=False)[0]:
                    segs.append(SimpleNamespace(start=sg.start + t0, end=sg.end + t0, text=sg.text, words=[
                        SimpleNamespace(word=w.word, start=w.start + t0, end=w.end + t0) for w in sg.words or []]))
        else:
            segs = list(model.transcribe(mp3, language=lang, word_timestamps=True, beam_size=5, **opts)[0])
        if os.environ.get("WHISPER_DEBUG"):
            for sg in segs:
                print(f"  whisper[{k}] {sg.start:5.1f}-{sg.end:5.1f} {sg.text}")
        hw = [w for sg in segs for w in (sg.words or [])]
        if not hw:
            continue
        try:
            out, matched = _match(hw, text)
        except AIAError:
            continue
        print(f"aiawaaz: Whisper try {k}: {matched:.0%} of the script's letters matched")
        if best is None or matched > best[1]:
            best = (out, matched)
        if matched >= 0.8:
            break
    if best is None:
        raise AIAError("whisper heard no words")
    out, matched = best
    print(f"aiawaaz: Whisper alignment, {matched:.0%} of the script's letters matched, {len(out)} words")
    if matched < 0.6:
        raise AIAError(f"Whisper alignment too weak ({matched:.0%} matched)")
    return out


def _match(hw, text):
    # letters of the transcript, each with a time (interpolated inside its word)
    hc, ht = [], []
    for w in hw:
        letters = _letters(w.word)
        for k, c in enumerate(letters):
            hc.append(c); ht.append(w.start + (w.end - w.start) * k / max(1, len(letters)))
    sw = [x for x in text.split() if x.strip(PUNCT)]
    sc, owner = [], []
    for i, x in enumerate(sw):
        for c in _letters(x):
            sc.append(c); owner.append(i)
    t = [None] * len(sc)
    for a, b in lcs_pairs(sc, hc):
        t[a] = ht[b]
    matched = sum(v is not None for v in t) / max(1, len(t))
    starts = [None] * len(sw)
    for j, i in enumerate(owner):
        if starts[i] is None and t[j] is not None:
            starts[i] = t[j]
    end_all = hw[-1].end
    # fill gaps: share the time between known neighbours by word length; keep starts increasing
    known = [i for i, v in enumerate(starts) if v is not None]
    if not known:
        raise AIAError("could not line up the transcript with the script")
    first = known[0]
    for i in range(first):
        starts[i] = starts[first] * i / max(1, first)
    for a, b in zip(known, known[1:] + [len(sw)]):
        t0 = starts[a]; t1 = starts[b] if b < len(sw) else end_all
        span = sw[a:b]; L = sum(len(x) for x in span) or 1; acc = 0
        for k, x in enumerate(span):
            if k: starts[a + k] = t0 + (t1 - t0) * acc / L
            acc += len(x)
    for i in range(1, len(starts)):
        starts[i] = max(starts[i], starts[i - 1] + 0.05)
    out = []
    for i, x in enumerate(sw):
        e = starts[i + 1] - 0.02 if i + 1 < len(sw) else end_all
        out.append({"w": x.strip(PUNCT), "s": round(float(starts[i]), 3), "e": round(float(max(e, starts[i] + 0.05)), 3)})
    return out, matched


def align_eleven(mp3, text):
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
    if "--align" in sys.argv:  # python aiawaaz_tts.py --align audio.mp3 script.json
        i = sys.argv.index("--align")
        spec = json.load(open(sys.argv[i + 2], encoding="utf-8"))
        align_whisper(sys.argv[i + 1], " ".join(spec["lines"]), spec.get("lang", "hi"))
    if "--user" in sys.argv:
        u = user()
        print(json.dumps({k: v for k, v in u.items() if "key" not in k.lower() or isinstance(v, dict)}, indent=1)[:2000])
