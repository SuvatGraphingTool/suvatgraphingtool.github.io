// stages-common3d.js — the 3D for js/scene/setups-common.js: a fall into mud, a load hanging back in a car, an elastic
// pulled out along a bench. Each is a like() scene as js/render/sketch3d.js takes them; the numbers are the engine's.

import { quantityText } from './sketch2d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), RAD = Math.PI / 180;
const said = (s, x, u) => quantityText(s, x, u), INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

/* ── let go from a height, into something soft that stops it ── */
export function sinksIn({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [m, H, d, v0, R] = ['m', 'H', 'd', 'v', 'R'].map((s) => v(s)), g = v('g') || 9.8; if (![m, H, d, v0, R].every((x) => fin(x) && x > 0)) return null;
  // the fall drawn to a height that fits, and the hole deep enough to be seen; its own times slowed by the same share
  const k = Math.min(3.1 / H, 1.6), HH = H * k, dd = clamp(d * k, 0.34, 0.7), tf = 1.9, ts = 0.7, tMax = tf + ts + 1.2, noun = things[0]?.is || 'ball', S = 0.62; let h = S;
  const B = 0.95, y = (t) => B + (t < tf ? HH * (1 - (t / tf) ** 2) : -dd * (1 - (1 - clamp((t - tf) / ts, 0, 1)) ** 2)), w = (t) => (t < tf ? v0 * (t / tf) : v0 * Math.max(0, 1 - (t - tf) / ts)), kind = /\bsnow|haystack|\bhay\b|foam|custard|jelly|sand|clay|soil|soft ground/.exec(words)?.[0] || 'mud', hue = { snow: 0xf3f7fa, sand: 0xe2c78d, haystack: 0xd9b455, hay: 0xd9b455, foam: 0xf2d74e, custard: 0xf3d25b, jelly: 0xc8404a, clay: 0xa8694a, soil: 0x5f4430, 'soft ground': 0x6e5238, mud: 0x5b412c }[kind];
  return like('sinks-in', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), (t) => ({ x: 0, y: -w(t) }), { size: { lift: 0.3, r: 0.4, top: 0.5 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -2.3, xHi: 2.3, yLo: 0, yHi: HH + B + 0.8 }, cam: { fit: true, frame: 1.05, yaw: 14, pitch: 7, fov: 36, lookY: 0.5, lim: 60, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), soft = K.matt(hue, { roughness: 0.95 }), glass = new THREE.MeshStandardMaterial({ color: 0xdff1f5, transparent: true, opacity: 0.16, roughness: 0.1, depthWrite: false });
      // a pit of it raised on the grass with a clear front, so the depth it sinks is seen
      const box = new THREE.Group(), W = 2.6, D = 1.7; c.add(box, K.country(0, 22, { back: 12, trees: 26, seed: 47 })); box.position.y = B;
      const wood = K.M.oak || K.matt(0xb98a55); for (const [x, z, a, b] of [[-W / 2, -D / 2, 0.08, D], [W / 2, -D / 2, 0.08, D], [0, -D, W, 0.08]]) { const p = K.rounded(a, B + 0.06, b, 0.012, wood); p.position.set(x, -B / 2 + 0.03, z + 0.4); box.add(p); } const front = K.mesh(new THREE.PlaneGeometry(W, B), glass, false); front.position.set(0, -B / 2, 0.41); box.add(front);
      const floor = K.rounded(W + 0.1, 0.1, D + 0.1, 0.01, wood); floor.position.set(0, -B + 0.0, -D / 2 + 0.4); box.add(floor); const body = K.mesh(new THREE.BoxGeometry(W - 0.09, B - 0.02, D - 0.55), soft); body.position.set(0, -B / 2 - 0.01, -D / 2 + 0.13); box.add(body);
      const skin = K.mesh(new THREE.BoxGeometry(W - 0.09, B - 0.02, 0.38), new THREE.MeshStandardMaterial({ color: hue, transparent: true, opacity: 0.42, roughness: 0.8, depthWrite: false }), false); skin.position.set(0, -B / 2 - 0.01, 0.2); box.add(skin);
      const f = figureOf(c, O, noun, { kg: m }), o = new THREE.Group(); f.o.scale.multiplyScalar(S / Math.max(f.L, f.h, 1e-4)); const bx = new THREE.Box3().setFromObject(f.o), q = bx.getCenter(new THREE.Vector3()); h = bx.max.y - bx.min.y; f.o.position.sub(new THREE.Vector3(q.x, bx.min.y, q.z)); o.add(f.o); c.add(o);
      const drops = Array.from({ length: 18 }, (_, i) => { const p = K.mesh(new THREE.SphereGeometry(0.03 + 0.02 * (i % 3), 12, 8), soft); p.userData = { a: (i / 18) * 2 * Math.PI, u: 0.7 + 0.35 * (i % 4) }; c.add(p); return p; });
      c.live((t, dn, now) => { o.position.set(0, y(t), 0.12); f.live?.({ now, act: 'stand' }); const s = t - tf; for (const p of drops) { const { a, u } = p.userData; p.visible = s > 0 && s < 0.7; p.position.set(Math.cos(a) * (0.25 + u * s), B + Math.max(0.01, 2.3 * u * s - 4 * s * s), 0.12 + Math.sin(a) * (0.25 + 0.7 * u * s)); } });
    },
    forces: (t) => { const Y = y(t), out = []; if (t < tf ? t > 0.25 : w(t) > 0.05 * v0) out.push(arrowAt(-0.5, Y + h * 0.6, 0, -1, 0.15 + (0.75 * w(t)) / v0, Math.abs(t - tf) < 0.3 ? said('v', v0, 'm s^-1') : 'v', { z: 0.3, hue: 'vel' })); if (t >= tf + 0.12) out.push(arrowAt(0.12, Y + h, 0, 1, 0.95, said('R', R, 'N'), { z: 0.5 }), arrowAt(0.42, Y + h * 0.5, 0, -1, clamp((0.95 * m * g) / R, 0.22, 0.8), said('', m * g, 'N').replace(/^[^\d]*/, ''), { z: 0.5 })); return out; },
    marks: (t) => [{ x: 1.75, y: B + HH / 2, z: 0, label: said('H', H, 'm'), bare: true }, ...(t > tf + ts ? [{ x: 0.95, y: B - dd / 2, z: 0.45, label: said('d', d, 'm'), bare: true }] : [])],
  });
}

