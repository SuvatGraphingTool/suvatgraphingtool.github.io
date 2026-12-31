# light.py — the light Blender kept, made ready for the page: venv python tools/blender/light.py <preview dir> <out dir>
# lm.npy (the room's light, linear) → lm.webp, a power curve over a range said in light.json; env.hdr → env.pack.
import sys, json, gzip, numpy as np
from PIL import Image
pre, out = sys.argv[1:3]; A = np.load(f'{pre}/lm.npy').astype(np.float32); n = A.shape[0]
# the grain left by a finite number of rays: each texel takes the mean of the near ones that are like it (three passes, wider each time)
lit = A.sum(-1) > 1e-5; B = A.copy()
# (a texel far brighter than all but one of its neighbours is a stray ray, not light)
N = np.stack([np.roll(A.mean(-1), (dy, dx), (0, 1)) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dx or dy], -1); top = np.sort(N, -1)[..., 5]; m = A.mean(-1); k = np.where(m > top * 1.25 + .004, (top * 1.05 + .002) / np.maximum(m, 1e-6), 1); B *= k[..., None]
for r, k in ((1, .55), (2, .40), (4, .28)):
    L = np.log(B.mean(-1) + .02); W = lit.astype(np.float32).copy(); S = B * W[..., None]
    for dy in (-r, 0, r):
        for dx in (-r, 0, r):
            if dx or dy:
                q = np.roll(B, (dy, dx), (0, 1)); w = np.exp(-((np.roll(L, (dy, dx), (0, 1)) - L) / k) ** 2) * np.roll(lit, (dy, dx), (0, 1)) * (.75 if dx and dy else 1); S += q * w[..., None]; W += w
    B = np.where(lit[..., None], S / np.maximum(W, 1e-6)[..., None], B)
hi = float(np.percentile(B[lit], 99.6)); im = np.clip(B / hi, 0, 1) ** (1 / 2.2)
Image.fromarray((im * 255 + .5).astype(np.uint8)).save(f'{out}/lm.webp', quality=int(sys.argv[3]) if len(sys.argv) > 3 else 88, method=6)
# Radiance .hdr, run-length coded
b = open(f'{pre}/env.hdr', 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); H, W2 = int(b[i:j].split()[1]), int(b[i:j].split()[3]); p = j + 1; E = np.zeros((H, W2, 4), np.uint8)
for y in range(H):
    if b[p] == 2 and b[p + 1] == 2:
        p += 4
        for c in range(4):
            x = 0
            while x < W2:
                v = b[p]; p += 1
                if v > 128: E[y, x:x + v - 128, c] = b[p]; p += 1; x += v - 128
                else: E[y, x:x + v, c] = np.frombuffer(b[p:p + v], np.uint8); p += v; x += v
    else: E[y] = np.frombuffer(b[p:p + W2 * 4], np.uint8).reshape(W2, 4); p += W2 * 4
F = E[..., :3].astype(np.float32) * np.exp2(E[..., 3:].astype(np.float32) - 136); F = F.reshape(H // 2, 2, W2 // 2, 2, 3).mean((1, 3)); F = np.roll(F, -F.shape[1] // 4, 1)[::-1]
m = np.maximum(F.max(-1), 1e-9); e = np.ceil(np.log2(m)); q = np.concatenate([np.clip(F / np.exp2(e)[..., None] * 256, 0, 255), (e + 128)[..., None]], -1).astype(np.uint8)
open(f'{out}/env.pack', 'wb').write(gzip.compress(q.tobytes(), 9)); json.dump({'range': round(hi, 3), 'env': [F.shape[1], F.shape[0]]}, open(f'{out}/light.json', 'w'))
import os; print('range', round(hi, 2), {k: os.path.getsize(f'{out}/{k}') // 1024 for k in ('lm.webp', 'env.pack')})
