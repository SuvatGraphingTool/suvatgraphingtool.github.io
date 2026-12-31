// stages-show3d.js — TWO DOGS AND A BONE; A CHAIRLIFT; TWO LOADS LET GO OVER A PULLEY, and how far each has got. Stages as
// js/render/sketch3d.js calls them: the numbers are the engine's, what the question leaves out is chosen and not written.

import { T, num } from '../notation.js';
import { quantityText as said } from './sketch2d.js';
import { objectOf } from '../scene/objects.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true });
const INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

/** a length up the side of the picture, a tick at each end */
const upright = (K, x, y0, y1, z = 0, w = 0.02) => [[w, y1 - y0, w, (y0 + y1) / 2], [w * 9, w, w, y0], [w * 9, w, w, y1]].map(([a, b, c, y]) => { const q = K.rounded(a, b, c, w * 0.2, K.M.black); q.position.set(x, y, z); return q; });

/* ── a bone (a stick, a toy) with an animal at each end of it, each pulling its own way: it goes the stronger one's ── */
export function bonePulled({ words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const P = v('F1'), Q = v('F2'), R = v('R'), who = /\b(dog|puppy|puppies|terrier|wol(?:f|ves)|lion|tiger|fox|cat|bear)(?:e?s)?\b/.exec(words)?.[1]; if (!who || ![P, Q].every(fin)) return null;
  const noun = { puppy: 'dog', puppies: 'dog', terrier: 'dog', wolves: 'wolf' }[who] || who, tMax = 5, y = 0.52, x = (t) => 0.55 * (clamp(t, 0, tMax) / tMax) ** 2, big = Math.max(P, Q);
  return like('bone-pulled', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.1, top: 0.1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -1.75, xHi: 2.1, yLo: 0, yHi: 1.5 }, cam: { fit: true, frame: 1.05, yaw: 10, pitch: 9, fov: 36, lookY: 0.42, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), spec = objectOf(/\bstick\b/.test(words) ? 'stick' : /\brope\b/.test(words) ? 'rope toy' : 'bone') || objectOf('bone'), bone = O.build(spec, { scale: 0.62 / spec.size[0] }), g = new THREE.Group(); bone.position.y = -(spec.size[1] * 0.31) / spec.size[0]; g.add(bone); c.add(g, K.country(0, 24, { back: 10, trees: 26, seed: 53 }));
      const pair = [-1, 1].map((s) => { const f = figureOf(c, O, noun), o = new THREE.Group(), k = 1.12 / Math.max(f.L, 1e-4); f.o.scale.multiplyScalar(k); o.add(f.o); o.rotation.y = s > 0 ? Math.PI : 0; if (s > 0) f.o.traverse?.((q) => { if (q.material?.color) { q.material = q.material.clone(); q.material.color.offsetHSL(0.02, 0, 0.16); } }); c.add(o); return { f, o, s, w: 0.5 * 1.12 }; });
      c.live((t, d, now) => { const X = x(t), j = 0.012 * Math.sin(t * 17); g.position.set(X + j, y, 0); for (const q of pair) { q.o.position.set(X + q.s * (0.27 + q.w) + j, 0, 0); q.o.rotation.z = -0.07 * 1 + 0.02 * Math.sin(t * 9 + q.s); q.f.step?.(X * 2 + 0.05 * Math.sin(t * 8)); q.f.live?.({ now }); } });
    },
    forces: (t) => { const L = (f) => 0.4 + (0.75 * f) / big; return [arrowAt(x(t) + 0.1, y + 0.52, 1, 0, L(P), T`${n3(P)} [N]`, { z: 0.2 }), arrowAt(x(t) - 0.1, y + 0.52, -1, 0, L(Q), T`${n3(Q)} [N]`, { z: 0.2 })]; },
    marks: (t) => (fin(R) ? [{ x: x(t), y: y + 0.8, z: 0.1, label: T`${'resultant'} ${n3(R)} [N]`, bare: true }] : []),
  });
}

