// stages-force3d.js — FORCES ALONG THE COMPASS, seen from over them; A ROD THAT IS NOT UNIFORM on a trestle at each end; A
// YO-YO unwinding down its string. Stages as js/render/sketch3d.js makes them: every number was solved for.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
const n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true }), said = (s, x, u) => quantityText(s, x, u), INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

/* ── two to four forces on one thing, each along its own bearing, and the one they come to: a rope for each, looked down on ── */
export function forceFan({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const all = [1, 2, 3, 4].map((i) => ({ i, f: v(`F${i}`), d: v(`D${i}`) })).filter((q) => q.f > 0 && fin(q.d)), X = v('X'), Y = v('Y'), Rs = v('R'); if (all.length < 2 || ![X, Y, Rs].every(fin)) return null; const named = v('names') || {};
  const big = Math.max(Rs, ...all.map((q) => q.f)), len = (f) => 0.6 + (2.1 * f) / big, to = (b) => [Math.sin(b * RAD), -Math.cos(b * RAD)], C = Math.atan2(X, Y) / RAD, noun = things[0]?.is || 'particle', plain = /^(?:particle|object|body|mass|point|block)$/.test(noun), y = 0.16, tMax = 5, on = 2.4;
  return like('force-fan', tMax, [mover('A', '', tMax, () => ({ x: 0, y }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0.1, r: 0.3, top: 0.4 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -4.4, xHi: 4.4, yLo: 0, yHi: 6 }, cam: { fit: true, frame: v('names') ? 1.3 : 1.02, yaw: 0, pitch: 58, fov: 36, lookY: v('names') ? -0.12 : 0.02, lim: 60, deep: 6.6 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), white = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }), red = K.paint(0xc9372c);
      // a deck of boards, a compass laid in it
      const deck = K.mesh(new THREE.CylinderGeometry(3.5, 3.55, 0.08, 72), K.M.oak); deck.position.y = 0.04; c.add(deck); const rim = K.mesh(new THREE.TorusGeometry(3.42, 0.045, 10, 90).rotateX(Math.PI / 2), K.M.darkWood); rim.position.y = 0.085; c.add(rim);
      for (let i = 0; i < 36; i++) { const [a, b] = to(i * 10), long = i % 9 === 0, q = new THREE.Mesh(new THREE.PlaneGeometry(0.03, long ? 0.34 : 0.16).rotateX(-Math.PI / 2), white); q.position.set(a * (3.3 - (long ? 0.1 : 0)), 0.088, b * (3.3 - (long ? 0.1 : 0))); q.rotation.y = -i * 10 * RAD; c.add(q); }
      const tip = new THREE.Shape(); tip.moveTo(0, 0.26); tip.lineTo(0.11, -0.05); tip.lineTo(-0.11, -0.05); const n = new THREE.Mesh(new THREE.ShapeGeometry(tip).rotateX(-Math.PI / 2), red); n.position.set(0, 0.092, -2.85); c.add(n); c.add(K.country(0, 16, { back: 11, trees: 20, seed: 8 }));
      if (plain) { const p = K.mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 40), K.paint(0x2f77b5)); p.position.y = 0.13; c.add(p); } else { const f = figureOf(c, O, noun, {}), g = new THREE.Group(); f.o.scale.multiplyScalar(0.7 / Math.max(f.L, f.h, 1e-4)); g.add(f.o); g.position.y = 0.08; c.add(g); }
    },
    forces: (t) => { const at = (b, f, label, far) => { const [a, d] = to(b); return arrowAt(a * 0.24, y + (far ? 0.03 : 0), a, 0, len(f), label, { z: d * 0.24, dz: d }); }; return [...all.map((q) => at(q.d, q.f, named[q.i] === '' ? T`${n3(q.f)} [N]` : said(named[q.i] ?? (all.length > 1 ? `F_${q.i}` : 'F'), q.f, 'N'))), ...(t >= on && Rs > 1e-6 ? [at(C, Rs, said('R', Rs, 'N'), true)] : [])]; },
    marks: () => (v('names') ? [] : ['N', 'E', 'S', 'W']).map((w, i) => { const [a, b] = to(i * 90); return { x: a * 3.85, y: 0.1, z: b * 3.75, label: w, small: true, bare: true }; }),
  });
}

