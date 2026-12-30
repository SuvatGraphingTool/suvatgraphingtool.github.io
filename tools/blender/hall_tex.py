# hall_tex.py — the hall's textures, painted with numpy and PIL: python3 tools/blender/hall_tex.py <out dir>
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
out = sys.argv[1]; os.makedirs(out, exist_ok=True); R = np.random.default_rng(7)
def save(n, a, q=86): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{out}/{n}.jpg', quality=q, optimize=True)
def noise(n, cells, oct=4, seed=0):
    r = np.random.default_rng(seed); o = np.zeros((n, n)); a = 1; t = 0
    for i in range(oct):
        c = cells * 2 ** i; g = r.random((c, c)); g = np.pad(g, (0, 3), mode='wrap'); x = np.arange(n) * c / n; i0 = x.astype(int); f = x - i0; f = f * f * (3 - 2 * f)
        A = g[i0][:, i0] * (1 - f)[None] + g[i0][:, i0 + 1] * f[None]; B = g[i0 + 1][:, i0] * (1 - f)[None] + g[i0 + 1][:, i0 + 1] * f[None]
        o += a * (A * (1 - f)[:, None] + B * f[:, None]); t += a; a *= .5
    return o / t
def grain(h, w, seed):
    r = np.random.default_rng(seed); x = np.linspace(0, 1, w); y = np.arange(h)
    base = np.interp(np.arange(h) / h * 22, np.arange(24), r.random(24)); wob = np.interp(x * 6, np.arange(8), r.random(8)) * .5
    ring = np.sin((np.arange(h)[:, None] / h * 9 + wob[None] * 2.2 + base[:, None] * 1.6) * 6.283)
    fine = r.random((h, 1)) * .6 + r.random((h, w)) * .4; k = max(3, w // 24); fine = np.apply_along_axis(lambda v: np.convolve(v, np.ones(k) / k, 'same'), 1, fine)
    return .5 + .22 * ring + .55 * (fine - .5)
# herringbone oak: 1024 px = 1.44 m; blocks 0.36 x 0.09 m
n = 1024; L, W = 256, 64; im = np.zeros((n, n, 3)); hgt = np.zeros((n, n)); bank = [grain(W, L, 100 + i) for i in range(14)]
tones = np.array([[176, 118, 68], [164, 106, 58], [188, 130, 78], [150, 96, 52], [170, 112, 66]])
def lay(x0, y0, horiz, s):
    g = bank[s % 14]; c = tones[s * 7 % 5] * (0.90 + .2 * ((s * 37) % 10) / 10)
    p = c[None, None] * (0.74 + .52 * g[..., None]); e = np.minimum.reduce([np.arange(W)[:, None] + .5 + 0 * g, W - np.arange(W)[:, None] - .5 + 0 * g, np.arange(L)[None] + .5 + 0 * g, L - np.arange(L)[None] - .5 + 0 * g])
    k = np.clip(e / 2.6, 0, 1); p = p * (.42 + .58 * k)[..., None]; h = np.clip(e / 4, 0, 1) * .8 + g * .2
    if not horiz: p = p.transpose(1, 0, 2); h = h.T
    ys = (y0 + np.arange(p.shape[0])) % n; xs = (x0 + np.arange(p.shape[1])) % n; im[np.ix_(ys, xs)] = p; hgt[np.ix_(ys, xs)] = h
s = 0
for k in range(n // W):                      # each row: a block along it, and one standing up from it, a step on from the row before
    for m in range(2):
        lay(k * W + m * 2 * L, k * W, True, s); s += 1; lay(k * W + 2 * L - W + m * 2 * L, k * W, False, s); s += 1
m = noise(n, 3, 3, 3); save('oak_floor', im * (0.86 + .28 * m)[..., None])
def normal(h, k):
    gx = np.roll(h, -1, 1) - np.roll(h, 1, 1); gy = np.roll(h, -1, 0) - np.roll(h, 1, 0); v = np.stack([-gx * k, gy * k, np.ones_like(h)], -1); v /= np.linalg.norm(v, axis=-1, keepdims=True); return v * 127.5 + 127.5
save('oak_floor_n', normal(hgt, 1.6), 82)
# panelling oak, darker: 512 px = 1 m, grain running up
g = np.concatenate([grain(128, 512, 300 + i) for i in range(4)], 0).T; save('oak', np.array([118, 72, 40])[None, None] * (.70 + .6 * g[..., None]))
# plaster, painted: 512 = 2 m
a = noise(512, 5, 5, 11); b = noise(512, 40, 3, 12); save('plaster', 255 * (.90 + .07 * a + .06 * (b - .5))[..., None].repeat(3, 2))
# ceiling boards
g = np.concatenate([grain(64, 512, 400 + i) * (0.9 + .02 * i) for i in range(8)], 0); e = (np.arange(512) % 64); g = g * np.where((e < 2) | (e > 61), .35, 1)[:, None]; save('boards', np.array([150, 112, 76])[None, None] * (.66 + .6 * g[..., None]))
# outside: a bright blurred garden, seen through the windows
h, w = 512, 1024; y = np.linspace(0, 1, h)[:, None]; sky = np.array([205, 226, 246]) * (1 - y[..., None]) + np.array([250, 244, 226]) * y[..., None]; im2 = np.repeat(sky, w, 1)
tr = noise(1024, 9, 6, 21)[:512]; line = .34 + .24 * noise(1024, 6, 3, 23)[0]; mk = np.clip((y + .5 * (tr - .5) - line[None]) * 14, 0, 1)
leaf = np.array([128, 158, 84]) * (.62 + .85 * noise(1024, 26, 4, 22)[:512, :, None]) + np.array([36, 40, 10]); leaf = leaf * .62 + np.array([232, 236, 214]) * .38; im2 = im2 * (1 - mk[..., None]) + leaf * mk[..., None]
gr = np.clip((y - .86) * 22, 0, 1); im2 = im2 * (1 - gr[..., None]) + np.array([150, 184, 98]) * gr[..., None]
o = Image.fromarray(np.clip(im2, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)); o.save(f'{out}/outside.jpg', quality=80)
# the blackboard: 1536 x 640, chalk
W2, H2 = 1536, 640; bd = np.array([34, 48, 44])[None, None] * (0.92 + .30 * np.array(Image.fromarray((noise(1024, 3, 5, 31) * 255).astype(np.uint8)).resize((W2, H2)))[..., None] / 255)
ink = Image.new('L', (W2 * 2, H2 * 2), 0); d = ImageDraw.Draw(ink); F = '/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf'
f = lambda s: ImageFont.truetype(F, s * 2)
P = lambda *a: [v * 2 for v in a]
import math
d.line(P(90, 70, 470, 70), fill=235, width=9)
for x in range(100, 470, 24): d.line(P(x, 70, x + 16, 50), fill=180, width=5)
O = (280, 70); Lh = 400
for a, c in ((-40, 235), (0, 120), (40, 160)):
    x, yb = O[0] + Lh * math.sin(math.radians(a)), O[1] + Lh * math.cos(math.radians(a)); d.line(P(*O, x, yb), fill=c, width=6); d.ellipse(P(x - 24, yb - 24, x + 24, yb + 24), outline=c, width=7)
for i in range(-40, 41, 5):
    p = lambda q: (O[0] + Lh * math.sin(math.radians(q)), O[1] + Lh * math.cos(math.radians(q))); d.line(P(*p(i), *p(i + 2.6)), fill=150, width=5)
yl = O[1] + Lh * math.cos(math.radians(40))
for x in range(20, 560, 22): d.line(P(x, yl, x + 11, yl), fill=200, width=5)
d.text(P(610, 80), 'energy is kept', font=f(62), fill=225); d.text(P(610, 190), 'mgh   →   ½mv²   →   mgh', font=f(74), fill=240)
d.text(P(610, 330), 'L  =  I ω', font=f(84), fill=235); d.text(P(1010, 330), 'p  =  mv', font=f(84), fill=225); d.line(P(610, 455, 1330, 455), fill=170, width=5); d.text(P(610, 480), 'what goes in must come out', font=f(54), fill=190)
ink = np.array(ink.filter(ImageFilter.GaussianBlur(1.6)).resize((W2, H2), Image.LANCZOS)) / 255.; dust = np.array(Image.fromarray((noise(1024, 150, 2, 33) * 255).astype(np.uint8)).resize((W2, H2))) / 255.
ink = ink * np.clip(.35 + 1.1 * dust, 0, 1); save('blackboard', bd * (1 - ink[..., None]) + np.array([236, 238, 230]) * ink[..., None], 88)
print({k: os.path.getsize(f'{out}/{k}') // 1024 for k in sorted(os.listdir(out))})
