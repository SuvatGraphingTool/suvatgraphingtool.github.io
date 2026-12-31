// stages-slant3d.js — a steady speed along a straight line that slopes: a submarine diving, an aeroplane climbing, a bird
// gliding down. The slope is drawn at its own angle, and the way across and the way up (or down) grow with it as it goes.
// Every number shown is the sketch's (js/scene/setups-short.js, on_a_slant).

import { T, num } from '../notation.js';
import { quantityText as said } from './sketch2d.js';
import { seaAround } from './stages3d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true });

export function onASlant({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const th = v('theta'), sp = v('v'), h = v('h'), x = v('x'), d = v('d'); if (![th, sp, h, x, d].every(fin) || !(th > 0 && th < 90)) return null;
  const down = /\b(?:div(?:es?|ing)|descend\w*|glid(?:es?|ing) down\w*|downwards?|below the horizontal|sinks?|swoops?|comes? (?:in to|down))\b/.test(words), sea = /\b(?:submarine|whale|dolphin|turtle|shark|seal|penguin|diver|fish|otter|torpedo|underwater)\b/.test(words) && !/\b(?:sky|plane|aircraft)/.test(words), sg = down ? -1 : 1, is = things[0]?.is || 'aeroplane';
  const c = Math.cos((th * Math.PI) / 180), s = Math.sin((th * Math.PI) / 180), S = Math.min(10.5 / Math.max(c, 1e-6), 6 / Math.max(s, 1e-6)), W = S * c, H = S * s, L = clamp(S * 0.2, 1.1, 2.1), tMax = 7, tm = 6.2, acc = v('a') || 0, tt = v('t'), k = (t) => { const f = clamp(t, 0, tm) / tm; return acc > 0 && tt > 0 ? ((sp - acc * tt) * f * tt + 0.5 * acc * (f * tt) ** 2) / d : f; }, now3 = (t) => (acc > 0 && tt > 0 ? sp - acc * tt * (1 - clamp(t, 0, tm) / tm) : sp);
  const lo = sea ? 1.1 : 0.9, y0 = down ? lo + H : lo, x0 = -W / 2, at = (t) => ({ x: x0 + W * k(t), y: y0 + sg * H * k(t) }), top = lo + H + (sea ? (down ? 0.35 : 0.75 + L * 0.5 * s) : 0);
  const given = (q) => (res.values || []).some((e) => e.sym === q && e.given), asked = (q) => (res.answers || []).some((e) => (e.ask?.sym ?? e.sym) === q), show = (q) => given(q) || asked(q);
  return like('on-a-slant', tMax, [mover('A', '', tMax, at, (t) => ({ x: now3(t) * c, y: sg * now3(t) * s }), { size: { lift: 0, r: L / 2, top: L * 0.3 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: x0 - L * 0.7, xHi: x0 + W + L * 0.9 + 0.9, yLo: 0, yHi: top + (sea ? 0.35 : 0.9) }, cam: { fit: true, frame: 1.16, lean: 0, yaw: 8, pitch: sea ? 3 : 5, fov: 36, lookY: 0.5, lim: sea ? 26 : 60 },
    build(c3) {
      const { P: K, THREE } = c3, O = makeObjects(THREE, c3.TEX), rnd = K.rng(41); if (sea) seaAround(c3, { top, R: (a, b) => a + rnd() * (b - a) });
      const g = new THREE.Group(), wing = /^(?:eagle|hawk|falcon|vulture)$/.test(is) ? 'flying eagle' : /^(?:seagull|gull|albatross|swan|goose)$/.test(is) ? 'flying gull' : /^(?:bird|pigeon|owl|parrot|duck)$/.test(is) ? 'flying bird' : is, f = figureOf(c3, O, wing), q = L / Math.max(f.person ? f.h : f.L, 1e-4); f.o.scale.multiplyScalar(q);
      if (f.person) { f.o.rotation.z = -Math.PI / 2; f.o.position.x = -L / 2; } else f.o.position.y = (-f.h * q) / 2; g.add(f.o); g.rotation.z = sg * Math.asin(s); c3.add(g);
      const bub = sea ? Array.from({ length: 22 }, (_, i) => { const m = K.mesh(new THREE.SphereGeometry(0.03 + 0.012 * (i % 4), 12, 9), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.5 }), false); c3.add(m); return m; }) : [];
      c3.live((t, done, now) => { const p = at(t); g.position.set(p.x, p.y, 0); f.live?.({ act: f.person ? 'stand' : 'fly', now, t, ...(f.person ? { pose: { sN: 2.9, sF: 2.9, eN: 0.1, eF: 0.1, hN: 0.2 * Math.sin(t * 6), hF: -0.2 * Math.sin(t * 6), kN: 0.15, kF: 0.15, lean: 0 } } : {}) });
        bub.forEach((m, i) => { const born = (i / 22) * tm, u = t - born, b = at(born); m.visible = u > 0 && u < 1.6; m.position.set(b.x - (L / 2) * c, b.y - sg * (L / 2) * s + 0.5 * u, 0.1 * Math.sin(i * 2.3)); }); });
    },
    forces: (t) => { const p = at(t), w = p.x - x0, r = Math.abs(p.y - y0), end = t >= tm - 1e-6, z = 0.02; return [...(w > 0.8 ? [arrowAt(x0, y0, c, sg * s, Math.max(Math.hypot(w, r) - L / 2 - 0.1, 0.1), '', { z, hue: 'disp' })] : []), arrowAt(p.x + (L / 2 + 0.1) * c, p.y + sg * (L / 2 + 0.1) * s, c, sg * s, 1.15 * Math.max(0.2, now3(t) / sp), acc > 0 && !end ? T`${num(now3(t), 1)} [m s^-1]` : said('v', sp, 'm s^-1'), { z, hue: 'vel' }), ...(acc > 0 ? [arrowAt(p.x - (L * 0.3) * c - sg * -0.75 * s, p.y - sg * (L * 0.3) * s + 0.75 * c, c, sg * s, 0.9, T`a = ${n3(acc)} [m s^-2]`, { z, hue: 'acc' })] : []), ...(r > 0.3 && show('h') ? [arrowAt(p.x, y0, 0, sg, Math.max(r - L * 0.16, 0.2), '', { z, hue: 'disp' })] : []), ...(w > 0.5 && (show('x') || show('h')) ? [arrowAt(x0, y0, 1, 0, w, end && show('x') ? said('x', x, 'm') : '', { z, hue: 'disp' })] : [])]; },
    marks: (t) => { const p = at(t), r = Math.abs(p.y - y0), end = t >= tm - 1e-6; return [...((r > 0.5 || (end && r > 0.1)) && show('h') ? [{ x: p.x, y: (y0 + p.y) / 2, z: 0.02, label: end ? said('h', h, 'm') : 'h', small: true }] : []), { x: x0 + 1.5 * Math.cos((th * Math.PI) / 360), y: y0 + sg * 1.5 * Math.sin((th * Math.PI) / 360), z: 0, label: `${n3(th)}°`, bare: true }, ...(show('d') && end ? [{ x: x0 + W * 0.45, y: y0 + sg * H * 0.45, z: 0, label: T`d = ${n3(d)} [m]`, small: true }] : [])]; },
  });
}

/* ── a load on a tray, lifted by somebody holding it out in front: what the tray pushes up with, and the weight ── */
export function onATray({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const m = v('m'), R = v('R'), W = v('W'), a = v('a') || 0; if (![m, R, W].every((x) => fin(x) && x > 0)) return null;
  const is = things[0]?.is || 'box', under = things[1]?.is || 'tray', who = /\b(waiter|waitress|chef|butler|man|woman|boy|girl|student|robot|giant)\b/.exec(words)?.[1] || 'person', flat = /tray|plate|board|shelf|platform|pallet|plank|table/.test(under), tMax = 5, sg = Math.sign(a), rise = (t) => { const u = clamp(t, 0, tMax) / tMax; return a === 0 ? 0.04 * u : 0.42 * u * u; }, Y = (t) => (sg < 0 ? 1.5 - rise(t) : 1.02 + rise(t)), big = Math.max(R, W), X = 0.62;
  const hB = 0.34;
  return like('on-a-tray', tMax, [mover('A', '', tMax, (t) => ({ x: X, y: Y(t) + 0.05 }), () => ({ x: 0, y: sg }), { noPath: true, size: { lift: hB / 2, r: 0.2, top: hB } })], {
    backdrop: 'room', mood: 'day', ruler: false, room: { x0: -2.4, x1: 2.8, home: /waiter|chef|butler|kitchen|restaurant/.test(words) ? 'kitchen' : 'living' }, box: { xLo: -0.65, xHi: 1.6, yLo: 0, yHi: 2.75 }, cam: { fit: true, frame: 1.05, yaw: 16, pitch: 6, fov: 36, lookY: 0.5, lim: 40 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), p = figureOf(c, O, who), g = new THREE.Group(); p.o.position.x = 0; c.add(p.o);
      if (flat) { const top = K.rounded(0.62, 0.025, 0.44, 0.012, /tray|plate/.test(under) ? K.M.steel : K.M.oak || K.M.darkWood); top.position.y = 0.035; g.add(top); for (const z of [-0.225, 0.225]) { const e = K.rounded(0.62, 0.045, 0.014, 0.006, K.M.steel); e.position.set(0, 0.05, z); g.add(e); } } else { const u = figureOf(c, O, under), s = 0.5 / Math.max(u.L, u.h, 1e-4); u.o.scale.multiplyScalar(s); g.add(u.o); }
      const f = figureOf(c, O, is, { kg: m }), s = Math.min(hB / Math.max(f.h, 1e-4), 0.46 / Math.max(f.L, 1e-4)); f.o.scale.multiplyScalar(s); f.o.position.y = 0.05; g.add(f.o); c.add(g);
      c.live((t, done, now) => { g.position.set(X, Y(t), 0); const e = clamp((Y(t) - 1.02) / 0.48, 0, 1); p.live?.({ act: 'stand', now, pose: { sN: 1.15 + 0.32 * e, sF: 1.15 + 0.32 * e, eN: 0.42 - 0.2 * e, eF: 0.42 - 0.2 * e, aN: 0.1, aF: 0.1, hN: 0.04, hF: -0.04, kN: 0.05, kF: 0.05, lean: -0.03, head: 0.05 } }); });
    },
    forces: (t) => [arrowAt(X, Y(t) + hB + 0.06, 0, 1, (0.75 * R) / big, said('R', R, 'N'), { z: 0.05 }), arrowAt(X, Y(t) - 0.02, 0, -1, (0.75 * W) / big, said('W', W, 'N'), { z: 0.3 }), ...(Math.abs(a) > 1e-9 ? [arrowAt(X + 0.62, Y(t) + 0.1, 0, sg, 0.45, T`a = ${n3(Math.abs(a))} [m s^-2]`, { z: 0.05, hue: 'acc' })] : [])],
    marks: (t) => [{ x: X + 0.3, y: Y(t) + hB * 0.6, z: 0.2, label: T`${n3(m)} [kg]`, small: true }],
  });
}

/* ── up a rope from a timber frame, hand over hand: how high, and the weight lifted all that way ── */
export function upRope({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const h = v('h'), T0 = v('t'), m = v('m'), W = m > 0 ? m * (v('g') || 9.8) : undefined; if (!/\bclimb\w*\b[^.]*\brope\b/.test(words) || /\bladder|crane|winch|mountain|cliff|rock face\b/.test(words) || !(h > 0)) return null;
  const H = clamp(h, 2.2, 7.5), tMax = clamp(T0 > 0 ? T0 : h / 0.8, 3, 9), y = (t) => 0.15 + (H * clamp(t, 0, tMax)) / tMax, top = H + 2.75, half = 1.6 + H * 0.24, noun = things[0]?.is && !/^(?:load|box|crate|block)$/.test(things[0].is) ? things[0].is : /\b(girl|boy|woman|man|child|gymnast|soldier|student|firefighter|sailor|monkey|pirate)\b/.exec(words)?.[1] || 'person';
  return like('up-rope', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), () => ({ x: 0, y: H / tMax }), { noPath: true, size: { lift: 0.9, r: 0.4, top: 1.8 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -half - 0.2, xHi: half + 0.2, yLo: 0, yHi: top + 0.3 }, cam: { fit: true, frame: 1.16, lean: 0, yaw: 18, pitch: 3, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rope = K.mesh(new THREE.CylinderGeometry(0.022, 0.022, top - 0.3, 14), K.M.cord), oak = K.matt(0x9a6b3f, { roughness: 0.9 }), beam = K.rounded(half * 2 + 0.5, 0.2, 0.2, 0.02, oak), knot = K.mesh(new THREE.SphereGeometry(0.055, 16, 12), K.M.cord), mat = K.rounded(1.9, 0.16, 1.5, 0.05, K.matt(0x2f77c0, { roughness: 0.8 })); rope.position.set(0.2, 0.3 + (top - 0.3) / 2, 0); beam.position.set(0, top + 0.06, 0); knot.position.set(0.2, 0.32, 0); mat.position.set(0.1, 0.08, 0); c.add(rope, beam, knot, mat, K.country(0, 30, { back: 14, trees: 30, seed: 57 })); for (const s of [-1, 1]) { for (const z of [-0.8, 0.8]) { const p = K.rounded(0.16, Math.hypot(top, 0.8), 0.16, 0.02, oak); p.position.set(s * half, top / 2, z / 2); p.rotation.x = -Math.atan2(z, top); c.add(p); } const b = K.rounded(0.12, 0.12, 1.1, 0.02, oak); b.position.set(s * half, top * 0.32, 0); c.add(b); }
      const f0 = figureOf(c, O, noun), f = f0.person ? f0 : figureOf(c, O, 'person'), g = new THREE.Group(); g.add(f.o); c.add(g);
      c.live((t, d, now) => { const s = Math.sin(y(t) * 5), on = t >= tMax ? 0 : 1; g.position.set(0, y(t), 0); f.live?.({ act: 'stand', now, pose: { sN: 2.62 + 0.28 * s * on, sF: 2.62 - 0.28 * s * on, eN: 0.45 - 0.3 * s * on, eF: 0.45 + 0.3 * s * on, aN: 0.04, aF: 0.04, gN: 1, gF: 1, hN: 0.75 + 0.2 * s * on, hF: 0.75 - 0.2 * s * on, kN: 1.0, kF: 1.0, lean: -0.05, head: -0.1 } }); });
    },
    forces: (t) => [...(W > 0 ? [arrowAt(0, y(t) + 0.55, 0, -1, 0.95, `Weight ${said('', W, 'N').replace(/^[^\d]*/, '')}`, { z: 0.4 })] : []), ...(y(t) > 0.6 ? [arrowAt(-0.75, 0.15, 0, 1, y(t) - 0.15, t >= tMax - 1e-6 ? said('h', h, 'm') : 'h', { z: 0, hue: 'disp' })] : [])],
    marks: () => [],
  });
}
