# hall.py — the physics hall the experiments stand in, modelled and lit in Blender.
#   flatpak run org.blender.Blender -b -P <abs>/tools/blender/hall.py -- <assets/3d/wonders/hall dir> <preview dir> [--bake 2048 --spp 96] [--look]
# Metres, z up; the back wall is at +y, the page's camera looks from −y. The light is worked out here (Cycles: the sun
# through the windows, the sky, the lamps, and everything they bounce off) and kept as one lightmap over the whole room,
# so the page only multiplies two pictures. The colours are tiled textures (hall_tex.py), named by material.
import bpy, sys, os, math, time
import numpy as np
from mathutils import Vector
argv = sys.argv[sys.argv.index('--') + 1:]; OUT, PRE = argv[0], argv[1]
opt = lambda k, d: type(d)(argv[argv.index(k) + 1]) if k in argv else d
BAKE, SPP = opt('--bake', 0), opt('--spp', 48)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = bpy.context.collection
X0, X1, Y0, Y1, H = -8.5, 8.5, -8.0, 5.5, 7.6

lin = lambda c: tuple(((v / 255) / 12.92 if v / 255 <= .04045 else ((v / 255 + .055) / 1.055) ** 2.4) for v in c)
MATS = {}
def mat(name, rgb=(200, 200, 200), rough=.6, metal=0., img=None, tile=1., emit=0., turn=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Base Color'].default_value = (*lin(rgb), 1); m['tile'] = tile; m['turn'] = turn
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{OUT}/{img}.jpg'); u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = 'uv'; nt.links.new(u.outputs[0], t.inputs[0])
        x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[6].default_value = (*lin(rgb), 1); nt.links.new(t.outputs[0], x.inputs[7]); nt.links.new(x.outputs[2], b.inputs['Base Color'])
    if emit: b.inputs['Emission Color'].default_value = (*lin(rgb), 1); b.inputs['Emission Strength'].default_value = emit
    MATS[name] = m; return m
W = (255, 255, 255)
mat('floor', W, .32, img='oak_floor', tile=1.44, turn=45); mat('panel', W, .45, img='oak', tile=1.0); mat('wall', (62, 104, 100), .85, img='plaster', tile=2.0); mat('ceil', W, .8, img='boards', tile=1.2)
mat('stone', (214, 204, 186), .8, img='plaster', tile=1.3); mat('iron', (38, 44, 50), .5, .6); mat('brass', (206, 160, 78), .28, 1.); mat('white', (238, 234, 224), .6); mat('board', W, .85, img='blackboard'); mat('outside', W, 1, img='outside')
mat('glow', (255, 214, 150), .5, emit=9); mat('red', (150, 42, 34), .75); mat('green', (52, 84, 58), .75); mat('blue', (40, 66, 104), .75); mat('cream', (226, 208, 170), .8); mat('leaf', (64, 112, 52), .7); mat('clay', (176, 98, 66), .85); mat('sea', (70, 128, 156), .4)

def obj(name, V, F, m, smooth=False, bevel=0.):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.materials.append(MATS[m]); o = bpy.data.objects.new(name, me); col.objects.link(o)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
    for p in me.polygons: p.use_smooth = smooth
    return o
def box(x0, x1, y0, y1, z0, z1, m, bevel=0.):
    V = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    return obj(m, V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bevel=bevel)
def lathe(c, prof, m, n=24, axis='z'):
    V, F = [], []
    for r, z in prof:
        for i in range(n):
            a = 2 * math.pi * i / n; p = (r * math.cos(a), r * math.sin(a), z); p = p if axis == 'z' else (p[0], -p[2], p[1]) if axis == 'y' else (p[2], p[0], p[1]); V.append((c[0] + p[0], c[1] + p[1], c[2] + p[2]))
    k = len(prof)
    for j in range(k - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; F.append((a, b, b + n, a + n))
    F += [tuple(reversed(range(n))), tuple((k - 1) * n + i for i in range(n))]
    return obj(m, V, F, m, True)
def tube(P, r, m, n=10, closed=False):
    P = [Vector(p) for p in P]; V, F = [], []; k = len(P); up = Vector((0, 0, 1))
    for i, p in enumerate(P):
        d = (P[(i + 1) % k] - P[i - 1]) if closed else (P[min(i + 1, k - 1)] - P[max(i - 1, 0)]); d.normalize(); u = d.cross(up if abs(d.z) < .95 else Vector((1, 0, 0))).normalized(); w = d.cross(u)
        for j in range(n): a = 2 * math.pi * j / n; V.append(p + u * r * math.cos(a) + w * r * math.sin(a))
    for i in range(k if closed else k - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; c, d = ((i + 1) % k) * n + j, ((i + 1) % k) * n + (j + 1) % n; F.append((a, b, d, c))
    return obj(m, V, F, m, True)

# ── the shell: floor, walls, the back one pierced by three arched windows
box(X0, X1, Y0, Y1, -.1, 0, 'floor')
WIN = [(-4.9, 2.1), (0., 2.5), (4.9, 2.1)]; SILL, SPR = 1.75, 4.75; TH = .55      # centre, width; sill and springing heights
def arch(cx, w, n=20): return [(cx - w / 2, SILL), (cx + w / 2, SILL)] + [(cx + w / 2 * math.cos(a), SPR + w / 2 * math.sin(a)) for a in np.linspace(0, math.pi, n)]
import bmesh
def wall_with_holes(y, m, thick):
    # a face with the arches cut out of it, triangulated, then its reveals
    bm = bmesh.new(); edges = []
    def loop(pts):
        vs = [bm.verts.new((x, y, z)) for x, z in pts]; return [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    edges += loop([(X0, 0), (X1, 0), (X1, H), (X0, H)])
    for cx, w in WIN: edges += loop(arch(cx, w))
    bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges, normal=(0, -1, 0))
    me = bpy.data.meshes.new('w'); bm.to_mesh(me); me.materials.append(MATS[m]); o = bpy.data.objects.new('w', me); col.objects.link(o)
    for cx, w in WIN:
        P = arch(cx, w); k = len(P); V = [(x, y, z) for x, z in P] + [(x, y + thick, z) for x, z in P]; obj('reveal', V, [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)], 'stone')
wall_with_holes(Y1, 'wall', TH)
for x, s in ((X0, 1), (X1, -1)): box(min(x, x - s * .3), max(x, x - s * .3), Y0, Y1, 0, H, 'wall')
box(X0, X1, Y0 - .3, Y0, 0, H, 'wall')
# the outside, bright
o = obj('outside', [(X0 - 7, Y1 + 6, .9), (X1 + 7, Y1 + 6, .9), (X1 + 7, Y1 + 6, 11), (X0 - 7, Y1 + 6, 11)], [(0, 1, 2, 3)], 'outside'); o['skip'] = 1

def frame(cx, w):
    y = Y1 + .30; P = arch(cx, w, 28)
    tube([(x, y, z) for x, z in P], .055, 'white', 8, True)
    for i in (-1, 1): box(cx + i * w / 6 - .022, cx + i * w / 6 + .022, y - .03, y + .03, SILL, SPR + math.sqrt((w / 2) ** 2 - (w / 6) ** 2), 'white')
    for z in np.linspace(SILL, SPR, 5)[1:]: box(cx - w / 2, cx + w / 2, y - (.045 if z == SPR else .025), y + .03, z - .025, z + .025, 'white')
    for a in (45, 90, 135): r = w / 2; box  # (the fan above the springing)
    for a in (60, 120): tube([(cx, y, SPR), (cx + w / 2 * math.cos(math.radians(a)), y, SPR + w / 2 * math.sin(math.radians(a)))], .02, 'white', 6)
    # the stone surround and its sill
    n = 26; r0, r1 = w / 2, w / 2 + .20; V = []; F = []
    pr = [(-r0, SILL), (-r0, SPR)] + [(r0 * -math.cos(a), SPR + r0 * math.sin(a)) for a in np.linspace(0, math.pi, n)][1:] + [(r0, SILL)]
    po = [(-r1, SILL), (-r1, SPR)] + [(r1 * -math.cos(a), SPR + r1 * math.sin(a)) for a in np.linspace(0, math.pi, n)][1:] + [(r1, SILL)]
    k = len(pr)
    for yy in (Y1 - .07, Y1): V += [(cx + x, yy, z) for x, z in pr] + [(cx + x, yy, z) for x, z in po]
    for i in range(k - 1): F += [(i, i + 1, k + i + 1, k + i), (k + i, k + i + 1, 3 * k + i + 1, 3 * k + i), (i + 1, i, 2 * k + i, 2 * k + i + 1)]
    obj('stone', V, F, 'stone'); box(cx - r1 - .08, cx + r1 + .08, Y1 - .20, Y1 + .3, SILL - .12, SILL, 'stone', .015); box(cx - .13, cx + .13, Y1 - .11, Y1, SPR + r0 - .02, SPR + r1 + .10, 'stone', .015)
for w in WIN: frame(*w)

# ── the panelling: stiles, rails, raised fields, a cap and a skirting
def panels(a, b, at, side, h=1.45):
    # along x on the back wall (side 'b'), along y on the others ('l', 'r', 'f')
    def bx(u0, u1, d0, d1, z0, z1, m, bev=0.):
        if side == 'b': return box(u0, u1, at - d1, at - d0, z0, z1, m, bev)
        if side == 'f': return box(u0, u1, at + d0, at + d1, z0, z1, m, bev)
        return box(at + d0, at + d1, u0, u1, z0, z1, m, bev) if side == 'l' else box(at - d1, at - d0, u0, u1, z0, z1, m, bev)
    bx(a, b, 0, .03, 0, h, 'panel'); bx(a, b, .0, .075, 0, .17, 'panel', .012); bx(a, b, .0, .09, h - .02, h + .045, 'panel', .012); bx(a, b, 0, .06, h - .10, h - .02, 'panel', .006); bx(a, b, .02, .055, h - .32, h - .27, 'panel', .006); bx(a, b, .02, .055, .17, .25, 'panel', .006)
    n = max(1, round((b - a) / .62)); s = (b - a) / n
    for i in range(n + 1): u = a + i * s; bx(max(a, u - .045), min(b, u + .045), .02, .055, .17, h - .08, 'panel', .006)
    for i in range(n): u = a + i * s; bx(u + .085, u + s - .085, .015, .048, .30, h - .37, 'panel', .016)
panels(X0, X1, Y1, 'b'); panels(Y0, Y1, X0, 'l'); panels(Y0, Y1, X1, 'r'); panels(X0, X1, Y0, 'f')
# cornice
for y0, y1 in ((Y1 - .16, Y1), (Y0, Y0 + .16)): box(X0, X1, y0, y1, H - .32, H - .18, 'stone', .03); box(X0, X1, y0 if y0 < 0 else y0 - .08, y1 + (.08 if y0 < 0 else 0), H - .18, H, 'stone', .03)
for x0, x1 in ((X0, X0 + .16), (X1 - .16, X1)): box(x0, x1, Y0, Y1, H - .32, H, 'stone', .03)
# flat piers between the windows, iron columns on them
for x in (-2.55, 2.55, -7.4, 7.4):
    box(x - .24, x + .24, Y1 - .10, Y1, 1.5, H - .32, 'wall', .01)
    lathe((x, Y1 - .34, 0), [(.17, 0), (.17, .10), (.13, .14), (.13, .34), (.095, .42), (.088, 5.6), (.10, 5.62), (.10, 5.68), (.09, 5.72), (.17, 5.95), (.17, 6.02), (.0, 6.02)], 'iron', 20)

# ── the roof: boards, a long skylight, iron trusses
SX = 1.25
box(X0, -SX, Y0, Y1, H, H + .1, 'ceil'); box(SX, X1, Y0, Y1, H, H + .1, 'ceil')
for x in (-SX, SX): box(x - .06, x + .06, Y0, Y1, H - .10, H + .5, 'white', .01)
for y in np.arange(Y0, Y1 + .1, 1.35): box(-SX, SX, y - .025, y + .025, H + .28, H + .34, 'white')
BEAM = [-5.4, -2.7, 0., 2.9]
for y in BEAM:
    box(X0, X1, y - .07, y + .07, 6.92, 6.95, 'iron'); box(X0, X1, y - .012, y + .012, 6.70, 6.95, 'iron'); box(X0, X1, y - .07, y + .07, 6.67, 6.70, 'iron')
    box(X0, X1, y - .05, y + .05, 7.50, 7.56, 'iron')
    n = 14
    for i in range(n): x = X0 + (X1 - X0) * i / n; d = (X1 - X0) / n; tube([(x, y, 6.95), (x + d / 2, y, 7.5)], .022, 'iron', 6); tube([(x + d / 2, y, 7.5), (x + d, y, 6.95)], .022, 'iron', 6)
    for x in np.linspace(X0 + .5, X1 - .5, 12): lathe((x, y - .075, 6.93), [(.016, 0), (.012, .012), (0, .014)], 'iron', 6)

# ── what is in the room
def lamp(x, y, z=4.6):
    tube([(x, y, 6.7), (x, y, z + .42)], .010, 'iron', 6); lathe((x, y, z), [(.30, 0), (.305, .015), (.28, .06), (.17, .20), (.07, .27), (.055, .40), (.03, .43), (0, .43)], 'brass', 28); lathe((x, y, z - .035), [(0, 0), (.05, .01), (.075, .05), (.06, .10), (0, .11)], 'glow', 16)
    L = bpy.data.lights.new('l', 'POINT'); L.energy = 55; L.color = (1, .76, .48); L.shadow_soft_size = .08; o = bpy.data.objects.new('l', L); o.location = (x, y, z - .10); col.objects.link(o)
for x in (-4.9, 4.9):
    for y in (.6, -2.2): lamp(x, y)
# the blackboard, on the left wall between two posts, and on the back between... it stands where the camera sees it
def blackboard(x, y, w=3.0, h=1.25, z=1.62, ang=0.):
    c, s = math.cos(ang), math.sin(ang); T = lambda u, d, zz: (x + u * c - d * s, y + u * s + d * c, zz); B = lambda u0, u1, d0, d1, z0, z1, m, bev=0.: (lambda o: (setattr(o, 'location', (x, y, 0)), setattr(o, 'rotation_euler', (0, 0, ang)), o)[2])(box(u0, u1, d0, d1, z0, z1, m, bev))
    o = obj('board', [T(-w / 2, -.031, z - h / 2), T(w / 2, -.031, z - h / 2), T(w / 2, -.031, z + h / 2), T(-w / 2, -.031, z + h / 2)], [(0, 1, 2, 3)], 'board'); o['fit'] = 1
    B(-w / 2, w / 2, -.03, .02, z - h / 2, z + h / 2, 'panel')
    for a, b2, c2, d2 in ((-w / 2 - .07, w / 2 + .07, z + h / 2, z + h / 2 + .07), (-w / 2 - .07, w / 2 + .07, z - h / 2 - .07, z - h / 2), (-w / 2 - .07, -w / 2, z - h / 2, z + h / 2), (w / 2, w / 2 + .07, z - h / 2, z + h / 2)): B(a, b2, -.045, .035, c2, d2, 'panel', .008)
    B(-w / 2, w / 2, -.12, -.03, z - h / 2 - .09, z - h / 2 - .065, 'panel', .005)
    for u in (-w / 2 + .15, w / 2 - .15): B(u - .035, u + .035, .02, .08, .06, z + h / 2 + .02, 'panel', .006); B(u - .04, u + .04, -.38, .46, 0, .07, 'panel', .01)
    for u, m in ((-.3, 'white'), (-.16, 'white'), (.05, 'cream')): B(u, u + .08, -.09, -.078, z - h / 2 - .065, z - h / 2 - .053, m)
blackboard(2.55, 4.35, ang=math.radians(-7))
# glass-fronted cases with instruments and books, against the back wall under the side windows and on the right wall
rr = np.random.default_rng(5)
def books(x0, x1, y, z, d=.17):
    x = x0
    while x < x1 - .05:
        t = rr.uniform(.018, .05); h = rr.uniform(.19, .27); box(x, x + t, y - d, y, z, z + h, ['red', 'green', 'blue', 'cream', 'panel', 'red', 'green'][rr.integers(7)], .003); x += t + .002
def case(x, y, w=1.7, h=1.52, d=.42):
    box(x - w / 2, x + w / 2, y - d, y, 0, .5, 'panel', .012); box(x - w / 2 - .03, x + w / 2 + .03, y - d - .03, y, .5, .54, 'panel', .01); box(x - w / 2, x + w / 2, y - .02, y, .5, h, 'panel')
    for u in (x - w / 2, x + w / 2 - .05): box(u, u + .05, y - d, y, .54, h, 'panel', .006)
    box(x - w / 2 - .06, x + w / 2 + .06, y - d - .06, y, h, h + .09, 'panel', .02)
    for i in (0, 1): u = x - w / 2 + .06 + i * (w - .12) / 2; box(u + .03, u + (w - .12) / 2 - .03, y - d - .012, y - d, .08, .44, 'panel', .01); lathe((u + (.72 if i == 0 else .06), y - d - .03, .27), [(0, 0), (.014, .004), (.014, .016), (0, .02)], 'brass', 10, 'y')
    for k, z in enumerate((.98,)):
        box(x - w / 2 + .05, x + w / 2 - .05, y - d + .03, y - .02, z - .022, z, 'panel')
    books(x - w / 2 + .08, x + .1, y - .06, .54); books(x - .05, x + w / 2 - .08, y - .06, .98)
    # a balance, a globe, a bell jar, coils
    lathe((x + .45, y - .22, .54), [(.09, 0), (.09, .015), (.02, .03), (.012, .28), (0, .285)], 'brass', 20); tube([(x + .28, y - .22, .80), (x + .62, y - .22, .80)], .006, 'brass', 6)
    for u in (x + .28, x + .62): lathe((u, y - .22, .64), [(.05, .01), (.055, .018), (.0, 0)], 'brass', 16); tube([(u, y - .22, .65), (u, y - .22, .80)], .002, 'brass', 4)
    lathe((x - .45, y - .22, .98), [(.07, 0), (.06, .02), (.012, .03), (.012, .07), (0, .07)], 'brass', 20); lathe((x - .45, y - .22, 1.05), [(.10 * math.sin(a), .10 - .10 * math.cos(a)) for a in np.linspace(.02, math.pi - .02, 14)], 'sea', 24)
    lathe((x - .2, y - .22, .98), [(.10, 0), (.10, .03), (.045, .035), (.045, .22), (.10, .225), (.10, .25), (0, .25)], 'red', 24); lathe((x + .55, y - .22, h + .09), [(.05, 0), (.05, .12), (.02, .16), (.02, .2), (0, .2)], 'sea', 18); lathe((x - .3, y - .22, h + .09), [(.06, 0), (.08, .1), (.03, .2), (.035, .24), (0, .24)], 'brass', 18)
case(-4.95, Y1 - .06); case(-6.55, Y1 - .06, 1.2); case(5.6, Y1 - .06)
def plant(x, y, s=1.):
    lathe((x, y, 0), [(.17 * s, 0), (.22 * s, .34 * s), (.24 * s, .36 * s), (.24 * s, .40 * s), (.20 * s, .40 * s), (.19 * s, .34 * s), (0, .34 * s)], 'clay', 24); V, F = [], []
    for i in range(26):
        a = i * 2.4; L = s * rr.uniform(.7, 1.15); tilt = rr.uniform(.25, 1.0); w = s * .055; base = len(V)
        for j in range(7):
            u = j / 6; r = L * (math.sin(tilt) * u + .25 * u * u); z = .36 * s + L * (math.cos(tilt) * u * 1.15 - .42 * u ** 3 * tilt); ww = w * math.sin(math.pi * min(1, u * .92 + .08)) ** .8
            for q in (-1, 0, 1): V.append((x + r * math.cos(a) - q * ww * math.sin(a), y + r * math.sin(a) + q * ww * math.cos(a), z - abs(q) * ww * .35))
        for j in range(6):
            for q in (0, 1): k = base + j * 3 + q; F.append((k, k + 1, k + 4, k + 3))
    obj('leaf', V, F, 'leaf', True)
plant(-2.9, 4.55, 1.15); plant(7.7, 3.9, 1.3); plant(-7.8, 3.6, 1.1)
# stools and a demonstration bench by the right wall
def stool(x, y):
    lathe((x, y, .62), [(0, 0), (.165, 0), (.17, .012), (.17, .035), (.16, .045), (0, .045)], 'panel', 28)
    for i in range(4): a = math.pi / 4 + i * math.pi / 2; tube([(x + .11 * math.cos(a), y + .11 * math.sin(a), .62), (x + .19 * math.cos(a), y + .19 * math.sin(a), 0)], .016, 'panel', 8)
    tube([(x + .16 * math.cos(a), y + .16 * math.sin(a), .22) for a in np.linspace(0, 2 * math.pi, 25)[:-1]], .009, 'brass', 6, True)
for p in ((6.3, 1.6), (6.9, .7), (-6.6, 1.9)): stool(*p)
box(7.0, 7.9, -1.4, 2.2, .86, .92, 'panel', .012); box(7.08, 7.85, -1.3, 2.1, 0, .86, 'panel', .01)
lathe((7.45, 1.5, .92), [(.11, 0), (.11, .02), (.02, .03), (.02, .16), (0, .16)], 'brass', 24); lathe((7.45, 1.5, 1.08), [(.17 * math.sin(a), .17 - .17 * math.cos(a)) for a in np.linspace(.02, math.pi - .02, 18)], 'sea', 28)
# an inlaid brass ring in the floor, where the experiment stands
def inlay(r0, r1, m, z): n = 96; V = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for r in (r0, r1) for i in range(n)]; obj(m, V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)][::1], m)

