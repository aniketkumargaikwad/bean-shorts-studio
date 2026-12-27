# Instagram + Facebook: Whats Beyond 3D (then the two ToonMan channels)

This is the only current Meta guide. Updated 27 Dec 2026 to where the setup stands today. Labels marked **(label may differ)** could not be checked on
Meta's help pages; when a label doesn't match, type it in the search box of that settings screen.

**When you're done:** every video you approve on the dashboard also goes out by itself as an Instagram Reel and as a Facebook Reel, once a day at about
7:15 pm IST. You never open Meta to post. A video you have not approved, or have rejected, never goes out anywhere.

## 0. Where you are now

| Step | Whats Beyond 3D | ToonMan Explains | ToonMan Explains Hindi |
|---|---|---|---|
| Portfolio | ✅ `Whats Beyond 3D \| Hindi Facts` | use the same one | use the same one |
| Facebook Page | ✅ made | ⬜ Part 4 | ⬜ Part 4 |
| Instagram account | ✅ made | ⬜ Part 4 | ⬜ Part 4 |
| Page and Instagram connected | ✅ shown as one asset | ⬜ Part 4 | ⬜ Part 4 |
| **Main profile has full control** | ⬜ **Part 1, do this next** | comes with it | comes with it |
| Scheduler has access (token) | ⬜ Part 3 | ⬜ Part 5 | ⬜ Part 5 |

For Whats Beyond 3D only Parts 1, 2 and 3 are left: about 15 minutes. ToonMan can wait.

**Not needed:** a new Meta app, App Review, business verification, an ad account, a card, or another portfolio.

---

## 1. Two Facebook logins, and which one does what

| Name in this guide | Which login | Used for |
|---|---|---|
| **Main profile** | your original Facebook profile: it owns the Meta app *Bean Shorts Publisher* and the Bean Pages | **everything from Part 2 on** |
| **Helper login** | the Facebook login that made the portfolio `Whats Beyond 3D \| Hindi Facts` | only Part 1 |

```
MAIN PROFILE ── owns ── Meta app "Bean Shorts Publisher"
   ├── portfolio beanexplains07 ...                     (as before)
   └── portfolio "Whats Beyond 3D | Hindi Facts"        ← Part 1 gives you full control here
          ├── Page "Whats Beyond 3D"          ↔ Instagram @whatsbeyond3d      ✅
          ├── Page "ToonMan Explains"         ↔ Instagram @toonmanexplains        later
          └── Page "ToonMan Explains Hindi"   ↔ Instagram @toonmanexplainshindi   later
```

**Why the main profile must be in this portfolio**
- The Meta app works only for people who have a role in it. That is the main profile. A token made with the helper login is refused.
- Facebook allows one personal account per person and can switch off a second one. If the helper login were the only owner, the Page would be stuck with it.
- Being invited does not count against the limit of two portfolios: that limit is only for creating them.

**Keep them apart in the browser.** Use two Chrome profiles, or log out of one before you log in to the other. Before every part look at the photo at the
top right of Facebook: is it the login named in that part?

---

## 2. Part 1: give your main profile full control (helper login, 5 min)

Logged in as the **helper login**.

1. https://business.facebook.com → drop-down at the top left: **Whats Beyond 3D | Hindi Facts** → the **gear** next to its name (or **Settings**, bottom left).
2. Left menu: **People** → **Invite people** (top right).
3. Enter the **email address of your main Facebook profile**. It must be the one that profile uses on Facebook: another address does not work.
   Not sure which? On the main profile: https://accountscenter.facebook.com → **Personal details** → **Contact info**.
4. Portfolio permissions: choose **Full control** (also called *Everything* or *Manage*) → **Next**.
5. Business assets: tick the Page **Whats Beyond 3D** and the Instagram account **whatsbeyond3d**, each with **Full control / Everything** → **Invite**.

*Invite people* is grey or missing? Open **Settings → Business info** and confirm the email address there first.

