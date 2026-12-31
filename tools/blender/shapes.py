# shapes.py — boxes with softened edges, turned things and rods, for the props. Metres, z up, facing −y.
import bpy, math
import numpy as np
from mathutils import Vector
MATS = {}
def mat(name):
    if name not in MATS: MATS[name] = bpy.data.materials.new(name)
    return MATS[name]
def obj(V, F, m, smooth=False, bevel=0., seg=2):
    me = bpy.data.meshes.new(m); me.from_pydata([tuple(v) for v in V], [], F); me.materials.append(mat(m)); o = bpy.data.objects.new(m, me); bpy.context.collection.objects.link(o)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = False
    for p in me.polygons: p.use_smooth = smooth or bool(bevel)
    if bevel: w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = False
    return o
def box(x0, x1, y0, y1, z0, z1, m, bevel=0., seg=2):
    V = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    return obj(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bevel=bevel, seg=seg)
def prism(P, x0, x1, m, bevel=0., seg=2):
    """A profile in (y, z), drawn out along x."""
    k = len(P); V = [(x, y, z) for x in (x0, x1) for y, z in P]; F = [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [tuple(reversed(range(k))), tuple(range(k, 2 * k))]
    a = sum(P[i][0] * P[(i + 1) % k][1] - P[(i + 1) % k][0] * P[i][1] for i in range(k))
    return obj(V, F if a < 0 else [tuple(reversed(f)) for f in F], m, bevel=bevel, seg=seg)
def lathe(c, prof, m, n=28, axis='z'):
    V, F = [], []
    for r, z in prof:
        for i in range(n):
            a = 2 * math.pi * i / n; p = (r * math.cos(a), r * math.sin(a), z); p = p if axis == 'z' else (p[0], -p[2], p[1]) if axis == 'y' else (p[2], p[0], p[1]); V.append((c[0] + p[0], c[1] + p[1], c[2] + p[2]))
    k = len(prof)
    for j in range(k - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; F.append((a, b, b + n, a + n))
    if tuple(prof[0]) != tuple(prof[-1]): F += [tuple(reversed(range(n))), tuple((k - 1) * n + i for i in range(n))]     # (a ring has no ends to close)
    o = obj(V, F, m, True); e = o.modifiers.new('s', 'EDGE_SPLIT'); e.split_angle = math.radians(40); return o
def tube(P, r, m, n=12, closed=False):
    P = [Vector(p) for p in P]; V, F = [], []; k = len(P); up = Vector((0, 0, 1)); u = None
    for i, p in enumerate(P):
        d = (P[(i + 1) % k] - P[i - 1]) if closed else (P[min(i + 1, k - 1)] - P[max(i - 1, 0)]); d.normalize()
        u = d.cross(up if abs(d.z) < .95 else Vector((1, 0, 0))).normalized() if u is None else (u - d * u.dot(d)).normalized(); w = d.cross(u)
        for j in range(n): a = 2 * math.pi * j / n; V.append(p + u * r * math.cos(a) + w * r * math.sin(a))
    for i in range(k if closed else k - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; c, d = ((i + 1) % k) * n + j, ((i + 1) % k) * n + (j + 1) % n; F.append((a, b, d, c))
    if not closed: F += [tuple(reversed(range(n))), tuple((k - 1) * n + j for j in range(n))]
    return obj(V, F, m, True)
def finish(name, objs, rays=48, floor=.25):
    """Join what was made into one thing by material, and shade each vertex by how shut-in it is (Cycles, to vertices)."""
    dg = bpy.context.evaluated_depsgraph_get(); done = []
    for o in objs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); q = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(q); done.append(q); bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for q in done: q.select_set(True)
    bpy.context.view_layer.objects.active = done[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name
    c = o.data.color_attributes.new('ao', 'BYTE_COLOR', 'CORNER'); o.data.color_attributes.active_color = c
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = rays; sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = .22; sc.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.bake(type='AO'); n = len(c.data); A = np.empty(n * 4, np.float32); c.data.foreach_get('color', A); A = A.reshape(-1, 4); A[:, :3] = floor + (1 - floor) * A[:, :3]; c.data.foreach_set('color', A.ravel()); return o
