# Instagram: Bean Explains & Bean Samjhaye, one-time setup

> **Updated guide (10 Dec 2026):** `docs/GROWTH_PLAN.md` section 7 covers Instagram **and** the Facebook Page for all four brands,
> including the auto-share that turns each Reel into one cross-posted video, and the extra Page permissions. Follow that one; this
> file stays for the bios and slot reasoning.

**Goal:** every Short also goes out as an Instagram Reel, with no work from you after this setup.
Once set up, the laptop autopilot makes the videos and queues the Reels, and the cloud scheduler (YTAutomation,
hourly) posts them at the Instagram slots and pulls their numbers into the dashboard's **Instagram** tab.

One-time work: about 40 minutes. You do parts A–D in the Instagram app, on Facebook and on Meta for Developers.
Part E is one command.

| | Bean Explains | Bean Samjhaye |
|---|---|---|
| Handle | **@beanexplains** (backup @beanexplains.shorts) | **@beansamjhaye** (backup @beansamjhaye.hindi) |
| Name (searchable!) | `Bean Explains · Weird True Facts` | `Bean Samjhaye · Hindi Facts` |
| Profile picture | `bean-explains/brand/avatar.png` | `bean-samjhaye/brand/avatar.png` |
| Category | Education | Education |
| Link | https://www.youtube.com/@BeanExplains | https://www.youtube.com/@BeanSamjhaye |
| Facebook Page name | Bean Explains | Bean Samjhaye |
| Posting slots | 2 Reels/day at **20:00 + 23:00 India** | 2 Reels/day at **19:00 + 22:00 India** |

**Bio**, copy and paste:

Bean Explains
```
🫘 Weird true stories & how things really work
🎬 One new Reel every day, explained in 60 sec
▶ Full channel on YouTube 👇
```
Bean Samjhaye
```
🫘 अजीब लेकिन सच, आसान हिंदी में
🎬 रोज़ एक नई Reel, 60 सेकंड में समझिए
▶ YouTube पर और देखें 👇
```

---

## A. Create the two Instagram accounts (≈10 min, phone)

1. Instagram app → your profile → tap your username at the top → **Add Instagram account** → **Create new account**.
   Username `beanexplains` → finish sign-up (it can share the login info of your main account).
2. **Edit profile:** set the picture, Name, Bio and Link from the table above.
3. **Make it professional:** ☰ menu → **Account type and tools** → **Switch to professional account** →
   category **Education** → **Business** (not Creator: Business works with every publishing feature).
   Skip "contact options" or add a business email.
4. Repeat 1–3 for `beansamjhaye`.

> If a handle is taken, use the backup and tell Claude ("Instagram handle is …"), because the scheduler
> matches accounts by username.

## B. One Facebook Page per account, linked (≈10 min)

The posting tool needs each Instagram account linked to a Facebook Page. That link is what gives access that never expires.

1. Open **https://www.facebook.com/pages/create** → Page name `Bean Explains` → category **Education** → Create.
   Picture: the same avatar. Skip the rest.
2. Link it: on the new Page → **Settings** → **Linked accounts** → **Instagram** → **Connect account** →
   log in as **@beanexplains** → allow. (Or from Instagram: Edit profile → **Page** → Connect.)
3. Repeat for **Bean Samjhaye** ↔ **@beansamjhaye**.

## C. A Meta app for the posting tool (≈10 min, laptop)

1. Open **https://developers.facebook.com/apps** → log in with your Facebook account → **Create app**.
   If asked, register as a developer first (verify phone).
2. App name: `Bean Shorts Publisher`, your email → Next.
3. Use case: **Manage messaging & content on Instagram** → Next → Business portfolio: *I don't want to connect
   a business portfolio yet* → Next → **Create app**.
4. In the app: **Use cases** → **Customize** (on the Instagram use case) → choose **API setup with Facebook login**
   → click **Add all required permissions**. Make sure these show as *Ready for testing*:
   `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights`, `pages_show_list`,
   `pages_read_engagement`, `business_management`.
5. **Leave the app in Development mode.** No App Review is needed, because the app only posts to accounts you
   manage, and you are the app's admin.
6. **App settings → Basic:** keep this tab open. You need the **App ID** and **App secret** (click *Show*) in step E.

## D. Instagram settings that move views and followers (≈5 min, phone, per account)

