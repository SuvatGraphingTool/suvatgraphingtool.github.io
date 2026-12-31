# person.py — the person in the experiments, made in Blender.
#   flatpak run org.blender.Blender -b -P tools/blender/person.py -- <out.glb> [preview.png]
# 1.75 m tall, arms a little out, facing −Y (which is +Z in the page). Materials: skin, top, trousers, shoe, sole,
# hair, eye, iris, lip, band. Bones are named as js/render/wonder3d/person.js wants them.
import bpy, sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sdf import *
argv = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)

J = {  # where the joints are
 'hips': (0, 0.0, 0.955), 'spine': (0, 0.005, 1.075), 'chest': (0, 0.012, 1.225), 'neck': (0, 0.016, 1.455), 'head': (0, 0.0, 1.545), 'top': (0, 0.0, 1.75),
}
for s, x in (('L', 1), ('R', -1)):
    J['clav' + s] = (x * .03, .0, 1.425); J['arm' + s] = (x * .172, .012, 1.405); J['fore' + s] = (x * .352, .018, 1.190); J['hand' + s] = (x * .512, -.004, 1.000); J['tip' + s] = (x * .615, -.02, .872)
    J['leg' + s] = (x * .092, .0, .915); J['shin' + s] = (x * .105, -.006, .500); J['foot' + s] = (x * .112, .022, .085); J['toe' + s] = (x * .125, -.125, .028)
j = lambda n: np.array(J[n])
both = lambda fn: (lambda p: np.minimum(fn(p, 1), fn(p, -1)))

# ── the head and neck (the head a touch larger than life: at the size it is seen, a face reads better so)
HB, HP = 1.07, np.array([0, .012, 1.515], np.float32)
def big(p):
    w = np.clip((p[..., 2] - 1.470) / .06, 0, 1); w = w * w * (3 - 2 * w)
    return p + (HP + (p - HP) / HB - p) * w[..., None]
def head(p):
    p = big(p)
    q = p.copy(); q[..., 0] = np.abs(q[..., 0])            # (the two halves are one)
    d = ell(p, (0, .012, 1.658), (.0735, .092, .086))
    d = smin(d, ell(p, (0, -.018, 1.600), (.0585, .070, .066)), .035)
    d = smin(d, ell(p, (0, -.050, 1.556), (.026, .024, .018)), .026)                      # chin
    d = smin(d, ell(q, (.040, -.045, 1.607), (.024, .026, .022)), .024)                    # cheek
    d = smin(d, ell(q, (.027, -.069, 1.667), (.026, .014, .009)), .022)                    # brow
    d = smax(d, -ell(q, (.031, -.094, 1.645), (.020, .0145, .0120)), .016)                  # the socket
    lid = np.maximum(sphere(q, (.0305, -.0705, 1.6445), .0168), -(np.abs(q[..., 2] - 1.6440 - .10 * (q[..., 0] - .0305)) - .0050 + 10 * (q[..., 0] - .0305) ** 2))
    d = smin(d, lid, .0045)
    n = smin(cone(p, (0, -.078, 1.654), (0, -.0965, 1.616), .0072, .0096), sphere(q, (.0085, -.0885, 1.6115), .0066), .008)
    d = smin(d, n, .014)
    d = smax(d, -ell(q, (.0052, -.0940, 1.6040), (.0032, .0045, .003)), .003)
    d = smax(d, -box(p, (0, -.090, 1.5815), (.0235, .012, .0010), .001), .004)              # the line of the mouth
    ear = smin(ell(q, (.0745, .012, 1.634), (.0085, .0185, .0285), rot('z', .32)), ell(q, (.0725, .008, 1.612), (.006, .010, .010)), .008)
    ear = smax(ear, -ell(q, (.0835, .009, 1.638), (.0065, .0115, .0185), rot('z', .32)), .005)
    d = smin(d, ear, .007)
    nk = cone(p, (0, .022, 1.425), (0, .014, 1.575), .0545, .0500)
    nk = smin(nk, cone(q, (.012, -.028, 1.43), (.048, .022, 1.585), .010, .010), .02)        # the muscle down the side
    return smin(d, nk, .022)
