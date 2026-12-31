// stages-first3d.js — the stages of js/scene/setups-first.js: something stood on its feet and what they press with, a
// hydraulic press, somebody hung by both arms, a spring drawn out along a bench, a run to where the ball comes down. As
// js/render/stages-line3d.js: every number shown is the sketch's; what the question leaves out is chosen and not written.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2, RAD = Math.PI / 180;
const n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true }), said = (s, x, u) => quantityText(s, x, u), INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' }, WHITE = { text: '#ffffff', halo: 'rgba(8,12,24,0.85)' };

/* ── stood on the ground: its weight, and the pressure under what it stands on ── */
export function standsOn({ words, things, v, sizeOf, like, mover, arrowAt, figureOf, makeObjects }) {
  const W = v('W'), p = v('p'), A = v('A'), a1 = v('a'), n = v('n') || 1; if (!fin(W)) return null; const noun = things[0]?.is || 'crate', where = /\bmoon\b/.test(words) ? 'moon' : /\bmars\b/.test(words) ? 'mars' : null, sz = sizeOf?.(noun) || [1, 1.6, 1], h = clamp(sz[1] || 1.6, 0.3, 6), l = clamp(sz[0] || 1, 0.3, 8), s = Math.max(h, l * 0.8, 0.5), tMax = 4;
  return like('stands-on', tMax, [mover('A', '', tMax, () => ({ x: 0, y: 0 }), () => ({ x: 0, y: 0 }), { size: { lift: h / 2, r: l / 2, top: h } })], {
    backdrop: 'field', mood: where || 'day', ...(where ? { ground: where === 'moon' ? '#a9a9a6' : '#c4744a' } : {}), ruler: false, ink: where === 'moon' ? WHITE : INK, box: { xLo: -l / 2 - s * 0.5, xHi: l / 2 + s * 0.75, yLo: 0, yHi: h + s * 0.14 }, cam: { fit: true, frame: 1.1, yaw: 24, pitch: 8, fov: 38, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, noun, { kg: v('m') || W / 9.8 }), g = new THREE.Group(); g.add(f.o); c.add(g); if (!where) c.add(K.country(0, 26, { back: 12, trees: 32, seed: 83 }));
      if (fin(p)) { const glow = new THREE.MeshBasicMaterial({ color: 0xf0a13a, transparent: true, opacity: 0.8 }), bx = new THREE.Box3().setFromObject(f.o), w = bx.max.x - bx.min.x, d = bx.max.z - bx.min.z, k = n === 2 ? [[0, -0.22], [0, 0.22]] : n >= 4 ? (/table|chair|stool|bench|car\b|lorry|van|cart|bed|desk|piano|robot|crate/.test(noun) ? [-0.4, 0.4] : [-0.3, 0.13]).flatMap((x) => [[x, -0.28], [x, 0.28]]) : [[0, 0]]; for (const [x, z] of k) { const q = n === 1 ? K.mesh(new THREE.BoxGeometry(w * 1.02, 0.02, d * 1.02), glow, false) : K.mesh(new THREE.CylinderGeometry(s * 0.085, s * 0.085, 0.02, 36), glow, false); q.position.set((bx.min.x + bx.max.x) / 2 + x * w, 0.012, (bx.min.z + bx.max.z) / 2 + z * d); c.add(q); } }
      c.live((t, d, now) => f.live?.({ act: 'stand', now }));
    },
    forces: () => [arrowAt(l / 2 + s * 0.14, h * 0.62, 0, -1, Math.min(h * 0.55, s * 0.5), said('W', W, 'N'), { z: 0.3 * s })],
    marks: () => [...(fin(p) ? [{ x: l / 2 + s * 0.16, y: s * 0.03, z: 0.3 * s, label: `Pressure ${said('p', p, 'Pa')}`, small: true }] : []), ...(fin(a1) && n > 1 ? [{ x: -l / 2 - s * 0.1, y: s * 0.03, z: 0.3 * s, label: `each ${said('A', a1, 'm^2')}`, small: true }] : fin(A) && fin(p) ? [{ x: -l / 2 - s * 0.1, y: s * 0.03, z: 0.3 * s, label: said('A', A, 'm^2'), small: true }] : [])],
  });
}

