# yard.py — the harbour yard some of the experiments stand in, modelled and lit in Blender.
#   flatpak run org.blender.Blender -b -P <abs>/tools/blender/yard.py -- <assets/3d/wonders/yard dir> <preview dir> --side a|b|c [--bake 2048 --spp 96] [--look] [--env] [--geo]
# One yard of granite setts with three sides, and what is done stands in the middle of it: a, a brick warehouse with a loading
# gantry; b, the quay and the sea; c, a dry stone wall, a farm and its fields. The page turns the place so that the side an
# experiment wants is behind it, and each side has its own light (the sun is always over a shoulder of who is looking).
# Metres, z up. A side's own directions: u to the right, v away from the middle.
import bpy, sys, os, math, time, bmesh
import numpy as np
from mathutils import Vector, Matrix, noise as mnoise
argv = sys.argv[sys.argv.index('--') + 1:]; OUT, PRE = argv[0], argv[1]
opt = lambda k, d: type(d)(argv[argv.index(k) + 1]) if k in argv else d
SIDE, BAKE, SPP = opt('--side', 'a'), opt('--bake', 0), opt('--spp', 48)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = bpy.context.collection
PHI = {'a': 0., 'b': math.radians(120), 'c': math.radians(-120)}; DIST = {'a': 4.8, 'b': 6.0, 'c': 6.0}; phi = 0.
rr = np.random.default_rng(11); SUN = {'a': Vector((.55, .62, -.66)), 'b': Vector((.55, .62, -.66)), 'c': Vector((-.55, .62, -.66))}