# ── one mesh, two sets of texture places: 'uv' in metres over the tile, 'lm' packed for the light
dg = bpy.context.evaluated_depsgraph_get(); meshes = [o for o in col.objects if o.type == 'MESH']
for o in meshes:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); o.modifiers.clear(); o.data = me; o.matrix_world.identity()
    uv = me.uv_layers.new(name='uv'); m = me.materials[0]; tile = m.get('tile', 1.); t = math.radians(m.get('turn', 0.)); n = len(me.loops)
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); li = np.empty(n, int); me.loops.foreach_get('vertex_index', li); P = co[li]
    N = np.empty(len(me.polygons) * 3); me.polygons.foreach_get('normal', N); N = np.abs(N.reshape(-1, 3)); tot = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_total', tot); N = np.repeat(N, tot, 0); ax = N.argmax(1)
    if o.get('fit') or m.name == 'outside':
        U = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float)
    else:
        U = np.where((ax == 2)[:, None], P[:, [0, 1]], np.where((ax == 0)[:, None], P[:, [1, 2]], P[:, [0, 2]])) / tile
        if m.name == 'panel':   # the grain runs the long way of the board
            d = me.vertices and (co.max(0) - co.min(0)); wide = d[2] < max(d[0], d[1]) * .8
            U = (U[:, ::-1] if wide else U) + rr.random(2)
        if t: U = U @ np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]])
    uv.data.foreach_set('uv', U.astype(np.float32).ravel())
