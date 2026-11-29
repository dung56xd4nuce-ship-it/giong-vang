#!/bin/bash
# Renders app/audio/*.mp3 for every clip in src/lessons.js. Runs in CI (needs internet).
set -euo pipefail
cd "$(dirname "$0")/.."
node tools/phrases.js > /tmp/clips.json
pip install --quiet edge-tts==7.0.2
python3 tools/tts.py /tmp/clips.json app/audio
du -sh app/audio
