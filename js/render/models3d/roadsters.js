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
export function coach(THREE, { L = 12, H = 3, color = 0xc8302c, pod = true, doors = 1 } = {}) {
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
  // (the saloon's windows are open through the body, side to side: through the tinted glass its seats and its
  // passengers show, and the far side's windows beyond them — a bus, not a painted box)
  const lo = 1.28, hi = H - 0.3, n = Math.max(4, Math.round((L - 3.2) / 1.6)), wx0 = -L / 2 + 0.45, wx1 = L / 2 - 2.0;
  { const hole = new THREE.Path(); hole.moveTo(wx0, lo + 0.02); hole.lineTo(wx0, hi - 0.02); hole.lineTo(wx1, hi - 0.02); hole.lineTo(wx1, lo + 0.02); hole.lineTo(wx0, lo + 0.02); s.holes.push(hole); }
  g.add(slab(s, W, 0.12, paint, 4));
  { const trim = std({ color: 0xd9d6cf, roughness: 0.8 }), moq = std({ color: 0x23407a, roughness: 0.95 }), cx = (wx0 + wx1) / 2, wl = wx1 - wx0;
    g.add(at(mesh(new THREE.BoxGeometry(wl, 0.03, W - 0.3), trim, false), cx, hi - 0.04, 0));             // (the ceiling, its lights along it)
    for (let x = wx0 + 0.4; x < wx1 - 0.2; x += 1.6) g.add(at(mesh(new THREE.BoxGeometry(0.5, 0.02, 0.16), std({ color: 0xfafaf2, emissive: 0xfff8e8, emissiveIntensity: 0.4 }), false), x, hi - 0.06, 0));
    g.add(at(mesh(new THREE.BoxGeometry(wl, 0.03, W - 0.3), trim, false), cx, lo + 0.04, 0));             // (the sill inside)
    const hairs = [0x2b1d14, 0x6b4a2b, 0xb7a58a, 0x1a1a1a, 0x8c4a2a], skin = [0xe7c3a0, 0xc69472, 0x8d5a3b, 0xf0d2b8];
    let k = 0;
    for (let x = wx0 + 0.5; x < wx1 - 0.3; x += 0.82) for (const sz of [-1, 1]) {
      g.add(at(mesh(new THREE.BoxGeometry(0.1, 0.5, 0.9), moq, false), x, lo + 0.08, sz * 0.62));         // (a seat back, its top over the sill)
      if ((k++ * 7) % 5 < 2) {   // (now and then someone in it)
        g.add(at(mesh(new THREE.SphereGeometry(0.115, 12, 10), std({ color: skin[k % skin.length], roughness: 0.7 }), false), x + 0.28, lo + 0.48, sz * (0.62 + (k % 2 ? 0.2 : -0.2))));
        g.add(at(mesh(new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), std({ color: hairs[k % hairs.length], roughness: 0.9 }), false), x + 0.25, lo + 0.5, sz * (0.62 + (k % 2 ? 0.2 : -0.2))));
        g.add(at(mesh(new THREE.BoxGeometry(0.22, 0.3, 0.38), std({ color: [0x3a5a8c, 0x7a2f2f, 0x3c6b45, 0x555555][k % 4], roughness: 0.9 }), false), x + 0.3, lo + 0.22, sz * (0.62 + (k % 2 ? 0.2 : -0.2))));
      }
    }
  }
  const sideGlass = phys({ color: 0x24343e, roughness: 0.05, metalness: 0.1, clearcoat: 1, envMapIntensity: 1.2, transparent: true, opacity: 0.42, depthWrite: false });
  // the glazed band, framed: tinted glass just proud of each side, pillars in the body's colour over it
  for (const sz of [-1, 1]) {
    const z = sz * (W / 2 + 0.006);
    g.add(at(mesh(new THREE.BoxGeometry(L - 1.0, hi - lo, 0.02), sideGlass, false), -0.35, (lo + hi) / 2, z));
    for (let i = 0; i <= n; i++) { const x = -L / 2 + 0.35 + ((L - 1.6) * i) / n; g.add(at(mesh(new THREE.BoxGeometry(0.12, hi - lo + 0.04, 0.03), paint, false), x, (lo + hi) / 2, z * 1.002)); }
    g.add(at(mesh(new THREE.BoxGeometry(L - 0.9, 0.05, 0.03), steel, false), -0.35, lo + 0.2, z * 1.004));   // (the rail where the sliding panes meet)
    g.add(at(mesh(new THREE.BoxGeometry(L - 0.1, 0.13, 0.03), cream, false), 0, lo - 0.16, z * 1.002));
  }
  // the windscreen (raked, in two panes), the destination screen over it, the back window
  const ws = mesh(new THREE.BoxGeometry(0.03, H - 1.45, W - 0.22), glass, false); ws.position.set(L / 2 - rake * 0.55 + 0.02, (1.1 + H - 0.35) / 2, 0); ws.rotation.z = Math.atan2(rake, H - 1.05 - rf) ; g.add(ws);
  g.add(at(mesh(new THREE.BoxGeometry(0.04, H - 1.45, 0.06), black, false), L / 2 - rake * 0.55 + 0.04, (1.1 + H - 0.35) / 2, 0));
  g.add(at(mesh(new THREE.BoxGeometry(0.03, H * 0.3, W - 0.6), glass, false), -L / 2 + 0.005, H * 0.72, 0));
  // the destination board over the windscreen, lit, and the route number on the side by the door
  const dest = (() => { try { const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (!cv || !cv.getContext) return null; cv.width = 256; cv.height = 48; const q = cv.getContext('2d'); q.fillStyle = '#121212'; q.fillRect(0, 0, 256, 48); q.fillStyle = '#ffae2c'; q.font = 'bold 32px monospace'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('12  TOWN', 128, 25); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; } catch { return null; } })();
  const destM = std({ color: dest ? 0xffffff : 0xffae2c, map: dest, emissive: 0xffffff, emissiveMap: dest, emissiveIntensity: dest ? 0.9 : 0.3, roughness: 0.4 });
  g.add(at(mesh(new THREE.BoxGeometry(0.03, 0.3, W - 0.6), destM, false), L / 2 - rake + 0.03, H - 0.2, 0));
  g.add(at(mesh(new THREE.BoxGeometry(0.9, 0.2, 0.02), destM, false), L / 2 - 2.4, H - 0.45, doors * (W / 2 + 0.03)));
  // lamps, grille, bumpers, plate
  const head = std({ color: 0xf6f7f8, emissive: 0xfff1d2, emissiveIntensity: 0.35, roughness: 0.1 }), tail = std({ color: 0xa3101a, emissive: 0x7a0610, emissiveIntensity: 0.5, roughness: 0.2 });
  for (const sz of [-1, 1]) {
    g.add(at(mesh(new THREE.BoxGeometry(0.06, 0.14, 0.42), head), L / 2 + 0.02, 0.72, sz * (W / 2 - 0.36)));
    g.add(at(mesh(new THREE.BoxGeometry(0.06, 0.5, 0.18), tail), -L / 2 + 0.005, 1.0, sz * (W / 2 - 0.2)));
    // a mirror on a stalk ahead of each corner
    // (a bus's 'rabbit ear': an arm out from the roof's front corner, bent down to the mirror's head — thick enough to
    // read, so the mirror hangs from it and does not float in front of the windscreen)
    const arm = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 8), black); arm.rotation.z = PI / 2 - 0.4; arm.position.set(L / 2 - 0.12, H - 0.43, sz * (W / 2 + 0.02)); g.add(arm);   /* (its inner end well into the roof's corner) */
    g.add(at(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 8), black), L / 2 + 0.25, H - 0.62, sz * (W / 2 + 0.09)));
    g.add(at(mesh(new THREE.SphereGeometry(0.055, 10, 8), black), L / 2 + 0.25, H - 0.585, sz * (W / 2 + 0.08)));
    g.add(at(mesh(new THREE.BoxGeometry(0.08, 0.4, 0.22), black), L / 2 + 0.25, H - 0.86, sz * (W / 2 + 0.12)));
    g.add(at(mesh(new THREE.BoxGeometry(0.01, 0.34, 0.17), std({ color: 0x9fb4c4, roughness: 0.05, metalness: 0.9 })), L / 2 + 0.205, H - 0.86, sz * (W / 2 + 0.12)));
  }
  g.add(at(mesh(new THREE.BoxGeometry(0.14, 0.28, W + 0.02), black), L / 2 - 0.04, clr + 0.18, 0));
  g.add(at(mesh(new THREE.BoxGeometry(0.14, 0.28, W + 0.02), black), -L / 2 + 0.04, clr + 0.18, 0));
  g.add(at(mesh(new THREE.BoxGeometry(0.02, 0.12, 0.52), std({ color: 0xf3f1e6, roughness: 0.5 })), L / 2 + 0.04, 0.56, 0));
  // the doors near the front, on the side named (+1 the near side), glazed, a black frame round each leaf
  for (const x of [L / 2 - 1.05, L / 2 - 1.6]) {
    g.add(at(mesh(new THREE.BoxGeometry(0.5, H - 0.75, 0.02), glass, false), x, clr + (H - 0.75) / 2 + 0.05, doors * (W / 2 + 0.03)));
    for (const dx of [-0.25, 0.25]) g.add(at(mesh(new THREE.BoxGeometry(0.04, H - 0.7, 0.03), black, false), x + dx, clr + (H - 0.75) / 2 + 0.05, doors * (W / 2 + 0.035)));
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
    const y = ry * H * 0.245 - (ry < 0 ? 0.06 * H * Math.sin(u * PI) : 0) + 0.02 * H * Math.sin(u * PI * 2);   // (the belly hangs a little)
    tp.setXYZ(i, x, legH + H * 0.17 + y, rz * L * 0.175);
  }
  tg.computeVertexNormals();
  body.add(mesh(tg, coat));
  // haunches and shoulders: the big muscles the legs come out of
  for (const [x, sx, sy, sz] of [[-L * 0.3, 0.17, 0.2, 0.14], [L * 0.29, 0.14, 0.2, 0.135]]) for (const s of [-1, 1]) {
    const m = mesh(new THREE.SphereGeometry(1, 18, 12), coat); m.scale.set(L * sx, H * sy, L * sz * 0.62); m.position.set(x, legH + H * 0.1, s * L * 0.07); body.add(m);
  }
  // the neck, up and forward from the withers, thick at its root
  const ng = new THREE.CylinderGeometry(L * 0.068, L * 0.11, L * 0.36, 14); const neck = mesh(ng, coat);
  neck.position.set(L * 0.44, legH + H * 0.38, 0); neck.rotation.z = -0.62; body.add(neck);
  // the head: a skull, a long tapering muzzle, the nose; eyes, ears out sideways, horns swept back, a beard
  const head = new THREE.Group(); head.position.set(L * 0.56, legH + H * 0.58, 0); body.add(head);
  const skull = mesh(new THREE.SphereGeometry(1, 20, 14), coat); skull.scale.set(L * 0.095, L * 0.085, L * 0.072); head.add(skull);
  const mz = mesh(new THREE.CylinderGeometry(L * 0.042, L * 0.066, L * 0.18, 14), face); mz.rotation.z = PI / 2 + 0.75; mz.position.set(L * 0.075, -L * 0.07, 0); head.add(mz);
  const stripeM = std({ color: C.stripe ?? C.face ?? C.coat, roughness: 0.9 });
  for (const s2 of [-1, 1]) { const st = mesh(new THREE.BoxGeometry(L * 0.15, L * 0.03, L * 0.012), stripeM); st.position.set(L * 0.06, -L * 0.03, s2 * L * 0.058); st.rotation.z = -0.75; head.add(st); }
  const ns = mesh(new THREE.SphereGeometry(L * 0.04, 12, 10), nose); ns.scale.set(1, 0.8, 1.05); ns.position.set(L * 0.13, -L * 0.13, 0); head.add(ns);
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(L * 0.016, 10, 8), eyeM, false); e.position.set(L * 0.035, L * 0.012, s * L * 0.058); head.add(e);
    const ear = mesh(new THREE.SphereGeometry(1, 12, 8), patch); ear.scale.set(L * 0.07, L * 0.016, L * 0.03); ear.position.set(-L * 0.02, L * 0.01, s * L * 0.09); ear.rotation.set(s * 0.5, s * 0.6, -0.35); head.add(ear);
    if (C.horn) {
      // a curve back and up from the poll, the tube tapering to a point
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-L * 0.01, L * 0.06, s * L * 0.03), new THREE.Vector3(-L * 0.06, L * 0.13, s * L * 0.045), new THREE.Vector3(-L * 0.14, L * 0.16, s * L * 0.06), new THREE.Vector3(-L * 0.2, L * 0.13, s * L * 0.07)]);
      const tub = 16, rad = 8, hg = new THREE.TubeGeometry(curve, tub, L * 0.026, rad, false), hp = hg.attributes.position, P = new THREE.Vector3();
      for (let i = 0; i < hp.count; i++) { const k = Math.floor(i / (rad + 1)), u = k / tub; curve.getPointAt(Math.min(u, 1), P); const q = 1 - 0.85 * u; hp.setXYZ(i, P.x + (hp.getX(i) - P.x) * q, P.y + (hp.getY(i) - P.y) * q, P.z + (hp.getZ(i) - P.z) * q); }
      hg.computeVertexNormals(); head.add(mesh(hg, hornM));
    }
  }
  if (C.beard) { const bd = mesh(new THREE.ConeGeometry(L * 0.03, L * 0.15, 8), patch); bd.position.set(L * 0.04, -L * 0.18, 0); bd.rotation.z = PI + 0.3; head.add(bd); }
  // (a dark stripe down the spine, from the withers to the tail, as the mountain breeds have)
  if (C.stripe != null || C.dorsal) { const ds = mesh(new THREE.BoxGeometry(L * 0.7, L * 0.02, L * 0.05), patch); ds.position.set(-L * 0.02, legH + H * 0.42, 0); body.add(ds); }
  head.rotation.z = -0.15;
  // the tail: short and up, a goat's
  const tail = mesh(new THREE.ConeGeometry(L * 0.028, L * (C.tail || 0.1), 8), patch); tail.position.set(-L * 0.45, legH + H * 0.3, 0); tail.rotation.z = C.tail > 0.3 ? 2.2 : 0.6; body.add(tail);
  // the legs: a thick upper, a joint, a slim cannon, a pastern and a cloven hoof
  const up = legH * 0.5, low = legH * 0.5, legs = [];
  for (const [lx, front] of [[L * 0.3, true], [-L * 0.31, false]]) for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(lx, legH, s * L * 0.085);
    const th = mesh(new THREE.CylinderGeometry(L * 0.068, L * 0.04, up, 10), coat); th.position.set(front ? 0 : -L * 0.01, -up / 2, 0); th.rotation.z = front ? 0 : -0.12; hip.add(th);
    const knee = new THREE.Group(); knee.position.y = -up; hip.add(knee);
    const jt = mesh(new THREE.SphereGeometry(L * 0.036, 10, 8), patch); knee.add(jt);
    const sh = mesh(new THREE.CylinderGeometry(L * 0.03, L * 0.024, low - L * 0.06, 8), patch); sh.position.y = -(low - L * 0.06) / 2; knee.add(sh);
    for (const dz of [-1, 1]) { const hf = mesh(new THREE.CylinderGeometry(L * 0.012, L * 0.02, L * 0.05, 8), hoofM); hf.scale.set(1.3, 1, 0.8); hf.position.set(L * 0.008, -low + L * 0.025, dz * L * 0.011); knee.add(hf); }
    body.add(hip); legs.push({ hip, knee, front });
  }
  return { outer, pivot, head, tail, legs };
}

