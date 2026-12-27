# Whats Beyond 3D: set up the YouTube channel (about 20 minutes, once)

All texts are in [channels/whats-beyond-3d/ABOUT.md](../channels/whats-beyond-3d/ABOUT.md), all pictures in `channels/whats-beyond-3d/brand`.
Stay signed in to the **same Google account that owns ToonMan**, in one browser window. From step 2 on, the round picture at the top right must
show **Whats Beyond 3D**, not another channel: check it before each step.

1. **Create the channel.** Open https://www.youtube.com/channel_switcher → **Create a channel** → paste the *Channel name* → **Create**.
2. **Verify the phone.** Open https://www.youtube.com/verify and follow it with your own phone. If YouTube says the number was used too often
   (a number can only verify a few channels), use another phone in the family.
3. **Handle.** Open https://www.youtube.com/handle → `@WhatsBeyond3D` → save. Taken? Use `@WhatsBeyond3DHindi` and tell Claude.
4. **Pictures.** https://studio.youtube.com → **Customization**: Picture `avatar.png` · Banner image `banner.jpg` (accept the crop) ·
   Video watermark `watermark.png`, display time **Entire video**.
5. **Texts.** Same page: paste the *Description* → **Publish**.
6. **Settings** (gear, bottom left in Studio):

   | Where | Field | Value |
   |---|---|---|
   | Channel → Basic info | Country of residence | **India** |
   | Channel → Basic info | Keywords | paste *Channel keywords* |
   | Channel → Advanced settings | Audience | **No, set this channel as not made for kids** |
   | Channel → Advanced settings | Automatic dubbing | **Off** |
   | Upload defaults → Basic info | Description, Tags | paste both *Default … for uploads* |
   | Upload defaults → Basic info | Visibility | **Public** |
   | Upload defaults → Advanced settings | Category | **Education** |
   | Upload defaults → Advanced settings | Video language; title and description language | **Hindi** |
   | Upload defaults → Advanced settings | Shorts remixing | **Allow video and audio remixing** |
   | Community | Comments | allow all; hold potentially inappropriate ones for review |

   *Not made for kids* matters most: animation can be mistaken for a children's channel, which switches off comments and notifications.
7. **Playlists.** Studio → **Content → Playlists → New playlist**: the three in ABOUT.md.
8. **Tell Claude the channel ID.** Studio → **Settings → Channel → Advanced settings → Manage YouTube account**, or https://www.youtube.com/account_advanced:
   copy the **Channel ID** (starts with `UC`). It is public, not a secret. Claude puts it in the scheduler.
9. **Sign in once**, only after Claude says the ID is in:
   ```powershell
   python "C:\Users\Aniket\Personal projects\Short3DVideo\YTAutomation\tools\yt_auth.py" whatsbeyond3d --push
   ```
   Choose the Google account, then the channel **Whats Beyond 3D** (not ToonMan), and allow every permission it asks for.

**After that:** you only approve videos on the dashboard. Approve before 1:15 pm IST and the next one goes public at exactly 2:00 pm; approved
later, it goes out with the next hourly run. Then do [META_SETUP.md](META_SETUP.md) for Instagram and Facebook.
