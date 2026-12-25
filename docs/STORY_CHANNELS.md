# The two 3D story channels: setup, plan and rules (23 Dec 2026)

| | Hindi | English |
|---|---|---|
| Name | ToonMan Explains Hindi | ToonMan Explains |
| Handle | `@ToonManExplainsHindi` (backup `@ToonManHindi`) | `@ToonManExplains` (backup `@ToonManExplainsWhy`) |
| Texts to paste | [channels/toonman-explains-hindi/ABOUT.md](../channels/toonman-explains-hindi/ABOUT.md) | [channels/toonman-explains/ABOUT.md](../channels/toonman-explains/ABOUT.md) |
| Pictures | [channels/toonman-explains-hindi/brand](../channels/toonman-explains-hindi/brand) | [channels/toonman-explains/brand](../channels/toonman-explains/brand) |
| Posting time | 7:45 pm IST | 8:45 pm IST |

One idea for both: **the real reason behind trains, ships, bridges and machines, told as a 45-second cartoon story.** India first: about
7 of every 12 stories are Indian; the rest are world stories that Indian viewers already watch in huge numbers.

---

## Part A. What you do (about 20 minutes per channel)

Do all steps for the Hindi channel, then repeat them for the English one. Stay signed in to the **same Google account that owns the Bean
channels**, in one browser window, the whole time. Before each step look at the round picture at the top right: from step 2 on it must
show the **new** channel, not Bean.

1. **Create the channel.** Open https://www.youtube.com/channel_switcher → **Create a channel** → paste the *Channel name* → **Create**.
2. **Verify the phone.** Open https://www.youtube.com/verify and follow it. (Your own phone and code: do this yourself.)
3. **Handle.** Open https://www.youtube.com/handle → paste the *Handle* → save. If YouTube says it is taken, use the backup and tell Claude.
4. **Pictures.** Open https://studio.youtube.com → **Customization**:

   | Field | File |
   |---|---|
   | Picture | `brand/avatar.png` |
   | Banner image | `brand/banner.png` (accept the crop it suggests) |
   | Video watermark | `brand/watermark.png`, display time **Entire video** |
5. **Texts.** Same page: paste the *Description*. Leave links empty for now. **Publish**.
6. **Settings.** Studio → **Settings** (gear, bottom left):

   | Where | Field | Value |
   |---|---|---|
   | Channel → Basic info | Country of residence | **India** |
   | Channel → Basic info | Keywords | paste *Channel keywords* |
   | Channel → Advanced settings | Audience | **No, set this channel as not made for kids** |
   | Channel → Advanced settings | Automatic dubbing | **Off** |
   | Upload defaults → Basic info | Description, Tags | paste both *Default … for uploads* |
   | Upload defaults → Basic info | Visibility | **Public** |
   | Upload defaults → Advanced settings | Category | **Education** |
   | Upload defaults → Advanced settings | Video language; title and description language | **Hindi** for ToonMan Explains Hindi, **English** for ToonMan Explains |
   | Upload defaults → Advanced settings | Shorts remixing | **Allow video and audio remixing** |
   | Community | Comments | allow all; hold potentially inappropriate ones for review |

   *Not made for kids* matters most: the cartoon look could be mistaken for a children's channel, and that switches off comments and
   notifications. *Automatic dubbing off* keeps YouTube's robot voice from competing with our own Hindi and English versions.
7. **Playlists.** Studio → **Content → Playlists → New playlist**: make the three listed in ABOUT.md.
8. Channels are connected (23 Dec 2026). Sign in once per channel, in `Short3DVideo/YTAutomation`:
   `python tools/yt_auth.py toonmanexplainshindi --push` and `python tools/yt_auth.py toonmanexplains --push`.

## Part B. Topic rules (what earned views, 23 Dec research)

- **Machines, transport and "how does it work".** 32 new Hindi fact and how-it-works channels typically average about 219,000 views a
  video. The Hindi engineering channel closest to ours has single Shorts at 10 to 30 million (undersea cable, coin making, ship launch).
- **Titles are questions.** On the reference channel, "Why/How" titles typically get 1.18 million views; statement titles 210,000.
- **Trains first.** Its train and rail stories typically get 1.36 million; everything else 235,000.
- **Not "the man they called mad".** Mountain Man Dashrath Manjhi alone has 15 near-identical new cartoons, most at 1,000 to 3,000 views.
- Every story has a person who wants something, someone who doubts it, one surprising mechanism shown from the inside, and a funny payoff
  that leads back to the first frame. Same cast in every story, so viewers recognise the channel.
- Every claim is checked against sources before the voice is made. Popular legends are told as "the story goes" or left out.

## Part C. First 12 stories

Status: ✅ made · 📝 script ready for approval · 🔎 facts still to be checked before scripting

