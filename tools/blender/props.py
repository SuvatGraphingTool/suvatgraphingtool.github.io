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
    """What the rope goes round: a fixed iron bollard, its axis y, sticking out of a concrete pier. Its middle is the origin, the floor 1.45 m below. It cannot turn."""
    o = [lathe((0, .22, 0), [(0, 0), (.150, 0), (.172, .010), (.178, .026), (.172, .042), (.150, .054), (.1415, .070), (.139, .22), (.1415, .38), (.150, .40), (.150, .440), (0, .440)], 'iron', 64, 'y')]
    o.append(lathe((0, .262, 0), [(0, 0), (.245, 0), (.250, .006), (.250, .030), (.245, .036), (0, .036)], 'iron', 64, 'y'))
    for i in range(8): a = (i + .5) * math.pi / 4; o.append(lathe((.205 * math.cos(a), .226, .205 * math.sin(a)), [(0, 0), (.017, 0), (.019, .004), (.019, .020), (0, .020)], 'steel', 6, 'y'))
    o.append(box(-.31, .31, .262, .62, -1.39, .33, 'concrete', .022, 3)); o.append(box(-.42, .42, .20, .70, -1.45, -1.35, 'concrete', .014, 3))
    for i in range(6): x = -.31 + i * .1033; o.append(obj([(x + dx, .2595, z) for dx, z in ((0, .255), (.0517, .255), (.0817, .315), (.030, .315))], [(0, 1, 2, 3)], 'ebony' if i % 2 else 'hazard'))
    return o

def lever():
    """A cast-iron floor lever's stand, its pivot .34 m up, the lever itself apart (its foot at the origin of 'arm')."""
    o = [box(-.13, .13, -.10, .10, 0, .022, 'iron', .006), prism([(-.055, .02), (-.030, .34), (.030, .34), (.055, .02)], -.035, -.018, 'iron', .004), prism([(-.055, .02), (-.030, .34), (.030, .34), (.055, .02)], .018, .035, 'iron', .004), lathe((-.045, 0, .32), [(0, 0), (.022, 0), (.022, .09), (0, .09)], 'steel', 20, 'x')]
    q = [(.30 * math.sin(a), .32 + .30 * math.cos(a)) for a in np.linspace(-.9, .9, 19)]; return o

def lever_arm():
    return [tube([(0, 0, -.03), (0, 0, .30), (0, 0, .62)], .0125, 'steel', 14), lathe((0, 0, .60), [(.0125, 0), (.019, .015), (.022, .06), (.022, .15), (.018, .175), (0, .18)], 'red', 24), lathe((-.014, 0, 0), [(0, 0), (.030, 0), (.030, .028), (0, .028)], 'iron', 24, 'x')]

def trolley():
    """A long flat trolley, 4.2 m by .84, its deck .235 m up; its wheels are apart."""
    o = []; L = 2.1
    for i in range(6): y = -.42 + i * .14; o.append(box(-L, L, y + .003, y + .137, .200, .235, 'oak', .006, 3))
    for s in (-1, 1): o.append(box(-L - .012, L + .012, s * .40 - .02, s * .40 + .02, .140, .200, 'iron', .006)); o.append(box(s * (L - .02), s * (L + .012), -.42, .42, .140, .2365, 'iron', .006) if s > 0 else box(s * (L + .012), s * (L - .02), -.42, .42, .140, .2365, 'iron', .006))
    for x in (-1.6, -.55, .55, 1.6): o.append(box(x - .03, x + .03, -.40, .40, .150, .200, 'iron', .004))
    for x in (-1.6, 1.6):
        o.append(lathe((x, .45, .095), [(0, 0), (.014, 0), (.014, .90), (0, .90)], 'steel', 16, 'y'))
        for y in (-.36, .36): o.append(prism([(y - .03, .15), (y - .012, .075), (y + .012, .075), (y + .03, .15)], x - .035, x + .035, 'iron', .004))
    for x in np.linspace(-L + .12, L - .12, 9):
        for y in (-.35, .35): o.append(lathe((x, y, .2345), [(0, 0), (.009, 0), (.007, .003), (0, .004)], 'steel', 12))
    for s in (-1, 1): o.append(box(s * 1.75 - .02, s * 1.75 + .02, -.40, .40, .2352, .2362, 'red'))
    return o
