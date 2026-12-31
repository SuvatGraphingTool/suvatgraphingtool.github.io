# props.py — the things in the experiments, modelled in Blender: flatpak run org.blender.Blender -b -P <abs>/props.py -- <out dir> [name …]
# Each is a function below; each becomes <out>/<name>.glb, packed for the page by tools/blender/pack.mjs.
import bpy, sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
argv = sys.argv[sys.argv.index('--') + 1:]; OUT, want = argv[0], argv[1:]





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

def toggle():
    """What a string ends in, to take hold of: a turned wooden handle, red at both ends, hanging from the origin."""
    return [lathe((0, 0, -.150), [(0, 0), (.016, .002), (.024, .012), (.027, .028), (.0255, .040)], 'red', 36), lathe((0, 0, -.150), [(.0245, .040), (.019, .060), (.018, .075), (.019, .090), (.0245, .108)], 'white', 36), lathe((0, 0, -.150), [(.0255, .108), (.026, .120), (.020, .134), (.010, .142), (.006, .152), (0, .152)], 'red', 36)]

def gateposts():
    """The race's gate, but for the gate: two posts astride the lanes, a beam over them, and a brass ring in its middle for the string."""
    o = []
    for s in (-1, 1):
        y = s * .845; o.append(box(-.035, .035, y - .032, y + .032, -.16, .800, 'oak', .006, 3)); o.append(box(-.042, .042, y - .040, y + .040, -.10, -.02, 'iron', .004)); o.append(box(-.008, .008, y - s * .032 - .006, y - s * .032 + .006, .0, .78, 'steel', .001))
        o.append(prism([(y - s * .03, .62), (y - s * .19, .79), (y - s * .15, .79), (y - s * .03, .67)], -.012, .012, 'iron', .003))
        for z in (-.08, -.04): o.append(lathe((.042, y, z), [(0, 0), (.008, 0), (.006, .004), (0, .005)], 'steel', 10, 'x'))
    o.append(box(-.040, .040, -.900, .900, .790, .860, 'oak', .008, 3)); o.append(box(-.043, .043, -.13, .13, .785, .865, 'iron', .005))
    o.append(tube([(.0, .034 * math.cos(a), .895 + .034 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 41)[:-1]], .0075, 'brass', 12, True)); o.append(lathe((0, 0, .858), [(0, 0), (.022, 0), (.022, .006), (.010, .012), (0, .012)], 'brass', 24)); return o

def gatebar():
    """The gate itself: a red board across the four lanes, striped, a steel rail along its top. Its foot is z = 0."""
    o = [box(-.012, .012, -.795, .795, .0, .130, 'red', .004, 3), box(-.018, .018, -.805, .805, .126, .144, 'steel', .003)]
    for i in range(-7, 8, 2):
        y = i * .1; o.append(prism([(y - .035, .012), (y + .015, .012), (y + .055, .118), (y + .005, .118)], -.0132, .0132, 'white', 0))
    for s in (-1, 1): o.append(box(-.020, .020, s * .800 - .012, s * .800 + .012, .0, .150, 'iron', .003))
    o.append(tube([(.0, .024 * math.cos(a), .160 + .024 * math.sin(a)) for a in np.linspace(0, math.pi, 17)], .006, 'brass', 10)); return o

def crane():
    """What the spring hangs from: an oak post on an iron foot at x = −.62, an arm out over the origin at z = 2.74, braced."""
    X = -.62; o = [box(X - .30, X + .30, -.045, .045, .0, .060, 'iron', .010, 3), box(X - .045, X + .045, -.30, .30, .0, .058, 'iron', .010, 3)]
    for x, y in ((-.27, 0), (.27, 0), (0, -.27), (0, .27)): o.append(lathe((X + x, y, .058), [(0, 0), (.016, 0), (.016, .010), (.009, .016), (0, .016)], 'steel', 6))
    o.append(box(X - .038, X + .038, -.038, .038, .05, 2.84, 'oak', .007, 3)); o.append(box(X - .044, X + .044, -.044, .044, .05, .20, 'iron', .004)); o.append(box(X - .044, X + .044, -.044, .044, 2.66, 2.82, 'iron', .004))
    o.append(box(X - .10, .11, -.030, .030, 2.715, 2.775, 'oak', .007, 3)); o.append(tube([(X + .03, 0, 2.26), (X + .36, 0, 2.72)], .014, 'iron', 14)); o.append(lathe((X, 0, 2.84), [(.046, 0), (.050, .010), (.030, .030), (.014, .040), (.026, .060), (.026, .078), (0, .095)], 'brass', 32))
    o.append(box(-.035, .035, -.036, .036, 2.706, 2.784, 'iron', .004)); o.append(lathe((0, 0, 2.66), [(0, 0), (.016, 0), (.016, .05), (0, .05)], 'brass', 24)); return o

