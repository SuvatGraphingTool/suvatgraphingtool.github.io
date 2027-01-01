// stages-asked3d.js — the pictures of js/scene/setups-asked.js: somebody on the ground keeping a load up over a pulley, and
// a car timed along a stretch of road. The numbers are the engine's.

import { T, num } from '../notation.js';
import { quantityText as said } from './sketch2d.js';
import { seaAround, stick } from './stages3d.js';
import { riverBoat } from './models3d/roadsters.js';

const n3 = (x) => num(+(+x).toPrecision(3), 6, { trim: true }), RAD = Math.PI / 180, PEOPLE = /\b(?:man|woman|boy|girl|child|person|gymnast|acrobat|climber|athlete|student)\b/, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), fin = (x) => typeof x === 'number' && Number.isFinite(x), only = (x, u) => said('', x, u).replace(/^[^\d−-]*/, ''), get = (res) => (s) => (res.values || []).find((q) => q.sym === s && fin(q.value))?.value;

export function askedCourse(res, words = String(res.text || '')) {
  const v = get(res), is = res.things?.[0]?.is || 'car', id = is.replace(/ /g, '_');
  if (['landed_there', 'high_and_far'].includes(res.setup) && v('S') > 0) return { g: v('g') || 9.8, course: [{ piece: 'ground', is: 'grass' }], things: [{ id, is, start: { at: 'ground.start' }, launch: { speed: v('S'), angle: v('theta') } }], asks: [{ q: 'distance', thing: id, at: 'lands' }] };
  if (res.setup === 'down_a_hill' && v('h') > 0 && !(v('u') > 0)) { const len = +(v('h') / Math.sin(14 * RAD)).toFixed(3); return { g: v('g') || 9.8, course: [{ piece: 'slope', id: 'hill', length: len, height: v('h'), is: 'hill' }, { piece: 'ground', is: 'grass' }], things: [{ id, is, start: { at: 'hill.top' }, story: [{ do: 'slide', on: 'hill', until: { distance: len } }] }], asks: [{ q: 'speed', thing: id, at: 'end' }] }; }
  if (res.setup === 'up_for' && v('u') > 0) return { g: v('g') || 9.8, course: [{ piece: 'ground', is: 'grass' }], things: [{ id, is, start: { at: 'ground.start' }, launch: { speed: v('u'), dir: 'up' } }], asks: [{ q: 'max height', thing: id, at: 'top' }] };
  if (res.setup === 'above_from' && v('u') > 0) return { g: v('g') || 9.8, course: [{ piece: 'ground', is: 'grass' }], things: [{ id, is, start: { at: 'ground.start', height: v('k') }, launch: { speed: v('u'), dir: 'up' } }], asks: [{ q: 'max height', thing: id, at: 'top' }] };
  if (res.setup === 'slower_than' && v('S') > 0) return { g: v('g') || 9.8, course: [{ piece: 'ground', is: 'grass' }], things: [{ id, is, start: { at: 'ground.start' }, launch: { speed: v('S'), angle: v('theta') } }], asks: [{ q: 'max height', thing: id, at: 'top' }] };
  if (res.setup === 'bounce_share' && v('e') > 0) return { g: 9.8, course: [{ piece: 'ground', is: 'floor', e: v('e') }], things: [{ id, is, start: { at: 'ground.start', height: 1.8 }, launch: { speed: 0, dir: 'up' } }], asks: [{ q: 'speed', thing: id, at: 'lands' }] };
  if (res.setup === 'between_bounces' && v('e') > 0) return { g: v('g') || 9.8, course: [{ piece: 'ground', is: 'floor', e: v('e') }], things: [{ id, is, start: { at: 'ground.start', height: v('H') }, launch: { speed: 0, dir: 'down' } }], asks: [{ q: 'speed', thing: id, at: 'bounce' }] };
  if (res.setup === 'up_then_off' && v('u') > 0) { const at = /\b(tower|cliff|bridge|building|roof|balcony|platform|wall)\b/i.exec(words)?.[1]?.toLowerCase() || 'cliff'; return { g: v('g') || 9.8, course: [{ piece: 'cliff', height: v('h'), is: at === 'roof' || at === 'balcony' ? 'building' : at }, { piece: 'ground', is: 'grass' }], things: [{ id, is, start: { at: 'cliff.edge' }, launch: { speed: v('u'), dir: 'up' } }], asks: [{ q: 'max height', thing: id, at: 'top' }] }; }
  if (res.setup === 'angle_over' && v('S') > 0) { const high = res.answers?.length ? res.answers.at(-1)?.ask?.sym === 'B' : fin(v('B')), way = /\b(net|tree|hedge|fence|building|wall|bar|crossbar)\b/i.exec(words)?.[1]?.toLowerCase() || 'wall'; return { g: v('g') || 9.8, course: [{ piece: 'ground', length: v('x') }, { piece: 'box', id: 'way', is: way, height: v('y'), length: 0.3, gap: 0 }, { piece: 'ground' }], things: [{ id, is, start: { at: 'ground.start' }, launch: { speed: v('S'), angle: high ? v('B') : v('A') } }], asks: [{ q: 'height', thing: id, at: { distance: v('x') } }] }; }
  if (res.setup === 'jump_time' && v('u') > 0) return { g: v('g') || 9.8, course: [{ piece: 'ground', is: 'grass' }], things: [{ id, is, start: { at: 'ground.start' }, launch: { speed: v('u'), dir: 'up' } }], asks: [{ q: 'time', thing: id, at: 'lands' }] };
  if (res.setup === 'past_the_top' || res.setup === 'above_at_angle') return { g: v('g') || 9.8, course: [{ piece: 'ground', is: 'grass' }], things: [{ id, is, start: { at: 'ground.start' }, launch: res.setup === 'past_the_top' ? { speed: v('u'), dir: 'up' } : { speed: v('S'), angle: v('theta') } }], asks: [{ q: 'max height', thing: id, at: 'top' }] };
  if (res.setup === 'between_marks' && v('v') > 0 && v('d') > 0) return { g: 9.8, course: [{ piece: 'ground', is: /\b(?:ruler|metre rule|tape|cm)\b/i.test(words) ? 'table' : /\btrain\b/i.test(words) ? 'railway' : 'road' }], things: [{ id, is, start: { at: 'ground.start' }, moves: { speed: v('v') }, story: [{ do: 'drive', accel: 0, until: { distance: v('d') } }] }], asks: [{ q: 'time', thing: id, at: 'end' }] };
  if (res.setup === 'sooner' && v('u') > 0) { const at = /\b(tower|cliff|bridge|building|balcony|roof|wall|window|tree|branch)\b/i.exec(words)?.[1]?.toLowerCase() || 'cliff'; return { g: v('g') || 9.8, course: [{ piece: 'cliff', height: v('h'), is: /tree|branch/.test(at) ? 'tree' : /roof|window|balcony/.test(at) ? 'building' : at }, { piece: 'ground', is: 'grass' }], things: [{ id: `dropped_${id}`, is, start: { at: 'cliff.edge' }, launch: { speed: 0, dir: 'down' } }, { id: `thrown_${id}`, is, start: { at: 'cliff.edge' }, launch: { speed: v('u'), dir: 'down' } }], asks: [{ q: 'time', thing: `dropped_${id}`, at: 'lands' }, { q: 'time', thing: `thrown_${id}`, at: 'lands' }] }; }
  if (res.setup !== 'within_limit') return null;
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
  // (off a board first: the fall drawn to the same scale as the depth, as much of it as the picture will take)
  const fell = v('h') > 0 && v('d') > 0, [m, u, s, R] = (fell ? ['m', 'v', 'd', 'F'] : ['m', 'u', 's', 'R']).map((q) => v(q)); if (![m, u, s, R].every((q) => fin(q) && q > 0) || (!fell && Math.abs(v('v') ?? 1) > 1e-9)) return null;
  const is = things[0]?.is || 'diver', who = /diver|swimmer|man|woman|boy|girl|person|child/.test(is), W = m * (v('g') || 9.8), d = Math.min(5.5, Math.max(2.2, s)), base = 2.1, top = base + d, T1 = fell ? 1.7 : 0.8, T2 = 3.4, tMax = T1 + T2 + 0.8, w = (2 * d) / T2, drop = fell ? clamp((v('h') * d) / s, 2.5, 9) : w * T1, y = (t) => (t < T1 ? top + (fell ? drop * (1 - (t / T1) ** 2) : w * (T1 - t)) : top - d * (1 - (1 - Math.min(1, (t - T1) / T2)) ** 2)), big = Math.max(R, W), len = (q) => 0.35 + (1.25 * q) / big;
  return like('into-water', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.6, top: 1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -3.4, xHi: 3.4, yLo: 0, yHi: top + drop + (fell ? 1.6 : 1) }, cam: { fit: true, frame: 1.02, yaw: 10, pitch: 4, fov: 38, lookY: 0.5, lim: 28 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(61), weeds = seaAround(c, { top, W: 70, zb: -13, R: (a, b) => a + rnd() * (b - a) }), bt = riverBoat(THREE, {}), bg = new THREE.Group(); bg.add(bt.o || bt); bg.scale.setScalar(0.55); bg.position.set(-3.4, top - 0.14, -7.5); c.add(bg);
      const f = figureOf(c, O, is, { kg: m }), g = new THREE.Group(), h = new THREE.Group(); if (!who) f.o.scale.multiplyScalar(Math.max(1, 0.5 / Math.max(f.h, f.L))); f.o.position.y = -f.h * 0.5 * (who ? 1 : Math.max(1, 0.5 / Math.max(f.h, f.L))); h.add(f.o); if (who) h.rotation.z = Math.PI; g.add(h); c.add(g); void words;
      if (fell) { const Y = top + drop + (who ? -0.95 : -0.3), steel = K.paint(0x2f6f9a), bd = K.rounded(3.0, 0.09, 0.62, 0.03, K.matt(0xe9eef0)), rail = K.M.steel; bd.position.set(-1.95, Y, 0); c.add(bd); for (const z of [-0.42, 0.42]) { c.add(stick(c, [-3.1, base - 1.6, z], [-3.1, Y + 0.95, z], 0.06, steel), stick(c, [-3.1, Y + 0.95, z], [-1.5, Y + 0.95, z], 0.028, rail), stick(c, [-1.5, Y, z], [-1.5, Y + 0.95, z], 0.028, rail)); } for (let q = base - 1.2; q < Y - 0.1; q += 0.42) c.add(stick(c, [-3.1, q, -0.42], [-3.1, q, 0.42], 0.028, rail)); }
      const wet = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.55 }), bub = Array.from({ length: 26 }, (_, i) => { const q = K.mesh(new THREE.SphereGeometry(0.03 + 0.014 * (i % 4), 14, 10), wet, false); c.add(q); return q; }), drops = Array.from({ length: 22 }, () => { const q = K.mesh(new THREE.SphereGeometry(0.045, 12, 8), wet, false); q.visible = false; c.add(q); return q; });
      c.live((t, done, now) => { const sec = (now || 0) / 1000, yy = y(t); g.position.set(0, yy, 0); if (who) f.live({ act: 'stand', now, pose: { sN: 3.05, sF: 3.0, eN: 0.05, eF: 0.05, aN: 0.05, aF: 0.05, hN: 0.03, hF: -0.03, kN: 0.05, kF: 0.05, fN: 0.9, fF: 0.9, head: 0 } }); bub.forEach((q, i) => { const p = (sec * 0.3 + i / 26) % 1, yb = yy + 0.7 + p * Math.max(0.05, top - yy - 0.8); q.visible = t > T1 + 0.25 && yb < top - 0.05; q.position.set(0.24 * Math.sin(i * 2.4 + sec * 1.6), yb, 0.24 * Math.cos(i * 3.1)); }); const e = t - T1; drops.forEach((q, i) => { const a = (i / 22) * 2 * Math.PI, vy = 2.2 + (i % 5) * 0.4, vr = 0.5 + (i % 3) * 0.28, z = vy * e - 4.9 * e * e; q.visible = e > 0 && z > 0; q.position.set(Math.cos(a) * vr * e, top + z, Math.sin(a) * vr * e); }); weeds.forEach((q, i) => { q.rotation.z = 0.12 * Math.sin(sec * 0.9 + i); }); });
    },
    forces: (t) => { const yy = y(t), under = t >= T1 && t < T1 + T2, sp = t < T1 ? (fell ? (u * t) / T1 : u) : u * Math.max(0, 1 - (t - T1) / T2); return [...(under ? [arrowAt(0.75, yy, 0, 1, len(R), said(fell ? 'F' : 'R', R, 'N'), { z: 0.3 })] : []), arrowAt(-0.75, yy, 0, -1, len(W), said('W', W, 'N'), { z: 0.3 }), ...(sp > 0.08 * u ? [arrowAt(0, yy - 1.15, 0, -1, 0.25 + (0.75 * sp) / u, only(sp, 'm s^-1'), { z: 0.3, hue: 'vel' })] : [])]; },
    marks: () => [{ x: fell ? 2.2 : -2.7, y: top, z: 0.6, label: 'surface', small: true }, { x: fell ? 2.2 : -2.7, y: base, z: 0.6, label: only(s, 'm'), small: true }, ...(fell ? [{ x: 2.2, y: top + drop / 2, z: 0.6, label: `${only(v('h'), 'm')} up`, small: true, bare: true }] : [])],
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

/* ── a pole held level at its two ends, by two people or on two trestles, a load hung from it nearer one of them ── */
export function poleBetween({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [L0, d0, W, F1, F2] = ['L', 'd', 'W', 'F1', 'F2'].map((q) => v(q)), w = v('w') || 0; if (![L0, d0, W, F1, F2].every((q) => fin(q) && q > 0)) return null;
  const by = /\b(?:child(?:ren)?|kids?|boys?|girls?|pupils?|students?|scouts?)\b/i.test(words) ? 'child' : /\b(?:man|men|woman|women|people|person|workers?|builders?|porters?|hikers?|friends?|removal|soldiers?|farmers?|hunters?|brothers?|sisters?|he|she|carry|carried)\b/i.test(words) ? 'person' : null, roped = !by && /\b(?:ropes?|strings?|cords?)\b/i.test(words);
  const L = Math.min(3.4, Math.max(1.5, L0)), k = L / L0, X = (x) => x * k - L / 2, xd = X(d0), H = by === 'child' ? 0.72 : by ? 0.98 : 1.15, tMax = 5, big = Math.max(W, F1, F2, w), len = (f) => 0.2 + (0.5 * f) / big, noun = things[0]?.is || 'load', wood = /\b(?:plank|beam)\b/i.test(words), sway = (t) => 0.05 * Math.sin(2.2 * t) * Math.exp(-0.5 * t);
  return like('pole-between', tMax, [mover('A', '', tMax, () => ({ x: xd, y: H - 0.4 }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.15, top: 0.2 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -L / 2 - 0.75, xHi: L / 2 + 0.75, yLo: 0, yHi: Math.max(H + 1.15, by === 'child' ? 1.75 : 2.15) }, cam: { fit: true, frame: 1.06, yaw: 14, pitch: 6, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); c.add(K.country(0, 22, { back: 14, trees: 26, seed: 19 }));
      const pole = wood ? K.plank(L + 0.16, 0.05, 0.2) : K.mesh(new THREE.CylinderGeometry(0.018, 0.018, L + 0.16, 18).rotateZ(Math.PI / 2), K.M.oak); pole.position.set(0, H, 0); c.add(pole);
      const f = figureOf(c, O, noun, { kg: v('M') || W / 9.8 }), s = Math.min(1.6, Math.max(Math.min(1, (H - 0.3) / f.h), 0.2 / f.h)), g = new THREE.Group(), drop = Math.max(0.1, Math.min(0.24, H - f.h * s - 0.12)), cd = K.cord(0.007); f.o.scale.multiplyScalar(s); f.o.position.y = -drop - f.h * s; g.add(f.o); g.position.set(xd, H, 0); c.add(g, cd.o);
      c.live((t) => { const a = sway(t); g.rotation.z = a; cd.set({ x: xd, y: H + 0.01, z: 0 }, { x: xd + Math.sin(a) * drop, y: H - Math.cos(a) * drop, z: 0 }); });
      for (const i of [-1, 1]) {
        if (by) { const p = figureOf(c, O, by, { second: i > 0 }); p.o.position.set(i * (L / 2 + 0.3), 0, 0); if (i > 0) p.o.rotation.y = Math.PI; c.add(p.o); c.live((t, q, now) => p.live({ act: 'stand', now, pose: { sN: 0.24, sF: 0.2, eN: 0.95, eF: 1.0, aN: 0.05, aF: 0.05, hN: 0.08, hF: -0.08, kN: 0.1, kF: 0.06, lean: 0.03, head: 0.05 } })); }
        else if (roped) { const q = K.cord(0.01), b = K.rounded(L + 1.3, 0.1, 0.14, 0.02, K.M.darkWood); q.set({ x: (i * L) / 2, y: H + 1.0, z: 0 }, { x: (i * L) / 2, y: H, z: 0 }); c.add(q.o); if (i > 0) { b.position.set(0, H + 1.05, 0); c.add(b); } const post = K.rounded(0.1, H + 1.05, 0.12, 0.02, K.M.darkWood); post.position.set(i * (L / 2 + 0.55), (H + 1.05) / 2, 0); c.add(post); }
        else { const top = K.rounded(0.1, 0.1, 0.6, 0.015, K.M.darkWood); top.position.set((i * L) / 2, H - 0.08, 0); c.add(top); for (const a of [-1, 1]) for (const b of [-1, 1]) { const l = K.rounded(0.05, H * 0.98, 0.05, 0.01, K.M.oak); l.position.set((i * L) / 2 + a * 0.13, H * 0.47, b * 0.26); l.rotation.set(-b * 0.07, 0, a * 0.24); c.add(l); } }
      }
    },
    forces: () => [arrowAt(X(0), H + 0.05, 0, 1, len(F1), only(F1, 'N'), { z: 0.25 }), arrowAt(X(L0), H + 0.05, 0, 1, len(F2), only(F2, 'N'), { z: 0.25 }), arrowAt(xd, H - 0.32, 0, -1, len(W) * 0.8, only(W, 'N'), { z: 0.3 }), ...(w > 0 ? [arrowAt(0, H - 0.03, 0, -1, len(w) * 0.8, only(w, 'N'), { z: 0.25 })] : [])],
    marks: () => [{ x: (X(0) + xd) / 2, y: H + 0.12, z: 0.1, label: only(d0, 'm'), small: true, bare: true }],
  });
}

/* ── two who push against each other, hand to shoulder, each with a force of their own ── */
export function shoveOff({ words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const P = v('F1'), Q = v('F2'); if (![P, Q].every(fin)) return null; const sumo = /\bsumo\b/.test(words), tMax = 5, big = Math.max(P, Q), x = (t) => 0.55 * (Math.min(1, t / tMax) ** 2) - 0.2, y = 1.2;
  return like('shove', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.1, top: 0.1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -2.1, xHi: 2.1, yLo: 0, yHi: 2.45 }, cam: { fit: true, frame: 1.04, yaw: 12, pitch: 9, fov: 38, lookY: 0.48, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); c.add(K.country(0, 28, { back: 13, trees: 32, seed: 83 }));
      // (the ring: a raised floor of clay, a rope of straw round it)
      const clay = K.mesh(new THREE.CylinderGeometry(2.5, 2.6, 0.06, 72), K.matt(sumo ? 0xcfa873 : 0xc9b48c, { roughness: 1 })), straw = K.mesh(new THREE.TorusGeometry(2.1, 0.06, 12, 90).rotateX(Math.PI / 2), K.matt(0xe6cf94, { roughness: 1 })); clay.position.y = -0.02; straw.position.y = 0.03; c.add(clay); if (sumo) c.add(straw);
      const two = [-1, 1].map((s) => { const p = figureOf(c, O, sumo ? 'sumo wrestler' : 'person', { second: s > 0 }), g = new THREE.Group(); g.add(p.o); if (s > 0) g.rotation.y = Math.PI; c.add(g); return { p, g, s }; });
      c.live((t, d, now) => { for (const { p, g, s } of two) { const st = 0.1 * Math.sin(7 * x(t) + s); g.position.set(x(t) + s * (sumo ? 0.72 : 0.66), 0.01, s * 0.05); p.live({ act: 'stand', now, pose: { lean: -0.42, sN: 1.75, sF: 1.6, eN: 0.35, eF: 0.45, aN: 0.12, aF: 0.12, hN: 0.95 + st, hF: -0.15 - st, kN: 1.0, kF: 0.35, head: 0.35 } }); } });
    },
    forces: (t) => [arrowAt(x(t) - 0.1, y + 0.72, 1, 0, 0.45 + (0.75 * P) / big, only(P, 'N'), { z: 0.3 }), arrowAt(x(t) + 0.1, y + 0.95, -1, 0, 0.45 + (0.75 * Q) / big, only(Q, 'N'), { z: 0.3 })], marks: () => [],
  });
}

