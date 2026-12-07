# Your own Google client ID for rclone (about 10 minutes, once)

**Why:** right now the `gdrive` remote uses rclone's shared client ID, because `client_id` is empty in
your rclone.conf. rclone says that shared ID stops working during 2026. When it does, every cloud run
(Bean Shorts production and the YTAutomation tick) loses Drive access. With your own ID, nothing
changes except that the access is yours.

**Shortcut:** you already have a Google Cloud project that is set to **In production**: the one
YTAutomation uses for YouTube uploads. We reuse it, so you don't need to fill in Branding or publish
anything new. Drive and YouTube have separate quotas, so uploads are not affected.

## Part 1: In Google Cloud Console (browser)

1. Open https://console.cloud.google.com/ and pick **the project YTAutomation uses** in the project
   picker at the top left. It's the one where "YouTube Data API v3" is enabled.
2. Go to **APIs & Services → Library**, search for **Google Drive API**, open it and click **Enable**.
3. Go to **Google Auth Platform → Data Access** (older menus call it "OAuth consent screen → Scopes").
   Click **Add or remove scopes**. Scroll to **Manually add scopes**, paste
   `https://www.googleapis.com/auth/drive`, then click **Add to table → Update**, then **Save** at the bottom.
4. Go to **Google Auth Platform → Clients** and click **+ Create client**.
   - Application type: **Desktop app**. Name: `rclone-studio`.
   - Click **Create**. A box shows the **Client ID** and **Client secret**. Click **Download JSON** and keep
     the file somewhere private. Don't paste these values into chat or commit them.
5. Go to **Google Auth Platform → Audience** and check that the status says **In production**.
   - If it says **Testing**, click **Publish app**. In Testing mode the login expires every 7 days and
     the cloud runs would start failing every week.

## Part 2: On your laptop (PowerShell), once

6. Run:
   ```powershell
   rclone config
   ```
   - Type `e` (edit existing remote) and choose **gdrive**.
   - **client_id**: paste the Client ID. **client_secret**: paste the Client secret.
   - **scope**: press Enter to keep the current value (full drive access).
   - Accept the defaults (press Enter) for everything else until it asks
     **"Already have a token - refresh?"**. Answer `y`.
   - **"Use web browser to automatically authenticate?"**: `y`.
7. A browser opens. Sign in with **the Google account that owns the YoutubeAutomation Drive folder**.
   - Google shows **"Google hasn't verified this app"**. That's expected for a personal app: click
     **Advanced → Go to rclone-studio (unsafe)**, then **Continue / Allow**.
   - The page then says "Success". Go back to PowerShell.
   - **Shared Drive?** `n`. Then `y` to keep the remote, and `q` to quit.
8. Test it (you should see the `bean-explains` and `bean-samjhaye` folders):
   ```powershell
   rclone lsf gdrive:YoutubeAutomation/StudioShorts
   ```

## Part 3: Give the cloud the new config (two repos)

Pipe the file. Don't use `--body`, because PowerShell strips the quote marks.

9.
   ```powershell
   Get-Content (Join-Path $env:APPDATA 'rclone\rclone.conf') -Raw | gh secret set RCLONE_CONF --repo aniketkumargaikwad/bean-shorts-studio
   ```
10.
   ```powershell
   Get-Content (Join-Path $env:APPDATA 'rclone\rclone.conf') -Raw | gh secret set RCLONE_CONF --repo aniketkumargaikwad/YTAutomation
   ```
11. Tell Claude "rclone done". It runs a check in both repos (Drive list and upload) and confirms.

## If something goes wrong

| What you see | Fix |
|---|---|
| `Error 403: access_denied` in the browser | Step 5: the app is in Testing and your account isn't a test user. Publish it, or add yourself under Audience → Test users. |
| `invalid_client` | The ID or secret has a typo. Repeat step 6 and paste them again. |
| Cloud run says "RCLONE_CONF lost its quote marks" | Repeat steps 9–10 exactly (pipe the file). |
| `rclone lsf` works on the laptop but the cloud fails | The secret still holds the old config. Repeat steps 9–10. |