lin = lambda c: tuple(((v / 255) / 12.92 if v / 255 <= .04045 else ((v / 255 + .055) / 1.055) ** 2.4) for v in c)
MATS = {}
def mat(name, rgb=(200, 200, 200), rough=.6, metal=0., img=None, tile=1.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Base Color'].default_value = (*lin(rgb), 1); m['tile'] = tile
    if img:
        d = f'{OUT}/{img}.jpg' if os.path.exists(f'{OUT}/{img}.jpg') else f'{OUT}/../hall/{img}.jpg'; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(d); u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = 'uv'; nt.links.new(u.outputs[0], t.inputs[0])
        x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[6].default_value = (*lin(rgb), 1); nt.links.new(t.outputs[0], x.inputs[7]); nt.links.new(x.outputs[2], b.inputs['Base Color'])
    MATS[name] = m
W = (255, 255, 255)
for a in (('setts', W, .85, 0, 'setts', 1.8), ('brick', W, .9, 0, 'brick', 1.8), ('rubble', W, .95, 0, 'rubble', 1.6), ('stone', (206, 198, 180), .85, 0, 'plaster', 1.3), ('lime', (244, 240, 230), .9, 0, 'plaster', 2.), ('door', (44, 104, 84), .55, 0, 'paint', 1.2), ('bluep', (44, 96, 150), .55, 0, 'paint', 1.2), ('redp', (172, 48, 38), .5, 0, 'paint', 1.2), ('whitep', (240, 238, 230), .5),
          ('timber', (206, 176, 140), .7, 0, 'oak', 1.), ('crate', (222, 190, 146), .8, 0, 'boards', 1.2), ('slate', (92, 102, 116), .7, 0, 'paint', .9), ('iron', (40, 46, 52), .5, .5), ('glass', (40, 60, 74), .1), ('grass', W, .95, 0, 'grass', 2.4), ('blade', (112, 146, 58), .8), ('leaf', (74, 118, 48), .75), ('bark', (98, 78, 60), .9), ('water', (34, 84, 100), .08), ('sign', W, .6, 0, 'sign', 1.), ('sack', (200, 176, 130), .95), ('ropec', (196, 166, 112), .95), ('orange', (226, 96, 34), .6), ('sky', W, 1, 0, 'sky', 1.)): mat(*a)

def obj(name, V, F, m, smooth=False, bevel=0., uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.materials.append(MATS[m]); o = bpy.data.objects.new(name, me); col.objects.link(o); o['phi'] = phi
    if uv is not None: o['fit'] = 1; l = me.uv_layers.new(name='own'); l.data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
    for p in me.polygons: p.use_smooth = smooth
    return o
def box(x0, x1, y0, y1, z0, z1, m, bevel=0.):
    V = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    return obj(m, V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bevel=bevel)
def beam(a, b, w, h, m, bevel=0.):
    """A squared length from a to b."""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); s = d.cross(Vector((0, 0, 1)) if abs(d.z) < .95 else Vector((0, 1, 0))).normalized() * w / 2; u = s.normalized().cross(d) * h / 2
    return obj(m, [p + i * s + j * u for p in (a, b) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, bevel=bevel)
def lathe(c, prof, m, n=24, axis='z', ang=0.):
    V, F = [], []; ca, sa = math.cos(ang), math.sin(ang)
    for r, z in prof:
        for i in range(n):
            a = 2 * math.pi * i / n; p = (r * math.cos(a), r * math.sin(a), z); p = p if axis == 'z' else (p[0], -p[2], p[1]) if axis == 'y' else (p[2], p[0], p[1]); V.append((c[0] + p[0] * ca - p[1] * sa, c[1] + p[0] * sa + p[1] * ca, c[2] + p[2]))
    k = len(prof)
    for j in range(k - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; F.append((a, b, b + n, a + n))
    F += [tuple(reversed(range(n))), tuple((k - 1) * n + i for i in range(n))]
    o = obj(m, V, F, m, True); e = o.modifiers.new('s', 'EDGE_SPLIT'); e.split_angle = math.radians(38); return o
def tube(P, r, m, n=8, closed=False, taper=1.):
    P = [Vector(p) for p in P]; V, F = [], []; k = len(P); up = Vector((0, 0, 1))
    for i, p in enumerate(P):
        d = (P[(i + 1) % k] - P[i - 1]) if closed else (P[min(i + 1, k - 1)] - P[max(i - 1, 0)]); d.normalize(); u = d.cross(up if abs(d.z) < .95 else Vector((1, 0, 0))).normalized(); w = d.cross(u); q = r * (1 + (taper - 1) * i / max(k - 1, 1))
        for j in range(n): a = 2 * math.pi * j / n; V.append(p + u * q * math.cos(a) + w * q * math.sin(a))
    for i in range(k if closed else k - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; c, d = ((i + 1) % k) * n + j, ((i + 1) % k) * n + (j + 1) % n; F.append((a, b, d, c))
    return obj(m, V, F, m, True)

# ── the ground: setts to the quay's edge on one side and to the farm wall on another; grass beyond; the sea below
dirv = lambda k: (-math.sin(PHI[k]), math.cos(PHI[k]))
def clip(P, k, d, keep):
    n = dirv(k); f = lambda p: (p[0] * n[0] + p[1] * n[1] - d) * keep; Q = []
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]; fa, fb = f(a), f(b)
        if fa <= 0: Q.append(a)
        if (fa <= 0) != (fb <= 0): t = fa / (fa - fb); Q.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return Q
def flat(P, z, m): return obj(m, [(x, y, z) for x, y in P], [tuple(range(len(P)))], m)
sq = [(-17, -17), (17, -17), (17, 17), (-17, 17)]; g = clip(clip(sq, 'b', 5.45, 1), 'c', 6.2, 1); flat(g, 0, 'setts'); far = [(-46, -46), (46, -46), (46, 46), (-46, 46)]; flat(clip(clip(far, 'c', 6.2, -1), 'b', 6.0, 1), .02, 'grass'); flat(clip(clip([(-46, 17), (46, 17), (46, 46), (-46, 46)], 'b', 6.0, 1), 'c', 6.2, 1), 0, 'grass')

# ── a: the warehouse
phi = PHI['a']; Y, HT = 4.8, 9.0; XA, XB = -10.2, 8.4
WIN = [(-6.9, 1.5, 1.1, 2.5, .28), (-4.3, 1.5, 1.1, 2.5, .28), (6.7, 1.5, 1.1, 2.5, .28)] + [(x, 1.15, 5.0, 6.8, .22) for x in (-8.4, -5.9, -3.4, -.55, 2.3, 4.8, 7.3)]; DOOR = (3.1, 2.7, 0, 3.1, .36); HATCH = (-.55, 0, 0, 0, 0)
def opening(cx, w, z0, z1, rise, n=10): a = np.linspace(0, 1, n); return [(cx - w / 2, z0), (cx + w / 2, z0)] + [(cx + w / 2 - w * t, z1 + rise * math.sin(math.pi * t)) for t in a]
bm = bmesh.new(); edges = []
def loop(pts): vs = [bm.verts.new((x, Y, z)) for x, z in pts]; return [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
edges += loop([(XA, -.0), (DOOR[0] - DOOR[1] / 2, 0)] + opening(*DOOR)[2:][::-1] + [(DOOR[0] + DOOR[1] / 2, 0), (XB, 0), (XB, HT), (XA, HT)])
for w in WIN: edges += loop(opening(*w))
bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges, normal=(0, -1, 0)); me = bpy.data.meshes.new('w'); bm.to_mesh(me); me.materials.append(MATS['brick']); o = bpy.data.objects.new('w', me); o['phi'] = phi; col.objects.link(o)
for w in WIN + [DOOR]:
    P = opening(*w); k = len(P); V = [(x, y, z) for x, z in P for y in (Y,)] + [(x, Y + .28, z) for x, z in P]; obj('r', V, [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)], 'stone')
    cx, wd, z0, z1, rise = w                                            # the head, in stone, and a sill
    A = [(cx + (wd / 2 + .02) * s * -1, z1) for s in ()]; n = 9
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n; f = lambda t, e: (cx - (wd / 2 + e * .5) + (wd + e) * t, z1 + (rise + e * .25) * math.sin(math.pi * t) + e * (1. if 0 < t < 1 else 1.)); q0, q1, q2, q3 = f(t0, .0), f(t1, .0), f(t1, .24), f(t0, .24)
        obj('v', [(q[0], y, q[1]) for y in (Y - .045, Y) for q in (q0, q1, q2, q3)], [(0, 1, 2, 3), (0, 3, 7, 4), (1, 5, 6, 2), (3, 2, 6, 7), (0, 4, 5, 1)], 'stone')
    if w is not DOOR: box(cx - wd / 2 - .12, cx + wd / 2 + .12, Y - .10, Y + .28, z0 - .13, z0, 'stone', .015)
for cx, wd, z0, z1, rise in WIN:
    box(cx - wd / 2, cx + wd / 2, Y + .20, Y + .22, z0, z1 + rise, 'glass'); n = 3
    for i in range(n + 1): x = cx - wd / 2 + wd * i / n; box(x - .028, x + .028, Y + .14, Y + .20, z0, z1 + (rise if 0 < i < n else .02), 'whitep')
    for z in np.linspace(z0, z1, 5): box(cx - wd / 2, cx + wd / 2, Y + .145, Y + .20, z - .024, z + .03, 'whitep')
cx, wd = DOOR[:2]
for s in (-1, 1):
    x0, x1 = (cx - wd / 2, cx - .01) if s < 0 else (cx + .01, cx + wd / 2); box(x0, x1, Y + .14, Y + .20, .04, 3.44, 'door')
    for z in (.32, 1.75, 2.95): box(x0 + .06, x1 - .06, Y + .10, Y + .14, z - .08, z + .08, 'door', .008)
    beam((x0 + .12, Y + .12, .42 if s < 0 else 1.66), (x1 - .12, Y + .12, 1.66 if s < 0 else .42), .035, .14, 'door'); lathe((cx + s * .12, Y + .09, 1.12), [(0, 0), (.035, .004), (.035, .02), (0, .03)], 'iron', 14, 'y')
box(XA, DOOR[0] - wd / 2 - .02, Y - .07, Y, 0, .62, 'stone', .02); box(DOOR[0] + wd / 2 + .02, XB, Y - .07, Y, 0, .62, 'stone', .02); box(XA, XB, Y - .09, Y, 4.05, 4.25, 'stone', .02); box(XA, XB, Y - .20, Y + .1, HT - .55, HT - .35, 'stone', .03); box(XA, XB, Y - .12, Y + .3, HT - .35, HT + .12, 'stone', .03)
for x in (XA, XB): box(min(x, x + (.0 if x < 0 else -.0)) - (.0 if x > 0 else .0), x + .01, Y, Y + 9, 0, HT, 'brick')
for x in (XA + .16, XB - .16): box(x - .30, x + .30, Y - .06, Y, .62, HT - .55, 'brick')
obj('roof', [(XA - .2, Y, HT), (XB + .2, Y, HT), (XB + .2, Y + 5, HT + 2.6), (XA - .2, Y + 5, HT + 2.6)], [(0, 1, 2, 3)], 'slate')
s0, s1, z0, z1 = -3.1, .9, 3.30, 3.94; obj('sign', [(s0, Y - .10, z0), (s1, Y - .10, z0), (s1, Y - .10, z1), (s0, Y - .10, z1)], [(0, 1, 2, 3)], 'sign', uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); box(s0 - .05, s1 + .05, Y - .095, Y, z0 - .05, z1 + .05, 'timber')
# the loading gantry: two riveted jibs out from the wall over the yard, a cross beam under them, tied back up to the wall
GZ = 6.62
for x in (-1.63, .92):
    for a, b in ((GZ + .20, GZ + .23), (GZ - .03, GZ)): box(x - .09, x + .09, -.9, Y, a, b, 'iron')
    box(x - .012, x + .012, -.9, Y, GZ, GZ + .2, 'iron'); tube([(x, -.6, GZ + .23), (x, Y, GZ + 1.9)], .022, 'iron'); beam((x, Y - .02, GZ - 1.5), (x, Y - 1.6, GZ - .02), .07, .09, 'iron'); box(x - .16, x + .16, Y - .05, Y, GZ - 1.7, GZ + .45, 'iron', .01); lathe((x, Y - .06, GZ + 1.9), [(0, 0), (.13, 0), (.13, .03), (0, .03)], 'iron', 20, 'y')
box(-2.3, 1.6, -.09, .09, GZ - .06, GZ - .03, 'iron'); box(-2.3, 1.6, -.012, .012, GZ - .26, GZ - .06, 'iron'); box(-2.3, 1.6, -.09, .09, GZ - .29, GZ - .26, 'iron')
def crate(x, y, z, s, a=0., m='crate'):
    c, d = math.cos(a), math.sin(a); O = []
    O.append(box(-s / 2, s / 2, -s / 2, s / 2, 0, s, m))
    for q in (-1, 1):
        for z0 in (0, s - .09): O.append(box(-s / 2 - .018, s / 2 + .018, min(q * s / 2, q * (s / 2 + .02)), max(q * s / 2, q * (s / 2 + .02)), z0, z0 + .09, m, .004)); O.append(box(min(q * s / 2, q * (s / 2 + .02)), max(q * s / 2, q * (s / 2 + .02)), -s / 2, s / 2, z0, z0 + .09, m, .004))
        O.append(beam((-s / 2 + .05, q * (s / 2 + .01), .1), (s / 2 - .05, q * (s / 2 + .01), s - .1), .02, .085, m))
        for r in (-1, 1): O.append(box(r * (s / 2 - .045) - .045, r * (s / 2 - .045) + .045, min(q * s / 2, q * (s / 2 + .02)), max(q * s / 2, q * (s / 2 + .02)), .09, s - .09, m, .004))
    for o in O: o.location = (x, y, z); o.rotation_euler = (0, 0, a)
def barrel(x, y, z=0., m='timber', s=1.):
    lathe((x, y, z), [(.0, .02), (.25 * s, .02), (.25 * s, 0), (.265 * s, 0), (.30 * s, .20 * s), (.315 * s, .42 * s), (.30 * s, .64 * s), (.265 * s, .84 * s), (.25 * s, .84 * s), (.25 * s, .815 * s), (0, .815 * s)], m, 26)
    for h, r in ((.06, .280), (.20, .303), (.62, .304), (.76, .282)): lathe((x, y, z + h * s), [(r * s, 0), (r * s + .006, .004), (r * s + .006, .034), (r * s, .038)], 'iron', 26)
def sack(x, y, z, a, s=1.):
    n, k = 18, 9; V, F = [], []
    for j in range(k):
        t = j / (k - 1); r = .27 * s * (math.sin(math.pi * min(1, t * .9 + .08)) ** .45) * (1 if t < .82 else 1 - (t - .82) * 3.6); h = .62 * s * t
        for i in range(n): b = 2 * math.pi * i / n; w = 1 + .05 * math.sin(3 * b + 5 * t + a) + .03 * math.sin(7 * b - 3 * t); V.append((x + r * w * (math.cos(b) * math.cos(a) - .72 * math.sin(b) * math.sin(a)), y + r * w * (math.cos(b) * math.sin(a) + .72 * math.sin(b) * math.cos(a)), z + h))
    for j in range(k - 1):
        for i in range(n): p, q = j * n + i, j * n + (i + 1) % n; F.append((p, q, q + n, p + n))
    F.append(tuple((k - 1) * n + i for i in range(n))); obj('sack', V, F, 'sack', True)
crate(-5.6, 3.95, 0, .95, .12); crate(-6.75, 3.85, 0, .95, -.08); crate(-6.1, 3.92, .95, .80, .3); barrel(-4.45, 4.15); barrel(-3.85, 4.28); barrel(5.35, 4.2); barrel(5.95, 3.95); sack(6.75, 4.0, 0, .4); sack(7.2, 4.15, 0, -.5); sack(6.98, 4.0, .45, 1.2, .9); crate(-8.6, 3.6, 0, 1.1, .3)
def lamp(x, z, y=None):
    y = Y if y is None else y; tube([(x, y, z), (x, y - .25, z + .16), (x, y - .55, z + .18)], .018, 'iron'); lathe((x, y - .55, z - .16), [(.0, 0), (.09, 0), (.12, .22), (.13, .22), (.03, .33), (0, .33)], 'iron', 6); lathe((x, y - .55, z - .15), [(0, 0), (.085, 0), (.112, .2), (0, .2)], 'whitep', 6)
lamp(1.25, 3.0); lamp(5.05, 3.0)

# ── b: the quay
phi = PHI['b']; box(-19, 19, 5.45, 6.0, -.5, .06, 'stone', .03); box(-19, 19, 5.62, 5.98, -3, -.4, 'stone')
for x in np.arange(-18.2, 18.5, 1.3): box(x - .008, x + .008, 5.44, 6.005, .055, .064, 'iron')
for x in (-3.3, 2.7, 8.5, -9.3): lathe((x, 5.72, .06), [(.20, 0), (.20, .03), (.13, .07), (.105, .16), (.105, .34), (.16, .40), (.20, .46), (.17, .54), (.08, .57), (0, .575)], 'iron', 26)
P = [(-3.3 + .125 * math.cos(a), 5.72 + .125 * math.sin(a), .24 + .012 * a) for a in np.linspace(0, 14, 60)]; tube(P, .021, 'ropec', 7); tube([P[-1], (-3.0, 6.0, .30), (-2.4, 6.9, -.1), (-1.7, 7.9, -.35)], .021, 'ropec', 7)
flat([(-60, 5.9), (60, 5.9), (60, 60), (-60, 60)], -1.55, 'water')
def hull(cx, cy, L, B, D, z, ang, mm, trim):
    n, k = 22, 9; V, F = [], []; ca, sa = math.cos(ang), math.sin(ang); put = lambda x, y, zz: (cx + x * ca - y * sa, cy + x * sa + y * ca, z + zz); sheer = lambda t: D * (.86 + .55 * max(0, t - .35) ** 2 * 1.6 + .10 * (1 - t) ** 2); wid = lambda t: B / 2 * (math.sin(math.pi * (.5 - .34 * (1 - t))) if t < .5 else max(.012, 1 - ((t - .5) / .5) ** 2.6) ** .8)
    rows = []
    for i in range(n):
        t = i / (n - 1); row = []
        for s in (-1, 1):
            for j in (range(k) if s < 0 else range(k)):
                q = j / (k - 1); y = wid(t) * (q ** .55); zz = sheer(t) * q ** 1.7 + (.10 * D * max(0, t - .7) * 3) * (1 - q); row.append((s, q, put(-L / 2 + L * t + .12 * L * max(0, t - .75) * q, s * y, zz)))
        rows.append(row)
    for row in rows: V += [p for _, _, p in row]
    for i in range(n - 1):
        for s in (0, 1):
            for j in range(k - 1): a = i * 2 * k + s * k + j; q = (a, a + 1, a + 2 * k + 1, a + 2 * k); F.append(q if s else q[::-1])
    F.append(tuple(range(k)) + tuple(reversed(range(k, 2 * k)))); o = obj('hull', V, F, mm, True); e = o.modifiers.new('s', 'EDGE_SPLIT'); e.split_angle = math.radians(40)
    for s in (0, 1): tube([Vector(V[i * 2 * k + s * k + k - 1]) + Vector((0, 0, .02)) for i in range(n)], .045, trim, 8)
    for s in (0, 1): tube([Vector(V[i * 2 * k + s * k + k - 3]) + Vector((0, 0, 0)) for i in range(n)], .028, 'whitep', 6)
    dk = [Vector(V[i * 2 * k + s * k + k - 2]) for i in range(n) for s in (0, 1)]; obj('deck', dk, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)], 'crate'); return put
