# yard_tex.py — the harbour yard's textures and the chalk on the hall's blackboard: python3 tools/blender/yard_tex.py <yard dir> <hall dir>
import sys, os, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
out, hall = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
def save(d, n, a, q=84): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{d}/{n}.jpg', quality=q, optimize=True)
def noise(n, cells, oct=4, seed=0):
    r = np.random.default_rng(seed); o = np.zeros((n, n)); a = 1; t = 0
    for i in range(oct):
        c = cells * 2 ** i; g = np.pad(r.random((c, c)), (0, 3), mode='wrap'); x = np.arange(n) * c / n; i0 = x.astype(int); f = x - i0; f = f * f * (3 - 2 * f)
        A = g[i0][:, i0] * (1 - f)[None] + g[i0][:, i0 + 1] * f[None]; B = g[i0 + 1][:, i0] * (1 - f)[None] + g[i0 + 1][:, i0 + 1] * f[None]; o += a * (A * (1 - f)[:, None] + B * f[:, None]); t += a; a *= .5
    return o / t
def normal(h, k):
    gx = np.roll(h, -1, 1) - np.roll(h, 1, 1); gy = np.roll(h, -1, 0) - np.roll(h, 1, 0); v = np.stack([-gx * k, gy * k, np.ones_like(h)], -1); return v / np.linalg.norm(v, axis=-1, keepdims=True) * 127.5 + 127.5