def lips(p):
    # (painted on: a thin layer over the skin, inside the lips' outline)
    d = head(p); q = big(p); x, z = q[..., 0], q[..., 2]
    up = 1.5822 + .0068 * np.clip(1 - (np.abs(x) / .0225) ** 1.7, 0, 1) - .0016 * np.exp(-(x / .004) ** 2); lo = 1.5812 - .0082 * np.clip(1 - (np.abs(x) / .0205) ** 2, 0, 1)
    out = np.maximum(np.maximum(z - up, lo - z), np.abs(x) - .0225)
    return smax(np.abs(d) - .0014 - .0016 * np.clip(-out / .004, 0, 1), out * .8, .0012)
def hair_short(p):
    p = big(p)
    a = np.arctan2(p[..., 0], -(p[..., 1] - .01)); z = p[..., 2]
    lock = .0032 * np.sin(a * 17 + z * 55 + 2.2 * np.sin(a * 5)) + .0022 * np.sin(a * 31 - z * 90)
    lock = lock * np.clip(np.hypot(p[..., 0], p[..., 1] - .02) / .05, 0, 1)
    d = ell(p, (0, .017, 1.668), (.0835, .100, .0935)) - lock
    d = smin(d, ell(p, (.012, -.052, 1.738), (.052, .038, .021), rot('y', -.18)) - lock * 1.6, .02)     # swept over the front
    q = np.abs(p[..., 0])
    face = np.maximum(p[..., 1] - (-.050 + .35 * np.maximum(z - 1.665, 0)), z - (1.704 + .10 * (q - .03)))
    under = 1.606 + .55 * np.clip(-(p[..., 1] - .035), 0, .2) - z
    return smax(smax(d, -np.maximum(-face, -1) if False else -smax(p[..., 1] + .046, z - 1.712 + .25 * np.abs(q - .02), .01), .008), under, .010)
def hair_long(p):
    p = big(p)
    a = np.arctan2(p[..., 0], -(p[..., 1] - .01)); z = p[..., 2]
    lock = .0022 * np.sin(a * 23 + z * 25) + .0015 * np.sin(a * 41)
    lock = lock * np.clip(np.hypot(p[..., 0], p[..., 1] - .02) / .05, 0, 1)
    d = ell(p, (0, .018, 1.667), (.0830, .100, .0925)) - lock
    q = np.abs(p[..., 0])
    d = smax(d, -smax(p[..., 1] + .020 + .5 * np.clip(z - 1.66, 0, 1), z - 1.728 + .30 * q, .012), .008)
    d = smax(d, 1.612 + .75 * np.clip(-(p[..., 1] - .05), 0, .2) - z, .010)
    w = .003 * np.sin(np.arctan2(p[..., 0], p[..., 1] - .15) * 9 + z * 20)
    tail = smin(cone(p, (0, .108, 1.700), (0, .152, 1.672), .021, .030), cone(p, (0, .152, 1.672), (.004, .150, 1.545), .031, .020), .02)
    tail = smin(tail, cone(p, (.004, .150, 1.545), (.012, .128, 1.455), .020, .006), .015) - w
    return smin(d, tail, .006)
def band(p):
    p = big(p)
    c = v(0, .112, 1.697); n = v(0, .8, -.6) / 1.0; q = p - c; a = q @ n; r = np.linalg.norm(q - a[..., None] * n, axis=-1)
    return np.hypot(r - .0205, a) - .0055

