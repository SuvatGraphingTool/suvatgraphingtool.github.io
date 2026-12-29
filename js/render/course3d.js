// course3d.js — a scene description's course and things, built in 3D (js/scene/like3d.js
// plans it; js/render/world3d.js calls build(c) with three.js and the kit of parts).
//
// What is built here, all at the real sizes the scene was laid out at:
//   the land    the course's line along the motion, run across as far as the eye goes:
//               a mountainside, a ravine, a cliff in the middle of a course. Exact in a
//               band either side of the motion, rolling a little further off, so it
//               reads as country and never as a slab. (A cliff, tower or building the
//               course starts on is the stage's own: world3d.js stands it up.)
//   the pieces  a ramp or a kicker, an incline, a bus or a lorry or a wall to land on,
//               a well cut through so its shaft is seen, a spring that is squeezed as the
//               engine squeezes it, a rock or a wall to set off from
//   the links   a crane's jib and cable, a gantry and its strings, drawn from the pivot
//               to the thing every frame
//   the movers  a car, a bus, a train with its wagon, a plane, a goat, a skier, a block,
//               a parcel, a bob: each put every frame where the engine has it
//               (b.pos(t), js/scene/like3d.js), turned the way like3d says (b.face(t))
//
// Nothing here moves anything that the engine moves (rule 4). The two pieces of
// decoration that move — a crane's empty hook swinging back after it lets go, the
// rings on a well's water after the splash — answer no question and claim nothing.
//
// No imports: THREE and the parts come in on c, as for js/render/kits3d.js.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;

/** Value noise in two dimensions, 0..1: smooth, deterministic. */
function noise2(x, y) {
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(h(i, j), h(i + 1, j), ux), lerp(h(i, j + 1), h(i + 1, j + 1), ux), uy);
}

/** The height of a line of points [[x, y], …] (increasing x; a step takes the higher) under x. */
function along(pts, x) {
  if (!pts.length) return 0;
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if (x >= x0 && x <= x1) return x1 - x0 < 1e-9 ? Math.max(y0, y1) : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
}

