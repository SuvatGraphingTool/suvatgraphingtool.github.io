// stages-traps3d.js — the pictures of the questions with a catch (js/scene/setups-traps.js): the third second marked on the
// fall, up AND down side by side, out and part of the way back with the distance and the displacement both drawn, two forces
// at right angles seen from above, one box on another. The numbers are the engine's.

import { T, num } from '../notation.js';
import { quantityText as said } from './sketch2d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true });
const only = (x, u) => said('', x, u).replace(/^[^\d−-]*/, ''), valueOf = (res) => (s) => (res.values || []).find((q) => q.sym === s && fin(q.value))?.value;
const showing = (res) => (s) => (res.values || []).some((q) => q.sym === s && q.given) || (res.answers || []).some((q) => (q.ask?.sym ?? q.sym) === s);

/** the ones the course engine has a stage for already, as a scene */
export function trapCourse(res, words) {
  const v = valueOf(res), is = res.things?.[0]?.is || 'ball', g = v('g') || 9.8, thing = { id: is, is };
  if (res.setup === 'nth_fall') { const from = /\b(cliff|bridge|tower|building|window|roof|balcony)\b/.exec(words)?.[1], h = +(v('s2') * 1.12).toPrecision(6); return { g, course: from ? [{ piece: 'cliff', height: h, is: from }, { piece: 'ground', is: 'grass' }] : [{ piece: 'ground', is: 'grass' }], things: [{ ...thing, start: from ? { at: 'cliff.edge' } : { air: h } }], asks: [{ q: 'speed', thing: is, at: 'lands' }] }; }
  if (res.setup === 'nth_second') return { course: [{ piece: 'ground', is: /train|tram/.test(is) ? 'railway' : 'road' }], things: [{ ...thing, moves: { speed: v('u') }, story: [{ do: 'drive', accel: v('a'), until: { time: v('t2') } }] }], asks: [{ q: 'distance', thing: is, at: 'end' }] };
  if (res.setup === 'up_and_back') return { g, course: [{ piece: 'ground', is: 'grass' }], things: [{ ...thing, start: { at: 'ground.start' }, launch: { speed: v('u'), dir: 'up' } }], asks: [{ q: 'max height', thing: is, at: 'top' }] };
  if (res.setup === 'part_way_down') { const wet = /\b(?:water|pool|sea|lake|river)\b/.test(words), from = /\b(?:div(?:er|es?)|board)\b/.test(words) ? 'diving board' : /\b(cliff|bridge|tower|building|window|roof|balcony|tree)\b/.exec(words)?.[1]; return { g, course: from ? [{ piece: 'cliff', height: v('H'), is: from }, wet || from === 'diving board' ? { piece: 'water', ...(from === 'diving board' ? { is: 'pool' } : {}) } : { piece: 'ground', is: 'grass' }] : [wet ? { piece: 'water' } : { piece: 'ground', is: 'grass' }], things: [{ ...thing, ...(v('m') > 0 ? { mass: v('m') } : {}), start: from ? { at: 'cliff.edge' } : { air: v('H') } }], asks: [{ q: 'speed', thing: is, at: { height: v('h') } }] }; }
  return null;
}