pt = hull(1.9, 9.6, 7.4, 2.5, 1.55, -1.75, .10, 'bluep', 'whitep')
def on(x0, x1, y0, y1, z0, z1, m, bev=0.): o = box(x0, x1, y0, y1, z0, z1, m, bev); o.location = (1.9, 9.6, -1.75); o.rotation_euler = (0, 0, .10); return o
on(-2.3, -.5, -.72, .72, 1.0, 2.75, 'whitep', .03); on(-2.45, -.3, -.85, .85, 2.75, 2.84, 'redp', .02)
for y in (-.735, .735): on(-1.95, -1.45, min(y, y * .98), max(y, y * .98), 1.95, 2.45, 'glass'); on(-1.25, -.75, min(y, y * .98), max(y, y * .98), 1.95, 2.45, 'glass')
on(-.51, -.49, -.5, .5, 1.95, 2.5, 'glass'); tube([pt(.5, 0, 1.1), pt(.5, 0, 5.4)], .06, 'timber', 10, taper=.6); tube([pt(.5, 0, 1.9), pt(-2.4, 0, 3.3)], .04, 'timber'); tube([pt(.5, 0, 5.3), pt(3.6, 0, 1.9)], .012, 'iron', 5); tube([pt(.5, 0, 5.3), pt(-3.5, 0, 1.6)], .012, 'iron', 5)
for x in (1.6, 2.3): lathe(pt(x, .1, 1.28), [(0, 0), (.22, 0), (.24, .3), (.20, .3), (0, .26)], 'orange' if x < 2 else 'redp', 18)
for x in (-1.6, .8): q = pt(x, -1.24, .62); lathe((q[0], q[1] - .04, q[2]), [(.13, 0), (.28, .0), (.31, .06), (.28, .14), (.13, .14), (.13, 0)], 'iron', 22, 'y', .10)
# drums of cable, one on its side and two upright, crates, a lifebuoy on its post
def spool(x, y, R, w, m, ang=0., flat_=False, wound='iron'):
    pr = [(0, 0), (R, 0), (R, .07), (R * .66, .07), (R * .66, w - .07), (R, w - .07), (R, w), (0, w)]
    if flat_: lathe((x, y, 0), pr, m, 40); lathe((x, y, .07), [(R * .67, 0), (R * .86, .01), (R * .86, w - .15), (R * .67, w - .14)], wound, 40); lathe((x, y, w), [(0, 0), (.09, 0), (.09, .012), (0, .012)], 'iron', 20)
    else:
        lathe((x, y, R), pr, m, 40, 'y', ang); c, s = -math.sin(ang), math.cos(ang); lathe((x + .07 * s * 0, y, R), [(R * .67, .07), (R * .86, .08), (R * .86, w - .08), (R * .67, w - .07)], wound, 40, 'y', ang); lathe((x, y, R), [(0, -.012), (.10, -.012), (.10, .02), (0, .02)], 'iron', 20, 'y', ang); nx, ny = math.sin(ang), -math.cos(ang); [beam((x + nx * .02 - q[0] * R * .86 * math.cos(ang), y + ny * .02 - q[0] * R * .86 * math.sin(ang), R - q[1] * R * .86), (x + nx * .02 + q[0] * R * .86 * math.cos(ang), y + ny * .02 + q[0] * R * .86 * math.sin(ang), R + q[1] * R * .86), .03, .12, 'redp') for q in ((.42, .907),)]
