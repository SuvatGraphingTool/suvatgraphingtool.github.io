// stages-hand3d.js — things moved by hand: a load picked up off the floor and put on a table, a shelf, the back of a van.
// Every number written is the sketch's own (js/scene/laws.js); how long it takes them, when the question does not say, is
// chosen and not written.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';
import { roomKind } from './homes3d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (u) => { const q = clamp(u, 0, 1); return q * q * (3 - 2 * q); };
const n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true }), said = (s, x, u) => quantityText(s, x, u), INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

/* ── comes down on something and goes up again: the push of it while they touch ── */
export function landsLeaves(X) {
  const { res, words, things, v, like, mover, arrowAt, figureOf, makeObjects } = X, m = v('m'), u = v('u'), w = v('v'), T0 = v('t'), R = v('R'), Fn = v('F'), I = v('I'); if (![m, u, w].every((q) => q > 0)) return null;
  const tramp = /\btrampolin\w*\b/.test(words), g = v('g') || 9.8, H = tramp ? 0.95 : 1.15, a = 0.85, tc = T0 > 0 ? clamp(T0, tramp ? 0.4 : 0.18, 0.9) : tramp ? 0.5 : 0.2, r2 = Math.min((w / u) ** 2, 1.25), b = a * Math.sqrt(r2), hold = 1.1, tMax = a + tc + hold + b, deep = tramp ? 0.42 : 0;
  // (held at its lowest for a moment, so the push on it can be read)
  const q = (t) => (t < a ? 0 : t < a + tc / 2 ? (t - a) / tc : t < a + tc / 2 + hold ? 0.5 : Math.min(1, (t - a - hold) / tc)), touch = (t) => t >= a && t <= a + tc + hold, y = (t) => (t < a ? H * (1 - (Math.max(0, t) / a) ** 2) : touch(t) ? -deep * Math.sin(Math.PI * q(t)) : H * r2 * (1 - (1 - clamp((t - a - tc - hold) / b, 0, 1)) ** 2)), low = (t) => t > a + tc * 0.35 && t < a + tc * 0.65 + hold;
  const big = Math.max(R || 0, Fn || 0, m * g), noun = String(things[0]?.is || 'ball'), label = R > 0 && !(res?.answers || []).every((k) => k.ask?.sym === 'F') ? said('R', R, 'N') : Fn > 0 ? said('F', Fn, 'N') : said('I', I, 'N s'); let tall = 1.8, mid = 0.9, x0 = 0.4, base = 0;
  const forces = (t) => { const Y = base + y(t); return low(t) ? [arrowAt(-x0, Y, 0, 1, 1.05, label, { z: 0.45 }), ...(R > 0 || Fn > 0 ? [arrowAt(x0, tall > 1 ? Y + mid : Y + Math.max(0.55, clamp((1.05 * m * g) / big, 0.16, 1) + 0.1), 0, -1, clamp((1.05 * m * g) / big, 0.16, 1), T`${n3(m * g)} [N]`, { z: 0.45 })] : [])] : t < a ? [arrowAt(x0, Y + mid, 0, -1, 0.7, said('u', u, 'm s^-1'), { z: 0.4, hue: 'vel' })] : touch(t) ? [] : [arrowAt(x0, Y + mid, 0, 1, 0.7 * clamp(w / u, 0.4, 1.3), said('v', w, 'm s^-1'), { z: 0.4, hue: 'vel' })]; };
  const marks = (t) => (T0 > 0 && low(t) ? [{ x: tramp ? 1.5 : 0.95, y: base + (tramp ? 0.5 : 0.75), z: 0.3, label: T`${'touching for'} ${n3(T0)} [s]`, bare: true }] : []);
  if (tramp) { const out = X.onTrampoline({ ...X, things: [{ ...things[0], is: /^(?:trampolinist|trampoline|bed)$/.test(noun) ? 'gymnast' : noun }], v: (s) => (s === 'W' ? m * g : s === 'N' ? undefined : v(s)), words: `${words} trampoline`, hop: { y, dip: (t) => (touch(t) ? Math.max(0.02, deep * Math.sin(Math.PI * q(t))) : 0.02), tMax, top: H + 0.1 } }); if (!out) return null; base = 0.95; mid = 0.95; out.scene.forces = forces; out.scene.marks = marks; out.scene.ink ||= INK; return out; }
  const hall = /\b(?:floor|mat|gym\w*|court|classroom|kitchen)\b/.test(words);
  return like('lands-leaves', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), (t) => ({ x: 0, y: t < a ? (-u * t) / a : touch(t) ? 0 : w * (1 - (t - a - tc - hold) / b) }), { noPath: true, size: { lift: 0.2, r: 0.2, top: 0.4 } })], {
    backdrop: hall ? 'room' : 'field', mood: 'day', ruler: false, ink: INK, ...(hall ? { room: { home: 'hall', x0: -4, x1: 4, back: -3, front: 4, h: 4, stand: null } } : {}), box: { xLo: -1.3, xHi: 1.6, yLo: 0, yHi: H * Math.max(1, r2) + (/man|person|gymnast|boy|girl|child|athlete|dancer/.test(noun) ? 1.9 : 0.75) }, cam: { fit: true, frame: 1.06, yaw: 14, pitch: 7, fov: 36, lookY: 0.46, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, noun, { kg: m }), k = f.person ? 1 : clamp(0.34 / Math.max(f.h, f.L, 1e-3), 0.05, 6), g0 = new THREE.Group(); f.o.scale.multiplyScalar(k); g0.add(f.o); c.add(g0); tall = f.h * k; mid = tall * 0.5; x0 = f.person ? 0.38 : 0.34; if (!hall) c.add(K.country(0, 26, { back: 12, trees: 32, seed: 71 }));
      c.live((t, d, now) => { const sq = touch(t) ? Math.sin(Math.PI * q(t)) : 0; g0.position.y = y(t); if (f.person) f.live?.({ act: 'stand', now, pose: { hN: 0.1 + 0.9 * sq, hF: 0.1 + 0.8 * sq, kN: 0.12 + 1.7 * sq, kF: 0.12 + 1.55 * sq, lean: -0.05 - 0.35 * sq, sN: 0.4 + 0.7 * sq, sF: 0.4 + 0.7 * sq, eN: 0.4, eF: 0.4, aN: 0.25, aF: 0.25 } }); else g0.scale.set(1 + 0.14 * sq, 1 - 0.22 * sq, 1 + 0.14 * sq); });
    }, forces, marks,
  });
}

