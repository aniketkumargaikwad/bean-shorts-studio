"""Any film: which scene file is on at which frame (30 a second, the voice's own clock). Two scenes that overlap dissolve into each other.
    FILM=<id> blender -b --factory-startup -P film_any.py -- render 0,80,120 <pct> <samples> <outdir>      scenes: 3D-leg/films/<id>.json"""
import json, os, shutil, subprocess, sys, tempfile
import bpy, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[sys.argv.index('--') + 1:]
SEG = [tuple(s) for s in json.load(open(os.path.join(HERE, '..', 'films', os.environ['FILM'] + '.json'), encoding='utf-8'))['scenes']]
def weights(f):
    on = [s for s in SEG if s[1] <= f <= s[2]]; assert 0 < len(on) < 3, (f, on)
    if len(on) == 1: return [(on[0][0], 1.0)]
    a, b = sorted(on, key=lambda s: s[1]); k = (f - b[1] + 1) / (a[2] - b[1] + 2); k = k * k * (3 - 2 * k); return [(a[0], 1 - k), (b[0], k)]
fr, out = [int(x) for x in A[1].split(',')], os.path.abspath(A[4]); os.makedirs(out, exist_ok=True); tmp = tempfile.mkdtemp(); need = {}
for f in fr:
    for n, _ in weights(f): need.setdefault(n, []).append(f)
for n, fs in need.items(): subprocess.run([bpy.app.binary_path, '-b', '--factory-startup', '--python-exit-code', '1', '-P', os.path.join(HERE, n + '.py'), '--', 'render', ','.join(map(str, fs)), A[2], A[3], os.path.join(tmp, n)], check=True)
for f in fr:
    W, to = weights(f), os.path.join(out, f'{f:05d}.jpg'); P = [os.path.join(tmp, n, f'{f:05d}.jpg') for n, _ in W]
    if len(W) == 1: shutil.copy(P[0], to); continue
    im = [bpy.data.images.load(p) for p in P]; px = [np.empty(len(i.pixels), np.float32) for i in im]; [i.pixels.foreach_get(q) for i, q in zip(im, px)]
    im[0].pixels.foreach_set(px[0] * W[0][1] + px[1] * W[1][1]); im[0].filepath_raw = to; im[0].file_format = 'JPEG'; im[0].save(quality=96)
