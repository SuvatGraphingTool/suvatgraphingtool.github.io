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

/* ── right through a block that is free to move: in fast, out slower, and the block sent off after it ── */
export function shotThrough({ things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [m, M, u, w, V] = ['m', 'M', 'u', 'v', 'V'].map((q) => v(q)); if (![m, M, u, w, V].every((q) => fin(q) && q >= 0)) return null;
  const is = things[0]?.is || 'bullet', on = things[1]?.is || 'block', S = 0.5, T1 = 1.3, T2 = 0.5, T3 = 1.9, tMax = T1 + T2 + T3, a = 2.2 / T1, b = Math.max(0.55, a * (w / u)), slow = Math.min(0.4, Math.max(0.09, ((a * V) / u) * 12)), y0 = 1.0, xB = (t) => (t < T1 ? 0 : slow * (t - T1)), xA = (t) => (t < T1 ? -S / 2 - 2.2 + a * t : t < T1 + T2 ? -S / 2 + ((t - T1) / T2) * (S + slow * T2) : S / 2 + slow * T2 + b * (t - T1 - T2)), y = y0 + S / 2;
  const big = u, len = (q) => 0.25 + (0.8 * q) / big;
  return like('shot-through', tMax, [mover('A', '', tMax, (t) => ({ x: xA(t), y }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.1, top: 0.1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -2.9, xHi: 2.9, yLo: 0.2, yHi: 2.9 }, cam: { fit: true, frame: 1.02, yaw: 14, pitch: 8, fov: 36, lookY: 0.5, lim: 20, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), wood = K.matt(0x9a6b3f, { roughness: 0.8 }), top = K.mesh(new THREE.BoxGeometry(4.6, 0.08, 1.1), wood); top.position.set(0.5, y0 - 0.04, 0); c.add(top);
      for (const x of [-1.65, 2.65]) for (const z of [-0.45, 0.45]) { const l = K.mesh(new THREE.BoxGeometry(0.09, y0 - 0.08, 0.09), wood); l.position.set(x, (y0 - 0.08) / 2, z); c.add(l); }
      const B = new THREE.Group(); if (/block|box|target/.test(on)) { const q = K.mesh(new THREE.BoxGeometry(S, S, S), K.matt(0xc99a5b, { roughness: 0.75 })); q.position.y = S / 2; B.add(q); } else { const f = figureOf(c, O, on); f.o.scale.multiplyScalar(S / Math.max(f.h, 0.05)); B.add(f.o); }
      const hole = (x) => { const q = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), new THREE.MeshBasicMaterial({ color: 0x2a1a0e })); q.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2; q.position.set(x, S / 2, 0); q.visible = false; B.add(q); return q; }, h1 = hole(-S / 2 - 0.004), h2 = hole(S / 2 + 0.004); B.position.y = y0; c.add(B);
      const f = figureOf(c, O, is), g = new THREE.Group(); f.o.scale.multiplyScalar(0.26 / Math.max(f.L, f.h, 0.004)); const bx = new THREE.Box3().setFromObject(f.o), mid = bx.getCenter(new THREE.Vector3()); f.o.position.sub(mid); g.add(f.o); c.add(g);
      const chips = Array.from({ length: 16 }, (_, i) => { const q = K.mesh(new THREE.BoxGeometry(0.03, 0.016, 0.022), K.matt(0xd9b27a)); q.visible = false; c.add(q); return q; });
      c.live((t) => { B.position.x = xB(t); g.position.set(xA(t), y, 0); g.visible = t < T1 || t > T1 + T2; h1.visible = t >= T1; h2.visible = t >= T1 + T2; const e = t - T1 - T2; chips.forEach((q, i) => { const vx = 0.7 + (i % 4) * 0.28, vy = 0.5 + (i % 5) * 0.3, z = ((i % 7) - 3) * 0.12, yy = y + vy * e - 2.4 * e * e; q.visible = e > 0 && yy > y0; q.position.set(xB(t) + S / 2 + vx * e, yy, z * e * 3); q.rotation.set(e * 5 + i, e * 7, i); }); });
    },
    forces: (t) => { const o = []; if (t < T1) o.push(arrowAt(xA(t), y + 0.32, 1, 0, len(u), only(u, 'm s^-1'), { z: 0.1, hue: 'vel' })); if (t >= T1 + T2) { o.push(arrowAt(xA(t), y + 0.32, 1, 0, len(w), only(w, 'm s^-1'), { z: 0.1, hue: 'vel' })); if (V > 0) o.push(arrowAt(xB(t) - 0.1, y0 + S + 0.55, 1, 0, 0.42, said('V', V, 'm s^-1'), { z: 0.1, hue: 'vel' })); } return o; },
    marks: (t) => [{ x: xB(t), y: y0 + 0.02, z: S / 2 + 0.2, label: only(M, 'kg'), small: true, bare: true }, ...(t < T1 ? [{ x: xA(t), y: y - 0.22, z: 0.1, label: only(m, 'kg'), small: true, bare: true }] : [])],
  });
}

