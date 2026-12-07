# Bean Shorts Studio

Fully automatic 2D/3D animated explainer Shorts for **Bean Explains** (English) and **Bean Samjhaye** (Hindi).
Everything runs in the cloud on GitHub Actions. No laptop and no person is involved.

## How it runs
```
produce.yml (GitHub Actions, 06:47 + 14:47 + 22:47 IST, one topic a run, ~3 h)
  ├─ counts Shorts waiting in Drive StudioShorts/<channel>/queue/  → stops if ≥ 5 days are stocked
  ├─ research new topics (Claude + web search)        tools/prompts/research.md
  ├─ write + fact-check EN and HI episode (Claude)     tools/prompts/author.md
  ├─ voice (Edge TTS) → render (Remotion, three.js) → master (−14 LUFS) → QA (broken-frame check)
  └─ upload <ep>.mp4 / .jpg / .post.json to Drive, commit the episode sources here
YTAutomation tick (hourly, private repo)
  └─ picks the new videos up from Drive → posts them on YouTube + Instagram at the slots → dashboard
```
- **Run it now:** Actions → *produce* → Run workflow (force = 1 makes one episode even if the queue is full).
- **Results:** the dashboard's Pipeline page (lines starting with "cloud studio"), and each run's logs + QA
  sheets under Actions → the run → Artifacts.
- **Secrets** (Settings → Secrets → Actions): `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`) and
  `RCLONE_CONF` (the Google Drive rclone config). The AI writer never sees the Drive login or the push token.
- **Settings** (env in `.github/workflows/produce.yml`): `PER_DAY` (Shorts per channel per day), `TARGET_DAYS`
  (days of stock to keep), `MAX_TOPICS` (episodes per run), `RENDER_TIMEOUT` (seconds per video).
- A written episode whose render fails stays `authored` in `studio/topics.json` and is rendered again
  without re-writing it (up to `RENDER_TRIES` renders). When the check finds the episode itself at fault
  (white/black frames, a crash in its code), Claude first repairs it from the problem
  (`tools/prompts/repair.md`), in the same run if there is time, otherwise in the next.

## Make a video by hand (optional)
- Ask Claude Code "make a short about <topic>" (project skill `.claude/skills/make-short`), or
- `bash tools/render_all.sh <episode_id>` → `channels/<channel>/videos/<id>/` (mp4, thumb, post.json, QA)

## Stack (all free)
| Part | Tool |
|---|---|
| Voice + word timings | Edge neural TTS (`edge-tts`), EN Andrew / HI Madhur |
| 3D | three.js via `@remotion/three` (React Three Fiber) |
| 2D graphics, captions, edit | Remotion 4 (React) |
| SFX, music bed, ambience | synthesized by `tools/sfx.py` / `tools/ambience.py` (no licence issues) |
| Master | ffmpeg, −14 LUFS, H.264 1080×1920@30 |

## Layout
```
tools/                       cloud_produce.py (cloud entry), autopilot.py, make.py, tts.py, timeline.py, qa.py
studio/src/engine/           kit (timing, camera), World (3D), Toon (2D), Overlays, Captions, Motion
studio/src/episodes/         one .tsx per video
studio/public/episodes/<id>/ script.json (+ vo.mp3, words.json, timeline.json)
studio/topics.json           topic backlog (new / done / failed)
channels/<slug>/             channel.json, brand/, ABOUT.md, SETUP.md
```
Style spec: `STYLE_GUIDE.md`. Hook rules: `RESEARCH.md`. Preview: `cd studio && npx remotion studio`.
