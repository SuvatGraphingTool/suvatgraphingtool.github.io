// stages3d.js — stages for the arrangements of js/scene/setups-more.js, stood up as js/render/sketch3d.js does its own:
// a rod on a hinge, a drop on an elastic rope, wagons in a chain, a diver under the sea, a ship on a chart, a bead that
// swings to and fro. And courseOf(): the ones that are a motion along a course after all (a journey, a rough slope, a
// thing driven into a wall), handed to the course engine with the numbers the sketch's laws found.
//
// Every number shown is the sketch's (rule 4). Chosen here: how a long or a tiny motion is fitted to its place.

import { quantityText } from './sketch2d.js';
import { riverBoat } from './models3d/roadsters.js';
import { parachute } from './models3d/parachute.js';
import { T } from '../notation.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180, TAU = Math.PI * 2;
const n3 = (x) => +Number(x).toPrecision(4);

/** the course scene of a sketch that is one: its own numbers, found or given; or null */
export function courseOf(res, words) {
  const v = (s) => (res.values || []).find((q) => q.sym === s && fin(q.value))?.value, th = res.things?.[0]?.is || 'car';
  if (res.setup === 'rest_to_rest') {
    const [a1, a2, t1, t2] = ['a1', 'a2', 't1', 't2'].map((q) => v(q)); if (![a1, a2, t1].every((x) => x > 0) || !(t2 >= 0)) return null;
    return { course: [{ piece: 'ground', is: /train|tram/.test(th) ? 'railway' : 'road' }], things: [{ id: th, is: th, moves: { speed: 0 }, story: [{ do: 'drive', accel: a1, until: { time: t1 } }, ...(t2 > 1e-6 ? [{ do: 'drive', accel: 0, until: { time: t2 } }] : []), { do: 'drive', accel: -a2, until: 'stops' }] }], asks: [{ q: 'distance', thing: th, at: 'stops' }] };
  }
  if (res.setup === 'friction_on_slope') {
    const [th0, d, mu, u] = ['theta', 'd', 'mu', 'u'].map((q) => v(q)); if (![th0, d, mu].every(fin) || mu < 0) return null; const is = th === 'particle' ? 'block' : th;
    return { g: v('g'), course: [{ piece: 'slope', angle: th0, length: d, mu }], things: [{ id: 'it', is, start: { at: 'slope.top' }, ...(u > 0 ? { launch: { speed: u } } : {}) }], asks: [{ q: 'speed', thing: 'it', at: { distance: d } }] };
  }
  if (res.setup === 'average_force') {
    const u = v('u'), w = v('v'); if (!(u > 0) || !(w <= 0)) return null; const into = /\bparked car\b|\binto a car\b/.test(words) ? { is: 'car', length: 4.5, height: 1.5 } : /\bwall\b/.test(words) ? { is: 'wall', length: 0.4, height: 2.4 } : /\b(?:crash )?barrier\b|\bbollard\b|\bgate\b|\bbuffers?\b|\blamp ?post\b/.test(words) ? { is: /\bgate\b/.test(words) ? 'gate' : 'barrier', length: 0.4, height: 1.1 } : /\b(?:into|hits|strikes) (?:a|the) (?:large |big |oak )?tree\b/.test(words) ? { is: 'tree', length: 0.5, height: 7 } : null; if (!into) return null;
    return { course: [{ piece: 'ground', length: clamp(u * 1.1, 3, 24), ...(/\b(car|lorry|truck|van|bus|coach|taxi|motorbike|motorcycle)\b/.test(th) ? { is: 'road' } : {}) }, { piece: 'box', gap: 0, ...into }], things: [{ id: 'it', is: th, moves: { speed: u }, story: [{ do: 'hit', thing: into.is, e: -w / u }, ...(w > -1e-9 ? [{ do: 'wait', until: { time: 1.2 } }] : [])] }], asks: [{ q: 'speed', thing: 'it', at: 'collision' }] };
  }
  return null;
}

/** an outline drawn out along z by `d`, no bevel, its middle at z = 0 */
const bar = (c, pts, d, m) => { const { THREE, P: K } = c, g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return K.mesh(g, m); };
/** a stick between two points */
export const stick = (c, a, q, r, m) => { const { THREE, P: K } = c, A = new THREE.Vector3(...a), d = new THREE.Vector3(...q).sub(A), o = K.mesh(new THREE.CylinderGeometry(r, r, Math.max(1e-4, d.length()), 14), m); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };

/* ── a level rod: a hinge on the wall, a cable from its other end back up to the wall ── */
export function hingedRod({ light = false, words, things = [], v, like, mover, arrowAt, figureOf, makeObjects }) {
  const hangs = light ? v('W') : v('P'), th = v('theta'), W = light ? 0 : v('W'), F = v('T'), L0 = v('L'); if (![th, W, F].every(fin) || !(th > 2 && th < 80)) return null;
  const L = Math.min(clamp(L0 || 2.4, 1.3, 2.8), 2.3 / Math.tan(th * RAD)), y = 1.15, H = L * Math.tan(th * RAD), a = th * RAD, big = Math.max(W, F, hangs || 0), len = (f) => 0.35 + (0.6 * f) / big, tMax = 4, q = (s, x) => quantityText(s, x, 'N');
  const shop = light && /\b(?:shop|pub|inn|caf[eé]|hotel|bakery|street|tavern|restaurant)\b/.test(words);   // (out over the pavement, off the corner of its building)
  return like('hinged_rod', tMax, [mover('rod', '', tMax, () => ({ x: L / 2, y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.3, top: 0.2 } })], {
    ...(shop ? { backdrop: 'field', mood: 'day' } : { backdrop: 'room', mood: 'evening', room: { x0: -2, x1: L + 1.7, h: Math.max(3.2, y + H + 0.7) } }), ruler: false, box: { xLo: shop ? -1.5 : -0.55, xHi: L + 0.75, yLo: 0.15, yHi: y + Math.max(H, 0.7) + 0.35 }, cam: { fit: true, frame: 1.1, yaw: 16, pitch: 6, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, iron = K.paint(0x2c3a36), top = Math.max(2.9, y + H + 0.45);
      // a pier of brick with its courses, the hinge's plate and pin, the rod, the cable and its eye bolts
      if (shop) {
        const brick = K.matt(0xb4654a, { roughness: 0.95 }), cream = K.paint(0xf3ead8), glass = K.matt(0xbfe0ee, { roughness: 0.2 }), hh = top + 1.6, wall = K.rounded(6, hh, 4, 0.02, brick); wall.position.set(-3.4, hh / 2, -1.4); c.add(wall, K.country(0, 30, { back: 14, trees: 30, seed: 17 }));
        const pave = K.rounded(40, 0.06, 7, 0.02, K.matt(0xcfc9be, { roughness: 1 })); pave.position.set(0, -0.02, 0.4); pave.receiveShadow = true; c.add(pave); for (const [x, yy, w, h] of [[-2.2, 1.05, 2, 1.3], [-2.2, 3.1, 1.1, 1.1]]) { const f = K.rounded(w + 0.14, h + 0.14, 0.06, 0.02, cream), g = K.rounded(w, h, 0.07, 0.01, glass), m = K.rounded(0.05, h, 0.09, 0.01, cream); f.position.set(x, yy, 0.61); g.position.set(x, yy, 0.62); m.position.set(x, yy, 0.63); c.add(f, g, m); }
        const n = 9; for (let i = 0; i < n; i++) { const q = K.rounded(2.5 / n, 0.03, 0.75, 0.005, i % 2 ? cream : K.paint(0x1f5a46)); q.position.set(-3.45 + (2.5 * (i + 0.5)) / n, 1.98, 0.93); q.rotation.x = 0.42; c.add(q); }
      }
      const pier = K.rounded(0.42, top, 1.3, 0.02, K.matt(0xa9563f, { roughness: 0.95 })); pier.position.set(-0.21, top / 2, 0); c.add(pier);
      const jn = K.matt(0xd9cbb8, { roughness: 1 }), rows = Math.floor(top / 0.085), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.424, 0.009, 1.304), jn, rows), M = new THREE.Matrix4(); for (let i = 0; i < rows; i++) im.setMatrixAt(i, M.makeTranslation(-0.21, (i + 1) * 0.085, 0)); c.add(im);
      const vs = []; for (let i = 0; i < rows; i++) for (let z = -0.54 + (i % 2) * 0.11; z < 0.62; z += 0.225) vs.push([i * 0.085 + 0.0425, z]); const iv = new THREE.InstancedMesh(new THREE.BoxGeometry(0.008, 0.085, 0.009), jn, vs.length); vs.forEach(([yy, z], i) => iv.setMatrixAt(i, M.makeTranslation(-0.0005, yy, z))); c.add(iv);
      for (const [yy, s] of [[y, 1], [y + H, 0.7]]) { const pl = K.rounded(0.025, 0.24 * s, 0.2 * s, 0.006, iron); pl.position.set(0.012, yy, 0); c.add(pl); for (const dy of [-0.085, 0.085]) for (const z of [-0.065, 0.065]) c.add(stick(c, [0.02, yy + dy * s, z * s], [0.036, yy + dy * s, z * s], 0.012, K.M.steel)); }
      for (const z of [-0.055, 0.055]) { const lug = K.rounded(0.13, 0.11, 0.018, 0.008, iron); lug.position.set(0.075, y, z); c.add(lug); } c.add(stick(c, [0.1, y, -0.085], [0.1, y, 0.085], 0.018, K.M.steel));
      const rod = K.rounded(L - 0.03, 0.085, 0.085, 0.012, K.M.oak); rod.position.set(L / 2 + 0.035, y, 0); c.add(rod); for (const x of [0.13, L]) { const cap = K.rounded(0.05, 0.1, 0.1, 0.012, iron); cap.position.set(x, y, 0); c.add(cap); }
      c.add(stick(c, [L, y + 0.05, 0], [0.04, y + H, 0], 0.011, K.M.steel)); const ring = K.mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 20), K.M.steel); ring.position.set(L, y + 0.065, 0); c.add(ring); const r2 = ring.clone(); r2.position.set(0.045, y + H, 0); c.add(r2);
      // what hangs from its far end: a painted board on two chains, or the thing the question names
      if (fin(hangs)) { const O = makeObjects(THREE, c.TEX), what = things[1]?.is || 'sign', sg = /sign|board/.test(what), g = new THREE.Group(); g.position.set(L - (sg ? 0.3 : 0.05), y - 0.05, 0); for (const x of sg ? [-0.2, 0.2] : [0]) g.add(stick(c, [x, 0, 0], [x, -0.2, 0], 0.008, K.M.steel)); if (sg) { const bd = K.rounded(0.56, 0.42, 0.04, 0.02, K.M.darkWood), fc = K.rounded(0.49, 0.35, 0.046, 0.012, K.paint(0x1f5a46)), rg = K.mesh(new THREE.TorusGeometry(0.1, 0.012, 10, 36), K.M.brass), dt = K.mesh(new THREE.CircleGeometry(0.06, 5), K.M.brass); for (const q of [bd, fc, rg, dt]) q.position.y = -0.41; rg.position.z = 0.026; dt.position.z = 0.027; g.add(bd, fc, rg, dt); } else { const f = figureOf(c, O, what), s = clamp(0.45 / Math.max(f.h, f.L), 0.05, 3); f.o.scale.multiplyScalar(s); f.o.position.y = -0.2 - f.h * s; g.add(f.o); } c.add(g); c.live((t, d, now) => { g.rotation.z = 0.03 * Math.sin((now || 0) / 900); }); }
    },
    forces: () => [...(light ? [arrowAt(L + 0.06, y, 1, 0, len(v('C')) * 0.8, q('C', v('C')), { z: 0.1 })] : [arrowAt(L / 2, y - 0.05, 0, -1, len(W), q('W', W), { z: 0.12 })]), arrowAt(L - 0.05 * Math.cos(a), y + 0.06, -Math.cos(a), Math.sin(a), len(F), q('T', F), { z: 0.12 }), ...(fin(hangs) ? [arrowAt(L - 0.3, y - 0.62, 0, -1, len(hangs) * 0.8, q('', hangs).replace(/^[^\d]*/, ''), { z: 0.16 })] : []), ...(fin(v('X')) && !fin(hangs) ? [arrowAt(0.12, y, 1, 0, len(v('X')) * 0.8, q('X', v('X')), { z: 0.14 })] : []), ...(v('Y') > 1e-9 && !fin(hangs) ? [arrowAt(0.1, y + 0.06, 0, 1, len(v('Y')) * 0.8, q('Y', v('Y')), { z: 0.14 })] : [])],
    marks: () => [{ x: L - 0.55, y: y + 0.1, z: 0.1, label: `${n3(th)}°`, small: true }, ...(L0 > 0 ? [{ x: L * 0.72, y: y - 0.17, z: 0.1, label: T`${n3(L0)} [m]`, small: true }] : [])],
  });
}