def catch():
    """The hook's body, its foot at z = .055 over the coil it holds: a brass block, the pin its two fingers turn on, and a steel arm out to x = .40 for the string."""
    o = [box(-.030, .030, -.022, .022, .085, .165, 'brass', .006, 3), lathe((0, .030, .108), [(0, 0), (.009, 0), (.009, .060), (0, .060)], 'steel', 20, 'y'), lathe((0, 0, .165), [(.013, 0), (.013, .012), (.007, .018), (0, .018)], 'steel', 24)]; return o

def catcharm():
    """The arm the string pulls down: it turns on the origin, its end at x = .40."""
    return [tube([(-.05, 0, .0), (.05, 0, .0), (.20, 0, .018), (.36, 0, .010), (.40, 0, .0)], .0085, 'steel', 14), lathe((0, .016, 0), [(0, 0), (.016, 0), (.016, .032), (0, .032)], 'iron', 24, 'y'), tube([(.40 + .013 * math.cos(a), 0, -.013 + .013 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 25)[:-1]], .0040, 'brass', 10, True)]

def finger():
    """One of the hook's two fingers, turning on the origin: out, down past the coil (radius .086) and in under it."""
    P = [(0, 0, 0), (.040, 0, .004), (.078, 0, -.012), (.104, 0, -.050), (.108, 0, -.092), (.098, 0, -.118), (.078, 0, -.124), (.064, 0, -.118)]
    o = [tube(P, .0085, 'iron', 14), lathe((.064, 0, -.118), [(0, -.009), (.0085, -.004), (.0085, .004), (0, .009)], 'red', 16), lathe((0, .012, 0), [(0, 0), (.017, 0), (.017, .024), (0, .024)], 'iron', 24, 'y')]
    return o

def pillar():
    """The stand the balls are dropped from: a steel pole at x = −.42 on a cast foot, notched every ten centimetres."""
    X = -.42; o = [lathe((X, 0, 0), [(0, 0), (.200, 0), (.205, .010), (.200, .026), (.120, .040), (.050, .052), (.034, .075), (.030, .11), (0, .11)], 'iron', 64), lathe((X, 0, .10), [(0, 0), (.0165, 0), (.0165, 1.86), (.010, 1.87), (0, 1.87)], 'steel', 32), lathe((X, 0, 1.96), [(.012, 0), (.026, .012), (.030, .032), (.022, .052), (0, .060)], 'red', 32)]
    for i in range(3, 19): o.append(lathe((X, 0, i * .1 - .002), [(.0165, 0), (.0178, .0006), (.0178, .0040), (.0165, .0046), (.0165, 0)], 'red' if i % 5 == 0 else 'ebony', 28))
    return o

def sleeve():
    """What slides on the pole (at the origin here): a red collar with a brass screw, an arm out to the jaws' pin at x = .265, and one back to x = −.20 for the string."""
    o = [lathe((0, 0, -.045), [(.0170, 0), (.034, 0), (.037, .005), (.037, .085), (.034, .090), (.0170, .090), (.0170, 0)], 'red', 40), lathe((0, -.075, 0), [(0, 0), (.022, .0), (.024, .004), (.024, .014), (.010, .020), (.010, .045), (0, .045)], 'brass', 24, 'y')]
    o.append(box(.030, .255, -.013, .013, -.014, .014, 'iron', .004, 3)); o.append(lathe((.265, 0, -.024), [(0, 0), (.017, 0), (.017, .048), (0, .048)], 'brass', 28)); o.append(tube([(-.03, 0, 0), (-.12, 0, .012), (-.20, 0, 0)], .0080, 'steel', 14)); o.append(tube([(-.20 + .013 * math.cos(a), 0, -.013 + .013 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 25)[:-1]], .0040, 'brass', 10, True)); return o

