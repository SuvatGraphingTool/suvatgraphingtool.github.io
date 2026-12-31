// stages-wide3d.js — the stages of js/scene/setups-wide.js: blocks in a line on a bench, joined by their strings; a plank
// out over the edge of a flat roof and whoever walks along it. As js/render/stages-line3d.js: every number shown is the
// sketch's; what the question leaves out is chosen and not written.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true }), said = (s, x, u) => quantityText(s, x, u), INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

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

/** a snooker table, the end cushion's face at x1, its cloth at top */
function snookerTable(c, { x1, top }) {
  const { P: K, THREE } = c, cloth = K.matt(0x1f8a4a, { roughness: 1 }), rail = K.matt(0x2a9c56, { roughness: 1 }), wood = K.matt(0x6d3a20, { roughness: 0.45 }), W = 1.78, L = 2.6, box = (a, b, d, xx, yy, z, m, e = 0.006) => { const q = K.rounded(a, b, d, e, m); q.position.set(xx, yy, z); c.add(q); return q; };
  box(L, 0.1, W, x1 - L / 2 + 0.05, top - 0.05, 0, cloth); box(0.05, 0.036, W - 0.2, x1 + 0.025, top + 0.02, 0, rail, 0.012); box(0.13, 0.07, W + 0.3, x1 + 0.115, top + 0.01, 0, wood, 0.02); for (const s of [-1, 1]) { box(L, 0.036, 0.05, x1 - L / 2 - 0.08, top + 0.02, s * (W / 2 + 0.025), rail, 0.012); box(L + 0.05, 0.07, 0.13, x1 - L / 2 + 0.1, top + 0.01, s * (W / 2 + 0.115), wood, 0.02); }
  box(L - 0.1, 0.16, W + 0.1, x1 - L / 2 + 0.05, top - 0.17, 0, wood); for (const lx of [x1 - 0.12, x1 - L + 0.5]) for (const lz of [-W / 2 + 0.05, W / 2 - 0.05]) { const q = K.mesh(new THREE.CylinderGeometry(0.07, 0.045, top - 0.24, 20), wood); q.position.set(lx, (top - 0.24) / 2, lz); c.add(q); }
  for (const s of [-1, 1]) { const q = K.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.004, 28), new THREE.MeshBasicMaterial({ color: 0x0f1612 }), false); q.position.set(x1 + 0.01, top + 0.042, s * (W / 2 - 0.0)); c.add(q); }
}

/* ── a ball on the cloth of a snooker table, into the cushion and back out ── */
export function offCushion({ words, things, v, like, mover, arrowAt }) {
  const u = v('u'), w = v('v'), f = v('F'), I = v('I'); if (!(u > 0) || !(w >= 0)) return null;
  const r = 0.0262, top = 0.86, tc = 1.5, tMax = 3.3, k = 0.62 / (Math.max(u, w) * tc), x = (t) => (t < tc ? u * k * (t - tc) : -w * k * (t - tc)), y = top + r, big = Math.max(u, w), cue = /cue ball|white/.test(words);
  return like('cushion', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y }), (t) => ({ x: t < tc ? u : -w, y: 0 }), { size: { lift: 0, r, top: r } })], {
    backdrop: 'room', mood: 'evening', ruler: false, ink: INK, room: { home: 'living', x0: -2.6, x1: 2.4, back: -2.6, front: 3, h: 2.7, stand: null }, box: { xLo: -0.66, xHi: 0.2, yLo: top - 0.06, yHi: top + 0.3 }, cam: { fit: true, frame: 1.08, yaw: 16, pitch: 19, fov: 34, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c; snookerTable(c, { x1: r, top });
      const orb = (col, xx, z) => { const q = K.mesh(new THREE.SphereGeometry(r, 36, 26), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.12, clearcoat: 1 })); q.position.set(xx, y, z); c.add(q); return q; }; orb(0x1b1c20, -0.5, -0.42); orb(0xe06a8c, -0.16, -0.55); orb(0x2458a8, -0.85, -0.3); orb(0xe3b52c, -0.34, -0.68); const b = orb(cue ? 0xf4efe2 : 0xb3202a, 0, 0); b.add(K.mesh(new THREE.SphereGeometry(r * 0.3, 16, 12).translate(0, r * 0.74, 0), K.matt(cue ? 0xb3202a : 0xf4efe2), false)); c.live((t) => { b.position.x = x(t); b.rotation.z = -x(t) / r; });
    },
    forces: (t) => [t < tc ? arrowAt(x(t) + r + 0.01, y, 1, 0, 0.06 + (0.1 * u) / big, said('u', u, 'm s^-1'), { z: 0.03, hue: 'vel' }) : arrowAt(x(t) - r - 0.01, y, -1, 0, 0.06 + (0.1 * w) / big, said('v', w, 'm s^-1'), { z: 0.03, hue: 'vel' }), ...(t >= tc - 0.02 && (fin(f) || fin(I)) ? [arrowAt(-0.02, y + 0.09, -1, 0, 0.17, fin(f) ? said('F', f, 'N') : said('I', I, 'N s'), { z: 0.03 })] : [])], marks: () => [],
  });
}

