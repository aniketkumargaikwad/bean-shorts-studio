#!/usr/bin/env bash
# The full trough story: opening + the rest (both 720p, 30 fps) -> one graded 1080x1920 plate -> voice, sounds, captions -> reel-standard
# export -> QA. No channel name anywhere: the owner keeps the 3D videos off the existing channels.
#   Usage: tools/finish_full.sh <hi|en> <opening mp4> <part 2 mp4>
set -euo pipefail
L=$1; P1=$2; P2=$3
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/studio3d/out/final"; mkdir -p "$OUT"
read -r _ LAST1 <<< "$(python "$ROOT/studio3d/beats.py" "$L" 1 | tr -d '\r')"
read -r F2 LAST2 <<< "$(python "$ROOT/studio3d/beats.py" "$L" 2 | tr -d '\r')"
frames() { ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$1" | tr -d '\r,'; }
[ "$(frames "$P1")" -eq $((LAST1 + 1)) ] && [ "$(frames "$P2")" -eq $((LAST2 - F2 + 1)) ] || { echo "frame counts do not fit: $(frames "$P1") $(frames "$P2")"; exit 1; }
# 1) one plate: same finish as the approved opening (KEEP_PLATE=1: only sound or captions changed)
[ -n "${KEEP_PLATE:-}" ] || ffmpeg -v error -y -i "$P1" -i "$P2" -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0,scale=1080:1920:flags=lanczos,unsharp=5:5:0.7,eq=saturation=1.4:contrast=1.08,vignette=PI/9,noise=alls=5:allf=t[v]" \
  -map "[v]" -r 30 -c:v libx264 -crf 12 -preset veryfast -pix_fmt yuv420p "$ROOT/studio/public/3d/trough_full_$L.mp4"
# 2) voice, sounds, captions
COMP=$([ "$L" = en ] && echo TroughFullEn || echo TroughFullHi)
(cd "$ROOT/studio" && npx remotion render "$COMP" "$OUT/raw_full_$L.mp4" --log=error --timeout=240000)
# 3) reel standard: H.264 High, yuv420p, BT.709 tags, AAC 48 kHz, -14 LUFS, faststart
NAME=$([ "$L" = en ] && echo WaterTrough_English || echo WaterTrough_Hindi)
ffmpeg -v error -y -i "$OUT/raw_full_$L.mp4" -c:v libx264 -profile:v high -preset slow -crf 18 -maxrate 13M -bufsize 26M -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0 \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$OUT/${NAME}_full.mp4"
# 4) QA
if [ "$L" = hi ]; then
  TEXT="पूरी सर्दी… ये आदमी पटरियों के बीच, लोहे की एक लंबी नाली ठोकता रहा। लोग हँसते थे… पागल है! पर एक तूफ़ानी रात… इसी नाली ने वो कर दिखाया, जो सबसे तेज़ ट्रेन भी नहीं कर पाई। 1860। भाप के इंजन को हर थोड़ी दूर पर रुकना पड़ता था… सिर्फ़ पानी भरने के लिए। पर बिना रुके… चलती ट्रेन में पानी आएगा कैसे? इंजन के नीचे एक चम्मच जैसा स्कूप नीचे गिरता है… और रफ़्तार ही पानी को ऊपर धकेल देती है। कुछ ही सेकंड में हज़ारों लीटर… और ट्रेन रुकी तक नहीं। जिसे सब पागल कह रहे थे… उसी की नाली पर आयरिश मेल 135 किलोमीटर बिना रुके दौड़ी।"
else
  TEXT="All winter, this man hammered a long iron trough between the rails. People laughed. He's mad! But one stormy night, that trough did what the fastest train couldn't. 1860. Steam engines had to stop every few miles, just to drink. So how do you fill a train, without stopping it? A scoop, like a giant spoon, drops under the engine, and speed alone pushes the water up. Thousands of litres in seconds, and the train never slowed. The mad man's trough let the Irish Mail run 84 miles without a single stop."
fi
python -X utf8 "$ROOT/tools/video_qa.py" "$OUT/${NAME}_full.mp4" --lang "$L" --text "$TEXT" --json "$OUT/qa_full_$L.json" || true
