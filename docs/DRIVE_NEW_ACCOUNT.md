# Move production to a Google account with more storage

**Done on 26 Dec 2026.** `gdrive` is now the big account; `gdrive_old` (laptop only) is the backup.

Why: every video, render piece and engine file lives in one 15 GB Google account, and on 26 Dec 2026 it was full, which
stopped production. Nothing has to be signed out: production holds its own Drive sign-in, separate from Chrome.

## Owner (once, about 3 minutes)

1. In the Chrome window of the 1 TB account open https://one.google.com/storage and check that it says 1 TB (or more).
   Keep that window in front: the sign-in opens in the Chrome window used last.
2. Run `python "C:\Users\Aniket\Personal projects\3DShortClips\tools\drive_new_account.py"`
3. Pick the 1 TB account, then **Advanced > Go to ... (unsafe) > Continue / Allow** (it is our own app, not reviewed by Google).
4. PowerShell says **DONE** with the new account and its free space. Tell Claude: **drive signed in**.

If it says NOT DONE, nothing changed; run step 2 again. Never delete the old Google account: the Google app that signs
everything in (Drive and YouTube) may belong to it.

## Claude (after "drive signed in")

1. Copy `gdrive:YoutubeAutomation` to `gdrive_new:YoutubeAutomation` while production goes on, then `rclone check` both sides.
   Google-side copy (`--drive-server-side-across-configs`) needs the folder shared with the new account: remove the share after.
2. When no `toon`, `post`, `render3d`, `tick` or `review` run is active: disable those workflows, copy the differences, check again.
3. The files get new ids: replace every `drive_id` in YTAutomation `state/queue.json` and `state/published.json` by path.
4. Swap the sign-ins: old section becomes `gdrive_old`, new one becomes `gdrive`. Set `RCLONE_CONF` in both repos and
   `GDRIVE_REFRESH_TOKEN` in the Worker `ytautomation-tick-cron`. Enable the workflows.
5. Check: one `tick` run, one `post` run, a video playing on the dashboard, a `toon` run saving a file.
6. The old files stay as a backup until the owner says to delete them. Undo: the `rclone.conf.bak-...` file and step 4 again.