/* ── let go at the fixed end of an elastic rope: free, then the rope taut, down to where it stops for a moment ── */
export function elasticDrop({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [m, g, l, lam, x, D] = ['m', 'g', 'l', 'lambda', 'x', 'D'].map((q) => v(q)); if (![m, g, l, lam, x, D].every((q) => q > 0)) return null;
  const jump = /bungee|jumper|person|man|woman|hippo|bridge/.test(`${words} ${things[0]?.is}`), room = jump ? 12 : 1.7, k = Math.min(1, room / D), t1 = Math.sqrt((2 * l) / g), w = Math.sqrt(lam / (m * l)), xe = (m * g * l) / lam, vt = Math.sqrt(2 * g * l), t2 = (Math.PI - Math.atan(vt / (xe * w))) / w, real = t1 + t2, tMax = clamp(real, 2.2, 9), p = real / tMax;
  const down = (t) => { const q = clamp(t, 0, tMax) * p; if (q < t1) return (g * q * q) / 2; const s = q - t1; return l + xe * (1 - Math.cos(w * s)) + (vt / w) * Math.sin(w * s); }, top = room + (jump ? 3.2 : 0.95), y = (t) => top - down(t) * k, vel = (t) => { const q = clamp(t, 0, tMax) * p; return q < t1 ? g * q : xe * w * Math.sin(w * (q - t1)) + vt * Math.cos(w * (q - t1)); };
  const h = jump ? 1.76 : 0.16;
  return like('elastic_drop', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) - h * 0.5 }), (t) => ({ x: 0, y: -vel(t) }), { size: { lift: h / 2, r: h / 2, top: h } })], {
    backdrop: jump ? 'field' : 'room', mood: jump ? 'day' : 'evening', ruler: false, ...(jump ? {} : { room: { x0: -2.4, x1: 2.4, h: top + 0.5 } }), box: { xLo: jump ? -4 : -0.8, xHi: jump ? 4 : 0.8, yLo: jump ? 0 : 0.5, yHi: top + (jump ? 1.9 : 0.15) }, cam: { fit: true, frame: 1.06, yaw: 20, pitch: jump ? 4 : 5, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, jump ? 'person' : 'ball', { scale: jump ? 1 : 0.5 }), col = K.matt(jump ? 0xe0632e : 0xc2402f, { roughness: 0.8 }), steel = K.M.steel;
      if (jump) {
        // a road bridge high over a river: deck, girder, parapet, its piers either side of the water
        const deck = K.rounded(60, 0.5, 5, 0.05, K.M.concrete); deck.position.set(0, top - 0.25, -2.75); const gd = K.rounded(60, 0.9, 0.35, 0.04, K.paint(0x4d6a5e)); gd.position.set(0, top - 0.9, -0.6); c.add(deck, gd);
        for (const [z, a, b] of [[-0.35, -30, -0.9], [-0.35, 0.9, 30], [-5.1, -30, 30]]) { c.add(stick(c, [a, top + 1.05, z], [b, top + 1.05, z], 0.05, steel), stick(c, [a, top + 0.55, z], [b, top + 0.55, z], 0.03, steel)); for (let x = a; x <= b + 0.01; x += 1.8) c.add(stick(c, [x, top, z], [x, top + 1.05, z], 0.035, steel)); }
        for (const x of [-16, 16]) { const pr = K.rounded(2, top - 0.5, 4, 0.2, K.M.concrete); pr.position.set(x, (top - 0.5) / 2, -2.75); c.add(pr); }
        const wt = K.mesh(new THREE.PlaneGeometry(420, 62), new THREE.MeshPhysicalMaterial({ color: 0x3d7f9e, roughness: 0.14, clearcoat: 1 }), false); wt.rotation.x = -Math.PI / 2; wt.position.set(0, 0.03, -13); c.add(wt, K.country(0, 60, { back: 46, trees: 40, seed: 12 }));
      } else { const bar = K.rounded(1.9, 0.1, 0.14, 0.015, K.M.darkWood); bar.position.set(0, top + 0.05, 0); c.add(bar); for (const s of [-0.9, 0.9]) { const q = K.rounded(0.08, top, 0.08, 0.01, K.M.darkWood); q.position.set(s, top / 2, 0); c.add(q); } }
      c.add(f.o); const A = K.mesh(new THREE.CylinderGeometry(1, 1, 1, 10), col), B = A.clone(), loop = K.mesh(new THREE.TorusGeometry(1, 1 / 3.2, 8, 20, Math.PI), col); c.add(A, B, loop);
      const r0 = jump ? 0.045 : 0.006, put = (o, x, ya, yb, r) => { o.position.set(x, (ya + yb) / 2, 0); o.scale.set(r, Math.max(1e-3, Math.abs(ya - yb)), r); };
      c.live((t, done, now) => {
        const s = down(t), yb = top - s * k;
        // slack, the rope hangs down in a loop between its end and whoever is falling; taut, it is one line, thinner as it stretches
        if (s < l) { const low = top - ((l + s) / 2) * k, dx = r0 * 3.2; B.visible = loop.visible = true; put(A, -dx, top, low, r0); put(B, dx, yb, low, r0); loop.position.set(0, low, 0); loop.rotation.z = Math.PI; loop.scale.setScalar(dx); }
        else { B.visible = loop.visible = false; put(A, 0, top, yb, r0 * Math.sqrt(l / s)); }
        if (jump) { const u = clamp(t / (tMax * 0.35), 0, 1), e = u * u * (3 - 2 * u); f.o.rotation.z = -Math.PI * e; f.o.position.set(0.9 * Math.sin(Math.PI * e) * 0.5, yb + (e > 0.5 ? 0 : 0) - 0.02 + (1 - e) * 0.02, 0); f.live({ act: 'stand', now, pose: { sN: 1.4 + e, sF: 1.4 + e, aN: 0.5, aF: 0.5, eN: 0.2, eF: 0.2, lean: 0 } }); } else f.o.position.set(0, yb - 0.16, 0);
      });
    },
    forces: (t) => { const s = vel(t); return s > 0.02 * vt ? [arrowAt(jump ? 1 : 0.17, y(t) - h * 0.5, 0, -1, (jump ? 2.4 : 0.34) * clamp(s / vt, 0.15, 1.2), quantityText('v', s, 'm s^-1'), { hue: 'vel', z: 0.1 })] : []; },
    marks: () => [{ x: jump ? -1.5 : -0.24, y: top - l * k, label: T`${n3(l)} [m]`, small: true }, { x: jump ? -1.5 : -0.24, y: top - D * k, label: T`${n3(D)} [m]` }],
  });
}

/* ── wagons, trolleys or sledges in a line, pulled by the first ── */
export function chain({ words, v, like, mover, arrowAt, tens, asked }) {
  const [n, m, D, a, F] = ['n', 'm', 'D', 'a', 'T'].map((q) => v(q)); if (![n, m, D, a, F].every(fin) || n > 6) return null;
  const S = 4.6, G = 1.5, P = S + G, tMax = 5, k = 7 / (0.5 * a * tMax * tMax || 1), run = (t) => 0.5 * a * clamp(t, 0, tMax) ** 2 * k, x = (i, t) => -i * P + run(t), name = (words.match(/\b(truck|carriage|wagon|trolley|sledge)/) || ['truck'])[0], cols = [0xb8402f, 0x2f62b0, 0x3f7d58, 0xc98a2b, 0x6a5a9a, 0x3f7f8f];
  return like('chain', tMax, Array.from({ length: n }, (_, i) => mover('ABCDEF'[i], i ? '' : `${name[0].toUpperCase()}${name.slice(1)}s · ${quantityText('', m, 'kg').replace(/^[^\d]*/, '')} each`, tMax, (t) => ({ x: x(i, t), y: 0 }), (t) => ({ x: a * t * k, y: 0 }), { second: i > 0, size: { lift: 1, r: S / 2, top: 2.1 } })), {
    backdrop: 'field', mood: 'evening', ruler: false, box: { xLo: -(n - 1) * P - S / 2 - 0.5, xHi: 7 + S / 2 + 3.6, yLo: 0, yHi: 3.4 }, cam: { fit: true, frame: 1.04, yaw: 17, pitch: 9, fov: 36, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, iron = K.M.iron || K.M.black; c.add(K.rails(-120, 130), K.country(0, 60, { back: 16, trees: 44, seed: 17 }));
      const wag = (i) => { const g = new THREE.Group(), add = (w, h, d, xx, y, z, mt, r = 0.03) => { const q = K.rounded(w, h, d, r, mt); q.position.set(xx, y, z); g.add(q); }, pt = K.paint(cols[i]);
        add(S, 0.22, 2.1, 0, 0.92, 0, iron); for (const s of [-1, 1]) { add(S * 0.98, 0.95, 0.09, 0, 1.5, s * 1.03, pt); add(0.09, 0.95, 2.1, s * S * 0.49, 1.5, 0, pt); for (let q = -2; q <= 2; q++) add(0.09, 0.98, 0.05, q * S * 0.21, 1.5, s * 1.09, iron, 0.01); add(0.34, 0.1, 0.1, s * (S / 2 + 0.17), 0.94, 0.6, iron); add(0.34, 0.1, 0.1, s * (S / 2 + 0.17), 0.94, -0.6, iron); for (const z of [-0.6, 0.6]) g.add(stick(c, [s * (S / 2 + 0.32), 0.94, z], [s * (S / 2 + 0.4), 0.94, z], 0.17, iron)); }
        // a load of coal heaped in it
        const heap = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), K.matt(0x2b2c30, { roughness: 0.85 }), 120), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), rnd = K.rng(31 + i); for (let j = 0; j < 120; j++) { const u = rnd() * 2 - 1, w = rnd() * 2 - 1; heap.setMatrixAt(j, M.compose(new THREE.Vector3(u * S * 0.44, 1.78 + 0.34 * (1 - u * u) * (1 - w * w) + rnd() * 0.06, w * 0.88), Q.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, 0)), new THREE.Vector3(1, 1, 1).multiplyScalar(0.17 + rnd() * 0.12))); } heap.castShadow = true; g.add(heap);
        const ws = []; for (const s of [-1.35, 1.35]) { g.add(stick(c, [s, 0.62, -0.8], [s, 0.62, 0.8], 0.06, iron)); for (const z of [-0.74, 0.74]) { const w = new THREE.Group(); w.position.set(s, 0.62, z); w.add(K.mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.13, 32).rotateX(Math.PI / 2), iron)); for (let q = 0; q < 4; q++) { const sp = K.rounded(0.74, 0.07, 0.15, 0.01, K.M.steel); sp.rotation.z = (q * Math.PI) / 4; w.add(sp); } g.add(w); ws.push(w); } }
        return { g, ws }; };
      const all = Array.from({ length: n }, (_, i) => wag(i)); for (const w of all) c.add(w.g);
      const links = Array.from({ length: n - 1 }, () => { const q = new THREE.Group(); for (let j = 0; j < 7; j++) { const r = K.mesh(new THREE.TorusGeometry(0.085, 0.025, 8, 16), K.M.steel); r.scale.x = 1.5; r.position.x = (j - 3) * 0.2; r.rotation.x = j % 2 ? Math.PI / 2 : 0; q.add(r); } c.add(q); return q; }), rope = K.mesh(new THREE.CylinderGeometry(0.035, 0.035, 60, 10).rotateZ(Math.PI / 2), K.M.steel); c.add(rope);
      c.live((t) => { all.forEach((w, i) => { w.g.position.x = x(i, t); for (const q of w.ws) q.rotation.z = -run(t) / 0.42; }); links.forEach((q, i) => q.position.set(x(i, t) - S / 2 - G / 2, 0.94, 0)); rope.position.set(x(0, t) + S / 2 + 30, 0.94, 0); });
    },
    forces: (t) => { const big = Math.max(D, F), l = (f) => 0.8 + (1.9 * f) / big; if (tens) { const one = asked?.filter((q) => /^T\d$/.test(q)) || []; return [arrowAt(x(0, t) + S / 2 + 0.5, 0.95, 1, 0, l(D), quantityText('', D, 'N').replace(/^[^\d]*/, ''), { z: 1.1 }), ...tens.flatMap((f, i) => (!one.length || one.includes(`T${i + 1}`) ? [arrowAt(x(i, t) - S / 2 + 0.1, 0.72, -1, 0, l(f) * 0.55, quantityText(tens.length > 1 ? `T_${i + 1}` : 'T', f, 'N'), { z: 1.5 }), arrowAt(x(i + 1, t) + S / 2 - 0.1, 1.2, 1, 0, l(f) * 0.55, '', { z: 1.5 })] : []))]; } return [arrowAt(x(0, t) + S / 2 + 0.5, 0.95, 1, 0, l(D), quantityText('', D, 'N').replace(/^[^\d]*/, ''), { z: 1.1 }), arrowAt(x(0, t) - S / 2 + 0.1, 0.72, -1, 0, l(F) * 0.55, quantityText('T', F, 'N'), { z: 1.5 }), arrowAt(x(1, t) + S / 2 - 0.1, 1.2, 1, 0, l(F) * 0.55, '', { z: 1.5 })]; },
  });
}