def jaw(r=.111, far=.155):
    """One of the two jaws that hold the ball from under its middle: it turns on the pin (the origin), half of a ring of radius r whose middle is `far` ahead."""
    a0 = .10; P = [(0, .006, 0), ((far - r) * .55, .010, 0)] + [(far - r * math.cos(a), r * math.sin(a), 0) for a in np.linspace(a0, math.pi - .05, 26)]
    return [tube(P, .0068, 'steel', 14), tube(P[3:-2], .0092, 'rubber', 14), lathe((0, 0, -.010), [(0, 0), (.013, 0), (.013, .020), (0, .020)], 'iron', 24)]
def jawlet():
    """The same for the little ball by itself."""
    return jaw(.031)

def fork():
    """The catapult, but for its bands: a forked oak post on a heavy foot, its two brass horns at y = ±.17, z = 1.86."""
    o = [box(-.34, .30, -.22, .22, .0, .055, 'oak', .010, 3), box(-.30, -.24, -.26, .26, .050, .085, 'iron', .006), box(.20, .26, -.26, .26, .050, .085, 'iron', .006)]
    o.append(box(-.042, .042, -.042, .042, .05, 1.42, 'oak', .012, 4)); o.append(tube([(-.26, 0, .07), (-.04, 0, .62)], .016, 'iron', 14)); o.append(tube([(.23, 0, .07), (.04, 0, .48)], .016, 'iron', 14))
    for z in (.30, 1.26): o.append(box(-.047, .047, -.047, .047, z, z + .055, 'iron', .004))
    for s in (-1, 1):
        P = [(0, s * (.018 + .152 * smooth), 1.37 + .46 * t) for t in np.linspace(0, 1, 12) for smooth in [t * t * (3 - 2 * t)]]; o.append(tube(P, .027, 'oak', 20)); o.append(lathe((0, s * .17, 1.815), [(.029, 0), (.032, .006), (.030, .012), (.014, .018), (.014, .050), (.024, .058), (.026, .070), (.018, .082), (0, .086)], 'brass', 32))
    return o