/* ── a wheel of a space station, turning: those who stand inside its rim, heads to the middle ── */
export function spinStation({ v, like, mover, arrowAt, figureOf, makeObjects }) {
  const r = v('r'), sp = v('v'), a = v('a'); if (![r, sp, a].every((q) => fin(q) && q > 0)) return null; const R = 1.62, C = { x: 0, y: 2.1 }, tMax = 9, w = 0.5, th = (t) => -1.15 + w * Math.min(t, tMax), at = (q, k = R) => ({ x: C.x + k * Math.cos(q), y: C.y + k * Math.sin(q) });
  return like('spin-station', tMax, [mover('A', '', tMax, (t) => at(th(t)), (t) => ({ x: -sp * Math.sin(th(t)), y: sp * Math.cos(th(t)) }), { noPath: true, size: { lift: 0, r: 0.2, top: 0.2 } })], {
    backdrop: 'hill', mood: 'moon', ruler: false, ink: { text: '#f3efe6', halo: 'rgba(8,11,20,0.85)' }, box: { xLo: -2.3, xHi: 2.3, yLo: -0.1, yHi: 4.3 }, cam: { fit: true, frame: 1.04, yaw: 20, pitch: 8, fov: 38, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), white = K.matt(0xe6e9ec, { roughness: 0.5 }), grey = K.matt(0x9aa3ab, { roughness: 0.6 }), dark = K.matt(0x2a3a55, { roughness: 0.3 });
      { const q = K.rng(31), st = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 420), M4 = new THREE.Matrix4(); for (let i = 0; i < 420; i++) { const k = 0.012 + 0.03 * q() ** 3; M4.makeScale(k, k, k).setPosition((q() - 0.5) * 34, (q() - 0.42) * 20, -7 - q() * 7); st.setMatrixAt(i, M4); } st.castShadow = false; c.add(st); }
      const g = new THREE.Group(); g.position.set(C.x, C.y, 0); c.add(g);
      // (the rim: a floor to stand on, its near side open so that whoever is in it is seen; ribs, a window band behind)
      const back = K.mesh(new THREE.RingGeometry(R - 0.44, R + 0.06, 96), new THREE.MeshStandardMaterial({ color: 0x44536a, roughness: 0.7, side: THREE.DoubleSide })), floor = K.mesh(new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.5, 96, 1, true).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe6e9ec, roughness: 0.5, side: THREE.DoubleSide })), roof = K.mesh(new THREE.CylinderGeometry(R - 0.44, R - 0.44, 0.5, 96, 1, true).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc3cad0, roughness: 0.5, side: THREE.DoubleSide })); back.position.z = -0.25; g.add(back, floor, roof);
      for (const [k, z] of [[R + 0.06, 0.25], [R + 0.06, -0.25], [R - 0.44, 0.25], [R - 0.44, -0.25]]) { const t = K.mesh(new THREE.TorusGeometry(k, 0.028, 10, 110), white); t.position.z = z; g.add(t); }
      for (let i = 0; i < 24; i++) { const q = ((i + 0.5) / 24) * Math.PI * 2, l = K.rounded(0.16, 0.1, 0.02, 0.02, new THREE.MeshBasicMaterial({ color: 0xffe6a8 })); l.position.set((R - 0.18) * Math.cos(q), (R - 0.18) * Math.sin(q), -0.235); l.rotation.z = q - Math.PI / 2; g.add(l); }
      const hub = K.mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.8, 40).rotateX(Math.PI / 2), white), cap = K.mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.2, 40).rotateX(Math.PI / 2), grey); cap.position.z = 0.48; g.add(hub, cap); for (let i = 0; i < 4; i++) { const q = (i * Math.PI) / 2 + 0.4, s = K.mesh(new THREE.CylinderGeometry(0.055, 0.055, R - 0.7, 18), grey); s.position.set(((R - 0.18) / 2) * Math.cos(q), ((R - 0.18) / 2) * Math.sin(q), 0); s.rotation.z = q - Math.PI / 2; g.add(s); }
      for (const s of [-1, 1]) { const pan = K.rounded(0.9, 0.34, 0.02, 0.01, dark); pan.position.set(s * 0.62, 0, -0.62); g.add(pan); }
      // (the one the arrows are on, and two more round the rim)
      const folk = [0, 2.1, 4.2].map((d, i) => { const p = figureOf(c, O, 'person', { second: i === 1 }), h = new THREE.Group(); p.o.scale.multiplyScalar(0.34 / 1.76); h.add(p.o); h.position.set((R + 0.045) * Math.cos(d), (R + 0.045) * Math.sin(d), 0.05); h.rotation.z = d + Math.PI / 2; g.add(h); return p; });
      c.live((t, d, now) => { g.rotation.z = th(t); for (const p of folk) p.live({ act: 'stand', now }); });
    },
    forces: (t) => { const q = th(t), p = at(q), i = at(q, R - 0.5); return [{ ...arrowAt(p.x - 0.12 * Math.sin(q), p.y + 0.12 * Math.cos(q), -Math.sin(q), Math.cos(q), 0.85, said('v', sp, 'm s^-1'), { z: 0.4 }), hue: 'vel' }, { ...arrowAt(i.x, i.y, -Math.cos(q), -Math.sin(q), 0.62, only(a, 'm s^-2'), { z: 0.4 }), hue: 'acc' }]; },
    marks: (t) => { const q = th(t) + Math.PI * 0.75, p = at(q, R * 0.55); return [{ x: C.x, y: C.y, z: 0.6, label: 'centre', small: true }, { x: p.x, y: p.y, z: 0.4, label: `radius ${only(r, 'm')}`, small: true, bare: true }]; },
  });
}

/* ── something sinking through a tall jar of liquid on a bench ── */
export function inLiquid({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const W = v('W'), P = v('P') || 0, D = v('R') || 0, a = v('a'); if (!fin(W) || !(P > 0 || D > 0) || /\b(?:diver|submarine|person|man|woman|swimmer|ship|boat|sea|lake|pool|ocean|river)\b/.test(words)) return null;
  const thick = /oil/.test(words) ? 0xd9a62c : /syrup|treacle|honey/.test(words) ? 0xc47a1c : /glycer|gel/.test(words) ? 0xd8e6ea : 0x5fa9cb, noun = things[0]?.is || 'ball', bench = 0.92, H = 1.3, Rr = 0.24, tMax = 5, y0 = bench + H * 0.86, y1 = bench + H * 0.3, big = Math.max(W, P, D), len = (f) => 0.12 + (0.24 * f) / big, y = (t) => { const u = Math.min(1, t / tMax); return y0 + (y1 - y0) * (a > 1e-6 ? u * u : u); };
  return like('in-liquid', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.07, top: 0.07 } })], {
    backdrop: 'room', mood: 'day', ruler: false, room: { x0: -2.2, x1: 2.2 }, box: { xLo: -0.95, xHi: 0.95, yLo: bench - 0.08, yHi: bench + H + 0.12 }, cam: { fit: true, frame: 1.08, yaw: 12, pitch: 5, fov: 34, lookY: 0.5, lim: 55 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); c.add(K.bench(-1.6, 1.6, bench, 0.8));
      const gl = new THREE.MeshPhysicalMaterial({ color: 0xdcebf0, transparent: true, opacity: 0.2, roughness: 0.04, side: THREE.DoubleSide, depthWrite: false }), li = new THREE.MeshPhysicalMaterial({ color: thick, transparent: true, opacity: thick === 0xd8e6ea ? 0.42 : 0.6, roughness: 0.08, depthWrite: false }), jar = K.mesh(new THREE.CylinderGeometry(Rr, Rr, H, 56, 1, true), gl, false), wt = K.mesh(new THREE.CylinderGeometry(Rr - 0.008, Rr - 0.008, H * 0.92, 56), li, false), rim = K.mesh(new THREE.TorusGeometry(Rr, 0.007, 8, 60).rotateX(Math.PI / 2), K.matt(0xeef6f8)), ft = K.mesh(new THREE.CylinderGeometry(Rr + 0.09, Rr + 0.11, 0.035, 56), gl);
      jar.position.y = bench + H / 2; wt.position.y = bench + 0.03 + H * 0.46; rim.position.y = bench + H; ft.position.y = bench + 0.018; c.add(ft, wt, jar, rim); for (let i = 1; i < 12; i++) { const m = K.mesh(new THREE.BoxGeometry(i % 5 ? 0.05 : 0.09, 0.004, 0.002), new THREE.MeshBasicMaterial({ color: 0xf6fafc }), false); m.position.set(0.1, bench + i * H * 0.077, Rr + 0.002); c.add(m); }
      const f = figureOf(c, O, noun, { kg: v('m') || W / 9.8 }), s = 0.13 / Math.max(f.h, f.L), g = new THREE.Group(); f.o.scale.multiplyScalar(s); f.o.position.y = (-f.h * s) / 2; g.add(f.o); c.add(g); c.live((t) => g.position.set(0, y(t), 0));
    },
    forces: (t) => { const p = y(t); return [arrowAt(0, p - 0.07, 0, -1, len(W), only(W, 'N'), { z: 0.26 }), ...(D > 0 ? [arrowAt(P > 0 ? -0.05 : 0, p + 0.07, 0, 1, len(D), `drag ${only(D, 'N')}`, { z: 0.26 })] : []), ...(P > 0 ? [arrowAt(D > 0 ? 0.05 : 0, p + 0.07, 0, 1, len(P), `upthrust ${only(P, 'N')}`, { z: 0.26 })] : []), ...(a > 1e-6 ? [{ ...arrowAt(-0.42, p + 0.1, 0, -1, 0.25, said('a', a, 'm s^-2'), { z: 0.2 }), hue: 'acc' }] : [])]; },
    marks: () => [],
  });
}

/* ── a wheelbarrow held up by its handles, resting on its wheel ── */
export function barrowLift({ v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [W, P, R, d, L] = ['W', 'P', 'R', 'd', 'L'].map((q) => v(q)); if (![W, P, R, d, L].every((q) => fin(q) && q > 0)) return null; const tilt = -0.16, span = 1.42, wx = 0.95, wy = 0.19, big = Math.max(W, P, R), len = (f) => 0.25 + (0.55 * f) / big, at = (k, up = 0) => ({ x: wx - span * k * Math.cos(tilt) + up * Math.sin(-tilt) * 0, y: wy - span * k * Math.sin(tilt) + up }), hand = at(1, 0.34), mid = at(d / L, 0.42);
  return like('barrow', 4, [mover('A', '', 4, () => ({ x: 0, y: 0.5 }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.4, top: 0.4 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -1.35, xHi: 1.75, yLo: -0.1, yHi: 2.05 }, cam: { fit: true, frame: 1.05, yaw: 16, pitch: 7, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); c.add(K.country(0, 22, { back: 13, trees: 26, seed: 57 }));
      const f = figureOf(c, O, 'wheelbarrow'), g = new THREE.Group(), k = 1.12; f.o.scale.multiplyScalar(k); f.o.position.set(-0.7 * k, -0.19, 0); g.add(f.o); g.position.set(wx, wy, 0); c.add(g);
      // (how far each is from the wheel, laid out on the grass: the weight's nearer, the handles' further)
      const chalk = K.matt(0xf7f4ea, { roughness: 1 }), rule = (a, b, z) => { const q = K.rounded(Math.abs(b - a), 0.012, 0.022, 0.004, chalk); q.position.set((a + b) / 2, 0.012, z); c.add(q); for (const x of [a, b]) { const e = K.rounded(0.022, 0.012, 0.14, 0.004, chalk); e.position.set(x, 0.012, z); c.add(e); } }; rule(mid.x, wx, 0.6); rule(hand.x, wx, 1.05);
      const p = figureOf(c, O, 'person'); p.o.position.set(hand.x - 0.2, 0, 0); c.add(p.o); c.live((t, q, now) => { const u = Math.min(1, t / 0.9), s = u * u * (3 - 2 * u); g.rotation.z = tilt * s; p.live({ act: 'stand', now, pose: { sN: 0.42 - 0.06 * s, sF: 0.38 - 0.06 * s, eN: 0.12 + 0.1 * s, eF: 0.12 + 0.1 * s, aN: 0.16, aF: 0.16, lean: -0.3 * (1 - s) - 0.05, hN: 0.35 * (1 - s) + 0.1, hF: 0.2 * (1 - s) - 0.12, kN: 0.6 * (1 - s) + 0.1, kF: 0.5 * (1 - s) + 0.1, head: 0.05 } }); });
    },
    forces: () => [arrowAt(hand.x, hand.y + 0.03, 0, 1, len(P), said('P', P, 'N'), { z: 0.4 }), arrowAt(mid.x, mid.y, 0, -1, len(W), only(W, 'N'), { z: 0.4 }), arrowAt(wx + 0.02, 0.02, 0, 1, len(R), only(R, 'N'), { z: 0.4 })],
    marks: () => [{ x: (wx + mid.x) / 2, y: 0.02, z: 0.75, label: only(d, 'm'), small: true, bare: true }, { x: hand.x + 0.3, y: 0.02, z: 1.2, label: only(L, 'm'), small: true, bare: true }],
  });
}

/* ── off the same place, one let fall and one sent down after it: drawn side by side, each to its own clock ── */
export function twoDown({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [t1, t2, h, u] = ['t1', 't2', 'h', 'u'].map((q) => v(q)), g = v('g') || 9.8; if (![t1, t2, h, u].every((q) => fin(q) && q > 0)) return null; const H = 6.2, k = H / h, tMax = t1 + 0.7, noun = things[0]?.is || 'stone', cliff = /\bcliff\b/.test(words), yA = (t) => Math.max(0, H - 0.5 * g * t * t * k), yB = (t) => (t > t2 ? 0 : H - (u * t + 0.5 * g * t * t) * k), xA = 0.75, xB = 1.75, sp = (q) => 0.35 + (1.0 * q) / Math.max(g * t1, u + g * t2);
  return like('two-down', tMax, [mover('A', '', tMax, (t) => ({ x: xA, y: yA(t) + 0.12 }), (t) => ({ x: 0, y: t < t1 ? -g * t : 0 }), { size: { lift: 0, r: 0.12, top: 0.15 } }), mover('B', '', tMax, (t) => ({ x: xB, y: yB(t) + 0.12 }), (t) => ({ x: 0, y: t < t2 ? -(u + g * t) : 0 }), { second: true, size: { lift: 0, r: 0.12, top: 0.15 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -2.4, xHi: 3.5, yLo: 0, yHi: H + 1.3 }, cam: { fit: true, frame: 1.16, lean: 0, yaw: 16, pitch: 5, fov: 38, lookY: 0.48, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); c.add(K.country(0, 26, { back: 13, trees: 28, seed: 91 }));
      if (cliff) { const cols = [0xa39079, 0x94836e, 0xb09c83, 0x8a7a67].map((q) => K.matt(q, { roughness: 1, flatShading: true })), rn = K.rng(17); let y = 0, i = 0; while (y < H) { const hh = Math.min(H - y, 0.3 + 0.4 * rn()); for (let z = -3; z < 1.6;) { const w = 0.7 + 0.9 * rn(), b = K.rounded(3, hh * 0.985, w * 0.99, 0.03, cols[(i++ * 7 + Math.floor(rn() * 4)) % 4]); b.position.set(-1.2 - 0.08 * rn(), y + hh / 2, z + w / 2); c.add(b); z += w; } y += hh; } const gr = K.rounded(3.1, 0.08, 5, 0.02, K.matt(0x86ad5c, { roughness: 1 })); gr.position.set(-1.25, H + 0.02, -0.6); c.add(gr); }
      else { const wall = K.rounded(2.6, H, 3, 0.02, K.matt(0xb9694c, { roughness: 1 })), roof = K.rounded(2.85, 0.14, 3.25, 0.02, K.matt(0xe6e0d4)); wall.position.set(-1.05, H / 2, -0.6); roof.position.set(-1.05, H - 0.03, -0.6); c.add(wall, roof); const glass = K.matt(0x5f7889, { roughness: 0.2 }), frame = K.matt(0xf2efe6); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const a = K.rounded(0.72, 0.95, 0.05, 0.01, frame), b = K.rounded(0.6, 0.83, 0.06, 0.01, glass); a.position.set(-1.65 + i * 1.2, 0.95 + j * 1.45, 0.9); b.position.set(-1.65 + i * 1.2, 0.95 + j * 1.45, 0.905); c.add(a, b); } }
      const p = figureOf(c, O, 'person'); p.o.scale.multiplyScalar(0.55); p.o.position.set(-0.05, H + 0.04, 0.2); c.add(p.o); c.live((t, d, now) => p.live({ act: 'stand', now, pose: { sN: 1.5, sF: 0.4, eN: 0.1, eF: 0.3, aN: 0.05, aF: 0.08, hN: 0.05, hF: -0.05, kN: 0.05, kF: 0.05, lean: -0.05, head: -0.2 } }));
      for (const i of [0, 1]) { const f = figureOf(c, O, noun, { second: i > 0 }), s = 0.26 / Math.max(f.h, f.L), q = new THREE.Group(); f.o.scale.multiplyScalar(s); f.o.position.y = (-f.h * s) / 2; q.add(f.o); c.add(q); c.live((t) => q.position.set(i ? xB : xA, (i ? yB(t) : yA(t)) + 0.13, 0)); }
    },
    forces: (t) => [...(t > 0.08 && t < t1 ? [arrowAt(xA, yA(t), 0, -1, sp(g * t), only(g * t, 'm s^-1'), { z: 0.2, hue: 'vel' })] : []), ...(t < t2 ? [arrowAt(xB, yB(t), 0, -1, sp(u + g * t), only(u + g * t, 'm s^-1'), { z: 0.2, hue: 'vel' })] : [])],
    marks: (t) => [{ x: xA, y: H + 0.55, z: 0.1, label: 'dropped', small: true, bare: true }, { x: xB + 0.25, y: H + 0.55, z: 0.1, label: 'thrown', small: true, bare: true }, ...(t >= t1 ? [{ x: xA - 0.1, y: 0.62, z: 0.3, label: only(t1, 's'), small: true, bare: true }] : []), ...(t >= t2 ? [{ x: xB + 0.2, y: 0.62, z: 0.3, label: only(t2, 's'), small: true, bare: true }] : [])],
  });
}

/* ── raised by magic: whoever does it, arms out, and the thing going up with nothing holding it ── */
export function conjured({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const h = v('h'), m = v('m'); if (!(h > 0)) return null; const tMax = v('t') > 0 ? clamp(v('t'), 2, 9) : 5, k = Math.min(1, 5 / h) * Math.max(1, 1.4 / h), H = h * k, y = (t) => 0.04 + (H * clamp(t, 0, tMax)) / tMax, g = v('g') || 9.8;
  const named = /\b(?:an?|the) (?:[\d.]+ ?kg )((?:[a-z]+ )?[a-z]+?)\b(?=,| [\d.]+ ?m\b| (?:up|through|to|of|by|off|into|from|at)\b)/.exec(words)?.[1] || /\b(?:an?|the) ((?:[a-z]+ )?[a-z]+) (?:of|with a) mass\b/.exec(words)?.[1], noun = named || things[0]?.is || 'box', who = /\bwitch|sorceress|fairy\b/.test(words) ? 'woman' : 'man', robe = /witch/.test(words) ? 0x3b2a4a : /fairy/.test(words) ? 0xd98cb3 : 0x3a4a9a;
  return like('conjured', tMax, [mover('A', '', tMax, (t) => ({ x: 0.7, y: y(t) }), () => ({ x: 0, y: H / tMax }), { size: { lift: 0.4, r: 0.6, top: 0.9 } })], {
    backdrop: 'field', mood: 'evening', ruler: false, box: { xLo: -2.6, xHi: 2.7, yLo: 0, yHi: H + 1.7 }, cam: { fit: true, frame: 1.04, yaw: 14, pitch: 6, fov: 38, lookY: 0.46, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); c.add(K.country(0, 24, { back: 13, trees: 30, seed: 33 }));
      const f = figureOf(c, O, noun, { kg: m }), s = clamp(1.05 / Math.max(f.h, f.L), 0.3, 2.4); f.o.scale.multiplyScalar(s); const q = new THREE.Group(); q.add(f.o); c.add(q);
      const p = figureOf(c, O, who), cloth = K.matt(robe, { roughness: 0.95, side: THREE.DoubleSide }); p.o.position.set(-1.15, 0, 0); c.add(p.o);
      if (!/telekine|\bjedi\b|superhero/.test(words)) { const gown = K.mesh(new THREE.CylinderGeometry(0.17, 0.4, 1.4, 28, 1, true), cloth), brim = K.mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.02, 32), cloth), hat = K.mesh(new THREE.ConeGeometry(0.155, 0.5, 28), cloth), band = K.mesh(new THREE.CylinderGeometry(0.153, 0.16, 0.05, 28), K.matt(0xe8b93a)); gown.position.set(-1.15, 0.72, 0); brim.position.set(-1.13, 1.7, 0); hat.position.set(-1.13, 1.95, 0); band.position.set(-1.13, 1.73, 0); c.add(gown, brim, hat, band); }
      // the spell: motes going round what it holds up, and up with it
      const glow = new THREE.MeshBasicMaterial({ color: 0xffe08a }), motes = Array.from({ length: 26 }, (_, i) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.018 + 0.014 * ((i * 7) % 5) / 5, 10, 8), glow); o.castShadow = false; c.add(o); return o; });
      c.live((t, d, now) => { const Y = y(t); q.position.set(0.7, Y, 0); q.rotation.z = 0.03 * Math.sin(now * 1.3); motes.forEach((o, i) => { const a = now * (0.7 + (i % 3) * 0.2) + i * 2.4, r = 0.62 + 0.16 * Math.sin(i * 1.7); o.position.set(0.7 + r * Math.cos(a), Y + 0.1 + 0.9 * ((i * 0.37 + now * 0.12) % 1), r * Math.sin(a)); }); const up = clamp((Y + 0.4 - 1.3) / 2.2, -0.5, 1); p.live({ act: 'stand', now, pose: { sN: 1.5 + up, sF: 1.3 + up, eN: 0.12, eF: 0.15, aN: 0.12, aF: 0.12, hN: 0.12, hF: -0.12, kN: 0.05, kF: 0.05, lean: 0.03, head: -0.25 * up } }); });
    },
    forces: (t) => (m > 0 ? [arrowAt(1.45, y(t) + 0.75, 0, -1, 0.95, only(m * g, 'N'), { z: 0.3 })] : []),
    marks: () => [{ x: 0.7, y: 0.03, z: 0.9, label: 'start', small: true }, { x: 2.25, y: H + 0.04, z: 0, label: only(h, 'm') }],
  });
}

