# Growth plan for Bean Explains and Bean Samjhaye (10 Dec 2026, Meta setup added 10 Dec)

## 1. What the data says (YTAutomation stats, 10 Dec 2026 02:55 UTC)

| Channel | Shorts | Views | Subscribers | Subs per 1,000 views | Likes per view | Comments |
|---|---|---|---|---|---|---|
| Bean Explains (EN) | 12 | 8,632 | 6 | 0.7 | 2–3.5% | 2 in total |
| Bean Samjhaye (HI) | 13 | 15,297 | 9 | 0.6 | 1–2% | 1 in total |

**Pattern 1: the "1,000-view wall".**
- Since 6 Dec, every Short gets 900–2,100 views within about 6 hours, then stops almost completely.
- Pin Lock, for example, reached 1,196 views in 2 hours, then stayed at 1,259–1,272 for the next day.
- That is YouTube's first test audience. None of our Shorts has been pushed to the second, much larger audience.
- Creator guides agree that the deciding number is the share of viewers who **stay to watch instead of swiping away** (Studio: "Viewed vs. swiped away" / "stayed to watch"). YouTube publishes no threshold. Blogs quote about 70%, which is a rule of thumb, not policy.

**Pattern 2: views do not turn into subscribers.**
- We convert 0.6–0.7 subscribers per 1,000 views.
- Guides call 5–15 per 1,000 healthy. These figures come from blogs and are not verified.
- Nothing gives a viewer a reason to see the *next* one: no series, no recurring character arc, no "Part 2".

**Pattern 3: the first English Shorts never got tested.**
- Emu War, Elevator, Pilot Meals, Plane Windows and Japan Train got 0–6 views each.
- They were posted while the channel was brand new, and the first at 02:51 IST.
- The Hindi versions of the same topics got 674–2,092 views. The topics are fine; the timing and the new channel were not.

**Best performers.**
- **HI:** Plane Windows (2,092), Elevator (1,422), Pilot Meals (1,399 views, 38 likes). Everyday objects with a "you never noticed" twist.
- **EN:** Ballast (1,360), Yamaguchi (1,338), Pin Lock (1,272).
- Hindi gets about twice the views per Short. India is the bigger audience for this format.

**The data we don't collect yet.** Our OAuth token only has `youtube.upload` and `youtube.readonly`. YouTube Analytics (stayed-to-watch %, average % viewed, subscribers gained per video, traffic source) needs the `yt-analytics.readonly` scope. Without it, the autopilot learns only from raw views, which is the wrong signal.

## 2. Free levers, in the order I'd do them