/** and what the catch is, marked on it */
export function trapMarks(out, res) {
  const v = valueOf(res), show = showing(res), b = out.bodies[0], old = out.scene.marks, was = out.scene.forces, add = (f) => { out.scene.marks = (t) => [...(old?.(t) || []), ...f(t)]; }, push = (f) => { out.scene.forces = (t) => [...(was?.(t) || []), ...f(t)]; }, B = out.scene.box, w = Math.max(0.5, (B.xHi - B.xLo) * 0.07), p0 = b.pos(0);
  if (res.setup === 'nth_fall' || res.setup === 'nth_second') {
    const t1 = v('t1'), t2 = v('t2'), A = b.pos(t1), Z = b.pos(t2), fall = res.setup === 'nth_fall', off = fall ? { x: -w, y: 0 } : { x: 0, y: Math.max(1.2, (B.yHi - B.yLo) * 0.3) }, at = (p) => ({ x: p.x + off.x, y: p.y + off.y });
    push((t) => { if (t <= t1 + 1e-6) return []; const p = at(A), q = at(b.pos(Math.min(t, t2))); return [{ ...p, z: 0, dx: q.x - p.x, dy: q.y - p.y, dz: 0, label: '', hue: 'disp' }]; });
    add((t) => [...(t >= t1 ? [{ ...at(A), z: 0, label: T`t = ${n3(t1)} [s]`, small: true }] : []), ...(t >= t2 - 1e-6 ? [{ ...at(Z), z: 0, label: T`t = ${n3(t2)} [s]`, small: true }, { x: (A.x + Z.x) / 2 + off.x, y: (A.y + Z.y) / 2 + off.y, z: 0, label: said('d', v('d'), 'm') }] : [])]);
  }
  if (res.setup === 'up_and_back') { const tt = v('T') / 2, h = v('h'); push((t) => { const y = b.pos(Math.min(t, tt)).y, d = t > tt ? b.pos(t).y : null; return [...(y - p0.y > 0.05 * h ? [{ x: p0.x - w, y: p0.y, z: 0, dx: 0, dy: y - p0.y, dz: 0, label: '', hue: 'disp' }] : []), ...(d != null && h - d > 0.05 * h ? [{ x: p0.x + w, y: p0.y + h, z: 0, dx: 0, dy: d - p0.y - h, dz: 0, label: '', hue: 'disp' }] : [])]; }); add((t) => [...(t >= tt ? [{ x: p0.x - w, y: p0.y + h * 0.66, z: 0, label: `up ${only(h, 'm')}`, small: true }] : []), ...(t >= 2 * tt - 1e-3 ? [{ x: p0.x + w, y: p0.y + h * 0.34, z: 0, label: `down ${only(h, 'm')}`, small: true }] : [])]); }
  if (res.setup === 'part_way_down') { const h = v('h'), y = h, yT = v('H'), th = Math.sqrt((2 * v('d')) / (v('g') || 9.8)); add((t) => ['at', 'Ek', 'Ep'].filter((k) => k === 'at' || (t >= th && show(k))).map((k, i) => ({ x: p0.x + w, y: y + yT * 0.1 * i, z: 0, label: k === 'at' ? `${only(h, 'm')} up` : said(k === 'Ek' ? 'E_k' : 'E_p', v(k), 'J'), ...(i ? { bare: true } : { small: true }) }))); }
  return out;
}

