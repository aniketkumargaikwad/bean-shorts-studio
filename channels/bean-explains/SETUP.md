# Bean Explains: channel setup & growth settings

**Goal: maximum views, likes and subscribers on Shorts.** Do these steps once, in order. About 30 minutes.
After that, everything runs automatically: new topic research, script, video, queue, upload at the
reserved slot, and stats on the dashboard.

Brand files: `brand/avatar.png`, `brand/banner.png`, `brand/watermark.png`. Copy-paste text: `ABOUT.md`.

---

## Part A: Create the channel (≈5 min)

1. Open **https://www.youtube.com/channel_switcher** while signed in with the **same Google account as your
   GTA channels** (the automation's sign-in client already trusts that account).
2. Click **Create a channel** → name: `Bean Explains` → Create. This makes a *brand account* channel, so it
   can be shared and handed over later.
3. Claim the handle: **https://www.youtube.com/handle** → type `BeanExplains` → Save.
   Backup if it's taken: `BeanExplainsShorts`.
4. Verify the phone: **https://www.youtube.com/verify**. This unlocks custom thumbnails and higher daily
   upload limits. **Without it, uploads beyond the basic limit fail.**

## Part B: Branding (≈5 min): https://studio.youtube.com → Customization

| Tab | Setting | Value |
|---|---|---|
| Branding | Picture | upload `brand/avatar.png` |
| Branding | Banner image | upload `brand/banner.png` (keep the default crop; text sits in the mobile-safe area) |
| Branding | Video watermark | `brand/watermark.png`, display time **Entire video** (shows on long-form; harmless for Shorts) |
| Basic info | Name / Handle | Bean Explains / @BeanExplains |
| Basic info | Description | paste the description from `ABOUT.md` |
| Basic info | Links | add later (website, Instagram, TikTok) when they exist |
| Basic info | Contact info | your business email (brand deals) |
| Layout | Featured section | **For returning subscribers: Shorts** · Sections: *Shorts*, *Popular Shorts*, then the 2 playlists below |

## Part C: Settings that move views, likes and subscribers: Studio → ⚙ Settings

**General:** currency INR or USD (only affects revenue display).

**Channel → Basic info**
- Country of residence: **India** (where you are; this decides tax and monetization, not reach).
- Keywords: paste the keyword list from `ABOUT.md`.

**Channel → Advanced settings**
- Audience: **No, set this channel as not made for kids**. The cartoon style is not child-directed (the
  topics are history and engineering). "Made for kids" would switch off comments, notifications and the
  mini-player, which kills Shorts growth.
- Advertisement: allow interest-based ads: **On**.
- Automatic captions: leave **On**. The words are burned into the video, but YouTube still indexes the
  speech for search.
- Subscriber count: **Display** (social proof once it grows).
- **Automatic dubbing: Off** (untick *Allow automatic dubbing*. In the Studio phone app it's Settings →
  Content → Automatic dubbing.) Otherwise YouTube plays an AI Hindi/other-language voice under our
  burned-in English captions, and it competes with Bean Samjhaye for Hindi viewers.

**Channel → Feature eligibility**: confirm **Intermediate features** shows *Enabled* (after the phone
verify) and request **Advanced features** (ID or video verification) once available. Advanced unlocks
longer Shorts limits and live-stream features later.

**Upload defaults → Basic info** (the uploader sets these too; defaults cover manual uploads)
- Title: leave empty · Description: paste the *video footer* from `ABOUT.md`
- Visibility: **Public** · Tags: `explained, how it works, did you know, weird history, engineering`

**Upload defaults → Advanced settings**
- License: Standard YouTube License · **Allow embedding: On** (embeds on Reddit/blogs bring free views)
- Category: **Education** · Video language: **English** · Title/description language: **English**
- Caption certification: *This content has never aired on television*
- Comments: **Allow all comments**, but **hold potentially inappropriate comments for review**. Comment
  depth is a ranking signal, so don't restrict comments.
- Show how many viewers like this video: **On**
- **Altered or synthetic content: No.** YouTube asks for this only when content *looks realistic* (real
  people, real places or real events made to look real). Ours is clearly stylised animation with a TTS
  narrator, which needs no label.
- **Shorts remixing: Allow video and audio remixing.** Remixes put the channel name on other people's
  Shorts, which is free reach.

**Permissions**: invite a second Google account as **Manager** (a backup if the main account ever has trouble).

**Community → Defaults**: comments held for review: *Potentially inappropriate* · Blocked words: add common spam words.

## Part D: Playlists (≈3 min): Studio → Content → Playlists → New playlist

| Title | Description | Visibility |
|---|---|---|
| How Things Really Work (3D) | 3D build-ups of everyday engineering: elevators, locks, canals, planes, trains. | Public |
| Weird True Stories (2D) | Real history that sounds made up. | Public |

Add the posted Shorts to the matching playlist once a week. Playlists keep viewers bingeing, which builds session time and subscribers.

## Part E: Connect it to the scheduler (≈10 min)

The automation lives in `C:\Users\Aniket\Personal projects\Short3DVideo\YTAutomation`. These channels
use the **same Google Cloud project and sign-in client** as the GTA channels, so there's no new project and no new audit.

1. **Copy the channel ID:** **https://www.youtube.com/account_advanced** (switch to Bean Explains first,
   top-right avatar → *Switch account*). Copy the *Channel ID* (starts with `UC…`).
