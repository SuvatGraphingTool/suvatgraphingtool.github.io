// stages-book3d.js — the stages of js/scene/setups-book.js: two legs on their bearings seen from above, and a tall thing
// tilted on a board until it goes over. Every number shown is the sketch's; what is left out is chosen and not written.

import { objectOf } from '../scene/objects.js';
import { quantityText } from './sketch2d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180, said = (s, x, u) => quantityText(s, x, u);
const INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' }, three = (x) => String(Math.round(x * 10) / 10).replace(/^(\d+)/, (d) => d.padStart(3, '0'));

/* ── a leg on one bearing, then a leg on another: north marked at each turn, and the straight line from the start ── */
export function byBearings({ words, things, v, unitFor, like, mover, figureOf, makeObjects }) {
  const [a, b, A1, A2, d, C] = ['a', 'b', 'A1', 'A2', 'd', 'C'].map((s) => v(s)); if (![a, b, A1, A2, d, C].every(fin)) return null;
  const to = (deg) => [Math.sin(deg * RAD), -Math.cos(deg * RAD)], [p, q] = [to(A1), to(A2)], M = [p[0] * a, p[1] * a], Z = [M[0] + q[0] * b, M[1] + q[1] * b], xs = [0, M[0], Z[0]], zs = [0, M[1], Z[1]], wide = Math.max(...xs) - Math.min(...xs), deep = Math.max(...zs) - Math.min(...zs), k = Math.min(10 / Math.max(wide, 1e-9), 6.4 / Math.max(deep, 1e-9)), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cz = (Math.max(...zs) + Math.min(...zs)) / 2, P = ([x, z]) => [(x - cx) * k, (z - cz) * k], O0 = P([0, 0]), O1 = P(M), O2 = P(Z);
  const tMax = 7, tc = (tMax * a) / (a + b), noun = things[0]?.is || 'person', sea = /ship|boat|yacht|ferry|tanker|trawler|submarine|canoe|kayak/.test(noun), air = /plane|helicopter|drone|bird|pigeon|gull/.test(noun), at = (t) => { const s = clamp(t, 0, tMax); return s < tc ? [O0[0] + (O1[0] - O0[0]) * (s / tc), O0[1] + (O1[1] - O0[1]) * (s / tc)] : [O1[0] + (O2[0] - O1[0]) * ((s - tc) / (tMax - tc)), O1[1] + (O2[1] - O1[1]) * ((s - tc) / (tMax - tc))]; };
  const hx = Math.max(wide * k / 2 + 2, 4.6), u = unitFor('a') || 'm', mid = (m, n, o) => { const dx = n[0] - m[0], dz = n[1] - m[1], l = Math.hypot(dx, dz) || 1; return { x: (m[0] + n[0]) / 2 - (dz / l) * o, z: (m[1] + n[1]) / 2 + (dx / l) * o }; }, turn = Math.sign(p[0] * q[1] - p[1] * q[0]) || 1;
  return like('bearings', tMax, [mover('A', '', tMax, (t) => ({ x: at(t)[0], y: 0.05 }), () => ({ x: 0, y: 0 }), { zAt: (t) => at(t)[1], size: { lift: 0.4, r: 0.7, top: 1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -hx, xHi: hx, yLo: 0, yHi: 6 }, cam: { fit: true, frame: 1.16, yaw: 0, pitch: 56, fov: 36, lookY: 0.05, lim: 60, drift: 0, deep: deep * k + 3.4 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), mat = (h, o = 1) => new THREE.MeshBasicMaterial({ color: h, toneMapped: false, side: THREE.DoubleSide, transparent: o < 1, opacity: o });
      if (sea) { const w = K.mesh(new THREE.CircleGeometry(90, 56).rotateX(-Math.PI / 2), K.matt(0x3f8fb0, { roughness: 0.35 }), false); w.position.y = 0.015; c.add(w); }
      const strip = (m, n, h, y, w, o = 1) => { const L = Math.hypot(n[0] - m[0], n[1] - m[1]), s = new THREE.Mesh(new THREE.PlaneGeometry(L, w).rotateX(-Math.PI / 2), mat(h, o)); s.position.set((m[0] + n[0]) / 2, y, (m[1] + n[1]) / 2); s.rotation.y = Math.atan2(-(n[1] - m[1]), n[0] - m[0]); c.add(s); return s; };
      strip(O0, O1, 0xf6f1e4, 0.03, 0.09, 0.95); strip(O1, O2, 0xf6f1e4, 0.03, 0.09, 0.95);
      // north at the start and at the turn, and the bearing swung round from it
      for (const [o, deg] of [[O0, A1], [O1, A2]]) { strip(o, [o[0], o[1] - 1.6], 0x2c3a47, 0.035, 0.05); const h = new THREE.Shape(); h.moveTo(-0.13, 0); h.lineTo(0.13, 0); h.lineTo(0, 0.3); const tip = new THREE.Mesh(new THREE.ShapeGeometry(h).rotateX(-Math.PI / 2), mat(0x2c3a47)); tip.position.set(o[0], 0.036, o[1] - 1.55); c.add(tip); if (deg > 0.5) { const arc = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.79, 60, 1, Math.PI / 2 - deg * RAD, deg * RAD).rotateX(-Math.PI / 2), mat(0x7a3fa0)); arc.position.set(o[0], 0.04, o[1]); c.add(arc); } }
      const tape = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.12).rotateX(-Math.PI / 2), mat(0x2f8f9d, 0.95)); c.add(tape); for (const [o, h] of [[O0, 0x3a7d44], [O2, 0xc8322c]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 32), K.paint(h)); m.position.set(o[0], 0.05, o[1]); c.add(m); }
      const f = figureOf(c, O, noun, {}), g = new THREE.Group(); g.add(f.o); g.scale.setScalar(1.5 / Math.max(f.L, f.h, 0.01)); c.add(g);
      c.live((t, done, now) => { const [x, z] = at(t), l = t < tc ? p : q, dx = x - O0[0], dz = z - O0[1], L = Math.hypot(dx, dz); g.position.set(x, air ? 0.8 : 0.03, z); g.rotation.y = Math.atan2(-l[1], l[0]); tape.position.set(O0[0] + dx / 2, 0.045, O0[1] + dz / 2); tape.scale.x = Math.max(L, 1e-3); tape.rotation.y = Math.atan2(-dz, dx); f.step?.(clamp(t, 0, tMax) * 2); f.fly?.(now); if (f.live) f.live({ act: t > 0 && t < tMax && !sea && !air ? 'run' : 'stand', dist: clamp(t, 0, tMax) * 1.4, t, now }); });
    },
    forces: () => [],
    marks: (t) => { const m1 = mid(O0, O1, -0.55 * turn), m2 = mid(O1, O2, -0.55 * turn), m3 = mid(O0, O2, 0.5 * turn), lab = (o, deg) => ({ x: o[0] + 1.12 * Math.sin((deg * RAD) / 2), y: 0.05, z: o[1] - 1.12 * Math.cos((deg * RAD) / 2), label: `${three(deg)}°`, small: true, bare: true }); return [{ x: O0[0], y: 0.05, z: O0[1] - 2.05, label: 'N', small: true, bare: true }, { x: O1[0], y: 0.05, z: O1[1] - 2.05, label: 'N', small: true, bare: true }, lab(O0, A1), lab(O1, A2), { ...m1, y: 0.05, label: said('', a, u).replace(/^[^\d−-]*/, ''), small: true, bare: true }, { ...m2, y: 0.05, label: said('', b, u).replace(/^[^\d−-]*/, ''), small: true, bare: true }, ...(t >= tMax - 1e-6 ? [{ ...m3, y: 0.05, label: said('d', d, u), bare: true }] : [])]; },
  });
}