/* ── a velocity in i and j, its parts changing with time: a puck on a squared floor seen from above, its path drawn, v and its two parts on it ── */
export function ijMoves({ v, like, mover, arrowAt }) {
  const c = ['A', 'B', 'C', 'D', 'G', 'H', 't', 'x', 'y', 'v'].map((s) => v(s)); if (!c.every(fin)) return null; const [A, B, C, D, G, H, T0, vx, vy, V] = c, T = T0 > 0 ? T0 : 2, tMax = 4, X = (t) => A * t + (B * t * t) / 2 + (C * t ** 3) / 3, Y = (t) => D * t + (G * t * t) / 2 + (H * t ** 3) / 3;
  const pts = Array.from({ length: 81 }, (_, i) => [X((i / 80) * T), Y((i / 80) * T)]), lo = (k) => Math.min(...pts.map((p) => p[k])), hi = (k) => Math.max(...pts.map((p) => p[k])), W = Math.max(hi(0) - lo(0), 1e-6), Q = Math.max(hi(1) - lo(1), 1e-6), k = Math.min(3 / W, 2 / Q), mx = (hi(0) + lo(0)) / 2, my = (hi(1) + lo(1)) / 2, at = (t) => (Math.min(Math.max(t, 0), tMax) / tMax) * T, px = (t) => (X(at(t)) - mx) * k, pz = (t) => -(Y(at(t)) - my) * k, y0 = 0.1;
  const speed = (t) => { const q = at(t); return [A + B * q + C * q * q, D + G * q + H * q * q]; }, big = Math.max(...pts.map((_, i) => Math.hypot(...speed((i / 80) * tMax))), 1e-9), len = (q) => (1.15 * Math.abs(q)) / big;
  return like('ij-moves', tMax, [mover('A', '', tMax, (t) => ({ x: px(t), y: y0 }), () => ({ x: vx, y: 0 }), { zAt: pz, noPath: true, size: { lift: 0, r: 0.1, top: 0.1 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, room: { x0: -4, x1: 4 }, box: { xLo: -2.7, xHi: 2.7, yLo: 0, yHi: 1.6 }, cam: { fit: true, frame: 1.16, yaw: 0, pitch: 58, fov: 36, lookY: 0.35, lim: 70 },
    build(c3) {
      const { P: K, THREE } = c3, w = 5.2, d = 3.9, bed = K.rounded(w + 0.16, 0.06, d + 0.16, 0.02, K.paint(0x2f5f86)), face = K.rounded(w, 0.062, d, 0.01, K.matt(0xf4f2ea, { roughness: 0.6 })); bed.position.y = 0.03; face.position.y = 0.036; c3.add(bed, face);
      const ln = new THREE.MeshBasicMaterial({ color: 0xb4c4d0 }), ax = new THREE.MeshBasicMaterial({ color: 0x4b6274 }), flat = (a, b, x, z, m, h) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(a, b).rotateX(-Math.PI / 2), m); o.position.set(x, h, z); c3.add(o); }; for (let i = -6; i <= 6; i++) flat(0.007, d, i * 0.4, 0, ln, 0.0695); for (let i = -4; i <= 4; i++) flat(w, 0.007, 0, i * 0.4, ln, 0.0695); flat(0.016, d, -2.4, 0, ax, 0.071); flat(w, 0.016, 0, 1.6, ax, 0.071);
      const curve = new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3((a - mx) * k, 0.076, -(b - my) * k))), path = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.012, 8), new THREE.MeshBasicMaterial({ color: 0x7a8894 })); c3.add(path);
      const g = new THREE.Group(), base = K.mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.05, 48), K.paint(0xc8322c)), cap = K.mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.03, 36), K.M.steel); base.position.y = 0.025; cap.position.y = 0.062; g.add(base, cap); c3.add(g); c3.live((t) => g.position.set(px(t), 0.07, pz(t)));
    },
    forces: (t) => { const [a, b] = speed(t), s = Math.hypot(a, b), end = t > tMax - 0.05, o = [], z = pz(t), x = px(t); if (s < 1e-9) return o; o.push({ ...arrowAt(x, 0.16, a / s, 0, len(s), end ? said('v', V, 'm s^-1') : 'v', { z, dz: -b / s, hue: 'vel' }), dash: Math.abs(b) < 1e-9 }); if (Math.abs(a) > 1e-9 && Math.abs(b) > 1e-9) { o.push({ ...arrowAt(x, 0.14, Math.sign(a), 0, len(a), end ? only(vx, 'm s^-1') : '', { z, dz: 0, hue: 'vel' }), dash: true }); o.push({ ...arrowAt(x + Math.sign(a) * len(a), 0.14, 0, 0, len(b), end ? only(vy, 'm s^-1') : '', { z, dz: -Math.sign(b), hue: 'vel' }), dash: false }); } return o; },
    marks: () => [{ x: 2.5, y: 0.09, z: 1.78, label: 'i', small: true, bare: true }, { x: -2.52, y: 0.09, z: -1.7, label: 'j', small: true, bare: true }],
  });
}