def courses(n, rows, cols, gap, wob, seed, rnd):
    """Rows of blocks, each row pushed on from the last: (how far in from its edge each pixel is, which block it is in)."""
    r = np.random.default_rng(seed); E = np.zeros((n, n)); I = np.zeros((n, n), int); h = n / rows; yy = np.arange(n); wx = (noise(n, 24, 2, seed + 1) - .5) * wob; wy = (noise(n, 24, 2, seed + 2) - .5) * wob
    X, Y = np.meshgrid(np.arange(n), yy); X = (X + wx) % n; Y = (Y + wy) % n; row = np.minimum((Y // h).astype(int), rows - 1)
    for k in range(rows):
        w = r.uniform(1 - rnd, 1 + rnd, cols); edge = np.concatenate([[0], np.cumsum(w) / w.sum()]) * n; off = (k % 2) * n / cols / 2 + r.uniform(-.1, .1) * n / cols; m = row == k; x = (X[m] - off) % n; c = np.searchsorted(edge, x, side='right') - 1; c = np.clip(c, 0, cols - 1)
        dx = np.minimum(x - edge[c], edge[c + 1] - x); dy = np.minimum(Y[m] - k * h, (k + 1) * h - Y[m]); q = gap * 2.6; ax, ay = np.maximum(q - dx, 0), np.maximum(q - dy, 0); E[m] = q - np.hypot(ax, ay); I[m] = k * 97 + c
    return E, I
fine, big = noise(1024, 90, 3, 5), noise(1024, 4, 4, 6)
# granite setts, worn: 1024 = 1.8 m
E, I = courses(1024, 14, 10, 9, 9, 3, .16); r = np.random.default_rng(8); tone = r.uniform(.80, 1.16, 4000)[I]; warm = r.uniform(-1, 1, 4000)[I]
dome = np.clip((E - 2) / 20, 0, 1) ** .55; h = dome * .9 + .16 * fine; c = np.array([138, 131, 122])[None, None] + warm[..., None] * np.array([11, 3, -8]); c = c * (tone * (.62 + .40 * dome) * (.82 + .36 * fine))[..., None]
moss = np.clip((noise(1024, 7, 4, 9) - .52) * 7, 0, 1); joint = np.array([64, 58, 47]) * (1 - .55 * moss[..., None]) + np.array([72, 86, 42]) * .55 * moss[..., None]; k = np.clip((E - 1) / 6, 0, 1)[..., None]; save(out, 'setts', (joint * (.8 + .4 * fine[..., None]) * (1 - k) + c * k) * (.86 + .28 * big[..., None])); save(out, 'setts_n', normal(h, 3.4), 80)
# old red brick, English garden bond near enough: 1024 = 1.8 m
E, I = courses(1024, 24, 8, 4, 3, 13, .015); tone = np.random.default_rng(14).uniform(.70, 1.14, 4000)[I]; hue = np.random.default_rng(15).uniform(0, 1, 4000)[I][..., None]; c = np.array([152, 76, 52]) * (1 - hue) + np.array([124, 62, 50]) * hue; k = np.clip((E - 2.2) / 3.0, 0, 1)[..., None]
soot = (.80 + .34 * noise(1024, 3, 5, 16))[..., None]; save(out, 'brick', (np.array([172, 160, 140]) * (.78 + .3 * fine[..., None]) * (1 - k) + c * tone[..., None] * (.80 + .4 * fine[..., None]) * k) * soot)
# dry stone wall: 1024 = 1.6 m
E, I = courses(1024, 11, 5, 8, 26, 23, .42); tone = np.random.default_rng(24).uniform(.68, 1.18, 4000)[I]; hue = np.random.default_rng(25).uniform(0, 1, 4000)[I][..., None]; c = np.array([158, 148, 128]) * (1 - hue) + np.array([128, 126, 120]) * hue; k = np.clip((E - 2) / 14, 0, 1)[..., None] ** .7
lich = np.clip((noise(1024, 14, 4, 26) - .60) * 9, 0, 1)[..., None]; st = c * tone[..., None] * (.72 + .5 * fine[..., None]); st = st * (1 - .5 * lich) + np.array([186, 180, 128]) * .5 * lich; save(out, 'rubble', np.array([38, 34, 28]) * (1 - k) + st * k); save(out, 'rubble_n', normal(k[..., 0] * .9 + .2 * fine, 3.2), 80)
# painted boards, tongue and groove, weathered; near white, for the page to colour: 512 = 1.2 m
g = np.repeat(noise(512, 60, 2, 31)[:1], 512, 0) * .5 + noise(512, 5, 4, 32) * .5; e = np.arange(512) % 64; b = np.where((e < 3) | (e > 61), .42, 1)[None] * (.84 + .22 * g); chip = np.clip((noise(512, 30, 3, 33) - .66) * 14, 0, 1); save(out, 'paint', (255 * b * (1 - .22 * chip))[..., None].repeat(3, 2))
# ── the sky and what is far off, all round: columns are the angle from +x, anticlockwise (the warehouse at 90°, the sea at 210°, the farm at 330°)
def sky():
    W, H = 2048, 1024; az = np.arange(W) / W * 360; el = 90 - (np.arange(H) + .5) / H * 180; E = np.radians(el)[:, None]; A = np.radians(az)[None]
    k = np.clip(el / 62, 0, 1)[:, None, None] ** .62; im = np.array([214, 229, 236]) * (1 - k) + np.array([72, 134, 204]) * k; im = np.repeat(im, W, 1)
    big_, fin = noise(1024, 5, 6, 71), noise(1024, 22, 4, 72); q = 1 / (np.sin(np.clip(E, .02, None)) + .16); X = (np.cos(A) * q * 170 + 300).astype(int) % 1024; Y = (np.sin(A) * q * 170 + 500).astype(int) % 1024
    c = np.clip((big_[Y, X] * .8 + fin[Y, X] * .2 - .53) * 6.5, 0, 1) * np.clip((el - 2) / 9, 0, 1)[:, None]; X2, Y2 = (X + 14) % 1024, (Y - 14) % 1024; under = np.clip((big_[Y2, X2] - .52) * 5, 0, 1); cl = np.array([255, 252, 246]) * (1 - .24 * under[..., None]) + np.array([150, 166, 190]) * .24 * under[..., None]; im = im * (1 - c[..., None] * .92) + cl * c[..., None] * .92
    r1 = lambda s, n: np.interp(np.arange(W) / W * n, np.arange(n + 1), np.append(*(lambda a: (a, a[:1]))(np.random.default_rng(s).random(n)))); fbm = lambda s, n: sum(r1(s + i, n * 2 ** i) / 2 ** i for i in range(5)) / 1.94; near = lambda a, w: np.clip(1 - (np.abs((az - a + 180) % 360 - 180) / w) ** 4, 0, 1)
    def ridge(top, col, tex): m = (el[:, None] < top[None]) ; m = np.clip((top[None] - el[:, None]) * 6, 0, 1)[..., None]; return im * (1 - m) + np.array(col) * (.86 + .28 * tex[..., None]) * m
    t = noise(1024, 40, 4, 80)[(np.arange(H) * 3) % 1024][:, (np.arange(W) * 2) % 1024]; land = near(330, 88); coast = near(120, 100)
    im = ridge(-1 + (5.5 + 5 * fbm(1, 9)) * np.maximum(land, .55 * near(255, 34)), (150, 172, 188), t * .3 + .35); im = ridge(-1 + (3.6 + 4 * fbm(11, 14)) * land, (122, 152, 126), t * .6 + .2)
    im = ridge(-1 + (2.2 + 2.6 * fbm(21, 22)) * near(330, 80), (112, 148, 74), t); hd = (np.sin(np.radians(az * 9)) > .1) * 1.0; im = ridge(-1 + (1.5 + 1.3 * fbm(31, 90) * hd) * near(330, 76), (58, 90, 44), t)
    roofs = 1.4 + 1.9 * np.repeat(np.random.default_rng(5).random(W // 8), 8)[:W]; im = ridge(-1 + roofs * coast, (142, 120, 112), t * .4 + .3)
    # the sea, to its edge, and the ground below everything
    s = near(212, 62) * (1 - land * 0); m = (np.clip(-(el[:, None] - .15) * 5, 0, 1) * (s > .05))[..., None]; im = im * (1 - m) + np.array([88, 134, 158]) * (.92 + .16 * t[..., None]) * m; m = (np.clip(-(el[:, None] + .6) * 5, 0, 1) * (s <= .05))[..., None]; im = im * (1 - m) + np.array([104, 124, 70]) * m
    haze = np.exp(-((el - .5) / 3.2) ** 2)[:, None, None] * .34; im = im * (1 - haze) + np.array([226, 232, 230]) * haze; save(out, 'sky', im, 82)
sky()
# ripples on water: 1024 = 6 m; a painted sign
h = sum(noise(512, c, 3, 90 + c) * a for c, a in ((6, 1.), (13, .55), (27, .3))); save(out, 'ripple_n', normal(h, 5), 78)
sg = Image.new('RGB', (1024, 176), (24, 52, 74)); d = ImageDraw.Draw(sg); d.rectangle((10, 10, 1013, 165), outline=(226, 206, 150), width=5); fb = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf', 98); tx = 'HARBOUR  STORES'; w = d.textlength(tx, font=fb); d.text((512 - w / 2, 28), tx, font=fb, fill=(238, 222, 176)); a = np.array(sg).astype(float); a *= (.82 + .3 * np.array(Image.fromarray((fine * 255).astype(np.uint8)).resize((1024, 176)))[..., None] / 255); save(out, 'sign', a)
gr = noise(512, 30, 4, 95)[..., None]; g2 = noise(512, 5, 3, 96)[..., None]; save(out, 'grass', np.array([96, 128, 52]) * (.55 + .75 * gr) + np.array([44, 28, 6]) * (g2 - .4))
# ── the chalk: one drawing for each thing done in the hall, 1024 x 427
W, H = 1536, 640; base = np.array([34, 48, 44])[None, None] * (.92 + .30 * np.array(Image.fromarray((noise(1024, 3, 5, 31) * 255).astype(np.uint8)).resize((W, H)))[..., None] / 255); dust = np.array(Image.fromarray((noise(1024, 150, 2, 33) * 255).astype(np.uint8)).resize((W, H))) / 255.
FT = '/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf'; f = lambda s: ImageFont.truetype(FT, s * 2); P = lambda *a: [v * 2 for v in a]
def chalk(name, draw):
    ink = Image.new('L', (W * 2, H * 2), 0); d = ImageDraw.Draw(ink); draw(d); a = np.array(ink.filter(ImageFilter.GaussianBlur(1.6)).resize((W, H), Image.LANCZOS)) / 255. * np.clip(.35 + 1.1 * dust, 0, 1); im = base * (1 - a[..., None]) + np.array([236, 238, 230]) * a[..., None]
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).resize((1024, 427), Image.LANCZOS).save(f'{hall}/chalk_{name}.jpg', quality=84, optimize=True)
line = lambda d, *p, w=6, c=230: d.line(P(*p), fill=c, width=w * 2, joint='curve')
def arrow(d, x0, y0, x1, y1, w=6, c=235):
    line(d, x0, y0, x1, y1, w=w, c=c); a = math.atan2(y1 - y0, x1 - x0)
    for s in (-.5, .5): line(d, x1, y1, x1 - 26 * math.cos(a + s), y1 - 26 * math.sin(a + s), w=w, c=c)
def dash(d, x0, y0, x1, y1, n=22, c=170):
    for i in range(n): u, v = i / n, (i + .55) / n; line(d, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, w=4, c=c)
ring = lambda d, x, y, r, w=6, c=230: d.ellipse(P(x - r, y - r, x + r, y + r), outline=c, width=w * 2)
def c_nose(d):
    line(d, 110, 70, 560, 70); O, L = (335, 70), 400; at = lambda a: (O[0] + L * math.sin(math.radians(a)), O[1] + L * math.cos(math.radians(a)))
    for a, c in ((-40, 235), (0, 120), (40, 170)): x, y = at(a); line(d, *O, x, y, c=c, w=4); ring(d, x, y, 26, c=c)
    for a in range(-40, 41, 5): line(d, *at(a), *at(a + 2.6), w=4, c=150)
    dash(d, 40, at(40)[1], 640, at(40)[1]); d.text(P(720, 110), 'mgh  →  ½mv²  →  mgh', font=f(74), fill=240); d.text(P(720, 260), 'never higher', font=f(76), fill=215); line(d, 720, 360, 1090, 366, w=4, c=150)
def c_spin(d):
    for cx, r, n in ((230, 170, 1), (640, 62, 3)):
        ring(d, cx, 300, r, w=4, c=150); ring(d, cx, 300, 26); line(d, cx - r, 300, cx + r, 300)
        for s in (-1, 1): ring(d, cx + s * r, 300, 20)
        for i in range(n): d.arc(P(cx - r - 40 - 20 * i, 300 - r - 40 - 20 * i, cx + r + 40 + 20 * i, 300 + r + 40 + 20 * i), 200, 330, fill=225, width=10)
    d.text(P(900, 120), 'I ω  =  I ω', font=f(104), fill=240); d.text(P(900, 300), 'in: small I, big ω', font=f(66), fill=210)
def c_egg(d):
    line(d, 90, 70, 90, 520); line(d, 90, 520, 760, 520); d.text(P(40, 60), 'F', font=f(60), fill=220); d.text(P(720, 535), 't', font=f(60), fill=220); line(d, 130, 520, 142, 90, 166, 90, 178, 520, w=6); d.rectangle(P(260, 430, 700, 518), outline=230, width=11); d.text(P(200, 180), 'same area', font=f(58), fill=190); d.text(P(870, 150), 'F t  =  m v', font=f(104), fill=240); d.text(P(870, 330), 'longer t, smaller F', font=f(64), fill=210)
def c_walk(d):
    line(d, 90, 420, 700, 420, w=8); ring(d, 190, 460, 34); ring(d, 600, 460, 34); ring(d, 330, 200, 30); line(d, 330, 230, 330, 330); line(d, 330, 330, 290, 415); line(d, 330, 330, 375, 415); arrow(d, 400, 260, 560, 260); arrow(d, 60, 560, -0 + 20, 560); arrow(d, 560, 570, 250, 570); d.text(P(850, 130), 'm v  +  M V  =  0', font=f(92), fill=240); d.text(P(850, 300), 'you go one way,', font=f(62), fill=205); d.text(P(850, 380), 'it goes the other', font=f(62), fill=205)
def c_stack(d):
    line(d, 60, 560, 700, 560, w=8); ring(d, 200, 440, 116); ring(d, 200, 286, 34); arrow(d, 200, 230, 200, 60); arrow(d, 380, 300, 380, 430); ring(d, 560, 470, 84); arrow(d, 560, 370, 560, 250); d.text(P(860, 110), 'm₁u₁ + m₂u₂', font=f(84), fill=240); d.text(P(860, 220), '= m₁v₁ + m₂v₂', font=f(84), fill=240); d.text(P(860, 380), 'the light one flies', font=f(64), fill=205)
def c_slinky(d):
    def coil(x, y0, y1, n, sq, w=5):
        y = [y0 + (y1 - y0) * (i / n) ** sq for i in range(n + 1)]
        for i in range(n): d.arc(P(x - 46, y[i] - 12, x + 46, y[i] + 12), 0, 360, fill=230, width=w * 2)
    line(d, 110, 60, 700, 60, w=4, c=130); coil(190, 74, 520, 15, .62); arrow(d, 300, 110, 300, 250); coil(420, 250, 300, 9, 1.); coil(420, 318, 520, 6, .7); arrow(d, 530, 270, 530, 400); coil(650, 480, 530, 13, 1.); dash(d, 90, 536, 740, 536); d.text(P(870, 110), 'news takes time', font=f(84), fill=240); d.text(P(870, 270), 'the bottom waits', font=f(68), fill=210); d.text(P(870, 380), 's = ½ g t²', font=f(68), fill=210)
def c_block(d):
    line(d, 60, 540, 760, 540, w=4, c=130)
    for x, off in ((210, 0), (560, 34)): line(d, x - 16, 530, x - 16, 400, w=5); line(d, x + 16, 530, x + 16, 400, w=5); arrow(d, x, 520, x, 420, w=5); line(d, x + off - 90, 390, x + off + 90, 390); line(d, x + off + 90, 390, x + off + 90, 310); line(d, x + off + 90, 310, x + off - 90, 310); line(d, x + off - 90, 310, x + off - 90, 390); ring(d, x + off, 350, 9)
    dash(d, 70, 110, 740, 110); line(d, 120, 70, 300, 70, 300, 150, 120, 150, 120, 70, c=190); a = .5; q = [(594 + math.cos(a + t) * 98, 110 + math.sin(a + t) * 98) for t in (-.42, .42, math.pi - .42, math.pi + .42, -.42)]; line(d, *[v for p in q for v in p], c=190); d.arc(P(470, -10, 718, 238), 300, 30, fill=225, width=10)
    d.text(P(860, 120), 'm u  =  (M + m) V', font=f(84), fill=240); d.text(P(860, 270), 'same push up,', font=f(66), fill=210); d.text(P(860, 360), 'same height', font=f(66), fill=210)
for n, fn in (('nose', c_nose), ('spin', c_spin), ('egg', c_egg), ('walk', c_walk), ('stack', c_stack), ('slinky', c_slinky), ('block', c_block)): chalk(n, fn)
print({n: os.path.getsize(f'{out}/{n}') // 1024 for n in sorted(os.listdir(out))}, {n: os.path.getsize(f'{hall}/{n}') // 1024 for n in sorted(os.listdir(hall)) if n.startswith('chalk')})
