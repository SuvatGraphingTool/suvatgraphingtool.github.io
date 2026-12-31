// stages-place3d.js — PLACES A QUESTION NAMES THAT HAD NO STAGE: an escalator in a shopping centre, a sledge on the snow with
// a dog on each trace. Stages as js/render/sketch3d.js makes them: every number was solved for, every angle is its own.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
const n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true }), said = (s, x, u) => quantityText(s, x, u), INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

/* ── an escalator between two floors of a shopping centre, its steps going up, somebody stood on one ── */
export function escalator({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const h = v('h'), T0 = v('t'), m = v('m'), Pw = v('P'); if (!(h > 0) || !/\bescalators?\b/.test(words)) return null;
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
    forces: (t) => { const p = at(t); return m > 0 ? [arrowAt(p.x, p.y + 0.95, 0, -1, 1.2, T`${n3(m * (v('g') || 9.8))} [N]`, { z: 0.75 })] : []; },
    marks: (t) => [{ x: L + 1.25, y: H * 0.5, z: 0.6, label: T`${n3(h)} [m] ${'up'}`, bare: true }, ...(T0 > 0 ? [{ x: L + 1.25, y: H * 0.5 - 0.45, z: 0.6, label: said('t', T0, 's'), bare: true }] : []), ...(fin(Pw) && t >= tMax - 1e-6 ? [{ x: at(t).x - 1.3, y: H + 1.9, z: 0.2, label: said('P', Pw, 'W'), bare: true }] : [])],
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