/* ── tilted on a board: at the angle found its weight acts through the edge, and past it over it goes ── */
export function tiltsOver({ things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const b = v('b'), h = v('h'), th = v('theta'); if (![b, h, th].every((x) => x > 0) || th > 80) return null; const k = 1.7 / Math.max(h, b), B = b * k, H = h * k, noun = things[0]?.is || 'cupboard', tMax = 6, t1 = 3.6, L = Math.max(2.4, B * 2.2), x0 = L * 0.5, al = (t) => (th * RAD) * Math.min(1, clamp(t, 0, tMax) / t1), over = (t) => (t <= t1 + 0.5 ? 0 : Math.min(Math.PI / 2, 0.5 * 4.2 * (t - t1 - 0.5) ** 2));
  const edge = (t) => [-x0 * Math.cos(al(t)), x0 * Math.sin(al(t))];
  return like('tilts-over', tMax, [mover('A', '', tMax, () => ({ x: -x0, y: H / 2 }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: H / 2, top: H / 2 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, room: { x0: -4.6, x1: 3 }, ink: INK, box: { xLo: -x0 - B - H * 0.95, xHi: 0.7, yLo: 0, yHi: Math.max(H + x0 * Math.sin(th * RAD) + 0.5, 1.8) }, cam: { fit: true, frame: 1.08, yaw: 8, pitch: 7, fov: 36, lookY: 0.48, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), board = new THREE.Group(), wood = K.M.oak || K.matt(0xb98a55), bd = K.rounded(L + B + 0.3, 0.05, 1.1, 0.012, wood); bd.position.set(-(L + B + 0.3) / 2 + 0.05, -0.025, 0); board.add(bd); board.position.set(0, 0.06, 0); c.add(board); const hinge = K.mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.16, 24).rotateX(Math.PI / 2), K.M.steel || K.paint(0x6a7480)); hinge.position.set(0, 0.05, 0); c.add(hinge);
      const f = figureOf(c, O, noun, {}), bx = new THREE.Box3().setFromObject(f.o), s = bx.getSize(new THREE.Vector3()), g = new THREE.Group(), fit = new THREE.Group(), plain = /^(?:block|box|crate|cuboid|cupboard|object|prism)$/.test(noun); if (plain) { const m = K.rounded(B, H, Math.min(0.9, Math.max(B, 0.5)), 0.02, K.matt(0xc79a63, { roughness: 0.8 })); m.position.y = H / 2; fit.add(m); } else { fit.add(f.o); fit.scale.set(B / Math.max(s.x, 1e-3), H / Math.max(s.y, 1e-3), clamp(B / Math.max(s.x, 1e-3), 0.2, H / Math.max(s.y, 1e-3))); fit.position.set(-(bx.min.x + bx.max.x) / 2 * fit.scale.x, -bx.min.y * fit.scale.y, 0); }
      // (it turns about its lower edge, the one towards the hinge)
      fit.position.x -= B / 2; g.add(fit); board.add(g); g.position.set(-x0 + B / 2, 0, 0); const dot = K.mesh(new THREE.SphereGeometry(0.045, 24, 18), K.paint(0xc8322c), false); dot.position.set(-B / 2, H / 2, Math.min(0.9, Math.max(B, 0.5)) / 2 + 0.03); g.add(dot);
      const prop = K.mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 18), K.M.steel || K.paint(0x6a7480)); c.add(prop);
      c.live((t) => { board.rotation.z = -al(t); g.rotation.z = -over(t); const X = -(L + B) * Math.cos(al(t)), Y = (L + B) * Math.sin(al(t)); prop.position.set(X, Math.max(Y, 0.02) / 2, 0); prop.scale.y = Math.max(Y, 0.02); });
    },
    forces: (t) => { if (over(t) > 0.02) return []; const a = al(t), px = -x0 + B / 2 - B / 2, X = px * Math.cos(a) + (H / 2) * Math.sin(a), Y = -px * Math.sin(a) + (H / 2) * Math.cos(a) + 0.06; return [arrowAt(X, Y, 0, -1, Math.max(0.3, Y - 0.04), 'Weight', { z: 0.55 })]; },
    marks: (t) => [{ x: -0.62, y: 0.16, z: 0.6, label: t >= t1 ? said('theta', th, '°') : 'θ', small: t < t1, bare: true }],
  });
}

