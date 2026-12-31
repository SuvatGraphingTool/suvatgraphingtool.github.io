// stages-asked3d.js — the pictures of js/scene/setups-asked.js: somebody on the ground keeping a load up over a pulley, and
// a car timed along a stretch of road. The numbers are the engine's.

import { quantityText as said } from './sketch2d.js';
import { seaAround } from './stages3d.js';
import { riverBoat } from './models3d/roadsters.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), only = (x, u) => said('', x, u).replace(/^[^\d−-]*/, ''), get = (res) => (s) => (res.values || []).find((q) => q.sym === s && fin(q.value))?.value;

export function askedCourse(res) {
  const v = get(res), is = res.things?.[0]?.is || 'car'; if (res.setup !== 'within_limit') return null;
  return { g: 9.8, course: [{ piece: 'ground', is: 'road' }], things: [{ id: is, is, start: { at: 'ground.start' }, moves: { speed: v('v') }, story: [{ do: 'drive', accel: 0, until: { distance: v('s') } }] }], asks: [{ q: 'time', thing: is, at: 'end' }] };
}

export function holdsUp({ things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [M, m, Tn, R] = ['M', 'm', 'T', 'R'].map((q) => v(q)); if (![M, m, Tn, R].every((q) => fin(q) && q > 0)) return null;
  const who = things[0]?.is || 'man', load = things[1]?.is || 'bucket', top = 3.5, r = 0.26, tMax = 5, sway = (t) => 0.012 * Math.sin(1.7 * t), yb = 1.35, big = Math.max(R, Tn), len = (x) => 0.35 + (0.75 * x) / big;
  return like('holds-up', tMax, [mover('A', '', tMax, () => ({ x: -r - 0.2, y: 0 }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0.9, r: 0.4, top: 1.8 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -1.7, xHi: 1.7, yLo: -0.15, yHi: 4 }, cam: { fit: true, frame: 1.05, lean: 0, yaw: 16, pitch: 6, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), post = (x) => { const p = K.rounded(0.15, top + 0.55, 0.15, 0.02, K.M.darkWood); p.position.set(x, (top + 0.55) / 2, -0.28); c.add(p); const f = K.rounded(0.2, 0.08, 1, 0.02, K.M.darkWood); f.position.set(x, 0.04, -0.28); c.add(f); };
      post(-1.5); post(1.5); const bm = K.rounded(3.5, 0.17, 0.17, 0.02, K.M.darkWood); bm.position.set(0, top + 0.48, -0.28); c.add(bm);
      for (const z of [-0.055, 0.055]) { const s = K.rounded(0.05, 0.52, 0.012, 0.004, K.M.iron); s.position.set(0, top + 0.18, z); c.add(s); } const jib = K.rounded(0.08, 0.05, 0.4, 0.01, K.M.iron); jib.position.set(0, top + 0.41, -0.12); c.add(jib);
      const w = K.mesh(new THREE.CylinderGeometry(r, r, 0.07, 48).rotateX(Math.PI / 2), K.paint(0xd9a441)), ax = K.mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 20).rotateX(Math.PI / 2), K.M.steel); w.position.set(0, top, 0); ax.position.set(0, top, 0); c.add(w, ax);
      const ring = K.mesh(new THREE.TorusGeometry(r + 0.012, 0.018, 10, 40, Math.PI), K.matt(0xb79a63, { roughness: 1 })); ring.position.set(0, top, 0); c.add(ring);
      const f = figureOf(c, O, who, { kg: M }), k = f.h / 1.76, lo = 1.62 * k; f.o.position.set(-r - 0.42 * k, 0, 0); c.add(f.o); const b = figureOf(c, O, load, { kg: m }), s = Math.min(3, 0.62 / Math.max(b.h, b.L)), g = new THREE.Group(); b.o.scale.multiplyScalar(s); g.add(b.o); c.add(g); const c1 = K.cord(0.018), c2 = K.cord(0.018); c.add(c1.o, c2.o); c.add(K.country(0, 26, { back: 8, trees: 26, seed: 53 }));
      c.live((t, d, now) => { const e = sway(t); g.position.set(r + e, yb - b.h * s, 0); c1.set({ x: -r, y: top }, { x: -r, y: lo * 0.92 }); c2.set({ x: r, y: top }, { x: r + e, y: yb }); f.live?.({ act: 'stand', now, pose: { sN: 2.0, sF: 1.6, eN: 0.75, eF: 0.85, aN: 0.03, aF: 0.03, hN: 0.12, hF: -0.12, kN: 0.12, kF: 0.12, lean: 0.03, head: 0.12 } }); });
    },
    forces: () => [arrowAt(-r - 0.95, 0.02, 0, 1, len(R), said('R', R, 'N')), arrowAt(-r, 2.25, 0, 1, len(Tn), said('T', Tn, 'N'), { z: 0.1 }), arrowAt(r, 1.5, 0, 1, len(Tn), only(Tn, 'N'), { z: 0.1 })],
    marks: () => [{ x: -r - 0.5, y: 1.15, z: 0.2, label: only(M, 'kg'), small: true }, { x: r + 0.12, y: yb - 0.35, z: 0.2, label: only(m, 'kg'), small: true }],
  });
}