/* ── something that goes through a wall, as a ghost does: the wall stands, and it comes out of the other side ── */
export function throughWall({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const m = v('m'), u = v('v'); if (!(u > 0)) return null; const tMax = 6, span = 5.2, x = (t) => -span / 2 + (span * clamp(t, 0, tMax)) / tMax, noun = things[0]?.is || 'ghost', p = v('p'), E = v('Ek') ?? v('E');
  return like('through-wall', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: 0.05 }), () => ({ x: u, y: 0 }), { size: { lift: 0.8, r: 0.5, top: 1.7 }, line: true })], {
    backdrop: 'field', mood: 'evening', ruler: false, box: { xLo: -3.3, xHi: 3.9, yLo: 0, yHi: 2.9 }, cam: { fit: true, frame: 1.04, yaw: 13, pitch: 8, fov: 38, lookY: 0.46, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); c.add(K.country(0, 24, { back: 13, trees: 28, seed: 77 }));
      const cols = [0xb4583f, 0xa64f38, 0xbd6549, 0x9c4933].map((q) => K.matt(q, { roughness: 1 })), rows = 14, bh = 0.15; const mortar = K.rounded(0.27, rows * bh, 2.42, 0.01, K.matt(0xcfc5b4, { roughness: 1 })); mortar.position.set(0, (rows * bh) / 2, -1.0); c.add(mortar);
      for (let i = 0; i < rows; i++) for (let j = 0; j < 9; j++) { const w = 0.385, z = -2.0 + j * 0.4 + (i % 2) * 0.2, q = K.rounded(0.3, bh - 0.016, w, 0.012, cols[(i * 5 + j * 3) % 4]); if (z > 0.05) continue; q.position.set(0, (i + 0.5) * bh, z); c.add(q); } const cap = K.rounded(0.42, 0.08, 2.6, 0.02, K.matt(0xd8d0c2)); cap.position.set(0, rows * bh + 0.04, -1.0); c.add(cap);
      const f = figureOf(c, O, noun), s = clamp(1.6 / Math.max(f.h, 0.2), 0.4, 3); f.o.scale.multiplyScalar(s); f.o.traverse((q) => { if (q.isMesh) { q.material = q.material.clone(); q.material.transparent = true; q.material.opacity = 0.86; } }); c.add(f.o);
      c.live((t, d, now) => { f.o.position.set(x(t), 0.1 + 0.05 * Math.sin(now * 2), 0); f.roll?.(x(t)); });
    },
    forces: (t) => [arrowAt(x(t) + 0.35, 1.15, 1, 0, 1.0, only(u, 'm s^-1'), { z: 0.4, hue: 'vel' })],
    marks: (t) => [...(m > 0 ? [{ x: x(t), y: 1.95, z: 0, label: only(m, 'kg'), small: true, bare: true }] : []), ...(fin(p) ? [{ x: x(t), y: 2.3, z: 0, label: said('p', p, 'kg m s^-1'), bare: true }] : fin(E) ? [{ x: x(t), y: 2.3, z: 0, label: said('E', E, 'J'), bare: true }] : [])],
  });
}

/* ── one pushes the other along a road, bumper to bumper ── */
export function pushAlong({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [a, D, C, R1, R2] = ['a', 'D', 'S', 'R1', 'R2'].map((q) => v(q)); if (!fin(a) || !(C > 0)) return null; const LONG = { lorry: 7, truck: 7, bus: 9, coach: 9, tractor: 3.6, trailer: 3.2, caravan: 4.6, wagon: 6, carriage: 9, locomotive: 8, engine: 8, trolley: 1.2, cart: 2, van: 5, digger: 5, bulldozer: 5 }, back = things[0]?.is || 'van', front = things[1]?.is || 'car';
  const LA = LONG[back] || 4.3, LB = LONG[front] || 4.3, tMax = clamp(Math.sqrt(50 / Math.max(a, 0.05)), 4, 8), s = (t) => 0.5 * a * Math.min(clamp(t, 0, tMax), tMax) ** 2, S1 = s(tMax), xA = -(LB + 0.12) / 2, xB = (LA + 0.12) / 2, join = xA + LA / 2 + 0.06, big = Math.max(D || 0, C, R1 || 0, R2 || 0), len = (f) => 3 * (0.3 + 0.7 * f / big);
  return like('push-along', tMax, [mover('A', '', tMax, (t) => ({ x: s(t), y: 0 }), (t) => ({ x: a * t, y: 0 }), { size: { lift: 0.7, r: (LA + LB) / 2, top: 1.6 }, line: true })], {
    backdrop: 'hill', mood: 'day', box: { xLo: -(LA + LB) / 2 - 4, xHi: S1 + (LA + LB) / 2 + 5, yLo: 0, yHi: 4 }, cam: { fit: true, yaw: 22, pitch: 9, fov: 42, near: 9 + LA + LB, far: Math.max(28, S1 * 0.7 + 18), lookY: 0.2, lim: 80 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), x0 = -260, x1 = S1 + 500, ground = K.mesh(new THREE.PlaneGeometry(x1 - x0, 900), c.grass((x1 - x0) / 9, 100), false); ground.rotation.x = -Math.PI / 2; ground.position.set((x0 + x1) / 2, -0.02, -300); c.add(ground, K.road(x0, x1, 10), K.country((x0 + x1) / 2, 420, { back: 12, trees: 60, seed: 8 }));
      const A = figureOf(c, O, back), B = figureOf(c, O, front, { second: true }), g = new THREE.Group(); for (const [f, L, x] of [[A, LA, xA], [B, LB, xB]]) { f.o.scale.multiplyScalar(L / Math.max(f.L, 0.1)); f.o.position.x = x; g.add(f.o); } g.position.z = 1.7; c.add(g); c.live((t) => { const q = s(t); g.position.x = q; for (const f of [A, B]) f.spin ? f.spin(q) : f.roll?.(q); });
    },
    forces: (t) => { const x = s(t); return [arrowAt(x + join, 0.75, 1, 0, 1.6, said('S', C, 'N'), { z: 2.8 }), ...(D > 0 ? [arrowAt(x + xA - LA * 0.3, 0.35, 1, 0, Math.min(len(D), LA * 0.6), said('D', D, 'N'), { z: 3 })] : []), ...(R1 > 0 ? [arrowAt(x + xA - LA / 2, 1.2, -1, 0, len(R1), only(R1, 'N'), { z: 1.7 })] : []), ...(R2 > 0 ? [arrowAt(x + xB + 0.4, 2.1, -1, 0, len(R2) * 0.8, only(R2, 'N'), { z: 1.7 })] : []), arrowAt(x - 0.9, 3.5, 1, 0, 1.8, said('a', a, 'm s^-2'), { z: 1.7, hue: 'acc' })]; },
    marks: () => [],
  });
}

/* ── one pulls another up a hill: the road climbs at the angle given, the forces along it ── */
export function towUp({ things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [a, D, T, R1, R2, th] = ['a', 'D', 'T', 'R1', 'R2', 'theta'].map((q) => v(q)); if (!(th > 0) || th > 40 || !(T > 0) || !fin(a)) return null; const LONG = { lorry: 7, truck: 7, tractor: 3.6, trailer: 3.2, caravan: 4.6, carriage: 9, locomotive: 8, engine: 8, van: 5 }, front = things[0]?.is || 'car', back = things[1]?.is || 'trailer', LA = LONG[front] || 4.3, LB = LONG[back] || 4.3, bar = 1.4;
  const c0 = Math.cos(th * RAD), s0 = Math.sin(th * RAD), len = 64, tMax = 6, far = 9, run = (t) => { const q = clamp(t, 0, tMax) / tMax; return 26 + far * (a > 1e-9 ? q * q : q); }, at = (p, up = 0) => ({ x: -len * c0 / 2 + p * c0 - up * s0, y: p * s0 + up * c0 }), mid = (LB + bar) / 2 - (LA + bar) / 2, xA = (LB + bar) / 2 + 0, xB = -(LA + bar) / 2, big = Math.max(D || 0, T, R1 || 0, R2 || 0), L = (f) => 1 + (2.2 * f) / big, from = at(26), to = at(26 + far), half = (LA + LB + bar) / 2;
  return like('tow-up', tMax, [mover('A', '', tMax, (t) => at(run(t) + mid * 0), () => ({ x: (far / tMax) * c0, y: (far / tMax) * s0 }), { size: { lift: 0.7, r: half, top: 1.6 } })], {
    backdrop: 'hill', mood: 'day', ruler: false, box: { xLo: from.x - half - 2.5, xHi: to.x + half + 2.5, yLo: from.y - half * s0 - 1, yHi: to.y + half * s0 + 4 }, cam: { fit: true, frame: 1.0, lean: 0.6, yaw: 18, pitch: 7, fov: 40, lookY: 0.4, lim: 80 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); const turf = K.mesh(new THREE.PlaneGeometry(700, 500), c.grass(80, 60), false); turf.rotation.x = -Math.PI / 2; turf.position.set(0, -0.03, 0); c.add(turf, K.country(0, 90, { back: 24, trees: 50, seed: 21 }));
      const hill = K.wedge(len, th, 26, 1, K.matt(0x9ccf63, { roughness: 1 })), foot = at(0); hill.position.set(foot.x, foot.y, -5); c.add(hill); const strip = (w, h, m, z, up, l = len, p = len / 2) => { const o = K.rounded(l, h, w, 0.01, m), q = at(p, up); o.position.set(q.x, q.y, z); o.rotation.z = th * RAD; c.add(o); return o; };
      strip(6.6, 0.05, K.matt(0x565c66, { roughness: 0.95 }), 0.6, 0.02); const white = K.matt(0xf3f1ea); for (const z of [-2.5, 3.7]) strip(0.1, 0.02, white, z, 0.055); for (let p = 2; p < len; p += 5) strip(0.1, 0.02, white, 0.6, 0.055, 2.2, p);
      const A = figureOf(c, O, front), B = figureOf(c, O, back, { second: true }), g = new THREE.Group(); for (const [f, l, x] of [[A, LA, xA], [B, LB, xB]]) { f.o.scale.multiplyScalar(l / Math.max(f.L, 0.1)); f.o.position.x = x; g.add(f.o); } const rod = K.mesh(new THREE.CylinderGeometry(0.05, 0.05, bar + 0.5, 12), K.M.steel); rod.rotation.z = Math.PI / 2; rod.position.set((xA - LA / 2 + xB + LB / 2) / 2, 0.6, 0); g.add(rod); g.rotation.z = th * RAD; c.add(g);
      c.live((t) => { const q = at(run(t), 0.05); g.position.set(q.x, q.y, 2.1); for (const f of [A, B]) f.spin ? f.spin(run(t)) : f.roll?.(run(t)); });
    },
    forces: (t) => { const p = run(t), put = (x, up) => at(p + x, up), F = (x, up, dir, l, label, o = {}) => { const q = put(x, up); return arrowAt(q.x, q.y, dir * c0, dir * s0, l, label, { z: 2.3, ...o }); }; return [F(xB + LB / 2, 0.65, 1, Math.min(L(T), 2.2), said('T', T, 'N'), { z: 3.2 }), ...(D > 0 ? [F(xA + LA / 2, 0.8, 1, L(D), said('D', D, 'N'))] : []), ...(R1 > 0 ? [F(xA + 0.6, 2.1, -1, L(R1) * 0.8, only(R1, 'N'))] : []), ...(R2 > 0 ? [F(xB - LB / 2, 0.9, -1, L(R2) * 0.8, only(R2, 'N'))] : []), ...(a > 1e-9 ? [F(-0.8, 3.7, 1, 1.8, said('a', a, 'm s^-2'), { hue: 'acc' })] : [])]; },
    marks: () => { const q = at(26 - half - 0.5, 0); return [{ x: q.x, y: q.y, z: 5, label: only(th, '°'), bare: true }]; },
  });
}

/* ── hanging still from a bar by both arms, seen from in front: a tension up each arm, the weight down ── */
export function bothArms({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const T = v('T'), W = v('W'), th = v('theta'), m = v('m'); if (!(T > 0) || !(W > 0) || !(th > 0) || th > 75) return null; const c0 = Math.cos(th * RAD), s0 = Math.sin(th * RAD), arm = 0.6, sh = { x: 0.19, y: 1.44 }, up = 0.55, bar = up + sh.y + arm * c0, hand = sh.x + arm * s0, big = Math.max(T, W), len = (f) => 0.25 + (0.65 * f) / big;
  return like('both-arms', 4, [mover('A', '', 4, () => ({ x: 0, y: up }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 1, r: 0.4, top: 1.8 } })], {
    backdrop: 'room', mood: 'evening', room: { x0: -4, x1: 4, back: -2.4, front: 4, h: 3.8 }, ruler: false, box: { xLo: -1.7, xHi: 1.7, yLo: 0, yHi: bar + 0.95 }, cam: { fit: true, frame: 1.05, yaw: 10, pitch: 4, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), wide = Math.max(1.15, hand + 0.35), rod = K.mesh(new THREE.CylinderGeometry(0.018, 0.018, 2 * wide, 16).rotateZ(Math.PI / 2), K.M.steel); rod.position.set(0, bar, 0); c.add(rod);
      for (const x of [-wide, wide]) { const p = K.mesh(new THREE.CylinderGeometry(0.03, 0.035, bar + 0.04, 16), K.paint(0x3a5f9a)), f = K.rounded(0.12, 0.05, 1.0, 0.02, K.M.black); p.position.set(x, (bar + 0.04) / 2, 0); f.position.set(x, 0.025, 0); c.add(p, f); } const mat = K.rounded(2.6, 0.09, 1.7, 0.03, K.matt(0x2f7f8f)); mat.position.set(0, 0.045, 0.1); c.add(mat);
      const f = figureOf(c, O, PEOPLE.test(things[0]?.is || '') ? things[0].is : 'person'); f.o.rotation.y = -Math.PI / 2; f.o.position.set(0, up, 0); c.add(f.o); c.live((t, d, now) => { f.live?.({ act: 'stand', now, pose: { sN: Math.PI, sF: Math.PI, aN: -th * RAD, aF: -th * RAD, eN: 0.02, eF: 0.02, hN: 0.04, hF: 0.0, kN: 0.12, kF: 0.12, fN: 0.6, fF: 0.6, lean: 0, head: 0 } }); });
    },
    forces: () => [...[-1, 1].map((q) => arrowAt(q * hand, bar + 0.03, q * s0, c0, len(T), q > 0 ? said('T', T, 'N') : only(T, 'N'), { z: 0.05 })), arrowAt(0, up + 0.75, 0, -1, len(W), only(W, 'N'), { z: 0.35 })],
    marks: () => [{ x: 0.42, y: up + 1.2, z: 0.1, label: m > 0 ? only(m, 'kg') : only(th, '°'), small: true }, ...(m > 0 ? [{ x: sh.x + 0.09, y: up + sh.y + arm * 0.75, z: 0.1, label: only(th, '°'), small: true, bare: true }] : [])],
  });
}

/* ── a balloon coming down, a sack or two over the side, and it goes up again ── */
export function ballastOut({ v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [M, U, a1, a2, b] = ['M', 'U', 'a1', 'a2', 'b'].map((q) => v(q)); if (![M, U, a2, b].every((q) => fin(q) && q > 0) || !(a1 >= 0)) return null; const Y0 = 13, tc = a1 > 0 ? clamp(Math.sqrt(8 / a1), 2, 4) : 3, k = a1 > 0 ? Math.min(1, 4 / (0.5 * a1 * tc * tc)) : 1, vs = a1 > 0 ? 0 : 0.9, y1 = Y0 - vs * tc - 0.5 * a1 * tc * tc * k, vc = a1 * tc + vs, tr = clamp((2 * vc) / a2, 2.5, 6), tMax = tc + tr, y = (t) => (t < tc ? Y0 - vs * t - 0.5 * a1 * t * t * k : y1 + (-vc * (t - tc) + 0.5 * a2 * (t - tc) ** 2) * k), low = Math.min(...Array.from({ length: 60 }, (_, i) => y((tMax * i) / 59))), high = Math.max(Y0, y(tMax)), g = v('g') || 9.8, big = 5.2;
  return like('ballast', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), (t) => ({ x: 0, y: t < tc ? -vs - a1 * t * k : (-vc + a2 * (t - tc)) * k }), { noPath: true, size: { lift: 2, r: 3, top: 11 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -7.5, xHi: 7.5, yLo: 0, yHi: high + 13 }, cam: { fit: true, frame: 1.0, yaw: 14, pitch: 3, fov: 40, lookY: 0.5, lim: 80 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); c.add(K.country(0, 70, { back: 20, trees: 60, seed: 12 })); const f = figureOf(c, O, 'hot air balloon'), q = 11 / Math.max(f.h, 1); f.o.scale.multiplyScalar(q); c.add(f.o);
      const cloth = K.matt(0xc9a86a, { roughness: 1 }), sacks = [0, 1, 2].map((i) => { const o = K.mesh(new THREE.SphereGeometry(0.42, 20, 14), cloth), n = K.mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.2, 12), cloth), G = new THREE.Group(); o.scale.set(0.85, 1.05, 0.85); n.position.y = 0.48; G.add(o, n); c.add(G); return { G, x: [-0.95, 1.0, 0.1][i], z: [0.5, 0.4, 1.1][i], w: i * 0.35 }; });
      c.live((t) => { f.o.position.set(0, y(t), 0); for (const s of sacks) { const tt = t - tc - s.w, ys = y(tc + s.w); s.G.position.set(s.x, tt < 0 ? y(t) + 0.55 : Math.max(0.4, ys + 0.55 - 2 * tt - 0.5 * g * tt * tt), s.z); } });
    },
    forces: (t) => { const up = t >= tc, Y = y(t); return [arrowAt(0, Y + 11.1, 0, 1, 2.6, said('U', U, 'N'), { z: 0 }), arrowAt(4.9, Y + (up ? 5 : 7.4), 0, up ? 1 : -1, 2.4, !up && !(a1 > 0) ? 'constant speed' : said('a', up ? a2 : a1, 'm s^-2'), { z: 0, hue: !up && !(a1 > 0) ? 'vel' : 'acc' })]; },
    marks: (t) => [{ x: -4.6, y: y(t) + 5.6, z: 0, label: only(M, 'kg'), small: true, bare: true }, ...(t >= tc ? [{ x: 1.8, y: Math.max(0.8, y(tc) - 5 * (t - tc) ** 2), z: 1, label: said('b', b, 'kg'), bare: true }] : [])],
  });
}

/* ── down a zip wire: a tower at the top, a post at the bottom, the wire between and the rider hung from its pulley ── */
export function zipWire({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [L, h, u, sp, R, m] = ['L', 'h', 'u', 'v', 'R', 'm'].map((q) => v(q)); if (![L, h, sp].every((q) => fin(q) && q > 0) || !(R >= 0) || !(h < L)) return null;
  const run = Math.sqrt(L * L - h * h), X = 10, k = X / run, H = Math.max(h * k, 1.4), low = 2.75, top = low + H, a = Math.atan2(-H, X), tMax = 7, u0 = u || 0, f = (t) => { const s = clamp(t, 0, tMax) / tMax, w = (2 * u0) / (u0 + sp); return w * s + (1 - w) * s * s; }, at = (t) => { const s = 0.04 + 0.92 * f(t), sag = 0.35 * Math.sin(Math.PI * s); return { x: -X / 2 + X * s, y: top - H * s - sag }; }, now = (t) => Math.sqrt(u0 * u0 + (sp * sp - u0 * u0) * f(t)), who = things[0]?.is || 'rider';
  return like('zip-wire', tMax, [mover('A', '', tMax, (t) => { const p = at(t); return { x: p.x, y: p.y - 1.5 }; }, (t) => ({ x: now(t) * Math.cos(a), y: now(t) * Math.sin(a) }), { noPath: true, size: { lift: 0.6, r: 0.5, top: 1.4 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -X / 2 - 1.5, xHi: X / 2 + 1.2, yLo: 0, yHi: top + 1.6 }, cam: { fit: true, frame: 1.04, yaw: 16, pitch: 7, fov: 38, lookY: 0.45, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), wood = K.M.oak; c.add(K.country(0, 34, { back: 14, trees: 40, seed: 71 }));
      const tower = (x, y, w) => { for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.add(stick(c, [x + i * w, 0, j * w], [x + i * w * 0.8, y, j * w * 0.8], 0.09, wood)); for (let q = 1.2; q < y - 0.5; q += 1.5) for (const j of [-1, 1]) { c.add(stick(c, [x - w, q, j * w * 0.92], [x + w * 0.9, Math.min(q + 1.4, y), j * w * 0.86], 0.045, wood)); } const deck = K.rounded(w * 2.4, 0.12, w * 2.4, 0.02, wood); deck.position.set(x, y, 0); c.add(deck); };
      tower(-X / 2 - 0.9, Math.max(0.8, top - 2.1), 0.8); c.add(stick(c, [-X / 2 - 0.35, top - 2.1, 0], [-X / 2 - 0.35, top + 0.35, 0], 0.1, wood)); c.add(stick(c, [X / 2 + 0.35, 0, 0], [X / 2 + 0.35, low + 0.35, 0], 0.13, wood)); c.add(stick(c, [X / 2 + 0.35, low, 0], [X / 2 + 2.2, 0, 0], 0.02, K.M.steel));
      const pts = []; for (let i = 0; i <= 40; i++) { const s = i / 40; pts.push(new THREE.Vector3(-X / 2 - 0.35 + (X + 0.7) * s, top - H * s - 0.35 * Math.sin(Math.PI * s) + 0.02, 0)); } c.add(K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.035, 8), K.M.steel));
      const g = new THREE.Group(), wheel = K.mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 24).rotateX(Math.PI / 2), K.paint(0xc8322c)), cd = K.cord(0.016), fg = figureOf(c, O, who, { kg: m }), kf = fg.person ? 1 : 0.9 / Math.max(fg.h, 1e-4); if (!fg.person) fg.o.scale.multiplyScalar(kf); g.add(fg.o); c.add(g, wheel, cd.o);
      c.live((t, done, nw) => { const p = at(t), hang = fg.person ? 1.62 : 1.5; wheel.position.set(p.x, p.y + 0.06, 0); wheel.rotation.z = -p.x / 0.09; g.position.set(p.x + (fg.person ? 0.3 : 0), p.y - hang - (fg.person ? 0.32 : 0.55), 0); g.rotation.z = 0; cd.set({ x: p.x, y: p.y + 0.02, z: 0 }, { x: p.x, y: p.y - (fg.person ? 1.15 : 0.75), z: 0 }); if (fg.person) fg.live?.({ act: 'sit', now: nw, pose: { hN: 1.2, hF: 1.05, kN: 0.7, kF: 0.6, sN: 2.7, sF: 2.7, eN: 0.35, eF: 0.35, lean: -0.05 } }); });
    },
    forces: (t) => { const p = at(t), y = p.y - 1.15; return [arrowAt(p.x + 0.45, y, Math.cos(a), Math.sin(a), 0.5 + (1.5 * now(t)) / sp, T`${n3(now(t))} [m s^-1]`, { z: 0.4, hue: 'vel' }), ...(R > 0 ? [arrowAt(p.x - 0.45, y, -Math.cos(a), -Math.sin(a), 1.15, said('R', R, 'N'), { z: 0.4 })] : [])]; },
    marks: () => [{ x: 0.6, y: top - H / 2 + 0.75, z: 0, label: only(L, 'm'), small: true, bare: true }, { x: -X / 2 - 0.2, y: top - 1.5, z: 0, label: `drops ${only(h, 'm')}`, small: true, bare: true }],
  });
}

