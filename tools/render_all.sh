#!/usr/bin/env bash
# Render + master + QA a list of episodes sequentially. Usage: bash tools/render_all.sh id1 id2 ...
# Each render has a 40-min watchdog and one retry (low-RAM laptops can stall the headless browser).
cd "$(dirname "$0")/.."
export PYTHONIOENCODING=utf-8
LOG=channels/_shared/render_log.txt
kill_render() {
  if command -v powershell >/dev/null 2>&1; then
    powershell -NoProfile -Command "Get-Process chrome-headless-shell -ErrorAction SilentlyContinue | Stop-Process -Force" >/dev/null 2>&1
  else
    pkill -f chrome-headless-shell >/dev/null 2>&1 || true
  fi
}
for ep in "$@"; do
  ok=0
  for attempt in 1 2; do
    echo "[$(date +%H:%M)] START $ep (try $attempt)" >> "$LOG"
    if timeout 2400 python tools/make.py "$ep" --skip-tts > "channels/_shared/.render_$ep.log" 2>&1; then ok=1; break; fi
    kill_render; rm -f channels/*/videos/"$ep"/"${ep}_raw.mp4"
  done
  if [ $ok = 1 ]; then python tools/qa.py "$ep" 8 | head -1 >> "$LOG"; python tools/flashcheck.py "$ep" >> "$LOG"; rm -f "channels/_shared/.render_$ep.log"
  else echo "FAILED $ep (see channels/_shared/.render_$ep.log)" >> "$LOG"; fi
done
echo "[$(date +%H:%M)] ALL DONE" >> "$LOG"
