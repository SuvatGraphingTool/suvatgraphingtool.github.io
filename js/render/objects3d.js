// objects3d.js — any object, built in 3D from a short list of parts.
//
// The stage has full models for the things physics questions love: cars, planes, people, goats. A question can
// name anything, though — a cup, a trombone, a wheel of cheese — so everything else is described the way a maker
// would: "a lathe-turned bowl of china, a tube bent into a handle". The description (js/scene/objects.js has the
// library; the reader writes one for a thing nobody has listed) is plain data; this turns it into geometry with
// real materials. No part is ever code from a model: shapes, numbers and material names only, all of them clamped.
//
// A spec:  { size: [long, high, wide] in metres, parts: [part, …] }     x along, y up, z towards the camera; the
// thing stands on y = 0, centred on x and z. A part, its numbers in the same metres:
//   { s: 'box',   d: [L, H, W], b: bevel }          { s: 'ball',  d: [L, H, W] }          an ellipsoid
//   { s: 'cyl',   r, r2 (top), h }                  { s: 'cone',  r, h }                  upright, on y
//   { s: 'lathe', p: [[r, y], …] }                  turned about y: cups, bottles, bells; y from the part's base
//   { s: 'torus', R, r, arc: degrees }              flat in x–y
//   { s: 'tube',  p: [[x, y, z], …], r }            a bent rod: handles, legs, cables
//   { s: 'slab',  p: [[x, y], …], w }               an outline cut from a sheet w thick (z)
// and for any:  m: material, c: '#rrggbb', at: [x, y, z] its centre (a lathe's, its base), rot: [x, y, z] degrees,
//               mirror: 'x' | 'z' | 'xz' (the same again on the other side), row: { n, step: [x, y, z] },
//               ring: { n, r } (n of them round y at radius r)

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** each material: its usual colour and how it takes the light */
const MATTER = {
  wood: { c: '#b98552', r: 0.62, map: 'wood' }, oak: { c: '#d8ae78', r: 0.55, map: 'wood' }, darkwood: { c: '#6d4630', r: 0.58, map: 'wood' }, bark: { c: '#5d4633', r: 0.95 },
  steel: { c: '#b9bfc7', r: 0.28, me: 0.95 }, metal: { c: '#8f979f', r: 0.42, me: 0.88 }, iron: { c: '#3a3d42', r: 0.55, me: 0.8 }, gold: { c: '#d9a93c', r: 0.22, me: 1 }, brass: { c: '#c99b45', r: 0.25, me: 1 }, copper: { c: '#b8703f', r: 0.3, me: 1 }, rust: { c: '#8a4b2c', r: 0.95, me: 0.2 },
  plastic: { c: '#d23c34', r: 0.38 }, gloss: { c: '#c7362f', r: 0.22, coat: 1 }, paint: { c: '#3b6ea8', r: 0.45, coat: 0.4 }, rubber: { c: '#1d1e22', r: 0.9 }, china: { c: '#f5f2ec', r: 0.16, coat: 1 }, clay: { c: '#b5633c', r: 0.85 },
  glass: { c: '#d9edf5', r: 0.04, glass: 0.32 }, bottle: { c: '#2f6b45', r: 0.06, glass: 0.72 }, water: { c: '#4aa3c9', r: 0.05, glass: 0.7 }, ice: { c: '#d3ebf5', r: 0.12, glass: 0.75 },
  cloth: { c: '#4f6f9c', r: 0.95 }, wool: { c: '#e7dfcf', r: 1 }, leather: { c: '#5c3a26', r: 0.6 }, paper: { c: '#f4f0e4', r: 0.92 }, card: { c: '#c49a66', r: 0.9 }, foam: { c: '#f3f1ea', r: 1 }, rope: { c: '#b79a6a', r: 0.95 },
  stone: { c: '#9a968d', r: 0.94 }, brick: { c: '#a8553c', r: 0.92 }, concrete: { c: '#b4b1a9', r: 0.95 }, marble: { c: '#ece9e4', r: 0.2, coat: 0.5 }, sand: { c: '#d9c08c', r: 1 },
  food: { c: '#d9a55b', r: 0.75 }, bread: { c: '#c98d4b', r: 0.88 }, fruit: { c: '#cf3b2e', r: 0.35, coat: 0.35 }, leaf: { c: '#4d7d34', r: 0.75 }, jelly: { c: '#d8344f', r: 0.08, glass: 0.8 }, skin: { c: '#d9a07c', r: 0.7 }, fur: { c: '#8b6a48', r: 1 }, feather: { c: '#efece4', r: 0.95 }, bone: { c: '#ebe3d0', r: 0.6 },
  screen: { c: '#1b2a3d', r: 0.12, coat: 1, glow: '#1f4a78' }, light: { c: '#fff3cf', r: 0.5, glow: '#ffe9a8' }, black: { c: '#17181b', r: 0.5 }, white: { c: '#f6f5f1', r: 0.5 },
};
export const MATERIALS = Object.keys(MATTER);
export const SHAPES = ['box', 'ball', 'cyl', 'cone', 'lathe', 'torus', 'tube', 'slab'];

