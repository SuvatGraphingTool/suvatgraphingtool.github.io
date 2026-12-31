// stages-hold3d.js — THINGS HELD STILL (OR CARRIED STEADILY) BY WHAT TOUCHES THEM: two hanging one below the other, a bow at
// full draw, a belt or a slope whose friction keeps something from sliding. Each is a stage as js/render/sketch3d.js makes
// them: every number in it was solved for, and the arrows' angles are the angles themselves.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
const n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true }), said = (s, x, u) => quantityText(s, x, u), INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

/* ── two hanging one below the other: the upper rope carries them both ── */
export function twoHung({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const m1 = v('m1'), m2 = v('m2'), T1 = v('T1'), T2 = v('T2'); if (![m1, m2, T1, T2].every(fin)) return null; const nouns = [things[0]?.is || 'crate', things[1]?.is || 'crate'], man = /\b(?:climbers?|abseil\w*|mountaineers?|people|men|women|acrobats?|gymnasts?|cavers?|person|man|woman)\b/.test(words), rock = /\b(?:climbers?|abseil\w*|mountaineers?|cliff|rock face)\b/.test(words);
  const out = man || rock, top = out ? 5.0 : 3.25, yA = out ? 3.35 : 2.15, yB = out ? 1.35 : 0.75, tMax = 5, sw = (t, k) => 0.025 * Math.sin(1.3 * t + k), big = Math.max(T1, m1 * 9.8, m2 * 9.8), len = (f) => 0.26 + (0.5 * f) / big;
  return like('two-hung', tMax, [mover('A', '', tMax, (t) => ({ x: sw(t, 0), y: yA }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.3, top: 0.3 } }), mover('B', '', tMax, (t) => ({ x: sw(t, 0.5) * 1.6, y: yB }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.3, top: 0.3 } })], {
    backdrop: out ? 'field' : 'room', mood: 'day', ruler: false, ink: INK, ...(out ? {} : { room: { x0: -3, x1: 3 } }), box: { xLo: -1.5, xHi: 1.5, yLo: out ? 0 : 0.1, yHi: top + 0.2 }, cam: { fit: true, frame: out ? 1.22 : 1.16, lean: 0, yaw: out ? 10 : 16, pitch: 4, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX);
      if (out) {
        c.add(K.country(0, 26, { back: 13, trees: 26, seed: 57 })); const stone = [0x9a8f80, 0x8b8172, 0xa69a88].map((q) => K.matt(q, { roughness: 1, flatShading: true }));
        for (let i = 0; i < 40; i++) { const w = 0.9 + 0.5 * ((i * 7) % 3), q = K.mesh(new THREE.IcosahedronGeometry(w, 1), stone[i % 3]); q.scale.set(1.25, 0.95, 0.55); q.position.set(-3.6 + (i % 8) * 1.02 + 0.3 * ((i * 5) % 3), 0.3 + Math.floor(i / 8) * 1.05, -3.0 - 0.18 * ((i * 11) % 4)); q.rotation.set(i * 0.7, i * 1.3, i * 0.4); c.add(q); }
        const lip = K.rounded(8.6, 0.5, 2.4, 0.2, K.matt(0x6f9c4a, { roughness: 1 })); lip.position.set(0, top + 0.42, -3.0); c.add(lip); const jut = K.rounded(0.8, 0.26, 3.2, 0.1, stone[1]); jut.position.set(0, top + 0.13, -1.3); c.add(jut);
      } else { const bar = K.mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 18).rotateZ(Math.PI / 2), K.M.steel); bar.position.set(0, top, 0); c.add(bar); for (const x of [-1.45, 1.45]) { const q = K.mesh(new THREE.CylinderGeometry(0.05, 0.05, top, 18), K.M.steel), f = K.rounded(0.5, 0.05, 0.9, 0.02, K.M.iron); q.position.set(x, top / 2, 0); f.position.set(x, 0.025, 0); c.add(q, f); } }
      const ropes = [K.cord(0.016), K.cord(0.016)]; c.add(ropes[0].o, ropes[1].o);
      const hung = [[m1, 0], [m2, 1]].map(([m, i]) => { const f = figureOf(c, O, man ? (/man|woman|person/.test(nouns[i]) ? nouns[i] : i ? 'woman' : 'man') : nouns[i], { kg: m }), g = new THREE.Group(), s = f.person ? 1 : clamp(0.6 / Math.max(f.h, f.L), 0.02, 14), half = f.person ? 0 : (f.h * s) / 2; f.o.scale.multiplyScalar(s); f.o.position.y = f.person ? -0.56 * f.h : -half; g.add(f.o); if (f.person) { const belt = K.mesh(new THREE.TorusGeometry(0.17, 0.028, 10, 26).rotateX(Math.PI / 2), K.paint(i ? 0x2f77b5 : 0xe0a020)); belt.scale.z = 0.8; g.add(belt); } c.add(g); return { f, g, half }; });
      c.live((t, d, now) => { const a = { x: sw(t, 0), y: yA }, b = { x: sw(t, 0.5) * 1.6, y: yB }; hung.forEach(({ f, g }, i) => { const p = i ? b : a; g.position.set(p.x, p.y, 0); if (f.person) f.live({ act: 'stand', now, pose: { sN: 2.5, sF: 2.2, eN: 0.7, eF: 1.0, aN: 0.12, aF: 0.12, hN: 0.75 + sw(t, i), hF: 0.35, kN: 1.0, kF: 0.6, lean: 0.05 } }); });
        const z = man ? 0.17 : 0; ropes[0].set({ x: 0, y: top, z }, { x: a.x, y: a.y + hung[0].half, z }); ropes[1].set({ x: a.x, y: a.y - hung[0].half, z }, { x: b.x, y: b.y + hung[1].half, z }); });
    },
    forces: () => [arrowAt(0.4, yA + (out ? 0.62 : 0.38), 0, 1, len(T1), said('T1', T1, 'N'), { z: 0.3 }), arrowAt(0.62, yA - 0.05, 0, -1, len(m1 * 9.8), T`${n3(v('W1'))} [N]`, { z: 0.3 }), arrowAt(-0.48, yB + (out ? 0.62 : 0.38), 0, 1, len(T2), said('T2', T2, 'N'), { z: 0.3 }), arrowAt(0.62, yB - 0.05, 0, -1, len(m2 * 9.8), T`${n3(v('W2'))} [N]`, { z: 0.3 })],
    marks: () => [{ x: -0.55, y: yA + 0.1, z: 0.2, label: T`${n3(m1)} [kg]`, small: true }, { x: -0.55, y: yB - 0.2, z: 0.2, label: T`${n3(m2)} [kg]`, small: true }],
  });
}