/* ── the sea round about: water darker as it goes down, its surface, its bed with rocks and weed ── */
export function seaAround(c, { top, W = 70, zb = -13, R }) {
  const { P: K, THREE } = c;
  // the water behind, darker as it goes down; the surface over it; the sea bed, its rocks and its weed
  const col = new THREE.PlaneGeometry(W, top, 1, 24), P0 = col.attributes.position, cs = [], hi = new THREE.Color(0x5fc0d2), lo = new THREE.Color(0x0f4663); for (let i = 0; i < P0.count; i++) { const u = clamp((P0.getY(i) + top / 2) / top, 0, 1), q = lo.clone().lerp(hi, u ** 1.3); cs.push(q.r, q.g, q.b); } col.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); const bk = new THREE.Mesh(col, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); bk.position.set(0, top / 2, zb); c.add(bk);
  const surf = K.mesh(new THREE.PlaneGeometry(W, -zb + 2.4, 120, 24), new THREE.MeshPhysicalMaterial({ color: 0x4fa9c0, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.72, side: THREE.DoubleSide }), false); surf.rotation.x = -Math.PI / 2; surf.position.set(0, top, zb / 2 + 1.2); const S0 = surf.geometry.attributes.position; for (let i = 0; i < S0.count; i++) S0.setZ(i, 0.05 * Math.sin(S0.getX(i) * 1.3) + 0.04 * Math.sin(S0.getY(i) * 2.1 + S0.getX(i) * 0.5)); surf.geometry.computeVertexNormals(); c.add(surf);
  const bed = K.mesh(new THREE.PlaneGeometry(W, 22, 90, 26), K.matt(0xb9a477, { roughness: 1 }), false); bed.rotation.x = -Math.PI / 2; bed.position.set(0, 0.2, -2); const B0 = bed.geometry.attributes.position; for (let i = 0; i < B0.count; i++) B0.setZ(i, 0.14 * Math.sin(B0.getX(i) * 0.7) * Math.cos(B0.getY(i) * 0.6) + 0.03 * Math.sin(B0.getX(i) * 5)); bed.geometry.computeVertexNormals(); bed.receiveShadow = true; c.add(bed);
  const rock = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), K.matt(0x55676a, { roughness: 1, flatShading: true }), 34), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); for (let i = 0; i < 34; i++) { const s = R(0.15, 0.95), x = R(-15, 15), z = Math.abs(x) < 2.5 ? R(-10, -4) : R(-11, 0.5); rock.setMatrixAt(i, M.compose(new THREE.Vector3(x, s * 0.25, z), Q.setFromEuler(new THREE.Euler(R(0, 6), R(0, 6), 0)), new THREE.Vector3(s * R(0.9, 1.6), s * R(0.6, 1), s))); } rock.castShadow = rock.receiveShadow = true; c.add(rock);
  const weeds = []; for (let i = 0; i < 40; i++) { const hh = R(0.5, 2.1), pts = Array.from({ length: 6 }, (_, j) => new THREE.Vector3(0.09 * Math.sin(j * 1.3 + i), (hh * j) / 5, 0)), q = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.028, 5), K.matt([0x2f6b4a, 0x4a7a3a, 0x7a5a34][i % 3], { roughness: 0.9 })); q.scale.z = 0.3; const x = R(-13, 13); q.position.set(x, 0, Math.abs(x) < 2 ? R(-9, -3) : R(-10, 0.8)); weeds.push(q); c.add(q); }
  return weeds;
}

/* ── something under the sea, the pressure on it from every side ── */
export function underSea({ rise = false, still = false, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const h = rise ? 30 : v('h'), p = v('p'); if (!(h > 0) || (!rise && !fin(p))) return null;
  const what = /^(?:load|block|particle|object)$/.test(things[0]?.is || 'load') ? /\b(submarine|whale|turtle|dolphin|seal|diver)\b/.exec(words)?.[1] || things[0]?.is || 'load' : things[0].is, sinks = rise && /\b(?:descends?|sinks?|dives|goes down)\b/.test(words) && !/surface\b.*\bfrom|rises|ascends/.test(words), who = /diver|swimmer|person/.test(what) || what === 'load' && !/window|fish|submarine|whale/.test(words), k = Math.min(1, 6.2 / h), d = Math.max(1.6, h * k), base = 1.5, top = base + d, tMax = 6, up = (t) => { const u = clamp(t, 0, tMax) / tMax; return still ? 0.35 * d : rise ? (d - (v('v') && !v('a') ? 0.75 : 1.7)) * (sinks ? 1 - u ** (v('a') ? 2 : 1) : u ** (v('a') ? 2 : 1)) : 0; }, y = (t) => base + up(t) + 0.05 * Math.sin(1.1 * t), xq = 0;
  return like('under_sea', tMax, [mover('A', '', tMax, (t) => ({ x: xq, y: y(t) }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.9, top: 0.5 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -4.6, xHi: 4.6, yLo: 0, yHi: top + 1.5 }, cam: { fit: true, frame: 1.02, yaw: 10, pitch: 4, fov: 38, lookY: 0.5, lim: 26 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(47), R = (a, b) => a + rnd() * (b - a), W = 70, zb = -13;
      const weeds = seaAround(c, { top, W, zb, R });
      // a shoal going by, and the boat it all began from
      const fish = Array.from({ length: 16 }, (_, i) => { const g = O.build({ parts: [{ s: 'ball', d: [0.34, 0.15, 0.07], at: [0, 0, 0], m: 'gloss', c: i % 3 ? '#e8a33a' : '#d8dfe2' }, { s: 'slab', p: [[-0.13, 0], [-0.27, 0.09], [-0.24, 0], [-0.27, -0.09]], w: 0.012, at: [0, 0, 0], m: 'gloss', c: i % 3 ? '#d07a24' : '#a9b4ba' }] }); g.userData = { x: R(-7, 7), y: R(base + 0.5, Math.max(base + 0.9, top - 0.6)), z: R(-7, -2.4), s: R(0.25, 0.6) }; c.add(g); return g; });
      const bt = riverBoat(THREE, {}), bg = new THREE.Group(); bg.add(bt.o || bt); bg.scale.setScalar(0.62); bg.position.set(-1.6, top - 0.16, -6.5); c.add(bg);
      const f = who ? figureOf(c, O, 'person') : figureOf(c, O, /fish/.test(words) ? 'fish' : /submarine/.test(words) ? 'submarine' : what), body = new THREE.Group(), g = new THREE.Group(); if (!who && Math.max(f.h, f.L) < 0.45) f.o.scale.multiplyScalar(0.5 / Math.max(f.h, f.L)); g.add(f.o); body.add(g); c.add(body);
      if (who) { f.o.position.y = -f.h * 0.52; g.rotation.z = -Math.PI / 2 + 0.12; const kit = O.build({ parts: [{ s: 'cyl', r: 0.085, h: 0.5, at: [-0.2, 0.42, 0], m: 'gloss', c: '#e2b32c' }, { s: 'ball', d: [0.17, 0.12, 0.17], at: [-0.2, 0.67, 0], m: 'steel' }, { s: 'box', d: [0.05, 0.1, 0.17], b: 0.02, at: [0.115, 0.76, 0], m: 'screen' }] }); g.add(kit); f.o.traverse((q) => { if (q.material?.color?.getHex?.() === 0xd6262b) { q.material = q.material.clone(); q.material.color.set(0x23303c); } }); }
      const bub = Array.from({ length: 14 }, (_, i) => { const q = K.mesh(new THREE.SphereGeometry(0.03 + 0.012 * (i % 4), 14, 10), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.55 }), false); c.add(q); return q; });
      c.live((t, done, now) => { const s = (now || 0) / 1000; body.position.set(xq, base + up(t) + 0.05 * Math.sin(1.1 * s), 0); if (who) f.live({ act: 'stand', now, pose: { sN: 2.7, sF: 2.5, eN: 0.1, eF: 0.1, hN: 0.22 * Math.sin(s * 3), hF: -0.22 * Math.sin(s * 3), kN: 0.25, kF: 0.25, head: 0.4 } }); for (const q of fish) { const u = q.userData, xx = ((u.x + s * u.s + 9) % 18) - 9; q.position.set(xx, u.y + 0.05 * Math.sin(s * 2 + u.x), u.z); q.rotation.y = 0.12 * Math.sin(s * 6 + u.x); } bub.forEach((q, i) => { const u = (s * 0.35 + i / 14) % 1; q.position.set(xq + 0.85 + 0.12 * Math.sin(i * 2 + s * 2), base + 0.1 + u * (d - 0.1), 0.12 * Math.cos(i * 3)); }); weeds.forEach((q, i) => { q.rotation.z = 0.12 * Math.sin(s * 0.9 + i); }); });
    },
    forces: (t) => (rise ? [...(fin(v('P')) ? [arrowAt(xq, y(t) + 0.55, 0, 1, 1.1, quantityText('F', v('P'), 'N'), { z: 0.3 })] : fin(v('U')) ? [arrowAt(xq, y(t) + 0.55, 0, 1, 1.1, quantityText('U', v('U'), 'N'), { z: 0.3 })] : []), ...(still && v('F') > 0 ? [arrowAt(xq - 1.35, y(t) + 0.4, 0, -1, 1.1 * clamp(v('F') / Math.max(v('U') || 1, 1e-9), 0.3, 1), quantityText('F', v('F'), 'N'), { z: 0.3 })] : []), ...(v('W') ? [arrowAt(xq, y(t) - 0.5, 0, -1, v('U') > 0 ? clamp(1.1 * v('W') / v('U'), 0.3, 1.1) : 0.9, quantityText('W', v('W'), 'N'), { z: 0.3 })] : []), ...(v('R') > 0 ? [arrowAt(xq - 1.1, y(t) + (sinks ? -0.3 : 0.3), 0, sinks ? 1 : -1, 0.7, quantityText('R', v('R'), 'N'), { z: 0.3 })] : []), ...(v('v') > 0 && !v('a') && t < tMax ? [arrowAt(xq + 0.2, y(t) + (sinks ? -0.6 : 0.6), 0, sinks ? -1 : 1, 1, quantityText('v', v('v'), 'm s^-1'), { z: 0.4, hue: 'vel' })] : []), ...(v('a') && !still ? [arrowAt(xq + 2.4, y(t), 0, sinks ? -1 : 1, 0.8, quantityText('a', v('a'), 'm s^-2'), { z: 0.2, hue: 'acc' })] : [])] : [[0, 1.05, 0, -1, true], [0, -0.95, 0, 1], [1.95, 0, -1, 0], [-1.75, 0, 1, 0]].map(([x, yy, dx, dy, tag]) => arrowAt(xq + x, base + yy, dx, dy, 0.62, tag ? quantityText('p', p, 'Pa') : '', { z: 0.2 }))),
    marks: () => [{ x: -3.5, y: top, z: 0.6, label: 'surface', small: true }, ...(rise ? (v('s') > 0 && v('v') > 0 ? [{ x: -3.5, y: base + d / 2, z: 0.6, label: T`${n3(v('s'))} [m]` }] : []) : [{ x: -3.5, y: base + d / 2, z: 0.6, label: T`${n3(h)} [m]` }])],
  });
}

