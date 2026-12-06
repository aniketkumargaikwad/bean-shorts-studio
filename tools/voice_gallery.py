"""Record every free Edge voice usable by the pipeline reading the same lines, and build a self-contained
listening page: channels/_shared/voice_samples/free_voices.html (audio embedded, works offline).
"""
import asyncio, base64, os, html
import edge_tts

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "channels", "_shared", "voice_samples", "free")
os.makedirs(ROOT, exist_ok=True)

HI_TEXT = "अगर तुम्हारी लिफ्ट की केबल टूट जाए, तो तुम नीचे नहीं गिरोगे। जानते हो क्यों? अठारह सौ पचास के दशक में, लिफ्ट एक ही रस्सी से लटकती थी।"
EN_TEXT = "If your elevator cable snaps, you won't fall. Here's why. In the eighteen fifties, elevators hung from a single rope. If it broke, you dropped."

HINDI = [  # native Hindi voices + multilingual voices that can speak Hindi
    ("hi-IN-MadhurNeural", "Madhur", "Male", "Native Hindi · used in your Hindi videos now"),
    ("hi-IN-SwaraNeural", "Swara", "Female", "Native Hindi"),
    ("en-US-AndrewMultilingualNeural", "Andrew (multilingual)", "Male", "Warm, confident · speaks Hindi with a slight accent"),
    ("en-US-BrianMultilingualNeural", "Brian (multilingual)", "Male", "Casual, sincere"),
    ("en-AU-WilliamMultilingualNeural", "William (multilingual)", "Male", "Friendly"),
    ("fr-FR-RemyMultilingualNeural", "Remy (multilingual)", "Male", "Friendly"),
    ("it-IT-GiuseppeMultilingualNeural", "Giuseppe (multilingual)", "Male", "Friendly"),
    ("ko-KR-HyunsuMultilingualNeural", "Hyunsu (multilingual)", "Male", "Friendly"),
    ("en-US-AvaMultilingualNeural", "Ava (multilingual)", "Female", "Expressive, caring"),
    ("en-US-EmmaMultilingualNeural", "Emma (multilingual)", "Female", "Cheerful, clear"),
    ("fr-FR-VivienneMultilingualNeural", "Vivienne (multilingual)", "Female", "Friendly"),
    ("pt-BR-ThalitaMultilingualNeural", "Thalita (multilingual)", "Female", "Friendly"),
]
ENGLISH = [
    ("en-US-AndrewMultilingualNeural", "Andrew (US)", "Male", "Warm, confident · used in your English videos now"),
    ("en-US-AndrewNeural", "Andrew classic (US)", "Male", "Warm, confident"),
    ("en-US-BrianMultilingualNeural", "Brian (US)", "Male", "Approachable, casual"),
    ("en-US-GuyNeural", "Guy (US)", "Male", "Passionate, news-style"),
    ("en-US-ChristopherNeural", "Christopher (US)", "Male", "Reliable, authoritative"),
    ("en-US-EricNeural", "Eric (US)", "Male", "Rational"),
    ("en-US-RogerNeural", "Roger (US)", "Male", "Lively"),
    ("en-US-SteffanNeural", "Steffan (US)", "Male", "Rational"),
    ("en-GB-RyanNeural", "Ryan (UK)", "Male", "British"),
    ("en-GB-ThomasNeural", "Thomas (UK)", "Male", "British"),
    ("en-AU-WilliamMultilingualNeural", "William (Australia)", "Male", "Australian"),
    ("en-IN-PrabhatNeural", "Prabhat (India)", "Male", "Indian English"),
    ("en-US-AvaMultilingualNeural", "Ava (US)", "Female", "Expressive, caring"),
    ("en-US-EmmaMultilingualNeural", "Emma (US)", "Female", "Cheerful, clear"),
    ("en-US-JennyNeural", "Jenny (US)", "Female", "Friendly"),
    ("en-US-AriaNeural", "Aria (US)", "Female", "Positive, confident"),
    ("en-US-MichelleNeural", "Michelle (US)", "Female", "Friendly"),
    ("en-GB-SoniaNeural", "Sonia (UK)", "Female", "British"),
    ("en-GB-LibbyNeural", "Libby (UK)", "Female", "British"),
    ("en-AU-NatashaNeural", "Natasha (Australia)", "Female", "Australian"),
    ("en-IN-NeerjaExpressiveNeural", "Neerja Expressive (India)", "Female", "Indian English, expressive"),
]


