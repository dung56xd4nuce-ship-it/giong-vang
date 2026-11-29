#!/bin/bash
# Renders app/audio/*.mp3 for every clip in src/lessons.js. Runs in CI (needs internet).
# First choice: Microsoft neural voice (edge-tts). Fallback: Piper, an open-source voice that runs on the build machine.
set -euo pipefail
cd "$(dirname "$0")/.."
node tools/phrases.js > /tmp/clips.json
mkdir -p app/audio
pip install --quiet --upgrade edge-tts
if timeout 240 python3 tools/tts.py /tmp/clips.json app/audio; then
  echo "ENGINE=edge" | tee app/audio/ENGINE
else
  echo "::warning::edge-tts unavailable, using Piper"
  rm -f app/audio/*.mp3
  pip install --quiet piper-tts
  V=vi_VN-vais1000-medium; B=https://huggingface.co/rhasspy/piper-voices/resolve/main/vi/vi_VN/vais1000/medium
  curl -sSfL -o /tmp/$V.onnx "$B/$V.onnx"; curl -sSfL -o /tmp/$V.onnx.json "$B/$V.onnx.json"
  python3 tools/piper_tts.py /tmp/clips.json app/audio /tmp/$V.onnx
  echo "ENGINE=piper" | tee app/audio/ENGINE
fi
command -v ffmpeg >/dev/null || { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; }
pip install --quiet praat-parselmouth
python3 tools/fix_tone.py /tmp/clips.json app/audio
node tools/check_tone.js /tmp/clips.json app/audio | tail -1
ls app/audio/*.mp3 | wc -l; du -sh app/audio
