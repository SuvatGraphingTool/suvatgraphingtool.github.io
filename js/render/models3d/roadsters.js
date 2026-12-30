// Procedural models for the described scenes (js/render/course3d.js): a family saloon, a single-deck bus and a goat
// (or any four-legged animal, by its proportions). Built the way truck.js and figure.js are: real proportions, bevelled
// panels, the body a side profile extruded and rounded at its edges, real materials (clear-coated paint, tinted glass
// you can see into, rubber, alloy). Nose along +x, wheels or hooves on y = 0, centred on z = 0. No imports: THREE is
// handed in. Deterministic.

const PI = Math.PI;

function kit(THREE) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  /** A side profile (points or a Shape) extruded to width W about z = 0, its edges rounded by bevel b. */
  const slab = (shape, W, b, mat, segs = 4) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(W - 2 * b, 1e-3), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.8, bevelSegments: segs, curveSegments: 14 });
    geo.translate(0, 0, -(W - 2 * b) / 2);
    // (a bevel grows the outline by its size: brought back to the profile's own extent, so a roof is at its height)
    const pts = shape.getPoints(), x0 = Math.min(...pts.map((q) => q.x)), x1 = Math.max(...pts.map((q) => q.x)), y0 = Math.min(...pts.map((q) => q.y)), y1 = Math.max(...pts.map((q) => q.y));
    geo.computeBoundingBox(); const bb = geo.boundingBox, sx = (x1 - x0) / (bb.max.x - bb.min.x), sy = (y1 - y0) / (bb.max.y - bb.min.y);
    geo.translate(-bb.min.x, -bb.min.y, 0); geo.scale(sx, sy, 1); geo.translate(x0, y0, 0);
    geo.computeVertexNormals();
    return mesh(geo, mat);
  };
  /** A bar from a to b (3-vectors) of square section s. */
  const bar = (a, b, s, mat, t = s) => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
    const m = mesh(new THREE.BoxGeometry(s, L, t), mat);
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };
  /** A flat polygon in the plane z = z0 (points [x, y]). */
  const pane = (pts, z0, mat) => {
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ShapeGeometry(sh); geo.translate(0, 0, z0);
    return mesh(geo, mat, false);
  };
  /** A quad through four 3-points. */
  const quad = (a, b, c, d, mat) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); geo.computeVertexNormals();
    return mesh(geo, mat, false);
  };
  /** A wheel: a tyre with a rounded sidewall, an alloy rim of n spokes, a hub; turning about z. */
  const wheel = (R, tw, { rim = 0xc9ccd1, spokes = 5, tyre = 0x18191b } = {}) => {
    const w = new THREE.Group();
    const rub = std({ color: tyre, roughness: 0.92 }), alloy = std({ color: rim, metalness: 0.85, roughness: 0.28 }), dark = std({ color: 0x2a2c30, metalness: 0.4, roughness: 0.6 });
    const tread = mesh(new THREE.CylinderGeometry(R, R, tw * 0.8, 36, 1, true).rotateX(PI / 2), rub); w.add(tread);
    for (const s of [-1, 1]) {
      const wall = mesh(new THREE.TorusGeometry(R - tw * 0.18, tw * 0.2, 10, 36), rub); wall.position.z = s * tw * 0.3; w.add(wall);
      const face = mesh(new THREE.RingGeometry(R * 0.62, R - tw * 0.15, 36), rub, false); face.position.z = s * tw * 0.46; if (s < 0) face.rotation.y = PI; w.add(face);
      const dish = mesh(new THREE.CircleGeometry(R * 0.63, 30), dark, false); dish.position.z = s * tw * 0.4; if (s < 0) dish.rotation.y = PI; w.add(dish);
      const lip = mesh(new THREE.TorusGeometry(R * 0.62, R * 0.035, 8, 36), alloy); lip.position.z = s * tw * 0.44; w.add(lip);
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * PI * 2, sp = mesh(new THREE.BoxGeometry(R * 0.5, R * 0.13, 0.03), alloy);
        sp.position.set(Math.cos(a) * R * 0.33, Math.sin(a) * R * 0.33, s * tw * 0.45); sp.rotation.z = a; w.add(sp);
      }
      const hub = mesh(new THREE.CylinderGeometry(R * 0.14, R * 0.16, 0.04, 16).rotateX(PI / 2), alloy); hub.position.z = s * tw * 0.47; w.add(hub);
    }
    return w;
  };
  return { std, phys, mesh, at, slab, bar, pane, quad, wheel };
}

