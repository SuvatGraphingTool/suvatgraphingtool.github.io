// stages-seen3d.js — PAST A WINDOW, and how far above it the fall began; AFLOAT WITH SO MUCH OF IT UNDER, and what that says of what
// it is made of. Stages as js/render/sketch3d.js calls them: the numbers are the engine's.

import { T, num } from '../notation.js';
import { quantityText as said } from './sketch2d.js';
import { objectOf } from '../scene/objects.js';
import { pullerIn } from './stages-more3d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true });
const INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };
const upright = (K, x, y0, y1, z = 0, w = 0.02) => [[w, y1 - y0, w, (y0 + y1) / 2], [w * 9, w, w, y0], [w * 9, w, w, y1]].map(([a, b, c, y]) => { const q = K.rounded(a, b, c, w * 0.2, K.M.black); q.position.set(x, y, z); return q; });

/** a brick wall's face, its courses laid in lines of mortar */
export function brickFace(K, THREE, w, h, d, colour = 0xa9583f) {
  const g = new THREE.Group(), core = K.rounded(w, h, d, 0.01, K.matt(0xcdc0ae, { roughness: 1 })); core.position.y = h / 2; g.add(core);
  const bh = 0.15, bw = 0.46, rows = Math.floor(h / bh), cols = Math.ceil(w / bw) + 1, n = rows * cols, q = new THREE.InstancedMesh(new THREE.BoxGeometry(bw - 0.03, bh - 0.028, 0.03), K.matt(0xffffff, { roughness: 0.95 }), n), M = new THREE.Matrix4(), C = new THREE.Color(), r = K.rng(41); let i = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { let a = -w / 2 + (x - (y % 2 ? 0.5 : 0)) * bw, b = a + bw - 0.03; a = Math.max(a, -w / 2); b = Math.min(b, w / 2); const L = b - a, out = L < 0.02; M.makeScale(out ? 0 : L / (bw - 0.03), out ? 0 : 1, out ? 0 : 1); M.setPosition(out ? 0 : (a + b) / 2, (y + 0.5) * bh, d / 2 + 0.006); q.setMatrixAt(i, M); q.setColorAt(i++, C.setHex(colour).offsetHSL(0, 0, (r() - 0.5) * 0.09)); }
  q.receiveShadow = true; g.add(q); return g;
}