/* ── a bow at full draw: the hand's pull held by the two halves of the string, each at theta to the arrow ── */
export function bowDrawn({ v, like, mover, arrowAt, figureOf, makeObjects }) {
  const P = v('P'), S = v('T'), th = v('theta'); if (![P, S, th].every(fin) || !(th > 5 && th < 88)) return null; const a = th * RAD, y = 1.42, hh = Math.min(0.72, 0.52 * Math.tan(a)), dx = hh / Math.tan(a), grip = 0.62, tip = grip - 0.24, full = tip - dx, tMax = 4.5, k = (t) => { const q = clamp(t / 1.5, 0, 1); return q * q * (3 - 2 * q); }, nock = (t) => tip - dx * k(t), big = Math.max(P, S), len = (f) => 0.16 + (0.34 * f) / big;
  return like('bow-drawn', tMax, [mover('A', '', tMax, (t) => ({ x: nock(t), y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.05, top: 0.05 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: full - 0.72, xHi: grip + 0.7, yLo: 0, yHi: 2.25 }, cam: { fit: true, frame: 1.03, yaw: 8, pitch: 4, fov: 36, lookY: 0.52, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), p = figureOf(c, O, 'person'), wood = K.M.darkWood, pts = []; c.add(K.country(0, 24, { back: 12, trees: 30, seed: 71 })); p.o.position.set(full - 0.24, 0, -0.14); c.add(p.o);
      for (let i = 0; i <= 28; i++) { const q = -1 + i / 14; pts.push(new THREE.Vector3(grip - 0.24 * Math.abs(q) ** 1.7, y + hh * q, 0)); } c.add(K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.015, 12), wood)); const wrap = K.mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.13, 14), K.matt(0x7a2f28)); wrap.position.set(grip, y, 0); c.add(wrap);
      const cds = [1, -1].map((s) => { const q = K.cord(0.004); c.add(q.o); return [q, s]; }), ar = new THREE.Group(), sh = K.mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 1, 10).rotateZ(Math.PI / 2), K.matt(0xcaa36b)), head = K.mesh(new THREE.ConeGeometry(0.014, 0.05, 10).rotateZ(-Math.PI / 2), K.M.steel), L = grip + 0.12 - full; sh.scale.x = L; sh.position.x = L / 2; head.position.x = L + 0.02; ar.add(sh, head); for (let i = 0; i < 3; i++) { const f = K.mesh(new THREE.BoxGeometry(0.09, 0.03, 0.003), K.paint([0xc8322c, 0xf1eee4, 0xf1eee4][i])), h = new THREE.Group(); f.position.set(0.08, 0.018, 0); h.add(f); h.rotation.x = (i * Math.PI * 2) / 3; ar.add(h); } c.add(ar);
      c.live((t, d, now) => { const x = nock(t); ar.position.set(x, y, 0.0); for (const [q, s] of cds) q.set({ x: tip, y: y + s * hh, z: 0 }, { x, y, z: 0 }); if (p.person) p.live({ act: 'stand', now, pose: { sF: 1.5, eF: 0.05, aF: 0.05, sN: 1.45 - 0.05 * k(t), eN: 0.3 + 1.8 * k(t), aN: 0.1 + 0.25 * k(t), hN: 0.2, hF: -0.2, kN: 0.1, kF: 0.1, lean: 0, head: 0 } }); });
    },
    forces: (t) => (t < 1.5 ? [] : [arrowAt(full - 0.02, y, -1, 0, len(P), said('P', P, 'N'), { z: 0.06 }), arrowAt(full + 0.02, y + 0.02, Math.cos(a), Math.sin(a), len(S), said('T', S, 'N'), { z: 0.06 }), arrowAt(full + 0.02, y - 0.02, Math.cos(a), -Math.sin(a), len(S), said('T', S, 'N'), { z: 0.06 })]),
    marks: (t) => (t < 1.5 ? [] : [{ x: full + 0.2 * Math.cos(a / 2) + 0.05, y: y + 0.2 * Math.sin(a / 2), z: 0.05, label: `${n3(th)}°`, small: true }]),
  });
}