/* ── a small creature going up a wall with a load on its back, or none ── */
const CREEPS = /\b(ant|spider|snail|beetle|ladybird|gecko|lizard|caterpillar|mouse|squirrel|slug)\b/;
export function upWall({ words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const who = CREEPS.exec(words)?.[1], h = v('h'), P = v('P'), W = v('W'); if (!who || !(h > 0) || !/\b(?:wall|window|fence|door)\b/.test(words)) return null;
  const load = /\b(crumb|leaf|seed|grain|sugar|petal|twig|nut)\b/.exec(words)?.[1], k = 1.2 / h, tMax = 6, y0 = 0.62, y = (t) => y0 + (1.2 * clamp(t, 0, tMax)) / tMax, x = -0.02;
  return like('up-wall', tMax, [mover('A', '', tMax, (t) => ({ x, y: y(t) }), () => ({ x: 0, y: (h / tMax) * k }), { size: { lift: 0.1, r: 0.16, top: 0.3 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -1.3, xHi: 0.9, yLo: 0.2, yHi: 2.3 }, cam: { fit: true, frame: 1.06, yaw: 20, pitch: 6, fov: 34, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(7), tone = [0xa9583f, 0xb5654a, 0x9c4f39, 0xbd7355].map((q) => K.matt(q, { roughness: 0.92 })), mortar = K.rounded(1.1, 3.4, 3.2, 0.01, K.matt(0xcfc6b6)); mortar.position.set(0.56, 1.7, -1.5); c.add(mortar);
      // bricks on the face it climbs and on the end the camera sees
      const face = new THREE.BoxGeometry(0.02, 0.17, 0.38), end = new THREE.BoxGeometry(0.34, 0.17, 0.02); for (let r = 0; r < 17; r++) { const Y = 0.1 + r * 0.195, off = r % 2 ? 0.2 : 0; for (let i = -4; i <= 4; i++) { const Z = i * 0.4 + off; if (Math.abs(Z) > 1.42) continue; /* (its near end just this side of the creature) */ const b = K.mesh(face, tone[Math.floor(rnd() * 4)]); b.position.set(0.004, Y, Z - 1.5); c.add(b); } for (let i = 0; i < 3; i++) { const b = K.mesh(end, tone[Math.floor(rnd() * 4)]); b.position.set(0.2 + i * 0.36 + (r % 2 ? -0.05 : 0.02), Y, 0.1); c.add(b); } }
      const f = figureOf(c, O, who, {}), g = new THREE.Group(); f.o.scale.multiplyScalar(0.34 / Math.max(f.L, f.h, 1e-4)); g.add(f.o); g.rotation.z = Math.PI / 2; c.add(g); const box = new THREE.Box3().setFromObject(f.o), back = box.max.x - box.min.x < 1e-3 ? 0.1 : -box.min.x;
      if (load) { const m = load === 'leaf' || load === 'petal' ? K.mesh(new THREE.CircleGeometry(0.09, 24), K.matt(load === 'leaf' ? 0x4d8a3c : 0xe7a0b4, { side: THREE.DoubleSide })) : K.mesh(new THREE.IcosahedronGeometry(0.05, 1), K.matt(/sugar|grain/.test(load) ? 0xf6f2e8 : 0xd9ab62, { roughness: 0.95, flatShading: true })); m.position.set(0, Math.max(back, 0.05) + 0.03, 0); g.add(m); }
      const line = K.mesh(new THREE.BoxGeometry(0.012, 1.2, 0.012), new THREE.MeshBasicMaterial({ color: 0x1f1a14 }), false); line.position.set(-0.62, y0 + 0.6, 0); c.add(line); for (const Y of [y0, y0 + 1.2]) { const q = K.mesh(new THREE.BoxGeometry(0.6, 0.01, 0.01), new THREE.MeshBasicMaterial({ color: 0x1f1a14 }), false); q.position.set(-0.36, Y, 0); c.add(q); }
      c.live((t, d, now) => { g.position.set(x, y(t) + (t > 0 && t < tMax ? 0.004 * Math.sin(t * 22) : 0), 0); f.step?.(clamp(t, 0, tMax)); f.live?.({ now, act: 'run' }); });
    },
    forces: (t) => (fin(W) ? [arrowAt(x - 0.16, y(t), 0, -1, 0.36, `Weight${load ? ` of the ${load}` : ''}`)] : fin(v('v')) ? [arrowAt(x - 0.2, y(t), 0, 1, 0.34, said('v', v('v'), 'm s^-1'), { hue: 'vel' })] : []),
    marks: (t) => [{ x: -0.7, y: y0 + 0.6, z: 0, label: said('h', h, 'm'), small: true, bare: true }, ...(t >= tMax - 1e-6 && fin(P) ? [{ x: -0.5, y: y0 + 1.42, z: 0, label: said('P', P, 'W'), bare: true }] : []), ...(t >= tMax - 1e-6 && !fin(P) && fin(v('t')) ? [{ x: -0.5, y: y0 + 1.42, z: 0, label: said('t', v('t'), 's'), bare: true }] : [])],
  });
}

/* ── held on an upright door or wall by a push into it: four forces, and it stays where it is ── */
export function onWall({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [W, P, N, Fr] = ['W', 'P', 'N', 'F'].map((s) => v(s)); if (![W, P, N, Fr].every(fin)) return null; const noun = things[0]?.is || 'block', fridge = /fridge|refrigerator/.test(words), mag = /magnet/.test(noun), y = mag || fridge ? 1.25 : 1.35, top = Math.max(W, P, N, Fr), L = (q) => clamp((0.62 * q) / top, 0.2, 0.62), Lx = (q) => clamp((0.4 * q) / top, 0.16, 0.4), slip = v('a') > 1e-6 ? v('a') : 0, yAt = (t) => y - (slip ? 0.85 * (Math.max(0, t - 1) / 3) ** 2 : 0); let deep = 0.12;
  return like('on-a-wall', 4, [mover('A', '', 4, (t) => ({ x: -0.06, y: yAt(t) }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.2, top: 0.3 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, room: { home: fridge ? 'kitchen' : 'living', x0: -3, x1: 2.4, back: -2.6, front: 4, h: 2.7, stand: null }, ink: INK, box: { xLo: -1.25, xHi: 1.05, yLo: 0.35, yHi: 2.1 }, cam: { fit: true, frame: 1.05, yaw: 24, pitch: 6, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), white = K.paint(0xe9edef);
      if (fridge) { const b = K.rounded(0.72, 1.9, 0.8, 0.03, white); b.position.set(0.37, 0.98, -0.1); c.add(b); const gap = K.mesh(new THREE.BoxGeometry(0.01, 0.012, 0.8), K.matt(0x7e878d)); gap.position.set(0.008, 0.72, -0.1); c.add(gap); for (const [Y, h] of [[1.55, 0.42], [0.55, 0.22]]) { const q = K.rounded(0.045, h, 0.035, 0.012, K.M.steel || K.paint(0x9aa4ab)); q.position.set(-0.035, Y, -0.42); c.add(q); } }
      else { const b = K.rounded(0.3, 2.5, 1.5, 0.01, K.matt(0xb9c4b4, { roughness: 0.95 })); b.position.set(0.16, 1.25, -0.4); c.add(b); }
      const f = figureOf(c, O, noun, { kg: v('m') }), g = new THREE.Group(); f.o.scale.multiplyScalar(0.3 / Math.max(f.L, f.h, 1e-4)); const bx = new THREE.Box3().setFromObject(f.o), ctr = bx.getCenter(new THREE.Vector3()), sz = bx.getSize(new THREE.Vector3()); f.o.position.sub(ctr); g.add(f.o); if (mag || sz.z < sz.x * 0.6) { g.rotation.y = -Math.PI / 2; deep = sz.z; } else deep = sz.x; g.position.set(-deep / 2, y, 0); c.add(g);
      if (slip) c.live((t) => { g.position.y = yAt(t); });
      if (!mag) { const hand = c.person(false, 'person'); hand.scale.setScalar(1.76); hand.position.set(-deep - 0.86, 0, 0.02); c.add(hand); c.live((t, d, now) => hand.userData.animate?.({ act: 'stand', now, pose: { sN: 1.45, sF: 1.3, eN: 0.12, eF: 0.2, aN: 0.12, aF: -0.12 } })); }
    },
    forces: (t) => { const y = yAt(t); return [arrowAt(-deep / 2, y - 0.16, 0, -1, L(W), said('W', W, 'N'), { z: 0.1 }), arrowAt(-deep / 2, y + 0.16, 0, 1, L(Fr), said('F', Fr, 'N'), { z: 0.1 }), arrowAt(-deep - 0.06 - Lx(P), y - 0.09, 1, 0, Lx(P), said('P', P, 'N'), { z: 0.2 }), arrowAt(0.02, y + 0.09, -1, 0, Lx(N) + deep + 0.08, said('N', N, 'N'), { z: 0.2 })]; },
    marks: () => (fin(v('mu')) && /\bcoefficient\b|\bmu\b|μ|about to|on the point|\bjust\b|least|minimum|smallest/i.test(words) ? [{ x: -0.95, y: 1.95, z: 0.1, label: said('mu', v('mu'), ''), bare: true }] : []),
  });
}

/* ── along, across and then straight up: the path in the air above a lawn, and the straight line back to the start ── */
export function threeWays({ words, things, v, like, mover, figureOf, makeObjects }) {
  const [a, b, h, r, d] = ['a', 'b', 'c', 'r', 'd'].map((s) => v(s)); if (![a, b, h, d].every((x) => x > 0)) return null;
  const n = [...words.matchAll(/\b(north|south|east|west|up|upwards|down|downwards)\b/g)].map((m) => m[1]).slice(0, 3); if (n.length < 3) return null; const D = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }, p = D[n[0]], q = D[n[1]], drop = /down/.test(n[2]) ? -1 : 1; if (!p || !q) return null;
  const k = 4.6 / Math.max(a, b, h), y0 = drop > 0 ? 0.5 : 0.5 + h * k, V = [[0, y0, 0], [p[0] * a * k, y0, p[1] * a * k]]; V.push([V[1][0] + q[0] * b * k, y0, V[1][2] + q[1] * b * k]); V.push([V[2][0], y0 + drop * h * k, V[2][2]]); const cx = (Math.min(...V.map((e) => e[0])) + Math.max(...V.map((e) => e[0]))) / 2, cz = (Math.min(...V.map((e) => e[2])) + Math.max(...V.map((e) => e[2]))) / 2; for (const e of V) { e[0] -= cx; e[2] -= cz; }
  const tMax = 7, S = a + b + h, cut = [0, (tMax * a) / S, (tMax * (a + b)) / S, tMax], at = (t0) => { const t = clamp(t0, 0, tMax), i = t < cut[1] ? 0 : t < cut[2] ? 1 : 2, u = (t - cut[i]) / (cut[i + 1] - cut[i]); return { i, p: V[i].map((x, j) => x + (V[i + 1][j] - x) * u) }; }, noun = things[0]?.is || 'bird', hi = Math.max(...V.map((e) => e[1]));
  const mid = (A, B) => ({ x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2, z: (A[2] + B[2]) / 2 }), wide = Math.max(...V.map((e) => Math.abs(e[0]) + 0.45 * Math.abs(e[2]))) + 0.9;
  return like('three-ways', tMax, [mover('A', '', tMax, (t) => ({ x: at(t).p[0], y: at(t).p[1] }), () => ({ x: 0, y: 0 }), { zAt: (t) => at(t).p[2], size: { lift: 0.2, r: 0.4, top: 0.6 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -wide, xHi: wide, yLo: 0, yHi: hi + 0.9 }, cam: { fit: true, frame: 1.1, yaw: 28, pitch: 20, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rod = (A, B, h0, w) => { const e = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = e.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(w, w, 1, 12), new THREE.MeshBasicMaterial({ color: h0, toneMapped: false })); const set = (P0, Q0) => { const f = new THREE.Vector3(Q0[0] - P0[0], Q0[1] - P0[1], Q0[2] - P0[2]), l = Math.max(f.length(), 1e-3); m.position.set((P0[0] + Q0[0]) / 2, (P0[1] + Q0[1]) / 2, (P0[2] + Q0[2]) / 2); m.scale.y = l; m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), f.divideScalar(l)); }; if (L > 0) set(A, B); c.add(m); return { m, set }; };
      c.add(K.country(0, 16, { back: 11, trees: 22, seed: 9 })); for (let i = 0; i < 3; i++) rod(V[i], V[i + 1], 0xfaf6ea, 0.022); const back = rod(V[0], [V[0][0], V[0][1] + 0.01, V[0][2]], 0x2f8f9d, 0.03);
      const pad = K.mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 40), K.paint(0x3a7d44)); pad.position.set(V[0][0], 0.02, V[0][2]); c.add(pad); if (drop > 0) { const post = K.mesh(new THREE.CylinderGeometry(0.03, 0.04, y0, 20), K.M.darkWood); post.position.set(V[0][0], y0 / 2, V[0][2]); c.add(post); }
      const f = figureOf(c, O, noun, {}), g = new THREE.Group(); f.o.scale.multiplyScalar(0.62 / Math.max(f.L, f.h, 1e-4)); g.add(f.o); c.add(g);
      c.live((t, dn, now) => { const e = at(t), A = V[e.i], B = V[e.i + 1]; g.position.set(e.p[0], e.p[1] - 0.05, e.p[2]); if (e.i < 2) g.rotation.y = Math.atan2(-(B[2] - A[2]), B[0] - A[0]); back.set(V[0], e.p); f.live?.({ now, act: 'fly', t }); f.step?.(t); f.fly?.(now); });
    },
    forces: () => [],
    marks: (t) => [...[[0, a, n[0]], [1, b, n[1]], [2, h, n[2]]].map(([i, x, w]) => ({ ...mid(V[i], V[i + 1]), label: `${said('', x, 'm').replace(/^[^\d]*/, '')} ${w.replace('wards', '')}`, small: true, bare: true })), ...(t >= tMax - 1e-6 ? [{ ...mid(V[0], V[3]), label: said('d', d, 'm'), bare: true }] : [])],
  });
}

/* ── a kite held still on its string: its weight, the pull of the string, and the wind across and up ── */
export function kiteHeld({ v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [W, T0, th, X, Y] = ['W', 'T', 'theta', 'X', 'Y'].map((s) => v(s)); if (![W, T0, th, X, Y].every(fin)) return null; const e = th * RAD, H = 3.3, hand = 1.28, run = Math.min(4.6, (H - hand) / Math.tan(e)), hy = hand + run * Math.tan(e), k = 1.5 / Math.max(W, T0, X, Y), L = (q) => Math.max(0.28, q * k), wob = (t) => 0.03 * Math.sin(t * 2.1);
  return like('kite', 6, [mover('A', '', 6, (t) => ({ x: run / 2, y: hy + wob(t) }), () => ({ x: 0, y: 0 }), { size: { lift: 0.2, r: 0.5, top: 0.8 } })], {
    backdrop: 'hill', mood: 'day', ruler: false, ink: INK, box: { xLo: -run / 2 - 1, xHi: run / 2 + 2, yLo: 0, yHi: hy + 1.9 }, cam: { fit: true, frame: 1.06, yaw: 10, pitch: 5, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, 'kite', {}), g = new THREE.Group(), man = c.person(false, 'person'), cd = K.cord(0.006); f.o.scale.multiplyScalar(1.15 / Math.max(f.L, f.h, 1e-4)); const bx = new THREE.Box3().setFromObject(f.o), ctr = bx.getCenter(new THREE.Vector3()); f.o.position.sub(ctr); g.add(f.o); g.rotation.set(0, -0.6, -0.35); c.add(g, man, cd.o); man.scale.setScalar(1.76); man.position.set(-run / 2 - 0.42, 0, 0);
      const st = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.022), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false })); m.userData.p = [((i * 5.3) % 11) - 5.5, 1.2 + ((i * 1.7) % 4.2), -0.8 - (i % 4) * 0.5]; c.add(m); return m; });
      c.live((t, d, now) => { const y = hy + wob(t); g.position.set(run / 2, y, 0); cd.set({ x: -run / 2, y: hand, z: 0 }, { x: run / 2, y, z: 0 }); man.userData.animate?.({ act: 'stand', now, pose: { sN: 1.1, sF: 1.0, eN: 0.5, eF: 0.55, aN: 0.08, aF: -0.1, lean: 0.08 } }); st.forEach((m) => { const [a, b, z] = m.userData.p; m.position.set(((a + t * 2.4 + 5.5) % 11) - 5.5, b, z); }); });
    },
    forces: (t) => { const x = run / 2, y = hy + wob(t); return [arrowAt(x, y, 0, -1, L(W), said('W', W, 'N'), { z: 0.1 }), arrowAt(x, y, -Math.cos(e), -Math.sin(e), L(T0), said('T', T0, 'N'), { z: 0.1 }), arrowAt(x, y, 1, 0, L(X), said('X', X, 'N'), { z: 0.1 }), arrowAt(x, y, 0, 1, L(Y), said('Y', Y, 'N'), { z: 0.1 })]; },
    marks: () => [{ x: -run / 2 + 0.78 * Math.cos(e / 2), y: hand + 0.78 * Math.sin(e / 2), z: 0, label: said('', th, '°').replace(/^[^\d]*/, ''), small: true, bare: true }],
  });
}