spool(-4.4, 4.6, .78, .82, 'crate', .5, wound='orange'); spool(-6.1, 4.3, .62, .7, 'crate', -.35, wound='iron'); spool(-5.4, 5.0, .70, .75, 'crate', 0, True, wound='bluep'); crate(5.0, 4.5, 0, .9, .25); crate(6.1, 4.6, 0, .9, -.1); crate(5.55, 4.6, .9, .7, .5); barrel(4.1, 4.95, 0, 'redp'); 
box(.98, 1.10, 5.0, 5.12, 0, 1.75, 'whitep', .01); lathe((1.04, 4.98, 1.32), [(.20, 0), (.27, -.035), (.35, 0), (.35, .04), (.27, .075), (.20, .04), (.20, 0)], 'orange', 36, 'y')
for a in range(4): t = math.pi / 4 + a * math.pi / 2; o = lathe((1.04 + .275 * math.cos(t), 4.98, 1.32 + .275 * math.sin(t)), [(0, -.045), (.085, -.045), (.085, .085), (0, .085)], 'whitep', 10, 'y')
# the mole, and its light
box(-26, -7.5, 30, 33.5, -1.7, -.3, 'rubble'); lathe((-9.2, 31.6, -.3), [(1.0, 0), (1.0, .4), (.80, .5), (.58, 5.4), (.80, 5.5), (.80, 5.65), (0, 5.65)], 'whitep', 28); lathe((-9.2, 31.6, 2.0), [(.735, 0), (.75, .01), (.68, 1.5), (.665, 1.5)], 'redp', 28); lathe((-9.2, 31.6, 5.35), [(.42, 0), (.42, 1.0), (.52, 1.0), (.10, 1.6), (0, 1.75)], 'redp', 20)

