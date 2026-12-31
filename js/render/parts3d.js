// parts3d.js — the 3D stage's kit of parts: the things every setting is built
// from, made once here and only arranged by the settings (js/render/kits3d.js).
//
// A lab bench and the room it stands in, a pulley on its clamp, slotted masses,
// wooden blocks and parcels, a cord between two points (straight or slack), a
// wedge, a plank on brick piers over a stream, an air track and its glider,
// railway trucks on their line, a saloon car, a road, a clamp stand, a brass
// bob, a turned display plinth, the laminae and solids of a centre of mass.
//
// Every part is made in real metres, at the size it is in a school laboratory
// or on a road, so a scene built from them has one scale throughout. None of
// them decides where it is: a setting puts it where the engine says (rule 4).
// THREE and the texture painter are handed in by js/render/world3d.js, so this
// file has no imports and costs nothing until a 3D scene asks for it.
//
// The look, so every setting has the same hand (design/components.md, "3D"):
// few materials, each true to what it is — oiled wood, brushed steel, brass,
// black epoxy for a worktop, matt paint — never bright plastic primaries;
// bevelled edges wherever an edge catches the light; nothing floating (each
// thing stands on, hangs from or is clamped to something).

export function makeParts(THREE, tex, TEX) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const tiled = (t, rx, ry) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); return c; };

  /* ── the materials: one set, shared by every part ─────────────────────────── */
  const M = {
    wood: std({ map: TEX.wood(), color: 0xc99a68, roughness: 0.62 }),
    oak: std({ map: TEX.wood(), color: 0xe0b884, roughness: 0.55 }),
    darkWood: std({ map: TEX.wood(), color: 0x7a5236, roughness: 0.6 }),
    steel: std({ color: 0xb6bcc4, roughness: 0.32, metalness: 0.95 }),
    satin: std({ color: 0x8d949d, roughness: 0.45, metalness: 0.9 }),
    alu: std({ color: 0xd4d8dd, roughness: 0.28, metalness: 0.92 }),
    brass: std({ color: 0xd2a24c, roughness: 0.24, metalness: 1 }),
    black: std({ color: 0x1d1f24, roughness: 0.5, metalness: 0.4 }),
    epoxy: phys({ color: 0x23262b, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    cabinet: std({ color: 0xcfd3cf, roughness: 0.62 }),
    rubber: std({ color: 0x15161a, roughness: 0.92 }),
    card: std({ color: 0xc49a66, roughness: 0.9 }),
    tape: std({ color: 0xd8c39a, roughness: 0.5 }),
    cord: std({ color: 0x5a4a38, roughness: 0.9 }),
    front: std({ color: 0xdfe2de, roughness: 0.5 }),
    elastic: std({ color: 0x2f3742, roughness: 0.7 }),
    brick: std({ map: TEX.stone(), color: 0xc07a5a, roughness: 0.92 }),
    concrete: std({ color: 0xb9b6ae, roughness: 0.95 }),
    plaster: std({ color: 0xf1ebdf, roughness: 0.96 }),
    glass: std({ color: 0xbcd6ea, roughness: 0.05, metalness: 0.9, envMapIntensity: 1.4 }),
    sky: new THREE.MeshBasicMaterial({ color: 0xe6f1fb }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xfff6e6 }),
  };
  const paint = (color, o = {}) => phys({ color, roughness: 0.38, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.16, ...o });
  const matt = (color, o = {}) => std({ color, roughness: 0.82, ...o });

  /** A box with its edges rounded (a bevel the light can catch), centred on the origin. */
  function rounded(w, h, d, r = Math.min(w, h, d) * 0.08, mat = M.wood) {
    r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
    const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2);
    s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
    const b = Math.min(r, d * 0.3);
    const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(d - 2 * b, 1e-4), bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.9, bevelOffset: -b * 0.9, bevelSegments: 3, curveSegments: 4 });
    geo.translate(0, 0, -(d - 2 * b) / 2);
    return mesh(geo, mat);
  }

  /* ── a cord between two points: straight when taut, hanging in a curve when slack ── */
  function cord(radius = 0.004, mat = M.cord) {
    const m = mesh(new THREE.CylinderGeometry(1, 1, 1, 8), mat, true); m.castShadow = true;
    const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), q = new THREE.Quaternion();
    let sag = null;
    const g = new THREE.Group(); g.add(m);
    return {
      o: g,
      /** a and b: {x, y, z}; slack: how far its middle hangs below the straight line (0 taut). */
      set(a, b, slack = 0, r = radius) {
        if (slack > 1e-4) {
          m.visible = false;
          const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - slack * 4 * u * (1 - u), (a.z || 0) + ((b.z || 0) - (a.z || 0)) * u)); }
          if (sag) { sag.geometry.dispose(); g.remove(sag); }
          sag = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 6), mat); g.add(sag);
          return;
        }
        if (sag) { sag.geometry.dispose(); g.remove(sag); sag = null; }
        m.visible = true;
        d.set(b.x - a.x, b.y - a.y, (b.z || 0) - (a.z || 0)); const l = d.length() || 1e-6;
        m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, ((a.z || 0) + (b.z || 0)) / 2);
        m.quaternion.copy(q.setFromUnitVectors(up, d.normalize())); m.scale.set(r, l, r);
      },
    };
  }

  /* ── the room: a school laboratory, sized to what is on show ───────────────── */
  /** Floor at y = 0, the back wall at z = back, from x0 to x1. Windows on the back wall let the day in. */
  function room({ x0, x1, back = -2.6, h = 3.1, front = 4 }) {
    const g = new THREE.Group(), w = x1 - x0, cx = (x0 + x1) / 2;
    const floor = mesh(new THREE.PlaneGeometry(w + 4, front - back + 2), std({ map: tiled(TEX.sand(), (w + 4) / 2.2, (front - back + 2) / 2.2), color: 0x8f8a82, roughness: 0.55, envMapIntensity: 0.6 }), false);   // speckled vinyl, as a lab's is
    floor.rotation.x = -Math.PI / 2; floor.position.set(cx, 0, (front + back) / 2); g.add(floor);
    const wall = (sx, sy, sz, x, y, z, m = M.plaster) => g.add(at(mesh(new THREE.BoxGeometry(sx, sy, sz), m, false), x, y, z));
    wall(w + 4, h, 0.2, cx, h / 2, back - 0.1);
    wall(0.2, h, front - back + 2, x0 - 2, h / 2, (front + back) / 2);
    wall(0.2, h, front - back + 2, x1 + 2, h / 2, (front + back) / 2);
    wall(w + 4, 0.12, 0.05, cx, 0.06, back + 0.02, M.darkWood);                       // skirting
    wall(w + 4, 0.05, 0.06, cx, 1.02, back + 0.02, M.darkWood);                       // dado rail
    wall(w + 4, 1.0, 0.02, cx, 0.5, back + 0.005, matt(0x8fa39a));                    // the painted lower wall
    // windows: the day, framed, each pane a light of its own
    const nW = Math.max(2, Math.round(w / 3.2)), step = (w + 2) / nW;
    for (let i = 0; i < nW; i++) {
      const wx = x0 - 1 + step * (i + 0.5), ww = Math.min(1.7, step * 0.62), wh = 1.55, wy = 1.95;
      g.add(at(mesh(new THREE.PlaneGeometry(ww, wh), M.sky, false), wx, wy, back + 0.012));
      for (const [sx, sy, x, y] of [[ww + 0.1, 0.07, 0, wh / 2], [ww + 0.1, 0.07, 0, -wh / 2], [0.07, wh, -ww / 2, 0], [0.07, wh, ww / 2, 0], [0.035, wh, 0, 0], [ww, 0.035, 0, wh * 0.18]]) wall(sx, sy, 0.06, wx + x, wy + y, back + 0.04, M.cabinet);
      wall(ww + 0.2, 0.05, 0.16, wx, wy - wh / 2 - 0.04, back + 0.08, M.cabinet);     // the sill
    }
    // a whiteboard between the windows, with a little written on it
    const bx = x0 - 1 + step * (nW > 2 ? 1 : 0.5) + (nW > 2 ? 0 : step * 0.5);
    if (w > 5) {
      wall(2.2, 1.1, 0.03, bx, 1.75, back + 0.03, std({ color: 0xf7f7f4, roughness: 0.25 }));
      wall(2.3, 0.04, 0.06, bx, 1.18, back + 0.05, M.satin);
    }
    // the back bench along the wall, with its apparatus
    const bb = bench(x0 - 0.6, x1 + 0.6, 0.92, 0.65); bb.position.z = back + 0.33; g.add(bb);
    const q = rngOf(7);
    for (let x = x0 - 0.2; x < x1 + 0.4; x += 0.55 + q() * 0.9) {
      const k = q();
      if (k < 0.35) { const s = stand(0.6 + q() * 0.3); s.position.set(x, 0.92, back + 0.3); g.add(s); }
      else if (k < 0.7) { const b = mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.14 + q() * 0.1, 18, 1, true), phys({ color: 0xdfeef5, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.45, side: THREE.DoubleSide })); b.position.set(x, 0.92 + 0.08, back + 0.32); g.add(b); }
      else { const bk = rounded(0.05, 0.24, 0.17, 0.006, matt([0x7a2f2a, 0x2f4f7a, 0xb08a2e, 0x3d6a48][Math.floor(q() * 4)])); bk.position.set(x, 0.92 + 0.12, back + 0.2); g.add(bk); }
    }
    // the ceiling's lights, long and soft
    for (let x = x0; x <= x1 + 0.1; x += Math.max(2.4, w / 3)) g.add(at(mesh(new THREE.BoxGeometry(1.4, 0.03, 0.22), M.lamp, false), x, h - 0.02, (back + front) / 2 - 0.8));
    return g;
  }

  /** A lab bench: a black epoxy worktop on white cabinets, its front at z = +depth/2. */
  function bench(x0, x1, top = 0.92, depth = 0.8) {
    const g = new THREE.Group(), w = x1 - x0, cx = (x0 + x1) / 2;
    const slab = rounded(w, 0.04, depth, 0.012, M.epoxy); slab.position.set(cx, top - 0.02, 0); g.add(slab);
    const body = mesh(new THREE.BoxGeometry(w - 0.06, top - 0.14, depth - 0.1), M.cabinet); body.position.set(cx, (top - 0.14) / 2 + 0.1, -0.02); g.add(body);
    g.add(at(mesh(new THREE.BoxGeometry(w - 0.1, 0.1, depth - 0.2), M.black, false), cx, 0.05, -0.06));
    // drawers and doors: a line of fronts, each with a handle
    const n = Math.max(1, Math.round(w / 0.6)), fw = (w - 0.06) / n;
    for (let i = 0; i < n; i++) {
      const x = x0 + 0.03 + fw * (i + 0.5);
      // a drawer over a door, each a panel standing a few millimetres proud, so the gaps between them are shadows, not lines
      const face = depth / 2 - 0.07 + 0.006, dh = 0.17, doorH = top - 0.14 - 0.1 - dh - 0.02;
      g.add(at(rounded(fw - 0.014, dh, 0.012, 0.003, M.front), x, top - 0.14 - dh / 2 - 0.005, face));
      g.add(at(rounded(fw - 0.014, doorH, 0.012, 0.003, M.front), x, 0.1 + doorH / 2 + 0.008, face));
      g.add(at(mesh(new THREE.BoxGeometry(0.1, 0.012, 0.02), M.satin, false), x, top - 0.14 - dh / 2, face + 0.012));
      g.add(at(mesh(new THREE.BoxGeometry(0.012, 0.09, 0.02), M.satin, false), x + fw / 2 - 0.06, 0.1 + doorH - 0.08, face + 0.012));
    }
    return g;
  }

  /** A retort stand: base, rod and a boss with a short arm. Its foot at the origin. */
  function stand(h = 0.8, arm = 0.18) {
    const g = new THREE.Group();
    g.add(at(rounded(0.3, 0.025, 0.18, 0.008, M.black), 0, 0.0125, 0));
    g.add(at(mesh(new THREE.CylinderGeometry(0.007, 0.007, h, 12), M.steel), -0.08, h / 2, 0));
    g.add(at(mesh(new THREE.BoxGeometry(0.035, 0.035, 0.035), M.satin), -0.08, h * 0.8, 0));
    const a = mesh(new THREE.CylinderGeometry(0.005, 0.005, arm, 10), M.steel); a.rotation.z = Math.PI / 2; a.position.set(-0.08 + arm / 2, h * 0.8, 0); g.add(a);
    return g;
  }

  /* ── a pulley: a grooved wheel on a bracket ───────────────────────────────── */
  function pulley(r = 0.05) {
    const g = new THREE.Group(), wheel = new THREE.Group();
    const prof = [[0, -0.32], [0.86, -0.32], [1, -0.28], [1, -0.18], [0.82, 0], [1, 0.18], [1, 0.28], [0.86, 0.32], [0, 0.32]].map(([x, y]) => new THREE.Vector2(x * r, y * r));
    const rim = mesh(new THREE.LatheGeometry(prof, 48), M.brass); rim.rotation.x = Math.PI / 2; wheel.add(rim);
    for (let i = 0; i < 5; i++) { const s = mesh(new THREE.CylinderGeometry(r * 0.09, r * 0.09, r * 0.7, 8), M.satin); s.position.set(Math.cos((i / 5) * Math.PI * 2) * r * 0.45, Math.sin((i / 5) * Math.PI * 2) * r * 0.45, 0); s.rotation.z = (i / 5) * Math.PI * 2 + Math.PI / 2; wheel.add(s); }
    const hub = mesh(new THREE.CylinderGeometry(r * 0.2, r * 0.2, r * 0.8, 16), M.steel); hub.rotation.x = Math.PI / 2; wheel.add(hub);
    g.add(wheel);
    for (const s of [-1, 1]) g.add(at(rounded(r * 0.5, r * 2.6, r * 0.1, r * 0.04, M.satin), 0, r * 0.8, s * r * 0.42));
    return { o: g, wheel };
  }

  /** Slotted masses on their hanger: the hook at the top (y = 0 at its bottom), sized by the mass in kg. */
  function slotted(kg = 0.5, scale = 1) {
    const g = new THREE.Group(), n = Math.max(1, Math.min(8, Math.round(kg / 0.1))), R = 0.035 * scale * (0.9 + Math.cbrt(kg) * 0.4), th = 0.011 * scale * Math.max(1, kg / n / 0.1) ** 0.5;
    g.add(at(mesh(new THREE.CylinderGeometry(R * 1.05, R * 1.05, th * 0.8, 28), M.black), 0, th * 0.4, 0));
    for (let i = 0; i < n; i++) {
      const s = new THREE.Shape(); s.absarc(0, 0, R, 0.25, Math.PI * 2 - 0.25, false); s.lineTo(R * 0.3, -R * 0.12); s.lineTo(R * 0.3, R * 0.12);
      const disc = mesh(new THREE.ExtrudeGeometry(s, { depth: th * 0.9, bevelEnabled: true, bevelThickness: th * 0.05, bevelSize: th * 0.05, bevelSegments: 1, curveSegments: 24 }), i % 2 ? M.brass : phys({ color: 0xc8a050, roughness: 0.3, metalness: 1 }));
      disc.rotation.x = -Math.PI / 2; disc.position.y = th * (1 + i); disc.rotation.z = i * 0.4; g.add(disc);
    }
    const top = th * (n + 1.2);
    g.add(at(mesh(new THREE.CylinderGeometry(R * 0.1, R * 0.1, top + R * 1.2, 8), M.steel), 0, (top + R * 1.2) / 2, 0));
    const hook = mesh(new THREE.TorusGeometry(R * 0.32, R * 0.07, 8, 20, Math.PI * 1.5), M.steel); hook.position.y = top + R * 1.5; g.add(hook);
    g.userData.height = top + R * 1.8;
    return g;
  }

  /** A wooden block (or a parcel, taped), its bottom face on y = 0. */
  function block(w, h, d, kind = 'wood') {
    const g = new THREE.Group();
    if (kind === 'parcel') {
      g.add(at(rounded(w, h, d, Math.min(w, h) * 0.06, M.card), 0, h / 2, 0));
      g.add(at(mesh(new THREE.BoxGeometry(w * 1.004, h * 0.16, d * 1.004), M.tape), 0, h / 2, 0));
      g.add(at(mesh(new THREE.BoxGeometry(w * 0.16, h * 1.004, d * 1.004), M.tape), 0, h / 2, 0));
    } else {
      g.add(at(rounded(w, h, d, Math.min(w, h) * 0.08, M.oak), 0, h / 2, 0));
      const eye = mesh(new THREE.TorusGeometry(Math.min(w, h) * 0.08, Math.min(w, h) * 0.018, 8, 18), M.steel); eye.position.set(w / 2 + Math.min(w, h) * 0.05, h / 2, 0); eye.rotation.y = Math.PI / 2; g.add(eye);
    }
    return g;
  }

  /** A wedge of oiled wood: a right-angled triangle in the motion's plane, foot at (x0, 0), rising at `deg` to the right (side = 1) or left. */
  function wedge(len, deg, depth = 0.4, side = 1, mat = null) {
    const a = (deg * Math.PI) / 180, run = len * Math.cos(a), rise = len * Math.sin(a);
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(side * run, 0); s.lineTo(side * run, rise); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
    geo.translate(0, 0, -depth / 2);
    return mesh(geo, mat || std({ map: tiled(TEX.wood(), 3.5, 3.5), color: 0xe0b884, roughness: 0.55 }));   // (the grain at a wedge's size, not a beam's)
  }

  /* ── a plank on brick piers, over a stream ───────────────────────────────── */
  function plank(L, th = 0.06, w = 0.32) { return rounded(L, th, w, th * 0.3, std({ map: tiled(TEX.wood(), L / 1.2, 1), color: 0xc8a27a, roughness: 0.7 })); }
  function pier(h, w = 0.42) {
    const g = new THREE.Group();
    g.add(at(mesh(new THREE.BoxGeometry(w, h, w * 1.3), std({ map: tiled(TEX.stone(), w / 0.5, h / 0.5), color: 0xb87656, roughness: 0.92 })), 0, h / 2, 0));
    g.add(at(rounded(w + 0.05, 0.05, w * 1.3 + 0.05, 0.012, M.concrete), 0, h - 0.025, 0));
    return g;
  }

  /* ── an air track and its glider ─────────────────────────────────────────── */
  function airTrack(len) {
    const g = new THREE.Group();
    const s = new THREE.Shape(); s.moveTo(-0.04, 0); s.lineTo(0.04, 0); s.lineTo(0.04, 0.012); s.lineTo(0, 0.05); s.lineTo(-0.04, 0.012); s.closePath();
    const beam = mesh(new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }), M.alu); beam.rotation.y = Math.PI / 2; beam.position.set(-len / 2, 0.06, 0); g.add(beam);
    // holes along its top, where the air comes out
    const n = Math.min(400, Math.floor(len / 0.03)), holes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.002, 6), M.black, n * 2), m4 = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0.785), q = new THREE.Quaternion().setFromEuler(e), q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.785)), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * (len / n); holes.setMatrixAt(2 * i, m4.compose(new THREE.Vector3(x, 0.092, 0.02), q2, one)); holes.setMatrixAt(2 * i + 1, m4.compose(new THREE.Vector3(x, 0.092, -0.02), q, one)); }
    g.add(holes);
    for (const sx of [-1, 1]) { g.add(at(rounded(0.03, 0.09, 0.1, 0.008, M.black), sx * (len / 2 + 0.015), 0.07, 0)); g.add(at(mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.06, 10), M.black), sx * (len / 2 - 0.1), 0.03, 0)); }
    g.add(at(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 14), M.satin), -len / 2 - 0.08, 0.06, 0).rotateZ(Math.PI / 2));   // the blower's hose end
    return g;
  }
  function glider(len = 0.2) {
    const g = new THREE.Group();
    // an inverted V that rides on the track's ridge (the group stands where the track does: the ridge is 0.11 up)
    for (const s of [-1, 1]) { const p = mesh(new THREE.BoxGeometry(len, 0.005, 0.05), M.alu); p.position.set(0, 0.1, s * 0.021); p.rotation.x = s * 0.76; g.add(p); }
    g.add(at(mesh(new THREE.BoxGeometry(len * 0.98, 0.016, 0.034), paint(0xc0392b)), 0, 0.124, 0));
    for (const sx of [-1, 1]) g.add(at(rounded(0.012, 0.03, 0.05, 0.004, M.black), sx * len * 0.5, 0.105, 0));   // its bumpers
    g.add(at(mesh(new THREE.BoxGeometry(0.004, 0.06, 0.03), M.black), 0, 0.162, 0));           // the flag that cuts the light gate
    return g;
  }

  /* ── a railway line and its trucks ───────────────────────────────────────── */
  function rails(x0, x1) {
    const g = new THREE.Group(), L = x1 - x0, cx = (x0 + x1) / 2;
    const bed = new THREE.Shape(); bed.moveTo(-1.9, 0); bed.lineTo(-1.3, 0.3); bed.lineTo(1.3, 0.3); bed.lineTo(1.9, 0); bed.closePath();
    const b = mesh(new THREE.ExtrudeGeometry(bed, { depth: L, bevelEnabled: false }), std({ map: tiled(TEX.rock(), 2, L / 3), color: 0x9a948a, roughness: 1 }), false); b.rotation.y = Math.PI / 2; b.position.set(x0, 0, 0); g.add(b);
    const n = Math.floor(L / 0.7), sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.14, 2.5), std({ map: TEX.wood(), color: 0x5d4632, roughness: 0.9 }), n), m4 = new THREE.Matrix4(), I = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < n; i++) sl.setMatrixAt(i, m4.compose(new THREE.Vector3(x0 + (i + 0.5) * 0.7, 0.33, 0), I, one));
    sl.receiveShadow = true; g.add(sl);
    const rp = new THREE.Shape(); rp.moveTo(-0.07, 0); rp.lineTo(0.07, 0); rp.lineTo(0.07, 0.012); rp.lineTo(0.008, 0.03); rp.lineTo(0.008, 0.12); rp.lineTo(0.035, 0.13); rp.lineTo(0.035, 0.172); rp.lineTo(-0.035, 0.172); rp.lineTo(-0.035, 0.13); rp.lineTo(-0.008, 0.12); rp.lineTo(-0.008, 0.03); rp.lineTo(-0.07, 0.012); rp.closePath();
    for (const z of [-0.7175, 0.7175]) { const r = mesh(new THREE.ExtrudeGeometry(rp, { depth: L, bevelEnabled: false }), M.steel); r.rotation.y = Math.PI / 2; r.position.set(x0, 0.4, z); g.add(r); }
    g.userData.top = 0.572; g.position.x = 0; void cx;
    return g;
  }
  /** A railway truck, `len` long, its middle at the origin, the rail top at y = 0. */
  function truck(len = 6, color = 0x7a2e24) {
    const g = new THREE.Group(), body = paint(color, { clearcoat: 0.3, roughness: 0.6, metalness: 0.1 }), wheels = [], R = 0.46;
    g.add(at(mesh(new THREE.BoxGeometry(len * 0.92, 0.3, 2.2), M.black), 0, 0.95, 0));                // the underframe
    g.add(at(rounded(len * 0.9, 1.5, 2.5, 0.05, body), 0, 1.9, 0));                                   // the body
    for (let i = 1; i < 6; i++) g.add(at(mesh(new THREE.BoxGeometry(0.06, 1.42, 2.54), matt(0x3a1d18)), -len * 0.45 + (i * len * 0.9) / 6, 1.9, 0));   // its ribs
    g.add(at(mesh(new THREE.BoxGeometry(len * 0.9, 0.08, 2.56), matt(0x3a1d18)), 0, 2.62, 0));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) { const buf = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.35, 18), M.satin); buf.rotation.z = Math.PI / 2; buf.position.set(sx * (len * 0.46 + 0.17), 1.0, sz * 0.85); g.add(buf); const pad = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 20), M.black); pad.rotation.z = Math.PI / 2; pad.position.set(sx * (len * 0.46 + 0.36), 1.0, sz * 0.85); g.add(pad); }
      for (const sz of [-1, 1]) {
        const w = new THREE.Group(); w.position.set(sx * len * 0.3, R, sz * 0.7175);
        const t = mesh(new THREE.CylinderGeometry(R, R, 0.13, 28), M.black); t.rotation.x = Math.PI / 2; w.add(t);
        const flange = mesh(new THREE.CylinderGeometry(R * 1.08, R * 1.08, 0.03, 28), M.satin); flange.rotation.x = Math.PI / 2; flange.position.z = -sz * 0.065; w.add(flange);
        const hub = mesh(new THREE.BoxGeometry(R * 1.2, 0.08, 0.14), M.satin); w.add(hub);
        g.add(w); wheels.push(w);
      }
      g.add(at(mesh(new THREE.BoxGeometry(len * 0.25, 0.22, 0.1), M.black), sx * len * 0.3, 0.75, 1.0), at(mesh(new THREE.BoxGeometry(len * 0.25, 0.22, 0.1), M.black), sx * len * 0.3, 0.75, -1.0));
    }
    return { o: g, wheels, r: R };
  }

  /* ── a saloon car: its side profile extruded and rounded, its middle at the origin, its wheels on y = 0 ── */
  function car(color = 0xb8322c) {
    const g = new THREE.Group(), wheels = [], R = 0.33, L = 4.4, W = 1.78;
    const s = new THREE.Shape();
    s.moveTo(-2.2, 0.34); s.lineTo(-2.2, 0.78); s.quadraticCurveTo(-2.18, 0.9, -1.95, 0.94); s.lineTo(-1.25, 1.0);
    s.quadraticCurveTo(-0.85, 1.42, -0.45, 1.44); s.lineTo(0.55, 1.44); s.quadraticCurveTo(0.95, 1.42, 1.35, 1.0);
    s.lineTo(2.0, 0.9); s.quadraticCurveTo(2.22, 0.84, 2.2, 0.6); s.lineTo(2.2, 0.34); s.closePath();
    const bevel = 0.09, geo = new THREE.ExtrudeGeometry(s, { depth: W - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 4, curveSegments: 16 });
    geo.translate(0, 0, -(W - 2 * bevel) / 2);
    g.add(mesh(geo, paint(color)));
    // the glasshouse: dark glass set just inside the body
    const gl = new THREE.Shape(); gl.moveTo(-1.18, 1.03); gl.quadraticCurveTo(-0.82, 1.38, -0.45, 1.39); gl.lineTo(0.55, 1.39); gl.quadraticCurveTo(0.92, 1.37, 1.28, 1.03); gl.closePath();
    const glass = mesh(new THREE.ExtrudeGeometry(gl, { depth: W + 0.02, bevelEnabled: false }), phys({ color: 0x1c2733, roughness: 0.05, metalness: 0.4, clearcoat: 1 }), false); glass.position.z = -(W + 0.02) / 2; g.add(glass);
    g.add(at(mesh(new THREE.BoxGeometry(0.06, 0.4, W + 0.04), paint(color)), 0.08, 1.2, 0));          // the pillar between the windows
    for (const sz of [-1, 1]) {
      g.add(at(mesh(new THREE.BoxGeometry(0.22, 0.08, 0.3), std({ color: 0xfff6dc, emissive: 0xfff0c8, emissiveIntensity: 0.6 })), 2.16, 0.72, sz * 0.62));   // headlamps
      g.add(at(mesh(new THREE.BoxGeometry(0.06, 0.1, 0.36), std({ color: 0x8a1010, emissive: 0x550000, emissiveIntensity: 0.6, roughness: 0.3 })), -2.2, 0.8, sz * 0.6));   // tail lamps
      g.add(at(mesh(new THREE.BoxGeometry(0.12, 0.06, 0.16), M.black), 0.75, 1.0, sz * (W / 2 + 0.06)));   // the mirrors
      for (const x of [-1.38, 1.36]) {
        const w = new THREE.Group(); w.position.set(x, R, sz * (W / 2 - 0.1));
        const tyre = mesh(new THREE.CylinderGeometry(R, R, 0.22, 32), M.rubber); tyre.rotation.x = Math.PI / 2; w.add(tyre);
        const rim = mesh(new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.23, 20), M.alu); rim.rotation.x = Math.PI / 2; w.add(rim);
        for (let i = 0; i < 5; i++) { const sp = mesh(new THREE.BoxGeometry(R * 0.12, R * 1.1, 0.02), M.satin); sp.rotation.z = (i / 5) * Math.PI; sp.position.z = sz * 0.12; w.add(sp); }
        g.add(w); wheels.push(w);
        g.add(at(mesh(new THREE.CylinderGeometry(R * 1.12, R * 1.12, 0.05, 28, 1, true, 0, Math.PI), M.black, false), x, R, sz * (W / 2 - 0.02)).rotateX(Math.PI / 2));   // wheel arch
      }
    }
    return { o: g, wheels, r: R, L };
  }

  /** A road from x0 to x1 along x on y = 0: tarmac, its white lines, kerbs; a post every `every` metres carrying its distance. */
  function road(x0, x1, every = 10) {
    const g = new THREE.Group(), L = x1 - x0, cx = (x0 + x1) / 2;
    const t = mesh(new THREE.PlaneGeometry(L, 7.2), std({ map: tiled(TEX.tarmac(), L / 4, 2), roughness: 0.86 }), false); t.rotation.x = -Math.PI / 2; t.position.set(cx, 0.01, 0); g.add(t);
    const white = std({ color: 0xf1efe4, roughness: 0.6 });
    for (const z of [-3.3, 3.3]) { const l = mesh(new THREE.PlaneGeometry(L, 0.14), white, false); l.rotation.x = -Math.PI / 2; l.position.set(cx, 0.02, z); g.add(l); }
    const dashes = Math.floor(L / 9), d = new THREE.InstancedMesh(new THREE.PlaneGeometry(3, 0.12), white, Math.max(dashes, 1)), m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < dashes; i++) d.setMatrixAt(i, m4.compose(new THREE.Vector3(x0 + i * 9 + 1.5, 0.02, 0), q, one));
    g.add(d);
    for (const z of [-3.75, 3.75]) g.add(at(mesh(new THREE.BoxGeometry(L, 0.12, 0.3), M.concrete), cx, 0.06, z));
    const np = Math.floor(L / every) + 1, posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), std({ color: 0xf3f3ee, roughness: 0.6 }), np), bands = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.12, 0.11), std({ color: 0xc23a2c, roughness: 0.5 }), np), I = new THREE.Quaternion();
    for (let i = 0; i < np; i++) { const x = Math.ceil(x0 / every) * every + i * every; posts.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0.5, -4.4), I, one)); bands.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0.85, -4.4), I, one)); }
    posts.castShadow = true; g.add(posts, bands);
    return g;
  }

  /** A brass bob on a hook, radius r, its middle at the origin. */
  function bob(r = 0.04) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.SphereGeometry(r, 32, 20), M.brass));
    g.add(at(mesh(new THREE.TorusGeometry(r * 0.25, r * 0.06, 8, 16), M.steel), 0, r * 1.15, 0));
    return g;
  }

  /** A turned wooden plinth with a steel rod up out of it: what a cut-away solid is shown on. Its foot at the origin. */
  function plinth(h = 0.3, r = 0.16) {
    const g = new THREE.Group();
    const prof = [[0, 0], [1, 0], [1, 0.12], [0.9, 0.18], [0.78, 0.22], [0.75, 0.3], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x * r, y * r * 1.4));
    g.add(mesh(new THREE.LatheGeometry(prof, 48), M.darkWood));
    g.add(at(mesh(new THREE.CylinderGeometry(0.006, 0.006, h, 12), M.steel), 0, h / 2, 0));
    return g;
  }

  /** A body of revolution from its outline [{x (radius), y}], cut in half so its inside shows, or a flat lamina of that outline. */
  function revolve(outline, mat, half = true) { const m2 = mat.clone(); m2.side = THREE.DoubleSide; return mesh(new THREE.LatheGeometry(outline.map((p) => new THREE.Vector2(Math.max(p.x, 0), p.y)), 64, half ? Math.PI / 2 : 0, half ? Math.PI : Math.PI * 2), m2); }
  function lamina(pts, depth, mat, holes = []) {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y)));
    for (const h of holes) s.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p.x, p.y))));
    const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.15, bevelSize: depth * 0.15, bevelSegments: 2, curveSegments: 24 });
    geo.translate(0, 0, -depth / 2);
    return mesh(geo, mat);
  }

  /** Grass and its trees around a place outdoors (kept back from the motion), and low hills behind. */
  function country(cx, span, { seed = 3, back = 14, trees = 22, winter = false } = {}) {
    const g = new THREE.Group(), r = rngOf(seed), m4 = new THREE.Matrix4(), I = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), tint = new THREE.Color();
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.22, 1, 7).translate(0, 0.5, 0), std({ color: 0x5f4430, roughness: 1 }), trees);
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), std({ color: 0xffffff, roughness: 1, flatShading: true }), trees * 3);
    // (in winter: firs, their boughs in tiers with the snow lying on them)
    if (winter) {
      const cone = new THREE.ConeGeometry(1, 1, 9), firs = new THREE.InstancedMesh(cone, std({ color: 0x2f5a4c, roughness: 1, flatShading: true }), trees * 3), caps = new THREE.InstancedMesh(cone, std({ color: 0xf6fafd, roughness: 1, flatShading: true }), trees * 3), T3 = [[1.05, 1.3, 1.1], [0.82, 1.15, 1.85], [0.55, 1, 2.55]];
      for (let i = 0; i < trees; i++) { const x = cx + (r() - 0.5) * span * 3.2, z = -(back + r() * span * 1.6), k = 1.4 + r() * 1.3, turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6); trunks.setMatrixAt(i, m4.compose(V.set(x, 0, z), I, S.set(0.6 * k, 0.7 * k, 0.6 * k))); T3.forEach(([w, h, y], j) => { firs.setMatrixAt(i * 3 + j, m4.compose(V.set(x, y * k, z), turn, S.set(w * k, h * k, w * k))); caps.setMatrixAt(i * 3 + j, m4.compose(V.set(x, (y + h * 0.27 + 0.01 * j) * k, z), turn, S.set(w * 0.62 * k, h * 0.55 * k, w * 0.62 * k))); }); }
      trunks.castShadow = firs.castShadow = true; g.add(trunks, firs, caps); return g;
    }
    for (let i = 0; i < trees; i++) {
      const x = cx + (r() - 0.5) * span * 3.2, z = -(back + r() * span * 1.6), big = 2.2 + r() * 2.4;
      trunks.setMatrixAt(i, m4.compose(V.set(x, 0, z), I, S.set(1, big * 0.9, 1)));
      for (let j = 0; j < 3; j++) { const s = big * (j ? 0.55 : 0.8) * (0.85 + r() * 0.3); crowns.setMatrixAt(i * 3 + j, m4.compose(V.set(x + (j ? (r() - 0.5) * big * 0.9 : 0), big * (j ? 1.55 + r() * 0.3 : 1.35), z + (j ? (r() - 0.5) * big * 0.6 : 0)), I, S.set(s, s * 0.9, s))); crowns.setColorAt(i * 3 + j, tint.setHSL(0.25 + r() * 0.07, 0.42 + r() * 0.15, 0.2 + r() * 0.1)); }
    }
    trunks.castShadow = crowns.castShadow = true; g.add(trunks, crowns);
    return g;
  }

  return { M, paint, matt, mesh, at, rounded, cord, room, bench, stand, pulley, slotted, block, wedge, plank, pier, airTrack, glider, rails, truck, car, road, bob, plinth, revolve, lamina, country, rng: rngOf };
}

function rngOf(seed) { let s = seed >>> 0; return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
