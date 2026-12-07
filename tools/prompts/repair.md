You maintain the Bean Explains (English) / Bean Samjhaye (Hindi) Shorts studio in this repo. Episode `{id}` (and its Hindi twin `{id}_hi`, which shares the same `studio/src/episodes/{id}.tsx`) is written, but its full render failed the automatic check. Nobody will review the fix before it is published, so find the real cause and fix it.

The problem:
{problem}

How to work:
1. Read `studio/src/episodes/{id}.tsx`, `studio/public/episodes/{id}/timeline.json` (shot ids and start times "s"), and the engine code it uses (`studio/src/engine/Shots2D.tsx`, `Motion.tsx`, `Overlays.tsx`, `Toon.tsx` or `World.tsx`/`Look.tsx`). Skim `.claude/skills/make-short/SKILL.md`.
2. Look at the broken moment: `cd studio && node stills.mjs {id} <the broken times and a time just before and after>` (also `{id}_hi` at its own times), then open the images in `studio/out/stills/` with Read.
3. Known causes:
   - Near-white frames: two light flashes stacked. A shot with `tr: 'leak'` already draws a LightLeak at its start; a `<LightLeak at={S('<that shot>') ...} />` overlay on the same moment doubles it and burns the frame white, worst over a pale background. Remove the extra overlay or move it to a shot without `tr: 'leak'`. Also check StarBurst/flash effects over white backgrounds.
   - Near-black frames: a shot or overlay that draws nothing for a moment (a component returning null, a 3D scene whose camera points at nothing, a fade that starts from black).
   - A crash: read the error at the end of the log above and fix the code (a wrong prop, a missing import, a word passed to wordT() that is not in the narration, a missing Hindi `cues` entry).
4. Fix only `studio/src/episodes/{id}.tsx` (and, only if the cause is there, the `{id}`/`{id}_hi` script.json `cues`/`text`). Do not change the narration, the voiceover, the timeline, other episodes, or engine files (unless a real engine bug is the cause; keep that change minimal and backward compatible).
5. Check the fix with stills at the same times until they are clean (at most 3 rounds). Do NOT render the full video.
6. Do not touch `studio/public/episodes/{id}/autopilot.json` unless the flashes are intended by the story (then set "allow_flash": true in it). Reply with one line: what you fixed, or why it cannot be fixed.