/* ── a hydraulic press: a little pushed a long way down here, a lot pushed a little way up there ── */
export function pressing({ words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const F1 = v('F1'), F2 = v('F2'), A1 = v('A1'), A2 = v('A2'), p = v('p'); if (![F1, F2, A1, A2].every(fin)) return null; const car = /\bcar\b/.test(words), r2 = car ? 1.0 : 0.62, r1 = clamp(r2 * Math.sqrt(A1 / A2), 0.13, r2 * 0.8), x1 = -1.35, x2 = 0.75, y1 = 1.35, y2 = car ? 0.75 : 1.0, tMax = 5, q = (t) => { const u = clamp((t - 0.6) / 3.4, 0, 1); return u * u * (3 - 2 * u); }, dn = (t) => 0.5 * q(t), up = (t) => 0.5 * Math.max(A1 / A2, 0.12) * q(t);
  return like('press', tMax, [mover('A', '', tMax, (t) => ({ x: x1, y: y1 - dn(t) }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.2, top: 0.2 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { x0: -3, x1: 3 }, box: { xLo: x1 - r1 - 0.5, xHi: x2 + r2 + 0.65, yLo: 0, yHi: (car ? 2.5 : 2.3) }, cam: { fit: true, frame: 1.08, yaw: 12, pitch: 9, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), gl = new THREE.MeshPhysicalMaterial({ color: 0xdcebf0, transparent: true, opacity: 0.22, roughness: 0.04, side: THREE.DoubleSide, depthWrite: false }), oil = new THREE.MeshPhysicalMaterial({ color: 0xe0a43a, transparent: true, opacity: 0.72, roughness: 0.15 }), cyl = (r, h, m, sh) => K.mesh(new THREE.CylinderGeometry(r, r, h, 56), m, sh);
      const base = K.rounded(x2 + r2 - x1 + r1 + 0.3, 0.08, 2 * r2 + 0.2, 0.02, K.M.darkWood); base.position.set((x1 - r1 + x2 + r2) / 2, 0.04, 0); const pipe = K.mesh(new THREE.CylinderGeometry(0.1, 0.1, x2 - x1, 32).rotateZ(Math.PI / 2), oil); pipe.position.set((x1 + x2) / 2, 0.24, 0); c.add(base, pipe); const parts = [];
      for (const [x, r, y0, s] of [[x1, r1, y1, -1], [x2, r2, y2, 1]]) { const tube = cyl(r + 0.02, y0 + 0.25, gl, false), liq = cyl(r, 1, oil), pis = cyl(r * 0.985, 0.08, K.M.steel), rod = cyl(s < 0 ? r * 0.35 : r * 0.55, s < 0 ? 0.55 : 0.16, K.M.satin), cap = cyl(s < 0 ? Math.max(r * 0.9, 0.16) : r * 0.95, 0.05, K.paint(s < 0 ? 0xc8322c : 0x2f77b5)); tube.position.set(x, 0.08 + (y0 + 0.25) / 2, 0); c.add(liq, pis, rod, cap, tube); parts.push({ x, y0, s, liq, pis, rod, cap, L: s < 0 ? 0.55 : 0.16 }); }
      const load = figureOf(c, O, car ? 'car' : 'crate', car ? {} : { kg: 60 }), k = car ? 0.55 : clamp(0.75 / Math.max(load.h, load.L), 0.2, 3); load.o.scale.multiplyScalar(k); c.add(load.o);
      c.live((t) => { for (const a of parts) { const y = a.y0 + (a.s < 0 ? -dn(t) : up(t)); a.liq.scale.y = y - 0.08; a.liq.position.set(a.x, 0.08 + (y - 0.08) / 2, 0); a.pis.position.set(a.x, y + 0.04, 0); a.rod.position.set(a.x, y + 0.08 + a.L / 2, 0); a.cap.position.set(a.x, y + 0.08 + a.L, 0); if (a.s > 0) load.o.position.set(a.x, y + 0.105 + a.L, 0); } });
    },
    forces: (t) => { const a = y1 - dn(t) + 0.66, b = y2 + up(t) + 0.02; return [arrowAt(x1 - r1 - 0.12, a + 0.5, 0, -1, 0.62, said('F_1', F1, 'N'), { z: 0.05 }), arrowAt(x2 + r2 + 0.16, b - 0.3, 0, 1, 0.85, said('F_2', F2, 'N'), { z: 0.2 })]; },
    marks: () => [{ x: x1, y: 0.62, z: r1 + 0.05, label: said('A_1', A1, 'm^2'), small: true }, { x: x2, y: 0.5, z: r2 + 0.05, label: said('A_2', A2, 'm^2'), small: true }, ...(fin(p) ? [{ x: (x1 + x2) / 2 - 0.2, y: 0.36, z: 0.12, label: said('p', p, 'Pa'), small: true }] : [])],
  });
}

/* ── hung at rest by upright pulls, all alike: somebody by both arms from a branch, a load on so many ropes ── */
export function hungAlike({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const W = v('W'), T1 = v('T'), n = Math.round(v('n')); if (![W, T1].every(fin) || !(n >= 2)) return null; const noun = things[0]?.is || 'crate', onRopes = !/\barms?\b|\bhands?\b/.test(words) && n === 2 && /\b(?:ropes?|rings?|cables?|straps?|wires?)\b/.test(words) && /\b(?:gymnast|acrobat|person|man|woman|boy|girl|child|athlete|climber|student|teacher|performer|artist)\b/.test(noun) && !/cradle|swing|seat|platform|gondola|plank|chair|hammock/.test(words), arms = onRopes || /\barms?\b|\bhands?\b/.test(words), wide = arms ? 0.5 : 1.0, top = 3.0, tree = /branch|tree|jungle|vine/.test(words), tMax = 4, sw = (t) => 0.02 * Math.sin(1.7 * t);
  const bodyTop = arms ? 2.45 : 1.75, cradle = /\b(?:cradle|gondola)\b/.test(words) && /window|building|cleaner|clean/.test(words);
  return like('hung-alike', tMax, [mover('A', '', tMax, () => ({ x: 0, y: bodyTop - 0.6 }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.4, top: 0.5 } })], {
    backdrop: tree || arms || cradle ? 'field' : 'room', mood: 'day', ruler: false, ink: INK, ...(tree || arms || cradle ? {} : { room: { x0: -2.6, x1: 2.6 } }), box: { xLo: -1.35, xHi: 1.35, yLo: 0.1, yHi: top + 0.45 }, cam: { fit: true, frame: 1.06, yaw: 16, pitch: 3, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      if (cradle) {
        const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), wall = K.rounded(9, 9, 0.4, 0.02, K.matt(0xd9c8ad, { roughness: 1 })), glass = K.matt(0x7fa3b5, { roughness: 0.15 }), white = K.matt(0xf3f0e8), g = new THREE.Group(), alu = K.M.steel; wall.position.set(0, 4.5, -1.35); c.add(wall, K.country(0, 26, { back: 15, trees: 24, seed: 91 }));
        for (let i = -2; i <= 2; i++) for (let j = 0; j < 4; j++) { const f = K.rounded(1.15, 1.45, 0.1, 0.02, white), p = K.rounded(0.98, 1.28, 0.06, 0.01, glass), b = K.rounded(0.05, 1.28, 0.09, 0.01, white); for (const q of [f, p, b]) q.position.set(i * 1.75, 1.2 + j * 2.1, -1.14); p.position.z = -1.09; b.position.z = -1.07; c.add(f, p, b); }
        const floor = K.rounded(1.9, 0.07, 0.62, 0.015, alu), toe = K.rounded(1.9, 0.16, 0.03, 0.01, K.paint(0xe0a020)); toe.position.set(0, 0.1, 0.3); g.add(floor, toe); for (const y of [0.5, 0.95]) for (const z of [-0.3, 0.3]) { const r = K.mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.9, 10).rotateZ(Math.PI / 2), alu); r.position.set(0, y, z); g.add(r); } for (const x of [-0.93, -0.31, 0.31, 0.93]) for (const z of [-0.3, 0.3]) { const r = K.mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.95, 10), alu); r.position.set(x, 0.48, z); g.add(r); }
        const p = figureOf(c, O, 'person'), s = 0.92; p.o.scale.multiplyScalar(s); p.o.position.set(0, 0.04, -0.02); g.add(p.o); const bucket = figureOf(c, O, 'bucket', {}); bucket.o.scale.multiplyScalar(0.24 / Math.max(bucket.h, 1e-3)); bucket.o.position.set(-0.6, 0.04, 0); g.add(bucket.o); c.add(g);
        for (let i = 0; i < n; i++) { const x = n === 2 ? (i ? 0.93 : -0.93) : -0.93 + (1.86 * i) / (n - 1), r = K.mesh(new THREE.CylinderGeometry(0.013, 0.013, 7, 10), K.M.cord); r.position.set(x, 3.5 + 0.95, 0); g.add(r); }
        const go = /raised|lifted|hauled|pulled up/.test(words) ? 1 : /lowered/.test(words) ? -1 : 0; c.live((t, d, now) => { g.position.set(0, (go < 0 ? 0.95 : 0.5) + go * 0.11 * t, 0); p.live({ act: 'stand', now, pose: { sN: 1.9 + 0.35 * Math.sin(2.2 * t), sF: 0.5, eN: 0.5, eF: 0.8, aN: 0.2, aF: 0.1, hN: 0.05, hF: -0.05, kN: 0.05, kF: 0.05, lean: 0 } }); }); return;
      }
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), ape = arms && /gorilla|monkey|chimp|\bape\b|orang|gibbon|sloth/.test(noun), f = figureOf(c, O, ape ? 'person' : noun, { kg: v('m') || W / 9.8 }), g = new THREE.Group(); if (ape) f.o.traverse?.((q) => { if (!q.material?.color) return; const y = q.material.color, pale = y.r > 0.55 && y.g > 0.35 && y.g < 0.8, red = /orang/.test(noun); q.material = q.material.clone(); q.material.map = null; q.material.color.set(red ? (pale ? 0x8a5a3a : 0xb5632a) : pale ? 0x4a4542 : 0x2b2928); }); if (tree || arms) c.add(K.country(0, 26, { back: 12, trees: 34, seed: 89 }));
      const bark = K.matt(0x7a5a3c, { roughness: 1 }), bar = K.mesh(new THREE.CylinderGeometry(tree ? 0.075 : 0.05, tree ? 0.13 : 0.05, tree ? 3.8 : 3.0, 18).rotateZ(Math.PI / 2), tree ? bark : K.M.steel); bar.position.set(tree ? -0.4 : 0, top, 0); c.add(bar);
      if (tree) { const tr = K.mesh(new THREE.CylinderGeometry(0.24, 0.36, 4.6, 16), bark); tr.position.set(-2.25, 2.3, 0); c.add(tr); const leaf = K.matt(0x5fa04a, { roughness: 1, flatShading: true }); for (let i = 0; i < 9; i++) { const b = K.mesh(new THREE.IcosahedronGeometry(0.55 + 0.2 * ((i * 7) % 3), 1), leaf); b.position.set(-3.1 + i * 0.62, top + 0.95 + 0.3 * ((i * 5) % 3), -0.7 + 0.45 * ((i * 4) % 3)); c.add(b); } } else for (const x of [-1.5, 1.5]) { const q = K.mesh(new THREE.CylinderGeometry(0.05, 0.05, top, 18), K.M.steel); q.position.set(x, top / 2, 0); c.add(q); }
      if (arms && f.person) { const low = onRopes ? 0.62 : 0; if (onRopes) for (const s of [-1, 1]) { const cord = K.mesh(new THREE.CylinderGeometry(0.014, 0.014, low + 0.06, 12), K.M.cord), ring = K.mesh(new THREE.TorusGeometry(0.07, 0.012, 12, 36).rotateY(Math.PI / 2), K.M.oak || K.M.darkWood); cord.position.set(0.03, top - (low + 0.06) / 2, s * 0.21); ring.position.set(0.03, top - low - 0.1, s * 0.21); c.add(cord, ring); } f.o.position.y = top - low - 0.04 - f.h * 1.21; g.add(f.o); c.add(g); c.live((t, d, now) => { g.rotation.z = 0; f.live({ act: 'stand', now, pose: { sN: 3.0, sF: 3.0, eN: 0.1, eF: 0.1, aN: 0.12, aF: 0.12, hN: 0.12 + sw(t), hF: -0.05, kN: 0.35, kF: 0.3 } }); }); }
      else { const s = clamp(1.1 / Math.max(f.h, f.L), 0.02, 4); f.o.scale.multiplyScalar(s); if (arms) { const q = new THREE.Group(); f.o.position.set(-f.L * s * 0.5, -f.h * s * 0.55, 0); q.add(f.o); q.rotation.z = 1.25; q.position.y = bodyTop - f.L * s * 0.36; g.add(q); } else { f.o.position.y = bodyTop - f.h * s; g.add(f.o); } c.add(g); for (let i = 0; i < n; i++) { const x = n === 2 ? (i ? 0.36 : -0.36) : -0.42 + (0.84 * i) / (n - 1), L = top - bodyTop + 0.12, r = K.mesh(new THREE.CylinderGeometry(arms ? 0.05 : 0.013, arms ? 0.06 : 0.013, L, 12), arms ? K.matt(0x3a3836, { roughness: 1 }) : K.M.cord); if (arms) r.position.set(0.05, top - L / 2, x * 0.75); else r.position.set(x, top - L / 2, 0); c.add(r); } c.live((t, d, now) => f.live?.({ now })); }
    },
    forces: () => [...Array.from({ length: Math.min(n, 4) }, (_, i) => { const x = n === 2 ? (i ? wide : -wide) * 0.72 : -0.42 + (0.84 * i) / (n - 1); return arrowAt(x, bodyTop - 0.15, 0, 1, 0.5, i && n > 2 ? '' : said('T', T1, 'N'), { z: 0.3 }); }), arrowAt(0.75, 1.75, 0, -1, 0.72, T`${n3(W)} [N]`, { z: 0.35 })], marks: () => [],
  });
}