/* ── a ship on the sea seen from above, the sea ruled like a chart: i across it, j away, a lighthouse at the origin ── */
export function onChart({ bend = null, end = null, words, things, v, like, mover, arrowAt, figureOf, makeObjects, unitFor }) {
  const [x0, y0, X, Y, U, V, tt, d] = ['x0', 'y0', 'X', 'Y', 'U', 'V', 't', 'd'].map((q) => v(q)); if (![x0, y0, X, Y, U, V, tt, d].every(fin) || !(tt > 0)) return null; const is = things[0]?.is || 'ship', sea = /ship|boat|yacht|ferry/.test(is), unit = unitFor('x0') || 'm';
  const xs = [0, x0, X], ys = [0, y0, Y], x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys), span = Math.max(x2 - x1, (y2 - y1) * 1.1, 1e-6), k = 24 / span, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, at = (x, y) => ({ x: (x - mx) * k, z: -(y - my) * k }), tMax = 6, way = (u) => (bend ? at(x0 + U * u * tt + (bend[0] * (u * tt) ** 2) / 2, y0 + V * u * tt + (bend[1] * (u * tt) ** 2) / 2) : at(x0 + (X - x0) * u, y0 + (Y - y0) * u)), pos = (t) => way(clamp(t, 0, tMax) / tMax), fly = sea ? 0 : 2.2, step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((s) => span / s <= 14) || span / 10, O0 = at(0, 0), a0 = at(x0, y0), hw = 17, hd = Math.max(9, ((y2 - y1) * k) / 2 + 3);
  return like('chart', tMax, [mover('A', '', tMax, (t) => ({ x: pos(t).x, y: fly }), () => ({ x: U, y: 0 }), { zAt: (t) => pos(t).z, size: { lift: 0.8, r: 2, top: 1.8 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -hw + 1.5, xHi: hw - 1.5, yLo: -1, yHi: hd * 0.95 }, cam: { fit: true, frame: 1, yaw: 0, pitch: 42, fov: 38, lookY: 0.3, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), ground = K.mesh(new THREE.PlaneGeometry(900, 900), sea ? new THREE.MeshPhysicalMaterial({ color: 0x2f7b98, roughness: 0.25, clearcoat: 0.8 }) : K.matt(0x7fa765, { roughness: 1 }), false); ground.rotation.x = -Math.PI / 2; ground.position.y = 0.02; ground.receiveShadow = true; c.add(ground);
      const line = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false }), ax = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false }), flat = (w, dd, x, z, m, y = 0.035) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, dd).rotateX(-Math.PI / 2), m); q.position.set(x, y, z); c.add(q); return q; };
      for (let i = Math.ceil((mx - 60 / k) / step); i * step <= mx + 60 / k; i++) flat(i ? 0.05 : 0.14, 120, at(i * step, 0).x, 0, i ? line : ax); for (let j = Math.ceil((my - 60 / k) / step); j * step <= my + 60 / k; j++) flat(120, j ? 0.05 : 0.14, 0, at(0, j * step).z, j ? line : ax, 0.036);
      // the origin: a lighthouse on its rock
      if (sea || /lighthouse|harbour|port\b/.test(words)) { const lh = O.build({ parts: [{ s: 'ball', d: [2.4, 0.9, 2], at: [0, 0.05, 0], m: 'stone', c: '#6d6a64' }, ...[0, 1, 2, 3, 4].map((i) => ({ s: 'cyl', r: 0.52 - i * 0.06, r2: 0.46 - i * 0.06, h: 0.55, at: [0, 0.68 + i * 0.55, 0], m: 'gloss', c: i % 2 ? '#f4f1ea' : '#c8322c' })), { s: 'cyl', r: 0.42, h: 0.07, at: [0, 3.2, 0], m: 'iron' }, { s: 'cyl', r: 0.2, h: 0.42, at: [0, 3.44, 0], m: 'brass', c: '#ffe08a' }, { s: 'cone', r: 0.32, h: 0.3, at: [0, 3.8, 0], m: 'gloss', c: '#c8322c' }] }); lh.position.set(O0.x, 0, O0.z); c.add(lh); }
      // where it set off: a buoy; its wake, dotted, as far as it has come; the line from the origin to it
      const by = O.build({ parts: [{ s: 'cone', r: 0.34, h: 0.8, at: [0, 0.5, 0], m: 'gloss', c: '#e0a02c' }, { s: 'cyl', r: 0.42, h: 0.2, at: [0, 0.1, 0], m: 'gloss', c: '#e0a02c' }, { s: 'ball', d: [0.2, 0.2, 0.2], at: [0, 1.0, 0], m: 'iron' }] }); by.position.set(a0.x, 0, a0.z); c.add(by);
      const e = at(X, Y), dots = Array.from({ length: 34 }, (_, i) => { const u = i / 33, q = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16).rotateX(-Math.PI / 2), ax); { const w0 = way(u); q.position.set(w0.x, 0.05, w0.z); } void e; q.userData.u = u; c.add(q); return q; }), ray = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95, depthWrite: false })); c.add(ray);
      const f = sea ? (() => { const b = riverBoat(THREE, {}), g = new THREE.Group(); g.add(b.o || b); g.scale.setScalar(0.52); return g; })() : figureOf(c, O, is === 'particle' ? 'ball' : is, { scale: 2.4 }).o, g = new THREE.Group(); g.add(f); g.rotation.y = Math.atan2(V, U); c.add(g);
      c.live((t, done, now) => { const p = pos(t); g.position.set(p.x, fly + (sea ? 0.03 * Math.sin((now || 0) / 500) : 0), p.z); const u = clamp(t / tMax, 0, 1); for (const q of dots) q.visible = q.userData.u <= u; const dx = p.x - O0.x, dz = p.z - O0.z, l = Math.hypot(dx, dz); ray.position.set(O0.x + dx / 2, 0.06, O0.z + dz / 2); ray.scale.x = Math.max(l, 1e-3); ray.rotation.y = Math.atan2(-dz, dx); });
    },
    forces: (t) => { const p = pos(t), s0 = (clamp(t, 0, tMax) / tMax) * tt, U1 = U + (bend ? bend[0] * s0 : 0), V1 = V + (bend ? bend[1] * s0 : 0), big = Math.max(Math.abs(U), Math.abs(V), ...(bend ? [Math.abs(U + bend[0] * tt), Math.abs(V + bend[1] * tt)] : [])), l = (q) => (bend ? 0.3 : 1.4) + ((bend ? 4 : 3) * Math.abs(q)) / big, un = unitFor('U') || unitFor('U1') || 'm s^-1', of = (q) => quantityText('', Math.abs(bend ? Number(q.toFixed(1)) : q), un).replace(/^[^\d]*/, '');
      return [...(Math.abs(U1) > 1e-6 ? [arrowAt(p.x + Math.sign(U1) * 1.2, fly + 1.2, Math.sign(U1), 0, l(U1), of(U1), { z: p.z, hue: 'vel' })] : []), ...(Math.abs(V1) > 1e-6 ? [{ ...arrowAt(p.x, fly + 1.2, 0, 0, l(V1), of(V1), { z: p.z - Math.sign(V1) * 1.2, dz: -Math.sign(V1), hue: 'vel' }), solid: true }] : [])]; },
    marks: (t) => [{ x: O0.x + 0.9, y: 0.4, z: O0.z + 1.3, label: 'O', small: true }, { x: a0.x, y: 0.2, z: a0.z + 1.6, label: `(${n3(x0)}, ${n3(y0)})`.replace(/-/g, '−'), small: true }, ...(t >= tMax - 1e-6 ? [{ x: (O0.x + e0(at(X, Y)).x) / 2, y: 0.3, z: (O0.z + at(X, Y).z) / 2 + 0.9, label: fin(end) ? T`${'speed'} ${n3(end)} [m s^-1]` : quantityText('', d, unit).replace(/^[^\d]*/, '') }] : [])],
  });
}
const e0 = (q) => q;

/* ── under an open parachute, coming down at a steady speed: what the air pushes up is what it weighs ── */
export function steadyFall({ words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const shut = /unopened|before .{0,30}(?:opens|opening|opened)|free ?fall/.test(words), bare = /sky[- ]?diver|parachutist/.test(words) && (shut || /sky[- ]?diver/.test(words) && !/parachut|canopy/.test(words)); if (!(bare || /parachut/.test(words)) || (shut && !bare)) return null; const W = v('W') || 0, D = v('D') || 0; if (!(W > 0 && D > 0) && !(v('v') > 0)) return null; const big = Math.max(W, D), a = v('a') || 0;
  const y0 = 30, rate = 0.55, tMax = 6, y = (t) => y0 - rate * (a > 1e-9 ? clamp(t, 0, tMax) ** 2 / tMax : clamp(t, 0, tMax)), sway = (t) => 0.05 * Math.sin(t * 1.1);
  return like('steady_fall', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), () => ({ x: 0, y: -1 }), { size: { lift: 0.9, r: 1, top: 8.6 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: bare ? { xLo: -2.4, xHi: 2.6, yLo: y0 - rate * tMax - 2.2, yHi: y0 + 2.3 } : { xLo: -4.6, xHi: 4.6, yLo: y0 - rate * tMax - 2.6, yHi: y0 + 11.4 }, cam: { fit: true, frame: 1.04, yaw: 24, pitch: 5, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), g = new THREE.Group(), f = figureOf(c, O, 'person', { scale: 1 }), ch = parachute(THREE); ch.o.position.y = 1.42; g.add(f.o); if (!bare) g.add(ch.o); c.add(g);
      const pack = K.rounded(0.2, 0.46, 0.34, 0.05, K.matt(0x2b3037)); pack.position.set(bare ? 0.03 : -0.17, bare ? 1.12 : 1.2, 0); (bare ? new THREE.Group() : g).add(pack);
      c.live((t, done, now) => { g.position.set(0, y(t), 0); g.rotation.z = sway(t); if (bare) { g.rotation.z = -1.3 + sway(t); g.position.set(-0.95, y(t) - 0.25, 0); f.live?.({ act: 'stand', now, pose: { lean: -0.08, head: 0.6, sN: 2.1, sF: 2.45, eN: 0.7, eF: 0.7, aN: 0.5, aF: 0.5, hN: -0.3, hF: -0.15, kN: 0.75, kF: 0.75 } }); return; } f.live?.({ act: 'stand', now, pose: { lean: 0.02, sN: 2.75, sF: 2.75, eN: 0.35, eF: 0.35, aN: 0.12, aF: 0.12, hN: 0.18, hF: -0.05, kN: 0.35, kF: 0.25, fN: 0.4, fF: 0.4, head: 0 } }); });
    },
    forces: (t) => bare ? [arrowAt(0, y(t) + 0.35, 0, 1, (1.5 * D) / big, quantityText('D', D, 'N'), { z: 0 }), arrowAt(0, y(t) - 0.35, 0, -1, (1.5 * W) / big, quantityText('W', W, 'N'), { z: 0 }), ...(v('v') > 0 ? [arrowAt(1.35, y(t), 0, -1, 1.1, quantityText('v', v('v'), 'm s^-1'), { z: 0, hue: 'vel' })] : []), ...(Math.abs(a) > 1e-9 ? [arrowAt(-1.55, y(t) + 0.5, 0, -Math.sign(a), 0.95, quantityText('a', Math.abs(a), 'm s^-2'), { z: 0, hue: 'acc' })] : [])] : [...(D > 0 ? [arrowAt(0, y(t) + 8.5, 0, 1, (1.5 * D) / big, quantityText('D', D, 'N'), { z: 0 })] : []), ...(W > 0 ? [arrowAt(0, y(t) - 0.1, 0, -1, (1.5 * W) / big, quantityText('W', W, 'N'), { z: 0 })] : [arrowAt(0.9, y(t) + 0.9, 0, -1, 1.7, quantityText('v', v('v'), 'm s^-1'), { z: 0, hue: 'vel' })]), ...(Math.abs(a) > 1e-9 ? [arrowAt(1.6, y(t) + 0.7, 0, -Math.sign(a), 1.1, quantityText('a', Math.abs(a), 'm s^-2'), { z: 0, hue: 'acc' })] : [])],
    marks: (t) => [...(v('m') > 0 ? [{ x: 0.7, y: y(t) + 0.9, z: 0, label: T`${n3(v('m'))} [kg]`, small: true }] : []), ...(v('P') > 0 ? [{ x: 1.1, y: y(t) - 0.6, z: 0, label: quantityText('P', v('P'), 'W'), small: true }] : [])],
  });
}