export function buildCourse(c, plan) {
  const { THREE, P } = c;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const group = (...kids) => { const g = new THREE.Group(); if (kids.length) g.add(...kids); return g; };
  /** A box with rounded edges exactly w × h × d, its middle at the origin (the kit's rounded() grows by its bevel). */
  const rbox = (w, h, d, r = Math.min(w, h, d) * 0.08, mat = P.M.wood) => {
    const b = Math.min(r, d * 0.3, w * 0.3, h * 0.3), bs = b * 0.9, hw = w / 2 - bs, hh = h / 2 - bs, q = Math.max(Math.min(r - bs, hw, hh) * 0.9, 1e-4);
    const sh = new THREE.Shape();
    sh.moveTo(-hw + q, -hh); sh.lineTo(hw - q, -hh); sh.quadraticCurveTo(hw, -hh, hw, -hh + q); sh.lineTo(hw, hh - q); sh.quadraticCurveTo(hw, hh, hw - q, hh);
    sh.lineTo(-hw + q, hh); sh.quadraticCurveTo(-hw, hh, -hw, hh - q); sh.lineTo(-hw, -hh + q); sh.quadraticCurveTo(-hw, -hh, -hw + q, -hh);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(d - 2 * b, 1e-4), bevelEnabled: true, bevelThickness: b, bevelSize: bs, bevelSegments: 3, curveSegments: 4 });
    geo.translate(0, 0, -(d - 2 * b) / 2);
    return mesh(geo, mat);
  };
  const T = c.TEX || {}, tiled = c.tiled || ((t) => t);
  const texOf = (name, rx = 1, ry = 1) => { try { return T[name] ? tiled(T[name](), rx, ry) : null; } catch { return null; } };
  const paint = (color, o = {}) => P.paint(color, o), matt = (color, o = {}) => P.matt(color, o);
  const glass = phys({ color: 0x1b2632, roughness: 0.06, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3 });
  const rubber = P.M.rubber, chrome = P.M.alu, steel = P.M.steel, black = P.M.black;
  const lamp = (color, power = 0.8) => std({ color, emissive: color, emissiveIntensity: power, roughness: 0.3 });
  const water = () => std({ color: 0x2c5f70, roughness: 0.12, metalness: 0.05, envMapIntensity: 1.1, bumpMap: texOf('waves', 0.6, 0.6), bumpScale: 0.25 });
  const rockMat = (snow) => std({ map: texOf('rock', 1, 1), color: snow ? 0x9d9a94 : 0xd9c9b0, roughness: 0.95 });
  const ground = (repeat) => (c.grass ? c.grass(repeat, repeat) : matt(0x6f9a55));
  const things = plan.things || [];
  const byKey = Object.fromEntries(things.map((b) => [b.key, b]));
  const groundAt = (x) => (plan.land ? Math.max(0, along(plan.land.pts, x)) : 0);

  /* ── the land: the course's line, run across ─────────────────────────────── */
  if (plan.land && plan.land.pts.length) {
    const L = plan.land, span = Math.max(plan.span, 20), BIG = 2600;
    const pts = [[L.pts[0][0] - BIG, L.pts[0][1]], ...L.pts, [L.pts[L.pts.length - 1][0] + BIG, L.pts[L.pts.length - 1][1]]].map(([x, y]) => [x, y < 1e-6 ? -0.08 : y]);
    // rows across: close together near the motion, further apart towards the horizon
    const zF = span * 6 + 60, zB = -(span * 30 + 300), zs = [];
    for (let z = zB; z < -40; z += Math.max(8, Math.abs(z) * 0.12)) zs.push(z);
    for (let z = -40; z < 40; z += z > -14 && z < 14 ? 1 : 3) zs.push(z);
    for (let z = 40; z < zF; z += Math.max(8, z * 0.12)) zs.push(z);
    zs.push(zF);
    // rolling ground away from the motion (nothing within 5 m of it moves: there it is the engine's line exactly)
    const A = L.rough || 0;
    const disp = (x, y, z) => {
      const a = A * smooth(5, 60, Math.abs(z)) * smooth(0, 3, y);
      if (a < 1e-6) return [0, 0];
      return [a * 0.25 * (noise2(y * 0.08, z * 0.07) - 0.5), a * (noise2(x * 0.011, z * 0.013) * 0.75 + noise2(x * 0.05, z * 0.05) * 0.25 - 0.5)];
    };
    const geo = { top: { p: [], uv: [], i: [] }, rock: { p: [], uv: [], i: [] } };
    let s0 = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], len = Math.hypot(x1 - x0, y1 - y0);
      if (len < 1e-6) continue;
      const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0) * 1.2, G = steep ? geo.rock : geo.top;
      const n = clamp(Math.ceil(len / Math.max(3, len / 60)), 1, 90), base = G.p.length / 3;
      for (let i = 0; i <= n; i++) {
        const u = i / n, x = lerp(x0, x1, u), y = lerp(y0, y1, u), s = s0 + len * u;
        for (const z of zs) { const [dx, dy] = disp(x, y, z); G.p.push(x + dx, y + dy, z); G.uv.push(z / 8, s / 8); }
      }
      const m = zs.length;
      for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) {
        const a = base + i * m + j, b = a + 1, cc = a + m, d = cc + 1;
        G.i.push(a, b, cc, b, d, cc);
      }
      s0 += len;
    }
    const make = (G, mat) => {
      if (!G.i.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(G.uv, 2));
      g.setIndex(G.i); g.computeVertexNormals();
      c.add(mesh(g, mat));
    };
    make(geo.top, ground(1)); make(geo.rock, rockMat(L.snow));
    // trees on it, off the motion: pines on snow, broad trees on grass
    const n = 70, r = P.rng(17), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), tint = new THREE.Color();
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1, 7).translate(0, 0.5, 0), std({ color: 0x5a4030, roughness: 1 }), n);
    const crowns = new THREE.InstancedMesh(L.snow ? new THREE.ConeGeometry(1, 2.4, 9).translate(0, 1.2, 0) : new THREE.IcosahedronGeometry(1, 2), std({ color: 0xffffff, roughness: 1, flatShading: !L.snow }), n);
    let k = 0;
    for (let i = 0; i < n * 3 && k < n; i++) {
      const x = plan.box.xLo + (r() - 0.3) * span * 4, z = (r() < 0.8 ? -1 : 1) * (14 + r() * span * 1.6), y = along(pts, x);
      if (y < 1 || plan.land.pts.some((p, j) => j && Math.abs(p[0] - x) < 6 && Math.abs(p[1] - plan.land.pts[j - 1][1]) > 3)) continue;   // (on the land, and not on a cliff's face)
      const [dx, dy] = disp(x, y, z), big = (L.snow ? 3.5 : 3) * (0.7 + r() * 0.7);
      trunks.setMatrixAt(k, M4.compose(V.set(x + dx, y + dy - 0.4, z), Q, S.set(1, big * 0.6 + 0.4, 1)));
      crowns.setMatrixAt(k, M4.compose(V.set(x + dx, y + dy + big * (L.snow ? 0.35 : 0.95), z), Q, S.set(big * 0.42, big * (L.snow ? 0.9 : 0.5), big * 0.42)));
      crowns.setColorAt(k, L.snow ? tint.setHSL(0.36 + r() * 0.04, 0.35, 0.16 + r() * 0.06) : tint.setHSL(0.25 + r() * 0.07, 0.45, 0.2 + r() * 0.08));
      k++;
    }
    trunks.count = crowns.count = k; trunks.castShadow = crowns.castShadow = true;
    if (k) c.add(trunks, crowns);
  }

  /* ── a road, a railway ─────────────────────────────────────────────────────── */
  if (plan.road) { const rd = P.road(plan.road.x0, plan.road.x1, plan.span > 200 ? 50 : 10); rd.position.z = plan.road.z; c.add(rd); }
  if (plan.rails) c.add(P.rails(plan.rails.x0, plan.rails.x1));

  /* ── the pieces of the course ──────────────────────────────────────────────── */
  for (const s of plan.shapes || []) {
    if (s.piece === 'ramp' || ((s.piece === 'slope' || s.piece === 'hill') && Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < 25)) incline(s);
    else if (s.piece === 'box') boxPiece(s);
    else if (s.piece === 'well') well(s);
    else if (s.piece === 'gap' && s.is === 'river') { const wm = mesh(new THREE.PlaneGeometry(s.length, 400), water(), false); wm.rotation.x = -Math.PI / 2; wm.position.set(s.from[0] + s.length / 2, s.from[1] - s.depth + 0.25, -120); c.add(wm); }
    else if (s.piece === 'water' && s.from[1] > 0.05) { const wm = mesh(new THREE.PlaneGeometry(s.to[0] - s.from[0], 600), water(), false); wm.rotation.x = -Math.PI / 2; wm.position.set((s.from[0] + s.to[0]) / 2, s.from[1] + 0.02, -200); c.add(wm); }
  }
  for (const sp of plan.springs || []) spring(sp);
  for (const s of plan.supports || []) support(s);

  /* ── the links: a crane's cable, a gantry's strings ───────────────────────── */
  const strings = (plan.links || []).filter((l) => l.kind === 'string' || l.kind === 'rod');
  const small = strings.filter((l) => l.L <= 5), big = strings.filter((l) => l.L > 5);
  if (small.length) gantry(small);
  for (const l of big) crane(l);

  /* ── the movers ────────────────────────────────────────────────────────────── */
  for (const b of things) {
    const f = b.family;
    if (f === 'car') carMover(b);
    else if (f === 'bus' || f === 'lorry') { const v = f === 'bus' ? bus(12, 3, 0xc8302c) : lorry(10, 3.5); vehicle(b, v); }
    else if (f === 'train') train(b);
    else if (f === 'plane') plane(b);
    else if (f === 'creature') creature(b);
    else if (f === 'skier') skier(b);
    else if (f === 'block') blockMover(b);
    else if (f === 'parcel') parcelMover(b);
    else if (f === 'bob') bobMover(b);
  }
  for (const r of plan.riders || []) if (r.spot === 'hand') rider(r);

  // ─────────────────────────────────────────────────────────────────────────────
  // the pieces

  /** A ramp (a kicker of snow, or of timber), or a short incline standing on the ground. */
  function incline(s) {
    const rise = s.to[1] > s.from[1], foot = rise ? s.from : s.to, deg = s.angle;
    const len = Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]);
    const block = things.find((b) => b.family === 'block'), extra = block ? block.side + 0.12 : 0;   // (an incline reaches a little past its top, where a block's back is)
    const ramp = s.piece === 'ramp', depth = ramp ? (plan.snow ? 3.4 : 2.6) : block ? Math.max(1.1, block.side * 4) : 2;
    const mat = plan.snow ? std({ color: 0xf4f7fb, roughness: 0.8, map: texOf('sand', 1.5, 1.5) }) : ramp ? std({ map: texOf('wood', len / 1.2, depth / 1.2), color: 0xcfa577, roughness: 0.7 }) : null;
    const w = P.wedge(len + extra, deg, depth, rise ? 1 : -1, mat); w.position.set(foot[0], foot[1], 0); c.add(w);
    if (ramp && !plan.snow) {
      // its rails and its legs: a timber ramp on a frame
      const a = (deg * Math.PI) / 180, run = len * Math.cos(a), top = len * Math.sin(a);
      for (const z of [-depth / 2 - 0.04, depth / 2 + 0.04]) { const rl = rbox(len, 0.08, 0.08, 0.02, P.M.darkWood); rl.rotation.z = a; rl.position.set(foot[0] + run / 2, foot[1] + top / 2 + 0.06, z); c.add(rl); }
    }
  }

  /** The box of the course: a bus, a lorry, a wall, a table, a building, or a container, its top exactly at the height. */
  function boxPiece(s) {
    const is = String(s.is || 'box').toLowerCase(), L = s.length, H = s.height, x0 = s.from[0], y0 = s.from[1];
    let o;
    if (/bus|coach/.test(is)) o = bus(L, H, 0xc8302c);
    else if (/lorry|truck|van/.test(is)) o = lorry(L, H);
    else if (/wall|fence|hedge/.test(is)) o = wall(L, H);
    else if (/table|desk|bench/.test(is)) o = table(L, H);
    else if (/roof|building|house|platform|shed|garage/.test(is)) o = building(L, H);
    else if (/car/.test(is)) { const cc = P.car(0x2f6fb0); o = { o: cc.o }; }
    else o = container(L, H);
    o.o.position.set(x0 + L / 2, y0, 0); c.add(o.o);
  }

  /** A single-deck bus, L long and H tall, its middle at the origin and its wheels on y = 0; the roof flat at H. */
  function bus(L, H, color) {
    const g = group(), W = 2.55, clr = 0.32, bodyH = H - clr, body = paint(color, { roughness: 0.45, clearcoatRoughness: 0.2 });
    g.add(at(rbox(L, bodyH, W, 0.14, body), 0, clr + bodyH / 2, 0));
    const winLo = H * 0.47, winHi = H - 0.32;
    g.add(at(mesh(new THREE.BoxGeometry(L - 1.0, winHi - winLo, W + 0.02), glass, false), -0.25, (winLo + winHi) / 2, 0));
    for (let x = -L / 2 + 0.75; x < L / 2 - 1.6; x += 1.55) g.add(at(mesh(new THREE.BoxGeometry(0.1, winHi - winLo, W + 0.035), body, false), x, (winLo + winHi) / 2, 0));
    g.add(at(mesh(new THREE.BoxGeometry(L + 0.012, 0.11, W + 0.03), matt(0xf1e8d2, { roughness: 0.5 }), false), 0, winLo - 0.1, 0));            // the cream band
    g.add(at(mesh(new THREE.BoxGeometry(L + 0.012, 0.32, W + 0.022), matt(0x2a2c31, { roughness: 0.6 }), false), 0, clr + 0.16, 0));            // the skirt
    g.add(at(mesh(new THREE.BoxGeometry(0.03, H * 0.6, W - 0.34), glass, false), L / 2 + 0.005, H * 0.6, 0));                                    // the windscreen
    g.add(at(mesh(new THREE.BoxGeometry(0.03, H * 0.26, W - 0.6), glass, false), -L / 2 - 0.005, H * 0.74, 0));                                  // the back window
    // the destination screen, lit
    const dest = c.tex ? c.tex('scene3d-bus-dest', 256, 48, (q, w, h) => { q.fillStyle = '#121212'; q.fillRect(0, 0, w, h); q.fillStyle = '#ffae2c'; q.font = 'bold 34px monospace'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('12  SUVAT', w / 2, h / 2 + 2); }) : null;
    g.add(at(mesh(new THREE.BoxGeometry(0.02, 0.3, W - 0.5), dest ? std({ map: dest, emissive: 0xffffff, emissiveMap: dest, emissiveIntensity: 0.9 }) : lamp(0xffae2c), false), L / 2 + 0.018, H - 0.2, 0));
    // the doors, on the near side
    g.add(at(mesh(new THREE.BoxGeometry(1.0, H * 0.72, 0.02), glass, false), L / 2 - 1.25, clr + H * 0.36, W / 2 + 0.012));
    g.add(at(mesh(new THREE.BoxGeometry(0.03, H * 0.72, 0.03), black, false), L / 2 - 1.25, clr + H * 0.36, W / 2 + 0.025));
    for (const sz of [-1, 1]) {
      g.add(at(mesh(new THREE.BoxGeometry(0.04, 0.14, 0.34), lamp(0xfff4d6, 0.7), false), L / 2 + 0.02, 0.72, sz * (W / 2 - 0.3)));
      g.add(at(mesh(new THREE.BoxGeometry(0.04, 0.24, 0.16), lamp(0x9a1010, 0.6), false), -L / 2 - 0.02, 0.9, sz * (W / 2 - 0.2)));
      const arm = mesh(new THREE.BoxGeometry(0.4, 0.04, 0.04), black); arm.position.set(L / 2 + 0.15, H * 0.72, sz * (W / 2 + 0.12)); g.add(arm);
      g.add(at(mesh(new THREE.BoxGeometry(0.06, 0.32, 0.18), black), L / 2 + 0.33, H * 0.66, sz * (W / 2 + 0.2)));
    }
    const wheels = wheelSet(g, [L / 2 - 2.5, -L / 2 + 3.1], 0.5, W, 0.3);
    return { o: g, wheels, r: 0.5, L, H };
  }

  /** A box-van lorry, L long and H tall: its cab at the front, a deflector bringing the cab up flush to H. */
  function lorry(L, H) {
    const g = group(), W = 2.5, cab = Math.min(2.4, L * 0.24), boxL = L - cab - 0.15, floor = 1.05;
    const bodyM = paint(0xf3f1ea, { roughness: 0.5, clearcoat: 0.4 }), cabM = paint(0x2f5f9c);
    g.add(at(rbox(boxL, H - floor, W, 0.06, bodyM), -L / 2 + boxL / 2, floor + (H - floor) / 2, 0));
    g.add(at(mesh(new THREE.BoxGeometry(boxL + 0.01, 0.34, W + 0.012), cabM, false), -L / 2 + boxL / 2, floor + 0.5, 0));
    for (let x = -L / 2 + 0.6; x < -L / 2 + boxL - 0.3; x += 1.2) g.add(at(mesh(new THREE.BoxGeometry(0.05, H - floor - 0.1, W + 0.02), matt(0xd8d6ce), false), x, floor + (H - floor) / 2, 0));
    const ch = Math.min(H - 0.45, 2.8);
    g.add(at(rbox(cab, ch - 0.5, W, 0.16, cabM), L / 2 - cab / 2, 0.5 + (ch - 0.5) / 2, 0));
    if (H - ch > 0.05) g.add(at(rbox(cab * 0.86, H - ch + 0.04, W - 0.2, 0.1, cabM), L / 2 - cab / 2 - cab * 0.07, ch + (H - ch) / 2 - 0.02, 0));
    g.add(at(mesh(new THREE.BoxGeometry(0.03, ch * 0.32, W - 0.3), glass, false), L / 2 + 0.005, ch * 0.75, 0));
    for (const sz of [-1, 1]) g.add(at(mesh(new THREE.BoxGeometry(cab * 0.5, ch * 0.28, 0.02), glass, false), L / 2 - cab * 0.38, ch * 0.74, sz * (W / 2 + 0.005)));
    g.add(at(mesh(new THREE.BoxGeometry(L - 0.2, 0.24, 1.1), black), 0, 0.62, 0));                                  // the chassis
    for (const sz of [-1, 1]) g.add(at(mesh(new THREE.BoxGeometry(0.04, 0.14, 0.3), lamp(0xfff4d6, 0.7), false), L / 2 + 0.02, 0.85, sz * (W / 2 - 0.32)));
    const wheels = wheelSet(g, [L / 2 - cab / 2, -L / 2 + 1.6, -L / 2 + 2.95], 0.52, W, 0.32);
    return { o: g, wheels, r: 0.52, L, H };
  }

  /** Wheels on axles at xs: tyre, hub, and a dark arch behind each. Returned to be spun. */
  function wheelSet(g, xs, R, W, tw) {
    const out = [], arch = matt(0x141518, { side: THREE.DoubleSide });
    for (const x of xs) for (const sz of [-1, 1]) {
      const w = group(); w.position.set(x, R, sz * (W / 2 - tw / 2 + 0.02));
      const t = mesh(new THREE.CylinderGeometry(R, R, tw, 30), rubber); t.rotation.x = Math.PI / 2; w.add(t);
      const h = mesh(new THREE.CylinderGeometry(R * 0.58, R * 0.58, tw + 0.01, 18), chrome); h.rotation.x = Math.PI / 2; w.add(h);
      for (let i = 0; i < 6; i++) { const nut = mesh(new THREE.CylinderGeometry(R * 0.05, R * 0.05, tw + 0.03, 6), black, false); nut.rotation.x = Math.PI / 2; nut.position.set(Math.cos(i) * R * 0.32, Math.sin(i) * R * 0.32, 0); w.add(nut); }
      g.add(w); out.push(w);
      const a = mesh(new THREE.CircleGeometry(R * 1.14, 28, 0, Math.PI), arch, false); a.position.set(x, R, sz * (W / 2 + 0.006)); if (sz < 0) a.rotation.y = Math.PI; g.add(a);
    }
    return out;
  }

  /** A wall of brick, L thick along the motion and H tall, with a coping. */
  function wall(L, H) {
    const g = group(), Wd = 8, brick = std({ map: texOf('stone', Math.max(1, Wd / 1.2), Math.max(1, H / 0.6)), color: 0xc07a5a, roughness: 0.92 });
    g.add(at(mesh(new THREE.BoxGeometry(L, H - 0.08, Wd), brick), 0, (H - 0.08) / 2, -Wd / 2 + 1.5));
    g.add(at(rbox(L + 0.08, 0.08, Wd + 0.04, 0.02, P.M.concrete), 0, H - 0.04, -Wd / 2 + 1.5));
    return { o: g };
  }
  /** A table, L long and H high, its top at H. */
  function table(L, H) {
    const g = group(), th = Math.min(0.06, H * 0.06);
    g.add(at(rbox(L, th, Math.max(0.8, L * 0.5), 0.01, P.M.oak), 0, H - th / 2, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(rbox(0.07, H - th, 0.07, 0.01, P.M.darkWood), sx * (L / 2 - 0.08), (H - th) / 2, sz * (Math.max(0.8, L * 0.5) / 2 - 0.08)));
    return { o: g };
  }
  /** A low building: concrete and glass, its flat roof at H. */
  function building(L, H) {
    const g = group(), D = Math.max(8, L * 0.8);
    const win = c.tex ? c.tex('scene3d-windows', 256, 256, (q, w, h) => { q.fillStyle = '#cfc9bd'; q.fillRect(0, 0, w, h); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const gr = q.createLinearGradient(0, y * 128 + 30, 0, y * 128 + 100); gr.addColorStop(0, '#3b4a5c'); gr.addColorStop(1, '#22303f'); q.fillStyle = gr; q.fillRect(x * 128 + 16, y * 128 + 30, 96, 70); } }) : null;
    const m = win ? std({ map: tiled(win, Math.max(1, Math.round(D / 3.5)), Math.max(1, Math.round(H / 3.2))), roughness: 0.6 }) : P.M.concrete;
    g.add(at(mesh(new THREE.BoxGeometry(L, H, D), m), 0, H / 2, -D / 2 + 1.4));
    g.add(at(rbox(L + 0.2, 0.25, D + 0.2, 0.04, P.M.concrete), 0, H - 0.125, -D / 2 + 1.4));
    return { o: g };
  }
  /** A steel shipping container, L long and H tall: ribbed sides, painted. */
  function container(L, H) {
    const g = group(), W = 2.44, m = paint(0x2f6f9a, { clearcoat: 0.2, roughness: 0.55, metalness: 0.3 });
    g.add(at(mesh(new THREE.BoxGeometry(L, H, W), m), 0, H / 2, 0));
    const n = Math.floor(L / 0.28), rib = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, H - 0.2, W + 0.04), m, n), M4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) rib.setMatrixAt(i, M4.makeTranslation(-L / 2 + 0.25 + (i * (L - 0.5)) / Math.max(n - 1, 1), H / 2, 0));
    rib.castShadow = true; g.add(rib);
    for (const sx of [-1, 1]) g.add(at(mesh(new THREE.BoxGeometry(0.12, H, W + 0.08), matt(0x1f4a68)), sx * (L / 2 - 0.06), H / 2, 0));
    return { o: g };
  }

  /** A well, cut through along the motion: the ground at its lip behind the cut, the cut face of the earth, half the shaft, the water. */
  function well(s) {
    const R = s.width / 2, xc = s.from[0] + R, lip = s.from[1], yW = lip - s.depth, X = 2400, Z = 2400;
    const bottom = yW - Math.max(10, s.depth * 0.5);
    // the ground behind the cut, with a half-round bite where the shaft is
    const sh = new THREE.Shape(); sh.moveTo(-X, 0); sh.lineTo(-R, 0); sh.absarc(0, 0, R, Math.PI, 0, true); sh.lineTo(X, 0); sh.lineTo(X, Z); sh.lineTo(-X, Z); sh.closePath();
    const top = mesh(new THREE.ShapeGeometry(sh, 32), ground(0.125), false); top.rotation.x = -Math.PI / 2; top.position.set(xc, lip, 0); c.add(top);
    // the cut face: the earth in its layers, the shaft's half-round notch open in it
    const soil = c.tex ? c.tex('scene3d-strata', 256, 1024, (q, w, h) => {
      const bands = [[0, 0.02, '#4a3524'], [0.02, 0.09, '#7a5a3c'], [0.09, 0.22, '#a27a52'], [0.22, 0.3, '#8f8a7c'], [0.3, 0.52, '#b9a27c'], [0.52, 0.56, '#6e6a62'], [0.56, 0.8, '#a9967a'], [0.8, 1, '#8a8478']];
      for (const [a, b, col] of bands) { q.fillStyle = col; q.fillRect(0, a * h, w, (b - a) * h + 1); }
      let sd = 5; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 2600; i++) { const v = rnd() < 0.5 ? 255 : 0; q.fillStyle = `rgba(${v},${v},${v},${0.05 + rnd() * 0.1})`; q.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 2); }
      for (let i = 0; i < 160; i++) { const y = (0.08 + rnd() * 0.9) * h, r = 1.5 + rnd() * 5; q.fillStyle = `rgba(${90 + rnd() * 60 | 0},${80 + rnd() * 50 | 0},${70 + rnd() * 40 | 0},0.85)`; q.beginPath(); q.ellipse(rnd() * w, y, r * 1.4, r, rnd() * 3, 0, 7); q.fill(); }
      q.strokeStyle = 'rgba(30,22,14,0.35)'; for (let i = 0; i < 26; i++) { const y = rnd() * h; q.lineWidth = 1 + rnd() * 2; q.beginPath(); q.moveTo(0, y); for (let x = 0; x <= w; x += 32) q.lineTo(x, y + (rnd() - 0.5) * 8); q.stroke(); }
    }) : null;
    const cut = new THREE.Shape(); cut.moveTo(-X, bottom - lip); cut.lineTo(X, bottom - lip); cut.lineTo(X, 0); cut.lineTo(R, 0); cut.lineTo(R, yW - lip - 0.6); cut.lineTo(-R, yW - lip - 0.6); cut.lineTo(-R, 0); cut.lineTo(-X, 0); cut.closePath();
    let sm = matt(0x9a8266, { roughness: 0.97 });
    if (soil) { const t = tiled(soil, 1 / 12, 1 / 48); t.offset.set(0, 0); sm = std({ map: t, roughness: 0.97 }); }
    c.add(at(mesh(new THREE.ShapeGeometry(cut), sm, false), xc, lip, 0));
    // the shaft's back half, lined with stone, darker as it goes down
    const deep = s.depth + 0.6, shaft = new THREE.CylinderGeometry(R, R, deep, 40, 24, true, Math.PI / 2, Math.PI), sp = shaft.attributes.position, col = [];
    for (let i = 0; i < sp.count; i++) { const u = (sp.getY(i) + deep / 2) / deep, v = 0.28 + 0.72 * Math.pow(u, 0.6); col.push(v, v, v); }
    shaft.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    c.add(at(mesh(shaft, std({ map: texOf('stone', 4, deep / 1.2), color: 0xc8c0b0, roughness: 0.92, side: THREE.DoubleSide, vertexColors: true })), xc, yW - 0.6 + deep / 2, 0));
    // the water: its surface, and its depth seen in the cut
    const wm = water(), surf = mesh(new THREE.CircleGeometry(R, 40, 0, Math.PI), wm, false); surf.rotation.x = -Math.PI / 2; surf.position.set(xc, yW + 0.002, 0); c.add(surf);
    c.add(at(mesh(new THREE.PlaneGeometry(2 * R, 0.6), std({ color: 0x1e4a58, roughness: 0.2, transparent: true, opacity: 0.85 }), false), xc, yW - 0.3, 0.002));
    // rings on it once the stone is in
    const tLand = (plan.landings || []).find((e) => e.on && String(e.on).startsWith(`${s.id}.`))?.t;
    if (fin(tLand)) {
      const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xe8f4f8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(xc, yW + 0.01, 0); c.add(m); return m; });
      c.live((t, done, now) => rings.forEach((m, i) => {
        const age = t >= tLand - 1e-6 ? (done ? ((now / 1000) % 1.8) : t - tLand) - i * 0.3 : -1;
        m.visible = age > 0; if (!m.visible) return;
        const rr = Math.min(R * 0.97, 0.08 + age * 0.9); m.scale.setScalar(rr); m.material.opacity = 0.55 * (1 - rr / R);
      }));
    }
    // the well head: half a ring of stone, its coping, a winch under a little roof, a bucket on the rim
    const Ro = R + 0.32, ring = (ri, ro, h) => { const q = new THREE.Shape(); q.moveTo(ro, 0); q.absarc(0, 0, ro, 0, Math.PI, false); q.lineTo(-ri, 0); q.absarc(0, 0, ri, Math.PI, 0, true); q.closePath(); const gq = new THREE.ExtrudeGeometry(q, { depth: h, bevelEnabled: false, curveSegments: 28 }); gq.rotateX(-Math.PI / 2); return gq; };
    c.add(at(mesh(ring(R, Ro, 0.72), std({ map: texOf('stone', 1.4, 1.4), color: 0xd2c8b6, roughness: 0.9 })), xc, lip, 0));
    c.add(at(mesh(ring(R - 0.04, Ro + 0.07, 0.1), P.M.concrete), xc, lip + 0.72, 0));
    const wood = P.M.darkWood, pz = -0.3;
    for (const sx of [-1, 1]) c.add(at(rbox(0.14, 2.5, 0.14, 0.02, wood), xc + sx * (Ro + 0.16), lip + 1.25, pz));
    const drum = mesh(new THREE.CylinderGeometry(0.11, 0.11, 2 * Ro + 0.2, 16), wood); drum.rotation.z = Math.PI / 2; drum.position.set(xc, lip + 1.85, pz); c.add(drum);
    const crank = rbox(0.05, 0.36, 0.05, 0.01, P.M.steel); crank.position.set(xc + Ro + 0.3, lip + 1.72, pz + 0.04); c.add(crank);
    for (const sz of [-1, 1]) { const rf = rbox(2 * Ro + 0.9, 0.05, 0.95, 0.01, std({ map: texOf('wood', 3, 1), color: 0x8a5a34, roughness: 0.8 })); rf.rotation.x = sz * 0.55; rf.position.set(xc, lip + 2.62 - 0.2, pz + sz * 0.4); c.add(rf); }
    const bx = xc - 0.82, bz = -0.5, bucket = group(mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.26, 18, 1, true), std({ map: texOf('wood', 2, 1), color: 0x9a6a3c, roughness: 0.8, side: THREE.DoubleSide })), at(mesh(new THREE.CircleGeometry(0.12, 18), wood), 0, -0.12, 0));
    bucket.children[1].rotation.x = -Math.PI / 2; const hoop = mesh(new THREE.TorusGeometry(0.15, 0.008, 6, 20, Math.PI), steel); hoop.position.y = 0.13; bucket.add(hoop);
    bucket.position.set(bx, lip + 0.82 + 0.13, bz); c.add(bucket);
    const rope = P.cord(0.012); rope.set({ x: bx, y: lip + 1.1, z: bz }, { x: bx + 0.1, y: lip + 1.74, z: pz }); c.add(rope.o);
    // the country round it, behind the cut
    const country = P.country(xc, Math.max(plan.span, 30), { back: 10, trees: 26, seed: 9 }); country.position.y = lip; c.add(country);
  }

  /** A spring fixed to a wall: a real coil, squeezed as the engine squeezes it; a smooth floor up to it. */
  function spring(sp) {
    const x0 = sp.contact[0], y0 = sp.contact[1], L0 = sp.len0, R = sp.coilR, wire = R * 0.12, turns = Math.max(7, Math.round(L0 / (R * 0.9))), ay = sp.axisY;
    const floor = (plan.surfaces || []).find((q) => q.id === `${plan.shapes.find((s) => s.piece === 'spring')?.id || 'spring'}.floor`);
    if (floor) { const x2 = Math.min(floor.x2, x0 + L0 + 0.45); const f = mesh(new THREE.PlaneGeometry(x2 - floor.x1, 1.6), std({ color: 0x9aa2a8, roughness: 0.35, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 }), false); f.rotation.x = -Math.PI / 2; f.position.set((floor.x1 + x2) / 2, y0 + 0.004, 0); c.add(f); }
    // the wall it is fixed to
    c.add(at(rbox(0.45, Math.max(1.3, ay * 2 + 0.6), 2, 0.03, P.M.concrete), x0 + L0 + 0.225 + 0.02, y0 + Math.max(1.3, ay * 2 + 0.6) / 2, 0));
    c.add(at(mesh(new THREE.BoxGeometry(0.03, R * 2.6, R * 2.6), steel), x0 + L0 + 0.005, y0 + ay, 0));
    const coilMat = std({ color: 0x8e979f, roughness: 0.3, metalness: 0.95 });
    class Helix extends THREE.Curve { constructor(a, b) { super(); this.a = a; this.b = b; } getPoint(u, out = new THREE.Vector3()) { const q = u * turns * Math.PI * 2; return out.set(lerp(this.a, this.b, u), y0 + ay + R * Math.cos(q), R * Math.sin(q)); } }
    const coil = mesh(new THREE.BufferGeometry(), coilMat); c.add(coil);
    const plate = mesh(new THREE.CylinderGeometry(R * 1.2, R * 1.2, 0.035, 28), steel); plate.rotation.z = Math.PI / 2; c.add(plate);
    let last = -1;
    const set = (comp) => {
      if (Math.abs(comp - last) < 5e-4) return; last = comp;
      const a = x0 + comp + 0.02;
      coil.geometry.dispose(); coil.geometry = new THREE.TubeGeometry(new Helix(a, x0 + L0), turns * 22, wire, 8, false);
      plate.position.set(x0 + comp + 0.018, y0 + ay, 0);
    };
    set(0); c.live((t) => set(sp.compression(t)));
  }

  /** What a thing sets off from when nothing in the course is under it: a rock, or a low wall. */
  function support(s) {
    if (s.kind === 'thrower') return;   // (the stage's own person: js/render/world3d.js)
    const h = s.top - s.y, len = (s.len || 0.9) * 0.95 + 0.45;
    if (s.kind === 'rock') {
      const geo = new THREE.IcosahedronGeometry(1, 3), q = geo.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const n = 1 + 0.16 * (noise2(v.x * 2.1 + 3, v.z * 2.3) - 0.5) + 0.08 * (noise2(v.y * 4, v.x * 4) - 0.5); q.setXYZ(i, v.x * n, v.y * n, v.z * n); }
      // its top flattened where the feet go, and its foot sunk a little into the ground
      for (let i = 0; i < q.count; i++) { const y = q.getY(i); q.setY(i, Math.min(y, 0.72)); }
      geo.computeVertexNormals(); geo.computeBoundingBox();
      const bb = geo.boundingBox, sy = (h + 0.12) / (bb.max.y - bb.min.y);
      const m = mesh(geo, rockMat(false)); m.scale.set(len / (bb.max.x - bb.min.x), sy, 1.4 / (bb.max.z - bb.min.z)); m.position.set(s.x - 0.12 - ((bb.min.x + bb.max.x) / 2) * m.scale.x, s.top - bb.max.y * sy, 0);
      c.add(m);
    } else c.add(at(rbox(len, h, 1.2, 0.03, std({ map: texOf('stone', len / 0.9, h / 0.45), color: 0xb87656, roughness: 0.92 })), s.x - len / 2 + 0.2, s.y + h / 2, 0));
  }

  /** Strings or rods from a gantry: two uprights standing on the floor, a bar across, a clamp at each pivot. */
  function gantry(ls) {
    const xs = [], top = Math.max(...ls.map((l) => l.pivot[1])), base = groundAt(ls[0].pivot[0]);
    for (const l of ls) for (const k of l.holds) { const b = byKey[k]; if (!b) continue; for (let i = 0; i <= 60; i++) xs.push(b.pos((plan.tMax * i) / 60).x); }
    for (const l of ls) xs.push(l.pivot[0] - l.L * 0.2, l.pivot[0] + l.L * 0.2);
    const x0 = Math.min(...xs) - 0.4, x1 = Math.max(...xs) + 0.4, zf = 0, bar = 0.018;
    const barM = mesh(new THREE.CylinderGeometry(bar, bar, x1 - x0 + 0.1, 16), steel); barM.rotation.z = Math.PI / 2; barM.position.set((x0 + x1) / 2, top + 0.045, zf); c.add(barM);
    for (const x of [x0, x1]) {
      c.add(at(mesh(new THREE.CylinderGeometry(0.016, 0.016, top + 0.08 - base, 14), steel), x, base + (top + 0.08 - base) / 2, zf));
      c.add(at(rbox(0.06, 0.06, 0.06, 0.01, black), x, top + 0.045, zf));
      c.add(at(rbox(0.22, 0.035, 0.5, 0.01, black), x, base + 0.0175, zf));
    }
    for (const l of ls) {
      c.add(at(rbox(0.05, 0.05, 0.045, 0.008, black), l.pivot[0], top + 0.045, zf));
      const hook = mesh(new THREE.TorusGeometry(0.008, 0.0025, 6, 14), P.M.brass); hook.position.set(l.pivot[0], l.pivot[1] + 0.008, l.pivot[2] || 0); c.add(hook);
      const cd = P.cord(l.kind === 'rod' ? 0.004 : 0.0018, l.kind === 'rod' ? steel : P.M.cord); c.add(cd.o);
      const k = l.holds[0], b = byKey[k];
      if (!b) continue;
      const r = b.radius || 0.05;
      c.live((t) => { const p = b.pos(t), ux = l.pivot[0] - p.x, uy = l.pivot[1] - p.y, d = Math.hypot(ux, uy) || 1; cd.set({ x: l.pivot[0], y: l.pivot[1], z: p.z }, { x: p.x + (ux / d) * r * 1.1, y: p.y + (uy / d) * r * 1.1, z: p.z }); });
    }
  }

  /** A tower crane on the high ground beside the pivot: lattice mast, jib out over the pivot, trolley, cable to what it holds. */
  function crane(l) {
    const P0 = l.pivot, k = l.holds[0], b = byKey[k], gy = plan.groundY || groundAt, left = gy(P0[0] - 8), right = gy(P0[0] + 8), side = left >= right ? -1 : 1, xm = P0[0] + side * 7, zm = -6.5;
    const yb = side < 0 ? left : right, jibY = P0[1] + 0.75, yTop = jibY + 1.6;
    const yellow = paint(0xf2b42a, { roughness: 0.5, clearcoat: 0.3 }), grey = matt(0x6a6e74, { roughness: 0.6, metalness: 0.4 });
    // a lattice of thin members between points: one instanced mesh
    const members = [];
    const member = (a, bq, th = 0.08) => members.push([a, bq, th]);
    const S = 1.6, h = yTop - yb - 0.6;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u * S / 2, v * S / 2]);
    for (const [u, v] of corners) member([xm + u, yb + 0.6, zm + v], [xm + u, yTop, zm + v], 0.14);
    const bays = Math.max(2, Math.round(h / S));
    for (let i = 0; i <= bays; i++) {
      const y = yb + 0.6 + (h * i) / bays, y2 = yb + 0.6 + (h * (i + 1)) / bays;
      for (let j = 0; j < 4; j++) { const [u, v] = corners[j], [u2, v2] = corners[(j + 1) % 4]; member([xm + u, y, zm + v], [xm + u2, y, zm + v2]); if (i < bays) member([xm + u, y, zm + v], [xm + u2, y2, zm + v2]); }
    }
    // the jib towards the pivot and beyond it, the counter-jib behind
    const dx = P0[0] - xm, dz = (P0[2] || 0) - zm, dl = Math.hypot(dx, dz), ex = dx / dl, ez = dz / dl, nx = -ez, nz = ex;
    const jl = dl + 4.5, cl = 7.5, jw = 0.7, jh = 1.3;
    const J = (s, w, y) => [xm + ex * s + nx * w, y, zm + ez * s + nz * w];
    const jb = Math.max(2, Math.round(jl / 1.6));
    for (let i = 0; i < jb; i++) {
      const s0 = (jl * i) / jb, s1 = (jl * (i + 1)) / jb;
      member(J(s0, -jw, jibY), J(s1, -jw, jibY)); member(J(s0, jw, jibY), J(s1, jw, jibY)); member(J(s0, 0, jibY + jh * (1 - 0.5 * s0 / jl)), J(s1, 0, jibY + jh * (1 - 0.5 * s1 / jl)));
      member(J(s0, -jw, jibY), J(s0, jw, jibY), 0.06); member(J(s0, -jw, jibY), J(s1, 0, jibY + jh * (1 - 0.5 * s1 / jl)), 0.06); member(J(s0, jw, jibY), J(s1, 0, jibY + jh * (1 - 0.5 * s1 / jl)), 0.06);
    }
    for (let i = 0; i < 4; i++) { const s0 = (-cl * i) / 4, s1 = (-cl * (i + 1)) / 4; member(J(s0, -jw, jibY), J(s1, -jw, jibY)); member(J(s0, jw, jibY), J(s1, jw, jibY)); member(J(s1, -jw, jibY), J(s1, jw, jibY), 0.06); member(J(s0, -jw, jibY), J(s1, jw, jibY), 0.06); }
    // the cat head and its ties
    const apex = [xm, yTop + 5.2, zm];
    for (const [u, v] of corners) member([xm + u * 0.5, yTop + 0.5, zm + v * 0.5], apex, 0.12);
    member(apex, J(jl * 0.62, 0, jibY + jh * 0.69), 0.05); member(apex, J(-cl, 0, jibY + 0.4), 0.05);
    const geo = new THREE.BoxGeometry(1, 1, 1), lat = new THREE.InstancedMesh(geo, yellow, members.length), M4 = new THREE.Matrix4(), Qn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), Sc = new THREE.Vector3(), Pm = new THREE.Vector3();
    members.forEach(([a, q, th], i) => { d.set(q[0] - a[0], q[1] - a[1], q[2] - a[2]); const len = d.length(); Qn.setFromUnitVectors(up, d.normalize()); lat.setMatrixAt(i, M4.compose(Pm.set((a[0] + q[0]) / 2, (a[1] + q[1]) / 2, (a[2] + q[2]) / 2), Qn, Sc.set(th, len, th))); });
    lat.castShadow = true; lat.receiveShadow = true; c.add(lat);
    // its footing, the slewing ring, the driver's cab, the counterweights
    c.add(at(rbox(4, 0.8, 4, 0.05, P.M.concrete), xm, yb + 0.3, zm));
    c.add(at(rbox(2.2, 0.7, 2.2, 0.06, grey), xm, yTop + 0.35, zm));
    const cab = group(at(rbox(1.7, 1.9, 1.5, 0.12, yellow), 0, 0, 0), at(mesh(new THREE.BoxGeometry(0.04, 1.1, 1.2), glass, false), 0.86, 0.2, 0));
    cab.position.set(...J(1.6, -jw - 0.9, jibY - 0.4)); cab.rotation.y = -Math.atan2(ez, ex); c.add(cab);
    for (let i = 0; i < 3; i++) c.add(at(rbox(1.4, 1.6, 1.8, 0.04, P.M.concrete), ...J(-cl + 0.8 + i * 1.45, 0, jibY - 0.6)));
    // the trolley over the pivot, its sheaves; the cable from there to the hook
    const tro = rbox(1.4, 0.45, 1.3, 0.05, grey); tro.position.set(P0[0], jibY - 0.12, P0[2] || 0); tro.rotation.y = -Math.atan2(ez, ex); c.add(tro);
    const cable = P.cord(0.025, black); c.add(cable.o);
    const hook = group(at(rbox(0.42, 0.55, 0.3, 0.05, yellow), 0, -0.28, 0), at(mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 18, Math.PI * 1.4), steel), 0, -0.68, 0));
    c.add(hook);
    if (!b) return;
    const attach = b.hang || 2.2, rel = plan.events.find((e) => e.body === k && e.kind === 'released'), Lc = l.L - attach;
    let th0 = 0;
    if (rel) { const q = b.pos(rel.t); th0 = Math.atan2(q.x - P0[0], P0[1] - q.y); }
    c.live((t) => {
      let ex2, ey2, ez2;
      if (!rel || t < rel.t) {
        // held: the cable runs to the lifting frame on what it holds
        const p = b.pos(t), ux = P0[0] - p.x, uy = P0[1] - p.y, dd = Math.hypot(ux, uy) || 1;
        ex2 = p.x + (ux / dd) * attach; ey2 = p.y + (uy / dd) * attach; ez2 = p.z;
      } else {
        // let go: the empty hook swings back under the trolley (decoration: the question is about the car)
        const u = t - rel.t, th = th0 * Math.cos(Math.sqrt((plan.g || 9.8) / Math.max(Lc, 1)) * u) * Math.exp(-u / 2.5);
        ex2 = P0[0] + Lc * Math.sin(th); ey2 = P0[1] - Lc * Math.cos(th); ez2 = P0[2] || 0;
      }
      cable.set({ x: P0[0], y: P0[1], z: P0[2] || 0 }, { x: ex2, y: ey2 + 0.05, z: ez2 });
      hook.position.set(ex2, ey2 + 0.75, ez2); hook.rotation.z = Math.atan2(ex2 - P0[0], P0[1] - ey2);
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // the movers: each put where the engine has it, every frame

  /** Turn g to face f = b.face(t): which way along x, and its nose up by rz. */
  function turn(g, f) { g.rotation.set(0, f.dir < 0 ? Math.PI : 0, f.rz || 0); }

  /** A car: the kit's saloon. Hung from a crane it carries a lifting frame, and swings with its cable. */
  function carMover(b) {
    const cc = P.car(b.second ? 0x2f6fb0 : 0xb8322c), g = group(cc.o);
    const hung = b.segs.some((s) => s.kind === 'swing');
    if (hung) {
      // a lifting frame: a spreader over the roof, straps down to the wheels, a ring for the hook
      const fy = 2.0, yel = paint(0xf2b42a), strap = matt(0x2a3a58);
      cc.o.add(at(rbox(3.2, 0.1, 0.1, 0.02, yel), 0, fy, 0));
      for (const x of [-1.37, 1.37]) {
        cc.o.add(at(rbox(0.1, 0.1, 2.2, 0.02, yel), x, fy, 0));
        for (const z of [-1.04, 1.04]) cc.o.add(at(mesh(new THREE.BoxGeometry(0.06, fy - 0.33, 0.015), strap), x, (fy + 0.33) / 2, z));
      }
      cc.o.add(at(mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 18), steel), 0, fy + 0.15, 0));
      b.hang = fy + 0.2;
    }
    c.add(g);
    c.live((t) => {
      const p = b.pos(t), f = b.face(t);
      g.position.set(p.x, p.y, p.z); turn(g, f);
      for (const w of cc.wheels) w.rotation.z = -(f.dir < 0 ? -p.x : p.x) / cc.r;
    });
  }

  /** A bus or a lorry that moves: put where the engine has it. */
  function vehicle(b, v) {
    c.add(v.o);
    c.live((t) => { const p = b.pos(t), f = b.face(t); v.o.position.set(p.x, p.y, p.z); turn(v.o, f); for (const w of v.wheels) w.rotation.z = -p.x / v.r; });
  }

  /** A train: an open wagon (its floor 1.2 m up, where the one who rides it stands), a locomotive ahead, a wagon behind. */
  function train(b) {
    const g = group(), F = 1.2, R = 0.26, rail = 0.572, len = 14;
    const flat = (x, color, load) => {
      const w = group(); w.position.x = x;
      w.add(at(rbox(len, 0.08, 2.7, 0.015, std({ map: texOf('wood', len / 1.6, 2), color: 0xa98a64, roughness: 0.8 })), 0, F - 0.04, 0));
      w.add(at(mesh(new THREE.BoxGeometry(len - 0.4, 0.22, 2.2), black), 0, F - 0.19, 0));
      for (const sz of [-1, 1]) w.add(at(mesh(new THREE.BoxGeometry(len, 0.24, 0.12), paint(color, { clearcoat: 0.2, roughness: 0.6 })), 0, F - 0.13, sz * 1.34));
      for (const bx of [-len / 2 + 2.4, len / 2 - 2.4]) {
        w.add(at(mesh(new THREE.BoxGeometry(2.6, 0.24, 1.9), black), bx, rail + R + 0.02, 0));
        for (const ax of [-0.85, 0.85]) for (const sz of [-1, 1]) { const wh = mesh(new THREE.CylinderGeometry(R, R, 0.12, 22), P.M.satin); wh.rotation.x = Math.PI / 2; wh.position.set(bx + ax, rail + R, sz * 0.7175); w.add(wh); }
      }
      for (const sx of [-1, 1]) w.add(at(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.4, 14), P.M.satin), sx * (len / 2 + 0.2), F - 0.2, 0).rotateZ(Math.PI / 2));
      if (load) load(w);
      return w;
    };
    // the wagon it rides on: low sides, stanchions, a few crates at the far end, clear where the thrower stands
    g.add(flat(0, 0x7a2e24, (w) => {
      const side = std({ map: texOf('wood', 6, 1), color: 0x8a5a34, roughness: 0.75 });
      for (const sz of [-1, 1]) w.add(at(rbox(len, 0.42, 0.06, 0.01, side), 0, F + 0.21, sz * 1.31));
      for (const sx of [-1, 1]) w.add(at(rbox(0.06, 0.42, 2.6, 0.01, side), sx * (len / 2 - 0.03), F + 0.21, 0));
      for (let x = -len / 2 + 0.6; x <= len / 2 - 0.5; x += 2.2) for (const sz of [-1, 1]) w.add(at(rbox(0.08, 1.0, 0.08, 0.01, P.M.satin), x, F + 0.5, sz * 1.37));
      for (const [x, z, s] of [[5.2, -0.6, 0.9], [5.4, 0.5, 0.75], [4.2, -0.5, 0.7], [5.3, -0.55, 0.6]]) { const cr = P.block(s, s, s, 'parcel'); cr.position.set(x, F + (x === 5.3 ? 0.9 : 0), z); w.add(cr); }
    }));
    g.add(flat(-(len + 0.9), 0x2c4a6e, (w) => { const ct = container(len - 1.6, 2.6); ct.o.position.set(0, F, 0); w.add(ct.o); }));
    // the locomotive
    const loco = group(), lL = 17, body = paint(0x1f5f4a, { roughness: 0.4 }), yel = paint(0xf2c230);
    loco.add(at(mesh(new THREE.BoxGeometry(lL - 0.6, 0.3, 2.4), black), 0, F - 0.15, 0));
    loco.add(at(rbox(lL, 2.9, 2.8, 0.22, body), 0, F + 1.45, 0));
    loco.add(at(mesh(new THREE.BoxGeometry(0.06, 1.2, 2.84), yel, false), lL / 2 - 0.02, F + 0.75, 0));
    loco.add(at(mesh(new THREE.BoxGeometry(0.03, 0.8, 2.2), glass, false), lL / 2 + 0.01, F + 2.15, 0));
    for (const sz of [-1, 1]) {
      loco.add(at(mesh(new THREE.BoxGeometry(lL - 0.4, 0.16, 0.02), yel, false), 0, F + 0.65, sz * 1.405));
      loco.add(at(mesh(new THREE.BoxGeometry(1.0, 0.7, 0.02), glass, false), lL / 2 - 1.1, F + 2.15, sz * 1.405));
      for (let x = -lL / 2 + 2; x < lL / 2 - 3; x += 1.3) loco.add(at(mesh(new THREE.BoxGeometry(0.9, 0.5, 0.02), matt(0x163d30), false), x, F + 2.2, sz * 1.405));
      loco.add(at(mesh(new THREE.BoxGeometry(0.04, 0.16, 0.26), lamp(0xfff2cc, 1.2), false), lL / 2 + 0.03, F + 0.45, sz * 0.85));
    }
    for (const bx of [-lL / 2 + 3, lL / 2 - 3]) {
      loco.add(at(mesh(new THREE.BoxGeometry(3.4, 0.4, 2.0), black), bx, rail + R + 0.05, 0));
      for (const ax of [-1.1, 0, 1.1]) for (const sz of [-1, 1]) { const wh = mesh(new THREE.CylinderGeometry(R, R, 0.12, 22), P.M.satin); wh.rotation.x = Math.PI / 2; wh.position.set(bx + ax, rail + R, sz * 0.7175); loco.add(wh); }
    }
    loco.position.x = len / 2 + 0.9 + lL / 2; g.add(loco);
    c.add(g);
    c.live((t) => { const p = b.pos(t); g.position.set(p.x, p.y, p.z); });
  }

  /** A plane: a high-winged twin-engined carrier, its hatch where what it drops leaves it. */
  function plane(b) {
    // (the engine's point for a plane is the line what it carries leaves along: the fuselage is drawn round that line,
    // its belly just under what it carries, so the parcel is inside it and drops out through the open hatch)
    const mine = (plan.riders || []).filter((r) => r.host === b.key), dz = mine.length ? mine[0].off[2] : 0;
    const g = group(), Rf = 1.25, below = mine.length ? Math.min(...mine.map((r) => r.off[1])) - 0.03 : 0.35;
    const axis = below + Rf, white = paint(0xf3f4f2, { roughness: 0.35 }), blue = paint(0x1f4f9a, { roughness: 0.35 });
    const prof = [[0, -8.2], [0.32, -8], [0.7, -6], [1.1, -3.5], [Rf, -2], [Rf, 4.6], [1.18, 5.8], [0.95, 6.9], [0.55, 7.6], [0, 7.9]].map(([r, y]) => new THREE.Vector2(r, y));
    const lathe = (pts, mat, ps = 0, pl = Math.PI * 2) => { const q = mesh(new THREE.LatheGeometry(pts, 40, ps, pl), mat); q.rotation.z = -Math.PI / 2; q.position.y = axis; return q; };
    g.add(lathe(prof, white));
    for (const ps of [-0.16, Math.PI - 0.16]) g.add(lathe([new THREE.Vector2(Rf + 0.01, -6), new THREE.Vector2(Rf + 0.01, 5.6)], blue, ps, 0.32));
    // the cockpit's glass, the cabin's windows
    g.add(lathe([new THREE.Vector2(1.112, 6.2), new THREE.Vector2(0.935, 6.95)], glass, Math.PI * 1.12, Math.PI * 0.76));
    for (const sz of [-1, 1]) for (let x = -4; x < 4.5; x += 1.1) g.add(at(mesh(new THREE.BoxGeometry(0.42, 0.36, 0.04), glass, false), x, axis + 0.35, sz * (Math.sqrt(Rf * Rf - 0.35 * 0.35) + 0.005)));
    // the wing above, two engines under it, their propellers turning
    const foil = new THREE.Shape(); foil.moveTo(-1.3, 0); foil.bezierCurveTo(-1.2, 0.22, 0.4, 0.34, 1.3, 0.06); foil.lineTo(1.3, 0); foil.bezierCurveTo(0.2, -0.08, -1, -0.08, -1.3, 0);
    const wing = mesh(new THREE.ExtrudeGeometry(foil, { depth: 22, bevelEnabled: false, curveSegments: 10 }), white); wing.position.set(0.8, axis + Rf * 0.92, -11); g.add(wing);
    const props = [];
    for (const sz of [-1, 1]) {
      const nac = mesh(new THREE.CylinderGeometry(0.42, 0.34, 3.6, 18), white); nac.rotation.z = -Math.PI / 2; nac.position.set(1.4, axis + Rf * 0.75, sz * 3.6); g.add(nac);
      const spin = mesh(new THREE.ConeGeometry(0.3, 0.6, 18), blue); spin.rotation.z = -Math.PI / 2; spin.position.set(3.5, axis + Rf * 0.75, sz * 3.6); g.add(spin);
      const pr = group(); pr.position.set(3.3, axis + Rf * 0.75, sz * 3.6);
      for (let i = 0; i < 4; i++) { const bl = mesh(new THREE.BoxGeometry(0.06, 1.5, 0.2), black); bl.position.y = 0.75; const arm = group(bl); arm.rotation.x = (i * Math.PI) / 2; pr.add(arm); }
      pr.add(mesh(new THREE.CircleGeometry(1.5, 32).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }), false));
      g.add(pr); props.push(pr);
    }
    // the tail: fin and tailplane
    const fin_ = new THREE.Shape(); fin_.moveTo(-8, 0); fin_.lineTo(-5.4, 0); fin_.lineTo(-7.2, 3.3); fin_.lineTo(-8.4, 3.3); fin_.closePath();
    const fn = mesh(new THREE.ExtrudeGeometry(fin_, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }), blue); fn.position.set(0, axis + 0.4, -0.08); g.add(fn);
    const tp = new THREE.Shape(); tp.moveTo(-8.3, -3.6); tp.lineTo(-6.8, -3.6); tp.lineTo(-5.6, 0); tp.lineTo(-6.8, 3.6); tp.lineTo(-8.3, 3.6); tp.closePath();
    const tpl = mesh(new THREE.ExtrudeGeometry(tp, { depth: 0.12, bevelEnabled: false }), white); tpl.rotation.x = Math.PI / 2; tpl.position.y = axis + 0.6; g.add(tpl);
    // the hatch in its belly, open
    g.add(at(mesh(new THREE.BoxGeometry(1.4, 0.03, 0.9), matt(0x1a1c20), false), 0, below + 0.01, 0));
    c.add(g);
    c.live((t, done, now) => { const p = b.pos(t); g.position.set(p.x, p.y, p.z + dz); for (const pr of props) pr.rotation.x = (now / 1000) * 38; });
  }

  /** A four-legged creature: a body, a neck and head, four jointed legs; it gathers and stretches in a leap. */
  function creature(b) {
    const C = CREATURE[b.noun] || CREATURE.goat, L = C.L, H = C.H, legH = H * 0.6;
    const coat = std({ color: C.coat, roughness: 0.95 }), patch = std({ color: C.patch ?? C.coat, roughness: 0.9 }), dark = std({ color: 0x2a2420, roughness: 0.6 });
    const outer = group(), pivot = group(), body = group(); outer.add(pivot); pivot.add(body);
    const lift = legH + H * 0.12; pivot.position.y = lift; body.position.y = -lift;
    const torso = mesh(new THREE.SphereGeometry(1, 28, 18), coat); torso.scale.set(L * 0.46, H * 0.24, L * 0.17); torso.position.set(0, legH + H * 0.13, 0); body.add(torso);
    const neck = mesh(new THREE.CapsuleGeometry(L * 0.075, L * 0.22, 6, 12), coat); neck.position.set(L * 0.42, legH + H * 0.33, 0); neck.rotation.z = -0.75; body.add(neck);
    const head = group(); head.position.set(L * 0.55, legH + H * 0.5, 0); body.add(head);
    const skull = mesh(new THREE.SphereGeometry(1, 20, 14), patch); skull.scale.set(L * 0.13, L * 0.075, L * 0.07); skull.rotation.z = -0.5; head.add(skull);
    const muzzle = mesh(new THREE.SphereGeometry(1, 16, 12), C.face ? std({ color: C.face, roughness: 0.8 }) : patch); muzzle.scale.set(L * 0.07, L * 0.05, L * 0.05); muzzle.position.set(L * 0.1, -L * 0.05, 0); head.add(muzzle);
    for (const sz of [-1, 1]) {
      const eye = mesh(new THREE.SphereGeometry(L * 0.014, 10, 8), dark, false); eye.position.set(L * 0.04, L * 0.025, sz * L * 0.06); head.add(eye);
      const ear = mesh(new THREE.ConeGeometry(L * 0.03, L * 0.1, 8), patch); ear.position.set(-L * 0.03, L * 0.02, sz * L * 0.085); ear.rotation.x = sz * 1.9; head.add(ear);
      if (C.horn) { const hn = mesh(new THREE.TorusGeometry(L * 0.08, L * 0.016, 6, 14, 1.9), std({ color: 0x8a7a64, roughness: 0.6 })); hn.position.set(-L * 0.08, L * 0.04, sz * L * 0.03); hn.rotation.set(0, sz * 0.25, 0.5); head.add(hn); }
    }
    if (C.beard) { const bd = mesh(new THREE.ConeGeometry(L * 0.025, L * 0.09, 8), patch); bd.position.set(L * 0.08, -L * 0.11, 0); bd.rotation.z = Math.PI; head.add(bd); }
    const tail = mesh(new THREE.ConeGeometry(L * 0.03, L * (C.tail || 0.12), 8), patch); tail.position.set(-L * 0.47, legH + H * 0.27, 0); tail.rotation.z = C.tail > 0.3 ? 2.2 : 0.6; body.add(tail);
    // legs: a hip at the top, a knee, a hoof
    const up = legH * 0.52, low = legH * 0.48, legs = [];
    for (const [lx, front] of [[L * 0.32, true], [-L * 0.32, false]]) for (const sz of [-1, 1]) {
      const hip = group(); hip.position.set(lx, legH, sz * L * 0.09);
      const th = mesh(new THREE.CapsuleGeometry(L * 0.045, up - L * 0.06, 4, 10), coat); th.position.y = -up / 2; hip.add(th);
      const knee = group(); knee.position.y = -up; hip.add(knee);
      const sh = mesh(new THREE.CapsuleGeometry(L * 0.028, low - L * 0.05, 4, 8), patch); sh.position.y = -low / 2; knee.add(sh);
      const hoof = mesh(new THREE.CylinderGeometry(L * 0.03, L * 0.035, L * 0.05, 10), dark); hoof.position.y = -low + L * 0.025; knee.add(hoof);
      body.add(hip); legs.push({ hip, knee, front });
    }
    c.add(outer);
    const [f0, f1] = b.flight || [Infinity, Infinity];
    c.live((t, done, now) => {
      const p = b.pos(t), v = b.vel(t), dir = b.face(t).dir;
      outer.position.set(p.x, p.y, p.z); outer.rotation.y = dir < 0 ? Math.PI : 0;
      const u = t <= f0 ? 0 : t >= f1 ? 1 : (t - f0) / Math.max(f1 - f0, 1e-6), air = t > f0 && t < f1;
      // pitched along its path in the air, level as it leaves and as it lands
      pivot.rotation.z = air ? Math.atan2(v.y, Math.abs(v.x)) * 0.45 * smooth(0, 0.08, u) * (1 - smooth(0.82, 1, u)) : 0;
      const leap = air ? smooth(0, 0.12, u) * (1 - smooth(0.78, 0.97, u)) : 0, reach = air ? smooth(0.7, 0.92, u) : 0;
      for (const l of legs) {
        if (l.front) { l.hip.rotation.z = 1.0 * leap + 0.35 * reach * (1 - leap); l.knee.rotation.z = -1.9 * leap; }
        else { l.hip.rotation.z = -0.85 * leap + 0.1 * Math.sin(now / 700) * 0; l.knee.rotation.z = 0.35 * leap; }
      }
      head.rotation.z = -0.25 * leap;
      tail.rotation.z = (C.tail > 0.3 ? 2.2 : 0.6) + 0.4 * leap;
    });
  }

  /** A skier: the stage's own person, on skis, leaning into the air; the skis come round to the slope she lands on. */
  function skier(b) {
    const g = group(), fig = c.person(); fig.scale.setScalar(1.72); g.add(fig);
    const skis = group(), skiM = paint(0xd6342c, { roughness: 0.35 });
    for (const sz of [-1, 1]) {
      const s = rbox(1.75, 0.025, 0.085, 0.008, skiM); s.position.set(0.05, -0.0125, sz * 0.12); skis.add(s);
      const tip = rbox(0.18, 0.025, 0.085, 0.008, skiM); tip.position.set(0.98, 0.03, sz * 0.12); tip.rotation.z = 0.5; skis.add(tip);
    }
    g.add(skis);
    const poleM = std({ color: 0x2a2d33, roughness: 0.4, metalness: 0.7 });
    for (const sz of [-1, 1]) {
      const pole = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.15, 8), poleM); pole.position.set(-0.3, 0.6, sz * 0.32); pole.rotation.z = 1.05; g.add(pole);
      const bask = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 12), poleM, false); bask.position.set(-0.75, 0.36, sz * 0.32); bask.rotation.z = 1.05; g.add(bask);
    }
    c.add(g);
    const land = (plan.landings || []).find((e) => e.body === b.key), sf = land && (plan.surfaces || []).find((s) => s.id === land.on);
    const aLand = sf ? Math.atan2(sf.y2 - sf.y1, sf.x2 - sf.x1) : 0, v0 = b.vel(b.flight ? b.flight[0] + 1e-6 : 0), aOff = Math.atan2(v0.y, Math.abs(v0.x) || 1);
    const [f0, f1] = b.flight || [0, 0];
    c.live((t, done, now) => {
      const p = b.pos(t), v = b.vel(t), u = f1 > f0 ? clamp((t - f0) / (f1 - f0), 0, 1) : 1, dir = b.face(t).dir;
      g.position.set(p.x, p.y, p.z); g.rotation.y = dir < 0 ? Math.PI : 0;
      skis.rotation.z = lerp(aOff, aLand, smooth(0.15, 0.95, u));
      fig.rotation.z = -0.3 + skis.rotation.z * 0.35;
      fig.userData.animate?.({ act: 'jump', u: t - f0, vy: v.y, land: t >= f1 - 1e-6 ? t - f1 : undefined, now });
    });
  }

  /** A block: oiled wood, its front face at the point (it meets the spring, the wall, the foot of the slope, with that face). */
  function blockMover(b) {
    const s = b.side, g = group(), inner = group(at(rbox(s, s, s, s * 0.08, P.M.oak), -s / 2, s / 2, 0));
    g.add(inner); c.add(g);
    c.live((t) => { const p = b.pos(t); g.position.set(p.x, p.y, p.z); turn(g, b.face(t)); });
  }

  /** A parcel: taped card, its bottom at the point; it turns a little as it falls and lands square. */
  function parcelMover(b) {
    const s = b.side, w = s * 0.9, h = s * 0.65, d = s * 0.75, g = group(), spin = group(), box = P.block(w, h, d, 'parcel');
    box.position.y = -h / 2; spin.position.y = h / 2; spin.add(box); g.add(spin); c.add(g);
    const [f0, f1] = b.flight || [0, 0];
    c.live((t) => {
      const p = b.pos(t), u = f1 > f0 ? clamp((t - f0) / (f1 - f0), 0, 1) : 0;
      g.position.set(p.x, p.y, p.z);
      spin.rotation.z = 0.35 * Math.sin((t - f0) * 1.7) * (1 - u * u) * (u > 0 ? 1 : 0); spin.rotation.x = 0.2 * Math.sin((t - f0) * 1.1) * (1 - u * u) * (u > 0 ? 1 : 0);
    });
  }

  /** A pendulum's bob: brass, its middle at the point, its eye towards the pivot. */
  function bobMover(b) {
    const r = b.radius || 0.05, o = P.bob(r); c.add(o);
    c.live((t) => { const p = b.pos(t), f = b.face(t); o.position.set(p.x, p.y, p.z); o.rotation.z = f.hung ? f.rz : 0; });
  }

  /** Someone riding a vehicle, who throws what they hold: standing where their hand is the engine's starting point. */
  function rider(r) {
    const host = byKey[r.host], ball = byKey[r.key];
    if (!host || !ball) return;
    const fig = c.person(); fig.scale.setScalar(1.75); c.add(fig);
    const hand = 1.6, aim = Math.atan2(r.throw[1], Math.hypot(r.throw[0], r.throw[2]) || 1e-9), eye = hand + 0.05;
    c.live((t, done, now) => {
      const h = host.pos(t), x = h.x + r.off[0] - 0.32, y = h.y + r.off[1] - hand, z = h.z + r.off[2];
      fig.position.set(x, y, z);
      const q = ball.pos(t);
      fig.userData.animate?.({ act: 'throw', u: t - r.tRelease, aim, now, look: t > r.tRelease ? Math.atan2(q.y - (y + eye), Math.max(Math.abs(q.x - x), 0.6)) : undefined });
    });
  }
}