def wheel():
    """A trolley wheel, its axle along y, its middle at the origin."""
    o = [lathe((0, .027, 0), [(.066, 0), (.088, .003), (.095, .012), (.095, .042), (.088, .051), (.066, .054), (.066, 0)], 'rubber', 48, 'y'), lathe((0, .024, 0), [(.052, .0), (.068, .0), (.068, .048), (.052, .048), (.052, 0)], 'red', 48, 'y'), lathe((0, .034, 0), [(0, 0), (.020, 0), (.022, .005), (.022, .063), (.020, .068), (0, .068)], 'steel', 24, 'y')]
    for i in range(5): a = 2 * math.pi * i / 5; o.append(tube([(.018 * math.cos(a), 0, .018 * math.sin(a)), (.056 * math.cos(a), 0, .056 * math.sin(a))], .0085, 'red', 10))
    return o
def bell():
    """A brass bell on a stand with an arm: the bell hangs at the origin's 1.62 m, the foot in front of it at y = −.86, clear of the trolley."""
    o = [lathe((0, -.86, 0), [(0, 0), (.17, 0), (.17, .012), (.15, .024), (.04, .034), (.022, .05), (.018, 1.88), (0, 1.88)], 'iron', 32), tube([(0, -.86, 1.80), (0, -.82, 1.88), (0, -.72, 1.90), (0, -.02, 1.90), (0, .03, 1.885)], .013, 'iron', 12), lathe((0, 0, 1.80), [(.010, 0), (.010, .09), (0, .09)], 'iron', 12)]
    p = [(.112, 0), (.116, .006), (.104, .022), (.086, .05), (.074, .09), (.068, .125), (.054, .150), (.030, .164), (.018, .168), (.018, .185), (0, .188)]; q = [(r - .007, z) for r, z in reversed(p[:-3])]
    o.append(lathe((0, 0, 1.62), p, 'brass', 48)); o.append(lathe((0, 0, 1.618), [(.0, .15), (.103, .001), (.109, .0)], 'brass', 48)); o.append(lathe((0, 0, 1.60), [(0, 0), (.016, .006), (.018, .018), (.012, .032), (.005, .04), (.005, .15), (0, .15)], 'iron', 16)); o.append(tube([(0, 0, 1.60), (0, 0, 1.44)], .005, 'red', 8)); o.append(lathe((0, 0, 1.40), [(0, 0), (.014, .005), (.017, .018), (.012, .034), (0, .04)], 'red', 16)); return o

def drum():
    """A wooden cable drum's two ends, its axle along x, its middle at the origin: boards cut round, a steel tyre, a red batten."""
    o = []
    for s in (-1, 1):
        # (the near end is a rim and spokes, so that the rope on the middle, and where it leaves it, can be seen)
        if s < 0:
            o.append(lathe((-.205, 0, 0), [(.405, 0), (.484, 0), (.484, .034), (.405, .034), (.405, 0)], 'oak', 96, 'x'))
            for a in (60, 120): c, d = math.cos(math.radians(a)), math.sin(math.radians(a)); o.append(prism([(-c * .44 - d * .034, -d * .44 + c * .034), (c * .44 - d * .034, d * .44 + c * .034), (c * .44 + d * .034, d * .44 - c * .034), (-c * .44 + d * .034, -d * .44 - c * .034)], -.203, -.175, 'oak', .005))
        for i in range(8 if s > 0 else 0):
            y0, y1 = -.484 + i * .121 + .001, -.484 + (i + 1) * .121 - .001; ys = np.linspace(y0, y1, 9); h = lambda y: math.sqrt(max(.485 ** 2 - y * y, .0006)); o.append(prism([(y, h(y)) for y in ys] + [(y, -h(y)) for y in ys[::-1]], *sorted((s * .172, s * .206)), 'oak', .003))
        o.append(lathe((min(s * .168, s * .210), 0, 0), [(.482, 0), (.500, 0), (.500, .042), (.482, .042), (.482, 0)], 'iron', 96, 'x'))
        o.append(box(*sorted((s * .206, s * .230)), -.052, .052, -.445, .445, 'red', .006))
        o.append(lathe((min(s * .230, s * .240), 0, 0), [(.045, 0), (.092, 0), (.092, .010), (.045, .010), (.045, 0)], 'iron', 40, 'x')); o.append(lathe((min(s * .15, s * .238), 0, 0), [(0, 0), (.044, 0), (.044, .088), (0, .088)], 'ebony', 32, 'x'))
        for a in range(6 if s > 0 else 0): t = math.pi / 6 + a * math.pi / 3; o.append(lathe((min(s * .206, s * .218), .27 * math.cos(t), .27 * math.sin(t)), [(0, 0), (.020, 0), (.020, .012), (0, .012)], 'steel', 6, 'x'))
        for z in (-.39, -.27, .27, .39):
            for y in (-.026, .026): o.append(lathe((min(s * .229, s * .235), y, z), [(0, 0), (.009, 0), (.009, .006), (0, .006)], 'steel', 14, 'x'))
    return o