/**
 * A diesel shunting locomotive, about 9 m long: a long bonnet ahead of the cab with its grilles and doors, the cab at
 * the back with its windows, a running plate at deck height (1.2 m, the wagons'), handrails, buffers and a beam
 * striped yellow and black at each end, three axles coupled by rods, on rails whose heads are at `rail`.
 * @returns { o, wheels (turning about z), r, L }
 */
export function locomotive(THREE, { color = 0x1f5f4a, rail = 0.34 } = {}) {
  const { std, phys, mesh, at, slab } = kit(THREE);
  const g = new THREE.Group(), L = 7.6, W = 2.6, F = 1.2, R = 0.5, yC = rail + R;
  const cream = phys({ color: 0xeadfbf, roughness: 0.45, clearcoat: 0.6 }), red = phys({ color: 0xa3261e, roughness: 0.5, clearcoat: 0.4 }), roofM = std({ color: 0x6b6f73, roughness: 0.6, metalness: 0.3 });
  const paint = phys({ color, roughness: 0.42, metalness: 0.15, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const yellow = phys({ color: 0xf2c230, roughness: 0.45, clearcoat: 0.6 }), black = std({ color: 0x16171a, roughness: 0.7, metalness: 0.2 });
  const steel = std({ color: 0x8c9096, metalness: 0.85, roughness: 0.35 }), glass = phys({ color: 0x1b2632, roughness: 0.05, metalness: 0.2, clearcoat: 1 });
  const grime = std({ color: 0x2a2826, roughness: 0.9 });
  // the frame and running plate, the fuel tank and battery boxes under it
  g.add(at(mesh(new THREE.BoxGeometry(L - 0.2, 0.32, W - 0.5), black), 0, F - 0.2, 0));
  g.add(at(mesh(new THREE.BoxGeometry(L, 0.06, W), grime), 0, F, 0));
  g.add(at(mesh(new THREE.BoxGeometry(2.4, 0.55, 1.2), black), 0.6, F - 0.55, 0));   // (between the wheels, not over them: from the side the three wheelsets and their rods show)
  // the bonnet: a rounded profile, narrower than the plate, with louvred doors along each side
  const hood = new THREE.Shape(); const hx0 = -1.2, hx1 = L / 2 - 0.35, hy1 = F + 2.05;
  hood.moveTo(hx0, F); hood.lineTo(hx1, F); hood.lineTo(hx1, hy1 - 0.25); hood.quadraticCurveTo(hx1, hy1, hx1 - 0.25, hy1); hood.lineTo(hx0, hy1); hood.lineTo(hx0, F);
  g.add(slab(hood, 1.9, 0.12, paint, 4));
  for (const sz of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = hx0 + 0.45 + i * ((hx1 - hx0 - 0.7) / 4) + 0.3;
    g.add(at(mesh(new THREE.BoxGeometry(0.9, 1.5, 0.02), paint), x, F + 1.0, sz * 0.96));
    for (let k = 0; k < 7; k++) g.add(at(mesh(new THREE.BoxGeometry(0.6, 0.03, 0.025), black, false), x, F + 1.35 + k * 0.07, sz * 0.97));
    g.add(at(mesh(new THREE.BoxGeometry(0.05, 0.12, 0.03), steel, false), x + 0.36, F + 0.9, sz * 0.975));
  }
  // its livery: a cream band along the bonnet and the cab at the waist, a red solebar along the frame, a yellow
  // warning panel on the bonnet's nose, a grey roof with a fan grille in it, horns on the cab
  for (const sz of [-1, 1]) {
    g.add(at(mesh(new THREE.BoxGeometry(hx1 - hx0 - 0.1, 0.12, 0.02), cream, false), (hx0 + hx1) / 2, F + 0.38, sz * 0.965));
    g.add(at(mesh(new THREE.BoxGeometry(L - 0.25, 0.2, 0.03), red, false), 0, F - 0.17, sz * (W / 2 - 0.24)));
  }
  g.add(at(mesh(new THREE.BoxGeometry(0.03, 0.95, 1.86), yellow, false), hx1 + 0.012, F + 1.47, 0));
  g.add(at(mesh(new THREE.BoxGeometry(hx1 - hx0 - 0.3, 0.04, 1.7), roofM, false), (hx0 + hx1) / 2 - 0.05, hy1 + 0.01, 0));
  { const fan = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 24), std({ color: 0x2a2c2e, roughness: 0.7, metalness: 0.4 })); fan.position.set(hx1 - 0.9, hy1 + 0.04, 0); g.add(fan);
    for (let k = 0; k < 6; k++) g.add(at(mesh(new THREE.BoxGeometry(0.95, 0.02, 0.03), steel, false), hx1 - 0.9, hy1 + 0.075, -0.4 + k * 0.16)); }
  // the radiator grille and a lamp at the front of the bonnet, the exhaust on top
  g.add(at(mesh(new THREE.BoxGeometry(0.03, 1.1, 1.3), black, false), hx1 + 0.005, F + 1.15, 0));
  for (let k = 0; k < 10; k++) g.add(at(mesh(new THREE.BoxGeometry(0.035, 0.03, 1.3), steel, false), hx1 + 0.02, F + 0.65 + k * 0.1, 0));
  const lampM = std({ color: 0xfff6dc, emissive: 0xfff1c4, emissiveIntensity: 0.6, roughness: 0.2 });
  g.add(at(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 16).rotateZ(Math.PI / 2), lampM), hx1 + 0.02, hy1 - 0.25, 0));
  g.add(at(mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.45, 14), black), 1.6, hy1 + 0.2, 0));
  // the cab: taller and the full width, windows all round, a curved roof
  const cx0 = -L / 2 + 0.3, cx1 = hx0, cy1 = F + 2.75;
  const cab = new THREE.Shape(); cab.moveTo(cx0, F); cab.lineTo(cx1, F); cab.lineTo(cx1, cy1 - 0.12); cab.quadraticCurveTo((cx0 + cx1) / 2, cy1 + 0.18, cx0, cy1 - 0.12); cab.lineTo(cx0, F);
  g.add(slab(cab, W - 0.2, 0.1, paint, 4));
  g.add(at(mesh(new THREE.BoxGeometry(cx1 - cx0 + 0.04, 0.08, W - 0.16), roofM, false), (cx0 + cx1) / 2, cy1 + 0.02, 0));
  for (const sz of [-1, 1]) g.add(at(mesh(new THREE.BoxGeometry(cx1 - cx0 - 0.02, 0.12, 0.02), cream, false), (cx0 + cx1) / 2, F + 0.38, sz * (W / 2 - 0.095)));
  for (const zz of [-0.25, 0.25]) { const hn = mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.35, 10).rotateZ(Math.PI / 2), steel); hn.position.set(cx1 - 0.3, cy1 + 0.12, zz); g.add(hn); }
  for (const sz of [-1, 1]) {
    const z = sz * (W / 2 - 0.09);
    // (the side window in a bright frame, a sliding pane's mullion down its middle)
    const wx = (cx0 + cx1) / 2 + 0.35, wy = F + 1.75;
    g.add(at(mesh(new THREE.BoxGeometry(1.0, 0.85, 0.02), glass, false), wx, wy, z));
    for (const [dx, dy, w, h] of [[0, 0.44, 1.08, 0.06], [0, -0.44, 1.08, 0.06], [-0.52, 0, 0.06, 0.94], [0.52, 0, 0.06, 0.94], [0.05, 0, 0.04, 0.85]]) g.add(at(mesh(new THREE.BoxGeometry(w, h, 0.03), steel, false), wx + dx, wy + dy, z * 1.002));
    // (the door: a panel in the body's colour, its shut lines dark, a drop-light in its top half, a handle, and grab
    // rails either side of it)
    const dx0 = (cx0 + cx1) / 2 - 0.55, dy0 = F + 1.05;
    for (const [ddx, ddy, w, h] of [[0, 0.86, 0.66, 0.035], [0, -0.84, 0.66, 0.035], [-0.33, 0, 0.035, 1.72], [0.33, 0, 0.035, 1.72]]) g.add(at(mesh(new THREE.BoxGeometry(w, h, 0.025), black, false), dx0 + ddx, dy0 + ddy, z * 1.001));
    g.add(at(mesh(new THREE.BoxGeometry(0.46, 0.55, 0.02), glass, false), dx0, dy0 + 0.45, z * 1.002));
    g.add(at(mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), steel, false), dx0 + 0.2, dy0 - 0.05, z * 1.004));
    for (const ex of [-0.42, 0.42]) g.add(at(mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.3, 8), steel, false), dx0 + ex, dy0, z * 1.012));
    g.add(at(mesh(new THREE.BoxGeometry(0.4, 0.5, 0.025), glass, false), (cx0 + cx1) / 2 - 0.55, F + 1.6, z * 1.002));
  }
  for (const [x, s] of [[cx1 + 0.005, 1], [cx0 - 0.005, -1]]) for (const zz of [-0.55, 0.55]) g.add(at(mesh(new THREE.BoxGeometry(0.02, 0.75, 0.85), glass, false), x, F + 1.85, zz * s));
  // handrails along the plate, steps at the corners
  for (const sz of [-1, 1]) {
    const z = sz * (W / 2 - 0.05);
    g.add(at(mesh(new THREE.CylinderGeometry(0.02, 0.02, hx1 - hx0 + 0.3, 8).rotateZ(Math.PI / 2), yellow), (hx0 + hx1) / 2, F + 0.95, z));
    for (let x = hx0 + 0.1; x <= hx1 + 0.1; x += (hx1 - hx0) / 4) g.add(at(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.95, 8), yellow), x, F + 0.48, z));
    for (const x of [-L / 2 + 0.2, L / 2 - 0.25]) { g.add(at(mesh(new THREE.BoxGeometry(0.4, 0.03, 0.3), black), x, F - 0.45, sz * (W / 2 - 0.1))); g.add(at(mesh(new THREE.BoxGeometry(0.4, 0.03, 0.3), black), x, F - 0.8, sz * (W / 2 - 0.1))); }
  }
  // the buffer beams, striped, and the buffers
  const stripes = (x, s) => {
    g.add(at(mesh(new THREE.BoxGeometry(0.12, 0.5, W), yellow), x, F - 0.3, 0));
    for (let i = -3; i <= 3; i++) { const st = mesh(new THREE.BoxGeometry(0.02, 0.62, 0.16), black, false); st.position.set(x + s * 0.065, F - 0.3, i * 0.36); st.rotation.x = 0.7; g.add(st); }
    for (const zz of [-0.87, 0.87]) { g.add(at(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.42, 14).rotateZ(Math.PI / 2), steel), x + s * 0.24, F - 0.3, zz)); g.add(at(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20).rotateZ(Math.PI / 2), steel), x + s * 0.45, F - 0.3, zz)); }
    g.add(at(mesh(new THREE.BoxGeometry(0.3, 0.12, 0.12), black), x + s * 0.2, F - 0.32, 0));
  };
  stripes(L / 2, 1); stripes(-L / 2, -1);
  // three axles, coupled: wheels with their balance weights, the coupling rods outside them, the axleboxes
  const wheels = [], xs = [-1.9, -0.25, 1.4], rods = [];
  const wheelM = std({ color: 0x24262a, metalness: 0.5, roughness: 0.55 }), rim = std({ color: 0xb8bcc2, metalness: 0.9, roughness: 0.3 });
  for (const x of xs) for (const sz of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(x, yC, sz * 0.72);
    w.add(mesh(new THREE.CylinderGeometry(R, R, 0.13, 28).rotateX(Math.PI / 2), wheelM));
    w.add(at(mesh(new THREE.TorusGeometry(R - 0.03, 0.03, 8, 28), rim), 0, 0, sz * 0.07));
    const bw = mesh(new THREE.CylinderGeometry(R * 0.55, R * 0.55, 0.05, 20, 1, false, 0, Math.PI * 0.7).rotateX(Math.PI / 2), black, false); bw.position.z = sz * 0.07; w.add(bw);
    g.add(w); wheels.push(w);
    g.add(at(mesh(new THREE.BoxGeometry(0.32, 0.36, 0.2), black), x, yC, sz * 1.0));
    for (const dx of [-0.1, 0.1]) g.add(at(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10), steel), x + dx, yC + 0.3, sz * 1.0));   // (the springs over the axlebox)
  }
  for (const sz of [-1, 1]) { g.add(at(mesh(new THREE.BoxGeometry(xs[2] - xs[0] + 1.0, 0.12, 0.08), black), (xs[0] + xs[2]) / 2, yC + 0.45, sz * 1.04)); g.add(at(mesh(new THREE.BoxGeometry(0.5, 0.35, 0.3), black), (xs[0] + xs[1]) / 2, F - 0.55, sz * 1.05)); }   // (the frame over the springs, a sandbox)
  for (const sz of [-1, 1]) { const rod = mesh(new THREE.BoxGeometry(xs[2] - xs[0] + 0.2, 0.08, 0.04), steel); rod.position.set((xs[0] + xs[2]) / 2, yC, sz * 0.86); g.add(rod); rods.push(rod); }
  const spin = (d) => { const a = -d / R; for (const w of wheels) w.rotation.z = a; for (const r of rods) { r.position.y = yC + Math.sin(a) * 0.22; r.position.x = (xs[0] + xs[2]) / 2 + Math.cos(a) * 0.22; } };
  return { o: g, wheels, spin, r: R, L };
}