/* ── someone at the end of a board fixed at the other: a diving board over its pool, or a plank ── */
export function endOfBoard({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const d = v('d'), W = v('W'), M = v('M'); if (![d, W, M].every((q) => fin(q) && q > 0)) return null; const L = clamp(d, 2.2, 5), y = 1.5, who = things[0]?.is || 'person', pool = /\bdiv|spring|pool|swim/.test(words), x0 = -L / 2, tMax = 4, dip = (x, t) => -0.09 * ((x - x0) / L) ** 2 * (1 + 0.25 * Math.sin(t * 3.2));
  return like('board', tMax, [mover('A', '', tMax, (t) => ({ x: x0 + L - 0.12, y: y + dip(x0 + L - 0.12, t) }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0.9, r: 0.3, top: 1.8 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: x0 - 1.3, xHi: x0 + L + 1.3, yLo: 0, yHi: y + 2.5 }, cam: { fit: true, frame: 1.06, yaw: 18, pitch: 8, fov: 38, lookY: 0.46, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), stone = K.matt(0xdfe3e2, { roughness: 0.9 }), n = 24, bits = []; c.add(K.country(0, 30, { back: 11, trees: 34, seed: 29 }));
      const block = K.rounded(1.5, y - 0.06, 1.1, 0.04, stone); block.position.set(x0 - 0.55, (y - 0.06) / 2, 0); c.add(block); for (const z of [-0.2, 0.2]) { const q = K.mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 6), K.M.steel); q.position.set(x0 - 0.12, y + 0.05, z); c.add(q); } const strap = K.rounded(0.16, 0.035, 0.62, 0.01, K.M.steel); strap.position.set(x0 - 0.12, y + 0.02, 0); c.add(strap);
      if (pool) { const w = L + 3.4, tile = K.rounded(w + 0.7, 0.16, 5.7, 0.04, stone), wet = K.mesh(new THREE.BoxGeometry(w, 0.05, 5), K.matt(0x4fc3dc, { roughness: 0.12 })); tile.position.set(x0 + 0.35 + w / 2, 0.06, 0); wet.position.set(x0 + 0.35 + w / 2, 0.135, 0); c.add(tile, wet); for (const z of [-1.2, 0, 1.2]) { const l = K.rounded(w - 0.4, 0.012, 0.09, 0.004, K.matt(0x2f8fb0)); l.position.set(x0 + 0.35 + w / 2, 0.164, z); c.add(l); } }
      const mat = pool ? K.paint(0xf3f1ea) : K.M.oak; for (let i = 0; i < n; i++) { const q = K.rounded((L + 0.4) / n + 0.012, 0.055, 0.5, 0.008, mat); q.userData.x = x0 - 0.4 + ((i + 0.5) * (L + 0.4)) / n; c.add(q); bits.push(q); }
      const f = figureOf(c, O, who, { kg: v('m') }); c.add(f.o); c.live((t, done, now) => { for (const q of bits) { const x = q.userData.x, on = x > x0; q.position.set(x, y - 0.03 + (on ? dip(x, t) : 0), 0); q.rotation.z = on ? Math.atan2(dip(x + 0.02, t) - dip(x - 0.02, t), 0.04) : 0; } f.o.position.set(x0 + L - 0.12, y + dip(x0 + L - 0.12, t), 0); f.live?.({ act: 'stand', now }); });
    },
    forces: (t) => [arrowAt(x0 + L - 0.12, y - 0.1 + dip(x0 + L, t), 0, -1, 1.05, said('W', W, 'N'), { z: 0.35 })],
    marks: () => [{ x: x0, y: y + 0.05, z: 0.3, label: said('M', M, 'N m') }, { x: x0 + L * 0.45, y: y + 0.32, z: 0.3, label: only(d, 'm'), small: true, bare: true }],
  });
}

/* ── up through the ground: the earth cut away in front, the tunnel left behind, grass at the top ── */
export function burrowUp({ things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const d = v('d'), sp = v('v'), T0 = v('t'); if (![d, sp, T0].every((q) => fin(q) && q > 0)) return null; const D = 3.2, base = 0.9, top = base + D, tMax = clamp(T0, 4, 7), who = things[0]?.is || 'mole', at = (t) => ({ x: 0.16 * Math.sin((clamp(t, 0, tMax) / tMax) * 5), y: base + (D * clamp(t, 0, tMax)) / tMax });
  return like('burrow', tMax, [mover('A', '', tMax, at, () => ({ x: 0, y: D / tMax }), { noPath: true, size: { lift: 0, r: 0.3, top: 0.3 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -2.6, xHi: 2.6, yLo: 0.1, yHi: top + 1.1 }, cam: { fit: true, frame: 1.02, yaw: 8, pitch: 5, fov: 36, lookY: 0.5, lim: 26 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(83), R = (a, b) => a + rnd() * (b - a), W = 44, soil = K.matt(0x8a6242, { roughness: 1 }), deep = K.matt(0x6f4d33, { roughness: 1 }), dark = K.matt(0x3f2a1c, { roughness: 1 }), stone = K.matt(0xb6aa98, { roughness: 1 }), turf = K.matt(0x8cc152, { roughness: 1 });
      const block = K.mesh(new THREE.BoxGeometry(W, top + 6, 6), soil); block.position.set(0, (top - 6) / 2, -3.35); const low = K.mesh(new THREE.BoxGeometry(W, 7, 0.02), deep); low.position.set(0, base - 0.35 - 3.5, -0.34); const under = K.mesh(new THREE.BoxGeometry(W, 0.06, 30), deep); under.position.set(0, 0.03, 14.6); c.add(under); const grass = K.rounded(W, 0.16, 6.1, 0.04, turf); grass.position.set(0, top + 0.03, -3.32); c.add(block, low, grass);
      const land = K.country(0, 30, { back: 12, trees: 34, seed: 37 }); land.position.y = top + 0.02; c.add(land);
      for (let i = 0; i < 60; i++) { const x = R(-9, 9), y = R(-1.5, top - 0.35); if (Math.abs(x) < 0.75) continue; const q = K.mesh(new THREE.IcosahedronGeometry(R(0.05, 0.17), 0), i % 4 ? stone : deep); q.scale.set(1, R(0.6, 0.9), 0.5); q.rotation.z = R(0, 3); q.position.set(x, y, -0.33); c.add(q); }
      for (let i = 0; i < 90; i++) { const q = K.mesh(new THREE.ConeGeometry(0.025, R(0.14, 0.28), 5), turf); q.position.set(R(-8, 8), top + 0.16, R(-1.2, -0.3)); q.rotation.z = R(-0.3, 0.3); if (Math.abs(q.position.x) > 0.5) c.add(q); }
      const n = 44, holes = Array.from({ length: n }, (_, i) => { const p = at((i / (n - 1)) * tMax), q = K.mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 28).rotateX(Math.PI / 2), dark); q.position.set(p.x, p.y, -0.325 + i * 0.0002); q.userData.t = (i / (n - 1)) * tMax; c.add(q); return q; });
      const f = figureOf(c, O, who), s = 0.72 / Math.max(f.L, f.h, 1e-4), g = new THREE.Group(); f.o.scale.multiplyScalar(s); f.o.position.y = (-f.h * s) / 2; g.add(f.o); g.rotation.z = Math.PI / 2.6; c.add(g);
      const crumbs = Array.from({ length: 12 }, () => { const q = K.mesh(new THREE.IcosahedronGeometry(0.04, 0), deep); c.add(q); return q; });
      c.live((t) => { const p = at(t); g.position.set(p.x, p.y - 0.02, -0.12); g.rotation.z = Math.PI / 2.6 + 0.12 * Math.sin(t * 9); for (const q of holes) q.visible = q.userData.t <= t + 0.05; crumbs.forEach((q, i) => { const u = (t * 1.4 + i / 12) % 1; q.visible = t > 0.05 && t < tMax; q.position.set(p.x + 0.26 * Math.sin(i * 2.4) * (0.4 + u), p.y + 0.22 - 0.7 * u * u, 0.02); }); });
    },
    forces: (t) => { const p = at(t); return [arrowAt(p.x + 0.55, p.y - 0.1, 0, 1, 0.75, said('v', sp, 'm s^-1'), { z: 0.05, hue: 'vel' })]; },
    marks: () => [{ x: -1.1, y: base + D / 2, z: 0, label: only(d, 'm') + ' down', small: true, bare: true }, { x: 1.2, y: top + 0.3, z: 0, label: 'the surface', small: true, bare: true }],
  });
}

/* ── out in the rain: we go along with whoever is moving, so the road slides back and the rain comes down at the slant they meet it at ── */
export function inTheRain({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [V, U, W, A] = ['V', 'U', 'W', 'A'].map((q) => v(q)); if (![V, U].every((q) => fin(q) && q > 0)) return null; const w = fin(W) ? W : Math.hypot(V, U), tMax = 5, noun = things[0]?.is || 'man', snow = /snow/.test(words), hail = /hail/.test(words), big = Math.max(V, U, w), k = 1.5 / big, wide = /\b(?:car|van|bus|lorry|train|truck)\b/.test(noun), px = wide ? 4.3 : 3, py = 2.75;
  return like('in-the-rain', tMax, [mover('A', '', tMax, () => ({ x: 0, y: 0 }), () => ({ x: U, y: 0 }), { noPath: true, size: { lift: 0.9, r: 0.4, top: 1.8 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: wide ? -3 : -2.1, xHi: wide ? 5.4 : 4.2, yLo: -0.1, yHi: 3.4 }, cam: { fit: true, frame: 1.04, yaw: 0, pitch: 6, fov: 36, lookY: 0.5, lim: 40 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(29), R = (a, b) => a + rnd() * (b - a), road = K.rounded(120, 0.08, 4.4, 0.02, K.matt(0x4f565f, { roughness: 0.55 })), kerb = K.rounded(120, 0.12, 0.18, 0.02, K.M.concrete), walk = K.rounded(120, 0.1, 1.7, 0.02, K.matt(0xb9b4aa, { roughness: 0.8 })); road.position.set(0, 0, 0.2); kerb.position.set(0, 0.05, -2.08); walk.position.set(0, 0.04, -3); road.receiveShadow = true; c.add(road, kerb, walk, K.country(0, 34, { back: 14, trees: 30, seed: 57 }));
      const span = 48, slides = [], put = (o, x, z) => { o.position.set(x, 0, z); slides.push([o, x]); c.add(o); }, white = K.paint(0xf2f0e8), iron = K.paint(0x2c3a40), glow = new THREE.MeshBasicMaterial({ color: 0xffe9b0 });
      for (let i = 0; i < 16; i++) { const d = K.rounded(1.5, 0.012, 0.11, 0.004, white); d.position.y = 0.045; const g = new THREE.Group(); g.add(d); put(g, i * 3 - span / 2, 1.35); }
      for (let i = 0; i < 6; i++) { const g = new THREE.Group(), post = K.mesh(new THREE.CylinderGeometry(0.045, 0.07, 3.7, 14), iron), cage = K.mesh(new THREE.CylinderGeometry(0.17, 0.11, 0.36, 6), glow), hat = K.mesh(new THREE.ConeGeometry(0.24, 0.2, 6), iron); post.position.y = 1.85; cage.position.y = 3.86; hat.position.y = 4.12; g.add(post, cage, hat); put(g, i * 8 - span / 2 + 2, -2.5); }
      for (let i = 0; i < 24; i++) { const g = new THREE.Group(), h = K.rounded(1.94, R(0.95, 1.2), 0.7, 0.2, K.matt(i % 3 ? 0x5f8f45 : 0x558240, { roughness: 1 })); h.position.y = 0.5; g.add(h); put(g, i * 2 - span / 2, -4.4); }
      const f = figureOf(c, O, noun), who = new THREE.Group(); who.add(f.o); who.position.set(0, 0.04, 0.1); c.add(who);
      const walker = f.person && !wide, lean = Math.atan2(U, V); if (walker) { const g = new THREE.Group(), stem = K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.05, 10), K.M.steel), top = K.mesh(new THREE.SphereGeometry(0.62, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.36), K.matt(0xd9493a, { roughness: 0.6, side: THREE.DoubleSide })); stem.position.y = 0.5; top.position.y = 0.6; g.add(stem, top); g.position.set(0.2, 1.12, 0.22); g.rotation.z = -lean; c.add(g); }
      const n = snow ? 420 : 620, geo = snow || hail ? new THREE.SphereGeometry(snow ? 0.028 : 0.018, 8, 6) : new THREE.CylinderGeometry(0.0055, 0.0055, 0.3, 5), mat = new THREE.MeshBasicMaterial({ color: snow || hail ? 0xffffff : 0x7fa6c4, transparent: true, opacity: snow ? 0.95 : 0.75 }), im = new THREE.InstancedMesh(geo, mat, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.atan2(U, V)), P0 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), X = 16, H = 6.4, drops = Array.from({ length: n }, () => [R(-X / 2, X / 2), R(0, H), R(-3.6, 2.2)]), wrap = (q, m) => ((q % m) + m) % m; im.frustumCulled = false; c.add(im);
      c.live((t, d, now) => { const s = U * t; for (const [o, x] of slides) o.position.x = wrap(x - s + span / 2, span) - span / 2; f.roll?.(s); f.step?.(s); if (walker) f.live?.({ act: U > 3 ? 'run' : 'walk', now, s, dist: s }); drops.forEach(([x, y, z], i) => { const yy = wrap(y - V * t, H); M.compose(P0.set(wrap(x - U * t + X / 2, X) - X / 2, yy, z), Q, one); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; });
    },
    forces: () => [arrowAt(px, py, 0, -1, V * k, said('V', V, 'm s^-1'), { z: 0.6, hue: 'vel' }), arrowAt(px, py - V * k, -1, 0, U * k, '−U', { z: 0.6, hue: 'vel' }), arrowAt(wide ? 1.9 : 0.55, wide ? 0.75 : 0.95, 1, 0, Math.max(0.55, U * k), said('U', U, 'm s^-1'), { z: 0.6, hue: 'vel' }), ...(fin(W) ? [arrowAt(px, py, -U / w, -V / w, w * k, '', { z: 0.6, hue: 'vel' })] : [])],
    marks: () => [...(fin(W) ? [{ x: px - (U * k) / 2 - 0.62, y: py - (V * k) / 2 + 0.2, z: 0.6, label: said('W', w, 'm s^-1'), small: true, bare: true }] : []), ...(fin(A) ? [{ x: px - 0.12, y: py + 0.22, z: 0.6, label: said('A', A, '°'), small: true, bare: true }] : [])],
  });
}

/* ── stood still on a trampoline: the bed gives under the weight until it holds it up ── */
export function onTrampoline({ hop, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const W = v('W'), N = v('N'), m = v('m'); if (!/\btrampoline\b/.test(words) || !(W > 0)) return null; const noun = things[0]?.is || 'person', big = /\b(?:cow|horse|elephant|hippo\w*|rhino\w*|bull|bear|camel|giraffe|buffalo|walrus)\b/.test(noun), tMax = hop?.tMax || 4, rad = big ? 2.5 : 1.7, rim = big ? 1.35 : 0.95, sag = big ? 0.5 : 0.24, give = hop ? hop.dip : (t) => sag * (1 + 0.05 * Math.exp(-1.3 * t) * Math.cos(7 * t)), foot = hop ? (t) => rim + hop.y(t) : (t) => rim - give(t), L = 1.15;
  let mid = 0.9, tall = 1.8;
  return like('on-a-trampoline', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: foot(t) }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0.9, r: 0.4, top: 1.8 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -rad - 0.7, xHi: rad + 0.7, yLo: 0, yHi: rim + (big ? 2.4 : 1.95) + (hop ? hop.top : 0.5) }, cam: { fit: true, frame: 1.04, yaw: 14, pitch: 13, fov: 36, lookY: 0.5, lim: 40 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), steel = K.M.steel, pad = K.matt(0x2f6fc4, { roughness: 0.6 }), mat = K.matt(0x20242b, { roughness: 0.75, side: THREE.DoubleSide }), ring = K.mesh(new THREE.TorusGeometry(rad, 0.045, 14, 72).rotateX(Math.PI / 2), steel); ring.position.y = rim - 0.05;
      const pads = K.mesh(new THREE.TorusGeometry(rad - 0.02, 0.15, 12, 72).rotateX(Math.PI / 2), pad); pads.scale.y = 0.34; pads.position.y = rim; c.add(ring, pads, K.country(0, 34, { back: 11, trees: 30, seed: 71 }));
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, x = rad * Math.cos(a), z = rad * Math.sin(a), b = a + 0.42, x2 = rad * Math.cos(b), z2 = rad * Math.sin(b); c.add(stick(c, [x, rim - 0.05, z], [x, 0.03, z], 0.035, steel)); c.add(stick(c, [x2, rim - 0.05, z2], [x2, 0.03, z2], 0.035, steel)); c.add(stick(c, [x, 0.04, z], [x2, 0.04, z2], 0.035, steel)); }
      const f = figureOf(c, O, noun), g = new THREE.Group(); g.add(f.o); c.add(g); tall = f.h; mid = f.h * 0.52; const flat = Math.max(0.3, f.L * 0.42), prof = Array.from({ length: 30 }, (_, i) => { const q = (i / 29) * (rad - 0.12), u = Math.max(0, (q - flat) / (rad - 0.12 - flat)); return new THREE.Vector2(q, -1 + u ** 0.75); }), bed = K.mesh(new THREE.LatheGeometry(prof, 60), mat); bed.position.y = rim - 0.01; c.add(bed);
      const n = 40; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI; c.add(stick(c, [(rad - 0.3) * Math.cos(a), rim - 0.03, (rad - 0.3) * Math.sin(a)], [(rad - 0.02) * Math.cos(a), rim + 0.02, (rad - 0.02) * Math.sin(a)], 0.009, steel)); }
      c.live((t, d, now) => { bed.scale.y = give(t); g.position.y = foot(t); if (f.person) f.live?.({ act: 'stand', now }); });
    },
    forces: (t) => { const y = foot(t), x = big ? 0.55 : 0.34; return [arrowAt(-x, y + mid, 0, -1, L, said('W', W, 'N'), { z: 0.45 }), ...(N > 0 ? [arrowAt(x, y + 0.05, 0, 1, L, said('N', N, 'N'), { z: 0.45 })] : [])]; },
    marks: () => (m > 0 ? [{ x: 0, y: rim - sag + tall + 0.12, z: 0, label: only(m, 'kg'), small: true, bare: true }] : []),
  });
}

