// scenery3d.js — the country round a scene description's course (js/render/course3d.js): trees that read
// as trees, grass in the foreground, rocks, hedges, fields seen from the air, a far treeline and ridges
// against the sky. Depth in three layers — tufts and stones in front, trees and hedges behind the motion,
// silhouettes on the horizon — as the experiments' own sets have it (js/render/sets3d/jungle.js).
//
// No imports: THREE and the painter (c.tex) come in on c. Every texture is painted once, by name, and kept.
// Foliage is alpha-tested cards (bunches of leaves painted on a canvas) round a dark core, so a crown is
// dense where it should be and ragged at its edge; each card is tinted by where it is in the crown (lit
// on top and on the sun's side, dark underneath). Nothing here moves.

const TAU = Math.PI * 2;
const lcg = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);

/* ── the painters ─────────────────────────────────────────────────────────────── */

function paintLeaves(g, w, h) {
  const r = lcg(711); g.clearRect(0, 0, w, h);
  // a bunch of small oval leaves, darker inside, lit at the rim: the edge breaks up against the sky
  for (let k = 0; k < 170; k++) {
    const a = r() * TAU, d = Math.sqrt(r()) * w * 0.42, x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d * 0.9;
    const L = w * (0.06 + r() * 0.05), W = L * (0.5 + r() * 0.2), lit = 26 + (1 - d / (w * 0.42)) * -8 + r() * 22 + (y < h / 2 ? 8 : 0);
    g.save(); g.translate(x, y); g.rotate(r() * TAU);
    g.fillStyle = `hsl(${88 + r() * 26},${42 + r() * 18}%,${lit}%)`;
    g.beginPath(); g.ellipse(0, 0, L, W, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(20,40,10,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke();
    g.restore();
  }
}
function paintTuft(g, w, h) {
  const r = lcg(97); g.clearRect(0, 0, w, h);
  for (let k = 0; k < 46; k++) {
    const x0 = w * (0.2 + r() * 0.6), lean = (r() - 0.5) * w * 0.5, top = h * (0.05 + r() * 0.45), wd = 2 + r() * 3;
    g.fillStyle = `hsl(${70 + r() * 30},${40 + r() * 20}%,${30 + r() * 26}%)`;
    g.beginPath(); g.moveTo(x0 - wd, h); g.quadraticCurveTo(x0 + lean * 0.4, (top + h) / 2, x0 + lean, top); g.quadraticCurveTo(x0 + lean * 0.4 + wd, (top + h) / 2, x0 + wd, h); g.closePath(); g.fill();
  }
}
function paintNeedles(g, w, h) {
  const r = lcg(23); g.fillStyle = '#3c5a3a'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 2600; k++) { const x = r() * w, y = r() * h, l = 3 + r() * 6; g.strokeStyle = `hsla(${110 + r() * 30},${30 + r() * 20}%,${18 + r() * 30}%,0.8)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * l, y + l); g.stroke(); }
}
function paintTreeline(g, w, h) {
  const r = lcg(151); g.clearRect(0, 0, w, h);
  // round crowns and the odd poplar, in one flat colour: the material tints it to the haze
  g.fillStyle = '#ffffff';
  let x = -20;
  while (x < w + 20) {
    const poplar = r() < 0.12, rad = h * (poplar ? 0.09 : 0.1 + r() * 0.16), y = h * (0.86 - r() * 0.34) - (poplar ? h * 0.25 : 0);
    if (poplar) { g.beginPath(); g.ellipse(x, y, rad * 0.55, h * 0.36, 0, 0, TAU); g.fill(); }
    else for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + (r() - 0.5) * rad, y + (r() - 0.3) * rad * 0.6, rad * (0.55 + r() * 0.5), 0, TAU); g.fill(); }
    g.fillRect(x - rad, y, rad * 2, h - y);
    x += rad * (0.8 + r() * 0.8);
  }
}
function paintBark(g, w, h) {
  const r = lcg(5); g.fillStyle = '#6b5644'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 90; k++) { const x = r() * w; g.strokeStyle = `rgba(${r() < 0.5 ? '30,22,14' : '160,140,115'},${0.2 + r() * 0.3})`; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 16) g.lineTo(x + (r() - 0.5) * 5, y); g.stroke(); }
}
function paintShadow(g, w, h) {
  const q = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  q.addColorStop(0, 'rgba(0,0,0,0.62)'); q.addColorStop(0.45, 'rgba(0,0,0,0.32)'); q.addColorStop(1, 'rgba(0,0,0,0)');
  g.clearRect(0, 0, w, h); g.fillStyle = q; g.fillRect(0, 0, w, h);
}

/** Value noise, 0..1. */
export function noise2(x, y) {
  const hs = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hs(i, j), b = hs(i + 1, j), c = hs(i, j + 1), d = hs(i + 1, j + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/** The country's makings, for one scene. */
export function makeScenery(c, { seed = 7, sun = [1.5, 0.62, 0.3], snow = false } = {}) {
  const { THREE } = c, rnd = lcg(seed * 7919 + 13);
  const R = (a, b) => a + (b - a) * rnd();
  const S = new THREE.Vector3(...sun).normalize();
  const tex = (name, w, h, paint, srgb = true) => { try { return c.tex ? c.tex(name, w, h, paint, srgb) : null; } catch { return null; } };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3(), C = new THREE.Color();
  const leafT = tex('scenery-leaves', 256, 256, paintLeaves), tuftT = tex('scenery-tuft', 128, 128, paintTuft), barkT = tex('scenery-bark', 128, 256, paintBark), lineT = tex('scenery-treeline', 1024, 256, paintTreeline), shadowT = tex('scenery-shadow', 128, 128, paintShadow);
  const leafM = std({ map: leafT, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75, color: 0xffffff }); leafM.userData.peek = 'leaf'; leafM.userData.peekTint = [0.16, 0.3, 0.08];   // (what tools/peek3d.mjs, which has no textures, takes the painted leaves' colour to be)
  const coreM = std({ color: 0x24381c, roughness: 0.95 });
  const barkM = std({ map: barkT, color: 0xb0a090, roughness: 0.95 }); barkM.userData.peekTint = [0.15, 0.1, 0.07];
  const tuftM = std({ map: tuftT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9, color: snow ? 0xbfc9b8 : 0xffffff }); tuftM.userData.peek = 'tuft'; tuftM.userData.peekTint = [0.2, 0.32, 0.1];
  const needleM = std({ map: tex('scenery-needles', 128, 128, paintNeedles), roughness: 0.92, vertexColors: true, flatShading: true }); needleM.userData.peekTint = [0.05, 0.11, 0.05];
  const inst = (geo, mat, n, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.count = n; m.castShadow = shadow; m.receiveShadow = true; return m; };
  const shade = (y01, side) => Math.max(0.35, Math.min(1.25, 0.55 + 0.45 * y01 + 0.25 * side));

  /** Broad-leaved trees: [{ x, y, z, h }]. */
  function broadleaf(list) {
    const g = new THREE.Group(); if (!list.length) return g;
    const per = 30, cards = inst(cardGeo(), leafM, list.length * per), cores = inst(new THREE.IcosahedronGeometry(1, 2), coreM, list.length * 3);
    const trunkG = new THREE.CylinderGeometry(0.55, 1, 1, 9, 1).translate(0, 0.5, 0), trunks = inst(trunkG, barkM, list.length * 3);
    let k = 0, kc = 0, kt = 0;
    for (const t of list) {
      const H = t.h, cy = t.y + H * 0.6, rx = H * (0.3 + rnd() * 0.08), ry = H * 0.3, rz = rx * 0.95, tw = H * 0.035;
      // the trunk and two limbs into the crown
      trunks.setMatrixAt(kt++, M4.compose(V.set(t.x, t.y - 0.3, t.z), Q.setFromEuler(E.set(R(-0.05, 0.05), 0, R(-0.05, 0.05))), SC.set(tw, H * 0.62, tw)));
      for (const sd of [-1, 1]) trunks.setMatrixAt(kt++, M4.compose(V.set(t.x, t.y + H * 0.38, t.z), Q.setFromEuler(E.set(R(-0.3, 0.3), 0, sd * R(0.5, 0.8))), SC.set(tw * 0.55, H * 0.3, tw * 0.55)));
      // a dark core, so the crown is never see-through
      for (let j = 0; j < 3; j++) cores.setMatrixAt(kc++, M4.compose(V.set(t.x + R(-0.3, 0.3) * rx, cy + R(-0.2, 0.25) * ry, t.z + R(-0.3, 0.3) * rz), Q.identity(), SC.set(rx * 0.72, ry * 0.62, rz * 0.72)));
      // the leaves: cards over the crown's surface, lit by height and towards the sun
      for (let j = 0; j < per; j++) {
        const u = rnd() * TAU, v = Math.acos(R(-0.75, 1)), sx = Math.sin(v) * Math.cos(u), sy = Math.cos(v), sz = Math.sin(v) * Math.sin(u), out = R(0.8, 1.05);
        V.set(t.x + sx * rx * out, cy + sy * ry * out, t.z + sz * rz * out);
        const s = H * R(0.26, 0.36), lit = shade((sy + 1) / 2, sx * S.x + sz * S.z);
        cards.setMatrixAt(k, M4.compose(V, Q.setFromEuler(E.set(R(-0.5, 0.5), R(0, TAU), R(-0.5, 0.5))), SC.set(s, s, s)));
        cards.setColorAt(k++, C.setRGB(0.62 * lit, 0.78 * lit, 0.5 * lit));
      }
    }
    g.add(trunks, cores, cards);
    return g;
  }
  /** Conifers: [{ x, y, z, h }], snow on their tiers where it lies. */
  function conifers(list) {
    const g = new THREE.Group(); if (!list.length) return g;
    const tiers = 6, geo = jaggedCone(), m = inst(geo, needleM, list.length * tiers), trunks = inst(new THREE.CylinderGeometry(0.6, 1, 1, 7).translate(0, 0.5, 0), barkM, list.length);
    let k = 0, kt = 0;
    list.forEach((t) => {
      const H = t.h, w = H * R(0.2, 0.26);
      trunks.setMatrixAt(kt++, M4.compose(V.set(t.x, t.y - 0.2, t.z), Q.identity(), SC.set(H * 0.025, H * 0.3, H * 0.025)));
      for (let j = 0; j < tiers; j++) {
        const u = j / tiers, r = w * (1 - u * 0.82), y = t.y + H * (0.16 + u * 0.72), th = H * 0.27 * (1 - u * 0.35);
        m.setMatrixAt(k, M4.compose(V.set(t.x, y, t.z), Q.setFromEuler(E.set(0, R(0, TAU), 0)), SC.set(r, th, r)));
        const v = R(0.75, 1.1); m.setColorAt(k++, C.setRGB(0.55 * v, 0.72 * v, 0.6 * v));
      }
    });
    g.add(trunks, m);
    return g;
  }
  function jaggedCone() {
    const geo = new THREE.ConeGeometry(1, 1, 14, 2, false), p = geo.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), base = y < -0.49;
      if (base) { const j = 1 + 0.16 * Math.sin(a * 7) + 0.08 * Math.sin(a * 13); p.setX(i, p.getX(i) * j); p.setZ(i, p.getZ(i) * j); p.setY(i, y - 0.06 * Math.abs(Math.sin(a * 7))); }
      const up = (y + 0.5);   // 0 at the rim, 1 at the tip
      if (snow) { const s = up > 0.35 ? 1 : 0.55; col.push(0.55 + 0.45 * s, 0.6 + 0.4 * s, 0.62 + 0.38 * s); }
      else { const v = 0.55 + 0.45 * up; col.push(v, v, v); }
    }
    geo.translate(0, 0.5, 0); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    return geo;
  }
  function cardGeo() {
    const a = new THREE.PlaneGeometry(1, 1), b = new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2), d = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    return merge([a, b, d]);
  }
  function merge(gs) {
    const pos = [], nor = [], uv = [], idx = []; let o = 0;
    for (const q of gs) { const p = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), Math.abs(n.getY(i)) + 0.5, n.getZ(i)); uv.push(u.getX(i), u.getY(i)); } for (let i = 0; i < q.index.count; i++) idx.push(q.index.getX(i) + o); o += p.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  }
  /** Grass tufts: [{ x, y, z, s }]. */
  function tufts(list) {
    const m = inst(cardGeo(), tuftM, list.length, false);
    list.forEach((t, i) => { m.setMatrixAt(i, M4.compose(V.set(t.x, t.y + t.s * 0.42, t.z), Q.setFromEuler(E.set(0, R(0, TAU), 0)), SC.set(t.s * 1.3, t.s, t.s * 1.3))); m.setColorAt(i, C.setRGB(R(0.75, 1), R(0.8, 1), R(0.6, 0.85))); });
    return m;
  }
  /** Stones and boulders: [{ x, y, z, s, sink }], weathered and sat into the ground. */
  function rocks(list, color = 0xa49a8a) {
    const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const n = 1 + 0.22 * (noise2(V.x * 2.2 + 5, V.z * 2.2 + V.y) - 0.5) + 0.1 * (noise2(V.x * 6, V.y * 6) - 0.5); p.setXYZ(i, V.x * n, Math.min(V.y * n, 0.62), V.z * n); const v = 0.62 + 0.38 * (V.y + 1) / 2; col.push(v, v, v * 0.97); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = inst(geo, std({ color, roughness: 0.93, vertexColors: true, map: c.TEX?.rock ? c.TEX.rock() : null }), list.length);
    list.forEach((t, i) => { m.setMatrixAt(i, M4.compose(V.set(t.x, t.y - t.s * (t.sink ?? 0.25), t.z), Q.setFromEuler(E.set(R(-0.2, 0.2), R(0, TAU), R(-0.2, 0.2))), SC.set(t.s * R(1, 1.5), t.s * R(0.55, 0.85), t.s * R(0.9, 1.3)))); m.setColorAt(i, C.setRGB(R(0.85, 1.05), R(0.85, 1.02), R(0.85, 1))); });
    return m;
  }
  /** A far treeline: a band of painted crowns, tinted to the haze, on an arc round the place. */
  function treeline({ cx, cz = 0, r, h, color }) {
    const geo = new THREE.CylinderGeometry(r, r, h, 72, 1, true, Math.PI * 0.6, Math.PI * 0.8); geo.translate(0, h / 2 - 1, 0);
    const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 9);
    const t = lineT ? lineT.clone() : null; if (t) { t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; }
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, color, alphaTest: 0.5, side: THREE.DoubleSide, fog: true }));
    m.material.userData.peek = 'treeline';
    m.position.set(cx, 0, cz); return m;
  }
  /** A ridge of hills or mountains against the sky: a jagged silhouette from x0 to x1, at z, its foot at y0. */
  function ridge({ x0, x1, z, y0 = 0, h, color, jag = 0.5, peaks = 6, snowline = null, seedR = 1 }) {
    const n = 160, pos = [], col = [], idx = [], base = new THREE.Color(color), white = new THREE.Color(0xf4f6fa);
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = x0 + (x1 - x0) * u;
      const y = y0 + h * (0.45 + 0.4 * noise2(u * peaks + seedR * 3.1, seedR) + jag * 0.25 * (noise2(u * peaks * 4 + seedR, 7) - 0.5) + jag * 0.1 * (noise2(u * peaks * 13, 3) - 0.5));
      pos.push(x, y0 - 2, z, x, y, z);
      const top = snowline != null && y > snowline ? white : base;
      col.push(base.r, base.g, base.b, top.r, top.g, top.b);
      if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));   // (its haze is in its colour: the scene's fog would wash it out at that distance)
  }
  /** Fields seen from the air: a patchwork of crops and pasture with hedges between, over x0..x1 and z0..z1, on y = 0. */
  function farmland({ x0, x1, z0, z1, cell = 90, river = null, road = null }) {
    const g = new THREE.Group(), pos = [], col = [], idx = [], crops = [0x6f9a4a, 0x86a94e, 0xb9a85a, 0x8c9a42, 0x5f8a44, 0xa7b46a, 0xc9b26a, 0x7a8f48, 0x9a7a4a];
    const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell);
    const jit = (i, j) => [x0 + i * cell + (i > 0 && i < nx ? (noise2(i * 3.1, j * 1.7) - 0.5) * cell * 0.5 : 0), z0 + j * cell + (j > 0 && j < nz ? (noise2(i * 1.3, j * 2.9) - 0.5) * cell * 0.5 : 0)];
    const hedges = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a = jit(i, j), b = jit(i + 1, j), cc = jit(i + 1, j + 1), d = jit(i, j + 1), k = pos.length / 3;
      for (const q of [a, b, cc, d]) pos.push(q[0], 0.02, q[1]);
      C.setHex(crops[Math.floor(noise2(i * 7.7, j * 5.3) * crops.length * 0.999)]);
      for (let v = 0; v < 4; v++) { const s = 0.92 + 0.12 * noise2(i + v, j); col.push(C.r * s, C.g * s, C.b * s); }
      idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
      if (rnd() < 0.8) hedges.push([a, b]); if (rnd() < 0.8) hedges.push([a, d]);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const fm = new THREE.Mesh(geo, std({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 })); fm.receiveShadow = true; g.add(fm);
    // the hedges, and trees standing in them
    const hm = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), std({ color: 0x3f5a2c, roughness: 1 }), hedges.length), trees = [];
    hedges.forEach(([a, b], i) => {
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      hm.setMatrixAt(i, M4.compose(V.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2), Q.setFromEuler(E.set(0, -Math.atan2(dz, dx), 0)), SC.set(L, 2.2, 2.4)));
      const nT = Math.floor(L / 40 * rnd()); for (let q = 0; q < nT; q++) { const u = rnd(); trees.push({ x: a[0] + dx * u, y: 0, z: a[1] + dz * u, h: R(9, 15) }); }
    });
    g.add(hm, broadleaf(trees));
    if (road) { const rm = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, road.w || 8), std({ color: 0x4a4b4f, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3 })); rm.rotation.x = -Math.PI / 2; rm.position.set((x0 + x1) / 2, 0.05, road.z); rm.receiveShadow = true; g.add(rm); }
    if (river) {
      const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push(new THREE.Vector3(x0 + (x1 - x0) * u, 0.08, river.z + Math.sin(u * 7) * river.amp)); }
      const curve = new THREE.CatmullRomCurve3(pts), sh = new THREE.Shape(); sh.moveTo(-river.w / 2, 0); sh.lineTo(river.w / 2, 0);
      const rg = []; const rp = []; const ri = [];
      for (let i = 0; i <= 200; i++) { const q = curve.getPoint(i / 200), tg = curve.getTangent(i / 200); const nxv = -tg.z, nzv = tg.x; rp.push(q.x + nxv * river.w / 2, 0.08, q.z + nzv * river.w / 2, q.x - nxv * river.w / 2, 0.08, q.z - nzv * river.w / 2); if (i < 200) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const rgeo = new THREE.BufferGeometry(); rgeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rgeo.setIndex(ri); rgeo.computeVertexNormals();
      const wm = new THREE.Mesh(rgeo, std({ color: 0x3f6f8a, roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 })); g.add(wm); rg.push(wm);
    }
    return g;
  }
  /** A soft dark patch on the ground under a thing: [{ x, y, z, r }] fixed, or live(get) for one that moves. */
  function contact(r0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowT, transparent: true, depthWrite: false, opacity: 0.9, polygonOffset: true, polygonOffsetFactor: -6 }));
    m.material.userData.peek = 'shadow'; m.renderOrder = 2; m.scale.set(r0 * 2, 1, r0 * 2);
    return m;
  }
  return { broadleaf, conifers, tufts, rocks, treeline, ridge, farmland, contact, R, rnd };
}