/**
 * A river launch, about 8 m long: a white hull lofted from its sections — a fine bow, a flat run aft, a sheer that rises
 * to the stem — with a coloured boot-top at the waterline, a varnished deck, a cabin forward with its windows and a
 * canopy over the cockpit aft, a helmsman at the wheel, fenders along the side. Its waterline at y = 0, bow along +x.
 * @returns { o, L }
 */
export function riverBoat(THREE, { color = 0x1f4f7a } = {}) {
  const { std, phys, mesh, at } = kit(THREE);
  const g = new THREE.Group(), L = 8, W = 2.5, D = 0.55, Fb = 0.75;
  const white = phys({ color: 0xf3f1ea, roughness: 0.35, clearcoat: 0.6 }), hullC = phys({ color, roughness: 0.4, clearcoat: 0.5 });
  const deckM = std({ color: 0xb98c5a, roughness: 0.6 }), glass = phys({ color: 0x1d2a36, roughness: 0.05, clearcoat: 1 }), dark = std({ color: 0x23262b, roughness: 0.6 });
  // the hull: sections along x, each from the deck edge down to the keel and up the other side
  const N = 28, ring = 7, pos = [], idx = [];
  const half = (u) => { const x = u * L - L / 2; return x > L / 2 - 2.6 ? (W / 2) * Math.sqrt(Math.max(0, (L / 2 - x) / 2.6)) : x < -L / 2 + 0.6 ? W / 2 * (0.86 + 0.14 * (x + L / 2) / 0.6) : W / 2; };
  const sheer = (u) => Fb + 0.28 * Math.pow(u, 3);
  for (let i = 0; i <= N; i++) {
    const u = i / N, x = u * L - L / 2, hw = Math.max(half(u), 0.02), top = sheer(u), keel = -D * (u > 0.9 ? 1 - (u - 0.9) * 6 : 1);
    for (let j = 0; j < ring; j++) {
      const a = (j / (ring - 1)) * Math.PI, s = Math.cos(a), c = Math.sin(a);
      pos.push(x, top - (top - keel) * Math.pow(c, 0.6) * (c > 0.98 ? 1 : 0.92 + 0.08 * c), s * hw * (0.55 + 0.45 * Math.pow(1 - c, 0.3)));
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < ring - 1; j++) { const a = i * ring + j, b = a + ring; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setIndex(idx); hg.computeVertexNormals();
  const hull = mesh(hg, white); hull.material.side = THREE.DoubleSide; g.add(hull);
  // the boot-top: the hull below the waterline band in its colour (the same hull, clipped short and a hair larger)
  { const bp = pos.slice(); for (let k = 1; k < bp.length; k += 3) bp[k] = Math.min(bp[k], 0.12); for (let k = 2; k < bp.length; k += 3) bp[k] *= 1.004;
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setIndex(idx); bg.computeVertexNormals(); const bt = mesh(bg, hullC, false); bt.material.side = THREE.DoubleSide; g.add(bt); }
  // the deck, the cabin forward, the canopy aft, the wheel and the one at it
  { const sh = new THREE.Shape(); for (let i = 0; i <= N; i++) { const u = i / N; sh[i ? 'lineTo' : 'moveTo'](u * L - L / 2, half(u) * 0.97); } for (let i = N; i >= 0; i--) { const u = i / N; sh.lineTo(u * L - L / 2, -half(u) * 0.97); }
    const dg = new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2); const dk = mesh(dg, deckM, false); dk.position.y = Fb + 0.02; dk.material.side = THREE.DoubleSide; g.add(dk); }
  const cab = mesh(new THREE.BoxGeometry(2.8, 0.95, W - 0.5), white); cab.position.set(0.9, Fb + 0.5, 0); g.add(cab);
  g.add(at(mesh(new THREE.BoxGeometry(3.0, 0.08, W - 0.36), hullC), 0.9, Fb + 1.0, 0));
  for (const sz of [-1, 1]) for (const x of [-0.2, 0.6, 1.4]) g.add(at(mesh(new THREE.BoxGeometry(0.6, 0.38, 0.02), glass, false), x, Fb + 0.6, sz * ((W - 0.5) / 2 + 0.005)));
  g.add(at(mesh(new THREE.BoxGeometry(0.02, 0.4, W - 0.8), glass, false), 2.31, Fb + 0.62, 0));
  for (const [x, z] of [[-1.0, -0.95], [-1.0, 0.95], [-3.4, -0.95], [-3.4, 0.95]]) g.add(at(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8), std({ color: 0xc8ccd0, metalness: 0.8, roughness: 0.3 })), x, Fb + 0.7, z));
  g.add(at(mesh(new THREE.BoxGeometry(2.7, 0.06, W - 0.2), std({ color: 0x2f5a46, roughness: 0.8 })), -2.2, Fb + 1.42, 0));
  const wheel = mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 18), dark); wheel.position.set(-1.3, Fb + 0.95, 0.4); wheel.rotation.y = Math.PI / 2; g.add(wheel);
  { const man = new THREE.Group(), jacket = std({ color: 0xd8462c, roughness: 0.8 }), skin = std({ color: 0xd9a37f, roughness: 0.7 });
    man.add(at(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.62, 12), jacket), 0, 0.31, 0), at(mesh(new THREE.SphereGeometry(0.12, 14, 10), skin), 0, 0.76, 0), at(mesh(new THREE.SphereGeometry(0.125, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), dark), 0, 0.79, 0));
    man.position.set(-1.65, Fb + 0.25, 0.4); g.add(man); }
  // fenders along the side, a rail at the bow, a flag at the stern
  for (const sz of [-1, 1]) for (const x of [-2.4, -0.6, 1.2]) g.add(at(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.42, 10), dark), x, Fb - 0.3, sz * (W / 2 + 0.07)));
  g.add(at(mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 6), dark), -L / 2 + 0.25, Fb + 0.8, 0));
  g.add(at(mesh(new THREE.BoxGeometry(0.45, 0.28, 0.01), std({ color: 0xc8302c, roughness: 0.7, side: THREE.DoubleSide })), -L / 2 + 0.03, Fb + 1.2, 0));
  return { o: g, L };
}

