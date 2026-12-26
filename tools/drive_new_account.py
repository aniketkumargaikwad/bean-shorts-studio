"""Sign in to the Google account that will hold the production files from now on (the one with more storage).

    python tools/drive_new_account.py

It adds a second Drive connection, "gdrive_new", next to the current one. It copies nothing, deletes nothing and
switches nothing: production keeps using "gdrive" until the files are copied and checked. No password or key is shown.
Docs: docs/DRIVE_NEW_ACCOUNT.md
"""
import configparser, datetime as dt, json, shutil, subprocess, sys, urllib.request
from pathlib import Path

OLD, NEW, NEED_GB = "gdrive", "gdrive_new", 50


def rclone(*a):
    return subprocess.run(["rclone", *a], capture_output=True, text=True, encoding="utf-8", errors="replace")


def conf_path():
    return Path(rclone("config", "file").stdout.strip().splitlines()[-1].strip())


def read(path):
    c = configparser.RawConfigParser()
    c.optionxform = str
    c.read(path, encoding="utf-8")
    return c


def write(path, c):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        c.write(f)


def drop_new(path):
    c = read(path)
    if c.remove_section(NEW):
        write(path, c)


def who(remote):
    """(email, total GB, free GB) of the account behind a connection. "No limit" counts as plenty."""
    if rclone("about", f"{remote}:").returncode:   # also refreshes the sign-in
        raise RuntimeError("Google did not accept the sign-in")
    token = json.loads(json.loads(rclone("config", "dump").stdout)[remote]["token"])["access_token"]
    req = urllib.request.Request("https://www.googleapis.com/drive/v3/about?fields=user(emailAddress),storageQuota",
                                 headers={"Authorization": f"Bearer {token}"})
    j = json.load(urllib.request.urlopen(req, timeout=30))
    q = j["storageQuota"]
    total = int(q.get("limit") or 10 ** 15) / 2 ** 30
    return j["user"]["emailAddress"], total, total - int(q.get("usage", 0)) / 2 ** 30


def problem(old, new):
    """Why this account cannot be used, or None."""
    if new[0].lower() == old[0].lower():
        return f"You picked {new[0]}, which is the account production uses today. Run this again and pick the other one."
    if new[2] < NEED_GB:
        return f"{new[0]} has only {new[2]:.0f} GB free of {new[1]:.0f} GB, so it is not the big one. Run this again and pick the other one."
    return None


def main():
    path = conf_path()
    c = read(path)
    if not c.has_section(OLD):
        sys.exit(f'The current Drive connection "{OLD}" is missing in {path}. Tell Claude.')
    old = who(OLD)
    print(f"Production uses now: {old[0]} ({old[2]:.1f} GB free of {old[1]:.0f} GB)")

    backup = path.with_name(f"{path.name}.bak-{dt.datetime.now():%Y%m%d-%H%M%S}")
    shutil.copy2(path, backup)
    c = read(path)
    c.remove_section(NEW)
    c.add_section(NEW)
    for k in ("type", "client_id", "client_secret", "scope"):   # same Google app, other account
        c.set(NEW, k, c.get(OLD, k))
    write(path, c)

    print("\nChrome opens now. Pick the account with the 1 TB plan and allow access."
          "\nWrong Chrome window? Copy the http://127.0.0.1:53682/... link printed below into the right one.\n", flush=True)
    try:
        ok = subprocess.run(["rclone", "config", "reconnect", f"{NEW}:", "--auto-confirm"]).returncode == 0
        new = who(NEW) if ok else None
        bad = problem(old, new) if new else "The sign-in did not finish. Run this again."
    except (Exception, KeyboardInterrupt) as e:
        bad = f"The sign-in did not finish ({type(e).__name__}). Run this again."
    if bad:
        drop_new(path)
        sys.exit(f"\nNOT DONE. {bad}\nNothing changed: production keeps working as before.")
    print(f"\nDONE. New account: {new[0]} ({new[2]:.0f} GB free of {new[1]:.0f} GB)\nNow tell Claude: drive signed in")


if __name__ == "__main__":
    main()