/* ── one way and then at right angles to it, over a field seen from above: the way it went, and the straight line back ── */
export function cornerWalk({ words, things, v, like, mover, figureOf, makeObjects }) {
  const [a, b, D, d] = ['a', 'b', 'D', 'd'].map((q) => v(q)), w = [...words.matchAll(/\b(north|south|east|west)\b/g)].map((m) => m[1]); if (![a, b, D, d].every((x) => x > 0) || w.length < 2) return null;
  const to = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }, [p, q] = [to[w[0]], to[w[1]]], ex = p[0] * a + q[0] * b, ez = p[1] * a + q[1] * b, k = Math.min(17 / Math.max(Math.abs(ex), 1e-9), 10.5 / Math.max(Math.abs(ez), 1e-9)), ox = (-ex * k) / 2, oz = (-ez * k) / 2;
  const C = [ox + p[0] * a * k, oz + p[1] * a * k], Z = [ox + ex * k, oz + ez * k], tMax = 7, tc = (tMax * a) / D, at = (t) => { const s = clamp(t, 0, tMax); return s < tc ? [ox + (C[0] - ox) * (s / tc), oz + (C[1] - oz) * (s / tc)] : [C[0] + (Z[0] - C[0]) * ((s - tc) / (tMax - tc)), C[1] + (Z[1] - C[1]) * ((s - tc) / (tMax - tc))]; }, is = things[0]?.is || 'person', hx = Math.abs(ex * k) / 2 + 3, hz = Math.abs(ez * k) / 2 + 2;
  return like('corner', tMax, [mover('A', '', tMax, (t) => ({ x: at(t)[0], y: 0.05 }), () => ({ x: 0, y: 0 }), { zAt: (t) => at(t)[1], size: { lift: 0.9, r: 1, top: 2 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -hx, xHi: hx, yLo: 0, yHi: hz * 2 }, cam: { fit: true, frame: 1.12, yaw: 0, pitch: 52, fov: 38, lookY: 0.02, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(17), R = (x, y) => x + rnd() * (y - x), flat = (g, m, x, y, z, r = 0) => { const o = new THREE.Mesh(g.rotateX(-Math.PI / 2), m); o.position.set(x, y, z); o.rotation.y = r; o.receiveShadow = true; c.add(o); return o; };
      const path = K.matt(0xd9c79c, { roughness: 1 }), seg = (A, B) => { const dx = B[0] - A[0], dz = B[1] - A[1]; flat(new THREE.PlaneGeometry(Math.hypot(dx, dz) + 1.1, 1.1), path, (A[0] + B[0]) / 2, 0.02, (A[1] + B[1]) / 2, Math.atan2(-dz, dx)); }; seg([ox, oz], C); seg(C, Z);
      // the straight line from the start, drawn as it goes; a flag where it set off and one where it ends
      const tape = flat(new THREE.PlaneGeometry(1, 0.16), new THREE.MeshBasicMaterial({ color: 0x2f8f9d, transparent: true, opacity: 0.95 }), ox, 0.05, oz); for (const [X, z, h] of [[ox, oz, 0x3a7d44], [Z[0], Z[1], 0xc8322c]]) { c.add(stick(c, [X, 0, z - 0.75], [X, 2.1, z - 0.75], 0.05, K.paint(0xf4f1ea))); const f = K.rounded(0.9, 0.5, 0.03, 0.01, K.matt(h)); f.position.set(X + 0.48, 1.82, z - 0.75); c.add(f); }
      // trees and a compass's arm to the north
      const leaf = [0x4d8a3c, 0x5f9a45, 0x3f7a3a].map((h) => K.matt(h, { roughness: 0.95, flatShading: true })); for (let i = 0; i < 26; i++) { const X = R(-hx * 1.7, hx * 1.7), z = R(-hz * 1.9, hz * 0.9), near = [[ox, oz], C, Z].some((_, j, L) => j < 2 && (() => { const A = L[j], B = L[j + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = clamp(((X - A[0]) * (B[0] - A[0]) + (z - A[1]) * (B[1] - A[1])) / (l * l), 0, 1); return Math.hypot(X - A[0] - u * (B[0] - A[0]), z - A[1] - u * (B[1] - A[1])) < 2.4; })()); if (near) continue; const l2 = Math.hypot(Z[0] - ox, Z[1] - oz), u = clamp(((X - ox) * (Z[0] - ox) + (z - oz) * (Z[1] - oz)) / (l2 * l2), 0, 1); if (Math.hypot(X - ox - u * (Z[0] - ox), z - oz - u * (Z[1] - oz)) < 1.6) continue; const h = R(1.4, 2.4), t = new THREE.Group(); t.add(stick(c, [0, 0, 0], [0, h * 0.5, 0], 0.09, K.M.darkWood)); for (let j = 0; j < 4; j++) { const s = K.mesh(new THREE.IcosahedronGeometry(h * R(0.24, 0.34), 1), leaf[(i + j) % 3]); s.position.set(R(-0.35, 0.35), h * R(0.55, 0.85), R(-0.35, 0.35)); t.add(s); } t.position.set(X, 0, z); c.add(t); }
      const f = figureOf(c, O, is === 'particle' ? 'person' : is, { scale: 1.15 }), g = new THREE.Group(), fly = /drone|bee|bird|pigeon|gull|helicopter|butterfly|dragon|kite/.test(is); if (f.L < 1.3 && !f.person) f.o.scale.multiplyScalar(1.6 / Math.max(f.L, f.h)); if (fly) f.o.position.y = 1.3; g.add(f.o); c.add(g);
      c.live((t, done, now) => { const [X, z] = at(t), l = t < tc ? p : q, dx = X - ox, dz = z - oz, L = Math.hypot(dx, dz); g.position.set(X, 0.03, z); g.rotation.y = Math.atan2(-l[1], l[0]); tape.position.set(ox + dx / 2, 0.05, oz + dz / 2); tape.scale.x = Math.max(L, 1e-3); tape.rotation.y = Math.atan2(-dz, dx); f.step?.(t < 0 || t >= tMax ? 0 : t * 5); if (f.live) f.live({ act: t > 0 && t < tMax ? 'run' : 'stand', t, now, phase: t * 9 }); });
    },
    forces: () => [],
    marks: (t) => [{ x: (ox + C[0]) / 2 + (p[0] ? 0 : -0.5), y: 0.2, z: (oz + C[1]) / 2 + (p[0] ? 1.2 : 0), label: `${T`${n3(a)} [m]`} ${w[0]}`, small: true }, { x: (C[0] + Z[0]) / 2 + (q[0] ? 0 : 0.5), y: 0.2, z: (C[1] + Z[1]) / 2 + (q[0] ? (p[1] < 0 ? -1.2 : 1.2) : 0), label: `${T`${n3(b)} [m]`} ${w[1]}`, small: true }, ...(t >= tMax - 1e-6 ? [{ x: (ox + Z[0]) / 2, y: 0.3, z: (oz + Z[1]) / 2, label: `${T`d = ${n3(d)} [m]`}` }] : [])],
  });
}

/* ── to and fro: a bead on a rail, fastest in the middle, its acceleration always back to the middle ── */
export function toAndFro({ v, like, mover, arrowAt }) {
  const [A, Tp, w, vm, am] = ['A', 'T', 'omega', 'v', 'a'].map((q) => v(q)); if (![A, Tp, w].every((q) => q > 0)) return null;
  const k = 0.62 / A, P = clamp(Tp, 1.2, 5), tMax = 2 * P, ph = (t) => (TAU * clamp(t, 0, tMax)) / P, x = (t) => 0.62 * Math.cos(ph(t)), top = 0.92, y = top + 0.17;
  return like('to_and_fro', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y }), (t) => ({ x: -A * w * Math.sin(ph(t)), y: 0 }), { size: { lift: 0, r: 0.08, top: 0.1 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, room: { x0: -2.6, x1: 2.6 }, box: { xLo: -0.98, xHi: 0.98, yLo: 0.82, yHi: 1.5 }, cam: { fit: true, frame: 1.06, yaw: 14, pitch: 13, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, iron = K.paint(0x2c3a36); c.add(K.bench(-2, 2, top, 0.8)); const base = K.rounded(1.86, 0.035, 0.2, 0.01, K.M.oak); base.position.set(0, top + 0.017, 0); c.add(base, stick(c, [-0.88, y, 0], [0.88, y, 0], 0.011, K.M.steel)); for (const s of [-0.88, 0.88]) { const q = K.rounded(0.045, 0.2, 0.09, 0.01, iron); q.position.set(s, top + 0.12, 0); c.add(q); }
      const sc = K.rounded(1.5, 0.012, 0.05, 0.003, K.matt(0xf6f1e2)); sc.position.set(0, top + 0.04, 0.07); c.add(sc); for (let i = -20; i <= 20; i++) { const q = K.mesh(new THREE.BoxGeometry(0.0025, 0.002, i % 10 ? (i % 5 ? 0.014 : 0.022) : 0.036), K.M.black, false); q.position.set((i / 20) * 0.62, top + 0.047, 0.07); c.add(q); }
      const b = new THREE.Group(), ball = K.mesh(new THREE.SphereGeometry(0.062, 40, 28), K.paint(0xc8322c)), hub = stick(c, [-0.068, 0, 0], [0.068, 0, 0], 0.024, K.M.brass || K.M.steel); b.add(ball, hub); c.add(b); c.live((t) => { b.position.set(x(t), y, 0); b.rotation.x = 0; });
    },
    forces: (t) => { const s = -Math.sin(ph(t)), q = -Math.cos(ph(t)), out = []; if (Math.abs(s) > 0.06) out.push(arrowAt(x(t) + Math.sign(s) * 0.08, y, Math.sign(s), 0, 0.42 * Math.abs(s), quantityText('v', Math.abs(s) * (vm ?? A * w), 'm s^-1'), { z: 0.05, hue: 'vel' })); if (Math.abs(q) > 0.06) out.push(arrowAt(x(t), y + 0.13, Math.sign(q), 0, 0.42 * Math.abs(q), quantityText('a', Math.abs(q) * (am ?? A * w * w), 'm s^-2'), { z: 0.05, hue: 'acc' })); return out; },
    marks: () => [{ x: -0.62, y: top + 0.03, z: 0.16, label: T`${-n3(A)} [m]`, small: true }, { x: 0, y: top + 0.03, z: 0.16, label: 'middle', small: true }, { x: 0.62, y: top + 0.03, z: 0.16, label: T`${n3(A)} [m]`, small: true }],
  });
}

/* ── along a straight line with an acceleration that changes: a puck on an air track, its scale under it ── */
export function alongLine({ v, like, mover, arrowAt }) {
  const [A, B, C, u, tt] = ['A', 'B', 'C', 'u', 't'].map((s) => v(s)); if (![A, B, C, u, tt].every(fin) || !(tt > 0)) return null;
  const S = (t) => u * t + (A * t * t) / 2 + (B * t ** 3) / 6 + (C * t ** 4) / 12, V = (t) => u + A * t + (B * t * t) / 2 + (C * t ** 3) / 3, G = (t) => A + B * t + C * t * t, tMax = clamp(tt, 2.5, 8), p = tt / tMax, N = 200, q = Array.from({ length: N + 1 }, (_, i) => S((tt * i) / N)), lo = Math.min(0, ...q), hi = Math.max(0, ...q); if (!(hi - lo > 1e-6)) return null;
  const W = 2.6, k = W / (hi - lo), at = (s) => (s - lo) * k - W / 2, r = (t) => clamp(t, 0, tMax) * p, top = 0.92, y = top + 0.13, vs = q.map((_, i) => Math.abs(V((tt * i) / N))), as = q.map((_, i) => Math.abs(G((tt * i) / N))), vb = Math.max(...vs, 1e-9), ab = Math.max(...as, 1e-9);
  const span = hi - lo, step = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((s) => span / s <= 7) || span / 5;
  return like('along_line', tMax, [mover('A', '', tMax, (t) => ({ x: at(S(r(t))), y }), (t) => ({ x: V(r(t)), y: 0 }), { size: { lift: 0, r: 0.1, top: 0.1 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, room: { x0: -3.4, x1: 3.4 }, box: { xLo: -W / 2 - 0.35, xHi: W / 2 + 0.75, yLo: 0.72, yHi: 1.62 }, cam: { fit: true, frame: 1.04, yaw: 13, pitch: 13, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, L = W + 0.7, alu = K.M.satin || K.M.steel; c.add(K.bench(-L / 2 - 0.4, L / 2 + 0.6, top, 0.8));
      const tr = bar(c, [[-0.075, 0], [0.075, 0], [0, 0.09]], L, alu); tr.rotation.y = Math.PI / 2; tr.position.set(0, top + 0.02, 0); c.add(tr);
      for (const s of [-1, 1]) { const f = K.rounded(0.05, 0.13, 0.2, 0.01, K.paint(0x2c3a36)); f.position.set((s * L) / 2, top + 0.065, 0); c.add(f); }
      const sc = K.rounded(L, 0.01, 0.07, 0.003, K.matt(0xf6f1e2)); sc.position.set(0, top + 0.006, 0.16); c.add(sc); for (let i = Math.ceil((lo - 0.3 / k) / (step / 5)); (i * step) / 5 <= hi + 0.3 / k; i++) { const m = K.mesh(new THREE.BoxGeometry(0.003, 0.002, i % 5 ? 0.02 : 0.045), K.M.black, false); m.position.set(at((i * step) / 5), top + 0.012, 0.15); c.add(m); }
      const g = new THREE.Group(), saddle = bar(c, [[-0.1, -0.08], [-0.085, -0.08], [0, 0.0], [0.085, -0.08], [0.1, -0.08], [0.012, 0.03], [-0.012, 0.03]], 0.2, K.paint(0xc8322c)); saddle.rotation.y = Math.PI / 2; const flag = K.rounded(0.07, 0.06, 0.006, 0.002, K.paint(0xf0b42a)); flag.position.set(0, 0.06, 0); g.add(saddle, flag); c.add(g); c.live((t) => g.position.set(at(S(r(t))), y, 0));
    },
    forces: (t) => { const x = at(S(r(t))), a = V(r(t)), b = G(r(t)), out = []; if (Math.abs(a) > 0.02 * vb) out.push(arrowAt(x + Math.sign(a) * 0.12, y, Math.sign(a), 0, 0.12 + (0.46 * Math.abs(a)) / vb, quantityText('v', Math.abs(a), 'm s^-1'), { z: 0.1, hue: 'vel' })); if (Math.abs(b) > 0.02 * ab) out.push(arrowAt(x, y + 0.2, Math.sign(b), 0, 0.12 + (0.46 * Math.abs(b)) / ab, quantityText('a', Math.abs(b), 'm s^-2'), { z: 0.05, hue: 'acc' })); return out; },
    marks: () => { const out = []; for (let i = Math.ceil(lo / step - 1e-9); i * step <= hi + 1e-9; i++) out.push({ x: at(i * step), y: top + 0.012, z: 0.2, label: i ? n3(i * step).toString().replace('-', '−') : 'O', small: true }); return out; },
  });
}

/* ── forces given in i and j: a puck on an air table ruled in squares, seen from above, going off the way they add up to ── */
/** forces with letters in them, "(pi − j)": each with the values the sketch found put in; the resultant is not one of them */
function lettered(words, res, v) {
  const say = Object.fromEntries((res.values || []).filter((q) => q.sym === 'p' || q.sym === 'q').map((q) => [q.say || q.sym, q.value])), n = (s) => { const y = String(s || '').replace(/\s+/g, '').replace('−', '-'); return y === '' || y === '+' ? 1 : y === '-' ? -1 : +y; };
  const all = [...words.matchAll(/\(\s*([-+−]?\s*\d*\.?\d*)\s*([a-hk-z])?\s*i\s*([-+−])\s*(\d*\.?\d*)\s*([a-hk-z])?\s*j\s*\)/g)].map((m) => ({ x: n(m[1]) * (m[2] ? say[m[2]] ?? v('p') : 1), y: (m[3] === '+' ? 1 : -1) * n(m[4]) * (m[5] ? say[m[5]] ?? v('q') : 1), known: !m[2] && !m[5] })), R = all.findIndex((q) => q.known && Math.abs(q.x - v('X')) < 1e-9 && Math.abs(q.y - v('Y')) < 1e-9); return Math.hypot(v('X'), v('Y')) > 1e-9 && R >= 0 ? all.filter((_, i) => i !== R) : all;
}
export function onAirTable({ res, words, v: v0, like, mover, arrowAt }) {
  if (res?.setup === 'two_forces') { const w = v0, f = (n) => (['F1', 'F2', 'phi', 'R'].every((s) => fin(w(s))) ? ({ X1: w('F1'), Y1: 0, X2: w('F2') * Math.cos(w('phi') * RAD), Y2: w('F2') * Math.sin(w('phi') * RAD), X: w('F1') + w('F2') * Math.cos(w('phi') * RAD), Y: w('F2') * Math.sin(w('phi') * RAD), R: w('R') })[n] : undefined); v0 = (s) => f(s) ?? w(s); }
  const plain = res?.setup === 'two_forces', far = res?.setup === 'compass_three' || plain, one = res?.setup === 'ij_from_rest', three = res?.setup === 'vector_three' || far, list = one ? [{ x: v0('X'), y: v0('Y') }] : far ? [1, 2, 3, 4].map((i) => ({ x: v0(`X${i}`) || 0, y: v0(`Y${i}`) || 0 })) : three ? [1, 2, 3].map((i) => ({ x: v0(`X${i}`), y: v0(`Y${i}`) })) : res?.setup === 'vector_letters' ? lettered(words, res, v0) : null, v = list ? (s) => ({ X1: 0, Y1: 0, X2: 0, Y2: 0, X: v0('X'), Y: v0('Y'), R: Math.max(Math.hypot(v0('X'), v0('Y')), 1e-6) })[s] : v0;
  const [x1, y1, x2, y2, X, Y, R] = ['X1', 'Y1', 'X2', 'Y2', 'X', 'Y', 'R'].map((s) => v(s)); if (![x1, y1, x2, y2, X, Y, R].every(fin) || !(R > 0)) return null;
  const top = 0.9, W = 1.7, D = 1.3, tMax = 4, s = (t) => 0.42 * (clamp(t, 0, tMax) / tMax) ** 2, ox = (-X / R) * 0.2, oy = (-Y / R) * 0.2, px = (t) => ox + (s(t) * X) / R, pz = (t) => -(oy + (s(t) * Y) / R), big = Math.max(R, Math.hypot(x1, y1), Math.hypot(x2, y2), ...(list || []).map((q) => Math.hypot(q.x, q.y))), y = top + 0.05;
  const arrow = (t, a, b, label) => { const f = Math.hypot(a, b); return f > 1e-9 ? { ...arrowAt(px(t) + (a / f) * 0.075, y, a / f, 0, (0.52 * f) / big, label, { z: pz(t) - (b / f) * 0.075, dz: -b / f }) } : null; }, vec = (a, b) => (far ? T`${n3(Math.hypot(a, b))} [N]` : `(${n3(a)}, ${n3(b)}) N`.replace(/-/g, '−'));
  return like('air_table', tMax, [mover('A', '', tMax, (t) => ({ x: px(t), y }), (t) => ({ x: X, y: 0 }), { zAt: pz, size: { lift: 0, r: 0.07, top: 0.05 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, room: { x0: -2.6, x1: 2.6 }, box: { xLo: -W / 2 - 0.05, xHi: W / 2 + 0.05, yLo: 0.2, yHi: 1.6 }, cam: { fit: true, frame: 1.22, yaw: 0, pitch: 50, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, bed = K.rounded(W, 0.05, D, 0.01, K.matt(0xf4f2ea, { roughness: 0.4 })); bed.position.set(0, top - 0.025, 0); c.add(bed); const rail = K.paint(0x2f5f86); for (const q of [-1, 1]) { const a = K.rounded(W + 0.12, 0.1, 0.06, 0.015, rail), b = K.rounded(0.06, 0.1, D + 0.12, 0.015, rail); a.position.set(0, top - 0.01, q * (D / 2 + 0.03)); b.position.set(q * (W / 2 + 0.03), top - 0.01, 0); c.add(a, b); for (const z of [-1, 1]) { const l = K.rounded(0.07, top - 0.05, 0.07, 0.01, rail); l.position.set((q * W) / 2, (top - 0.05) / 2, (z * D) / 2); c.add(l); } }
      const ln = new THREE.MeshBasicMaterial({ color: 0x9fb4c4 }), ax = new THREE.MeshBasicMaterial({ color: 0x4b6274 }), flat = (w, d, x, z, m, h = 0.001) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); o.position.set(x, top + h, z); c.add(o); }; for (let i = -8; i <= 8; i++) flat(0.004, D, i * 0.1, 0, ln, 0.005); for (let i = -6; i <= 6; i++) flat(W, 0.004, 0, i * 0.1, ln, 0.005); flat(0.009, D, ox, -oy * 0, ax, 0.007); flat(W, 0.009, 0, -oy, ax, 0.007);
      const g = new THREE.Group(), base = K.mesh(new THREE.CylinderGeometry(0.066, 0.07, 0.03, 48), K.paint(0xc8322c)), cap = K.mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.028, 36), K.M.brass || K.M.steel); base.position.y = 0.018; cap.position.y = 0.046; g.add(base, cap); c.add(g); c.live((t) => g.position.set(px(t), top + 0.002, pz(t)));
    },
    forces: (t) => list ? [...list.map((q) => arrow(t, q.x, q.y, vec(q.x, q.y))), R > 1e-5 && !one ? arrow(t, X, Y, far || (three && fin(v0('a'))) ? quantityText('R', R, 'N') : `R (${n3(X)}, ${n3(Y)}) N`.replace(/-/g, '−')) : null].filter(Boolean) : [arrow(t, x1, y1, vec(x1, y1)), arrow(t, x2, y2, vec(x2, y2)), arrow(t, X, Y, quantityText('R', R, 'N'))].filter(Boolean),
    marks: (t) => plain ? [{ x: px(t) + 0.17 * Math.cos((v0('phi') * RAD) / 2), y: top + 0.03, z: pz(t) - 0.17 * Math.sin((v0('phi') * RAD) / 2), label: `${n3(v0('phi'))}°`, small: true, bare: true }] : [{ x: W / 2 - 0.08, y: top + 0.01, z: -oy + 0.07, label: far ? 'E' : 'i', small: true }, { x: ox + 0.07, y: top + 0.01, z: -D / 2 + 0.08, label: far ? 'N' : 'j', small: true }],
  });
}

/* ── a lift: its car on a cable in a glazed shaft on the face of a building, someone or something standing in it ── */
export function liftShaft({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects, sizeOf }) {
  const a = v('a'), T = v('T'), stood = res.setup === 'lift_stood', man = res.setup === 'lift_man' || stood, m = v('m'), g = v('g') || 9.8, R = man ? v('R') : null; if (![a, m].every(fin) || (!stood && !fin(T)) || (!man && !/\belevators?\b|\b(?:an?|the|in|its|this|passenger|goods|service|empty) lift\b|\blift (?:is|cable|shaft|car|cage|of|moves|starts|accelerates|which|that|and|has|goes|rises|descends|ascends)\b/.test(words))) return null;
  const down = a < 0 ? !/upward|\bup\b|ascend|rising/.test(words) : /down|descend/.test(words), sg = down ? -1 : 1, slow = sg * a < 0, tMax = 4, go = 5.5, u = (t) => { const q = clamp(t, 0, tMax) / tMax; return a === 0 ? q : slow ? 1 - (1 - q) ** 2 : q * q; }, y0 = down ? go + 0.6 : 0.6, y = (t) => y0 + sg * go * u(t), who0 = man ? things[1]?.is || 'person' : 'person', [Lw, hw] = sizeOf(who0, m), W = clamp(Lw * 1.15, 2.3, 9), D = clamp(Lw * 0.62, 2.1, 5), H = clamp(hw * 1.16, 2.45, 7), top = go + H + 2.95;
  const hang = stood && Lw < 1.2 && /\bhangs?\b|hanging|spring balance|newton-?meter/.test(words), who = man ? things[1]?.is || 'person' : (words.match(/\b(man|woman|person|boy|girl|passenger|student)\b/) || [])[0], rel = Math.max(T || 0, m * g, 1), len = (f) => 0.55 + (1.15 * Math.abs(f)) / rel, N = (s, f) => quantityText(s, f, 'N'), k2 = man ? Math.max(R, m * g) : 1;
  return like('lift', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), () => ({ x: 0, y: sg }), { size: { lift: 1.2, r: 1.2, top: 2.5 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -W / 2 - 2.95, xHi: W / 2 + 2.95, yLo: 0, yHi: top + 0.5 }, cam: { fit: true, frame: 1.04, yaw: 20, pitch: 5, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), steel = K.M.steel, dark = K.paint(0x2c3036), glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe3ec, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false }), box = (w, h, d, x, yy, z, mt, r = 0.02, to = c) => { const q = K.rounded(w, h, d, r, mt); q.position.set(x, yy, z); to.add(q); return q; };
      // the building behind: brick bands, a row of windows and a landing with its doors at every floor
      const wall = K.matt(0xb9836a, { roughness: 0.95 }), stone = K.matt(0xe7dfd0, { roughness: 0.9 }), win = K.paint(0x32475a), zb = -D / 2 - 0.35; box(26, top + 2.2, 0.5, 0, (top + 2.2) / 2, zb - 0.25, wall, 0.01);
      for (let f = 0; f * 3 < top + 1; f++) { const yy = f * 3 + 0.6; box(26, 0.22, 0.62, 0, yy - 0.11, zb - 0.24, stone, 0.01); for (let i = -4; i <= 4; i++) if (Math.abs(i) > 0) { const x = i * 2.6 + Math.sign(i) * 0.5; box(1.5, 1.6, 0.08, x, yy + 1.5, zb + 0.01, stone, 0.01); box(1.32, 1.42, 0.08, x, yy + 1.5, zb + 0.03, win, 0.01); box(0.05, 1.42, 0.09, x, yy + 1.5, zb + 0.045, stone, 0.005); } for (const s of [-1, 1]) box(0.52, 2.1, 0.06, s * 0.27, yy + 1.05, zb + 0.03, steel, 0.01); box(W, 0.14, 0.34, 0, yy - 0.07, zb + 0.17, stone, 0.01); }
      for (const x of [-1, 1]) for (const z of [-1, 1]) box(0.12, top, 0.12, (x * (W + 0.22)) / 2, top / 2, (z * (D + 0.2)) / 2, dark); for (let f = 0; f * 3 < top; f++) for (const z of [-1, 1]) box(W + 0.3, 0.1, 0.1, 0, f * 3 + 0.5, (z * (D + 0.2)) / 2, dark); for (const x of [-1, 1]) { const p = K.mesh(new THREE.PlaneGeometry(D, top), glass, false); p.rotation.y = Math.PI / 2; p.position.set((x * (W + 0.2)) / 2, top / 2, 0); c.add(p); }
      box(W + 0.5, 0.5, D + 0.5, 0, top + 0.1, 0, dark, 0.04); const wh = stick(c, [0, top - 0.42, -0.09], [0, top - 0.42, 0.09], 0.3, steel); c.add(wh); box(9, 0.1, 6, 0, 0.05, 1.4, stone, 0.02); c.add(K.country(0, 34, { back: 16, trees: 30, seed: 23 }));
      const car = new THREE.Group(); c.add(car); box(W, 0.12, D, 0, -0.06, 0, dark, 0.02, car); box(W, 0.1, D, 0, H, 0, steel, 0.02, car); box(W, H, 0.05, 0, H / 2, -D / 2 + 0.03, K.paint(0xc9ced3), 0.01, car); for (const x of [-1, 1]) for (const z of [-1, 1]) box(0.07, H, 0.07, (x * W) / 2 - x * 0.035, H / 2, (z * D) / 2 - z * 0.035, steel, 0.01, car); box(W - 0.2, 0.05, 0.05, 0, 0.95, -D / 2 + 0.12, steel, 0.01, car); box(0.9, 0.03, 0.6, 0, H - 0.07, 0, new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff1d0, emissiveIntensity: 0.7 }), 0.01, car);
      const f = who || man ? figureOf(c, O, who, { kg: m }) : figureOf(c, O, 'crate', { kg: m }); f.o.position.set(man && Lw < 1.2 ? -0.35 : 0, hang ? 0.85 : 0, 0.1); car.add(f.o); if (hang) { const q = K.mesh(new THREE.CylinderGeometry(0.012, 0.012, H - 0.95 - hw, 8), K.M.cord), b = K.rounded(0.14, 0.36, 0.07, 0.015, K.paint(0xf0b42a)); q.position.set(-0.35, (0.85 + hw + H) / 2, 0.1); b.position.set(-0.35, H - 0.45, 0.1); car.add(q, b); } const cable = K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 12), steel); c.add(cable);
      c.live((t, done, now) => { const q = y(t); car.position.y = q; cable.position.set(0, (q + H + top) / 2, 0); cable.scale.y = Math.max(0.05, top - q - H); f.live?.({ act: 'stand', now }); });
    },
    forces: (t) => { const q = y(t), z = D / 2 + 0.05, W0 = man && !stood ? (v('M') + m) * g : m * g, out = [...(stood ? [] : [arrowAt(0, q + H + 0.05, 0, 1, len(T), N('T', T), { z: 0.1 })]), arrowAt(W / 2 + 0.55, q + 1.3, 0, -1, len(W0), N('', W0).replace(/^[^\d]*/, 'weight '), { z })]; if (man) out.push(arrowAt(hang ? -0.35 : 0.35, q + (hang ? 0.95 + hw : 0.05), 0, 1, 0.4 + (0.9 * R) / k2, N('R', R), { z })); if (a) out.push({ ...arrowAt(-W / 2 - 0.6, q + 1.2, 0, Math.sign(a), 0.9, quantityText('a', Math.abs(a), 'm s^-2'), { z, hue: 'acc' }) }); return out; },
  });
}