# ── the hands: a palm, four fingers a little curled, a thumb
def hand(p, s, fist=False):
    q = p.copy(); q[..., 0] = q[..., 0] * s
    W, E = np.array([.512, -.004, 1.000]), np.array([.352, .018, 1.190])
    d = cone(q, E + (W - E) * .02, W, .0405, .0262); d = smin(d, cone(q, E + (W - E) * .25, E + (W - E) * .5, .0425, .036), .03)
    ax = (W - E) / np.linalg.norm(W - E); fwd = np.array([0, -1.0, 0]); fwd = fwd - ax * (fwd @ ax); fwd /= np.linalg.norm(fwd); nrm = np.cross(ax, fwd)   # fwd: the thumb's side; nrm: out of the back of the hand
    at = lambda a, b, c: W + ax * a + fwd * b + nrm * c
    palm = cone(q, at(.005, 0, 0), at(.075, .002, 0), .029, .037, (nrm, 1.9)); d = smin(d, palm, .016)
    for i, (b, L, r) in enumerate(((.030, .078, .0088), (.0105, .086, .0092), (-.0095, .080, .0088), (-.0275, .063, .0078))):
        k = at(.086 - .010 * abs(i - 1.2) * .6, b, .002); m = k + ax * L * .47 - nrm * L * .27; t = m + ax * L * .20 - nrm * L * .42
        f = np.minimum(cone(q, k - ax * .012, m, r * 1.06, r), cone(q, m, t, r, r * .86))
        if fist:   # shut round a bar that lies across the palm, .030 m in front of it
            m = k + (ax * .42 - nrm * .90) * L * .46; t = m + (-ax * .80 - nrm * .55) * L * .36; e = t + (-ax * .62 + nrm * .70) * L * .26; f = np.minimum.reduce([cone(q, k - ax * .012, m, r * 1.10, r * 1.06), cone(q, m, t, r * 1.06, r), cone(q, t, e, r, r * .88)])
        d = smin(d, f, .0055)
    a, b2, c2 = at(.018, .026, -.006), at(.052, .050, -.014), at(.082, .056, -.024)
    if fist: b2, c2 = at(.045, .043, -.030), at(.066, .020, -.050)
    d = smin(d, smin(cone(q, a, b2, .0150, .0108), cone(q, b2, c2, .0104, .0088), .004), .012)
    return d

# ── the clothes: a sweatshirt with its sleeves pushed up, trousers, trainers
def folds(p, c, ax, amp, freq, reach):
    q = p - v(*c); a = q @ v(*ax); r = np.linalg.norm(q, axis=-1)
    return amp * np.exp(-(r / reach) ** 2) * np.sin(a * freq + 2.3 * np.sin(q[..., 0] * 31) + 1.7 * np.sin(q[..., 1] * 27))
def top_body(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); z = p[..., 2]
    d = ell(p, (0, .012, 1.270), (.158, .112, .185))
    d = smin(d, ell(p, (0, .004, 1.040), (.162, .118, .205)), .07)
    d = smin(d, ell(q, (.075, -.018, 1.315), (.085, .088, .085)), .05)
    d = smin(d, cone(q, (.045, .018, 1.450), (.165, .014, 1.408), .046, .064), .05)
    E = (.352, .018, 1.190); S = (.172, .012, 1.405)
    d = smin(d, cone(q, S, E, .0650, .0520), .045)
    d -= folds(p, (0, -.06, 1.02), (.25, .3, 1), .0026, 62, .12) + folds(p, (.05, .08, 1.10), (-.3, 0, 1), .0024, 58, .14)
    for s in (1, -1): d -= folds(p, (s * .352, .018, 1.190), (s * .64, 0, -.76), .0048, 120, .075) + folds(p, (s * .150, -.03, 1.350), (s * .7, 0, .7), .0038, 90, .08)
    return d
def top_f(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); z = p[..., 2]
    d = top_body(p)
    a = v(.64, 0, -.7684); cuff = (q - v(.352, .018, 1.190)) @ a                          # the sleeves end past the elbow
    d = smax(d, cuff - .055, .006); d = smin(d, np.hypot(np.linalg.norm((q - v(.352, .018, 1.190)) - cuff[..., None] * a, axis=-1) - .0490, (cuff - .046) * .45) - .0085, .008)
    hem = z - .935; d = smax(d, -hem, .006)
    rib = np.abs(z - .957) - .021; d = smin(d, np.maximum(ell(p, (0, .004, .985), (.1610, .1185, .30)) - .0015 * np.sin(np.arctan2(p[..., 0], p[..., 1]) * 90) , rib), .004)
    n = p - v(0, .018, 1.4720); ax = v(0, -.36, .933); h = n @ ax; r = np.linalg.norm(n - h[..., None] * ax, axis=-1)
    d = smax(d, -np.maximum(r - .0605, -h - .05), .006)                                   # the neck, and its ribbed collar
    return smin(d, np.hypot(r - .0650, (h + .008) * .6) - .0078, .005)