# ── c: the farm
phi = PHI['c']; GX = (2.0, 4.6); D = 6.0
for u0, u1 in ((-16, GX[0]), (GX[1], 16)):
    box(u0, u1, D, D + .42, 0, 1.12, 'rubble'); x = u0
    while x < u1 - .06: w = rr.uniform(.09, .17); h = rr.uniform(.16, .27); a = rr.uniform(-.16, .16); o = box(-w / 2, w / 2, -.23, .23, 0, h, 'rubble', .02); o.location = (x + w / 2, D + .21, 1.10); o.rotation_euler = (0, a, 0); x += w + .012
for x in GX: box(x - .13, x + .13, D + .06, D + .34, 0, 1.45, 'stone', .03)
gx0, gx1 = GX[0] + .17, GX[1] - .17
for i, z in enumerate((.22, .42, .62, .85, 1.14)): box(gx0, gx1, D + .17, D + .21, z - .045, z + .045, 'timber', .005)
for x in (gx0, gx1): box(x - .04, x + .04, D + .15, D + .23, .15, 1.28, 'timber', .006)
beam((gx0, D + .155, .24), (gx1, D + .155, 1.1), .025, .08, 'timber')
# the cottage: lime-washed, a slate roof, a chimney
cx0, cx1, cy0, cy1, ch = -8.6, -2.9, 10.5, 14.5, 2.7; box(cx0, cx1, cy0, cy1, 0, ch, 'lime'); rg = ch + 1.9; mid = (cy0 + cy1) / 2
for x in (cx0, cx1): obj('g', [(x, cy0, ch), (x, cy1, ch), (x, mid, rg)], [(0, 1, 2)], 'lime')
for y0, s in ((cy0 - .25, 1), (cy1 + .25, -1)): n = 11; [obj('t', [(cx0 - .2, y0 + s * (mid - cy0 + .25) * a, ch - .22 + (rg - ch + .26) * a + .035), (cx1 + .2, y0 + s * (mid - cy0 + .25) * a, ch - .22 + (rg - ch + .26) * a + .035), (cx1 + .2, y0 + s * (mid - cy0 + .25) * b, ch - .22 + (rg - ch + .26) * b), (cx0 - .2, y0 + s * (mid - cy0 + .25) * b, ch - .22 + (rg - ch + .26) * b)], [(0, 1, 2, 3)], 'slate') for a, b in ((i / n, (i + 1.12) / n) for i in range(n))]
box(cx0 + .1, cx0 + .8, mid - .45, mid + .45, rg - .5, rg + .9, 'lime', .02); box(cx0 + .05, cx0 + .85, mid - .5, mid + .5, rg + .9, rg + 1.0, 'stone', .02)
for y in (-.2, .2): lathe((cx0 + .45, mid + y, rg + 1.0), [(.11, 0), (.10, .35), (.08, .35), (.08, 0)], 'orange', 14)
box(-5.5, -4.6, cy0 - .06, cy0, 0, 2.02, 'bluep', .01); box(-5.62, -4.48, cy0 - .09, cy0, 2.02, 2.16, 'stone', .01)
for x in (-7.3, -3.65): box(x - .45, x + .45, cy0 - .03, cy0, .95, 1.95, 'glass'); box(x - .55, x + .55, cy0 - .12, cy0, .86, .95, 'stone', .01); [box(x + q - .03, x + q + .03, cy0 - .06, cy0, .95, 1.95, 'whitep') for q in (-.45, 0, .45)]; [box(x - .45, x + .45, cy0 - .055, cy0, z - .03, z + .03, 'whitep') for z in (.96, 1.45, 1.95)]
def tree(x, y, h, r, seed, leaves=150):
    q = np.random.default_rng(seed); tube([(x, y, 0), (x + .05 * h * .3, y, h * .30), (x - .02 * h, y + .03, h * .55), (x, y, h * .8)], .07 * h * .42, 'bark', 10, taper=.35)
    B = [(x + q.normal() * r * .42, y + q.normal() * r * .42, h * .72 + q.normal() * r * .34, r * q.uniform(.34, .60)) for _ in range(15)]
    for k in range(5): b = B[k]; tube([(x, y, h * .42), ((x + b[0]) / 2, (y + b[1]) / 2, h * .56), b[:3]], .045 * h * .22, 'bark', 6, taper=.3)
    for i, (a, b, c, s) in enumerate(B):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=s)
        for v in bm.verts: n = mnoise.noise(v.co * (2.6 / s) + Vector((i * 3.1, seed, 0))) * .28 + mnoise.noise(v.co * (7. / s)) * .16; v.co *= 1 + n; v.co.z *= .86
        me = bpy.data.meshes.new('f'); bm.to_mesh(me); me.materials.append(MATS['leaf']); o = bpy.data.objects.new('f', me); o['phi'] = phi; o.location = (a, b, c); col.objects.link(o); [setattr(p, 'use_smooth', True) for p in me.polygons]
        V, F = [], []
        for _ in range(leaves):          # leaves, standing off it
            d = Vector(q.normal(size=3)).normalized(); p = Vector((a, b, c)) + Vector((d.x, d.y, d.z * .86)) * s * q.uniform(.86, 1.20); t = Vector(q.normal(size=3)).normalized(); w = t.cross(d).normalized() * .064; t = t * .11; k = len(V); V += [p - t, p + w, p + t, p - w]; F.append((k, k + 1, k + 2, k + 3))
        obj('lf', V, F, 'leaf')