/* ── a rod heavier at one end, level on a trestle at each: where its weight acts, off the middle ── */
export function rodEnds({ things, v, like, mover, arrowAt, makeObjects }) {
  const [L, W, A, B, x] = ['L', 'W', 'RA', 'RB', 'x'].map((s) => v(s)); if (![L, W, A, B, x].every(fin) || !(x > 0 && x < L)) return null; const S = 3.4, X = (q) => (q / L - 0.5) * S, H = 1.0, big = Math.max(W, A, B), len = (f) => 0.3 + (0.62 * f) / big, u = x / L, log = /log|pole/.test(things[0]?.is || '');
  return like('rod-ends', 4, [mover('A', '', 4, () => ({ x: X(x), y: H }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0.05, r: 0.2, top: 0.2 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { x0: -3, x1: 3 }, box: { xLo: -2.15, xHi: 2.15, yLo: 0, yHi: 2.2 }, cam: { fit: true, frame: 1.05, yaw: 14, pitch: 8, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c; makeObjects(THREE, c.TEX);
      // (its heavy end the thicker one: how much, by where its centre of mass is)
      const r0 = 0.035 + 0.07 * clamp(1 - u, 0.15, 0.85), r1 = 0.035 + 0.07 * clamp(u, 0.15, 0.85), rod = K.mesh(new THREE.CylinderGeometry(r1, r0, S, 32).rotateZ(-Math.PI / 2), log ? K.M.darkWood : K.M.oak); rod.position.set(0, H + 0.09, 0); c.add(rod);
      for (const s of [-1, 1]) { const px = (s * S) / 2 - s * 0.03, r = s < 0 ? r0 : r1, top = H + 0.09 - r, wedge = K.lamina([{ x: -0.09, y: 0 }, { x: 0.09, y: 0 }, { x: 0, y: 0.14 }], 0.34, K.M.steel); wedge.position.set(px, top - 0.14, 0); c.add(wedge); const slab = K.rounded(0.42, 0.06, 0.52, 0.01, K.M.darkWood); slab.position.set(px, top - 0.17, 0); c.add(slab); for (const q of [-1, 1]) for (const z of [-0.2, 0.2]) { const h = top - 0.2, leg = K.rounded(0.05, h + 0.02, 0.05, 0.008, K.M.darkWood); leg.position.set(px + q * 0.15, h / 2, z); leg.rotation.z = q * 0.06; c.add(leg); } }
      const g = K.mesh(new THREE.TorusGeometry(r0 + (r1 - r0) * u + 0.006, 0.012, 10, 40).rotateY(Math.PI / 2), K.paint(0xc9372c)); g.position.set(X(x), H + 0.09, 0); c.add(g);
    },
    forces: () => [arrowAt(X(0) + 0.03, H + 0.2, 0, 1, len(A), said('R_A', A, 'N'), { z: 0.1 }), arrowAt(X(L) - 0.03, H + 0.2, 0, 1, len(B), said('R_B', B, 'N'), { z: 0.1 }), arrowAt(X(x), H, 0, -1, len(W), said('W', W, 'N'), { z: 0.14 })],
    marks: () => [{ x: X(0) - 0.16, y: H + 0.09, z: 0.1, label: 'A', bare: true, small: true }, { x: X(L) + 0.16, y: H + 0.09, z: 0.1, label: 'B', bare: true, small: true }, { x: (X(0) + X(x)) / 2, y: H + 0.24, z: 0.05, label: T`${n3(x)} [m]`, bare: true }],
  });
}

/* ── a yo-yo let go: it unwinds down its string, turning faster as it goes ── */
export function yoYo({ words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [a, s0, T0] = ['a', 's', 't'].map((s) => v(s)); if (!/\byo-?yo\b/.test(words) || ![a, s0, T0].every((x) => x > 0)) return null; const D = clamp(s0, 0.6, 1.05), Y0 = 1.33, slow = 3.2, tMax = slow + 0.8, hx = 0.07, u = (t) => clamp(t, 0, slow) / slow, y = (t) => Y0 - 0.12 - D * u(t) ** 2;
  return like('yo-yo', tMax, [mover('A', '', tMax, (t) => ({ x: hx, y: y(t) }), (t) => ({ x: 0, y: -a * u(t) * T0 }), { size: { lift: 0, r: 0.08, top: 0.1 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { home: 'living', x0: -2.2, x1: 2.2 }, box: { xLo: -1.15, xHi: 0.85, yLo: 0, yHi: 1.9 }, cam: { fit: true, frame: 1.12, yaw: 10, pitch: 4, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), p = figureOf(c, O, /\b(girl|boy|woman|man|child)\b/.exec(words)?.[1] || 'person', {}); p.o.position.set(-0.56, 0, 0); c.add(p.o); c.live((t, d, now) => p.live({ act: 'stand', now, pose: { sN: 1.42, sF: 0.1, eN: 0.12, eF: 0.15, aN: 0.02, aF: 0.12, lean: 0 } }));
      const r = 0.085, g = new THREE.Group(), red = K.paint(0xc9372c), dot = K.paint(0xf6e7b0); for (const z of [-1, 1]) { const q = K.mesh(new THREE.CylinderGeometry(r, r, 0.03, 48).rotateX(Math.PI / 2), red); q.position.z = z * 0.026; g.add(q); for (let i = 0; i < 3; i++) { const e = K.mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.004, 24).rotateX(Math.PI / 2), dot, false); e.position.set(0.05 * Math.cos((i * 2 * Math.PI) / 3), 0.05 * Math.sin((i * 2 * Math.PI) / 3), z * 0.043); g.add(e); } } const ax = K.mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 20).rotateX(Math.PI / 2), K.M.steel); g.add(ax); c.add(g);
      const st = K.cord(0.004); c.add(st.o); c.live((t) => { const Y = y(t); g.position.set(hx, Y, 0); g.rotation.z = -((Y0 - Y) / 0.03) * 0.5; st.set({ x: hx - 0.016, y: Y0, z: 0 }, { x: hx - 0.016, y: Y, z: 0 }); });
      const dim = new THREE.MeshBasicMaterial({ color: 0x1f1a14 }), top = y(0), ln = K.mesh(new THREE.BoxGeometry(0.007, D, 0.007), dim, false); ln.position.set(0.42, top - D / 2, 0); c.add(ln); for (const Y of [top, top - D]) { const q = K.mesh(new THREE.BoxGeometry(0.1, 0.007, 0.007), dim, false); q.position.set(0.42, Y, 0); c.add(q); }
    },
    forces: (t) => (t < slow ? [arrowAt(hx + 0.17, y(t) + 0.12, 0, -1, 0.26, said('a', a, 'm s^-2'), { hue: 'acc' })] : []),
    marks: (t) => [{ x: 0.5, y: y(0) - D / 2, z: 0, label: said('s', s0, 'm'), bare: true }, ...(t >= slow ? [{ x: 0.3, y: y(slow) - 0.17, z: 0.05, label: said('t', T0, 's'), bare: true, small: true }] : [])],
  });
}