/* ── a spring drawn out (or squashed) along a bench by a force at its end ── */
export function springAlong({ res, words, v, like, mover, arrowAt }) {
  const F1 = v('F'), k = v('k'), x = v('x'), U = v('E'); if (!fin(x)) return null; const push = /compress|squash|push/.test(words), l = 1.0, d = 0.5, top = 0.9, y = top + 0.16, tMax = 4, q = (t) => { const u = clamp((t - 0.5) / 2.2, 0, 1); return u * u * (3 - 2 * u); }, L = (t) => (push ? l + d : l) + (push ? -1 : 1) * d * q(t), x0 = -1.0, e = x0 + (push ? l + d : l);
  return like('spring-along', tMax, [mover('A', '', tMax, (t) => ({ x: x0 + L(t), y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.1, top: 0.1 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, ink: INK, room: { x0: -2.4, x1: 2.4 }, box: { xLo: -1.25, xHi: 1.35, yLo: top - 0.2, yHi: top + 0.85 }, cam: { fit: true, frame: 1.06, yaw: 10, pitch: 12, fov: 34, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c; c.add(K.bench(-1.7, 1.7, top, 0.8)); const post = K.rounded(0.12, 0.36, 0.32, 0.015, K.M.darkWood); post.position.set(x0 - 0.07, top + 0.18, 0); c.add(post);
      const turns = 15, pts = Array.from({ length: turns * 20 + 1 }, (_, i) => { const u = i / (turns * 20), r = 0.085 * Math.min(1, u * 16, (1 - u) * 16); return new THREE.Vector3(u, r * Math.cos(u * turns * TAU), r * Math.sin(u * turns * TAU)); }), coil = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 24, 0.011, 8), K.M.steel), hook = push ? K.rounded(0.03, 0.26, 0.26, 0.01, K.paint(0xc8322c)) : K.mesh(new THREE.TorusGeometry(0.05, 0.011, 10, 28), K.M.steel); coil.position.set(x0, y, 0); c.add(coil, hook);
      const rule = K.rounded(2.2, 0.012, 0.09, 0.003, K.matt(0xe7c987)), dark = new THREE.MeshBasicMaterial({ color: 0x3a2a18 }); rule.position.set(0.1, top + 0.007, 0.26); c.add(rule); for (let i = 0; i <= 44; i++) { const h = i % 5 ? 0.025 : 0.05, m = K.mesh(new THREE.BoxGeometry(0.004, 0.002, h), dark, false); m.position.set(-1.0 + i * 0.05, top + 0.0145, 0.305 - h / 2); c.add(m); }
      const was = K.mesh(new THREE.BoxGeometry(0.008, 0.34, 0.008), new THREE.MeshBasicMaterial({ color: 0x8b8478 }), false); was.position.set(e, top + 0.17, 0.16); c.add(was); c.live((t) => { coil.scale.x = L(t); hook.position.set(x0 + L(t) + (push ? 0.015 : 0.045), y, 0); });
    },
    forces: (t) => (fin(F1) && q(t) > 0.15 ? [push ? arrowAt(x0 + L(t) + 0.55, y, -1, 0, 0.5, said('F', F1, 'N'), { z: 0.05 }) : arrowAt(x0 + L(t) + 0.1, y, 1, 0, 0.15 + 0.35 * q(t), said('F', F1, 'N'), { z: 0.05 })] : []),
    marks: (t) => [...(q(t) > 0.9 ? [{ x: (e + x0 + L(t)) / 2, y: y + 0.26, z: 0.1, label: said('x', x, 'm'), small: true }] : []), ...(fin(k) ? [{ x: x0 + 0.35, y: y + 0.26, z: 0.1, label: said('k', k, 'N m^-1'), small: true }] : []), ...(fin(U) && q(t) > 0.9 && (res.answers || []).concat(res.values.filter((q) => q.given)).some((q) => (q.ask?.sym ?? q.sym) === 'E') ? [{ x: x0 + 0.5, y: y + 0.46, z: 0.1, label: said('E', U, 'J'), small: true }] : [])],
  });
}

/* ── hit into the air, and somebody running to be where it comes down ── */
export function runToCatch({ words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const u = v('u'), th = v('theta'), R = v('R'), T1 = v('T'), D = v('D'), d = v('d'), g = v('g') || 9.8; if (![u, th, R, T1, D, d].every(fin)) return null; const c0 = Math.cos(th * RAD), s0 = Math.sin(th * RAD), H = (u * s0) ** 2 / (2 * g), far = Math.max(R, D), y = (t) => 0.12 + u * s0 * t - 0.5 * g * t * t, big = clamp(far / 32, 1, 3.2), man = (t) => D + ((R - D) * clamp(t, 0, T1)) / T1;
  return like('run-to-catch', T1, [mover('A', '', T1, (t) => ({ x: u * c0 * t, y: Math.max(0.12, y(t)) }), (t) => ({ x: u * c0, y: u * s0 - g * t }), { noPath: false, size: { lift: 0, r: 0.1, top: 0.2 }, line: true })], {
    backdrop: 'field', mood: 'day', ruler: true, ink: INK, box: { xLo: -far * 0.05 - 1, xHi: far * 1.06 + 1, yLo: 0, yHi: Math.max(H * 1.12, 3 * big) }, cam: { fit: true, frame: 1.03, yaw: 8, pitch: 7, fov: 36, lookY: 0.46, lim: 60 },
    build(c) {
      const { THREE } = c, O = makeObjects(THREE, c.TEX), b = c.P.mesh(new THREE.SphereGeometry(0.13 * big, 28, 20), c.P.paint(/tennis/.test(words) ? 0xd6e84a : /golf|football/.test(words) ? 0xffffff : 0xb3262a)), hit = figureOf(c, O, 'person'), run = figureOf(c, O, 'person', { second: true }); for (const f of [hit, run]) f.o.scale.multiplyScalar(big); hit.o.position.x = -0.6 * big; c.add(b, hit.o, run.o); if (R < D) run.o.rotation.y = Math.PI;
      c.live((t, q, now) => { b.position.set(u * c0 * clamp(t, 0, T1), Math.max(0.12, y(clamp(t, 0, T1))) + 0.05 * big, 0); hit.live({ act: 'stand', now, pose: { sN: 1.9, sF: 1.7, eN: 0.4, eF: 0.4 } }); run.o.position.x = man(t) + (R < D ? 0.4 : -0.4) * big; run.live(t > 0 && t < T1 * 0.985 ? { act: 'run', dist: (Math.abs(man(t) - D) / (1.76 * big)) * 0.9, now } : { act: 'stand', now, pose: { sN: 1.2, sF: 1.2, eN: 0.7, eF: 0.7 } }); });
    },
    forces: (t) => (t < T1 ? [arrowAt(man(t), 2.3 * big, Math.sign(R - D) || 1, 0, 2.2 * big, said('d', d, 'm'), { hue: 'dis' })] : []), marks: () => [{ x: D, y: 0.1, z: 1.2 * big, label: said('D', D, 'm'), small: true }, { x: R, y: 0.1, z: 1.2 * big, label: `lands ${said('R', R, 'm')}`, small: true }],
  });
}

/* ── put up on a shelf: stood by it, the thing in both hands, from the floor to its place ── */
export function ontoShelf({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const h = v('h'), W = v('W'), U = v('Ep'); if (!(h > 0.5 && h <= 2.3) || !/\b(shelf|table|cupboard|desk|worktop|bench)\b/.test(words)) return null; const noun = things[0]?.is || 'box', tMax = 5, q = (t) => { const u = clamp((t - 0.6) / 2.6, 0, 1); return u * u * (3 - 2 * u); }, over = (t) => { const u = clamp((t - 3.3) / 0.9, 0, 1); return u * u * (3 - 2 * u); }, x0 = 0, xs = 0.62, arm = 0.62, sh = 1.42;
  // (the hands: down by the floor with the knees bent, then up as high as the shelf)
  const y = (t) => 0.12 + (h + 0.03 - 0.12) * q(t);
  return like('onto-shelf', tMax, [mover('A', '', tMax, (t) => ({ x: x0 + xs * over(t), y: y(t) }), () => ({ x: 0, y: 0 }), { size: { lift: 0.1, r: 0.15, top: 0.3 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { home: 'living', x0: -2.2, x1: 2.2 }, box: { xLo: -1.2, xHi: 1.5, yLo: 0, yHi: Math.max(h + 0.6, 2.05) }, cam: { fit: true, frame: 1.08, yaw: 16, pitch: 5, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), wood = K.M.oak || K.M.darkWood, L = 1.0, X = x0 + xs + 0.12; for (const yy of [h - 0.02, ...(h > 1.3 ? [h * 0.62, h * 0.3] : [])]) { const s = K.rounded(L, 0.035, 0.36, 0.008, wood); s.position.set(X, yy, 0); c.add(s); } for (const x of [-1, 1]) { const s = K.rounded(0.035, h + 0.32, 0.36, 0.008, wood); s.position.set(X + (x * L) / 2, (h + 0.32) / 2, -0.0); if (x > 0 || h > 1.3) c.add(s); s.visible = x > 0; }
      const cols = [0xb5483a, 0x2f6f8f, 0xd9a441, 0x4d7a4a, 0x7a4f86]; if (h > 1.3) for (const yy of [h * 0.62, h * 0.3]) for (let i = 0; i < 9; i++) { const bh = 0.2 + 0.05 * ((i * 7) % 3), b = K.rounded(0.045, bh, 0.2, 0.004, K.matt(cols[(i * 3 + Math.round(yy * 10)) % 5])); b.position.set(X + 0.42 - i * 0.052, yy + 0.018 + bh / 2, 0.02); c.add(b); }
      const f = figureOf(c, O, noun, { kg: v('m') || 1 }), g = new THREE.Group(), s = clamp(0.3 / Math.max(f.h, f.L), 0.1, 1.6); f.o.scale.multiplyScalar(s); g.add(f.o); c.add(g); const p = figureOf(c, O, 'person'); p.o.position.set(x0 - 0.56, 0, 0); c.add(p.o);
      c.live((t, d, now) => { const Y = y(t), low = clamp((0.95 - Y) / 0.8, 0, 1), sy = sh - 0.5 * low, a = Math.PI / 2 + Math.asin(clamp((Y + 0.05 - sy) / arm, -1, 1)); g.position.set(x0 + xs * over(t), Y, 0); p.o.position.y = -0.42 * low * low; p.live({ act: 'stand', now, pose: { sN: a, sF: a, eN: 0.12, eF: 0.12, aN: 0.05, aF: 0.05, lean: 0.5 * low, hN: 1.0 * low, hF: 0.9 * low, kN: 1.7 * low, kF: 1.7 * low } }); });
    },
    forces: (t) => (fin(W) ? [arrowAt(x0 + xs * over(t) + 0.02, y(t) - 0.02, 0, -1, 0.42, said('W', W, 'N'), { z: 0.25 })] : []),
    marks: (t) => [{ x: x0 + xs + 0.75, y: h / 2, z: 0.2, label: said('h', h, 'm'), small: true }, ...(fin(U) && q(t) > 0.98 ? [{ x: x0 + xs + 0.1, y: h + 0.46, z: 0, label: said('E_p', U, 'J'), small: true }] : [])],
  });
}

/* ── dropped into sand: the last of the fall, and the little way it sinks, cut through to be seen ── */
export function sinksIn({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const h = v('h'), d = v('d'), m = v('m'), F1 = v('F'), vl = v('v'), g = v('g') || 9.8; if (![h, d, m, F1, vl].every(fin)) return null; const noun = things[0]?.is || 'ball', soft = /\b(sand|mud|snow|clay|earth|soil|water|grass|ground)\b/.exec(words)?.[1] || 'sand', col = { sand: 0xe0c48a, mud: 0x7b5a3c, snow: 0xf4f8fb, clay: 0xb27650, earth: 0x8a6442, soil: 0x8a6442, grass: 0x8a6442, ground: 0x8a6442 }[soft] || 0xe0c48a, tree = /\btree|palm\b/.test(words), H = Math.min(h, 3.4), D = 0.34, top = 0.62, t0 = 0.8, tf = Math.min(1.1, Math.sqrt((2 * h) / g)), ts = 0.7, tMax = t0 + tf + ts + 1.6, r = 0.17;
  const y = (t) => { const a = clamp((t - t0) / tf, 0, 1), b = clamp((t - t0 - tf) / ts, 0, 1); return top + H * (1 - a * a) - D * (2 * b - b * b); }, hit = t0 + tf;
  return like('sinks-in', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), () => ({ x: 0, y: -1 }), { size: { lift: r, r, top: 2 * r } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -1.7, xHi: 1.7, yLo: 0, yHi: top + H + 0.75 }, cam: { fit: true, frame: 1.06, yaw: 16, pitch: 6, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), mt = K.matt(col, { roughness: 1 }), bk = K.rounded(3.2, top, 1.0, 0.03, mt); bk.position.set(0, top / 2, -0.52); c.add(K.country(0, 26, { back: 12, trees: 30, seed: 97 }), bk); const lay = K.rounded(3.2, 0.05, 1.95, 0.01, K.M.darkWood); lay.position.set(0, 0.02, -0.28); c.add(lay);
      if (tree) { const bark = K.matt(0x9a7648, { roughness: 1 }), leaf = K.matt(0x4f9a46, { roughness: 1, side: THREE.DoubleSide }), hh = top + H + 0.25; for (let i = 0; i < 14; i++) { const u = i / 14, s = K.mesh(new THREE.CylinderGeometry(0.115 - 0.03 * u, 0.14 - 0.03 * u, hh / 14 + 0.02, 14), bark); s.position.set(-0.95 + 0.5 * u * u, top * 0 + (i + 0.5) * (hh / 14), -0.55); s.rotation.z = -0.12 * u; c.add(s); } for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, pts = Array.from({ length: 7 }, (_, j) => new THREE.Vector3(j * 0.21, 0.22 * Math.sin(j * 0.55) - 0.017 * j * j, 0)), q = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.085, 5), leaf); q.scale.z = 1.5; q.rotation.y = a; q.position.set(-0.42, hh, -0.55); c.add(q); } for (const [x, z] of [[-0.3, -0.45], [-0.5, -0.4]]) { const n = K.mesh(new THREE.SphereGeometry(0.1, 20, 14), K.matt(0x6b4a2c, { roughness: 1 })); n.position.set(x, hh - 0.12, z); c.add(n); } }
      const f = figureOf(c, O, noun, { kg: m }), g2 = new THREE.Group(), s = clamp((2 * r) / Math.max(f.h, f.L), 0.02, 12); f.o.scale.multiplyScalar(s); g2.add(f.o); c.add(g2); const bits = Array.from({ length: 22 }, (_, i) => { const q = K.mesh(new THREE.SphereGeometry(0.018 + 0.008 * (i % 3), 8, 6), mt, false); q.userData = { a: (i / 22) * TAU, v: 0.7 + 0.13 * (i % 5) }; q.visible = false; c.add(q); return q; });
      c.live((t) => { g2.position.y = y(t); const u = t - hit; for (const q of bits) { const w = q.userData, yy = top + 2.1 * w.v * u - 4.9 * u * u; q.visible = u > 0 && yy > top - 0.02; q.position.set(0.1 * Math.cos(w.a) + w.v * 0.8 * Math.cos(w.a) * u, yy, 0.1 * Math.sin(w.a) + w.v * 0.6 * Math.sin(w.a) * u); } });
    },
    forces: (t) => { const Y = y(t), big = Math.max(F1, m * g), L = (q) => 0.28 + (0.85 * q) / big; return [arrowAt(0.02, Y + 0.02, 0, -1, L(m * g), T`${n3(m * g)} [N]`, { z: 0.3 }), ...(t >= hit ? [arrowAt(0.34, Y + 0.02, 0, 1, L(F1), said('F', F1, 'N'), { z: 0.3 })] : t > t0 + 0.6 * tf ? [arrowAt(0.42, Y + 0.3, 0, -1, 0.5, t > hit - 0.05 ? said('v', vl, 'm s^-1') : 'v', { z: 0.3, hue: 'vel' })] : [])]; },
    marks: (t) => [{ x: 0.75, y: top + H * 0.62, z: 0, label: `falls ${said('h', h, 'm')}`, small: true }, ...(t > hit + ts ? [{ x: -0.55, y: top - D / 2, z: 0.66, label: `sinks ${said('d', d, 'm')}`, small: true }] : [])],
  });
}