/* ── off the blocks: the push at its angle, and the part of it along the track ── */
export function offBlocks({ things, v, like, mover, arrowAt }) {
  const [Fo, th, X, a] = ['F', 'theta', 'X', 'a'].map((s) => v(s)); if (![Fo, th, X, a].every(fin)) return null; const e = th * RAD, tMax = 2.6, t0 = 1.5, acc = clamp(a, 2, 9), x = (t) => (t < t0 ? 0 : 0.5 * acc * (Math.min(t, tMax) - t0) ** 2), noun = things[0]?.is || 'sprinter', L = 1.7;
  return like('off-blocks', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: 0.8 }), (t) => ({ x: t < t0 ? 0 : acc * (t - t0), y: 0 }), { size: { lift: 0.3, r: 0.8, top: 1.1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -1.4, xHi: Math.min(x(tMax) + 1.2, 6), yLo: 0, yHi: 2.4 }, cam: { fit: true, frame: 1.06, yaw: 14, pitch: 8, fov: 36, lookY: 0.45, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, track = K.mesh(new THREE.PlaneGeometry(40, 5).rotateX(-Math.PI / 2), K.matt(0xb5523b, { roughness: 0.95 }), false); track.position.set(8, 0.012, 0); track.receiveShadow = true; c.add(track); const wh = new THREE.MeshBasicMaterial({ color: 0xf5f2ea }); for (const z of [-2.44, -1.22, 0.61, 1.83]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 0.05).rotateX(-Math.PI / 2), wh); m.position.set(8, 0.018, z); c.add(m); } const line = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 5).rotateX(-Math.PI / 2), wh); line.position.set(0.55, 0.019, 0); c.add(line);
      const rail = K.rounded(0.8, 0.04, 0.07, 0.01, K.M.steel || K.paint(0x9aa4ab)); rail.position.set(-0.55, 0.035, 0); c.add(rail); for (const [X0, z] of [[-0.42, 0.12], [-0.72, -0.12]]) { const p = K.rounded(0.05, 0.2, 0.13, 0.012, K.paint(0x22272c)); p.position.set(X0, 0.12, z); p.rotation.z = 0.7; c.add(p); }
      const man = c.person(false, noun); man.scale.setScalar(1.74); c.add(man); c.live((t, d, now) => { const s = x(t), q = clamp(s / 3, 0, 1); man.position.set(s - 0.1, 0, 0); man.userData.animate?.(t < t0 ? { act: 'stand', now, pose: { lean: -1.15, sN: 1.25, sF: 1.1, eN: 0.05, eF: 0.05, hN: 1.35, hF: 0.7, kN: -1.5, kF: -1.3, y: -0.2 } } : { act: 'run', dist: s * 0.62, now, lean: -0.75 + 0.55 * q }); });
    },
    forces: (t) => { const s = x(t) - 0.35; return [arrowAt(s, 0.55, Math.cos(e), Math.sin(e), L, said('F', Fo, 'N'), { z: 0.45 }), arrowAt(s, 0.55, 1, 0, L * Math.cos(e), said('X', X, 'N'), { z: 0.45 }), ...(t >= t0 ? [arrowAt(x(t) + 0.1, 2.05, 1, 0, 1, said('a', a, 'm s^-2'), { hue: 'acc' })] : [])]; },
    marks: (t) => [{ x: x(t) - 0.35 + 0.72 * Math.cos(e / 2), y: 0.55 + 0.72 * Math.sin(e / 2), z: 0.45, label: said('', th, '°').replace(/^[^\d]*/, ''), small: true, bare: true }],
  });
}

/* ── up (or down) through the ground: the lawn cut away, a tunnel left behind it ── */
export function burrows({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const s = v('s'), sp = v('v'), T0 = v('t'); if (![s, sp, T0].every((x) => x > 0) || !/\b(?:digs?|digging|burrows?|burrowing|tunnels?)\b/.test(words)) return null; const down = /\bdown(?:wards)?\b/.test(words) && !/\bup(?:wards)?\b|surface/.test(words), noun = /\b(mole|worm|earthworm|rabbit|badger|ant|beetle|gopher|robot|dog|fox)\b/.exec(words)?.[1] || things[0]?.is || 'mole', D = 1.7, tMax = 7, G = 2.1, y = (t) => { const u = clamp(t, 0, tMax) / tMax; return down ? G - D * u : G - D + D * u; };
  return like('burrows', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), () => ({ x: 0, y: (down ? -1 : 1) * (D / tMax) }), { size: { lift: 0, r: 0.2, top: 0.25 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -1.7, xHi: 1.7, yLo: 0.05, yHi: G + 0.95 }, cam: { fit: true, frame: 1.05, yaw: 10, pitch: 8, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(5), soil = K.matt(0x7a5236, { roughness: 1 }), under = K.matt(0x65432b, { roughness: 1 }), turf = K.matt(0x6fa443, { roughness: 1 });
      // a slab of the garden with its front face cut clean: turf, topsoil, clay with stones in it
      for (const [h, Y, m, w] of [[0.95, 0.475, under, 3.5], [1.08, 1.49, soil, 3.5], [0.09, 2.055, turf, 3.56]]) { const b = K.rounded(w, h, 1.9, 0.02, m); b.position.set(0, Y, -1.0); c.add(b); } const grey = [0x9a948a, 0x857e74, 0xb0a99c].map((q) => K.matt(q, { roughness: 0.9, flatShading: true }));
      for (let i = 0; i < 30; i++) { const X = (rnd() - 0.5) * 3.2, Y = 0.15 + rnd() * 1.7; if (Math.abs(X) < 0.34) continue; const m = K.mesh(new THREE.IcosahedronGeometry(0.02 + rnd() * 0.05, 1), grey[i % 3]); m.scale.set(1.3, 0.8, 0.5); m.position.set(X, Y, -0.045); c.add(m); }
      const blade = new THREE.InstancedMesh(new THREE.ConeGeometry(0.012, 0.12, 4), turf, 320), m4 = new THREE.Matrix4(); for (let i = 0; i < 320; i++) { m4.makeRotationZ((rnd() - 0.5) * 0.5); m4.setPosition((rnd() - 0.5) * 3.4, G + 0.05, -0.08 - rnd() * 1.8); blade.setMatrixAt(i, m4); } c.add(blade);
      const tun = K.mesh(new THREE.PlaneGeometry(0.34, 1), new THREE.MeshBasicMaterial({ color: 0x2b1b10 }), false), cap = K.mesh(new THREE.CircleGeometry(0.17, 32), new THREE.MeshBasicMaterial({ color: 0x2b1b10 }), false); c.add(tun, cap);
      const f = figureOf(c, O, noun, {}), g = new THREE.Group(); f.o.scale.multiplyScalar(0.44 / Math.max(f.L, f.h, 1e-4)); const bx = new THREE.Box3().setFromObject(f.o), ctr = bx.getCenter(new THREE.Vector3()); f.o.position.sub(ctr); g.add(f.o); g.rotation.z = down ? -Math.PI / 2 : Math.PI / 2; c.add(g);
      const hill = K.mesh(new THREE.SphereGeometry(0.3, 28, 14, 0, 2 * Math.PI, 0, Math.PI / 2), soil); hill.scale.y = 0.42; hill.position.set(0, G, -0.32); c.add(hill); const start = down ? G : G - D;
      c.live((t, d, now) => { const Y = y(t) + (t > 0 && t < tMax ? 0.012 * Math.sin(t * 9) : 0), lo = Math.min(start, Y), hi = Math.max(start, Y); g.position.set(0, Y, 0.1); tun.position.set(0, (lo + hi) / 2, -0.03); tun.scale.y = Math.max(hi - lo, 1e-3); cap.position.set(0, down ? Y : start, -0.03); hill.visible = down ? t > 0.4 : t > tMax * 0.9; const q = down ? clamp(t / 2, 0.2, 1) : clamp((t - tMax * 0.9) / (tMax * 0.1), 0.05, 1); hill.scale.set(q, 0.42 * q, q); f.step?.(t); f.live?.({ now, act: 'run' }); });
      const ink = new THREE.MeshBasicMaterial({ color: 0x1f1a14 }), rule = K.mesh(new THREE.BoxGeometry(0.014, D, 0.014), ink, false); rule.position.set(0.85, G - D / 2, 0.03); c.add(rule); for (const Y of [G, G - D]) { const b = K.mesh(new THREE.BoxGeometry(0.2, 0.014, 0.014), ink, false); b.position.set(0.85, Y, 0.03); c.add(b); }
    },
    forces: (t) => (t < tMax - 0.05 ? [arrowAt(-0.36, y(t) - (down ? -0.1 : 0.1), 0, down ? -1 : 1, 0.42, said('v', sp, 'm s^-1'), { z: 0.15, hue: 'vel' })] : []),
    marks: (t) => [{ x: 0.95, y: G - D / 2, z: 0.05, label: said('s', s, 'm'), small: true, bare: true }, ...(t >= tMax - 1e-6 ? [{ x: -0.62, y: G + 0.45, z: 0, label: said('t', T0, 's'), bare: true }] : [])],
  });
}