def trousers(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); z = p[..., 2]
    d = ell(p, (0, .008, .945), (.148, .108, .115)); d = smin(d, ell(q, (.062, .045, .905), (.085, .080, .085)), .04)
    d = smin(d, cone(q, (.088, .004, .885), (.106, -.006, .500), .0900, .0620), .035)
    d = smin(d, cone(q, (.106, -.006, .500), (.113, .018, .105), .0610, .0530), .020)
    d = smin(d, ell(q, (.109, .030, .370), (.052, .058, .110)), .03)
    for s in (1, -1): d -= folds(p, (s * .106, -.01, .500), (0, 0, 1), .0058, 85, .10) + folds(p, (s * .113, .0, .125), (0, .2, 1), .0070, 115, .075) + folds(p, (s * .07, -.07, .865), (s * .7, 0, .7), .0052, 90, .085)
    d = smax(d, z - 1.005, .006)
    return smax(d, .068 - z, .006)
def shoe(p, s, sole=False):
    q = p.copy(); q[..., 0] = q[..., 0] * s - .118; x, y, z = q[..., 0], q[..., 1], q[..., 2]
    P = q
    d = smin(ell(P, (0, .035, .062), (.041, .062, .056)), ell(P, (.004, -.085, .040), (.0485, .098, .040)), .045)
    d = smin(d, cone(P, (-.002, .028, .07), (-.004, .026, .125), .043, .044), .02)
    w = np.interp(y, [-.19, -.10, 0, .10], [.040, .0525, .0420, .0400]); foot = np.maximum(np.abs(x - .004) - w, np.abs(y + .042) - .142); round_ = ell(P, (.004, -.042, .012), (.056, .146, .2))
    pad = smax(smax(foot, round_, .02), np.abs(z - .0135) - .0135 - .012 * np.clip(-(y + .12) / .07, 0, 1) ** 2 * (z > .0135), .005)
    if sole: return pad
    d = smax(d, .022 - z, .004); d = smax(d, z - .118, .005)
    return smax(d, -cone(P, (-.002, .028, .10), (-.004, .026, .16), .036, .038), .004)
def laces(p, s):
    q = p.copy(); q[..., 0] = q[..., 0] * s - .118; d = np.full(p.shape[:-1], 9.0)
    for i in range(5):
        y = -.052 - i * .0165; z = np.interp(-y, [.05, .12], [.0905, .0735]); d = np.minimum(d, cone(q, (-.021, y, z - .004), (.024, y - .004, z - .004), .0033, .0033))
    return d
eyeball = lambda p, s: sphere(big(p), (s * .0305, -.0705, 1.6445), .0152)
def brow(p):
    d = head(p); q = big(p); x, z = np.abs(q[..., 0]), q[..., 2]
    t = np.clip((x - .013) / .040, 0, 1); mid = 1.6655 + .0075 * np.sin(np.minimum(t * 1.25, 1) * 2.1) - .0040 * t; w = .0042 * (1 - .72 * t ** 1.6)
    return smax(np.abs(d) - .0019, np.maximum(np.abs(z - mid) - w, np.maximum(.013 - x, x - .053)) * .85, .0014)

whole = lambda p: np.minimum.reduce([head(p), top_f(p), trousers(p), both(hand)(p), both(shoe)(p)])

# ── bones and how the skin hangs on them
BONES = [('hips', None, 'hips', 'spine'), ('spine', 'hips', 'spine', 'chest'), ('chest', 'spine', 'chest', 'neck'), ('neck', 'chest', 'neck', 'head'), ('head', 'neck', 'head', 'top')]
for s in 'LR':
    BONES += [('clav' + s, 'chest', 'clav' + s, 'arm' + s), ('arm' + s, 'clav' + s, 'arm' + s, 'fore' + s), ('fore' + s, 'arm' + s, 'fore' + s, 'hand' + s), ('hand' + s, 'fore' + s, 'hand' + s, 'tip' + s),
              ('leg' + s, 'hips', 'leg' + s, 'shin' + s), ('shin' + s, 'leg' + s, 'shin' + s, 'foot' + s), ('foot' + s, 'shin' + s, 'foot' + s, 'toe' + s)]
