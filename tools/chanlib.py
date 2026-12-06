"""Multi-channel helpers: which channel an episode belongs to, where its files live, its upload metadata.

Layout (one folder per channel, any number of channels):
    channels/<slug>/channel.json        identity, language, voice, YouTube settings, brand colours, About copy
    channels/<slug>/brand/              avatar.png, banner.png, watermark.png  (tools/brand.py)
    channels/<slug>/ABOUT.md            copy-paste kit for YouTube Studio      (tools/chanlib.py about <slug>)
    channels/<slug>/videos/<episode>/   <episode>.mp4, thumb.jpg, post.json, qa/
An episode picks its channel by `"channel": "<slug>"` in its script.json, else by language
(the channel whose `language` matches and whose `episode_suffix` the id ends with).
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHANNELS = os.path.join(ROOT, "channels")
EPISODES = os.path.join(ROOT, "studio", "public", "episodes")


def all_channels():
    out = {}
    for d in sorted(os.listdir(CHANNELS)):
        f = os.path.join(CHANNELS, d, "channel.json")
        if os.path.exists(f) and not d.startswith("_"):
            out[d] = json.load(open(f, encoding="utf-8"))
    return out


def script(ep):
    return json.load(open(os.path.join(EPISODES, ep, "script.json"), encoding="utf-8"))


def channel_of(ep):
    spec = script(ep)
    chans = all_channels()
    if spec.get("channel") in chans:
        return spec["channel"]
    lang = spec.get("lang", "en")
    cands = [s for s, c in chans.items() if c["language"] == lang and ep.endswith(c.get("episode_suffix", "")) ]
    cands.sort(key=lambda s: -len(chans[s].get("episode_suffix", "")))
    if not cands:
        raise SystemExit(f"no channel for episode {ep} (lang {lang}); add one in channels/")
    return cands[0]


def video_dir(ep):
    d = os.path.join(CHANNELS, channel_of(ep), "videos", ep)
    os.makedirs(d, exist_ok=True)
    return d


def video_path(ep):
    return os.path.join(video_dir(ep), f"{ep}.mp4")


def post_meta(ep):
    """YouTube title / description / tags / hashtags for an episode, in its channel's voice."""
    spec, ch = script(ep), all_channels()[channel_of(ep)]
    p = spec.get("post", {})
    title = re.sub(r"\s+", " ", p.get("hook_text") or spec["title"]).strip()
    if len(title) > 95: title = title[:92].rstrip() + "…"
    tags_h = list(dict.fromkeys((p.get("hashtags") or []) + ch["about"]["default_hashtags"]))
    hashtags = [h for h in tags_h if h.startswith("#")][:6]
    if "#shorts" not in [h.lower() for h in hashtags]: hashtags = ["#shorts"] + hashtags[:5]
    desc = f"{p.get('caption', '').strip()}\n\n{ch['about']['video_footer']}"
    extra = [h for h in hashtags if h not in ch["about"]["video_footer"]]
    if extra: desc += " " + " ".join(extra)
    tags = list(dict.fromkeys([h.lstrip("#") for h in hashtags if h.lower() != "#shorts"] + ch["about"]["keywords"]))[:20]
    return {"episode": ep, "channel": channel_of(ep), "yta_key": ch["yta_key"], "language": ch["language"],
            "title": title, "description": desc, "tags": tags, "hashtags": hashtags,
            "category_id": ch["youtube"]["category_id"], "format": spec.get("format", ""),
            "score": score_of(ep, ch)}


def score_of(ep, ch):
    """Posting priority for the uploader: earlier in channel.json "posting_priority" = higher score."""
    base = ep[: -len(ch.get("episode_suffix", ""))] if ch.get("episode_suffix") and ep.endswith(ch["episode_suffix"]) else ep
    order = ch.get("posting_priority", [])
    return 95 - order.index(base) if base in order else 75


def write_post(ep, thumb_at=1.0):
    d = video_dir(ep); meta = post_meta(ep)
    json.dump(meta, open(os.path.join(d, "post.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    mp4 = os.path.join(d, f"{ep}.mp4")
    if os.path.exists(mp4):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(thumb_at), "-i", mp4, "-frames:v", "1", "-q:v", "3",
                        os.path.join(d, "thumb.jpg")], check=False)
    return meta


def write_about(slug):
    ch = all_channels()[slug]; a = ch["about"]; y = ch["youtube"]
    md = f"""# {ch['name']}{' · ' + ch['name_native'] if ch.get('name_native') else ''}: YouTube Studio setup kit

Paste these into **YouTube Studio → Customization** and **Settings**.

| Field | Value |
|---|---|
| Channel name | {ch['name']} |
| Handle | {ch['handle']} (backup: {ch.get('handle_backup', '')}) |
| Language | {ch['language']} |
| Default category | {y['category_name']} ({y['category_id']}) |
| Made for kids | No |
| Profile picture | `brand/avatar.png` (800×800) |
| Banner | `brand/banner.png` (2560×1440; text inside the mobile-safe area) |
| Video watermark | `brand/watermark.png` (150×150, display: entire video) |
| Posting slots ({y['timezone']}) | {', '.join(f'{h}:00' for h in y['posting_slots_local'])} |

## Description
```
{a['description']}
```

## Channel keywords (Settings → Channel → Basic info → Keywords)
```
{', '.join(a['keywords'])}
```

## Default upload settings (Settings → Upload defaults)
- Description footer:
```
{a['video_footer']}
```
- Category: {y['category_name']} · Visibility: Public · Not made for kids · Allow embedding

## Playlists to create
""" + "\n".join(f"- **{pl['title']}**: {pl['description']}" for pl in a["playlists"]) + "\n"
    open(os.path.join(CHANNELS, slug, "ABOUT.md"), "w", encoding="utf-8").write(md)
    return md


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "list"
    if cmd == "list":
        for s, c in all_channels().items():
            vids = os.listdir(os.path.join(CHANNELS, s, "videos")) if os.path.isdir(os.path.join(CHANNELS, s, "videos")) else []
            print(f"{s:16} {c['name']:16} {c['handle']:18} {c['language']}  {len(vids)} videos")
    elif cmd == "about":
        for s in (sys.argv[2:] or all_channels()): write_about(s); print("wrote", s, "ABOUT.md")
    elif cmd == "post":
        for ep in sys.argv[2:]: print(json.dumps(write_post(ep), ensure_ascii=False)[:200])
    elif cmd == "where":
        for ep in sys.argv[2:]: print(ep, "->", channel_of(ep), video_dir(ep))
