---
name: make-short
description: Produce a finished viral 2D/3D animated explainer short (1080x1920, 30 fps, voiceover, word captions, SFX, music, -14 LUFS) in this repo's Remotion + three.js studio, matching the reference style. Use when the user asks to make/build/render a new short, clip, reel, episode, or video on a topic, or "make N more videos".
---

# make-short

Read `STYLE_GUIDE.md` first — it is the measured spec from the reference videos. Never skip the formula.

## 1. Pick a topic that fits the formula
Good topics have a **visual build-up** and a **surprising payoff**: famous structures/machines ("You have built X"), "how X works" mechanisms (engine, lock, dam, ship), or "In <country>, <absurd true fact>" stories. Verify every number with a web search before writing; never invent facts.

## 2. Write `studio/public/episodes/<id>/script.json`
Copy `episodes/taipei101/script.json` as the template. Rules:
- `lines`: 150–200 words total (≈ 40–50 s). Line 1 = hook (absurd claim or "If you…"), said in < 3 s.
- Chain: "If you… / But… / So you… / This is a <TERM>." Repeat 4–6 times. End with a callback or "Congratulations. You have built <X>."
- Write numbers as words in `lines` (TTS reads them right) and map them back in `caption_replace` ("six hundred and sixty" → "660").
- `shots`: one entry per visual beat, `at` = the first words of the line/phrase where the beat starts (must match narration words exactly, in order). Aim for a beat every 1–3 s.
- `keywords`: words to colour yellow in captions (terms + numbers).
- `lang`: "en" (Andrew voice) or "hi" (Madhur voice; write Hindi in Devanagari).
- `post`: hook_text, caption, hashtags.

## 3. Write the visual: `studio/src/episodes/<id>.tsx`
Copy the structure of `episodes/taipei101.tsx`:
- `camKeys`: one camera pose per shot (pos, look, drift). Camera must ALWAYS drift.
- `Scene` (three.js): build objects from the kit in `engine/World.tsx` (`GroundSection`, `City`, `Trees`, `Mountains`, `Box`, `Frustum`, `Arrow3D`, `Lights`, `CameraRig`). Time every appearance off `S('<shot>').s` or `wordT(tl, '<word>')` — never hard-code seconds.
- Pop-ins use `pop()` (overshoot), drops use `easeIn` + a `thud` sfx, highlights use emissive yellow/red glow.
- 2D layer from `engine/Overlays.tsx`: `Pill` for every named term, `BigText`/`Counter` for every number, `Icon`, `Burst`, `Flash`, `Banner` (hook, first ~5 s only). Keep overlays at y ≈ 0.28–0.36; captions live at y = 0.70.
- `sfx(tl)`: whoosh on every camera move, pop/blip on every overlay, thud on drops, tick on counters, riser → impact on the final reveal.
- Register the module in `studio/src/Root.tsx` `EPISODES`.

## 4. QA before the full render
```
python tools/tts.py studio/public/episodes/<id>
python tools/timeline.py studio/public/episodes/<id>
cd studio && node stills.mjs <id> 1 5 10 15 20 25 30 35 40 45
```
Look at every still: subject visible and unobstructed, overlays not colliding, captions readable, nothing black/empty. Fix, re-render stills.

## 5. Render + master
`bash tools/render_all.sh <id> <id>_hi` → `channels/<channel>/videos/<id>/` (`<id>.mp4`, `thumb.jpg`, `post.json`, `qa/`). The channel is picked by `tools/chanlib.py` (script.json `"channel"`, else language + id suffix). The log at `channels/_shared/render_log.txt` gets loudness and a broken-frame check per video. Look at `qa/sheet.jpg`. New topics also get added to `posting_priority` in each `channel.json`.

Then queue them for YouTube: in `C:\Users\Aniket\Personal projects\Short3DVideo\YTAutomation` (branch `studio-channels`, see its README), run `python tools/enqueue_studio.py`.

## 6. Hindi version (always make one)
Add the episode to `tools/hindi_scripts.py` (natural spoken Hindi in the "अगर तुम…" style; numbers written as words + `caption_replace`), then:
- `shots`: Hindi anchor phrases (2–3 words, unique in order).
- `cues`: every English word the visual passes to `wordT(tl, '<word>')` → its Hindi phrase (grep the .tsx for `wordT(`). Missing cues print `WARNING cue not found`.
- `text`: translations for Banner/Pill/BigText/Icon/Label strings (exact English string as key).
Run `python tools/hindi_scripts.py`, then `python tools/tts.py studio/public/episodes/<id>_hi` and the same QA → `bash tools/render_all.sh <id>_hi`. The `_hi` id reuses the English visual module automatically.

## 7. Audio rules (user feedback 2026-11-23)
- English pace: `rate` +18% (3D) / +22% (2D). Don't go faster; the user found +32–42% too fast.
- Hindi: Microsoft Madhur, sentence-joined with 0.3 s breaths (tts.py does this). ElevenLabs via Higgsfield sounds more human but costs ~2–2.5 credits/video: only with the user's OK.
- Every episode gets a topic ambience bed: add its id to `AMBIENCE` in `engine/Episode.tsx` (beds from `tools/ambience.py`; add a new synth bed if no existing one fits).

## 8. 3D look
Every 3D scene must include `<Look />` inside the ThreeCanvas (IBL reflections, ACES, AO, bloom, vignette). Give big surfaces a `tex` (`soil`, `concrete`, `metal`, `grass`, `wood`, `stone`) on `Box`. Tune per scene with `<Look env exposure bloom />` if a still looks washed out or over-glowing.

## 9. Motion graphics (`studio/src/engine/Motion.tsx`, Remotion 4.0.546)
Use these to keep a pattern interrupt every ~4 s. All take times in seconds on the episode timeline:
- `KineticTitle`: word-by-word slam/rise/pop titles, with `accent` words in yellow.
- `Annotate`: hand-drawn highlight/circle/underline/box/strike around a word (rough-notation).
- `DrawArrow`: an arrow that draws itself along any SVG path.
- `StarBurst`: reveal sparkle. `LightLeak`: cinematic flash. `tr: 'leak'` in Shots2D gives a light-leak cut. Never add a `LightLeak` overlay at a `tr: 'leak'` cut: the two flashes stack into pure-white frames and fail the flash check.
- `Blur`: real motion blur for fast movers. `FitTitle`: one-line auto-sized title. `wobble()`: organic drift.
- `LottieClip`: plays a LottieFiles JSON placed in `studio/public/lottie/`.
- Preview everything: Studio composition `MotionKitDemo`.

For Remotion API questions, load the `remotion-best-practices` skill (official, installed in `.agents/skills`). Its transitions, light-leaks, motion-blur, lottie and text-highlights references apply to our setup.

## 10. Channels
Channel identity, voice, brand and About copy live in `channels/<slug>/channel.json` (see `channels/README.md`). Brand kit: `python tools/brand.py <slug>`. A new language means a new channel folder plus an episode suffix, with no code change.
The daily autopilot (`tools/autopilot.py`, headless prompts in `tools/prompts/`, topic backlog `studio/topics.json`) produces and queues episodes by itself. When making one by hand, mark its topic `done` in `studio/topics.json` so the autopilot doesn't repeat it.

## Notes
- Render is CPU/GPU-heavy on this laptop (MX250): run it in the background.
- Higgsfield connector has very few credits; the pipeline is fully local and free. Only use paid generation if the user approves spend.
