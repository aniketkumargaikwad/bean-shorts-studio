# Vendored scorers (unchanged copies)

Used by `tools/score_script.py` to score every Bean script, in the cloud and locally. Copied byte for byte
from the owner's security-reviewed skill installs (TravelInfluencer `docs/SETUP.md`, "Agent skills"):

| Folder | Source repo | Commit | License |
|---|---|---|---|
| `ig-reel/`, `ig-caption/`, `ig-human/` | Jakeschincariol/instagram-agent-skill | `d03c56bb598be770c60b201f94237e5d1a4268a6` | MIT (`LICENSE-instagram-agent-skill`) |
| `yt-script/`, `yt-package/` | Jakeschincariol/youtube-agent-skill | `a2feb2104981a375ffd4f87ee04f4f5344ac43c6` | MIT (`LICENSE-youtube-agent-skill`) |

Standard library only, no network, no keys. To update: review the new upstream version first, then copy.