/* ── a lift's whole journey: speeding up, steady, slowing, past the floors ── */
export function liftTrip(x) {
  const [d, V, T0, t1, t2, t3] = ['d', 'V', 'T', 't1', 't2', 't3'].map((s) => x.v(s)); if (![d, V, T0, t1, t3].every((q) => fin(q) && q > 0) || !(t2 >= -1e-9)) return null; const out = x.liftShaft({ ...x, res: { ...x.res, setup: 'lift' }, words: `${x.words} lift passenger`, v: (s) => ({ a: 0, T: 1, m: 400, g: 9.8 })[s] }); if (!out) return null;
  const down = /down|descend/.test(x.words), tMax = clamp(T0, 6, 12), real = (t) => (clamp(t, 0, tMax) / tMax) * T0, sp = (q) => (q < t1 ? (V * q) / t1 : q < t1 + t2 ? V : Math.max(0, (V * (T0 - q)) / t3)), gone = (q) => (q < t1 ? (V * q * q) / (2 * t1) : q < t1 + t2 ? (V * t1) / 2 + V * (q - t1) : d - (V * (T0 - q) ** 2) / (2 * t3)), as = (t) => 4 * clamp(gone(real(t)) / d, 0, 1), b0 = out.bodies[0], S = out.scene, build = S.build, W = 1.2;
  return x.like('lift-trip', tMax, [x.mover('A', '', tMax, (t) => b0.pos(as(t)), (t) => ({ x: 0, y: (down ? -1 : 1) * sp(real(t)) }), { noPath: true, size: { lift: 1.2, r: 1.2, top: 2.5 } })], { ...S,
    build(c) { build(Object.create(c, { live: { value: (f) => c.live((t, done, now) => f(as(t), done, now)) } })); },
    forces: (t) => { const w = sp(real(t)), p = b0.pos(as(t)); return w > 0.02 * V ? [x.arrowAt(W + 0.9, p.y + 0.4, 0, down ? -1 : 1, 0.35 + (1.3 * w) / V, said('v', w, 'm s^-1'), { z: 1, hue: 'vel' })] : []; },
    marks: (t) => { const q = real(t), p = b0.pos(as(t)); return [{ x: -W - 1.5, y: p.y + 1.2, z: 1, label: q < t1 ? 'speeding up' : q < t1 + t2 ? 'steady' : q < T0 - 1e-6 ? 'slowing down' : 'stopped', small: true, bare: true }, { x: -W - 1.5, y: p.y + 0.6, z: 1, label: `${only(gone(q), 'm')} ${down ? 'down' : 'up'}`, bare: true }]; },
  });
}

/* ── carried along by friction alone: on a conveyor belt, or on a flat trolley somebody has pulled away ── */
export function carriedOn({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const F = v('F'), a = v('a'), m = v('m'); if (!(F > 0) || !(a > 0)) return null; const belt = /\bbelt\b/.test(words), tray = /\btray\b/.test(words), tMax = 4, far = 2.2, x = (t) => -far / 2 + far * (clamp(t, 0, tMax) / tMax) ** 2, top = belt ? 0.86 : tray ? 0.94 : 0.34, noun = things[0]?.is || 'crate';
  return like('carried-on', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: top }), (t) => ({ x: (2 * far * t) / tMax ** 2, y: 0 }), { size: { lift: 0.3, r: 0.35, top: 0.7 }, line: true, noPath: true })], {
    backdrop: 'room', mood: 'evening', room: { x0: -5, x1: 5, back: -2.6, front: 4, h: 3.4 }, ruler: false, box: { xLo: -2.7, xHi: 2.9, yLo: 0, yHi: top + 1.5 }, cam: { fit: true, frame: 1.06, lean: 0.75, yaw: 17, pitch: 10, fov: 38, lookY: 0.45, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, noun, { kg: m }), s = clamp((tray ? 0.24 : 0.62) / Math.max(f.h, f.L * 0.8, 0.02), 0.2, 6), load = new THREE.Group(); f.o.scale.multiplyScalar(s); load.add(f.o); c.add(load);
      if (belt) {
        const L = 5.2, rub = K.matt(0x2c3036, { roughness: 0.95 }), side = K.paint(0x3a6ea5); for (const [y, h] of [[top - 0.012, 0.024], [top - 0.28, 0.02]]) { const o = K.rounded(L, h, 0.78, 0.005, rub); o.position.set(0, y, 0); c.add(o); } for (const q of [-1, 1]) { const o = K.mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.78, 28).rotateX(Math.PI / 2), rub); o.position.set(q * L / 2, top - 0.145, 0); c.add(o); }
        for (const z of [-0.43, 0.43]) { const o = K.rounded(L + 0.1, 0.16, 0.05, 0.015, side); o.position.set(0, top - 0.15, z); c.add(o); for (const X of [-2.1, 0, 2.1]) { const p = K.rounded(0.08, top - 0.2, 0.06, 0.01, K.M.satin); p.position.set(X, (top - 0.2) / 2, z); c.add(p); } }
        const marks = Array.from({ length: 13 }, () => { const o = K.rounded(0.035, 0.004, 0.76, 0.001, K.matt(0x8b9099)); c.add(o); return o; }); c.live((t) => { marks.forEach((o, i) => { const q = ((i * 0.4 + x(t) + 60) % L + L) % L - L / 2; o.position.set(q, top + 0.003, 0); }); load.position.set(x(t), top, 0); });
      } else if (tray) {
        const t0 = K.rounded(0.62, 0.02, 0.42, 0.01, K.M.oak), rim = K.rounded(0.66, 0.05, 0.02, 0.008, K.M.darkWood), rim2 = rim.clone(), g = new THREE.Group(), p = figureOf(c, O, 'person'); t0.position.y = -0.01; rim.position.set(0, 0.01, 0.21); rim2.position.set(0, 0.01, -0.21); g.add(t0, rim, rim2); p.o.position.set(-0.62, -top, 0); g.add(p.o); c.add(g); c.live((t, d, now) => { g.position.set(x(t), top, 0); load.position.set(x(t), top, 0); p.live({ act: 'walk', now, s: x(t) + 2, pose: undefined }); });
      } else {
        const g = new THREE.Group(), deck = K.rounded(1.5, 0.07, 0.8, 0.02, K.M.oak), wheels = []; deck.position.y = top - 0.035; g.add(deck); for (const X of [-0.55, 0.55]) for (const z of [-0.33, 0.33]) { const w = K.mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 24).rotateX(Math.PI / 2), K.M.black), h = K.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.065, 12).rotateX(Math.PI / 2), K.M.satin), sp = K.rounded(0.02, 0.09, 0.067, 0.004, K.M.satin), W = new THREE.Group(); sp.position.y = 0.055; W.add(w, h, sp); W.position.set(X, 0.12, z); g.add(W); wheels.push(W); }
        for (const z of [-0.33, 0.33]) g.add(stick(c, [0.72, top, z], [0.98, 1.02, z], 0.018, K.paint(0x3a6ea5))); g.add(stick(c, [0.98, 1.02, -0.34], [0.98, 1.02, 0.34], 0.018, K.paint(0x3a6ea5))); c.add(g); c.live((t) => { g.position.x = x(t); for (const w of wheels) w.rotation.z = -x(t) / 0.12; load.position.set(x(t) - 0.12, top, 0); });
      }
    },
    forces: (t) => [arrowAt(x(t) + 0.1, top + 0.05, 1, 0, 0.75, said('F', F, 'N'), { z: 0.5 }), arrowAt(x(t) - 0.35, top + 1.0, 1, 0, 0.8, said('a', a, 'm s^-2'), { z: 0, hue: 'acc' })],
    marks: (t) => (m > 0 ? [{ x: x(t) - 0.42, y: top + 0.55, z: 0.3, label: only(m, 'kg'), small: true, bare: true }] : []),
  });
}

/* ── carried on a belt at a steady speed, its own length of the way seen: the marks on the belt go with it ── */
export function onTheBelt({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const u = v('v'); if (!(u > 0)) return null; const top = 0.86, tMax = clamp(v('t') > 0 ? v('t') : 6, 2, 8), far = 3.3, x = (t) => -far / 2 + (far * clamp(t, 0, tMax)) / tMax, dug = [...words.matchAll(/\b(suitcase|parcel|package|box|crate|bag|case|tin|bottle|luggage|item|sack|rucksack|brick|loaf|cake|coal|person|passenger|man|woman|shopping)\b/g)].map((m) => m[1])[0], noun = { luggage: 'suitcase', item: 'parcel', case: 'suitcase', passenger: 'person', shopping: 'bag', coal: 'crate' }[dug] || dug || (/belt|conveyor|walkway|travelator/.test(things[0]?.is || '') ? 'parcel' : things[0]?.is || 'parcel');
  return like('on-the-belt', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: top }), () => ({ x: far / tMax, y: 0 }), { size: { lift: 0.3, r: 0.35, top: 0.7 }, line: true, noPath: true })], {
    backdrop: 'room', mood: 'evening', room: { x0: -5, x1: 5, back: -2.6, front: 4, h: 3.4 }, ruler: false, box: { xLo: -2.7, xHi: 2.9, yLo: 0, yHi: top + 1.5 }, cam: { fit: true, frame: 1.05, lean: 0.75, yaw: 15, pitch: 10, fov: 38, lookY: 0.45, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, noun), s = f.person ? 1 : clamp(0.62 / Math.max(f.h, f.L * 0.8, 0.02), 0.2, 6), load = new THREE.Group(); f.o.scale.multiplyScalar(s); load.add(f.o); c.add(load);
      const L = 5.4, rub = K.matt(0x2c3036, { roughness: 0.95 }), side = K.paint(0x3a6ea5); for (const [y, h] of [[top - 0.012, 0.024], [top - 0.28, 0.02]]) { const o = K.rounded(L, h, 0.78, 0.005, rub); o.position.set(0, y, 0); c.add(o); } for (const q of [-1, 1]) { const o = K.mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.78, 28).rotateX(Math.PI / 2), rub); o.position.set(q * L / 2, top - 0.145, 0); c.add(o); }
      for (const z of [-0.43, 0.43]) { const o = K.rounded(L + 0.1, 0.16, 0.05, 0.015, side); o.position.set(0, top - 0.15, z); c.add(o); for (const X of [-2.2, 0, 2.2]) { const p = K.rounded(0.08, top - 0.2, 0.06, 0.01, K.M.satin); p.position.set(X, (top - 0.2) / 2, z); c.add(p); } }
      const marks = Array.from({ length: 15 }, () => { const o = K.rounded(0.035, 0.004, 0.76, 0.001, K.matt(0x8b9099)); c.add(o); return o; }), step = L / 15; c.live((t, d, now) => { marks.forEach((o, i) => { o.position.set((((i * step + x(t) + 60) % L) + L) % L - L / 2, top + 0.003, 0); }); load.position.set(x(t), top, 0); f.live?.({ now, act: 'stand' }); });
    },
    forces: (t) => [{ ...arrowAt(x(t) + 0.4, top + 0.32, 1, 0, 0.85, said('v', u, 'm s^-1'), { z: 0.45 }), hue: 'vel' }],
  });
}

/* ── off a roof on to an airbag: down past the building, faster and faster, and stopped in the depth of the bag as it gives ── */
export function ontoAirbag({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const h = v('h'), d = v('d'), u = v('v'), a = v('a'), g = v('g') || 9.8; if (![h, d, u, a].every((q) => q > 0) || h > 80 || d > h * 0.4) return null;
  const t1 = u / g, t2 = (2 * d) / u, hold = 1.6, tMax = t1 + t2 + hold, rise = d, y = (t) => (t < t1 ? rise + h - 0.5 * g * t * t : t < t1 + t2 ? rise - (u * (t - t1) - 0.5 * a * (t - t1) ** 2) : rise - d), Y = (t) => Math.max(y(t), 0.12), vy = (t) => (t < t1 ? -g * t : t < t1 + t2 ? -(u - a * (t - t1)) : 0), big = clamp((h * 0.13) / 1.75, 1, 2.4), noun = things[0]?.is || 'stuntman', wide = Math.max(3.2, h * 0.16), len = h * 0.12;
  return like('onto-airbag', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: Y(t) }), (t) => ({ x: 0, y: vy(t) }), { size: { lift: 0.9 * big, r: 0.4 * big, top: 1.8 * big } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -h * 0.42 - 2, xHi: h * 0.3 + 2, yLo: 0, yHi: h + d + 2.1 * big }, cam: { fit: true, frame: 1.04, yaw: 18, pitch: 4, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); c.add(K.country(0, Math.max(40, h * 2.2), { back: 14, trees: 34, seed: 71 }));
      // the building it is: its face with rows of windows, its parapet at the height the question gives
      const W = Math.max(6, h * 0.42), D = Math.max(5, h * 0.3), H = h + d, x0 = -Math.max(0.75 * big, wide / 2 + 0.15) - W / 2, wall = K.rounded(W, H, D, 0.03, K.matt(0xc9a187, { roughness: 0.95 })), lip = K.rounded(W + 0.3, 0.3, D + 0.3, 0.04, K.matt(0xe8dfd0)); wall.position.set(x0, H / 2, -D * 0.5 - 0.2); lip.position.set(x0, H - 0.15, -D * 0.5 - 0.2); c.add(wall, lip);
      const rows = Math.max(2, Math.round(H / 3.2)), cols = Math.max(2, Math.round(W / 2.4)), glass = K.matt(0x4d6a82, { roughness: 0.35 }), sill = K.matt(0xf1ece2); for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const wx = x0 - W / 2 + ((q + 0.5) * W) / cols, wy = ((r + 0.55) * H) / rows, w = Math.min(1.2, (W / cols) * 0.55), k = Math.min(1.6, (H / rows) * 0.5), f = K.rounded(w + 0.16, k + 0.16, 0.05, 0.02, sill), p = K.rounded(w, k, 0.06, 0.01, glass); f.position.set(wx, wy, -0.19); p.position.set(wx, wy, -0.17); c.add(f, p); }
      // (the bag: as deep as the stop, and it gives under whoever lands in it)
      const bag = new THREE.Group(), blue = K.matt(0x2f63b8, { roughness: 0.8 }), yel = K.matt(0xf0b429, { roughness: 0.8 }), n = 5, parts = []; for (let i = 0; i < n; i++) { const p = K.rounded(wide / n + 0.04, 1, wide * 0.8, Math.min(0.16, d * 0.3), i % 2 ? yel : blue); p.position.set(-wide / 2 + ((i + 0.5) * wide) / n, 0, 0); bag.add(p); parts.push(p); } c.add(bag);
      const f = figureOf(c, O, noun); f.o.scale.multiplyScalar(f.person ? big : clamp((h * 0.08) / Math.max(f.h, f.L, 0.05), 1, 12)); c.add(f.o);
      c.live((t, dt, now) => { f.o.position.set(0, Y(t), 0); const sink = t < t1 ? 0 : (rise - Y(t)) / d; parts.forEach((p, i) => { const mid = 1 - Math.abs(i - (n - 1) / 2) / ((n + 1) / 2), k = Math.max(0.08, 1 - sink * (0.35 + 0.65 * mid)); p.scale.y = d * k; p.position.y = (d * k) / 2; }); if (f.person) f.live({ act: t < t1 ? 'jump' : 'stand', now }); });
    },
    forces: (t) => (t < t1 ? (t < 0.15 ? [] : [{ ...arrowAt(0.9 * big, Y(t) + 0.9 * big, 0, -1, len * (0.35 + 0.9 * (t / t1)), t > t1 * 0.75 ? said('v', u, 'm s^-1') : '', { z: 0.4 }), hue: 'vel' }]) : [{ ...arrowAt(0.9 * big + 0.3, d * 0.4, 0, 1, len * 1.3, said('a', a, 'm s^-2'), { z: 0.6 }), hue: 'acc' }]),
    marks: (t) => [{ x: wide / 2 + 0.6, y: h * 0.5 + d, z: 0.2, label: `falls ${only(h, 'm')}`, small: true, bare: true }, ...(t >= t1 ? [{ x: wide / 2 + 0.4, y: d * 0.35, z: 0.6, label: `stops in ${only(d, 'm')}`, small: true, bare: true }] : [])],
  });
}

/* ── a hammer and a nail: let fall on it, or swung at it; the wood cut away so that how far it goes in can be seen ── */
export function hammerNail({ res, words, v, like, mover, arrowAt }) {
  if (!/\b(?:hammer|mallet)\b/.test(words) || !/\bnail\b/.test(words)) return null; const fall = res.setup === 'sinks_in', d = v('d'), F = v('R'), sp = fall ? v('v') : v('u'), m = v('m'); if (![d, F, sp].every((q) => q > 0) || (!fall && v('v') > 0)) return null;
  // (sizes are the picture's: how far it goes in is drawn big enough to see, and the numbers are its own)
  const k = 0.55, dd = 0.42, len = 0.95, out0 = 0.62, T1 = fall ? 1.6 : 1.2, T2 = 1.6, tMax = T1 + T2 + 1, top = 0.84, O0 = fall ? { x: 0, y: top + 1.3 * k } : { x: -0.1, y: top + 0.75 * k }, drop = 1.45, big = Math.max(F, 1), W = m * (v('g') || 9.8);
  const far = (t) => (t < T1 ? 0 : t < T1 + T2 ? 1 - (1 - (t - T1) / T2) ** 2 : 1), sunk = (t) => dd * far(t), up = (t) => (t < T1 ? 1 - (t / T1) ** 2 : 0), turn = (t) => (fall ? 0 : 1.15 * up(t));
  const at = (x, y) => (fall ? { x: O0.x + k * x, y: O0.y + k * y } : { x: O0.x - k * y, y: O0.y + k * x }), face = (t) => out0 - sunk(t) + (fall ? drop * up(t) : 0), head = (t) => at(0, face(t) + 0.3);
  return like('hammer-nail', tMax, [mover('A', '', tMax, head, () => ({ x: fall ? 0 : sp, y: fall ? -sp : 0 }), { noPath: true, size: { lift: 0.1, r: 0.2, top: 0.3 } })], {
    backdrop: 'room', mood: 'evening', room: { x0: -4, x1: 4, back: -2.2, front: 3.6, h: 3.2 }, ruler: false, box: fall ? { xLo: -0.95, xHi: 1.35, yLo: 0.55, yHi: O0.y + k * (out0 + drop + 0.75) } : { xLo: -1.3, xHi: 1.05, yLo: 0.45, yHi: 2.2 }, cam: { fit: true, frame: 1.06, lean: 0, yaw: 16, pitch: 9, fov: 34, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, g = new THREE.Group(), wood = K.matt(0xd9b98a, { roughness: 0.85 }), dark = K.matt(0x9a7347, { roughness: 1 }), line = K.matt(0xc49f6c, { roughness: 1 }), steel = K.M.steel;
      const tb = K.rounded(fall ? 2.6 : 1.5, 0.07, 1.1, 0.02, K.M.oak); tb.position.set(fall ? 0.1 : 0.58, top - 0.035, 0); c.add(tb); for (const x of fall ? [-1.05, 1.25] : [-0.08, 1.24]) for (const z of [-0.45, 0.45]) { const q = K.rounded(0.08, top - 0.07, 0.08, 0.01, K.M.oak); q.position.set(x, (top - 0.07) / 2, z); c.add(q); }
      // the block, its near half cut away down the middle where the nail goes
      const back = K.rounded(1.5, 1.3, 0.4, 0.02, wood); back.position.set(0, -0.65, -0.22); g.add(back); for (let i = 1; i < 7; i++) { const q = K.rounded(0.008, 1.27, 0.004, 0.001, line); q.position.set(-0.75 + i * 0.21, -0.65, -0.018); g.add(q); } const low = K.rounded(1.5, 0.22, 0.42, 0.02, wood); low.position.set(0, -1.19, 0.18); g.add(low);
      const hole = K.rounded(0.1, len, 0.004, 0.001, dark); g.add(hole);
      const nail = new THREE.Group(), sh = K.mesh(new THREE.CylinderGeometry(0.03, 0.03, len - 0.1, 20), steel), hd = K.mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 26), steel), pt = K.mesh(new THREE.ConeGeometry(0.03, 0.1, 20), steel); sh.position.y = -(len - 0.1) / 2; hd.position.y = -0.015; pt.rotation.x = Math.PI; pt.position.y = -len + 0.05; nail.add(sh, hd, pt); nail.position.z = 0.03; g.add(nail);
      const hs = fall ? 1 : -1, L = 1.75, piv = new THREE.Group(), ham = new THREE.Group(), iron = K.paint(0x3b4248), fc = K.mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 32), steel), nk = K.mesh(new THREE.CylinderGeometry(0.095, 0.13, 0.12, 28), iron), bd = K.rounded(0.24, 0.24, 0.24, 0.04, iron), claw = K.mesh(new THREE.CylinderGeometry(0.03, 0.1, 0.34, 20), iron), hn = K.mesh(new THREE.CylinderGeometry(0.055, 0.045, L, 24), K.paint(0xc98a45)), grip = K.mesh(new THREE.CylinderGeometry(0.072, 0.066, 0.62, 24), K.matt(0xb23a2e, { roughness: 0.9 })); claw.scale.z = 1.7;
      fc.position.y = 0.06; nk.position.y = 0.18; bd.position.y = 0.34; claw.position.set(-hs * 0.05, 0.58, 0); claw.rotation.z = hs * 0.35; hn.rotation.z = grip.rotation.z = -hs * Math.PI / 2; hn.position.set(hs * L / 2, 0.34, 0); grip.position.set(hs * (L - 0.26), 0.34, 0); ham.add(fc, nk, bd, claw, hn, grip); ham.position.set(-hs * L, 0, 0.03); piv.add(ham); g.add(piv);
      g.scale.setScalar(k); g.position.set(O0.x, O0.y, 0); if (!fall) g.rotation.z = Math.PI / 2; c.add(g);
      c.live((t) => { const y = out0 - sunk(t); nail.position.y = y; const tip = y - len; hole.scale.y = Math.max(0.01, -tip / len); hole.position.set(0, tip / 2, -0.012); piv.position.set(hs * L, face(t), 0); piv.rotation.z = -hs * turn(t); });
    },
    forces: (t) => { const p = head(t), hit = t >= T1 && t < T1 + T2, z = 0.35, e = at(0.55, face(t) + 0.3); if (!hit) return t < T1 && t > T1 * 0.35 ? [fall ? arrowAt(p.x - 0.32, p.y, 0, -1, 0.42 * (t / T1), said('v', (sp * t) / T1, 'm s^-1'), { z, hue: 'vel' }) : arrowAt(p.x - 0.1, p.y + 0.38, 1, 0, 0.45, said('u', sp, 'm s^-1'), { z, hue: 'vel' })] : [];
      return fall ? [arrowAt(p.x - 0.28, p.y - 0.1, 0, 1, 0.6, said('R', F, 'N'), { z }), arrowAt(p.x + 0.34, p.y - 0.1, 0, -1, Math.max(0.16, (0.6 * W) / big), only(+W.toPrecision(4), 'N'), { z })] : [arrowAt(e.x + 0.1, e.y + 0.1, -1, 0, 0.6, said('R', F, 'N'), { z })]; },
    marks: (t) => { const a = at(-0.95, out0 / 2 - dd / 2 + 0.1), q = at(0, out0 + drop); return [...(fall && t < T1 ? [{ x: q.x + 0.5, y: q.y + 0.12, z: 0, label: `${only(v('H'), 'm')} up`, small: true, bare: true }] : []), ...(t >= T1 + T2 ? [{ ...(fall ? { x: a.x + 0.05, y: a.y } : { x: O0.x + 0.12, y: O0.y + 0.18 }), z: 0.2, label: `${d < 0.1 ? only(+(d * 100).toPrecision(6), 'cm') : only(d, 'm')} further in`, small: true, bare: true }] : [])]; },
  });
}

