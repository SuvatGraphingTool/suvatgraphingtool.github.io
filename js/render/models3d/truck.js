// Procedural models for the live 3D stage: a 1950s flatbed lorry and a ship's cannon.
// No imports: THREE is handed in. Parts are merged per material to keep the draw calls low.

function kit(THREE) {
  const place = (q, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const n = q.index ? q.toNonIndexed() : q;
    n.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    return n;
  };
  const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => place(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
  // a cylinder along the named axis; r1 is the radius at the positive end
  const cyl = (r1, r2, len, axis, x, y, z, seg = 14) => place(new THREE.CylinderGeometry(r1, r2, len, seg), x, y, z,
    axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? -Math.PI / 2 : 0);
  const sph = (r, x, y, z, sx = 1, sy = 1, sz = 1) => place(new THREE.SphereGeometry(r, 12, 8).scale(sx, sy, sz), x, y, z);
  const ext = (shape, depth, z0, bevel = 0) => place(new THREE.ExtrudeGeometry(shape, {
    depth, steps: 1, curveSegments: 10, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3,
  }), 0, 0, z0);
  const merge = (list) => {
    let n = 0;
    for (const q of list) n += q.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    for (const q of list) {
      const a = q.attributes;
      pos.set(a.position.array, o * 3);
      if (a.normal) nor.set(a.normal.array, o * 3);
      if (a.uv) uv.set(a.uv.array, o * 2);
      o += a.position.count;
      q.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return out;
  };
  const mesh = (list, mat) => {
    const m = new THREE.Mesh(merge(list), mat);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  };
  return { place, box, cyl, sph, ext, mesh };
}

export function lorry(THREE, tex) {
  const { place, box, cyl, sph, ext, mesh } = kit(THREE);
  const PI = Math.PI, r = 0.062, g = new THREE.Group();
  const T = (name, w, h, paint) => { try { return typeof tex === 'function' ? tex(name, w, h, paint) : null; } catch (e) { return null; } };
  const std = (o) => new THREE.MeshStandardMaterial(o);

  const planks = T('models3d-truck-planks', 128, 128, (c, w, h) => {
    c.fillStyle = '#a9743f'; c.fillRect(0, 0, w, h);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const n = 8, ph = h / n;
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? `rgba(60,30,10,${0.1 + 0.1 * rnd()})` : `rgba(255,225,170,${0.08 + 0.1 * rnd()})`;
      c.fillRect(0, i * ph, w, ph);
      c.fillStyle = 'rgba(70,40,15,0.3)';
      for (let k = 0; k < 12; k++) c.fillRect(rnd() * w, i * ph + rnd() * ph, 10 + rnd() * 40, 1);
      c.fillStyle = '#4a2c12'; c.fillRect(0, i * ph, w, 2);
    }
  });
  const crateT = T('models3d-truck-crate', 64, 64, (c, w, h) => {
    c.fillStyle = '#c99c5c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#8a5f2c'; for (let i = 1; i < 5; i++) c.fillRect(0, i * h / 5, w, 2);
    c.strokeStyle = '#74491f'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
    c.beginPath(); c.moveTo(6, h - 6); c.lineTo(w - 6, 6); c.stroke();
  });

  const paint = new THREE.MeshPhysicalMaterial({ color: 0x0c8f96, roughness: 0.35, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 });
  const cream = new THREE.MeshPhysicalMaterial({ color: 0xf2e7c9, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.15 });
  const chrome = std({ color: 0xffffff, metalness: 1, roughness: 0.15 });
  const dark = std({ color: 0x15161a, roughness: 0.85, metalness: 0.1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fd3e6, roughness: 0.04, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.45 });
  const wood = std({ color: planks ? 0xffffff : 0xa9743f, map: planks, roughness: 0.85 });
  const crateM = std({ color: crateT ? 0xffffff : 0xc99c5c, map: crateT, roughness: 0.8 });
  const tarpM = std({ color: 0x5f7a3a, roughness: 0.95 });
  const warm = std({ color: 0xfff1c4, emissive: 0xffc45a, emissiveIntensity: 1.2, roughness: 0.2 });
  const red = std({ color: 0xd01010, emissive: 0xff1a0a, emissiveIntensity: 0.9, roughness: 0.3 });

  // the cab and bonnet, as one side profile
  const cab = new THREE.Shape();
  cab.moveTo(0.70, 0.145); cab.lineTo(0.70, 0.32);
  cab.quadraticCurveTo(0.70, 0.368, 0.745, 0.368); cab.lineTo(0.79, 0.368);
  cab.quadraticCurveTo(0.822, 0.368, 0.835, 0.335); cab.lineTo(0.862, 0.262);
  cab.bezierCurveTo(0.90, 0.262, 0.955, 0.262, 0.965, 0.215); cab.lineTo(0.968, 0.165);
  cab.quadraticCurveTo(0.968, 0.145, 0.948, 0.145);
  const win = new THREE.Shape();
  win.moveTo(0.722, 0.272); win.lineTo(0.722, 0.338); win.quadraticCurveTo(0.722, 0.352, 0.74, 0.352);
  win.lineTo(0.80, 0.352); win.lineTo(0.822, 0.33); win.lineTo(0.842, 0.272);
  // a mudguard over one wheel (x0 = x1) or over a tandem pair
  const fender = (x0, x1, R, Ri) => {
    const s = new THREE.Shape();
    s.moveTo(x0 - R, r);
    if (x1 > x0) {
      s.absarc(x0, r, R, PI, PI / 2, true); s.lineTo(x1, r + R); s.absarc(x1, r, R, PI / 2, 0, true);
      s.lineTo(x1 + Ri, r);
      s.absarc(x1, r, Ri, 0, PI / 2, false); s.lineTo(x0, r + Ri); s.absarc(x0, r, Ri, PI / 2, PI, false);
    } else {
      s.absarc(x0, r, R, PI, 0, true); s.lineTo(x0 + Ri, r); s.absarc(x0, r, Ri, 0, PI, false);
    }
    return s;
  };

  const P = [ext(cab, 0.2, -0.1, 0.018), sph(1, 0.765, 0.33, 0, 0.07, 0.06, 0.1), sph(1, 0.925, 0.215, 0, 0.055, 0.068, 0.098),
    box(0.055, 0.006, 0.22, 0.868, 0.352, 0, 0, 0, -0.3)];
  const C = [];
  const K = [cyl(0.015, 0.015, 0.3, 'z', 0.984, 0.105, 0), cyl(0.011, 0.011, 0.3, 'z', 0.012, 0.11, 0),
    box(0.008, 0.085, 0.012, 0.991, 0.2, 0), sph(1, 0.93, 0.287, 0, 0.02, 0.006, 0.006),
    cyl(0.009, 0.009, 0.28, 'y', 0.688, 0.28, 0.135), cyl(0.016, 0.016, 0.1, 'y', 0.688, 0.27, 0.135),
    cyl(0.012, 0.009, 0.025, 'y', 0.688, 0.4325, 0.135)];
  const D = [box(0.93, 0.04, 0.15, 0.5, 0.135, 0), box(0.006, 0.08, 0.14, 0.984, 0.2, 0),
    box(0.006, 0.07, 0.185, 0.8654, 0.3047, 0, 0, 0, 0.354), cyl(0.012, 0.012, 0.234, 'z', 0.49, 0.205, 0, 10)];
  const G = [box(0.004, 0.07, 0.185, 0.871, 0.3068, 0, 0, 0, 0.354)];
  const W = [box(0.67, 0.02, 0.3, 0.335, 0.165, 0), box(0.012, 0.13, 0.28, 0.662, 0.24, 0)];
  const L = [], R = [];
  for (let i = 0; i < 4; i++) K.push(box(0.008, 0.008, 0.15, 0.989, 0.17 + i * 0.02, 0));
  for (let k = -1; k <= 1; k++) L.push(sph(1, 0.80, 0.388, k * 0.06, 0.008, 0.006, 0.008));
  for (const s of [-1, 1]) {
    const zf = s > 0 ? 0.096 : -0.146;
    P.push(ext(fender(0.865, 0.865, 0.094, 0.072), 0.05, zf, 0.004), ext(fender(0.15, 0.29, 0.086, 0.07), 0.05, zf, 0.004),
      cyl(0.024, 0.019, 0.05, 'x', 0.95, 0.2, s * 0.112));
    C.push(box(0.235, 0.012, 0.006, 0.8225, 0.228, s * 0.118));
    K.push(box(0.03, 0.012, 0.012, 0.965, 0.105, s * 0.06), box(0.024, 0.006, 0.008, 0.745, 0.252, s * 0.122),
      cyl(0.003, 0.003, 0.03, 'z', 0.845, 0.3, s * 0.132), sph(1, 0.845, 0.305, s * 0.148, 0.012, 0.02, 0.006),
      cyl(0.028, 0.028, 0.12, 'x', 0.5, 0.118, s * 0.105), cyl(0.026, 0.026, 0.006, 'x', 0.975, 0.2, s * 0.112));
    D.push(box(0.105, 0.008, 0.036, 0.752, 0.1, s * 0.13), ext(win, 0.004, s > 0 ? 0.117 : -0.121),
      box(0.07, 0.045, 0.05, 0.62, 0.13, s * 0.115), cyl(0.0315, 0.0315, 0.008, 'z', 0.49, 0.205, s * 0.07));
    G.push(ext(win, 0.003, s > 0 ? 0.122 : -0.125));
    L.push(sph(1, 0.978, 0.2, s * 0.112, 0.01, 0.022, 0.022));
    R.push(box(0.008, 0.022, 0.03, 0.006, 0.138, s * 0.125));
    // low stake sides, forward of the cannon's part of the bed
    for (const x of [0.34, 0.44, 0.54, 0.652]) W.push(box(0.012, 0.075, 0.008, x, 0.2125, s * 0.146));
    W.push(box(0.325, 0.014, 0.006, 0.496, 0.243, s * 0.146));
  }
  g.add(mesh(P, paint), mesh(C, cream), mesh(K, chrome), mesh(D, dark), mesh(G, glass), mesh(W, wood), mesh(L, warm), mesh(R, red),
    mesh([box(0.1, 0.085, 0.12, 0.595, 0.2175, -0.02), box(0.06, 0.05, 0.07, 0.6, 0.285, -0.03, 0, 0.3, 0)], crateM),
    mesh([cyl(0.03, 0.03, 0.23, 'z', 0.49, 0.205, 0, 16)], tarpM));

  // two rear axles and a front one; each group spins about its own z
  const wheels = [0.15, 0.29, 0.865].map((x) => {
    const w = new THREE.Group();
    w.position.set(x, r, 0);
    const tyre = [cyl(0.009, 0.009, 0.25, 'z', 0, 0, 0, 8)], hub = [];
    for (const s of [-1, 1]) {
      tyre.push(place(new THREE.TorusGeometry(r - 0.021, 0.021, 8, 22), 0, 0, s * 0.122));
      hub.push(cyl(0.036, 0.036, 0.03, 'z', 0, 0, s * 0.124, 18), sph(1, 0, 0, s * 0.139, 0.013, 0.013, 0.008));
      for (let i = 0; i < 5; i++) {
        const a = i * 2 * PI / 5;
        tyre.push(cyl(0.008, 0.008, 0.006, 'z', 0.023 * Math.cos(a), 0.023 * Math.sin(a), s * 0.1375, 8));
      }
    }
    w.add(mesh(tyre, dark), mesh(hub, cream));
    g.add(w);
    return w;
  });
  return { g, wheels, r };
}

export function cannon(THREE) {
  const { place, box, cyl, sph, ext, mesh } = kit(THREE);
  const PI = Math.PI, g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x1a1c20, metalness: 0.85, roughness: 0.42 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd2a544, metalness: 1, roughness: 0.25 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a4a22, roughness: 0.8 });
  const rad = (d) => 1.7 + (d - 1.2) * 0.7 / 6.8;          // the barrel's taper, muzzle to breech
  // [radius, distance back from the muzzle]: the bore first, then the outside
  const prof = [[0, 1.2], [1.35, 1.2], [1.35, 0], [1.98, 0], [2.12, 0.2], [2.05, 0.55], [1.78, 0.95], [1.7, 1.2], [rad(8), 8],
    [2.48, 8.5], [2.3, 9], [1.6, 9.3], [0.75, 9.45], [0.55, 9.7], [0, 9.7]].map(([x, y]) => new THREE.Vector2(x, y));
  const I = [place(new THREE.LatheGeometry(prof, 28), 0, 0, 0, 0, 0, -PI / 2), sph(0.62, 10.1, 0, 0),
    cyl(0.55, 0.55, 6.5, 'z', 4.2, -0.3, 0)];
  const B = [1.08, 3.2, 5.6, 8.05].map((d) => cyl(rad(d + 0.2) + 0.13, rad(d - 0.2) + 0.13, 0.4, 'x', d, 0, 0, 24));
  const cheek = new THREE.Shape();
  cheek.moveTo(2.6, -3); cheek.lineTo(9.6, -3); cheek.lineTo(9.6, -2.3); cheek.lineTo(8.4, -2.3); cheek.lineTo(8.4, -1.7);
  cheek.lineTo(7.0, -1.7); cheek.lineTo(7.0, -1.0); cheek.lineTo(5.4, -1.0); cheek.lineTo(5.4, -0.1); cheek.lineTo(2.9, -0.1);
  cheek.lineTo(2.6, -0.9);
  const W = [box(7.2, 0.45, 6.2, 6.1, -2.775, 0), box(0.5, 1.0, 4.9, 3.0, -2.5, 0)];
  for (const s of [-1, 1]) {
    W.push(ext(cheek, 0.65, s > 0 ? 2.45 : -3.1));
    B.push(cyl(0.8, 0.8, 0.7, 'z', 4.2, -0.3, s * 2.78, 16));
  }
  g.add(mesh(I, iron), mesh(B, brass), mesh(W, wood));
  return g;
}