/* ── carried up a mountain on a chairlift: the cable on its pylons, the chair, whoever is in it ── */
export function chairLift({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  if (!/\b(?:ski-? ?lift|chair-? ?lift|cable-? ?car|gondola)\b/.test(words)) return null; const hung = v('T') > 0 && v('M') > 0, h = hung ? 10 : v('h'), m = hung ? v('M') + v('m') : v('m'), pairs = hung && /\b(?:skiers|snowboarders|people|men|women|children|passengers|friends|tourists)\b/.test(words); if (!(h > 0)) return null;   // (stood still on its cable: what the cable holds up)
  const box = /cable-? ?car|gondola/.test(words), S = 6.4, H = 3.4, tMax = 7, up = (x) => (x / S) * H, x = (t) => (hung ? 2.35 : 0.9 + (S - 2.2) * (clamp(t, 0, tMax) / tMax)), wire = 3.1, at = (t) => ({ x: x(t), y: up(x(t)) + 1.35 }), who = things.map((q) => q.is).find((q) => /skier|snowboarder|person|man|woman|boy|girl|tourist|climber|hiker/.test(q || '')) || 'person', ski = /ski|snow/.test(words);
  return like('chairlift', tMax, [mover('A', '', tMax, at, () => ({ x: S, y: H }), { size: { lift: 0.5, r: 0.6, top: 1.2 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, ground: '#f1f5fa', trees: false, box: { xLo: -0.4, xHi: S + 1.6, yLo: 0, yHi: H + 3.4 }, cam: { fit: true, frame: 1.04, yaw: -16, pitch: 6, fov: 38, lookY: 0.5, lim: 80 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), white = K.matt(ski ? 0xf7fafd : 0x8fbf62, { roughness: 1, emissive: ski ? 0x9fb2c2 : 0x33502a, emissiveIntensity: 0.55 }), hill = new THREE.Shape(); hill.moveTo(-40, -1); hill.lineTo(-40, 0); hill.lineTo(0, 0); for (let i = 1; i <= 30; i++) { const q = (i / 30) * S; hill.lineTo(q, up(q) + 0.05 * Math.sin(q * 2.3)); } hill.lineTo(S + 3, H + 0.1); hill.lineTo(S + 16, H + 5); hill.lineTo(S + 30, H + 4); hill.lineTo(S + 30, -1); const body = K.mesh(new THREE.ExtrudeGeometry(hill, { depth: 26, bevelEnabled: false }), white); body.position.z = -24.9; body.receiveShadow = true; c.add(body);
      const fir = K.matt(0x2f5a4c, { roughness: 1, flatShading: true }), cap = K.matt(0xffffff, { roughness: 1 }), bark = K.matt(0x5a4330), r = K.rng ? K.rng(19) : Math.random; for (let i = 0; i < 46; i++) { const X = -5 + r() * (S + 13), z = -3.2 - r() * 17, y = (X < 0 ? 0 : X < S ? up(X) : H + Math.max(0, X - S - 3) * 0.38), k = 1.3 + r() * 1.2, g = new THREE.Group(), st = K.mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 8), bark); st.position.y = 0.2; g.add(st); for (let j = 0; j < 3; j++) { const q = K.mesh(new THREE.ConeGeometry(0.62 - 0.15 * j, 0.8, 9), ski && j === 2 ? cap : fir); q.position.y = 0.72 + 0.42 * j; g.add(q); } g.scale.setScalar(k); g.position.set(X, y - 0.1, z); c.add(g); }
      const steel = K.M.steel, slope = Math.atan2(H, S), pyl = [0.1, S * 0.5, S - 0.2]; for (const X of pyl) { const p = K.mesh(new THREE.CylinderGeometry(0.09, 0.14, wire + 0.35, 18), K.paint(0x3d5a6c)), arm = K.rounded(0.14, 0.12, 2.3, 0.02, K.paint(0x3d5a6c)); p.position.set(X, up(X) + (wire + 0.2) / 2, -0.75); arm.position.set(X, up(X) + wire + 0.12, -0.75); c.add(p, arm); for (const z of [0.25, -1.75]) { const w = K.mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 24).rotateX(Math.PI / 2), K.M.black); w.position.set(X, up(X) + wire - 0.02, z); c.add(w); } }
      for (const z of [0.25, -1.75]) { const L = Math.hypot(S + 2, ((S + 2) * H) / S), q = K.mesh(new THREE.CylinderGeometry(0.022, 0.022, L, 8).rotateZ(Math.PI / 2), steel); q.rotation.z = slope; q.position.set(S / 2, up(S / 2) + wire, z); c.add(q); }
      if (!hung) c.add(...upright(K, S + 0.9, 0, H, 1.35, 0.045)); const chair = () => { const g = new THREE.Group(), hang = K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 12), steel), clip = K.rounded(0.2, 0.09, 0.09, 0.02, K.M.black); hang.position.y = -0.52; g.add(hang, clip);
        if (box) { const b = K.rounded(1.5, 1.35, 1.2, 0.12, K.paint(0xc8322c)), w = K.rounded(1.25, 0.55, 1.23, 0.05, K.matt(0xbfe0ee, { roughness: 0.2 })), roof = K.rounded(1.6, 0.1, 1.3, 0.04, K.M.black); b.position.y = -1.72; w.position.y = -1.5; roof.position.y = -1.03; g.add(b, w, roof); }
        else { const seat = K.rounded(0.42, 0.06, 1.3, 0.02, K.paint(0x2f77b5)), back = K.rounded(0.06, 0.55, 1.3, 0.02, K.paint(0x2f77b5)), rail = K.mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.3, 10).rotateX(Math.PI / 2), K.paint(0xf0b42a)); back.position.set(-0.2, -1.3, 0); seat.position.set(0, -1.6, 0); rail.position.set(0.34, -1.28, 0); g.add(back, seat, rail); for (const z of [-0.62, 0.62]) { const a = K.rounded(0.52, 0.03, 0.03, 0.01, K.paint(0xf0b42a)), s = K.rounded(0.04, 0.62, 0.04, 0.01, steel); a.position.set(0.08, -1.28, z); s.position.set(-0.2, -1.3, z); g.add(a, s); } const top = K.rounded(0.05, 0.05, 1.3, 0.01, steel); top.position.set(-0.1, -1.03, 0); g.add(top); }
        c.add(g); return g; };
      const own = chair(), f = figureOf(c, O, who), sit = new THREE.Group(); if (!box) { f.o.scale.multiplyScalar(0.62 * (1.76 / Math.max(f.h, 0.5))); sit.add(f.o); sit.position.set(0.12, -1.9, pairs ? -0.3 : 0); own.add(sit); } const f2 = pairs && !box ? figureOf(c, O, who, { second: true }) : null; if (f2) { f2.o.scale.multiplyScalar(0.62 * (1.76 / Math.max(f2.h, 0.5))); f2.o.position.set(0.12, -1.9, 0.32); own.add(f2.o); } const down = [0.25, 0.75].map(() => chair()), ups = [chair()];
      const sitting = { hN: 1.45, hF: 1.45, kN: 1.35, kF: 1.35, fN: 0, fF: 0, lean: -0.04, sN: 0.85, sF: 0.85, aN: 0.1, aF: 0.1, eN: 0.4, eF: 0.4, gN: 1, gF: 1 };
      c.live((t, d, now) => { const X = x(t), sw = 0.03 * Math.sin(t * 2.1); own.position.set(X, up(X) + wire, 0.25); own.rotation.z = sw; if (!box) f.live?.({ act: 'stand', now, pose: sitting }); f2?.live?.({ act: 'stand', now, pose: sitting }); down.forEach((q, i) => { const Y = S * (0.95 - ((i * 0.5 + (hung ? 0 : t / tMax) * 0.75) % 1) * 0.95); q.position.set(Y, up(Y) + wire, -1.75); q.rotation.y = Math.PI; }); const Z = X - 3.1; ups[0].position.set(Z, up(Z) + wire, 0.25); ups[0].visible = Z > 0; });
    },
    forces: (t) => { const p = at(t); if (hung) return [arrowAt(p.x, up(p.x) + wire + 0.1, 0, 1, 1.05, said('T', v('T'), 'N'), { z: 0.6 }), arrowAt(p.x, p.y - 0.55, 0, -1, 1.05, T`${'Weight'} ${n3(m * (v('g') || 9.8))} [N]`, { z: 0.95 })]; return fin(m) ? [arrowAt(p.x, p.y - 0.2, 0, -1, 1.15, T`${'Weight'} ${n3(m * (v('g') || 9.8))} [N]`, { z: 0.95 })] : []; },
    marks: (t) => [...(hung ? [] : [{ x: S + 1.3, y: H * 0.5, z: 1.35, label: T`${n3(h)} [m]`, bare: true }]), ...(fin(m) ? [{ x: at(t).x + 0.1, y: at(t).y + 0.95, z: 0.6, label: T`${n3(m)} [kg]`, bare: true, small: true }] : [])],
  });
}

