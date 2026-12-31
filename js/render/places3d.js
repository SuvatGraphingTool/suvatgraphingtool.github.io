// places3d.js — the open places a question can happen in that are not a field: the Moon and Mars, an ice rink, a pond,
// a garden path at a snail's own size, a games pitch, a golf hole, a beach, a desert.
//
// js/scene/like3d.js says which (plan.place, from the words and from g); js/render/course3d.js calls place() instead of
// planting its meadow. The ground is flat at y = 0 where the motion is: nothing here is higher than that on its line.

import { makeObjects } from './objects3d.js';

const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** the ground each place stands on (js/render/world3d.js paints it), and its light */
export const PLACE = {
  moon: { mood: 'moon', ground: '#a3a6ac' }, mars: { mood: 'mars', ground: '#b5683f' }, space: { mood: 'moon', ground: '#05060b' }, ice: { ground: '#dfe9ee' }, pond: {}, garden: {}, pitch: {}, golf: {}, court: {}, carpark: {}, pool: {}, track: {}, velodrome: { ground: '#d9b383' }, beach: { ground: '#e6d3a3' }, desert: { ground: '#d9b777' },
};

/** which place the words name, or null; g: the question's own gravity */
/** on: what the ground itself is said to be — a football on a beach is on a beach, whatever its own game is played on */
export function placeOf(words, { g = 9.8, small = false, on = '' } = {}) {
  if (on) { const p = placeOf(on, { g }); if (p) return p; if (/\b(?:road|street|lawn|grass|field|park|playground|meadow|snow\w*)\b/.test(on.toLowerCase()) && !/\b(?:playing|games?|football|rugby|hockey) (?:field|pitch|ground)/.test(on.toLowerCase())) { const q = placeOf(words, { g, small }); return ['moon', 'mars', 'garden', 'golf', ...(/lily ?pad/i.test(words) ? ['pond'] : [])].includes(q) ? q : null; } }
  const w = String(words || '').toLowerCase();
  if (/\b(?:asteroids?|satellites?|space ?(?:ship|craft|probe|station|walk|debris)|(?:deep|outer|in) space|meteoroids?|comets?)\b/.test(w) && !/dish|\btv\b|television|the ground|earth|falls?|lands?|crater|moon|lunar|mars|launch|field/.test(w)) return 'space';
  if (/\bmoon\b|\blunar\b/.test(w) || Math.abs(g - 1.62) < 0.07) return 'moon';
  if (/\bmars\b|\bmartian\b/.test(w) || Math.abs(g - 3.7) < 0.06) return 'mars';
  if (/\b(curling|ice hockey|ice rink|rink|ice skat\w*|puck|on ice|frozen lake|the ice)\b/.test(w) || (/\bice\b(?![ -]?(?:cream|berg|cube|lolly|pack|axe|bucket))/.test(w) && !/block of ice|ice block|lump of ice|slope|hill|floe|cliff|ledge/.test(w))) return 'ice';
  if (/\b(lily ?pads?|pond)\b/.test(w)) return 'pond';
  if (small) return 'garden';
  if (/\bvelodrome\b/.test(w)) return 'velodrome';
  if (/\b(?:running|athletics?|race|cinder|sprint) ?-?track\b|\bathletics (?:stadium|ground)\b/.test(w) && !/car|kart|motor/.test(w)) return 'track';
  if (/\b(?:beach|seaside|seashore|sands?)\b(?! ?(?:ball|bag|wedge|castle|paper))/.test(w) && !/desert|dune|volcano|tray/.test(w) && /beach|sea|\bsands?\b$/.test(w)) return 'beach';
  if (/\b(tennis|badminton|court)\b/.test(w) && !/table tennis|squash|basketball|netball|floor|room|indoor/.test(w)) return 'court';
  if (/\bcar ?park\b|shopping trolley|supermarket trolley/.test(w) && !/aisle|inside|floor/.test(w)) return 'carpark';
  if (/\b(golf\w*|fairway|putting green)\b/.test(w)) return 'golf';
  if (/\b(football|footballer|soccer|goalkeeper|goalposts?|rugby|hockey|pitch)\b/.test(w) && !/\bslope|hill\b/.test(w)) return 'pitch';
  if (/\b(?:beach(?! ?ball)|seaside|sandcastle|(?<!indoor )volleyball)\b/.test(w)) return 'beach';
  if (/\b(desert|dunes?|camel|cactus|sahara)\b/.test(w)) return 'desert';
  return null;
}

