// A medieval stone keep for the live 3D stage, in real metres:
// x from −ww to 0, y from 0 to h, z from −ww/2 to +ww/2. Nothing passes x = 0.03 ww,
// because the stone falls just to the right of it. Procedural, deterministic, no imports.

const TILE = 4.8;                                   // metres one masonry tile covers: 8 blocks by 16 courses
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function paintStone(c, w, hh, cols, rows, dark) {
  c.fillStyle = dark ? '#4a4339' : '#6e6558'; c.fillRect(0, 0, w, hh);          // the mortar
  const bw = w / cols, bh = hh / rows;
  for (let r = 0; r < rows; r++) for (let k = -1; k < cols; k++) {
    const id = r * 53 + ((k + cols) % cols) * 7, n = rnd(id), m = rnd(id + 0.5);
    const L = (dark ? 104 : 142) + n * 70 - (m > 0.86 ? 36 : 0);
    c.fillStyle = `rgb(${L | 0},${(L * 0.92) | 0},${(L * (0.78 + m * 0.08)) | 0})`;
    const x = k * bw + (r % 2) * bw / 2, y = r * bh;
    c.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
    c.fillStyle = 'rgba(255,244,220,0.16)'; c.fillRect(x + 1.5, y + 1.5, bw - 3, 2);
    c.fillStyle = 'rgba(30,22,14,0.24)'; c.fillRect(x + 1.5, y + bh - 3.5, bw - 3, 2);
  }
  for (let i = 0; i < 500; i++) {
    c.fillStyle = rnd(i + 900) > 0.5 ? 'rgba(255,245,225,0.07)' : 'rgba(25,18,10,0.09)';
    c.fillRect(rnd(i * 3 + 1) * w, rnd(i * 3 + 2) * hh, 2 + rnd(i * 3 + 3) * 5, 2 + rnd(i * 5 + 4) * 3);
  }
}

function paintMoss(c, w, hh) {                      // thick at the foot, thinning upward; tiles sideways
  for (let i = 0; i < 230; i++) {
    const t = rnd(i * 2 + 40), y = hh - t * t * hh * 0.9, x = rnd(i * 2 + 41) * w, r = 5 + rnd(i + 700) * (hh * 0.09);
    c.fillStyle = `rgba(${(58 + rnd(i + 5) * 30) | 0},${(90 + rnd(i + 9) * 34) | 0},40,${0.22 + 0.34 * (1 - t)})`;
    for (const dx of [-w, 0, w]) { c.beginPath(); c.arc(x + dx, y, r, 0, 6.2832); c.fill(); }
  }
}

function paintStreaks(c, w, hh) {                   // rain-dark below the parapet, fading down
  let g = c.createLinearGradient(0, 0, 0, hh * 0.35);
  g.addColorStop(0, 'rgba(38,30,22,0.5)'); g.addColorStop(1, 'rgba(38,30,22,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, hh * 0.35);
  for (let i = 0; i < 22; i++) {
    const x = rnd(i * 4 + 60) * w, sw = 5 + rnd(i * 4 + 61) * 16, len = hh * (0.35 + rnd(i * 4 + 62) * 0.65);
    g = c.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, 'rgba(30,24,18,0.62)'); g.addColorStop(1, 'rgba(30,24,18,0)');
    c.fillStyle = g; c.fillRect(x, 0, sw, len);
  }
}

function paintOak(c, w, hh) {
  const n = 5, pw = w / n;
  for (let i = 0; i < n; i++) {
    const L = 80 + rnd(i + 80) * 30;
    c.fillStyle = `rgb(${L | 0},${(L * 0.62) | 0},${(L * 0.36) | 0})`; c.fillRect(i * pw, 0, pw, hh);
    c.fillStyle = 'rgba(20,10,4,0.75)'; c.fillRect(i * pw, 0, 2, hh);
    c.fillStyle = 'rgba(30,16,6,0.25)';
    for (let k = 0; k < 6; k++) c.fillRect(i * pw + 3 + rnd(i * 9 + k) * (pw - 6), 0, 1, hh);
  }
}

function paintBanner(c, w, hh) {
  c.fillStyle = '#a3161a'; c.fillRect(0, 0, w, hh);
  c.fillStyle = '#e9b83a'; c.fillRect(0, hh * 0.4, w, hh * 0.2); c.fillRect(w * 0.82, 0, w * 0.06, hh);
}

