// stages-wide3d.js — the stages of js/scene/setups-wide.js: blocks in a line on a bench, joined by their strings; a plank
// out over the edge of a flat roof and whoever walks along it. As js/render/stages-line3d.js: every number shown is the
// sketch's; what the question leaves out is chosen and not written.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const n3 = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true }), said = (s, x, u) => quantityText(s, x, u), INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

/* ── three blocks on a smooth bench, a string between each and the next, the first one pulled ── */
export function inLine({ v, like, mover, arrowAt }) {
  const ms = [v('m', 'A') ?? v('m1'), v('m2'), v('m3')], P = v('P'), a = v('a'), T1 = v('T1'), T2 = v('T2'); if (![...ms, P, a, T1, T2].every(fin)) return null;
  const top = 0.9, big = Math.max(...ms), S = ms.map((m) => 0.13 + 0.17 * Math.cbrt(m / big)), gap = 0.34, x0 = [0, 0, 0]; x0[1] = x0[0] - S[0] / 2 - gap - S[1] / 2; x0[2] = x0[1] - S[1] / 2 - gap - S[2] / 2; const tMax = 4, k = 0.75 / (0.5 * a * tMax * tMax), s = (t) => 0.5 * a * clamp(t, 0, tMax) ** 2 * k, F = Math.max(P, T1, T2), len = (f) => 0.09 + 0.22 * (f / F), y = (i) => top + S[i] / 2;
  const lo = x0[2] - S[2] / 2 - 0.25, hi = S[0] / 2 + 0.75 + 0.55;
  return like('in_line', tMax, [0, 1, 2].map((i) => mover('ABC'[i], '', tMax, (t) => ({ x: x0[i] + s(t), y: top }), (t) => ({ x: a * t, y: 0 }), { second: i > 0, size: { lift: S[i] / 2, r: S[i] / 2, top: S[i] } })), {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { x0: lo - 1.8, x1: hi + 1.8 }, box: { xLo: lo, xHi: hi, yLo: top - 0.16, yHi: top + 0.62 }, cam: { fit: true, frame: 1.08, yaw: 14, pitch: 12, fov: 34, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c; c.add(K.bench(lo - 0.6, hi + 0.6, top, 0.8)); const col = [0xc8322c, 0x2c6fa3, 0xe0a02c], bs = S.map((d, i) => { const b = K.rounded(d, d, d, d * 0.05, K.paint(col[i])); c.add(b); for (const q of [-1, 1]) { const e = K.mesh(new THREE.TorusGeometry(0.012, 0.004, 8, 18).rotateY(Math.PI / 2), K.M.steel); e.position.x = q * (d / 2 + 0.008); b.add(e); } return b; });
      const cds = [0, 1, 2].map(() => K.cord(0.0045)); c.add(...cds.map((q) => q.o)); c.live((t) => { bs.forEach((b, i) => b.position.set(x0[i] + s(t), y(i), 0)); const e = (i, q) => ({ x: x0[i] + s(t) + q * (S[i] / 2 + 0.015), y: y(i) }); cds[0].set(e(0, 1), { x: S[0] / 2 + 0.34 + s(t), y: y(0) }); cds[1].set(e(1, 1), e(0, -1)); cds[2].set(e(2, 1), e(1, -1)); });
    },
    // (on each string the two ends pull alike, inwards: an arrow at each end, one label between)
    forces: (t) => { const q = s(t), pair = (i, f, label) => { const L = Math.min(len(f), gap * 0.44), r = x0[i] - S[i] / 2 + q, l = x0[i + 1] + S[i + 1] / 2 + q; return [arrowAt(r, y(i) + 0.03, -1, 0, L, '', { z: 0.04 }), arrowAt(l, y(i + 1) + 0.03, 1, 0, L, '', { z: 0.04 }), { x: (r + l) / 2, label }]; }; const A = pair(0, T1), B = pair(1, T2); return [arrowAt(S[0] / 2 + 0.34 + q, y(0), 1, 0, len(P), said('P', P, 'N')), A[0], A[1], B[0], B[1], { ...arrowAt(x0[1] + q - 0.1, top + 0.5, 1, 0, 0.24, said('a', a, 'm s^-2')), hue: 'acc' }]; },
    marks: (t) => [[0, T1, 'T_1'], [1, T2, 'T_2']].map(([i, f, n]) => ({ x: (x0[i] - S[i] / 2 + x0[i + 1] + S[i + 1] / 2) / 2 + s(t), y: Math.max(y(i), y(i + 1)) + 0.1, z: 0, label: said(n, f, 'N') })).concat(ms.map((m, i) => ({ x: x0[i] + s(t), y: top + 0.03, z: S[i] / 2 + 0.05, label: T`${n3(m)} [kg]`, small: true }))),
  });
}

