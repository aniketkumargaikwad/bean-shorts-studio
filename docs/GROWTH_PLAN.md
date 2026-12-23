# Growth plan for Bean Explains and Bean Samjhaye (updated 12 Dec 2026)

## 0. Your to-do list (latest first; Claude does everything not listed here)

**Done**
- ✅ 12 Dec: own Google client ID for rclone (Drive). Cloud runs and the dashboard use it; checked.
- ✅ 12 Dec: YouTube Analytics permission on all 6 channel tokens. `python tools/yt_auth.py --check` says OK.
- ✅ 12 Dec: dashboard behind one password; ▶ Preview now plays on any device (no Google login).
- ✅ 13 Dec: Instagram (@beanexplains07, @beansamjhaye) and Facebook Pages: every Short also goes out as an
  Instagram Reel and a Facebook Reel, posted and counted automatically ([META_SETUP.md](META_SETUP.md)).
- ✅ 12 Dec: retention loop (section 2, lever 1): dashboard shows stayed / watched / subs; the autopilot learns from them.
- ✅ 12 Dec: ElevenLabs Starter plan; Bean Samjhaye narrates with Viraj (falls back to Madhur by itself).
- ✅ 10–12 Dec: Hinglish narration; 3 Shorts a day per channel; light background music on every video.

**Open, in the order to do them**

1. **Decide on the two new channels** (Bach Nikle, Someone Ruined It), with the toon look you chose on
   11 Dec. Tell Claude "go new channels" or "not yet". If go:
   1. **Create the two YouTube channels** (brand accounts): youtube.com → profile picture → **Settings** →
      **Add or manage your channel(s)** → **Create a channel**. Names and handles: `Bach Nikle` / `@BachNikle` and `Someone Ruined It` / `@SomeoneRuinedIt`.
      Upload the avatar and banner Claude makes for them.
   2. **WITHDRAWN 23 Dec 2026, do not do this:** Google allows one project per app, and the default limit is now 100 uploads a day (docs/STORY_CHANNELS.md, Part E).
      ~~Second Google Cloud project for uploads.~~ Bean now uses all 6 daily API uploads of the current
      project (3 + 3), so new channels need their own. Same clicks as your first project:
      1. https://console.cloud.google.com → project picker → **New project** → name `shorts-uploads-2` → **Create**.
      2. **APIs & Services → Library**: enable **YouTube Data API v3** and **YouTube Analytics API**.
      3. **Google Auth Platform → Get started**: app name `Shorts Uploader 2`, your email, **External**, **Create**.
      4. **Data Access → Add or remove scopes → Manually add scopes**: paste these, **Add to table → Update → Save**:
         ```
         https://www.googleapis.com/auth/youtube.upload
         https://www.googleapis.com/auth/youtube.readonly
         https://www.googleapis.com/auth/yt-analytics.readonly
         https://www.googleapis.com/auth/yt-analytics-monetary.readonly
         ```
      5. **Audience → Publish app** (must say **In production**).
      6. **Clients → + Create client → Desktop app** → name `uploader-2` → **Create → Download JSON**.
         Save it as `YTAutomation\secrets\yt_client_uploads2.json` (that folder is never committed).
   3. Tell Claude **"channels made"** with the two channel URLs. Claude adds them to the scheduler and
      gives you one sign-in command per channel (the same kind you just ran for analytics).
2. **Each month: ElevenLabs credits.** The Starter plan covers about 30 Hindi videos a month; Bean
   Samjhaye makes about 90. When credits run out the voice switches to Madhur by itself, so nothing
   breaks. Check https://elevenlabs.io/app/subscription and decide whether to move up a plan.
3. **Optional: collaborations** (section 2, lever 9). Ask Claude for a shortlist and drafts; you send them.
4. **Only if something breaks:** the dashboard says *token expired* → re-run the matching sign-in
   (`python tools/yt_auth.py <channel> --push`, or `tools\rclone_own_client.ps1` for Drive, or Part 7 of
   [META_SETUP.md](META_SETUP.md) for Meta). Never needed otherwise.