def racer():
    """A child's racing car with nobody in it, .78 m long, its wheels apart: its middle is x = 0, it faces +x, its wheels touch z = 0. A steel pin on its nose ends at x = .52."""
    o = []; W = .125; Z = .075
    # the body: a tapered boat, wide at the seat, round at the nose
    X = np.linspace(-.40, .36, 27); n = 20; V, F = [], []
    for x in X:
        u = (x + .40) / .76; w = W * (.42 + .58 * math.sin(math.pi * min(1, u * 1.25 + .10) ** .8) if u < .55 else 1 - .42 * ((u - .55) / .45) ** 2.2); top = Z + .150 + .055 * math.sin(math.pi * min(1, u * 1.15)) - .035 * max(0, (u - .6) / .4) ** 2; bot = Z + .028 * (abs(u - .5) * 2) ** 3
        for k in range(n):
            a = 2 * math.pi * k / n; c, q = math.cos(a), math.sin(a); e = .62; V.append((x, w * math.copysign(abs(c) ** e, c), (top + bot) / 2 + (top - bot) / 2 * math.copysign(abs(q) ** e, q)))
    for i in range(len(X) - 1):
        for k in range(n): a, b = i * n + k, i * n + (k + 1) % n; F.append((a, a + n, b + n, b))
    F += [tuple(range(n)), tuple(reversed([(len(X) - 1) * n + k for k in range(n)]))]; o.append(obj(V, F, 'red', True))
    # its grille, bonnet strap, stripe, seat, screen and wheel
    o.append(lathe((.358, 0, Z + .092), [(0, 0), (.068, 0), (.074, .004), (.070, .012), (0, .012)], 'steel', 40, 'x'))
    for y in np.linspace(-.05, .05, 7): o.append(box(.369, .374, y - .003, y + .003, Z + .092 - math.sqrt(max(0, .062 ** 2 - y * y)), Z + .092 + math.sqrt(max(0, .062 ** 2 - y * y)), 'iron'))
    o.append(lathe((-.105, 0, Z + .176), [(.0, .0), (.084, .0), (.094, .016), (.092, .032), (.080, .036), (.078, .012), (0, .010)], 'rubber', 40)); o.append(prism([(-.075, Z + .20), (.075, Z + .20), (.060, Z + .315), (-.060, Z + .315)], -.210, -.188, 'rubber', .010, 3))
    o.append(tube([(.045, 0, Z + .185), (-.020, 0, Z + .255)], .007, 'steel', 10)); o.append(tube([(-.022 + .022 * math.sin(a) , .052 * math.cos(a), Z + .258 + .047 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 33)[:-1]], .0065, 'ebony', 10, True))
    o.append(tube([(.065, y, Z + .195 + .070 * math.sqrt(max(0, 1 - (y / .085) ** 2))) for y in np.linspace(-.085, .085, 17)], .0045, 'steel', 8))
    for s in (-1, 1):
        o.append(lathe((.285, s * .118, Z + .135), [(0, 0), (.022, .0), (.032, .018), (.034, .048), (.028, .052), (0, .052)], 'steel', 28, 'x')); o.append(lathe((.335, s * .118, Z + .135), [(0, 0), (.027, 0), (.024, .006), (0, .009)], 'white', 28, 'x')); o.append(tube([(.30, s * .085, Z + .110), (.30, s * .118, Z + .120)], .007, 'steel', 8))
        o.append(lathe((-.250, s * .1195, Z + .105), [(0, -.004), (.045, -.004), (.045, .002 if s < 0 else .004), (0, .004)], 'white', 40, 'y')); o.append(box(-.256, -.244, s * .1240 - .0012, s * .1240 + .0012, Z + .080, Z + .130, 'ebony'))
        o.append(tube([(-.30, s * .105, Z + .045), (-.12, s * .137, Z + .040), (.12, s * .137, Z + .040)], .010, 'steel', 12))
    for x in (-.25, .22): o.append(lathe((x, .19, .095), [(0, 0), (.009, 0), (.009, .38), (0, .38)], 'steel', 16, 'y'))
    # the pin on its nose
    o.append(lathe((.368, 0, Z + .092), [(0, 0), (.018, 0), (.018, .012), (.009, .020), (.0065, .085), (.0005, .152), (0, .152)], 'steel', 20, 'x')); return o

def racewheel():
    """One of its wheels, .095 m to the tread, its axle along y, its middle at the origin."""
    o = [lathe((0, .024, 0), [(.066, 0), (.086, .002), (.095, .012), (.095, .036), (.086, .046), (.066, .048), (.066, 0)], 'rubber', 48, 'y'), lathe((0, .020, 0), [(.056, 0), (.067, 0), (.067, .040), (.056, .040), (.056, 0)], 'steel', 48, 'y'), lathe((0, .028, 0), [(0, 0), (.016, 0), (.019, .008), (.019, .048), (.016, .056), (0, .056)], 'brass', 24, 'y')]
    for i in range(12):
        for s in (-1, 1): a = 2 * math.pi * (i + (s > 0) * .5) / 12; b = a + .5 * s; o.append(tube([(.016 * math.cos(b), s * .016, .016 * math.sin(b)), (.058 * math.cos(a), 0, .058 * math.sin(a))], .0016, 'steel', 6))
    return o

def balloonpost():
    """What holds the balloon over the plank: a foot behind it (y = .92), and an arm at z = .402 that comes in to a brass cup for its neck at y = .19."""
    o = [lathe((0, .92, 0), [(0, 0), (.17, 0), (.175, .008), (.165, .022), (.05, .034), (.022, .05), (.016, .08), (0, .08)], 'iron', 48), tube([(0, .92, .06), (0, .92, .36), (0, .91, .388), (0, .88, .402), (0, .24, .402)], .011, 'iron', 14)]
    o.append(lathe((0, .25, .402), [(0, 0), (.014, 0), (.018, .012), (.024, .040), (.030, .060), (.027, .061), (.018, .034), (0, .030)], 'brass', 28, 'y')); return o