/* ── let fall past a window: how tall it is, how long it takes, and how far above it the fall began ── */
export function pastWindow({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const h = v('h'), T0 = v('t'), d = v('d'), u = v('u'), g = v('g') || 9.8; if (![h, T0, d].every((x) => fin(x) && x > 0)) return null;
  const k = Math.min(1.25, 8 / (d + h + 1)), H = h * k, D = d * k, y1 = 0.95, y2 = y1 + H, y0 = y2 + D, Tg = Math.sqrt((2 * (y0 - 0.12)) / k / g), tMax = 5, real = (t) => (clamp(t, 0, tMax) / tMax) * Tg, y = (t) => Math.max(0.12, y0 - 0.5 * g * real(t) ** 2 * k), tA = (Math.sqrt((2 * d) / g) / Tg) * tMax, tB = ((Math.sqrt((2 * d) / g) + T0) / Tg) * tMax;
  const W = clamp(H * 0.62, 0.8, 3), top = y0 + 0.5, wide = Math.max(W * 2.6, (top) * 0.62), noun = things[0]?.is || 'stone', x0 = 0;
  return like('past-window', tMax, [mover('A', '', tMax, (t) => ({ x: x0, y: y(t) }), (t) => ({ x: 0, y: -g * real(t) }), { zAt: () => 0.42, size: { lift: 0, r: 0.1, top: 0.1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -wide / 2 - 0.3, xHi: wide / 2 + 0.6, yLo: 0, yHi: top + 0.3 }, cam: { fit: true, frame: 1.03, yaw: 14, pitch: 4, fov: 38, lookY: 0.5, lim: 65 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), wall = brickFace(K, THREE, wide, top - 0.12, 0.5), white = K.matt(0xf4f2ec, { roughness: 0.5 }), box = (w, hh, dd, x, yy, z, m) => { const q = K.rounded(w, hh, dd, Math.min(w, hh, dd) * 0.12, m); q.position.set(x, yy, z); c.add(q); return q; };
      wall.position.z = -0.25; c.add(wall, K.country(0, Math.max(26, wide * 3), { back: 13, trees: 30, seed: 61 })); box(wide + 0.3, 0.14, 0.75, 0, top - 0.05, -0.2, K.matt(0xcfc7b8)); box(wide + 1.2, 0.06, 2.2, 0, 0.01, 0.8, K.M.concrete);
      box(W, H, 0.05, 0, (y1 + y2) / 2, 0.03, new THREE.MeshStandardMaterial({ color: 0x3d5468, roughness: 0.1, metalness: 0.3 })); for (const s of [-1, 0, 1]) box(0.07, H, 0.09, (s * (W - 0.05)) / 2, (y1 + y2) / 2, 0.06, white); for (const q of [0, 0.5, 1]) box(W, 0.07, 0.09, 0, y1 + 0.03 + (H - 0.06) * q, 0.06, white);
      box(W + 0.34, 0.09, 0.26, 0, y1 - 0.07, 0.12, K.matt(0xd9d2c4)); box(W + 0.4, 0.2, 0.12, 0, y2 + 0.13, 0.04, K.matt(0xd9d2c4)); for (const s of [-1, 1]) box(W * 0.2, H - 0.08, 0.02, s * W * 0.37, (y1 + y2) / 2, 0.066, K.matt(0xc7694a, { roughness: 1 }));
      const X = W / 2 + 0.42; c.add(...upright(K, X, y1, y2, 0.42), ...upright(K, X, y2, y0, 0.42)); const f = figureOf(c, O, noun), gr = new THREE.Group(), sz = clamp(0.3 / Math.max(f.L, f.h, 1e-4), 0.02, 6); if (!f.person) f.o.scale.multiplyScalar(sz); f.o.position.y = f.person ? 0 : -(f.h * sz) / 2; gr.add(f.o); c.add(gr);
      const ghost = [y0, y2, y1].map((q) => { const r = K.mesh(new THREE.TorusGeometry(0.2, 0.012, 8, 40), K.M.black, false); r.position.set(x0, q, 0.42); c.add(r); return r; }); void ghost;
      c.live((t, q, now) => { gr.position.set(x0, y(t), 0.42); gr.rotation.z = -1.3 * real(t); f.live?.({ now }); });
    },
    forces: (t) => (fin(u) && t >= tA && tB > tA ? [arrowAt(-0.22, y2, 0, -1, clamp(H * 0.42, 0.35, 0.9), said('u', u, 'm s^-1'), { z: 0.45, hue: 'vel' })] : []),
    marks: (t) => { const X = W / 2 + 0.42; return [{ x: X + 0.42, y: (y1 + y2) / 2, z: 0.42, label: T`${n3(h)} [m]`, bare: true }, { x: X + 0.62, y: (y2 + y0) / 2, z: 0.42, label: said('d', d, 'm'), bare: true }, ...(t >= tA ? [{ x: -W / 2 - 0.5, y: (y1 + y2) / 2, z: 0.42, label: T`${n3(Math.min(T0, real(t) - real(tA)))} [s]`, bare: true }] : [])]; },
  });
}

/** how far up a thing one unit tall the water comes, for a part f of its volume to be under: a block, a log on its side, a rounded lump */
function deepFor(f, shape) {
  if (shape === 'box') return f; const part = shape === 'log' ? (q) => { const a = 2 * Math.acos(clamp(1 - 2 * q, -1, 1)); return (a - Math.sin(a)) / (2 * Math.PI); } : (q) => q * q * (3 - 2 * q);
  let a = 0, b = 1; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (part(m) < f) a = m; else b = m; } return (a + b) / 2;
}

/* ── afloat, so much of it under: the waterline where that part of its volume is below it ── */
export function floatsPart({ things, v, like, mover, arrowAt }) {
  const f = v('f'), w = v('w'), D0 = v('D'); if (![f, w, D0].every((x) => fin(x) && x > 0) || f >= 1) return null; const noun = things[0]?.is || 'block', ice = /\bice|berg/.test(noun), shape = /\blog\b|cylinder|barrel|\btree\b/.test(noun) ? 'log' : /iceberg|\bball|sphere|apple|orange|buoy|duck/.test(noun) ? 'round' : 'box';
  const Hh = shape === 'log' ? 0.62 : 0.72, L = shape === 'log' ? 1.35 : ice ? 1.35 : 1.0, deep = deepFor(f, shape) * Hh, wl = 1.02, tMax = 4, bob = (t) => 0.03 * Math.sin(2.6 * t) * Math.exp(-0.45 * t), y = (t) => wl - deep + Hh / 2 + bob(t), W2 = 2.5, dp = 1.35, high = 1.42;
  return like('floats-part', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.4, top: 0.4 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { x0: -3, x1: 3 }, box: { xLo: -1.35, xHi: 1.85, yLo: 0, yHi: 1.85 }, cam: { fit: true, frame: 1.06, yaw: 16, pitch: 7, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, gl = new THREE.MeshPhysicalMaterial({ color: 0xdcebf0, transparent: true, opacity: 0.14, roughness: 0.04, side: THREE.DoubleSide, depthWrite: false }), wa = new THREE.MeshPhysicalMaterial({ color: ice ? 0x2f86a8 : 0x4f9fc4, transparent: true, opacity: 0.38, roughness: 0.06, depthWrite: false });
      const base = K.rounded(W2 + 0.12, 0.07, dp + 0.12, 0.02, K.M.darkWood), wt = K.mesh(new THREE.BoxGeometry(W2 - 0.03, wl - 0.07, dp - 0.03), wa, false), tank = K.mesh(new THREE.BoxGeometry(W2, high, dp), gl, false); base.position.y = 0.035; wt.position.y = 0.07 + (wl - 0.07) / 2; tank.position.y = 0.07 + high / 2; for (const x of [-1, 1]) for (const z of [-1, 1]) { const e = K.rounded(0.028, high, 0.028, 0.004, K.M.steel); e.position.set((x * W2) / 2, 0.07 + high / 2, (z * dp) / 2); c.add(e); }
      const g = new THREE.Group(), wood = K.matt(0xc08a52, { roughness: 0.85 }), body = ice ? new THREE.MeshPhysicalMaterial({ color: 0xe6f4fa, roughness: 0.25, clearcoat: 0.5, flatShading: true }) : wood;
      if (shape === 'log') { const q = K.mesh(new THREE.CylinderGeometry(Hh / 2, Hh / 2, L, 40).rotateZ(Math.PI / 2), K.matt(0x7a5334, { roughness: 1 })); g.add(q); for (const s of [-1, 1]) { const e = K.mesh(new THREE.CylinderGeometry(Hh / 2 - 0.03, Hh / 2 - 0.03, 0.012, 40).rotateZ(Math.PI / 2), K.matt(0xe0bb86)); e.position.x = s * (L / 2 + 0.004); g.add(e); for (const r of [0.08, 0.15, 0.22]) { const o = K.mesh(new THREE.TorusGeometry(r, 0.006, 6, 40).rotateY(Math.PI / 2), K.matt(0xa8763f), false); o.position.x = s * (L / 2 + 0.012); g.add(o); } } }
      else if (shape === 'round') { const G = new THREE.IcosahedronGeometry(Hh / 2, ice ? 1 : 4), q = K.mesh(G, ice ? body : K.paint(0xd2452f)); q.scale.set(ice ? L / Hh : 1, 1, ice ? 1.2 : 1); g.add(q); }
      else { const q = K.rounded(L, Hh, 0.72, 0.03, body); g.add(q); if (!ice) for (let i = 0; i < 5; i++) { const r = K.rounded(L - 0.06, 0.006, 0.004, 0.001, K.matt(0x9a6a38)); r.position.set(0, -Hh / 2 + 0.1 + i * 0.13, 0.362); g.add(r); } }
      c.add(base, g, wt, tank); const line = K.mesh(new THREE.BoxGeometry(W2 - 0.02, 0.008, 0.008), K.matt(0x1d6f92), false); line.position.set(0, wl, dp / 2); c.add(line); c.live((t) => { g.position.y = y(t); g.rotation.z = 0.5 * bob(t + 0.4); });
      const X = L / 2 + 0.2; c.add(...upright(K, X, wl - deep, wl, 0.4, 0.014));
    },
    // (the two that balance: the same size, whatever it is)
    forces: (t) => [arrowAt(-0.14, y(t), 0, -1, 0.62, 'Weight', { z: 0.5 }), arrowAt(0.14, y(t) - Hh / 2 + 0.02, 0, 1, 0.62, 'Upthrust', { z: 0.5 })], marks: (t) => [{ x: L / 2 + 0.52, y: wl - deep / 2, z: 0.4, label: v('U') > 0 ? T`${n3(v('U'))} [m^3] ${'under'}` : `${n3(f * 100)}% ${'under'}`, bare: true }, ...(v('U') > 0 ? [{ x: L / 2 + 0.52, y: wl + (Hh - deep) / 2 + 0.12, z: 0.4, label: T`${n3(v('A'))} [m^3] ${'above'}`, bare: true }] : []), { x: 0, y: y(t) + Hh / 2 + 0.2, z: 0.3, label: T`${n3(D0)} [kg m^-3]`, bare: true }, { x: -W2 / 2 + 0.42, y: 0.32, z: dp / 2, label: T`${n3(w)} [kg m^-3]`, bare: true, small: true }],
  });
}