tree(7.4, 10.4, 5.0, 1.7, 3); tree(-.4, 17.5, 6.2, 2.1, 8); tree(12.5, 15, 5.6, 2.0, 21, 60); tree(-13.5, 13.5, 5.2, 1.9, 34, 60)
def tufts(n, box_, h, z=.02):
    V, F = [], []
    for _ in range(n):
        u, v = rr.uniform(*box_[0]), rr.uniform(*box_[1])
        for _ in range(5): a = rr.uniform(0, 6.28); L = h * rr.uniform(.5, 1.2); b = rr.uniform(.1, .5) * L; w = .006 + .006 * rr.random(); x, y = u + rr.normal() * .035, v + rr.normal() * .035; k = len(V); V += [(x - w * math.sin(a), y + w * math.cos(a), z), (x + w * math.sin(a), y - w * math.cos(a), z), (x + b * .4 * math.cos(a), y + b * .4 * math.sin(a), z + L * .6), (x + b * math.cos(a), y + b * math.sin(a), z + L)]; F += [(k, k + 1, k + 2), (k + 0, k + 2, k + 3)]
    obj('tuft', V, F, 'blade')
tufts(150, ((-9, 1.9), (D - .12, D + .0)), .20, 0); tufts(70, ((4.7, 9), (D - .12, D)), .20, 0); tufts(200, ((-9, 9), (D + .5, D + 3.2)), .30); tufts(20, ((2.1, 4.5), (D + .0, D + .4)), .14)
# the pump and its trough
box(-3.9, -2.2, 4.75, 5.45, 0, .52, 'stone', .03); box(-3.78, -2.32, 4.87, 5.33, .44, .524, 'water'); lathe((-2.0, 5.15, 0), [(.16, 0), (.16, .05), (.085, .08), (.075, .85), (.095, .87), (.095, .93), (.075, .95), (.07, 1.22), (.09, 1.24), (.05, 1.36), (0, 1.40)], 'door', 24); tube([(-2.05, 5.15, .98), (-2.30, 5.15, 1.00), (-2.42, 5.15, .90)], .032, 'door'); tube([(-1.98, 5.15, 1.18), (-1.66, 5.10, 1.26), (-1.48, 5.08, .92), (-1.40, 5.07, .62)], .017, 'iron')
barrel(5.6, 5.5); sack(6.3, 5.55, 0, .3); sack(-5.1, 5.5, 0, 1.0)
for x, y, a in ((-6.4, 5.35, .1), (-7.5, 5.35, -.05)): o = box(-.5, .5, -.24, .24, 0, .42, 'sack', .03); o.location = (x, y, 0); o.rotation_euler = (0, 0, a)

