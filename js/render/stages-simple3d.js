// stages-simple3d.js — the stages of js/scene/setups-simple.js: a force and its two parts from the one point, two forces
// along the compass seen from above, a machine and the energy it has used so far, a flash of light on its way. As
// js/render/stages-line3d.js: every number shown is the sketch's; what the question leaves out is chosen and not written.

import { quantityText } from './sketch2d.js';
import { objectOf } from '../scene/objects.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180, said = (s, x, u) => quantityText(s, x, u);
const INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' }, WHITE = { text: '#ffffff', halo: 'rgba(8,12,24,0.85)' };
const ease = (t, a, b) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };

/** a broken line on the stage from p to q, [x, y, z] each */
function broken(c, p, q, { r = 0.008, color = 0x5a6470, n = 13 } = {}) {
  const { THREE } = c, m = new THREE.MeshBasicMaterial({ color }), d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), L = d.length(); if (L < 1e-6) return; const g = new THREE.CylinderGeometry(r, r, (L / n) * 0.55, 8), rot = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  for (let i = 0; i < n; i++) { const o = new THREE.Mesh(g, m); o.position.set(p[0], p[1], p[2]).addScaledVector(d, (i + 0.5) / n); o.quaternion.copy(rot); c.add(o); }
}

/* ── a force at an angle, and the two parts of it that do the same: all three from the one point ── */
export function parted({ res, words, things, v, sizeOf, like, mover, arrowAt, figureOf, makeObjects }) {
  const q = res.setup === 'velocity_parts', Fo = v(q ? 'V' : 'F'), th = v('theta'), X = v(q ? 'Vx' : 'Fx'), Y = v(q ? 'Vy' : 'Fy'); if (![Fo, th, X, Y].every(fin)) return null;
  const drawn = !q && /\b(?:pulls?|pushes|push|drags?|tows?|kicks?)\s+(?:an?|the|his|her|their)\s+(?:heavy |loaded |toy )?([a-z]+)/.exec(words)?.[1], noun = drawn && objectOf(drawn) ? drawn : things[0]?.is || 'block', unit = q ? 'm s^-1' : 'N', sz = sizeOf?.(noun) || [1, 1, 1], real = Math.max(sz[1] || 1, sz[0] || 1), k = real < 0.7 ? 0.7 / real : 1, h = clamp((sz[1] || 1) * k, 0.4, 3.4), l = clamp((sz[0] || 1) * k, 0.4, 6), S = Math.max(h, l * 0.6), len = S * 1.7, x0 = l / 2 + S * 0.04, y0 = h * 0.55, z = 0, s = q ? 'V' : 'F', tMax = 6, told = (k0) => (res.asks || res.answers || []).some((a) => (a.ask?.sym ?? a.sym) === k0), both = !told(`${s}x`) && !told(`${s}y`);
  const top = Math.max(h, y0 + len * Math.sin(th * RAD)), far = x0 + len * Math.cos(th * RAD);
  return like('parts', tMax, [mover('A', '', tMax, () => ({ x: 0, y: 0 }), () => ({ x: 0, y: 0 }), { size: { lift: h / 2, r: l / 2, top: h } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -l / 2 - S * 0.25, xHi: far + S * 0.45, yLo: 0, yHi: top + S * (th > 35 ? 0.42 : 0.16) }, cam: { fit: true, frame: th > 35 ? 1.14 : 1.08, yaw: 9, pitch: 6, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, noun, {}), g = new THREE.Group(); g.add(f.o); g.scale.setScalar(k); c.add(g, K.country(0, 26, { back: 12, trees: 30, seed: 41 }));
      const ex = x0 + len * Math.cos(th * RAD), ey = y0 + len * Math.sin(th * RAD), r = S * 0.007; broken(c, [ex, y0, z], [ex, ey, z], { r }); broken(c, [x0, ey, z], [ex, ey, z], { r });
      const a = new THREE.Mesh(new THREE.TorusGeometry(len * 0.24, r * 0.9, 8, 40, th * RAD), new THREE.MeshBasicMaterial({ color: 0x39424d })); a.position.set(x0, y0, z); c.add(a); c.live((t, d, now) => f.live?.({ act: 'stand', now }));
    },
    forces: (t) => { const p = ease(t, 0.4, 2), hue = q ? 'vel' : undefined; return [arrowAt(x0, y0, Math.cos(th * RAD), Math.sin(th * RAD), len, said(s, Fo, unit), { z, hue }), ...(p > 0.02 && (told(`${s}x`) || both) ? [arrowAt(x0, y0, 1, 0, len * Math.cos(th * RAD) * p, said(`${s}_x`, X, unit), { z, hue })] : []), ...(p > 0.02 && (told(`${s}y`) || both) ? [arrowAt(x0, y0, 0, 1, len * Math.sin(th * RAD) * p, said(`${s}_y`, Y, unit), { z, hue })] : [])]; },
    marks: () => [{ x: x0 + len * 0.32 * Math.cos((th * RAD) / 2), y: y0 + len * 0.32 * Math.sin((th * RAD) / 2), z, label: said('', th, '°').replace(/^[^\d−-]*/, ''), small: true, bare: true }],
  });
}

