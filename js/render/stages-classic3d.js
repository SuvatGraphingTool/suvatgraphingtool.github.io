// stages-classic3d.js — the pictures of js/scene/setups-classic.js: a plank out over an edge with whoever is on it, a start
// high enough to get round a loop, what each leg of a thing carries. The numbers are the engine's.

import { T, num } from '../notation.js';
import { quantityText as said } from './sketch2d.js';
import { riverBoat } from './models3d/roadsters.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180, n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true });
const only = (x, u) => said('', x, u).replace(/^[^\d−-]*/, ''), get = (res) => (s) => (res.values || []).find((q) => q.sym === s && fin(q.value))?.value;

export function classicCourse(res) {
  const v = get(res), is = res.things?.[0]?.is || 'ball', g = v('g') || 9.8;
  if (res.setup === 'rebound_impulse') return { g, course: [{ piece: 'ground', is: 'floor' }], things: [{ id: is, is, mass: v('m'), start: { at: 'ground.start', height: v('h1') }, e: v('v') / v('u'), bounces: 1 }], asks: [{ q: 'speed', thing: is, at: 'lands' }] };
  if (res.setup === 'so_high_twice') return { g, course: [{ piece: 'ground', is: 'grass' }], things: [{ id: is, is, start: { at: 'ground.start' }, launch: { speed: v('u'), dir: 'up' } }], asks: [{ q: 'max height', thing: is, at: 'top' }] };
  return null;
}
export function classicMarks(out, res) {
  const v = get(res), b = out.bodies[0], old = out.scene.marks, was = out.scene.forces, B = out.scene.box, w = Math.max(0.4, (B.xHi - B.xLo) * 0.07), p0 = b.pos(0), add = (f) => { out.scene.marks = (t) => [...(old?.(t) || []), ...f(t)]; };
  if (res.setup === 'so_high_twice') { const [t1, t2, h] = [v('t1'), v('t2'), v('h')]; add((t) => [{ x: p0.x - w, y: p0.y + h, z: 0, label: only(h, 'm'), small: true }, ...(t >= t1 ? [{ x: p0.x + w, y: p0.y + h * (t >= t2 ? 1.08 : 1), z: 0, label: `up ${T`${n3(t1)} [s]`}` }] : []), ...(t >= t2 ? [{ x: p0.x + w, y: p0.y + h * 0.9, z: 0, label: `down ${T`${n3(t2)} [s]`}` }] : [])]); }
  // (what runs into something: the push on it, back the way it came, from the moment it is touched)
  if (res.setup === 'average_force' && v('F') > 0 && v('u') > 0) { const nose = b.size?.r > 0.8 ? b.size.r : 0, at = b.pos.bind(b); if (nose) b.pos = (t) => { const q = at(t); return { ...q, x: q.x - nose }; };   // (it is its front that touches)
    let hit = out.tMax; for (let i = 1; i <= 400; i++) { const t = (i / 400) * out.tMax; if (b.pos(t).x - b.pos((i - 1) / 400 * out.tMax).x < 0.25 * v('u') * (out.tMax / 400)) { hit = t; break; } } const L = clamp((B.xHi - B.xLo) * 0.16, 0.6, 5), r = b.size?.r || 0.5, up = (b.size?.top || 1) + 0.35; out.scene.forces = (t) => { const q = b.pos(t); return [...(was?.(t) || []), ...(t >= hit - 1e-9 ? [{ x: q.x + r * 0.4, y: q.y + up, z: 0.3, dx: -L, dy: 0, dz: 0, label: said('F', v('F'), 'N') }] : [])]; }; }
  // (what slides down a rough slope: its weight, the slope's push straight out of it, the friction back up it)
  if (res.setup === 'friction_on_slope' && v('F') > 0 && v('m') > 0) { const a = v('theta') * RAD, W = v('m') * (v('g') || 9.8), N = W * Math.cos(a), L = clamp((B.xHi - B.xLo) * 0.2, 0.4, 3), len = (q) => L * (0.4 + (0.6 * q) / W), up = b.size?.lift || 0.15; out.scene.forces = (t) => { const q = b.pos(t), x = q.x + up * Math.sin(a), y = q.y + up * Math.cos(a), f = (dx, dy, n, label) => ({ x, y, z: 0.25, dx: dx * len(n), dy: dy * len(n), dz: 0, label }); return [...(was?.(t) || []), f(0, -1, W, said('W', W, 'N')), f(Math.sin(a), Math.cos(a), N, said('R', N, 'N')), f(-Math.cos(a), Math.sin(a), v('F'), said('F', v('F'), 'N'))]; }; out.scene.noVel = true; }
  if (res.setup === 'rebound_impulse') { const tl = Math.sqrt((2 * v('h1')) / (v('g') || 9.8)), y0 = p0.y - v('h1'), L = Math.max(0.35, v('h1') * 0.28); add((t) => [{ x: p0.x - w, y: p0.y, z: 0, label: only(v('h1'), 'm'), small: true }, { x: p0.x - w, y: y0 + v('h2'), z: 0, label: only(v('h2'), 'm'), small: true }]); out.scene.forces = (t) => [...(was?.(t) || []), ...(t >= tl - 1e-6 ? [{ x: p0.x + w, y: y0 + 0.02, z: 0, dx: 0, dy: L, dz: 0, label: said('I', v('I'), 'N s') }] : [])]; }
  return out;
}