/* ── it would float, and a line to the bottom holds it under: up what the water pushes, down its weight and the line ── */
export function heldUnder({ things, words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const U = v('U'), W = v('W'), T1 = v('T'); if (![U, W, T1].every((x) => fin(x) && x >= 0) || !(U > 0)) return null; const noun = things[0]?.is || 'buoy', sea = /\b(?:sea|ocean|harbour|lake|river|sea ?bed|mine|buoy)\b/.test(words), chain = /\bchain\b/.test(words), wl = 1.62, W2 = 2.3, dp = 1.2, high = 1.8, tMax = 5, yb = 0.98, y = (t) => yb + 0.016 * Math.sin(1.9 * t), x = (t) => 0.03 * Math.sin(1.15 * t), len = (F) => 0.1 + (0.42 * F) / U;
  return like('held-under', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: y(t) }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.2, top: 0.25 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { x0: -3, x1: 3 }, box: { xLo: -1.25, xHi: 1.25, yLo: 0, yHi: 1.9 }, cam: { fit: true, frame: 1.05, yaw: 14, pitch: 6, fov: 34, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), gl = new THREE.MeshPhysicalMaterial({ color: 0xdcebf0, transparent: true, opacity: 0.12, roughness: 0.04, side: THREE.DoubleSide, depthWrite: false }), wa = new THREE.MeshPhysicalMaterial({ color: sea ? 0x2f86a8 : 0x4f9fc4, transparent: true, opacity: 0.32, roughness: 0.06, depthWrite: false });
      const base = K.rounded(W2 + 0.12, 0.07, dp + 0.12, 0.02, K.M.darkWood), sand = K.rounded(W2 - 0.04, 0.09, dp - 0.04, 0.03, K.matt(0xdcc594, { roughness: 1 })), wt = K.mesh(new THREE.BoxGeometry(W2 - 0.03, wl - 0.07, dp - 0.03), wa, false), tank = K.mesh(new THREE.BoxGeometry(W2, high, dp), gl, false); base.position.y = 0.035; sand.position.y = 0.1; wt.position.y = 0.07 + (wl - 0.07) / 2; tank.position.y = 0.07 + high / 2; c.add(base, sand);
      for (const p of [-1, 1]) for (const z of [-1, 1]) { const e = K.rounded(0.026, high, 0.026, 0.004, K.M.steel); e.position.set((p * W2) / 2, 0.07 + high / 2, (z * dp) / 2); c.add(e); }
      const r = K.rng(23), stones = [0x8f8a80, 0xb6a88c, 0x6f7a80]; for (let i = 0; i < 16; i++) { const q = K.mesh(new THREE.IcosahedronGeometry(0.03 + 0.045 * r(), 1), K.matt(stones[i % 3], { roughness: 1, flatShading: true })); q.scale.y = 0.6; q.position.set((r() - 0.5) * (W2 - 0.3), 0.15, (r() - 0.5) * (dp - 0.25)); c.add(q); }
      const weeds = [-0.86, -0.7, 0.72, 0.9].map((wx, i) => { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const h = 0.32 + 0.3 * r(), b = K.mesh(new THREE.ConeGeometry(0.022, h, 6), K.matt(i % 2 ? 0x3f7d4a : 0x5a9450, { roughness: 1 })); b.position.set((r() - 0.5) * 0.14, h / 2, (r() - 0.5) * 0.14); b.rotation.z = (r() - 0.5) * 0.35; g.add(b); } g.position.set(wx, 0.13, -0.28 + 0.1 * i); c.add(g); return g; });
      const eye = K.mesh(new THREE.TorusGeometry(0.035, 0.009, 10, 24), K.M.steel); eye.position.set(0, 0.17, 0); c.add(eye);
      const cork = /\bcork\b/.test(noun), f = cork ? { o: (() => { const g = new THREE.Group(), b = K.mesh(new THREE.CylinderGeometry(0.15, 0.125, 0.3, 36), K.matt(0xc99a62, { roughness: 1 })); b.position.y = 0.15; g.add(b); for (let i = 0; i < 26; i++) { const q = K.mesh(new THREE.SphereGeometry(0.009 + 0.008 * r(), 10, 8), K.matt(0x8d6236), false), a = r() * 7, hy = 0.03 + 0.24 * r(), rr = 0.125 + 0.025 * (hy / 0.3); q.scale.set(1, 1, 1); q.position.set((rr - 0.007) * Math.cos(a), hy, (rr - 0.007) * Math.sin(a)); g.add(q); } return g; })(), h: 0.3, L: 0.3 } : figureOf(c, O, noun, {}), k = clamp(0.42 / Math.max(f.L, f.h, 1e-4), 0.02, 9), g = new THREE.Group(), half = (f.h * k) / 2; f.o.scale.multiplyScalar(k); f.o.position.y = -half; g.add(f.o); c.add(g);
      const cord = K.cord(chain ? 0.014 : 0.008); c.add(cord.o, wt, tank); const line = K.mesh(new THREE.BoxGeometry(W2 - 0.02, 0.008, 0.008), K.matt(0x1d6f92), false); line.position.set(0, wl, dp / 2); c.add(line);
      const bub = Array.from({ length: 9 }, (_, i) => { const q = K.mesh(new THREE.SphereGeometry(0.008 + 0.006 * r(), 10, 8), gl, false); q.userData = { x: -0.95 + 0.06 * r() + (i % 2) * 1.75, z: 0.2 * (r() - 0.5), o: r() }; c.add(q); return q; });
      c.live((t) => { g.position.set(x(t), y(t), 0); g.rotation.z = 0.06 * Math.sin(1.15 * t + 0.5); cord.set({ x: 0, y: 0.2, z: 0 }, { x: x(t), y: y(t) - half, z: 0 }); weeds.forEach((q, i) => { q.rotation.z = 0.05 * Math.sin(1.1 * t + i); }); bub.forEach((q) => { const u = (q.userData.o + t * 0.22) % 1; q.position.set(q.userData.x, 0.2 + u * (wl - 0.24), q.userData.z); }); });
    },
    forces: (t) => [arrowAt(x(t), y(t) + 0.22, 0, 1, len(U) * 0.8, said('U', U, 'N'), { z: 0.2 }), arrowAt(x(t) + 0.3, y(t), 0, -1, len(W), T`${n3(W)} [N]`, { z: 0.2 }), arrowAt(x(t) - 0.02, y(t) - 0.22, 0, -1, len(T1), said('T', T1, 'N'), { z: 0.1 })], marks: () => [],
  });
}