| # | Hindi title | English title | India? | Status |
|---|---|---|---|---|
| 1 | चलती ट्रेन में पानी कैसे भरता था? 🚂 | *(English posts it 5th, see below)* | world | ✅ |
| 2 | भारत ने सैटेलाइट बैलगाड़ी पर क्यों रखा? 🛰️ | Why Did India Put a Satellite on a Bullock Cart? | India | 📝 |
| 3 | आख़िरी डिब्बे पर X क्यों होता है? ❌ | Why Is There a Giant X on the Last Coach? | India | 📝 |
| 4 | समुद्र के बीच रेल का पुल कैसे खुलता है? 🌉 | How Does a Railway Bridge Open in the Middle of the Sea? | India (Pamban) | 🔎 |
| 5 | जहाज़ को पानी में तिरछा क्यों गिराते हैं? 🚢 | Why Are Some Ships Launched Sideways? | world | 🔎 |
| 6 | ट्रेन का डिब्बा टूट जाए, तो ब्रेक खुद कैसे लगता है? | Why Does a Train Stop Itself When It Breaks in Two? | both | 🔎 |
| 7 | नदी के नीचे मेट्रो कैसे बनी? 🚇 | How Did a Metro Go Under a River? | India (Kolkata) | 🔎 |
| 8 | ट्रेन पहाड़ पर उल्टी क्यों चलती थी? ⛰️ | Why Did Trains Climb This Hill Backwards? | India (Bhor Ghat) | 🔎 |
| 9 | हावड़ा ब्रिज में नट-बोल्ट क्यों नहीं हैं? | Why Does Howrah Bridge Have No Nuts and Bolts? | India | 🔎 |
| 10 | प्लेन का टायर लैंडिंग पर फटता क्यों नहीं? 🛬 | Why Don't Plane Tyres Burst on Landing? | world | 🔎 |
| 11 | ट्रेन में टॉयलेट कैसे आए? एक चिट्ठी की कहानी 💌 | How Did One Angry Letter Get Toilets on Trains? | India (1909) | 🔎 |
| 12 | लिफ्ट की रस्सी काटकर किसने दिखाया? | Why Did He Cut the Rope of His Own Lift? | world | 🔎 |

**English order:** 2, 3, 4, 6, then 1. The reference channel posted its own water-trough video on 29 November (3.1 million views); ours
must not look like the new channel's first idea.

## Part D. How often

**One upload a day on each channel** (owner, 23 Dec 2026): Hindi 7:45 pm IST, English 8:45 pm IST. Right after each upload the channel posts
its own first comment: *Which "why?" should be next? Tell us below 👇* (both channels). YouTube's API can't pin a comment; pin it by hand if wanted.

## Part E. Limits, with numbers

**Uploads.** Google's current default is **100 uploads a day per project** ([quota page](https://developers.google.com/youtube/v3/determine_quota_cost)).
Our scheduler still assumes the old rule (about 6 a day). When the new channels are connected, Claude raises that setting step by step and
watches the first days. Google also says an app must use exactly **one** project
([developer policies](https://developers.google.com/youtube/terms/developer-policies)), so the "second Google Cloud project" in
GROWTH_PLAN.md is withdrawn: do not create it.

**Machines.** 20 at once per GitHub account is enough:

| | Water trough (22 Dec) | Next stories |
|---|---|---|
| Samples per pixel | 24 | 10 (tested 23 Dec: about 40% less time, no visible difference) |
| Picture | rendered twice, once per language | once, both voices cut to it (to be built) |
| Frames per second | 30 | 24 (to be built) |
| Time on 17 machines | about 6 hours for both languages | expected 1 to 1.5 hours for both languages |

So even 2 or 3 stories a day would fit in one account. More free accounts to get more machines are against GitHub's rules, and the posting
job lives on this account: not worth the risk.

## Part F. How it runs by itself (since 23 Dec 2026)

Everything is in `toonman/` and `.github/workflows/toon.yml`. The Cloudflare timer starts it four times a day for each channel, side by side; a run
leaves at once while four finished videos wait for its channel. Since 25 Dec 2026 each channel has its own stories: English worldwide
subjects, Hindi Indian ones.

| Step | Who | File |
|---|---|---|
| Topic, facts, 8+ hooks, script for that channel, told by one storyteller about two named people | Claude (cloud) | `toonman/prompts/write.md`, `toonman/ideas.<en\|hi>.json` |
| Script scores: hook 65+, first 2 s 80+, overall 75+, or rewrite | ig-reel, yt-script, yt-package, ig-human scorers | `toonman/score.py` |
| Listener: hears the lines in one voice, sends back any that sound like a character talking | a second Claude | `toonman/prompts/listen.md` |
| Voice: Bunty V2 or Brian V2 (about 850 AI Awaaz characters a story) | AI Awaaz | `toonman/build.py` |
| Characters, sets, camera, sounds | Claude (cloud) in the Three.js engine | `toonman/prompts/build.md` |
| Full small preview, strict review, repairs (up to 6 reviews) | a second Claude | `toonman/gate.py`, `toonman/QUALITY_BAR.md` |
| Full HD render on 9 machines a channel | GitHub | `toon.yml` |
| Quality gate on the finished file; under the bar = held, never posted | measured + looked at | `toonman/gate.py` |
| Your OK: a finished video waits under *Not approved* until you approve it | you | dashboard |
| Posting, first comment, statistics | YTAutomation, hourly | `engine/tick.py` |

- The engine (sets, characters, tools) is private: Drive `StudioShorts/_engine/engine.<en|hi>.tgz` (engine.tgz is the common start), never in this public repo. Each story that passes
  adds its sets and roles to it.
- **New owner note about quality? Add it to `toonman/QUALITY_BAR.md` the same day.** Builder and reviewer both read it.
- Check a video made anywhere else: put it on Drive as `StudioShorts/_gate/<id>.<en|hi>.mp4`, add `toonman/stories/<id>.json`, run *toon gate*.
- Dashboard: *Scripts* shows every hook option with its scores, *Quality* every gate report.

## Part G. Bean Explains and Bean Samjhaye

- Production stays stopped (since 19 Dec). The queue plays out by itself, then posting stops. Nothing is deleted.
- This frees upload slots, machines and Claude usage for the new channels.
- Look again after 30 days. No 3D video ever goes to Bean.

## Part H. When to change course

| After | Going well | Not working |
|---|---|---|
| 6 stories | one passes 10,000 views; over 65% of viewers stay past the first seconds | rework the first 3 seconds of every story |
| 12 stories | one passes 100,000, or the typical story passes 5,000 | change the topics, not the channel |
| 24 stories | several over 100,000; 2 a day on the winning topic | stop and rethink before spending more |