/* ── two forces along the compass, looked down on: a boat on the water, or a thing on the ground ── */
export function compass({ res, words, things, v, sizeOf, like, mover, arrowAt, figureOf, makeObjects }) {
  const F1 = v('F1'), F2 = v('F2'), R = v('R'), at = (s) => (res.arrows || []).find((a) => a.sym === s)?.angle, [a1, a2, aR] = [at('F1'), at('F2'), at('R')]; if (![F1, F2, R, a1, a2, aR].every(fin)) return null;
  if (!/\b(?:north|south|east|west)\b/.test(words)) return null; const noun = things[0]?.is || 'block', wet = /boat|ship|ferry|yacht|canoe|kayak|raft|barge|swimmer/.test(noun), sz = sizeOf?.(noun) || [1, 1, 1], real = Math.max(sz[0] || 1, sz[1] || 1), plain = /^(?:block|box|crate|object|particle|load)$/.test(noun), k = (plain ? 0.55 : 1) / real, len = 2.1, tMax = 6, y = wet ? 0.36 : 0.62, go = (t) => 0.55 * ease(t, 1.6, 6) ** 1.4;
  const xs = [a1, a2, aR].map((a) => Math.cos(a * RAD)), zs = [a1, a2, aR].map((a) => -Math.sin(a * RAD)), mx = (Math.min(0, ...xs) + Math.max(0, ...xs)) / 2 * len, px = (t) => -mx + go(t) * xs[2], pz = (t) => go(t) * zs[2];
  const arrow = (t, a, f, label) => arrowAt(px(t), y, Math.cos(a * RAD), 0, (len * f) / R, label, { z: pz(t), dz: -Math.sin(a * RAD) });
  return like('compass', tMax, [mover('A', '', tMax, (t) => ({ x: px(t), y: 0 }), () => ({ x: 0, y: 0 }), { zAt: pz, size: { lift: 0.3, r: 0.5, top: 0.6 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -2.1, xHi: 2.1, yLo: 0, yHi: 2.4 }, cam: { fit: true, frame: 1.25, yaw: 0, pitch: 50, fov: 36, lookY: 0.35, lim: 60, deep: 4.5 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, noun, {}), g = new THREE.Group(); g.add(f.o); g.scale.setScalar(k); if (!plain) g.rotation.y = aR * RAD; c.add(g);
      if (wet) { const w = K.mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), K.matt(0x3f8fb0, { roughness: 0.35 }), false); w.position.y = 0.02; c.add(w); } else c.add(K.country(0, 24, { back: 11, trees: 26, seed: 44 }));
      // (the compass, on the ground beside it: its long point is north, away from us)
      const rose = new THREE.Group(), dark = new THREE.MeshBasicMaterial({ color: 0x2c3a47, side: THREE.DoubleSide }), pale = new THREE.MeshBasicMaterial({ color: 0xf6f1e4, side: THREE.DoubleSide }); for (let i = 0; i < 4; i++) { const L = i ? 0.24 : 0.36; for (const sd of [-1, 1]) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.06 * sd, 0.06); s.lineTo(0, L); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), sd > 0 ? dark : pale); m.rotation.set(-Math.PI / 2, 0, (-i * Math.PI) / 2); rose.add(m); } } rose.position.set(-1.75, 0.05, 0.75); c.add(rose);
      c.live((t, d, now) => { g.position.set(px(t), wet ? 0.02 + 0.015 * Math.sin(now * 1.7) : 0, pz(t)); f.live?.({ act: 'stand', now }); });
    },
    forces: (t) => [arrow(t, a1, F1, said('F_1', F1, 'N')), arrow(t, a2, F2, said('F_2', F2, 'N')), arrow(t, aR, R, said('R', R, 'N'))],
    marks: () => [{ x: -1.75, y: 0.06, z: 0.28, label: 'N', small: true, bare: true }],
  });
}