## 0.5 The 30-day push (13 Dec 2026 – 11 Jan 2027)

**Targets the owner set:** 10,000 YouTube subscribers, 10,000 Instagram followers, 50 million views across
platforms, 40,000 watch hours, first revenue.

**Where we start (13 Dec):** 19 YouTube subscribers, 0 Instagram followers, about 34,000 views in total,
about 1,200 views per YouTube Short and 400–1,600 per Instagram Reel.

**Honest maths.** 50 million views in 30 days is about 1.7 million a day; today we get about 1,500. Getting there
needs several Shorts to break out to millions of views each. That happens to small channels, but nobody can
promise when. What the system can do is make every Short a better bet and learn faster than a person could.
Two details matter for revenue:
- YouTube's ad-revenue tier for Shorts needs 1,000 subscribers **and** 10 million Shorts views in 90 days.
  A lower tier (memberships, Super Thanks) opens at 500 subscribers and 3 million Shorts views in 90 days.
- Shorts views don't count as watch hours for YouTube's 4,000-hour rule; that rule only counts long videos.
  So "40,000 hours" only becomes reachable if we add long videos (an option for the growth brain later).

**What runs every day, with nobody involved:**
1. **Production** (3 times a day): each new episode is written with one **hook experiment** (arm) from
   `studio/growth/plan.json`, chosen so that winners get more episodes and new ideas still get tried. The
   writer also reads `studio/growth/LEARNINGS.md` and the per-Short numbers before writing.
2. **Posting**: 3 Shorts per channel on YouTube, 3 Reels per account on Instagram (designed covers), and the
   same Reels on both Facebook Pages.
3. **Measurement** (every 6 hours): YouTube Analytics (who stayed, % watched, subscribers per Short),
   Instagram (views, reach, shares, saves) and Facebook plays, in one file for the brain.
4. **Growth brain** (09:10 IST daily, `.github/workflows/growth.yml`): Claude reviews everything, keeps or
   retires experiments, adds new ones, re-ranks and adds topics, rewrites the lessons and writes a report in
   `studio/growth/reports/`. Its one-line summary appears on the dashboard's Pipeline page.