/* ── down on to the ground, and stopped there: how fast it came, and the push that stopped it ── */
export function landsHard({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const fell = res?.setup === 'drop_stopped', m = v('m'), u = Math.abs((fell ? v('v') : v('u')) ?? NaN), h = fell ? v('h') : null, F = Math.abs((fell ? v('R') : v('F')) ?? NaN), W = fell ? m * (v('g') || 9.8) : null, tt = v('t'), soft = /\b(?:pillow|cushion|mattress|crash mat|foam)\b/.exec(words)?.[0]; if (![m, u, F].every(fin) || !fell && !/\b(?:ground|floor|pavement|mat|sand|grass|trampoline|concrete|deck)\b/.test(words) || !fell && /\bwall\b|bounce|rebound|horizontal|slides?|°/.test(words)) return null;
  const noun = things[0]?.is || 'ball', tc = 1.6, th = 0.45, tMax = 4, y0 = soft ? 0.34 : 0, top = 2.1, y = (t) => (t < tc ? y0 + (top - y0) * (1 - (clamp(t, 0, tc) / tc) ** 2) : y0 - (soft ? 0.12 * Math.min(1, (t - tc) / th) : 0)), inside = !!soft || /\b(?:floor|mat|kitchen|carpet|worktop)\b/.test(words);
  return like('lands-hard', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), (t) => ({ x: 0, y: t < tc ? -u : 0 }), { size: { lift: 0.2, r: 0.2, top: 0.4 } })], {
    backdrop: inside ? 'room' : 'field', mood: 'day', ruler: false, ink: INK, ...(inside ? { room: { x0: -3, x1: 3 } } : {}), box: { xLo: -1.5, xHi: 1.7, yLo: 0, yHi: top + 0.75 }, cam: { fit: true, frame: 1.05, yaw: 12, pitch: 7, fov: 36, lookY: 0.46, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, noun, { kg: m }), g = new THREE.Group(), k = f.person ? 1 : clamp(0.42 / Math.max(f.L, f.h, 1e-4), 0.02, 8); f.o.scale.multiplyScalar(k); g.add(f.o); c.add(g); if (!inside) c.add(K.country(0, 26, { back: 12, trees: 32, seed: 71 })); if (h > 0) c.add(...upright(K, -0.95, y0, top, 0.1)); let pad = null; if (soft) { const sp = objectOf(/pillow|cushion/.test(soft) ? 'pillow' : 'mattress'), o = O.build(sp, { scale: 1.45 / sp.size[0] }), q = new THREE.Group(); o.scale.y *= 0.36 / (sp.size[1] * 1.45 / sp.size[0]); q.add(o); pad = q; c.add(q); }
      const ring = K.mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }), false); ring.position.y = 0.012; c.add(ring);
      // (it gives as it is stopped, and comes back to its shape)
      c.live((t, d, now) => { const q = clamp((t - tc) / th, 0, 1), sq = t < tc ? 0 : 0.2 * Math.sin(Math.PI * q); g.position.y = y(t); g.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6); const w = clamp((t - tc) / 0.7, 0, 1); if (pad) pad.scale.y = 1 - 0.28 * clamp((t - tc) / th, 0, 1); ring.visible = !pad && t > tc && w < 1; ring.scale.setScalar(0.2 + 0.7 * w); ring.material.opacity = 0.8 * (1 - w); f.live?.({ act: 'stand', now }); });
    },
    forces: (t) => (t < tc ? [arrowAt(0.42, y(t) + 0.3, 0, -1, clamp(y(t) + 0.2, 0.12, 0.6), said('u', u, 'm s^-1'), { z: 0.2, hue: 'vel' })] : [arrowAt(-0.4, 0.05, 0, 1, 1.15, said(fell ? 'R' : 'F', F, 'N'), { z: 0.2 }), ...(fin(W) ? [arrowAt(0.4, y(t) + 0.62, 0, -1, clamp((1.15 * W) / F, 0.16, 1.1), T`${n3(W)} [N]`, { z: 0.2 })] : [])]),
    marks: (t) => [{ x: 0, y: y(t) + 0.66, z: 0.2, label: T`${n3(m)} [kg]`, bare: true, small: true }, ...(h > 0 ? [{ x: -1.2, y: (y0 + top) / 2, z: 0.1, label: T`${n3(h)} [m]`, bare: true }] : []), ...(t >= tc && fin(tt) ? [{ x: 0.62, y: 0.2, z: 0.3, label: T`${'stopped in'} ${n3(tt)} [s]`, bare: true }] : [])],
  });
}