/* ── a machine at work, and beside it how much energy it has used so far ── */
export function atWork({ res, words, things, v, sizeOf, like, mover, figureOf, makeObjects }) {
  const Pw = v('P'), En = v('E'), T = v('t'); if (![Pw, En, T].every(fin)) return null; const noun = things[0]?.is || 'motor', sz = sizeOf?.(noun) || [1, 1, 1], real = Math.max(sz[0] || 1, sz[1] || 1), person = real > 1.2 && /ist\b|er\b|swimmer|athlete/.test(noun), k = 1 / real * (person ? 1.7 : 0.95), h = (sz[1] || 1) * k, l = (sz[0] || 1) * k, tMax = 6, H = Math.max(1.25, h), top = person ? 0 : 0.74, x1 = l / 2 + 0.62, u = (t) => clamp(t, 0, tMax) / tMax, E1 = (t) => +(En * u(t)).toPrecision(3);
  return like('at-work', tMax, [mover('A', '', tMax, () => ({ x: 0, y: top }), () => ({ x: 0, y: 0 }), { size: { lift: h / 2, r: l / 2, top: h } })], {
    backdrop: 'room', mood: 'evening', ruler: false, room: { x0: -3, x1: 3.4 }, ink: INK, box: { xLo: -l / 2 - 0.7, xHi: x1 + 0.95, yLo: person ? 0 : 0.35, yHi: top + H + 0.22 }, cam: { fit: true, frame: 1.08, yaw: 12, pitch: 9, fov: 36, lookY: 0.5, lim: 50 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, noun, {}), g = new THREE.Group(); g.add(f.o); g.scale.setScalar(k); g.position.y = top; c.add(g); const mid = (x1 - l / 2) / 2;
      if (!person) { const b = K.rounded(l + 2.1, 0.06, 1.1, 0.02, K.M.oak || K.matt(0xb98a55)); b.position.set(mid, top - 0.03, 0); c.add(b); for (const sx of [-1, 1]) for (const sz1 of [-1, 1]) { const p = K.rounded(0.08, top - 0.06, 0.08, 0.01, K.M.oak || K.matt(0xa87a48)); p.position.set(mid + sx * (l / 2 + 0.92), (top - 0.06) / 2, sz1 * 0.46); c.add(p); } }
      // the energy so far: a glass column that fills
      const base = K.mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.07, 40), K.paint(0x2c3a47)), glass = K.mesh(new THREE.CylinderGeometry(0.125, 0.125, H, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfe3ee, transparent: true, opacity: 0.32, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }), false), fill = K.mesh(new THREE.CylinderGeometry(0.108, 0.108, 1, 40).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xf2a22e, emissive: 0xd9780a, emissiveIntensity: 0.55, roughness: 0.5 }), false), cap = K.mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.05, 40), K.paint(0x2c3a47));
      base.position.set(x1, top + 0.035, 0); glass.position.set(x1, top + 0.07 + H / 2, 0); fill.position.set(x1, top + 0.07, 0); cap.position.set(x1, top + 0.09 + H, 0); c.add(base, fill, glass, cap);
      const lamp = /bulb|lamp|light/.test(noun) ? new THREE.PointLight(0xffdf9a, 9, 6, 2) : null; if (lamp) { lamp.position.set(0, top + h * 0.75, 0.45); c.add(lamp); const halo = new THREE.Mesh(new THREE.SphereGeometry(h * 0.62, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.3, depthWrite: false })); halo.position.set(0, top + h * 0.66, 0); c.add(halo); }
      c.live((t, d, now) => { fill.scale.y = Math.max(0.004, H * u(t)); f.live?.({ act: person ? 'run' : 'work', dist: now * 2.4, now }); if (!person && !lamp && /motor|engine|drill|pump|machine|mixer|mower|generator/.test(noun)) { g.position.x = 0.0035 * Math.sin(now * 70); g.position.y = top + 0.002 * Math.sin(now * 93); } });
    },
    marks: (t) => [{ x: 0, y: top + h + 0.1, z: 0, label: said('P', Pw, 'W'), bare: true }, { x: x1 + 0.2, y: top + 0.07 + H * u(t), z: 0, label: said('E', E1(t), 'J') }, { x: x1, y: top + H + 0.24, z: 0, label: said('t', +(T * u(t)).toPrecision(3), 's'), small: true, bare: true }],
  });
}

