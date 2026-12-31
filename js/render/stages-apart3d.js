// stages-apart3d.js — TWO THAT SET OFF TOGETHER, one way or two ways or at right angles, and how far apart they get; and a
// DRAWBRIDGE held level by the chain at its end. Stages as js/render/sketch3d.js calls them: the numbers are the engine's.

import { T, num } from '../notation.js';
import { quantityText as said } from './sketch2d.js';
import { seaAround } from './stages3d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true });
const INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

/* ── two from the one place: the line between them grows, and its length is said as they stop ── */
export function setApart({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  // (from rest, each at an acceleration of its own: how far each goes is as the square of the time)
  const acc = res.setup === 'apart_accel', t0 = v('t'), d = v('d'), u = acc ? (v('a') * t0) / 2 : v('u'), w = acc ? (v('b') * t0) / 2 : v('w'); if (![u, w, t0, d].every((x) => fin(x) && x > 0)) return null;
  const way = res.setup === 'apart_same' || acc ? 0 : res.setup === 'apart_away' ? 1 : 2, tm = 6, tMax = tm + 1, far = Math.max(u, w) * t0, k = 7.5 / far, wet = /\b(?:boats?|ships?|yachts?|ferr(?:y|ies)|harbour|sea|swimmers?|ducks?|dolphins?)\b/.test(words), g = (t) => (clamp(t, 0, tm) / tm) ** (acc ? 2 : 1) * t0 * k;
  const X0 = way === 0 ? -4 : way === 1 ? (u - w) * t0 * k * 0.5 : -2.8, Z0 = way === 2 ? 3 : 0, dA = way === 1 ? [-1, 0] : [1, 0], dB = way === 2 ? [0, -1] : [1, 0], zA = way === 2 ? 0 : 0.75, zB = way === 2 ? 0 : -0.75;
  const A = (t) => ({ x: X0 + dA[0] * u * g(t), z: Z0 + zA }), B = (t) => ({ x: X0 + dB[0] * w * g(t), z: Z0 + zB + dB[1] * w * g(t) }), S = 1.15; let hA = 1, hB = 1;
  const xs = [A(0).x, A(tm).x, B(0).x, B(tm).x];
  return like('set-apart', tMax, [mover('A', '', tMax, (t) => ({ x: A(t).x, y: 0 }), () => ({ x: dA[0] * u, y: 0 }), { zAt: (t) => A(t).z, size: { lift: 0.4, r: 0.5, top: 1 } }), mover('B', '', tMax, (t) => ({ x: B(t).x, y: 0 }), () => ({ x: dB[0] * w, y: 0 }), { zAt: (t) => B(t).z, size: { lift: 0.4, r: 0.5, top: 1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: Math.min(...xs) - 1.2, xHi: Math.max(...xs) + 1.8, yLo: 0, yHi: way === 2 ? 5 : 2.4 }, cam: { fit: true, frame: 1.06, yaw: way === 2 ? 0 : 6, pitch: way === 2 ? 42 : 20, fov: 36, lookY: way === 2 ? 0.1 : 0.4, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), put = (i, at, dir) => { const f = figureOf(c, O, things[i]?.is || 'person', { second: i === 1 }), o = new THREE.Group(); f.o.scale.multiplyScalar((f.person ? 1.5 : S) / Math.max(f.h, f.L, 1e-4)); o.add(f.o); o.rotation.y = Math.atan2(-dir[1], dir[0]); c.add(o); return { f, o, at }; };
      const a = put(0, A, dA), b = put(1, B, dB); hA = a.f.person ? 1.5 : (S * a.f.h) / Math.max(a.f.h, a.f.L); hB = b.f.person ? 1.5 : (S * b.f.h) / Math.max(b.f.h, b.f.L);
      c.add(K.country(0, 20, { back: way === 2 ? 14 : 9, trees: 26, seed: 71 })); if (wet) { const sea = K.mesh(new THREE.PlaneGeometry(200, 34).rotateX(-Math.PI / 2), K.matt(0x58b6d6, { roughness: 0.35 }), false); sea.position.set(0, 0.012, 10); sea.receiveShadow = true; c.add(sea); }
      const wheels = /\b(?:cars?|lorr(?:y|ies)|vans?|bus(?:es)?|motorbikes?|cyclists?|trucks?|taxis?|scooters?)\b/.test(words); if (wheels && way !== 2) { const rd = K.rounded(90, 0.02, 3.1, 0.004, K.matt(0x5b5f64, { roughness: 1 })); rd.position.set(0, 0.004, 0); rd.castShadow = false; c.add(rd); for (let i = -20; i < 21; i++) { const q = K.rounded(0.7, 0.004, 0.06, 0.001, K.matt(0xf4f2ec)); q.position.set(i * 1.6, 0.02, 0); q.castShadow = false; c.add(q); } }
      const post = K.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 16), K.M.darkWood), flag = K.rounded(0.42, 0.24, 0.02, 0.006, K.paint(0xc9372c)); post.position.set(X0, 0.45, Z0 - (way === 2 ? -0.7 : 1.7)); flag.position.set(X0 + 0.22, 0.78, post.position.z); c.add(post, flag);
      const mat = new THREE.MeshBasicMaterial({ color: 0x1f6f68 }), line = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 8), mat), up = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3(); c.add(line);
      c.live((t, dn, now) => { for (const q of [a, b]) { const p = q.at(t), l = Math.hypot(p.x - q.at(0).x, p.z - q.at(0).z), going = t < tm - 0.01; q.o.position.set(p.x, 0, p.z); q.f.spin ? q.f.spin(l) : q.f.roll?.(l); q.f.step?.(l); q.f.live?.({ act: going ? 'run' : 'stand', dist: l * 0.6, now }); }
        const p = A(t), r = B(t), z1 = way === 2 ? p.z : 0, z2 = way === 2 ? r.z : 0; dv.set(r.x - p.x, 0, z2 - z1); const L = dv.length(); line.visible = L > 0.1; if (L > 0.1) { line.scale.set(1, L, 1); line.position.set((p.x + r.x) / 2, 0.06, (z1 + z2) / 2); line.quaternion.setFromUnitVectors(up, dv.normalize()); } });
    },
    forces: (t) => { const p = A(t), r = B(t), big = Math.max(u, w), L = (s) => 0.55 + (1.1 * s) / big; if (acc) return t >= tm ? [] : [arrowAt(p.x, hA + 0.2, 1, 0, L(u), said('a', v('a'), 'm s^-2'), { z: p.z + 0.1, hue: 'acc' }), arrowAt(r.x, hB + 0.2, 1, 0, L(w), said('a', v('b'), 'm s^-2'), { z: r.z, hue: 'acc' })]; return [arrowAt(p.x, hA * 0.55, dA[0], 0, L(u), said('', u, 'm s^-1').replace(/^[^\d]*/, ''), { z: p.z + 0.1, hue: 'vel' }), arrowAt(r.x, hB * 0.55, dB[0], 0, L(w), said('', w, 'm s^-1').replace(/^[^\d]*/, ''), { z: r.z, dz: dB[1], hue: 'vel' })]; },
    marks: (t) => { const p = A(t), r = B(t); return t < tm - 0.02 ? [] : [{ x: (p.x + r.x) / 2, y: 0.12, z: way === 2 ? (p.z + r.z) / 2 : 0, label: T`${n3(d)} [m]`, bare: true }]; },
  });
}