/* ── straight across a river with the current: seen from above, the heading held square to the bank, the drift under it ── */
export function onRiver({ res, things, words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const untold = !!(res?.values || []).find((q) => q.sym === 'w')?.assumed, steer = res?.setup === 'river_steer', phi = steer ? (v('phi') || 0) * Math.PI / 180 : 0, w = v('w') || (steer ? 40 : 0), u = v('u'), cc = v('c'), tt = v('t') || (steer ? w / (u * Math.cos(phi)) : 0), s = steer ? 0 : v('s'); if (![w, u, cc, tt].every((x) => x > 0) || !(steer || s > 0)) return null;
  const k = Math.min(10 / w, 20 / (s || 1e-9)), flow = cc * tt * k, B = w * k, S = s * k, tMax = 6, n = (t) => clamp(t, 0, tMax) / tMax, x = (t) => -S / 2 + S * n(t), z = (t) => B / 2 - 0.35 - (B - 0.7) * n(t), is = things[0]?.is || 'boat', swims = /swim|man|woman|boy|girl|person|dog/.test(is), big = Math.hypot(u, cc), len = (q) => 1 + (3 * q) / big, hw = Math.max(S / 2 + 4, B * 0.95);
  return like('river', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: 0.1 }), () => ({ x: steer ? 0 : cc, y: 0 }), { zAt: z, size: { lift: 0.5, r: 1, top: 1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -hw, xHi: hw, yLo: -1, yHi: B * 0.72 }, cam: { fit: true, frame: 1.02, yaw: 0, pitch: 46, fov: 38, lookY: 0.32, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(61), R = (a, b) => a + rnd() * (b - a), wt = K.mesh(new THREE.PlaneGeometry(400, B), new THREE.MeshPhysicalMaterial({ color: 0x3a86a3, roughness: 0.16, clearcoat: 1 }), false); wt.rotation.x = -Math.PI / 2; wt.position.y = 0.02; wt.receiveShadow = true; c.add(wt);
      // the banks: sand at the water's edge, grass behind it, reeds and trees; a post where it set off and one straight across
      for (const q of [-1, 1]) { const sand = K.rounded(400, 0.34, 0.9, 0.12, K.matt(0xc9b184, { roughness: 1 })), gr = K.rounded(400, 0.4, 60, 0.1, K.matt(q < 0 ? 0x86ad63 : 0x8fb56a, { roughness: 1 })); sand.position.set(0, 0, q * (B / 2 + 0.35)); gr.position.set(0, 0.04, q * (B / 2 + 30.7)); c.add(sand, gr); }
      const leaf = [0x4d8a3c, 0x5f9a45, 0x3f7a3a].map((h) => K.matt(h, { roughness: 0.95, flatShading: true })); for (let i = 0; i < 34; i++) { const far = i % 3 > 0, h = R(1.6, 3), t = new THREE.Group(), X = R(-hw * 1.5, hw * 1.5), Z = far ? -B / 2 - R(2, 12) : B / 2 + R(3.4, 7); if (!far && Math.abs(X) < hw * 0.75) continue; t.add(stick(c, [0, 0, 0], [0, h * 0.5, 0], 0.1, K.M.darkWood)); for (let j = 0; j < 4; j++) { const b = K.mesh(new THREE.IcosahedronGeometry(h * R(0.24, 0.36), 1), leaf[(i + j) % 3]); b.position.set(R(-0.4, 0.4), h * R(0.55, 0.85), R(-0.4, 0.4)); t.add(b); } t.position.set(X, 0.2, Z); c.add(t); }
      const reed = K.matt(0x6f8a3e, { roughness: 1 }), rm = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.6, 5), reed, 160), M = new THREE.Matrix4(); for (let i = 0; i < 160; i++) rm.setMatrixAt(i, M.makeTranslation(R(-hw * 1.4, hw * 1.4), 0.35, (i % 2 ? 1 : -1) * (B / 2 + R(-0.1, 0.35)))); rm.castShadow = true; c.add(rm);
      for (const q of [1, -1]) { c.add(stick(c, [-S / 2, 0.1, q * (B / 2 + 0.25)], [-S / 2, 1.2, q * (B / 2 + 0.25)], 0.06, K.paint(0xf4f1ea)), stick(c, [-S / 2, 0.85, q * (B / 2 + 0.25)], [-S / 2, 1.22, q * (B / 2 + 0.25)], 0.066, K.paint(0xd23b30))); }
      // the current: streaks going down it at its own pace, so that what is carried keeps level with them
      const st = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false }), streaks = Array.from({ length: 46 }, () => { const q = new THREE.Mesh(new THREE.PlaneGeometry(R(0.6, 1.6), 0.045).rotateX(-Math.PI / 2), st); q.position.set(0, 0.035, R(-B / 2 + 0.3, B / 2 - 0.3)); q.userData.x = R(-hw * 1.5, hw * 1.5); c.add(q); return q; });
      const pth = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95, depthWrite: false }), dots = Array.from({ length: 40 }, (_, i) => { const u0 = i / 39, q = new THREE.Mesh(new THREE.CircleGeometry(0.075, 14).rotateX(-Math.PI / 2), pth); q.position.set(-S / 2 + S * u0, 0.045, B / 2 - 0.35 - (B - 0.7) * u0); q.userData.u = u0; c.add(q); return q; });
      const g = new THREE.Group(); let f = null, legs = null; if (swims) { if (/dog/.test(is)) { f = figureOf(c, O, 'dog', { scale: 1.6 }); f.o.position.y = -0.55; } else { f = figureOf(c, O, 'person', { scale: 1.25 }); f.o.rotation.z = -Math.PI / 2 + 0.06; f.o.position.set(-1.05, 0.02, 0); legs = true; } g.add(f.o); } else { const b = /canoe|kayak|row|raft|dinghy/.test(`${is} ${words}`) ? O.build({ parts: [{ s: 'ball', d: [3, 0.7, 0.95], at: [0, 0.18, 0], m: 'gloss', c: '#c8502c' }, { s: 'ball', d: [2.5, 0.5, 0.72], at: [0, 0.36, 0], m: 'darkwood' }] }) : (() => { const q = riverBoat(THREE, {}), h = new THREE.Group(); h.add(q.o || q); h.scale.setScalar(0.36); return h; })(); g.add(b); if (/canoe|kayak|row|raft|dinghy/.test(`${is} ${words}`)) { const p = figureOf(c, O, 'person', { scale: 0.9 }); p.o.position.set(-0.1, -0.35, 0); g.add(p.o); } }
      g.rotation.y = Math.PI / 2 + phi; c.add(g);
      c.live((t, done, now) => { const q = n(t); g.position.set(x(t), swims ? 0.02 : 0.03 * Math.sin((now || 0) / 500), z(t)); for (const d of dots) d.visible = d.userData.u <= q; for (const e of streaks) { const X = e.userData.x + flow * q; e.position.x = ((((X + hw * 1.5) % (hw * 3)) + hw * 3) % (hw * 3)) - hw * 1.5; } if (legs) { const a = q * 40; f.live({ act: 'stand', now, pose: { sN: Math.PI - a, sF: -a, eN: 0.25, eF: 0.25, aN: 0.12, aF: 0.12, head: 0.5, hN: 0.2 * Math.sin(a * 2), hF: -0.2 * Math.sin(a * 2), kN: 0.12, kF: 0.12, fN: 0.9, fF: 0.9, lean: 0 } }); } else f?.step?.(q * 8); });
    },
    forces: (t) => { const X = x(t), Z = z(t); return [{ ...arrowAt(X - 1.2 * Math.sin(phi), 0.6, -Math.sin(phi), 0, len(u), quantityText('', u, 'm s^-1').replace(/^[^\d]*/, ''), { z: Z - 1.2 * Math.cos(phi), dz: -Math.cos(phi), hue: 'vel' }), solid: true }, arrowAt(X + 0.6, 0.6, 1, 0, len(cc), quantityText('', cc, 'm s^-1').replace(/^[^\d]*/, ''), { z: Z, hue: 'vel' })]; },
    marks: (t) => [...(v('w') > 0 && !untold ? [{ x: steer ? hw * 0.62 : -S / 2 - 1.1, y: 0.1, z: steer ? B * 0.3 : 0, label: T`${n3(w)} [m]`, small: true }] : []), ...(steer && v('phi') > 0 ? [{ x: x(t) - 2.6, y: 0.5, z: z(t) + 0.6, label: `${T`${n3(v('phi'))}°`} upstream`, small: true }] : []), ...(!steer && !untold && t >= tMax - 1e-6 ? [{ x: 0, y: 0.5, z: -B / 2 - 0.9, label: T`${n3(s)} [m] ${'downstream'}` }] : [])],
  });
}

