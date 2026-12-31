# sdf.py — solid shapes as distance fields, blended into one smooth skin, and turned into a mesh.
#
# A figure made of separate capsules looks like one. Here every part is a distance (in metres, negative inside) and
# parts are joined with a smooth minimum, so an arm grows out of a shoulder; cuts are made the same way. The field is
# then polygonised by surface nets (numpy only: Blender's own Python has no scikit-image), and the same field gives
# each vertex its normal and how shut-in it is (ambient occlusion), which is baked into the vertex colours.
import numpy as np

def v(*a): return np.array(a, dtype=np.float32)
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)

def sphere(p, c, r): return np.linalg.norm(p - v(*c), axis=-1) - r
def ell(p, c, r, rot=None):
    q = p - v(*c)
    if rot is not None: q = q @ rot
    r = v(*r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-6)
def cone(p, a, b, ra, rb, squash=None):
    """A round cone from a (radius ra) to b (radius rb); squash = (axis unit, factor) flattens it that way."""
    a, b = v(*a), v(*b); q = p - a; ab = b - a
    if squash is not None:
        n, f = v(*squash[0]), squash[1]; d = q @ n; q = q + np.outer(d.ravel(), n).reshape(q.shape) * (f - 1); ab = ab + n * (ab @ n) * (f - 1)
    t = np.clip((q @ ab) / max(ab @ ab, 1e-9), 0, 1)
    return np.linalg.norm(q - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
def box(p, c, h, r=0.0, rot=None):
    q = p - v(*c)
    if rot is not None: q = q @ rot
    q = np.abs(q) - (v(*h) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(axis=-1), 0) - r
def rot(ax, ang):
    c, s = np.cos(ang), np.sin(ang)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax], dtype=np.float32)

def polygonise(f, lo, hi, h):
    """Surface nets over the box lo..hi at spacing h: (verts, quads)."""
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]
    F = np.empty(tuple(n), np.float32)
    Y, Z = np.meshgrid(ax[1], ax[2], indexing='ij')
    for s in range(0, n[0], 24):
        xs = ax[0][s:s + 24]; P = np.empty((len(xs), n[1], n[2], 3), np.float32)
        P[..., 0] = xs[:, None, None]; P[..., 1] = Y; P[..., 2] = Z; F[s:s + 24] = f(P)
    S = F < 0; nc = n - 1
    acc = np.zeros(tuple(nc) + (3,), np.float32); cnt = np.zeros(tuple(nc), np.int32)
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    sl = lambda c: tuple(slice(c[d], c[d] + nc[d]) for d in range(3))
    for a in corners:
        for d in range(3):
            if a[d]: continue
            b = list(a); b[d] = 1
            A, B = F[sl(a)], F[sl(b)]; m = (A < 0) != (B < 0)
            t = np.where(m, A / np.where(A == B, 1, A - B), 0)
            for e in range(3): acc[..., e] += np.where(m, a[e] + (t if e == d else 0), 0)
            cnt += m
    act = cnt > 0; idx = -np.ones(tuple(nc), np.int64); idx[act] = np.arange(act.sum())
    cell = np.argwhere(act); V = lo + (cell + acc[act] / cnt[act][:, None]) * h
    Q = []
    for d in range(3):
        u, w = (d + 1) % 3, (d + 2) % 3
        s0 = [slice(1, nc[e]) for e in range(3)]; s0[d] = slice(0, nc[d]); s1 = list(s0); s1[d] = slice(1, nc[d] + 1)
        A, B = S[tuple(s0)], S[tuple(s1)]; m = A != B; c = np.argwhere(m)
        off = np.array([1, 1, 1]); off[d] = 0; c = c + off
        du = np.eye(3, dtype=int)[u]; dw = np.eye(3, dtype=int)[w]
        g = lambda q: idx[q[:, 0], q[:, 1], q[:, 2]]
        q = np.stack([g(c - du - dw), g(c - dw), g(c), g(c - du)], 1)
        inside = A[m]; q[~inside] = q[~inside][:, ::-1]; Q.append(q)
    return V.astype(np.float32), np.concatenate(Q)

def normals(f, V, e=0.0015):
    g = np.stack([f(V + v(*(e * np.eye(3)[i]))) - f(V - v(*(e * np.eye(3)[i]))) for i in range(3)], -1)
    return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)
def snap(f, V, it=3):
    for _ in range(it):
        N = normals(f, V); V = V - N * np.clip(f(V), -0.004, 0.004)[:, None]
    return V.astype(np.float32)
def occlusion(f, V, N, reach=(0.012, 0.03, 0.06, 0.11), k=1.5):
    o = np.zeros(len(V)); w = 1.0
    for r in reach:
        o += w * np.clip((r - f(V + N * r)) / r, 0, 1); w *= 0.62
    return np.clip(1 - k * o / 2.2, 0.12, 1)
