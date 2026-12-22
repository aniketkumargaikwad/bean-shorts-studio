#!/usr/bin/env bash
# Finish a rendered 3D preview: 720p frames video -> 1080x1920 graded plate -> Remotion (voice, SFX, captions)
# -> reel-standard export -> QA.   Usage: tools/finish_3d.sh <hi|en> <rendered 720p mp4>
set -euo pipefail
L=$1; SRC=$2
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/studio3d/out/final"; mkdir -p "$OUT"
# 1) plate: lanczos upscale, gentle sharpen, film look (a touch of contrast and colour, light vignette, fine grain), BT.709.
#    22 Dec 2026: the old, heavier vignette took away contrast and light; this one passes every look measure
ffmpeg -v error -y -i "$SRC" -vf "scale=1080:1920:flags=lanczos,unsharp=5:5:0.7,eq=saturation=1.4:contrast=1.08,vignette=PI/9,noise=alls=5:allf=t" \
  -c:v libx264 -crf 12 -preset veryfast -pix_fmt yuv420p "$ROOT/studio/public/3d/trough_v2_$L.mp4"
# 2) composite: voice, sound design, kinetic captions
COMP=$([ "$L" = en ] && echo Bean3DTroughEn || echo Bean3DTroughHi)
(cd "$ROOT/studio" && npx remotion render "$COMP" "$OUT/raw_$L.mp4" --log=error)
# 3) export to the reel standard: H.264 High, yuv420p, BT.709 tags, AAC 48 kHz, -14 LUFS, faststart
NAME=$([ "$L" = en ] && echo BeanExplains3D || echo BeanSamjhaye3D)
ffmpeg -v error -y -i "$OUT/raw_$L.mp4" -c:v libx264 -profile:v high -preset slow -crf 17 -maxrate 20M -bufsize 40M -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0 \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$OUT/${NAME}_trough_v2.mp4"
# 4) QA (spec, loudness, black, frozen, silence, hook, cuts, look vs the references, voice vs script)
if [ "$L" = hi ]; then
  TEXT="पूरी सर्दी… ये आदमी पटरियों के बीच, लोहे की एक लंबी नाली ठोकता रहा। लोग हँसते थे… पागल है! पर एक तूफ़ानी रात… इसी नाली ने वो कर दिखाया, जो सबसे तेज़ ट्रेन भी नहीं कर पाई।"
else
  TEXT="All winter, this man hammered a long iron trough between the rails. People laughed. He's mad! But one stormy night, that trough did what the fastest train couldn't."
fi
python -X utf8 "$ROOT/tools/video_qa.py" "$OUT/${NAME}_trough_v2.mp4" --lang "$L" --text "$TEXT" --json "$OUT/qa_$L.json" || true