/* ── a wheel turning on its axle, a mark on its rim: its speed along the tangent, its acceleration to the middle ── */
export function turningWheel({ words, v, like, mover, arrowAt }) {
  const [N0, om, r, sp] = ['N', 'omega', 'r', 'v'].map((q) => v(q)), N = N0 ?? (om * 60) / TAU; if (![N, om, r, sp].every((q) => q > 0)) return null;
  // (at its true rate it would be a blur: it is shown at a turn every few seconds, and the numbers are its own)
  const rr = clamp(r, 0.32, 0.62), rate = 0.35, tMax = 6, A = (t) => -TAU * rate * clamp(t, 0, tMax) + 2.2, cy = 1.35, at = (t) => ({ x: rr * Math.cos(A(t)), y: cy + rr * Math.sin(A(t)) }), acc = v('a');
  return like('wheel', tMax, [mover('A', '', tMax, at, () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.05, top: 0.05 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, room: { x0: -2.4, x1: 2.4 }, box: { xLo: -1.15, xHi: 1.3, yLo: 0.35, yHi: 2.35 }, cam: { fit: true, frame: 1.04, yaw: 24, pitch: 7, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, iron = K.paint(0x2f5145), dk = K.paint(0x23282c), wheel = new THREE.Group(), stoneW = /grind|sharpen/.test(words); wheel.position.set(0, cy, 0); c.add(wheel);
      if (stoneW) { const s = K.mesh(new THREE.CylinderGeometry(rr + 0.02, rr + 0.02, 0.12, 72).rotateX(Math.PI / 2), K.matt(0x9a958b, { roughness: 1 })); wheel.add(s); } else {
        const rim = K.mesh(new THREE.TorusGeometry(rr - 0.005, 0.05, 20, 90), iron), band = K.mesh(new THREE.CylinderGeometry(rr + 0.03, rr + 0.03, 0.09, 90, 1, true).rotateX(Math.PI / 2), K.M.steel); rim.scale.z = 1.3; wheel.add(rim, band);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, sp0 = stick(c, [0.07 * Math.cos(a), 0.07 * Math.sin(a), 0], [(rr - 0.03) * Math.cos(a), (rr - 0.03) * Math.sin(a), 0], 0.026, iron); wheel.add(sp0); } }
      wheel.add(stick(c, [0, 0, -0.1], [0, 0, 0.1], 0.1, iron)); const mark = K.mesh(new THREE.SphereGeometry(0.034, 24, 18), K.paint(0xf0b42a)); mark.position.set(rr, 0, 0.07); wheel.add(mark);
      c.add(stick(c, [0, cy, -0.34], [0, cy, 0.34], 0.035, K.M.steel)); for (const z of [-0.27, 0.27]) { for (const s of [-1, 1]) c.add(stick(c, [0, cy, z], [s * 0.42, 0.06, z], 0.03, dk)); const b = K.rounded(1.1, 0.07, 0.1, 0.015, dk); b.position.set(0, 0.035, z); c.add(b); const br = K.rounded(0.15, 0.13, 0.08, 0.02, dk); br.position.set(0, cy, z); c.add(br); }
      c.live((t) => { wheel.rotation.z = A(t); });
    },
    forces: (t) => { const p = at(t), a = A(t); return [arrowAt(p.x, p.y, Math.sin(a), -Math.cos(a), 0.55, quantityText('v', sp, 'm s^-1'), { z: 0.12, hue: 'vel' }), ...(acc > 0 && /accelerat/.test(words) ? [arrowAt(p.x, p.y, -Math.cos(a), -Math.sin(a), Math.min(0.42, rr * 0.75), quantityText('a', acc, 'm s^-2'), { z: 0.14, hue: 'acc' })] : [])]; },
    marks: () => [{ x: 0, y: cy, z: 0.14, label: fin(N0) ? T`${n3(N)} [rev min^-1]` : quantityText('omega', om, 'rad s^-1'), small: true }, ...(fin(N0) ? [] : [{ x: 0.12, y: cy - rr * 0.55, z: 0.14, label: quantityText('r', r, 'm'), small: true }])],
  });
}

/* ── a ladder against a wall, its angle the question's; a length it was not told is a house's, and is not written on it ── */
export function leaningLadder({ v, words, like, mover, arrowAt, makeObjects }) {
  const [th, W, R, N, F] = ['theta', 'W', 'R', 'N', 'F'].map((q) => v(q)); if (![th, W, R, N, F].every(fin) || !(th > 10 && th < 88)) return null;
  const a = th * RAD, L0 = v('L'), L = clamp(L0 || 4, 2, 7), X = L * Math.cos(a), Y = L * Math.sin(a), tMax = 4, big = Math.max(W, R, N, F), len = (f) => 0.3 + (1.05 * f) / big, q = (s, f) => quantityText(s, f, 'N'), z = 0.42;
  return like('leaning_ladder', tMax, [mover('A', '', tMax, () => ({ x: -X / 2, y: Y / 2 }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.4, top: 0.4 } })], {
    backdrop: 'field', mood: 'evening', ruler: false, box: { xLo: -X - 1.4, xHi: 1, yLo: -0.55, yHi: Y + 0.8 }, cam: { fit: true, frame: 1.02, yaw: 30, pitch: 7, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, H = Y + 2.2, brick = K.matt(0xab5f47, { roughness: 0.95 }), jn = K.matt(0xdacdba, { roughness: 1 }), alu = K.M.satin || K.M.steel, wall = K.rounded(0.4, H, 5.6, 0.02, brick); wall.position.set(0.2, H / 2, -2.1); c.add(wall);
      const rows = Math.floor(H / 0.085), M = new THREE.Matrix4(), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.009, 5.6), jn, rows); for (let i = 0; i < rows; i++) im.setMatrixAt(i, M.makeTranslation(-0.001, (i + 1) * 0.085, -2.1)); c.add(im);
      const vs = []; for (let i = 0; i < rows; i++) for (let y = -4.85 + (i % 2) * 0.11; y < 0.68; y += 0.225) vs.push([i * 0.085 + 0.0425, y]); const iv = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.085, 0.009), jn, vs.length); vs.forEach(([yy, zz], i) => iv.setMatrixAt(i, M.makeTranslation(-0.001, yy, zz))); c.add(iv);
      // a window by it, the path it stands on, the garden
      const f = K.rounded(0.08, 1.35, 1.15, 0.01, K.paint(0xf2efe6)), gl = K.rounded(0.09, 1.15, 0.95, 0.005, K.paint(0x2f4658)), sill = K.rounded(0.2, 0.07, 1.35, 0.01, K.M.concrete); for (const [o, dy, dx] of [[f, 0, 0], [gl, 0, -0.01], [sill, -0.7, -0.05]]) { o.position.set(dx, Math.min(Y + 0.4, H - 1) + dy, -2.4); c.add(o); }
      const path = K.rounded(X + 4, 0.06, 3, 0.02, K.M.concrete); path.position.set(-(X + 4) / 2, 0.0, -0.3); c.add(path, K.country(-4, 34, { back: 14, trees: 26, seed: 29 }));
      const g = new THREE.Group(); for (const s of [-0.21, 0.21]) { g.add(stick(c, [-X, 0.03, s], [-0.03, Y, s], 0.028, alu)); const ft = K.rounded(0.1, 0.05, 0.07, 0.012, K.M.black); ft.position.set(-X, 0.055, s); g.add(ft); } const n = Math.max(5, Math.round(L / 0.27)); for (let i = 1; i < n; i++) { const u = i / n, x = -X + (X - 0.03) * u, y = 0.03 + (Y - 0.03) * u; g.add(stick(c, [x, y, -0.21], [x, y, 0.21], 0.017, alu)); } c.add(g);
    },
    forces: () => [arrowAt(-X / 2, Y / 2, 0, -1, len(W), q('W', W), { z }), arrowAt(-X, 0.06, 0, 1, len(R), q('R', R), { z }), arrowAt(-X, 0.06, 1, 0, len(F), q('F', F), { z }), arrowAt(-0.04, Y, -1, 0, len(N), q('N', N), { z })],
    marks: () => [{ x: -X + 0.62, y: 0.16, z, label: `${n3(th)}°`, small: true }, ...(L0 > 0 ? [{ x: -X * 0.3, y: Y * 0.7 + 0.16, z, label: T`${n3(L0)} [m]`, small: true }] : [])],
  });
}