/* ── a plank out over an edge, whoever is on it as far out as it will bear, and it just begins to tip ── */
export function overAnEdge({ things, words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [L, m, d, M, x] = ['L', 'm', 'd', 'M', 'x'].map((q) => v(q)); if (![L, m, d, M, x].every((q) => fin(q) && q > 0)) return null;
  const who = things[1]?.is || 'load', person = /man|woman|boy|girl|child|person|pirate|sailor|builder|diver/.test(who), table = !person && /\b(?:table|desk|bench|shelf)\b/.test(words), wet = /\b(?:ship|jetty|pier|quay|sea|water|pirate|river)\b/.test(words), k = (table ? 2.6 : 5) / L, l = L * k, D = d * k, X = x * k, top = table ? 0.95 : 2.2, thick = table ? 0.05 : 0.1, big = Math.max(m, M), len = (q) => (table ? 0.2 : 0.35) + ((table ? 0.35 : 0.75) * q) / big, tMax = 5, xi = Math.min(-0.2, -(l - D) * 0.5), at = (t) => (person ? xi + (X - xi) * clamp(t / 3, 0, 1) : X), tilt = (t) => -0.03 * clamp((t - 3.4) / 1, 0, 1), Mx = l / 2 - (l - D);
  return like('over-edge', tMax, [mover('A', '', tMax, (t) => ({ x: at(t), y: top + thick }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0.4, r: 0.3, top: 0.9 } })], {
    backdrop: table ? 'room' : 'field', mood: 'day', ruler: false, ...(table ? { room: { x0: -(l - D) - 1.2, x1: D + 1.4 } } : {}), box: { xLo: -(l - D) - 0.35, xHi: D + (table ? 0.4 : 0.8), yLo: 0, yHi: top + (table ? 0.65 : 2.3) }, cam: { fit: true, frame: 1.05, lean: 0, yaw: 10, pitch: 8, fov: 36, lookY: 0.5, lim: 50 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), box = (a, b, e, px, py, pz, q) => { const o = K.rounded(a, b, e, Math.min(a, b, e) * 0.12, q); o.position.set(px, py, pz); c.add(o); return o; }, w0 = l - D + (table ? 0.4 : 2.4);
      if (table) { box(w0, 0.06, 0.9, -w0 / 2, top - 0.03, 0, K.M.oak); for (const px of [-0.08, -w0 + 0.08]) for (const z of [-0.38, 0.38]) box(0.07, top - 0.06, 0.07, px, (top - 0.06) / 2, z, K.M.oak); }
      else if (wet) { const wt = K.mesh(new THREE.PlaneGeometry(160, 60), new THREE.MeshPhysicalMaterial({ color: 0x3a86a3, roughness: 0.16, clearcoat: 1 }), false); wt.rotation.x = -Math.PI / 2; wt.position.set(0, 0.05, -10); wt.receiveShadow = true; c.add(wt); box(w0, 0.18, 2.6, -w0 / 2, top - 0.09, 0, K.M.oak); if (/ship|pirate/.test(words)) { box(w0, top - 0.1, 2.5, -w0 / 2 - 0.05, (top - 0.1) / 2, 0, K.M.darkWood); box(w0, 0.14, 0.1, -w0 / 2, top * 0.7, 1.28, K.paint(0xd9a441)); } else for (const px of [-0.3, -w0 * 0.5, -w0 + 0.3]) for (const z of [-1, 1]) box(0.2, top, 0.2, px, top / 2, z, K.M.darkWood); }
      else { const br = K.matt(0xb4654a, { roughness: 0.95 }), jn = K.matt(0xd9cbb8, { roughness: 1 }); box(w0, top, 2.6, -w0 / 2, top / 2, 0, br); box(w0 + 0.1, 0.1, 2.7, -w0 / 2, top - 0.05, 0, K.matt(0xcfc9be, { roughness: 1 })); for (let i = 1; i < 11; i++) box(w0 - 0.02, 0.014, 0.01, -w0 / 2, (i * top) / 11, 1.302, jn); }
      if (!table) c.add(K.country(0, 34, { back: wet ? 45 : 11, trees: 26, seed: 71 }));
      const arm = new THREE.Group(), pl = K.rounded(l, thick, table ? 0.2 : 0.42, 0.01, K.M.oak); pl.position.set(-(l - D) + l / 2, thick / 2, 0); arm.add(pl); arm.position.y = top; c.add(arm); const f = figureOf(c, O, who, { kg: M }), s = person ? (table ? 0.4 : 0.95) : clamp((table ? 0.26 : 0.6) / Math.max(f.h, f.L), 0.02, 20), h = new THREE.Group(); f.o.scale.multiplyScalar(s); h.add(f.o); h.position.y = thick; arm.add(h);
      c.live((t, dd, now) => { arm.rotation.z = tilt(t); h.position.x = at(t); f.live?.({ act: person && t > 0 && t < 3 ? 'walk' : 'stand', now, t, s: t * 1.4 }); });
    },
    forces: (t) => { const p = at(t), z = table ? 0.14 : 0.3; return [arrowAt(Mx, top, 0, -1, len(m), 'weight', { z: z + (table ? 0.4 : 1.1) }), ...(t >= 3 || !person ? [arrowAt(p, top, 0, -1, len(M), 'weight', { z })] : [])]; },
    marks: (t) => [{ x: at(t), y: top + (person ? 1.95 : table ? 0.42 : 0.85), z: 0, label: only(M, 'kg'), small: true }, { x: X * 0.4, y: top + thick, z: 0.2, label: only(x, 'm'), small: true }, { x: Mx, y: top + thick, z: 0.2, label: `plank ${only(m, 'kg')}`, small: true }],
  });
}

