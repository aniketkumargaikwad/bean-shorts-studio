"""QA a finished episode: specs, loudness, and a contact sheet of frames.
Usage: python tools/qa.py <episode_id> [n_frames=8]
"""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chanlib  # noqa: E402
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main(ep, n=8):
    f = chanlib.video_path(ep)
    pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate",
                                    "-of", "json", f], capture_output=True, text=True).stdout)
    dur = float(pr["format"]["duration"])
    v = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
    lo = subprocess.run(["ffmpeg", "-nostats", "-i", f, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    I = re.findall(r"I:\s+(-?[\d.]+) LUFS", lo)[-1]; P = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", lo)[-1]
    print(f"{ep}: {v['width']}x{v['height']} {v['r_frame_rate']} {dur:.1f}s  loudness {I} LUFS  true-peak {P} dBFS")
    qa = os.path.join(chanlib.video_dir(ep), "qa"); os.makedirs(qa, exist_ok=True)
    ts = [0.3] + [dur * (i + 1) / n for i in range(n - 1)]
    ims = []
    for i, t in enumerate(ts):
        p = os.path.join(qa, f"f{i}.jpg")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", f, "-frames:v", "1", "-vf", "scale=270:-1", p], check=True)
        ims.append((t, Image.open(p)))
    S = Image.new("RGB", (270 * len(ims), 500), "black"); d = ImageDraw.Draw(S)
    for i, (t, im) in enumerate(ims): S.paste(im, (i * 270, 20)); d.text((i * 270 + 4, 4), f"{t:.1f}s", fill="yellow")
    S.save(os.path.join(qa, "sheet.jpg"), quality=85)
    print("sheet:", os.path.join(qa, "sheet.jpg"))


if __name__ == "__main__":
    main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 8)
