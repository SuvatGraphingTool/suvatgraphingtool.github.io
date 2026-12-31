// stages-passing3d.js — one thing past another at their own lengths, someone dropping into what drifts by, a dripping tap, a
// ruler on a knife edge, a waterwheel and a coal belt. The numbers are the engine's (js/scene/setups-passing.js).

import { T, num } from '../notation.js';
import { quantityText as said } from './sketch2d.js';
import { modelTrain } from './stages-rail3d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true }), TAU = Math.PI * 2;
const only = (x, u) => said('', x, u).replace(/^[^\d−-]*/, '');
const PERSON = /\b(?:man|woman|boy|girl|person|walker|runner|jogger|farmer|child|sailor)\b/, RAIL = /\btrain|tram\b/;

/** the ones the course engine has a stage for */
export function passingCourse(res, words) {
  const v = (s) => (res.values || []).find((q) => q.sym === s && fin(q.value))?.value, is = res.things?.[0]?.is || 'stone', g = v('g') || 9.8, well = /\bwell\b|shaft/.test(words), from = /\b(cliff|bridge|tower|building|window|roof|balcony|helicopter|hot air balloon|balloon)\b/.exec(words)?.[1], wet = /\b(?:sea|water|river|lake)\b/.test(words);
  const place = (h) => (well ? [{ piece: 'well', depth: h }] : from && !/helicopter|balloon/.test(from) ? [{ piece: 'cliff', height: h, is: from }, wet ? { piece: 'water' } : { piece: 'ground', is: 'grass' }] : [{ piece: 'ground', is: 'grass' }]), at = (h) => (well ? { at: 'well.top' } : from && !/helicopter|balloon/.test(from) ? { at: 'cliff.edge' } : { air: h });
  if (res.setup === 'thrown_down') return { g, course: place(v('h')), things: [{ id: is, is, start: at(v('h')), launch: { speed: v('u'), dir: 'down' } }], asks: [{ q: 'speed', thing: is, at: 'lands' }] };
  if (/^(?:fall_apart|drop_gap)$/.test(res.setup) && !/drop of water/.test(is)) { const h = res.setup === 'drop_gap' ? v('s1') : +(v('s1') * 1.12).toPrecision(6), ids = [`first ${is}`, `second ${is}`]; return { g, course: place(h), things: ids.map((id, i) => ({ id, is, start: { ...at(h), ...(i ? { when: v('w') } : {}) } })), asks: [{ q: 'time', thing: ids[0], at: 'lands' }] }; }
  return null;
}
export const passingEnd = (res) => (/^(?:fall_apart|drop_gap)$/.test(res.setup) ? (res.values || []).find((q) => q.sym === 't1')?.value : null);
export function passingMarks(out, res) {
  if (!/^(?:fall_apart|drop_gap)$/.test(res.setup) || out.bodies.length < 2) return out; const v = (s) => (res.values || []).find((q) => q.sym === s && fin(q.value))?.value, [a, b] = out.bodies, t1 = v('t1'), old = out.scene.marks, was = out.scene.forces, B = out.scene.box, w = Math.max(0.6, (B.xHi - B.xLo) * 0.08);
  out.scene.forces = (t) => { const p = a.pos(t), q = b.pos(t), x = Math.max(p.x, q.x) + w; return [...(was?.(t) || []), ...(q.y - p.y > 0.04 * v('s1') ? [{ x, y: q.y, z: 0, dx: 0, dy: p.y - q.y, dz: 0, label: '', hue: 'disp' }] : [])]; };
  out.scene.marks = (t) => { const p = a.pos(t), q = b.pos(t); return [...(old?.(t) || []), ...(t >= t1 - 1e-6 ? [{ x: Math.max(p.x, q.x) + w, y: (p.y + q.y) / 2, z: 0, label: said('d', v('d'), 'm') }] : [])]; };
  return out;
}