/* ── out, and part of the way back: the path walked, and the straight line from the start to where it ends ── */
export function partWayBack({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const s1 = v('s1'), s2 = v('s2'), D = v('D'), x = v('x'); if (![s1, s2, D].every((q) => fin(q) && q > 0) || !fin(x)) return null;
  const k = 8 / Math.max(s1, s2 - s1 + s1), tMax = 8, tm = 7.2, tc = (tm * s1) / D, sg = /\b(?:west|left)\b/.exec(words)?.index < (/\b(?:east|right)\b/.exec(words)?.index ?? 1e9) ? -1 : 1, x0 = -sg * 4, at = (t) => { const u = clamp(t, 0, tm); return u < tc ? { x: x0 + (sg * s1 * k * u) / tc, z: 0.45 } : { x: x0 + sg * k * (s1 - (s2 * (u - tc)) / (tm - tc)), z: 1.05 }; }, is = things[0]?.is || 'person', show = showing(res), way = [...words.matchAll(/\b(north|south|east|west)\b/g)].map((m) => ` ${m[1]}`), xe = x0 + sg * k * (s1 - s2);
  return like('part-way-back', tMax, [mover('A', '', tMax, (t) => ({ x: at(t).x, y: 0 }), () => ({ x: 0, y: 0 }), { zAt: (t) => at(t).z, noPath: true, size: { lift: 0.9, r: 0.4, top: 1.8 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -5.2, xHi: 5.2, yLo: 0, yHi: 3 }, cam: { fit: true, frame: 1.1, lean: 0, yaw: 0, pitch: 40, fov: 36, lookY: 0.05, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), path = K.rounded(9.6, 0.03, 2.1, 0.01, K.matt(0xe9dfc6, { roughness: 1 })), f = figureOf(c, O, is), g = new THREE.Group(), s = f.person ? 0.95 : clamp(1.4 / Math.max(f.L, f.h), 0.1, 4); path.position.set(0, 0.0, 0.75); path.receiveShadow = true; f.o.scale.multiplyScalar(s); g.add(f.o); c.add(path, g, K.country(0, 30, { back: 13, trees: 30, seed: 73 }));
      const flag = (X, col) => { const p = K.mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 10), K.M.steel), q = K.rounded(0.5, 0.3, 0.02, 0.005, K.paint(col)); p.position.set(X, 0.75, -0.25); q.position.set(X + 0.26, 1.32, -0.25); c.add(p, q); }; flag(x0, 0x2e9d5b); flag(x0 + sg * s1 * k, 0xd8402f);
      c.live((t, d, now) => { const p = at(t); g.position.set(p.x, 0.02, p.z); g.rotation.y = (t < tc ? sg : -sg) > 0 ? 0 : Math.PI; f.live?.({ act: t > 0 && t < tm ? 'walk' : 'stand', now, t, s: t * 1.4 }); });
    },
    forces: (t) => { const p = at(t), a = Math.min(Math.abs(p.x - x0), s1 * k), out = t < tc ? a : s1 * k, y = 0.06; return [...(out > 0.2 ? [arrowAt(x0, y, sg, 0, out, '', { z: 0.45, hue: 'disp' })] : []), ...(t > tc && Math.abs(p.x - (x0 + sg * s1 * k)) > 0.2 ? [arrowAt(x0 + sg * s1 * k, y, -sg, 0, Math.abs(p.x - (x0 + sg * s1 * k)), '', { z: 1.05, hue: 'disp' })] : []), ...(t >= tm && Math.abs(xe - x0) > 0.2 ? [arrowAt(x0, y, Math.sign(xe - x0), 0, Math.abs(xe - x0), '', { z: 1.75, hue: 'disp' })] : [])]; },
    marks: (t) => [{ x: x0 + sg * s1 * k * 0.3, y: 0.06, z: 0.4, label: `${only(s1, 'm')}${way[0] || ''}`, small: true }, ...(t > tc ? [{ x: x0 + sg * k * (s1 - s2 / 2), y: 0.06, z: 1.05, label: `${only(s2, 'm')}${way[1] || ' back'}`, small: true }] : []), ...(t >= tm && Math.abs(xe - x0) > 0.2 ? [{ x: x0 + (xe - x0) * 0.35, y: 0.06, z: 1.75, label: `displacement ${only(Math.abs(x), 'm')}` }] : []), ...(t >= tm && show('S') ? [{ x: x0 + sg * s1 * k * 0.5, y: 0.06, z: -1.2, bare: true, label: `distance ${only(D, 'm')}`, small: true }] : [])],
  });
}