def bucket():
    """A galvanised bucket hanging from its handle: the hand is at the origin, the rim .20 m below it, the bottom at −.47 m."""
    o = [lathe((0, 0, 0), [(0, -.455), (.100, -.455), (.103, -.472), (.108, -.472), (.111, -.452), (.123, -.375), (.127, -.374), (.129, -.368), (.127, -.362), (.125, -.360), (.146, -.215), (.152, -.212), (.155, -.205), (.152, -.198), (.146, -.200), (.142, -.206), (.106, -.445), (0, -.445)], 'steel', 64)]
    P = [(0, .147 * math.cos(a), -.205 + .197 * math.sin(a) ** .8) for a in np.linspace(.02, math.pi - .02, 30)]; o.append(tube(P, .0042, 'iron', 10)); o.append(tube([(0, y, -.0085 - 2.2 * y * y) for y in np.linspace(-.052, .052, 9)], .0135, 'red', 16))
    for s in (-1, 1): o.append(box(-.018, .018, *sorted((s * .140, s * .156)), -.245, -.190, 'steel', .004)); o.append(lathe((0, s * .150 if s < 0 else .150, -.212), [(0, -.012), (.010, -.012), (.010, .012), (0, .012)], 'iron', 16, 'y'))
    return o

def ball():
    """A basketball, .24 m across, its middle at the origin, with its black seams."""
    R = .12; o = [lathe((0, 0, 0), [(R * math.sin(a), -R * math.cos(a)) for a in np.linspace(0, math.pi, 33)], 'web', 64)]
    ring = lambda f: tube([f(a) for a in np.linspace(0, 2 * math.pi, 97)[:-1]], .0022, 'rubber', 8, True); Q = R + .0003
    o.append(ring(lambda a: (Q * math.cos(a), Q * math.sin(a), 0))); o.append(ring(lambda a: (Q * math.cos(a), 0, Q * math.sin(a))))
    for s in (-1, 1):
        def side(a, s=s): y = s * (.52 + .16 * math.cos(2 * a)); c = math.sqrt(1 - y * y); return (Q * c * math.cos(a), Q * y, Q * c * math.sin(a))
        o.append(ring(side))
    return o

def board():
    """A blackboard on two feet, 3.0 x 1.25 m, its middle at z = 1.62; the chalk side (material 'chalk', put on in the page) faces −y."""
    w, h, z = 3.0, 1.25, 1.62; o = [box(-w / 2, w / 2, -.030, .02, z - h / 2, z + h / 2, 'oak')]
    for x0, x1, z0, z1 in ((-w / 2 - .07, w / 2 + .07, z + h / 2, z + h / 2 + .07), (-w / 2 - .07, w / 2 + .07, z - h / 2 - .07, z - h / 2), (-w / 2 - .07, -w / 2, z - h / 2, z + h / 2), (w / 2, w / 2 + .07, z - h / 2, z + h / 2)): o.append(box(x0, x1, -.045, .035, z0, z1, 'oak', .008))
    o.append(box(-w / 2, w / 2, -.12, -.03, z - h / 2 - .09, z - h / 2 - .065, 'oak', .005))
    for u in (-w / 2 + .15, w / 2 - .15): o.append(box(u - .035, u + .035, .02, .08, .06, z + h / 2 + .02, 'oak', .006)); o.append(box(u - .04, u + .04, -.38, .46, 0, .07, 'oak', .01))
    for u, m in ((-.3, 'white'), (-.16, 'white'), (.05, 'cream')): o.append(box(u, u + .08, -.09, -.078, z - h / 2 - .065, z - h / 2 - .053, m))
    return o