☰ → **Settings and activity**:
- **Sharing and reuse** → *Allow remixing* for Reels: **On** (remixes show your name on other people's Reels, which is free reach).
  *Allow downloads* of your Reels: **On** (downloads usually get forwarded on WhatsApp).
- **Accounts Center → Sharing across profiles** → share your **Reels to Facebook** (the Page): **On**, which gives a
  second audience for free.
- **Hidden words**: **On** (filters spam and abusive comments, keeps the comment section healthy).
- **Comments**: allow from everyone (comments are a ranking signal).

## E. Connect them to the scheduler (≈3 min, one command)

In a terminal in `C:\Users\Aniket\Personal projects\Short3DVideo\YTAutomation`:
```powershell
python tools/ig_auth.py --push
```
1. It asks once for the **App ID** and **App secret** (from C6) and keeps them in `secrets/` (never committed).
2. It opens the **Graph API Explorer** (https://developers.facebook.com/tools/explorer/):
   - **Meta App**: pick `Bean Shorts Publisher`
   - **User or Page**: *Get User Access Token*
   - **Permissions**: add `pages_show_list`, `pages_read_engagement`, `business_management`,
     `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights`
   - **Generate Access Token** → in the Facebook pop-ups, **select both Pages and both Instagram accounts** → Continue.
   - Copy the token (the long text in the *Access Token* box) and paste it into the terminal (it stays hidden).
3. The script prints each connected account and confirms the access never expires. It also sets the GitHub secret
   `IG_TOKENS`, switches both accounts on, and pushes the settings.

**Check:** the dashboard https://aniketkumargaikwad.github.io/YTAutomation-dashboard/ → **Instagram** tab →
both accounts show **● live** with their next slot. Want a Reel right now? GitHub → Actions → **tick** →
Run workflow → force = `beanexplains_ig`
(https://github.com/aniketkumargaikwad/YTAutomation/actions/workflows/tick.yml).

If "@… not found": the account isn't Business/linked to a Page (A3 / B2), or it wasn't ticked in the
token pop-ups. Run the command again. `python tools/ig_auth.py --check` tests the saved access at any time.

---

## How it runs after this (no action needed)

```
laptop autopilot (daily)  → new EN + HI Short → Drive StudioShorts/<channel>/queue/
                          → YouTube queue + Instagram queue (state/ig_queue.json), auto-approved
cloud tick (hourly)       → YouTube Short at its slot · Instagram Reel at its slot
                          → views / likes / comments / shares / saves / followers → dashboard
```
- **Same Drive file** for YouTube and Instagram. Nothing extra is stored. The Reel's cover is the Short's thumbnail.
- **Caption:** the hook line + a follow line + up to 10 hashtags (`#shorts` becomes `#reels`).
- **If something goes wrong:**
  - **Instagram still processing a Reel:** it finishes on the next hourly run.
  - **A Reel fails 3 times:** it's skipped and the next one posts. The Pipeline page says why.
  - **A slot is missed:** it's still posted up to 6 h late.

## Why these slots

| Account | Slot | Reason |
|---|---|---|
| Bean Explains | 21:00 India | Moved from 12:00 New York on 2026-12-04: the channel's first data showed the Indian audience is where the views come from. 21:00 is in India's 7–10 PM Reels peak. It's one hour after the YouTube Short (20:00 IST) and two after Bean Samjhaye, so they don't compete for the same session. |
| Bean Samjhaye | 19:00 India (posts ≈19:35) | India's Reels peak is 7–9 PM IST, after work and college. RecurPost puts 7:30 PM IST as the top weekday slot. |

The studies disagree on exact hours, and your own data beats any study. After about 3 weeks, check
Instagram → Professional dashboard → **Total followers → Most active times**. If it differs, ask Claude to move `slots` in
`YTAutomation/config/settings.json`. Since 2026-12-04 both accounts post 2 Reels a day (`per_day: 2`), matching the 2 Shorts a day on YouTube, so every Short becomes a Reel. All slots are in the Indian evening, because the cloud tick runs from 17:30 to 10:30 IST.

Sources: [Buffer: best time to post on Instagram (9.6M posts)](https://buffer.com/resources/when-is-the-best-time-to-post-on-instagram) ·
[Later: Reels timing (975K Reels)](https://later.com/blog/best-time-to-post-on-instagram/) ·
[Metricool 2026](https://metricool.com/best-time-to-post-instagram/) ·
[SocialPilot: Reels times](https://www.socialpilot.co/insights/best-time-to-post-reels-on-instagram) ·
[RecurPost: India](https://recurpost.com/blog/best-times-to-post-on-instagram/) ·
[WsCube Tech: India](https://www.wscubetech.com/blog/instagram-post-time/) ·
[Meta: Instagram content publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/) ·
[Meta: create an Instagram app](https://developers.facebook.com/docs/instagram-platform/create-an-instagram-app/)