/* ── a catapult's rubber pulled back: the fork held on the bench, the pouch drawn back by the force ── */
export function bandPulled({ words, v, like, mover, arrowAt }) {
  if (!/\b(?:catapult|slingshot|(?:elastic|rubber) band)\b/.test(words) || /compress|squash/.test(words)) return null; const F1 = v('F'), k = v('k'), x = v('x'), U = v('E'); if (!fin(x)) return null;
  const top = 0.9, y = top + 0.42, tMax = 4, q = (t) => { const u = clamp((t - 0.5) / 2.2, 0, 1); return u * u * (3 - 2 * u); }, D = 0.72, X = (t) => -0.12 - D * q(t), fx = 0.42;
  return like('band', tMax, [mover('A', '', tMax, (t) => ({ x: fx + X(t), y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.08, top: 0.08 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, ink: INK, room: { x0: -2.4, x1: 2.4 }, box: { xLo: -1.25, xHi: 0.95, yLo: top - 0.15, yHi: top + 0.92 }, cam: { fit: true, frame: 1.06, yaw: 26, pitch: 12, fov: 34, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, wood = K.M.oak || K.matt(0xa8713c, { roughness: 0.6 }), V = (a, b, d) => new THREE.Vector3(a, b, d); c.add(K.bench(-1.7, 1.7, top, 0.8)); const vice = K.rounded(0.16, 0.1, 0.2, 0.012, K.paint(0x2f5d8a)); vice.position.set(fx, top + 0.05, 0); c.add(vice);
      const tube = (pts, r) => c.add(K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 14), wood)); tube([V(fx, top + 0.06, 0), V(fx, top + 0.24, 0)], 0.026); for (const z of [-1, 1]) { tube([V(fx, top + 0.22, 0), V(fx, top + 0.29, z * 0.06), V(fx, top + 0.36, z * 0.12), V(fx, top + 0.46, z * 0.13)], 0.022); const tie = K.mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.03, 20), K.matt(0x3b3f45)); tie.position.set(fx, y, z * 0.128); c.add(tie); }
      const cds = [-1, 1].map((z) => { const cd = K.cord(0.011, 0xc65a3a); c.add(cd.o); return { cd, z }; }), pouch = K.rounded(0.05, 0.1, 0.13, 0.02, K.matt(0x4a3020)), stone = K.mesh(new THREE.SphereGeometry(0.038, 28, 20), K.matt(0x8d8a83, { roughness: 0.9 })); c.add(pouch, stone);
      c.live((t) => { const p = fx + X(t); pouch.position.set(p, y, 0); stone.position.set(p + 0.045, y, 0); for (const { cd, z } of cds) cd.set({ x: fx, y, z: z * 0.128 }, { x: p, y, z: z * 0.055 }); });
      const was = K.mesh(new THREE.BoxGeometry(0.008, 0.3, 0.008), new THREE.MeshBasicMaterial({ color: 0x8b8478 }), false); was.position.set(fx - 0.12, top + 0.15, 0.2); c.add(was);
    },
    forces: (t) => (fin(F1) && q(t) > 0.15 ? [arrowAt(fx + X(t) - 0.05, y, -1, 0, 0.15 + 0.35 * q(t), said('F', F1, 'N'), { z: 0.05 })] : []),
    marks: (t) => (q(t) > 0.9 ? [{ x: fx - 0.12 - D / 2, y: y + 0.17, z: 0.1, label: said('x', x, 'm'), small: true, bare: true }, ...(fin(k) ? [{ x: fx + 0.2, y: y + 0.2, z: 0, label: said('k', k, 'N m^-1'), small: true, bare: true }] : []), ...(fin(U) ? [{ x: fx - 0.4, y: y + 0.36, z: 0, label: said('E', U, 'J'), bare: true }] : [])] : []),
  });
}