/* ── let go high enough to get round the loop: down the hill, round the inside, out again ── */
export function loopFrom({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [r, vt, h] = ['r', 'v', 'h'].map((q) => v(q)); if (![r, vt, h].every((q) => fin(q) && q > 0)) return null;
  const toy = r < 1.2, R = toy ? 0.42 : 2.6, k = R / r, H = h * k, base = toy ? 0.9 : 0.4, g = v('g') || 9.8, is = things[0]?.is || 'ball', big = 0.44 * R, W = 0.24 * R, x0 = -3.9 * R, x1 = -0.9 * R, out1 = 1.7 * R;
  // the way, as points: a hill let down smoothly to the level, the loop (its end beside its beginning), the level again
  const P = []; for (let i = 0; i <= 160; i++) { const u = i / 160; P.push([x0 + (x1 - x0) * u, (H * (1 + Math.cos(Math.PI * u))) / 2, -W * 0.8]); } for (let i = 1; i <= 20; i++) P.push([x1 + ((0 - x1) * i) / 20, 0, -W * 0.8]); for (let i = 1; i <= 200; i++) { const a = (2 * Math.PI * i) / 200; P.push([R * Math.sin(a), R * (1 - Math.cos(a)), W * 0.8 * ((2 * i) / 200 - 1)]); } for (let i = 1; i <= 30; i++) P.push([(out1 * i) / 30, 0, W * 0.8]);
  const S = [0], ts = [0]; for (let i = 1; i < P.length; i++) { const e = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), y = (P[i][1] + P[i - 1][1]) / 2; S.push(S[i - 1] + e); ts.push(ts[i - 1] + e / k / Math.sqrt(Math.max(2 * g * (h - y / k), 0.02 * g * h))); }
  const all = ts.at(-1), tMax = 8, idx = (t) => { const w = (clamp(t, 0, tMax) / tMax) * all; let a = 0, b = ts.length - 1; while (b - a > 1) { const q = (a + b) >> 1; if (ts[q] <= w) a = q; else b = q; } const f = (w - ts[a]) / Math.max(ts[b] - ts[a], 1e-12); return { x: P[a][0] + (P[b][0] - P[a][0]) * f, y: P[a][1] + (P[b][1] - P[a][1]) * f, z: P[a][2] + (P[b][2] - P[a][2]) * f, a: Math.atan2(P[b][1] - P[a][1], P[b][0] - P[a][0]), s: S[a] }; }, sp = (y) => Math.sqrt(Math.max(2 * g * (h - y / k), 0));
  return like('loop-from', tMax, [mover('A', '', tMax, (t) => { const p = idx(t); return { x: p.x, y: base + p.y }; }, () => ({ x: 0, y: 0 }), { noPath: true, zAt: (t) => idx(t).z, size: { lift: 0, r: big / 2, top: big / 2 } })], {
    backdrop: toy ? 'room' : 'field', mood: 'day', ruler: false, ...(toy ? { room: { home: 'living', x0: x0 - 0.5, x1: out1 + 0.8 } } : {}), box: { xLo: x0 - 0.7 * R, xHi: out1 + 0.4 * R, yLo: toy ? 0.7 : 0, yHi: base + H + 0.35 * R }, cam: { fit: true, frame: 1.14, yaw: 16, pitch: 8, fov: 38, lookY: 0.5, lim: 65, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), paint = K.paint(toy ? 0xf08a24 : 0xd2402f), rail = (dz) => new THREE.CatmullRomCurve3(P.filter((_, i) => i % 3 === 0 || i === P.length - 1).map((p) => new THREE.Vector3(p[0], base + p[1], p[2] + dz))); for (const dz of [-W / 2, W / 2]) c.add(K.mesh(new THREE.TubeGeometry(rail(dz), 420, 0.022 * R, 10), paint));
      const ang = (i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }; for (let i = 0; i < P.length; i += 4) { const t = K.rounded(0.045 * R, 0.022 * R, W, 0.005 * R, toy ? paint : K.M.steel), a = ang(i); t.position.set(P[i][0] + 0.02 * R * Math.sin(a), base + P[i][1] - 0.02 * R * Math.cos(a), P[i][2]); t.rotation.z = a; c.add(t); }
      const lo = toy ? 0.84 : 0, post = (x, y, z) => { const e = y - lo; if (e < 0.03) return; const q = K.mesh(new THREE.CylinderGeometry(0.022 * R, 0.028 * R, e, 16), toy ? K.M.darkWood : K.paint(0xf1f1ec)); q.position.set(x, lo + e / 2, z); c.add(q); }; for (const i of [2, 34, 66, 98, 130, 158]) for (const z of [-W * 0.45, W * 0.45]) post(P[i][0], base + P[i][1] - 0.03 * R, -W * 0.8 + z); for (const s of [-1, 1]) post(s * R * 1.05, base + R, s * W * 1.35); post(out1 * 0.7, base - 0.03 * R, W * 0.8);
      if (toy) c.add(K.bench(x0 - 0.3, out1 + 0.4, 0.84, 1.1)); else c.add(K.country(0, 40, { back: 15, trees: 40, seed: 37 }));
      const f = figureOf(c, O, is), q = new THREE.Group(), s0 = big / Math.max(f.L, f.h); f.o.scale.multiplyScalar(s0); f.o.position.y = 0.03 * R; q.add(f.o); c.add(q); c.live((t, d, now) => { const p = idx(t); q.position.set(p.x, base + p.y, p.z); q.rotation.z = p.a; f.roll?.(p.s / s0); f.spin?.(p.s / s0); f.live?.({ now, act: 'stand' }); });
    },
    forces: (t) => { const p = idx(t), w = sp(p.y); return w > 0.12 * sp(0) ? [arrowAt(p.x - 0.18 * R * Math.sin(p.a), base + p.y + 0.18 * R * Math.cos(p.a), Math.cos(p.a), Math.sin(p.a), (0.25 + (0.7 * w) / sp(0)) * R, only(w, 'm s^-1'), { z: p.z + W * 0.6, hue: 'vel' })] : []; },
    marks: () => [{ x: x0 + 0.1 * R, y: base + H * 0.45, z: 0, label: said('h', h, 'm') }, { x: 0, y: base + R, z: 0, label: said('r', r, 'm'), small: true }, { x: 0, y: base + 2.16 * R, z: 0, label: `at the top ${only(vt, 'm s^-1')}`, small: true, bare: true }],
  });
}

