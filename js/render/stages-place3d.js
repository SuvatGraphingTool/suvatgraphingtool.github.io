// stages-place3d.js — PLACES A QUESTION NAMES THAT HAD NO STAGE: an escalator in a shopping centre, a sledge on the snow with
// a dog on each trace. Stages as js/render/sketch3d.js makes them: every number was solved for, every angle is its own.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
const n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true }), said = (s, x, u) => quantityText(s, x, u), INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

/* ── an escalator between two floors of a shopping centre, its steps going up, somebody stood on one ── */
export function escalator({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  // (how long it is and how fast, and not how high: it slopes as they do, and how high is not written)
  const along = !(v('h') > 0) && v('s') > 0 && v('s') <= 60, sp = along ? v('v') ?? v('u') : undefined, h = along ? v('s') / 2 : v('h'), T0 = v('t'), m = v('m'), Pw = v('P'); if (!(h > 0) || !/\bescalators?\b/.test(words)) return null;
  const H = clamp(h, 2.4, 6.5), th = 30 * RAD, L = H / Math.tan(th), tMax = clamp(T0 > 0 ? T0 : h / 0.6, 4, 7), flat = 0.9, who = /\b(shopper|man|woman|boy|girl|child|student|passenger|traveller|commuter)\b/.exec(words)?.[1] || 'person', at = (t) => { const u = clamp(t, 0, tMax) / tMax; return { x: 0.25 + (L - 0.3) * u, y: H * u }; }, rise = 0.2, go = rise / Math.tan(th), n = Math.ceil(H / rise) + 1;
  return like('escalator', tMax, [mover('A', '', tMax, at, () => ({ x: L / tMax, y: H / tMax }), { noPath: true, size: { lift: 0.9, r: 0.3, top: 1.8 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -1.4, xHi: L + 1.7, yLo: 0, yHi: H + 2.2 }, cam: { fit: true, frame: 1.12, yaw: 14, pitch: 6, fov: 38, lookY: 0.5, lim: 50 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), box = (w, hh, d, x, y, z, mt, r = 0.01) => { const b = K.rounded(w, hh, d, r, mt); b.position.set(x, y, z); c.add(b); return b; };
      const tile = K.matt(0xe6e0d4, { roughness: 0.5 }), wall = K.matt(0xf1ebdf, { roughness: 1 }), white = K.matt(0xfaf7f0, { emissive: 0xfaf7f0, emissiveIntensity: 0.22 }), glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe3ea, roughness: 0.05, transparent: true, opacity: 0.3, side: THREE.DoubleSide }), steel = K.M.steel, black = K.M.black, W = L + 40, cx = L / 2, zb = -4.6, tall = H + 6;
      // the hall: a tiled floor, the back wall, a gallery along it at the height of the floor above
      box(W, 0.1, 40, cx, -0.03, 9, tile); box(W, tall, 0.3, cx, tall / 2, zb - 0.15, wall);
      const line = K.matt(0xcfc7b8); for (let i = Math.round(-W / 2.4); i < W / 2.4; i++) { const q = K.mesh(new THREE.PlaneGeometry(0.02, 12).rotateX(-Math.PI / 2), line, false); q.position.set(cx + i * 1.2, 0.024, -1); c.add(q); }
      // shops on both floors: a lit window each, its sign over it, things stood in it
      const hues = [0x2f6f8f, 0xb5472f, 0x4d7a4a, 0x8a5a9a, 0xc9912e], lit = K.matt(0xfff3d6, { emissive: 0xffe9b8, emissiveIntensity: 0.35 });
      const shop = (x, y, i) => { box(3.5, 2.25, 0.06, x, y + 1.15, zb + 0.03, lit); for (const s of [-1.78, 1.78]) box(0.1, 2.35, 0.2, x + s, y + 1.17, zb + 0.08, steel); box(3.66, 0.42, 0.24, x, y + 2.5, zb + 0.1, K.paint(hues[((i % 5) + 5) % 5])); const nm = ['vase', 'chair', 'lamp', 'suitcase', 'teddy bear', 'plant pot']; for (const s of [-1, 0, 1]) { const f = figureOf(c, O, nm[(((i * 3 + s) % 6) + 6) % 6], {}), k = 0.75 / Math.max(f.h, f.L, 1e-3); f.o.scale.multiplyScalar(k); f.o.position.set(x + s, y + 0.32, zb + 0.35); c.add(f.o); } box(3.4, 0.3, 0.5, x, y + 0.16, zb + 0.32, white); };
      const shops = Math.ceil((L + 16) / 4.2); for (let i = 0; i < shops; i++) { const x = -7 + i * 4.2; shop(x, 0, i); shop(x, H, i + 2); }
      box(W, 0.34, 2.1, cx, H - 0.17, zb + 1.05, white); box(W, 0.05, 2.1, cx, H + 0.005, zb + 1.05, tile); const upX = L + 6 + flat; box(12, 0.34, 8, upX, H - 0.17, zb + 4, white); box(12, 0.05, 8, upX, H + 0.005, zb + 4, tile);
      for (const [x0, x1] of [[-12, L + 0.4]]) { const g = K.mesh(new THREE.BoxGeometry(x1 - x0, 0.85, 0.02), glass, false); g.position.set((x0 + x1) / 2, H + 0.48, zb + 2.08); c.add(g); box(x1 - x0, 0.06, 0.07, (x0 + x1) / 2, H + 0.93, zb + 2.08, steel, 0.02); }
      // the escalator: its truss, a glass side with a moving handrail each side, comb plates at top and bottom
      const wd = 1.0, a = [-0.1, 0], b = [L + 0.1, H], len = Math.hypot(b[0] - a[0], b[1] - a[1]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tilt = Math.atan2(b[1] - a[1], b[0] - a[0]); for (const s of [-1, 1]) { const z = s * (wd / 2 + 0.09), skirt = K.rounded(len + 0.3, 0.5, 0.14, 0.03, steel), pane = K.mesh(new THREE.BoxGeometry(len, 0.72, 0.016), glass, false), rail = K.rounded(len + 0.15, 0.075, 0.1, 0.035, black); skirt.position.set(mid[0], mid[1] - 0.16, z); pane.position.set(mid[0] - Math.sin(tilt) * 0.42, mid[1] + Math.cos(tilt) * 0.42, z); rail.position.set(mid[0] - Math.sin(tilt) * 0.82, mid[1] + Math.cos(tilt) * 0.82, z); for (const q of [skirt, pane, rail]) { q.rotation.z = tilt; c.add(q); }
        for (const [x, y, d] of [[-0.55, 0, -1], [L + 0.55, H, 1]]) { box(1.1, 0.16, 0.14, x, y + 0.08, z, steel, 0.03); const p = K.mesh(new THREE.BoxGeometry(0.9, 0.72, 0.016), glass, false); p.position.set(x, y + 0.5, z); c.add(p); box(1.05, 0.075, 0.1, x, y + 0.9, z, black, 0.035); const cap = K.mesh(new THREE.TorusGeometry(0.4, 0.045, 12, 24, Math.PI), black); cap.rotation.z = d < 0 ? Math.PI / 2 : -Math.PI / 2; cap.position.set(x + d * 0.5, y + 0.5, z); c.add(cap); } }
      const under = K.rounded(len, 0.4, wd, 0.05, K.matt(0xb9bec2, { roughness: 0.5 })); under.position.set(mid[0] + Math.sin(tilt) * 0.42, mid[1] - Math.cos(tilt) * 0.42, 0); under.rotation.z = tilt; c.add(under);
      for (const [x, y] of [[-0.6, 0.012], [L + 0.6, H + 0.036]]) box(1.0, 0.02, wd, x, y, 0, K.paint(0x9aa0a6), 0.005);
      const steps = Array.from({ length: n }, () => { const g = new THREE.Group(), t = K.rounded(go * 0.98, 0.05, wd, 0.008, K.M.iron), r = K.mesh(new THREE.BoxGeometry(0.03, rise, wd), black), e = K.mesh(new THREE.BoxGeometry(0.03, 0.006, wd), K.paint(0xe8b92e), false); t.position.y = -0.025; r.position.set(-go / 2, -rise / 2, 0); e.position.set(-go / 2 + 0.02, 0.003, 0); g.add(t, r, e); c.add(g); return g; });
      const f = figureOf(c, O, who), bag = figureOf(c, O, 'shopping bag', {}); c.add(f.o); bag.o.scale.multiplyScalar(0.42 / Math.max(bag.h, 1e-3)); c.add(bag.o);
      c.live((t, d, now) => { const p = at(t), s0 = p.x - 0.02; steps.forEach((g, i) => { const k = Math.floor(s0 / go), x = s0 + (i - k) * go, y = ((x - 0.25) * H) / (L - 0.3); g.visible = x > -0.1 && x < L + 0.05; g.position.set(x, clamp(y, 0, H), 0); }); f.o.position.set(p.x, p.y, 0.05); bag.o.position.set(p.x + 0.12, p.y + 0.28, 0.36); f.live({ act: 'stand', now, pose: { sN: 0.05, eN: 0.1, sF: 1.0, eF: 0.5, aN: 0.06, aF: 0.12, hN: 0.04, hF: -0.04, kN: 0.03, kF: 0.03, lean: 0 } }); });
    },
    forces: (t) => { const p = at(t); if (v('V') > 0) { const c0 = Math.cos(th), s0 = Math.sin(th), k = 1.5 / v('V'); return [arrowAt(p.x + 0.35, p.y + 1.25, c0, s0, v('u') * k, said('u', v('u'), 'm s^-1'), { z: 0.75, hue: 'vel' }), arrowAt(p.x + 0.35 + v('u') * k * c0, p.y + 1.25 + v('u') * k * s0, c0, s0, v('w') * k, said('w', v('w'), 'm s^-1'), { z: 0.75, hue: 'vel' })]; } if (sp > 0) return [arrowAt(p.x + 0.35, p.y + 1.25, Math.cos(th), Math.sin(th), 1.2, said('v', sp, 'm s^-1'), { z: 0.75, hue: 'vel' })]; return m > 0 ? [arrowAt(p.x, p.y + 0.95, 0, -1, 1.2, T`${n3(m * (v('g') || 9.8))} [N]`, { z: 0.75 })] : []; },
    marks: (t) => [{ x: L + 1.25, y: H * 0.5, z: 0.6, label: along ? T`${n3(v('s'))} [m] ${'long'}` : fin(v('L')) ? T`${n3(v('L'))} [m] ${'long'}` : T`${n3(h)} [m] ${'up'}`, bare: true }, ...(T0 > 0 ? [{ x: L + 1.25, y: H * 0.5 - 0.45, z: 0.6, label: said('t', T0, 's'), bare: true }] : []), ...(fin(Pw) && t >= tMax - 1e-6 ? [{ x: at(t).x - 1.3, y: H + 1.9, z: 0.2, label: said('P', Pw, 'W'), bare: true }] : [])],
  });
}

/* ── a sledge on the snow, a dog on each of two traces: the two pulls at their own angle, and what they come to ── */
export function sledDogs({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const F1 = v('F1'), F2 = v('F2'), phi = v('phi'), R = v('R'); if (![F1, F2, phi, R].every(fin) || !(phi > 4 && phi < 150) || !/\b(?:sledge|sled|sleigh)\b/.test(words) || !/\b(?:husky|huskies|dogs?|reindeer|wolves|ponies)\b/.test(words)) return null;
  // (the way it goes is along the resultant; each trace as far round from it as the triangle of forces says)
  const al = Math.atan2(F2 * Math.sin(phi * RAD), F1 + F2 * Math.cos(phi * RAD)), th = [-al, phi * RAD - al], tMax = 6, s = (t) => 0.09 * clamp(t, 0, tMax) ** 2, beast = /reindeer/.test(words) ? 'reindeer' : /wolves/.test(words) ? 'wolf' : /ponies/.test(words) ? 'pony' : 'dog', D = 1.9, nose = 0.72, big = Math.max(F1, F2, R), len = (f) => 0.5 + (1.25 * f) / big, y = 0.42;
  return like('sled-dogs', tMax, [mover('A', '', tMax, (t) => ({ x: s(t), y: 0 }), (t) => ({ x: 0.18 * t, y: 0 }), { noPath: true, size: { lift: 0.2, r: 0.8, top: 0.5 } })], {
    backdrop: 'snow', mood: 'day', ruler: false, ink: INK, box: { xLo: -1.3, xHi: s(tMax) + nose + D + 0.9, yLo: -0.6, yHi: 2.6 }, cam: { fit: true, frame: 1.02, yaw: 0, pitch: 40, fov: 40, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), snow = K.mesh(new THREE.PlaneGeometry(400, 300).rotateX(-Math.PI / 2), K.matt(0xf1f5f8, { roughness: 1 }), false), sl = figureOf(c, O, 'sledge', {}), g = new THREE.Group(); snow.position.y = 0.004; snow.receiveShadow = true; g.add(sl.o); c.add(snow, g, K.country(2, 26, { back: 11, trees: 34, seed: 31 }));
      const load = figureOf(c, O, 'parcel', {}); load.o.scale.multiplyScalar(0.34 / Math.max(load.h, 1e-3)); load.o.position.set(-0.15, sl.h, 0); g.add(load.o);
      // the marks its runners and their feet leave behind
      const rut = K.matt(0xd5e0e8, { roughness: 1 }); for (const z of [-0.2, 0.2]) { const r = K.mesh(new THREE.PlaneGeometry(30, 0.05).rotateX(-Math.PI / 2), rut, false); r.position.set(-15.4, 0.008, z); c.add(r); const r2 = K.mesh(new THREE.PlaneGeometry(1, 0.05).rotateX(-Math.PI / 2), rut, false); r2.position.set(0, 0.008, z); c.add(r2); c.live((t) => { r2.scale.x = Math.max(1e-3, s(t)); r2.position.x = -0.4 + s(t) / 2; }); }
      const team = th.map((a) => { const f = figureOf(c, O, beast, {}), q = new THREE.Group(), cd = K.cord(0.012); q.add(f.o); q.rotation.y = a; c.add(q, cd.o); return { f, q, cd, a }; });
      c.live((t, d, now) => { const x = s(t); g.position.set(x, 0, 0); for (const { f, q, cd, a } of team) { const dx = Math.cos(a), dz = -Math.sin(a), k = D + f.L * 0.35; q.position.set(x + nose + k * dx, 0, k * dz); cd.set({ x: x + nose, y: 0.22, z: 0 }, { x: x + nose + D * dx * 0.92, y: f.h * 0.5, z: D * dz * 0.92 }); f.step?.(x * 1.4); f.live?.({ now }); } });
    },
    forces: (t) => { const x = s(t) + nose, a = (th0, f, label) => arrowAt(x, y, Math.cos(th0), 0, len(f), label, { z: 0, dz: -Math.sin(th0) }); return [a(th[0], F1, T`${n3(F1)} [N]`), a(th[1], F2, T`${n3(F2)} [N]`), a(0, R, said('R', R, 'N'))]; },
    marks: (t) => [{ x: s(t) + nose + 0.35, y: 0.05, z: 0.75, label: `${n3(phi)}° between them`, small: true, bare: true }],
  });
}

/* ── something hanging, or sat, high in a tree: how high it is marked down to the grass, its weight, the energy of its place ── */
export function highInTree({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const h = v('h'), W = v('W'), U = v('Ep') ?? v('E'); if (!(h > 0) || !/\b(?:trees?|branch|palm)\b/.test(words)) return null;
  const noun = things[0]?.is || 'apple', H = clamp(h, 1.8, 6), top = H + 0.12, hangs = !/bird|owl|cat|monkey|squirrel|boy|girl|man|woman|child|parrot|koala/.test(noun), y = hangs ? H : top;
  return like('high-in-tree', 4, [mover('A', '', 4, () => ({ x: 0, y }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0, r: 0.2, top: 0.4 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -1.9, xHi: 1.7, yLo: 0, yHi: H + 1.3 }, cam: { fit: true, frame: 1.05, yaw: 14, pitch: 5, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(17), R = (a, b) => a + rnd() * (b - a), bark = K.matt(0x6a5138, { roughness: 1 }), leaf = [0x4d8a3c, 0x5f9a45, 0x3f7a3a, 0x6ba84f].map((q) => K.matt(q, { roughness: 0.95, side: THREE.DoubleSide })), limb = (pts, r) => { const q = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 12), bark); c.add(q); };
      const X = -1.6, Z = -0.7, tr = K.mesh(new THREE.CylinderGeometry(0.17, 0.32, H + 1.2, 22), bark); tr.position.set(X, (H + 1.2) / 2, Z); c.add(tr);
      limb([[X, H - 0.5, Z], [X + 0.6, H - 0.02, Z + 0.35], [0, top + 0.02, 0], [0.75, top + 0.2, 0.1]], 0.05); limb([[X, H - 0.1, Z], [X - 0.7, H + 0.5, Z - 0.2], [X - 1.3, H + 0.7, Z - 0.3]], 0.07); limb([[X, H + 0.3, Z], [X + 0.6, H + 0.8, Z - 0.3], [X + 1.3, H + 1.1, Z - 0.5]], 0.07);
      // the leaves: single ones, thick about the boughs and clear of the one that carries it
      const at = []; for (const [a, b, d, r, n] of [[X, H + 1.5, Z - 0.2, 1.35, 620], [X - 1.2, H + 0.9, Z - 0.4, 0.95, 320], [X + 1.4, H + 1.35, Z - 0.6, 1.05, 420], [0.7, H + 0.95, -0.35, 0.7, 210]]) for (let i = 0; i < n; i++) { const q = R(0, 2 * Math.PI), w = R(-1, 1), s = r * Math.cbrt(rnd()) , e = Math.sqrt(1 - w * w), p = [a + s * e * Math.cos(q) * 1.15, b + s * w * 0.75, d + s * e * Math.sin(q)]; if (p[1] > top + 0.22) at.push(p); }
      const geo = new THREE.SphereGeometry(0.1, 7, 4); geo.scale(1, 0.16, 0.55); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1); leaf.forEach((m, k) => { const mine = at.filter((_, i) => i % 4 === k), im = new THREE.InstancedMesh(geo, m, mine.length); mine.forEach((p, i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(...p), Q.setFromEuler(e.set(R(-1, 1), R(0, 6.28), R(-1, 1))), one))); im.castShadow = true; c.add(im); });
      c.add(K.country(0, 24, { back: 13, trees: 26, seed: 31 }));
      const f = figureOf(c, O, noun, { kg: v('m') }), g = new THREE.Group(), s = f.person ? 0.75 : clamp(0.26 / Math.max(f.L, f.h, 1e-4), 0.3, 6), bx = () => new THREE.Box3().setFromObject(f.o); f.o.scale.multiplyScalar(s); const b0 = bx(), mid = b0.getCenter(new THREE.Vector3()); f.o.position.sub(hangs ? mid : new THREE.Vector3(mid.x, b0.min.y - 0.05, mid.z)); g.add(f.o); g.position.set(0, y, 0); c.add(g);
      if (hangs) { const st = K.mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), bark); st.position.set(0, H + 0.08, 0); c.add(st); }
      c.live((t, d, now) => f.live?.({ act: 'stand', now, pose: { hN: 1.45, hF: 1.45, kN: 1.35, kF: 1.35, sN: 0.5, sF: 0.5, eN: 0.6, eF: 0.6, aN: 0.12, aF: 0.12, lean: 0 } }));
      const dim = new THREE.MeshBasicMaterial({ color: 0x1f1a14 }), ln = K.mesh(new THREE.BoxGeometry(0.018, H, 0.018), dim, false); ln.position.set(0.85, H / 2, 0); c.add(ln); for (const Y of [0.01, H]) { const q = K.mesh(new THREE.BoxGeometry(0.26, 0.018, 0.018), dim, false); q.position.set(0.85, Y, 0); c.add(q); }
    },
    forces: () => (fin(W) ? [arrowAt(0, y - (hangs ? 0.12 : 0), 0, -1, 0.7, said('W', W, 'N'), { z: 0.1 })] : []),
    marks: () => [{ x: 0.98, y: H / 2, z: 0, label: said('h', h, 'm'), bare: true }, ...(fin(U) ? [{ x: 0.5, y: y - 0.05, z: 0.1, label: said('E_p', U, 'J'), bare: true, small: true }] : [])],
  });
}

