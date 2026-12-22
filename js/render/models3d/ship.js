// A small wooden gaff cutter, built procedurally. No imports: THREE is handed in.
// hull: unit = ship length, deck at y = 0.   tall: x, z in ship lengths, y 0..1 up the mast.
// top: masthead fittings, origin at the masthead.
// The column in front of the mast (|x| <= 0.07, z > -0.012) is kept clear for the falling ball.

export function sailingShip(THREE, tex) {
  const hull = new THREE.Group(), tall = new THREE.Group(), top = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const X0 = -0.62, X1 = 0.5, KEEL = -0.2;

  // ---------- textures ----------
  const hullTex = tex('ship-hull-paint', 1024, 256, (c, w, h) => {
    const Y = (y) => h * (1 - (y - KEEL + 0.01) / 0.3);
    const band = (y0, y1, col) => { c.fillStyle = col; c.fillRect(0, Y(y1), w, Y(y0) - Y(y1) + 1); };
    band(-0.22, -0.125, '#a23324'); band(-0.125, -0.111, '#eadfc4'); band(-0.111, -0.04, '#4b2d1b');
    band(-0.04, -0.014, '#e0a63c'); band(-0.014, 0.1, '#1f3d47');
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1.5;
    for (let y = -0.2, i = 0; y < 0.09; y += 0.0125, i++) {
      c.beginPath(); c.moveTo(0, Y(y)); c.lineTo(w, Y(y)); c.stroke();
      for (let x = (i * 137) % 90; x < w; x += 90) { c.beginPath(); c.moveTo(x, Y(y)); c.lineTo(x, Y(y + 0.0125)); c.stroke(); }
    }
  });
  const deckTex = tex('ship-deck-planks', 256, 256, (c, w, h) => {
    c.fillStyle = '#dcc08f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,240,210,0.12)' : 'rgba(90,60,30,0.08)'; c.fillRect(0, i * h / 8, w, h / 8);
      c.fillStyle = 'rgba(70,45,25,0.55)'; c.fillRect(0, i * h / 8, w, 2); c.fillRect((i * 97) % w, i * h / 8, 2, h / 8);
    }
  });
  const sailTex = tex('ship-sail-canvas', 256, 256, (c, w, h) => {
    c.fillStyle = '#f1e6cc'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? 'rgba(170,140,95,0.12)' : 'rgba(255,255,255,0.10)'; c.fillRect(i * w / 6, 0, w / 6, h);
      c.fillStyle = 'rgba(140,110,70,0.65)'; c.fillRect(i * w / 6, 0, 2, h);
    }
    c.fillStyle = 'rgba(140,110,70,0.55)';
    for (const y of [0.62, 0.8]) { c.fillRect(0, y * h, w, 2); for (let x = 10; x < w; x += 21) c.fillRect(x, y * h + 2, 2, 9); }
  });
  const flagTex = tex('ship-flag-ensign', 64, 32, (c, w, h) => {
    c.fillStyle = '#c62a20'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f4e3b0'; c.fillRect(0, h * 0.4, w, h * 0.2); c.fillRect(w * 0.28, 0, w * 0.14, h);
  });

  // ---------- materials ----------
  const S = (o) => new THREE.MeshStandardMaterial(o), DS = THREE.DoubleSide;
  const hullMat = new THREE.MeshPhysicalMaterial({ map: hullTex, roughness: 0.6, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.5, side: DS });
  const deckMat = S({ map: deckTex, roughness: 0.85, side: DS });
  const darkWood = S({ color: 0x3a2416, roughness: 0.7 });
  const sparWood = S({ color: 0xb8793f, roughness: 0.5 });
  const cream = S({ color: 0xeadfc4, roughness: 0.6, side: DS });
  const iron = S({ color: 0x23262b, metalness: 0.85, roughness: 0.4 });
  const brass = S({ color: 0xd9a441, metalness: 0.9, roughness: 0.3 });
  const glow = S({ color: 0xffc56b, emissive: 0xff9a30, emissiveIntensity: 2.4, roughness: 0.4 });
  const sailMat = S({ map: sailTex, roughness: 0.92, side: DS, emissive: 0x4a3c28, emissiveIntensity: 0.35 });
  const flagMat = S({ map: flagTex, roughness: 0.8, side: DS });
  const rope = new THREE.LineBasicMaterial({ color: 0x2a2018 });

  // ---------- geometry helpers ----------
  const bins = [];
  const put = (group, mat, geo) => {
    let b = bins.find((q) => q.group === group && q.mat === mat);
    if (!b) bins.push(b = { group, mat, geos: [] });
    b.geos.push(geo); return geo;
  };
  const at = (geo, x, y, z, rx = 0, ry = 0, rz = 0) =>
    geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
  const box = (w, h, d, x, y, z, rx, ry, rz) => at(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
  const cyl = (r1, r2, h, n, x, y, z, open = false) => at(new THREE.CylinderGeometry(r1, r2, h, n, 1, open), x, y, z);
  const spar = (a, b, r1, r2, seg = 7) => {
    const d = b.clone().sub(a), len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
    return new THREE.CylinderGeometry(r2, r1, len, seg)
      .applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, V(1, 1, 1)));
  };
  const grid = (nu, nv, f, flip) => { // f(u, v) -> [x, y, z, s, t]
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(p[3], p[4]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const merge = (geos) => {
    const names = ['position', 'normal', 'uv'], size = [3, 3, 2], out = [[], [], []];
    for (const g0 of geos) {
      const g = g0.index ? g0.toNonIndexed() : g0;
      names.forEach((n, i) => { const a = g.getAttribute(n).array; for (let k = 0; k < a.length; k++) out[i].push(a[k]); });
    }
    const m = new THREE.BufferGeometry();
    names.forEach((n, i) => m.setAttribute(n, new THREE.Float32BufferAttribute(out[i], size[i])));
    return m;
  };
  const lines = (group, pts) => {
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), rope);
    l.castShadow = true; l.receiveShadow = true; group.add(l);
  };

  // ---------- hull shape ----------
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const tOf = (x) => (x - X0) / (X1 - X0);
  const beam = (x) => { const t = tOf(x);
    return Math.max(0.0008, 0.13 * (1 - Math.pow(Math.max(0, (t - 0.45) / 0.55), 2.2)) * (0.7 + 0.3 * sm(0, 0.35, t))); };
  const sheer = (x) => 0.012 + 0.05 * Math.pow(x > 0 ? x / X1 : x / X0, 2);
  const keel = (x) => { const t = tOf(x);
    return KEEL + 0.07 * Math.pow(Math.max(0, (t - 0.62) / 0.38), 2) + 0.05 * Math.pow(Math.max(0, (0.22 - t) / 0.22), 2); };
  const secA = (u, a, sgn) => {
    const xs = X0 + (X1 - X0) * u, sh = sheer(xs), k = keel(xs), f = Math.pow(Math.max(0, Math.cos(a)), 1.3);
    const y = sh - (sh - k) * f;
    const x = xs - 0.1 * sm(0.7, 1, u) * f + 0.05 * (1 - sm(0, 0.3, u)) * f;
    return [x, y, sgn * beam(xs) * Math.pow(Math.max(0, Math.sin(a)), 0.55), u, (y - KEEL + 0.01) / 0.3];
  };
  const H = Math.PI / 2;
  put(hull, hullMat, grid(44, 12, (u, v) => secA(u, v * H, 1), false));
  put(hull, hullMat, grid(44, 12, (u, v) => secA(u, v * H, -1), true));
  put(hull, hullMat, grid(12, 1, (a, b) => secA(0, a * H, b * 2 - 1), true));
  put(hull, deckMat, grid(44, 1, (u, w) => {
    const xs = X0 + (X1 - X0) * u, sh = sheer(xs), k = keel(xs);
    const p = secA(u, Math.acos(Math.pow(sh / (sh - k), 1 / 1.3)), w * 2 - 1);
    return [p[0], 0, p[2] * 0.995, p[0] * 5, p[2] * 6];
  }, true));
  put(hull, darkWood, spar(V(0.405, -0.135, 0), V(0.506, 0.072, 0), 0.006, 0.006, 4));   // stem post
  put(hull, darkWood, box(0.04, 0.13, 0.012, -0.602, -0.125, 0, 0, 0, 0.23));            // rudder

  // gunwale rail on posts, with a gangway left open amidships
  const rail = (xa, xb, sgn) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const x = xa + (xb - xa) * i / 10; pts.push(V(x, sheer(x) + 0.03, sgn * (beam(x) - 0.004))); }
    put(hull, sparWood, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.0055, 5));
    for (const p of pts) put(hull, darkWood, box(0.006, 0.032, 0.006, p.x, p.y - 0.016, p.z));
  };
  for (const s of [1, -1]) { rail(-0.6, -0.09, s); rail(0.09, 0.44, s); }

  // deck furniture (all at |x| > 0.07)
  put(hull, cream, box(0.16, 0.055, 0.12, -0.34, 0.0275, 0));                            // deckhouse
  put(hull, darkWood, box(0.18, 0.008, 0.14, -0.34, 0.059, 0));
  for (const dx of [-0.05, 0, 0.05]) put(hull, glow, box(0.024, 0.02, 0.004, -0.34 + dx, 0.032, 0.0605));
  put(hull, darkWood, box(0.1, 0.012, 0.09, 0.2, 0.006, 0));                             // hatch
  put(hull, sparWood, box(0.085, 0.006, 0.075, 0.2, 0.014, 0));
  put(hull, sparWood, cyl(0.013, 0.013, 0.03, 8, 0.31, 0.015, -0.05));                   // barrels
  put(hull, sparWood, cyl(0.013, 0.013, 0.03, 8, 0.338, 0.015, -0.028));
  put(hull, darkWood, box(0.012, 0.045, 0.02, -0.5, 0.0225, 0));                         // wheel
  put(hull, sparWood, at(new THREE.TorusGeometry(0.024, 0.0035, 6, 18), -0.512, 0.052, 0, 0, 0.9, 0));
  for (let k = 0; k < 3; k++) put(hull, sparWood, box(0.058, 0.003, 0.003, -0.512, 0.052, 0, 0, 0.9, k * Math.PI / 3));
  put(hull, sparWood, spar(V(0.38, 0.04, 0), V(0.69, 0.125, 0), 0.008, 0.0045));         // bowsprit

  // anchor, catted on the near bow
  const xa = 0.36, za = beam(xa) + 0.008;
  put(hull, iron, box(0.006, 0.075, 0.006, xa, -0.035, za));
  put(hull, iron, box(0.045, 0.006, 0.006, xa, 0, za));
  put(hull, iron, at(new THREE.TorusGeometry(0.022, 0.0035, 5, 10, Math.PI), xa, -0.05, za, 0, 0, Math.PI));
  put(hull, iron, at(new THREE.TorusGeometry(0.007, 0.002, 4, 8), xa, 0.008, za));

  // lanterns fore and aft
  const lantern = (x, y, z) => {
    put(hull, glow, cyl(0.011, 0.008, 0.024, 6, x, y, z));
    put(hull, brass, at(new THREE.ConeGeometry(0.014, 0.012, 6), x, y + 0.018, z));
    put(hull, iron, cyl(0.002, 0.002, 0.05, 4, x, y - 0.037, z));
  };
  lantern(-0.61, 0.127, 0); lantern(0.41, 0.118, 0);
  lines(hull, [V(0.69, 0.123, 0), V(0.425, -0.09, 0)]);                                  // bobstay

  // ---------- mast, spars and sails (stretched space) ----------
  put(tall, sparWood, cyl(0.0055, 0.009, 1, 10, 0, 0.5, 0));
  put(tall, darkWood, cyl(0.03, 0.024, 0.012, 12, 0, 0.895, -0.046));                    // crow's nest, behind
  put(tall, cream, cyl(0.031, 0.03, 0.045, 12, 0, 0.923, -0.046, true));
  put(tall, darkWood, box(0.012, 0.01, 0.018, 0, 0.886, -0.022));
  put(tall, sparWood, spar(V(-0.012, 0.2, -0.02), V(-0.54, 0.208, -0.02), 0.0055, 0.004));   // boom
  put(tall, sparWood, spar(V(-0.012, 0.775, -0.02), V(-0.41, 0.932, -0.02), 0.005, 0.0035)); // gaff
  const sail = (c00, c10, c01, c11, belly, nu, nv) => grid(nu, nv, (u, v) => {
    const a = c00.clone().lerp(c10, u), b = c01.clone().lerp(c11, u); a.lerp(b, v);
    return [a.x, a.y, a.z - belly * Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.12 + 0.88 * v)), u, v];
  }, false);
  put(tall, sailMat, sail(V(-0.02, 0.215, -0.021), V(-0.5, 0.222, -0.021), V(-0.02, 0.77, -0.021), V(-0.395, 0.922, -0.021), 0.035, 10, 10));
  const head = V(0.025, 0.87, -0.016);
  put(tall, sailMat, sail(V(0.11, 0.2, -0.016), V(0.67, 0.158, -0.004), head, head, 0.03, 8, 10));

  const L = [];
  L.push(V(0, 0.93, -0.014), V(0.685, 0.15, -0.006));          // forestay
  L.push(V(0, 0.955, -0.014), V(-0.54, 0.21, -0.02));          // topping lift
  L.push(V(0, 0.97, -0.014), V(-0.21, 0.853, -0.02));          // peak halyard
  L.push(V(-0.5, 0.2, -0.02), V(-0.56, 0.07, -0.02));          // mainsheet
  L.push(V(0.11, 0.2, -0.016), V(0.09, 0.03, -0.09));          // jib sheet
  const mh = V(0, 0.875, -0.014), feet = [-0.09, -0.03, 0.04, 0.1].map((x) => V(x, 0.03, -beam(x) + 0.006));
  for (const f of feet) L.push(mh, f);                          // shrouds, far side only
  for (let s = 0.25; s < 0.95; s += 0.11) L.push(mh.clone().lerp(feet[0], s), mh.clone().lerp(feet[3], s));
  lines(tall, L);

  // ---------- masthead ----------
  put(top, brass, cyl(0.0075, 0.0075, 0.02, 10, 0, -0.024, 0));
  put(top, sparWood, cyl(0.0015, 0.0015, 0.11, 5, 0, 0.02, -0.02));
  put(top, flagMat, grid(8, 2, (u, v) =>
    [-0.003 - 0.085 * u, 0.034 + 0.038 * v - 0.006 * u * u, -0.02 - 0.009 * u * (0.5 + 0.5 * Math.sin(u * 7)), u, v], false));

  for (const b of bins) {
    const m = new THREE.Mesh(merge(b.geos), b.mat);
    m.castShadow = true; m.receiveShadow = true;
    b.group.add(m);
  }
  return { hull, tall, top };
}
