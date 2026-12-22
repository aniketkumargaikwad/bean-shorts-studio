"""Fail a voice script that uses an emotion tag outside the owner's upbeat list (21 Dec 2026).

usage: python tools/voices/check_tags.py <file or text>   -> exit 1 and the bad tags, if any
"""
import re, sys
from pathlib import Path

ALLOWED = {"excited", "amused", "chuckles", "laughs", "happy", "playful", "curious"}


def bad_tags(text):
    return sorted({t for t in re.findall(r"\[([a-z][a-z ]*)\]", text) if t not in ALLOWED})


if __name__ == "__main__":
    arg = sys.argv[1]
    text = Path(arg).read_text(encoding="utf-8") if Path(arg).exists() else arg
    bad = bad_tags(text)
    print("tags ok" if not bad else "not allowed: " + ", ".join(bad))
    sys.exit(1 if bad else 0)