NAMES = [b[0] for b in BONES]
def seg(V, a, b):
    ab = b - a; t = np.clip(((V - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(V - a - t[:, None] * ab, axis=1)
ss = lambda x, a, b: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))
def weights(V, only=None):
    W = np.zeros((len(V), len(NAMES)))
    if only:
        W[:, NAMES.index(only)] = 1; return W
    z, x = V[:, 2], V[:, 0]
    # up the trunk
    a, b, c, n = ss(z, .99, 1.12), ss(z, 1.12, 1.26), ss(z, 1.43, 1.50), ss(z, 1.505, 1.57)
    T = {'hips': 1 - a, 'spine': a * (1 - b), 'chest': b * (1 - c), 'neck': c * (1 - n), 'head': n}
    out = np.zeros(len(V))
    # (a hand hangs beside a thigh: what is the arm's is never the leg's)
    held = np.zeros(len(V))
    for s in 'LR': A = np.minimum(np.minimum(seg(V, j('arm' + s), j('fore' + s)), seg(V, j('fore' + s), j('hand' + s))), seg(V, j('hand' + s), j('tip' + s))); held = np.maximum(held, (A < .10) * (np.abs(x) > .235))
    for s, k in (('L', 1), ('R', -1)):
        S, E, H = j('arm' + s), j('fore' + s), j('hand' + s); d1, d2 = (E - S) / np.linalg.norm(E - S), (H - E) / np.linalg.norm(H - E)
        near = np.minimum(seg(V, S, E), np.minimum(seg(V, E, H), seg(V, H, j('tip' + s))))
        along = (V - S) @ d1; off = np.linalg.norm(V - S - along[:, None] * d1, axis=1); arm = ss(along, -.045, .055) * ss(k * x, .085, .175) * (near < .17) * np.maximum(1 - ss(off, .066, .112), ss(along, .17, .23))   # (the side of the chest under the arm stays with the chest)
        el = ss((V - E) @ ((d1 + d2) / np.linalg.norm(d1 + d2)), -.035, .035); wr = ss((V - H) @ d2, -.075, .012)
        W[:, NAMES.index('arm' + s)] = arm * (1 - el); W[:, NAMES.index('fore' + s)] = arm * el * (1 - wr); W[:, NAMES.index('hand' + s)] = arm * el * wr
        cl = (1 - arm) * ss(k * x, .05, .15) * ss(z, 1.30, 1.40) * .55; W[:, NAMES.index('clav' + s)] = cl
        out += arm + cl
        side = ss(k * x, -.022, .022); leg = side * (1 - ss(z, .845, .965)) * (1 - held); kn = 1 - ss(z, .455, .545); an = 1 - ss(z, .075, .125)
        W[:, NAMES.index('leg' + s)] = leg * (1 - kn); W[:, NAMES.index('shin' + s)] = leg * kn * (1 - an); W[:, NAMES.index('foot' + s)] = leg * kn * an
        out += leg * (z < 1.0)
    rest = np.clip(1 - out, 0, 1) * (1 - held)
    for k, w in T.items(): W[:, NAMES.index(k)] += rest * w
    return W / np.maximum(W.sum(1, keepdims=True), 1e-6)

MAT = {}
def mat(name, rgb, rough, metal=0.0, sheen=0.0, coat=0.0, sss=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    lin = [((c / 255) / 12.92 if c / 255 <= .04045 else ((c / 255 + .055) / 1.055) ** 2.4) for c in rgb]
    b.inputs['Base Color'].default_value = (*lin, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'ao'; mx = m.node_tree.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
    mx.inputs[6].default_value = (*lin, 1); m.node_tree.links.new(a.outputs[0], mx.inputs[7]); m.node_tree.links.new(mx.outputs[2], b.inputs['Base Color'])
    MAT[name] = m; return m
mat('skin', (222, 164, 128), .52); mat('lip', (190, 108, 96), .42); mat('top', (214, 74, 52), .88); mat('trousers', (44, 54, 78), .86); mat('shoe', (240, 238, 232), .6); mat('sole', (250, 250, 248), .7)
mat('hair', (66, 42, 28), .55); mat('eye', (246, 244, 240), .12); mat('iris', (74, 52, 36), .12); mat('band', (214, 74, 52), .7)

arm = bpy.data.armatures.new('person'); rig = bpy.data.objects.new('person', arm); bpy.context.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for n, par, a, b in BONES:
    e = arm.edit_bones.new(n); e.head = J[a]; e.tail = J[b]
    if par: e.parent = arm.edit_bones[par]
    e.use_connect = False; e.roll = 0
bpy.ops.object.mode_set(mode='OBJECT')

def add(name, f, lo, hi, h, m, tris, only=None, ao=True, colour=None):
    V, Q = polygonise(f, lo, hi, h); V = snap(f, V)
    me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], Q.tolist()); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
    r = tris / max(len(Q) * 2, 1)
    if r < 1:
        d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = r; d.use_symmetry = False; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.ops.object.modifier_apply(modifier='d')
    me = ob.data; V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = snap(f, V.reshape(-1, 3), 2); me.vertices.foreach_set('co', V.ravel())
    N = normals(f, V)
    for p in me.polygons: p.use_smooth = True
    me.normals_split_custom_set_from_vertices(N.tolist())
    A = occlusion(whole, V + N * .001, N, k=.85 if name == 'head' else 1.35) if ao else np.ones(len(V))
    col = me.color_attributes.new('ao', 'BYTE_COLOR', 'POINT'); C = np.repeat(A[:, None], 4, 1); C[:, 3] = 1
    if colour is not None: C[:, :3] *= colour(V, N)
    # (shut-in skin and cloth go warm, not grey)
    C[:, 0] = C[:, 0] ** .85
    col.data.foreach_set('color', C.astype(np.float32).ravel()); me.materials.append(MAT[m])
    W = weights(V, only)
    for i, n in enumerate(NAMES):
        k = np.nonzero(W[:, i] > .004)[0]
        if len(k):
            g = ob.vertex_groups.new(name=n)
            for a in k: g.add([int(a)], float(W[a, i]), 'REPLACE')
    ob.parent = rig; md = ob.modifiers.new('rig', 'ARMATURE'); md.object = rig
    print('PART', name, len(me.vertices), 'v', len(me.polygons), 'f'); return ob

def blush(V, N):
    c = np.ones((len(V), 3)); q = np.abs(V[:, 0])
    k = np.exp(-(((q - .043) / .020) ** 2 + ((V[:, 1] + .065) / .03) ** 2 + ((V[:, 2] - 1.612) / .017) ** 2)); n = np.exp(-((V[:, 0] / .012) ** 2 + ((V[:, 1] + .108) / .016) ** 2 + ((V[:, 2] - 1.612) / .014) ** 2))
    e = np.exp(-(((q - .083) / .012) ** 2 + ((V[:, 1] - .012) / .025) ** 2 + ((V[:, 2] - 1.634) / .035) ** 2)); s = np.clip(k * .55 + n * .45 + e * .5, 0, 1)[:, None]
    return c * (1 - s) + np.array([1, .72, .66]) * s
add('head', head, (-.10, -.13, 1.40), (.10, .12, 1.76), .0030, 'skin', 11000, colour=blush)
add('lips', lips, (-.03, -.11, 1.565), (.03, -.05, 1.61), .0011, 'lip', 700, 'head', ao=False)
add('brows', brow, (-.065, -.11, 1.655), (.065, -.04, 1.70), .0012, 'hair', 900, 'head', ao=False)
add('hair_short', hair_short, (-.10, -.11, 1.58), (.10, .13, 1.78), .0036, 'hair', 6500, 'head')
add('hair_long', hair_long, (-.10, -.11, 1.44), (.10, .20, 1.78), .0036, 'hair', 8000, 'head')
add('hair_band', band, (-.04, .08, 1.66), (.04, .15, 1.73), .0028, 'band', 500, 'head', ao=False)
add('eyes', both(eyeball), (-.06, -.10, 1.62), (.06, -.05, 1.68), .0022, 'eye', 900, 'head', ao=False)
iris = lambda p, s: ell(big(p), (s * .0305, -.0851, 1.6440), (.0080, .0014, .0080))
pup = lambda p, s: ell(big(p), (s * .0305, -.0864, 1.6440), (.0040, .0008, .0040))
add('irises', both(iris), (-.05, -.10, 1.63), (.05, -.08, 1.67), .0009, 'iris', 700, 'head', ao=False)
mat('pupil', (12, 10, 10), .06); add('pupils', both(pup), (-.05, -.10, 1.63), (.05, -.08, 1.67), .0007, 'pupil', 400, 'head', ao=False)
# (each hand twice, open and shut round something: the page shows one or the other)
for s, k in (('L', 1), ('R', -1)):
    lo, hi = (.30, -.11, .80), (.70, .08, 1.23)
    if k < 0: lo, hi = (-.70, -.11, .80), (-.30, .08, 1.23)
    add('hand_' + s, lambda p, k=k: hand(p, k), lo, hi, .0042, 'skin', 4000); add('fist_' + s, lambda p, k=k: hand(p, k, True), lo, hi, .0038, 'skin', 4200)
add('top', top_f, (-.46, -.16, .90), (.46, .16, 1.52), .0070, 'top', 11000)
add('trousers', trousers, (-.20, -.14, .04), (.20, .16, 1.03), .0072, 'trousers', 9000)
add('shoes', both(shoe), (-.20, -.21, .0), (.20, .12, .15), .0050, 'shoe', 3600)
add('soles', both(lambda p, s: shoe(p, s, True)), (-.20, -.21, -.01), (.20, .12, .05), .0050, 'sole', 1600)
add('laces', both(laces), (-.16, -.14, .05), (.16, -.03, .10), .0024, 'sole', 900, ao=False)

if len(argv) > 1:
    # a look at them, by Cycles
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 14; sc.cycles.use_denoising = True; sc.render.resolution_x = 750; sc.render.resolution_y = 500; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .72, .85, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    L = bpy.data.objects.new('k', bpy.data.lights.new('k', 'AREA')); L.data.energy = 130; L.data.size = 1.6; L.data.color = (1, .92, .82); L.location = (1.6, -2.4, 2.9); bpy.context.collection.objects.link(L)
    L.rotation_euler = (math.radians(50), 0, math.radians(33))
    bpy.ops.mesh.primitive_plane_add(size=20); g = bpy.context.object; mm = bpy.data.materials.new('g'); mm.use_nodes = True; mm.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.55, .55, .56, 1); g.data.materials.append(mm)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); sc.camera = cam
    shots = [((1.7, -4.2, 1.45), (0, 0, .90), 50, 'body', ('hair_long', 'hair_band')), ((.30, -.72, 1.68), (0, -.01, 1.625), 60, 'face', ('hair_long', 'hair_band')), ((-.62, -.40, 1.66), (0, .01, 1.62), 55, 'side', ('hair_short',))]
    from mathutils import Vector
    for loc, to, lens, nm, hide in shots:
        cam.location = loc; cam.data.lens = lens; cam.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        for n in ('hair_long', 'hair_band', 'hair_short'): bpy.data.objects[n].hide_render = n in hide
        sc.render.filepath = argv[1].replace('.png', f'-{nm}.png'); bpy.ops.render.render(write_still=True)
    for o in (g, L, cam): bpy.data.objects.remove(o)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=argv[0], export_format='GLB', use_selection=True, export_skins=True, export_animations=False, export_vertex_color='ACTIVE', export_yup=True, export_all_influences=False)
print('OUT', os.path.getsize(argv[0]) // 1024, 'kB')