/* ── kept from sliding by friction alone: carried steadily up a belt, or standing on a slope ── */
/** … and with a force up the slope beside it (P): friction makes up the rest, or holds it back */
export function gripsSlope({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const th = v('theta'), P0 = v('P'), back = P0 > 0 && v('D') > 0, R = back ? v('D') : v('F'), N = v('N'), W = v('W'); if (![th, R, N, W].every(fin) || !(th > 0 && th < 60)) return null; const a = th * RAD, belt = /\b(?:conveyor|escalator|belt)\b/.test(words), up = !/\bdown\b/.test(words), L = belt ? 3.9 : 4.6, y0 = 0.62, x0 = -(L / 2) * Math.cos(a), at = (s) => ({ x: x0 + s * Math.cos(a), y: y0 + s * Math.sin(a) }), tMax = 5, s = (t) => (belt ? (up ? 0.95 + 0.36 * t : L - 0.95 - 0.36 * t) : L * 0.5), big = Math.max(R, N, W, P0 || 0), len = (f) => 0.22 + (0.75 * f) / big, noun = things[0]?.is || 'crate', lift = 0.3, road = !belt && objectWheels(noun);
  return like('grips-slope', tMax, [mover('A', '', tMax, (t) => { const p = at(s(t)); return { x: p.x - lift * Math.sin(a), y: p.y + lift * Math.cos(a) }; }, () => (belt ? { x: 0.36 * Math.cos(a) * (up ? 1 : -1), y: 0.36 * Math.sin(a) * (up ? 1 : -1) } : { x: 0, y: 0 }), { size: { lift: 0, r: 0.3, top: 0.3 } })], {
    backdrop: belt ? 'room' : 'field', mood: 'day', ruler: false, ink: INK, ...(belt ? { room: { x0: -3.6, x1: 3.6 } } : {}), box: { xLo: x0 - 0.25, xHi: -x0 + 0.35, yLo: 0, yHi: at(L).y + 0.95 }, cam: { fit: true, frame: 1.05, yaw: 14, pitch: 7, fov: 36, lookY: 0.45, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), tilt = new THREE.Group(); tilt.position.set(x0, y0, 0); tilt.rotation.z = a; c.add(tilt);
      const slats = []; if (belt) {
        const bed = K.rounded(L, 0.1, 0.92, 0.02, K.M.iron), top = K.rounded(L + 0.1, 0.03, 0.8, 0.012, K.matt(0x34383d, { roughness: 1 })); bed.position.set(L / 2, -0.09, 0); top.position.set(L / 2, -0.016, 0); tilt.add(bed, top);
        for (const x of [0, L]) { const d = K.mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.86, 26).rotateX(Math.PI / 2), K.M.steel); d.position.set(x, -0.09, 0); tilt.add(d); } for (const z of [-0.45, 0.45]) { const r = K.rounded(L, 0.07, 0.04, 0.012, K.paint(0xe0a020)); r.position.set(L / 2, 0.0, z); tilt.add(r); }
        for (let i = 0; i < 16; i++) { const q = K.mesh(new THREE.BoxGeometry(0.02, 0.008, 0.78), K.matt(0x5a6067)); tilt.add(q); slats.push(q); }
        for (const q of [0.45, L * 0.5, L - 0.45]) for (const z of [-0.4, 0.4]) { const p = at(q), h = p.y - 0.12, leg = K.mesh(new THREE.CylinderGeometry(0.03, 0.03, h, 12), K.M.steel), foot = K.rounded(0.16, 0.03, 0.16, 0.01, K.M.iron); leg.position.set(p.x, h / 2, z); foot.position.set(p.x, 0.015, z); c.add(leg, foot); }
      } else {
        c.add(K.country(0, 26, { back: 12, trees: 30, seed: 63 })); const sh = new THREE.Shape(), A = at(0), B = at(L); sh.moveTo(A.x - 0.02, 0); sh.lineTo(A.x, A.y); sh.lineTo(B.x, B.y); sh.lineTo(B.x, 0); sh.closePath(); const wd = K.mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: false }), K.matt(road ? 0x7f848a : 0xb58a5c, { roughness: 1 })); wd.position.z = -0.9; c.add(wd); const skin = K.rounded(L, 0.03, 1.8, 0.01, K.matt(road ? 0x55595f : 0xc49a6a, { roughness: 1 })); skin.position.set(L / 2, 0, 0); tilt.add(skin);
      }
      const f = figureOf(c, O, noun, { kg: v('m') }), g = new THREE.Group(), k = f.person ? 1 : clamp((road ? 1.7 : 0.72) / Math.max(f.h, f.L), 0.02, 14); f.o.scale.multiplyScalar(k); if (f.person) f.o.rotation.z = -a; g.add(f.o); tilt.add(g);
      c.live((t, d, now) => { g.position.set(s(t), 0.016, 0); slats.forEach((q, i) => { const w = L / slats.length, e = (((i * w + (up ? 1 : -1) * 0.36 * t) % L) + L) % L; q.position.set(e, 0.002, 0); }); if (f.person) f.live({ act: 'stand', now }); });
    },
    forces: (t) => { const p = at(s(t)), P = (u, w) => ({ x: p.x + u * Math.cos(a) - w * Math.sin(a), y: p.y + u * Math.sin(a) + w * Math.cos(a) }), q = P(0, lift), f = P(0.42, 0.1), n = P(0, 0.62); return [arrowAt(q.x, q.y, 0, -1, len(W), T`${n3(W)} [N]`, { z: 0.5 }), arrowAt(n.x, n.y, -Math.sin(a), Math.cos(a), len(N) * 0.7, said('N', N, 'N'), { z: 0.3 }), (back ? ((q) => arrowAt(q.x, q.y, -Math.cos(a), -Math.sin(a), len(R), said('F', R, 'N'), { z: 0.5 }))(P(-0.42, 0.1)) : arrowAt(f.x, f.y, Math.cos(a), Math.sin(a), len(R), said('F', R, 'N'), { z: 0.5 })), ...(P0 > 0 ? [((q) => arrowAt(q.x, q.y, Math.cos(a), Math.sin(a), len(P0), said('P', P0, 'N'), { z: 0.3 }))(P(0.42, lift + 0.12))] : [])]; },
    marks: () => [{ x: x0 + 0.95, y: y0 + 0.36 * Math.tan(a), z: 0.5, label: `${n3(th)}°`, small: true }],
  });
}