/* ── two forces at right angles on a thing on a smooth table, from above: they add up along the diagonal, and it goes that way ── */
/* ── the same one stood on two worlds: its mass the same on both, its weight not ── */
const WORLDS = { moon: ['Moon', 0xb9b6ae, 0x8f8c85], mars: ['Mars', 0xc2643a, 0x8f4527], earth: ['Earth', 0x2f7fc4, 0x4f9a52], jupiter: ['Jupiter', 0xd2a679, 0xa8714a], venus: ['Venus', 0xd9b56b, 0xb58b45], mercury: ['Mercury', 0x9b948a, 0x746e66], saturn: ['Saturn', 0xdcc48f, 0xb79a63], neptune: ['Neptune', 0x3f66d0, 0x2c4aa3], uranus: ['Uranus', 0x8fd0d6, 0x6ab0b8], titan: ['Titan', 0xd9a441, 0xa87a2a], pluto: ['Pluto', 0xcbb59b, 0x9d8468] };
export function twoWorlds({ res, words = '', things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [W, X, m, g, G] = ['W', 'X', 'm', 'g', 'G'].map((q) => v(q)); if (![W, X, m, g, G].every((q) => fin(q) && q > 0)) return null;
  const said2 = [...String(words).toLowerCase().matchAll(/\b(moon|mars|earth|jupiter|venus|mercury|saturn|neptune|uranus|titan|pluto)\b/g)].map((q) => q[1]).filter((q, i, all) => all.indexOf(q) === i), one = WORLDS[res.setup === 'weight_two' ? said2[0] : said2.find((q) => q !== 'earth')] || ['there', 0x8a5fa8, 0x6b4688], two = res.setup === 'weight_two' ? WORLDS[said2[1]] || ['there', 0x4f9a52, 0x2f7fc4] : WORLDS.earth, on = (w) => (w[0] === 'there' ? 'there' : `on ${w[0] === 'Moon' ? 'the ' : ''}${w[0]}`);
  const big = 1.5 / Math.max(W, X), D = 1.75, tMax = 5, show = showing(res), who = things[0]?.is || 'person';
  return like('two-worlds', tMax, [mover('A', '', tMax, () => ({ x: -D, y: 1.9 }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0.4, r: 0.4, top: 1 } })], {
    backdrop: 'hill', mood: 'moon', ruler: false, ink: { text: '#f3efe6', halo: 'rgba(8,11,20,0.85)' }, box: { xLo: -3.6, xHi: 3.6, yLo: -0.3, yHi: 4 }, cam: { fit: true, frame: 1.05, lean: 0, yaw: 0, pitch: 6, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), r = K.rng(41), st = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 380), M4 = new THREE.Matrix4();
      for (let i = 0; i < 380; i++) { const k = 0.012 + 0.03 * r() ** 3; M4.makeScale(k, k, k).setPosition((r() - 0.5) * 34, (r() - 0.42) * 20, -7 - r() * 7); st.setMatrixAt(i, M4); } st.castShadow = false; c.add(st);
      const R0 = 1.5, top = 1.9, ball = (x, color, spots, spotR) => { const o = new THREE.Group(); o.position.set(x, top - R0 + 0.02, 0); o.add(K.mesh(new THREE.SphereGeometry(R0, 56, 40), K.matt(color, { roughness: 0.95 }))); for (const [a, b, s] of spots) { const q = K.mesh(new THREE.SphereGeometry(s, 24, 16), K.matt(spotR, { roughness: 0.95 }), false), L = R0 + 0.02 - s * 0.24, n = new THREE.Vector3(Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)); q.scale.set(1, 1, 0.24); q.position.copy(n).multiplyScalar(L); q.lookAt(n.clone().multiplyScalar(9)); o.add(q); } c.add(o); };
      ball(-D, one[1], [[-0.7, 0.1, 0.3], [0.5, 0.35, 0.22], [0.1, -0.35, 0.36], [0.95, -0.2, 0.2], [-0.3, 0.6, 0.16], [-1.1, -0.45, 0.25]], one[2]);
      ball(D, two[1], [[-0.6, 0.35, 0.52], [-0.35, 0.05, 0.36], [0.55, -0.15, 0.5], [0.75, 0.42, 0.34], [-0.2, -0.65, 0.34], [-1.15, -0.2, 0.3]], two[2]);
      for (const x of [-D, D]) { const f = figureOf(c, O, who), q = 0.95 / Math.max(f.h, 1e-4); f.o.scale.multiplyScalar(q); f.o.position.set(x, top, 0); f.o.rotation.y = -1.1; c.add(f.o); }
    },
    forces: (t) => [arrowAt(-D + 0.42, 2.45, 0, -1, W * big, said('W', W, 'N'), { z: 0.5 }), arrowAt(D + 0.42, 2.45, 0, -1, X * big, show('X') || t > 1 ? said('X', X, 'N') : 'X', { z: 0.5 })],
    marks: () => [{ x: -D - 1.05, y: 3.35, z: 0, label: `${on(one)}: ${said('g', g, 'm s^-2')}`, bare: true, small: true }, { x: D - 1.15, y: 3.8, z: 0, label: `${on(two)}: ${said('g', G, 'm s^-2')}`, bare: true, small: true }, { x: -D - 1.7, y: 2.3, z: 0, label: said('m', m, 'kg'), bare: true, small: true }, { x: D - 1.7, y: 2.3, z: 0, label: said('m', m, 'kg'), bare: true, small: true }],
  });
}

