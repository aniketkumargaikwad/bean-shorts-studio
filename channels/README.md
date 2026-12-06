# Channels

One folder per YouTube channel. The studio decides where each video belongs, so adding channel #3, #4… is
a config change, not a code change.

```
channels/
  README.md                  ← this file
  _shared/voice_samples/     ← free_voices.html gallery + Hindi voice comparison
  _shared/autopilot.log      ← what the daily autopilot did (research, produce, render, queue)
  _shared/render_log.txt     ← render + QA + flash-check results
  INSTAGRAM_SETUP.md         ← one-time Instagram setup for both channels (Reels post automatically)
  bean-explains/             ← English · @BeanExplains
    channel.json             identity, language, voice, YouTube settings, brand colours, About copy, posting priority
    SETUP.md                 one-time YouTube Studio settings + scheduler hook-up (step by step, with links)
    ABOUT.md                 copy-paste kit for YouTube Studio (python tools/chanlib.py about)
    brand/                   avatar.png 800×800 · banner.png 2560×1440 · watermark.png 150×150 (python tools/brand.py)
    videos/<episode>/        <episode>.mp4 · thumb.jpg · post.json (title/description/tags/score) · qa/
  bean-samjhaye/             ← Hindi · @BeanSamjhaye (बीन समझाए)
    …same layout…
```

## The two channels

| | Bean Explains | Bean Samjhaye |
|---|---|---|
| Handle (checked free 24 Nov 2026) | @BeanExplains (backup @BeanExplainsShorts) | @BeanSamjhaye (backup @BeanExplainsHindi) |
| Language / voice | English · Microsoft Andrew | Hindi · Microsoft Madhur |
| Colour | electric yellow #FFC83D | saffron #FF8A1F |
| Category | Education | Education |
| Posting slots (reserved) | 2/day: 19:00 + 22:00 India | 2/day: 18:00 + 21:00 India |
| YTAutomation key | `beanexplains` | `beansamjhaye` |

**Why "Bean":** the round-headed bean narrator is already in every video, so the mascot *is* the brand.
That makes the channels recognisable in a fast feed, and it gives a family name that scales:
Bean Explains, Bean Samjhaye, and later Bean Explica (ES), Bean Erklärt (DE) and so on. Names are short
(13 characters), easy to say, and combine a mascot with a keyword ("explains" / "samjhaye"). That
hybrid is the pattern that works best for faceless channels.

## Videos ready (21)

| Episode | English (bean-explains) | Hindi (bean-samjhaye) | Posting priority |
|---|---|---|---|
| Great Emu War | emuwar · 48 s | emuwar_hi · 57 s | 1 |
| Elevator safety brake | elevator · 50 s | elevator_hi · 63 s | 2 |
| Pilots never share a meal | pilotmeals · 46 s | pilotmeals_hi · 57 s | 3 |
| Round plane windows | planewindows · 52 s | planewindows_hi · 57 s | 4 |
| Japan's train 20 s early | japantrain · 45 s | japantrain_hi · 53 s | 5 |
| Panama Canal locks | panama · 56 s | panama_hi · 68 s | 6 |
| Dancing Plague 1518 | dancingplague · 44 s | dancingplague_hi · 53 s | 7 |
| How a key opens a lock | pinlock · 49 s | pinlock_hi · 61 s | 8 |
| Survived both atomic bombs | yamaguchi · 54 s | yamaguchi_hi · 64 s | 9 |
| Why tracks have stones | ballast · 52 s | ballast_hi · 64 s | 10 |
| Taipei 101 damper | taipei101 · 55 s | not made | 11 |

## Adding a new channel

1. Copy a folder, e.g. `bean-explains` → `bean-explica`. Edit `channel.json`: slug, name, handle,
   `language`, `voice` (see `_shared/voice_samples/free_voices.html`), `episode_suffix` (for example `_es`),
   brand colours, About copy and `yta_key`.
2. Run `python tools/brand.py bean-explica` and `python tools/chanlib.py about bean-explica`.
3. Write the episode scripts with that suffix (`<episode>_es`). The pipeline routes them to the new folder automatically.
   To put a video on a specific channel, set `"channel": "<slug>"` in its script.json.
4. In YTAutomation, add a channel entry with `"renderer": "studio"` and `"studio_channel": "<slug>"`,
   `"drive_folder": "YoutubeAutomation/StudioShorts/<slug>"`, `"auto_approve": true`, and add it to
   `youtube_api.reserve`; add its key to `STUDIO_CHANNELS` in `tools/autopilot.py`.

## Commands

```
python tools/chanlib.py list                 channels + video counts
python tools/chanlib.py where <episode>      which channel/folder an episode goes to
python tools/chanlib.py post <episode>       rebuild its post.json + thumb.jpg
python tools/brand.py [slug]                 re-render brand kit(s)
bash tools/render_all.sh <ep> <ep>…          render + master + QA + flash-check into the channel folders
```

## Autopilot (no human in the loop)

```
Windows Task Scheduler "BeanShorts Autopilot"  (daily 10:00, or as soon as the laptop is on after a missed run)
  └ python tools/autopilot.py
      1. sync ../Short3DVideo/YTAutomation-auto (detached at origin/main)
      2. enqueue_studio.py --push   → Drive YoutubeAutomation/StudioShorts/<slug>/queue + state/queue.json (auto-approved)
      3. if a channel has < 5 days queued:
           research (tools/prompts/research.md, when < 4 new topics in studio/topics.json)
           author EN + HI (tools/prompts/author.md: fact-check, script, .tsx, Hindi, tts, timeline, stills self-review)
           render_all.sh → QA + flash-check must pass → enqueue + push
YTAutomation tick (GitHub Actions, hourly) → uploads at the reserved slot → moves the file to …/published/
                                           → posts the same video as an Instagram Reel at its own slot (engine/ig.py)
Dashboard: https://aniketkumargaikwad.github.io/YTAutomation-dashboard/   (failures show as "studio" runs)
```

**Claude login for the autopilot (one time, valid ~1 year):** the autopilot runs Claude Code headless, which needs
its own long-lived login. In PowerShell: `claude setup-token`, then
`setx CLAUDE_CODE_OAUTH_TOKEN (Read-Host "Paste the token")`. If it ever expires, the autopilot pauses
(topic kept) and the dashboard's Pipeline page says "autopilot paused".

Run by hand: `python tools/autopilot.py --dry-run` (report only), `python tools/autopilot.py --produce 1` (make one now).
Pause: `Disable-ScheduledTask "BeanShorts Autopilot"` · remove: `Unregister-ScheduledTask "BeanShorts Autopilot"`.
