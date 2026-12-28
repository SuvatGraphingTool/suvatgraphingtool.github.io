// The open sea at sunset — dressing for the 3D stage.
// The ship's wake and bow wave, the sun's road on the water, drifting whitecaps and swell,
// gulls behind the sails, and three things in the distance: a buoy, an islet, a far sail.
// No imports: everything comes from ctx. Every frame is a pure function of (t, now).

export function dress(ctx) {
  const { THREE, scene, f } = ctx;
  const fin = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const wide = fin(ctx.wide, 80) > 0 ? fin(ctx.wide, 80) : 80;
  const D = fin(ctx.D, 0) > 0 ? ctx.D : 1.25 * wide;
  const camX = fin(ctx.camX, 0);
  const level = fin(ctx.level, -0.6);
  const eye = fin(ctx.eye, 0.12 * wide);
  const px = fin(ctx.px, 0) > 0 ? ctx.px : wide / 900;
  const eh = Math.max(0.8, eye - level);
  const rnd = typeof ctx.rnd === 'function' ? ctx.rnd : (() => {
    let s = 48271;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  })();
  const mk = typeof ctx.tex === 'function' ? ctx.tex : (name, w, h, paint, srgb = true) => {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    paint(cv.getContext('2d'), w, h);
    const tx = new THREE.CanvasTexture(cv);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    if (srgb) tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  };
  const sunCol = new THREE.Color(ctx.light && ctx.light.sun != null ? ctx.light.sun : 0xffb070);
  const farCol = ctx.far && ctx.far.isColor ? ctx.far : new THREE.Color(0x9a6f6a);
  const white = new THREE.Color(0xffffff);
  const TAU = Math.PI * 2;

  const root = new THREE.Group();
  root.name = 'sea-dressing';
  scene.add(root);

  // ── the ship ────────────────────────────────────────────────────────────
  const bodies = f && Array.isArray(f.bodies) ? f.bodies : [];
  const ship = bodies.find((b) => b && b.sprite === 'ship') || null;
  const shipAt = (t) => {
    try {
      if (ship && typeof ship.pos === 'function') {
        const p = ship.pos(t);
        if (p && isFinite(p.x)) return p.x;
      }
    } catch (e) { /* fall through */ }
    return camX - 0.2 * wide;
  };
  let v0 = 0;
  try {
    if (ship && typeof ship.vel === 'function') {
      const v = ship.vel(0);
      if (v && isFinite(v.x)) v0 = v.x;
    }
  } catch (e) { v0 = 0; }
  const dir = v0 < 0 ? -1 : 1;
  const vShip = Math.max(-9, Math.min(9, v0));
  const L = Math.min(Math.max(14, 90 * px), 190 * px);

  // ── textures (painted once, cached by name) ─────────────────────────────
  const foamTex = mk('sea3d-foam', 256, 256, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,0.26)'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#fff'; c.fillStyle = '#fff';
    for (let i = 0; i < 150; i++) {
      const x = rnd() * w, y = rnd() * h, r = 5 + rnd() * 19, ry = r * (0.55 + rnd() * 0.45);
      const ring = rnd() < 0.72;
      c.globalAlpha = ring ? 0.3 + rnd() * 0.55 : 0.18 + rnd() * 0.3;
      c.lineWidth = 1.5 + rnd() * 3.5;
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        c.beginPath();
        c.ellipse(x + ox * w, y + oy * h, ring ? r : r * 0.5, ring ? ry : ry * 0.5, 0, 0, TAU);
        if (ring) c.stroke(); else c.fill();
      }
    }
    c.globalAlpha = 1;
  }, false);
  if (foamTex) foamTex.anisotropy = 8;

  const dotTex = mk('sea3d-dot', 64, 64, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.46);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.22, '#d8d8d8');
    g.addColorStop(0.55, '#4a4a4a'); g.addColorStop(1, '#000000');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }, true);

  const streakTex = mk('sea3d-streak', 128, 32, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 28; i++) {
      const x = w * (0.15 + 0.7 * rnd()), y = h * (0.5 + (rnd() - 0.5) * 0.2), r = h * (0.18 + 0.2 * rnd());
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, false);

  const ringTex = mk('sea3d-ring', 128, 128, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.48);
    g.addColorStop(0, '#303030'); g.addColorStop(0.42, '#5a5a5a'); g.addColorStop(0.66, '#ffffff');
    g.addColorStop(0.82, '#8c8c8c'); g.addColorStop(1, '#000000');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#000';
    for (let i = 0; i < 240; i++) {
      c.globalAlpha = 0.15 + rnd() * 0.3;
      c.beginPath(); c.arc(rnd() * w, rnd() * h, 1.2 + rnd() * 4, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }, false);

  const roadTex = mk('sea3d-road', 64, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#000'); g.addColorStop(0.24, '#1c1c1c'); g.addColorStop(0.5, '#fff');
    g.addColorStop(0.76, '#1c1c1c'); g.addColorStop(1, '#000');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'multiply';
    const v = c.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, '#fff'); v.addColorStop(0.45, '#a0a0a0'); v.addColorStop(1, '#3a3a3a');
    c.fillStyle = v; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
  }, true);

  // ── helpers ─────────────────────────────────────────────────────────────
  // A flat piece in the xz-plane, facing up whatever order its triangles were given in.
  const flatGeo = (xz, idx, colors, uv) => {
    const n = xz.length / 2;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = xz[i * 2]; pos[i * 3 + 2] = xz[i * 2 + 1]; nor[i * 3 + 1] = 1; }
    for (let k = 0; k < idx.length; k += 3) {
      const a = idx[k], b = idx[k + 1], c = idx[k + 2];
      const ny = (xz[b * 2 + 1] - xz[a * 2 + 1]) * (xz[c * 2] - xz[a * 2])
               - (xz[b * 2] - xz[a * 2]) * (xz[c * 2 + 1] - xz[a * 2 + 1]);
      if (ny < 0) { idx[k + 1] = c; idx[k + 2] = b; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (colors) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), Math.round(colors.length / n)));
    if (uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    return g;
  };
  const flatUnit = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const yLift = (z) => level + 0.034 + (z < -1.6 ? 0.0016 * (-z - 1.6) : 0);
  const frac = (v) => v - Math.floor(v);
  const foamCol = new THREE.Color(0xfff3e6);
  const foamGlow = foamCol.clone().lerp(sunCol, 0.35).multiplyScalar(0.2);
  const foamBase = {
    color: foamCol, emissive: foamGlow, transparent: true, depthWrite: false, roughness: 0.9, metalness: 0,
    side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  };

  // ── the wake: a churned core behind the stern and two arms spreading from the bow ──
  const TILE = Math.max(5, 0.45 * L);
  const wXZ = [], wIdx = [], wCol = [], wUV = [];
  const zCap = 0.55 * D;
  const ribbon = (n, m, xAt, zAt, aAt, prof) => {
    const base = wXZ.length / 2;
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = xAt(u), a = aAt(u);
      for (let j = 0; j < m; j++) {
        const z = Math.max(-zCap, Math.min(zCap, zAt(u, j)));
        wXZ.push(x, z);
        wUV.push(x / TILE, z / (TILE * 0.55));
        wCol.push(1, 1, 1, a * prof[j]);
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) {
      const p = base + i * m + j, q = p + m;
      wIdx.push(p, q, p + 1, p + 1, q, q + 1);
    }
  };
  const WL = Math.min(5.5 * L, 0.8 * wide);
  const sternX = -0.6 * L, bowX = 0.5 * L;
  const coreV = [-1, -0.5, 0, 0.5, 1], coreP = [0, 0.72, 1, 0.72, 0];
  ribbon(40, 5,
    (u) => sternX - u * WL,
    (u, j) => coreV[j] * (0.105 * L + 0.2 * L * Math.pow(u, 0.75)),
    (u) => 0.95 * Math.pow(1 - u, 1.7), coreP);
  const armV = [1, 0.55, 0, -1.1, -2.6], armP = [0, 1, 0.5, 0.18, 0];
  const AL = 1.12 * L + 0.9 * WL;
  for (const sg of [1, -1]) {
    ribbon(44, 5,
      (u) => bowX - 0.02 * L - u * AL,
      (u, j) => {
        const s = u * AL;
        return sg * (0.045 * L + 0.2 * s + armV[j] * (0.018 * L + 0.05 * L * Math.pow(s / L, 0.8)));
      },
      (u) => 0.9 * Math.min(1, u * 40) * Math.pow(1 - u, 1.4), armP);
  }
  const wake = new THREE.Group();
  wake.scale.x = dir;
  wake.visible = !!ship;
  const wakeMat = new THREE.MeshStandardMaterial({ ...foamBase, alphaMap: foamTex, vertexColors: true });
  const wakeMesh = new THREE.Mesh(flatGeo(wXZ, wIdx, wCol, wUV), wakeMat);
  wakeMesh.receiveShadow = true; wakeMesh.frustumCulled = false; wakeMesh.renderOrder = 1;
  wake.add(wakeMesh);
  // the bow wave: a ring of foam the stem pushes aside, breathing a little
  const bowMat = new THREE.MeshStandardMaterial({ ...foamBase, alphaMap: ringTex, opacity: 0.85 });
  const bow = new THREE.Mesh(flatUnit, bowMat);
  bow.position.set(0.39 * L, 0.012, 0);
  bow.receiveShadow = true; bow.renderOrder = 1;
  wake.add(bow);
  root.add(wake);

  // ── the sun's road: a soft band and a few hundred glints, toward the right horizon ──
  let sxF = 0.3;
  const ld = ctx.light && ctx.light.dir;
  if (ld && ld.length >= 3 && ld[2] < -0.05) sxF = Math.max(-0.42, Math.min(0.42, (ld[0] / -ld[2]) * D / wide));
  const sx = sxF * wide;
  const spread = (q) => wide * (0.012 + 0.045 * q);
  {
    const rp = [], ru = [], ri = [];
    const RN = 16, q0 = 0.14, q1 = 2.4;
    for (let i = 0; i <= RN; i++) {
      const k = i / RN, q = q0 * Math.pow(q1 / q0, k), d = D / q, z = D - d;
      const xc = camX + sx * d / D, hw = spread(q) * 1.9 * d / D, y = yLift(z);
      rp.push(xc - hw, y, z, xc + hw, y, z);
      ru.push(0, 0.97 - 0.94 * k, 1, 0.97 - 0.94 * k);
      if (i < RN) { const a = i * 2; ri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rp), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ru), 2));
    g.setIndex(ri);
    var roadMat = new THREE.MeshBasicMaterial({
      map: roadTex, color: sunCol.clone().lerp(white, 0.15), transparent: true, opacity: 0.4,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const road = new THREE.Mesh(g, roadMat);
    road.frustumCulled = false; road.renderOrder = 1;
    root.add(road);
  }
  const GN = 260;
  const m4 = new THREE.Matrix4();
  const tmpCol = new THREE.Color(0, 0, 0);
  const glintCol = sunCol.clone().lerp(white, 0.45);
  const glints = new THREE.InstancedMesh(flatUnit, new THREE.MeshBasicMaterial({
    map: dotTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  }), GN);
  const gPh = new Float32Array(GN), gW = new Float32Array(GN), gB = new Float32Array(GN);
  for (let i = 0; i < GN; i++) {
    const q = 0.13 + 2.0 * Math.pow(rnd(), 1.5);
    const d = D / q, z = D - d;
    const x = camX + (sx + (rnd() + rnd() - 1) * spread(q)) * d / D;
    const w = (5 + 16 * rnd()) * (0.6 + 0.4 * Math.min(q, 1.6)) * px * d / D;
    const len = Math.max(0.05, Math.min(0.45 * d, (1.3 + 1.4 * rnd()) * px * d * d / (D * eh)));
    m4.makeScale(w, 1, len);
    m4.setPosition(x, yLift(z) + 0.004, z);
    glints.setMatrixAt(i, m4);
    glints.setColorAt(i, tmpCol);
    gPh[i] = rnd() * TAU; gW[i] = 1.6 + 3.4 * rnd();
    gB[i] = (0.55 + 0.9 * rnd()) * (1.25 - 0.18 * Math.min(q, 2));
  }
  glints.instanceMatrix.needsUpdate = true;
  glints.frustumCulled = false; glints.renderOrder = 2;
  root.add(glints);

  // ── whitecaps: born, spread, gone, each time somewhere new ───────────────
  const zMin = Math.max(3, 0.22 * L);
  const CN = 54;
  const caps = new THREE.InstancedMesh(flatUnit,
    new THREE.MeshStandardMaterial({ ...foamBase, alphaMap: streakTex, opacity: 0.9 }), CN);
  const cZ = new Float32Array(CN), cY = new Float32Array(CN), cW = new Float32Array(CN), cLen = new Float32Array(CN);
  const cSpan = new Float32Array(CN), cP = new Float32Array(CN), cPh = new Float32Array(CN), cDr = new Float32Array(CN);
  for (let i = 0; i < CN; i++) {
    const q = i % 3 === 0 ? 1.1 + 0.9 * rnd() : 0.2 + 0.7 * rnd();
    let z = D - D / q;
    if (Math.abs(z) < zMin) z = z < 0 ? -zMin : zMin;
    const d = D - z;
    cZ[i] = z; cY[i] = yLift(z);
    cW[i] = (16 + 30 * rnd()) * px * Math.pow(d / D, 0.75);
    cLen[i] = Math.max(0.25, Math.min(0.3 * d, (1.6 + 1.2 * rnd()) * px * d * d / (D * eh)));
    cSpan[i] = 1.25 * wide * d / D;
    cP[i] = 5 + 6 * rnd(); cPh[i] = rnd() * 40; cDr[i] = -(0.5 + rnd());
    m4.makeScale(0.001, 1, 0.001); m4.setPosition(camX, cY[i], z);
    caps.setMatrixAt(i, m4);
  }
  caps.frustumCulled = false; caps.receiveShadow = true; caps.renderOrder = 1;
  root.add(caps);

  // ── swell: long low lines catching the sun, drifting ─────────────────────
  const SN = 22;
  const swell = new THREE.InstancedMesh(flatUnit, new THREE.MeshBasicMaterial({
    map: streakTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }), SN);
  const sZ = new Float32Array(SN), sY = new Float32Array(SN), sW = new Float32Array(SN), sLen = new Float32Array(SN);
  const sSpan = new Float32Array(SN), sX0 = new Float32Array(SN), sV = new Float32Array(SN);
  const sB = new Float32Array(SN), sPh = new Float32Array(SN), sOm = new Float32Array(SN);
  for (let i = 0; i < SN; i++) {
    const q = rnd() < 0.3 ? 1.12 + 0.8 * rnd() : 0.25 + 0.65 * rnd();
    let z = D - D / q;
    if (Math.abs(z) < zMin) z = z < 0 ? -zMin : zMin;
    const d = D - z;
    sZ[i] = z; sY[i] = yLift(z) - 0.004;
    sW[i] = (90 + 150 * rnd()) * px * Math.pow(d / D, 0.85);
    sLen[i] = Math.max(0.4, Math.min(0.3 * d, (2.4 + 2 * rnd()) * px * d * d / (D * eh)));
    sSpan[i] = 1.5 * wide * d / D;
    sX0[i] = rnd(); sV[i] = -(0.4 + 0.5 * rnd()) / sSpan[i];
    sB[i] = (0.1 + 0.12 * rnd()) * Math.min(1, 0.45 + 0.6 * q);
    sPh[i] = rnd() * TAU; sOm[i] = 0.25 + 0.3 * rnd();
    m4.makeScale(sW[i], 1, sLen[i]); m4.setPosition(camX, sY[i], z);
    swell.setMatrixAt(i, m4);
    swell.setColorAt(i, tmpCol);
  }
  swell.frustumCulled = false; swell.renderOrder = 1;
  root.add(swell);

  // ── gulls: five, keeping company with the ship, behind the sails ─────────
  const NG = 5;
  const gullGlow = sunCol.clone().lerp(white, 0.5).multiplyScalar(0.2);
  const bodyGeo = new THREE.SphereGeometry(1, 8, 6);
  bodyGeo.scale(0.42, 0.085, 0.1);
  const lt = [0.95, 0.94, 0.92], mid = [0.52, 0.52, 0.55], dk = [0.1, 0.1, 0.12];
  const innerGeo = flatGeo([0.16, 0, -0.15, 0, 0.18, 0.45, -0.1, 0.45], [0, 1, 2, 1, 3, 2],
    [...lt, ...lt, ...lt, ...lt]);
  const outerGeo = flatGeo([0.18, 0, -0.1, 0, 0.04, 0.36, -0.12, 0.33, -0.17, 0.55], [0, 1, 2, 1, 3, 2, 2, 3, 4],
    [...lt, ...lt, ...mid, ...mid, ...dk]);
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide, emissive: gullGlow,
  });
  const gBodies = new THREE.InstancedMesh(bodyGeo,
    new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.7, metalness: 0, emissive: gullGlow }), NG);
  const gInner = new THREE.InstancedMesh(innerGeo, wingMat, NG * 2);
  const gOuter = new THREE.InstancedMesh(outerGeo, wingMat, NG * 2);
  gBodies.frustumCulled = gInner.frustumCulled = gOuter.frustumCulled = false;
  root.add(gBodies, gInner, gOuter);
  const half = 0.5 * Math.min(3.6, Math.max(1.4, 15 * px));
  const qA0 = new Float32Array(NG), qOm = new Float32Array(NG), qDir = new Float32Array(NG);
  const qCx = new Float32Array(NG), qCy = new Float32Array(NG), qCz = new Float32Array(NG);
  const qRx = new Float32Array(NG), qRz = new Float32Array(NG), qBob = new Float32Array(NG);
  const qS = new Float32Array(NG), qFl = new Float32Array(NG), qP1 = new Float32Array(NG), qP2 = new Float32Array(NG);
  for (let i = 0; i < NG; i++) {
    qA0[i] = rnd() * TAU; qOm[i] = TAU / (13 + 9 * rnd()); qDir[i] = rnd() < 0.5 ? -1 : 1;
    qCx[i] = (-1.1 + 1.9 * rnd()) * L; qCy[i] = (0.45 + 0.55 * rnd()) * L;
    qCz[i] = -(3.5 + 0.35 * L + rnd() * 0.8 * L);
    qRx[i] = (0.5 + 0.6 * rnd()) * L;
    qRz[i] = Math.max(0.2, Math.min((0.3 + 0.3 * rnd()) * L, -qCz[i] - 2.8));
    qBob[i] = (0.03 + 0.05 * rnd()) * L;
    qS[i] = half * (0.85 + 0.3 * rnd()); qFl[i] = TAU * (2.1 + 0.8 * rnd());
    qP1[i] = rnd() * TAU; qP2[i] = rnd() * TAU;
  }
  const gPos = new THREE.Vector3(), gScl = new THREE.Vector3(), gQuat = new THREE.Quaternion();
  const gEul = new THREE.Euler(0, 0, 0, 'YXZ');
  const M = new THREE.Matrix4(), mA = new THREE.Matrix4(), mB = new THREE.Matrix4();
  const mT = new THREE.Matrix4(), mW = new THREE.Matrix4(), mO = new THREE.Matrix4();

  // ── a marker buoy with a light, behind and to the left ───────────────────
  const zB = -Math.max(0.2 * D, 8);
  const xB = camX - 0.34 * wide * (D - zB) / D;
  const u = Math.min(7, Math.max(3.2, 34 * px)) / 3.6;
  const buoy = new THREE.Group();
  buoy.position.set(xB, level, zB);
  const red = new THREE.MeshStandardMaterial({ color: 0xc4372a, roughness: 0.45, metalness: 0.25 });
  const band = new THREE.MeshStandardMaterial({ color: 0xf1e7d6, roughness: 0.5, metalness: 0.1 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 0.6, metalness: 0.5 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff1c0, emissive: 0xffd36a, emissiveIntensity: 0.4, roughness: 0.3 });
  const part = (geo, mat, y) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y; m.castShadow = true; buoy.add(m);
    return m;
  };
  part(new THREE.CylinderGeometry(0.95 * u, 0.8 * u, 0.7 * u, 18), red, 0.2 * u);
  part(new THREE.CylinderGeometry(0.16 * u, 0.55 * u, 2.3 * u, 10), red, 1.7 * u);
  part(new THREE.CylinderGeometry(0.37 * u, 0.46 * u, 0.5 * u, 10), band, 1.55 * u);
  part(new THREE.CylinderGeometry(0.21 * u, 0.21 * u, 0.3 * u, 8), iron, 3.0 * u);
  part(new THREE.SphereGeometry(0.2 * u, 12, 8), lampMat, 3.3 * u);
  const glowMat = new THREE.SpriteMaterial({
    map: dotTex, color: 0xffd98a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  const glow = new THREE.Sprite(glowMat);
  glow.position.y = 3.3 * u;
  buoy.add(glow);
  root.add(buoy);
  const surfMat = new THREE.MeshStandardMaterial({ ...foamBase, alphaMap: ringTex, opacity: 0.8 });
  const buoyRing = new THREE.Mesh(flatUnit, surfMat);
  buoyRing.position.set(xB, yLift(zB), zB);
  buoyRing.renderOrder = 1;
  root.add(buoyRing);

  // ── a rocky islet, further out ───────────────────────────────────────────
  const zI = -1.1 * D, dI = D - zI;
  const xI = camX - 0.07 * wide * dI / D;
  const W = 0.085 * wide * dI / D;
  const rockGeo = new THREE.IcosahedronGeometry(1, 2);
  {
    const p = rockGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + 0.2 * Math.sin(x * 3.1 + 1.3) * Math.sin(y * 2.7 + 0.4) * Math.sin(z * 3.3 + 2.1)
                  + 0.1 * Math.sin(x * 6.7 + y * 5.3 + 0.7) * Math.sin(z * 7.1 + y * 4.1 + 1.9)
                  + 0.05 * Math.sin(x * 13.1 + z * 11.7 + y * 9.3);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    rockGeo.computeVertexNormals();
  }
  const rockDefs = [
    [0, -0.02, 0, 0.36, 0.2, 0.24], [-0.3, -0.03, 0.05, 0.22, 0.11, 0.18], [0.27, -0.03, -0.04, 0.2, 0.13, 0.16],
    [0.52, -0.02, 0.1, 0.09, 0.05, 0.08], [-0.58, -0.02, 0.12, 0.07, 0.035, 0.07], [0.08, 0.05, -0.02, 0.12, 0.27, 0.12],
  ];
  const rocks = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.95, metalness: 0, flatShading: true, fog: false,
  }), rockDefs.length);
  const rockCol = new THREE.Color(0x4c3b33).lerp(farCol, 0.24);
  for (let i = 0; i < rockDefs.length; i++) {
    const r = rockDefs[i];
    gEul.set(0, rnd() * TAU, (rnd() - 0.5) * 0.3);
    gQuat.setFromEuler(gEul);
    M.compose(gPos.set(xI + r[0] * W, level + r[1] * W, zI + r[2] * W), gQuat, gScl.set(r[3] * W, r[4] * W, r[5] * W));
    rocks.setMatrixAt(i, M);
    rocks.setColorAt(i, tmpCol.copy(rockCol).multiplyScalar(0.85 + 0.3 * rnd()));
  }
  rocks.instanceMatrix.needsUpdate = true;
  rocks.frustumCulled = false;
  root.add(rocks);
  const surf = new THREE.Mesh(flatUnit, surfMat);
  surf.position.set(xI - 0.02 * W, yLift(zI), zI + 0.04 * W);
  surf.renderOrder = 1;
  root.add(surf);

  // ── a far sail, near the horizon, standing the other way ─────────────────
  const zF = -2.4 * D, dF = D - zF;
  const HL = Math.max(8, 30 * px * dF / D);
  const boat = new THREE.Group();
  boat.position.set(camX + 0.13 * wide * dF / D, level, zF);
  boat.scale.x = -dir;
  {
    const hs = new THREE.Shape();
    hs.moveTo(-0.5 * HL, 0.11 * HL); hs.lineTo(-0.44 * HL, -0.05 * HL);
    hs.lineTo(0.3 * HL, -0.05 * HL); hs.lineTo(0.54 * HL, 0.13 * HL); hs.closePath();
    const hullGeo = new THREE.ExtrudeGeometry(hs, { depth: 0.24 * HL, bevelEnabled: false });
    hullGeo.translate(0, 0, -0.12 * HL);
    boat.add(new THREE.Mesh(hullGeo, new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x2b2430).lerp(farCol, 0.3), roughness: 0.7, metalness: 0, fog: false,
    })));
    const s1 = new THREE.Shape();
    s1.moveTo(0.02 * HL, 0.2 * HL); s1.lineTo(0.02 * HL, 1.18 * HL); s1.lineTo(-0.47 * HL, 0.2 * HL); s1.closePath();
    const s2 = new THREE.Shape();
    s2.moveTo(0.08 * HL, 0.17 * HL); s2.lineTo(0.07 * HL, 1.08 * HL); s2.lineTo(0.53 * HL, 0.15 * HL); s2.closePath();
    boat.add(new THREE.Mesh(new THREE.ShapeGeometry([s1, s2]), new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xf4e2c6).lerp(farCol, 0.3), emissive: sunCol.clone().multiplyScalar(0.24),
      roughness: 0.85, metalness: 0, side: THREE.DoubleSide, fog: false,
    })));
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * HL, 0.011 * HL, 1.14 * HL, 5), iron);
    mast.position.set(0.05 * HL, 0.67 * HL, 0);
    boat.add(mast);
  }
  root.add(boat);

  // ── every frame: a pure function of t and now ────────────────────────────
  return (t, now, done) => {
    const ns = fin(now, 0) * 0.001;
    const sxp = shipAt(fin(t, 0));

    // wake: the fade rides with the ship, the foam itself stays in the water
    wake.position.set(sxp, level + 0.03, 0);
    if (foamTex) {
      foamTex.offset.x = frac(dir * sxp / TILE);
      foamTex.offset.y = 0.04 * Math.sin(ns * 0.5);
    }
    bow.scale.set(0.42 * L * (1 + 0.06 * Math.sin(ns * 3.1)), 1, 0.5 * L * (1 + 0.08 * Math.sin(ns * 2.3 + 1)));
    bowMat.opacity = 0.78 + 0.14 * Math.sin(ns * 4.3);

    // the sun's road
    roadMat.opacity = 0.38 + 0.05 * Math.sin(ns * 0.7);
    if (glints.instanceColor) {
      const ca = glints.instanceColor.array;
      for (let i = 0; i < GN; i++) {
        let s = Math.sin(ns * gW[i] + gPh[i]);
        s = s > 0 ? s * s * s : 0;
        const b = gB[i] * (0.1 + 0.9 * s), k = i * 3;
        ca[k] = glintCol.r * b; ca[k + 1] = glintCol.g * b; ca[k + 2] = glintCol.b * b;
      }
      glints.instanceColor.needsUpdate = true;
    }

    // whitecaps
    for (let i = 0; i < CN; i++) {
      const ph = ns / cP[i] + cPh[i], cyc = Math.floor(ph), life = ph - cyc;
      const r = frac(Math.sin(i * 12.9898 + cyc * 78.233) * 43758.5453);
      const g = Math.max(0.001, Math.sin(Math.PI * life));
      m4.makeScale(cW[i] * (0.35 + 0.65 * g), 1, cLen[i] * g);
      m4.setPosition(camX + (r - 0.5) * cSpan[i] + cDr[i] * life * cP[i], cY[i], cZ[i]);
      caps.setMatrixAt(i, m4);
    }
    caps.instanceMatrix.needsUpdate = true;

    // swell
    const sa = swell.instanceColor ? swell.instanceColor.array : null;
    for (let i = 0; i < SN; i++) {
      const fr = frac(sX0[i] + sV[i] * ns);
      m4.makeScale(sW[i], 1, sLen[i]);
      m4.setPosition(camX + (fr - 0.5) * sSpan[i], sY[i], sZ[i]);
      swell.setMatrixAt(i, m4);
      if (sa) {
        const e = 1 - Math.pow(Math.abs(2 * fr - 1), 6);
        const b = sB[i] * e * (0.45 + 0.55 * Math.sin(ns * sOm[i] + sPh[i])), k = i * 3;
        sa[k] = sunCol.r * b; sa[k + 1] = sunCol.g * b; sa[k + 2] = sunCol.b * b;
      }
    }
    swell.instanceMatrix.needsUpdate = true;
    if (sa) swell.instanceColor.needsUpdate = true;

    // gulls
    const fx = ship ? sxp - dir * 0.1 * L : camX;
    for (let i = 0; i < NG; i++) {
      const w = qDir[i] * qOm[i], a = qA0[i] + w * ns;
      const ca = Math.cos(a), sn = Math.sin(a);
      const yaw = Math.atan2(-qRz[i] * ca * w, -qRx[i] * sn * w + vShip);
      const a2 = a + w * 0.2;
      let dy = Math.atan2(-qRz[i] * Math.cos(a2) * w, -qRx[i] * Math.sin(a2) * w + vShip) - yaw;
      if (dy > Math.PI) dy -= TAU; else if (dy < -Math.PI) dy += TAU;
      const bank = Math.max(-0.6, Math.min(0.6, -1.6 * dy / 0.2));
      gEul.set(bank, yaw, 0);
      gQuat.setFromEuler(gEul);
      gPos.set(fx + qCx[i] + qRx[i] * ca, qCy[i] + qBob[i] * Math.sin(2 * a + qP2[i]), qCz[i] + qRz[i] * sn);
      M.compose(gPos, gQuat, gScl.set(qS[i], qS[i], qS[i]));
      gBodies.setMatrixAt(i, M);
      let gl = Math.max(0, Math.min(1, (Math.sin(ns * 0.31 + qP2[i]) + 0.3) / 0.9));
      gl = gl * gl * (3 - 2 * gl);
      const fl = ns * qFl[i] + qP1[i];
      const ain = 0.1 + gl * 0.55 * Math.sin(fl);
      const aout = -0.28 + gl * 0.5 * Math.sin(fl - 1.1);
      for (let k = 0; k < 2; k++) {
        const sg = k === 0 ? 1 : -1;
        mA.makeRotationX(-sg * ain);
        mW.multiplyMatrices(M, mA);
        mB.makeRotationX(sg > 0 ? 0 : Math.PI);
        mO.multiplyMatrices(mW, mB);
        gInner.setMatrixAt(i * 2 + k, mO);
        mT.makeTranslation(0, 0, sg * 0.45);
        mW.multiply(mT);
        mA.makeRotationX(sg > 0 ? -aout : aout + Math.PI);
        mW.multiply(mA);
        gOuter.setMatrixAt(i * 2 + k, mW);
      }
    }
    gBodies.instanceMatrix.needsUpdate = true;
    gInner.instanceMatrix.needsUpdate = true;
    gOuter.instanceMatrix.needsUpdate = true;

    // buoy: riding the swell, one flash every three seconds
    buoy.rotation.z = 0.07 * Math.sin(ns * 1.1);
    buoy.rotation.x = 0.05 * Math.sin(ns * 0.8 + 1);
    buoy.position.y = level + 0.06 * u * Math.sin(ns * 1.3);
    const fp = frac(ns / 3);
    const fe = fp < 0.35 ? (1 - fp / 0.35) * (1 - fp / 0.35) : 0;
    lampMat.emissiveIntensity = 0.3 + 2.6 * fe;
    glowMat.opacity = 0.14 + 0.86 * fe;
    const gs = (1.5 + 2.4 * fe) * u;
    glow.scale.set(gs, gs, 1);
    const br = 3.3 * u * (1 + 0.06 * Math.sin(ns * 1.3));
    buoyRing.scale.set(br, 1, br);

    // the islet's surf and the far sail
    surf.scale.set(1.55 * W * (1 + 0.03 * Math.sin(ns * 0.9)), 1, 0.8 * W * (1 + 0.05 * Math.sin(ns * 0.7 + 2)));
    boat.rotation.z = 0.025 * Math.sin(ns * 0.9);
    boat.position.y = level + 0.01 * HL * Math.sin(ns * 0.6);
  };
}