/** snow all round, firs standing in it */
export function snowField(c, { back = 7, n = 60, seed = 19 } = {}) {
  const { P: K, THREE } = c, fl = K.mesh(new THREE.PlaneGeometry(400, 300).rotateX(-Math.PI / 2), K.matt(0xf1f5f8, { roughness: 1 }), false), r = K.rng(seed), M = new THREE.Matrix4(); fl.position.y = 0.006; fl.receiveShadow = true; c.add(fl);
  const at = Array.from({ length: n }, () => [-32 + r() * 64, -back - r() * 24, 1 + r() * 1.3]), put = (geo, mat, y) => { const q = new THREE.InstancedMesh(geo, mat, n); at.forEach(([x, z, k], i) => { M.makeScale(k, k, k); M.setPosition(x, y * k, z); q.setMatrixAt(i, M); }); q.castShadow = true; c.add(q); };
  put(new THREE.CylinderGeometry(0.09, 0.12, 0.7, 8), K.matt(0x5a4330), 0.3); [[1.05, 1.3, 1.1], [0.82, 1.15, 1.85], [0.55, 1, 2.55]].forEach(([w, h, y], j) => { put(new THREE.ConeGeometry(w, h, 9), K.matt(0x2f5a4c, { roughness: 1, flatShading: true }), y); put(new THREE.ConeGeometry(w * 0.62, h * 0.55, 9), K.matt(0xfbfdff, { roughness: 1, flatShading: true }), y + h * 0.27 + 0.01 * j); });
}

