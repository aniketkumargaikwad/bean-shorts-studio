# Viral Shorts Style Guide (derived from 9 reference videos, analyzed frame-by-frame at 30 FPS)

Raw analysis lives in `analysis/out/` (contact sheets every 0.5 s, every shot, first 90 frames, stats JSON, transcripts).

## 1. The one formula every reference uses
All 9 clips — 2D and 3D, English and Hindi — use the same narration engine:

**Second-person problem → solution chain.** "If you …" → "But …" → "So you …" → "This is a **[TERM]**." → repeat → payoff.

| Ref | Hook (first line, < 3 s) | Ending |
|---|---|---|
| 2D_1 | "In Japan, houses are free, yet millions of them are just sitting empty." | twist explanation |
| 2D_2 | "If you fall asleep holding two steel balls, you might wake up a genius." | callback to the hook ("holding the idea instead of the balls") |
| 2D_3 | "In Japan, you can hire movers to make you vanish by morning." | dark twist (driver vanished the same way) |
| 2D_4 | "If you dig a hole in the dry Gujarat ground until you hit water, you have a well." | "Congratulations! You have built Rani Ki Vav." |
| 3D_2/3/4/5 (Hindi) | "If you throw a burning firecracker into an iron box…" / "Have you ever wondered why a 1000-ton ship doesn't sink?" | "…this is how an engine works" |

Rules:
- Hook = an absurd-but-true claim OR an "If you…" action, said in the first 2.5 s, with the visual already moving on frame 0 (no logo, no intro).
- Use "You see," / "But here's the weird part." / "So you…" as pacing hinges every 8–12 s.
- Name each solution as it appears ("This is a retaining wall.") — viewers feel they learned a word.
- End on a callback / title reveal that loops visually into frame 0 (rewatch = retention).
- Length 30–66 s. Narration speed **240–260 wpm** (fast). No dead air > 0.3 s.

## 2. Edit rhythm (measured)
- Dense 2D explainers: median shot 1.0 s, new visual idea every 0.5–1.5 s (2D_1: 65 shots / 66 s).
- 3D build-up explainers: fewer hard cuts (6–9 per 40 s) but the **camera never stops moving** and something is added/changed every 1–2 s (piece drops in, layer appears, arrow animates).
- Transitions: hard cuts, ~10–15 frame crossfades, quick push-ins. No fancy wipes.
- Constant slow push-in / orbit on every shot (≈ 3–8 % scale per shot).
- Pop-ins: props scale 0 → 115 % → 100 % in ~5 frames, with white impact lines / flash, sometimes 2–4 frame screen shake.

## 3. Captions
- 1–3 words at a time, centred, at ~70 % of frame height (below the subject's face).
- Bold rounded sans (Montserrat/Poppins ExtraBold look), white with soft dark shadow, ~6 % of frame width font size.
- Key nouns/numbers in **yellow (#FFC83D)** (2D_4: "**28 metres** down", "**500** gods").
- Terms get a yellow pill label in the scene ("STEPWELL", "RETAINING WALL") + big yellow 3D numbers ("28 M", "600 YEARS").

## 4. Visual languages
**2D/2.5D "weird facts" (2D_1–3):** round-head bean characters with stick limbs, dot eyes + expressive brows; stylized low-poly rooms/worlds, warm cinematic lighting; props: stamps (SCAM / REAL ✔, red ✕), rolling counters, calendars, documents with red circles, "!" "?" icons over heads.

**3D build-up (2D_4, 3D_3, 3D_5):** cross-section ground layers or clean studio/blueprint-grid floor + sky; object assembles piece by piece; parts under stress highlighted solid red/yellow; fluids colour-coded (green = air/water flow, orange = fire); measurement lines with big yellow numbers; red title banner on top (3D_5).

**AI cutaway (3D_1, 3D_4):** dark studio grey, photoreal object sliced open, neon-green flow arrows, blue glowing outlines. (Needs paid gen-AI credits; local engine imitates with emissive arrows/outlines.)

## 5. Audio
- Voice: confident, fast, warm male narrator. EN: `en-US-AndrewMultilingualNeural` +30 %. HI: `hi-IN-MadhurNeural` +20 %.
- Light music bed under voice (−20 dB below VO), SFX on every pop (pop/blip), drop (thud), transition (whoosh), reveal (riser + impact), counters (ticks).
- Master loudness: **−14 LUFS integrated** (all 9 refs measure −14.1 to −14.3).

## 6. Format
- 1080×1920, 30 fps, H.264 high, AAC 192k. Keep captions/labels inside the safe zone (top 12 %, bottom 20 %, right 15 % are covered by platform UI).