/* ── into the water and stopped by it: straight down under the surface, slower and slower, its weight down and the water's push up ── */
export function intoWater({ things, words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [m, u, s, R] = ['m', 'u', 's', 'R'].map((q) => v(q)); if (![m, u, s, R].every((q) => fin(q) && q > 0) || Math.abs(v('v') ?? 1) > 1e-9) return null;
  const is = things[0]?.is || 'diver', who = /diver|swimmer|man|woman|boy|girl|person|child/.test(is), W = m * (v('g') || 9.8), d = Math.min(5.5, Math.max(2.2, s)), base = 2.1, top = base + d, T1 = 0.8, T2 = 3.4, tMax = T1 + T2 + 0.8, w = (2 * d) / T2, y = (t) => (t < T1 ? top + w * (T1 - t) : top - d * (1 - (1 - Math.min(1, (t - T1) / T2)) ** 2)), big = Math.max(R, W), len = (q) => 0.35 + (1.25 * q) / big;
  return like('into-water', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.6, top: 1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -3.4, xHi: 3.4, yLo: 0, yHi: top + w * T1 + 1 }, cam: { fit: true, frame: 1.02, yaw: 10, pitch: 4, fov: 38, lookY: 0.5, lim: 28 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(61), weeds = seaAround(c, { top, W: 70, zb: -13, R: (a, b) => a + rnd() * (b - a) }), bt = riverBoat(THREE, {}), bg = new THREE.Group(); bg.add(bt.o || bt); bg.scale.setScalar(0.55); bg.position.set(-3.4, top - 0.14, -7.5); c.add(bg);
      const f = figureOf(c, O, is, { kg: m }), g = new THREE.Group(), h = new THREE.Group(); if (!who) f.o.scale.multiplyScalar(Math.max(1, 0.5 / Math.max(f.h, f.L))); f.o.position.y = -f.h * 0.5 * (who ? 1 : Math.max(1, 0.5 / Math.max(f.h, f.L))); h.add(f.o); if (who) h.rotation.z = Math.PI; g.add(h); c.add(g); void words;
      const wet = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.55 }), bub = Array.from({ length: 26 }, (_, i) => { const q = K.mesh(new THREE.SphereGeometry(0.03 + 0.014 * (i % 4), 14, 10), wet, false); c.add(q); return q; }), drops = Array.from({ length: 22 }, () => { const q = K.mesh(new THREE.SphereGeometry(0.045, 12, 8), wet, false); q.visible = false; c.add(q); return q; });
      c.live((t, done, now) => { const sec = (now || 0) / 1000, yy = y(t); g.position.set(0, yy, 0); if (who) f.live({ act: 'stand', now, pose: { sN: 3.05, sF: 3.0, eN: 0.05, eF: 0.05, aN: 0.05, aF: 0.05, hN: 0.03, hF: -0.03, kN: 0.05, kF: 0.05, fN: 0.9, fF: 0.9, head: 0 } }); bub.forEach((q, i) => { const p = (sec * 0.3 + i / 26) % 1, yb = yy + 0.7 + p * Math.max(0.05, top - yy - 0.8); q.visible = t > T1 + 0.25 && yb < top - 0.05; q.position.set(0.24 * Math.sin(i * 2.4 + sec * 1.6), yb, 0.24 * Math.cos(i * 3.1)); }); const e = t - T1; drops.forEach((q, i) => { const a = (i / 22) * 2 * Math.PI, vy = 2.2 + (i % 5) * 0.4, vr = 0.5 + (i % 3) * 0.28, z = vy * e - 4.9 * e * e; q.visible = e > 0 && z > 0; q.position.set(Math.cos(a) * vr * e, top + z, Math.sin(a) * vr * e); }); weeds.forEach((q, i) => { q.rotation.z = 0.12 * Math.sin(sec * 0.9 + i); }); });
    },
    forces: (t) => { const yy = y(t), under = t >= T1 && t < T1 + T2, sp = t < T1 ? u : u * Math.max(0, 1 - (t - T1) / T2); return [...(under ? [arrowAt(0.75, yy, 0, 1, len(R), said('R', R, 'N'), { z: 0.3 })] : []), arrowAt(-0.75, yy, 0, -1, len(W), said('W', W, 'N'), { z: 0.3 }), ...(sp > 0.08 * u ? [arrowAt(0, yy - 1.15, 0, -1, 0.25 + (0.75 * sp) / u, only(sp, 'm s^-1'), { z: 0.3, hue: 'vel' })] : [])]; },
    marks: () => [{ x: -2.7, y: top, z: 0.6, label: 'surface', small: true }, { x: -2.7, y: base, z: 0.6, label: only(s, 'm'), small: true }],
  });
}