/* ── a pendulum in small swings: there and back, timed ── */
export function pendulumSwing({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const L = v('L'), g = v('gf') ?? v('g') ?? 9.8; if (!(L > 0)) return null; const T0 = 2 * Math.PI * Math.sqrt(L / g), n = v('n'), all = v('t'), l = clamp(L, 0.55, 3.4), k = l / L, noun = String(things[0]?.is || 'bob'), kid = /child|boy|girl|man|woman|person|toddler|tarzan/.test(noun), th0 = kid ? 0.3 : 0.17, tMax = T0 * (T0 > 4 ? 2 : T0 > 1.6 ? 3 : 5), small = !kid && L <= 1.3, base = kid ? 0.42 : small ? 1.06 : 0.5, Y = l + base, at = (t) => { const q = th0 * Math.cos((2 * Math.PI * clamp(t, 0, tMax)) / T0); return { x: l * Math.sin(q), y: Y - l * Math.cos(q), q }; }, half = kid ? 0.95 : small ? 0.42 : clamp(l * 0.3, 0.34, 0.95), world = /\b(moon|mars)\b/.exec(words)?.[1], out = kid || world;
  return like('pendulum', tMax, [mover('A', '', tMax, at, (t) => { const w = (2 * Math.PI) / T0, q = at(t).q, dq = -th0 * w * Math.sin(w * t); return { x: (l * Math.cos(q) * dq) / k, y: (l * Math.sin(q) * dq) / k }; }, { noPath: true, size: { lift: 0, r: 0.12, top: 0.12 } })], {
    backdrop: out ? 'field' : 'room', mood: world || 'day', ...(world ? { ground: world === 'moon' ? '#a3a6ac' : '#b5683f' } : {}), ruler: false, ...(world === 'moon' ? { ink: { text: '#ffffff', halo: 'rgba(8,12,24,0.85)' } } : { ink: INK }), ...(out ? {} : { room: { home: 'classroom', x0: -3, x1: 3, back: -2.2, front: 4, h: small ? 2.9 : Y + 0.02, stand: null } }), box: { xLo: small ? -0.42 : -half - 0.55, xHi: small ? 0.72 : half + 0.75, yLo: small ? 0.8 : 0, yHi: Y + (small ? 0.12 : 0.05) }, cam: { fit: true, frame: kid ? 1.3 : small ? 1.14 : 1.1, yaw: 16, pitch: small ? 8 : 4, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), wood = K.matt(kid ? 0xc4472f : 0x8a5a34, { roughness: 0.55 }), thin = kid ? 0.012 : 0.006;
      if (kid) { const D = 0.85, top = Y + 0.02; for (const z of [-D, D]) for (const s of [-1, 1]) { const x = s * half, len = Math.hypot(x, top), leg = K.mesh(new THREE.CylinderGeometry(0.03, 0.036, len, 18), wood); leg.position.set(x / 2, top / 2, z); leg.rotation.z = Math.atan2(x, top); leg.castShadow = true; c.add(leg); } const bar = K.mesh(new THREE.CylinderGeometry(0.032, 0.032, 2 * D + 0.16, 20).rotateX(Math.PI / 2), K.M.steel); bar.position.set(0, Y, 0); c.add(bar); }
      else if (small) {
        // a clamp stand on the bench, its arm out over the swing
        const top = 0.92, zs = -0.26, pole = K.mesh(new THREE.CylinderGeometry(0.011, 0.011, Y - top + 0.12, 18), K.M.steel), foot = K.rounded(0.2, 0.024, 0.3, 0.01, K.M.iron), arm = K.mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 14).rotateX(Math.PI / 2), K.M.steel), boss = K.rounded(0.05, 0.05, 0.05, 0.01, K.M.iron), jaw = K.rounded(0.045, 0.035, 0.05, 0.008, K.matt(0xb98454)); c.add(K.bench(-1.5, 1.6, top, 0.9)); pole.position.set(0, (Y + top + 0.12) / 2, zs); foot.position.set(0, top + 0.012, zs + 0.06); arm.position.set(0, Y + 0.012, zs + 0.13); boss.position.set(0, Y + 0.012, zs); jaw.position.set(0, Y + 0.012, 0); c.add(pole, foot, arm, boss, jaw);
        const clock = K.mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.022, 40), K.M.steel), face = K.mesh(new THREE.CircleGeometry(0.046, 40).rotateX(-Math.PI / 2), K.matt(0xf7f4ea)), hand = K.mesh(new THREE.BoxGeometry(0.004, 0.003, 0.04).translate(0, 0, -0.018), K.matt(0xc8322c), false); for (const q of [clock, face, hand]) { q.position.set(0.36, top + (q === clock ? 0.011 : q === face ? 0.0235 : 0.026), 0.24); c.add(q); } c.live((t) => { hand.rotation.y = -(2 * Math.PI * t) / 60 * 6; });
      } else { const plate = K.mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 32), K.M.steel), eye = K.mesh(new THREE.TorusGeometry(0.03, 0.008, 12, 24), K.M.steel); plate.position.set(0, Y - 0.01, 0); eye.position.set(0, Y - 0.05, 0); c.add(plate, eye); }
      const g0 = new THREE.Group(); g0.position.set(0, Y, 0); c.add(g0); const zs = kid ? [-0.24, 0.24] : [0]; for (const z of zs) { const s = K.mesh(new THREE.CylinderGeometry(thin, thin, l, 10), kid ? K.M.steel : K.matt(0x4a4f55)); s.position.set(0, -l / 2, z); g0.add(s); }
      let f; if (kid) { const seat = K.rounded(0.2, 0.035, 0.54, 0.012, K.matt(0x2f6f8f)); seat.position.y = -l; g0.add(seat); f = figureOf(c, O, noun); const h = f.h || 1.2; f.o.position.set(0.25, -l - 0.42 * h + 0.26, 0); g0.add(f.o); }
      else if (/^(?:bob|ball|sphere)$/.test(noun)) { const b = K.mesh(new THREE.SphereGeometry(small ? 0.045 : 0.11, 40, 28), K.matt(0xc9a23a, { roughness: 0.25, metalness: 0.75 })); b.position.y = -l; g0.add(b); } else { f = figureOf(c, O, noun); const s = (small ? 0.12 : 0.34) / Math.max(f.h, f.L, 1e-3); f.o.scale.multiplyScalar(s); f.o.position.y = -l - f.h * s; g0.add(f.o); f = null; }
      // (where it hangs when it is still)
      for (let i = 0; i < Math.floor(l / 0.12); i++) { const d = K.mesh(new THREE.BoxGeometry(0.006, 0.06, 0.006), K.matt(0x7a8088), false); d.position.set(0, Y - 0.05 - i * 0.12, -0.02); c.add(d); }
      c.live((t, d, now) => { const q = at(t).q; g0.rotation.z = q; if (kid && f?.live) { const w = Math.sin((2 * Math.PI * t) / T0); f.live({ act: 'sit', now, pose: { hN: 1.5, hF: 1.5, kN: 0.9 - 0.7 * w, kF: 0.9 - 0.7 * w, lean: -0.1 - 0.14 * w, sN: 1.7, sF: 1.7, eN: 0.7, eF: 0.7, aN: 0.12, aF: 0.12, gN: 1, gF: 1 } }); } });
    },
    forces: (t) => { const p = at(t), a = kid ? 0.62 : small ? 0.17 : 0.5; return [arrowAt(p.x, p.y, 0, -1, a, 'weight', { z: 0.12 }), arrowAt(p.x - 0.02 * Math.sin(p.q), p.y + (kid ? 0.95 : 0.06) * Math.cos(p.q), -Math.sin(p.q), Math.cos(p.q), a, 'tension', { z: 0.12 })]; },
    marks: (t) => { const p = at(t), done = Math.floor(t / T0 + 1e-6), low = { x: small ? 0.4 : half + 0.2, y: small ? 0.92 + l * 0.62 : Y * 0.42, z: 0 }, gap = small ? 0.1 : 0.1 * Y; return [{ x: p.x / 2 + 0.06, y: (Y + p.y) / 2, z: 0.05, label: said('L', L, 'm'), bare: true }, { ...low, label: done ? `${said('T', T0, 's')} ${'there and back'}` : 'there and back', bare: true }, ...(t >= tMax - 1e-6 && n > 0 && all > 0 ? [{ ...low, y: low.y - gap, label: `${n3(n)} in ${said('', all, 's').replace(/^[^\d]*/, '')}`, bare: true }] : [])]; },
  });
}