/**
 * A four-door saloon, 4.6 m long, 1.82 m wide, 1.45 m tall. Its cabin is a shell of tinted glass with seats in it, so
 * whatever is inside is seen; `open` (+1 the near side, z > 0; −1 the far) winds the rear side window there down.
 * @returns { o, wheels, spin(d), r, L, half, sill }
 */
export function sedan(THREE, { color = 0xb8322c, open = 0, openX = -0.6 } = {}) {
  const { std, phys, mesh, at, slab, bar, pane, quad, wheel } = kit(THREE);
  const g = new THREE.Group(), L = 4.6, W = 1.82, R = 0.335, xf = 1.38, xr = -1.37, belt = 0.97, zw = W / 2 - 0.1;
  const paint = phys({ color, roughness: 0.32, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06 });
  const trim = std({ color: 0x1a1b1e, roughness: 0.55, metalness: 0.2 }), plastic = std({ color: 0x232427, roughness: 0.8 });
  const chrome = std({ color: 0xffffff, metalness: 1, roughness: 0.12 });
  const glass = phys({ color: 0x2a3d4c, roughness: 0.04, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
  const seat = std({ color: 0x2e2a28, roughness: 0.85 });

  // the body below the windows: bonnet, wings, doors, boot, the wheel arches cut out of it
  const s = new THREE.Shape();
  s.moveTo(-2.2, 0.3);
  s.lineTo(xr - 0.47, 0.3); s.absarc(xr, 0.3, 0.47, PI, 0, true);
  s.lineTo(xf - 0.47, 0.3); s.absarc(xf, 0.3, 0.47, PI, 0, true);
  s.lineTo(2.17, 0.3); s.quadraticCurveTo(2.32, 0.31, 2.32, 0.5); s.lineTo(2.3, 0.64); s.quadraticCurveTo(2.27, 0.78, 2.08, 0.81);
  s.quadraticCurveTo(1.5, 0.9, 0.92, belt - 0.02); s.lineTo(-1.6, belt + 0.03); s.quadraticCurveTo(-2.1, belt + 0.02, -2.24, 0.86);
  s.quadraticCurveTo(-2.31, 0.78, -2.31, 0.62); s.lineTo(-2.3, 0.45); s.quadraticCurveTo(-2.29, 0.31, -2.2, 0.3);
  g.add(slab(s, W, 0.09, paint, 5));
  // the sills and bumpers in dark plastic, the grille, the lamps
  g.add(at(mesh(new THREE.BoxGeometry(xf - xr - 0.98, 0.1, W + 0.02), plastic), (xf + xr) / 2, 0.33, 0));
  g.add(at(mesh(new THREE.BoxGeometry(0.14, 0.16, W - 0.12), plastic), 2.27, 0.38, 0));
  g.add(at(mesh(new THREE.BoxGeometry(0.14, 0.16, W - 0.12), plastic), -2.27, 0.4, 0));
  g.add(at(mesh(new THREE.BoxGeometry(0.05, 0.16, 0.78), trim), 2.31, 0.58, 0));
  for (let i = 0; i < 4; i++) g.add(at(mesh(new THREE.BoxGeometry(0.02, 0.015, 0.74), chrome), 2.335, 0.52 + i * 0.04, 0));
  const head = std({ color: 0xf4f6f8, emissive: 0xfff4dc, emissiveIntensity: 0.35, roughness: 0.1, metalness: 0.3 }), tail = std({ color: 0xa3101a, emissive: 0x7a0610, emissiveIntensity: 0.5, roughness: 0.2 });
  for (const sz of [-1, 1]) {
    const h = mesh(new THREE.BoxGeometry(0.1, 0.11, 0.36), head); h.position.set(2.25, 0.68, sz * 0.62); h.rotation.y = -sz * 0.25; g.add(h);
    const t = mesh(new THREE.BoxGeometry(0.08, 0.12, 0.42), tail); t.position.set(-2.28, 0.74, sz * 0.6); t.rotation.y = sz * 0.2; g.add(t);
    // the door shut-lines, the handles, the mirrors
    for (const x of [0.92, -0.08, -1.18]) g.add(at(mesh(new THREE.BoxGeometry(0.012, belt - 0.42, 0.01), trim, false), x, (belt + 0.42) / 2, sz * (W / 2 + 0.002)));
    for (const x of [0.45, -0.6]) g.add(at(mesh(new THREE.BoxGeometry(0.16, 0.035, 0.03), chrome, false), x, belt - 0.12, sz * (W / 2 + 0.01)));
    const mir = mesh(new THREE.BoxGeometry(0.16, 0.11, 0.18), paint); mir.position.set(0.86, belt + 0.07, sz * (W / 2 + 0.07)); g.add(mir);
    g.add(at(mesh(new THREE.BoxGeometry(0.04, 0.09, 0.15), glass, false), 0.79, belt + 0.07, sz * (W / 2 + 0.08)));
    // the plates
  }
  g.add(at(mesh(new THREE.BoxGeometry(0.02, 0.11, 0.52), std({ color: 0xf3f1e6, roughness: 0.5 })), 2.345, 0.42, 0));
  g.add(at(mesh(new THREE.BoxGeometry(0.02, 0.11, 0.52), std({ color: 0xf2c84a, roughness: 0.5 })), -2.345, 0.56, 0));

  // the cabin: a shell — side windows, windscreen, rear screen, roof, pillars — with the seats and dash in it
  const A0 = [0.92, belt], A1 = [0.2, 1.4], C1 = [-0.98, 1.43], C0 = [-1.58, belt + 0.03];
  const roofS = new THREE.Shape(); roofS.moveTo(A1[0] + 0.06, A1[1] - 0.03); roofS.quadraticCurveTo(-0.4, 1.47, C1[0] - 0.06, C1[1] - 0.03); roofS.lineTo(C1[0], C1[1] - 0.08); roofS.quadraticCurveTo(-0.4, 1.41, A1[0], A1[1] - 0.08);
  g.add(slab(roofS, 2 * zw + 0.04, 0.03, paint, 3));
  for (const sz of [-1, 1]) {
    const z = sz * zw;
    // the glass of each door (the rear one wound down on the open side)
    const front = [A0, A1, [-0.08, A1[1] + 0.02], [-0.08, belt + 0.01]], rear = [[-0.1, belt + 0.01], [-0.1, A1[1] + 0.02], C1, C0];
    g.add(pane(front, z, glass));
    if (sz !== open) g.add(pane(rear, z, glass));
    else g.add(at(mesh(new THREE.BoxGeometry(1.4, 0.03, 0.05), trim, false), -0.84, belt + 0.02, z));   // (its top edge, down in the door)
    // the pillars: A along the windscreen, B upright between the doors, C broad behind
    g.add(bar([A0[0], A0[1], z], [A1[0], A1[1], z], 0.07, paint, 0.06));
    g.add(bar([-0.09, belt, z], [-0.09, A1[1] + 0.02, z], 0.08, trim, 0.05));
    g.add(bar([C1[0], C1[1], z], [C0[0], C0[1], z], 0.16, paint, 0.06));
    g.add(bar([A0[0], belt + 0.005, z], [C0[0], C0[1] + 0.005, z], 0.03, chrome, 0.03));   // (the chrome at the waist)
  }
  g.add(quad([A0[0], A0[1], -zw], [A0[0], A0[1], zw], [A1[0], A1[1], zw], [A1[0], A1[1], -zw], glass));
  g.add(quad([C0[0], C0[1], zw], [C0[0], C0[1], -zw], [C1[0], C1[1], -zw], [C1[0], C1[1], zw], glass));
  for (const x of [0.25, -0.75]) {
    for (const sz of [-1, 1]) {
      g.add(at(mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), seat), x, belt - 0.32, sz * 0.4));
      const back = mesh(new THREE.BoxGeometry(0.1, 0.62, 0.48), seat); back.position.set(x - 0.27, belt + 0.02, sz * 0.4); back.rotation.z = 0.2; g.add(back);
      g.add(at(mesh(new THREE.BoxGeometry(0.08, 0.14, 0.26), seat), x - 0.34, belt + 0.38, sz * 0.4));
    }
  }
  g.add(at(mesh(new THREE.BoxGeometry(0.4, 0.14, W - 0.3), plastic), 0.82, belt + 0.02, 0));
  const sw = mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 24), trim); sw.position.set(0.58, belt + 0.12, -0.4); sw.rotation.y = PI / 2; sw.rotation.x = 0.5; g.add(sw);

  // the wheels, in their arches (a dark lining behind each)
  const wheels = [], lining = std({ color: 0x101113, roughness: 1, side: THREE.DoubleSide });
  for (const x of [xf, xr]) for (const sz of [-1, 1]) {
    const w = wheel(R, 0.23); w.position.set(x, R, sz * (W / 2 - 0.16)); g.add(w); wheels.push(w);
    const ln = mesh(new THREE.CylinderGeometry(0.46, 0.46, W - 0.3, 24, 1, true, PI / 2, PI).rotateX(PI / 2), lining, false); ln.position.set(x, 0.3, 0); ln.rotation.y = 0; g.add(ln);
  }
  return { o: g, wheels, r: R, L, half: W / 2, sill: belt, own: true, spin: (d) => { for (const w of wheels) w.rotation.z = -d / R; } };
}

