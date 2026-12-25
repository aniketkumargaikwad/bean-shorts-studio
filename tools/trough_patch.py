"""Puts re-rendered frames into the finished plate of the water-trough film (same grade as tools/finish_full.sh), then trough_retime.py can cut it again.

    python tools/trough_patch.py <en|hi> <folder with 0749.png ...>     studio/public/3d/trough_full_<lang>.mp4 (the plate before is kept in studio3d/out/plates_before/)
"""
import subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GRADE = "scale=1080:1920:flags=lanczos,unsharp=5:5:0.7,eq=saturation=1.4:contrast=1.08,vignette=PI/9,noise=alls=5:allf=t"
SIZE = 1080 * 1920 * 3 // 2


def reader(*args):
    return subprocess.Popen(["ffmpeg", "-v", "error", *map(str, args), "-f", "rawvideo", "-pix_fmt", "yuv420p", "-"], stdout=subprocess.PIPE, bufsize=SIZE)


def main(lang, folder):
    plate = ROOT / f"studio/public/3d/trough_full_{lang}.mp4"; keep = ROOT / f"studio3d/out/plates_before/{plate.stem}_before.mp4"   # outside public/: Remotion copies that folder for every render; new = plate.with_name(plate.stem + "_new.mp4")
    nums = sorted(int(p.stem) for p in Path(folder).glob("*.png")); a, b = nums[0], nums[-1]
    assert nums == list(range(a, b + 1)), "frames are missing"
    src = keep if keep.exists() else plate   # always from the untouched plate
    old, fix = reader("-i", src), reader("-framerate", 30, "-start_number", a, "-i", Path(folder) / "%04d.png", "-vf", GRADE)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", "1080x1920", "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "12",
                            "-preset", "veryfast", "-pix_fmt", "yuv420p", str(new)], stdin=subprocess.PIPE)
    n = 0
    while len(frame := old.stdout.read(SIZE)) == SIZE:
        if a <= n <= b:
            frame = fix.stdout.read(SIZE); assert len(frame) == SIZE, f"no new frame {n}"
        enc.stdin.write(frame); n += 1
    enc.stdin.close(); assert enc.wait() == 0 and n > b, (n, b)
    if not keep.exists():
        keep.parent.mkdir(parents=True, exist_ok=True); plate.rename(keep)
    new.replace(plate); print(f"{lang}: {n} frames, {a}-{b} replaced")


if __name__ == "__main__":
    main(*sys.argv[1:3])
