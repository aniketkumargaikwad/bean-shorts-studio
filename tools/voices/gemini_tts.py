"""Gemini text-to-speech (Google AI Studio API) for natural Hindi/Hinglish and English narration.

  python tools/voices/gemini_tts.py --list                      # TTS models + voices available to the key
  python tools/voices/gemini_tts.py <out.wav> --voice Charon --style "..." --text "..."

Key: GEMINI_API_KEY (or GOOGLE_API_KEY) from the environment, or from the .env named by GEMINI_ENV_FILE. Never printed.
Output: 24 kHz mono 16-bit WAV.
"""
import base64, json, os, sys, time, urllib.request, wave

API = "https://generativelanguage.googleapis.com/v1beta"


def key():
    env = dict(os.environ)
    f = env.get("GEMINI_ENV_FILE")
    if f and os.path.exists(f):
        for l in open(f, encoding="utf-8"):
            if "=" in l and not l.strip().startswith("#"):
                k, v = l.strip().split("=", 1); env.setdefault(k, v.strip().strip('"').strip("'"))
    k = env.get("GEMINI_API_KEY") or env.get("GOOGLE_API_KEY")
    if not k: raise SystemExit("No GEMINI_API_KEY: add it to this project's .env")
    return k


def req(path, body=None):
    url = f"{API}/{path}{'&' if '?' in path else '?'}key={key()}"
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    try:
        return json.load(urllib.request.urlopen(r, timeout=300))
    except urllib.error.HTTPError as e:
        raise SystemExit(f"Gemini API {e.code}: {e.read()[:400].decode(errors='replace')}")


def list_models():
    out, tok = [], ""
    while True:
        d = req("models?pageSize=200" + (f"&pageToken={tok}" if tok else ""))
        out += [m["name"] for m in d.get("models", []) if "tts" in m["name"].lower() or "audio" in m["name"].lower()]
        tok = d.get("nextPageToken")
        if not tok: return out


def synth(text, out, voice="Charon", style="", model=None):
    model = model or os.environ.get("GEMINI_TTS_MODEL") or "gemini-2.5-flash-preview-tts"
    # the style goes in the system instruction: put in the prompt, some models read it aloud
    body = {"contents": [{"parts": [{"text": text}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
    if style: body["systemInstruction"] = {"parts": [{"text": style}]}
    for attempt in range(4):
        try:
            d = req(f"models/{model.replace('models/', '')}:generateContent", body)
        except SystemExit as e:
            if "Developer instruction is not enabled" in str(e) and "systemInstruction" in body:
                # this model takes no system instruction: give the direction inside the prompt instead
                body.pop("systemInstruction"); body["contents"][0]["parts"][0]["text"] = f"{style}\n\n{text}"
                continue
            raise
        parts = d.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        audio = next((p["inlineData"]["data"] for p in parts if "inlineData" in p), None)
        if audio:
            pcm = base64.b64decode(audio)
            with wave.open(out, "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
            return len(pcm) / 48000
        time.sleep(5 * (attempt + 1))
    raise SystemExit("Gemini returned no audio")


if __name__ == "__main__":
    if "--list" in sys.argv:
        print("\n".join(list_models())); sys.exit()
    a = sys.argv
    out = a[1]
    get = lambda f, d="": a[a.index(f) + 1] if f in a else d
    print(f"{synth(get('--text'), out, get('--voice', 'Charon'), get('--style'), get('--model') or None):.1f}s")