Now as the **main profile** (other Chrome profile):

6. Open the email from Meta → **accept the invitation** → log in with the **main profile**.
7. https://business.facebook.com → drop-down at the top left.

**Check:** the main profile's drop-down shows **Whats Beyond 3D | Hindi Facts** with the asset *Whats Beyond 3D, whatsbeyond3d*. In **Settings → People** both
logins are listed, and the main profile has full control. Meta says some features can take a few days to open for a new person: if Part 3 can't see the
Page yet, try again the next day.

## 3. Part 2: make the Instagram account yours (phone, 5 min)

The account was made on a phone where other people's accounts are logged in too. On that phone, with **@whatsbeyond3d** active (name at the top of the profile):

1. **☰ → Accounts Center → Personal details → Contact info**: **your own** email and phone number are listed for whatsbeyond3d. Add them if not.
2. **Accounts Center → Password and security → Change password** → whatsbeyond3d → a password only you know.
3. **Password and security → Two-factor authentication** → whatsbeyond3d → on, with **your** phone or authenticator app.
4. **☰ → Settings and activity → Account type and tools**: it says it is a **Business** account. If not: **Switch to professional account** → `Education` → **Business**.
5. Log in to @whatsbeyond3d on **your own phone** and check that it works.
6. Then on the other phone: **Accounts Center → Accounts** → whatsbeyond3d → **Remove** if it is listed next to somebody else's accounts **(label may differ)**.
   Do this last, when 1, 2 and 5 are done: whoever shares an Accounts Center may be able to log in to its accounts.

**Check:** on your phone, Edit profile → **Page** still shows *Whats Beyond 3D*. If it is empty: tap **Page** → **Connect or create** → choose **Whats Beyond 3D** →
**Connect** (never "Create a new Facebook Page").

**Is the username exactly `whatsbeyond3d`?** Look at the top of the profile and write it down: Part 3 needs it letter by letter.

## 4. Part 3: hand the access to the scheduler (laptop, main profile, 5 min)

The browser must be logged in to Facebook as the **main profile**. Not the helper login.

1. PowerShell:
   ```powershell
   python "C:\Users\Aniket\Personal projects\Short3DVideo\YTAutomation\tools\ig_auth.py" whatsbeyond3d_ig --push
   ```
   Only if the username is a different one, for example `whatsbeyond.3d`:
   ```powershell
   python "C:\Users\Aniket\Personal projects\Short3DVideo\YTAutomation\tools\ig_auth.py" whatsbeyond3d_ig --push --username whatsbeyond3d_ig=whatsbeyond.3d
   ```
2. A browser tab opens Meta's **Graph API Explorer**. If it opened in the wrong Chrome profile, copy the address into the right one. In the right-hand panel:
   - **Meta App**: `Bean Shorts Publisher`. **It is not in the list? You are logged in with the helper login.** Switch to the main profile.
   - **User or Page**: `User Token`.
   - **Permissions** tab, exactly these eight: `pages_show_list` · `pages_read_engagement` · `pages_manage_posts` · `read_insights` ·
     `business_management` · `instagram_basic` · `instagram_content_publish` · `instagram_manage_insights`
   - Click **Generate Access Token**.
3. In the Facebook pop-up click **Edit previous settings** (not just "Continue"), then:

   | Screen | Tick |
   |---|---|
   | **Pages** → *Opt in to current Pages only* | **Whats Beyond 3D**, plus Bean Explains and Bean Samjhaye (already ticked) |
   | **Instagram accounts** | **whatsbeyond3d**, plus beanexplains07 and beansamjhaye |
   | **Businesses** → *Opt in to current Businesses only* | **Whats Beyond 3D \| Hindi Facts**, plus the ones already ticked |

   An account you untick **loses** its access at once. Never tick a client's Page.
4. **Save** → **Got it**. Copy the long text in the **Access Token** box (starts with `EAA`), paste it in PowerShell (it stays invisible), Enter.
   Don't paste it anywhere else, also not in a chat.