async def rec(voice, text, rate, path):
    for attempt in range(4):
        try:
            await edge_tts.Communicate(text, voice, rate=rate).save(path)
            if os.path.getsize(path) > 2000: return True
        except Exception as e:
            print("retry", voice, e)
        await asyncio.sleep(2 + attempt * 2)
    return False


async def main():
    rows = {"hi": [], "en": []}
    for lang, voices, text, rate in (("hi", HINDI, HI_TEXT, "+22%"), ("en", ENGLISH, EN_TEXT, "+18%")):
        for vid, name, gender, note in voices:
            path = os.path.join(ROOT, f"{lang}_{vid}.mp3")
            ok = await rec(vid, text, rate, path)
            print(lang, vid, "ok" if ok else "FAILED")
            if ok: rows[lang].append((vid, name, gender, note, base64.b64encode(open(path, "rb").read()).decode()))
    card = lambda r, lang: f"""<div class="card{' current' if 'used in' in r[3] else ''}"><div class="top"><span class="name">{html.escape(r[1])}</span><span class="g">{r[2]}</span></div>
<div class="note">{html.escape(r[3])}</div><audio controls preload="none" src="data:audio/mpeg;base64,{r[4]}"></audio><code>{r[0]}</code></div>"""
    page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Free Voice Gallery</title>
<style>:root{{--bg:#f6f4ef;--card:#fff;--ink:#1d1d22;--muted:#6b6b72;--acc:#e3262b;--line:#e4e0d8}}
@media (prefers-color-scheme:dark){{:root{{--bg:#141417;--card:#1f1f24;--ink:#f2f2f4;--muted:#a0a0a8;--line:#2e2e35}}}}
body{{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,-apple-system,Segoe UI,sans-serif}}main{{max-width:1100px;margin:0 auto;padding:24px 16px 60px}}
h1{{font-size:26px;margin:0 0 6px}}h2{{margin:34px 0 4px;font-size:19px}}p{{color:var(--muted);margin:4px 0}}blockquote{{margin:8px 0 14px;padding:10px 14px;background:var(--card);border-left:4px solid var(--acc);border-radius:6px}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}}.card{{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px}}
.card.current{{border:2px solid var(--acc)}}.top{{display:flex;justify-content:space-between;align-items:baseline}}.name{{font-weight:700}}.g{{font-size:12px;color:var(--muted)}}
.note{{font-size:13px;color:var(--muted);margin:2px 0 8px;min-height:2.6em}}audio{{width:100%}}code{{display:block;font-size:11px;color:var(--muted);margin-top:6px;word-break:break-all}}</style></head>
<body><main><h1>Free voice gallery</h1><p>Every free Microsoft neural voice your pipeline can use, reading the same lines at the exact speed your videos use. The voice your videos use now has a red border. Tell Claude the name (or the code under it) to switch.</p>
<h2>Hindi narration ({len(rows['hi'])} voices)</h2><blockquote lang="hi">{html.escape(HI_TEXT)}</blockquote><div class="grid">{''.join(card(r, 'hi') for r in rows['hi'])}</div>
<h2>English narration ({len(rows['en'])} voices)</h2><blockquote>{html.escape(EN_TEXT)}</blockquote><div class="grid">{''.join(card(r, 'en') for r in rows['en'])}</div>
<p style="margin-top:30px">Full Microsoft catalogue (needs a free Microsoft/Azure sign-in, and includes paid-only voices): speech.microsoft.com/portal/voicegallery</p></main></body></html>"""
    out = os.path.join(ROOT, "..", "free_voices.html")
    open(out, "w", encoding="utf-8").write(page)
    print("page:", os.path.abspath(out))


asyncio.run(main())
