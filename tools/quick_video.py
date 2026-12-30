"""A quick preview video out of the review pictures (every 6th frame = 5 a second) and the real voice.
    python tools/quick_video.py <folder with 00000.jpg ...> <voice.wav> <out.mp4>"""
import os, subprocess, sys, tempfile
from pathlib import Path


def make(frames, voice, out, step=6):
    F = sorted(p for p in Path(frames).glob("*.jpg") if p.stem.isdigit() and int(p.stem) % step == 0)
    assert F, "no pictures"
    with tempfile.TemporaryDirectory() as t:
        for n, p in enumerate(F): os.symlink(p.resolve(), Path(t) / f"{n:05d}.jpg")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(30 / step), "-i", f"{t}/%05d.jpg", "-i", str(voice), "-vf", "scale=360:640,fps=15,format=yuv420p", "-c:v", "libx264", "-crf", "24", "-preset", "veryfast",
                        "-c:a", "aac", "-b:a", "96k", "-shortest", "-movflags", "+faststart", str(out)], check=True)


if __name__ == "__main__": make(*sys.argv[1:4])