/* ── what floats, carried down a river at the river's own speed: the streaks on the water keep level with it ── */
export function adrift({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  if (!/\b(?:drift(?:s|ing|ed)?|floats?|floating|carried)\b/.test(words) || !/\b(?:river|stream|current|downstream)\b/.test(words)) return null; const sp = v('v'), s = v('s'), tt = v('t'); if (![sp, s, tt].every((q) => q > 0)) return null;
  const B = 4.4, S = 5.8, hw = 6, tMax = 6, n = (t) => clamp(t, 0, tMax) / tMax, x = (t) => -S / 2 + S * n(t), z0 = 0.7, is = things[0]?.is || 'stick', paper = /paper (?:boat|ship)/.test(words), stickish = /\b(?:stick|twig|branch|log)\b/.test(is), H = 0.05;
  return like('adrift', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: H }), () => ({ x: sp, y: 0 }), { zAt: () => z0, noPath: true, line: true, size: { lift: 0.3, r: 0.5, top: 0.6 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -S / 2 - 0.9, xHi: S / 2 + 1.5, yLo: -1.1, yHi: 2.2 }, cam: { fit: true, frame: 1.02, lean: 0, yaw: 10, pitch: 19, fov: 38, lookY: 0.56, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(83), R = (a, b) => a + rnd() * (b - a), wt = K.mesh(new THREE.PlaneGeometry(200, B), new THREE.MeshPhysicalMaterial({ color: 0x3a86a3, roughness: 0.16, clearcoat: 1 }), false); wt.rotation.x = -Math.PI / 2; wt.position.y = 0.02; wt.receiveShadow = true; c.add(wt);
      for (const q of [-1, 1]) { const sand = K.rounded(200, 0.3, 0.8, 0.12, K.matt(0xc9b184, { roughness: 1 })), gr = K.rounded(200, 0.36, 40, 0.1, K.matt(q < 0 ? 0x86ad63 : 0x8fb56a, { roughness: 1 })); sand.position.set(0, q > 0 ? -0.115 : 0, q * (B / 2 + 0.3)); gr.position.set(0, q > 0 ? -0.14 : 0.03, q * (B / 2 + 20.6)); c.add(sand, gr); }
      const leaf = [0x4d8a3c, 0x5f9a45, 0x3f7a3a].map((h) => K.matt(h, { roughness: 0.95, flatShading: true })); for (let i = 0; i < 17; i++) { const h = R(1.7, 3), t = new THREE.Group(); t.add(stick(c, [0, 0, 0], [0, h * 0.5, 0], 0.09, K.M.darkWood)); for (let j = 0; j < 5; j++) { const b = K.mesh(new THREE.IcosahedronGeometry(h * R(0.2, 0.32), 1), leaf[(i + j) % 3]); b.position.set(R(-0.4, 0.4), h * R(0.55, 0.9), R(-0.4, 0.4)); t.add(b); } t.position.set(-hw * 1.8 + (i / 16) * hw * 3.6 + R(-0.4, 0.4), 0.18, -B / 2 - R(2.4, 7)); c.add(t); }
      const reed = K.matt(0x6f8a3e, { roughness: 1 }), rm = new THREE.InstancedMesh(new THREE.ConeGeometry(0.02, 0.5, 5), reed, 220), M = new THREE.Matrix4(); for (let i = 0; i < 220; i++) { const near = i % 4 === 0; rm.setMatrixAt(i, M.makeTranslation(R(-hw * 1.5, hw * 1.5), near ? 0.02 : 0.32, near ? B / 2 + R(0.05, 0.4) : -(B / 2 + R(-0.1, 0.4)))); } rm.castShadow = true; c.add(rm);
      const stone = K.matt(0x9aa09c, { roughness: 1, flatShading: true }); for (let i = 0; i < 18; i++) { const r = R(0.06, 0.2), q = K.mesh(new THREE.IcosahedronGeometry(r, 1), stone); q.scale.y = 0.6; q.position.set(R(-hw * 1.4, hw * 1.4), i % 3 ? 0.12 : 0.02, (i % 3 ? -1 : 1) * (B / 2 + R(0.1, 0.5))); c.add(q); }
      for (const X of [-S / 2, S / 2]) { const z = -B / 2 - 0.4; c.add(stick(c, [X, 0.1, z], [X, 1.15, z], 0.045, K.paint(0xf4f1ea)), stick(c, [X, 0.85, z], [X, 1.17, z], 0.05, K.paint(0xd23b30))); }
      const st = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false }), streaks = Array.from({ length: 40 }, () => { const q = new THREE.Mesh(new THREE.PlaneGeometry(R(0.3, 0.9), 0.022).rotateX(-Math.PI / 2), st); q.position.set(0, 0.035, R(-B / 2 + 0.2, B / 2 - 0.2)); q.userData.x = R(-hw * 1.8, hw * 1.8); c.add(q); return q; });
      const g = new THREE.Group(); if (paper) { const V = [[-0.42, 0.26, 0], [0.42, 0.26, 0], [-0.24, 0, 0], [0.24, 0, 0], [0, 0.2, 0.17], [0, 0.2, -0.17], [0, 0.46, 0], [-0.15, 0.19, 0], [0.15, 0.19, 0]], tri = [[0, 2, 4], [2, 3, 4], [3, 1, 4], [0, 5, 2], [2, 5, 3], [3, 5, 1], [7, 8, 6], [8, 7, 6]], geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat().flatMap((i) => V[i]), 3)); geo.computeVertexNormals(); g.add(K.mesh(geo, K.matt(0xfbfaf5, { side: THREE.DoubleSide, flatShading: true }))); g.scale.setScalar(1.25); }
      else if (stickish) { const thick = /\blog\b/.test(is) ? 0.1 : 0.04, L = thick > 0.05 ? 0.62 : 0.46; g.add(stick(c, [-L, 0, 0.05], [L, 0.02, -0.05], thick, K.M.darkWood)); if (thick < 0.05) g.add(stick(c, [0.1, 0, 0], [0.34, 0.12, 0.12], 0.02, K.M.darkWood)); else for (const q of [-1, 1]) g.add(stick(c, [q * L, q * 0.01 + 0.01, -q * 0.05], [q * (L + 0.006), q * 0.01 + 0.01, -q * 0.05], 0.085, K.matt(0xd8b483))); }
      else { const f = figureOf(c, O, is), k = clamp(0.62 / Math.max(f.h, f.L || 0, 0.02), 0.05, 12); f.o.scale.multiplyScalar(k); g.add(f.o); } c.add(g);
      c.live((t, d, now) => { const q = (now || 0) / 1000; g.position.set(x(t), H + (stickish ? 0 : -0.02) + 0.015 * Math.sin(q * 2.1), z0); g.rotation.set(0.05 * Math.sin(q * 1.7), 0.14 * Math.sin(q * 0.8), 0.04 * Math.sin(q * 2.3)); for (const e of streaks) { const X = e.userData.x + S * n(t), W = hw * 3.6; e.position.x = ((((X + W / 2) % W) + W) % W) - W / 2; } });
    },
    forces: (t) => [arrowAt(x(t) + 0.75, 0.3, 1, 0, 1.1, said('v', sp, 'm s^-1'), { z: z0, hue: 'vel' })],
    marks: (t) => [{ x: -S / 2, y: 1.3, z: -B / 2 - 0.4, label: '0 m', small: true, bare: true }, { x: S / 2, y: 1.3, z: -B / 2 - 0.4, label: only(s, 'm'), small: true, bare: true }, ...(t >= tMax - 1e-6 ? [{ x: S / 2, y: 0.5, z: z0 + 0.7, label: only(tt, 's'), small: true, bare: true }] : [])],
  });
}

/* ── along the deck of what floats: one way over the water, and the raft slides back the other ── */
export function alongDeck({ things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [m1, m2, u, V] = ['m1', 'm2', 'u', 'V'].map((q) => v(q)); if (![m1, m2, u, V].every((q) => q > 0)) return null; const noun = things[0]?.is || 'person', hull = things[1]?.is || 'raft', floe = /floe/.test(hull), L = 4.2, deck = 0.3, t0 = 0.9, t1 = 4.1, tMax = 4.8, go = (L - 1) / (t1 - t0), k = go / (u + V), n = (t) => clamp(t, t0, t1) - t0, xr = (t) => 0.4 - V * k * n(t), xw = (t) => 0.4 - L / 2 + 0.5 + u * k * n(t), on = (t) => t > t0 && t < t1, H = { h: 1.5 };
  return like('along_deck', tMax, [mover('A', '', tMax, (t) => ({ x: xw(t), y: deck }), (t) => ({ x: on(t) ? u : 0, y: 0 }), { noPath: true, size: { lift: 0.6, r: 0.4, top: 1.4 } })], {
    backdrop: 'sea', mood: 'day', ruler: false, box: { xLo: xr(tMax) - L / 2 - 0.9, xHi: Math.max(xw(tMax), 0.4 + L / 2) + 1, yLo: -0.35, yHi: 2.4 }, cam: { fit: true, frame: 1.05, yaw: 12, pitch: 13, fov: 36, lookY: 0.45, lim: 60, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), sea = K.mesh(new THREE.CircleGeometry(120, 64).rotateX(-Math.PI / 2), K.matt(0x3a86a6, { roughness: 0.3 }), false), raft = new THREE.Group(); c.add(sea, raft);
      if (floe) { const m = K.rounded(L, 0.42, 2, 0.12, K.matt(0xeef7fb, { roughness: 0.4 })); m.position.y = deck - 0.21; raft.add(m); }
      else if (/raft|pontoon/.test(hull)) { for (let i = 0; i < 7; i++) { const l = K.mesh(new THREE.CylinderGeometry(0.13, 0.13, L, 20).rotateZ(Math.PI / 2), K.matt(i % 2 ? 0x8a6238 : 0x7a5530, { roughness: 0.95 })); l.position.set(0, deck - 0.13, -0.78 + i * 0.26); raft.add(l); } for (const x of [-0.36, 0.36]) { const b = K.rounded(0.12, 0.05, 1.9, 0.01, K.M.oak); b.position.set(x * L, deck + 0.005, 0); raft.add(b); } }
      else { const wood = K.matt(0x9a6a3c, { roughness: 0.8 }), rim = K.matt(0xb5462f, { roughness: 0.6 }), s = new THREE.Shape(); s.moveTo(-L / 2, -0.5); s.lineTo(L / 2 - 0.5, -0.5); s.quadraticCurveTo(L / 2 + 0.1, -0.3, L / 2 + 0.45, 0); s.quadraticCurveTo(L / 2 + 0.1, 0.3, L / 2 - 0.5, 0.5); s.lineTo(-L / 2, 0.5); s.closePath(); const m = K.mesh(new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.03, bevelSegments: 3 }).rotateX(-Math.PI / 2), rim), d = K.mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }).rotateX(-Math.PI / 2), wood); m.position.y = deck - 0.4; d.position.y = deck - 0.012; raft.add(m, d); }
      const f = figureOf(c, O, noun), g = new THREE.Group(), s = f.person ? 1 : clamp(1 / Math.max(f.h, f.L * 0.8, 0.05), 0.6, 2.5); f.o.scale.multiplyScalar(s); H.h = Math.min(1.75, f.h * s); g.add(f.o); c.add(g);
      c.live((t, d, now) => { const y = 0.012 * Math.sin(t * 2.4), gone = (u + V) * k * n(t); raft.position.set(xr(t), y, 0); g.position.set(xw(t), deck + y, 0); if (f.person) f.live({ act: on(t) ? 'walk' : 'stand', dist: gone * 0.55, now }); else { f.step?.(gone); f.live?.({ act: on(t) ? 'walk' : 'stand', now, dist: gone }); } });
    },
    forces: (t) => (on(t) ? [arrowAt(xw(t) + 0.45, deck + H.h * 0.6, 1, 0, 0.95, said('u', u, 'm s^-1'), { z: 0.3, hue: 'vel' }), arrowAt(xr(t) - L / 2 - 0.05, 0.24, -1, 0, clamp((0.95 * V) / u, 0.35, 0.95), said('V', V, 'm s^-1'), { z: 0.6, hue: 'vel' })] : []),
    marks: (t) => [{ x: xw(t), y: deck + H.h + 0.2, z: 0, label: only(m1, 'kg'), bare: true }, { x: xr(t) + 0.3, y: -0.18, z: 1.2, label: only(m2, 'kg'), bare: true }],
  });
}

/* ── a woodpecker on its branch, its beak into the trunk, slowed right down ── */
export function pecks({ words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const u = v('u'), a = Math.abs(v('a') ?? NaN), d = v('s') ?? v('d'); if (!/\bwoodpecker\b/.test(words) || !(u > 0) || !(a > 0) || !(d > 0) || v('v') > 0) return null;
  const Rk = 0.2, tMax = 5, t1 = 1.9, back = 0.42, yB = 1.2, turn = (t) => (t < 1 ? back * (1 - Math.cos((clamp(t, 0, 1) * Math.PI))) / 2 : t < t1 ? back * (1 - ((t - 1) / (t1 - 1)) ** 2) : 0), at = { L: 0.3, h: 0.3 }, tip = (t) => { const p = turn(t); return [-0.02 - at.L * (1 - Math.cos(p)) - at.h * Math.sin(p), yB + at.h * Math.cos(p) - at.L * Math.sin(p) * -1]; };
  return like('pecks', tMax, [mover('A', '', tMax, (t) => { const [x, y] = tip(t); return { x, y }; }, (t) => ({ x: t > 1 && t < t1 ? u : 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.1, top: 0.12 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -0.85, xHi: 0.62, yLo: 0.95, yHi: 1.85 }, cam: { fit: true, frame: 1.04, yaw: 10, pitch: 4, fov: 32, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), bark = K.matt(0x6f553c, { roughness: 1 }), dark = K.matt(0x4d3a28, { roughness: 1 }), leaf = K.matt(0x5f9a3c, { roughness: 1 }), rn = K.rng(7);
      const trunk = K.mesh(new THREE.CylinderGeometry(Rk, Rk * 1.25, 5, 22), bark); trunk.position.set(Rk, 2.5, 0); c.add(trunk);
      for (let i = 0; i < 46; i++) { const h = 0.18 + 0.4 * rn(), an = rn() * Math.PI * 2, q = K.mesh(new THREE.BoxGeometry(0.012, h, 0.016), dark, false); q.position.set(Rk + Math.cos(an) * Rk * 1.06, 0.5 + rn() * 2, Math.sin(an) * Rk * 1.06); q.rotation.y = -an; c.add(q); }
      const hole = K.mesh(new THREE.CircleGeometry(0.02, 20), K.matt(0x2e2118), false); hole.rotation.y = -Math.PI / 2; hole.position.set(-0.012, yB + at.h, 0); c.add(hole);
      c.add(stick(c, [Rk, yB - 0.03, 0], [-0.8, yB - 0.022, 0], 0.022, bark)); for (const [x, y, z] of [[-0.72, 0.02, 0.05], [-0.66, 0.05, -0.05], [-0.78, 0.0, 0]]) { const q = K.mesh(new THREE.SphereGeometry(0.05, 12, 8), leaf); q.scale.set(1.4, 0.35, 0.8); q.position.set(x, yB + y, z); c.add(q); }
      const f = figureOf(c, O, 'woodpecker'), g = new THREE.Group(), q = new THREE.Group(); q.add(f.o); const s = 0.62 / Math.max(f.L, 0.05); f.o.scale.multiplyScalar(s); q.updateMatrixWorld(true);
      // (its beak's point: the furthest forward of it; it stands so that the point just meets the trunk)
      const far = new THREE.Vector3(-9, 0, 0), p = new THREE.Vector3(); f.o.traverse((m) => { const ps = m.geometry?.attributes?.position; if (!ps || m.isInstancedMesh) return; for (let i = 0; i < ps.count; i++) { p.fromBufferAttribute(ps, i).applyMatrix4(m.matrixWorld); if (p.x > far.x) far.copy(p); } }); const bx = new THREE.Box3().setFromObject(f.o);
      f.o.position.y -= bx.min.y; at.L = Math.max(0.05, far.x); at.h = far.y - bx.min.y; g.position.set(-at.L + 0.012, yB, 0); hole.position.y = yB + at.h; g.add(q); c.add(g); c.live((t) => { q.rotation.z = turn(t); });
    },
    forces: (t) => { const [x, y] = tip(t); return t > 1 && t < t1 ? [arrowAt(x - 0.24, y + 0.17, 1, 0, 0.24, said('v', u, 'm s^-1'), { z: 0.1, hue: 'vel' })] : t >= t1 ? [arrowAt(-0.06, y + 0.2, -1, 0, 0.26, said('a', a, 'm s^-2'), { z: 0.1, hue: 'acc' })] : []; },
    marks: (t) => (t >= t1 ? [{ x: 0.3, y: yB + at.h - 0.02, z: Rk, label: said('s', d, 'm'), bare: true }] : []),
  });
}

/* ── a penalty: the ball from the spot to the line, and the keeper on it (no save is claimed) ── */
export function penaltyKick({ words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const s = v('s'), sp = v('v'), tt = v('t'); if (![s, sp, tt].every((q) => q > 0) || !/\bpenalty\b|\bpenalties\b|\bspot kick\b/.test(words) || s > 30) return null; const t0 = 1, t1 = 4, tMax = 5, n = (t) => clamp((t - t0) / (t1 - t0), 0, 1), x = (t) => s * n(t), r = 0.11, W = 3.66, Hg = 2.44;
  return like('penalty', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: r }), (t) => ({ x: t > t0 && t < t1 ? sp : 0, y: 0 }), { noPath: true, line: true, size: { lift: 0.2, r: 0.3, top: 0.3 } })], {
    backdrop: 'field', mood: 'day', ruler: false, trees: false, box: { xLo: -2.2, xHi: s + 3.2, yLo: -0.6, yHi: 2.9 }, cam: { fit: true, frame: 1.1, yaw: -14, pitch: 11, fov: 36, lookY: 0.42, lim: 90, still: true },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), white = K.matt(0xf7f7f2, { roughness: 0.9 }), post = K.paint(0xfafaf7), lie = (w, d, X, z) => { const q = K.mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), white, false); q.position.set(X, 0.012, z); q.receiveShadow = true; c.add(q); }, bands = [K.matt(0x6fa64f, { roughness: 1 }), K.matt(0x7fb75c, { roughness: 1 })];
      for (let i = -9; i < 11; i++) { const q = K.mesh(new THREE.PlaneGeometry(5.5, 70).rotateX(-Math.PI / 2), bands[i & 1], false); q.position.set(s - 2.75 + i * 5.5 - 5.5, 0.004, -8); q.receiveShadow = true; c.add(q); }
      lie(0.12, 60, s, -4); for (const [d, w] of [[5.5, 9.16], [16.5, 20.16]]) { lie(0.12, w * 2, s - d, 0); for (const z of [-w, w]) lie(d, 0.12, s - d / 2, z); } { const q = K.mesh(new THREE.CircleGeometry(0.13, 24).rotateX(-Math.PI / 2), white, false); q.position.set(0, 0.013, 0); c.add(q); }
      const bar = (a, b, rr, m) => c.add(stick(c, a, b, rr, m)); for (const z of [-W, W]) bar([s, 0, z], [s, Hg, z], 0.06, post); bar([s, Hg, -W], [s, Hg, W], 0.06, post);
      const cord = K.matt(0xf2f2ef, { roughness: 0.9, transparent: true, opacity: 0.55 }), D = 1.7, C = 0.9, bx = (w, h, d, X, y, z) => { const q = K.mesh(new THREE.BoxGeometry(w, h, d), cord, false); q.position.set(X, y, z); c.add(q); }; for (let i = 0; i <= 24; i++) { const z = -W + (i * 2 * W) / 24; bx(0.014, Hg, 0.014, s + D, Hg / 2, z); bx(D, 0.014, 0.014, s + D / 2, Hg, z); } for (let i = 0; i <= 8; i++) { const y = (i * Hg) / 8; bx(0.014, 0.014, 2 * W, s + D, y, 0); for (const z of [-W, W]) bx(D, 0.014, 0.014, s + D / 2, y, z); } for (let i = 1; i < 6; i++) { bx(0.014, 0.014, 2 * W, s + (i * D) / 6, Hg, 0); for (const z of [-W, W]) bx(0.014, Hg, 0.014, s + (i * D) / 6, Hg / 2, z); }
      const f = figureOf(c, O, 'football'), g = new THREE.Group(); f.o.scale.multiplyScalar(0.3 / Math.max(f.h, 0.05)); f.o.position.y = -r; g.add(f.o); c.add(g);
      const k = figureOf(c, O, 'footballer'), G = figureOf(c, O, 'goalkeeper', { second: true }); k.o.position.set(-0.62, 0, 0.12); c.add(k.o); G.o.position.set(s - 0.25, 0, 0.75); G.o.rotation.y = Math.PI; c.add(G.o);
      const ready = { lean: 0.28, hN: 0.55, hF: 0.55, kN: 0.7, kF: 0.7, sN: 0.5, sF: 0.5, eN: 0.7, eF: 0.7, aN: 0.75, aF: 0.75 };
      c.live((t, d, now) => { g.position.set(x(t), r, 0); g.rotation.z = -x(t) / r; k.live({ act: 'kick', u: (t - t0) * 0.8, now, look: [s, 0.3, 0] }); G.live({ act: 'stand', now, pose: ready }); G.o.position.z = 0.75 + (t < t1 ? 0.06 * Math.sin(t * 5) : 0); });
    },
    forces: (t) => (t > t0 && t < t1 ? [arrowAt(x(t) + 0.3, r + 0.25, 1, 0, 1.6, said('v', sp, 'm s^-1'), { z: 0, hue: 'vel' })] : []),
    marks: (t) => [{ x: s / 2, y: -0.35, z: 1.2, label: only(s, 'm'), bare: true }, ...(t >= t1 ? [{ x: s - 0.6, y: 2.0, z: 0.75, label: said('t', tt, 's'), bare: true }] : [])],
  });
}

