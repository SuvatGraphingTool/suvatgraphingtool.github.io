// render/models3d/airliner.js — a narrow-body airliner at its own size (js/scene/set.js SIZES.plane: 37.6 m long,
// 35.8 m across the wings, 11.8 m to the top of its fin), drawn in code: no file to fetch.
//
// Its point is where its main wheels touch the ground, x forward, y up: a plane landing is put where the engine has it
// and its wheels meet the runway at touchdown. The fuselage is a lathe whose tail sweeps up; the wings are lofted from
// an aerofoil, swept 25° and set with a dihedral, with sharklets at their tips; two turbofans hang under them on pylons;
// the gear is down (gear(k) folds it away). Its lights: red on the left wing's tip, green on the right's, white strobes,
// a red beacon, and landing lights in the wing roots — glows of their own at night (lights(on)).

const TAU = Math.PI * 2;

/**
 * @param THREE
 * @param opts { paint(name, w, h, fn): a canvas texture (null where there is none), livery: 0xRRGGBB, night: boolean }
 * @returns {{ o, gear(k), lights(on, now), half }}
 */
export function airliner(THREE, { paint = () => null, livery = 0x1d4f91, accent = 0xd8a32a, night = false } = {}) {
  const o = new THREE.Group(), std = (p) => new THREE.MeshStandardMaterial(p), V2 = (x, y) => new THREE.Vector2(x, y);
  const mesh = (g, m, cast = true) => { const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = true; return q; };
  const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

  // ── the fuselage: its axis 3.9 m up, 1.98 m round; the nose 17.5 m ahead of the main wheels, the tail 20.1 m behind
  const AX = 3.9, R = 1.98, NOSE = 17.5, TAIL = -20.1, LEN = NOSE - TAIL, N = 90;
  const radius = (x) => {
    const f = NOSE - x, a = x - TAIL;   // (from the nose, from the tail)
    if (f < 4.2) return R * Math.sqrt(Math.max(0, 1 - ((4.2 - f) / 4.2) ** 2)) * (0.98 + 0.02 * f / 4.2);
    if (a < 11) return R * (0.18 + 0.82 * Math.sqrt(Math.max(0, a / 11)) ** 1.1);
    return R;
  };
  const prof = []; for (let i = 0; i <= N; i++) { const x = TAIL + (LEN * i) / N; prof.push(V2(Math.max(radius(x), 0.001), x)); }
  const skinT = paint(`airliner-skin-${livery}`, 512, 2048, (g, w, h) => {
    // u round it (0 the right side, 0.25 the belly, 0.5 the left, 0.75 the top), v along it from the tail to the nose
    const vOf = (x) => h * (1 - (x - TAIL) / LEN), uOf = (phi) => (w * phi) / TAU;
    g.fillStyle = '#f4f5f7'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9ced4'; g.fillRect(uOf(TAU * 0.13), 0, uOf(TAU * 0.24), h);   // (the belly, grey)
    // the livery's band below the windows, each side, and its tail sweep
    for (const phi of [0.12, TAU / 2 - 0.12 - 0.22]) { g.fillStyle = hex(livery); g.fillRect(uOf(phi), vOf(14), uOf(0.22), vOf(-16) - vOf(14)); g.fillStyle = hex(accent); g.fillRect(uOf(phi) - 2, vOf(14), 3, vOf(-16) - vOf(14)); }
    // the cabin windows, a row each side a little above the middle, 0.53 m apart
    g.fillStyle = '#1b2430';
    for (const phi of [TAU - 0.32, TAU / 2 + 0.32]) for (let x = -13.2; x < 11.4; x += 0.533) {
      if (Math.abs(x - 0.6) < 0.6 || Math.abs(x + 1.2) < 0.4) continue;   // (the overwing exits)
      const u = uOf(phi), v = vOf(x); g.beginPath(); g.ellipse(u, v, 7, 5, 0, 0, TAU); g.fill();
    }
    // the doors: front and back, each side
    g.strokeStyle = '#9aa2ac'; g.lineWidth = 2;
    for (const phi of [TAU - 0.12, TAU / 2 + 0.12]) for (const x of [12.6, -14.6]) { const u = uOf(phi), v = vOf(x); g.strokeRect(u - 26, v - 24, 46, 48); }
    // the cockpit's windows, round the nose
    g.fillStyle = '#121a24';
    for (const [phi, dx] of [[TAU * 0.75, 0], [TAU * 0.75 - 0.42, 0.1], [TAU * 0.75 + 0.42, 0.1], [TAU * 0.75 - 0.78, 0.3], [TAU * 0.75 + 0.78, 0.3]]) { const u = uOf(phi), v = vOf(NOSE - 2.15 - dx); g.fillRect(u - 15, v - 14, 30, 22); }
    // the name along the top of each side
    g.fillStyle = hex(livery); g.font = 'bold 40px sans-serif'; g.textAlign = 'center';
    for (const phi of [TAU - 0.62, TAU / 2 + 0.62]) { g.save(); g.translate(uOf(phi), vOf(2)); g.rotate(Math.PI / 2 * (phi > TAU * 0.6 ? -1 : 1)); g.fillText('SUVAT AIR', 0, 14); g.restore(); }
  });
  const skin = std({ color: 0xffffff, map: skinT, roughness: 0.32, metalness: 0.08 });
  {
    const geo = new THREE.LatheGeometry(prof, 48);
    geo.rotateZ(-Math.PI / 2);   // (the lathe's axis along x: the nose at +x)
    // the tail sweeps up: its underside rises towards the tail cone, its top stays nearly level
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const k = Math.max(0, (-7 - x) / 13) ** 1.4, up = k * 1.45 * (1 - (y + R) / (2 * R) * 0.75);
      const nk = Math.max(0, (x - (NOSE - 5)) / 5) ** 2 * 0.35 * (1 - (y + R) / (2 * R));   // (the nose's chin, a little up)
      p.setY(i, y + AX + up + nk);
    }
    geo.computeVertexNormals();
    o.add(mesh(geo, skin));
  }

  // ── the wings: a lofted aerofoil, root to tip, swept 25°, 5° dihedral; their root low on the fuselage
  const wingM = std({ color: 0xdfe3e8, roughness: 0.38, metalness: 0.2 }), darkM = std({ color: 0x3a3f46, roughness: 0.5, metalness: 0.4 });
  const loft = (sec, mat) => {
    // sec: [{ x (leading edge), y, z, c (chord), t (thickness) }], each an aerofoil (12 points over and 12 under)
    const pos = [], idx = [], K = 12;
    for (const s of sec) for (let side = 0; side < 2; side++) for (let i = 0; i <= K; i++) {
      const u = i / K, th = s.t * 5 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4);
      pos.push(s.x - u * s.c, s.y + (side ? -0.45 : 1) * th, s.z);
    }
    const row = 2 * (K + 1);
    for (let j = 0; j < sec.length - 1; j++) for (let side = 0; side < 2; side++) for (let i = 0; i < K; i++) {
      const a = j * row + side * (K + 1) + i, b = a + 1, c2 = a + row, d = c2 + 1;
      if (side) idx.push(a, b, c2, b, d, c2); else idx.push(a, c2, b, b, c2, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = mesh(g, mat); m.material.side = THREE.DoubleSide; return m;
  };
  const WY = AX - 1.25, sweep = Math.tan((25 * Math.PI) / 180), dih = Math.tan((5 * Math.PI) / 180), SPAN = 17.9;
  const wingAt = (z, c, t) => ({ x: 4.3 - sweep * Math.abs(z), y: WY + dih * Math.abs(z), z, c, t });
  for (const sz of [-1, 1]) {
    o.add(loft([wingAt(0, 7.2, 0.15), wingAt(sz * 2.0, 6.6, 0.14), wingAt(sz * 6.3, 4.4, 0.12), wingAt(sz * (SPAN - 0.15), 1.55, 0.1)], wingM));
    // the sharklet at its tip, up and swept back
    const tip = wingAt(sz * (SPAN - 0.15), 1.55, 0.1), sk = new THREE.Shape(); sk.moveTo(0, 0); sk.lineTo(-1.5, 0); sk.lineTo(-1.9, 2.4); sk.lineTo(-1.35, 2.4); sk.closePath();
    const skm = mesh(new THREE.ExtrudeGeometry(sk, { depth: 0.08, bevelEnabled: false }), std({ color: livery, roughness: 0.4 })); skm.position.set(tip.x, tip.y, tip.z - 0.04); o.add(skm);
    // the flap track fairings under the trailing edge
    for (const zz of [3.5, 6.2, 9.4, 12.4]) { const w = wingAt(sz * zz, 0, 0), f = mesh(new THREE.CapsuleGeometry(0.16, 1.4, 4, 8).rotateZ(Math.PI / 2), wingM); f.position.set(w.x - (4.4 - zz * 0.18) - 0.2, w.y - 0.22, sz * zz); o.add(f); }
  }
  // the belly fairing where the wings meet the fuselage
  { const bf = mesh(new THREE.SphereGeometry(1, 24, 12), skin); bf.scale.set(7.4, 1.0, 2.05); bf.position.set(1.0, AX - 1.4, 0); o.add(bf); }

  // ── the engines: turbofans under the wings on pylons, their fans and spinners in the intakes
  const nacM = std({ color: 0xe9ecef, roughness: 0.3, metalness: 0.25 }), fanM = std({ color: 0x24282e, roughness: 0.4, metalness: 0.6 });
  for (const sz of [-1, 1]) {
    const w = wingAt(sz * 5.75, 0, 0), ex = w.x + 2.4, ey = w.y - 1.45, ez = sz * 5.75;
    const np = [V2(0.001, -2.3), V2(0.55, -2.3), V2(0.82, -1.6), V2(1.02, -0.4), V2(1.08, 0.6), V2(1.05, 1.6), V2(0.98, 2.05), V2(0.86, 2.1)];
    const nac = mesh(new THREE.LatheGeometry(np.slice(1), 32), nacM); nac.geometry.rotateZ(-Math.PI / 2); nac.position.set(ex, ey, ez); nac.material.side = THREE.DoubleSide; o.add(nac);
    const fan = mesh(new THREE.CircleGeometry(0.84, 28).rotateY(Math.PI / 2), fanM, false); fan.position.set(ex + 1.7, ey, ez); o.add(fan);
    const sp = mesh(new THREE.ConeGeometry(0.28, 0.6, 18).rotateZ(-Math.PI / 2), std({ color: 0xc9ccd0, metalness: 0.7, roughness: 0.3 })); sp.position.set(ex + 1.95, ey, ez); o.add(sp);
    const cone = mesh(new THREE.ConeGeometry(0.42, 1.2, 18).rotateZ(Math.PI / 2), darkM); cone.position.set(ex - 2.75, ey, ez); o.add(cone);
    const py = mesh(new THREE.BoxGeometry(3.4, 1.0, 0.3), nacM); py.position.set(ex - 0.3, ey + 0.95, ez); o.add(py);
  }

  // ── the tail: the fin in the livery, the tailplane
  const finS = new THREE.Shape(); finS.moveTo(0, 0); finS.lineTo(-6.6, 0); finS.lineTo(-7.7, 6.1); finS.lineTo(-5.4, 6.1); finS.closePath();
  const finT = paint(`airliner-fin-${livery}`, 256, 256, (g, w, h) => { g.fillStyle = hex(livery); g.fillRect(0, 0, w, h); g.fillStyle = hex(accent); g.beginPath(); g.arc(w * 0.45, h * 0.5, w * 0.2, 0, TAU); g.fill(); g.fillStyle = hex(livery); g.beginPath(); g.arc(w * 0.52, h * 0.47, w * 0.15, 0, TAU); g.fill(); });
  const finG = new THREE.ExtrudeGeometry(finS, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
  { const uv = finG.attributes.uv, p = finG.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 7.8) / 7.8, p.getY(i) / 6.1); }
  const fin = mesh(finG, std({ color: 0xffffff, map: finT, roughness: 0.4 })); fin.position.set(-12.6, AX + 1.55, -0.18); o.add(fin);
  for (const sz of [-1, 1]) {
    const tp = loft([{ x: -14.8, y: AX + 0.9, z: 0, c: 4.0, t: 0.11 }, { x: -14.8 - 3.0, y: AX + 1.05, z: sz * 6.2, c: 1.7, t: 0.09 }], wingM);
    o.add(tp);
  }
  // the APU's exhaust at the tail cone
  { const apu = mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 12).rotateZ(Math.PI / 2), darkM); apu.position.set(TAIL + 0.1, AX + 1.6, 0); o.add(apu); }

  // ── the gear: two main legs of two wheels under the wing roots, a nose leg of two; folded away by gear(k)
  const tyre = std({ color: 0x1c1d20, roughness: 0.85 }), hub = std({ color: 0xb8bcc2, metalness: 0.7, roughness: 0.35 }), strut = std({ color: 0xd0d3d8, metalness: 0.6, roughness: 0.35 });
  const legs = [];
  const leg = (x, z, rw, top, pair) => {
    const L = new THREE.Group(); L.position.set(x, top, z);
    const h = top - rw, st = mesh(new THREE.CylinderGeometry(0.12, 0.14, h, 12), strut); st.position.set(0, -h / 2, 0); L.add(st);
    for (const dz of pair) {
      const wh = mesh(new THREE.CylinderGeometry(rw, rw, 0.36, 22).rotateX(Math.PI / 2), tyre); wh.position.set(0, -h, dz); L.add(wh);
      const hb = mesh(new THREE.CylinderGeometry(rw * 0.55, rw * 0.55, 0.38, 16).rotateX(Math.PI / 2), hub, false); hb.position.set(0, -h, dz); L.add(hb);
    }
    const door = mesh(new THREE.BoxGeometry(1.1, h * 0.8, 0.06), skin); door.position.set(0, -h * 0.45, z > 0 ? 0.75 : z < 0 ? -0.75 : 0.5); L.add(door);   // (its door)
    o.add(L); legs.push(L);
  };
  for (const sz of [-1, 1]) leg(0, sz * 3.8, 0.57, AX - 1.6, [-0.42, 0.42]);
  leg(12.6, 0, 0.38, AX - 1.75, [-0.3, 0.3]);

  // ── the lights
  const glowT = paint('airliner-glow', 64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const lamps = [];
  const light = (x, y, z, color, size, kind) => {
    const bulb = mesh(new THREE.SphereGeometry(0.12, 10, 8), std({ color, emissive: color, emissiveIntensity: night ? 3 : 0.8 }), false); bulb.position.set(x, y, z); o.add(bulb);
    let glow = null;
    if (glowT) { glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: night ? 0.95 : 0.35 })); glow.scale.setScalar(size * (night ? 1 : 0.5)); glow.position.set(x, y, z); glow.raycast = () => {}; o.add(glow); }   // (a glow is not a thing to be picked or to hide a label behind)
    lamps.push({ glow, kind, size });
  };
  const tipL = wingAt(-SPAN, 0, 0), tipR = wingAt(SPAN, 0, 0);
  light(tipL.x - 0.4, tipL.y, tipL.z - 0.1, 0xff3030, 2.2, 'nav');
  light(tipR.x - 0.4, tipR.y, tipR.z + 0.1, 0x30ff60, 2.2, 'nav');
  light(tipL.x - 1.3, tipL.y, tipL.z - 0.1, 0xffffff, 3, 'strobe'); light(tipR.x - 1.3, tipR.y, tipR.z + 0.1, 0xffffff, 3, 'strobe');
  light(1.5, AX + R + 0.1, 0, 0xff2a1a, 2.4, 'beacon'); light(1.5, AX - R - 0.15, 0, 0xff2a1a, 2.4, 'beacon');
  for (const sz of [-1, 1]) light(3.4, WY + 0.1, sz * 2.6, 0xfff6e0, 9, 'landing');
  light(TAIL + 0.3, AX + 1.2, 0, 0xffffff, 1.6, 'nav');
  // at night: lit by the moon, not the sun — its paint dim and blue-grey, no hard shadow under it — and its landing
  // lights two real beams, forward and a little down, that light the runway ahead of it (and a faint shaft in the air)
  const beams = [];
  if (night) {
    o.traverse((q) => { if (q.isMesh && q.material?.isMeshStandardMaterial && q.material.emissive?.getHex() === 0) { q.castShadow = false; const m = q.material; if (!m.userData.dimmed) { m.color?.multiplyScalar(0.5); m.userData.dimmed = true; } } });
    const shaftT = paint('airliner-shaft', 32, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,246,224,1)'); gr.addColorStop(0.18, 'rgba(255,246,224,0.6)'); gr.addColorStop(1, 'rgba(255,246,224,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    for (const sz of [-1, 1]) {
      const sp = new THREE.SpotLight(0xf2f5ff, 4.5, 520, 0.2, 0.55, 0);   // (a cool white, and not so strong that it lights the grass lime) sp.position.set(3.4, WY + 0.1, sz * 2.6); sp.castShadow = false;
      const tg = new THREE.Object3D(); tg.position.set(80, WY - 9, sz * 6); o.add(sp, tg); sp.target = tg;
      const L = 70, cone = new THREE.Mesh(new THREE.ConeGeometry(7, L, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3dc, map: shaftT, transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      const dl = Math.atan2(9, 80); cone.rotation.z = Math.PI / 2 - dl; cone.position.set(3.4 + (L / 2) * Math.cos(dl), WY + 0.1 - (L / 2) * Math.sin(dl), sz * 2.6); cone.raycast = () => {}; o.add(cone);
      beams.push(sp, cone);
    }
  }

  return {
    o, half: SPAN,
    /** k = 1 down, 0 up: the legs fold forward into the fuselage */
    gear(k) { for (const L of legs) { L.visible = k > 0.02; L.scale.y = Math.max(0.02, k); } },
    /** the strobes and beacons blink; the landing lights burn while the gear is down */
    lights(now, landing = true) {
      const s = (now / 1000) % 1.2, b = (now / 1000) % 1.0;
      for (const l of lamps) if (l.glow) {
        const on = l.kind === 'strobe' ? s < 0.06 || (s > 0.14 && s < 0.2) : l.kind === 'beacon' ? b < 0.12 : l.kind === 'landing' ? landing : true;
        l.glow.visible = on;
      }
      for (const q of beams) q.visible = landing;
    },
  };
}

/**
 * A light aircraft (a Cessna 172's size: 8.3 m long, 11 m across the wing, 2.7 m tall): a high wing on struts, one
 * propeller at the nose, fixed wheels. Its point is where its main wheels touch the ground, x forward.
 * @returns {{ o, gear(k), lights(now), spin(now), half }}
 */
export function lightPlane(THREE, { paint = () => null, livery = 0xc23a2c, night = false } = {}) {
  const o = new THREE.Group(), std = (p) => new THREE.MeshStandardMaterial(p), V2 = (x, y) => new THREE.Vector2(x, y);
  const mesh = (g, m, cast = true) => { const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = true; return q; };
  const white = std({ color: 0xf2f2ee, roughness: 0.4, metalness: 0.1 }), stripe = std({ color: livery, roughness: 0.45 }), glass = std({ color: 0x2a3a4a, roughness: 0.1, metalness: 0.5 }), dark = std({ color: 0x24262a, roughness: 0.6 });
  const AX = 1.35;
  // the fuselage: a lathe from the spinner back to the tail, squared a little by its scale
  const prof = [[0.05, 2.35], [0.42, 2.2], [0.55, 1.6], [0.62, 0.6], [0.6, -0.6], [0.45, -2.2], [0.22, -4.6], [0.08, -5.9]].map(([r, x]) => V2(r, x));
  const fg = new THREE.LatheGeometry(prof, 24); fg.rotateZ(-Math.PI / 2); fg.scale(1, 1.15, 0.92); fg.translate(0, AX, 0);
  o.add(mesh(fg, white));
  // a stripe along each side, the windscreen and side windows
  for (const sz of [-1, 1]) { const s = mesh(new THREE.BoxGeometry(6.4, 0.12, 0.02), stripe, false); s.position.set(-1.6, AX - 0.12, sz * 0.5); o.add(s); const w = mesh(new THREE.BoxGeometry(1.3, 0.42, 0.02), glass, false); w.position.set(0.15, AX + 0.42, sz * 0.54); o.add(w); }
  const ws = mesh(new THREE.BoxGeometry(0.04, 0.5, 1.0), glass, false); ws.position.set(0.95, AX + 0.5, 0); ws.rotation.z = -0.9; o.add(ws);
  // the high wing on its two struts
  const wing = mesh(new THREE.BoxGeometry(1.5, 0.14, 11), white); wing.position.set(0.1, AX + 0.78, 0); o.add(wing);
  for (const sz of [-1, 1]) { const tip = mesh(new THREE.BoxGeometry(1.5, 0.16, 0.6), stripe); tip.position.set(0.1, AX + 0.78, sz * 5.2); o.add(tip);
    const st = mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 8), white); st.position.set(0.1, AX + 0.05, sz * 1.6); st.rotation.x = sz * 1.0; o.add(st); }
  // the tail: fin and tailplane
  const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(-1.3, 0); fs.lineTo(-1.4, 1.35); fs.lineTo(-0.9, 1.35); fs.closePath();
  const fin = mesh(new THREE.ExtrudeGeometry(fs, { depth: 0.08, bevelEnabled: false }), stripe); fin.position.set(-4.5, AX + 0.15, -0.04); o.add(fin);
  const tp = mesh(new THREE.BoxGeometry(1.0, 0.06, 3.4), white); tp.position.set(-5.2, AX + 0.15, 0); o.add(tp);
  // the propeller: two blades and a spinner, turning
  const prop = new THREE.Group(); prop.position.set(2.42, AX, 0);
  for (const s of [-1, 1]) { const bl = mesh(new THREE.BoxGeometry(0.06, 0.9, 0.14), dark); bl.position.y = s * 0.45; prop.add(bl); }
  prop.add(mesh(new THREE.CircleGeometry(0.95, 28).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }), false));
  o.add(prop);
  const sp = mesh(new THREE.ConeGeometry(0.16, 0.35, 14).rotateZ(-Math.PI / 2), stripe); sp.position.set(2.5, AX, 0); o.add(sp);
  // fixed tricycle gear: spring legs to the main wheels, a nose leg
  const tyre = std({ color: 0x1c1d20, roughness: 0.85 }), legM = std({ color: 0xcfd2d6, metalness: 0.5, roughness: 0.4 });
  const wheel = (x, z, r) => { const w = mesh(new THREE.CylinderGeometry(r, r, 0.16, 16).rotateX(Math.PI / 2), tyre); w.position.set(x, r, z); o.add(w); const sp_ = mesh(new THREE.SphereGeometry(r * 1.15, 12, 8), white); sp_.scale.set(1.6, 0.9, 0.6); sp_.position.set(x, r + 0.04, z); o.add(sp_); };
  for (const sz of [-1, 1]) { wheel(0, sz * 1.25, 0.25); const l = mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 6), legM); l.position.set(0, 0.85, sz * 0.75); l.rotation.x = sz * 0.95; o.add(l); }
  wheel(1.9, 0, 0.2); { const l = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), legM); l.position.set(1.95, 0.6, 0); o.add(l); }
  // its lights: red on the left wingtip, green on the right, a beacon on the fin
  const bulbs = [];
  for (const [z, col] of [[-5.5, 0xff3030], [5.5, 0x30ff60]]) { const b = mesh(new THREE.SphereGeometry(0.06, 8, 6), std({ color: col, emissive: col, emissiveIntensity: night ? 3 : 0.8 }), false); b.position.set(0.3, AX + 0.78, z); o.add(b); bulbs.push(b); }
  return { o, half: 5.5, gear() {}, lights() {}, spin(now) { prop.rotation.x = (now / 1000) * 45; } };
}