/* ── one past another, each as long as it is told to be on one scale along the road or the line ── */
export function onePastAnother({ res, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [L1, L2, u1, u2, time] = ['L1', 'L2', 'u1', 'u2', 't'].map((q) => v(q) || 0), against = res.setup === 'passes_other_way'; if (!(L1 + L2 > 0) || !(u1 > 0) || !(time > 0)) return null;
  const s2 = against ? -1 : 1, isA = things[0]?.is || 'train', isB = things[1]?.is || 'man';
  // (seen by somebody keeping up with the second of them, so that the whole of the passing is close to: the ground goes by at
  // that one's own speed. The front of the first starts level with the back of the second; or front to front, going opposite ways)
  const D = L1 + L2, k = 12.5 / (D + L1), X = (x) => (x - (D - L1) / 2) * k, tMax = 7, at = (t) => (time * clamp(t, 0, tMax - 0.5)) / (tMax - 0.5), gone = (t) => (((t === undefined ? 0 : at(t)) / time) * D), slid = (t) => -s2 * u2 * at(t) * k;
  const fa = (t) => X(gone(t)), fb = () => X(against ? 0 : L2), rail = RAIL.test(isA) || RAIL.test(isB), l1 = L1 * k, l2 = L2 * k, H = rail ? clamp(Math.max(RAIL.test(isA) ? l1 : 0, RAIL.test(isB) ? l2 : 0) * 0.2, 0.8, 1.5) : 1, near = !RAIL.test(isA) && L1 < L2, zA = near ? -0.85 : 0.85, zB = near ? 0.85 : -0.95, both = RAIL.test(isA) && RAIL.test(isB);
  return like('one-past-another', tMax, [mover('A', '', tMax, (t) => ({ x: fa(t) - l1 / 2, y: 0.1 }), () => ({ x: u1, y: 0 }), { zAt: () => zB, noPath: true, size: { lift: 0.6, r: 0.6, top: 1.2 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -6.9, xHi: 7.6, yLo: 0, yHi: 3.4 }, cam: { fit: true, frame: 1.03, lean: 0, yaw: 8, pitch: 14, fov: 36, lookY: 0.35, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), land = new THREE.Group(), step = 2.8; c.add(land); const slab = (x0, x1, y0, y1, z0, z1, m, up = c) => { const q = K.rounded(x1 - x0, y1 - y0, z1 - z0, 0.01, m); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); q.receiveShadow = true; up.add(q); }, w = H * 0.72;
      const track = (z) => { slab(-34, 34, -0.02, 0.05, z - w, z + w, K.matt(0xb5aa98, { roughness: 1 })); const n = 200, sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.05, w * 1.35), K.M.darkWood, n), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) sl.setMatrixAt(i, M.makeTranslation((i - n / 2) * 0.28, 0.07, z)); land.add(sl); for (const e of [-1, 1]) slab(-34, 34, 0.09, 0.13, z + e * w * 0.4 - 0.015, z + e * w * 0.4 + 0.015, K.M.steel); };
      const road = (z, d) => slab(-34, 34, -0.02, 0.035, z - d, z + d, PERSON.test(isB) && rail ? K.matt(0xd9c9a4, { roughness: 1 }) : K.matt(0x55595f, { roughness: 1 }));
      if (rail) { track(zB); if (both) track(zA); else road(zA, 0.5); } else { road(0, 1.7); for (let i = 0; i < 24; i++) slab(-33 + i * 2.8, -31.8 + i * 2.8, 0.036, 0.04, -0.05, 0.05, K.paint(0xf4f1ea), land); }
      // (what stands beside the way, going by: posts, and trees that come round again)
      const rnd = K.rng(43), leaf = [0x4d8a3c, 0x5f9a45, 0x3f7a3a].map((q) => K.matt(q, { roughness: 0.95, flatShading: true })), wide = 44, by = Array.from({ length: 22 }, (_, i) => { const g = new THREE.Group(), h = 1.7 + 1.3 * rnd(), tk = K.mesh(new THREE.CylinderGeometry(0.07, 0.11, h * 0.55, 9), K.M.darkWood); tk.position.y = h * 0.27; g.add(tk); for (let j = 0; j < 4; j++) { const b = K.mesh(new THREE.IcosahedronGeometry(h * (0.24 + 0.12 * rnd()), 1), leaf[(i + j) % 3]); b.position.set((rnd() - 0.5) * 0.6, h * (0.58 + 0.3 * rnd()), (rnd() - 0.5) * 0.6); g.add(b); } g.position.z = -3.6 - 4.5 * rnd(); g.userData.x = -wide / 2 + (i * wide) / 22 + rnd(); c.add(g); return g; });
      const put = (is, l, z, way) => {
        const g = new THREE.Group(); g.position.z = z; c.add(g);
        if (RAIL.test(is)) { const tr = modelTrain(K, THREE, l, H); tr.g.position.y = 0.13; if (way < 0) g.rotation.y = Math.PI; g.add(tr.g); return (x, t, now, s) => { g.position.x = x; tr.roll((s === undefined ? x - slid(t) : -s) * way); }; }
        const f = figureOf(c, O, is), s = l > 0 ? l / f.L : f.person ? 1.15 / f.h : 1.5 / Math.max(f.L, f.h); f.o.scale.multiplyScalar(s); if (l > 0 && f.h * s > 1.7) f.o.scale.y *= 1.7 / (f.h * s); const h = new THREE.Group(); h.add(f.o); h.position.x = l > 0 ? -l / 2 : 0; g.add(h); g.position.y = 0.04; if (way < 0) g.rotation.y = Math.PI;
        return (x, t, now, s) => { const gone1 = Math.abs(s === undefined ? x - slid(t) : s); g.position.x = x; if (f.person) f.live?.({ act: t > 0 && t < tMax - 0.5 ? (/runner|jogger/.test(is) ? 'run' : 'walk') : 'stand', now, t, dist: t, s: t * 1.4 }); else { f.step?.(gone1); f.live?.({ act: 'run', dist: gone1, now }); } };
      };
      const a = put(isA, l1, zB, 1), b = put(isB, l2, zA, s2);
      c.add(K.country(0, 30, { back: 24, trees: 26, seed: 41 })); c.live((t, d, now) => { const s = slid(t); land.position.x = s % (rail ? 0.28 : step); for (const g of by) g.position.x = ((((g.userData.x + s + wide / 2) % wide) + wide) % wide) - wide / 2; a(fa(t), t, now); b(fb(t), t, now, s); });
    },
    forces: (t) => { const y1 = (RAIL.test(isA) ? 0.13 + H * 0.6 : 0.8), y2 = (RAIL.test(isB) ? 0.13 + H * 0.6 : 0.8), big = Math.max(u1, u2); return [arrowAt(fa(t) + 0.1, y1, 1, 0, 0.5 + (1.3 * u1) / big, only(u1, 'm s^-1'), { z: zB, hue: 'vel' }), arrowAt(fb(t) + s2 * (l2 ? 0.1 : 0.3), y2, s2, 0, 0.5 + (1.3 * u2) / big, only(u2, 'm s^-1'), { z: zA + (both ? w0(H) : 0), hue: 'vel' })]; },
    marks: (t) => [...(L1 ? [{ x: fa(t) - l1 / 2, y: near ? 0.05 : 0.25 + (RAIL.test(isA) ? H : 1.6), z: near ? zB + 0.9 : zB, label: `${isA} ${only(L1, 'm')}`, small: true }] : []), ...(L2 ? [{ x: fb(t) - (s2 * l2) / 2, y: near ? 1.95 : 0.05, z: near ? zA : zA + 0.9, label: `${isB} ${only(L2, 'm')}`, small: true }] : []), ...(t >= tMax - 0.5 ? [{ x: 0, y: 3.1, z: zB, label: `clear after ${only(time, 's')}`, bare: true }] : [])],
  });
}
const w0 = (h) => h * 0.4;