# ── the sky, on a ball round it all
phi = 0.; n, k = 48, 20; V, F, U = [], [], []
for j in range(k + 1):
    e = math.radians(-14 + 104 * j / k)
    for i in range(n + 1): a = 2 * math.pi * i / n; V.append((58 * math.cos(e) * math.cos(a), 58 * math.cos(e) * math.sin(a), 58 * math.sin(e)))
uvp = lambda i, j: (i / n, ((-14 + 104 * j / k) + 90) / 180)
for j in range(k):
    for i in range(n): a = j * (n + 1) + i; F.append((a, a + n + 1, a + n + 2, a + 1)); U += [uvp(i, j), uvp(i, j + 1), uvp(i + 1, j + 1), uvp(i + 1, j)]
dome = obj('sky', V, F, 'sky', True, uv=U); dome['skip'] = 1

# ── one mesh, two sets of texture places: 'uv' in metres over the tile, 'lm' packed for the light
dg = bpy.context.evaluated_depsgraph_get(); meshes = [o for o in col.objects if o.type == 'MESH']
for o in meshes:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); o.modifiers.clear(); o.data = me; o.matrix_world.identity(); m = me.materials[0]; tile = m.get('tile', 1.); n = len(me.loops); own = me.uv_layers.get('own')
    if own: U = np.empty(n * 2, np.float32); own.data.foreach_get('uv', U); me.uv_layers.remove(own); U = U.reshape(-1, 2)
    else:
        co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); li = np.empty(n, int); me.loops.foreach_get('vertex_index', li); P = co[li]
        N = np.empty(len(me.polygons) * 3); me.polygons.foreach_get('normal', N); N = np.abs(N.reshape(-1, 3)); tot = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_total', tot); N = np.repeat(N, tot, 0); ax = N.argmax(1)
        U = np.where((ax == 2)[:, None], P[:, [0, 1]], np.where((ax == 0)[:, None], P[:, [1, 2]], P[:, [0, 2]])) / tile
        if m.name in ('timber',): d = co.max(0) - co.min(0); U = (U[:, ::-1] if d[2] < max(d[0], d[1]) * .8 else U) + rr.random(2)
    uv = me.uv_layers.new(name='uv'); uv.data.foreach_set('uv', U.astype(np.float32).ravel()); me.transform(Matrix.Rotation(o.get('phi', 0.), 4, 'Z'))