/* ── two boxes touching, somebody pushing the back one: P on the first, S where they touch ── */
export function shovedPair({ things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [P, S, a, m1, m2, mu] = ['P', 'S', 'a', 'm1', 'm2', 'mu'].map((q) => v(q)); if (!(P > 0) || !(S > 0) || !fin(a) || !(m1 > 0) || !(m2 > 0)) return null; const size = (m) => 0.74 * clamp(Math.cbrt(m / Math.max(m1, m2)), 0.62, 1), h1 = size(m1), h2 = size(m2), tMax = 4, far = 0.9, s = (t) => (a > 1e-9 ? far * (clamp(t, 0, tMax) / tMax) ** 2 : 0), noun = things[0]?.is || 'box';
  const yH = h1 * 0.88, bent = 0.95, sink = 0.11, ys = 0.83 - sink + 0.55 * Math.cos(bent), cosS = clamp((ys - yH) / 0.6, 0.12, 0.97), reach = Math.acos(cosS), back = 0.55 * Math.sin(bent) + 0.6 * Math.sin(reach) - 0.05, arm = reach + bent, x1 = -h1 / 2, x2 = h2 / 2, big = Math.max(P, S), len = (f) => 0.35 + (0.65 * f) / big;
  return like('shoved-pair', tMax, [mover('A', '', tMax, (t) => ({ x: s(t), y: 0 }), (t) => ({ x: (2 * far * t) / tMax ** 2, y: 0 }), { noPath: true, size: { lift: 0.4, r: h1, top: h1 }, line: true })], {
    backdrop: 'room', mood: 'evening', ruler: false, room: { x0: -5, x1: 6, back: -2.6, front: 4, h: 3.4 }, box: { xLo: -h1 - back - 0.7, xHi: far + h2 + 0.7, yLo: 0, yHi: 1.95 }, cam: { fit: true, frame: 1.0, lean: 0, yaw: 14, pitch: 9, fov: 44, lookY: 0.45, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), g = new THREE.Group(), who = figureOf(c, O, 'person'); for (const [h, x, m, sec] of [[h1, x1, m1, false], [h2, x2, m2, true]]) { const f = figureOf(c, O, noun, { kg: m, second: sec }), q = h / Math.max(f.h, f.L, 0.02); f.o.scale.multiplyScalar(q); f.o.scale.x *= h / Math.max(f.L * q, 1e-3); f.o.position.x = x; g.add(f.o); } c.add(g, who.o); void K;
      c.live((t, done, now) => { const q = s(t); g.position.x = q; who.o.position.set(q - h1 - back, -sink, 0); who.live({ act: 'stand', now, pose: { lean: -bent, head: 0.45, sN: arm, sF: arm, eN: 0.04, eF: 0.04, aN: 0.04, aF: 0.04, hN: 0.75 + 0.2 * Math.sin(q * 3), hF: -0.2 - 0.2 * Math.sin(q * 3), kN: 1.0, kF: 0.45 } }); });
    },
    forces: (t) => { const x = s(t); return [arrowAt(x - h1 + 0.12 - len(P), h1 + 0.2, 1, 0, len(P), said('P', P, 'N'), { z: 0.3 }), arrowAt(x, Math.min(h1, h2) * 0.4, 1, 0, len(S), said('S', S, 'N'), { z: 0.55 }), ...(a > 1e-9 ? [arrowAt(x - 0.35, 1.62, 1, 0, 0.7, said('a', a, 'm s^-2'), { hue: 'acc' })] : [])]; },
    marks: (t) => [{ x: s(t) + x1, y: h1 * 0.72, z: h1 / 2, label: only(m1, 'kg'), small: true, bare: true }, { x: s(t) + x2, y: h2 * 0.72, z: h2 / 2, label: only(m2, 'kg'), small: true, bare: true }, ...(mu > 0 ? [{ x: far / 2, y: 0.02, z: 1.2, label: said('mu', mu, ''), small: true, bare: true }] : [])],
  });
}

/* ── one thing pulled along by two ropes alike, each as far round from the way it goes: from above and behind ── */
export function ropesAhead({ things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [T, R, th, a, m] = ['T', 'R', 'theta', 'a', 'm'].map((q) => v(q)); if (!(T > 0) || !(th > 0) || th > 80 || !fin(a)) return null; const is = things[0]?.is || 'boat', wet = /boat|barge|ship|canoe|yacht|raft|ferry|tanker|liner/.test(is), k = wet ? 1 : 0.42, tMax = 6, far = 5 * k, s = (t) => far * (a > 1e-9 ? (clamp(t, 0, tMax) / tMax) ** 2 : clamp(t, 0, tMax) / tMax), LB = 7.2 * k, D = 9.5 * k, c0 = Math.cos(th * RAD), s0 = Math.sin(th * RAD), nose = LB / 2, big = Math.max(T, R || 0), len = (f) => k * (1.4 + (2.6 * f) / big), y = 1.25 * k;
  return like('ropes-ahead', tMax, [mover('A', '', tMax, (t) => ({ x: s(t), y: 0 }), (t) => ({ x: (2 * far * t) / tMax ** 2, y: 0 }), { noPath: true, size: { lift: 0.4, r: LB / 2, top: 1.5 * k } })], {
    backdrop: wet ? 'sea' : 'field', mood: 'day', ruler: false, box: { xLo: -LB / 2 - 8.5 * k, xHi: far + nose + D * c0 + 4 * k, yLo: -0.4, yHi: 4 * k }, cam: { fit: true, frame: 1.02, yaw: -8, pitch: 42, fov: 38, lookY: 0.4, lean: 0, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), body = new THREE.Group(); if (wet) { const b = riverBoat(THREE, { color: 0x1f4f7a }); body.add(b.o || b); } else { const f = figureOf(c, O, is, { kg: m }); f.o.scale.multiplyScalar(LB * 0.7 / Math.max(f.L, 0.1)); body.add(f.o); c.add(K.country(0, 26, { back: 13, trees: 30, seed: 31 })); } c.add(body);
      const team = [1, -1].map((q) => { const g = new THREE.Group(), cd = K.cord(wet ? 0.045 : 0.018); let f = null; if (wet) { const b = riverBoat(THREE, { color: 0xa8322a }); g.add(b.o || b); g.scale.setScalar(0.55); } else { f = figureOf(c, O, 'horse', { second: q < 0 }); g.add(f.o); } g.rotation.y = q * th * RAD; c.add(g, cd.o); return { g, cd, q, f }; }), front = wet ? nose - 0.2 : LB * 0.35, up = wet ? 0.95 : 0.6;
      c.live((t) => { const x = s(t); body.position.set(x, 0, 0); for (const { g, cd, q, f } of team) { g.position.set(x + front + D * c0, 0, -q * D * s0); f?.step?.(x); cd.set({ x: x + front, y: up, z: 0 }, { x: x + front + (D - 2.1 * k) * c0, y: wet ? 0.7 : 1.05, z: -q * (D - 2.1 * k) * s0 }); } });
    },
    forces: (t) => { const x = s(t) + nose; return [...[1, -1].map((q) => arrowAt(x, y, c0, 0, len(T), q > 0 ? said('T', T, 'N') : only(T, 'N'), { z: -q * 0.3 * k, dz: -q * s0 })), ...(R > 0 ? [arrowAt(x - LB, y, -1, 0, len(R), said('R', R, 'N'), { z: 0 })] : []), ...(a > 1e-9 ? [arrowAt(x - LB * 0.75, 1.2 * k, 1, 0, 2.4 * k, said('a', a, 'm s^-2'), { z: -3.4 * k, hue: 'acc' })] : [])]; },
    marks: (t) => [1, -1].map((q) => ({ x: s(t) + nose + 4.6 * k * Math.cos(th * RAD / 2), y: 0.1, z: -q * 4.6 * k * Math.sin(th * RAD / 2), label: only(th, '°'), small: true, bare: true })),
  });
}

/* ── a puck sliding over a squared table, given an impulse on the way: the velocity it had, the knock, the velocity it leaves with ── */
export function knockedAside({ v, like, mover, arrowAt }) {
  const [U1, U2, I1, I2, X, Y, m] = ['U1', 'U2', 'I1', 'I2', 'X', 'Y', 'm'].map((q) => v(q)); if (![U1, U2, I1, I2, X, Y].every(fin) || !(Math.hypot(I1, I2) > 0)) return null; const top = 0.9, W = 1.8, D = 1.4, tc = 2, tMax = 4.4, u = Math.hypot(U1, U2), w = Math.hypot(X, Y), big = Math.max(u, w, 1e-9), pu = 0.6 / big, dx = (t) => (t < tc ? U1 * (t - tc) : X * (t - tc)) * pu / 2, dz = (t) => -(t < tc ? U2 * (t - tc) : Y * (t - tc)) * pu / 2, y = top + 0.05, clk = (t) => clamp(t, 0, tMax);
  const ends = [0, tMax].map((t) => ({ x: dx(t), z: dz(t) })), cx = -(Math.min(0, ends[0].x, ends[1].x) + Math.max(0, ends[0].x, ends[1].x)) / 2, cz = -(Math.min(0, ends[0].z, ends[1].z) + Math.max(0, ends[0].z, ends[1].z)) / 2, px = (t) => cx + dx(clk(t)), pz = (t) => cz + dz(clk(t)), vec = (a, b, unit) => `(${only(a, '').trim()}, ${only(b, '').trim()}) ${only(1, unit).replace(/^1\s*/, '')}`;
  const ray = (x0, z0, a, b, l, label, o) => { const f = Math.hypot(a, b); return f > 1e-9 ? arrowAt(x0 + (a / f) * 0.075, y, a / f, 0, l, label, { z: z0 - (b / f) * 0.075, dz: -b / f, ...o }) : null; };
  return like('knocked-aside', tMax, [mover('A', '', tMax, (t) => ({ x: px(t), y }), (t) => ({ x: t < tc ? U1 : X, y: 0 }), { zAt: pz, noPath: true, size: { lift: 0, r: 0.07, top: 0.05 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, room: { x0: -2.6, x1: 2.6 }, box: { xLo: -W / 2 - 0.05, xHi: W / 2 + 0.05, yLo: 0.2, yHi: 1.6 }, cam: { fit: true, frame: 1.22, yaw: 0, pitch: 52, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, bed = K.rounded(W, 0.05, D, 0.01, K.matt(0xf4f2ea, { roughness: 0.4 })), rail = K.paint(0x2f5f86); bed.position.set(0, top - 0.025, 0); c.add(bed); for (const q of [-1, 1]) { const a = K.rounded(W + 0.12, 0.1, 0.06, 0.015, rail), b = K.rounded(0.06, 0.1, D + 0.12, 0.015, rail); a.position.set(0, top - 0.01, q * (D / 2 + 0.03)); b.position.set(q * (W / 2 + 0.03), top - 0.01, 0); c.add(a, b); for (const z of [-1, 1]) { const l = K.rounded(0.07, top - 0.05, 0.07, 0.01, rail); l.position.set((q * W) / 2, (top - 0.05) / 2, (z * D) / 2); c.add(l); } }
      const flat = (w0, d0, x, z, hue, h) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w0, d0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: hue })); o.position.set(x, top + h, z); c.add(o); return o; }; for (let i = -9; i <= 9; i++) flat(0.004, D, i * 0.1, 0, 0xb6c6d2, 0.005); for (let i = -7; i <= 7; i++) flat(W, 0.004, 0, i * 0.1, 0xb6c6d2, 0.005);
      // where it has been, and where it was knocked
      const trail = Array.from({ length: 34 }, (_, i) => { const t = ((i + 0.5) / 34) * tMax, o = new THREE.Mesh(new THREE.CircleGeometry(0.009, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5b6b78 })); o.position.set(px(t), top + 0.009, pz(t)); c.add(o); return { o, t }; });
      const g = new THREE.Group(), base = K.mesh(new THREE.CylinderGeometry(0.066, 0.07, 0.03, 48), K.paint(0xc8322c)), cap = K.mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.028, 36), K.M.brass || K.M.steel); base.position.y = 0.018; cap.position.y = 0.046; g.add(base, cap); c.add(g); c.live((t) => { g.position.set(px(t), top + 0.002, pz(t)); for (const q of trail) q.o.visible = q.t <= t; });
    },
    forces: (t) => { const f = Math.hypot(I1, I2), hit = Math.abs(t - tc) < 0.7; return [t < tc ? ray(px(t), pz(t), U1, U2, (0.5 * u) / big, vec(U1, U2, 'm s^-1'), { hue: 'vel' }) : ray(px(t), pz(t), X, Y, (0.5 * w) / big, vec(X, Y, 'm s^-1'), { hue: 'vel' }), hit || t >= tMax - 1e-6 ? ray(cx, cz, I1, I2, 0.34, vec(I1, I2, 'N s'), {}) : null].filter((q) => q && (f > 0)); },
    marks: () => [{ x: W / 2 - 0.08, y: top + 0.01, z: D / 2 - 0.07, label: 'i', small: true, bare: true }, { x: -W / 2 + 0.08, y: top + 0.01, z: -D / 2 + 0.08, label: 'j', small: true, bare: true }, ...(m > 0 ? [{ x: W / 2 - 0.22, y: top + 0.01, z: -D / 2 + 0.1, label: only(m, 'kg'), small: true, bare: true }] : [])],
  });
}

/** a ramp, a row of cars side by side, a ramp to come down on, and the rider over them all: it lands where the engine says, on the ramp or short of it */
export function overTheRow({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [S, th, R, L, over] = ['S', 'theta', 'R', 'L', 'c'].map((q) => v(q)), g = v('g') || 9.8; if (![S, th, R, L, over].every(fin) || !(R > 0) || !(L > 0) || L > 120) return null;
  const a = th * RAD, ux = S * Math.cos(a), uy = S * Math.sin(a), T0 = R / ux, h = 1.75, tMax = T0, top = h + (uy * uy) / (2 * g), at = (t) => { const q = clamp(t, 0, tMax); return { x: ux * q, y: h + uy * q - 0.5 * g * q * q }; }, vel = (t) => ({ x: ux, y: uy - g * clamp(t, 0, tMax) }), kind = /\b(buses|lorries|trucks|vans)\b/.exec(words)?.[1], one = kind === 'vans' ? 2.3 : kind ? 2.9 : 2.1, n = v('N') > 0 ? v('N') : Math.max(1, Math.floor(L / one)), step = L / n, name = { buses: 'bus', lorries: 'lorry', trucks: 'lorry', vans: 'van' }[kind] || 'car', far = Math.max(R, L);
  return like('over-the-row', tMax, [mover('A', '', tMax, at, vel, { size: { lift: 0.8, r: 1, top: 1.9 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -4.5, xHi: far + 4.5, yLo: 0, yHi: top + 2.4 }, cam: { fit: true, frame: 1.02, yaw: 16, pitch: 9, fov: 38, lookY: 0.45, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), mid = far / 2; c.add(K.country(mid, far + 60, { back: 26, trees: 60, seed: 23 })); const lot = K.rounded(far + 44, 0.06, 13, 0.02, K.matt(0x8d9095, { roughness: 1 })); lot.position.set(mid, 0.0, 0); lot.castShadow = false; c.add(lot);
      const ramp = (x, dir) => { const len = h / Math.tan(a), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-Math.min(len, 9) * dir, 0); if (len > 9) sh.lineTo(-9 * dir, h - 9 * Math.tan(a)); sh.lineTo(0, h); sh.closePath(); const m = K.mesh(new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false }), K.M.oak); m.position.set(x, 0.03, -1.5); c.add(m); for (const z of [-1.45, 1.45]) c.add(stick(c, [x, 0.03, z], [x, h, z], 0.06, K.paint(0xc8322c))); };
      ramp(-0.05, 1); ramp(L + 0.05, -1);
      const hues = [0xb8322c, 0x2f62b0, 0xe0a52e, 0x3f7d58, 0xf0ede4, 0x5a5f66];
      for (let i = 0; i < n; i++) { const f = figureOf(c, O, name, {}), q = new THREE.Group(); q.add(f.o); q.rotation.y = -Math.PI / 2; q.position.set((i + 0.5) * step, 0.03, 0); c.add(q); f.o.traverse((m) => { if (m.isMesh && m.material?.color && name === 'car' && !m.material.transparent && m.material.color.getHSL({}).s > 0.45) { m.material = m.material.clone(); m.material.color.setHex(hues[i % 6]); } }); }
      const f = figureOf(c, O, things[0]?.is || 'motorbike'), g0 = new THREE.Group(); g0.add(f.o); c.add(g0);
      c.live((t, d, now) => { const p = at(t), w = vel(t); g0.position.set(p.x, p.y, 0); g0.rotation.z = Math.atan2(w.y, w.x) * 0.85; f.spin?.(p.x); });
    },
    forces: (t) => { const p = at(t), w = vel(t), k = 3.2 / S; return [arrowAt(p.x + 0.6, p.y + 0.9, 1, 0, Math.abs(w.x) * k, said('', w.x, 'm s^-1').replace(/^[^\d−-]*/, ''), { z: 0.4, hue: 'vel' }), arrowAt(p.x, p.y + 0.2, 0, Math.sign(w.y) || 1, Math.abs(w.y) * k, '', { z: 0.4, hue: 'vel' })]; },
    marks: (t) => [{ x: L / 2, y: 0.35, z: 2.9, label: v('N') > 0 ? `${n} ${kind || 'cars'}: ${only(L, 'm')}` : `row ${only(L, 'm')}`, bare: true }, ...(t >= tMax - 1e-6 ? [{ x: R, y: h + 2.6, z: 0.3, label: over >= 0 ? `clear by ${only(over, 'm')}` : `${only(-over, 'm')} short`, bare: true }] : [])],
  });
}