/* ── what comes straight down onto something moving: it is carried along, and the two go slower than the one did ── */
export function dropsOnto({ things, words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [M, m, u, w] = ['M', 'm', 'u', 'v'].map((q) => v(q)); if (![M, m, u, w].every((q) => fin(q) && q > 0)) return null;
  const isA = things[0]?.is || 'trolley', isB = things[1]?.is || 'box', wet = /\b(?:boat|raft|canoe|dinghy|punt|barge)\b/.test(isA), many = /^(?:sand|coal|gravel|water|rain|snow)$/.test(isB), tMax = 5, t1 = 2.4, V = 1.1, x0 = -V * t1, x = (t) => (t < t1 ? x0 + V * t : ((V * w) / u) * (clamp(t, 0, tMax) - t1)), deck = wet ? 0.42 : 0.62, top = 2.6, fall = 0.62, y = (t) => (t < t1 - fall ? top : t < t1 ? top - (top - deck) * ((t - t1 + fall) / fall) ** 2 : deck);
  return like('drops-onto', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: 0 }), () => ({ x: u, y: 0 }), { noPath: true, size: { lift: 0.4, r: 1.1, top: 1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -3.3, xHi: 4, yLo: 0, yHi: 3.5 }, cam: { fit: true, frame: 1.05, lean: 0, yaw: 12, pitch: 11, fov: 36, lookY: 0.4, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), g = new THREE.Group(), box = (a, b, d, X, Y, Z, q) => { const o = K.rounded(a, b, d, Math.min(a, b, d) * 0.18, q); o.position.set(X, Y, Z); return o; }, wheels = [];
      if (wet) {
        const wt = K.mesh(new THREE.PlaneGeometry(120, 9), new THREE.MeshPhysicalMaterial({ color: 0x3a86a3, roughness: 0.16, clearcoat: 1 }), false); wt.rotation.x = -Math.PI / 2; wt.position.set(0, 0.03, 0.6); wt.receiveShadow = true; c.add(wt); for (const [z, q] of [[-4.1, 0x86ad63], [5.4, 0x8fb56a]]) c.add(box(120, 0.3, 0.8, 0, 0.02, z, K.matt(0xc9b184, { roughness: 1 }))) && q;
        if (/raft/.test(isA)) for (let i = 0; i < 7; i++) { const lg = K.mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.4, 14).rotateZ(Math.PI / 2), K.M.oak); lg.position.set(0, 0.16, -0.78 + i * 0.26); g.add(lg); }
        else { const s = new THREE.Shape([[-1.25, 0.5], [-1.05, 0], [0.95, 0], [1.5, 0.58]].map((p) => new THREE.Vector2(...p))); for (const z of [-0.52, 0.46]) { const q = K.mesh(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), K.paint(0x2f6fa3)); q.position.set(0, 0.02, z); g.add(q); } g.add(box(2.1, 0.06, 1, -0.05, 0.14, 0, K.M.oak), box(0.06, 0.5, 1, -1.14, 0.27, 0, K.paint(0x2f6fa3)), box(0.24, 0.05, 1, -0.55, 0.36, 0, K.M.oak), box(0.24, 0.05, 1, 0.75, 0.36, 0, K.M.oak)); }
        // a jetty for it to pass under, back from the water's edge
        const J = K.M.darkWood; c.add(box(1.6, 0.12, 4.6, 0, top - 0.09, -2.5, K.M.oak)); for (const X of [-0.7, 0.7]) for (const z of [-4.5, -2.7, -0.9]) c.add(box(0.14, top, 0.14, X, top / 2 - 0.1, z, J));
      } else {
        g.add(box(2.2, 0.1, 1.1, 0, 0.55, 0, K.M.oak), box(2.2, 0.08, 0.12, 0, 0.46, 0.42, K.M.steel), box(2.2, 0.08, 0.12, 0, 0.46, -0.42, K.M.steel)); if (many || /truck|wagon|lorry|trailer|cart/.test(isA)) { const p = K.paint(0x2f6fa3); g.add(box(2.2, 0.62, 0.06, 0, 0.9, -0.53, p), box(2.2, 0.3, 0.06, 0, 0.74, 0.53, p), box(0.06, 0.62, 1.1, -1.08, 0.9, 0, p), box(0.06, 0.62, 1.1, 1.08, 0.9, 0, p)); }
        for (const X of [-0.75, 0.75]) for (const z of [-0.48, 0.48]) { const q = K.mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 26).rotateX(Math.PI / 2), K.matt(0x2a2e33)), h = box(0.3, 0.05, 0.12, 0, 0, 0, K.M.steel); q.position.set(X, 0.24, z); q.add(h); g.add(q); wheels.push(q); }
        c.add(box(60, 0.06, 2.6, 0, -0.01, 0, K.matt(0xcfc9be, { roughness: 1 })));
      }
      c.add(g, K.country(0, 30, { back: wet ? 15 : 9, trees: 28, seed: 57 }));
      let f = null; const h = new THREE.Group(), bits = []; if (many) { const q = K.matt({ sand: 0xdcbf86, coal: 0x2b2b30, gravel: 0x9a958c, water: 0x6db7d6, rain: 0x6db7d6, snow: 0xf4f8fc }[isB], { roughness: 0.9 }), rnd = K.rng(7), heap = K.mesh(new THREE.SphereGeometry(1, 30, 12, 0, TAU, 0, Math.PI / 2), q); heap.position.y = 0.6; heap.scale.set(0.95, 0.01, 0.45); g.add(heap); for (let i = 0; i < 90; i++) { const b = K.mesh(new THREE.SphereGeometry(0.035 + 0.03 * rnd(), 8, 6), q); b.userData = { d: rnd() * 1.6, x: (rnd() - 0.5) * 1.3, z: (rnd() - 0.5) * 0.7 }; c.add(b); bits.push(b); } bits.heap = heap; }
      else { f = figureOf(c, O, isB, { kg: m }); f.o.scale.multiplyScalar(f.person ? 0.78 : clamp(0.62 / Math.max(f.L, f.h), 0.05, 6)); h.add(f.o); c.add(h); }
      c.live((t, d, now) => {
        const X = x(t); g.position.set(X, wet ? 0.02 * Math.sin((now || 0) / 500) - (t > t1 ? 0.05 : 0) : 0, 0); for (const q of wheels) q.rotation.z = -X / 0.24;
        if (f) { h.position.set(t < t1 ? 0 : X, y(t), 0); f.live?.({ act: 'stand', now, t }); }
        for (const b of bits) { const s = t - (t1 - 0.8) - b.userData.d, e = s / 0.55; b.visible = s > 0 && e < 1; b.position.set((t < t1 ? 0 : X) + b.userData.x, 3.6 - 2.8 * e * e, b.userData.z); } if (bits.heap) bits.heap.scale.y = 0.01 + 0.34 * clamp((t - t1 + 0.3) / 1.6, 0, 1);
      });
    },
    forces: (t) => { const s = t < t1 ? u : w; return many && t > t1 && t < t1 + 1.6 ? [] : [arrowAt(x(t) + 1.55, wet ? 0.5 : 0.62, 1, 0, 0.4 + (1.1 * s) / u, said(t < t1 ? 'u' : 'v', s, 'm s^-1'), { z: 0, hue: 'vel' })]; },
    marks: (t) => [{ x: x(t) - 0.6, y: 0.3, z: 0.6, label: only(M, 'kg'), small: true }, { x: (t < t1 ? 0 : x(t)) - 0.25, y: many ? (t < t1 ? 3.6 : 1.1) : y(t) + 0.5, z: 0.3, label: only(m, 'kg'), small: true }],
  });
}