**The numbers that predict growth** (watch these, not total views):
- **Stayed to watch** per Short: today 42–70%; aim for 70%+ (that's when YouTube pushes a Short further).
- **Subscribers per 1,000 views**: today 0.6; healthy is 5+.
- **Instagram shares + saves per Reel**: today 0; these decide Instagram reach.

## 1. What the data says (YouTube Analytics, 14 Nov – 11 Dec 2026, read 12 Dec)

| Channel | Shorts with views | Views | Engaged views* | Avg % viewed | Subs gained / lost | Subs per 1,000 views | Traffic from Shorts feed |
|---|---|---|---|---|---|---|---|
| Bean Explains (EN) | 11 | 8,679 | 53% | 56% | +6 / −0 | 0.7 | 97% |
| Bean Samjhaye (HI) | 13 | 15,537 | 55% | 49% | +10 / −1 | 0.6 | 97% |

\*Engaged views = YouTube's count of views that weren't swiped away straight away, as a share of all
views. It's the closest public number to Studio's "stayed to watch".

**Pattern 1: the "1,000-view wall" is a retention problem, now measured.**
- Every tested Short reaches 650–2,100 views, then stops. That is YouTube's first test audience.
- About **half of viewers swipe away** in the first seconds (engaged 42–70% per Short). Blogs quote ~70% as the
  level that gets pushed further. That's a rule of thumb, not policy, but we are clearly below it.
- The best "stay" rates: Ballast HI 70%, Dutch scouts EN 62%, Elevator HI 62%, Ballast EN 61%.
- Average % viewed swings from 32% (Emu War HI, Key HI) to 90% (Panama HI). Short, single-twist stories
  are watched through; long build-ups lose people halfway.

**Pattern 2: views do not turn into subscribers.** 0–2 subscribers per Short; 0.6–0.7 per 1,000 views.
Guides call 5–15 per 1,000 healthy (unverified). Nothing gives a viewer a reason to see the next one.

**Pattern 3: the first English Shorts never got tested.** Emu War, Japan Train, Pilot Meals and Elevator
EN got 1–6 views; the Hindi versions got 650–1,422. Their few viewers watched over 100% (replays), so the
content was fine: the brand-new channel and the 02:51 IST slot weren't.

**Where views come from:** 97% Shorts feed, 2% search. Titles barely matter for discovery yet; the first
2 seconds and the swipe rate decide everything.

**Data from now on:** `python tools/yt_analytics.py` (YTAutomation) pulls all of this for every channel.

## 2. Free levers, in the order I'd do them

1. **Use retention data (✅ live since 12 Dec).**
   - Every 6 hours the tick stores each Short's **stayed** share (engaged views ÷ views), average %
     watched and subscribers gained. The dashboard shows them per Short, per channel (28 days) and as a
     "Stayed to watch" KPI.
   - Slot learning scores Shorts by engaged views + subscribers, from live channels only.
   - The cloud studio reads `StudioShorts/_performance.json`: the topic researcher and episode writer
     get a brief of our best and worst Shorts (first lines, length, format) and write toward the best.
2. **Rebuild the first 2 seconds (biggest likely win).** The reference channels open on the most extreme image plus an impossible number ("2,000 FEET upar!"). Bean openings are softer.
   - New rules for the author prompt:
     - The hook line comes in under 1.5 s.
     - The first frame is the payoff image, not an establishing shot.
     - On-screen text in frame 1.
     - No logo or title card up front.
3. **Series format for subscriber conversion.** Each Short belongs to a named series with a number, for example "Engineering Secrets #7" or "History Ke Ajeeb Kisse #12".
   - Close each Short with a 1-second loop hook into the next part, not a "subscribe" plea.
   - Use one playlist per series and set the Short's "related video" link to that playlist.
   - Guides claim series convert better. The claim is unverified, but it is free to test.
4. **Hinglish (done 10 Dec, see section 5).**
5. **Hindi titles in Roman Hinglish.** Most Indian users search in Roman script ("plane ki khidki gol kyu hoti hai"), but all our HI titles are in Devanagari.
   - Test: alternate Roman-Hinglish and Devanagari titles for two weeks, then compare impressions from search.
   - Shorts have no native title A/B test (YouTube's A/B testing is long-form only), so alternating uploads is the workaround.
6. **Lean into what works.**
   - ✅ Since 12 Dec: 3 a day on each channel (EN 19/21/23 IST, HI 18/20/22 IST). Not more: see the risks below.
   - Weight the topic backlog toward "everyday object + hidden reason" (Plane Windows, Elevator, Pilot Meals).
7. **Instagram Reels (built; waiting for your setup: to-do 1).**
   - The same files post as Reels: a free second audience.
   - Instagram's **Trial Reels** show a Reel to non-followers only. That is a free hook test bed: post 2 hook variants as trials and keep the winner.
   - Check eligibility in your account. Guides disagree on whether 200 followers are needed.
8. **Facebook Reels.** The same Page tokens can post Reels to the Facebook Page, at no cost.
   - Facebook Content Monetization is invite-only. Express interest from the Professional Dashboard once the Page has an audience.
9. **YouTube Collaborations.** A Short can list up to 5 co-creators, and it is then recommended to each creator's audience.
   - This needs outreach to similar small Hindi explainer channels, so it is your call. I can draft the messages, but I never send them.
10. **Hype (later).** Viewers get 3 free hypes a week, and small channels get the biggest boost. It needs YPP membership and 500+ subscribers, so it isn't available yet.

## 3. Paid options and "free credits": what is real

| Option | Real cost | Verdict |
|---|---|---|
| Google Ads new-advertiser offer (India) | Spend-match only: third-party sites say ₹20,000 credit after ₹20,000 spend in 60 days. Not verified on Google's page. | Not free. Only worth it if you'd spend ₹20k anyway. |
| YouTube Studio "Promote" | Reported from about $5 total, YouTube suggests $100+. India price unverified: check the Promote button in Studio. | Buys views and data, rarely subscribers. Useful only to test a hook on 1–2 Shorts. |
| Meta new-advertiser credit | No public offer. It appears only as an Ads Manager notice or email. | Check Ads Manager after the Instagram setup. Never buy "coupons": they are scams. |
| TikTok new-advertiser incentive | Exists, but TikTok is banned in India. | Not usable. |
| Startup cloud credits (Google for Startups, Microsoft Founders Hub) | Free, but need a startup entity and an application. | Possible later. They pay for compute, not reach. |
| **Cloudflare Workers AI free tier** | **Free**: 10,000 neurons/day, roughly 260–520 FLUX-schnell images a day (my estimate from Cloudflare's per-tile and per-step rates). | **Real and useful for visual quality (section 4).** |
| GitHub Actions (public repo) | Free, unlimited minutes. | Already in use. |
| ElevenLabs Starter | Paid (bought 12 Dec): about 30 Hindi videos a month with the Viraj voice. | In use for Bean Samjhaye; Madhur takes over when credits run out (to-do 3). |

Paid views warm up the algorithm only if the viewers then stay to watch. About half swipe away today (section 1), so I'd spend nothing on promotion until the engaged-view rate is up.

## 4. Why the new channels' videos look worse than the references

Side by side (reference vs ours):

**The references are built from finished game-engine assets:**
- Modelled cars, houses, grass and tree packs.
- HDR skies, photographic rock textures.
- Rigged realistic humans with faces.

**Ours are built from code primitives:**
- Boxes, cones and noise terrain.
- Capsule "mannequins".

No amount of code tuning closes that gap. It needs real assets. Three ways to get them:

| Path | What it gives | Cost | Fits the "no laptop" rule |
|---|---|---|---|
| **A. CC0 3D assets** (Poly Haven HDRIs, textures and models; Quaternius/Kenney animated characters, cars, buildings) loaded into our three.js scenes | Real skies, real textures, real cars and houses, animated low-poly people. Close to reference B's look; still short of reference A's realistic faces. | Free. One-time download into the repo, which needs your OK. Cloud renders get slower. | Yes |
| **B. AI-generated background plates** (Cloudflare Workers AI FLUX, free tier) animated with 2.5D parallax, with our doodle characters on top | Very close to reference B, since its characters are 2D doodles over 3D backgrounds. Plates contain no people, so no fake people. | Free within the daily quota | Yes |
| **C. AI video clips** (Higgsfield / vidIQ / Veo) | Closest to reference A | Paid credits on every Short (2 a day): expensive | Yes, but it conflicts with the "no fake footage" rule for real events, so it's your call |

**Decided 11 Dec:** neither. You chose the **toon look** (cel shading, ink outlines, 3D bean dolls with drawn faces, motivated camera moves) for both new channels; options A and B were dropped. Test episodes: `monalisa_toon`, `ashtray`.

**Disclosure rule for Bach Nikle.** Realistic reconstructions of real events must be uploaded with YouTube's "altered or synthetic content" disclosure, the API field `status.containsSyntheticMedia`. Our uploader (`engine/yt_upload.py`) doesn't set it yet. Cartoons don't need it.

## 5. Hinglish voice (done 10 Dec 2026)

**`tools/hinglish.py`** swaps textbook Hindi for the words people actually say:

| Before | After |
|---|---|
| पनडुब्बी | सबमरीन |
| दबाव | प्रेशर |
| सुरंग | टनल |
| हवाई जहाज़ | प्लेन |
| वैज्ञानिक | साइंटिस्ट |
| ताकतवर | पावरफुल |
| धातु | मेटल |
| केवल | सिर्फ |
| परंतु | लेकिन |
| … about 70 words in all | |

- The English words are spelled in Devanagari, so the voice says them naturally and the captions stay clean.
- Since 12 Dec the Hindi voice is ElevenLabs **Viraj** (Madhur is the automatic fallback).
- It runs automatically inside `tools/tts.py` for every Hindi script, and updates anchors, cues and labels together.
- Words with a second meaning (जल = "burn"), and swaps that would break gender agreement, are left out on purpose.

**Author prompt (`tools/prompts/author.md`)** now tells the autopilot to write the way a young Indian explains something to a friend on a call: Hindi grammar, everyday English nouns. The word list is the safety net; the prompt is the main fix.

**Silkyara** was rewritten by hand in natural Hinglish and re-voiced.

**Voice samples** are in `channels/_shared/voice_samples/`: Silkyara and Submarine Dive, before and after.

## 6. Corner cases and risks

- **YouTube's "inauthentic content" policy** (renamed July 2025, clarified July 2026, per guides): mass-produced, template-looking uploads can cost monetization for the **whole channel**.
  - Mitigations: keep at most 2–3 a day per channel, vary formats and openings, keep real research and sources, never re-upload the same video.
  - Third-party guides mention 10+ similar Shorts a day as a red flag (unverified).
- **Made for kids:** the uploader sets `selfDeclaredMadeForKids: false`. Good, because a cartoon flagged as "for kids" loses comments and the subscribe flow. Keep it that way.
- **Re-posting the 5 untested English Shorts:** don't upload the same file again (duplicate-content signal). Re-cut them with a new hook and new title as new videos.
- **Upload quota:** 6 API uploads a day per Google project, and all 6 now go to Bean (3 + 3; GTAClipper is stopped). Bach Nikle and Someone Ruined It need the second Google Cloud project (to-do 2) before they can post.
- **Engagement bait and bots:** sub4sub, bought views and engagement pods risk termination. Never.
- **Pinned comments and replies:** these count as posting for you, so they stay off unless you say otherwise.
- **YPP math:** Shorts monetization needs 1,000 subscribers plus 10M Shorts views in 90 days. At about 1,000 views per Short that is out of reach. The wall in section 1 is the real blocker, not volume.

## 7. Facebook + Instagram

The step-by-step setup is in **[docs/META_SETUP.md](META_SETUP.md)** (Bean Explains and Bean Samjhaye).
The two new channels get the same steps once they exist on YouTube (to-do 2).

**Why it's set up this way**
- Every Short goes out once as an Instagram Reel, and Instagram shares that Reel to the brand's Facebook
  Page (Accounts Centre → Sharing across profiles).
- Meta's API reports it as one cross-posted Reel: `crossposted_views`, plus `facebook_views` for the
  Facebook part. The apps may show separate counts on screen; the dashboard will show the combined number.
- If the first Reel doesn't appear on the Page, the scheduler will also upload it to the Page itself.
  That needs the app in Live mode, so it's only done if needed.
- Replies, DMs and accepting collab invites stay yours. The scheduler never comments or messages.

### Corner cases

- **Facebook Reels length.** Meta's Reels Publishing API is documented as **3–90 s**; Bach Nikle episodes run 64–79 s.
  - Longer ones would fail on the Page upload (fallback path) but still post on Instagram (up to 3 min).
  - The scheduler will skip the Page upload for videos over 90 s.
- **Posting limits:** Instagram allows about 50 API posts per account in 24 h, and Facebook Reels 30 per Page in 24 h. We post 2–3 a day.
- **Same Reel on several Pages at once** can look like spam to Meta. Each brand posts only its own videos, never another brand's.
- **Tokens stop working** if you change your Facebook password, remove the app, or hit a security checkpoint. The dashboard then shows *token expired*, and you re-run Part 7 of [META_SETUP.md](META_SETUP.md) (3 min).
- **New Pages** start with low reach for the first 2–3 weeks. Don't buy likes or join "like for like" groups. It's the fastest way to get a Page restricted.
- **Personal profile safety:** the app has page and Instagram permissions only, and no permission to post as you.

## Sources

- Shorts views stalling, "stayed to watch": [cut.pro](https://cut.pro/en/blog/youtube-shorts-stuck-low-views-2026), [growcreator.pro](https://growcreator.pro/blog/youtube-shorts-stuck-at-1000-views), [contentmatch.io](https://contentmatch.io/youtube-shorts-algorithm-viewed-vs-swiped-ratio-2026/)
- Subscriber conversion and series: [virvid.ai](https://virvid.ai/blog/turning-shorts-views-into-subscribers-2026), [fluxnote.io](https://fluxnote.io/blog/grow-youtube-shorts-channel-zero-to-10k)
- Title A/B testing is long-form only: [YouTube Help](https://support.google.com/youtube/answer/16391400)
- Three-minute Shorts: [YouTube Help](https://support.google.com/youtube/answer/15424877)
- Hype: [YouTube Help](https://support.google.com/youtube/answer/15509925), [Google India blog](https://blog.google/intl/en-in/products/platforms/hype-a-new-way-to-help-creators-get-discovered/)
- Collaborations: [YouTube Help](https://support.google.com/youtube/answer/16554898)
- Auto-dubbing and multi-language audio: [YouTube Help](https://support.google.com/youtube/answer/15569972), [YouTube Help](https://support.google.com/youtube/answer/13338784)
- Inauthentic content policy: [viibeo.com](https://www.viibeo.com/blog/faceless-youtube-inauthentic-content-policy-2026), [outlierkit.com](https://outlierkit.com/blog/youtube-updates-july-2026)
- Google Ads offers: [Google Ads India](https://business.google.com/in/google-ads/), [Google Help](https://support.google.com/google-ads/answer/6388096?hl=en), [swapbiswas.com](https://swapbiswas.com/blog/google-ads-promotional-code-india/)
- YouTube Promote pricing: [rightblogger.com](https://rightblogger.com/blog/how-to-promote-youtube-shorts)
- Meta credits: [graphed.com](https://graphed.com/blog/how-to-get-meta-ad-credit)
- Trial Reels: [Meta](https://about.fb.com/news/2024/12/trial-reels-try-content-non-followers-first-see-what-perfo/)
- Facebook monetization: [Meta Creator Fast Track](https://about.fb.com/news/2026/03/creator-fast-track-grow-your-audience-earn-money-on-facebook/), [Facebook creators](https://creators.facebook.com/tools/facebook-content-monetization?locale=en_US)
- Cloudflare Workers AI pricing: [Cloudflare docs](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- Meta help: [Create a Facebook Page](https://www.facebook.com/help/104002523024878), [Connect Instagram and a Page](https://www.facebook.com/help/1148909221857370), [Share Instagram posts to Facebook](https://www.facebook.com/help/2808345489420767), [Professional account](https://help.instagram.com/502981923235522), [Create a business portfolio](https://www.facebook.com/business/help/1710077379203657)
- Meta developer docs: [Reels Publishing API](https://developers.facebook.com/docs/video-api/guides/reels-publishing), [IG User Media](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media/), [App Review for Instagram](https://developers.facebook.com/docs/instagram-platform/app-review), [App roles](https://developers.facebook.com/documentation/development/build-and-test/app-roles), [Instagram changelog (crossposted_views)](https://developers.secure.facebook.com/documentation/instagram-platform/changelog/)
- Cross-post metrics: [Brandwatch, June 2026](https://social-media-management-help.brandwatch.com/en/articles/17463565-cross-posted-facebook-data-in-instagram-total-views-reactions-and-comments-june-2026), [Sprout Social, March 2026](https://support.sproutsocial.com/hc/en-us/articles/44454470746253-New-Instagram-and-Facebook-Reels-metrics)