2. **Tell the scheduler about it.** Open `config/settings.json`. Under `"channels" → "beanexplains"` set:
   ```json
   "youtube_channel_id": "UC…paste…",
   "start_date": "<today, YYYY-MM-DD>",
   "enabled": true
   ```
   Or just tell Claude in this project: *"Bean Explains channel id is UC…, enable it"*.
3. **Authorise uploads** (opens a browser). In a terminal inside the YTAutomation folder:
   ```powershell
   python tools/yt_auth.py beanexplains --push
   ```
   In Google: choose your account → choose **Bean Explains** (not a GTA channel) → *Continue* past the
   "unverified app" screen (it's your own app) → Allow. The script checks the channel ID, saves the
   token, and updates the GitHub secret `YT_REFRESH_TOKENS`.
4. **Push the config:**
   ```powershell
   git add config/settings.json; git commit -m "Enable Bean Explains"; git push
   ```
5. **Check it:** **https://aniketkumargaikwad.github.io/YTAutomation-dashboard/** → the channel appears
   with its queue and next slot. To post one right now as a test: GitHub → *Actions* → **tick** → *Run
   workflow* → force = `beanexplains`
   (https://github.com/aniketkumargaikwad/YTAutomation/actions/workflows/tick.yml).

Nothing else is needed. The hourly Zapier tick scheduler already starts the tick for every channel, and
studio Shorts are auto-approved (no dashboard review).

## How the schedule works (decided from the research)

| | |
|---|---|
| Slots | **2 Shorts/day at 19:00 + 22:00 India** (13:30 + 16:30 UTC), since 2026-12-04. The scheduler may shift each one ±1 h if its data shows a better hour. Bean Samjhaye posts at 18:00 + 21:00, so the four Shorts are staggered across prime time. |
| Why | Changed on 2026-12-04, using the channel's own numbers. The first Short went out at 17:00 New York, which is 02:51 in India, and got 3 views overnight. The Hindi Short at about 18:45 India got 674 views in 12 h. India is the largest audience for English explainer Shorts, and its YouTube peak is 7–10 PM IST. 20:00 lands in that peak, one hour after Bean Samjhaye. (The earlier pick came from US studies, Buffer and SocialPilot, which put the best US window at 4–7 PM ET.) |
| Upload budget | The shared Google project allows 6 API uploads/day. **4 are reserved** for the Bean channels (2 each), and the GTA channels get the other 2 plus Zapier. The Indian evening comes before the GTA channels' US slots in YouTube's quota day (which resets at 13:30 IST), so the Bean Shorts always get their uploads. |
| Stock | The laptop autopilot keeps ≥5 days of Shorts queued. If the laptop is off for a few days, posting continues from the queue. |
| Drive | `YoutubeAutomation/StudioShorts/bean-explains/queue/` → moved to `…/published/` after upload |

**After 3 weeks:** open Studio → Analytics → Audience → *When your viewers are on YouTube*. If the dark
bars sit elsewhere, change `base_slots` → `"2": [hour, hour]` in `config/settings.json` (or ask Claude).

## Growth habits (optional, 2 min/day)
- Reply to the first comments within an hour of posting (the slot time is on the dashboard). Early replies lift comment depth.
- Pin a question comment on each Short ("Would you have…?") to drive replies.
- Monetization path: YouTube Partner Program at **1,000 subscribers + 10M Shorts views in 90 days**. Fan
  funding unlocks earlier, at **500 subscribers + 3M Shorts views**. Original animation and narration
  qualify; this isn't "reused content".

Sources: [Buffer: best time to post](https://buffer.com/resources/best-time-to-post-on-youtube/) ·
[SocialPilot 301K videos](https://www.socialpilot.co/insights/best-time-to-post-on-youtube) ·
[PostEverywhere 6,500 Shorts](https://posteverywhere.ai/blog/best-time-to-schedule-youtube-shorts) ·
[vidIQ upload-frequency study](https://vidiq.com/research/youtube-upload-frequency-study/) ·
[YouTube channel branding help](https://support.google.com/youtube/answer/10456525)