/* ── a tap that drips: each drop where it is, at the moment the question asks about ── */
export function dripping({ res, v, like, mover }) {
  const [w, t1, s1, s2, d] = ['w', 't1', 's1', 's2', 'd'].map((q) => v(q)), g0 = v('g') || 9.8; if (![w, t1, s1, s2, d].every((q) => fin(q) && q >= 0)) return null;
  const k = 1.75 / s1, slow = clamp(4 / t1, 1, 5), tMax = t1 * slow + 1.2, at = (t) => Math.min(t / slow, t1), Y = 2.35, y = (t, i) => { const q = at(t) - i * w; return q <= 0 ? Y : Y - 0.5 * g0 * q * q * k; }, n = Math.round(t1 / w - 1e-6) + 1, own = (res.answers || []).some((q) => q.ask?.sym === 's1');
  return like('dripping', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t, 0) }), (t) => ({ x: 0, y: -g0 * at(t) }), { noPath: true, size: { lift: 0, r: 0.06, top: 0.06 } })], {
    backdrop: 'room', mood: 'day', ruler: false, room: { x0: -2, x1: 2 }, box: { xLo: -1.15, xHi: 1.25, yLo: 0.2, yHi: 2.75 }, cam: { fit: true, frame: 1.04, lean: 0, yaw: 10, pitch: 4, fov: 36, lookY: 0.5, lim: 40 },
    build(c) {
      const { P: K, THREE } = c, tube = (pts, r) => K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 18), K.M.steel), wall = K.rounded(1.5, 2.9, 0.08, 0.01, K.matt(0xdfe9ec, { roughness: 0.5 })); wall.position.set(0, 1.45, -0.55); c.add(wall);
      const line = K.matt(0xb9c8cd); for (let i = 1; i < 9; i++) { const q = K.rounded(1.5, 0.008, 0.004, 0.001, line); q.position.set(0, i * 0.32, -0.508); c.add(q); } for (let i = 0; i < 5; i++) { const q = K.rounded(0.008, 2.9, 0.004, 0.001, line); q.position.set(-0.64 + i * 0.32, 1.45, -0.508); c.add(q); }
      c.add(tube([[0, Y + 0.16, -0.52], [0, Y + 0.17, -0.3], [0, Y + 0.17, -0.1], [0, Y + 0.13, -0.01], [0, Y + 0.05, 0]], 0.045)); const cross = K.rounded(0.24, 0.035, 0.035, 0.012, K.M.brass), stem = K.mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 14), K.M.steel); stem.position.set(0, Y + 0.26, -0.26); cross.position.set(0, Y + 0.33, -0.26); c.add(stem, cross);
      const sink = K.rounded(1.1, 0.34, 0.8, 0.05, K.matt(0xf6f7f8, { roughness: 0.25 })), in1 = K.rounded(0.92, 0.02, 0.62, 0.01, K.matt(0xcfdce2, { roughness: 0.2 })); sink.position.set(0, 0.2, 0); in1.position.set(0, 0.375, 0); c.add(sink, in1);
      const m = new THREE.MeshPhysicalMaterial({ color: 0x2f8fd0, roughness: 0.08, clearcoat: 1 }), one = (i) => { const q = new THREE.Group(), a = K.mesh(new THREE.SphereGeometry(0.05, 22, 16), m), b = K.mesh(new THREE.ConeGeometry(0.043, 0.09, 22), m); b.position.y = 0.06; q.add(a, b); c.add(q); return q; }, ds = Array.from({ length: n }, (_, i) => one(i)); c.live((t) => ds.forEach((q, i) => { const s = at(t) - i * w; q.visible = s > -w * 0.8; q.position.set(0, y(t, i), 0); q.scale.setScalar(s < 0 ? clamp(1 + s / (w * 0.8), 0.05, 1) : 1); }));
    },
    forces: (t) => { const a = y(t, 0), b = y(t, 1); return own ? (Y - a > 0.08 ? [{ x: 0.3, y: Y, z: 0, dx: 0, dy: a - Y, dz: 0, label: '', hue: 'disp' }] : []) : b - a > 0.06 ? [{ x: 0.3, y: b, z: 0, dx: 0, dy: a - b, dz: 0, label: '', hue: 'disp' }] : []; },
    marks: (t) => (at(t) < t1 - 1e-9 ? [] : [{ x: 0.3, y: own ? (Y + y(t, 0)) / 2 : (y(t, 0) + y(t, 1)) / 2, z: 0, label: own ? only(s1, 'm') : said('d', d, 'm') }, ...['first', 'second', 'third', 'fourth', 'fifth'].slice(0, n).map((q, i) => ({ x: -0.08, y: y(t, i), z: 0, label: q, small: true, bare: true, left: true }))]),
  });
}