/* ── stood on its legs, or its wheels: the weight down through the middle, a share of it up through each ── */
export function onItsLegs({ things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [m, W, n, p] = ['m', 'W', 'n', 'p'].map((q) => v(q)); if (![m, W, n, p].every((q) => fin(q) && q > 0) || n > 8) return null;
  const is = things[0]?.is || 'table', out = /\b(?:car|lorry|truck|van|bus|tractor|caravan|elephant|horse|cow|giraffe|rhino|hippo|camel|aeroplane|plane)\b/.test(is), size = { L: 2, h: 1.2 }, tMax = 4; let S = size;
  const scene = like('on-its-legs', tMax, [mover('A', '', tMax, () => ({ x: 0, y: 0 }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0.6, r: 1, top: 1.3 } })], {
    backdrop: out ? 'field' : 'room', mood: 'day', ruler: false, ...(out ? {} : { room: { x0: -2.4, x1: 2.4 } }), box: { xLo: -2, xHi: 2, yLo: -0.5, yHi: 2.7 }, cam: { fit: true, frame: 1.1, lean: 0, yaw: 28, pitch: 14, fov: 36, lookY: 0.45, lim: 60 },
    build(c) { const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, is, { kg: m }), s = Math.min(2.2 / f.L, 1.7 / f.h), g = new THREE.Group(); f.o.scale.multiplyScalar(s); g.add(f.o); c.add(g); const bx = new THREE.Box3().setFromObject(f.o), at = bx.getSize(new THREE.Vector3()); S = { L: at.x, W: at.z, h: at.y }; if (out) c.add(K.country(0, 26, { back: 9, trees: 26, seed: 29 })); c.live((t, d, now) => f.live?.({ act: 'stand', now, t })); },
    forces: () => { const a = S.L * (out ? 0.31 : 0.46), z = (S.W || S.L * 0.5) * 0.47, at = n === 2 ? [[-a, 0], [a, 0]] : n === 3 ? [[-a, z], [a, z], [0, -z]] : n === 4 ? [[-a, z], [a, z], [-a, -z], [a, -z]] : Array.from({ length: n }, (_, i) => [-a + (2 * a * Math.floor(i / 2)) / Math.max(1, Math.ceil(n / 2) - 1), i % 2 ? -z : z]); return [...at.map(([x, y], i) => arrowAt(x + (x < 0 ? -0.1 : 0.1), 0.02, 0, 1, 0.5, i < 1 ? said('p', p, 'N') : i < 2 ? only(p, 'N') : '', { z: y + (y < 0 ? -0.06 : 0.12) })), arrowAt(0, S.h + 0.75, 0, -1, 0.7, only(W, 'N'), { z: 0 })]; },
    marks: () => [{ x: 0.1, y: S.h * 0.7, z: S.L * 0.3, label: only(m, 'kg'), small: true }],
  });
  return scene;
}