/* ── a hatch in a loft floor, hinged at one side, somebody under it holding its edge up ── */
export function hatchHeld({ v, like, mover, arrowAt, figureOf, makeObjects }) {
  const W = v('W'), P = v('P'), L0 = v('L'), X0 = v('X'); if (![W, P].every(fin)) return null; const L = Math.min(1.5, Math.max(0.7, L0 || 0.9)), y = 2.16, big = Math.max(W, P), len = (f) => 0.25 + (0.45 * f) / big;
  return like('hatch-held', 4, [mover('A', '', 4, () => ({ x: L / 2, y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.3, top: 0.1 } })], {
    backdrop: 'room', mood: 'day', ruler: false, room: { home: 'hall', x0: -2.6, x1: L + 2.4, back: -1.7, front: 4, h: 4.6, stand: null }, box: { xLo: -0.9, xHi: L + 1.1, yLo: 0, yHi: 3.2 }, cam: { fit: true, frame: 1.05, yaw: 18, pitch: 3, fov: 38, lookY: 0.55, lim: 40 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), oak = K.M.oak, D = 0.8, slab = (x0, x1, z0, z1) => { const q = K.rounded(x1 - x0, 0.14, z1 - z0, 0.01, K.matt(0xefe9dc)), f = K.rounded(x1 - x0, 0.03, z1 - z0, 0.008, oak); q.position.set((x0 + x1) / 2, y - 0.05, (z0 + z1) / 2); f.position.set((x0 + x1) / 2, y + 0.035, (z0 + z1) / 2); c.add(q, f); };
      slab(-2.4, -0.02, -1.65, 0.7); slab(L + 0.03, L + 2.2, -1.65, 0.7); slab(-0.02, L + 0.03, -1.65, -D / 2 - 0.02);
      const flap = K.rounded(L, 0.045, D, 0.01, K.M.darkWood); flap.position.set(L / 2, y, 0); c.add(flap); for (const z of [-0.26, 0.26]) { const h = K.mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 16).rotateX(Math.PI / 2), K.M.brass); h.position.set(0, y - 0.03, z); c.add(h); }
      const p = figureOf(c, O, 'person'); p.o.position.set(L - 0.1, 0, 0); c.add(p.o); c.live((t, d, now) => p.live({ act: 'stand', now, pose: { sN: 3.06, sF: 3.0, eN: 0.1, eF: 0.14, aN: 0.06, aF: 0.06, hN: 0.05, hF: -0.05, kN: 0.06, kF: 0.04, lean: 0, head: 0.2 } }));
    },
    forces: () => [arrowAt(L - 0.03, y + 0.05, 0, 1, len(P), said('P', P, 'N'), { z: 0.42 }), arrowAt(L / 2, y - 0.03, 0, -1, len(W), only(W, 'N'), { z: 0.42 }), ...(fin(X0) ? [arrowAt(0, y + 0.05, 0, 1, len(X0), only(X0, 'N'), { z: 0.42 })] : [])],
    marks: () => [{ x: 0, y: y - 0.05, z: 0.42, label: 'hinge', small: true }, ...(L0 > 0 ? [{ x: L * 0.55, y: y + 0.12, z: 0.42, label: only(L0, 'm'), small: true, bare: true }] : [])],
  });
}