export function place(name, { c, SC, std, mesh, plan, cx, fw, cam }) {
  // (a pond's water lies where its pads are, wherever the course has them)
  if (plan.placeY) { const g = new c.THREE.Group(); g.position.y = plan.placeY; c.add(g); c = { ...c, add: (...m) => g.add(...m) }; }
  const { THREE, P } = c, O = makeObjects(THREE, c.TEX), rnd = P.rng(71), R = (a, b) => a + rnd() * (b - a), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const lie = (w, d, m, x, y, z) => { const q = mesh(new THREE.PlaneGeometry(w, d), m, false); q.rotation.x = -Math.PI / 2; q.position.set(x, y, z); q.receiveShadow = true; c.add(q); return q; };
  const box = (w, h, d, m, x, y, z, r = 0.02) => { const q = P.rounded(w, h, d, Math.min(r, w * 0.4, h * 0.4, d * 0.4), m); q.position.set(x, y, z); c.add(q); return q; };
  const many = (geo, m, list, put) => { if (!list.length) return null; const q = new THREE.InstancedMesh(geo, m, list.length); q.castShadow = q.receiveShadow = true; list.forEach((it, i) => put(q, it, i)); c.add(q); return q; };
  const set = (q, i, x, y, z, sx, sy, sz, rot = 0) => q.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, rot), S3.set(sx, sy, sz)));
  const paint = std({ color: 0xf6f5ee, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  // (what is near is drawn to the camera's own distance: behind the motion by a share of it)
  const dist = Math.max(3, cam?.[2] || 12), far = clamp(dist * 0.7, 7, 60);
  const trees = (z, n = 26, h = [8, 14]) => c.add(SC.broadleaf(Array.from({ length: n }, () => ({ x: cx + R(-1, 1) * (fw + z * 2.2), y: 0, z: -R(z, z * 1.9), h: R(...h) }))));
  /** rows of seats rising from a wall, people in half of them */
  const stand = (x0, x1, z, rows = 6) => {
    const con = P.matt(0xb9b7b0, { roughness: 0.95 }), seat = std({ color: 0x2c63a8, roughness: 0.6 }), W = x1 - x0, mid = (x0 + x1) / 2, seats = [], fans = [];
    for (let i = 0; i < rows; i++) { box(W, 0.45 + i * 0.42, 0.85, con, mid, (0.45 + i * 0.42) / 2, z - i * 0.85, 0.01); for (let x = x0 + 0.4; x < x1 - 0.3; x += 0.62) { seats.push([x, 0.45 + i * 0.42, z - i * 0.85]); if (rnd() < 0.6) fans.push([x, 0.45 + i * 0.42, z - i * 0.85]); } }
    many(new THREE.BoxGeometry(0.46, 0.42, 0.07).translate(0, 0.42, -0.2), seat, seats, (q, s, i) => set(q, i, s[0], s[1], s[2], 1, 1, 1));
    const cols = [0xc8372d, 0xf0ede4, 0x2b5f9e, 0xe0b23a, 0x3c7a4c, 0x4a4a52, 0xd87f9d];
    many(new THREE.CapsuleGeometry(0.17, 0.36, 4, 10).translate(0, 0.62, 0), std({ color: 0xffffff, roughness: 0.9 }), fans, (q, s, i) => { set(q, i, s[0], s[1], s[2], 1, 1, 0.8); q.setColorAt(i, col.set(cols[(rnd() * cols.length) | 0])); });
    many(new THREE.SphereGeometry(0.115, 14, 10).translate(0, 1.12, 0.02), std({ color: 0xffffff, roughness: 0.8 }), fans, (q, s, i) => { set(q, i, s[0], s[1], s[2], 1, 1, 1); q.setColorAt(i, col.set([0xe3b48e, 0xc98f66, 0x8a5a3c, 0xf0c8a4][(rnd() * 4) | 0])); });
  };

  if (name === 'space') {
    // nothing under them, nothing over them: stars below the way they go as well as above it, and the Earth a long way off (js/render/world3d.js)
    const pts = [], z1 = -dist * 1.2 - 8; for (let i = 0; i < 420; i++) pts.push([cx + R(-1, 1) * (fw * 3 + 160), R(0.4, 150), z1 - R(40, 160)], [cx + R(-1, 1) * (fw + 30), 0.03, R(z1 * 3, dist)]);
    many(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), pts, (q, s, i) => { const k = (Math.hypot(s[0] - cx, s[2] - dist) + 6) * R(0.0006, 0.0016); set(q, i, s[0], s[1], s[2], k, i % 2 ? k * 0.4 : k, k); q.castShadow = false; });
    return;
  }
  if (name === 'moon' || name === 'mars') {
    // whoever let it go from the ground, beside it (from a height, the course has its thrower)
    const q0 = plan.things[0], s0 = q0?.pos(0);
    if (s0 && !(plan.pieces || []).some((q) => q.kind === 'launcher') && s0.y < 0.35 && Math.abs(q0.vel(0).y) > 0.5 && !['person', 'car', 'creature'].includes(q0.family) && c.person) { const g = c.person(true), v = q0.vel(0); g.scale.setScalar(1.85); g.position.set(s0.x - 0.75, 0, -0.35); c.add(g); c.live((t, done, now) => g.userData.animate?.({ act: 'throw', u: t, now, slow: 1.6, aim: Math.atan2(v.y, Math.abs(v.x)), look: 0.5 })); }
    // the lander they came in, back from the motion, the flag beside it, and the tracks between
    const moon = name === 'moon', L = O.build(moon ? { parts: [
      { s: 'cyl', r: 2.1, h: 1.5, n: 8, at: [0, 2.0, 0], m: 'gold' }, { s: 'box', d: [2.6, 2.0, 2.4], b: 0.35, at: [0, 3.8, 0], m: 'metal', c: '#c9ccd0' }, { s: 'box', d: [0.9, 1.1, 0.1], b: 0.05, at: [0, 3.5, 1.22], m: 'black' }, { s: 'box', d: [0.6, 0.5, 0.1], b: 0.05, at: [0.85, 4.25, 1.2], rot: [0, 0, 20], m: 'screen', mirror: 'x' }, { s: 'cyl', r: 0.45, h: 0.5, at: [0, 5.0, 0], m: 'steel' }, { s: 'cone', r: 0.6, h: 0.7, at: [0, 1.0, 0], m: 'iron' }, { s: 'cone', r: 0.5, h: 0.3, at: [1.2, 5.2, 0], rot: [150, 0, 20], m: 'china' },
      ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([x, z]) => [{ s: 'tube', p: [[x * 1.4, 2.1, z * 1.4], [x * 2.6, 0.1, z * 2.6]], r: 0.08, m: 'gold' }, { s: 'tube', p: [[x * 1.4, 1.35, z * 1.4], [x * 2.2, 0.75, z * 2.2]], r: 0.05, m: 'steel' }, { s: 'cyl', r: 0.45, h: 0.08, at: [x * 2.62, 0.06, z * 2.62], m: 'gold' }])] }
      : { parts: [{ s: 'box', d: [2.4, 0.5, 1.5], b: 0.08, at: [0, 1.15, 0], m: 'china' }, { s: 'box', d: [0.12, 1.3, 0.12], at: [0.95, 1.95, 0.3], m: 'steel' }, { s: 'box', d: [0.34, 0.26, 0.5], b: 0.04, at: [1.0, 2.65, 0.3], m: 'china' }, { s: 'box', d: [0.02, 0.09, 0.09], at: [1.18, 2.65, 0.42], m: 'black' }, { s: 'box', d: [0.7, 0.5, 0.6], b: 0.05, at: [-1.3, 1.45, 0], rot: [0, 0, 30], m: 'iron' }, ...[-1, 0, 1].map((x) => ({ s: 'cyl', r: 0.27, h: 0.4, at: [x, 0.27, 0.95], rot: [90, 0, 0], m: 'iron', mirror: 'z' })), { s: 'tube', p: [[-0.9, 0.95, 0.95], [0, 0.85, 0.95], [1, 0.3, 0.95]], r: 0.04, m: 'steel', mirror: 'z' }] });
    const z = -clamp(dist * 0.9, 11, 40), x = cx + fw * 0.35 + 3; L.position.set(x, 0, z); L.rotation.y = -0.45; c.add(L);
    if (moon) { const f = O.build({ parts: [{ s: 'cyl', r: 0.02, h: 2.3, at: [0, 1.15, 0], m: 'steel' }, { s: 'box', d: [1.15, 0.7, 0.015], b: 0.004, at: [0.58, 1.9, 0], m: 'cloth', c: '#f2efe6' }, { s: 'box', d: [1.15, 0.2, 0.018], b: 0.004, at: [0.58, 1.9, 0], m: 'cloth', c: '#c23b30' }] }); f.position.set(x - 5, 0, z + 3.5); c.add(f);
      const step = std({ color: 0x55575c, roughness: 1 }), a = []; for (let i = 0; i < 26; i++) a.push(i / 26); many(new THREE.CylinderGeometry(0.15, 0.15, 0.006, 14), step, a, (q, u, i) => { set(q, i, x - 2 + (cx - x + 1) * u + (i % 2 ? 0.13 : -0.13), 0.004, z + 3 + (-1.8 - z - 3) * u + Math.sin(u * 5) * 0.5, 0.7, 1, 1.25, 0.5); q.castShadow = false; }); }
    return;
  }
  if (name === 'ice' && /\b(?:lake|pond|loch|river|penguin|polar|arctic|antarctic\w*|dragon|seal|walrus|iceberg|tundra|mammoth)\b/.test(String(plan.words || '').toLowerCase()) && !/\b(?:rink|hockey|puck|curling|skat\w*)\b/.test(String(plan.words || '').toLowerCase())) {
    // a frozen lake or a sheet of polar ice, not a rink: the ice with its cracks, banks of snow behind, bergs or firs beyond
    const polar = /penguin|polar|arctic|walrus|seal|iceberg/.test(String(plan.words).toLowerCase()), W = Math.max(fw * 3, 160), k = clamp(dist / 14, 0.7, 5), front = dist + 6, back = -clamp(dist * 0.95, 10, 60);
    lie(W * 2, front - back * 6, std({ color: 0xf2f6f9, roughness: 1 }), cx, 0.003, (front + back * 6) / 2); lie(W * 2, front - back, new THREE.MeshPhysicalMaterial({ color: 0x9fcbe0, roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1 }), cx, 0.006, (front + back) / 2);
    const crack = new THREE.MeshBasicMaterial({ color: 0xf8fcfe, transparent: true, opacity: 0.75 }), cr = []; for (let i = 0; i < 34; i++) { let x = cx + R(-1, 1) * (fw + 8 * k), z = R(back * 0.9, dist * 0.45), a = R(0, TAU); for (let j = 0; j < 4; j++) { const l = R(0.5, 1.9) * k; cr.push([x + (Math.cos(a) * l) / 2, z - (Math.sin(a) * l) / 2, l, a]); x += Math.cos(a) * l; z -= Math.sin(a) * l; a += R(-0.6, 0.6); } }
    many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), crack, cr, (q, [x, z, l, a], i) => { set(q, i, x, 0.011, z, l, 1, 0.022 * k, a); q.castShadow = false; });
    const snow = std({ color: 0xffffff, roughness: 1 }), banks = []; for (let i = 0; i < 40; i++) banks.push([cx + R(-1, 1) * W * 0.7, back - R(0, 5) * k, R(2.5, 6) * k, R(0.35, 0.9) * k]);
    many(new THREE.SphereGeometry(1, 20, 12), snow, banks, (q, [x, z, r, h], i) => set(q, i, x, -0.05, z, r, h, r * 0.6, R(-0.3, 0.3)));
    if (polar) { const berg = std({ color: 0xdcebf3, roughness: 0.55, flatShading: true }), b = []; for (let i = 0; i < 12; i++) b.push([cx + R(-1, 1) * W * 0.75, back - R(12, 60) * k, R(3, 9) * k, R(2.5, 8) * k]); many(new THREE.IcosahedronGeometry(1, 1), berg, b, (q, [x, z, r, h], i) => set(q, i, x, h * 0.15, z, r, h, r * 0.7, R(0, TAU))); }
    else { const fir = std({ color: 0x2f5a4c, roughness: 1, flatShading: true }), trunk = std({ color: 0x5a4330, roughness: 1 }), f = []; for (let i = 0; i < 46; i++) f.push([cx + R(-1, 1) * W * 0.7, back - R(5, 26) * k, R(3.2, 6.5) * Math.sqrt(k)]); many(new THREE.CylinderGeometry(0.1, 0.14, 1, 8).translate(0, 0.5, 0), trunk, f, (q, [x, z, h], i) => set(q, i, x, 0, z, h * 0.3, h * 0.3, h * 0.3)); for (let j = 0; j < 3; j++) many(new THREE.ConeGeometry(1, 1, 9).translate(0, 0.5, 0), j === 2 ? snow : fir, f, (q, [x, z, h], i) => set(q, i, x, h * (0.18 + 0.25 * j), z, h * (0.26 - 0.065 * j), h * 0.4, h * (0.26 - 0.065 * j), i)); }
    return;
  }
  if (name === 'ice') {
    const curl = plan.things.find((b) => /curling/.test(b.noun || '')), x0 = Math.min(plan.box.xLo, cx - fw / 2) - 22, x1 = Math.max(plan.box.xHi, cx + fw / 2) + 22, W = x1 - x0, mid = (x0 + x1) / 2, back = -clamp(dist * 0.55, 6.5, 13), depth = -back + Math.max(9, dist);
    lie(W, depth, new THREE.MeshPhysicalMaterial({ color: 0xeaf3f8, roughness: 0.13, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1 }), mid, 0.006, back + depth / 2);
    const line = (cc) => std({ color: cc, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (curl) {
      // the sheet: its side lines, the hog line, the house round where the stone comes to rest
      const xe = curl.pos(plan.tMax).x, hz = 0; for (const z of [-2.4, 2.4]) lie(W - 6, 0.06, line(0x2f62b0), mid, 0.011, z); lie(0.1, 4.8, line(0xc8322c), xe - 6.4 > curl.pos(0).x + 1 ? xe - 6.4 : xe + 6.4, 0.012, 0); lie(W - 6, 0.025, line(0x3a3f46), mid, 0.0115, 0);
      [[1.83, 0x2f62b0], [1.22, 0xf4f7f9], [0.61, 0xc8322c], [0.15, 0xf4f7f9]].forEach(([r, cc], i) => { const q = mesh(new THREE.CircleGeometry(r, 56), line(cc), false); q.rotation.x = -Math.PI / 2; q.position.set(xe, 0.012 + i * 0.0012, hz); c.add(q); });
      const near = []; for (const [dx, dz] of [[1.1, -0.9], [-1.3, 0.8], [0.5, 1.4]]) near.push([xe + dx, dz]); for (const [i, [x, z]] of near.entries()) { const s = O.build({ parts: [{ s: 'cyl', r: 0.143, h: 0.11, b: 0.03, at: [0, 0.06, 0], m: 'stone', c: '#7f8287' }, { s: 'cyl', r: 0.1, h: 0.02, at: [0, 0.122, 0], m: 'gloss', c: i % 2 ? '#e0b32e' : '#c8322c' }, { s: 'tube', p: [[-0.05, 0.13, 0], [-0.045, 0.165, 0], [0.06, 0.165, 0]], r: 0.011, m: 'gloss', c: i % 2 ? '#e0b32e' : '#c8322c' }] }); s.position.set(x, 0, z); c.add(s); }
    } else { lie(0.3, depth, line(0xc8322c), mid, 0.011, back + depth / 2); for (const s of [-1, 1]) lie(0.3, depth, line(0x2f62b0), mid + s * 8.8, 0.011, back + depth / 2); const ring = mesh(new THREE.RingGeometry(4.4, 4.5, 72), line(0x2f62b0), false); ring.rotation.x = -Math.PI / 2; ring.position.set(mid, 0.0115, -1); c.add(ring); }
    box(W, 1.0, 0.12, P.paint(0xf6f6f3), mid, 0.5, back, 0.03); box(W, 0.2, 0.14, P.paint(0xe0b52e), mid, 0.11, back, 0.02); box(W, 0.06, 0.16, P.paint(0x2f62b0), mid, 1.02, back, 0.02);
    stand(x0, x1, back - 1.4, 7); trees(-back + 22, 22);
    return;
  }
  if (name === 'pond') {
    const pads = plan.shapes.filter((s) => /pad|leaf|lil/i.test(String(s.is || '')) || s.piece === 'ground'), k = clamp(dist / 5, 0.5, 3), W = 70 * k, front = dist + 3;
    lie(W, front + 14 * k, std({ color: 0x2f5f58, roughness: 0.1, metalness: 0.05, envMapIntensity: 1.1 }), cx, 0.004, (front - 14 * k) / 2);
    const leaf = std({ color: 0x4f8d3f, roughness: 0.5, side: THREE.DoubleSide }), shape = (r) => { const g = new THREE.CircleGeometry(r, 40, 0.22, TAU - 0.44); g.rotateX(-Math.PI / 2); return g; }, own = [];
    for (const s of pads) { const L = s.to[0] - s.from[0]; if (!(L > 0) || L > 4) continue; const r = Math.max(L / 2, 0.11), q = mesh(shape(r), leaf, false); q.position.set((s.from[0] + s.to[0]) / 2, 0.012, 0); q.rotation.y = R(0, TAU); q.receiveShadow = true; own.push([q.position.x, r]); c.add(q); }
    // (one to jump from and one to land on, where the pads are said and not drawn as pieces)
    if (!own.length && /lily|\bpads?\b/i.test(plan.words || '')) for (const b of plan.things) for (const x of [b.pos(b.t0 || 0).x, b.pos(Number.isFinite(b.tEnd) ? b.tEnd : plan.tMax).x]) { if (own.some(([a]) => Math.abs(a - x) < 0.25)) continue; const q = mesh(shape(0.13), leaf, false); q.position.set(x, 0.012, 0); q.rotation.y = R(0, TAU); q.receiveShadow = true; own.push([x, 0.13]); c.add(q); }
    const rest = []; for (let i = 0; i < 90; i++) { const x = cx + R(-1, 1) * 9 * k, z = R(-9, 2.2) * k, r = R(0.08, 0.2) * Math.sqrt(k); if (Math.abs(z) < 0.35 * k || own.some(([a, b]) => Math.hypot(a - x, z) < b + r + 0.05) || rest.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + r)) continue; rest.push([x, z, r]); }
    many(shape(1), std({ color: 0xffffff, roughness: 0.55, side: THREE.DoubleSide }), rest, (q, [x, z, r], i) => { set(q, i, x, 0.009, z, r, 1, r, R(0, TAU)); q.setColorAt(i, col.setHSL(0.27 + R(-0.03, 0.03), 0.42, 0.36 + R(-0.06, 0.08))); });
    // the flowers: two rings of petals round a yellow heart
    const fl = rest.filter((_, i) => i % 6 === 1), pet = []; for (const [x, z, r] of fl) for (let j = 0; j < 14; j++) pet.push([x, z, j, Math.min(0.055 * k, r * 0.6)]);
    many(new THREE.SphereGeometry(1, 10, 8), std({ color: 0xffffff, roughness: 0.55 }), pet, (q, [x, z, j, s], i) => { const a = (j / 7) * TAU + (j > 6 ? 0.45 : 0), t = j > 6 ? 0.9 : 0.45, e = new THREE.Euler(0, -a, t, 'YXZ'); q.setMatrixAt(i, M4.compose(V.set(x + Math.cos(a) * s * 0.6, 0.02 + s * (j > 6 ? 0.55 : 0.25), z + Math.sin(a) * s * 0.6), Q.setFromEuler(e), S3.set(s * 0.6, s * 0.1, s * 0.27))); q.setColorAt(i, col.set(j > 6 ? 0xfbeef3 : 0xf3b6cc)); });
    many(new THREE.SphereGeometry(1, 10, 8), std({ color: 0xf2c230, roughness: 0.8 }), fl, (q, [x, z, r], i) => { const s = Math.min(0.055 * k, r * 0.6) * 0.3; set(q, i, x, 0.03 + s, z, s, s, s); });
    // the far bank: earth, reeds and bulrushes
    box(W, 0.3 * k, 1.2 * k, P.matt(0x6d5c3c, { roughness: 1 }), cx, 0.05, -14.2 * k, 0.1);
    const rd = []; for (let i = 0; i < 420; i++) rd.push([cx + R(-1, 1) * 22 * k, -R(12.2, 14.6) * k, R(0.6, 1.7) * k, R(-0.16, 0.16)]);
    many(new THREE.ConeGeometry(0.016, 1, 5).translate(0, 0.5, 0), std({ color: 0xffffff, roughness: 0.9 }), rd, (q, [x, z, h, t], i) => { q.setMatrixAt(i, M4.compose(V.set(x, 0, z), Q.setFromEuler(new THREE.Euler(t, 0, t)), S3.set(k, h, k))); q.setColorAt(i, col.setHSL(0.24 + R(-0.03, 0.03), 0.4, R(0.28, 0.42))); });
    many(new THREE.CapsuleGeometry(0.03, 0.16, 4, 10), std({ color: 0x5a3a22, roughness: 1 }), rd.filter((_, i) => i % 9 === 0), (q, [x, z, h], i) => set(q, i, x, h * 0.95, z, k, k, k));
    trees(17 * k + 4, 30); return;
  }
  if (name === 'garden') {
    // at a small creature's size: paving slabs along its way, moss between them, the grass standing up beyond like a wood
    const u = clamp(fw, 0.12, 3), W = u * 14, sl = u * 1.1, stone = [], blades = [];
    lie(W, u * 2.1, P.matt(0x4d5a34, { roughness: 1 }), cx, -u * 0.012, 0);
    for (let j = 0; j < 2; j++) for (let x = -W / 2; x < W / 2; x += sl) stone.push([cx + x + (j ? sl / 2 : 0), j ? u * 0.62 : -u * 0.36, R(0, 1)]);
    // (each slab's top exactly at the ground's level: what crawls on it is on it, not in it)
    const slab = P.rounded(sl * 0.965, u * 0.05, u * 0.94, u * 0.02, P.M.wood).geometry.clone(); slab.computeBoundingBox(); slab.translate(0, -slab.boundingBox.max.y, 0);
    many(slab, std({ color: 0xffffff, map: c.tiled && c.TEX?.rock ? c.tiled(c.TEX.rock(), 2 / u, 2 / u) : null, roughness: 0.95 }), stone, (q, [x, z, t], i) => { set(q, i, x, u * 0.004, z, 1, 1, 1); q.setColorAt(i, col.setHSL(0.09, 0.09 + t * 0.06, 0.66 + t * 0.12)); });
    for (let i = 0; i < 2600; i++) { const z = -u * (0.86 + rnd() * rnd() * 5.5), x = cx + R(-1, 1) * u * 5.5; blades.push([x, z, u * R(0.18, 0.5), R(-0.35, 0.35), R(-0.3, 0.3)]); }
    many(new THREE.ConeGeometry(0.5, 1, 4).translate(0, 0.5, 0), std({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide }), blades, (q, [x, z, h, a, b], i) => { q.setMatrixAt(i, M4.compose(V.set(x, 0, z), Q.setFromEuler(new THREE.Euler(a, R(0, 3), b)), S3.set(u * 0.026, h, u * 0.008))); q.setColorAt(i, col.setHSL(0.26 + R(-0.03, 0.03), 0.48, R(0.26, 0.42))); });
    // daisies, a terracotta pot and a fence far behind
    for (let i = 0; i < 9; i++) { const x = cx + R(-1, 1) * u * 3, z = -u * R(1.1, 2.6), h = u * R(0.45, 0.75), d = u * 0.09, g = O.build({ parts: [{ s: 'cyl', r: d * 0.07, h, at: [0, h / 2, 0], m: 'leaf' }, { s: 'ball', d: [d * 0.62, d * 0.32, d * 0.62], at: [0, h, 0], m: 'cloth', c: '#f0c02e' }, ...Array.from({ length: 11 }, (_, j) => { const a = (j / 11) * TAU; return { s: 'ball', d: [d * 0.95, d * 0.08, d * 0.34], at: [Math.cos(a) * d * 0.68, h, Math.sin(a) * d * 0.68], rot: [0, (-a * 180) / Math.PI, 0], m: 'china' }; })] }); g.position.set(x, 0, z); g.rotation.set(0.35, 0, R(-0.2, 0.2)); c.add(g); }
    const pot = O.build({ parts: [{ s: 'lathe', p: [[0, 0], [0.3, 0], [0.42, 0.7], [0.5, 0.72], [0.5, 0.9], [0.44, 0.9], [0.42, 0.78], [0, 0.78]], m: 'clay', c: '#b8623a' }] }); pot.scale.setScalar(u * 1.5); pot.position.set(cx + u * 2.6, 0, -u * 2.2); c.add(pot);
    trees(14, 26, [6, 11]); return;
  }
  // who sets it going, where it leaves the ground: a footballer mid-kick, a golfer round their swing
  const sent = (plan.pieces || []).some((q) => q.kind === 'launcher'), first = plan.things[0], p0 = first?.pos(0), v0 = first?.vel(0) || { x: 0, y: 0 }, yb = plan.bank && p0 && Math.abs(p0.y - plan.bank.h) < 0.1 ? plan.bank.h : 0, struck = !sent && p0 && p0.y - yb < 0.35 && Math.hypot(v0.x, v0.y) > 3 && c.person;
  if (struck && name === 'pitch' && /ball/.test(first.noun)) {
    const g = c.person(); g.scale.setScalar(1.78); g.position.set(p0.x - 0.62, 0, 0.12); c.add(g); c.live((t, done, now) => g.userData.animate?.({ act: 'kick', u: t, now, look: 0.2 }));
  }
  if (struck && name === 'golf') {
    // side on to the ball, both hands on the club; the shoulders and the club come round after it is hit
    const H = 1.78, g = c.person(), club = O.build({ parts: [{ s: 'cyl', r: 0.007, h: 0.92, at: [0, -0.46, 0], m: 'steel' }, { s: 'cyl', r: 0.013, h: 0.26, at: [0, -0.06, 0], m: 'black' }, { s: 'box', d: [0.05, 0.05, 0.1], b: 0.015, at: [0, -0.93, 0.04], m: 'iron' }] }), arm = new THREE.Group();
    g.scale.setScalar(H); g.rotation.y = -Math.PI / 2; g.position.set(p0.x, yb, -0.95); arm.position.set(p0.x, yb + 0.8 * H, -0.95); arm.add(club); c.add(g, arm);
    c.live((t, done, now) => { const u = clamp(t / 0.45, 0, 1), e = u * u * (3 - 2 * u), s = 0.62 + 1.5 * e, tw = 1.25 * e, L = 0.31 * H; g.userData.animate?.({ act: 'stand', now, pose: { sN: s, sF: s, aN: -0.12, aF: -0.12, eN: 0.05, eF: 0.05, twist: tw, lean: -0.22 * (1 - e), hN: 0.12, hF: 0.12, kN: 0.2, kF: 0.2, gN: 1.2, gF: 1.2 } }); arm.rotation.y = tw; club.position.set(0, -Math.cos(s) * L, Math.sin(s) * L); club.rotation.x = -(0.45 + 2.2 * e); });
  }
  if (name === 'court') {
    // a hard court, blue inside its lines, the net across the way of the ball, a chair for the umpire, a fence behind
    // (served from the base line; a ball that comes down short of the net lands short of it here too)
    const b0 = plan.things[0], xs = b0?.pos(0).x ?? plan.box.xLo, xe = b0?.pos(plan.tMax).x ?? xs + 12, ov = Array.from({ length: 80 }, (_, i) => b0?.pos((plan.tMax * i) / 79)).find((p) => p && p.x >= xs + 11.88), xn = ov && ov.y < 1.05 ? Math.max(xs + 11.88, xe + 1.5) : xs + 11.88, L = 23.77, W = 10.97, green = P.matt(0x4d7f5c, { roughness: 0.95 }), blue = std({ color: 0x3a6ea5, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), xm = plan.net ?? xn;
    lie(L + 14, W + 9, green, xm, 0.006, 0); lie(L, W, blue, xm, 0.01, 0); const ln = (w, d, x, z) => lie(w, d, paint, xm + x, 0.014, z);
    for (const s of [-1, 1]) { ln(L, 0.06, 0, s * W / 2); ln(L, 0.06, 0, s * 4.115); ln(0.08, W, s * L / 2, 0); ln(0.06, 8.23, s * 6.4, 0); } ln(12.8, 0.06, 0, 0);
    for (const s of [-1, 1]) { const q = mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.09, 18), P.paint(0x23402f)); q.position.set(xm, 0.545, s * 6.4); c.add(q); }
    const nm = std({ color: 0x20242a, roughness: 0.9, transparent: true, opacity: 0.75 }), sag = (z) => 0.914 + 0.156 * (z / 6.4) ** 2, zs = Array.from({ length: 161 }, (_, i) => -6.4 + i * 0.08); many(new THREE.BoxGeometry(0.006, 1, 0.006).translate(0, 0.5, 0), nm, zs, (q, z, i) => set(q, i, xm, 0.03, z, 1, sag(z) - 0.06, 1)); for (let y = 0.05; y < 0.9; y += 0.08) box(0.006, 0.006, 12.8, nm, xm, y, 0, 0.001);
    many(new THREE.BoxGeometry(0.02, 0.065, 0.17), P.paint(0xfafaf7), zs.filter((_, i) => i % 2 === 0), (q, z, i) => set(q, i, xm, sag(z) - 0.03, z, 1, 1, 1));
    const u = O.build({ parts: [...[-1, 1].flatMap((s) => [{ s: 'tube', p: [[-0.5, 0, s * 0.45], [-0.12, 1.75, s * 0.26]], r: 0.03, m: 'china' }, { s: 'tube', p: [[0.6, 0, s * 0.45], [0.15, 1.75, s * 0.26]], r: 0.03, m: 'china' }, { s: 'tube', p: [[-0.14, 1.75, s * 0.28], [-0.14, 2.4, s * 0.28]], r: 0.022, m: 'china' }]), ...[0.35, 0.7, 1.05, 1.4].map((y) => ({ s: 'box', d: [0.12, 0.03, 0.8 - y * 0.2], b: 0.01, at: [0.6 - y * 0.26, y, 0], m: 'oak' })), { s: 'box', d: [0.5, 0.05, 0.56], b: 0.02, at: [0.03, 1.77, 0], m: 'oak' }, { s: 'box', d: [0.04, 0.5, 0.56], b: 0.015, at: [-0.14, 2.15, 0], m: 'oak' }] }); u.position.set(xm, 0, -7.6); u.rotation.y = -Math.PI / 2; c.add(u);
    const zf = -W / 2 - 4.2, fm = std({ color: 0x2f5a45, roughness: 0.8 }), pts = []; for (let x = xm - 19; x <= xm + 19; x += 2.4) pts.push(x); many(new THREE.CylinderGeometry(0.035, 0.035, 3, 12).translate(0, 1.5, 0), fm, pts, (q, x, i) => set(q, i, x, 0, zf, 1, 1, 1)); const screen = lie(38, 2, std({ color: 0x24503c, roughness: 0.95, side: THREE.DoubleSide }), xm, 1.05, zf + 0.03); screen.rotation.x = 0; box(38.4, 0.05, 0.05, fm, xm, 3, zf); box(38.4, 0.05, 0.05, fm, xm, 2.07, zf);
    trees(-zf + 9, 26); return;
  }
  if (name === 'pool') {
    // a racing pool: eight lanes of clear blue, the ropes between them, the lines on the bottom, blocks at both ends, flags over
    const w0 = plan.shapes.find((s) => s.piece === 'water'), x0 = w0 ? w0.from[0] : 0, given = w0 ? w0.to[0] - x0 : 0, rch = Math.max(...plan.things.map((b) => Math.max(...[0, 0.25, 0.5, 0.75, 1].map((u) => b.pos(b.t0 + (b.tEnd - b.t0) * u).x)))) - x0, L = given > 0 && given <= 60 ? given : rch <= 25.5 ? 25 : 50, x1 = x0 + L, mid = x0 + L / 2, lane = 2.5, zF = 2.5 * lane, zB = -5.5 * lane, W = zF - zB, zm = (zF + zB) / 2;
    const tile = std({ color: 0xe9e4d8, roughness: 0.55 }), rim = std({ color: 0xf7f7f4, roughness: 0.4 }), deck = (w, d, x, z) => lie(w, d, tile, x, 0.16, z);
    lie(L, W, std({ color: 0x46b4d8, roughness: 0.08, metalness: 0.02, envMapIntensity: 1.1 }), mid, 0.006, zm);
    const dark = std({ color: 0x1f6f9c, roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false }); for (let i = 0; i < 8; i++) { const z = zB + (i + 0.5) * lane; lie(L - 4, 0.25, dark, mid, 0.012, z); for (const s of [-1, 1]) lie(0.25, 1, dark, mid + s * (L / 2 - 2), 0.012, z); }
    deck(L + 16, 7, mid, zB - 3.5 - 0.3); for (const s of [-1, 1]) deck(7.7, W + 0.6, mid + s * (L / 2 + 0.3 + 3.85), zm);
    for (const [w, d, x, z] of [[L + 0.6, 0.3, mid, zB - 0.15], [0.3, W, x0 - 0.15, zm], [0.3, W, x1 + 0.15, zm]]) box(w, 0.2, d, rim, x, 0.08, z, 0.03);
    // (the ropes: floats threaded close together, red at the ends, white and blue between)
    const fl = []; for (let i = 1; i < 8; i++) { const z = zB + i * lane; if (z > zF - 0.1) continue; for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.24) fl.push([x, z]); }
    many(new THREE.CylinderGeometry(0.065, 0.065, 0.2, 12).rotateZ(Math.PI / 2), std({ color: 0xffffff, roughness: 0.5 }), fl, (q, [x, z], i) => { set(q, i, x, 0.035, z, 1, 1, 1); q.setColorAt(i, col.set(Math.min(x - x0, x1 - x) < 5 ? 0xd8392f : Math.floor((x - x0) / 1.2) % 2 ? 0xf6f6f2 : 0x2b62b0)); });
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const z = zB + (i + 0.5) * lane, X = mid + s * (L / 2 + 0.55); if (z > zF - lane * 0.4) continue; const b = O.build({ parts: [{ s: 'box', d: [0.34, 0.5, 0.36], b: 0.03, at: [0, 0.25, 0], m: 'china' }, { s: 'box', d: [0.72, 0.07, 0.56], b: 0.02, at: [0, 0.55, 0], rot: [0, 0, 6], m: 'gloss', c: '#2b62b0' }] }); b.position.set(X, 0.16, z); b.rotation.y = s > 0 ? 0 : Math.PI; c.add(b); }
    // flags on a line five metres from each wall, posts either side
    const pole = P.paint(0xe7e9ea), cols = [0xd8392f, 0xf0c33a, 0x2b62b0, 0xffffff], fg = []; for (const X of L >= 20 ? [x0 + 5, x1 - 5] : []) { for (const z of [zB - 0.6]) box(0.06, 2.0, 0.06, pole, X, 1.1, z); box(0.012, 0.012, W, pole, X, 1.95, zm, 0.002); for (let z = zB; z < zF; z += 0.42) fg.push([X, z]); }
    many(new THREE.ConeGeometry(0.13, 0.3, 3).rotateX(Math.PI), std({ color: 0xffffff, roughness: 0.9 }), fg, (q, [x, z], i) => { set(q, i, x, 1.79, z, 0.12, 1, 1); q.setColorAt(i, col.set(cols[i % 4])); });
    stand(x0 - 2, x1 + 2, zB - 6.6, 5); trees(-zB + 22, 26); return;
  }
  if (name === 'carpark') {
    // a supermarket's car park: tarmac, bays marked out, cars in most of them, the shop's front beyond
    const x0 = plan.box.xLo - 45, x1 = plan.box.xHi + 45, W = x1 - x0, mid = (x0 + x1) / 2, tar = std({ color: 0x5b5f64, roughness: 0.96 }), z0 = -3.2; lie(W, 60, tar, mid, 0.006, -12); lie(W, 0.1, paint, mid, 0.012, z0);
    const bays = []; for (let x = x0; x < x1; x += 2.6) bays.push(x); many(new THREE.PlaneGeometry(0.1, 5).rotateX(-Math.PI / 2), paint, bays, (q, x, i) => { set(q, i, x, 0.012, z0 - 2.5, 1, 1, 1); q.castShadow = false; });
    const cols = [0x2f6fb0, 0xe9e9e6, 0xb8322c, 0x2d3238, 0x3f7d58, 0xd8a63a, 0x9aa3ab]; let k = 0; for (const x of bays) if (Math.abs(x - mid) < 24 && ++k % 4) { const q = P.car(cols[k % cols.length]).o; q.rotation.y = k % 3 ? -Math.PI / 2 : Math.PI / 2; q.position.set(x + 1.3, 0, z0 - 2.6); c.add(q); }
    // the shop: a long low front of glass under a coloured band, a canopy, its doors
    const zs = -27, brick = P.matt(0xc9b9a2), band = P.paint(0x2f7d4f), gl = std({ color: 0x9cc3d2, roughness: 0.12, metalness: 0.5 }); box(W, 6.2, 8, brick, mid, 3.1, zs - 4); box(W, 1.3, 0.3, band, mid, 4.7, zs + 0.15); box(W - 8, 2.9, 0.2, gl, mid, 1.65, zs + 0.06); for (let x = x0 + 4; x < x1 - 3; x += 3) box(0.14, 2.9, 0.3, P.matt(0xf2f2ee), x, 1.65, zs + 0.1); box(W - 6, 0.16, 2.6, P.matt(0xf2f2ee), mid, 3.4, zs + 1.4); lie(W, 3.4, P.matt(0xb9b6ae), mid, 0.02, zs + 1.8);
    // lamps along the bays, and the shelter the trolleys go back to
    for (let x = mid - 20; x <= mid + 20; x += 13) { const q = O.build({ parts: [{ s: 'cyl', r: 0.07, r2: 0.05, h: 6, at: [0, 3, 0], m: 'iron' }, { s: 'box', d: [0.9, 0.09, 0.28], b: 0.03, at: [0, 6, 0.3], m: 'china' }] }); q.position.set(x, 0, z0 - 5.4); c.add(q); } return;
  }
  if (name === 'golf') {
    // a mown fairway to a green where the flight ends, the flag in it, a bunker short of it
    const s = plan.things[0], xe = s.pos(plan.tMax).x, L = Math.max(30, Math.abs(xe) * 1.4);
    const oval = (x, z, rx, rz, y, m) => { const q = mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), m, false); q.scale.set(rx, 1, rz); q.position.set(x, y, z); q.receiveShadow = true; c.add(q); };
    const g1 = (cc, r) => std({ color: cc, map: c.TEX?.grass && c.tiled ? c.tiled(c.TEX.grass(), r, r) : null, roughness: 1 }); oval(xe / 2, -1, L * 0.75, Math.max(9, L * 0.13), 0.012, g1(0xa8cf78, 40)); const rg = clamp(L * 0.09, 6, 14); oval(xe, -2, rg, rg * 0.7, 0.02, g1(0xc2e394, 14)); oval(xe - rg * 1.7, -rg * 0.55, rg * 0.55, rg * 0.32, 0.024, std({ color: 0xeedfb4, roughness: 1 }));
    const f = O.build({ parts: [{ s: 'cyl', r: 0.018, h: 2.2, at: [0, 1.1, 0], m: 'china' }, { s: 'slab', p: [[0, 1.75], [0.62, 1.95], [0, 2.18]], w: 0.012, at: [0, 0, 0], m: 'cloth', c: '#c8322c' }, { s: 'cyl', r: 0.055, h: 0.012, at: [0, 0.022, 0], m: 'black' }] }); f.scale.setScalar(clamp(L / 60, 1, 2.2)); f.position.set(xe + 1.6, 0, -2); c.add(f);
    trees(Math.max(16, L * 0.22), 46, [9, 16]); return;
  }
  if (name === 'pitch') {
    // mown in bands, its lines white, a goal where the flight is going, and a stand of people behind
    const far0 = Math.max(16, dist * 0.55), x0 = Math.min(plan.box.xLo, -12) - 30, x1 = Math.max(plan.box.xHi, 24) + 30, W = x1 - x0, mid = (x0 + x1) / 2, xe = plan.things[0]?.pos(plan.tMax).x ?? 20, dark = std({ color: 0x5f9446, roughness: 1, map: c.TEX?.grass && c.tiled ? c.tiled(c.TEX.grass(), 2, 8) : null, transparent: true, opacity: 0.45 }), bands = [];
    for (let x = x0; x < x1; x += 11) bands.push(x + 2.75); many(new THREE.PlaneGeometry(5.5, far0 + 34).rotateX(-Math.PI / 2), dark, bands, (q, x, i) => { set(q, i, x, 0.008, (34 - far0) / 2, 1, 1, 1); q.castShadow = false; });
    lie(W, 0.12, paint, mid, 0.013, -far0 + 2.5); const gx = Math.max(xe, 12) + 7;
    lie(0.12, far0 + 20, paint, gx, 0.013, (20 - far0) / 2 + 1); for (const [d, w] of [[5.5, 9.2], [16.5, 20.2]]) { lie(0.12, w * 2, paint, gx - d, 0.013, 0); for (const z of [-w, w]) lie(d, 0.12, paint, gx - d / 2, 0.013, z); }
    const post = P.paint(0xfafaf7), tube = (x, y, z, h, ax) => { const q = mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 16), post); if (ax === 'z') q.rotation.x = Math.PI / 2; if (ax === 'x') q.rotation.z = Math.PI / 2; q.position.set(x, y, z); c.add(q); }; for (const z of [-3.66, 3.66]) { tube(gx, 1.22, z, 2.44); } tube(gx, 2.44, 0, 7.44, 'z');
    const net = []; for (let i = 0; i <= 24; i++) net.push([-3.66 + i * 0.305]); const nm = std({ color: 0xf2f2f0, roughness: 0.9, transparent: true, opacity: 0.6 }); many(new THREE.BoxGeometry(0.012, 2.4, 0.012), nm, net, (q, [z], i) => set(q, i, gx + 1.6, 1.2, z, 1, 1, 1)); many(new THREE.BoxGeometry(0.012, 0.012, 7.32), nm, Array.from({ length: 9 }, (_, i) => i), (q, i) => set(q, i, gx + 1.6, i * 0.3, 0, 1, 1, 1)); for (const z of [-3.66, 3.66]) many(new THREE.BoxGeometry(1.6, 0.012, 0.012), nm, Array.from({ length: 9 }, (_, i) => i), (q, i) => set(q, i, gx + 0.8, i * 0.3, z, 1, 1, 1));
    box(W, 0.9, 0.12, P.paint(0x20304a), mid, 0.45, -far0, 0.02); stand(x0 + 4, x1 - 4, -far0 - 1.6, 9); trees(far0 + 26, 30); return;
  }
  if (name === 'track' || name === 'velodrome') {
    // the straight: eight lanes a runner's 1.22 m wide, the infield in front, a stand behind — or a velodrome's boards, its
    // black, red and blue lines, and its banking rising beyond
    const velo = name === 'velodrome', x0 = Math.min(plan.box.xLo, cx - fw / 2) - 50, x1 = Math.max(plan.box.xHi, cx + fw / 2) + 50, W = x1 - x0, mid = (x0 + x1) / 2, ln = (z, d, cc) => lie(W, d, std({ color: cc, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), mid, 0.014, z);
    if (!velo) {
      const L = 1.22, z1 = L * 1.5, z0 = z1 - 8 * L; lie(W, 8 * L + 0.5, std({ color: 0xb8492f, roughness: 1 }), mid, 0.008, (z0 + z1) / 2); for (let i = 0; i <= 8; i++) ln(z1 - i * L, 0.05, 0xf6f5ee);
      const s0 = plan.things[0]?.pos(plan.things[0].t0 || 0).x ?? 0; lie(0.05, 8 * L, paint, s0, 0.016, (z0 + z1) / 2);
      box(W, 0.9, 0.12, P.paint(0x20304a), mid, 0.45, z0 - 5, 0.02); stand(x0 + 4, x1 - 4, z0 - 6.6, 9); trees(-z0 + 24, 26); return;
    }
    const wood = std({ color: 0xe0b987, roughness: 0.55 }), n = 10, z0 = -2.2; lie(W, 14, wood, mid, 0.008, z0 + 7); ln(-0.55, 0.05, 0x15161a); ln(-1.4, 0.05, 0xc8322c); ln(1.6, 0.9, 0x2f86c4);
    let z = z0, y = 0; for (let i = 0; i < n; i++) { const a = 0.1 + (i / n) * 0.55, d = 0.75, q = mesh(new THREE.PlaneGeometry(W, d + 0.01), wood, false); q.rotation.x = -Math.PI / 2 + a; q.position.set(mid, y + (Math.sin(a) * d) / 2 + 0.008, z - (Math.cos(a) * d) / 2); q.receiveShadow = true; c.add(q); z -= Math.cos(a) * d; y += Math.sin(a) * d; if (i === 5) { const b = mesh(new THREE.PlaneGeometry(W, 0.06), P.matt(0x2f5fb0), false); b.rotation.x = q.rotation.x; b.position.set(mid, y + 0.02, z); c.add(b); } }
    box(W, 1, 0.1, P.paint(0xf2f2ee), mid, y + 0.5, z - 0.05, 0.02); { const g = new THREE.Group(), add = c.add; c.add = (...m) => g.add(...m); stand(x0 + 4, x1 - 4, z - 1.4, 9); c.add = add; g.position.y = y; c.add(g); } box(W, 16, 0.3, P.matt(0xc9d3da), mid, y + 8, z - 11, 0.02); return;
  }
  if (name === 'beach' || name === 'desert') {
    const palm = (x, z, h) => { const g = O.build({ parts: [{ s: 'tube', p: [[0, 0, 0], [0.25, h * 0.35, 0], [0.32, h * 0.7, 0], [0.1, h, 0]], r: 0.15, m: 'darkwood', c: '#8a6b48' }, ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU, q = 2.3; return { s: 'tube', p: [[0.1, h, 0], [0.1 + Math.cos(a) * q * 0.5, h + 0.55, Math.sin(a) * q * 0.5], [0.1 + Math.cos(a) * q, h - 0.5, Math.sin(a) * q]], r: 0.1, m: 'leaf', c: i % 2 ? '#4f8a3a' : '#63a046' }; })] }); g.position.set(x, 0, z); c.add(g); };
    if (name === 'beach') {
      const z0 = -clamp(dist * 0.8, 9, 40); lie(3000, 1600, std({ color: 0x2f8aa6, roughness: 0.2, envMapIntensity: 0.9 }), cx, 0.02, z0 - 800); lie(3000, 1.4, std({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.85 }), cx, 0.03, z0 + 0.2); lie(3000, 4, std({ color: 0xc9b07c, roughness: 0.6 }), cx, 0.012, z0 + 2.6);
      const para = (x, z, cc) => { const g = O.build({ parts: [{ s: 'cyl', r: 0.025, h: 2.2, at: [0, 1.1, 0], m: 'china' }, { s: 'cone', r: 1.15, h: 0.45, n: 12, at: [0, 2.2, 0], m: 'cloth', c: cc }, { s: 'box', d: [1.8, 0.03, 0.75], b: 0.01, at: [0.9, 0.02, 0.6], m: 'cloth', c: '#f0ede2' }, { s: 'box', d: [1.8, 0.034, 0.2], b: 0.01, at: [0.9, 0.021, 0.6], m: 'cloth', c: cc }] }); g.position.set(x, 0, z); g.rotation.z = 0.08; c.add(g); }; para(cx - fw * 0.45 - 3, z0 * 0.55, '#c8402c'); para(cx + fw * 0.4 + 1, z0 * 0.62, '#2f7fb5'); para(cx + fw * 0.15, z0 * 0.7, '#e0b02e');
      for (const s of [-1, 1]) palm(cx + s * (fw * 0.6 + 6), z0 * 0.6, 6 + s);
    } else {
      const D = []; for (let i = 0; i < 26; i++) D.push([cx + R(-1, 1) * (fw * 3 + 160), -R(30, 260), R(14, 46), R(2, 9)]); many(new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, Math.PI / 2), std({ color: 0xe0c083, roughness: 1, map: c.TEX?.sand && c.tiled ? c.tiled(c.TEX.sand(), 6, 6) : null }), D, (q, [x, z, r, h], i) => set(q, i, x, -h * 0.25, z, r, h, r * 0.6, R(-0.5, 0.5)));
      for (let i = 0; i < 8; i++) { const h = R(1.6, 3.4), g = O.build({ parts: [{ s: 'cyl', r: 0.2, h, b: 0.15, at: [0, h / 2, 0], m: 'leaf', c: '#5a8048' }, { s: 'tube', p: [[0, h * 0.45, 0], [0.55, h * 0.45, 0], [0.6, h * 0.78, 0]], r: 0.12, m: 'leaf', c: '#5a8048' }, { s: 'tube', p: [[0, h * 0.32, 0], [-0.5, h * 0.32, 0], [-0.55, h * 0.6, 0]], r: 0.11, m: 'leaf', c: '#537743' }] }); g.position.set(cx + R(-1, 1) * (fw * 0.8 + 10), 0, -R(7, 26)); c.add(g); }
      c.add(SC.rocks(Array.from({ length: 34 }, () => ({ x: cx + R(-1, 1) * (fw + 18), y: 0, z: -R(4, 30), s: R(0.15, 0.7) }))));
    }
  }
}