/* the creatures: body length and height at the shoulder (m), coats; js/scene/like3d.js reads which nouns are creatures from here */
export const CREATURE = {
  goat: { L: 1.15, H: 0.72, coat: 0xe9e2d4, patch: 0x8a5a3a, horn: true, beard: true },
  kid: { L: 0.7, H: 0.45, coat: 0xe9e2d4, patch: 0x8a5a3a },
  sheep: { L: 1.2, H: 0.75, coat: 0xeeeae0, face: 0x2a2624 },
  lamb: { L: 0.8, H: 0.5, coat: 0xf4f1e8, face: 0x3a3430 },
  dog: { L: 0.95, H: 0.6, coat: 0xb27a42, patch: 0xf1e6d2 },
  cat: { L: 0.55, H: 0.28, coat: 0x6e6862, patch: 0xd8d0c4, tail: 0.5 },
  fox: { L: 0.75, H: 0.4, coat: 0xc8642a, patch: 0xf3ede2, tail: 0.6 },
  deer: { L: 1.5, H: 1.1, coat: 0x9a6a42, patch: 0xeee2cc },
  horse: { L: 2.3, H: 1.6, coat: 0x6a4228, patch: 0x2a1c14 },
  cow: { L: 2.2, H: 1.4, coat: 0xf2efe8, patch: 0x222222, horn: true },
  pig: { L: 1.3, H: 0.7, coat: 0xe9b4a4, patch: 0xd99a8a },
  rabbit: { L: 0.4, H: 0.22, coat: 0x9a8a78, patch: 0xf2ede4, tail: 0.1 },
  kangaroo: { L: 1.3, H: 1.1, coat: 0xa8743e, patch: 0xe8d2b0 },
  cheetah: { L: 1.3, H: 0.8, coat: 0xd9a54a, patch: 0x2a2018, tail: 0.8 },
  squirrel: { L: 0.25, H: 0.14, coat: 0xa04a22, patch: 0xf0e2cc, tail: 0.25 },
};