/* ── two balls on a light rod, balanced at their centre of mass ── */
export function rodBalanced({ v, like, mover, arrowAt }) {
  const [m1, m2, L, d] = [v('m', 'A') ?? v('m1'), v('m', 'B') ?? v('m2'), v('L'), v('d')]; if (![m1, m2, L, d].every((x) => x > 0)) return null; const k = 1.9 / L, xa = -d * k, xb = (L - d) * k, top = 0.9, y = top + 0.5, r = (m) => 0.17 * Math.cbrt(m / Math.max(m1, m2)), big = Math.max(m1, m2), ln = (m) => 0.18 + (0.34 * m) / big, rock = (t) => 0.05 * Math.exp(-t * 0.7) * Math.sin(t * 3.2);
  const at = (x, t) => [x * Math.cos(rock(t)), y - x * Math.sin(rock(t))];
  return like('rod-balanced', 6, [mover('A', '', 6, () => ({ x: 0, y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.2, top: 0.2 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, room: { x0: -2.4, x1: 2.4 }, ink: INK, box: { xLo: xa - 0.4, xHi: xb + 0.4, yLo: top - 0.12, yHi: y + 0.55 }, cam: { fit: true, frame: 1.1, yaw: 12, pitch: 9, fov: 34, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c; c.add(K.bench(-1.9, 1.9, top, 0.8)); const wedge = K.mesh(new THREE.CylinderGeometry(0.012, 0.17, 0.49, 4, 1).rotateY(Math.PI / 4), K.M.darkWood); wedge.position.set(0, top + 0.245, 0); c.add(wedge);
      const g = new THREE.Group(), rod = K.mesh(new THREE.CylinderGeometry(0.013, 0.013, xb - xa, 18).rotateZ(Math.PI / 2), K.M.steel || K.paint(0x9aa4ab)); rod.position.x = (xa + xb) / 2; g.add(rod); for (const [x, m, h] of [[xa, m1, 0xc8322c], [xb, m2, 0x2f5d8a]]) { const b = K.mesh(new THREE.SphereGeometry(r(m), 40, 28), K.paint(h)); b.position.x = x; g.add(b); } g.position.y = y; c.add(g); c.live((t) => { g.rotation.z = -rock(t); });
      const ink = new THREE.MeshBasicMaterial({ color: 0x1f1a14 }), line = K.mesh(new THREE.BoxGeometry(-xa, 0.008, 0.008), ink, false); line.position.set(xa / 2, y + 0.3, 0.02); c.add(line); for (const x of [xa, 0]) { const q = K.mesh(new THREE.BoxGeometry(0.008, 0.12, 0.008), ink, false); q.position.set(x, y + 0.3, 0.02); c.add(q); }
    },
    forces: (t) => [[xa, m1], [xb, m2]].map(([x, m]) => { const [X, Y] = at(x, t); return arrowAt(X, Y, 0, -1, ln(m), said('', m * (v('g') || 9.8), 'N').replace(/^[^\d]*/, ''), { z: 0.2 }); }),
    marks: () => [{ x: xa / 2, y: y + 0.4, z: 0, label: said('d', d, 'm'), bare: true }, { x: xa, y: y + 0.24, z: 0, label: `A · ${said('', m1, 'kg').replace(/^[^\d]*/, '')}`, small: true, bare: true }, { x: xb, y: y + 0.24, z: 0, label: `B · ${said('', m2, 'kg').replace(/^[^\d]*/, '')}`, small: true, bare: true }],
  });
}

/* ── hanging still on a thread ── */
export function onThread({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const W = v('W'), T0 = v('T'); if (![W, T0].every(fin)) return null; const noun = things[0]?.is || 'ball', out = /\b(branch|tree|spider|monkey|vine|web|sloth|caterpillar|crane)\b/.test(words), top = 2.55, y = 1.35, sw = (t) => 0.035 * Math.sin(t * 1.7), S = 0.62; let hh = S;
  return like('on-thread', 6, [mover('A', '', 6, (t) => ({ x: sw(t), y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.3, top: 0.3 } })], {
    backdrop: out ? 'field' : 'room', mood: out ? 'day' : 'evening', ruler: false, ...(out ? {} : { room: { x0: -2.4, x1: 2.4 } }), ink: INK, box: { xLo: -1.15, xHi: 1.15, yLo: 0.25, yHi: top + 0.15 }, cam: { fit: true, frame: 1.04, yaw: 12, pitch: 4, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rope = /\b(rope|cable|chain|vine)\b/.test(words);
      if (out) { const bark = K.matt(0x6a5138, { roughness: 1 }), leaf = [0x4d8a3c, 0x5f9a45, 0x3f7a3a].map((h) => K.matt(h, { roughness: 0.95, flatShading: true })), tr = K.mesh(new THREE.CylinderGeometry(0.2, 0.32, 4.4, 20), bark); tr.position.set(-1.7, 2.2, -0.25); c.add(tr); const br = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.7, 2.3, -0.25], [-0.8, 2.62, -0.1], [0, top + 0.05, 0], [1.0, 2.75, 0.05]].map((p) => new THREE.Vector3(...p))), 40, 0.055, 12), bark); c.add(br); for (let i = 0; i < 13; i++) { const m = K.mesh(new THREE.IcosahedronGeometry(0.17 + 0.05 * (i % 3), 1), leaf[i % 3]); m.position.set(-1.35 + i * 0.2, 2.86 + 0.12 * Math.sin(i * 2.3), -0.1 + 0.2 * Math.cos(i * 1.9)); c.add(m); } c.add(K.country(0, 20, { back: 12, trees: 24, seed: 23 })); }
      else { const bar = K.rounded(2.0, 0.08, 0.1, 0.012, K.M.darkWood); bar.position.set(0, top + 0.04, 0); c.add(bar); for (const x of [-1, 1]) { const p = K.rounded(0.08, top + 0.08, 0.1, 0.012, K.M.darkWood), f = K.rounded(0.12, 0.05, 0.8, 0.012, K.M.darkWood); p.position.set(x, (top + 0.08) / 2, 0); f.position.set(x, 0.025, 0); c.add(p, f); } }
      const f = figureOf(c, O, noun, { kg: v('m') }), g = new THREE.Group(); f.o.scale.multiplyScalar(S / Math.max(f.L, f.h, 1e-4)); const bx = new THREE.Box3().setFromObject(f.o), ctr = bx.getCenter(new THREE.Vector3()); hh = bx.max.y - bx.min.y; f.o.position.sub(ctr); g.add(f.o); c.add(g); const cd = K.cord(rope ? 0.016 : 0.006); c.add(cd.o); c.live((t, d, now) => { g.position.set(sw(t), y, 0); g.rotation.z = -sw(t) * 0.4; cd.set({ x: 0, y: top, z: 0 }, { x: sw(t), y: y + hh / 2, z: 0 }); f.live?.({ act: 'stand', now }); });
    },
    forces: (t) => [arrowAt(sw(t), y + hh / 2, 0, 1, 0.55, said('T', T0, 'N'), { z: 0.06 }), arrowAt(sw(t), y - hh * 0.35, 0, -1, 0.55, said('W', W, 'N'), { z: 0.3 })],
    marks: () => (fin(v('m')) ? [{ x: 0.5, y, z: 0.1, label: said('m', v('m'), 'kg'), small: true, bare: true }] : []),
  });
}

/* ── one of several goes off a raft, or a sheet of ice: the rest and what they are on go the other way ── */
export function oneOff({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }, { hull = null, names = ['u', 'V'] } = {}) {
  const [n, u, V] = ['n', 'u', 'V'].map((s) => v(s)); if (![n, u, V].every((x) => x > 0)) return null; const noun = things[0]?.is || 'person', ice = /\bice\b|iceberg|floe/.test(words), t0 = 1.4, tMax = 4.4, k = 1.7 / u, H = 0.95, N = Math.min(n, 8), wide = Math.max(2.4, N * 0.72 + 0.4), deck = 0.3, xr = (t) => -V * k * Math.max(0, Math.min(t, tMax) - t0), g0 = 6, lift = 1.5, xj = (t) => wide / 2 - 0.4 + u * k * Math.max(0, Math.min(t, tMax) - t0), yj = (t) => { const q = Math.max(0, Math.min(t, tMax) - t0); return Math.max(-0.25, deck + lift * q - 0.5 * g0 * q * q); };
  return like('one-off', tMax, [mover('A', '', tMax, (t) => ({ x: xj(t), y: yj(t) + H / 2 }), (t) => ({ x: t > t0 ? u : 0, y: 0 }), { size: { lift: 0, r: 0.4, top: 0.5 } })], {
    backdrop: 'sea', mood: 'day', ruler: false, ink: INK, box: { xLo: Math.min(-wide / 2 - 2.1, xr(tMax) - wide / 2 - 1.1), xHi: xj(tMax) + 1.1, yLo: -0.3, yHi: 2.3 }, cam: { fit: true, frame: 1.05, yaw: 12, pitch: 14, fov: 36, lookY: 0.45, lim: 60, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), sea = K.mesh(new THREE.CircleGeometry(120, 64).rotateX(-Math.PI / 2), K.matt(0x3a86a6, { roughness: 0.3 }), false); sea.position.y = 0.0; c.add(sea); const raft = new THREE.Group(); c.add(raft);
      if (ice) { const s = new THREE.Shape(), R = K.rng(3); for (let i = 0; i <= 18; i++) { const a = (i / 18) * 2 * Math.PI, q = 0.9 + 0.12 * ((i % 18 * 7) % 5) / 5, X = (wide / 2 + 0.12) * q * Math.cos(a), Z = 1.0 * q * Math.sin(a); i ? s.lineTo(X, Z) : s.moveTo(X, Z); } void R; const m = K.mesh(new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }).rotateX(-Math.PI / 2), K.matt(0xeef7fb, { roughness: 0.4 })); m.position.y = deck - 0.46; raft.add(m); for (let i = 0; i < 5; i++) { const b = K.mesh(new THREE.IcosahedronGeometry(0.5 + 0.4 * (i % 3), 1), K.matt(0xe4f1f7, { roughness: 0.5, flatShading: true })); b.position.set(-9 + i * 5, 0.05, -7 - 2 * (i % 2)); b.scale.set(1.6, 0.8, 1); c.add(b); } }
      else if (hull) { const q = objectOf(hull), o = O.build(q), s = (wide + 0.6) / q.size[0]; o.scale.multiplyScalar(s); o.position.y = -0.06; raft.add(o); }
      else { for (let i = 0; i < 7; i++) { const l = K.mesh(new THREE.CylinderGeometry(0.13, 0.13, wide, 20).rotateZ(Math.PI / 2), K.matt(i % 2 ? 0x8a6238 : 0x7a5530, { roughness: 0.95 })); l.position.set(0, deck - 0.13, -0.78 + i * 0.26); raft.add(l); } for (const x of [-0.36, 0.36]) { const b = K.rounded(0.12, 0.05, 1.9, 0.01, K.M.oak || K.matt(0xb98a55)); b.position.set(x * wide, deck + 0.02, 0); raft.add(b); } }
      const one = (i) => { const f = figureOf(c, O, noun, {}), g = new THREE.Group(); f.o.scale.multiplyScalar(H / Math.max(f.h, f.L * 0.9, 1e-4)); g.add(f.o); return { f, g, i }; }, stay = Array.from({ length: N - 1 }, (_, i) => one(i)), go = one(N); stay.forEach((s) => { s.g.position.set(-wide / 2 + 0.45 + s.i * ((wide - 1.1) / Math.max(1, N - 1)), deck, (s.i % 2 ? -1 : 1) * 0.28); raft.add(s.g); }); c.add(go.g);
      const spray = Array.from({ length: 14 }, (_, i) => { const m = K.mesh(new THREE.SphereGeometry(0.045, 12, 8), K.matt(0xe8f6fb)); m.userData.a = (i / 14) * 2 * Math.PI; c.add(m); return m; }), tw = t0 + (lift + Math.sqrt(lift * lift + 2 * g0 * (deck + 0.2))) / g0;
      c.live((t, d, now) => { raft.position.x = xr(t); raft.position.y = 0.012 * Math.sin(t * 2.4); go.g.position.set(xj(t), yj(t), 0); for (const s of [...stay, go]) { s.f.live?.({ act: 'stand', now: now + s.i * 400 }); } go.g.rotation.z = t > t0 ? -Math.min(0.9, (t - t0) * 0.9) : 0; const q = t - tw; for (const m of spray) { m.visible = q > 0 && q < 0.8; m.position.set(xj(tw) + Math.cos(m.userData.a) * q * 1.1, Math.max(0, 1.7 * q - 2.4 * q * q), Math.sin(m.userData.a) * q * 1.1); } });
    },
    forces: (t) => (t > t0 + 0.05 ? [arrowAt(xj(t) + 0.35, yj(t) + H * 0.6, 1, 0, 0.85, said(names[0], u, 'm s^-1'), { z: 0.2, hue: 'vel' }), arrowAt(xr(t) - wide / 2 - 0.02, 0.62, -1, 0, clamp((0.85 * V) / u, 0.35, 0.85), said(names[1], V, 'm s^-1'), { z: 0.5, hue: 'vel' })] : []),
    marks: () => [],
  });
}