/* ── a tower crane in balance: the load on its long arm, the counterweight on its short one ── */
export function craneBalance({ v, like, mover, arrowAt, makeObjects }) {
  const [m1, d1, m2, d2] = ['m1', 'd1', 'm2', 'd2'].map((q) => v(q)); if (![m1, d1, m2, d2].every((x) => x > 0)) return null; const k = 9 / (d1 + d2), a = Math.max(d1 * k, 1.1), b = Math.max(d2 * k, 1.1), H = 6.2, tMax = 5, sw = (t) => 0.03 * Math.sin(1.4 * t), yL = 3.1, big = Math.max(m1, m2), len = (m) => 0.5 + (0.9 * m) / big, C = (a - b) / 2;
  return like('crane-balance', tMax, [mover('A', '', tMax, (t) => ({ x: a + sw(t), y: yL }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.5, top: 0.5 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -b - 1.0, xHi: a + 1.1, yLo: 0, yHi: H + 1.7 }, cam: { fit: true, frame: 1.06, yaw: 14, pitch: 4, fov: 36, lookY: 0.5, lim: 90, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, yel = K.paint(0xe9b824), up = new THREE.Vector3(0, 1, 0), bar = (p, q, r = 0.035, mt = yel) => { const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), m = K.mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), mt); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(up, B.sub(A).normalize()); c.add(m); }; void makeObjects;
      c.add(K.country(C, 34, { back: 14, trees: 34, seed: 77 })); const pad = K.rounded(2.4, 0.3, 2.4, 0.06, K.matt(0xb9b6ad, { roughness: 1 })); pad.position.y = 0.15; c.add(pad);
      const w = 0.32, y0 = 0.3; for (const x of [-w, w]) for (const z of [-w, w]) bar([x, y0, z], [x, H, z], 0.05); for (let i = 0; i < 9; i++) { const ya = y0 + ((H - y0) * i) / 9, yb = y0 + ((H - y0) * (i + 1)) / 9, s = i % 2 ? 1 : -1; for (const z of [-w, w]) bar([-w * s, ya, z], [w * s, yb, z], 0.025); for (const x of [-w, w]) bar([x, ya, -w * s], [x, yb, w * s], 0.025); }
      const jib = (x0, x1) => { const n = Math.max(3, Math.round(Math.abs(x1 - x0) / 0.62)); for (const z of [-0.28, 0.28]) bar([x0, H, z], [x1, H, z], 0.045); bar([x0, H + 0.5, 0], [x1, H + 0.5, 0], 0.045); for (let i = 0; i < n; i++) { const p = x0 + ((x1 - x0) * i) / n, q = x0 + ((x1 - x0) * (i + 1)) / n, m = (p + q) / 2; for (const z of [-0.28, 0.28]) { bar([p, H, z], [m, H + 0.5, 0], 0.02); bar([m, H + 0.5, 0], [q, H, z], 0.02); } bar([q, H, -0.28], [q, H, 0.28], 0.02); } }; jib(0, a + 0.5); jib(0, -b - 0.45);
      bar([0, H, 0], [0, H + 1.45, 0], 0.07); bar([0, H + 1.42, 0], [a * 0.7, H + 0.5, 0], 0.018, K.M.steel); bar([0, H + 1.42, 0], [-b, H + 0.5, 0], 0.018, K.M.steel); const cab = K.rounded(0.62, 0.62, 0.6, 0.06, K.paint(0xf1eee4)), win = K.rounded(0.05, 0.36, 0.46, 0.02, K.matt(0x35505f, { roughness: 0.2 })); cab.position.set(0.48, H - 0.36, 0.42); win.position.set(0.79, H - 0.32, 0.42); c.add(cab, win);
      for (let i = 0; i < 3; i++) { const q = K.rounded(0.24, 0.9, 0.62, 0.03, K.matt(0x9a978f, { roughness: 1 })); q.position.set(-b + (i - 1) * 0.27, H - 0.42, 0); c.add(q); } const trolley = K.rounded(0.42, 0.12, 0.62, 0.03, K.M.iron); trolley.position.set(a, H - 0.08, 0); c.add(trolley);
      const cd = K.cord(0.02), g = new THREE.Group(); c.add(cd.o, g); for (let i = 0; i < 5; i++) { const q = K.rounded(1.15, 0.13, 0.5, 0.02, K.matt(i % 2 ? 0xb98a55 : 0xc89a64, { roughness: 1 })); q.position.y = -0.3 + i * 0.14; g.add(q); } for (const x of [-0.42, 0.42]) { const s = K.rounded(0.05, 0.76, 0.54, 0.01, K.M.iron); s.position.set(x, -0.02, 0); g.add(s); } for (const s of [-1, 1]) { const q = K.mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.66, 8), K.M.steel); q.position.set(s * 0.21, 0.58, 0); q.rotation.z = s * 0.69; g.add(q); }
      c.live((t) => { g.position.set(a + sw(t), yL, 0); cd.set({ x: a, y: H - 0.1, z: 0 }, { x: a + sw(t), y: yL + 0.82, z: 0 }); });
    },
    forces: (t) => [arrowAt(a + sw(t), yL - 0.36, 0, -1, len(m1), T`${n3(m1 * (v('g') || 9.8))} [N]`, { z: 0.4 }), arrowAt(-b, H - 0.9, 0, -1, len(m2), T`${n3(m2 * (v('g') || 9.8))} [N]`, { z: 0.4 })],
    marks: () => [{ x: a * 0.55, y: H - 0.35, z: 0.4, label: T`${n3(d1)} [m]`, small: true }, { x: -b * 0.62, y: H - 0.35, z: 0.4, label: T`${n3(d2)} [m]`, small: true }],
  });
}