/* ── the cue drawn back and through: a ball at rest on the cloth, struck, away down the table ── */
export function cueShot({ words, v, like, mover, arrowAt }) {
  const m = v('m'), w = v('v'), F = v('F'), I = v('I'), tt = v('t'); if (![m, w].every(fin) || !/\b(?:snooker|billiard|pool (?:ball|table|cue)|cue)\b/.test(words)) return null;
  const r = 0.0262, top = 0.86, tc = 1.6, tMax = 3.2, y = top + r, X0 = -0.62, x = (t) => X0 + (t < tc ? 0 : 0.42 * (t - tc)), white = /cue ball|white/.test(words);
  // (the cue: back an inch at a time, through the ball, and it stops just past where the ball was)
  const tip = (t) => { const a = clamp(t / 1.1, 0, 1), b = clamp((t - 1.3) / (tc - 1.3), 0, 1), e = a * a * (3 - 2 * a); return X0 - r - 0.03 - 0.13 * e + 0.16 * b * b + (t > tc ? 0.05 * clamp((t - tc) / 0.25, 0, 1) : 0); };
  return like('cue-shot', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y }), (t) => ({ x: t < tc ? 0 : w, y: 0 }), { size: { lift: 0, r, top: r }, line: true })], {
    backdrop: 'room', mood: 'evening', ruler: false, ink: INK, room: { home: 'living', x0: -2.9, x1: 2.4, back: -2.6, front: 3, h: 2.7, stand: null }, box: { xLo: X0 - 0.36, xHi: X0 + 0.72, yLo: top - 0.06, yHi: top + 0.34 }, cam: { fit: true, frame: 1.06, yaw: 16, pitch: 19, fov: 34, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c; snookerTable(c, { x1: 0.62, top });
      const orb = (col, xx, z) => { const q = K.mesh(new THREE.SphereGeometry(r, 36, 26), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.12, clearcoat: 1 })); q.position.set(xx, y, z); c.add(q); return q; }; orb(0x1b1c20, 0.34, -0.42); orb(0xe06a8c, -0.12, -0.5); orb(0x2458a8, -0.7, -0.4); orb(0xe3b52c, 0.12, -0.66);
      const b = orb(white ? 0xf4efe2 : 0xb3202a, X0, 0); b.add(K.mesh(new THREE.SphereGeometry(r * 0.3, 16, 12).translate(0, r * 0.74, 0), K.matt(white ? 0xb3202a : 0xf4efe2), false));
      // the cue: its chalked tip, the brass ferrule, the ash shaft, the dark butt; tilted a little, to clear the rail behind
      const cue = new THREE.Group(), part = (r0, r1, from, len, mat) => { const q = K.mesh(new THREE.CylinderGeometry(r0, r1, len, 20).rotateZ(-Math.PI / 2), mat); q.position.x = -from - len / 2; cue.add(q); }; part(0.0048, 0.0052, 0, 0.007, K.matt(0x3f6fa8)); part(0.0052, 0.0054, 0.007, 0.018, K.paint(0xd9b24a)); part(0.0054, 0.0105, 0.025, 0.8, K.matt(0xdcb583, { roughness: 0.5 })); part(0.0105, 0.0145, 0.825, 0.62, K.paint(0x3a1f18)); cue.rotation.z = -0.075; c.add(cue);
      c.live((t) => { b.position.x = x(t); b.rotation.z = -(x(t) - X0) / r; cue.position.set(tip(t), y + 0.002, 0); });
    },
    forces: (t) => [...(t > tc - 0.1 && t < tc + 0.7 && (fin(F) || fin(I)) ? [arrowAt(X0 - 0.02, y + 0.085, 1, 0, 0.2, fin(F) ? said('F', F, 'N') : said('I', I, 'N s'), { z: 0.03 })] : []), ...(t >= tc ? [arrowAt(x(t) + r + 0.01, y, 1, 0, 0.16, said('v', w, 'm s^-1'), { z: 0.03, hue: 'vel' })] : [])],
    marks: (t) => (t < tc - 0.1 ? [{ x: X0, y: y + 0.07, label: T`${n3(m)} [kg]`, small: true }] : fin(tt) && t < tc + 0.8 ? [{ x: X0 + 0.1, y: y + 0.17, z: 0.03, label: `in contact ${said('t', tt, 's')}`, small: true, bare: true }] : []),
  });
}

