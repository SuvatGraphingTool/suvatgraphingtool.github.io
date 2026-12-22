// The Moon set: a split stage. x < 0 is a park on the Earth, x > 0 is the Moon
// beside the Apollo descent stage. Nothing here crosses x = 0, nothing stands
// within 1.6 m of the motion plane unless it lies flat on the surface.

function lcg(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export function dress(ctx) {
  const noop = () => {};
  if (!ctx || !ctx.THREE || !ctx.scene) return noop;
  const { THREE, scene } = ctx;
  const rnd = typeof ctx.rnd === 'function' ? ctx.rnd : lcg(77);
  const level = Number.isFinite(ctx.level) ? ctx.level : 0;
  const DD = Number.isFinite(ctx.D) && ctx.D > 4 ? ctx.D : 17.5;
  const EYE = Number.isFinite(ctx.eye) && ctx.eye > 0.2 ? ctx.eye : 2;
  const cap = (z) => 0.7 * EYE * z / DD;          // the ceiling in front of the plane
  const zFront = Math.min(8, 0.85 * DD);
  const mkTex = (name, w, h, paint, srgb = true) => {
    try { if (typeof ctx.tex === 'function') return ctx.tex(name, w, h, paint, srgb) || null; } catch (e) { /* no texture */ }
    return null;
  };

  const g = new THREE.Group();
  g.name = 'set-moon';
  scene.add(g);

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0);
  const va = new THREE.Vector3();

  function instanced(geo, mat, items, cast = true, recv = false) {
    if (!items.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, items.length);
    let useC = false;
    for (let i = 0; i < items.length; i++) if (items[i].c !== undefined) { useC = true; break; }
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy.position.set(it.p[0], it.p[1], it.p[2]);
      if (it.q) dummy.quaternion.copy(it.q);
      else if (it.r) dummy.rotation.set(it.r[0], it.r[1], it.r[2]);
      else dummy.rotation.set(0, 0, 0);
      dummy.scale.set(it.s[0], it.s[1], it.s[2]);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      if (useC) m.setColorAt(i, col.set(it.c !== undefined ? it.c : 0xffffff));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = cast;
    m.receiveShadow = recv;
    g.add(m);
    return m;
  }

  function strut(list, a, b, r, c) {
    va.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = va.length() || 1e-3;
    const q = new THREE.Quaternion().setFromUnitVectors(up, va.divideScalar(len));
    list.push({ p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], s: [r, len, r], q, c });
  }

  function lumpy(detail, amp, seed, smooth) {
    const geo = new THREE.IcosahedronGeometry(1, detail);
    const p = geo.attributes.position;
    const n = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const w = Math.sin(x * 3.7 + seed) * Math.cos(y * 4.3 + seed * 1.7)
        + 0.6 * Math.sin(z * 5.1 + x * 2.3 + seed * 0.6) + 0.25 * Math.sin(y * 9 + z * 7);
      const k = 1 + amp * w;
      p.setXYZ(i, x * k, y * k, z * k);
      if (smooth && n) { va.set(x, y, z).normalize(); n.setXYZ(i, va.x, va.y, va.z); }
    }
    if (!smooth) geo.computeVertexNormals();
    return geo;
  }

  const grey = (v) => { const k = Math.max(0, Math.min(255, v | 0)); return (k << 16) | (k << 8) | k; };

  let wings = null, bodies = null;
  const B = [
    { cx: -4.6, cy: 0.95, cz: -3.0, ax: 1.2, ay: 0.25, az: 0.45, f: 0.00042, ph: 0.4, c: 0xff8a1c },
    { cx: -2.1, cy: 1.25, cz: -3.0, ax: 0.8, ay: 0.30, az: 0.50, f: 0.00035, ph: 2.1, c: 0x4aa3ff },
    { cx: -6.6, cy: 0.80, cz: -2.9, ax: 0.6, ay: 0.20, az: 0.40, f: 0.00050, ph: 4.0, c: 0xffe14a },
  ];

  try {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 8);

    /* ───────────────────────────── THE MOON ───────────────────────────── */

    const foilPaint = (bump) => (c, w, h) => {
      const r = lcg(bump ? 23 : 11);
      c.fillStyle = bump ? '#808080' : '#d79f38';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 520; i++) {
        const x = r() * w, y = r() * h, s = 8 + r() * 30, l = r();
        if (bump) { const v = (40 + l * 175) | 0; c.fillStyle = `rgba(${v},${v},${v},0.42)`; }
        else c.fillStyle = l < 0.33 ? 'rgba(255,220,130,0.34)' : l < 0.66 ? 'rgba(150,88,18,0.30)' : 'rgba(238,172,58,0.34)';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (r() - 0.5) * s * 2, y + (r() - 0.5) * s * 2);
        c.lineTo(x + (r() - 0.5) * s * 2, y + (r() - 0.5) * s * 2);
        c.closePath();
        c.fill();
      }
      c.lineWidth = 1;
      for (let i = 0; i < 90; i++) {
        const x = r() * w, y = r() * h;
        c.strokeStyle = bump ? (r() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)') : 'rgba(255,236,170,0.25)';
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60); c.stroke();
      }
    };
    const foilCol = mkTex('moon-foil-col', 256, 256, foilPaint(false), true);
    const foilBump = mkTex('moon-foil-bump', 256, 256, foilPaint(true), false);
    if (foilCol) foilCol.repeat.set(5, 1);
    if (foilBump) foilBump.repeat.set(5, 1);
    const foil = new THREE.MeshStandardMaterial({
      color: foilCol ? 0xffffff : 0xd9a23c, map: foilCol, bumpMap: foilBump, bumpScale: 2,
      metalness: 1, roughness: 0.26, envMapIntensity: 1.25,
    });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x24242a, metalness: 0.7, roughness: 0.42 });
    const alu = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.36 });

    // The descent stage, turned a little so all four legs read.
    const LM = { x: 5.0, z: -5.4, phi: -0.5 };
    const cph = Math.cos(LM.phi), sph = Math.sin(LM.phi);
    const W = (lx, y, lz) => [LM.x + lx * cph + lz * sph, level + y, LM.z - lx * sph + lz * cph];

    const bodyGeo = new THREE.CylinderGeometry(1.9, 1.9, 1.6, 8, 1);
    bodyGeo.rotateY(Math.PI / 8);
    const body = new THREE.Mesh(bodyGeo, foil);
    body.position.set(LM.x, level + 2.15, LM.z);
    body.rotation.y = LM.phi;
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    const deckGeo = new THREE.CylinderGeometry(1.5, 1.92, 0.2, 8, 1);
    deckGeo.rotateY(Math.PI / 8);
    const deck = new THREE.Mesh(deckGeo, darkMetal);
    deck.position.set(LM.x, level + 3.05, LM.z);
    deck.rotation.y = LM.phi;
    deck.castShadow = true; deck.receiveShadow = true;
    g.add(deck);

    const bandGeo = new THREE.CylinderGeometry(1.93, 1.8, 0.26, 8, 1);
    bandGeo.rotateY(Math.PI / 8);
    const band = new THREE.Mesh(bandGeo, darkMetal);
    band.position.set(LM.x, level + 1.3, LM.z);
    band.rotation.y = LM.phi;
    band.castShadow = true;
    g.add(band);

    const bell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.74, 0.8, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x3a3a40, metalness: 0.85, roughness: 0.4, side: THREE.DoubleSide }),
    );
    bell.position.set(LM.x, level + 0.8, LM.z);
    bell.castShadow = true;
    g.add(bell);

    const SILVER = 0xb4b8c0, GOLD = 0xd8a43c, WHITE = 0xe9e9ee;
    const struts = [];
    const pads = [];
    for (let k = 0; k < 4; k++) {
      const th = Math.PI / 4 + k * Math.PI / 2;
      const dx = Math.cos(th), dz = Math.sin(th);
      const top = [1.78 * dx, 2.8, 1.78 * dz];
      const foot = [3.0 * dx, 0.16, 3.0 * dz];
      strut(struts, W(top[0], top[1], top[2]), W(foot[0], foot[1], foot[2]), 0.075, GOLD);
      const kx = top[0] + (foot[0] - top[0]) * 0.6, ky = top[1] + (foot[1] - top[1]) * 0.6, kz = top[2] + (foot[2] - top[2]) * 0.6;
      for (let s = -1; s <= 1; s += 2) {
        const a = th + s * 0.5;
        strut(struts, W(kx, ky, kz), W(1.8 * Math.cos(a), 1.42, 1.8 * Math.sin(a)), 0.035, SILVER);
        const b = th + s * 0.3;
        strut(struts, W(top[0], top[1], top[2]), W(1.55 * Math.cos(b), 3.0, 1.55 * Math.sin(b)), 0.04, SILVER);
      }
      pads.push({ p: W(3.0 * dx, 0.08, 3.0 * dz), s: [1, 1, 1], r: [0, k * 0.7, 0] });
      if (k === 0) {
        // the ladder, down the leg that faces the camera
        const nx = -dz, nz = dx;
        const at = (s, side, lift) => W(
          top[0] + (foot[0] - top[0]) * s + nx * side, top[1] + (foot[1] - top[1]) * s + lift, top[2] + (foot[2] - top[2]) * s + nz * side);
        strut(struts, at(0.06, 0.2, 0.1), at(0.8, 0.2, 0.1), 0.02, SILVER);
        strut(struts, at(0.06, -0.2, 0.1), at(0.8, -0.2, 0.1), 0.02, SILVER);
        for (let i = 0; i < 9; i++) {
          const s = 0.1 + i * 0.082;
          strut(struts, at(s, 0.2, 0.1), at(s, -0.2, 0.1), 0.016, SILVER);
        }
      }
    }
    // the dish, on its mast, turned up toward the Earth
    const mastTop = W(-0.5, 4.05, 0.9);
    strut(struts, W(-0.5, 3.1, 0.9), mastTop, 0.03, SILVER);
    const ax = [-Math.sin(0.75), Math.cos(0.75) * Math.cos(0.35), Math.cos(0.75) * Math.sin(0.35)];
    strut(struts, mastTop, [mastTop[0] + ax[0] * 0.42, mastTop[1] + ax[1] * 0.42, mastTop[2] + ax[2] * 0.42], 0.014, SILVER);
    const dishGeo = new THREE.SphereGeometry(0.8, 28, 6, 0, Math.PI * 2, 0, 0.6);
    dishGeo.translate(0, -0.8, 0);
    dishGeo.rotateX(Math.PI);
    const dish = new THREE.Mesh(dishGeo, new THREE.MeshStandardMaterial({
      color: 0xeeeef2, metalness: 0.35, roughness: 0.42, side: THREE.DoubleSide,
    }));
    dish.position.set(mastTop[0], mastTop[1], mastTop[2]);
    dish.rotation.set(0.35, 0, 0.75);
    dish.castShadow = true;
    g.add(dish);

    // the flag: a pole, a top rod, and cloth that hangs still from it
    const FX = 1.15, FZ = -2.2;
    strut(struts, [FX, level, FZ], [FX, level + 2.36, FZ], 0.02, WHITE);
    strut(struts, [FX - 0.03, level + 2.3, FZ], [FX + 1.27, level + 2.3, FZ], 0.012, WHITE);
    instanced(cyl, alu, struts, true, false);
    instanced(new THREE.CylinderGeometry(0.42, 0.3, 0.14, 20), foil, pads, true, true);

    const flagTex = mkTex('moon-flag', 256, 160, (c, w, h) => {
      for (let i = 0; i < 13; i++) {
        c.fillStyle = i % 2 === 0 ? '#c62034' : '#f4f2ee';
        c.fillRect(0, Math.round(i * h / 13), w, Math.ceil(h / 13) + 1);
      }
      c.fillStyle = '#27397f';
      c.fillRect(0, 0, w * 0.42, h * 7 / 13);
      c.fillStyle = '#f4f2ee';
      for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.arc(w * 0.42 * (i + 0.5) / 6, h * 7 / 13 * (j + 0.5) / 5, 2.6, 0, Math.PI * 2);
        c.fill();
      }
    });
    const flagGeo = new THREE.PlaneGeometry(1.22, 0.78, 16, 5);
    {
      const p = flagGeo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i);
        p.setZ(i, 0.035 * Math.sin(x * 8.5 + y * 1.5) * (0.4 + (0.39 - y) * 0.9));
      }
      flagGeo.computeVertexNormals();
    }
    const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({
      color: flagTex ? 0xffffff : 0xc62034, map: flagTex, roughness: 0.78, metalness: 0, side: THREE.DoubleSide,
    }));
    flag.position.set(FX + 0.03 + 0.61, level + 2.3 - 0.4, FZ);
    flag.castShadow = true;
    g.add(flag);

    // boulders and small rocks, in greys
    const rockGeo = lumpy(1, 0.18, 1.3, false);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0, flatShading: true });
    const rocks = [];
    const rock = (x, z, r) => {
      const sx = 0.9 + rnd() * 0.4, sy = 0.55 + rnd() * 0.25, sz = 0.8 + rnd() * 0.4;
      rocks.push({
        p: [x, level + r * sy * 0.5, z], s: [r * sx, r * sy, r * sz],
        r: [rnd() * 0.5 - 0.25, rnd() * 6.28, rnd() * 0.5 - 0.25], c: grey(96 + rnd() * 70),
      });
    };
    [[1.7, -7.5, 0.5], [2.4, -10.6, 0.9], [3.3, -12.0, 0.6], [7.6, -11.2, 1.1], [6.9, -2.5, 0.3],
      [2.9, -2.4, 0.2], [1.3, -4.0, 0.3], [4.8, -10.4, 0.42], [8.8, -3.3, 0.6], [10.2, -8.0, 0.8]]
      .forEach(([x, z, r]) => rock(x, z, r));
    for (let i = 0; i < 24; i++) rock(0.95 + rnd() * 8.8, -2.1 - rnd() * 10, 0.05 + rnd() * 0.12);
    for (let i = 0; i < 14; i++) {
      const z = 2.1 + rnd() * (zFront - 2.1);
      const r = Math.min(0.04 + rnd() * 0.1, cap(z) * 0.4);
      const x = 0.95 + rnd() * 5.6;
      if (r > 0.02) rock(x, z, r);
    }
    instanced(rockGeo, rockMat, rocks, true, true);

    // crater rims: low squashed tori, and the shadowed bowl inside each
    const rimGeo = new THREE.TorusGeometry(1, 0.13, 8, 48);
    rimGeo.rotateX(Math.PI / 2);
    const rims = [], bowls = [];
    const crater = (x, z, R, sy) => {
      rims.push({ p: [x, level - 0.005, z], s: [R, sy, R], r: [0, rnd() * 6.28, 0] });
      bowls.push({ p: [x, level + 0.006, z], s: [R * 0.96, 1, R * 0.96] });
    };
    crater(8.4, -9.6, 1.7, 0.75);
    crater(2.5, -8.7, 1.15, 0.7);
    crater(2.75, -3.05, 0.5, 0.6);
    crater(4.6, 3.6, 0.9, Math.min(0.55, cap(2.58) * 0.8 / 0.13));
    instanced(rimGeo, new THREE.MeshStandardMaterial({ color: 0x9a9895, roughness: 1, metalness: 0 }), rims, true, true);
    const bowlTex = mkTex('moon-bowl', 128, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const gr = c.createRadialGradient(w * 0.42, h * 0.5, 2, w * 0.5, h * 0.5, w * 0.5);
      gr.addColorStop(0, 'rgba(20,20,24,0.62)');
      gr.addColorStop(0.7, 'rgba(30,30,34,0.42)');
      gr.addColorStop(1, 'rgba(40,40,44,0)');
      c.fillStyle = gr;
      c.fillRect(0, 0, w, h);
    });
    const bowlGeo = new THREE.CircleGeometry(1, 32);
    bowlGeo.rotateX(-Math.PI / 2);
    instanced(bowlGeo, new THREE.MeshStandardMaterial({
      color: bowlTex ? 0xffffff : 0x303034, map: bowlTex, transparent: true, opacity: bowlTex ? 1 : 0.35,
      depthWrite: false, roughness: 1, metalness: 0,
    }), bowls, false, false);

    // boot prints, from the ladder to where he jumps, and on to the flag
    const printTex = mkTex('moon-boot', 64, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = 'rgba(34,34,38,0.62)';
      for (let i = 0; i < 9; i++) {
        const y = 8 + i * 9, t = (i - 4) / 4.6, half = 22 * Math.sqrt(Math.max(0.1, 1 - t * t));
        c.fillRect(w / 2 - half, y, half * 2, 5.5);
      }
      for (let i = 0; i < 3; i++) {
        const y = 96 + i * 9, half = i === 2 ? 13 : 17;
        c.fillRect(w / 2 - half, y, half * 2, 5.5);
      }
    });
    const printGeo = new THREE.PlaneGeometry(0.15, 0.33);
    printGeo.rotateX(-Math.PI / 2);
    const prints = [];
    const way = [[5.5, -2.0], [4.2, -1.2], [3.35, -0.55], [2.4, -1.0], [1.65, -1.7], [1.9, -2.6], [3.0, -2.25]];
    let side = 1;
    for (let i = 0; i < way.length - 1; i++) {
      const ax0 = way[i][0], az0 = way[i][1], bx = way[i + 1][0], bz = way[i + 1][1];
      const len = Math.hypot(bx - ax0, bz - az0) || 1, ux = (bx - ax0) / len, uz = (bz - az0) / len;
      for (let s = 0.15; s < len; s += 0.4) {
        side = -side;
        const x = ax0 + ux * s - uz * 0.11 * side + (rnd() - 0.5) * 0.05;
        const z = az0 + uz * s + ux * 0.11 * side + (rnd() - 0.5) * 0.05;
        if (x > 0.85) prints.push({ p: [x, level + 0.012, z], s: [1, 1, 1], r: [0, Math.atan2(-ux, -uz) + (rnd() - 0.5) * 0.35, 0] });
      }
    }
    const printMesh = instanced(printGeo, new THREE.MeshStandardMaterial({
      color: printTex ? 0xffffff : 0x3a3a3e, map: printTex, transparent: true, opacity: printTex ? 1 : 0.4,
      depthWrite: false, roughness: 1, metalness: 0,
    }), prints, false, false);
    if (printMesh) printMesh.renderOrder = 2;

    // a pair of rover wheel tracks, driven off toward the camera
    {
      const k = Math.max(0.3, Math.min(1, (0.85 * DD - 1.5) / 7.5));
      const a = [2.0, 1.5], b = [2.0 + 4.0 * k, 1.5 + 7.5 * k];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      const trackTex = mkTex('moon-tread', 64, 64, (c, w, h) => {
        c.clearRect(0, 0, w, h);
        c.fillStyle = 'rgba(40,40,44,0.2)';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(28,28,32,0.6)';
        c.lineWidth = 7;
        for (let i = -1; i < 3; i++) {
          const y = i * 32 + 8;
          c.beginPath(); c.moveTo(2, y + 14); c.lineTo(w / 2, y); c.lineTo(w - 2, y + 14); c.stroke();
        }
      });
      if (trackTex) trackTex.repeat.set(1, Math.max(1, Math.round(L / 0.3)));
      const trackGeo = new THREE.PlaneGeometry(0.24, 1);
      trackGeo.rotateX(-Math.PI / 2);
      const tracks = [];
      for (let s = -1; s <= 1; s += 2) {
        tracks.push({
          p: [(a[0] + b[0]) / 2 - uz * 0.915 * s, level + 0.01, (a[1] + b[1]) / 2 + ux * 0.915 * s],
          s: [1, 1, L], r: [0, Math.atan2(ux, uz), 0],
        });
      }
      const tm = instanced(trackGeo, new THREE.MeshStandardMaterial({
        color: trackTex ? 0xffffff : 0x3a3a3e, map: trackTex, transparent: true, opacity: trackTex ? 1 : 0.3,
        depthWrite: false, roughness: 1, metalness: 0,
      }), tracks, false, false);
      if (tm) tm.renderOrder = 1;
    }

    /* ───────────────────────────── THE EARTH ───────────────────────────── */

    const streaks = (base, dark, lightC, seed) => (c, w, h) => {
      const r = lcg(seed);
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        c.strokeStyle = r() < 0.5 ? dark : lightC;
        c.lineWidth = 1 + r() * 2.5;
        const x = r() * w;
        c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + (r() - 0.5) * 10, h * 0.3, x + (r() - 0.5) * 10, h * 0.7, x, h); c.stroke();
      }
    };

    // the tree: a proper trunk, branches, and a crown in three layers
    const TX = -5.6, TZ = -5.3;
    const barkTex = mkTex('moon-bark', 128, 128, streaks('#6d4b30', 'rgba(40,24,12,0.5)', 'rgba(150,112,78,0.35)', 31));
    const barkBump = mkTex('moon-bark-bump', 128, 128, streaks('#808080', 'rgba(0,0,0,0.6)', 'rgba(255,255,255,0.45)', 31), false);
    if (barkTex) barkTex.repeat.set(2, 1);
    if (barkBump) barkBump.repeat.set(2, 1);
    const bark = new THREE.MeshStandardMaterial({
      color: barkTex ? 0xffffff : 0x6d4b30, map: barkTex, bumpMap: barkBump, bumpScale: 1.5, roughness: 0.92, metalness: 0,
    });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.37, 2.9, 14), bark);
    trunk.position.set(TX, level + 1.45, TZ);
    trunk.castShadow = true; trunk.receiveShadow = true;
    g.add(trunk);

    const blobs = [], boughs = [];
    const blob = (x, y, z, r, c) => blobs.push({
      p: [x, level + y, z], s: [r, r * 0.8, r], r: [rnd() * 6.28, rnd() * 6.28, 0], c,
    });
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + rnd() * 0.5, y = 3.6 + rnd() * 0.35;
      const x = TX + Math.cos(a) * 1.25, z = TZ + Math.sin(a) * 1.25;
      blob(x, y, z, 1.1 + rnd() * 0.25, 0x3c9432);
      strut(boughs, [TX, level + 2.2 + rnd() * 0.4, TZ], [TX + Math.cos(a) * 0.95, level + y - 0.25, TZ + Math.sin(a) * 0.95], 0.075);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.5708 + 0.6 + rnd() * 0.5;
      blob(TX + Math.cos(a) * 0.75, 4.65 + rnd() * 0.25, TZ + Math.sin(a) * 0.75, 1.0 + rnd() * 0.2, 0x5fb53c);
    }
    blob(TX + 0.1, 5.55, TZ, 0.95, 0x8fd24f);
    instanced(cyl, bark, boughs, true, false);
    const leafTex = mkTex('moon-leaf', 128, 128, (c, w, h) => {
      const r = lcg(41);
      c.fillStyle = '#bfd3ac'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        c.fillStyle = r() < 0.5 ? 'rgba(255,255,240,0.5)' : 'rgba(96,128,80,0.5)';
        c.beginPath();
        c.ellipse(r() * w, r() * h, 2 + r() * 4, 1.5 + r() * 2.5, r() * 3.14, 0, Math.PI * 2);
        c.fill();
      }
    });
    if (leafTex) leafTex.repeat.set(3, 2);
    instanced(lumpy(2, 0.11, 4.2, true), new THREE.MeshStandardMaterial({
      color: 0xffffff, map: leafTex, bumpMap: leafTex, bumpScale: 1.2, roughness: 0.86, metalness: 0,
    }), blobs, true, true);

    // the white picket fence along z = −4
    const white = new THREE.MeshStandardMaterial({ color: 0xf5f2ea, roughness: 0.62, metalness: 0 });
    const FZc = -4;
    const shape = new THREE.Shape();
    shape.moveTo(-0.045, 0); shape.lineTo(0.045, 0); shape.lineTo(0.045, 0.86); shape.lineTo(0, 0.95); shape.lineTo(-0.045, 0.86); shape.closePath();
    const picketGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: false });
    const pickets = [];
    for (let x = -0.86; x > -9.7; x -= 0.16) pickets.push({ p: [x, level + 0.05, FZc], s: [1, 1, 1] });
    instanced(picketGeo, white, pickets, true, false);
    const fenceBits = [];
    const xMid = (-0.86 - 9.66) / 2, xLen = 9.66 - 0.86 + 0.09;
    fenceBits.push({ p: [xMid, level + 0.33, FZc - 0.02], s: [xLen, 0.07, 0.035] });
    fenceBits.push({ p: [xMid, level + 0.72, FZc - 0.02], s: [xLen, 0.07, 0.035] });
    for (let x = -0.9; x > -9.8; x -= 2.19) {
      fenceBits.push({ p: [x, level + 0.52, FZc - 0.08], s: [0.09, 1.04, 0.09] });
      fenceBits.push({ p: [x, level + 1.06, FZc - 0.08], s: [0.12, 0.04, 0.12] });
    }
    instanced(box, white, fenceBits, true, false);

    // the bench
    const woodTex = mkTex('moon-wood', 128, 64, (c, w, h) => {
      const r = lcg(53);
      c.fillStyle = '#a9642f'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) {
        c.strokeStyle = r() < 0.5 ? 'rgba(70,36,12,0.4)' : 'rgba(214,150,92,0.35)';
        c.lineWidth = 1 + r() * 1.5;
        const y = r() * h;
        c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 6, w * 0.7, y + (r() - 0.5) * 6, w, y); c.stroke();
      }
    });
    const wood = new THREE.MeshStandardMaterial({ color: woodTex ? 0xffffff : 0xa9642f, map: woodTex, roughness: 0.68, metalness: 0 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.5, metalness: 0.7 });
    const BX = -1.95, BZ = -2.6;
    const slats = [], frame = [];
    for (let i = -1; i <= 1; i++) slats.push({ p: [BX, level + 0.45, BZ + i * 0.13], s: [1.6, 0.035, 0.11] });
    slats.push({ p: [BX, level + 0.66, BZ - 0.225], s: [1.6, 0.11, 0.03], r: [-0.12, 0, 0] });
    slats.push({ p: [BX, level + 0.82, BZ - 0.245], s: [1.6, 0.11, 0.03], r: [-0.12, 0, 0] });
    for (let s = -1; s <= 1; s += 2) {
      const x = BX + s * 0.72;
      slats.push({ p: [x, level + 0.675, BZ - 0.02], s: [0.07, 0.03, 0.44] });
      frame.push({ p: [x, level + 0.215, BZ + 0.17], s: [0.045, 0.43, 0.045] });
      frame.push({ p: [x, level + 0.46, BZ - 0.21], s: [0.045, 0.92, 0.045], r: [-0.1, 0, 0] });
      frame.push({ p: [x, level + 0.415, BZ - 0.01], s: [0.045, 0.04, 0.42] });
      frame.push({ p: [x, level + 0.55, BZ + 0.17], s: [0.04, 0.24, 0.04] });
    }
    instanced(box, wood, slats, true, true);
    instanced(box, iron, frame, true, false);

    // flower beds: dark soil, tulips in red and yellow
    const beds = [{ x: -4.5, z: -3.1, hl: 1.3, n: 34 }, { x: -7.0, z: -3.1, hl: 0.9, n: 22 }];
    const soil = [], stems = [], heads = [], leaves = [];
    const REDS = [0xe0222a, 0xc8102e, 0xff4438], YELLOWS = [0xffd21f, 0xffb300];
    for (const bed of beds) {
      soil.push({ p: [bed.x, level - 0.02, bed.z], s: [bed.hl, 0.11, 0.4], r: [0, 0, 0] });
      for (let i = 0; i < bed.n; i++) {
        const x = bed.x + (rnd() * 2 - 1) * bed.hl * 0.82, z = bed.z + (rnd() * 2 - 1) * 0.25;
        const h = 0.3 + rnd() * 0.26, lx = (rnd() - 0.5) * 0.08, lz = (rnd() - 0.5) * 0.06, k = 0.85 + rnd() * 0.45;
        strut(stems, [x, level + 0.04, z], [x + lx, level + h, z + lz], 0.009);
        const red = rnd() < 0.55;
        heads.push({
          p: [x + lx, level + h + 0.04 * k, z + lz], s: [0.052 * k, 0.074 * k, 0.052 * k],
          c: red ? REDS[(rnd() * 3) | 0] : YELLOWS[(rnd() * 2) | 0],
        });
        const ry = rnd() * 6.28;
        leaves.push({ p: [x, level + 0.05, z], s: [1, 0.8 + rnd() * 0.5, 0.35], r: [0, ry, 0.5] });
        leaves.push({ p: [x, level + 0.05, z], s: [1, 0.7 + rnd() * 0.4, 0.35], r: [0, ry + 2.6 + rnd(), 0.6] });
      }
    }
    instanced(rockGeo, new THREE.MeshStandardMaterial({ color: 0x4a3122, roughness: 1, metalness: 0, flatShading: true }), soil, false, true);
    const green = new THREE.MeshStandardMaterial({ color: 0x3f9a3a, roughness: 0.7, metalness: 0 });
    instanced(new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), green, stems, false, false);
    instanced(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0 }), heads, true, false);
    const leafGeo = new THREE.ConeGeometry(0.032, 0.26, 5);
    leafGeo.translate(0, 0.13, 0);
    instanced(leafGeo, green, leaves, false, false);

    // a football on the grass
    const ballTex = mkTex('moon-ball', 256, 128, (c, w, h) => {
      c.fillStyle = '#f6f5f0'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#16161b';
      c.fillRect(0, 0, w, h * 0.075);
      c.fillRect(0, h * 0.925, w, h * 0.075);
      for (let k = 0; k < 5; k++) for (let o = -1; o <= 1; o++) {
        c.beginPath(); c.ellipse(w * (k / 5 + 0.1 + o), h * 0.352, w * 0.05, h * 0.092, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(w * (k / 5 + 0.2 + o), h * 0.648, w * 0.05, h * 0.092, 0, 0, Math.PI * 2); c.fill();
      }
    });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 28, 18), new THREE.MeshStandardMaterial({
      color: 0xffffff, map: ballTex, roughness: 0.38, metalness: 0,
    }));
    ball.position.set(-4.15, level + 0.11, -2.05);
    ball.rotation.set(0.7, 0.4, 0.9);
    ball.castShadow = true;
    g.add(ball);

    // grass tufts: low in front, a little taller behind
    {
      const r = lcg(5), pos = [], nor = [];
      for (let i = 0; i < 6; i++) {
        const a = r() * Math.PI * 2, lean = 0.25 + r() * 0.5, w = 0.05, hh = 0.7 + r() * 0.3;
        const cx = Math.cos(a), sz = Math.sin(a);
        const A = [-sz * w, 0, cx * w], Bv = [sz * w, 0, -cx * w], T = [cx * lean, hh, sz * lean];
        pos.push(...A, ...Bv, ...T, ...Bv, ...A, ...T);
        for (let j = 0; j < 6; j++) nor.push(0, 1, 0);
      }
      const tuftGeo = new THREE.BufferGeometry();
      tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      const tufts = [];
      const GREENS = [0x3f8f2e, 0x56a437, 0x6cb542, 0x2f7a2a];
      const tuft = (x, z, h) => tufts.push({
        p: [x, level, z], s: [h * 0.8, h, h * 0.8], r: [0, rnd() * 6.28, 0], c: GREENS[(rnd() * 4) | 0],
      });
      for (let i = 0; i < 110; i++) {
        const z = 2.0 + rnd() * (zFront - 2.0);
        const h = Math.min(0.1 + rnd() * 0.12, cap(z) * 0.8);
        const x = -0.95 - rnd() * 6.4;
        if (h > 0.03) tuft(x, z, h);
      }
      for (let i = 0; i < 130; i++) tuft(-0.95 - rnd() * 8.4, -2.0 - rnd() * 7.5, 0.1 + rnd() * 0.18);
      instanced(tuftGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 }), tufts, false, false);
    }

    // butterflies: two wings each, hinged on the body
    const wingTex = mkTex('moon-wing', 64, 64, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      for (const cy of [0.29, 0.71]) {
        c.fillStyle = '#1b1b20';
        c.beginPath(); c.ellipse(w * 0.46, h * cy, w * 0.46, h * 0.25, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.ellipse(w * 0.42, h * cy, w * 0.36, h * 0.18, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#1b1b20';
        c.beginPath(); c.arc(w * 0.6, h * cy, 3.2, 0, Math.PI * 2); c.fill();
      }
    });
    const wingGeo = new THREE.PlaneGeometry(0.08, 0.1);
    wingGeo.rotateX(-Math.PI / 2);
    wingGeo.translate(0.04, 0, 0);
    wings = new THREE.InstancedMesh(wingGeo, new THREE.MeshStandardMaterial({
      color: 0xffffff, map: wingTex, alphaTest: wingTex ? 0.5 : 0, side: THREE.DoubleSide, roughness: 0.6, metalness: 0,
    }), B.length * 2);
    bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.012, 0.075),
      new THREE.MeshStandardMaterial({ color: 0x1b1b20, roughness: 0.6, metalness: 0 }), B.length);
    for (let i = 0; i < B.length; i++) {
      wings.setColorAt(i * 2, col.set(B[i].c));
      wings.setColorAt(i * 2 + 1, col.set(B[i].c));
    }
    if (wings.instanceColor) wings.instanceColor.needsUpdate = true;
    wings.frustumCulled = false; bodies.frustumCulled = false;
    wings.castShadow = false; bodies.castShadow = false;
    g.add(wings); g.add(bodies);
  } catch (e) {
    wings = null; bodies = null;
  }

  const P1 = { x: 0, y: 0, z: 0 }, P2 = { x: 0, y: 0, z: 0 };
  const bpos = (b, ms, out) => {
    const a = ms * b.f + b.ph;
    out.x = b.cx + b.ax * Math.sin(a) + 0.25 * Math.sin(a * 2.7 + 1);
    out.y = level + b.cy + b.ay * Math.sin(a * 1.9 + 0.5) + 0.05 * Math.sin(ms * 0.012 + b.ph);
    out.z = b.cz + b.az * Math.sin(a * 1.3 + 2);
  };

  const animate = (t, now) => {
    if (!wings || !bodies) return;
    const ms = Number.isFinite(now) ? now : 0;
    dummy.scale.set(1, 1, 1);
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      bpos(b, ms, P1);
      bpos(b, ms + 80, P2);
      const hd = Math.atan2(P2.x - P1.x, P2.z - P1.z);
      const flap = 0.35 + 0.8 * Math.sin(ms * 0.021 + b.ph * 3);
      dummy.position.set(P1.x, P1.y, P1.z);
      dummy.rotation.set(0, hd, flap);
      dummy.updateMatrix();
      wings.setMatrixAt(i * 2, dummy.matrix);
      dummy.rotation.set(0, hd + Math.PI, flap);
      dummy.updateMatrix();
      wings.setMatrixAt(i * 2 + 1, dummy.matrix);
      dummy.rotation.set(0, hd, 0);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);
    }
    wings.instanceMatrix.needsUpdate = true;
    bodies.instanceMatrix.needsUpdate = true;
  };
  animate(0, 0);
  return animate;
}