/* ── a metre rule on a knife edge, its marks to be read, a mass hung from one of them ── */
export function metreRule({ v, like, mover, arrowAt }) {
  const [m, M, p, x] = ['m', 'M', 'p', 'x'].map((q) => v(q)); if (![m, M, p, x].every((q) => fin(q) && q >= 0)) return null;
  const l = 3.6, X = (q) => (q - p) * l, y = 1.35, big = Math.max(m, M), len = (q) => 0.22 + (0.42 * q) / big, tMax = 4, cm = (q) => `${n3(q * 100)} cm`, mass = (q) => only(q < 1 ? q * 1000 : q, q < 1 ? 'g' : 'kg');
  return like('metre-rule', tMax, [mover('A', '', tMax, () => ({ x: X(0.5), y }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.3, top: 0.1 } })], {
    backdrop: 'room', mood: 'day', ruler: false, room: { x0: X(0) - 1.4, x1: X(1) + 1.4 }, box: { xLo: X(0) - 0.25, xHi: X(1) + 0.25, yLo: 0.15, yHi: y + 0.85 }, cam: { fit: true, frame: 1.06, lean: 0, yaw: 8, pitch: 9, fov: 36, lookY: 0.5, lim: 40 },
    build(c) {
      const { P: K, THREE } = c, arm = new THREE.Group(), rule = K.rounded(l, 0.16, 0.05, 0.008, K.matt(0xe9c46a, { roughness: 0.6 })), ink = new THREE.MeshBasicMaterial({ color: 0x2a2f36 }); rule.position.x = X(0.5); arm.add(rule);
      const T1 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.004, 1, 0.002), ink, 101), Q = new THREE.Matrix4(); for (let i = 0; i <= 100; i++) { const h = i % 10 === 0 ? 0.08 : i % 5 === 0 ? 0.055 : 0.032; Q.makeScale(i % 10 ? 1 : 1.8, h, 1); Q.setPosition(X(i / 100) + (i === 0 ? 0.006 : i === 100 ? -0.006 : 0), 0.08 - h / 2, 0.0265); T1.setMatrixAt(i, Q); } arm.add(T1);
      const sh = new THREE.Shape([[-0.17, 0], [0.17, 0], [0.01, 0.34], [-0.01, 0.34]].map((q) => new THREE.Vector2(...q))), kn = K.mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), K.paint(0xc8322c)), st = K.rounded(0.6, y - 0.08 - 0.34, 0.5, 0.02, K.M.darkWood); kn.position.set(0, y - 0.42, -0.15); st.position.y = (y - 0.42) / 2; c.add(kn, st);
      const h = new THREE.Group(), cord = K.mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.4, 8), K.M.cord), loop = K.mesh(new THREE.TorusGeometry(0.1, 0.007, 8, 30).rotateY(Math.PI / 2), K.M.cord), n = 4; cord.position.y = -0.28; h.add(cord, loop); const s = clamp(0.62 + 0.38 * Math.cbrt(M / Math.max(m, M)), 0.6, 1); for (let i = 0; i < n; i++) { const d = K.mesh(new THREE.CylinderGeometry(0.11 * s, 0.11 * s, 0.05, 34), K.M.brass); d.position.y = -0.5 - i * 0.058; h.add(d); } h.position.x = X(x); arm.add(h); arm.position.y = y; c.add(arm);
      c.live((t) => { const e = t < 3 ? 0.035 * Math.sin(3 * t) * Math.exp(-1.1 * t) : 0; arm.rotation.z = e; h.rotation.z = -e; });
    },
    forces: () => [arrowAt(X(0.5), y - 0.08, 0, -1, len(m), '', { z: 0.06 }), arrowAt(X(x), y - 0.76, 0, -1, len(M) * 0.7, '', { z: 0.06 }), arrowAt(0, y + 0.1, 0, 1, 0.5, 'R', { z: 0.06 })],
    marks: () => [{ x: X(0.5), y: y - 0.1 - len(m), z: 0.06, label: `rule ${mass(m)}`, small: true }, { x: X(x) + 0.1, y: y - 0.6, z: 0.1, label: mass(M), small: true }, { x: X(p) + 0.06, y: y + 0.06, z: 0.03, label: cm(p), small: true, bare: true }, { x: X(x), y: y + 0.1, z: 0.03, label: cm(x), small: true, bare: true }, { x: X(0.5), y: y + 0.1, z: 0.03, label: '50 cm', small: true, bare: true }],
  });
}