**Check:** PowerShell prints one line for `whatsbeyond3d_ig` with `token never expires`, no `WARNING`, and `GitHub secret IG_TOKENS updated in both repos`.

5. **Tell Claude "Meta done for Whats Beyond 3D".** Claude checks the connection, the first Reel on Instagram, and that the Facebook Reel is visible to someone
   who isn't logged in. The first Reel goes out after the YouTube channel is connected and you have approved a video.

---

## 5. Part 4: the ToonMan accounts (about 20 min each, whenever you like)

Do Part 1 first: from now on the **main profile** makes and owns the Pages, and all three brands share the portfolio you already have. **Don't create another portfolio.**

| Field | Whats Beyond 3D (done, to compare) | ToonMan Explains | ToonMan Explains Hindi |
|---|---|---|---|
| Facebook **Page name** | `Whats Beyond 3D` | `ToonMan Explains` | `ToonMan Explains Hindi` |
| Facebook **Category** | `Education` | `Education` | `Education` |
| Facebook **Bio** | `रोज़ की चीज़ें कैसे बनीं? हर दिन एक नई 3D कहानी, और हर कहानी के hero आप।` | `The real reason behind trains, ships, bridges and machines. A new cartoon story every day.` | `Train, जहाज़, पुल और machines के पीछे का असली कारण। रोज़ एक नई cartoon कहानी।` |
| **Website** and Instagram **link** | `https://www.youtube.com/@WhatsBeyond3D` | `https://www.youtube.com/@ToonManExplains` | `https://www.youtube.com/@ToonManExplainsHindi` |
| Instagram **username** | `whatsbeyond3d` | `toonmanexplains` | `toonmanexplainshindi` |
| Username **if taken** | | `toonman.explains` | `toonman.explains.hindi` |
| Instagram **Name** (max 30) | `Whats Beyond 3D \| Hindi Facts` | `ToonMan Explains \| How & Why` | `ToonMan Explains Hindi \| Facts` |
| **Pictures** (in `3DShortClips\channels\`) | `whats-beyond-3d\brand\` | `toonman-explains\brand\` | `toonman-explains-hindi\brand\` |

Profile picture = `avatar.png`, Facebook cover = `facebook_cover.png`. Instagram bios:
```
🛠️ रोज़ की चीज़ों के पीछे की असली कहानी
🎬 रोज़ एक नई 3D कहानी
👇 पूरी list YouTube पर
```
```
🚂 The real reason behind trains, ships & machines
🎬 One new cartoon story every day
👇 Tell us your "why?" in the comments
```
```
🚂 Train, जहाज़ और machines के असली राज़
🎬 रोज़ एक नई cartoon कहानी
👇 अपना "क्यों?" comment में लिखिए
```

**A. The Page (laptop, main profile)**
1. https://www.facebook.com → **Pages** in the left column → **Create new Page** → name, category and bio from the table → **Create Page**.
2. Website, profile picture, cover. WhatsApp: **Skip**. Invite nobody.
3. Top-right photo → **See all profiles** → back to **your name**.
4. https://business.facebook.com → drop-down: **Whats Beyond 3D | Hindi Facts** → **Settings** → **Pages** (under **Accounts**) → **+ Add** → **Add an existing
   Facebook Page** → the Page's name → **Next** → tick the agreement → **Add Page** → **Done**.

**B. The Instagram account (phone)**
1. Instagram → your profile → **your username at the top** → **Add Instagram account** → **Create new account**. Use **your own** email address for it.
2. Username from the table, picture, Name, bio, and **Add links → Add external link**.
3. **☰ → Settings and activity → Account type and tools → Switch to professional account** → `Education` → **Business**. Contact details: **Don't use my contact info**.
4. **Connect to Facebook? → Skip.** Not skipping makes Meta create one more portfolio by itself, named after the account.
5. Do Part 2 (contact, password, two-factor) for this account too.

**C. Connect the two**
1. Laptop, main profile: business.facebook.com → **Whats Beyond 3D | Hindi Facts** → **Settings** → **Instagram accounts** → **Add** → **Add Instagram account** →
   log in as **this brand's** account → **Confirm**.
2. Phone, this account active: **Edit profile** → under **Public business information** tap **Page** → **Connect or create** → **Continue** → log in to Facebook with
   the **main profile** → the Page with the **same name** → **Connect**.

**Check:** the portfolio's drop-down shows one asset per brand, each with the Facebook and the Instagram sign.

## 6. Part 5: give the scheduler access to ToonMan (laptop, main profile, 5 min)

Same as Part 3 with this command:
```powershell
python "C:\Users\Aniket\Personal projects\Short3DVideo\YTAutomation\tools\ig_auth.py" toonmanexplains_ig toonmanexplainshindi_ig --push
```
Only one of them ready? Leave the other name out. In the pop-up tick **all** Pages and Instagram accounts: Bean, **Whats Beyond 3D** and ToonMan. Then tell Claude "Meta done for ToonMan".

---

## 7. If something goes wrong

| What you see | What to do |
|---|---|
| *Bean Shorts Publisher* is not in the Explorer's list, or "app not available" | The browser is logged in with the helper login. Part 3 needs the main profile. |
| The pop-up does not offer the Page *Whats Beyond 3D* | The invitation is not accepted, or it gave no access to the Page (Part 1, step 5). Right after accepting: try again the next day. |
| The invitation never arrives, or the link opens the wrong login | Check the address in Part 1, step 3. Copy the link from the email into the Chrome profile of the main profile. |
| `@whatsbeyond3d not found` from the script | The username is spelled differently (Part 2, last line), it isn't a Business account (Part 2, step 4), it isn't connected to its Page, or it wasn't ticked. |
| Facebook asks the helper login to confirm its identity, or switches it off | The Page stays yours if Part 1 is done. Don't make another login; carry on with the main profile. |
| "This Page is owned by another business" when adding it | It is already in another portfolio. That portfolio: **Settings → Pages** → the Page → **Remove**, then add it again. |
| Instagram "is already linked to another business portfolio" | The *Skip* in Part 4 B, step 4 was missed. Open that extra portfolio → **Settings → Instagram accounts** → the account → **Remove**, then Part 4 C. |
| Meta says you have reached the limit for portfolios | You don't need a new one: use **Whats Beyond 3D \| Hindi Facts**. |
| The pop-up never offers any Page list | https://www.facebook.com/settings?tab=business_tools → **Bean Shorts Publisher** → **Remove**, then Part 3 again with **all** your Pages ticked. |
| The script connects, but posting later fails with *code 200* or *code 10* | Tell Claude. For some portfolio-owned Pages Meta also wants `ads_read` and `ads_management`; the Bean Pages work without them. |
| Meta asks for App Review, business verification or a card | Stop and send Claude a screenshot. None is needed for posting to your own Pages. |
| *token expired* on the dashboard | Happens after a Facebook password change on the main profile. Repeat Part 3 with all Pages ticked. |

Sources: [create a portfolio](https://www.facebook.com/business/help/1710077379203657) · [add a Page](https://www.facebook.com/business/help/720478807965744) ·
[create a Page](https://www.facebook.com/business/help/1199464373557428) · [add Instagram](https://www.facebook.com/business/help/620548115562686) ·
[connect Instagram and a Page](https://www.facebook.com/business/help/898752960195806) · [add Instagram profiles](https://help.instagram.com/1696686240613595/) ·
[invite people](https://www.facebook.com/business/help/2169003770027706) · [who may use an app](https://developers.facebook.com/docs/graph-api/overview/access-levels) ·
[one account per person](https://transparency.meta.com/policies/community-standards/authentic-identity-representation/) · [publishing API](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
