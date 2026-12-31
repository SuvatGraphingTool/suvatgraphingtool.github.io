// stages-hand3d.js — things moved by hand: a load picked up off the floor and put on a table, a shelf, the back of a van.
// Every number written is the sketch's own (js/scene/laws.js); how long it takes them, when the question does not say, is
// chosen and not written.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';
import { roomKind } from './homes3d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (u) => { const q = clamp(u, 0, 1); return q * q * (3 - 2 * q); };
const n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true }), said = (s, x, u) => quantityText(s, x, u), INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

/** the pose that puts both hands at (x, y) — metres, from between the feet — for somebody H tall: bent at the knees and the
    back for a thing on the floor, upright for one at the chest, reaching for one overhead */
export function reachFor(x, y, H) {
  const L = 0.245 * H, Lu = 0.165 * H, Lf = 0.15 * H, low = clamp((0.62 * H - y) / (0.55 * H), 0, 1), h = 0.1 + 1.12 * low, lean = -0.04 - 0.78 * low, hip = 0.045 * H + 2 * L * Math.cos(h);
  const sx = -0.285 * H * Math.sin(lean), sy = hip + 0.285 * H * Math.cos(lean), dx = x - sx, dy = y - sy, d = clamp(Math.hypot(dx, dy), 0.06, (Lu + Lf) * 0.995), at = Math.acos(clamp((Lu * Lu + d * d - Lf * Lf) / (2 * Lu * d), -1, 1)), e = Math.PI - Math.acos(clamp((Lu * Lu + Lf * Lf - d * d) / (2 * Lu * Lf), -1, 1)), s = Math.atan2(dx, -dy) - at - lean;
  return { lean, chest: 0, head: 0.25 * low, twist: 0, hN: h, hF: h * 0.92, kN: 2 * h, kF: 1.84 * h, fN: 0, fF: 0, sN: s, sF: s, eN: e, eF: e, aN: 0.02, aF: 0.02 };
}