/** a moving walkway in an airport: its belt runs on, the walker walks along it, and the two speeds add nose to tail */
export function movingWalkway({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [u, w, V, L0, T0] = ['u', 'w', 'V', 'L', 't'].map((q) => v(q)); if (![u, w, V].every((q) => fin(q) && q > 0)) return null;
  const tMax = 6, L = clamp(L0 > 0 ? L0 : 14, 7, 14), k = (L - 1) / (V * tMax), at = (t) => ({ x: 0.5 + V * k * clamp(t, 0, tMax), y: 0.1 }), who = things[0]?.is || 'person', a = 1.9 / V;
  return like('walkway', tMax, [mover('A', '', tMax, at, () => ({ x: V, y: 0 }), { noPath: true, size: { lift: 0.9, r: 0.3, top: 1.8 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -1, xHi: L + 1, yLo: 0, yHi: 3.9 }, cam: { fit: true, frame: 1.02, yaw: 18, pitch: 9, fov: 38, lookY: 0.45, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), put = (W, h, d, x, y, z, m, r = 0.01) => { const b = K.rounded(W, h, d, r, m); b.position.set(x, y, z); c.add(b); return b; }, mid = L / 2, W = L + 50, zb = -5;
      const tile = K.matt(0xdfe2e4, { roughness: 0.45 }), wall = K.matt(0xeef0f0, { roughness: 1 }), steel = K.M.steel, black = K.M.black, glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe3ea, roughness: 0.05, transparent: true, opacity: 0.3, side: THREE.DoubleSide }), sky = new THREE.MeshBasicMaterial({ color: 0xbfe0f2 });
      put(W, 0.1, 30, mid, -0.02, 8, tile); put(W, 9, 0.3, mid, 4.5, zb - 0.4, wall);
      // the windows along the back, their posts, and an aeroplane stood outside
      put(W, 3.6, 0.04, mid, 2.7, zb - 0.22, sky, 0.002); put(W, 0.5, 0.05, mid, 1.1, zb - 0.2, K.matt(0x9aa3a8), 0.002); const plane = figureOf(c, O, 'airliner'), s = 9 / Math.max(plane.L || 30, 1); plane.o.scale.multiplyScalar(s); plane.o.scale.z *= 0.02; plane.o.position.set(mid + 1, 1.3, zb - 0.1); c.add(plane.o); for (let i = -8; i <= 8; i++) put(0.12, 3.9, 0.14, mid + i * 3, 2.75, zb, steel);
      // the walkway: a dark belt of ribs that runs on, glass sides, a black handrail
      put(L + 1.6, 0.09, 1.7, mid, 0.045, 0, steel); const belt = put(L + 1.2, 0.02, 1.1, mid, 0.095, 0, K.M.iron || black), rib = 0.35, n = Math.ceil((L + 1.1) / rib), ribs = Array.from({ length: n }, () => put(0.05, 0.012, 1.08, 0, 0.108, 0, K.paint(0x9aa0a6), 0.003)); belt.castShadow = false;
      for (const z of [-0.72, 0.72]) { const p = K.mesh(new THREE.BoxGeometry(L + 1, 0.8, 0.02), glass, false); p.position.set(mid, 0.52, z); c.add(p); put(L + 1.2, 0.07, 0.1, mid, 0.95, z, black, 0.03); for (const x of [-0.6, L + 0.6]) { const q = K.mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 32).rotateX(Math.PI / 2), black); q.position.set(x, 0.56, z); c.add(q); } }
      const f = figureOf(c, O, who), bag = figureOf(c, O, 'suitcase', {}); c.add(f.o, bag.o); bag.o.scale.multiplyScalar(0.55 / Math.max(bag.h, 1e-3));
      c.live((t, d, now) => { const p = at(t), run = u * k * clamp(t, 0, tMax); ribs.forEach((q, i) => { q.position.x = -0.55 + ((((i * rib + run) % (n * rib)) + n * rib) % (n * rib)); }); f.o.position.set(p.x, p.y, 0.12); bag.o.position.set(p.x - 0.42, p.y, -0.24); f.live({ act: 'walk', now, s: w * k * clamp(t, 0, tMax) }); });
    },
    forces: (t) => { const p = at(t); return [arrowAt(p.x + 0.3, 2.1, 1, 0, u * a, said('u', u, 'm s^-1'), { z: 0.3, hue: 'vel' }), arrowAt(p.x + 0.3 + u * a, 2.75, 1, 0, w * a, said('w', w, 'm s^-1'), { z: 0.3, hue: 'vel' }), arrowAt(p.x + 0.3, 3.4, 1, 0, V * a, said('V', V, 'm s^-1'), { z: 0.3, hue: 'vel' })]; },
    marks: () => [{ x: mid0(L), y: 0.05, z: 1.4, label: [L0 > 0 ? only(L0, 'm') : '', T0 > 0 ? `in ${only(T0, 's')}` : ''].filter(Boolean).join(' '), bare: true }].filter((q) => q.label),
  });
}
const mid0 = (L) => L / 2;

/* ── a line sailed past a lighthouse, from above: the line to it at the start, its way, and the nearest it comes ── */
export function passesBy({ things, v, unitFor, like, mover, figureOf, makeObjects }) {
  const [a, al, s, d] = ['a', 'alpha', 's', 'd'].map((q) => v(q)); if (![a, al, s, d].every((q) => fin(q) && q > 0)) return null;
  // (north up the picture when the question gives directions; its way across the picture when it only gives an angle)
  const told = fin(v('B')) && fin(v('C')), B = told ? v('B') : 90 - al, C = told ? v('C') : 90, way = (deg) => [Math.sin(deg * RAD), -Math.cos(deg * RAD)], w = way(C), b = way(B), pts = [[0, 0], [b[0] * a, b[1] * a], [w[0] * s, w[1] * s], [w[0] * s * 1.35, w[1] * s * 1.35]], xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), wide = Math.max(...xs) - Math.min(...xs), deep = Math.max(...zs) - Math.min(...zs), k = Math.min(8.4 / Math.max(wide, 1e-9), 5 / Math.max(deep, 1e-9)), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cz = (Math.max(...zs) + Math.min(...zs)) / 2, [O0, Tg, N0, E0] = pts.map(([x, z]) => [(x - cx) * k, (z - cz) * k]);
  const tMax = 7, tn = tMax / 1.35, at = (t) => { const q = clamp(t, 0, tMax) / tMax; return [O0[0] + (E0[0] - O0[0]) * q, O0[1] + (E0[1] - O0[1]) * q]; }, who = things[0]?.is || 'ship', to = things[1]?.is || 'lighthouse', sea = /ship|boat|yacht|ferry|tanker|trawler|submarine|canoe|kayak/.test(who), air = /plane|helicopter|drone|bird/.test(who), hx = Math.max((wide * k) / 2 + 1.9, 4.4), u = unitFor?.('a') || 'm', bare = (q) => said('', q, u).replace(/^[^\d−-]*/, ''), off = (m, n, o) => { const dx = n[0] - m[0], dz = n[1] - m[1], l = Math.hypot(dx, dz) || 1; return { x: (m[0] + n[0]) / 2 - (dz / l) * o, y: 0.05, z: (m[1] + n[1]) / 2 + (dx / l) * o }; }, side = Math.sign(w[0] * b[1] - w[1] * b[0]) || 1, half = [(w[0] + b[0]) / 2, (w[1] + b[1]) / 2], hl = Math.hypot(...half) || 1, yN = Math.min(Tg[1], O0[1], E0[1]);
  return like('passes-by', tMax, [mover('A', '', tMax, (t) => ({ x: at(t)[0], y: 0.05 }), () => ({ x: 0, y: 0 }), { zAt: (t) => at(t)[1], size: { lift: 0.4, r: 0.7, top: 1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' }, box: { xLo: -hx, xHi: hx, yLo: 0, yHi: 6 }, cam: { fit: true, frame: 1.12, yaw: 0, pitch: 56, fov: 36, lookY: 0.05, lim: 60, drift: 0, deep: deep * k + 3.6 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), mat = (h, o = 1) => new THREE.MeshBasicMaterial({ color: h, toneMapped: false, side: THREE.DoubleSide, transparent: o < 1, opacity: o });
      if (sea) { const q = K.mesh(new THREE.CircleGeometry(90, 56).rotateX(-Math.PI / 2), K.matt(0x3f8fb0, { roughness: 0.35 }), false); q.position.y = 0.015; c.add(q); }
      const strip = (m, n, h, y, wd, o = 1) => { const l = Math.hypot(n[0] - m[0], n[1] - m[1]), q = new THREE.Mesh(new THREE.PlaneGeometry(l, wd).rotateX(-Math.PI / 2), mat(h, o)); q.position.set((m[0] + n[0]) / 2, y, (m[1] + n[1]) / 2); q.rotation.y = Math.atan2(-(n[1] - m[1]), n[0] - m[0]); c.add(q); return q; }, on = (m, n, q) => [m[0] + (n[0] - m[0]) * q, m[1] + (n[1] - m[1]) * q];
      strip(O0, E0, 0xf6f1e4, 0.03, 0.09, 0.95); for (let i = 0; i < 13; i++) strip(on(O0, Tg, i / 13), on(O0, Tg, (i + 0.55) / 13), 0x2c3a47, 0.035, 0.06);
      const a0 = Math.min(Math.atan2(-w[1], w[0]), Math.atan2(-b[1], b[0])), a1 = Math.max(Math.atan2(-w[1], w[0]), Math.atan2(-b[1], b[0])), wrap = a1 - a0 > Math.PI, arc = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.02, 60, 1, wrap ? a1 : a0, al * RAD).rotateX(-Math.PI / 2), mat(0x7a3fa0)); arc.position.set(O0[0], 0.04, O0[1]); c.add(arc);
      if (told) { const nx = -hx + 1.3, nz = yN + 1.1; strip([nx, nz], [nx, nz - 1.1], 0x2c3a47, 0.035, 0.05); const h = new THREE.Shape(); h.moveTo(-0.13, 0); h.lineTo(0.13, 0); h.lineTo(0, 0.3); const tip = new THREE.Mesh(new THREE.ShapeGeometry(h).rotateX(-Math.PI / 2), mat(0x2c3a47)); tip.position.set(nx, 0.036, nz - 1.05); c.add(tip); }
      const n1 = [(Tg[0] - N0[0]) / (d * k), (Tg[1] - N0[1]) / (d * k)], q0 = 0.26, p1 = [N0[0] - w[0] * q0, N0[1] - w[1] * q0], p2 = [p1[0] + n1[0] * q0, p1[1] + n1[1] * q0], p3 = [N0[0] + n1[0] * q0, N0[1] + n1[1] * q0], shown = [strip(N0, Tg, 0x2f8f9d, 0.045, 0.13, 0.96), strip(p1, p2, 0x1f1a14, 0.05, 0.04), strip(p2, p3, 0x1f1a14, 0.05, 0.04)];
      const g2 = new THREE.Group(); if (/lighthouse/.test(to)) { const rock = K.mesh(new THREE.DodecahedronGeometry(0.75, 1), K.matt(0x7d776c)); rock.scale.set(1.15, 0.36, 0.95); rock.position.y = 0.06; g2.add(rock); for (let i = 0; i < 5; i++) { const q = K.mesh(new THREE.CylinderGeometry(0.33 - 0.035 * (i + 1), 0.33 - 0.035 * i, 0.34, 36), K.paint(i % 2 ? 0xf4f1ea : 0xc8322c)); q.position.y = 0.42 + i * 0.34; g2.add(q); } const deck = K.mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 30), K.paint(0x2c3138)), lamp = K.mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 24), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })), cap = K.mesh(new THREE.ConeGeometry(0.19, 0.18, 28), K.paint(0xc8322c)); deck.position.y = 1.96; lamp.position.y = 2.08; cap.position.y = 2.27; g2.add(deck, lamp, cap); } else { const f2 = figureOf(c, O, to, {}); f2.o.scale.multiplyScalar(1.5 / Math.max(f2.L || 1, f2.h || 1, 0.01)); g2.add(f2.o); } g2.position.set(Tg[0], 0, Tg[1]); c.add(g2);
      const f = figureOf(c, O, who, {}), g = new THREE.Group(); g.add(f.o); g.scale.setScalar(1.6 / Math.max(f.L, f.h, 0.01)); g.rotation.y = Math.atan2(-w[1], w[0]); c.add(g);
      c.live((t, done, now) => { const p = at(t); g.position.set(p[0], air ? 0.8 : 0.03, p[1]); for (const q of shown) q.visible = t >= tn - 0.02; f.step?.(clamp(t, 0, tMax) * 2); f.fly?.(now); if (f.live) f.live({ act: t > 0 && t < tMax && !sea && !air ? 'run' : 'stand', dist: clamp(t, 0, tMax) * 1.4, t, now }); });
    },
    forces: () => [],
    marks: (t) => [{ ...off(O0, Tg, 0.6 * side), label: bare(a), small: true, bare: true }, { x: O0[0] + (half[0] / hl) * 1.45, y: 0.05, z: O0[1] + (half[1] / hl) * 1.45, label: `${num(al, 1, { trim: true })}°`, small: true, bare: true }, ...(told ? [{ x: -hx + 1.3, y: 0.05, z: yN - 0.45, label: 'N', small: true, bare: true }] : []), ...(t >= tn - 0.02 ? [{ ...off(N0, Tg, 0.75 * side), label: said('d', d, u), bare: true }, { ...off(O0, N0, -0.6 * side), label: bare(s), small: true, bare: true }] : [])],
  });
}

/* ── over the edge of a table: one load along it, one hanging, let go from rest ── */
export function overTableEdge({ v, like, mover, arrowAt }) {
  const m1 = v('m1') ?? v('m', 'A'), m2 = v('m2') ?? v('m', 'B'), [T0, a, tq, s, vE, Fr] = ['T', 'a', 't', 's', 'v', 'F'].map((k) => v(k)); if (![m1, m2, T0, a, tq, s].every((q) => fin(q) && q > 0)) return null;
  const tMax = 4.6, tm = 3.4, top = 1.55, D = 0.85, r = 0.13, u = (t) => D * (clamp(t, 0, tm) / tm) ** 2, sz = (m) => 0.34 * Math.cbrt(m / Math.max(m1, m2)), k1 = sz(m1), k2 = sz(m2), xe = 0.55, X = (t) => xe - 0.45 - k1 / 2 - D + u(t), px = xe + 0.12, cy = top + k1 / 2, Y = (t) => cy - 0.42 - k2 / 2 - u(t), big = Math.max(m2 * (v('g') || 9.8), T0), len = (f) => 0.16 + (0.36 * f) / big, xh = px + r;
  return like('over-table-edge', tMax, [mover('A', '', tMax, (t) => ({ x: X(t), y: cy }), () => ({ x: 1, y: 0 }), { noPath: true, size: { lift: 0, r: 0.2, top: 0.2 } }), mover('B', '', tMax, (t) => ({ x: xh, y: Y(t) }), () => ({ x: 0, y: -1 }), { noPath: true, size: { lift: 0, r: 0.2, top: 0.2 } })], {
    backdrop: 'room', mood: 'day', ruler: false, room: { x0: -3.4, x1: 3 }, box: { xLo: -1.45, xHi: 1.75, yLo: 0, yHi: 2.35 }, cam: { fit: true, frame: 1.03, yaw: 14, pitch: 7, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c; c.add(K.bench(-2.0, xe, top, 0.8));
      const wheel = new THREE.Group(), disc = K.mesh(new THREE.CylinderGeometry(r - 0.015, r - 0.015, 0.06, 40).rotateX(Math.PI / 2), K.paint(0x2f77b5)); wheel.add(disc); for (const z of [-0.035, 0.035]) { const q = K.mesh(new THREE.TorusGeometry(r - 0.006, 0.01, 10, 48), K.M.brass); q.position.z = z; wheel.add(q); } for (let i = 0; i < 4; i++) { const q = K.mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 16).rotateX(Math.PI / 2), K.M.black); q.position.set(0.065 * Math.cos(i * 1.571), 0.065 * Math.sin(i * 1.571), 0); wheel.add(q); } const wy = cy - r; wheel.position.set(px, wy, 0); c.add(wheel);
      for (const z of [-0.07, 0.07]) { const arm = K.rounded(Math.hypot(px - xe + 0.12, wy - top + 0.04) + 0.06, 0.035, 0.014, 0.004, K.M.steel); arm.position.set((px + xe - 0.12) / 2, (wy + top - 0.04) / 2, z); arm.rotation.z = Math.atan2(wy - top + 0.04, px - xe + 0.12); c.add(arm); }
      const load = (k, col) => { const g = new THREE.Group(), b = K.rounded(k, k, k, 0.03, K.paint(col)), h = K.mesh(new THREE.TorusGeometry(0.026, 0.008, 8, 20), K.M.steel); g.add(b, h); c.add(g); return { g, h }; }, A = load(k1, 0x3f8f5a), B = load(k2, 0xc8553a); A.h.position.set(k1 / 2 + 0.02, 0, 0); A.h.rotation.y = Math.PI / 2; B.h.position.set(0, k2 / 2 + 0.02, 0);
      const cd = (w) => { const q = K.mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 8), K.M.cord); if (w) q.rotation.z = Math.PI / 2; c.add(q); return q; }, c1 = cd(true), c2 = cd(false), over = K.mesh(new THREE.TorusGeometry(r, 0.008, 8, 24, Math.PI / 2), K.M.cord); over.position.set(px, wy, 0); c.add(over); const x0 = X(0) - k1 / 2, tick = K.rounded(0.012, 0.006, 0.5, 0.002, K.paint(0x1f1a14)); tick.position.set(x0, top + 0.006, 0.1); c.add(tick); const tape = K.rounded(1, 0.006, 0.03, 0.002, K.paint(0x2f8f9d)); c.add(tape);
      c.live((t) => { const x = X(t), y = Y(t), xa = x + k1 / 2 + 0.03, ya = y + k2 / 2 + 0.03; A.g.position.set(x, cy, 0); B.g.position.set(xh, y, 0); c1.scale.y = Math.max(px - xa, 0.01); c1.position.set((px + xa) / 2, cy, 0); c2.scale.y = Math.max(wy - ya, 0.01); c2.position.set(xh, (wy + ya) / 2, 0); wheel.rotation.z = -u(t) / r; tape.scale.x = Math.max(u(t), 1e-3); tape.position.set(x0 + u(t) / 2, top + 0.008, k1 / 2 + 0.09); });
    },
    forces: (t) => { const x = X(t), y = Y(t), g = v('g') || 9.8; return [arrowAt(x + k1 / 2 + 0.03, cy + 0.02, 1, 0, Math.min(len(T0), 0.36), '', { z: 0.08 }), arrowAt(xh, y + k2 / 2 + 0.04, 0, 1, Math.min(len(T0), 0.36), said('T', T0, 'N'), { z: 0.08 }), arrowAt(xh, y - k2 / 2, 0, -1, len(m2 * g), only(m2 * g, 'N'), { z: 0.08 }), ...(Fr > 0 ? [arrowAt(x - k1 / 2, top + 0.05, -1, 0, len(Fr), said('F', Fr, 'N'), { z: 0.08 })] : []), ...(t < tm ? [arrowAt(xh + 0.42, y + 0.18, 0, -1, 0.34, said('a', a, 'm s^-2'), { z: 0.08, hue: 'acc' })] : [])]; },
    marks: (t) => [{ x: X(t), y: cy + k1 / 2 + 0.12, z: 0.1, label: only(m1, 'kg'), bare: true, small: true }, { x: X(t) + k1 / 2 + 0.26, y: cy + 0.15, z: 0.1, label: said('T', T0, 'N'), bare: true, small: true }, { x: xh - k2 / 2 - 0.2, y: Y(t), z: 0.1, label: only(m2, 'kg'), bare: true, small: true }, ...(t >= tm - 0.02 ? [{ x: X(0) - k1 / 2 + D / 2, y: top - 0.1, z: 0.45, label: said('s', s, 'm'), bare: true }, ...(vE > 0 ? [{ x: xh + 0.45, y: Y(t), z: 0.1, label: said('v', vE, 'm s^-1'), bare: true }] : [])] : [])],
  });
}

/* ── a pole stood up by two ropes from its top, one either side, pegged down: what the pair of them pull straight down the pole ── */
export function guyedPole({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [F, th, R] = ['T', 'theta', 'R'].map((q) => v(q)); if (![F, th, R].every((q) => q > 0) || !(th < 89)) return null;
  const big = /\b(?:mast|tower|aerial|flagpole)\b/.test(words), tent = /\btent\b/.test(words), H = big ? 5 : 2.1, a = th * RAD, px = Math.min(H * Math.tan(a), H * 3), al = Math.atan2(px, H), r = H * 0.014, S = H * 0.42, len = (f) => S * (0.45 + 0.75 * (f / Math.max(F, R))), tMax = 5;
  return like('guyed', tMax, [mover('A', '', tMax, () => ({ x: 0, y: 0 }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: H / 2, r: 0.1, top: H } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -px - H * 0.14, xHi: px + H * 0.14, yLo: 0, yHi: H * 1.12 }, cam: { fit: true, frame: 1.08, yaw: 10, pitch: 6, fov: 38, lookY: 0.5, lim: 80 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), wood = big ? K.paint(0xe8e6df) : K.M.darkWood;
      c.add(K.country(0, Math.max(26, px * 3), { back: Math.max(12, H * 2.6), trees: 30, seed: 53 }));
      const pole = K.mesh(new THREE.CylinderGeometry(r, r * 1.25, H, 20), wood), cap = K.mesh(new THREE.SphereGeometry(r * 1.7, 20, 14), K.M.brass || K.M.steel), foot = K.mesh(new THREE.CylinderGeometry(r * 4, r * 4.6, r * 2, 24), K.M.iron); pole.position.y = H / 2; cap.position.y = H; foot.position.y = r; c.add(pole, cap, foot);
      if (big && /flag/.test(words)) { const f = K.mesh(new THREE.PlaneGeometry(1.2, 0.7), K.matt(0xc8322c, { side: THREE.DoubleSide }), false); f.position.set(0.62, H - 0.4, -0.05); c.add(f); }
      if (tent) { const f = figureOf(c, O, 'tent'), g = new THREE.Group(); g.add(f.o); g.position.set(px * 0.35, 0, -3.1); g.rotation.y = 0.5; c.add(g); }
      for (const s of [-1, 1]) {
        const cd = K.cord(big ? 0.018 : 0.012), peg = K.mesh(new THREE.CylinderGeometry(r * 0.7, r * 0.4, H * 0.1, 12), K.M.steel); cd.set({ x: 0, y: H - r, z: 0 }, { x: s * px, y: H * 0.03, z: 0 }); peg.position.set(s * px, H * 0.03, 0); peg.rotation.z = -s * 0.5; c.add(cd.o, peg);
      }
    },
    forces: () => [...[-1, 1].map((s) => arrowAt(s * r, H, s * Math.sin(al), -Math.cos(al), len(F), said('T', F, 'N'), { z: 0.12 })), arrowAt(0, H * 0.96, 0, -1, len(R), said('R', R, 'N'), { z: 0.16 })],
    marks: () => [{ x: H * 0.17 * Math.sin(al / 2) * (th > 25 ? 1 : 2.2), y: H - H * 0.17 * Math.cos(al / 2) * (th > 25 ? 1 : 2.2), z: 0.14, label: `${n3(th)}°`, small: true, bare: true }],
  });
}
