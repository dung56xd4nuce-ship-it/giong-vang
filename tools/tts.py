"""Render model clips to MP3 with a Vietnamese neural voice (edge-tts). Usage: tts.py clips.json out_dir"""
import asyncio, json, os, sys
import edge_tts

VOICE = os.environ.get("GV_VOICE", "vi-VN-HoaiMyNeural")
RATE = {"word": "-20%", "sent": "-8%", "talk": "-5%"}

async def one(sem, c, out):
    path = os.path.join(out, c["id"] + ".mp3")
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        return True
    text = c["text"] + ("." if c["kind"] == "word" else "")
    async with sem:
        for attempt in range(4):
            try:
                await edge_tts.Communicate(text, VOICE, rate=RATE[c["kind"]]).save(path)
                if os.path.getsize(path) > 1000:
                    return True
            except Exception as e:
                print("retry", c["id"], c["text"][:30], e, flush=True)
            await asyncio.sleep(2 * (attempt + 1))
    return False

async def main():
    clips = json.load(open(sys.argv[1], encoding="utf-8"))
    out = sys.argv[2]
    os.makedirs(out, exist_ok=True)
    sem = asyncio.Semaphore(4)
    ok = await asyncio.gather(*(one(sem, c, out) for c in clips))
    bad = [c["text"] for c, k in zip(clips, ok) if not k]
    print(f"rendered {sum(ok)}/{len(clips)} clips with {VOICE}")
    if bad:
        print("FAILED:", bad)
        sys.exit(1)

asyncio.run(main())