def mast():
    """The bucket's stand: an iron post on a wide foot, and at z = 1.42 the drum of the spring that swings it, its shaft out to y = −.40."""
    o = [box(-.42, .42, -.040, .040, .0, .055, 'iron', .010, 3), box(-.040, .040, -.10, .50, .0, .053, 'iron', .010, 3)]
    for x, y in ((-.38, 0), (.38, 0), (0, .46)): o.append(lathe((x, y, .053), [(0, 0), (.017, 0), (.017, .010), (.010, .017), (0, .017)], 'steel', 6))
    o.append(box(-.045, .045, -.040, .040, .05, 1.38, 'green', .010, 3)); o.append(tube([(-.33, 0, .05), (-.04, 0, .62)], .016, 'iron', 14)); o.append(tube([(.33, 0, .05), (.04, 0, .62)], .016, 'iron', 14)); o.append(tube([(0, .42, .05), (0, .03, .74)], .016, 'iron', 14))
    o.append(lathe((0, .055, 1.42), [(0, 0), (.120, 0), (.132, .008), (.132, .160), (.120, .168), (0, .168)], 'red', 64, 'y')); o.append(lathe((0, -.108, 1.42), [(.092, 0), (.126, 0), (.126, .010), (.092, .010), (.092, 0)], 'brass', 64, 'y')); o.append(lathe((0, -.108, 1.42), [(0, 0), (.040, .0), (.040, .020), (.026, .028), (0, .028)], 'brass', 40, 'y'))
    for i in range(8): a = 2 * math.pi * i / 8; o.append(lathe((.109 * math.cos(a), -.116, 1.42 + .109 * math.sin(a)), [(0, 0), (.008, 0), (.006, .005), (0, .006)], 'steel', 10, 'y'))
    # (the spring itself, wound flat, seen through the drum's face)
    o.append(tube([(((.045 + .0042 * a) * math.cos(a)), -.112, 1.42 + (.045 + .0042 * a) * math.sin(a)) for a in np.linspace(0, 3.4 * math.pi, 120)], .0032, 'steel', 8)); o.append(lathe((0, -.10, 1.42), [(0, 0), (.016, 0), (.016, .24), (0, .24)], 'steel', 24, 'y')); return o

def swingarm():
    """The arm the bucket hangs from, turning on the origin, in the plane y = −.30: hanging down .52 m to a pin through the bucket's handle, a round weight on its other end."""
    o = [box(-.024, .024, -.316, -.284, -.545, .215, 'oak', .008, 3), lathe((0, -.268, 0), [(0, 0), (.044, 0), (.048, .006), (.048, .058), (.044, .064), (0, .064)], 'iron', 40, 'y'), lathe((0, -.330, 0), [(0, 0), (.020, 0), (.020, .010), (0, .014)], 'brass', 28, 'y')]
    o.append(lathe((0, -.258, .245), [(0, 0), (.082, 0), (.088, .008), (.088, .076), (.082, .084), (0, .084)], 'iron', 48, 'y')); o.append(lathe((0, -.342, .245), [(0, 0), (.060, 0), (.060, .002), (0, .002)], 'red', 48, 'y'))
    o.append(box(-.029, .029, -.320, -.280, -.555, -.490, 'iron', .005)); o.append(lathe((0, -.29, -.52), [(0, 0), (.0085, 0), (.0085, .165), (.013, .166), (.013, .175), (0, .176)], 'steel', 24, 'y')); return o

# (a big plain face has corners only, and they are where it meets something: shaded in full it would go dark all over)
PALE = ('gatebar', 'racer', 'swingarm', 'mast', 'crane', 'fork', 'toggle')
for n in want or [k for k, v in list(globals().items()) if k in ('trolley', 'wheel', 'bucket', 'ball', 'board', 'ramp', 'runout', 'toggle', 'gateposts', 'gatebar', 'crane', 'catch', 'catcharm', 'finger', 'pillar', 'sleeve', 'jaw', 'jawlet', 'fork', 'racer', 'racewheel', 'balloonpost', 'mast', 'swingarm')]:
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); ob = finish(n, globals()[n](), floor=.62 if n in PALE else .25); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{n}.glb', export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_animations=False, export_texcoords=False); print('PROP', n, len(ob.data.vertices), 'v')