/* ── a spring in its open tray on a bench, squashed, let go: what sat against it is sent off along the bench ── */
export function springGun({ things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const m = v('m'), k = v('k'), x = v('x'), E = v('E'), sp = v('v'); if (![m, k, x, sp].every(fin)) return null;
  const top = 0.9, l = 0.42, d = 0.2, x0 = -1.0, t0 = 1.6, t1 = 2.0, tMax = 3.6, ball = 0.055, y = top + 0.075, ease = (u) => u * u * (3 - 2 * u), L = (t) => (t < 1.1 ? l - d * ease(clamp(t / 1.1, 0, 1)) : t < t0 ? l - d : t < t1 ? l - d + d * Math.sin(((t - t0) / (t1 - t0)) * Math.PI * 0.5) : l), run = (t) => (t < t1 ? 0 : ((d * Math.PI) / 2 / (t1 - t0)) * 1.2 * (t - t1)), at = (t) => x0 + L(t) + 0.02 + ball + run(t);
  return like('spring_gun', tMax, [mover('A', '', tMax, (t) => ({ x: at(t), y }), (t) => ({ x: t >= t1 ? sp : 0, y: 0 }), { size: { lift: 0, r: ball, top: 0.1 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { x0: -2.6, x1: 3 }, box: { xLo: -1.2, xHi: 1.25, yLo: top - 0.14, yHi: top + 0.62 }, cam: { fit: true, frame: 1.05, yaw: 13, pitch: 14, fov: 34, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); c.add(K.bench(-1.8, 2.4, top, 0.8)); const post = K.rounded(0.1, 0.24, 0.26, 0.015, K.M.darkWood); post.position.set(x0 - 0.05, top + 0.12, 0); c.add(post);
      const base = K.rounded(l + 0.16, 0.018, 0.2, 0.005, K.M.oak); base.position.set(x0 + l / 2 + 0.05, top + 0.009, 0); c.add(base); for (const z of [-0.1, 0.1]) { const r = K.rounded(l + 0.16, 0.05, 0.014, 0.004, K.M.oak); r.position.set(x0 + l / 2 + 0.05, top + 0.035, z); c.add(r); }
      const turns = 11, pts = Array.from({ length: turns * 20 + 1 }, (_, i) => { const u = i / (turns * 20), r = 0.05 * Math.min(1, u * 14, (1 - u) * 14); return new THREE.Vector3(u, r * Math.cos(u * turns * 2 * Math.PI), r * Math.sin(u * turns * 2 * Math.PI)); }), coil = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 24, 0.012, 8), K.M.steel), pad = K.rounded(0.02, 0.1, 0.14, 0.006, K.paint(0xc8322c)); coil.position.set(x0, y, 0); c.add(coil, pad);
      const was = K.mesh(new THREE.BoxGeometry(0.006, 0.002, 0.24), new THREE.MeshBasicMaterial({ color: 0x2b2118 }), false); was.position.set(x0 + l + 0.02, top + 0.02, 0); c.add(was);
      const noun = things[0]?.is || 'ball', round = /\b(ball|marble|pellet|bead|particle|sphere|pea)\b/.test(noun), f = round ? null : figureOf(c, O, noun, { kg: m }), g = new THREE.Group(); if (round) g.add(K.mesh(new THREE.SphereGeometry(ball, 40, 28), K.paint(0x2c6fa3))); else { const s = (ball * 2.2) / Math.max(f.h, f.L); f.o.scale.multiplyScalar(s); f.o.position.y = -(y - top - 0.018); g.add(f.o); } c.add(g);
      c.live((t) => { coil.scale.x = L(t); pad.position.set(x0 + L(t) + 0.008, y, 0); g.position.set(at(t), round && t > t1 + 0.3 ? top + ball : y, 0); if (round) g.rotation.z = -(at(t) - x0) / ball; });
    },
    forces: (t) => (t >= t1 ? [arrowAt(at(t), y + 0.02, 1, 0, 0.34, said('v', sp, 'm s^-1'), { z: 0.08, hue: 'vel' })] : t < t0 && t > 0.8 ? [arrowAt(at(t) + ball + 0.24, y, -1, 0, 0.22, said('F', k * x, 'N'), { z: 0.08 })] : t >= t0 ? [arrowAt(at(t), y + 0.02, 1, 0, 0.2, '', { z: 0.08 })] : []),
    marks: (t) => [{ x: x0 + 0.12, y: y + 0.2, z: 0.08, label: said('k', k, 'N m^-1'), small: true }, ...(t > 0.9 && t < t1 ? [{ x: x0 + l - d / 2, y: y + 0.1, z: 0.12, label: said('x', x, 'm'), small: true }] : []), ...(fin(E) ? [{ x: x0 + 0.32, y: y + 0.34, z: 0.08, label: said('E', E, 'J'), small: true }] : [])],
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