export function pushedTwoWays({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [X, Y, R, m, a, al] = ['X', 'Y', 'R', 'm', 'a', 'alpha'].map((q) => v(q)); if (![X, Y, R, m, a].every((q) => fin(q) && q > 0)) return null;
  const west = /\bwest\b/.test(words) ? -1 : 1, south = /\bsouth\b/.test(words) ? -1 : 1, compass = /\b(?:north|south)\b/.test(words), brg = (west < 0) === (south < 0) ? v('B') : v('C'), big = 1.05 / Math.max(X, Y), ux = (west * X) / R, uz = (-south * Y) / R, tMax = 5, run = 0.7, s = (t) => run * (clamp(t, 0, 4) / 4) ** 2, x0 = -0.65 * west, z0 = south > 0 ? 0.95 : -0.6, at = (t) => ({ x: x0 + ux * s(t), z: z0 + uz * s(t) }), top = 0.9, show = showing(res);
  return like('two-ways', tMax, [mover('A', '', tMax, (t) => ({ x: at(t).x, y: top }), () => ({ x: 0, y: 0 }), { zAt: (t) => at(t).z, noPath: true, size: { lift: 0.1, r: 0.15, top: 0.2 } })], {
    backdrop: 'room', mood: 'day', ruler: false, room: { x0: -2.6, x1: 2.6 }, box: { xLo: -1.6, xHi: 1.6, yLo: -0.35, yHi: 2.65 }, cam: { fit: true, frame: 1.06, lean: 0, yaw: 0, pitch: 48, fov: 36, lookY: 0.4, lim: 40 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), slab = K.rounded(3, 0.06, 2.9, 0.02, K.M.oak), f = figureOf(c, O, things[0]?.is === 'particle' ? 'block' : things[0]?.is || 'block', { kg: m }), g = new THREE.Group(), q = 0.24 / Math.max(f.L, f.h, 1e-4); slab.position.set(0, top - 0.03, 0); c.add(slab); for (const i of [-1.35, 1.35]) for (const j of [-1.1, 1.1]) { const l = K.rounded(0.08, top - 0.06, 0.08, 0.01, K.M.oak); l.position.set(i, (top - 0.06) / 2, j); c.add(l); }
      f.o.scale.multiplyScalar(q); g.add(f.o); c.add(g); c.live((t) => { const p = at(t); g.position.set(p.x, top, p.z); });
    },
    forces: (t) => { const p = at(t), y = top + 0.1, r = 0.14; return [arrowAt(p.x + west * r, y, west, 0, X * big, only(X, 'N'), { z: p.z }), { ...arrowAt(p.x, y, 0, 0, 1, only(Y, 'N'), { z: p.z - south * r }), dz: -south * Y * big }, { ...arrowAt(p.x + ux * r, y, ux, 0, R * big, show('R') || t > 1.2 ? said('R', R, 'N') : 'R', { z: p.z + uz * r }), dz: uz * R * big }, { ...arrowAt(p.x - west * 0.32, y, ux, 0, 0.5, said('a', a, 'm s^-2'), { z: p.z + south * 0.3, hue: 'acc' }), dz: uz * 0.5 }, ...(compass ? [{ ...arrowAt(-west * 0.78, top + 0.02, 0, 0, 1, 'North', { z: 1.05 }), dz: -0.4 }] : [])]; },
    marks: (t) => { const p = at(t); return [{ x: p.x, y: top + 0.05, z: p.z + 0.16, label: only(m, 'kg'), small: true }, ...(show('alpha') && fin(al) ? [{ x: p.x + 0.45, y: top + 0.1, z: p.z - 0.12, label: `${n3(al)}°`, bare: true }] : []), ...(fin(brg) && (show('B') || show('C')) ? [{ x: p.x + ux * 0.9, y: top + 0.1, z: p.z + uz * 0.9 + 0.2 * south, label: `bearing ${String(Math.round(brg)).padStart(3, '0')}°`, bare: true }] : [])]; },
  });
}

