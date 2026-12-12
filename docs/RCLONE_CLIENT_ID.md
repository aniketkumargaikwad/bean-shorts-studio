# Your own Google client ID for rclone (about 10 minutes, once)

**Why:** the `gdrive` remote still uses rclone's shared client ID (`client_id` is empty in your
rclone.conf). That shared ID is being phased out during 2026; when it stops, every cloud run (Bean Shorts
production, revoice, and the YTAutomation tick) loses Drive access. With your own ID nothing else changes.

**Bonus:** the same sign-in lets the Shorts Control Room play videos itself. Today the ▶ Preview uses
Google Drive's player, which only works in a browser signed into the Google account that owns the
YoutubeAutomation folder ("You need permission" everywhere else). After this setup, the dashboard streams
the video through its own password-protected Worker, on any phone or laptop, with no Google login.

You do Part 1 in the browser (Claude can't sign in to your Google account) and run one command in Part 2.
The script handles every secret value: you never copy or paste a client secret or token.

**Drive and Google Cloud on two different Google accounts?** That's fine. Do Part 1 signed in as the
**Cloud** account (it owns the client). In Part 2 the browser sign-in is with the **Drive** account (it
owns the files). The only condition is step 5: the app must be **In production** (or, if it stays in
Testing, the Drive account must be added under Audience → Test users), and its user type must be
**External**, not Internal.

## Part 1: Google Cloud Console (browser, ~6 min)

We reuse the Google Cloud project YTAutomation already uploads with (it's already **In production**).
Drive and YouTube have separate quotas, so uploads are not affected.

1. Open https://console.cloud.google.com/ and, in the project picker at the top left, choose **the project
   where "YouTube Data API v3" is enabled** (the YTAutomation one).
2. **APIs & Services → Library** → search **Google Drive API** → open it → **Enable**.
   (If the button says **Manage**, it's already on.)
3. **Google Auth Platform → Data Access** (older menus: "OAuth consent screen → Scopes") →
   **Add or remove scopes** → scroll to **Manually add scopes** → paste
   `https://www.googleapis.com/auth/drive` → **Add to table** → **Update** → **Save** at the bottom.
4. **Google Auth Platform → Clients** → **+ Create client**.
   - Application type: **Desktop app**. Name: `rclone-studio`. Click **Create**.
   - In the box that opens, click **Download JSON**. It lands in your Downloads folder as
     `client_secret_….json`. Don't paste its values anywhere and don't put it in a repo.
5. **Google Auth Platform → Audience**: the status must say **In production**.
   If it says **Testing**, click **Publish app** (in Testing, the sign-in expires every 7 days).

## Part 2: one command on the laptop (~3 min)

6. Open PowerShell in the 3DShortClips folder and run (use your file's real name; Tab completes it):
   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\rclone_own_client.ps1 -ClientJson "$env:USERPROFILE\Downloads\client_secret_XXXX.json"
   ```
7. When it asks **"Use web browser to automatically authenticate?"** type `y`. A browser opens:
   - Sign in with **the Google account that owns the YoutubeAutomation Drive folder**.
   - Google warns **"Google hasn't verified this app"**. That's expected for your own personal app:
     click **Advanced → Go to rclone-studio (unsafe)**, tick the Drive box if shown, then **Continue**.
   - The page says "Success". Go back to PowerShell. If it asks about a **Shared Drive**, type `n`.
8. The script then, by itself:
   - checks Drive lists `bean-explains` / `bean-samjhaye`,
   - updates `RCLONE_CONF` in **bean-shorts-studio** and **YTAutomation**,
   - gives the dashboard Worker its Drive sign-in.
   It ends with a green **Done**. Then delete the downloaded JSON (or keep it somewhere private).
9. Tell Claude **"rclone done"**. Claude checks the cloud runs and the dashboard player.

## If something goes wrong

| What you see | Fix |
|---|---|
| `Error 403: access_denied` in the browser | Step 5: the app is in Testing and your account isn't a test user. Publish it. |
| `Error 400: redirect_uri_mismatch` | The client isn't a **Desktop app**. Repeat step 4 and choose Desktop app. |
| `invalid_client` | You downloaded the JSON of a deleted client. Repeat step 4. |
| "Drive check failed (wrong Google account?)" | You signed in with a different Google account. Run step 6 again and pick the owner account. The old config is restored automatically. |
| "wrangler could not set the Worker secrets" | Run `npx wrangler@4 login`, then step 6 again. |
| "gh secret set failed" | Run `gh auth login`, then step 6 again. |
| Dashboard preview still shows Drive's "You need permission" | Wait a minute and reload: the Worker picks up new secrets on the next request. |

**Undo:** the script saves `rclone.conf.bak-<date>` next to your rclone.conf. Copy it back over
`rclone.conf`, then send it to both repos again:
```powershell
Get-Content (Join-Path $env:APPDATA 'rclone\rclone.conf') -Raw | gh secret set RCLONE_CONF --repo aniketkumargaikwad/bean-shorts-studio
```
```powershell
Get-Content (Join-Path $env:APPDATA 'rclone\rclone.conf') -Raw | gh secret set RCLONE_CONF --repo aniketkumargaikwad/YTAutomation
```