/* ── something running inside its wheel: the wheel turning under it as fast as it runs ── */
export function runsInWheel({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const r = v('r'), sp = v('v'), T1 = v('T'); if (![r, sp].every(fin)) return null; const R = 0.62, cy = 1.7, tMax = 6, noun = things[0]?.is || 'hamster', rate = clamp(1 / (T1 || 2), 0.15, 0.6), A = (t) => TAU * rate * clamp(t, 0, tMax);
  return like('in-wheel', tMax, [mover('A', '', tMax, () => ({ x: 0, y: cy - R + 0.02 }), () => ({ x: 0, y: 0 }), { size: { lift: 0.1, r: 0.2, top: 0.3 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { home: 'living', x0: -2.2, x1: 2.2 }, box: { xLo: -1.05, xHi: 1.25, yLo: 0.7, yHi: 2.5 }, cam: { fit: true, frame: 1.06, yaw: 22, pitch: 6, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), w = new THREE.Group(), col = K.paint(0x3f8fb0), rim = (z) => { const q = K.mesh(new THREE.TorusGeometry(R + 0.02, 0.022, 14, 80), col); q.position.z = z; w.add(q); }; c.add(K.bench(-1.4, 1.4, 0.84, 0.9)); rim(-0.17); rim(0.17); for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU, b = K.mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.34, 8).rotateX(Math.PI / 2), K.M.steel); b.position.set((R + 0.015) * Math.cos(a), (R + 0.015) * Math.sin(a), 0); w.add(b); } for (let i = 0; i < 3; i++) { const b = K.rounded(2 * R, 0.03, 0.015, 0.004, col); b.rotation.z = (i / 3) * Math.PI; b.position.z = -0.18; w.add(b); } const dot = K.mesh(new THREE.SphereGeometry(0.035, 20, 14), K.paint(0xf0b42a)); dot.position.set(R + 0.02, 0, 0.18); w.add(dot); w.position.y = cy; c.add(w);
      const post = K.rounded(0.07, cy - 0.84, 0.05, 0.01, K.M.darkWood), foot = K.rounded(0.8, 0.05, 0.5, 0.015, K.M.darkWood); post.position.set(0, 0.84 + (cy - 0.84) / 2, -0.26); foot.position.set(0, 0.865, -0.1); c.add(post, foot); const f = figureOf(c, O, noun), g = new THREE.Group(), s = clamp((f.person ? 0.95 : 0.52) / Math.max(f.h, f.L), 0.05, 9); f.o.scale.multiplyScalar(s); g.add(f.o); g.position.set(0, cy - R + 0.02, 0); c.add(g);
      c.live((t, d, now) => { w.rotation.z = A(t); f.step?.((A(t) * R) / s); if (f.person) f.live({ act: 'run', dist: A(t) * 0.4, now }); else f.live?.({ act: 'run', dist: A(t) * R, now }); });
    },
    forces: (t) => { const a = A(t); return [arrowAt((R + 0.02) * Math.cos(a), cy + (R + 0.02) * Math.sin(a), -Math.sin(a), Math.cos(a), 0.45, said('v', sp, 'm s^-1'), { z: 0.2, hue: 'vel' })]; },
    marks: () => [{ x: 0.12, y: cy + 0.06, z: 0.1, label: said('r', r, 'm'), small: true }, ...(fin(T1) ? [{ x: -0.75, y: 0.95, z: 0.4, label: `once round ${said('T', T1, 's')}${fin(v('N')) ? `, ${said('N', v('N'), 'rev min^-1')}` : ''}`, small: true }] : [])],
  });
}