/* ── hanging from the roof of something speeding up: the string leans back ── */
export function hangsBack({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const th = v('theta'), a = v('a'), T0 = v('T'), m = v('m'); if (!fin(th) || !fin(a) || !(th > 0 && th < 80)) return null; const slow = /brak|decelerat|slow/.test(words), dir = slow ? 1 : -1, noun = things[0]?.is || 'ball', light = !!(res.values || []).find((q) => q.sym === 'm')?.assumed, rail = /\b(train|carriage|tram)\b/.test(words), air = /plane/.test(words);
  const top = 2.35, L = 1.05, e = th * RAD, tMax = 6, lean = (t) => e * clamp(1 - Math.exp(-2.2 * t) * Math.cos(5 * t), 0, 1.3), at = (t) => ({ x: dir * L * Math.sin(lean(t)), y: top - L * Math.cos(lean(t)) }), S = 0.5, go = (t) => (slow ? 9 * t - 0.55 * t * t : 1.2 * t + 0.55 * t * t);
  return like('hangs-back', tMax, [mover('A', '', tMax, at, () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.3, top: 0.3 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -1.75, xHi: 1.75, yLo: 0.2, yHi: top + 0.3 }, cam: { fit: true, frame: 1.02, yaw: 9, pitch: 4, fov: 36, lookY: 0.5, lim: 40, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), wall = K.matt(rail ? 0xe9e4d6 : air ? 0xeef1f3 : 0x3f4a55, { roughness: 0.85 }), trim = K.matt(rail ? 0x3b6e5b : air ? 0x7f8d99 : 0x222a31, { roughness: 0.7 }), z0 = -0.8;
      // the inside of it: a floor, a roof, the far side with two windows, and the country going by outside
      const box = (w, h, d, x, y, z, mt) => { const p = K.rounded(w, h, d, 0.02, mt); p.position.set(x, y, z); c.add(p); return p; }; box(4.4, 0.08, 1.7, 0, 0.36, 0, trim); box(4.4, 0.1, 1.7, 0, top + 0.07, 0, wall); box(4.4, 0.72, 0.08, 0, 0.74, z0, wall); box(4.4, 0.34, 0.08, 0, top - 0.13, z0, wall); for (const x of [-2.1, 0, 2.1]) box(0.24, 1.3, 0.08, x, 1.62, z0, wall); for (const x of [-1.05, 1.05]) box(1.9, 0.05, 0.1, x, 1.1, z0 + 0.03, trim);
      for (const x of [-1.35, 1.35]) { const cloth = K.matt(rail ? 0x7a2f3b : 0x2f5d8a, { roughness: 0.95 }); box(0.72, 0.16, 0.6, x, 0.78, -0.42, cloth); box(0.14, 0.72, 0.6, x - 0.36, 1.1, -0.42, cloth); box(0.6, 0.38, 0.5, x, 0.55, -0.42, trim); }
      const out = new THREE.Group(); c.add(out); const span = 30, posts = []; for (let i = 0; i < 12; i++) { const p = new THREE.Group(); if (air) { const m1 = K.mesh(new THREE.IcosahedronGeometry(0.8 + 0.3 * (i % 3), 2), K.matt(0xffffff), false); m1.scale.set(1.8, 0.6, 1); m1.position.y = 0.6 + (i % 4) * 0.7; p.add(m1); } else { const tr = K.mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.6, 12), K.matt(0x7a5a3c)); tr.position.y = 0.8; const hd = K.mesh(new THREE.IcosahedronGeometry(0.95, 1), K.matt([0x5f9a45, 0x4d8a3c, 0x73a94f][i % 3], { flatShading: true })); hd.position.y = 2.2; p.add(tr, hd); } p.position.z = -6 - 2.2 * (i % 3); out.add(p); posts.push({ p, x: (i / 12) * span }); }
      const f = figureOf(c, O, noun, { kg: m }), g = new THREE.Group(); f.o.scale.multiplyScalar(S / Math.max(f.L, f.h, 1e-4)); const bx = new THREE.Box3().setFromObject(f.o), q = bx.getCenter(new THREE.Vector3()); f.o.position.sub(new THREE.Vector3(q.x, bx.max.y, q.z)); g.add(f.o); c.add(g); const cd = K.cord(0.01); c.add(cd.o); const hook = K.mesh(new THREE.TorusGeometry(0.035, 0.009, 10, 24), K.M.steel || K.paint(0x8a949b)); hook.position.set(0, top, 0); c.add(hook); const plumb = K.mesh(new THREE.BoxGeometry(0.008, 1.15, 0.008), new THREE.MeshBasicMaterial({ color: 0x8b8478 }), false); plumb.position.set(0, top - 0.57, 0); c.add(plumb);
      c.live((t, d, now) => { const p = at(t); g.position.set(p.x, p.y, 0); g.rotation.z = dir * lean(t); cd.set({ x: 0, y: top, z: 0 }, { x: p.x, y: p.y, z: 0 }); const s = go(t); for (const o of posts) o.p.position.x = ((((o.x - s) % span) + span) % span) - span / 2; f.live?.({ now, act: 'stand' }); });
    },
    forces: (t) => { const p = at(t), q = lean(t); return [...(fin(T0) && !light ? [arrowAt(p.x, p.y, -dir * Math.sin(q), Math.cos(q), 0.62, said('T', T0, 'N'), { z: 0.12 }), arrowAt(p.x, p.y - 0.28, 0, -1, 0.62 * Math.cos(e), said('', m * (v('g') || 9.8), 'N').replace(/^[^\d]*/, ''), { z: 0.3 })] : []), arrowAt(slow ? -0.35 : 0.55, 0.62, slow ? -1 : 1, 0, 0.8, said('a', a, 'm s^-2'), { z: 0.7, hue: 'acc' })]; },
    marks: (t) => (t > 1.6 ? [{ x: dir * 0.62 * Math.sin(e / 2) + dir * 0.08, y: top - 0.78, z: 0.05, label: said('', th, '°').replace(/^[^\d]*/, ''), small: true, bare: true }] : []),
  });
}

