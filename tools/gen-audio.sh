#!/bin/bash
# Renders app/audio/*.mp3 for every clip in src/lessons.js. Runs in CI (needs internet).
# With VBEE_APP_ID/VBEE_TOKEN secrets: Vbee northern voices, each scored on hỏi/nặng and the best one kept.
# Without them (or if Vbee fails): Microsoft voice via edge-tts.
set -euo pipefail
cd "$(dirname "$0")/.."
node tools/phrases.js > /tmp/clips.json
command -v ffmpeg >/dev/null || { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; }
mkdir -p app/audio .audio-cache
best=""; bestscore=-1
if [ -n "${VBEE_TOKEN:-}" ] && [ -n "${VBEE_APP_ID:-}" ]; then
  # 1) render only the hỏi/nặng words in four northern voices and score them
  timeout 1200 python3 -u tools/vbee_tts.py /tmp/clips.json .audio-cache ${GV_VBEE_VOICES:-ngochuyen maiphuong manhdung thanhlong} --tone-only || true
  for v in ${GV_VBEE_VOICES:-ngochuyen maiphuong manhdung thanhlong}; do
    [ -d ".audio-cache/$v" ] || continue
    s=$(node tools/score_voice.js /tmp/clips.json ".audio-cache/$v"); echo "score $v: $s"
    p=$(echo "$s" | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d["pass"] if d["total"]>=50 else -1)')
    if [ "$p" -gt "$bestscore" ]; then best=$v; bestscore=$p; fi
  done
  # 2) render everything in the winning voice; keep it only if it beats the Microsoft voice's 40/62
  if [ -n "$best" ] && [ "$bestscore" -gt 40 ]; then
    echo "best Vbee voice: $best ($bestscore)"
    timeout 1500 python3 -u tools/vbee_tts.py /tmp/clips.json .audio-cache "$best" || { echo "::warning::Vbee full render failed"; best=""; }
  else
    echo "::warning::No Vbee voice beat the current one"; best=""
  fi
else
  echo "::warning::No VBEE secrets, using edge-tts"
fi
if [ -z "$best" ]; then
  pip install --quiet --upgrade edge-tts
  mkdir -p .audio-cache/edge
  timeout 300 python3 tools/tts.py /tmp/clips.json .audio-cache/edge
  echo "score edge: $(node tools/score_voice.js /tmp/clips.json .audio-cache/edge)"
  best=edge
fi
echo "ENGINE=$best" | tee app/audio/ENGINE
# trim the silence voices leave at both ends; the end is trimmed gently (keeps 250 ms below -65 dB) so the quiet hook of a hỏi tone survives, so tù…ụ…tủ plays at the pace the app asks for
python3 - "$best" <<'PY'
import json, subprocess, sys
src = ".audio-cache/" + sys.argv[1]
for c in json.load(open("/tmp/clips.json", encoding="utf-8")):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", f"{src}/{c['id']}.mp3", "-af",
        "silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.05,areverse,"
        "silenceremove=start_periods=1:start_threshold=-65dB:start_silence=0.25,areverse",
        "-ac", "1", "-ar", "24000", "-b:a", "64k", f"app/audio/{c['id']}.mp3"], check=True)
PY
echo "final: $(node tools/score_voice.js /tmp/clips.json app/audio)"
ls app/audio/*.mp3 | wc -l; du -sh app/audio