/* ── two in a line on land behind whatever pulls them: a husky and its two sledges, a tractor and two trailers ── */
export function pairInTow({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [P, a, F] = ['P', 'a', 'T'].map((k) => v(k)), m = [v('m', 'A'), v('m', 'B')], R = [v('R1') || 0, v('R2') || 0]; if (![P, a, F, ...m].every(fin)) return null;
  const what = things[0]?.is || 'sledge', who = pullerIn(words) || 'person', snow = /sledge|sled|husk|snow|ice/.test(words), big = Math.max(P, F), S = /sledge|sled/.test(what) ? 1.54 : 3.2, gap = 1.15, tMax = 5, far = 4, run = (t) => far * (clamp(t, 0, tMax) / tMax) ** 2, x = (i, t) => run(t) - i * (S + gap), len = (f) => 0.4 + (1.15 * f) / big, k = S / 3.2, hy = 0.32 + 0.4 * k;
  return like('pair-in-tow', tMax, m.map((q, i) => mover('AB'[i], T`${n3(q)} [kg]`, tMax, (t) => ({ x: x(i, t), y: 0 }), (t) => ({ x: (2 * far * t) / tMax ** 2, y: 0 }), { second: i > 0, noPath: true, size: { lift: 0.5, r: S / 2, top: 0.7 + 0.8 * k } })), {
    backdrop: snow ? 'snow' : 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -S * 1.5 - gap - 0.8, xHi: far + S / 2 + 4.6, yLo: 0, yHi: 3 }, cam: { fit: true, frame: 1.02, yaw: 16, pitch: 9, fov: 36, lookY: 0.4, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); if (snow) snowField(c); else c.add(K.country(0, 34, { back: 13, trees: 30, seed: 31 }));
      const all = m.map((q, i) => { const f = figureOf(c, O, what, { kg: q, second: i > 0 }), g = new THREE.Group(); f.o.scale.multiplyScalar(S / Math.max(f.L, 1e-4)); g.add(f.o); c.add(g); return { f, g }; }), h = figureOf(c, O, who), hg = new THREE.Group(), front = S / 2 + 1.1 + h.L / 2; hg.add(h.o); c.add(hg); const cds = [0, 1].map(() => { const q = K.cord(0.022); c.add(q.o); return q; });
      c.live((t, d, now) => { all.forEach((q, i) => { q.g.position.x = x(i, t); q.f.roll?.(run(t)); }); hg.position.x = run(t) + front; h.step?.(run(t)); h.spin ? h.spin(run(t)) : h.roll?.(run(t)); if (h.person) h.live({ act: 'walk', now, s: run(t) }); cds[0].set({ x: run(t) + S / 2, y: hy * 0.7, z: 0 }, { x: run(t) + front - h.L * 0.4, y: h.person ? 0.95 : h.h * 0.55, z: 0 }); cds[1].set({ x: x(1, t) + S / 2, y: hy * 0.7, z: 0 }, { x: x(0, t) - S / 2, y: hy * 0.7, z: 0 }); });
    },
    forces: (t) => [arrowAt(x(0, t) + S / 2, hy + 0.25, 1, 0, len(P), said('P', P, 'N'), { z: 0.4 }), arrowAt(x(1, t) + S / 2, hy + 0.05, 1, 0, Math.min(len(F), gap * 0.95), said('T', F, 'N'), { z: 0.4 }), ...R.map((r, i) => (r > 0 ? arrowAt(x(i, t) - S / 2 + 0.2, 0.12, -1, 0, Math.min(0.75, len(r) * 0.7), said(`R_${i + 1}`, r, 'N'), { z: 0.75 }) : null)).filter(Boolean)],
    marks: () => [],
  });
}