/* ── caught out of the air: somebody (or something) falling, and whoever catches them, slower and slower together ── */
export function caughtFalling({ things, words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [m, u, R] = ['m', 'u', 'R'].map((q) => v(q)); if (![m, u, R].every((q) => fin(q) && q > 0) || Math.abs(v('v') ?? 1) > 1e-9) return null;
  const is = things[0]?.is || 'person', by = /\b(superman|supergirl|superwoman|batman|spider-?man|superhero|fireman|firefighter|angel|dragon|giant|robot|acrobat)\b(?=(?:[^.]|[.](?=[0-9]))*\bcatch)/.exec(words)?.[1] || (/\bcaught by (?:an? |the )?([a-z]+)/.exec(words)?.[1]) || 'person', hero = /man$|girl$|woman$|hero|angel/.test(by) && !/fireman/.test(by);
  const W = m * (v('g') || 9.8), d = 4.2, lo = hero ? 3 : 1.55, T1 = 0.9, T2 = 3.2, tMax = T1 + T2 + 0.9, w = (2 * d) / T2, y = (t) => (t < T1 ? lo + d + w * (T1 - t) : lo + d * (1 - Math.min(1, (t - T1) / T2)) ** 2), big = Math.max(R, W), len = (q) => 0.35 + (1.2 * q) / big, grip = hero ? 0.12 : 0;
  return like('caught-falling', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.6, top: 1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -3, xHi: 3, yLo: hero ? 0 : -0.6, yHi: lo + d + w * T1 * 0.4 }, cam: { fit: true, frame: 0.94, yaw: 14, pitch: 3, fov: 38, lookY: 0.5, lim: 26, lean: 0 },
    build(c) {
      const { THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, is, { kg: m }), a = figureOf(c, O, hero ? 'superhero' : by), g = new THREE.Group(), h = new THREE.Group();
      if (f.person) { f.o.position.set(0, -f.h * 0.5 - 0.2, 0); h.rotation.z = Math.PI / 2; } else if (Math.max(f.h, f.L) < 0.4) f.o.scale.multiplyScalar(0.4 / Math.max(f.h, f.L)); h.add(f.o); g.add(h); c.add(g, a.o);
      c.live((t, done, now) => { const yy = y(t), held = t >= T1; g.position.set(0, yy, 0.05); if (f.person) f.live({ act: 'stand', now, pose: { sN: 1.9, sF: 1.5, eN: 0.3, eF: 0.3, hN: 0.9, hF: 0.7, kN: 0.7, kF: 0.6, head: 0.2 } }); const base = hero ? yy - grip - a.h * 0.86 : 0; a.o.position.set(-0.48, hero ? (held ? base : base - (T1 - t) * 1.2) : 0, 0); a.live?.({ act: 'stand', now, pose: { sN: 1.3, sF: 1.3, eN: 0.35, eF: 0.35, hN: hero ? 0.1 : 0.2, hF: hero ? -0.1 : -0.1, kN: 0.15, kF: 0.15, head: -0.15 } }); });
    },
    forces: (t) => { const yy = y(t), held = t >= T1 && t < T1 + T2, sp = t < T1 ? u : u * Math.max(0, 1 - (t - T1) / T2); return [...(held ? [arrowAt(1.15, yy, 0, 1, len(R), said('R', R, 'N'), { z: 0.4 })] : []), arrowAt(-1.35, yy, 0, -1, len(W), said('W', W, 'N'), { z: 0.4 }), ...(sp > 0.08 * u ? [arrowAt(0.45, yy - 0.35, 0, -1, 0.25 + (0.8 * sp) / u, only(sp, 'm s^-1'), { z: 0.6, hue: 'vel' })] : [])]; },
    marks: () => [],
  });
}