/* ── two who pull alike, one either side of the way it goes: tugs ahead of a barge, horses on the two banks, two on a sledge's ropes ── */
export function eitherSide({ things, words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [P, th, Rr] = ['P', 'theta', 'R'].map((q) => v(q)); if (![P, th, Rr].every((q) => fin(q) && q > 0)) return null;
  const is = things[0]?.is || 'block', wet = /\b(?:barge|boat|ship|tanker|raft)\b/.test(is), beast = (/\b(horse|pony|donkey|ox|dog|husky|elephant)/.exec(words) || [])[1], bank = wet && !!beast, tug = wet && !beast, a = th * RAD, D = tug ? 15 : bank ? clamp(6 / Math.sin(a), 9, 22) : 2.3, zb = D * Math.sin(a), go = tug || bank ? 5 : 1.1, tMax = 6, nose = wet ? 3.7 : 0.5, w = (go / tMax), X = (t) => w * clamp(t, 0, tMax) - go / 2, len = wet ? 5.2 : 1.25, y1 = wet ? 1.5 : 0.36;
  return like('either-side', tMax, [mover('A', '', tMax, (t) => ({ x: X(t), y: 0 }), () => ({ x: w, y: 0 }), { noPath: true, size: { lift: 0.6, r: wet ? 4 : 0.5, top: wet ? 2.2 : 0.8 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -go / 2 - (wet ? 4.6 : 0.9), xHi: go / 2 + nose + D * Math.cos(a) + (wet ? 2.4 : 0.9), yLo: wet ? -3 : -0.7, yHi: wet ? 4 : 2.1 }, cam: { fit: true, frame: wet ? 1.2 : 1.02, lean: 0, yaw: 14, pitch: wet ? 40 : 34, fov: 36, lookY: 0.4, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), ZB = bank ? zb : 0;
      if (wet) { const half = bank ? ZB - 1 : 26, wt = K.mesh(new THREE.PlaneGeometry(700, 2 * half), new THREE.MeshPhysicalMaterial({ color: 0x3d7f9e, roughness: 0.14, clearcoat: 1 }), false); wt.rotation.x = -Math.PI / 2; wt.position.set(0, 0.03, tug ? -8 : 0); c.add(wt); for (const s of [-1, 1]) if (bank) { const b = K.rounded(700, 0.34, 0.7, 0.08, K.matt(0xcbb489, { roughness: 1 })); b.position.set(0, 0.03, s * (half + 0.3)); c.add(b); const path = K.mesh(new THREE.PlaneGeometry(700, 2.2), K.matt(0xc9ae7c, { roughness: 1 }), false); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.05, s * (ZB + 0.8)); path.receiveShadow = true; c.add(path); } }
      c.add(K.country(0, 60, { back: tug ? 40 : bank ? ZB + 9 : 11, trees: 36, seed: 17 }));
      const f = figureOf(c, O, is), g = new THREE.Group(); if (!wet) f.o.scale.multiplyScalar(1.25 / Math.max(f.L, f.h)); g.add(f.o); c.add(g); c.live((t, d, now) => { g.position.x = X(t); f.live?.({ now }); });
      for (const s of [1, -1]) {
        const h = new THREE.Group(), cd = K.cord(wet ? 0.05 : 0.014), dx = D * Math.cos(a), dz = -s * zb; let q = null, tail = 0;
        if (tug) { const b = riverBoat(THREE, { color: 0xa8322a }); h.add(b.o || b); h.scale.setScalar(0.62); h.rotation.y = s * a; tail = 2.4; } else { q = figureOf(c, O, beast || (/\b(men|man|women|woman|boys?|girls?|children)\b/.exec(words) || [, 'person'])[1].replace(/men$/, 'man').replace(/children/, 'child').replace(/s$/, ''), { second: s < 0 }); h.add(q.o); if (!q.person) h.rotation.y = s * a * 0.4; tail = q.person ? 0.12 : 1.0; }
        c.add(h, cd.o); const at = q ? (q.person ? 1.0 : 1.15) : 0.85, from = wet ? 1.1 : 0.3, k = 1 - tail / D;
        c.live((t, d, now) => { const x = X(t) + nose; h.position.set(x + dx, 0, dz); cd.set({ x, y: from, z: 0 }, { x: x + dx * k, y: at, z: dz * k }); if (q?.person) q.live({ act: t > 0 && t < tMax ? 'walk' : 'stand', dist: X(t) / q.h, now, t }); else { q?.step?.(X(t)); q?.live?.({ now, act: t > 0 && t < tMax ? 'walk' : 'stand', dist: X(t) / (q.h || 1) }); } });
      }
    },
    forces: (t) => { const x = X(t) + nose, r = clamp(Rr / (2 * P), 0.3, 1); return [arrowAt(x, y1, Math.cos(a), 0, len * 0.75, said('P', P, 'N'), { dz: -Math.sin(a) }), arrowAt(x, y1, Math.cos(a), 0, len * 0.75, only(P, 'N'), { dz: Math.sin(a) }), arrowAt(x, y1, 1, 0, len * 2.2 * r, said('R', Rr, 'N'))]; },
    marks: (t) => [{ x: X(t) + nose + len * 0.35, y: y1, z: -len * 0.35 * Math.tan(a / 2), label: T`${n3(th)}°`, small: true, bare: true }],
  });
}