const FAR = 200;   // (a cruise ship is 280 m long: nothing is built bigger)
const num = (x, d, lo, hi) => clamp(fin(x) ? x : d, lo, hi);
const vec = (a, d = [0, 0, 0], lim = FAR) => [0, 1, 2].map((i) => num(a?.[i], d[i], -lim, lim));
const pts = (p, k, max = 40) => (Array.isArray(p) ? p : []).filter((q) => Array.isArray(q) && q.length >= k && q.slice(0, k).every(fin)).slice(0, max).map((q) => q.slice(0, k).map((x) => clamp(x, -FAR, FAR)));

/** a turned outline with its gentle bends drawn as curves (an egg, a balloon) and its corners (a rim, a foot) left sharp */
function eased(p) {
  if (p.length < 3) return p;
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), out = [p[0]];
  const bend = (i) => { if (i <= 0 || i >= p.length - 1) return 180; const a = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]), b = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]); let d = Math.abs(a - b) / RAD; if (d > 180) d = 360 - d; return d; };
  // the way the outline runs through each point: none at a corner
  const dir = p.map((q, i) => { if (bend(i) > 48) return null; const a = p[i - 1], b = p[i + 1], l = len(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i], b = p[i + 1], L = len(a, b);
    if (dir[i] || dir[i + 1]) {
      const ta = dir[i] || [(b[0] - a[0]) / (L || 1), (b[1] - a[1]) / (L || 1)], tb = dir[i + 1] || [(b[0] - a[0]) / (L || 1), (b[1] - a[1]) / (L || 1)];
      for (let k = 1; k < 5; k++) { const u = k / 5, h1 = 2 * u ** 3 - 3 * u * u + 1, h2 = u ** 3 - 2 * u * u + u, h3 = 1 - h1, h4 = u ** 3 - u * u; out.push([Math.max(0, h1 * a[0] + h2 * L * ta[0] + h3 * b[0] + h4 * L * tb[0]), h1 * a[1] + h2 * L * ta[1] + h3 * b[1] + h4 * L * tb[1]]); }
    }
    out.push(b);
  }
  return out;
}

