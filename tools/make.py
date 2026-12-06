"""One command: script.json -> finished, platform-ready MP4 + posting pack.

  python tools/make.py <episode_id> [--skip-tts] [--preview]

Steps: Edge TTS (word timings) -> timeline.json -> Remotion render (1080x1920@30) ->
ffmpeg master to -14 LUFS / -1 dBTP, H.264 high, +faststart -> channels/<channel>/videos/<id>/
(<id>.mp4 + thumb.jpg + post.json with the YouTube title/description/tags). The channel comes from tools/chanlib.py.
"""
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chanlib  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STUDIO = os.path.join(ROOT, "studio")


def run(cmd, cwd=ROOT):
    print("»", " ".join(cmd) if isinstance(cmd, list) else cmd, flush=True)
    subprocess.run(cmd, cwd=cwd, check=True, shell=isinstance(cmd, str))


def main():
    ep = sys.argv[1]; args = sys.argv[2:]
    epdir = os.path.join(STUDIO, "public", "episodes", ep)
    out = chanlib.video_dir(ep)
    if "--skip-tts" not in args:
        run([sys.executable, "tools/tts.py", epdir])
    run([sys.executable, "tools/timeline.py", epdir])
    raw = os.path.join(out, f"{ep}_raw.mp4")
    scale = ["--scale=0.5"] if "--preview" in args else []
    gl = os.environ.get("REMOTION_GL", "angle")  # cloud servers have no GPU: REMOTION_GL=swangle
    conc = os.environ.get("REMOTION_CONCURRENCY", "2")
    run(f'npx remotion render src/index.ts Episode "{raw}" --props="{{\\"id\\":\\"{ep}\\"}}" --gl={gl} --concurrency={conc} --crf=16 ' + " ".join(scale), cwd=STUDIO)
    final = os.path.join(out, f"{ep}.mp4")
    # two-pass loudnorm -> exactly -14 LUFS integrated, -1 dBTP
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", raw, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    m = json.loads(meas[meas.rindex("{"):meas.rindex("}") + 1])
    ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", ln, "-c:v", "libx264", "-profile:v", "high",
         "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
         "-movflags", "+faststart", final])
    os.remove(raw)
    meta = chanlib.write_post(ep)
    print("channel:", meta["channel"], "| title:", meta["title"])
    print("DONE ->", final)


if __name__ == "__main__":
    main()
