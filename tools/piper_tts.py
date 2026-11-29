"""Fallback renderer: Piper (open-source, offline) Vietnamese voice. Usage: piper_tts.py clips.json out_dir model.onnx"""
import json, os, subprocess, sys, tempfile
clips = json.load(open(sys.argv[1], encoding="utf-8")); out = sys.argv[2]; model = sys.argv[3]
os.makedirs(out, exist_ok=True)
SCALE = {"word": "1.35", "sent": "1.1", "talk": "1.05"}
for c in clips:
    path = os.path.join(out, c["id"] + ".mp3")
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        continue
    text = c["text"] + ("." if c["kind"] == "word" else "")
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        wav = f.name
    subprocess.run(["piper", "-m", model, "--length_scale", SCALE[c["kind"]], "--sentence_silence", "0.35", "-f", wav],
                   input=text.encode("utf-8"), check=True, capture_output=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-af", "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse",
                    "-ac", "1", "-ar", "24000", "-q:a", "4", path], check=True)
    os.unlink(wav)
print(f"rendered {len(clips)} clips with piper {os.path.basename(model)}")