/* ── somebody stood on another world, and what they weigh there ── */
export function weighedOn({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const m = v('m'), W = v('W'), g = v('g') ?? res?.sketch?.g, on = /\b(moon|mars)\b/.exec(words)?.[1]; if (!on || !(m > 0) || !(W > 0)) return null;
  const own = String(things[0]?.is || 'person'), who = /^(?:person|man|woman|student|boy|girl|child|adult|scientist|explorer)$/.test(own) ? 'astronaut' : own, tMax = 5, asked = (res.answers || []).some((a) => a.ask?.sym === 'W'), sz = { h: 1.8, w: 0.6 };
  return like('weighed-on', tMax, [mover('A', '', tMax, () => ({ x: 0, y: 0 }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0.9, r: 0.3, top: 1.8 } })], {
    backdrop: 'field', mood: on, ground: on === 'moon' ? '#a3a6ac' : '#b5683f', ruler: false, ...(on === 'moon' ? { ink: { text: '#ffffff', halo: 'rgba(8,12,24,0.85)' } } : { ink: INK }), box: { xLo: -1.9, xHi: 1.9, yLo: -0.25, yHi: 2.4 }, cam: { fit: true, frame: 1.1, yaw: 14, pitch: 5, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, who, { kg: m }), k = f.person || who === 'astronaut' ? 1.8 / Math.max(f.h, 1e-3) : clamp(1.1 / Math.max(f.h, f.L), 0.2, 6); f.o.scale.multiplyScalar(k); sz.h = f.h * k; sz.w = f.L * k; f.o.rotation.y = f.person || who === 'astronaut' ? -0.9 : 0; f.o.position.y = 0.01; c.add(f.o); if (f.live) c.live((t, d, now) => f.live({ act: 'stand', now }));
    },
    forces: (t) => [arrowAt(0.12 + sz.w * 0.2, sz.h * 0.55, 0, -1, Math.max(0.9, sz.h * 0.6), !asked || t > 0.9 ? said('W', W, 'N') : 'W', { z: 0.6 })],
    marks: () => [{ x: 0, y: sz.h + 0.2, z: 0, label: said('', m, 'kg').replace(/^[^\d]*/, ''), bare: true }, ...(g > 0 ? [{ x: -1.25, y: 1.25, z: 0, label: said('g', g, 'N kg^-1'), bare: true }] : [])],
  });
}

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
