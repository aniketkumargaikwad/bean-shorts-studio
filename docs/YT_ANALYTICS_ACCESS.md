# Give Claude YouTube Analytics for every channel (about 15 minutes, once)

**What you get:** watch time, average view duration and % viewed, subscribers gained/lost, traffic
sources (Shorts feed, search, browse…), countries, devices, age/gender, subscribed vs not, the top 50
videos, Shorts vs long-form, and revenue once a channel is monetised. Claude reads it with
`python tools/yt_analytics.py` (in YTAutomation) and uses it to pick topics, hooks, lengths and slots.

**Today:** the six channel tokens (fivestars, meltdown, winchat, hindi, beanexplains, beansamjhaye) can
only upload and read public stats. Uploads keep working the whole time; nothing is paused.

Everything here is **read-only**: these permissions can't change, delete or post anything.

## Part 1: Google Cloud Console (browser, ~5 min)

Use the account that owns the YouTube Google Cloud project (project number **683069576581**, the one
with "YouTube Data API v3").

1. Open https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com and check the
   project picker at the top left shows the YouTube project. Click **Enable**.
   (If it says **Manage**, it's already on.)
2. Optional, for the revenue numbers later: on the same Library page search **YouTube Reporting API**
   and **Enable** it too.
3. **Google Auth Platform → Data Access → Add or remove scopes → Manually add scopes**. Paste these two
   lines, then **Add to table → Update → Save**:
   ```
   https://www.googleapis.com/auth/yt-analytics.readonly
   https://www.googleapis.com/auth/yt-analytics-monetary.readonly
   ```
4. **Google Auth Platform → Audience** must say **In production** (it already does for uploads).

## Part 2: sign each channel in again (laptop, ~2 min per channel)

A token only gets new permissions when you sign in again, so each channel needs one new sign-in.

5. Open PowerShell in the YTAutomation folder:
   ```powershell
   cd "$env:USERPROFILE\Personal projects\Short3DVideo\YTAutomation"
   ```
6. Sign in all six channels, one after another, and send the new tokens to GitHub:
   ```powershell
   python tools/yt_auth.py --all --include-disabled --push
   ```
   For **each** channel the script names, a browser tab opens:
   - Pick the Google account, then **the channel the script names** (they're brand accounts, so Google
     shows a channel chooser). The script refuses a wrong channel and moves on to the next one.
   - "Google hasn't verified this app": **Advanced → Go to … (unsafe)**.
   - On the permissions screen **tick every box** (upload, view your YouTube account, view YouTube
     Analytics reports, view monetary reports), then **Continue**.
   - The tab says "Done". Go back to PowerShell; the next channel's tab opens.

   Leave out `--include-disabled` if you only want the two Bean channels now. Do one channel again later
   with `python tools/yt_auth.py <channel> --push` (for example `beansamjhaye`).
7. Check every channel says **OK**:
   ```powershell
   python tools/yt_auth.py --check
   ```
8. Tell Claude **"analytics done"**. Claude runs `python tools/yt_analytics.py` for every channel and
   reports what it finds.

## If something goes wrong

| What you see | Fix |
|---|---|
| `missing: yt-analytics…` in `--check` | You unticked a box. Run step 6 for that channel and tick everything. |
| `accessNotConfigured … YouTube Analytics API` | Step 1 was done in another project. Pick project 683069576581 and enable it. |
| "That is not <channel>. Nothing saved" | You chose a different channel in the chooser. Run `python tools/yt_auth.py <channel> --push`. |
| "Google returned no refresh token" | Open https://myaccount.google.com/permissions, remove the app, run step 6 again. |
| `revenue: HTTP 403 forbidden` in the report | Normal until that channel is in the YouTube Partner Program. |
| `gh secret set` fails | Run `gh auth login`, then `python tools/yt_auth.py --push`. |

**Undo:** remove the app at https://myaccount.google.com/permissions (signed in as the channel owner).
That stops uploads too, so only do it if you mean to.