/* ── a bridge or a trapdoor hinged at one end, a chain straight up from the other ── */
export function heldLevel({ words, v, like, mover, arrowAt }) {
  const W = v('W'), P = v('T'), H = v('H'), L0 = v('L'); if (![W, P, H].every((x) => fin(x) && x > 0)) return null;
  const castle = /drawbridge|castle|moat/.test(words), L = castle ? 5 : 3.2, y = castle ? 1.1 : 1.3, top = y + (castle ? 3.6 : 2.2), len = (f) => 0.5 + (1.1 * f) / W, tMax = 4;
  return like('held-level', tMax, [mover('A', '', tMax, () => ({ x: L / 2, y }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.3, top: 0.2 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: castle ? -2.2 : -0.9, xHi: L + 1, yLo: 0, yHi: top + (castle ? 1 : 0.5) }, cam: { fit: true, frame: 1.05, yaw: castle ? -22 : -14, pitch: 8, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, stone = K.matt(0xa9a294, { roughness: 1 }), pale = K.matt(0xbdb6a7, { roughness: 1 }), wood = K.M.darkWood, W0 = castle ? 2.4 : 0.8; c.add(K.country(0, 24, { back: 14, trees: 26, seed: 37 }));
      if (castle) {
        for (const s of [-1, 1]) { const tw = K.mesh(new THREE.CylinderGeometry(1.0, 1.1, top + 1.2, 28), stone); tw.position.set(-1.1, (top + 1.2) / 2, s * 2.2); c.add(tw); for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * Math.PI, m = K.rounded(0.36, 0.42, 0.24, 0.02, pale); m.position.set(-1.1 + 0.92 * Math.cos(a), top + 1.4, s * 2.2 + 0.92 * Math.sin(a)); m.rotation.y = -a + Math.PI / 2; c.add(m); } for (const h of [1.9, 3.3]) { const q = K.rounded(0.05, 0.7, 0.13, 0.01, K.matt(0x2b2a28)); q.position.set(-0.07, h, s * 2.2); c.add(q); } }
        const wall = K.rounded(1.1, 1.5, 2.6, 0.03, stone), gate = K.rounded(0.2, 2.6, 2.3, 0.02, K.matt(0x2e2a26)); wall.position.set(-1.0, top - 0.25, 0); gate.position.set(-1.05, y + 1.2, 0); c.add(wall, gate); for (let i = -4; i <= 4; i++) { const b = K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 8), K.M.steel); b.position.set(-0.9, y + 1.25, i * 0.26); c.add(b); }
        const sill = K.rounded(1.4, y, 2.6, 0.02, pale), bank = K.rounded(3, y * 0.9, 6, 0.05, K.matt(0x84b45c, { roughness: 1 })), moat = K.mesh(new THREE.PlaneGeometry(L + 2.4, 40).rotateX(-Math.PI / 2), K.matt(0x4f9fbd, { roughness: 0.3 }), false); sill.position.set(-0.75, y / 2 - 0.09, 0); bank.position.set(L + 2.35, y * 0.45 - 0.12, 0); moat.position.set(L / 2, 0.02, 0); c.add(sill, bank, moat);
        const arm = K.rounded(L + 0.7, 0.2, 0.2, 0.02, wood); for (const s of [-1, 1]) { const q = arm.clone(); q.position.set(L / 2 - 0.35, top, s * W0 * 0.42); c.add(q); }
      } else { const post = K.rounded(0.24, y + 0.5, 0.9, 0.02, stone); post.position.set(-0.16, (y + 0.5) / 2, 0); c.add(post); for (const x of [L - 0.55, L + 0.55]) { const q = K.rounded(0.09, top, 0.09, 0.01, K.M.steel); q.position.set(x, top / 2, -0.7); c.add(q); } const bar = K.rounded(1.3, 0.1, 0.1, 0.01, K.M.steel), out = K.rounded(0.1, 0.1, 0.8, 0.01, K.M.steel); bar.position.set(L, top, -0.7); out.position.set(L, top, -0.35); c.add(bar, out); }
      const n = castle ? 12 : 1; for (let i = 0; i < n; i++) { const p = K.rounded(L / n - (n > 1 ? 0.02 : 0), 0.14, W0, 0.012, K.M.oak || wood); p.position.set(((i + 0.5) * L) / n, y - 0.07, 0); c.add(p); } const pin = K.mesh(new THREE.CylinderGeometry(0.075, 0.075, W0 + 0.14, 20).rotateX(Math.PI / 2), K.M.steel); pin.position.set(0, y - 0.07, 0); c.add(pin);
      for (const z of castle ? [-W0 * 0.42, W0 * 0.42] : [0]) { const m = Math.round((top - y) / 0.13); if (/chain/.test(words)) for (let i = 0; i < m; i++) { const k = K.mesh(new THREE.TorusGeometry(0.05, 0.015, 8, 16), K.M.steel); k.scale.set(0.75, 1.5, 1); k.position.set(L - 0.12, y + ((i + 0.5) * (top - y)) / m, z); k.rotation.y = i % 2 ? Math.PI / 2 : 0; c.add(k); } else { const r = K.mesh(new THREE.CylinderGeometry(0.02, 0.02, top - y, 10), K.M.cord); r.position.set(L - 0.12, (top + y) / 2, z); c.add(r); } }
    },
    forces: () => { const z = castle ? 1.35 : 0.5; return [arrowAt(L / 2, y, 0, -1, len(W), said('W', W, 'N'), { z }), arrowAt(L - 0.12, y, 0, 1, len(P), said('T', P, 'N'), { z }), arrowAt(0, y, 0, 1, len(H), said('R', H, 'N'), { z })]; },
    marks: () => [...(fin(L0) ? [{ x: L * 0.3, y: y - 0.45, z: castle ? 1.3 : 0.5, label: said('L', L0, 'm'), small: true, bare: true }] : [])],
  });
}

