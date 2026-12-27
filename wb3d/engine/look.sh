#!/bin/bash
# Look at frames of ONE scene: bash look.sh <scene file without .py> <frame,frame,...> [percent 30] [samples 8]   -> out/look/<scene>/sheet.jpg (frame numbers under the pictures)
cd "$(dirname "$0")" || exit 1; O="out/look/$1"; rm -rf "$O"; mkdir -p "$O"
blender -b --factory-startup --python-exit-code 1 -P "3D-leg/blender/$1.py" -- render "$2" "${3:-30}" "${4:-8}" "$O" > /tmp/look.log 2>&1 || { grep -aE "Error|line [0-9]+|assert" /tmp/look.log | tail -12; exit 1; }
grep -aE "^BUILD|^INFO" /tmp/look.log; montage $(for f in $O/0*.jpg; do echo -label "$(basename "$f" .jpg)" "$f"; done) -geometry 324x576+4+4 -tile 5x -quality 90 "$O/sheet.jpg" && echo "$O/sheet.jpg"
