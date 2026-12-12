<#
Switches the rclone "gdrive" remote to YOUR OWN Google OAuth client and hands the new sign-in to
everything that uses Drive. Run it once, after Part 1 of docs/RCLONE_CLIENT_ID.md.

  powershell -ExecutionPolicy Bypass -File tools\rclone_own_client.ps1 -ClientJson "$env:USERPROFILE\Downloads\client_secret_XXXX.json"

What it does (no secret is printed, and nothing needs copy-pasting):
  1. Backs up rclone.conf, then sets client_id / client_secret on the "gdrive" remote from the JSON file.
  2. Signs in again (a browser opens: pick the Google account that owns the YoutubeAutomation folder).
  3. Checks that Drive lists the StudioShorts folders.
  4. Sends the new rclone.conf to the RCLONE_CONF secret of bean-shorts-studio and YTAutomation.
  5. Gives the dashboard Worker its Drive sign-in (GDRIVE_CLIENT_ID / _SECRET / _REFRESH_TOKEN), so videos
     play in the Shorts Control Room on any device without a Google login.
#>
param(
  [Parameter(Mandatory = $true)][string]$ClientJson,
  [string]$Remote = "gdrive",
  [string]$Worker = "ytautomation-tick-cron",
  [string[]]$Repos = @("aniketkumargaikwad/bean-shorts-studio", "aniketkumargaikwad/YTAutomation")
)
$ErrorActionPreference = "Stop"
function Step($n, $t) { Write-Host "`n[$n/5] $t" -ForegroundColor Cyan }

# ---------- 1. client ID from the downloaded JSON ----------
Step 1 "Reading the client file and updating rclone.conf"
if (-not (Test-Path $ClientJson)) { throw "File not found: $ClientJson (it's the JSON you downloaded in Part 1, step 4)" }
$j = Get-Content $ClientJson -Raw | ConvertFrom-Json
$c = if ($j.installed) { $j.installed } elseif ($j.web) { $j.web } else { $j }
if (-not $c.client_id -or -not $c.client_secret) { throw "That file has no client_id / client_secret. Download the JSON of a 'Desktop app' client again." }
if (-not $j.installed) { Write-Warning "This is not a 'Desktop app' client. If sign-in fails with redirect_uri_mismatch, create a Desktop app client (Part 1, step 4)." }

$conf = (& rclone config file | Select-Object -Last 1).Trim()
if (-not (Test-Path $conf)) { throw "rclone.conf not found at $conf" }
$backup = "$conf.bak-$(Get-Date -Format yyyyMMdd-HHmmss)"
Copy-Item $conf $backup
Write-Host "  backup: $backup"
if (-not ((& rclone listremotes) -contains "${Remote}:")) { throw "rclone has no remote called '$Remote'." }
& rclone config update $Remote client_id $c.client_id client_secret $c.client_secret --non-interactive | Out-Null
if ($LASTEXITCODE -ne 0) { throw "rclone config update failed (rclone.conf is unchanged in $backup)" }

# ---------- 2. sign in with the new client ----------
Step 2 "Signing in to Google with your own client"
Write-Host "  Answer: 'Use web browser' -> y. In the browser pick the account that owns YoutubeAutomation,"
Write-Host "  then Advanced -> Go to ... (unsafe) -> Continue. If asked about a Shared Drive -> n."
& rclone config reconnect "${Remote}:"
if ($LASTEXITCODE -ne 0) { Copy-Item $backup $conf -Force; throw "Sign-in did not finish. The old rclone.conf was put back." }

# ---------- 3. check ----------
Step 3 "Checking Drive"
$folders = & rclone lsf "${Remote}:YoutubeAutomation/StudioShorts" --dirs-only
if ($LASTEXITCODE -ne 0 -or -not $folders) { Copy-Item $backup $conf -Force; throw "Drive check failed (wrong Google account?). The old rclone.conf was put back." }
Write-Host "  StudioShorts folders: $($folders -join ', ')"
$dump = & rclone config dump | Out-String | ConvertFrom-Json
$r = $dump.$Remote
if ($r.client_id -ne $c.client_id) { throw "rclone.conf does not hold the new client_id. Nothing was sent to the cloud." }
$refresh = ($r.token | ConvertFrom-Json).refresh_token
if (-not $refresh) { throw "The new sign-in has no refresh token. Run the script again." }

# ---------- 4. cloud runs (GitHub secrets) ----------
Step 4 "Sending the new rclone.conf to GitHub (RCLONE_CONF)"
foreach ($repo in $Repos) {
  Get-Content $conf -Raw | gh secret set RCLONE_CONF --repo $repo
  if ($LASTEXITCODE -ne 0) { throw "gh secret set failed for $repo (run 'gh auth status')." }
  Write-Host "  $repo ok"
}

# ---------- 5. dashboard Worker ----------
Step 5 "Giving the dashboard Worker its Drive sign-in"
$tmp = Join-Path $env:TEMP ("wr-" + [guid]::NewGuid().ToString("N") + ".json")
try {
  @{ GDRIVE_CLIENT_ID = $c.client_id; GDRIVE_CLIENT_SECRET = $c.client_secret; GDRIVE_REFRESH_TOKEN = $refresh } |
    ConvertTo-Json -Compress | Set-Content -Path $tmp -Encoding ascii -NoNewline
  & npx -y wrangler@4 secret bulk $tmp --name $Worker
  if ($LASTEXITCODE -ne 0) { throw "wrangler could not set the Worker secrets (run 'npx wrangler@4 login' first)." }
} finally { Remove-Item $tmp -Force -ErrorAction SilentlyContinue }

Write-Host "`nDone. Tell Claude 'rclone done'." -ForegroundColor Green
Write-Host "You can now delete $ClientJson, or keep it somewhere private (never in a repo)."
