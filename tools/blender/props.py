# props.py — the things in the experiments, modelled in Blender: flatpak run org.blender.Blender -b -P <abs>/props.py -- <out dir> [name …]
# Each is a function below; each becomes <out>/<name>.glb, packed for the page by tools/blender/pack.mjs.
import bpy, sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
argv = sys.argv[sys.argv.index('--') + 1:]; OUT, want = argv[0], argv[1:]

def piano():
    """An upright piano, 1.48 m wide, its keys towards −y, standing on z = 0, its back at y = +.30."""
    o = []; W = .74
    for s in (-1, 1):
        x0, x1 = (s * W, s * (W - .045)) if s < 0 else (s * (W - .045), s * W)
        o.append(prism([(.30, .06), (.30, 1.18), (.02, 1.18), (.02, .80), (-.02, .765), (-.27, .735), (-.30, .70), (-.30, .60), (-.02, .585), (-.02, .06)], x0, x1, 'black', .008, 3))
        lx = s * (W - .055); o.append(lathe((lx, -.235, .05), [(.030, 0), (.026, .02), (.020, .05), (.024, .16), (.034, .32), (.030, .44), (.022, .47), (.036, .50), (.036, .55)], 'black', 28))
        o.append(box(lx - .05, lx + .05, -.29, .30, .035, .095, 'black', .012, 3))
        for y in (-.24, .24): o.append(lathe((lx - .012, y, .022), [(.0, 0), (.022, 0), (.022, .024), (0, .024)], 'brass', 20, 'x'))
    o.append(box(-W - .015, W + .015, -.005, .315, 1.18, 1.212, 'black', .009, 3)); o.append(box(-W + .045, W - .045, .27, .30, .06, 1.18, 'black'))
    o.append(box(-W + .045, W - .045, .035, .060, .815, 1.18, 'black', .006)); o.append(box(-W + .13, W - .13, .020, .040, .875, 1.125, 'black', .010, 3)); o.append(box(-W + .045, W - .045, .0, .025, .10, .60, 'black', .008)); o.append(box(-W + .045, W - .045, -.03, .03, .06, .10, 'black', .006))
    o.append(box(-W + .045, W - .045, -.275, .03, .60, .655, 'black', .008)); o.append(box(-W + .045, W - .045, -.292, -.262, .60, .678, 'black', .006))
    # the lid over the keys, open, and its felt line; the music desk
    o.append(prism([(.022, .765), (.034, .765), (.034, .885), (.022, .900), (.010, .885)], -W + .05, W - .05, 'black', .004)); o.append(box(-.36, .36, .004, .016, .905, 1.10, 'black', .004)); o.append(box(-.38, .38, -.030, .014, .895, .907, 'black', .003)); o.append(box(-W + .06, W - .06, .002, .012, .702, .708, 'red'))
    n = 52; k = (2 * W - .13) / n
    for i in range(n):
        x = -W + .065 + i * k; o.append(box(x + .0007, x + k - .0007, -.258, .005, .668, .692, 'ivory', .0018, 1))
        if i < n - 1 and (i % 7) not in (1, 4): o.append(box(x + k - .0062, x + k + .0062, -.155, .005, .692, .7035, 'ebony', .0022, 1))
    for x in (-.075, 0, .075): o.append(prism([(-.105, .030), (-.105, .040), (-.085, .046), (.0, .046), (.0, .034)], x - .017, x + .017, 'brass', .003))
    o.append(box(-.13, .13, -.012, .004, .02, .075, 'black', .004))
    # two webbing slings under it, up to a steel ring
    for x in (-.42, .42):
        a, b = -.315, .325; P = [(x, a, .60), (x, a, .055), (x, a + .02, .030), (x, b - .02, .030), (x, b, .055), (x, b, 1.20)]
        for (p, q) in zip(P, P[1:]):
            d = np.array(q) - np.array(p); L = np.linalg.norm(d); d = d / L; nn = np.cross((1, 0, 0), d); V = [np.array(e) + np.array((s * .026, 0, 0)) + nn * t for e in (p, q) for s in (-1, 1) for t in (-.0022, .0022)]; o.append(obj(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], 'web'))
        for y0, z0 in ((a, .60), (b, 1.20)):
            top = np.array((0, .005, 1.98)); p = np.array((x, y0, z0)); d = top - p; L = np.linalg.norm(d); d /= L; sd = np.cross(d, (0, 1, 0)); sd /= np.linalg.norm(sd); nn = np.cross(sd, d); V = [e + sd * s * .026 * w + nn * t for e, w in ((p, 1), (top, .55)) for s in (-1, 1) for t in (-.0022, .0022)]; o.append(obj(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], 'web'))
    o.append(tube([(.055 * math.cos(a), .005, 2.02 + .055 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 33)[:-1]], .011, 'steel', 12, True)); return o