/* ── a shelf on its two brackets, what stands on it where the question puts it, and the forces up and down ── */
export function shelfLoaded({ res, words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const L = v('L'), [x1, x2, x3] = ['x1', 'x2', 'x3'].map((s) => v(s)), [m, M, R1, R2] = ['m', 'M', 'R1', 'R2'].map((s) => v(s)), g = v('g') || 9.8; if (!/\bshelf\b/.test(words) || ![L, x1, x2, x3, m, R1, R2].every(fin) || !(L > 0)) return null;
  const Wt = fin(M) ? M * g : v('P'); if (!fin(Wt)) return null; const S = 1.5 / L, X = (q) => (q - L / 2) * S, y0 = 1.35, big = Math.max(m * g, Wt, R1, R2), len = (f) => 0.16 + (0.34 * f) / big, noun = /\b(books?|trophy|vase|plant|flower ?pot|plant ?pot|clock|radio|television|tv|globe|lamp|teddy bear|candle|cat|jar|kettle|box|tin|statue|speaker|microwave|toaster)\b/.exec(words)?.[1]?.replace(/^books$/, 'book').replace(/^plant$/, 'plant pot') || 'box';
  return like('shelf-loaded', 4, [mover('A', '', 4, () => ({ x: X(x3), y: y0 }), () => ({ x: 0, y: 0 }), { noPath: true, size: { lift: 0.1, r: 0.12, top: 0.3 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { home: 'living', x0: -2.2, x1: 2.2, back: -0.32, front: 4, stand: null }, box: { xLo: -1.05, xHi: 1.05, yLo: 0.62, yHi: 2.0 }, cam: { fit: true, frame: 1.05, yaw: 12, pitch: 5, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), sh = K.rounded(1.5, 0.035, 0.28, 0.008, K.M.oak); sh.position.set(0, y0 - 0.0175, -0.16); c.add(sh); const iron = K.M.black;
      for (const q of [x1, x2]) { const a = K.rounded(0.03, 0.26, 0.014, 0.004, iron), b = K.rounded(0.03, 0.014, 0.25, 0.004, iron), d = K.rounded(0.018, 0.014, 0.3, 0.004, iron), x = clamp(X(q), -0.73, 0.73); a.position.set(x, y0 - 0.165, -0.292); b.position.set(x, y0 - 0.043, -0.17); d.position.set(x, y0 - 0.15, -0.18); d.rotation.x = -0.78; c.add(a, b, d); }
      const f = figureOf(c, O, noun, { kg: M }), k = clamp(0.26 / Math.max(f.h, f.L), 0.3, 1.4), o = new THREE.Group(); f.o.scale.multiplyScalar(k); o.add(f.o); if (/book/.test(noun)) { o.clear(); let x = -0.045; for (const [w, h1, col] of [[0.09, 0.27, 0xb5483a]]) { const b = K.rounded(w, h1, 0.19, 0.006, K.matt(col)), p = K.rounded(w - 0.018, h1 - 0.014, 0.186, 0.002, K.matt(0xf4eddd)); b.position.set(x + w / 2, h1 / 2, 0); p.position.set(x + w / 2, h1 / 2 + 0.008, -0.004); o.add(b, p); for (const yy of [0.05, 0.22]) { const r = K.rounded(w + 0.002, 0.012, 0.001, 0.0002, K.matt(0xe8c66a)); r.position.set(x + w / 2, yy, 0.0955); o.add(r); } x += w; } }
      o.position.set(X(x3), y0, -0.15); c.add(o); c.live((t, d, now) => f.live?.({ act: 'stand', now }));
    },
    forces: () => [arrowAt(X(x1), y0 - 0.03, 0, 1, len(R1), said('R_1', R1, 'N'), { z: 0.04 }), arrowAt(X(x2), y0 - 0.03, 0, 1, len(R2), said('R_2', R2, 'N'), { z: 0.04 }), arrowAt(0, y0 - 0.03, 0, -1, len(m * g), T`${n3(m * g)} [N]`, { z: 0.02 }), arrowAt(X(x3), y0 - 0.03, 0, -1, len(Wt), T`${n3(Wt)} [N]`, { z: 0.04 })],
    marks: () => [{ x: (X(x1) + X(x3)) / 2, y: y0 + 0.05, z: 0.02, label: T`${n3(Math.abs(x3 - x1))} [m]`, small: true, bare: true }],
  });
}

/* ── at rest, then a jet of water one way and itself the other: under the sea, or out in space ── */
export function jetsOff({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [M, m, u, V] = ['M', 'm', 'u', 'V'].map((s) => v(s)); if (![M, m, u, V].every((x) => x > 0)) return null; const noun = things[0]?.is || 'octopus', sea = things[0]?.on === 'water', t0 = 1.2, tMax = 5, go = 1.3 / (tMax - t0), H = 2.1, x = (t) => 0.2 + go * Math.max(0, Math.min(t, tMax) - t0), xw = (t) => -0.35 - Math.min(1.35, (go * u * Math.max(0, Math.min(t, tMax) - t0)) / V), y = (t) => H + 0.05 * Math.sin(1.3 * t), big = Math.max(u, V), len = (f) => 0.35 + (0.85 * f) / big;
  return like('jets-off', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: y(t) }), (t) => ({ x: t > t0 ? V : 0, y: 0 }), { size: { lift: 0, r: 0.5, top: 0.6 } })], {
    backdrop: 'hill', mood: sea ? 'day' : 'moon', ruler: false, ...(sea ? { ink: INK } : { ink: { text: '#ffffff', halo: 'rgba(8,12,24,0.85)' } }), box: { xLo: -3.1, xHi: 3.6, yLo: 0.3, yHi: 3.9 }, cam: { fit: true, frame: 1.03, yaw: 8, pitch: 4, fov: 38, lookY: 0.5, lim: 40 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(53), R = (a, b) => a + rnd() * (b - a);
      if (sea) {
        const col = new THREE.PlaneGeometry(160, 40, 1, 30), P0 = col.attributes.position, cs = [], hi = new THREE.Color(0x7fd3df), lo = new THREE.Color(0x15586f); for (let i = 0; i < P0.count; i++) { const q = lo.clone().lerp(hi, clamp((P0.getY(i) + 4) / 14, 0, 1)); cs.push(q.r, q.g, q.b); } col.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); const bk = new THREE.Mesh(col, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); bk.position.set(0, 4, -16); c.add(bk);
        const bed = K.mesh(new THREE.PlaneGeometry(120, 40, 140, 40), K.matt(0xcdb98a, { roughness: 1 }), false); bed.rotation.x = -Math.PI / 2; bed.position.set(0, 0.02, 0); const B = bed.geometry.attributes.position; for (let i = 0; i < B.count; i++) B.setZ(i, 0.12 * Math.sin(B.getX(i) * 0.7) * Math.cos(B.getY(i) * 0.6) + 0.03 * Math.sin(B.getX(i) * 5)); bed.geometry.computeVertexNormals(); bed.receiveShadow = true; c.add(bed);
        const rock = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), K.matt(0x6a7c7e, { roughness: 1, flatShading: true }), 40), Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(); for (let i = 0; i < 40; i++) { const s = R(0.12, 0.8); rock.setMatrixAt(i, Mx.compose(new THREE.Vector3(R(-14, 14), s * 0.25, R(-12, -2)), Q.setFromEuler(new THREE.Euler(R(0, 6), R(0, 6), 0)), new THREE.Vector3(s * 1.3, s * 0.8, s))); } rock.castShadow = true; c.add(rock);
        for (let i = 0; i < 46; i++) { const hh = R(0.4, 1.7), pts = Array.from({ length: 6 }, (_, j) => new THREE.Vector3(0.08 * Math.sin(j * 1.3 + i), (hh * j) / 5, 0)), q = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.026, 5), K.matt([0x2f7b4f, 0x5b8a3a, 0xc0653f][i % 3], { roughness: 0.9 })); q.position.set(R(-10, 10), 0, R(-9, -1.4)); c.add(q); }
      } else { const st = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 380), Mx = new THREE.Matrix4(); for (let i = 0; i < 380; i++) { const s = R(0.03, 0.09); Mx.makeScale(s, s, s); Mx.setPosition(R(-55, 55), R(-26, 40), R(-52, -38)); st.setMatrixAt(i, Mx); } c.add(st); }
      const f = figureOf(c, O, noun, { kg: M }), g = new THREE.Group(), k = 1.15 / Math.max(f.L, f.h, 1e-4), swim = /octopus|squid/.test(noun); f.o.scale.multiplyScalar(k); f.o.position.y = -(f.h * k) / 2; g.add(f.o); if (swim) g.rotation.z = -1.15; c.add(g);
      const drop = new THREE.MeshPhysicalMaterial({ color: sea ? 0xe9fbff : 0xbfe0f2, roughness: 0.1, transparent: true, opacity: 0.72 }), puffs = Array.from({ length: 46 }, () => { const q = K.mesh(new THREE.SphereGeometry(R(0.03, 0.1), 12, 9), drop, false); q.userData = { a: R(-0.55, 0.55), b: R(-0.24, 0.24), z: R(-0.24, 0.24) }; c.add(q); return q; });
      c.live((t, d, now) => { g.position.set(x(t), y(t), 0); f.live?.({ act: 'stand', now }); const open = clamp((t - t0) / 1.2, 0, 1); for (const q of puffs) { const w = q.userData; q.visible = t > t0; q.position.set(xw(t) + w.a * open, H + w.b * (0.4 + open), w.z * (0.4 + open)); } });
    },
    forces: (t) => (t <= t0 ? [] : [arrowAt(x(t) + 0.2, y(t) + 0.95, 1, 0, len(V), said('V', V, 'm s^-1'), { hue: 'vel' }), arrowAt(xw(t) + 0.2, H + 0.75, -1, 0, len(u), said('u', u, 'm s^-1'), { hue: 'vel' })]),
    marks: (t) => [{ x: x(t), y: y(t) - 0.95, z: 0.2, label: T`${n3(t > t0 ? M - m : M)} [kg]`, small: true, bare: true }, ...(t > t0 + 0.4 ? [{ x: xw(t), y: H - 0.7, z: 0.2, label: T`${n3(m)} [kg]`, small: true, bare: true }] : [])],
  });
}