bpy.ops.object.select_all(action='DESELECT')
out = next(o for o in meshes if o.get('skip')); room = [o for o in meshes if o is not out]
for o in room: o.select_set(True)
bpy.context.view_layer.objects.active = room[0]; bpy.ops.object.join(); room = bpy.context.object; room.name = 'hall'
lm = room.data.uv_layers.new(name='lm'); room.data.uv_layers.active = lm
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0012, area_weight=0., correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
print('HALL', len(room.data.vertices), 'v', len(room.data.polygons), 'f', flush=True)

# ── the light: a low morning sun in through the windows, the sky, the skylight, the lamps
s = bpy.data.lights.new('sun', 'SUN'); s.energy = 9.; s.color = (1, .86, .66); s.angle = math.radians(1.2); so = bpy.data.objects.new('sun', s); so.rotation_euler = Vector((-.36, -1, -.66)).to_track_quat('-Z', 'Y').to_euler(); col.objects.link(so)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.60, .76, 1., 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.6
out.visible_shadow = False; MATS['outside'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
def area(loc, aim, sx, sy, e, c):
    L = bpy.data.lights.new('a', 'AREA'); L.shape = 'RECTANGLE'; L.size = sx; L.size_y = sy; L.energy = e; L.color = c; o = bpy.data.objects.new('a', L); o.location = loc; o.rotation_euler = Vector(aim).to_track_quat('-Z', 'Y').to_euler(); col.objects.link(o); o.visible_camera = False
for cx, wd in WIN: area((cx, Y1 + .62, 3.8), (0, -1, -.12), wd, 4.0, 330, (.80, .90, 1.))
area((0, -1.2, H + .45), (0, 0, -1), 2.4, 13, 620, (.93, .96, 1.)); area((0, Y0 + .4, 4.2), (0, 1, -.25), 9, 3.5, 150, (1., .93, .84))
nt = MATS['outside'].node_tree; e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = 2.6; ti = next(n for n in nt.nodes if n.type == 'TEX_IMAGE'); nt.links.new(ti.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0])
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.max_bounces = 7; sc.cycles.diffuse_bounces = 5; sc.cycles.sample_clamp_indirect = 3; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(opt('--ev', 0.0))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); col.objects.link(cam); sc.camera = cam
if '--look' in argv:
    sc.cycles.samples = 24; sc.render.resolution_x, sc.render.resolution_y = 960, 600
    cam.data.lens = 26; cam.location = (.6, -6.6, 1.75); cam.rotation_euler = (Vector((-.2, 2, 2.35)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{PRE}/hall.png'; bpy.ops.render.render(write_still=True)
if BAKE:
    t0 = time.time(); im = bpy.data.images.new('lm', BAKE, BAKE, float_buffer=True, alpha=False)
    for m in MATS.values():
        if m.name == 'outside': continue
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = 0
    sc.cycles.samples = SPP; sc.render.bake.use_pass_direct = True; sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False; sc.render.bake.margin = 6
    bpy.ops.object.select_all(action='DESELECT'); room.select_set(True); bpy.context.view_layer.objects.active = room; bpy.ops.object.bake(type='DIFFUSE'); print('BAKED', round(time.time() - t0), 's', flush=True)
    A = np.empty(BAKE * BAKE * 4, np.float32); im.pixels.foreach_get(A); np.save(f'{PRE}/lm.npy', A.reshape(BAKE, BAKE, 4)[::-1, :, :3].astype(np.float16))
# the look of the room all round from where the experiment stands, for what shines
if '--env' in argv:
    sc.render.resolution_x, sc.render.resolution_y = 768, 384; sc.cycles.samples = 64; cam.data.type = 'PANO'; cam.data.panorama_type = 'EQUIRECTANGULAR'; cam.location = (0, 0, 1.5); cam.rotation_euler = (math.pi / 2, 0, 0)
    sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0; sc.render.image_settings.file_format = 'HDR'; sc.render.filepath = f'{PRE}/env.hdr'; bpy.ops.render.render(write_still=True)
for m in MATS.values():     # the page has its own pictures: only names go in the file
    m.node_tree.nodes.clear()
bpy.ops.object.select_all(action='DESELECT'); room.select_set(True); out.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{PRE}/hall.glb', export_format='GLB', use_selection=True, export_yup=True, export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='NONE', export_animations=False)
print('OUT', os.path.getsize(f'{PRE}/hall.glb') // 1024, 'kB')