bpy.ops.object.select_all(action='DESELECT'); room = [o for o in meshes if o is not dome]
for o in room: o.select_set(True)
bpy.context.view_layer.objects.active = room[0]; bpy.ops.object.join(); room = bpy.context.object; room.name = 'yard'
# (what is far away, the fields and the sea, is given less of the picture: its own faces, shrunk before packing. Leaves and grass are given none:
# the page lights them itself)
room.data.uv_layers.new(name='lm'); room.data.uv_layers.active = room.data.uv_layers['lm']
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0., area_weight=0., correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
me = room.data; L = me.uv_layers['lm']; n = len(me.loops); U = np.empty(n * 2, np.float32); L.data.foreach_get('uv', U); U = U.reshape(-1, 2); mi = np.empty(len(me.polygons), int); me.polygons.foreach_get('material_index', mi); tot = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_total', tot); mi = np.repeat(mi, tot); nm = [m.name for m in me.materials]
k = np.array([{'grass': .10, 'water': .06, 'leaf': 0., 'blade': 0., 'slate': .4, 'lime': .5, 'bark': .5}.get(x, 1.) for x in nm])[mi]; L.data.foreach_set('uv', (U * k[:, None]).ravel())
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT'); leafy = [i for i, q in enumerate(nm) if q in ('leaf', 'blade')]; pm = np.empty(len(me.polygons), int); me.polygons.foreach_get('material_index', pm); me.polygons.foreach_set('select', ~np.isin(pm, leafy)); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=False, margin=.0009); bpy.ops.object.mode_set(mode='OBJECT')
print('YARD', len(room.data.vertices), 'v', len(room.data.polygons), 'f', flush=True)

# ── the light: a mid-morning sun from over a shoulder of whoever looks at this side, and the sky
R3 = Matrix.Rotation(PHI[SIDE], 3, 'Z'); s = bpy.data.lights.new('sun', 'SUN'); s.energy = 5.2; s.color = (1, .90, .74); s.angle = math.radians(.9); so = bpy.data.objects.new('sun', s); so.rotation_euler = (R3 @ SUN[SIDE]).to_track_quat('-Z', 'Y').to_euler(); col.objects.link(so)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.52, .70, 1., 1); w.node_tree.nodes['Background'].inputs[1].default_value = .95
nt = MATS['sky'].node_tree; e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = 1.25; ti = next(q for q in nt.nodes if q.type == 'TEX_IMAGE'); nt.links.new(ti.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0]); dome.visible_shadow = False; dome.visible_diffuse = False
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 3; sc.cycles.sample_clamp_indirect = 3; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = -.35
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); col.objects.link(cam); sc.camera = cam; cam.data.clip_end = 200
if '--look' in argv:
    sc.cycles.samples = 16; sc.render.resolution_x, sc.render.resolution_y = 900, 560; cam.data.lens = 32
    for k in 'abc':
        r = Matrix.Rotation(PHI[k], 3, 'Z'); so.rotation_euler = (r @ SUN[k]).to_track_quat('-Z', 'Y').to_euler(); cam.location = r @ Vector((.6, -6.4, 1.8)); cam.rotation_euler = (r @ Vector((-.6, 8.4, .35 if k != 'a' else .9))).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{PRE}/yard-{k}.png'; bpy.ops.render.render(write_still=True)
if BAKE:
    t0 = time.time(); im = bpy.data.images.new('lm', BAKE, BAKE, float_buffer=True, alpha=False)
    for m in MATS.values():
        if m.name == 'sky': continue
        q = m.node_tree.nodes.new('ShaderNodeTexImage'); q.image = im; m.node_tree.nodes.active = q; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = 0
    sc.cycles.samples = SPP; sc.render.bake.use_pass_direct = True; sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False; sc.render.bake.margin = 5
    bpy.ops.object.select_all(action='DESELECT'); room.select_set(True); bpy.context.view_layer.objects.active = room; bpy.ops.object.bake(type='DIFFUSE'); print('BAKED', round(time.time() - t0), 's', flush=True)
    A = np.empty(BAKE * BAKE * 4, np.float32); im.pixels.foreach_get(A); np.save(f'{PRE}/lm.npy', A.reshape(BAKE, BAKE, 4)[::-1, :, :3].astype(np.float16))
if '--env' in argv:
    sc.render.resolution_x, sc.render.resolution_y = 768, 384; sc.cycles.samples = 48; cam.data.type = 'PANO'; cam.data.panorama_type = 'EQUIRECTANGULAR'; cam.location = (0, 0, 1.5); cam.rotation_euler = (math.pi / 2, 0, PHI[SIDE])
    sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0; sc.render.image_settings.file_format = 'HDR'; sc.render.filepath = f'{PRE}/env.hdr'; bpy.ops.render.render(write_still=True)
if '--geo' in argv:
    for m in MATS.values(): m.node_tree.nodes.clear()     # the page has its own pictures: only names go in the file
    bpy.ops.object.select_all(action='DESELECT'); room.select_set(True); dome.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{PRE}/yard.glb', export_format='GLB', use_selection=True, export_yup=True, export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='NONE', export_animations=False); print('OUT', os.path.getsize(f'{PRE}/yard.glb') // 1024, 'kB')
