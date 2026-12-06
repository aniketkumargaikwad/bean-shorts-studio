# Bean Samjhaye (बीन समझाए): channel setup & growth settings

**Goal: maximum views, likes and subscribers on Shorts in India.** Do these steps once, in order. About 30 minutes.
After that, everything runs automatically: topic research, Hindi script, video, queue, upload at the
reserved slot, and stats on the dashboard.

Brand files: `brand/avatar.png`, `brand/banner.png`, `brand/watermark.png`. Copy-paste text: `ABOUT.md`.

---

## Part A: Create the channel (≈5 min)

1. Open **https://www.youtube.com/channel_switcher** while signed in with the **same Google account as your
   GTA channels**.
2. Click **Create a channel** → name: `Bean Samjhaye` → Create (a brand-account channel).
3. Claim the handle: **https://www.youtube.com/handle** → `BeanSamjhaye` → Save. Backup: `BeanExplainsHindi`.
4. Verify the phone: **https://www.youtube.com/verify**. This unlocks custom thumbnails and higher upload limits.

## Part B: Branding (≈5 min): https://studio.youtube.com → Customization

| Tab | Setting | Value |
|---|---|---|
| Branding | Picture | `brand/avatar.png` |
| Branding | Banner image | `brand/banner.png` |
| Branding | Video watermark | `brand/watermark.png`, **Entire video** |
| Basic info | Name / Handle | Bean Samjhaye / @BeanSamjhaye |
| Basic info | Description | paste from `ABOUT.md` (Hindi + Hinglish keywords in the first line, which is what search reads) |
| Basic info | **Add language** | add **Hindi** as the default language; optionally add an *English* title/description translation of the channel name ("Bean Explains – Hindi") so English searchers find it too |
| Layout | Featured section | Sections: *Shorts*, *Popular Shorts*, then the 2 playlists below |

## Part C: Settings that move views, likes and subscribers: Studio → ⚙ Settings

**Channel → Basic info**
- Country of residence: **India**. Keywords: paste from `ABOUT.md`.

**Channel → Advanced settings**
- Audience: **No, not made for kids** (cartoon style, adult topics such as history and engineering; "made
  for kids" would switch off comments and notifications).
- Interest-based ads: **On** · Automatic captions: **On** · Subscriber count: **Display**.
- **Automatic dubbing: Off** (untick *Allow automatic dubbing*. In the Studio phone app it's Settings →
  Content → Automatic dubbing.) Otherwise YouTube adds an AI English voice track and plays it to every viewer
  whose app is in English, while the Hindi captions stay burned into the picture. Found on 2026-12-06: our
  first Hindi Shorts had English (US), Bangla and Arabic dubs, with English as the default.

**Channel → Feature eligibility**: Intermediate features *Enabled* (after the phone verify); request Advanced features when offered.

**Upload defaults → Basic info**
- Description: paste the Hindi *video footer* from `ABOUT.md` · Visibility: **Public**
- Tags: `hindi facts, facts in hindi, kaise kaam karta hai, science in hindi, rochak tathya`

**Upload defaults → Advanced settings**
- Allow embedding: **On** · Category: **Education**
- Video language: **Hindi** · Title/description language: **Hindi**. This is important: YouTube routes
  Hindi audio and titles to Hindi viewers.
- Caption certification: *never aired on television*
- Comments: **Allow all**, hold potentially inappropriate for review · Show like count: **On**
- **Altered or synthetic content: No** (stylised animation with a TTS narrator; the label is only for realistic-looking content).
- **Shorts remixing: Allow video and audio remixing** (free reach).

**Permissions**: add a second Google account as **Manager** (backup).

## Part D: Playlists: Studio → Content → Playlists → New playlist

| Title | Description |
|---|---|
| चीज़ें कैसे काम करती हैं (3D) | लिफ्ट, ताले, नहरें, प्लेन और ट्रेन: रोज़ की इंजीनियरिंग 3D में। |
| अजीब लेकिन सच (2D) | ऐसा इतिहास जो झूठ लगता है, पर सच है। |

## Part E: Connect it to the scheduler (≈10 min)

Same Google Cloud project and sign-in client as the GTA channels, so there's no new project and no new audit.

1. **Channel ID:** **https://www.youtube.com/account_advanced** (switch to Bean Samjhaye first) → copy the `UC…` ID.
2. In `C:\Users\Aniket\Personal projects\Short3DVideo\YTAutomation\config\settings.json` under `"beansamjhaye"`:
   ```json
   "youtube_channel_id": "UC…paste…",
   "start_date": "<today, YYYY-MM-DD>",
   "enabled": true
   ```
   (or tell Claude: *"Bean Samjhaye channel id is UC…, enable it"*).
3. Authorise uploads, from the YTAutomation folder:
   ```powershell
   python tools/yt_auth.py beansamjhaye --push
   ```
   Google: your account → **Bean Samjhaye** → *Continue* past "unverified app" (your own app) → Allow.
4. Push:
   ```powershell
   git add config/settings.json; git commit -m "Enable Bean Samjhaye"; git push
   ```
5. Check: **https://aniketkumargaikwad.github.io/YTAutomation-dashboard/** · test post now: GitHub → Actions →
   **tick** → Run workflow → force = `beansamjhaye`
   (https://github.com/aniketkumargaikwad/YTAutomation/actions/workflows/tick.yml).

## How the schedule works (decided from the research)

| | |
|---|---|
| Slots | **2 Shorts/day at 18:00 + 21:00 IST** (12:30 + 15:30 UTC), since 2026-12-04. The scheduler may shift each one ±1 h based on what performs best. |
| Why | Indian Shorts traffic peaks in the evening (7–10 PM IST is the most cited window); Wednesday and Friday are strongest. Bean Explains posts at 19:00 + 22:00, so the four Shorts are staggered across prime time. (The 13:00 lunch peak isn't used, because the cloud tick only runs from 17:30 to 10:30 IST.) |
| Upload budget | 2 of the 4 **reserved** API uploads/day (the shared project allows 6). The GTA channels get the other 2 plus Zapier. |
| Stock | The laptop autopilot keeps ≥5 days queued. Posting continues even when the laptop is off. |
| Drive | `YoutubeAutomation/StudioShorts/bean-samjhaye/queue/` → `…/published/` |

**After 3 weeks:** Studio → Analytics → Audience → *When your viewers are on YouTube*. Adjust `base_slots` → `"2"` if
the peak differs.

## Growth habits (optional)
- Reply to the first comments within an hour (in Hindi or Hinglish), and pin a question comment.
- Share the best Shorts to WhatsApp groups and status. In India, WhatsApp forwards are a major Shorts discovery source.
- Monetization: 1,000 subscribers + 10M Shorts views in 90 days (fan funding at 500 + 3M). Original content qualifies.

Sources: [India posting windows (Backstage)](https://www.backstage.com/magazine/article/best-times-to-post-youtube-shorts-78595/) ·
[Fluxnote India 2026](https://fluxnote.io/guides/best-time-to-post-youtube-shorts-india-2026) ·
[DemandSage](https://www.demandsage.com/best-time-to-post-on-youtube/) ·
[SocialPilot 301K videos](https://www.socialpilot.co/insights/best-time-to-post-on-youtube) ·
[YouTube channel branding help](https://support.google.com/youtube/answer/10456525)