def bike():
    """A bicycle wheel weighted at its rim, .30 m to the tyre, its axle along x, its middle at the origin."""
    o = [lathe((-.022, 0, 0), [(.268, .006), (.284, .001), (.297, .010), (.301, .022), (.297, .034), (.284, .043), (.268, .038), (.268, .006)], 'rubber', 96, 'x'), lathe((-.014, 0, 0), [(.246, .002), (.270, 0), (.270, .028), (.246, .026), (.240, .014), (.246, .002)], 'steel', 96, 'x')]
    o.append(lathe((-.045, 0, 0), [(.0, 0), (.016, 0), (.034, .004), (.034, .010), (.018, .014), (.018, .076), (.034, .080), (.034, .086), (.016, .090), (0, .090)], 'brass', 40, 'x'))
    for i in range(28):
        a = 2 * math.pi * i / 28; s = 1 if i % 2 else -1; b = a + (.42 if (i // 2) % 2 else -.42); o.append(tube([(s * .038, .030 * math.cos(b), .030 * math.sin(b)), (s * .004, .244 * math.cos(a), .244 * math.sin(a))], .0013, 'steel', 6))
        o.append(tube([(s * .0045, .236 * math.cos(a), .236 * math.sin(a)), (s * .004, .246 * math.cos(a), .246 * math.sin(a))], .003, 'brass', 8))
    for a in (0, 2 * math.pi / 3, 4 * math.pi / 3):
        for x0, x1 in ((-.0228, -.0205), (.0205, .0228)): o.append(prism([(r * math.cos(a + d), r * math.sin(a + d)) for r, d in [(.2735, u) for u in np.linspace(-.20, .20, 9)] + [(.2925, u) for u in np.linspace(.20, -.20, 9)]], x0, x1, 'red', 0))
    return o

def axle():
    """The bicycle wheel's axle, which does not turn: an eye for the rope at the origin, a red grip at the free end, .30 m along x."""
    o = [tube([(.012, 0, 0), (.29, 0, 0)], .0075, 'steel', 16), tube([(-.002 + .016 * math.cos(a), 0, .016 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 25)[:-1]], .0042, 'steel', 10, True)]
    o.append(lathe((.216, 0, 0), [(.0, 0), (.015, 0), (.0185, .004), (.0175, .020), (.0185, .034), (.0175, .050), (.0185, .066), (.0185, .092), (.015, .098), (0, .098)], 'red', 28, 'x')); return o

def racket():
    """A tennis racket .68 m long, strung, one side of it red and the other blue. The handle lies along −x, the middle of mass is the origin."""
    E = lambda a, r=1.: (.175 + .168 * r * math.cos(a), .128 * r * math.sin(a)); A = np.linspace(0, 2 * math.pi, 97)[:-1]; o = []
    # the hoop, in two halves: the red side's and the blue side's, a white line between
    for s, m in ((1, 'red'), (-1, 'blue')): o.append(tube([(*E(a), s * .0062) for a in A], .0092, m, 16, True))
    o.append(tube([(*E(a, 1.052), 0) for a in A], .0050, 'white', 10, True))
    for s in (-1, 1):
        for z, m in ((.0062, 'red'), (-.0062, 'blue')): o.append(tube([(.060, s * .098, z), (.018, s * .066, z), (-.040, s * .026, z), (-.10, s * .010, z)], .0085, m, 14))
    for z, m in ((.0062, 'red'), (-.0062, 'blue')): o.append(tube([(.034 + .012 * math.cos(q * math.pi), .080 * q, z) for q in np.linspace(-1, 1, 15)], .0072, m, 12))
    # its bed, painted each side its colour, and the strings standing out of the paint: sixteen by nineteen
    for z0, z1, m in ((.0002, .0014, 'red'), (-.0014, -.0002, 'blue')): V = [(*E(a, .97), z) for z in (z0, z1) for a in A]; k = len(A); o.append(obj(V, [tuple(range(k))[::-1], tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], m))
    for z in (.0018, -.0018):
        for i in range(16):
            y = (i - 7.5) * .0148; q = math.sqrt(max(0, 1 - (y / .128) ** 2)); o.append(tube([(.175 - .168 * q, y, z), (.175 + .168 * q, y, z)], .0012, 'white', 4))
        for i in range(19):
            x = (i - 9) * .0168; q = math.sqrt(max(0, 1 - (x / .168) ** 2)); o.append(tube([(.175 + x, -.128 * q, z), (.175 + x, .128 * q, z)], .0012, 'white', 4))
    o.append(lathe((-.345, 0, 0), [(0, 0), (.019, 0), (.0205, .006), (.0180, .016), (.0165, .03), (.0160, .20), (.0145, .215), (.0115, .235), (.0100, .30), (0, .30)], 'ebony', 28, 'x'))
    for i in range(11): x = -.322 + i * .0165; o.append(lathe((x, 0, 0), [(.0150, 0), (.0172, .002), (.0172, .013), (.0150, .015)], 'rubber', 28, 'x'))
    return o

def ramp():
    """The race's ramp: four lanes, 3.72 m of oak from the line (x = 0) up to x = −3.72; z = 0 is what the things roll on."""
    o = []; L = 3.72; W = .76
    for i in range(10): y = -W + i * .152; o.append(box(-L, 0, y + .0015, y + .1505, -.030, 0, 'oak', .003))
    for y in (-W - .02, -.38, 0, .38, W + .02): h = .055 if abs(y) > .7 else .022; w = .02 if abs(y) > .7 else .007; o.append(box(-L, 0, y - w, y + w, -.055 if abs(y) > .7 else 0, h, 'green' if abs(y) > .7 else 'cream', .004))
    for x in (-3.4, -2.3, -1.2, -.15): o.append(box(x - .035, x + .035, -W, W, -.085, -.030, 'oak', .005))
    for i in range(20):
        for j in range(3): o.append(box(-.135 + j * .045, -.09 + j * .045, -W + i * .076, -W + (i + 1) * .076, .0002, .0014, 'white' if (i + j) % 2 else 'ebony', 0))
    for i in range(1, 4): o.append(box(-i * .9 - .004, -i * .9 + .004, -W, W, .0002, .0010, 'ebony', 0))
    return o

def runout():
    """Where the race ends: a flat oak tray from the line (x = 0) to x = 1.05, a padded stop at its end."""
    o = []; W = .76
    for i in range(10): y = -W + i * .152; o.append(box(0, 1.05, y + .0015, y + .1505, -.030, 0, 'oak', .003))
    for y in (-W - .02, W + .02): o.append(box(0, 1.10, y - .02, y + .02, -.060, .055, 'green', .004))
    o.append(box(1.0, 1.10, -W, W, -.03, .20, 'red', .03, 5)); 
    for x in (.12, .92): o.append(box(x - .035, x + .035, -W, W, -.060, -.030, 'oak', .005))
    return o

def airgun():
    """An air gun bolted upright to the floor: a chamber, a steel barrel, and a shelf at its mouth (z = .90) for a block to lie on. The shelf is marked off in centimetres."""
    o = [box(-.20, .20, -.17, .17, 0, .026, 'iron', .006, 3)]
    for x in (-.165, .165):
        for y in (-.135, .135): o.append(lathe((x, y, .026), [(0, 0), (.016, 0), (.016, .012), (.010, .017), (0, .017)], 'steel', 6))
    o.append(lathe((0, 0, .026), [(0, 0), (.082, 0), (.086, .010), (.086, .030), (.066, .042), (.066, .240), (.086, .252), (.086, .272), (.074, .286), (.046, .310), (.038, .330), (0, .330)], 'red', 48))
    for z in (.085, .235): o.append(lathe((0, 0, z), [(.0665, 0), (.0715, .002), (.0715, .020), (.0665, .022)], 'brass', 48))
    o.append(lathe((0, 0, .34), [(0, 0), (.027, 0), (.027, .50), (.034, .51), (.034, .53), (0, .53)], 'steel', 40)); o.append(lathe((0, 0, .56), [(.0275, 0), (.036, .003), (.036, .035), (.0275, .038)], 'brass', 40))
    for a in (math.pi / 4 + k * math.pi / 2 for k in range(4)): c, s = math.cos(a), math.sin(a); o.append(tube([(c * .19, s * .19 * .8, .02), (c * .034, s * .034, .575)], .0085, 'iron', 12))
    o.append(box(-.21, .21, -.085, .085, .872, .900, 'oak', .006, 3)); o.append(box(-.21, .21, -.089, -.084, .876, .896, 'white', .001))
    for i in range(-16, 17): o.append(box(i * .01 - .0009, i * .01 + .0009, -.0905, -.0885, .880 if i % 5 else .877, .8955, 'red' if i == 0 else 'ebony', 0))
    o.append(lathe((0, 0, .8995), [(.0155, 0), (.0155, .0012), (.024, .0012), (.024, 0)], 'steel', 32)); o.append(lathe((-.115, 0, .15), [(0, 0), (.016, 0), (.016, .055), (0, .055)], 'brass', 20, 'x'))
    return o

def billet():
    """A pine block .24 x .12 x .12 m, its middle at the origin: a painted roundel at its middle and a red end, so that its turning is seen."""
    o = [box(-.12, .12, -.06, .06, -.06, .06, 'oak', .006, 3)]
    for s in (-1, 1): o.append(box(*sorted((s * .1205, s * .088)), -.0607, .0607, -.0607, .0607, 'red' if s > 0 else 'white', .006, 3))
    for r, m, d in ((.034, 'white', .0012), (.027, 'ebony', .0020), (.010, 'white', .0028)): o.append(lathe((0, -.060 - d, 0), [(0, 0), (r, 0), (r, d), (0, d)], m, 40, 'y'))
    return o

def airtank():
    """The air that drives them: a green cylinder lying on two feet, a brass valve and a dial at one end."""
    o = [lathe((-.36, 0, .25), [(0, 0), (.06, .004), (.12, .025), (.148, .07), (.150, .10), (.150, .62), (.148, .65), (.12, .695), (.06, .716), (0, .72)], 'green', 56, 'x')]
    for x in (-.22, .22): o.append(lathe((x - .012, 0, .25), [(.1505, 0), (.156, .002), (.156, .022), (.1505, .024)], 'iron', 56, 'x')); o.append(box(x - .03, x + .03, -.15, .15, 0, .12, 'iron', .008))
    o.append(lathe((0, 0, .395), [(0, 0), (.020, 0), (.020, .05), (.012, .055), (.012, .10), (0, .10)], 'brass', 24)); o.append(lathe((0, .012, .535), [(0, 0), (.055, 0), (.058, .004), (.058, .022), (0, .022)], 'brass', 40, 'y')); o.append(lathe((0, .0105, .535), [(0, 0), (.050, 0), (.050, .0018), (0, .0018)], 'white', 40, 'y')); o.append(box(-.0022, .0022, .0085, .0105, .535, .575, 'red', 0))
    return o

for n in want or [k for k, v in list(globals().items()) if k in ('piano', 'post', 'lever', 'lever_arm', 'trolley', 'wheel', 'bell', 'drum', 'bucket', 'ball', 'board', 'bike', 'axle', 'racket', 'ramp', 'runout', 'airgun', 'billet', 'airtank')]:
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); ob = finish(n, globals()[n]()); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{n}.glb', export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_animations=False, export_texcoords=False); print('PROP', n, len(ob.data.vertices), 'v')