/* ── under the sea: one swims up to another and swallows it, and goes on with it, slower ── */
export function gulped({ words, things, v, like, mover, arrowAt, castPlain, figureOf, makeObjects }) {
  const m1 = v('m1') ?? v('m', 'A'), m2 = v('m2') ?? v('m', 'B'), u1 = v('u1'), u2 = v('u2') || 0, V = v('v'); if (![m1, m2, u1, V].every(fin) || !(u1 > 0) || !(V > 0) || !/\b(?:fish|shark|whale|dolphin|seal|turtle|squid|octopus|pike|salmon|trout)\b/.test(words)) return null;
  const { names } = castPlain(words, { A: m1, B: m2 }), big = names.A || things[0]?.is || 'fish', prey = names.B || things[1]?.is || 'fish', Y = 2.5, LA = 2.6, LB = clamp(LA * Math.cbrt(m2 / m1), 0.34, 1.6), k = 2.1 / u1, tc = 1.9, tMax = tc + 2.2, xB = (t) => 0.4 + k * u2 * (Math.min(t, tc) - tc), x0 = 0.4 - LA / 2 - LB * 0.2 - 2.1 * tc, xA = (t) => (t < tc ? x0 + 2.1 * t : 0.4 - LA / 2 - LB * 0.2 + k * V * (t - tc)), n = (m, w) => `${w[0].toUpperCase()}${w.slice(1)} · ${said('', m, 'kg').replace(/^[^\d]*/, '')}`, len = (q) => 0.35 + (0.9 * q) / u1;
  return like('under_sea', tMax, [mover('A', '', tMax, (t) => ({ x: xA(t), y: Y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: LA / 2, top: 0.7 } }), mover('B', '', tMax, (t) => ({ x: t < tc ? xB(t) : xA(t), y: Y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: LB / 2, top: 0.3 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -4.6, xHi: 4.6, yLo: 0.4, yHi: 4.8 }, cam: { fit: true, frame: 1.02, yaw: 10, pitch: 4, fov: 38, lookY: 0.5, lim: 26 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(61); seaAround(c, { top: 5, R: (a, b) => a + rnd() * (b - a) });
      const put = (w, L, i) => { const f = figureOf(c, O, w, { second: i === 1 }), g = new THREE.Group(), s = L / Math.max(f.L, f.h, 1e-4); f.o.scale.multiplyScalar(s); f.o.position.y = (-f.h * s) / 2; g.add(f.o); c.add(g); return g; }, A = put(big, LA, 0), B = put(prey, LB, 1);
      const bub = Array.from({ length: 9 }, () => { const q = K.mesh(new THREE.SphereGeometry(0.035, 12, 9), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.6 }), false); q.visible = false; c.add(q); return q; });
      c.live((t) => { A.position.set(xA(t), Y + 0.05 * Math.sin(t * 3), 0); A.rotation.y = 0.07 * Math.sin(t * 7); B.position.set(xB(t), Y + 0.04 * Math.sin(t * 2.4), 0); B.visible = t < tc; bub.forEach((q, i) => { const u = t - tc - i * 0.05; q.visible = u > 0 && u < 1.6; q.position.set(0.4 + 0.12 * Math.sin(i * 2.1), Y + 0.2 + 0.9 * u, 0.12 * Math.cos(i * 1.7)); }); });
    },
    forces: (t) => [arrowAt(xA(t) + LA * 0.1, Y + 0.85, 1, 0, len(t < tc ? u1 : V), t < tc ? said('u', u1, 'm s^-1') : said('v', V, 'm s^-1'), { z: 0.3, hue: 'vel' }), ...(t < tc && u2 > 0 ? [arrowAt(xB(t), Y + 0.45, 1, 0, len(u2), said('', u2, 'm s^-1').replace(/^[^\d]*/, ''), { z: 0.3, hue: 'vel' })] : [])],
    marks: (t) => (t < tc ? [{ x: xA(t), y: Y - 0.95, z: 0.6, label: n(m1, big), bare: true }, { x: xB(t) + 0.5, y: Y - 0.6, z: 0.6, label: `${n(m2, prey)}${u2 ? '' : ', still'}`, bare: true }] : [{ x: xA(t), y: Y - 0.95, z: 0.6, label: `both · ${said('', m1 + m2, 'kg').replace(/^[^\d]*/, '')}`, bare: true }]),
  });
}