/* ── one box on another on the floor: the push on the one on top, and the bigger push under both ── */
export function oneOnAnother({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [m, M, R1, R2] = ['m', 'M', 'R1', 'R2'].map((q) => v(q)), g0 = v('g') || 9.8; if (![m, M, R1, R2].every((q) => fin(q) && q > 0)) return null;
  const is = things[0]?.is && !/particle/.test(things[0].is) ? things[0].is : 'box', flat = /\bbooks?\b/.test(is), side = (q) => clamp(0.62 * Math.cbrt(q / Math.max(m, M)), 0.34, 0.62) * (flat ? 0.34 : 1), h1 = side(m), h2 = side(M), base = /\b(?:table|desk|bench)\b/.test(words) ? 0.55 : 0, W1 = flat ? 0.95 * Math.cbrt(m / Math.max(m, M)) : h1, W2 = flat ? 0.95 * Math.cbrt(M / Math.max(m, M)) : h2, tMax = 4, len = (f) => 0.22 + (0.62 * f) / R2, show = showing(res), hue = (k) => (show(k) ? 1 : 0);
  return like('one-on-another', tMax, [mover('A', '', tMax, () => ({ x: 0, y: base + h2 }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: h1 / 2, r: h1 / 2, top: h1 } })], {
    backdrop: 'room', mood: 'day', ruler: false, room: { x0: -2.2, x1: 2.2 }, box: { xLo: -1.15, xHi: 1.25, yLo: 0, yHi: base + h1 + h2 + 0.75 }, cam: { fit: true, frame: 1.08, lean: 0, yaw: 18, pitch: 8, fov: 36, lookY: 0.45, lim: 40 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); if (base) { const slab = K.rounded(2.1, 0.06, 1.1, 0.02, K.M.oak); slab.position.set(0, base - 0.03, 0); c.add(slab); for (const i of [-0.95, 0.95]) for (const j of [-0.45, 0.45]) { const l = K.rounded(0.07, base - 0.06, 0.07, 0.01, K.M.oak); l.position.set(i, (base - 0.06) / 2, j); c.add(l); } }
      for (const [h, y, W] of [[h2, base, W2], [h1, base + h2, W1]]) { const f = figureOf(c, O, is, { second: y > base }), wide = f.L / Math.max(f.h, 1e-4), g = new THREE.Group(); const w = flat ? W : h * 1.6, broad = flat || wide > 1.8; f.o.scale.multiplyScalar(broad ? w / f.L : h / f.h); if (broad) f.o.scale.y *= h / ((f.h * w) / f.L); g.add(f.o); g.position.set(0, y, 0); c.add(g); }
    },
    forces: () => { const x = Math.max(W1, W2) / 2; return [arrowAt(-x - 0.16, base + 0.02, 0, 1, len(R2), said('R_2', R2, 'N'), { z: 0.1 }), arrowAt(-W1 / 2 - 0.08, base + h2, 0, 1, len(R1), said('R_1', R1, 'N'), { z: 0.1 }), arrowAt(x + 0.16, base + h2 + h1 / 2, 0, -1, len(m * g0), only(m * g0, 'N'), { z: 0.1 }), arrowAt(x + 0.5, base + h2 / 2 + (flat ? 0 : 0.3), 0, -1, len(M * g0) * 0.6, only(M * g0, 'N'), { z: 0.1 })].slice(0, 2 + 2 * Math.max(hue('R1'), hue('R2'), 1)); },
    marks: () => [{ x: 0, y: base + h2 + h1 * 0.5, z: (flat ? W1 * 0.7 : h1) / 2, label: only(m, 'kg'), small: true }, { x: 0, y: base + h2 * 0.5, z: (flat ? W2 * 0.7 : h2) / 2, label: only(M, 'kg'), small: true }],
  });
}