/* ── a ball caught, or let hit something and stop: the time it takes drawn out, so that the force can be seen acting ── */
export function caught({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [m, u, w, tt, F] = ['m', 'u', 'v', 't', 'F'].map((q) => v(q)); if (![m, u, w, tt, F].every(fin) || !/\bcaught|\bcatch/.test(words) || Math.abs(w) > 1e-9) return null;
  const tMax = 4, t1 = 1.3, t2 = 3.1, yh = 1.36, X1 = -0.84, V = 2.1, give = (V * (t2 - t1)) / 2 * 0.16, x = (t) => (t < t1 ? X1 - V * (t1 - t) : t < t2 ? X1 + give * (1 - (1 - (t - t1) / (t2 - t1)) ** 2) : X1 + give), now0 = (t) => (t < t1 ? u : t < t2 ? u * (1 - (t - t1) / (t2 - t1)) : 0);
  return like('caught', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: yh }), (t) => ({ x: now0(t), y: 0 }), { size: { lift: 0, r: 0.08, top: 0.08 } })], {
    backdrop: 'field', mood: 'evening', ruler: false, box: { xLo: -3.7, xHi: 1.3, yLo: 0, yHi: 2.4 }, cam: { fit: true, frame: 1.05, yaw: 14, pitch: 5, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), p = figureOf(c, O, 'person'), b = figureOf(c, O, things[0]?.is || 'ball'); b.o.scale.multiplyScalar(clamp(0.15 / Math.max(b.h, 0.01), 0.6, 2.2)); const g = new THREE.Group(), hh = b.h * b.o.scale.y; b.o.position.y = -hh / 2; g.add(b.o); c.add(p.o, g, K.country(0, 26, { back: 13, trees: 30, seed: 41 })); p.o.rotation.y = Math.PI;
      c.live((t, done, now) => { const q = x(t); g.position.set(q, yh, 0); g.rotation.z = t < t1 ? -5 * t : -5 * t1; const back = t < t1 ? 0 : (q - X1) / give; p.o.position.set(-0.02 + 0.1 * back, 0, 0); p.live({ act: 'stand', now, pose: { sN: 1.35, sF: 1.35, eN: 0.25 + 0.35 * back, eF: 0.25 + 0.35 * back, aN: 0.06, aF: 0.06, hN: 0.25, hF: -0.2, kN: 0.25, kF: 0.2, lean: 0.1 - 0.1 * back, head: 0 } }); });
    },
    forces: (t) => { const s = now0(t), out = []; if (s > 0.02 * u) out.push(arrowAt(x(t) + 0.1, yh + (t < t1 ? 0 : 0.22), 1, 0, 0.25 + (0.55 * s) / u, quantityText('v', s, 'm s^-1'), { z: 0.12, hue: 'vel' })); if (t >= t1 && t <= t2) out.push(arrowAt(x(t) - 0.1, yh, -1, 0, 1.0, quantityText('F', F, 'N'), { z: 0.12 })); return out; },
    marks: (t) => (t >= t1 ? [{ x: X1 - 0.9, y: yh - 0.34, label: T`${n3(tt)} [s] ${'to stop'}`, small: true }] : []),
  });
}

/* ── an arrow into a target, a bullet into wood: seen from the side, slowed right down, what it goes into cut open along its path ── */
export function goesInto({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const [u, w, d, R, m, E] = ['u', 'v', 'd', 'R', 'm', 'E'].map((q) => v(q)), deep = fin(d) && d > 0; if (![u, w].every(fin) || !(u > 0) || (!deep && !(w > 0)) || w < 0 || w >= u) return null;   // (how thick it is may not be told: then no depth is written, nor any speed on the way through)
  const is = String(things[0]?.is || 'bullet'), long = /arrow|dart|javelin|spear|bolt/.test(is), out = w > 1e-9, butt = /\b(target|butt|dartboard|straw|hay)\b/.test(words) && !/\b(wood|tree|plank|wall)\b/.test(words), wallM = /\b(wall|brick|concrete)\b/.test(words), soft = /\b(sand|clay|earth|mud|soil|ground|snow|gel|gelatine?|jelly)\b/.exec(words)?.[1];
  // (drawn: the depth always 0.34 m long, what goes in to the same scale as far as it can be)
  const D = 0.34, k = deep ? D / d : 4, Lo = long ? clamp((/dart/.test(is) ? 0.17 : 0.74) * k, 0.5, 1.15) : clamp((/bullet|pellet/.test(is) ? 0.03 : 0.12) * k, 0.12, 0.3), T = out ? D : D + 0.3, y = 1.15, t1 = 1.7, V = 1.05, rate = V / u;
  const t2 = t1 + (2 * D) / (V * (1 + w / u)), tMax = Math.max(4, t2 + 1.3), dec = (V * V * (1 - (w / u) ** 2)) / (2 * D), x = (t) => (t < t1 ? -V * (t1 - t) : t < t2 ? V * (t - t1) - (dec * (t - t1) ** 2) / 2 : D + (out ? w * rate * (t - t2) : 0)), now = (t) => (t < t1 ? u : t < t2 ? u - (dec * (t - t1)) / rate : w);
  return like('goes_into', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y }), (t) => ({ x: now(t), y: 0 }), { size: { lift: 0, r: 0.04, top: 0.05 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -1.15, xHi: T + (out ? 0.75 : 0.35), yLo: 0.62, yHi: 1.68 }, cam: { fit: true, frame: 1.06, yaw: 12, pitch: 7, fov: 34, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), g = new THREE.Group(), h = 0.74, z0 = -0.72, y0 = y - h / 2, put = (o, X, Y, Z) => { o.position.set(X, Y, Z); c.add(o); return o; };
      // what goes in, its point at the group's own origin
      if (long) { const r = 0.0065 * (Lo / 0.6), st = K.matt(/arrow/.test(is) ? 0x8a5a32 : 0x3a4047); g.add(stick(c, [-Lo, 0, 0], [-Lo * 0.09, 0, 0], r, st)); const tip = K.mesh(new THREE.ConeGeometry(r * 2, Lo * 0.1, 20).rotateZ(-Math.PI / 2), K.M.steel); tip.position.x = -Lo * 0.05; g.add(tip);
        for (let i = 0; i < 3; i++) { const f = bar(c, [[-Lo * 0.99, r], [-Lo * 0.96, r * 5.5], [-Lo * 0.85, r * 5], [-Lo * 0.79, r]], 0.0025, K.matt(i ? 0xf2efe6 : 0xd2452f, { side: THREE.DoubleSide })); f.rotation.x = (i * TAU) / 3 + 0.5; g.add(f); } const nk = K.mesh(new THREE.SphereGeometry(r * 1.4, 14, 10), K.matt(0xd2452f)); nk.position.x = -Lo; g.add(nk); }
      else { const f = figureOf(c, O, is), s = Lo / Math.max(f.L, f.h, 0.005), tall = f.h > 1.5 * f.L, q = new THREE.Group(); f.o.scale.multiplyScalar(s); f.o.position.y = -(f.h * s) / 2; q.add(f.o); if (tall) q.rotation.z = Math.PI / 2; q.position.x = -Lo / 2; g.add(q); }
      c.add(g);
      // what it goes into: a block of it, its near half cut away as far as the path, so the way in is seen
      const body = butt ? K.matt(0xd8b46a, { roughness: 1 }) : wallM ? K.matt(0xa65a44, { roughness: 0.95 }) : soft ? K.matt(/snow/.test(soft) ? 0xf2f6fa : /jelly|gel/.test(soft) ? 0xc9566a : /sand/.test(soft) ? 0xdcbf86 : 0x8a6a48, { roughness: 1 }) : K.M.oak, cut = butt ? K.matt(0xe6c988, { roughness: 1 }) : wallM ? K.matt(0xb96d55, { roughness: 1 }) : soft ? body : K.matt(0xd9b27c, { roughness: 0.9 });
      put(K.rounded(T, h, -z0, 0.012, body), T / 2, y, z0 / 2 - 0.002); const face = K.mesh(new THREE.PlaneGeometry(T - 0.012, h - 0.012), cut, false); put(face, T / 2, y, 0.0005);
      const low = put(K.rounded(T, h * 0.32, 0.2, 0.01, body), T / 2, y0 + h * 0.16, 0.1); low.castShadow = true;   // (the step left below: it is cut open, not thin)
      const line = K.matt(butt ? 0xb98f45 : 0xb48a55, { roughness: 1 }); if (!soft && !wallM) for (let i = 1; i < 9; i++) { const Y = y0 + h * (0.34 + (0.64 * i) / 9); if (Math.abs(Y - y) > 0.02) put(K.mesh(new THREE.BoxGeometry(T - 0.02, 0.0025, 0.001), line, false), T / 2, Y, 0.0012); }
      if (wallM) for (let i = 0; i < 9; i++) put(K.mesh(new THREE.BoxGeometry(T + 0.002, 0.008, 0.002), K.matt(0xd9cbb8), false), T / 2, y0 + 0.04 + i * 0.085, 0.001);
      if (butt) { const rings = [[0.36, 0xf4f2ea], [0.29, 0x23262b], [0.22, 0x3a7fc0], [0.15, 0xd2392f], [0.075, 0xf0c83a]]; rings.forEach(([r, q], i) => { const o = K.mesh(new THREE.CircleGeometry(r, 48, Math.PI / 2, Math.PI), K.matt(q, { side: THREE.DoubleSide }), false); o.rotation.y = -Math.PI / 2; o.rotation.z = 0; o.scale.x = 1; put(o, -0.004 - i * 0.003, y, -0.002); }); }
      for (const X of [0.06, T - 0.06]) for (const Z of [z0 + 0.08, 0.12]) c.add(stick(c, [X, 0, Z], [X, y0 + 0.01, Z], 0.028, K.M.darkwood || K.M.oak));
      // the way it has gone: opened behind it as it goes in
      const hr = long ? 0.016 : Math.min(0.045, Lo * 0.2), hole = K.mesh(new THREE.PlaneGeometry(1, hr * 2), K.matt(0x4a3524, { roughness: 1 }), false); c.add(hole);
      c.add(K.country(0, 26, { back: 13, trees: 30, seed: 23 }));
      c.live((t) => { const q = x(t), e = clamp(q, 0, T); g.position.set(q, y, 0.004); hole.visible = e > 0.002; hole.scale.x = Math.max(e, 0.001); hole.position.set(e / 2, y, 0.0022); });
    },
    forces: (t) => { const s = now(t), o = []; if (s > 0.02 * u && (deep || t < t1 || t > t2)) o.push(arrowAt(Math.max(x(t), -1) + (t < t1 ? 0.03 : 0.05), y + (t < t1 ? 0 : 0.13), 1, 0, 0.1 + (0.22 * s) / u, quantityText('v', s, 'm s^-1'), { z: 0.1, hue: 'vel' })); if (t >= t1 && t <= t2 + (out ? 0 : 1e9) && fin(R) && (out ? true : t <= t2)) o.push(arrowAt(x(t) - 0.02, y - 0.1, -1, 0, 0.34, quantityText('R', R, 'N'), { z: 0.22 })); return o; },
    marks: (t) => (t < t1 ? [] : deep ? [{ x: D / 2, y: y - 0.2, z: 0.21, label: T3(d), small: true }] : t >= t2 && fin(E) ? [{ x: D / 2, y: y - 0.2, z: 0.21, label: `${quantityText('', E, 'J').replace(/^[^\d−-]*/, '')} lost` }] : []),
  });
}
const T3 = (d) => (d < 0.1 ? T`${n3(d * 100)} [cm]` : T`${n3(d)} [m]`);
