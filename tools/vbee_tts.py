"""Render model clips with Vbee (Vietnamese TTS, legacy app API).
Usage: vbee_tts.py clips.json cache_dir voice_name [voice_name...] [--tone-only]
Credentials come from env VBEE_APP_ID / VBEE_TOKEN (GitHub secrets), never from the repo.
Clips go to cache_dir/<voice_name>/<id>.mp3; clips already cached are skipped.
Flow (docs: api-docs.vbee.vn, "Text to Speech (Legacy)"): POST /api/v1/tts -> request_id,
then GET /api/v1/tts/<request_id> until it is done and download its audio_link."""
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

BASE = "https://vbee.vn/api/v1/tts"
VOICES = {"ngochuyen": "hn_female_ngochuyen_full_48k-fhg", "maiphuong": "hn_female_maiphuong_vdts_48k-fhg",
          "manhdung": "hn_male_manhdung_news_48k-fhg", "thanhlong": "hn_male_thanhlong_talk_48k-fhg"}
SPEED = {"word": "0.8", "sent": "0.9", "talk": "1.0"}
HOI_NANG = set("ảẩẳẻểỉỏổởủửỷạậặẹệịọộợụựỵ")

def curl(args, timeout=40):
    r = subprocess.run(["curl", "-sS", "--max-time", str(timeout), "--connect-timeout", "15"] + args,
                       capture_output=True)
    if r.returncode != 0:
        raise RuntimeError("curl %d %s" % (r.returncode, r.stderr.decode()[:150]))
    return r.stdout

def secret(name):
    """Secrets pasted by hand often carry a trailing newline or the 'ID:'/'Token:' label; a newline
    inside a header ends the headers early and breaks the request, so clean them."""
    v = os.environ[name].strip()
    for label in ("ID:", "Id:", "App ID:", "Token:", "Bearer "):
        if v.startswith(label):
            v = v[len(label):].strip()
    return v.split()[0] if v.split() else v

def auth():
    return ["-H", "Authorization: Bearer " + secret("VBEE_TOKEN"), "-H", "App-Id: " + secret("VBEE_APP_ID")]

def api(args):
    out = curl(args)
    try:
        j = json.loads(out)
    except ValueError:
        raise RuntimeError("not JSON: %r" % out[:150])
    if j.get("status") != 1:
        raise RuntimeError("Vbee error %s %s" % (j.get("error_code"), j.get("error_message")))
    return j["result"]

def render(code, c, path, wspeed=None):
    text = c["text"] + ("." if c["kind"] == "word" else "")
    body = json.dumps({"app_id": secret("VBEE_APP_ID"), "response_type": "indirect",
                       "callback_url": "https://example.com/vbee-callback", "input_text": text,
                       "voice_code": code, "audio_type": "mp3", "bitrate": 128, "speed_rate": (wspeed if (wspeed and c["kind"] == "word") else SPEED[c["kind"]])})
    last = None
    for attempt in range(3):
        try:
            rid = api(["-X", "POST", BASE, "-H", "Content-Type: application/json", "--data-binary", body] + auth())["request_id"]
            for _ in range(60):
                time.sleep(1.5)
                res = api([BASE + "/" + rid] + auth())
                st = str(res.get("status", "")).upper()
                if st == "SUCCESS" and res.get("audio_link"):
                    data = curl(["-L", res["audio_link"]], timeout=60)
                    if len(data) < 800:
                        raise RuntimeError("audio too short")
                    open(path, "wb").write(data)
                    return
                if st in ("FAILURE", "FAILED", "ERROR"):
                    raise RuntimeError("request failed: %s" % res)
            raise RuntimeError("timed out waiting for " + rid)
        except RuntimeError as e:
            last = e
            if "error" in str(e).lower() and ("token" in str(e).lower() or "401" in str(e)):
                break
            time.sleep(2 + 3 * attempt)
    raise RuntimeError("%s: %s" % (c["text"], last))

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    tone_only = "--tone-only" in sys.argv
    clips = json.load(open(args[0], encoding="utf-8"))
    cache, names = args[1], args[2:]
    if tone_only:
        clips = [c for c in clips if c["kind"] == "word" and set(c["text"]) & HOI_NANG]
    ok = []
    for name in names:
        base, _, wsp = name.partition("@")  # e.g. maiphuong@0.5 = slower single words
        code = VOICES[base]
        out = os.path.join(cache, name)
        os.makedirs(out, exist_ok=True)
        todo = [c for c in clips if not (os.path.exists(os.path.join(out, c["id"] + ".mp3")) and
                                        os.path.getsize(os.path.join(out, c["id"] + ".mp3")) > 800)]
        try:  # first clip alone: fail fast on a bad voice or bad credentials
            if todo:
                render(code, todo[0], os.path.join(out, todo[0]["id"] + ".mp3"), wsp or None)
        except RuntimeError as e:
            print("voice %s unusable: %s" % (name, e), flush=True)
            continue
        errors = []
        def job(c):
            try:
                render(code, c, os.path.join(out, c["id"] + ".mp3"), wsp or None)
            except RuntimeError as e:
                errors.append(str(e))
        with ThreadPoolExecutor(4) as ex:
            list(ex.map(job, todo[1:]))
        print("vbee %s: %d rendered, %d failed%s" % (name, len(todo) - len(errors), len(errors),
              (" e.g. " + errors[0]) if errors else ""), flush=True)
        if not errors:
            ok.append(name)
    if not ok:
        sys.exit("no Vbee voice rendered completely")
    print("OK_VOICES=" + ",".join(ok))

main()