/* ── light, from a torch to a mirror a long way off ── */
export function lightRuns({ v, words, like, mover, makeObjects, figureOf }) {
  const s = v('s'), T = v('t'), V = v('v'); if (![s, T, V].every(fin)) return null; const tMax = 5, L = 9, y = 1.05, x = (t) => -L / 2 + 0.3 + (L - 0.5) * clamp((t - 0.4) / (tMax - 0.9), 0, 1);
  return like('light-runs', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y }), () => ({ x: 1, y: 0 }), { size: { lift: 0, r: 0.2, top: 0.3 } })], {
    backdrop: 'hill', mood: 'moon', ruler: false, ground: '#2c4034', ink: WHITE, box: { xLo: -L / 2 - 0.7, xHi: L / 2 + 0.7, yLo: 0, yHi: 3 }, cam: { fit: true, frame: 1.05, yaw: -12, pitch: 9, fov: 38, lookY: 0.42, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), oak = K.M.oak || K.matt(0xa87a48), torch = figureOf(c, O, 'torch', {}), g = new THREE.Group(); g.add(torch.o); g.scale.setScalar(3.4); g.position.set(-L / 2 - 0.08, y - 0.1, 0); const post = K.mesh(new THREE.CylinderGeometry(0.06, 0.08, y - 0.1, 24), oak); post.position.set(-L / 2 - 0.08, (y - 0.1) / 2, 0); c.add(g, post);
      const frame = K.rounded(0.08, 1.3, 1, 0.03, oak), face = K.mesh(new THREE.PlaneGeometry(0.86, 1.16).rotateY(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdfeaf2, metalness: 0.85, roughness: 0.12 }), false), leg = K.mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 24), oak); frame.position.set(L / 2 + 0.05, y, 0); face.position.set(L / 2 + 0.005, y, 0); leg.position.set(L / 2 + 0.05, 0.25, 0); c.add(frame, face, leg);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 20, 1, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0.55, depthWrite: false })), head = new THREE.Group(); for (const [r, o] of [[0.09, 1], [0.17, 0.4], [0.3, 0.16]]) head.add(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: o, depthWrite: false }))); beam.position.set(-L / 2 + 0.3, y, 0); c.add(beam, head);
      const st = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 200), M = new THREE.Matrix4(), rn = K.rng(9); for (let i = 0; i < 200; i++) { const q = 0.03 + 0.05 * rn(); M.makeScale(q, q, q); M.setPosition((rn() - 0.5) * 90, 4 + rn() * 30, -36); st.setMatrixAt(i, M); } const land = K.mesh(new THREE.CircleGeometry(70, 48).rotateX(-Math.PI / 2), K.matt(0x2f4a38), false); land.position.y = -0.01; c.add(st, land);
      c.live((t) => { beam.scale.x = Math.max(0.001, x(t) - x(0)); head.position.set(x(t), y, 0); head.visible = t > 0.4; });
    },
    forces: () => [], marks: (t) => [{ x: x(t), y: y + 0.42, z: 0, label: said('v', V, 'm s^-1'), bare: true }, { x: 0, y: 0.14, z: 0.9, label: said('s', s, 'm'), bare: true }, ...(t >= tMax - 0.5 ? [{ x: L / 2, y: y + 0.95, z: 0, label: said('t', T, 's'), bare: true }] : [])],
  });
}
