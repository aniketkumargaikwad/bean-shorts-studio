"""The full voice of the trough story: the opening's voice exactly as it is (so its finished frames still fit), then the rest of the
same recording with the long pauses between lines brought to the opening's pace. No word is touched.
    python -X utf8 studio3d/voice_full.py      -> voice_samples/<name>_full.wav, voice_samples/<name>_full.whisper.json (word times)
The last spoken line of the recording (the teaser for another video) is left out: nothing is promised that is not made yet."""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

V = Path(__file__).with_name("voice_samples")
SR = 48000
# (English line 4: the recording has a stray laugh after "1860." that is not in the script; it is left out, no word is cut)
# source times (s) of each line after the opening, from ffmpeg silencedetect; then the pause after it in the finished voice
LINES = {
    "en": ("en_brian_v2", 15.6026, 0.71, [(16.5256, 17.8839, 0.40), (19.7551, 22.9938, 0.42, "same line"), (23.7244, 27.4747, 0.62), (28.4970, 34.0305, 0.42), (34.7949, 38.8260, 0.45),
                                          (39.7282, 45.7764, 0.9)]),
    "hi": ("hi_bunty_v2", 18.8377, 1.10, [(19.7720, 25.5705, 0.42), (26.3204, 29.8840, 0.62), (30.9113, 36.3618, 0.42), (37.0938, 41.0599, 0.45),
                                          (42.0056, 49.0865, 0.9)]),
}


def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def main():
    for lang, (name, speech_end, offset, lines) in LINES.items():
        src, cut = load(V / f"{name}.mp3"), load(V / f"{name}_cut.wav")
        # where the opening really sits in the recording: line up its last second of speech
        end_guess = speech_end - offset
        a = cut[int((end_guess - 1.0) * SR):int(end_guess * SR)]
        lo = int((speech_end - 1.4) * SR)
        seg = src[lo:int((speech_end + 0.4) * SR)]
        n = 1 << int(np.ceil(np.log2(len(seg) + len(a))))
        c = np.fft.irfft(np.fft.rfft(seg, n) * np.conj(np.fft.rfft(a, n)), n)[: len(seg) - len(a)]
        k = int(np.argmax(c))
        fit = float(np.dot(seg[k:k + len(a)], a) / np.sqrt(np.dot(a, a) * np.dot(seg[k:k + len(a)], seg[k:k + len(a)])))
        off = (lo + k) / SR - (end_guess - 1.0)
        speech_end_cut = speech_end - off
        print(lang, "opening sits", round(off, 3), "s earlier than in the recording, match", round(fit, 4), "speech ends", round(speech_end_cut, 3))
        out = [cut[: int((speech_end_cut + 0.12) * SR)]]
        first_gap = 0.46
        t = len(out[0]) / SR
        out.append(np.zeros(int((first_gap - 0.12 - 0.05) * SR), np.float32))
        marks = []
        pad = 0.05
        for (s, e, gap, *same) in lines:
            piece = src[int((s - pad) * SR): int((e + 0.10) * SR)].copy()
            f = int(0.012 * SR)
            piece[:f] *= np.linspace(0, 1, f); piece[-f:] *= np.linspace(1, 0, f)
            at = sum(map(len, out)) / SR
            if not same:
                marks.append(round(at + pad, 3))
            out += [piece, np.zeros(max(0, int((gap - 0.10 - pad) * SR)), np.float32)]
        full = np.concatenate(out)
        p = V / f"{name}_full.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s16le", str(p)],
                       input=full.astype(np.float32).tobytes(), check=True)
        print(lang, "lines start at", marks, "length", round(len(full) / SR, 2))
        (V / f"{name}_full.lines.json").write_text(json.dumps(marks))


if __name__ == "__main__":
    main()