def post():
    """The post the rope goes round: a turned oak drum lying towards the page (axis y), its middle at the origin, on an oak frame to the floor 1.15 m below."""
    o = [lathe((0, .22, 0), [(.0, 0), (.185, 0), (.190, .012), (.190, .030), (.178, .046), (.142, .060), (.139, .22), (.142, .38), (.178, .394), (.190, .410), (.190, .428), (.185, .440), (0, .440)], 'oak', 56, 'y')]
    for y in (.235, -.235):
        s = 1 if y > 0 else -1; o.append(lathe((0, y + (.03 if s > 0 else .0), 0), [(0, 0), (.055, 0), (.055, .03), (0, .03)], 'steel', 32, 'y')); y1 = y + s * .045
        for k in (-1, 1): p = [(k * .045, .055), (k * .045 + .0, -.06), (k * .34, -1.10), (k * .24, -1.10), (0, -.22)]; q = sorted(p); V = [(x, y1 + t, z) for t in (-.035, .035) for x, z in ([(-.055, .06), (.055, .06), (k * .36 + .055, -1.10), (k * .36 - .055, -1.10)])]; o.append(obj(V, [(0, 1, 2, 3)[::-1], (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'oak', bevel=.008))
        o.append(box(-.075, .075, y1 - .042, y1 + .042, -.075, .085, 'oak', .012, 3)); o.append(box(-.40, .40, y1 - .045, y1 + .045, -1.15, -1.09, 'oak', .010)); o.append(box(-.24, .24, y1 - .02, y1 + .02, -.74, -.67, 'oak', .006))
    for x in (-.34, .34): o.append(box(x - .035, x + .035, -.27, .27, -1.135, -1.085, 'oak', .008))
    return o

def lever():
    """A cast-iron floor lever's stand, its pivot .34 m up, the lever itself apart (its foot at the origin of 'arm')."""
    o = [box(-.13, .13, -.10, .10, 0, .022, 'iron', .006), prism([(-.055, .02), (-.030, .34), (.030, .34), (.055, .02)], -.035, -.018, 'iron', .004), prism([(-.055, .02), (-.030, .34), (.030, .34), (.055, .02)], .018, .035, 'iron', .004), lathe((-.045, 0, .32), [(0, 0), (.022, 0), (.022, .09), (0, .09)], 'steel', 20, 'x')]
    q = [(.30 * math.sin(a), .32 + .30 * math.cos(a)) for a in np.linspace(-.9, .9, 19)]; return o

def lever_arm():
    return [tube([(0, 0, -.03), (0, 0, .30), (0, 0, .62)], .0125, 'steel', 14), lathe((0, 0, .60), [(.0125, 0), (.019, .015), (.022, .06), (.022, .15), (.018, .175), (0, .18)], 'red', 24), lathe((-.014, 0, 0), [(0, 0), (.030, 0), (.030, .028), (0, .028)], 'iron', 24, 'x')]

for n in want or [k for k, v in list(globals().items()) if k in ('piano', 'post', 'lever', 'lever_arm')]:
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); ob = finish(n, globals()[n]()); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{n}.glb', export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_animations=False, export_texcoords=False); print('PROP', n, len(ob.data.vertices), 'v')