/** a material's colour, or the part's own, for the flat view (js/render/flat.js); and what reads its points */
export function colourOf(name, colour) { const q = MATTER[name] || MATTER.plastic; return { c: /^#[0-9a-f]{6}$/i.test(colour || '') ? colour : q.c, glass: q.glass || 0, glow: q.glow || null }; }
export const partsOf = { eased, pts };

/** the makers, for one stage (THREE, and its wood texture when it has one) */
export function makeObjects(THREE, TEX) {
  const cache = new Map();
  function matter(name, colour) {
    const q = MATTER[name] || MATTER.plastic, c = /^#[0-9a-f]{6}$/i.test(colour || '') ? colour : q.c, key = `${MATTER[name] ? name : 'plastic'}|${c}`;
    if (cache.has(key)) return cache.get(key);
    const o = { color: new THREE.Color(c), roughness: q.r, metalness: q.me ?? 0 };
    if (q.map === 'wood' && TEX?.wood) { o.map = TEX.wood(); o.color = new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.18); }
    if (q.glow) { o.emissive = new THREE.Color(name === 'light' && c !== q.c ? c : q.glow); o.emissiveIntensity = name === 'light' ? 1.4 : 0.55; }
    if (q.me) o.envMapIntensity = 1.25;
    if (q.glass) { o.transparent = true; o.opacity = q.glass; o.side = THREE.DoubleSide; o.depthWrite = q.glass > 0.6; o.envMapIntensity = 1.6; }
    if (q.coat) { o.clearcoat = q.coat; o.clearcoatRoughness = 0.12; }
    const m = q.coat ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o);
    cache.set(key, m); return m;
  }

  /** a box with soft edges, cheap: a rounded outline pushed through with a small bevel */
  function softBox([L, H, W], b) {
    const r = Math.min(b, L * 0.49, H * 0.49, W * 0.49);
    if (!(r > 1e-4)) return new THREE.BoxGeometry(L, H, W);
    const x = L / 2 - r, y = H / 2 - r;

    const P = []; for (const [cx, cy, a0] of [[x, y, 0], [-x, y, 90], [-x, -y, 180], [x, -y, 270]]) for (let i = 0; i <= 3; i++) { const a = (a0 + i * 30) * RAD; P.push(new THREE.Vector2(cx + r * 0.62 * Math.cos(a), cy + r * 0.62 * Math.sin(a))); }
    const sh = new THREE.Shape(P), t = r * 0.38;
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(W - 2 * t, 1e-4), bevelEnabled: true, bevelThickness: t, bevelSize: t, bevelSegments: 2, curveSegments: 1 });
    g.translate(0, 0, -Math.max(W - 2 * t, 1e-4) / 2); return g;
  }

  function geometry(q) {
    switch (q.s) {
      case 'box': { const d = vec(q.d, [0.1, 0.1, 0.1]).map((x) => Math.max(1e-3, Math.abs(x))); return softBox(d, num(q.b, Math.min(...d) * 0.12, 0, Math.min(...d) * 0.49)); }
      case 'ball': { const d = vec(q.d, [q.r * 2 || 0.1, q.r * 2 || 0.1, q.r * 2 || 0.1]).map((x) => Math.max(1e-3, Math.abs(x))); const g = new THREE.SphereGeometry(0.5, 28, 20); g.scale(...d); return g; }
      case 'cyl': { const r = num(q.r, 0.05, 1e-4, 60), r2 = num(q.r2, r, 0, 60), h = num(q.h, 0.1, 1e-4, 200), e = Math.min(r, r2 || r, h) * 0.08, n = num(q.n, 32, 3, 48) | 0;
        if (n < 9) return new THREE.CylinderGeometry(r2, r, h, n).toNonIndexed();
        // (its two rims eased a little, so they catch the light)
        return new THREE.LatheGeometry([[0, -h / 2], [Math.max(0, r - e), -h / 2], [r, -h / 2 + e], [r2, h / 2 - e], [Math.max(0, r2 - e), h / 2], [0, h / 2]].map(([a, b]) => new THREE.Vector2(a, b)), n); }
      case 'cone': return new THREE.ConeGeometry(num(q.r, 0.05, 1e-4, 60), num(q.h, 0.1, 1e-4, 200), num(q.n, 32, 3, 48) | 0);
      case 'lathe': { const p = eased(pts(q.p, 2)); if (p.length < 2) return null; return new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), num(q.n, 40, 3, 56) | 0); }
      case 'torus': return new THREE.TorusGeometry(num(q.R, 0.05, 1e-4, 60), num(q.r, 0.01, 1e-4, 20), 12, 36, num(q.arc, 360, 5, 360) * RAD);
      case 'tube': { const p = pts(q.p, 3); if (p.length < 2) return null; const v = p.map((a) => new THREE.Vector3(...a)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v, false, 'centripetal'), Math.min(64, p.length * 8), num(q.r, 0.01, 1e-4, 10), 10); }
      case 'slab': { const p = pts(q.p, 2); if (p.length < 3) return null; const w = num(q.w, 0.02, 1e-4, 60), b = Math.min(w * 0.2, 0.01), sh = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
        const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(w - 2 * b, 1e-4), bevelEnabled: b > 1e-4, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -Math.max(w - 2 * b, 1e-4) / 2); return g; }
      default: return null;
    }
  }

  /** the thing itself: a Group standing on y = 0. scale: larger or smaller than life. */
  function build(spec, { scale = 1 } = {}) {
    const g = new THREE.Group();
    for (const q of (spec?.parts || []).slice(0, 60)) {
      if (!q || typeof q !== 'object') continue;
      let geo = null; try { geo = geometry(q); } catch { geo = null; }
      if (!geo) continue;
      const mat = matter(q.m, q.c), at = vec(q.at), rot = vec(q.rot, [0, 0, 0], 720).map((x) => x * RAD), glass = MATTER[q.m]?.glass;
      const put = (x, y, z, sx, sz, ry = 0) => {
        const m = new THREE.Mesh(geo, mat); m.castShadow = !glass; m.receiveShadow = true;
        m.rotation.set(rot[0], rot[1], rot[2]);
        const h = new THREE.Group(); h.add(m); h.position.set(x, y, z); h.scale.set(sx, 1, sz); h.rotation.y = ry; if (glass) m.renderOrder = 2;
        g.add(h);
      };
      const places = [];
      if (q.ring && fin(q.ring.n)) { const n = clamp(q.ring.n | 0, 1, 40), R = num(q.ring.r, 0.1, 0, FAR); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + num(q.ring.from, 0, -360, 360) * RAD; places.push([at[0] + R * Math.cos(a), at[1], at[2] + R * Math.sin(a), -a]); } }
      else if (q.row && fin(q.row.n)) { const n = clamp(q.row.n | 0, 1, 40), s = vec(q.row.step); for (let i = 0; i < n; i++) places.push([at[0] + s[0] * i, at[1] + s[1] * i, at[2] + s[2] * i, 0]); }
      else places.push([...at, 0]);
      for (const [x, y, z, ry] of places) {
        put(x, y, z, 1, 1, ry);
        if (/x/.test(q.mirror || '')) put(-x, y, z, -1, 1, -ry);
        if (/z/.test(q.mirror || '')) put(x, y, -z, 1, -1, -ry);
        if (/xz/.test(q.mirror || '')) put(-x, y, -z, -1, -1, ry);
      }
    }
    if (scale !== 1) g.scale.setScalar(scale);
    return g;
  }

  /**
   * What is left when it breaks: its own pieces, thrown out from where it struck and come to rest on the floor.
   * n shards of its main material; at(u) places them, u from 0 (the moment) to 1 (all still).
   * (Staging: the engine's motion ends at the floor. How a cup breaks is a picture of it, not a calculation.)
   */
  function shards(spec, { n = 30, seed = 5, scale = 1 } = {}) {
    const g = new THREE.Group(), S = (spec.size || [0.1, 0.1, 0.1]).map((x) => x * scale), R = Math.max(...S), q0 = (spec.parts || [])[0] || {}, mat = matter(q0.m || 'china', q0.c).clone(); mat.side = THREE.DoubleSide;
    let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), bits = [];
    for (let i = 0; i < n; i++) {
      const a = R * (0.13 + 0.34 * rnd() * rnd()), k = 3 + ((rnd() * 3) | 0), P = Array.from({ length: k }, (_, j) => { const t = (j / k) * TAU + rnd() * 0.7; return new THREE.Vector2(Math.cos(t) * a * (0.6 + 0.4 * rnd()), Math.sin(t) * a * (0.6 + 0.4 * rnd())); });
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(P), { depth: R * 0.035, bevelEnabled: false }), mat); m.castShadow = m.receiveShadow = true;
      const dir = rnd() * TAU, far = R * (0.25 + 2.6 * rnd() * rnd()), up = R * (0.3 + 1.6 * rnd()), turn = [rnd() * 9 - 4.5, rnd() * 9 - 4.5];
      bits.push({ m, dir, far, up, turn, a }); g.add(m);
    }
    const at = (u) => { for (const b of bits) { const w = 1 - (1 - u) ** 2, h = Math.max(0, 4 * b.up * u * (1 - u)); b.m.position.set(Math.cos(b.dir) * b.far * w, h + R * 0.02, Math.sin(b.dir) * b.far * w); b.m.rotation.set(-Math.PI / 2 + b.turn[0] * (1 - w), 0, b.turn[1] * w); } };
    at(0); return { o: g, at };
  }

  return { build, shards, matter };
}

