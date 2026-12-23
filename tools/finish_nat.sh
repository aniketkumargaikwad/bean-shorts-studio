#!/usr/bin/env bash
# The water-trough film with its natural voice: captions + sounds + export. Needs tools/trough_retime.py's files in studio/public/3d
# and studio/src/engine/trough_nat_<lang>.json.    Usage: tools/finish_nat.sh <hi|en>
set -euo pipefail
L=$1; ROOT="$(cd "$(dirname "$0")/.." && pwd)"; OUT="$ROOT/studio3d/out/final"
COMP=$([ "$L" = en ] && echo TroughFullEn || echo TroughFullHi); NAME=$([ "$L" = en ] && echo WaterTrough_English || echo WaterTrough_Hindi)
(cd "$ROOT/studio" && npx remotion render "$COMP" "$OUT/raw_nat_$L.mp4" --log=error --timeout=240000 --concurrency=2)
ffmpeg -v error -y -i "$OUT/raw_nat_$L.mp4" -c:v libx264 -profile:v high -preset medium -crf 18 -maxrate 13M -bufsize 26M -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0 \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$OUT/${NAME}_natural.mp4"
ls -la "$OUT/${NAME}_natural.mp4"