export function tower(THREE, tex, ww, h) {
  const group = new THREE.Group();
  ww = Math.max(1, +ww || 6); h = Math.max(8, +h || 40);
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const add = (obj) => { obj.castShadow = true; obj.receiveShadow = true; group.add(obj); return obj; };
  const mesh = (geo, mat) => add(new THREE.Mesh(geo, mat));
  const merge = (list) => {
    const P = [], N = [], U = [];
    for (const g0 of list) {
      const g = g0.index ? g0.toNonIndexed() : g0;
      const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array;
      for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
      for (let i = 0; i < u.length; i++) U.push(u[i]);
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    return out;
  };
  // A box between two corners, its UVs in metres so the masonry tiles at the right size on every face.
  const box = (x0, x1, y0, y1, z0, z1, tv = TILE) => {
    const w = x1 - x0, hh = y1 - y0, d = z1 - z0, g = new THREE.BoxGeometry(w, hh, d), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const f = (i / 4) | 0, side = f < 2 || f > 3;                // faces: +x −x +y −y +z −z
      uv.setXY(i, uv.getX(i) * (f < 2 ? d : w) / TILE, uv.getY(i) * (side ? hh : d) / tv + (side ? y0 / tv : 0));
    }
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return g;
  };
  const arch = (w, y0, top, path) => {
    const s = path ? new THREE.Path() : new THREE.Shape(), r = w / 2, ys = top - r;
    s.moveTo(-r, y0); s.lineTo(r, y0); s.lineTo(r, ys); s.absarc(0, ys, r, 0, Math.PI, false); s.lineTo(-r, y0);
    return s;
  };
  const rect = (w, y0, top, path) => {
    const s = path ? new THREE.Path() : new THREE.Shape(), r = w / 2;
    s.moveTo(-r, y0); s.lineTo(r, y0); s.lineTo(r, top); s.lineTo(-r, top); s.lineTo(-r, y0);
    return s;
  };

  const stoneMat = std({ map: tex('tower-keep-masonry', 512, 512, (c, w, hh) => paintStone(c, w, hh, 8, 16, false)), roughness: 0.95, metalness: 0 });
  const plinthMat = std({ map: tex('tower-keep-plinth', 512, 256, (c, w, hh) => { paintStone(c, w, hh, 6, 5, true); paintMoss(c, w, hh); }), roughness: 1, metalness: 0 });
  const trimMat = std({ color: 0xdccfb4, roughness: 0.9, metalness: 0 });
  const darkMat = std({ color: 0x0d0b0a, roughness: 1, metalness: 0 });
  const oakMat = std({ map: tex('tower-keep-oak', 128, 256, paintOak), roughness: 0.85, metalness: 0 });
  const ironMat = std({ color: 0x25221f, roughness: 0.55, metalness: 0.7 });
  const banMat = std({ map: tex('tower-keep-banner', 128, 64, paintBanner), roughness: 0.8, metalness: 0, side: THREE.DoubleSide });

  // ---- the measures, every one of them from ww and h
  const F = ww / 2, B = -ww / 2;
  const pr = 0.028 * ww, po = 0.08 * ww;               // overhang on the stone's side, and on the other three
  const mh = cl(0.16 * ww, 0.6, 1.8), ph = cl(0.12 * ww, 0.5, 1.3), sl = cl(0.05 * ww, 0.25, 0.6), ch = cl(0.1 * ww, 0.4, 1.1);
  const roofY = h - mh - ph, slabY = roofY - sl, wallTop = slabY - ch;
  const xL = -ww - po, xR = pr, zF = F + po, zB = B - po, t = cl(0.09 * ww, 0.3, 1);
  const plH = Math.min(cl(0.4 * ww, 1.2, 4), 0.12 * h), pb = 0.07 * ww;

  // ---- body, corbel slab, parapet wall, merlons: one mesh
  const stone = [box(-ww, 0, 0, roofY - 0.02, B, F), box(xL, xR, slabY, roofY, zB, zF),
    box(xL, xR, roofY, roofY + ph, zF - t, zF), box(xL, xR, roofY, roofY + ph, zB, zB + t),
    box(xL, xL + t, roofY, roofY + ph, zB + t, zF - t), box(xR - t, xR, roofY, roofY + ph, zB + t, zF - t)];
  const mwT = cl(0.17 * ww, 0.7, 2), my = roofY + ph;
  const Nx = Math.max(3, Math.round(((xR - xL) / mwT + 1) / 2)), wx = (xR - xL) / (2 * Nx - 1);
  const Nz = Math.max(3, Math.round(((zF - zB) / mwT + 1) / 2)), wz = (zF - zB) / (2 * Nz - 1);
  for (let i = 0; i < Nx; i++) {                       // corner merlons are solid blocks; the top right one is the drop point
    const a = xL + 2 * i * wx, d = i === 0 || i === Nx - 1 ? wz : t;
    stone.push(box(a, a + wx, my, h, zF - d, zF), box(a, a + wx, my, h, zB, zB + d));
  }
  for (let i = 1; i < Nz - 1; i++) {
    const a = zB + 2 * i * wz;
    stone.push(box(xL, xL + t, my, h, a, a + wz), box(xR - t, xR, my, h, a, a + wz));
  }
  mesh(merge(stone), stoneMat);

  // ---- battered plinth: wide at the ground, flush with the wall at its top
  const plinth = box(-ww - pb, pr, 0, plH, B - pb, F + pb, plH), pp = plinth.attributes.position, e = 0.006 * ww;
  for (let i = 0; i < pp.count; i++) if (pp.getY(i) > plH / 2) pp.setXYZ(i, cl(pp.getX(i), -ww - e, e), plH, cl(pp.getZ(i), B - e, F + e));
  plinth.computeVertexNormals();
  mesh(plinth, plinthMat);

  // ---- string courses, window and door surrounds (light), and their recesses (dark)
  const trim = [], dark = [], sc = 0.022 * ww, sch = cl(0.05 * ww, 0.3, 0.7), dz = 0.05 * ww;
  const nS = Math.max(1, Math.round(wallTop / 9)), sp = wallTop / nS;
  for (let k = 1; k < nS; k++) trim.push(box(-ww - sc, sc, k * sp - sch / 2, k * sp + sch / 2, B - sc, F + sc));
  const b = cl(0.05 * ww, 0.18, 0.5);
  const hole = (cx, y, w, hgt, arched, depth) => {     // a stone surround standing off the front face; returns its recess
    const mk = arched ? arch : rect, outer = mk(w + 2 * b, -b, hgt + b, false);
    outer.holes.push(mk(w, 0, hgt, true));
    const g = new THREE.ExtrudeGeometry(outer, { depth, bevelEnabled: false, curveSegments: 8 });
    g.translate(cx, y, F); trim.push(g);
    const d = new THREE.ShapeGeometry(mk(w, 0, hgt, false), 8); d.translate(cx, y, F + 0.015);
    return d;
  };
  const wd = cl(0.2 * ww, 0.7, 1.6), sw = cl(0.07 * ww, 0.25, 0.55), shh = cl(0.36 * ww, 1.2, 2.8);
  for (let k = 0; k < nS; k++) {
    const win = k > 0 && (k % 2 === 1 || k === nS - 1);
    const yc = k === 0 ? Math.max(0.58 * sp, plH + b + shh / 2 + 0.2) : (k + 0.55) * sp;
    const xs = win ? (ww >= 7 ? [-0.3, -0.7] : [-0.5]) : [-0.23, -0.77];
    for (const fx of xs) dark.push(win ? hole(fx * ww, yc - wd * 1.15, wd, wd * 2.3, true, dz) : hole(fx * ww, yc - shh / 2, sw, shh, false, dz * 0.7));
  }
  const dw = cl(0.26 * ww, 1, 2.4), dh = dw * 1.8, zd = F + pb, dx = -0.5 * ww;
  const door = hole(dx, 0, dw, dh, true, pb + dz); door.translate(0, 0, pb);
  mesh(merge(trim), trimMat);
  mesh(merge(dark), darkMat);
  mesh(door, oakMat);

  // ---- iron: door bands, the flagpole and its knob
  const iron = [box(dx - 0.02 * dw, dx + 0.02 * dw, 0, dh * 0.98, zd + 0.015, zd + 0.035)];
  for (const f of [0.16, 0.4, 0.64]) iron.push(box(dx - dw * 0.46, dx + dw * 0.46, dh * f, dh * (f + 0.05), zd + 0.015, zd + 0.05));
  const px = -0.72 * ww, pz = -0.2 * ww, pH = cl(1.1 * ww, 4, 13) + ph + mh, rr = cl(0.018 * ww, 0.07, 0.2);
  const pole = new THREE.CylinderGeometry(rr, rr * 1.3, pH, 8); pole.translate(px, roofY + pH / 2, pz);
  const knob = new THREE.SphereGeometry(rr * 2.2, 8, 6); knob.translate(px, roofY + pH, pz);
  iron.push(pole, knob);
  mesh(merge(iron), ironMat);

  // ---- a long banner, flying left, away from the falling stone
  const bl = cl(ww, 3, 12), bhh = bl * 0.34, ban = new THREE.PlaneGeometry(bl, bhh, 14, 3), bp = ban.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const s = 0.5 - bp.getX(i) / bl;                   // 0 at the hoist, 1 at the fly
    bp.setXYZ(i, bp.getX(i), bp.getY(i) * (1 - 0.5 * s) - s * s * bhh * 0.35 + Math.sin(s * 9) * bhh * 0.06 * s, Math.sin(s * 8) * bl * 0.07 * s);
  }
  ban.computeVertexNormals();
  ban.translate(px - bl / 2 - rr, roofY + pH - bhh * 0.62, pz);
  mesh(ban, banMat);

  // ---- weathering below the parapet and moss above the plinth, as thin overlays on the front face
  const overlay = (name, pw, phh, paint, y0, y1) => {
    const g = new THREE.PlaneGeometry(ww, y1 - y0); g.translate(-ww / 2, (y0 + y1) / 2, F + 0.02);
    mesh(g, std({ map: tex(name, pw, phh, paint), transparent: true, depthWrite: false, alphaTest: 0.02, roughness: 1, metalness: 0 }));
  };
  overlay('tower-keep-streaks', 256, 256, paintStreaks, slabY - cl(0.22 * h, 3, 4 * ww), slabY);
  overlay('tower-keep-moss', 256, 128, paintMoss, plH - 0.05, plH + cl(0.08 * h, 1.5, 0.9 * ww));

  // ---- quoins at the four corners, long and short by turns: one instanced mesh
  const unit = new THREE.BoxGeometry(1, 1, 1), m4 = new THREE.Matrix4(), qe = 0.02 * ww;
  const qN = cl(Math.floor((wallTop - plH) / cl(0.13 * ww, 0.45, 1.4)), 1, 70), qh = (wallTop - plH) / qN;
  const quoins = new THREE.InstancedMesh(unit, trimMat, qN * 4);
  let qi = 0;
  for (let j = 0; j < qN; j++) for (let c = 0; c < 4; c++) {
    const right = c < 2, front = c % 2 === 0, lx = (j % 2 ? 0.17 : 0.1) * ww, lz = (j % 2 ? 0.1 : 0.17) * ww;
    const xa = right ? -lx : -ww - qe, xb = right ? qe : -ww + lx, za = front ? F - lz : B - qe, zb = front ? F + qe : B + lz;
    m4.makeScale(xb - xa, qh * 0.9, zb - za).setPosition((xa + xb) / 2, plH + (j + 0.5) * qh, (za + zb) / 2);
    quoins.setMatrixAt(qi++, m4);
  }
  quoins.instanceMatrix.needsUpdate = true;
  add(quoins);

  // ---- corbels under the parapet on all four sides: one instanced mesh
  const cw = cl(0.07 * ww, 0.3, 0.8), cx = Math.max(4, Math.round((xR - xL) / (2.2 * cw))), cz = Math.max(4, Math.round((zF - zB) / (2.2 * cw)));
  const corbels = new THREE.InstancedMesh(unit, trimMat, 2 * cx + 2 * cz), cy = slabY - ch / 2;
  let ci = 0;
  for (let i = 0; i < cx; i++) for (const s of [1, -1]) {
    m4.makeScale(cw, ch, po).setPosition(xL + (i + 0.5) * (xR - xL) / cx, cy, s * (F + po / 2)); corbels.setMatrixAt(ci++, m4);
  }
  for (let i = 0; i < cz; i++) {
    const z = zB + (i + 0.5) * (zF - zB) / cz;
    m4.makeScale(po, ch, cw).setPosition(-ww - po / 2, cy, z); corbels.setMatrixAt(ci++, m4);
    m4.makeScale(pr, ch, cw).setPosition(pr / 2, cy, z); corbels.setMatrixAt(ci++, m4);
  }
  corbels.instanceMatrix.needsUpdate = true;
  add(corbels);

  group.userData.roof = roofY;   // (where someone up there stands)
  return group;
}