/* ── water or coal lifted all day long: a wheel of buckets out of a stream, or a belt up to a hopper ── */
export function liftedAllDay({ words, v, like, mover, arrowAt }) {
  const [m, h, P] = ['m', 'h', 'P'].map((q) => v(q)); if (![m, h].every((q) => fin(q) && q > 0)) return null; const wheel = /water ?wheel/.test(words); if (!wheel && !/conveyor|escalator|belt/.test(words)) return null;
  const R = 1.45, cy = 1.55, tMax = 6, H = 2.7, run = 4.2, a = Math.atan2(H, run), Lb = Math.hypot(H, run), stuff = /\b(coal|sand|gravel|grain|parcels|boxes|stone|earth|ore)\b/.exec(words)?.[1] || (wheel ? 'water' : 'coal');
  return like('lifted-all-day', tMax, [mover('A', '', tMax, () => ({ x: 0, y: 1 }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0.5, r: 0.5, top: 1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: wheel ? { xLo: -2.7, xHi: 3, yLo: 0, yHi: 3.7 } : { xLo: -3.5, xHi: 4.1, yLo: 0, yHi: 3.6 }, cam: { fit: true, frame: 1.05, lean: 0, yaw: 14, pitch: 9, fov: 36, lookY: 0.45, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, box = (A, B, D, x, y, z, q, up = c) => { const o = K.rounded(A, B, D, Math.min(A, B, D) * 0.15, q); o.position.set(x, y, z); up.add(o); return o; }, water = new THREE.MeshPhysicalMaterial({ color: 0x3a86a3, roughness: 0.14, clearcoat: 1 }); c.add(K.country(0, 30, { back: 10, trees: 30, seed: 65 }));
      if (wheel) {
        const st = K.mesh(new THREE.PlaneGeometry(90, 3), water, false); st.rotation.x = -Math.PI / 2; st.position.set(0, 0.06, 0); st.receiveShadow = true; c.add(st); for (const z of [-1.75, 1.75]) box(90, 0.24, 0.6, 0, 0.02, z, K.matt(0xc9b184, { roughness: 1 }));
        const g = new THREE.Group(), n = 12, bk = []; g.position.set(0, cy, 0); c.add(g); for (const z of [-0.34, 0.34]) { const r = K.mesh(new THREE.TorusGeometry(R, 0.05, 12, 70), K.M.darkWood); r.position.z = z; g.add(r); for (let i = 0; i < n / 2; i++) { const s = box(R * 2, 0.07, 0.05, 0, 0, z, K.M.oak, g); s.rotation.z = (i * TAU) / n; } } const ax = K.mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.3, 20).rotateX(Math.PI / 2), K.M.steel); g.add(ax);
        for (let i = 0; i < n; i++) { const b = new THREE.Group(); box(0.4, 0.04, 0.6, 0, -0.14, 0, K.M.oak, b); box(0.04, 0.28, 0.6, -0.19, 0, 0, K.M.oak, b); box(0.04, 0.28, 0.6, 0.19, 0, 0, K.M.oak, b); for (const z of [-0.29, 0.29]) box(0.4, 0.28, 0.04, 0, 0, z, K.M.oak, b); const w = box(0.34, 0.03, 0.54, 0, 0.07, 0, water, b); g.add(b); bk.push([b, w, (i * TAU) / n]); }
        for (const z of [-0.62, 0.62]) for (const s of [-1, 1]) { const q = box(0.12, Math.hypot(cy, 0.7), 0.12, s * 0.35, cy / 2, z, K.M.darkWood); q.rotation.z = s * Math.atan2(0.7, cy); } box(1.9, 0.08, 0.5, 2, cy + R * 0.72, 0, K.M.oak); box(1.9, 0.2, 0.05, 2, cy + R * 0.72 + 0.1, -0.24, K.M.oak); box(1.9, 0.2, 0.05, 2, cy + R * 0.72 + 0.1, 0.24, K.M.oak); box(1.9, 0.03, 0.42, 2, cy + R * 0.72 + 0.1, 0, water); box(0.12, cy + R * 0.7, 0.12, 2.7, (cy + R * 0.7) / 2, 0, K.M.darkWood);
        c.live((t) => { const w = -0.9 * t; g.rotation.z = w; for (const [b, q, th] of bk) { const A = th + 0; b.position.set(R * Math.cos(A), R * Math.sin(A), 0); b.rotation.z = -w; const now = Math.atan2(Math.sin(A + w), Math.cos(A + w)); q.visible = now > 0.55 || now < -1.2; } });
      } else {
        const bt = new THREE.Group(); bt.position.set(-2.1, 0.45, 0); bt.rotation.z = a; c.add(bt); box(Lb, 0.05, 0.8, Lb / 2, 0.14, 0, K.matt(0x2c2f33), bt); box(Lb, 0.05, 0.8, Lb / 2, -0.14, 0, K.matt(0x2c2f33), bt); for (const z of [-0.44, 0.44]) box(Lb, 0.12, 0.05, Lb / 2, 0, z, K.paint(0xe0a020), bt); const ro = []; for (let i = 0; i <= 8; i++) { const q = K.mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.82, 22).rotateX(Math.PI / 2), K.M.steel); q.position.x = (i * Lb) / 8; bt.add(q); ro.push(q); }
        for (const u of [0.3, 0.62, 0.92]) for (const z of [-0.42, 0.42]) { const y = 0.45 + u * H - 0.1; box(0.09, y, 0.09, -2.1 + u * run, y / 2, z, K.M.steel); } const q = K.matt({ coal: 0x25262b, sand: 0xdcbf86, gravel: 0x9a958c, grain: 0xe2b95a, earth: 0x7a5a3c, parcels: 0xc99a62, boxes: 0xc99a62 }[stuff] ?? 0x8c867c, { roughness: 0.85, flatShading: true }), rnd = K.rng(5), lumps = Array.from({ length: 44 }, () => { const o = K.mesh(/parcels|boxes/.test(stuff) ? new THREE.BoxGeometry(0.24, 0.2, 0.24) : new THREE.IcosahedronGeometry(0.08 + 0.05 * rnd(), 0), q); o.userData = { u: rnd(), z: (rnd() - 0.5) * 0.5, y: 0.24 + rnd() * 0.08 }; bt.add(o); return o; });
        box(1.2, 1.5, 1.2, 2.75, 1.9, 0, K.paint(0x4b6b7d)); box(1.3, 0.06, 1.3, 2.75, 2.66, 0, K.paint(0x3c5666)); for (const x of [2.25, 3.25]) for (const z of [-0.5, 0.5]) box(0.09, 1.2, 0.09, x, 0.6, z, K.M.steel); const heap = K.mesh(new THREE.ConeGeometry(0.8, 0.6, 9), q); heap.position.set(-2.6, 0.3, 0); c.add(heap);
        c.live((t) => { for (const o of lumps) { const u = (o.userData.u + t * 0.16) % 1; o.position.set(u * Lb, o.userData.y, o.userData.z); } for (const r of ro) r.rotation.y = 0; });
      }
    },
    forces: () => [{ x: wheel ? -2.15 : -2.75, y: wheel ? 0.1 : 0.45, z: 0.5, dx: 0, dy: wheel ? cy + R * 0.72 : H, dz: 0, label: '', hue: 'disp' }],
    marks: () => [{ x: wheel ? -2.15 : -2.75, y: wheel ? 1.4 : 1.8, z: 0.5, label: only(h, 'm'), small: true }, { x: wheel ? 0 : 0.2, y: wheel ? cy + R + 0.3 : 2.45, z: 0, label: `${only(m, 'kg')} of ${stuff}${fin(v('t')) ? ` in ${only(v('t'), 's')}` : ''}`, small: true }, ...(fin(P) ? [{ x: wheel ? 1.6 : 1.1, y: 0.9, z: 0.8, label: said('P', P, 'W') }] : [])],
  });
}