/* ── barges in a line behind a tug, a rope between each and the next ── */
export function bargeLine({ res, v, like, mover, arrowAt, figureOf, makeObjects }) {
  // (two unlike: each its own mass and resistance)
  const two = res?.setup === 'tow_pair', ms = two ? [v('m', 'A'), v('m', 'B')] : null, Rs = two ? [v('R1'), v('R2')] : null, sD = two ? 'P' : 'D';
  const [n, m, D, a, F, R] = two ? [2, ms[0], v('P'), v('a'), v('T'), Rs[0]] : ['n', 'm', 'D', 'a', 'T', 'R'].map((q) => v(q)); if (![n, m, D, a, F, R].every(fin) || n > 5) return null; const S = 5.2, P = 7.6, tMax = 5, far = 5, run = (t) => far * (clamp(t, 0, tMax) / tMax) ** 2, x = (i, t) => -i * P + run(t), big = Math.max(D, F), l = (f) => 0.6 + (1.5 * f) / big;
  return like('barge-line', tMax, Array.from({ length: n }, (_, i) => mover('ABCDE'[i], two ? T`${n3(ms[i])} [kg]` : i ? '' : T`${n3(m)} [kg]`, tMax, (t) => ({ x: x(i, t), y: 0 }), (t) => ({ x: (2 * far * t) / tMax ** 2, y: 0 }), { second: i > 0, size: { lift: 0.8, r: S / 2, top: 1.3 } })), {
    backdrop: 'sea', mood: 'day', ruler: false, ink: INK, box: { xLo: -(n - 1) * P - S / 2 - 1, xHi: far + S / 2 + 5.4, yLo: -0.4, yHi: 4.2 }, cam: { fit: true, frame: 1.02, yaw: 16, pitch: 12, fov: 36, lookY: 0.4, lim: 90, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), sea = K.mesh(new THREE.CircleGeometry(160, 64).rotateX(-Math.PI / 2), K.matt(0x3a86a6, { roughness: 0.3 }), false); sea.position.y = 0; c.add(sea); void O;
      const cols = [0x8a4b32, 0x3b5c74, 0x4d6b45, 0x7a6a35, 0x5a4a72], hull = (i) => { const g = new THREE.Group(), s = new THREE.Shape(), w = 1.05; s.moveTo(-S / 2, -w); s.lineTo(S / 2 - 0.7, -w); s.quadraticCurveTo(S / 2 + 0.1, -w * 0.6, S / 2 + 0.1, 0); s.quadraticCurveTo(S / 2 + 0.1, w * 0.6, S / 2 - 0.7, w); s.lineTo(-S / 2, w); s.closePath(); const h = K.mesh(new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).rotateX(-Math.PI / 2), K.paint(cols[i])); h.position.y = -0.3; g.add(h); const rim = K.rounded(S - 1.3, 0.16, 1.7, 0.04, K.M.iron); rim.position.set(-0.2, 0.68, 0); g.add(rim); for (let j = 0; j < 4; j++) { const q = K.rounded(0.88, 0.42 + 0.1 * (j % 2), 1.4, 0.05, K.matt([0xc98a2b, 0xb8a07a][j % 2], { roughness: 1 })); q.position.set(-1.65 + j * 0.97, 0.94, 0); g.add(q); } const post = K.mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 10), K.M.iron); for (const e of [-S / 2 + 0.25, S / 2 - 0.3]) { const p = post.clone(); p.position.set(e, 0.78, 0); g.add(p); } c.add(g); return g; };
      const all = Array.from({ length: n }, (_, i) => hull(i)), tug = figureOf(c, O, 'boat', {}), tg = new THREE.Group(); tug.o.scale.multiplyScalar(4.6 / tug.L); tg.add(tug.o); c.add(tg); const cds = Array.from({ length: n }, () => { const q = K.cord(0.035); c.add(q.o); return q; });
      c.live((t) => { all.forEach((g, i) => { g.position.set(x(i, t), 0.03 * Math.sin(1.7 * t + i), 0); }); tg.position.x = x(0, t) + S / 2 + 4.6; cds.forEach((q, i) => (i ? q.set({ x: x(i - 1, t) - S / 2 + 0.25, y: 0.86, z: 0 }, { x: x(i, t) + S / 2 - 0.3, y: 0.86, z: 0 }) : q.set({ x: x(0, t) + S / 2 - 0.3, y: 0.86, z: 0 }, { x: tg.position.x - 2.2, y: 0.9, z: 0 }))); });
    },
    forces: (t) => [arrowAt(x(0, t) + S / 2 + 0.1, 1.25, 1, 0, l(D), said(sD, D, 'N'), { z: 0.6 }), arrowAt(x(0, t) - S / 2 - 0.05, 1.25, -1, 0, l(F) * 0.5, said('T', F, 'N'), { z: 0.6 }), arrowAt(x(1, t) + S / 2 + 0.05, 1.05, 1, 0, l(F) * 0.5, '', { z: 0.6 }), ...Array.from({ length: n }, (_, i) => arrowAt(x(i, t) - S / 2 + 0.1, 0.12, -1, 0, l(two ? Rs[i] : R) * 0.6, two ? said(`R_${i + 1}`, Rs[i], 'N') : i ? '' : said('R', R, 'N'), { z: 1.25 })).filter((q, i) => !two || Rs[i] > 0)],
  });
}
const objectWheels = (noun) => /\b(?:car|van|lorry|truck|bus|motorbike|bicycle|taxi|tractor)\b/.test(noun);
