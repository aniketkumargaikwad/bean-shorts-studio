# Rebuild, December 2026: from facts-with-cartoons to story-driven premium Shorts

Owner brief (21 Dec 2026): topics are good; script (b) and visuals (d) need a serious fix; audio (c), sync (e) and
subtitles (f) are not good enough; QA (h) did not exist.

## What the 1M+ references do differently (frame-by-frame, 30 fps)

| | References (train trough, sleep/steel balls, dashcam) | Us until now |
|---|---|---|
| Story | A person with a goal, a rival who mocks, evidence against the hero, an everyday analogy, a reversal in numbers, a sting ending | A fact explained |
| Hook frame | A face or mid-action, camera already moving; the odd thing revealed by 2 s (continuous pull-back, or a cut to the crash at 1.6 s) | A title card / question over a static scene |
| Faces | Flat drawn faces on 3D heads that change on the key word (smug -> shouting -> grin within 1.5 s) | 2D faces, few changes |
| World | Real 3D: low sun, night storm, rain, lightning, depth of field, mist, glossy materials | Flat 2D sets |
| Cutting | A cut every ~2.4 s, sub-second cuts at the turn, POV/dashcam/low/x-ray angles, camera never still | Slow shots |
| Explainers | X-ray water tank, ticking tonnage counter, sleep-depth meter, corkboard of ideas | Labels |
| Captions | 1-2 words, bold, white with outline (story refs); premium kinetic style (subtitle ref) | One plain line |

## Built on 21 Dec 2026

- **(d) 3D renderer**: Blender 5.3.1 (official portable build, `C:\Users\Aniket\Tools`), scene built by script:
  `studio3d/blender/trough_preview.py` (world, light, characters, engine, rain, lightning, sparks, spray, one camera
  per shot, cuts on the voice's word times). Faces: `studio3d/blender/faces.py`.
  Preview: `studio3d/out/trough_hi/BeanSamjhaye3D_trough_preview.mp4` (14.1 s, Hindi, 1080x1920).
- **(c) voices**: 10 samples on the Clone Pro plan (`studio3d/voice_samples/`), 2,192 characters used.
- **(f) captions**: `studio/src/engine/KineticCaptions.tsx` (key word punch-in, blur-in support words, both languages).
- **(h) QA**: `tools/video_qa.py` (spec, loudness, black/frozen, dead air, Whisper word check, cut rhythm, hook motion,
  contact sheet). The preview passes everything but two warnings: longest shot 4.7 s; hook carried by motion.
- **(b) script spec**: `tools/prompts/storyteller.md` (hook / lock-in / body / rehook questions / closing / CTA, with
  per-line emotion, energy, push word, pause, face and shot).

## Honest gaps (not yet at reference level)

1. **Models**: the preview uses primitives. The references use detailed models (Victorian engines, interiors,
   cars). Next: CC0 asset libraries (Poly Haven, Kenney, Quaternius, Poly Pizza; all free) + a proper Bean rig.
2. **Render time**: 14 s took 35 min on the laptop's MX250 (5 s/frame). A 50 s Short is ~2 h. GitHub's free cloud
   machines have no GPU, so Blender quality can't run there in time. Owner decision needed (see below).
3. **Pipeline**: the writer, voice, renderer, captions and QA are separate pieces; they are not yet wired into
   the automatic producer (paused since 19 Dec anyway).

## Decision needed: where do 3D Shorts render?

| Option | Cost | Speed per 50 s Short | Notes |
|---|---|---|---|
| This laptop (Blender, as today) | free | ~2 h | laptop must be on; owner said no laptop in production earlier |
| Rented cloud GPU per render (e.g. an RTX-class instance) | roughly a few rupees to tens of rupees per Short | ~5-10 min | fully automatic; needs a paid account the owner sets up |
| Stay on GitHub (three.js, lighter look) | free | ~30-60 min | far from the reference look |