/* ── two loads on one string over a pulley, let go: a mark where each began, and how far it has come ── */
export function letGoOver({ v, like, mover, arrowAt }) {
  const m1 = v('m', 'A'), m2 = v('m', 'B'), [T0, s, tq, a] = ['T', 's', 't', 'a'].map((k) => v(k) ?? v(k, 'A') ?? v(k, 'B')); if (![m1, m2, T0, s, tq].every((q) => fin(q) && q > 0)) return null; const vEnd = v('v');
  const g = v('g') || 9.8, tMax = 5, tm = 4, D = 0.78, Y0 = 0.5, top = 2.18, r = 0.19, go = (t) => D * (clamp(t, 0, tm) / tm) ** 2, yA = (t) => Y0 + go(t), yB = (t) => Y0 + D - go(t), big = m2 * g, len = (f) => 0.14 + (0.3 * f) / big, sz = (m) => 0.27 * Math.cbrt(m / m2);
  return like('let-go-over', tMax, [mover('A', '', tMax, (t) => ({ x: -r, y: yA(t) }), () => ({ x: 0, y: 1 }), { noPath: true, size: { lift: 0, r: 0.2, top: 0.2 } }), mover('B', '', tMax, (t) => ({ x: r, y: yB(t) }), () => ({ x: 0, y: -1 }), { noPath: true, size: { lift: 0, r: 0.2, top: 0.2 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { x0: -3, x1: 3 }, box: { xLo: -1.05, xHi: 1.25, yLo: 0, yHi: top + 0.28 }, cam: { fit: true, frame: 1.03, yaw: 12, pitch: 5, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, post = K.rounded(0.07, top + 0.2, 0.07, 0.012, K.M.steel), foot = K.rounded(0.9, 0.05, 0.6, 0.015, K.M.iron), arm = K.rounded(0.07, 0.07, 0.5, 0.012, K.M.steel); post.position.set(0, (top + 0.2) / 2, -0.45); foot.position.set(0, 0.025, -0.4); arm.position.set(0, top, -0.25); c.add(post, foot, arm);
      const wheel = new THREE.Group(), disc = K.mesh(new THREE.CylinderGeometry(r - 0.03, r - 0.03, 0.09, 48).rotateX(Math.PI / 2), K.paint(0x2f77b5)), rims = [-0.05, 0.05].map((z) => { const q = K.mesh(new THREE.TorusGeometry(r - 0.01, 0.014, 12, 60), K.M.brass); q.position.z = z; return q; }), hub = K.mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.14, 24).rotateX(Math.PI / 2), K.M.brass); wheel.add(disc, hub, ...rims); for (let i = 0; i < 5; i++) { const q = K.mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.1, 20).rotateX(Math.PI / 2), K.M.black); q.position.set(0.105 * Math.cos((i / 5) * 6.283), 0.105 * Math.sin((i / 5) * 6.283), 0); wheel.add(q); } wheel.position.set(0, top, 0); c.add(wheel);
      const over = K.mesh(new THREE.TorusGeometry(r, 0.009, 8, 40, Math.PI), K.M.cord); over.position.set(0, top, 0); c.add(over);
      const load = (m, col, x0) => { const o = new THREE.Group(), k = sz(m), b = K.rounded(k, k, k, 0.03, K.paint(col)), hk = K.mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 20), K.M.steel), cd = K.mesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 8), K.M.cord); hk.position.y = k / 2 + 0.024; o.add(b, hk); c.add(o, cd); return { o, cd, k, x0 }; }, A = load(m1, 0x3f8f5a, -r), B = load(m2, 0xc8553a, r);
      for (const [q, y0] of [[A, Y0], [B, Y0 + D]]) { const ln = K.rounded(0.3, 0.008, 0.008, 0.002, K.M.black); ln.position.set(q.x0 + (q.x0 < 0 ? -0.3 : 0.3), y0, 0); c.add(ln); }
      const run = upright(K, r + 0.45, Y0, Y0 + D, 0, 0.009); c.add(...run); c.live((t) => { for (const q of run) q.visible = t >= tm - 0.02; for (const [q, y] of [[A, yA(t)], [B, yB(t)]]) { q.o.position.set(q.x0, y, 0); const y1 = y + q.k / 2 + 0.05; q.cd.scale.y = top - y1; q.cd.position.set(q.x0, (top + y1) / 2, 0); } wheel.rotation.z = -go(t) / r; });
    },
    forces: (t) => { const o = [], z = 0.16; for (const [m, x, y] of [[m1, -r, yA(t)], [m2, r, yB(t)]]) { const k = sz(m) / 2; o.push(arrowAt(x, y - k, 0, -1, len(m * g), T`${n3(m * g)} [N]`, { z }), arrowAt(x, y + k + 0.07, 0, 1, len(T0), said('T', T0, 'N'), { z })); } if (fin(a) && t < tm) o.push(arrowAt(0.75, yB(t) + 0.2, 0, -1, 0.34, said('a', a, 'm s^-2'), { z, hue: 'acc' })); return o; },
    marks: (t) => [...(t >= tm - 0.02 ? [{ x: r + 0.62, y: Y0 + D / 2, z: 0, label: said('s', s, 'm'), bare: true }] : []), { x: -r - 0.32, y: yA(t), z: 0.1, label: T`${n3(m1)} [kg]`, bare: true }, { x: r + 0.26, y: yB(t), z: 0.1, label: T`${n3(m2)} [kg]`, bare: true }, ...(t >= tm - 0.02 && fin(vEnd) && vEnd > 0 ? [{ x: 0.72, y: 0.38, z: 0.1, label: said('v', vEnd, 'm s^-1'), bare: true }] : [])],
  });
}