/* ── hand over hand up a rope hung from a bough: the rope pulls up on it, its weight down, and it speeds up ── */
export function climbsRope({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const P = v('P') ?? v('T'), a = v('a') || 0, m = v('m'), g = v('g') || 9.8; if (!/\b(?:climbs?|climbing|shins)\b/.test(words) || !/\b(?:rope|vine)\b/.test(words) || !(P > 0) || !(m > 0)) return null;
  const noun = things[0]?.is || 'person', top = 5.4, tMax = 5, y = (t) => { const u = clamp(t, 0, tMax) / tMax; return 0.55 + 1.9 * (a > 0 ? u * u : u); }, big = Math.max(P, m * g), len = (f) => (1.15 * f) / big; let hh = 1.2;
  return like('climbs-rope', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) + 0.6 }), () => ({ x: 0, y: 1 }), { noPath: true, size: { lift: 0, r: 0.4, top: 0.7 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -2.2, xHi: 2.2, yLo: 0, yHi: 5.3 }, cam: { fit: true, frame: 1.04, yaw: 16, pitch: 4, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(19), R = (p, q) => p + rnd() * (q - p), bark = K.matt(0x6a5138, { roughness: 1 }), tr = K.mesh(new THREE.CylinderGeometry(0.24, 0.42, 7.4, 24), bark); tr.position.set(-2.1, 3.7, -0.6); c.add(tr);
      c.add(K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-2.1, 4.7, -0.6], [-1.1, 5.35, -0.2], [0, top, 0], [1.6, 5.75, 0.1]].map((p) => new THREE.Vector3(...p))), 40, 0.1, 12), bark));
      const geo = new THREE.SphereGeometry(0.13, 7, 4), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1); geo.scale(1, 0.16, 0.55); for (const col of [0x4d8a3c, 0x5f9a45, 0x3f7a3a, 0x6ba84f]) { const im = new THREE.InstancedMesh(geo, K.matt(col, { roughness: 0.95, side: THREE.DoubleSide }), 420); for (let i = 0; i < 420; i++) { const q = R(0, 6.283), s = 2.3 * Math.sqrt(rnd()); im.setMatrixAt(i, M.compose(new THREE.Vector3(-0.8 + 1.3 * s * Math.cos(q), 5.75 + R(0, 1.3), -0.5 + 0.7 * s * Math.sin(q)), Q.setFromEuler(e.set(R(-1, 1), R(0, 6.28), R(-1, 1))), one)); } im.castShadow = true; c.add(im); }
      c.add(K.country(0, 26, { back: 13, trees: 28, seed: 37 })); const rope = K.mesh(new THREE.CylinderGeometry(0.026, 0.026, top - 0.15, 12), K.matt(0xc9a76a, { roughness: 1 })); rope.position.set(0, (top + 0.15) / 2, 0); c.add(rope); const wrap = K.mesh(new THREE.TorusGeometry(0.12, 0.028, 8, 20).rotateY(Math.PI / 2), K.matt(0xc9a76a, { roughness: 1 })); wrap.position.set(0, top, 0); c.add(wrap);
      const f = figureOf(c, O, noun, { kg: m }), g2 = new THREE.Group(), k = f.person ? 1.45 / f.h : 1.1 / Math.max(f.h, f.L, 1e-4); f.o.scale.multiplyScalar(k); hh = f.h * k; g2.add(f.o); if (!f.person && f.L > f.h * 1.1) { f.o.rotation.z = 1.25; hh = f.L * k; } g2.position.x = f.person ? -0.2 : -0.24; c.add(g2);
      c.live((t, d, now) => { const w = (y(t) - 0.55) * 7, s = Math.sin(w), z = Math.cos(w); g2.position.y = y(t); f.step?.(y(t) * 2); f.live?.({ act: 'stand', now, pose: { sN: 2.35 + 0.35 * s, sF: 2.35 - 0.35 * s, eN: 0.5 - 0.3 * s, eF: 0.5 + 0.3 * s, aN: 0.06, aF: 0.06, hN: 1.0 + 0.35 * z, hF: 1.0 - 0.35 * z, kN: 1.35, kF: 1.35, lean: 0.02 } }); });
    },
    forces: (t) => { const Y = y(t); return [arrowAt(0.42, Y + 0.95 * hh, 0, 1, len(P), said('T', P, 'N'), { z: 0.1 }), arrowAt(0.42, Y + 0.45 * hh, 0, -1, len(m * g), T`${n3(m * g)} [N]`, { z: 0.1 }), ...(a > 0 ? [arrowAt(-0.95, Y + 0.5, 0, 1, 0.5, said('a', a, 'm s^-2'), { z: 0.1, hue: 'acc' })] : [])]; },
    marks: (t) => [{ x: -0.75, y: y(t) + 0.2, z: 0.15, label: T`${n3(m)} [kg]`, small: true, bare: true }],
  });
}