/**
 * A single-deck bus, L long and H tall: a rounded body with a raked front, a deep glazed band of windows framed in its
 * colour, a cream band, doors at the front of the near side, wheels in arches, a roof pod, mirrors on stalks.
 * @returns { o, wheels, r, L, H }
 */
export function coach(THREE, { L = 12, H = 3, color = 0xc8302c, pod = true } = {}) {
  const { std, phys, mesh, at, slab, wheel } = kit(THREE);
  const g = new THREE.Group(), W = 2.55, R = 0.5, clr = 0.3, xs = [L / 2 - 2.6, -L / 2 + 3.2];
  const paint = phys({ color, roughness: 0.38, metalness: 0.15, clearcoat: 0.9, clearcoatRoughness: 0.12 });
  const cream = phys({ color: 0xf1e8d2, roughness: 0.45, clearcoat: 0.6 }), black = std({ color: 0x15161a, roughness: 0.6 });
  const glass = phys({ color: 0x1c2a33, roughness: 0.05, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.4 });
  const steel = std({ color: 0x9aa0a8, metalness: 0.8, roughness: 0.35 });
  // the body: a side profile with rounded roof corners, a raked front and the wheel arches cut out, extruded and bevelled
  const s = new THREE.Shape(), rf = 0.42, rr = 0.3, rake = 0.22;
  s.moveTo(-L / 2, clr + 0.1);
  for (const x of [...xs].sort((a, b) => a - b)) { s.lineTo(x - 0.76, clr); s.absarc(x, clr, 0.76, PI, 0, true); }
  s.lineTo(L / 2 - 0.08, clr); s.quadraticCurveTo(L / 2, clr, L / 2, clr + 0.12);
  s.lineTo(L / 2, 1.05); s.lineTo(L / 2 - rake, H - rf); s.quadraticCurveTo(L / 2 - rake, H, L / 2 - rake - rf, H);
  s.lineTo(-L / 2 + rr, H); s.quadraticCurveTo(-L / 2, H, -L / 2, H - rr); s.lineTo(-L / 2, clr + 0.1);
  g.add(slab(s, W, 0.12, paint, 4));
  // the glazed band, framed: dark glass just proud of each side, pillars in the body's colour over it
  const lo = 1.28, hi = H - 0.3, n = Math.max(4, Math.round((L - 3.2) / 1.6));
  for (const sz of [-1, 1]) {
    const z = sz * (W / 2 + 0.006);
    g.add(at(mesh(new THREE.BoxGeometry(L - 1.0, hi - lo, 0.02), glass, false), -0.35, (lo + hi) / 2, z));
    for (let i = 0; i <= n; i++) { const x = -L / 2 + 0.35 + ((L - 1.6) * i) / n; g.add(at(mesh(new THREE.BoxGeometry(0.12, hi - lo + 0.04, 0.03), paint, false), x, (lo + hi) / 2, z * 1.002)); }
    g.add(at(mesh(new THREE.BoxGeometry(L - 0.9, 0.05, 0.03), steel, false), -0.35, lo + 0.2, z * 1.004));   // (the rail where the sliding panes meet)
    g.add(at(mesh(new THREE.BoxGeometry(L - 0.1, 0.13, 0.03), cream, false), 0, lo - 0.16, z * 1.002));
    g.add(at(mesh(new THREE.BoxGeometry(L - 0.2, 0.3, 0.035), black, false), 0, clr + 0.18, z * 1.003));
  }
  // the windscreen (raked, in two panes), the destination screen over it, the back window
  const ws = mesh(new THREE.BoxGeometry(0.03, H - 1.45, W - 0.22), glass, false); ws.position.set(L / 2 - rake * 0.55 + 0.02, (1.1 + H - 0.35) / 2, 0); ws.rotation.z = Math.atan2(rake, H - 1.05 - rf) ; g.add(ws);
  g.add(at(mesh(new THREE.BoxGeometry(0.04, H - 1.45, 0.06), black, false), L / 2 - rake * 0.55 + 0.04, (1.1 + H - 0.35) / 2, 0));
  g.add(at(mesh(new THREE.BoxGeometry(0.03, H * 0.3, W - 0.6), glass, false), -L / 2 + 0.005, H * 0.72, 0));
  // lamps, grille, bumpers, plate
  const head = std({ color: 0xf6f7f8, emissive: 0xfff1d2, emissiveIntensity: 0.35, roughness: 0.1 }), tail = std({ color: 0xa3101a, emissive: 0x7a0610, emissiveIntensity: 0.5, roughness: 0.2 });
  for (const sz of [-1, 1]) {
    g.add(at(mesh(new THREE.BoxGeometry(0.06, 0.14, 0.42), head), L / 2 + 0.02, 0.72, sz * (W / 2 - 0.36)));
    g.add(at(mesh(new THREE.BoxGeometry(0.06, 0.5, 0.18), tail), -L / 2 + 0.005, 1.0, sz * (W / 2 - 0.2)));
    // a mirror on a stalk ahead of each corner
    const arm = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.48, 6), black); arm.rotation.z = PI / 2 - 0.4; arm.position.set(L / 2 + 0.03, H - 0.5, sz * (W / 2 + 0.06)); g.add(arm);
    g.add(at(mesh(new THREE.BoxGeometry(0.06, 0.38, 0.2), black), L / 2 + 0.22, H - 0.74, sz * (W / 2 + 0.12)));
  }
  g.add(at(mesh(new THREE.BoxGeometry(0.14, 0.28, W + 0.02), black), L / 2 - 0.04, clr + 0.18, 0));
  g.add(at(mesh(new THREE.BoxGeometry(0.14, 0.28, W + 0.02), black), -L / 2 + 0.04, clr + 0.18, 0));
  g.add(at(mesh(new THREE.BoxGeometry(0.02, 0.12, 0.52), std({ color: 0xf3f1e6, roughness: 0.5 })), L / 2 + 0.04, 0.56, 0));
  // the doors near the front of the near side, glazed, a black frame round each leaf
  for (const x of [L / 2 - 1.05, L / 2 - 1.6]) {
    g.add(at(mesh(new THREE.BoxGeometry(0.5, H - 0.75, 0.02), glass, false), x, clr + (H - 0.75) / 2 + 0.05, W / 2 + 0.03));
    for (const dx of [-0.25, 0.25]) g.add(at(mesh(new THREE.BoxGeometry(0.04, H - 0.7, 0.03), black, false), x + dx, clr + (H - 0.75) / 2 + 0.05, W / 2 + 0.035));
  }
  // the roof: an air-conditioning pod, in the body's colour
  if (pod) g.add(at(slab((() => { const q = new THREE.Shape(); q.moveTo(-1.6, 0); q.lineTo(1.4, 0); q.quadraticCurveTo(1.7, 0, 1.7, 0.16); q.lineTo(-1.6, 0.22); q.lineTo(-1.6, 0); return q; })(), 1.7, 0.05, cream, 3), 0.3, H - 0.02, 0));
  const wheels = [];
  for (const x of xs) for (const sz of [-1, 1]) { const w = wheel(R, 0.3, { rim: 0xb8bcc2, spokes: 8 }); w.position.set(x, R, sz * (W / 2 - 0.2)); g.add(w); wheels.push(w); }
  for (const x of xs) { const ln = mesh(new THREE.CylinderGeometry(0.74, 0.74, W - 0.2, 24, 1, true, PI / 2, PI).rotateX(PI / 2), std({ color: 0x0e0f11, roughness: 1, side: THREE.DoubleSide }), false); ln.position.set(x, clr, 0); g.add(ln); }
  return { o: g, wheels, r: R, L, H };
}