/* ── a plank on a flat roof, its end out over the street, and somebody walking out along it until it is about to go ── */
export function overEdge({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const L0 = v('L'), o0 = v('o'), x0 = v('x'), m = v('m'), M = v('M'), g = v('g') || 9.8; if (![L0, o0, x0, m, M].every(fin)) return null; const L = clamp(L0, 3, 6), k = L / L0, o = o0 * k, X = x0 * k, H = 3.3, th = 0.07, who = things[1]?.is || 'person', tMax = 5, tip = 3.8, at = (t) => { const q = clamp(t / tip, 0, 1); return -(L - o) * 0.45 + ((L - o) * 0.45 + X) * q; }, lean = (t) => (t > tip ? 0.028 * Math.sin(Math.min(1, (t - tip) / 0.5) * Math.PI * 0.5) : 0), W = m * g, w = M * g, big = Math.max(W, w, W + w), len = (f) => 0.3 + 0.75 * (f / big);
  return like('over_edge', tMax, [mover('B', '', tMax, (t) => ({ x: at(t), y: H + th }), () => ({ x: 0, y: 0 }), { size: { lift: 0.3, r: 0.3, top: 1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -(L - o) - 0.4, xHi: o + 1.1, yLo: H - 1.6, yHi: H + 2.1 }, cam: { fit: true, frame: 1.06, yaw: 20, pitch: 9, fov: 38, lookY: 0.5, lim: 65 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), w0 = L - o + 5, brick = K.matt(0xab5f47, { roughness: 0.95 }), body = K.rounded(w0, H - 0.14, 5, 0.02, brick), cap = K.rounded(w0 + 0.16, 0.14, 5.16, 0.02, K.M.concrete); body.position.set(-w0 / 2, (H - 0.14) / 2, -1.3); cap.position.set(-w0 / 2, H - 0.07, -1.3); c.add(body, cap, K.country(2, 34, { back: 15, trees: 30, seed: 37 }));
      const jn = K.matt(0xdacdba, { roughness: 1 }), rows = Math.floor((H - 0.2) / 0.1), M4 = new THREE.Matrix4(), a = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.01, 5), jn, rows), b = new THREE.InstancedMesh(new THREE.BoxGeometry(w0, 0.01, 0.006), jn, rows); for (let i = 0; i < rows; i++) { a.setMatrixAt(i, M4.makeTranslation(0.002, (i + 1) * 0.1, -1.3)); b.setMatrixAt(i, M4.makeTranslation(-w0 / 2, (i + 1) * 0.1, 1.202)); } c.add(a, b);
      for (const x of [-1.6, -3.6]) { const f = K.rounded(0.95, 1.15, 0.06, 0.01, K.paint(0xf2efe6)), gl = K.rounded(0.78, 0.98, 0.07, 0.005, K.paint(0x2f4658)); f.position.set(x, H - 1.25, 1.21); gl.position.set(x, H - 1.25, 1.215); c.add(f, gl); }
      const pv = new THREE.Group(), pl = K.plank(L, th, 0.42); pl.position.set(o - L / 2, th / 2, 0); pv.position.set(0, H, 0); pv.add(pl); c.add(pv); const f = figureOf(c, O, who, { kg: M }); f.o.position.y = th; const fg = new THREE.Group(); fg.add(f.o); pv.add(fg);
      c.live((t, d, now) => { pv.rotation.z = -lean(t); const x = at(t), go = t > 0 && t < tip; fg.position.x = x; if (f.person) f.live({ act: go ? 'run' : 'stand', dist: ((x - at(0)) / f.h) * 0.6, now, pose: { aN: 0.9, aF: 0.9 } }); else { f.step?.(go ? x - at(0) : 0); f.live?.({ now }); } });
    },
    forces: (t) => [arrowAt(o - L / 2, H, 0, -1, len(W), T`${n3(W)} [N]`, { z: 0.3 }), arrowAt(at(t), H, 0, -1, len(w), T`${n3(w)} [N]`, { z: 0.3 }), ...(t >= tip ? [arrowAt(0, H + th, 0, 1, len(W + w), said('R', W + w, 'N'), { z: 0.3 })] : [])],
    marks: (t) => [{ x: o / 2 + 0.05, y: H - 0.75, z: 0.3, label: T`${n3(o0)} [m] ${'over the edge'}`, small: true }, ...(t >= tip ? [{ x: X, y: H + 1.35, z: 0.3, label: said('x', x0, 'm') }] : [])],
  });
}