/* ── under the sea: a submarine lets a torpedo go and is pushed back; a squid and its water ── */
export function firedUnderSea({ words, things, like, mover, arrowAt, castPlain, figureOf, makeObjects }, { m1, m2, v1, v2 }) {
  if (!(v2 > 0) || !(m1 > 0) || !(m2 > 0)) return null; const { names } = castPlain(words, { A: m1, B: m2 }), big = names.A || things[0]?.is || 'submarine', shot = names.B || things[1]?.is || 'torpedo', tc = 1.3, tMax = tc + 2.6, Y = 2.5, go = (t) => Math.max(0, t - tc);
  const LA = 3.6, LB = 1.5, kb = 4.3 / 2.6, ka = Math.min(kb, Math.max(kb * (v1 / v2), 0)), xa = (t) => -1.6 - ka * go(t), xb = (t) => -1.6 + LA * 0.42 + (kb - 0) * go(t), n = (m, w) => `${w[0].toUpperCase()}${w.slice(1)} · ${said('', m, 'kg').replace(/^[^\d]*/, '')}`;
  return like('under_sea', tMax, [mover('A', '', tMax, (t) => ({ x: xa(t), y: Y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: LA / 2, top: 0.7 } }), mover('B', '', tMax, (t) => ({ x: xb(t), y: Y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: LB / 2, top: 0.3 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -5.6, xHi: 5.4, yLo: 0, yHi: 5.2 }, cam: { fit: true, frame: 1.02, yaw: 10, pitch: 4, fov: 38, lookY: 0.5, lim: 26 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(53); seaAround(c, { top: 5, R: (a, b) => a + rnd() * (b - a) });
      const put = (w, L, i) => { const f = figureOf(c, O, w, { second: i === 1 }), g = new THREE.Group(), s = L / Math.max(f.L, f.h, 1e-4); f.o.scale.multiplyScalar(s); f.o.position.y = (-f.h * s) / 2; g.add(f.o); c.add(g); return g; }, A = put(big, LA, 0), B = put(shot, LB, 1);
      const bub = Array.from({ length: 26 }, (_, i) => { const q = K.mesh(new THREE.SphereGeometry(0.03 + 0.012 * (i % 4), 12, 9), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.55 }), false); q.visible = false; c.add(q); return q; });
      c.live((t) => { A.position.set(xa(t), Y, 0); B.position.set(xb(t), Y - 0.08, 0); B.visible = t > tc - 0.02; bub.forEach((q, i) => { const born = tc + (i / 26) * 2.4, u = t - born; q.visible = u > 0 && u < 1.4; q.position.set(xb(born) - LB / 2, Y - 0.05 + 0.55 * u, 0.1 * Math.sin(i * 2.3)); }); });
    },
    forces: (t) => (t <= tc ? [] : [arrowAt(xa(t) - LA * 0.52, Y, -1, 0, 0.75, said('v_1', v1, 'm s^-1'), { z: 0.3, hue: 'vel' }), arrowAt(xb(t) + LB * 0.55, Y - 0.08, 1, 0, 1.1, said('v_2', v2, 'm s^-1'), { z: 0.3, hue: 'vel' })]),
    marks: (t) => [{ x: xa(t), y: Y - 0.95, z: 0.6, label: n(m1, big), bare: true }, ...(t > tc + 0.3 ? [{ x: xb(t), y: Y - 0.6, z: 0.6, label: n(m2, shot), bare: true }] : [])],
  });
}