1. **Collect retention data (free, about 1 hour of work plus one re-login).**
   - Add `yt-analytics.readonly` to `tools/yt_auth.py`. You re-run `python tools/yt_auth.py <key> --push` once per channel.
   - The tick then stores stayed-to-watch % and subscribers gained per Short, and the dashboard shows them.
   - The autopilot uses them, not views, to pick topics, hooks and formats.
   - Everything else on this list is a guess until we have this.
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
4. **Hinglish (done today, see section 5).**
5. **Hindi titles in Roman Hinglish.** Most Indian users search in Roman script ("plane ki khidki gol kyu hoti hai"), but all our HI titles are in Devanagari.
   - Test: alternate Roman-Hinglish and Devanagari titles for two weeks, then compare impressions from search.
   - Shorts have no native title A/B test (YouTube's A/B testing is long-form only), so alternating uploads is the workaround.
6. **Lean into what works.**
   - Hindi gets twice the views, so if the upload quota allows, move to 3 HI + 2 EN a day. Not more: see the risks below.
   - Weight the topic backlog toward "everyday object + hidden reason" (Plane Windows, Elevator, Pilot Meals).
7. **Instagram Reels (already built, waiting for your account setup).**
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

Paid views warm up the algorithm only if the viewers then stay to watch. With retention unknown, I'd spend nothing until lever 1 is in place.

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

My recommendation: **B for Someone Ruined It, A for Bach Nikle.** Both are free.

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

- The English words are spelled in Devanagari, so the Madhur voice says them naturally and the captions stay clean.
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
- **Upload quota:** 6 API uploads a day per Google project, and 4 already go to Bean. Bach Nikle and Someone Ruined It need the second Google Cloud project before they can post.
- **Engagement bait and bots:** sub4sub, bought views and engagement pods risk termination. Never.
- **Pinned comments and replies:** these count as posting for you, so they stay off unless you say otherwise.
- **YPP math:** Shorts monetization needs 1,000 subscribers plus 10M Shorts views in 90 days. At about 1,000 views per Short that is out of reach. The wall in section 1 is the real blocker, not volume.

## 7. Facebook + Instagram: step-by-step setup (for growth and for the scheduler)

**Goal:** every Short goes out once as an Instagram Reel, and Meta shares that same Reel to the channel's Facebook Page. Meta treats it as **one cross-posted Reel**:
- Its API reports views across both apps (`crossposted_views`, plus `facebook_views` for the Facebook part).
- Since June 2026 the API also adds likes and comments from both apps into the Instagram totals (per Brandwatch's changelog).
- The Instagram and Facebook apps may still show separate counts on screen. Our dashboard will show the combined number.

**Fallback.** We don't yet know whether Meta's auto-share applies to Reels published through the API; nobody documents it.
- We test it with the first Reel.
- If the Reel doesn't appear on the Page, the scheduler also uploads it to the Page itself.
- That is a second post with its own likes and comments; the dashboard then adds the two together.

Do this once per brand. Bean Explains and Bean Samjhaye are live on YouTube, so they come first. The new channels follow the same steps.

| | Bean Explains | Bean Samjhaye | Bach Nikle | Someone Ruined It |
|---|---|---|---|---|
| Instagram handle | @beanexplains | @beansamjhaye | @bachnikle (backup @bachnikle.stories) | @someoneruinedit (backup @someone.ruined.it) |
| Instagram Name field (searchable) | `Bean Explains · Weird True Facts` | `Bean Samjhaye · Hindi Facts` | `Bach Nikle · Asli Rescue Kahaniyan` | `Someone Ruined It · Weird History` |
| Facebook Page name | Bean Explains | Bean Samjhaye | Bach Nikle | Someone Ruined It |
| Facebook Page category | Education | Education | Media/News Company | Entertainment Website |
| Language of posts | English | Hindi | Hinglish | English |

Before you start:
- Use the Facebook profile you already manage your other Pages with.
- Turn on two-factor authentication on that profile (Accounts Centre → **Password and security** → **Two-factor authentication**), if it isn't on. Meta blocks Page admin tools for admins without it.
- Have the channel avatars ready. Claude makes the new channels' avatars as part of the follow-up.

### Part A. Facebook Page (computer, about 5 min per brand)

1. Log in to Facebook → click **Pages** in the left menu → **Create page**.
2. Select **Public page** → **Next** → **Get started**.
3. **Page name**: from the table. **Category**: type it and pick it from the list. **Bio**: paste the Instagram bio from `channels/INSTAGRAM_SETUP.md` (for the new channels, use their tagline in `channels/<slug>/channel.json`). Click **Create Page**.
4. **Contact info / location / hours**: skip them all. Add only **Website** = the YouTube channel URL → **Next**.
5. **Profile picture**: the channel avatar. **Cover photo**: the channel banner. **Action button**: **Add button** → **Watch video** → link it to the YouTube channel → **Next**.
6. **Connect WhatsApp**: **Skip**. **Invite friends**: **Skip** (invited friends who never watch lower the Page's early engagement rate). **Notifications**: leave on → **Done**.
7. Switch into the new Page (profile photo top right → **See all profiles** → the Page), then open **Settings and privacy** → **Settings**:
   - **Page setup → Username**: set it to the Instagram handle (for example `bachnikle`). Short links and search depend on it.
   - **Privacy → Followers and public content**:
     - **Who can follow me**: **Public**.
     - **Who can comment on your public posts**: **Public**.
     - **Allow others to share your Reels and posts to their stories**: **On**.
   - **Audience and visibility → Page and tagging**: allow others to tag the Page: **On**.

### Part B. Instagram professional account (phone, about 5 min per brand)

1. Instagram app → your profile → tap your **username** at the top → **Add Instagram account** → **Create new account** → the handle from the table.
   - If asked, choose **Use the same login info** (it can share your main account's login).
   - The app holds up to 5 accounts at once (Instagram's help says 10). If it refuses, log out of an old account first.
2. **Edit profile**:
   - **Name**: the searchable Name from the table.
   - **Bio**: as in `INSTAGRAM_SETUP.md`.
   - **Links → Add external link**: the YouTube channel.
   - **Picture**: the avatar.
3. ☰ (**More**) → **Settings and activity** → under **For professionals** → **Account type and tools** → **Switch to professional account**.
   - **Category**: Education for the Bean channels, Video creator for the new channels.
   - Choose **Business**, not Creator. Business works with every publishing feature our scheduler uses.
4. **Contact details**: tap **Don't use my contact info**.
5. **Connect to Facebook**: tap **Login to Facebook** and pick this brand's Page from Part A. If you skip it here, do Part C.
6. **Profile display** (Edit profile → **Public business information**): hide the category label. It wastes a line under the name.

### Part C. Link the Instagram account to its Page, and turn on auto-share (the "single video" part)

1. **Link** (computer):
   1. Facebook → switch into the Page.
   2. Page photo top right → **Settings and privacy** → **Settings**.
   3. Under **Permissions** → **Linked accounts** → **Instagram** → **Connect account**.
   4. Log in as this brand's Instagram account → allow everything it lists → **Confirm**.
2. **Accounts Centre** (phone, in the Instagram app, logged in as the brand account):
   1. Profile → ☰ → **Accounts Centre** → **Connected experiences** → **Sharing across profiles**.
   2. **Share from**: the brand's Instagram account. **Share to**: the brand's **Facebook Page**. Not your personal profile.
   3. Turn on **Your Instagram reels**. Leave **Your Instagram posts** and **Your Instagram stories** off, because we only post Reels.
3. **Check:** in Instagram, start a new Reel and scroll to **Also share on…**. The Facebook Page should be ticked by default, with **Facebook** set to your Page and audience **Public**. Then cancel; don't post.

> ⚠️ **Never share to your personal Facebook profile.** In step 2, "Share to" must be the Page. A profile share would put your personal name on every Reel.

### Part D. Instagram growth settings (phone, per account, 3 min)

☰ → **Settings and activity**:
- **Sharing and reuse**:
  - **Allow remixing** of Reels: **On**. Every remix shows your handle, which is free reach.
  - **Allow downloads** of Reels: **On**. Downloads get forwarded on WhatsApp, which is huge for the Hindi channels.
  - **Allow people to share your Reels to Stories**: **On**.
- **Comments**: **Allow comments from: Everyone**. Comments are a ranking signal.
- **Hidden words**: **Hide comments: On**, **Advanced comment filtering: On**. This removes spam without hiding real comments.
- **Close friends / Favourites**: leave empty.
- **Professional dashboard** → **Monetisation status**: just open it once. It shows whether the account is eligible, and the scheduler doesn't need it.

### Part E. Facebook Page growth settings (computer, per Page, 3 min)

Inside the Page → **Professional dashboard**:
- **Monetisation** → **Content monetisation** → **Express interest**. The program is invite-only, so the form is how you ask.
- **Creator Fast Track** is for creators with an existing audience elsewhere. Skip it for now; revisit when a YouTube channel passes about 10K subscribers.
- **Settings → Reels**:
  - **Allow remixes: On**.
  - **Default audience for Reels: Public**. If a "Recommend Reels to people who don't follow you" option appears, turn it **On**.

### Part F. One Meta app so the scheduler can post (computer, about 10 min, once for all brands)

If you already did `INSTAGRAM_SETUP.md` part C for Bean, reuse that app (`Bean Shorts Publisher`) and only do steps 4–6.

1. https://developers.facebook.com/apps → **Create app**. If asked, register as a developer and verify your phone.
2. **App name**: `Bean Shorts Publisher`. **Contact email**: yours → **Next**.
3. **Use case**: **Manage messaging & content on Instagram** → **Next**. **Business portfolio**: choose **I don't want to connect a business portfolio yet** → **Next** → **Create app**.
4. **Add the Facebook Page use case:** in the app's left menu, **Use cases** → **Add use case** → **Manage everything on your Page** → **Add**.
5. **Permissions** (Use cases → **Customize** on each use case → **Permissions** tab → **Add**). Each must read *Ready for testing*:
   - **Instagram**: `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights`, `instagram_manage_comments`.
   - **Page**: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `read_insights`.
   - **Shared**: `business_management`.
6. **Leave the app in Development mode** (the toggle at the top must say *Development*). App Review is not needed, because:
   - Meta's own docs say Standard Access is enough when the app only serves accounts you own or manage, and you are the app's admin.
   - Don't add other people as Testers unless their accounts should post too.
   - Don't switch to *Live*. That would require App Review and Business Verification for nothing.

### Part G. Hand the access to the scheduler (computer, 3 min)

In `C:\Users\Aniket\Personal projects\Short3DVideo\YTAutomation`:
```powershell
python tools/ig_auth.py --push
```
1. **App ID / App secret**: from the app → **App settings** → **Basic** (click **Show** next to the secret). The script asks once and stores them in `secrets/`, which is never committed.
2. In the **Graph API Explorer** that opens:
   1. **Meta App**: `Bean Shorts Publisher`.
   2. **User or Page**: **Get User Access Token**.
   3. **Permissions**: add all 9 from F5.
   4. **Generate Access Token**.
3. In the Facebook pop-ups:
   - **Opt in to all current and future Pages**: choose **Opt in to current Pages only**, then **tick only the brand Pages** (Bean Explains, Bean Samjhaye, Bach Nikle, Someone Ruined It), not your other businesses' Pages.
   - Do the same on the Instagram screen: tick only the brand Instagram accounts.
   - Then **Continue** → **Save**.
4. Copy the token, paste it into the terminal (it stays hidden), and press Enter. The script prints each Page and Instagram account it can reach. It turns them into Page tokens that never expire, sets the GitHub secret `IG_TOKENS`, and pushes.

When you're done, tell Claude **"Meta done"**. Claude then does the code part:
- **New accounts:** adds the new channels' accounts to `config/settings.json`, with slots from section 2.
- **Combined numbers:** pulls the combined cross-post metrics into the dashboard.
- **Fallback:** adds the Page upload in case auto-share doesn't fire for API posts.
- **Test:** posts one test Reel per brand at its next slot, and checks that it shows up on both apps.

### What stays manual (by design)

- **Business portfolio: optional.** You can personally create **at most 2 business portfolios**, and an Instagram account can belong to only one. If yours are used up, skip this; the scheduler doesn't need it. If you want one place to see everything:
  1. business.facebook.com → the drop-down under **Home** → pick an existing portfolio.
  2. **Settings** → **Accounts** → **Pages** → **Add** → the new Page.
  3. **Instagram accounts** → **Add** → the new account.
- **Collabs:** you accept collab invites (Bean Samjhaye × Bach Nikle cross-promotion) in the app. The scheduler can send them, but acceptance is a tap on the other account.
- **Replies and DMs** stay yours. The scheduler never comments or messages.

### Corner cases

- **Facebook Reels length.** Meta's Reels Publishing API is documented as **3–90 s**; Bach Nikle episodes run 64–79 s.
  - Longer ones would fail on the Page upload (fallback path) but still post on Instagram (up to 3 min).
  - The scheduler will skip the Page upload for videos over 90 s.
- **Posting limits:** Instagram allows about 50 API posts per account in 24 h, and Facebook Reels 30 per Page in 24 h. We post 2 a day.
- **Same Reel on several Pages at once** can look like spam to Meta. Each brand posts only its own videos, never another brand's.
- **Tokens stop working** if you change your Facebook password, remove the app, or hit a security checkpoint. The dashboard then shows *token expired*, and you re-run Part G (3 min).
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