/* ── a raindrop, a hailstone, a snowflake at its steady speed: seen close, the others going by it ── */
export function dropFalls({ words, things, v, like, mover, arrowAt, makeObjects }) {
  const is = /\b(raindrop|hailstone|snowflake|feather|leaf)\b/.exec(`${things[0]?.is || ''} ${words}`)?.[1], W = v('W'), D = v('D'), sp = v('v'), m = v('m'), E = v('E'); if (!is || ![W, D].every((x) => fin(x) && x > 0)) return null;
  const spec = objectOf(is), S = 0.62, tMax = 6, y = 1.9, wet = /raindrop|hailstone/.test(is), rate = wet ? 5 : 1.1; if (!spec) return null;
  return like('drop-falls', tMax, [mover('A', '', tMax, () => ({ x: 0, y }), () => ({ x: 0, y: -1 }), { noPath: true, size: { lift: 0, r: 0.3, top: 0.3 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -2.1, xHi: 2.3, yLo: 0.2, yHi: 3.75 }, cam: { fit: true, frame: 1.03, yaw: 8, pitch: 2, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), r = K.rng(41), one = (k) => { const g = new THREE.Group(), o = O.build(spec, { scale: k / Math.max(...spec.size) }); o.position.y = -k / 2; g.add(o); return g; }, own = one(S), rest = []; c.add(own, K.country(0, 26, { back: 12, trees: 34, seed: 67 }));
      for (let i = 0; i < 46; i++) { const k = 0.07 + r() * 0.1, g = one(k); g.position.set((r() - 0.5) * 9, 0, -1.4 - r() * 6); c.add(g); rest.push({ g, y0: r() * 6, w: rate * (0.8 + r() * 0.4) }); }
      const cloud = new THREE.MeshBasicMaterial({ color: wet ? 0xc3ccd6 : 0xf1f5f8 }); for (let i = 0; i < 26; i++) { const q = K.mesh(new THREE.SphereGeometry(0.9 + r() * 1.3, 18, 12), cloud, false); q.scale.y = 0.55; q.position.set((r() - 0.5) * 26, 7.6 + r() * 1.4, -9 - r() * 5); c.add(q); }
      c.live((t) => { own.position.set(0.012 * Math.sin(t * 5), y + 0.02 * Math.sin(t * 3.1), 0); if (!/raindrop/.test(is)) own.rotation.set(t * 0.5, t * 0.8, 0); for (const q of rest) q.g.position.y = ((((q.y0 - q.w * t) % 6) + 6) % 6) + 0.1; });
    },
    forces: () => { const L = (f) => 0.3 + (0.65 * f) / Math.max(W, D); return [arrowAt(0, y + S * 0.55, 0, 1, L(D), said('D', D, 'N'), { z: 0.1 }), arrowAt(0, y - S * 0.55, 0, -1, L(W), said('W', W, 'N'), { z: 0.1 }), ...(fin(sp) ? [arrowAt(0.75, y + 0.3, 0, -1, 0.75, said('v', sp, 'm s^-1'), { z: 0.1, hue: 'vel' })] : [])]; },
    marks: () => [...(fin(m) ? [{ x: -0.75, y, z: 0.1, label: m < 0.01 ? T`${n3(m * 1000)} [g]` : T`${n3(m)} [kg]`, bare: true }] : []), ...(fin(E) && /kinetic/.test(words) ? [{ x: -1.1, y: y - 0.75, z: 0.1, label: said('E', E, 'J'), bare: true }] : [])],
  });
}