/* ── down a slant line through the air, faster and faster ── */
export function swoop({ things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [a, u, s, th, T0] = ['a', 'u', 's', 'theta', 't'].map((q) => v(q)); if (![a, u, s, th].every(fin) || !(s > 0) || !(th > 0 && th < 90)) return null; const e = th * RAD, k = Math.min(5 / (s * Math.cos(e)), 3.6 / (s * Math.sin(e))), T = T0 > 0 ? T0 : (Math.sqrt(u * u + 2 * a * s) - u) / a, tMax = clamp(T, 2.4, 6), y0 = 0.9 + s * Math.sin(e) * k, x0 = (-s * Math.cos(e) * k) / 2, d = (t) => { const q = (clamp(t, 0, tMax) / tMax) * T; return (u * q + 0.5 * a * q * q) * k; }, P = (t) => ({ x: x0 + d(t) * Math.cos(e), y: y0 - d(t) * Math.sin(e) }), w = (t) => u + a * (clamp(t, 0, tMax) / tMax) * T, noun = things[0]?.is || 'eagle';
  return like('swoop', tMax, [mover('A', '', tMax, P, () => ({ x: 1, y: -1 }), { size: { lift: 0, r: 0.3, top: 0.3 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: x0 - 0.9, xHi: -x0 + 1.4, yLo: 0, yHi: y0 + 0.7 }, cam: { fit: true, frame: 1.05, yaw: 12, pitch: 7, fov: 36, lookY: 0.5, lim: 60, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, noun, {}), g = new THREE.Group(); f.o.scale.multiplyScalar(0.8 / Math.max(f.L, f.h, 1e-4)); const bx = new THREE.Box3().setFromObject(f.o); f.o.position.sub(bx.getCenter(new THREE.Vector3())); g.add(f.o); g.rotation.z = -e; c.add(g, K.country(0, 22, { back: 12, trees: 26, seed: 31 }));
      const dots = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshBasicMaterial({ color: 0x2f8f9d, toneMapped: false })), q = (i / 25) * s * k; m.position.set(x0 + q * Math.cos(e), y0 - q * Math.sin(e), 0); m.userData.q = q; c.add(m); return m; }), lev = K.mesh(new THREE.BoxGeometry(1.5, 0.012, 0.012), new THREE.MeshBasicMaterial({ color: 0x1f1a14 }), false); lev.position.set(x0 + 0.75, y0, 0); c.add(lev);
      c.live((t, dn, now) => { const p = P(t); g.position.set(p.x, p.y, 0); for (const m of dots) m.visible = m.userData.q <= d(t); f.live?.({ now, act: 'fly', t }); f.step?.(t); });
    },
    forces: (t) => { const p = P(t), c = Math.cos(e), q = Math.sin(e), W = Math.max(...[w(tMax), 1e-9]); return [...(w(t) > 0.02 * W ? [arrowAt(p.x + 0.4 * c, p.y - 0.4 * q, c, -q, 0.2 + (0.8 * w(t)) / W, said('v', w(t), 'm s^-1'), { hue: 'vel' })] : []), arrowAt(p.x - 0.3 * q, p.y - 0.42 * c - 0.1, c, -q, 0.6, said('a', a, 'm s^-2'), { hue: 'acc' })]; },
    marks: (t) => [{ x: x0 + 0.85 * Math.cos(e / 2), y: y0 - 0.85 * Math.sin(e / 2), z: 0, label: said('', th, '°').replace(/^[^\d]*/, ''), small: true, bare: true }, ...(t >= tMax - 1e-6 ? [{ x: 0.35 * Math.sin(e), y: (y0 + 0.9) / 2 + 0.35 * Math.cos(e) + 0.15, z: 0, label: said('s', s, 'm'), bare: true }] : [])],
  });
}

/* ── a hammer brought down on a post, and stopped by it ── */
export function hammered({ words, v, like, mover, arrowAt }) {
  const [u, F0, tt] = ['u', 'F', 't'].map((q) => v(q)); if (![u, F0].every(fin) || !/hammer|\bmallet/.test(words)) return null; const nail = /\bnail\b/.test(words), t1 = 1.5, tMax = 3.2, py = nail ? 0.95 : 0.92, R = 0.95, up = 1.25, ang = (t) => (t < 0.5 ? up : t < t1 ? up * (1 - ((t - 0.5) / (t1 - 0.5)) ** 2) : 0), sink = (t) => (t < t1 ? 0 : 0.05 * Math.min(1, (t - t1) / 0.12)), hx = -R, tip = (t) => ({ x: hx + R * Math.cos(ang(t)), y: py + 0.09 + R * Math.sin(ang(t)) - sink(t) });
  return like('hammered', tMax, [mover('A', '', tMax, tip, (t) => ({ x: 0, y: t < t1 ? -u : 0 }), { size: { lift: 0, r: 0.15, top: 0.15 } })], {
    backdrop: nail ? 'room' : 'field', mood: 'day', ruler: false, ink: INK, ...(nail ? { room: { x0: -2.4, x1: 2.4 } } : {}), box: { xLo: -1.75, xHi: 1.15, yLo: 0, yHi: 2.2 }, cam: { fit: true, frame: 1.05, yaw: 14, pitch: 8, fov: 36, lookY: 0.5, lim: 60, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, wood = K.M.oak || K.matt(0xb98a55), steel = K.M.steel || K.paint(0x6a7480), g = new THREE.Group(), post = new THREE.Group();
      if (nail) { c.add(K.bench(-1.0, 1.0, 0.8, 0.7)); const n = K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 14), steel), h = K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 20), steel); n.position.y = py - 0.075; h.position.y = py; post.add(n, h); } else { const p = K.mesh(new THREE.CylinderGeometry(0.075, 0.08, 1.2, 28), wood); p.position.y = py - 0.6; post.add(p); c.add(K.country(0, 18, { back: 11, trees: 22, seed: 27 })); for (const X of [1.6, 3.2]) { const q = p.clone(); q.position.set(X, py - 0.6, 0); c.add(q); } for (const Y of [0.4, 0.75]) { const r = K.rounded(1.6, 0.09, 0.035, 0.01, wood); r.position.set(2.4, Y, 0.08); c.add(r); } }
      const sh = K.mesh(new THREE.CylinderGeometry(0.018, 0.022, R + 0.1, 16).rotateZ(Math.PI / 2), wood), hd = K.mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 28), steel); sh.position.x = R / 2; hd.position.x = R; hd.position.y = 0; g.add(sh, hd); c.add(post, g); const man = c.person(false, 'person'); man.scale.setScalar(1.74); man.position.set(hx - 0.42, 0, -0.03); c.add(man);
      c.live((t, d, now) => { post.position.y = -sink(t); const q = ang(t); g.position.set(hx, py + 0.12 - sink(t), 0); g.rotation.z = q; man.userData.animate?.({ act: 'stand', now, pose: { sN: 0.75 + 0.55 * q, sF: 0.85 + 0.55 * q, eN: 0.35, eF: 0.3, aN: 0.05, aF: -0.12, lean: -0.22 + 0.16 * q } }); });
    },
    forces: (t) => { const p = tip(t); return t < t1 ? (t > 0.5 ? [arrowAt(p.x + 0.16, p.y, Math.sin(ang(t)) * 0.99, -Math.cos(ang(t)), 0.25 + (0.45 * (t - 0.5)) / (t1 - 0.5), t > t1 - 0.35 ? said('u', u, 'm s^-1') : '', { z: 0.1, hue: 'vel' })] : []) : [arrowAt(0.0, py + 0.16, 0, 1, 0.85, said('F', F0, 'N'), { z: 0.1 })]; },
    marks: (t) => (t >= t1 && fin(tt) ? [{ x: 0.5, y: py + 0.1, z: 0, label: said('t', tt, 's'), small: true, bare: true }] : []),
  });
}