/* ── lifted by hand off the floor and on to something: the height it goes up is all that counts ── */
export function handLift({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const work = res?.setup === 'climb', m = v('m'), W = work ? undefined : v('W'), h = v('h'), E = work ? v('W') : v('E') ?? v('Ep'), P = v('P'), T0 = v('t'), kg = m ?? W / 9.8;
  if (!(h > 0.15 && h <= 1.85) || !(kg > 0 && kg <= 45) || !/\b(?:lift|lifts|lifted|lifting|rais(?:es?|ed|ing)|pick(?:s|ed|ing)?|puts?|putting|plac(?:es?|ed|ing)|carr(?:y|ies|ied))\b/.test(words) || /\b(?:crane|hoist|winch|pulley|rope|cable|chain|motor|machine|forklift|robot|ladder|stairs?|steps|ramp|slope|lift shaft|elevator|dumb-?bell|barbell|weightlifter|bucket|well|ant|jack|lever|spring|wall|helicopter|drone|magnet)\b/.test(words) || /\b(?:a|the) lift\b/.test(words)) return null;
  // (what is lifted: the thing it is about, unless that is whoever lifts it)
  const WHO = /\b(?:person|man|woman|child|boy|girl|student|worker|librarian|waiter|farmer|builder|porter|diver|climber|car|lift|particle)$/, told = [...words.matchAll(/\b(?:lifts?|lifted|lifting|raises?|raising|picks?(?: up)?|puts?|putting|places?|placing|carr(?:y|ies))\s+(?:an?|the|her|his|their)\s+(?:[\d.]+ ?k?[gn]\s+)?((?:[a-z-]+\s+){0,2}?[a-z-]+)(?=\s+(?:of|on|onto|from|up|with|weighing|[\d.]|to|off|above|through|in)\b|[,.])/g)].map((m) => m[1]).find((n) => !WHO.test(n)), own = String(things[0]?.is || 'box'), noun = WHO.test(own) ? told : own; if (!noun) return null;
  const hook = /\b(?:hook|peg|coat ?(?:stand|rack))\b/.test(words), shelf = /\b(?:shelf|shelves|rack|cupboard|bookcase|locker)\b/.test(words), H = 1.76, t0 = 1.0, up = T0 > 0 ? clamp(T0, 1.2, 5) : 2, t1 = t0 + up, t2 = t1 + 0.8, tMax = t2 + 1.0, sz = { w: 0.34, h: 0.3 }, xF = 0.42, xT = 0.86;
  const yAt = (t) => (h + 0.045) * ease((t - t0) / up) - 0.045 * ease((t - t2 + 0.25) / 0.25), xAt = (t) => xF + (xT - xF) * ease((t - t1 + 0.1) / 0.75), big = Math.max(W || kg * 9.8, 1), end = h + 0.02;
  return like('hand-lift', tMax, [mover('A', '', tMax, (t) => ({ x: xAt(t), y: yAt(t) }), (t) => ({ x: 0, y: t > t0 && t < t1 ? h / up : 0 }), { size: { lift: 0.15, r: 0.17, top: 0.3 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { home: roomKind(words) === 'living' ? 'kitchen' : roomKind(words), x0: -2.6, x1: 2.9, back: -2.2, front: 4, h: 2.7, stand: null }, box: { xLo: -0.95, xHi: 1.75, yLo: 0, yHi: Math.max(2.05, h + 0.7) }, cam: { fit: true, frame: 1.08, yaw: 16, pitch: 8, fov: 36, lookY: 0.48, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), wood = K.matt(0xb98454, { roughness: 0.6 }), dark = K.matt(0x7c5232, { roughness: 0.6 }), put = (w, hh, d, x, y, z, mt, r = 0.01) => { const q = K.rounded(w, hh, d, r, mt); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; c.add(q); return q; };
      // what it is put on: a table with four legs, or a shelf in its uprights
      const xc = xT + 0.22, wd = 0.9; if (hook) { put(1.0, 0.16, 0.03, xT, h + 0.42, -0.24, wood); for (const x of [-0.34, 0, 0.34]) { const q = K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 14).rotateX(Math.PI / 2), K.M.steel); q.position.set(xT + x, h + 0.42, -0.14); c.add(q); } for (const x of [-0.46, 0.46]) put(0.05, h + 0.5, 0.05, xT + x, (h + 0.5) / 2, -0.27, dark); } else if (shelf) { for (const x of [xc - wd / 2 + 0.02, xc + wd / 2 - 0.02]) put(0.04, Math.max(1.95, h + 0.55), 0.5, x + 0.0, Math.max(1.95, h + 0.55) / 2, -0.1, dark); for (const y of [h, ...[0.12, 0.55, 1.0, 1.45, 1.9].filter((q) => Math.abs(q - h) > 0.4 && q < Math.max(1.95, h + 0.55))]) put(wd - 0.06, 0.035, 0.48, xc, y - 0.0175, -0.1, wood); }
      else { put(wd, 0.045, 0.74, xc, h - 0.0225, -0.06, wood, 0.012); if (h > 0.3) { put(wd - 0.12, 0.07, 0.62, xc, h - 0.08, -0.06, dark, 0.006); for (const sx of [-1, 1]) for (const z of [-0.36, 0.24]) put(0.055, h - 0.04, 0.055, xc + sx * (wd / 2 - 0.05), (h - 0.04) / 2, z, dark, 0.008); } }
      const f = figureOf(c, O, noun, { kg }), g = new THREE.Group(), k = clamp(0.36 / Math.max(f.L, 0.02), 0.35, 1.15), kk = f.L > 0.4 ? k : f.L < 0.16 ? Math.min(0.16 / f.L, 1.6) : 1; f.o.scale.multiplyScalar(kk); sz.w = f.L * kk; sz.h = f.h * kk; g.add(f.o); c.add(g);
      const p = figureOf(c, O, (words.match(/\b(boy|girl|woman|man|student|worker|waiter|chef|gardener|farmer|child|nurse|builder|porter)\b/) || ['person'])[0]), R = p.h || H; c.add(p.o);
      c.live((t, d, now) => {
        const x = xAt(t), y = yAt(t); g.position.set(x, y, 0);
        // (they step in with it as it goes across; the hands on its near side, a little below its middle; away once it is down)
        const step = (xT - xF) * 0.55 * ease((t - t1 + 0.1) / 0.75), let0 = ease((t - t2 - 0.1) / 0.6), at = [x - step + 0.12 - Math.min(sz.w * 0.35, 0.12), y + Math.max(0.05, sz.h * 0.4)], idle = [0.12, 0.44 * R], q = ease(t / (t0 - 0.15)), from = [0.16, 0.5 * R], hx = t < t0 ? from[0] + (at[0] - from[0]) * q : at[0] + (idle[0] - at[0]) * let0, hy = t < t0 ? from[1] + (at[1] - from[1]) * q : at[1] + (idle[1] - at[1]) * let0;
        p.o.position.x = -0.12 + step; p.live?.({ act: 'stand', now, pose: reachFor(hx, hy, R) });
      });
    },
    forces: (t) => { const x = xAt(t), y = yAt(t) + sz.h / 2; return [arrowAt(x, y, 0, -1, 0.42 + 0.1 * Math.min(1, (W || 0) / big), fin(W) ? said('W', W, 'N') : 'weight', { z: 0.3 })]; },
    marks: (t) => [{ x: 1.62, y: h, z: 0.2, label: T`${n3(h)} [m]`, small: true }, { x: 1.62, y: 0.02, z: 0.2, label: 'the floor', small: true }, ...(t > t2 ? [{ x: 0.62, y: end + sz.h + 0.28, z: 0.2, label: fin(E) ? said('E', E, 'J') : fin(P) ? said('P', P, 'W') : '', bare: true }].filter((q) => q.label) : [])],
  });
}
