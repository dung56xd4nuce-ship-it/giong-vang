"""Make every "hỏi" model word show the textbook contour: dip, then a clear rise.

Neural voices often read a lone hỏi syllable (mở, nghỉ, sửa...) as a plain fall, which is the
very habit learners are trying to fix. For each word clip with a hỏi tone whose measured rise is
too small, the pitch is redrawn with Praat (PSOLA resynthesis) to follow the same template the
app scores against, and the second half is stretched slightly so the hook is audible.
Usage: fix_tone.py clips.json audio_dir
"""
import json, math, os, subprocess, sys, tempfile
import parselmouth
from parselmouth.praat import call

HOI = set("ảẩẳẻểỉỏổởủửỷ")
st = lambda f, s: f * 2 ** (s / 12)

def contour(snd):
    p = snd.to_pitch_ac(time_step=0.01, pitch_floor=75, pitch_ceiling=500)
    pts = [(p.xs()[i], p.selected_array["frequency"][i]) for i in range(p.n_frames)]
    v = [(t, f) for t, f in pts if f > 0]
    if not v: return v
    med = sorted(f for _, f in v)[len(v) // 2]
    return [(t, f) for t, f in v if abs(12 * math.log2(f / med)) < 7]  # drop octave jumps and stray frames

def rise_after_min(v):
    if len(v) < 6: return 0.0
    i = min(range(len(v)), key=lambda k: v[k][1])
    end = sorted(f for _, f in v[-3:])[1]
    return 12 * math.log2(end / v[i][1])

def fix(path):
    with tempfile.TemporaryDirectory() as d:
        wav = os.path.join(d, "a.wav")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", path, "-ac", "1", "-ar", "24000", wav], check=True)
        snd = parselmouth.Sound(wav)
        v = contour(snd)
        before = rise_after_min(v)
        if before >= 3.0 or len(v) < 6:
            return before, None
        t0, t1 = v[0][0], v[-1][0]
        D = t1 - t0
        F = sorted(f for _, f in v[:4])[len(v[:4]) // 2]
        man = call(snd, "To Manipulation", 0.01, 75, 500)
        tier = call("Create PitchTier", "p", snd.xmin, snd.xmax)
        # same shape as the app's dashed hỏi template: 0, -2.5, -5, -4, -1 semitones
        for frac, semis in [(0, 0), (0.25, -2.2), (0.5, -4.6), (0.68, -4.4), (0.84, -2.4), (1.0, 0.4)]:
            call(tier, "Add point", t0 + frac * D, st(F, semis))
        call(tier, "Add point", snd.xmax, st(F, 0.4))  # hold the top: no drop after the hook
        call([tier, man], "Replace pitch tier")
        dur = call("Create DurationTier", "d", snd.xmin, snd.xmax)
        call(dur, "Add point", t0 + 0.45 * D, 1.0)
        call(dur, "Add point", t0 + 0.55 * D, 1.3)
        call(dur, "Add point", t1, 1.3)
        call(dur, "Add point", min(snd.xmax, t1 + 0.02), 1.0)
        call([dur, man], "Replace duration tier")
        out = call(man, "Get resynthesis (overlap-add)")
        after = rise_after_min(contour(out))
        out.save(wav, "WAV")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-ac", "1", "-ar", "24000", "-q:a", "4", path], check=True)
        return before, after

clips = json.load(open(sys.argv[1], encoding="utf-8"))
n = 0
for c in clips:
    if c["kind"] != "word" or not (set(c["text"].lower()) & HOI):
        continue
    path = os.path.join(sys.argv[2], c["id"] + ".mp3")
    before, after = fix(path)
    if after is not None:
        n += 1
        print(f"reshaped {c['text']}: rise {before:+.1f} -> {after:+.1f} st")
print(f"reshaped {n} hỏi clips")