/* ── all its speed turned to height: over a bar on a pole, or up a smooth curve ── */
export function toHeight({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const sp = v('v'), h = v('h'), g = v('g') || 9.8; if (!(sp > 0) || !(h > 0)) return null; const noun = things[0]?.is || 'ball', vault = /\bvault/.test(words);
  if (vault) {
    const k = Math.min(1, 4.6 / h), H = h * k, run = 3.4, t1 = 1.7, t2 = 3.5, tMax = 4.6, base = 0.05, L = Math.max(H * 0.92, 1.6), P = (t) => { if (t < t1) return { x: -run - L * 0.9 + (run * t) / t1, y: base, q: 0 }; const q = clamp((t - t1) / (t2 - t1), 0, 1), e = 1 - (1 - q) ** 1.8; if (t < t2) return { x: -L * 0.9 + L * 0.9 * q, y: base + H * e, q }; const f = t - t2; return { x: 0.75 * f, y: Math.max(0.55, base + H - 4.2 * f * f), q: 1 }; };
    return like('vault', tMax, [mover('A', '', tMax, (t) => P(t), (t) => ({ x: t < t1 ? sp : 0, y: 0 }), { size: { lift: 0.4, r: 0.6, top: 0.9 } })], {
      backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -run - L * 0.9 - 0.4, xHi: 2.2, yLo: 0, yHi: H + 1.2 }, cam: { fit: true, frame: 1.05, yaw: 14, pitch: 6, fov: 36, lookY: 0.48, lim: 70, lean: 0 },
      build(c) {
        const { P: K, THREE } = c, tr = K.mesh(new THREE.PlaneGeometry(30, 1.4).rotateX(-Math.PI / 2), K.matt(0xb5523b, { roughness: 0.95 }), false); tr.position.set(-15.4, 0.014, 0); c.add(tr, K.country(0, 24, { back: 13, trees: 28, seed: 37 })); const mat = K.rounded(2.4, 0.55, 2.6, 0.08, K.matt(0x2f62a8, { roughness: 0.85 })); mat.position.set(1.35, 0.28, 0); c.add(mat);
        for (const z of [-1.15, 1.15]) { const p = K.mesh(new THREE.CylinderGeometry(0.03, 0.035, H + 0.5, 20), K.paint(0xf1efe6)); p.position.set(0.1, (H + 0.5) / 2, z); c.add(p); } const bar = K.mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.36, 16).rotateX(Math.PI / 2), K.paint(0xe0a02c)); bar.position.set(0.1, base + H - 0.06, 0); c.add(bar);
        const man = c.person(false, 'person'); man.scale.setScalar(1.72); const w = new THREE.Group(); w.add(man); c.add(w); const pole = K.cord(0.02, K.paint(0xd9c08a)); c.add(pole.o); const rule = K.mesh(new THREE.BoxGeometry(0.014, H, 0.014), new THREE.MeshBasicMaterial({ color: 0x1f1a14 }), false); rule.position.set(1.95, base + H / 2, 1.35); c.add(rule);
        c.live((t, d, now) => { const p = P(t); w.position.set(p.x, p.y, 0); if (t < t1) { w.rotation.z = 0; man.userData.animate?.({ act: 'run', dist: p.x * 0.6, now }); pole.set({ x: p.x - 0.9, y: 1.0, z: 0.16 }, { x: p.x + L * 0.75, y: 1.0 + (1 - t / t1) * 0.9, z: 0.16 }); } else { const q = p.q; w.rotation.z = t < t2 ? -1.35 * q : -1.45; man.userData.animate?.({ act: 'stand', now, pose: { sN: 2.5 - 1.1 * q, sF: 2.4 - 1.1 * q, eN: 0.25, eF: 0.3, aN: 0.05, aF: 0.05, hN: 0.35, hF: 0.15, kN: -0.3, kF: -0.2 } }); if (t < t2) pole.set({ x: -0.12, y: 0.03, z: 0.1 }, { x: p.x + 0.12, y: p.y + 1.15 - 0.95 * q, z: 0.1 }); else { const f = Math.min(1, (t - t2) / 0.8); pole.set({ x: -0.12, y: 0.03, z: 0.1 }, { x: -0.12 - L * Math.sin(f * 1.5), y: 0.05 + L * Math.cos(f * 1.5), z: 0.1 }); } } });
      },
      forces: (t) => (t < t1 ? [arrowAt(P(t).x + 0.35, 1.05, 1, 0, 0.9, said('v', sp, 'm s^-1'), { z: 0.3, hue: 'vel' })] : []),
      marks: (t) => (t >= t2 - 0.05 ? [{ x: 2.05, y: base + H / 2, z: 1.35, label: said('h', h, 'm'), bare: true }] : []),
    });
  }
  // up a smooth curve: level ground, then a quarter-pipe swept up to a little over the height
  const H = 2.1, k = H / h, flat = 2.6, Rr = H * 1.25, pt = (s) => { if (s < flat) return { x: -flat + s, y: 0, q: 0 }; const a = Math.min((s - flat) / Rr, 1.5); return { x: Rr * Math.sin(a), y: Rr * (1 - Math.cos(a)), q: a }; }, G = 3.2, V0 = Math.sqrt(2 * G * H), path = [0]; { let s = 0, dt = 0.004; for (let i = 0; i < 6000; i++) { const y = pt(s).y, w2 = V0 * V0 - 2 * G * y; if (w2 <= 1e-3) break; s += Math.sqrt(w2) * dt; path.push(s); } } const tMax = path.length * 0.004 + 0.6, sAt = (t) => path[Math.min(path.length - 1, Math.max(0, Math.round(t / 0.004)))], p = (t) => pt(sAt(t)), w = (t) => sp * Math.sqrt(Math.max(0, 1 - p(t).y / H)); void k;
  return like('to-height', tMax, [mover('A', '', tMax, p, (t) => ({ x: w(t), y: 0 }), { size: { lift: 0.2, r: 0.3, top: 0.5 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -flat - 0.6, xHi: Rr + 0.9, yLo: -0.1, yHi: H + 0.9 }, cam: { fit: true, frame: 1.06, yaw: 14, pitch: 8, fov: 36, lookY: 0.48, lim: 60, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), prof = []; for (let i = 0; i <= 60; i++) { const q = pt(flat + (i / 60) * Rr * 1.42); prof.push([q.x, q.y]); } const s = new THREE.Shape(); s.moveTo(-0.01, -0.2); for (const [x, y] of prof) s.lineTo(x, y); s.lineTo(Rr + 0.35, prof.at(-1)[1]); s.lineTo(Rr + 0.35, -0.2); s.closePath(); const hill = K.mesh(new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false, curveSegments: 60 }), K.matt(/snow|ice|ski/.test(words) ? 0xf3f7fa : 0xc9b48a, { roughness: 0.6 })); hill.position.z = -0.75; hill.receiveShadow = true; c.add(hill); const lane = K.rounded(flat + 1.6, 0.03, 1.5, 0.01, K.matt(/snow|ice|ski/.test(words) ? 0xf3f7fa : 0xc9b48a, { roughness: 0.6 })); lane.position.set(-(flat + 1.6) / 2, -0.015, 0); c.add(lane, K.country(0, 20, { back: 12, trees: 24, seed: 29 }));
      const f = figureOf(c, O, noun, {}), g0 = new THREE.Group(); if (!f.person) f.o.scale.multiplyScalar(clamp(0.45 / Math.max(f.L, f.h, 1e-4), 0.05, 6)); g0.add(f.o); c.add(g0); const rule = K.mesh(new THREE.BoxGeometry(0.014, H, 0.014), new THREE.MeshBasicMaterial({ color: 0x1f1a14 }), false); rule.position.set(-0.35, H / 2, 0.8); c.add(rule); const lv = K.mesh(new THREE.BoxGeometry(Rr * 0.9 + 0.35, 0.01, 0.01), new THREE.MeshBasicMaterial({ color: 0x1f1a14 }), false); lv.position.set((Rr * 0.9 - 0.35) / 2, H, 0.8); c.add(lv);
      c.live((t, d, now) => { const q = p(t); g0.position.set(q.x, q.y, 0); g0.rotation.z = q.q; f.spin ? f.spin(sAt(t)) : f.roll?.(sAt(t)); f.step?.(sAt(t)); f.live?.({ now, act: 'stand' }); });
    },
    forces: (t) => { const q = p(t), W = w(t) / sp; return W > 0.03 ? [arrowAt(q.x + 0.3 * Math.cos(q.q) - 0.25 * Math.sin(q.q), q.y + 0.3 * Math.sin(q.q) + 0.25 * Math.cos(q.q), Math.cos(q.q), Math.sin(q.q), 0.2 + 0.8 * W, W > 0.98 ? said('v', sp, 'm s^-1') : 'v', { z: 0.3, hue: 'vel' })] : []; },
    marks: (t) => (t > tMax - 0.65 ? [{ x: -0.45, y: H / 2, z: 0.8, label: said('h', h, 'm'), bare: true }] : []),
  });
}