/**
 * A goat (or any four-legged animal, from its length L and height at the withers H): a barrel of a body with a deep
 * chest, a neck into a long head, horns swept back, ears out to the side, a beard; jointed legs (front knees forward,
 * hind hocks back) on hooves. The rig is the one js/render/course3d.js animates: { outer, pivot, head, tail, legs }.
 */
export function quadruped(THREE, C) {
  const { std, mesh } = kit(THREE);
  const L = C.L, H = C.H, legH = H * 0.58;
  const coat = std({ color: C.coat, roughness: 0.96 }), patch = std({ color: C.patch ?? C.coat, roughness: 0.94 });
  const face = std({ color: C.face ?? C.coat, roughness: 0.9 }), hoofM = std({ color: 0x2b2420, roughness: 0.55 }), eyeM = std({ color: 0x3a2a12, roughness: 0.15 });
  const hornM = std({ color: 0x9a8a72, roughness: 0.55 }), nose = std({ color: 0x5c4c48, roughness: 0.5 });
  const outer = new THREE.Group(), pivot = new THREE.Group(), body = new THREE.Group(); outer.add(pivot); pivot.add(body);
  const lift = legH + H * 0.12; pivot.position.y = lift; body.position.y = -lift;
  // the barrel: a lathe along x, narrow at the rump, deepest at the belly, the chest full, a dip behind the withers
  const prof = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16, r = Math.sin(Math.pow(u, 0.85) * PI) ** 0.62 * (0.95 + 0.12 * Math.sin(u * PI * 1.4)); prof.push(new THREE.Vector2(Math.max(r, 0.02), u)); }
  const tg = new THREE.LatheGeometry(prof, 24), tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const u = tp.getY(i), x = (u - 0.5) * L * 0.84, ry = tp.getZ(i), rz = tp.getX(i);
    const y = ry * H * 0.2 - (ry < 0 ? 0.05 * H * Math.sin(u * PI) : 0) + 0.02 * H * Math.sin(u * PI * 2);   // (the belly hangs a little)
    tp.setXYZ(i, x, legH + H * 0.16 + y, rz * L * 0.15);
  }
  tg.computeVertexNormals();
  body.add(mesh(tg, coat));
  // haunches and shoulders: the big muscles the legs come out of
  for (const [x, sx, sy, sz] of [[-L * 0.3, 0.17, 0.2, 0.14], [L * 0.29, 0.14, 0.2, 0.135]]) for (const s of [-1, 1]) {
    const m = mesh(new THREE.SphereGeometry(1, 18, 12), coat); m.scale.set(L * sx, H * sy, L * sz * 0.62); m.position.set(x, legH + H * 0.1, s * L * 0.07); body.add(m);
  }
  // the neck, up and forward from the withers, thick at its root
  const ng = new THREE.CylinderGeometry(L * 0.058, L * 0.095, L * 0.36, 14); const neck = mesh(ng, coat);
  neck.position.set(L * 0.44, legH + H * 0.38, 0); neck.rotation.z = -0.62; body.add(neck);
  // the head: a skull, a long tapering muzzle, the nose; eyes, ears out sideways, horns swept back, a beard
  const head = new THREE.Group(); head.position.set(L * 0.56, legH + H * 0.58, 0); body.add(head);
  const skull = mesh(new THREE.SphereGeometry(1, 20, 14), face); skull.scale.set(L * 0.085, L * 0.075, L * 0.065); head.add(skull);
  const mz = mesh(new THREE.CylinderGeometry(L * 0.036, L * 0.06, L * 0.17, 14), face); mz.rotation.z = PI / 2 + 0.75; mz.position.set(L * 0.075, -L * 0.07, 0); head.add(mz);
  const ns = mesh(new THREE.SphereGeometry(L * 0.04, 12, 10), nose); ns.scale.set(1, 0.8, 1.05); ns.position.set(L * 0.13, -L * 0.13, 0); head.add(ns);
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(L * 0.016, 10, 8), eyeM, false); e.position.set(L * 0.035, L * 0.012, s * L * 0.058); head.add(e);
    const ear = mesh(new THREE.SphereGeometry(1, 12, 8), patch); ear.scale.set(L * 0.07, L * 0.016, L * 0.03); ear.position.set(-L * 0.02, L * 0.01, s * L * 0.09); ear.rotation.set(s * 0.5, s * 0.6, -0.35); head.add(ear);
    if (C.horn) {
      // a curve back and up from the poll, the tube tapering to a point
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-L * 0.01, L * 0.06, s * L * 0.03), new THREE.Vector3(-L * 0.06, L * 0.13, s * L * 0.045), new THREE.Vector3(-L * 0.14, L * 0.16, s * L * 0.06), new THREE.Vector3(-L * 0.2, L * 0.13, s * L * 0.07)]);
      const tub = 16, rad = 8, hg = new THREE.TubeGeometry(curve, tub, L * 0.018, rad, false), hp = hg.attributes.position, P = new THREE.Vector3();
      for (let i = 0; i < hp.count; i++) { const k = Math.floor(i / (rad + 1)), u = k / tub; curve.getPointAt(Math.min(u, 1), P); const q = 1 - 0.85 * u; hp.setXYZ(i, P.x + (hp.getX(i) - P.x) * q, P.y + (hp.getY(i) - P.y) * q, P.z + (hp.getZ(i) - P.z) * q); }
      hg.computeVertexNormals(); head.add(mesh(hg, hornM));
    }
  }
  if (C.beard) { const bd = mesh(new THREE.ConeGeometry(L * 0.022, L * 0.1, 8), patch); bd.position.set(L * 0.05, -L * 0.15, 0); bd.rotation.z = PI + 0.3; head.add(bd); }
  head.rotation.z = -0.15;
  // the tail: short and up, a goat's
  const tail = mesh(new THREE.ConeGeometry(L * 0.028, L * (C.tail || 0.1), 8), patch); tail.position.set(-L * 0.45, legH + H * 0.3, 0); tail.rotation.z = C.tail > 0.3 ? 2.2 : 0.6; body.add(tail);
  // the legs: a thick upper, a joint, a slim cannon, a pastern and a cloven hoof
  const up = legH * 0.5, low = legH * 0.5, legs = [];
  for (const [lx, front] of [[L * 0.3, true], [-L * 0.31, false]]) for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(lx, legH, s * L * 0.085);
    const th = mesh(new THREE.CylinderGeometry(L * 0.05, L * 0.032, up, 10), coat); th.position.set(front ? 0 : -L * 0.01, -up / 2, 0); th.rotation.z = front ? 0 : -0.12; hip.add(th);
    const knee = new THREE.Group(); knee.position.y = -up; hip.add(knee);
    const jt = mesh(new THREE.SphereGeometry(L * 0.03, 10, 8), coat); knee.add(jt);
    const sh = mesh(new THREE.CylinderGeometry(L * 0.022, L * 0.019, low - L * 0.06, 8), front ? coat : coat); sh.position.y = -(low - L * 0.06) / 2; knee.add(sh);
    for (const dz of [-1, 1]) { const hf = mesh(new THREE.CylinderGeometry(L * 0.012, L * 0.02, L * 0.05, 8), hoofM); hf.scale.set(1.3, 1, 0.8); hf.position.set(L * 0.008, -low + L * 0.025, dz * L * 0.011); knee.add(hf); }
    body.add(hip); legs.push({ hip, knee, front });
  }
  return { outer, pivot, head, tail, legs };
}