/* ── an elastic string or a spring, fixed at one end and pulled out along a bench ── */
export function stretchedOut({ words, v, like, mover, arrowAt }) {
  const [l, D, x, lam, T0, U] = ['l', 'D', 'x', 'lambda', 'T', 'E'].map((s) => v(s)); if (![l, D, x, T0].every((q) => fin(q) && q > 0)) return null; const spring = /\bspring\b/.test(words), top = 0.9, y = top + 0.16, k = 1.9 / D, x0 = -1.1, tMax = 4.4, q = (t) => { const u = clamp((t - 0.5) / 2.4, 0, 1); return u * u * (3 - 2 * u); }, end = (t) => x0 + (l + x * q(t)) * k;
  return like('stretched-out', tMax, [mover('A', '', tMax, (t) => ({ x: end(t), y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.1, top: 0.1 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, ink: INK, room: { x0: -2.4, x1: 2.4 }, box: { xLo: -1.4, xHi: 1.55, yLo: top - 0.2, yHi: top + 0.85 }, cam: { fit: true, frame: 1.05, yaw: 12, pitch: 15, fov: 34, lookY: 0.45, lim: 60, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, steel = K.M.steel || K.paint(0x9aa4ab); c.add(K.bench(-1.9, 1.9, top, 0.8)); const block = K.rounded(0.14, 0.34, 0.3, 0.012, K.M.darkWood); block.position.set(x0 - 0.07, top + 0.17, 0); c.add(block); const eye = (X) => { const e = K.mesh(new THREE.TorusGeometry(0.032, 0.008, 10, 26), steel); e.position.set(X, y, 0); c.add(e); return e; }; eye(x0 + 0.02); const ring = eye(0);
      const N = spring ? 520 : 60, tube = spring ? 0.011 : 0.013, pts = (E1) => { const out = [], a = x0 + 0.045, b = E1 - 0.03; for (let i = 0; i <= N; i++) { const u = i / N, on = spring ? clamp(Math.min(u, 1 - u) * 18, 0, 1) : 0; out.push(new THREE.Vector3(a + (b - a) * u, y + 0.055 * on * Math.cos(u * 26 * 2 * Math.PI), 0.055 * on * Math.sin(u * 26 * 2 * Math.PI))); } return out; };
      const mat = spring ? steel : K.matt(0xc65a3a, { roughness: 0.7 }), cord = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts(end(0))), N, tube, 8), mat); c.add(cord); let was = -1;
      const cuff = K.mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.3, 24).rotateZ(Math.PI / 2), K.matt(0xd59a72)), hand = K.mesh(new THREE.SphereGeometry(0.072, 24, 18), K.matt(0xe2ab84)), arm = K.mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.7, 24).rotateZ(Math.PI / 2), K.matt(0x2f5d8a)); hand.scale.set(1.2, 0.9, 0.95); c.add(cuff, hand, arm);
      for (const [X, h] of [[x0 + l * k, 0x8b8478]]) { const f = K.mesh(new THREE.BoxGeometry(0.008, 0.3, 0.008), new THREE.MeshBasicMaterial({ color: h }), false); f.position.set(X, top + 0.15, 0.2); c.add(f); }
      c.live((t) => { const e = end(t); ring.position.x = e; hand.position.set(e + 0.1, y, 0); cuff.position.set(e + 0.28, y, 0); arm.position.set(e + 0.72, y + 0.01, 0); if (Math.abs(e - was) > 1e-4) { was = e; cord.geometry.dispose(); cord.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts(e)), N, tube, 8); } });
    },
    forces: (t) => (q(t) > 0.1 ? [arrowAt(end(t) - 0.02, y + 0.13, -1, 0, 0.12 + 0.45 * q(t), said('T', T0, 'N'), { z: 0.05 })] : []),
    marks: (t) => [{ x: x0 + (l * k) / 2, y: top + 0.02, z: 0.34, label: said('l', l, 'm'), small: true, bare: true }, ...(q(t) > 0.9 ? [{ x: x0 + (l + x / 2) * k, y: top + 0.02, z: 0.34, label: said('x', x, 'm'), small: true, bare: true }, ...(fin(U) ? [{ x: x0 + 0.5, y: y + 0.45, z: 0, label: said('E', U, 'J'), bare: true }] : []), ...(fin(lam) ? [{ x: x0 + 0.5, y: y + 0.62, z: 0, label: said('lambda', lam, 'N'), small: true, bare: true }] : [])] : [])],
  });
}