/** a spec made safe, or null: from the library or from a reader. Its size is what its parts reach. */
export function cleanSpec(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.parts)) return null;
  const parts = x.parts.filter((q) => q && SHAPES.includes(q.s)).slice(0, 60);
  if (!parts.length) return null;
  const size = Array.isArray(x.size) && x.size.length === 3 && x.size.every((v) => fin(v) && v > 0) ? x.size.map((v) => clamp(v, 0.002, 2 * FAR)) : null;
  return { ...x, parts, size: size || reach(parts) };
}

/** how far the parts reach: [long, high, wide], near enough for framing */
export function reach(parts) { const E = extent(parts); return E ? E.hi.map((v, i) => clamp(v - E.lo[i], 0.002, 2 * FAR)) : [0.3, 0.3, 0.3]; }

/** the box the parts fill: { lo, hi }, near enough, or null */
export function extent(parts) {
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const take = (p, h) => { for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - h[i]); hi[i] = Math.max(hi[i], p[i] + h[i]); } };
  for (const q of parts) {
    const at = vec(q.at); let h, mid = [0, 0, 0];
    if (q.s === 'box' || q.s === 'ball') h = vec(q.d, [0.1, 0.1, 0.1]).map((v) => Math.abs(v) / 2);
    else if (q.s === 'cyl' || q.s === 'cone') { const r = Math.max(q.r || 0.05, q.r2 || 0); h = [r, (q.h || 0.1) / 2, r]; }
    else if (q.s === 'torus') { const r = (q.R || 0.05) + (q.r || 0.01); h = [r, r, q.r || 0.01]; }
    else { const P = pts(q.p, q.s === 'tube' ? 3 : 2); if (!P.length) continue; const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), r = q.s === 'tube' ? q.r || 0.01 : 0;
      if (q.s === 'lathe') { const R = Math.max(...xs); h = [R, (Math.max(...ys) - Math.min(...ys)) / 2, R]; mid = [0, (Math.max(...ys) + Math.min(...ys)) / 2, 0]; }
      else { const zs = q.s === 'tube' ? P.map((p) => p[2]) : [-(q.w || 0.02) / 2, (q.w || 0.02) / 2]; h = [(Math.max(...xs) - Math.min(...xs)) / 2 + r, (Math.max(...ys) - Math.min(...ys)) / 2 + r, (Math.max(...zs) - Math.min(...zs)) / 2 + r]; mid = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, (Math.max(...zs) + Math.min(...zs)) / 2]; } }
    const rot = vec(q.rot, [0, 0, 0], 720).map((v) => v * RAD);
    const turn = ([x, y, z]) => { let a = y * Math.cos(rot[0]) - z * Math.sin(rot[0]), b = y * Math.sin(rot[0]) + z * Math.cos(rot[0]); y = a; z = b; a = x * Math.cos(rot[1]) + z * Math.sin(rot[1]); b = -x * Math.sin(rot[1]) + z * Math.cos(rot[1]); x = a; z = b; return [x * Math.cos(rot[2]) - y * Math.sin(rot[2]), x * Math.sin(rot[2]) + y * Math.cos(rot[2]), z]; };
    const spots = q.ring && fin(q.ring.n) ? Array.from({ length: clamp(q.ring.n | 0, 1, 40) }, (_, i) => { const a = (i / q.ring.n) * TAU; return [at[0] + q.ring.r * Math.cos(a), at[1], at[2] + q.ring.r * Math.sin(a)]; }) : q.row && fin(q.row.n) ? [at, at.map((v, i) => v + (q.row.step?.[i] || 0) * ((q.row.n | 0) - 1))] : [at];
    for (const p of spots) for (const sx of /x/.test(q.mirror || '') ? [1, -1] : [1]) for (const sz of /z/.test(q.mirror || '') ? [1, -1] : [1])
      for (const cx of [-1, 1]) for (const cy of [-1, 1]) for (const cz of [-1, 1]) { const c = turn([mid[0] + cx * h[0], mid[1] + cy * h[1], mid[2] + cz * h[2]]); take([sx * (p[0] + c[0]), p[1] + c[1], sz * (p[2] + c[2])], [0, 0, 0]); }
  }
  return lo.every(fin) ? { lo, hi } : null;
}