/**
 * A motorcycle with its rider, about 2.1 m long: two spoked wheels on their tyres, the fork raked forward, the frame, the
 * tank and seat, the exhaust, a rider in leathers and a helmet crouched over the bars, feet on the pegs. Its wheels' feet
 * at y = 0, nose along +x. @returns { o, wheels (turning about z), L }
 */
export function motorbike(THREE, { color = 0xc8302c } = {}) {
  const { std, phys, mesh, at, bar } = kit(THREE);
  const g = new THREE.Group(), R = 0.32, wb = 1.42, black = std({ color: 0x1a1b1e, roughness: 0.7 }), chrome = std({ color: 0xd8dce0, metalness: 0.95, roughness: 0.18 });
  const paint = phys({ color, roughness: 0.3, clearcoat: 1 }), leather = std({ color: 0x24262b, roughness: 0.55 }), helmetM = phys({ color: 0xf2f2f0, roughness: 0.25, clearcoat: 1 });
  const wheels = [];
  for (const x of [-wb / 2, wb / 2]) {
    const w = new THREE.Group(); w.position.set(x, R, 0);
    w.add(mesh(new THREE.TorusGeometry(R - 0.05, 0.065, 10, 28), black));
    w.add(mesh(new THREE.TorusGeometry(R - 0.12, 0.018, 6, 24), chrome));
    for (let i = 0; i < 5; i++) { const sp = mesh(new THREE.BoxGeometry(0.03, R - 0.13, 0.02), chrome, false); sp.position.set(Math.cos((i * 2 * Math.PI) / 5) * (R - 0.13) / 2, Math.sin((i * 2 * Math.PI) / 5) * (R - 0.13) / 2, 0); sp.rotation.z = (i * 2 * Math.PI) / 5 - Math.PI / 2; w.add(sp); }
    w.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 12).rotateX(Math.PI / 2), chrome));
    g.add(w); wheels.push(w);
  }
  // the fork, raked, and the bars; the swingarm to the back wheel
  for (const z of [-0.07, 0.07]) g.add(bar([wb / 2, R, z], [wb / 2 - 0.28, R + 0.72, z], 0.045, chrome));
  g.add(bar([wb / 2 - 0.3, R + 0.78, -0.33], [wb / 2 - 0.3, R + 0.78, 0.33], 0.03, black));
  g.add(bar([-wb / 2, R, 0], [0.05, R + 0.12, 0], 0.07, black));
  // the frame, the engine under the tank, the tank, the seat, the tail, the exhaust
  g.add(at(mesh(new THREE.BoxGeometry(0.5, 0.36, 0.26), std({ color: 0x5a5e64, metalness: 0.6, roughness: 0.4 })), 0.08, R + 0.1, 0));
  const tank = mesh(new THREE.SphereGeometry(0.26, 18, 12), paint); tank.scale.set(1.35, 0.62, 0.78); tank.position.set(0.2, R + 0.48, 0); g.add(tank);
  g.add(at(mesh(new THREE.BoxGeometry(0.55, 0.08, 0.26), leather), -0.3, R + 0.44, 0));
  { const tail = mesh(new THREE.BoxGeometry(0.4, 0.16, 0.2), paint); tail.position.set(-0.66, R + 0.5, 0); tail.rotation.z = 0.25; g.add(tail); }
  { const fair = mesh(new THREE.SphereGeometry(0.22, 16, 10), paint); fair.scale.set(0.7, 1, 0.9); fair.position.set(wb / 2 - 0.24, R + 0.66, 0); g.add(fair); }
  g.add(at(mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.04, 14).rotateZ(Math.PI / 2), std({ color: 0xfff6dc, emissive: 0xfff1c4, emissiveIntensity: 0.5 })), wb / 2 - 0.09, R + 0.66, 0));
  g.add(bar([0.1, R - 0.05, 0.16], [-0.75, R + 0.15, 0.2], 0.08, chrome));
  // the rider, crouched: legs to the pegs, the back along the tank, the arms to the bars, the helmet with its visor
  const hip = [-0.32, R + 0.56, 0];
  for (const z of [-0.17, 0.17]) { const knee = [0.12, R + 0.5, z * 1.3], foot = [-0.12, R + 0.08, z * 1.25]; g.add(bar([hip[0], hip[1], z * 0.7], knee, 0.13, leather), bar(knee, foot, 0.11, leather)); g.add(at(mesh(new THREE.BoxGeometry(0.22, 0.08, 0.1), black), foot[0] + 0.05, foot[1] - 0.02, foot[2])); }
  const chest = [0.12, R + 0.92, 0];
  { const torso = bar(hip, chest, 0.36, leather, 0.3); g.add(torso); g.add(bar([hip[0] + 0.05, hip[1] + 0.12, 0], [chest[0] - 0.05, chest[1] + 0.03, 0], 0.1, paint, 0.31)); }
  for (const z of [-0.2, 0.2]) { const el = [0.28, R + 0.78, z * 1.25]; g.add(bar([chest[0] - 0.02, chest[1], z], el, 0.09, leather), bar(el, [wb / 2 - 0.3, R + 0.78, z * 1.5], 0.08, leather)); }
  const helmet = mesh(new THREE.SphereGeometry(0.15, 18, 14), helmetM); helmet.position.set(chest[0] + 0.16, chest[1] + 0.16, 0); g.add(helmet);
  { const visor = mesh(new THREE.SphereGeometry(0.152, 16, 10, -0.9, 1.8, 1.0, 0.75), phys({ color: 0x15181c, roughness: 0.05, clearcoat: 1 })); visor.position.copy(helmet.position); visor.rotation.y = Math.PI / 2; g.add(visor); }
  return { o: g, wheels, L: wb + 2 * R };
}