/* ── a washing machine's drum, seen through its door, with something carried round on it ── */
export function drumSpin({ words, v, like, mover, arrowAt }) {
  const [N, r, sp] = ['N', 'r', 'v'].map((s) => v(s)), acc = v('a'); if (![N, r, sp].every((q) => fin(q) && q > 0) || !/washing machine|tumble dryer|spin dryer|\bdryer\b/.test(words)) return null;
  // (at its true rate it would be a blur: it turns slowly here, and the numbers are its own)
  const rr = 0.36, cy = 0.78, tMax = 6, A = (t) => -2 * Math.PI * 0.35 * clamp(t, 0, tMax) + 2.2, q = rr - 0.075, at = (t) => ({ x: q * Math.cos(A(t)), y: cy + q * Math.sin(A(t)) });
  return like('drum-spin', tMax, [mover('A', '', tMax, at, () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.05, top: 0.05 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { x0: -2.4, x1: 2.4 }, box: { xLo: -0.95, xHi: 0.95, yLo: 0, yHi: 1.6 }, cam: { fit: true, frame: 1.05, yaw: 20, pitch: 6, fov: 34, lookY: 0.5, lim: 60, lean: 0 },
    build(c) {
      const { P: K, THREE } = c, white = K.paint(0xf3f4f2), steel = K.M.steel || K.paint(0xb9c1c6), dark = K.paint(0x2a3036), W = 1.16, H = 1.42, D = 1.0, zf = 0.12;
      // the case: four sides and a front with a round hole in it, so the drum is seen turning inside
      const s = new THREE.Shape(); s.moveTo(-W / 2, 0.06); s.lineTo(W / 2, 0.06); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.closePath(); const hole = new THREE.Path(); hole.absarc(0, cy, rr + 0.03, 0, Math.PI * 2, true); s.holes.push(hole);
      const front = K.mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 72 }), white); front.position.z = zf; c.add(front);
      for (const [a, b, d, x, y, z] of [[0.04, H - 0.06, D, -W / 2 + 0.02, H / 2 + 0.03, zf - D / 2], [0.04, H - 0.06, D, W / 2 - 0.02, H / 2 + 0.03, zf - D / 2], [W, 0.05, D + 0.06, 0, H + 0.02, zf - D / 2 + 0.03], [W, H - 0.06, 0.04, 0, H / 2 + 0.03, zf - D]]) { const p = K.rounded(a, b, d, 0.012, white); p.position.set(x, y, z); c.add(p); }
      const panel = K.rounded(W - 0.08, 0.16, 0.02, 0.008, K.paint(0xdfe3e4)); panel.position.set(0, H - 0.1, zf + 0.062); c.add(panel); const knob = K.mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 36).rotateX(Math.PI / 2), steel); knob.position.set(0.36, H - 0.1, zf + 0.09); c.add(knob); const tray = K.rounded(0.3, 0.1, 0.02, 0.006, white); tray.position.set(-0.36, H - 0.1, zf + 0.075); c.add(tray); const screen = K.rounded(0.2, 0.07, 0.012, 0.004, dark); screen.position.set(0.06, H - 0.1, zf + 0.075); c.add(screen);
      const drum = new THREE.Group(); drum.position.set(0, cy, zf - 0.06); c.add(drum); const shell = K.mesh(new THREE.CylinderGeometry(rr, rr, 0.55, 80, 1, true).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc3cacf, metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide })); shell.position.z = -0.28; drum.add(shell); const back = K.mesh(new THREE.CircleGeometry(rr, 72), new THREE.MeshStandardMaterial({ color: 0xaab3b9, metalness: 0.4, roughness: 0.45 })); back.position.z = -0.55; drum.add(back);
      const dot = new THREE.InstancedMesh(new THREE.CircleGeometry(0.011, 10), new THREE.MeshBasicMaterial({ color: 0x59636a }), 84), m4 = new THREE.Matrix4(); let n = 0; for (const [R, k] of [[0.08, 8], [0.15, 16], [0.225, 26], [0.3, 34]]) for (let i = 0; i < k; i++) { const a = (i / k) * 2 * Math.PI; dot.setMatrixAt(n++, m4.makeTranslation(R * Math.cos(a), R * Math.sin(a), -0.545)); } drum.add(dot);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * Math.PI + 0.9, fin0 = K.rounded(0.075, 0.05, 0.46, 0.015, K.paint(0x8f9aa1)); fin0.position.set((rr - 0.03) * Math.cos(a), (rr - 0.03) * Math.sin(a), -0.28); fin0.rotation.z = a; drum.add(fin0); }
      // what goes round: a sock pressed flat against the drum
      const wool = K.matt(0xc8322c, { roughness: 0.95 }), band = K.matt(0xf6f1e4, { roughness: 0.95 }), sock = new THREE.Group(), leg = K.rounded(0.09, 0.15, 0.06, 0.025, wool), foot = K.rounded(0.15, 0.08, 0.06, 0.028, wool), cuff = K.rounded(0.096, 0.035, 0.066, 0.014, band); leg.position.y = 0.045; foot.position.set(0.03, -0.035, 0); cuff.position.y = 0.12; sock.add(leg, foot, cuff); sock.position.set(q, 0, -0.08); sock.rotation.z = -0.15; drum.add(sock);
      const ring = K.mesh(new THREE.TorusGeometry(rr + 0.055, 0.035, 20, 90), steel); ring.position.set(0, cy, zf + 0.06); c.add(ring); const glass = new THREE.Mesh(new THREE.CircleGeometry(rr + 0.03, 64), new THREE.MeshStandardMaterial({ color: 0xdff1f5, transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false })); glass.position.set(0, cy, zf + 0.055); c.add(glass);
      c.live((t) => { drum.rotation.z = A(t); });
    },
    forces: (t) => { const p = at(t), a = A(t); return [arrowAt(p.x, p.y, Math.sin(a), -Math.cos(a), 0.42, said('v', sp, 'm s^-1'), { z: 0.24, hue: 'vel' }), ...(fin(acc) ? [arrowAt(p.x, p.y, -Math.cos(a), -Math.sin(a), 0.27, said('a', acc, 'm s^-2'), { z: 0.26, hue: 'acc' })] : [])]; },
    marks: () => [{ x: 0, y: 1.54, z: 0.2, label: `${said('N', N, 'rev min^-1')}, ${said('r', r, 'm')}`, small: true, bare: true }],
  });
}