/** What someone leaves over the sea that is no cliff: a ship's side, a plank run out from its deck; or a shelf of ice. */
export function vessel(kind, { c, SC, std, mesh, plan }) {
  const { THREE, P } = c, O = makeObjects(THREE, c.TEX), [xe, h] = plan.shapes[0].edge, rnd = P.rng(41), R = (a, b) => a + rnd() * (b - a), g = new THREE.Group(); c.add(g);
  if (kind === 'ship') {
    // seen on her quarter, her side to the plank: a hull lofted along z, planked, a gallery at her stern, two masts, sails
    const wood = std({ color: 0x7a4a2a, roughness: 0.75, map: c.TEX?.wood && c.tiled ? c.tiled(c.TEX.wood(), 1, 6) : null }), dark = std({ color: 0x3d2516, roughness: 0.8 }), gold = std({ color: 0xd9a93c, roughness: 0.35, metalness: 0.6 }), deck = std({ color: 0xb98d5c, roughness: 0.8 });
    const L = Math.max(22, h * 4.2), W = L * 0.26, x1 = xe - 1.7, xm = x1 - W / 2, z0 = L * 0.28, zAt = (u) => z0 - u * L, half = (u) => (W / 2) * Math.pow(Math.min(1, Math.sin(Math.PI * clamp(0.13 + u * 0.8, 0, 1)) * 1.12), 0.55), rise = (u) => h * (0.2 * Math.pow(Math.abs(u - 0.35) / 0.65, 2.4));
    const skin = (top, bot, bulge, m) => { const n = 40, v = 8, pos = [], idx = []; for (const s of [1, -1]) { const b0 = pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= v; j++) { const u = i / n, k = j / v, y = bot + (top + rise(u) - bot) * k, w = half(u) * (1 - bulge * (1 - k) ** 2.2); pos.push(xm + s * w, y, zAt(u)); } for (let i = 0; i < n; i++) for (let j = 0; j < v; j++) { const a = b0 + i * (v + 1) + j, q = a + v + 1; if (s > 0) idx.push(a, q, a + 1, a + 1, q, q + 1); else idx.push(a, a + 1, q, a + 1, q + 1, q); } } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 === 0 ? [pos[i + 2] / 6, pos[i + 1] / 2] : [])), 2)); geo.setIndex(idx); geo.computeVertexNormals(); m.side = THREE.DoubleSide; g.add(mesh(geo, m)); };
    skin(h + 0.75, -0.6, 0.42, wood); skin(h - 0.55, h - 0.8, 0, gold); skin(h + 0.95, h + 0.75, 0, dark);
    const sh = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const u = i / 40; sh[i ? 'lineTo' : 'moveTo'](half(u) * 0.97, -zAt(u)); } for (let i = 40; i >= 0; i--) sh.lineTo(-half(i / 40) * 0.97, -zAt(i / 40)); const dk = mesh(new THREE.ShapeGeometry(sh), deck, false); dk.receiveShadow = true; dk.rotation.x = -Math.PI / 2; dk.position.set(xm, h - 0.06, 0); deck.side = THREE.DoubleSide; g.add(dk);
    // gun ports along her side, each with its lid up
    for (let i = 0; i < 7; i++) { const u = 0.14 + i * 0.105, z = zAt(u), x = xm + half(u) * 0.96; for (const [d, m, dx, dy] of [[[0.1, 0.62, 0.7], std({ color: 0x120c08, roughness: 1 }), 0.02, h * 0.55], [[0.08, 0.1, 0.8], gold, 0.1, h * 0.55 + 0.38]]) { const q = P.rounded(...d, 0.02, m); q.position.set(x + dx, dy, z); g.add(q); } const gun = mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.9, 18).rotateZ(Math.PI / 2), std({ color: 0x2a2b2f, roughness: 0.5, metalness: 0.7 })); gun.position.set(x + 0.3, h * 0.55, z); g.add(gun); }
    // the plank: from inside the rail out to the edge the question gives
    const pl = P.rounded(3.4, 0.07, 0.42, 0.015, std({ color: 0xc79a62, roughness: 0.8 })); { const b = new THREE.Box3().setFromObject(pl); pl.position.set(xe - 1.7 - (b.max.x + b.min.x) / 2, h - b.max.y, 0); } g.add(pl);
    // masts, yards and their sails, bellied by the wind
    const sail = std({ color: 0xf1e8d4, roughness: 0.95, side: THREE.DoubleSide }), spar = (r, l, x, y, z, ax) => { const q = mesh(new THREE.CylinderGeometry(r * 0.8, r, l, 14), dark); if (ax) q.rotation.z = Math.PI / 2; q.position.set(x, y, z); g.add(q); };
    for (const [u, k] of [[0.36, 1], [0.68, 0.86]]) { const z = zAt(u), T = L * 0.72 * k; spar(0.2, T, xm, h + T / 2, z); let y = h + T * 0.2; for (const [sh2, w] of [[0.32, 1.35], [0.24, 1.1], [0.17, 0.8]]) { const H2 = T * sh2, W2 = W * w * k; spar(0.09, W2, xm, y + H2, z, true); const s = new THREE.PlaneGeometry(W2 * 0.94, H2 * 0.96, 14, 10), p = s.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.cos((p.getX(i) / W2) * Math.PI) * Math.cos((p.getY(i) / H2) * Math.PI) * H2 * 0.24); s.computeVertexNormals(); const q = mesh(s, sail); q.position.set(xm, y + H2 / 2, z - 0.1); g.add(q); y += H2 * 1.04; } }
    { const z = zAt(0.36), f = O.build({ parts: [{ s: 'box', d: [2.2, 1.3, 0.03], b: 0.01, at: [1.1, 0, 0], m: 'black' }, { s: 'ball', d: [0.44, 0.48, 0.1], at: [1.1, 0.12, 0], m: 'white' }, { s: 'box', d: [0.24, 0.18, 0.08], b: 0.03, at: [1.1, -0.14, 0], m: 'white' }, { s: 'ball', d: [0.12, 0.14, 0.13], at: [1.0, 0.13, 0], m: 'black' }, { s: 'ball', d: [0.12, 0.14, 0.13], at: [1.2, 0.13, 0], m: 'black' }, { s: 'tube', p: [[0.6, -0.5, 0], [1.6, -0.2, 0]], r: 0.05, m: 'white' }, { s: 'tube', p: [[1.6, -0.5, 0], [0.6, -0.2, 0]], r: 0.05, m: 'white' }] }); f.position.set(xm, h + L * 0.72 - 0.4, z); if (/pirate/.test(plan.words || '')) g.add(f); }
    return;
  }
  // ice: a thick shelf with a broken edge, its top at the height the question gives, floes and bergs beyond
  const ice = (seed, w, d, top, x, z, jag) => { const r = P.rng(seed), n = 46, s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = Math.pow(Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5, -0.2) * (1 - jag * r()); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q * w / 2, Math.sin(a) * q * d / 2); } const T = top + 0.7, geo = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: true, bevelThickness: Math.min(0.09, T * 0.12), bevelSize: Math.min(0.12, T * 0.15), bevelSegments: 2, steps: Math.max(3, Math.round(T / 0.45)) }), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getZ(i) / T; if (k > 0.02 && k < 0.98) { const f = 1 + 0.05 * jag * 6 * (Math.sin(k * 11 + p.getX(i) * 1.7 + p.getY(i) * 1.3) * 0.5); p.setX(i, p.getX(i) * f); p.setY(i, p.getY(i) * f); } } geo.rotateX(-Math.PI / 2); geo.computeVertexNormals(); const m = mesh(geo, [std({ color: 0xf5f9fc, roughness: 0.6 }), std({ color: 0x9fd0e6, roughness: 0.22, envMapIntensity: 0.9 })]); const b = new THREE.Box3().setFromObject(m); m.position.set(x - (jag < 0.05 ? b.max.x : 0), top - b.max.y, z); g.add(m); return m; };
  ice(7, 26, 20, h, xe, -5, 0.045);
  for (let i = 0; i < 16; i++) ice(20 + i, R(1.2, 4.5), R(1.2, 4), R(0.1, 0.3), xe + R(3, 34), -R(5, 40), 0.3);
  for (let i = 0; i < 7; i++) { const s = R(9, 26), m = mesh(new THREE.IcosahedronGeometry(1, 2), std({ color: 0xe3f0f7, roughness: 0.5, flatShading: true })), p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const q = 1 + 0.35 * Math.sin(p.getX(k) * 5 + i) * Math.cos(p.getZ(k) * 4 + i * 2); p.setXYZ(k, p.getX(k) * q, p.getY(k) * q * 1.1, p.getZ(k) * q); } m.geometry.computeVertexNormals(); m.scale.set(s, s * R(0.35, 0.8), s * 0.8); m.position.set(xe + (i - 3) * 55 + R(-15, 15), -s * 0.1, -R(110, 230)); g.add(m); }
}
