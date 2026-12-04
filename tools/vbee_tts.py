"""Render model clips with Vbee (Vietnamese TTS). Usage: vbee_tts.py clips.json cache_dir
Credentials come from env VBEE_APP_ID / VBEE_TOKEN (GitHub secrets), never from the repo.
Each northern voice is rendered into cache_dir/<voice>/<id>.mp3; clips already cached are skipped."""
import json, os, subprocess, sys, time, urllib.error

API = "https://api.vbee.vn/v1/tts"
VOICES = {  # name -> candidate codes (the first one Vbee accepts is used)
    "ngochuyen": ["hn_female_ngochuyen_full_48k-fhg"],
    "maiphuong": ["hn_female_maiphuong_vdts_48k-fhg", "hn_female_maiphuong_full_48k-fhg", "hn_female_maiphuong_vdts_48k-hsmm"],
}
SPEED = {"word": 0.8, "sent": 0.9, "talk": 0.95}

def call(code, text, speed):
    """One request through curl with a hard 45 s limit, so a stalled stream can never hang the build."""
    body = json.dumps({"text": text, "voiceCode": code, "outputFormat": "mp3", "bitrate": 128,
                       "speed": speed, "mode": "sync"})
    out = "/tmp/vbee.out"
    r = subprocess.run(["curl", "-sS", "--max-time", "45", "--connect-timeout", "15", "-o", out,
                        "-w", "%{http_code} %{content_type} %{size_download}", "-X", "POST", API,
                        "-H", "Authorization: Bearer " + os.environ["VBEE_TOKEN"],
                        "-H", "App-Id: " + os.environ["VBEE_APP_ID"],
                        "-H", "Content-Type: application/json", "--data-binary", body],
                       capture_output=True, text=True)
    info = r.stdout.strip()
    data = open(out, "rb").read() if os.path.exists(out) else b""
    if r.returncode != 0:
        raise RuntimeError(f"curl {r.returncode} {r.stderr.strip()[:120]} ({info}, {len(data)} bytes)")
    code_ = int(info.split()[0])
    if code_ != 200 or data[:1] == b"{":
        raise urllib.error.HTTPError(API, code_, data[:200].decode("utf-8", "replace"), None, None)
    return data

def render(code, c, path):
    text = c["text"] + ("." if c["kind"] == "word" else "")
    for attempt in range(5):
        try:
            data = call(code, text, SPEED[c["kind"]])
            if len(data) < 800:
                raise RuntimeError("audio too short")
            open(path, "wb").write(data)
            return
        except urllib.error.HTTPError as e:
            msg = e.msg
            if e.code in (400, 401):
                raise RuntimeError(f"{e.code} {msg}")
            print("retry", e.code, msg, flush=True)
        except Exception as e:
            print("retry", c["text"][:20], e, flush=True)
        time.sleep(2 + 2 * attempt)
        if attempt >= 2 and c is FIRST[0]:
            break
    raise RuntimeError("gave up on " + c["text"])

FIRST = [None]

def main():
    clips = json.load(open(sys.argv[1], encoding="utf-8"))
    cache = sys.argv[2]
    FIRST[0] = clips[0]
    done = []
    for name, codes in VOICES.items():
        out = os.path.join(cache, name)
        os.makedirs(out, exist_ok=True)
        code = None
        for cand in codes:
            try:
                render(cand, clips[0], os.path.join(out, clips[0]["id"] + ".mp3"))
                code = cand
                break
            except RuntimeError as e:
                print(f"voice {cand} rejected: {e}", flush=True)
                if str(e).startswith("401"):
                    sys.exit("Vbee rejected the credentials (401). Check VBEE_APP_ID / VBEE_TOKEN.")
        if not code:
            continue
        n = 0
        for c in clips:
            p = os.path.join(out, c["id"] + ".mp3")
            if os.path.exists(p) and os.path.getsize(p) > 800:
                continue
            render(code, c, p)
            n += 1
            if n % 20 == 0:
                print(f"  {name}: {n} clips", flush=True)
        print(f"vbee {name} ({code}): {n} new, {len(clips)} total", flush=True)
        done.append(name)
    if not done:
        sys.exit("no Vbee voice could be used")

main()
