// The desert highway, dressed: paint and wear on the tarmac, a telegraph line
// on the far verge, dust behind the truck, sandstone buttes in the middle
// distance, a road sign, dry scrub, tumbleweeds and one hawk.
// No imports: everything comes in through ctx. Everything that moves is a pure
// function of (t, now).

const TAU = Math.PI * 2;

function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function fin(v, d) {
  return typeof v === 'number' && isFinite(v) ? v : d;
}

// ---------------------------------------------------------------- painters

// The road's wear, 24 m of it, tiled along x. Canvas top is the far edge.
function paintWear(c, w, h) {
  const r = lcg(7);
  c.clearRect(0, 0, w, h);
  const zy = (z) => ((z + 3.6) / 7.2) * h;

  // sand creeping in from both verges
  const edge = (y0, y1) => {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, 'rgba(214,182,132,0.6)');
    g.addColorStop(1, 'rgba(214,182,132,0)');
    c.fillStyle = g;
    c.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0));
  };
  edge(0, h * 0.09);
  edge(h, h * 0.91);
  for (let i = 0; i < 16; i++) {
    const x = r() * w, y = r() < 0.5 ? 0 : h, rad = 12 + r() * 30;
    for (let dx = -w; dx <= w; dx += w) {
      const g = c.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
      g.addColorStop(0, 'rgba(218,186,136,0.5)');
      g.addColorStop(1, 'rgba(218,186,136,0)');
      c.fillStyle = g;
      c.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
    }
  }

  // old patches of newer tar and of bleached aggregate
  c.fillStyle = 'rgba(8,8,10,0.26)';
  c.fillRect(w * 0.18, zy(0.2), w * 0.11, zy(2.4) - zy(0.2));
  c.fillStyle = 'rgba(150,140,124,0.13)';
  c.fillRect(w * 0.62, zy(-3.0), w * 0.17, zy(-0.6) - zy(-3.0));

  // tyre-darkened tracks under the truck's wheels, and a paler one opposite
  const track = (z, half, a) => {
    const y = zy(z), hw = (half / 7.2) * h;
    const g = c.createLinearGradient(0, y - hw, 0, y + hw);
    g.addColorStop(0, 'rgba(10,9,9,0)');
    g.addColorStop(0.5, `rgba(10,9,9,${a})`);
    g.addColorStop(1, 'rgba(10,9,9,0)');
    c.fillStyle = g;
    c.fillRect(0, y - hw, w, hw * 2);
  };
  track(-1.15, 0.36, 0.36);
  track(1.15, 0.36, 0.36);
  track(0, 0.22, 0.12);
  track(-2.7, 0.3, 0.16);

  // cracks: across the road, then along it
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let i = 0; i < 6; i++) {
    let x = ((i + 0.2 + 0.6 * r()) * w) / 6;
    const full = r() < 0.5;
    let y = full ? 0 : h * (0.1 + 0.4 * r());
    const y1 = full ? h : y + h * (0.2 + 0.3 * r());
    c.strokeStyle = `rgba(9,8,8,${0.38 + r() * 0.25})`;
    c.lineWidth = 0.9 + r() * 0.9;
    c.beginPath();
    c.moveTo(x, y);
    while (y < y1) {
      y += 5 + r() * 9;
      x += (r() - 0.5) * 6;
      c.lineTo(Math.min(w - 3, Math.max(3, x)), Math.min(y, y1));
    }
    c.stroke();
  }
  for (let i = 0; i < 4; i++) {
    let x = 14 + r() * (w - 240), y = h * (0.12 + 0.76 * r());
    const x1 = x + 70 + r() * 150;
    c.strokeStyle = `rgba(9,8,8,${0.3 + r() * 0.25})`;
    c.lineWidth = 0.8 + r() * 0.8;
    c.beginPath();
    c.moveTo(x, y);
    while (x < x1) {
      x += 6 + r() * 12;
      y += (r() - 0.5) * 5;
      c.lineTo(Math.min(x, x1), y);
    }
    c.stroke();
  }
  // a tar snake sealing one of them
  c.strokeStyle = 'rgba(4,4,5,0.55)';
  c.lineWidth = 2.4;
  c.beginPath();
  let sx = w * 0.42, sy = zy(-2.6);
  c.moveTo(sx, sy);
  for (let i = 0; i < 12; i++) {
    sx += 9 + r() * 6;
    sy += 6 + (r() - 0.5) * 10;
    c.lineTo(sx, sy);
  }
  c.stroke();
}

// One dash of sun-faded, chipped yellow paint.
function paintDash(c, w, h) {
  const r = lcg(11);
  c.clearRect(0, 0, w, h);
  c.fillStyle = '#e2ad27';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {
    c.fillStyle = r() < 0.5 ? 'rgba(255,226,140,0.25)' : 'rgba(120,84,20,0.22)';
    c.fillRect(r() * w, r() * h, 2 + r() * 8, 1 + r() * 2);
  }
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 46; i++) {
    c.fillStyle = `rgba(0,0,0,${0.35 + r() * 0.6})`;
    const e = r();
    const x = e < 0.3 ? r() * 5 : e < 0.6 ? w - r() * 6 : r() * w;
    c.fillRect(x, r() * h, 1 + r() * 5, 1 + r() * 2.5);
  }
  c.globalCompositeOperation = 'source-over';
}

// Banded sandstone: v = 0 at the foot (talus), v = 1 at the caprock.
function paintButte(c, w, h) {
  const r = lcg(31);
  const cols = ['#b4532f', '#c96a3b', '#d88a52', '#a5432a', '#e0a674', '#8e3926', '#cf7a45', '#bb5d34'];
  const cliff = Math.round(h * 0.71);
  c.fillStyle = '#7b3222';
  c.fillRect(0, 0, w, 9);
  let y = 9;
  while (y < cliff) {
    const bh = 5 + Math.floor(r() * 22);
    c.fillStyle = cols[Math.floor(r() * cols.length)];
    c.fillRect(0, y, w, bh);
    c.fillStyle = 'rgba(58,22,12,0.34)';
    c.fillRect(0, y + bh - 1.5, w, 1.5);
    y += bh;
  }
  const g = c.createLinearGradient(0, cliff, 0, h);
  g.addColorStop(0, '#a5553a');
  g.addColorStop(0.45, '#bd7448');
  g.addColorStop(1, '#d09a66');
  c.fillStyle = g;
  c.fillRect(0, cliff, w, h - cliff);
  for (let i = 0; i < 80; i++) {
    const x = r() * w, y0 = r() * cliff * 0.8, l = 18 + r() * cliff * 0.5;
    c.fillStyle = r() < 0.7
      ? `rgba(50,19,11,${0.06 + r() * 0.15})`
      : `rgba(255,216,172,${0.05 + r() * 0.1})`;
    c.fillRect(x, y0, 1 + r() * 3, Math.min(l, cliff - y0));
  }
  for (let i = 0; i < 1500; i++) {
    c.fillStyle = r() < 0.5 ? 'rgba(40,16,8,0.1)' : 'rgba(255,226,192,0.1)';
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

// Weathered creosoted timber.
function paintWood(c, w, h) {
  const r = lcg(43);
  c.fillStyle = '#6a5340';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    c.fillStyle = r() < 0.55
      ? `rgba(34,24,16,${0.1 + r() * 0.25})`
      : `rgba(190,170,140,${0.06 + r() * 0.16})`;
    c.fillRect(r() * w, r() * h, 1 + r() * 1.5, 8 + r() * 50);
  }
  const g = c.createLinearGradient(0, h * 0.82, 0, h);
  g.addColorStop(0, 'rgba(30,20,14,0)');
  g.addColorStop(1, 'rgba(30,20,14,0.55)');
  c.fillStyle = g;
  c.fillRect(0, h * 0.82, w, h * 0.18);
}

// A warning diamond: drawn turned, because the plate hangs on its corner.
function paintSign(c, w, h) {
  const r = lcg(53);
  c.fillStyle = '#dcae24';
  c.fillRect(0, 0, w, h);
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, 'rgba(255,240,190,0.35)');
  g.addColorStop(1, 'rgba(150,100,20,0.2)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#1b1814';
  c.lineWidth = w * 0.045;
  c.strokeRect(w * 0.075, h * 0.075, w * 0.85, h * 0.85);
  c.save();
  c.translate(w / 2, h / 2);
  c.rotate(Math.PI / 4);
  c.fillStyle = '#1b1814';
  const u = w / 128;
  c.fillRect(-6 * u, -10 * u, 12 * u, 36 * u);
  c.beginPath();
  c.moveTo(-19 * u, -8 * u);
  c.lineTo(0, -32 * u);
  c.lineTo(19 * u, -8 * u);
  c.closePath();
  c.fill();
  c.restore();
  for (let i = 0; i < 9; i++) {
    const e = i < 4;
    const x = e ? (i % 2 ? w * 0.94 : w * 0.06) : r() * w;
    const y = e ? (i < 2 ? h * 0.06 : h * 0.94) : r() * h;
    const rad = (e ? 16 : 6 + r() * 12) * u;
    const rg = c.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, 'rgba(116,54,22,0.7)');
    rg.addColorStop(1, 'rgba(116,54,22,0)');
    c.fillStyle = rg;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 3; i++) {
    const x = w * (0.25 + r() * 0.5), y = h * (0.25 + r() * 0.5);
    c.fillStyle = 'rgba(110,52,22,0.8)';
    c.beginPath();
    c.arc(x, y, 4.2 * u, 0, TAU);
    c.fill();
    c.fillStyle = '#15110e';
    c.beginPath();
    c.arc(x, y, 2.3 * u, 0, TAU);
    c.fill();
  }
  c.strokeStyle = 'rgba(255,244,210,0.4)';
  c.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const x = r() * w, y = r() * h;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (r() - 0.5) * 30 * u, y + (r() - 0.5) * 30 * u);
    c.stroke();
  }
}

// A soft, lumpy puff.
function paintDust(c, w, h) {
  const r = lcg(5);
  c.clearRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) {
    const x = w * (0.5 + (i ? (r() - 0.5) * 0.36 : 0));
    const y = h * (0.5 + (i ? (r() - 0.5) * 0.36 : 0));
    const rad = w * (i ? 0.2 + r() * 0.12 : 0.5);
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(255,255,255,${i ? 0.34 : 0.55})`);
    g.addColorStop(0.6, `rgba(255,255,255,${i ? 0.12 : 0.2})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
}

// -------------------------------------------------------------------- dress

export function dress(ctx) {
  const c = ctx || {};
  const THREE = c.THREE, scene = c.scene;
  if (!THREE || !scene) return () => {};

  const f = c.f || {};
  const wide = Math.max(8, fin(c.wide, 30));
  const camX = fin(c.camX, 0);
  const D = Math.max(1, fin(c.D, 1.25 * wide));
  const eye = fin(c.eye, 0.12 * wide);
  const px = Math.max(1e-4, fin(c.px, wide / 1200));
  const level = fin(c.level, 0);
  const rnd = typeof c.rnd === 'function' ? c.rnd : lcg(20261222);
  const T = (name, w, h, paint) => {
    if (typeof c.tex !== 'function') return null;
    try { return c.tex(name, w, h, paint) || null; } catch (e) { return null; }
  };
  const depth = (z) => (D - z) / D; // how much wider the view is at depth z

  const group = new THREE.Group();
  group.name = 'desert-dressing';
  scene.add(group);

  const m4 = new THREE.Matrix4();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3(1, 1, 1);
  const q4 = new THREE.Quaternion();
  const col = new THREE.Color();
  const Y = new THREE.Vector3(0, 1, 0);

  // extent of the road we dress
  let xa = camX - 1.7 * wide, xb = camX + 1.7 * wide;
  const box = f.scene && f.scene.box;
  if (box) {
    if (isFinite(box.xLo)) xa = Math.min(xa, Math.max(box.xLo - wide, camX - 6 * wide));
    if (isFinite(box.xHi)) xb = Math.max(xb, Math.min(box.xHi + wide, camX + 6 * wide));
  }
  const len = xb - xa;

  // ---------------------------------------------------- 1 · tarmac: wear + paint
  const wearMap = T('desert-road-wear', 512, 256, paintWear);
  if (wearMap) {
    const g = new THREE.PlaneGeometry(len, 7.2);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * len) / 24);
    g.rotateX(-Math.PI / 2);
    const wear = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
      map: wearMap, transparent: true, depthWrite: false, roughness: 0.93, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }));
    wear.position.set((xa + xb) / 2, level + 0.034, 0);
    wear.receiveShadow = true;
    wear.renderOrder = -2;
    group.add(wear);
  }
  {
    const period = 9, dashLen = 3;
    const n = Math.max(1, Math.min(400, Math.ceil(len / period)));
    const g = new THREE.PlaneGeometry(dashLen, 0.15);
    g.rotateX(-Math.PI / 2);
    const dashMap = T('desert-road-dash', 128, 16, paintDash);
    const dashes = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({
      map: dashMap, color: dashMap ? 0xffffff : 0xd9a520,
      transparent: true, depthWrite: false, roughness: 0.78, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    }), n);
    const x0 = Math.floor(xa / period) * period + dashLen / 2;
    for (let i = 0; i < n; i++) {
      m4.makeTranslation(x0 + i * period, level + 0.042, -1.9);
      dashes.setMatrixAt(i, m4);
    }
    dashes.instanceMatrix.needsUpdate = true;
    dashes.receiveShadow = true;
    dashes.renderOrder = -1;
    group.add(dashes);
  }

  // ---------------------------------------------------- 2 · the telegraph line
  {
    const zP = -7, H = 7.4, lean = 0.42; // the arms are turned a little so they read side-on
    const S = Math.min(16, Math.max(11, wide * 0.45));
    const first = Math.floor((camX - 1.5 * wide) / S) * S + S * 0.37;
    const nP = Math.max(2, Math.min(40, Math.ceil((3.0 * wide) / S) + 1));
    const tiers = [[H - 0.4, 1.08, 2.4], [H - 1.25, 0.8, 1.84]]; // y, half-reach, length
    const sinA = Math.sin(lean), cosA = Math.cos(lean);

    const wood = new THREE.MeshStandardMaterial({
      map: T('desert-pole-wood', 32, 128, paintWood), color: 0xffffff, roughness: 0.95, metalness: 0,
    });
    if (!wood.map) wood.color.set(0x6a5340);

    const poleGeo = new THREE.CylinderGeometry(0.1, 0.155, H, 8, 1);
    poleGeo.translate(0, H / 2, 0);
    const poles = new THREE.InstancedMesh(poleGeo, wood, nP);
    const arms = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.13, 1), wood, nP * 2);
    const caps = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.045, 0.065, 0.17, 6),
      new THREE.MeshStandardMaterial({ color: 0x9fd6c6, roughness: 0.2, metalness: 0, envMapIntensity: 1.4 }),
      nP * 4,
    );

    const sag = S * 0.036;
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const s = i / 8;
      pts.push(new THREE.Vector3(s * S, -sag * 4 * s * (1 - s), 0));
    }
    const wr = Math.max(0.014, 0.5 * px);
    const wires = new THREE.InstancedMesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, wr, 4, false),
      new THREE.MeshStandardMaterial({ color: 0x1b1917, roughness: 0.55, metalness: 0.5 }),
      (nP - 1) * 4,
    );

    q4.setFromAxisAngle(Y, lean);
    let ia = 0, ic = 0, iw = 0;
    for (let i = 0; i < nP; i++) {
      const x = first + i * S;
      m4.makeTranslation(x, level - 0.05, zP);
      poles.setMatrixAt(i, m4);
      for (let k = 0; k < tiers.length; k++) {
        const y = level + tiers[k][0], half = tiers[k][1];
        v3.set(x, y, zP);
        s3.set(1, 1, tiers[k][2]);
        m4.compose(v3, q4, s3);
        arms.setMatrixAt(ia++, m4);
        for (let sgn = -1; sgn <= 1; sgn += 2) {
          const ox = sgn * half * sinA, oz = sgn * half * cosA;
          m4.makeTranslation(x + ox, y + 0.065 + 0.085, zP + oz);
          caps.setMatrixAt(ic++, m4);
          if (i < nP - 1) {
            m4.makeTranslation(x + ox, y + 0.065 + 0.165, zP + oz);
            wires.setMatrixAt(iw++, m4);
          }
        }
      }
    }
    s3.set(1, 1, 1);
    poles.instanceMatrix.needsUpdate = true;
    arms.instanceMatrix.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    wires.instanceMatrix.needsUpdate = true;
    poles.castShadow = true;
    arms.castShadow = true;
    poles.receiveShadow = true;
    group.add(poles, arms, caps, wires);
  }

  // ---------------------------------------------------- 3 · buttes, middle distance
  {
    const rock = new THREE.MeshStandardMaterial({
      map: T('desert-butte-bands', 256, 256, paintButte), color: 0xffffff,
      roughness: 0.96, metalness: 0, flatShading: true, side: THREE.DoubleSide, envMapIntensity: 0.45,
    });
    if (!rock.map) rock.color.set(0xb65c36);

    const mesa = [[1.8, 0], [1.46, 0.1], [1.13, 0.27], [1.0, 0.3], [0.985, 0.5], [1.03, 0.52],
      [0.93, 0.55], [0.915, 0.78], [0.955, 0.8], [0.84, 0.83], [0.82, 0.965], [0.73, 1], [0, 1]];
    const spire = [[2.7, 0], [1.95, 0.15], [1.28, 0.33], [1.0, 0.37], [0.95, 0.6], [1.01, 0.62],
      [0.8, 0.66], [0.75, 0.88], [0.83, 0.9], [0.56, 0.94], [0.5, 1], [0, 1]];

    const butte = (profile, s, zf, apparent, rxF, rzF, seg) => {
      const z = -zf * wide;
      const h = apparent * wide * depth(z);
      const pts = profile.map((p) => new THREE.Vector2(p[0], p[1] * h));
      const g = new THREE.LatheGeometry(pts, seg);
      const pos = g.attributes.position, uv = g.attributes.uv;
      const p1 = rnd() * TAU, p2 = rnd() * TAU, p3 = rnd() * TAU, p4 = rnd() * TAU;
      const rx = rxF * h, rz = rzF * h;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), zz = pos.getZ(i);
        const a = Math.atan2(zz, x), yf = y / h;
        const k = yf > 0.28 ? 1 : 0.45;
        const n = 1 + k * (0.15 * Math.sin(a * 2 + p1) + 0.09 * Math.sin(a * 3 + p2 + yf * 1.5)
          + 0.05 * Math.sin(a * 7 + p3) + 0.03 * Math.sin(a * 11 + p4 + yf * 6));
        const lift = yf > 0.9 ? 0.02 * h * Math.sin(a * 3 + p2) : 0;
        pos.setXYZ(i, x * n * rx, y + lift, zz * n * rz);
        uv.setXY(i, uv.getX(i) * 3, yf);
      }
      pos.needsUpdate = true;
      uv.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, rock);
      mesh.position.set(camX + s * wide * depth(z), level - 0.3, z);
      mesh.rotation.y = rnd() * TAU;
      group.add(mesh);
    };
    butte(mesa, -0.31, 1.7, 0.2, 0.4, 0.3, 26);   // the broad one, left
    butte(spire, 0.1, 2.9, 0.17, 0.13, 0.12, 20); // a far spire
    butte(mesa, 0.37, 2.2, 0.23, 0.2, 0.17, 22);  // the tall tower, right
  }

  // ---------------------------------------------------- 4 · a road sign
  const signX = camX + 0.27 * wide * depth(-5.4), signZ = -5.4;
  {
    const sign = new THREE.Group();
    sign.position.set(signX, level, signZ);
    sign.rotation.set(0, -0.5, 0.05);
    const steel = new THREE.MeshStandardMaterial({ color: 0x8b8e8f, roughness: 0.5, metalness: 0.75 });
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.35, 0.05), steel);
    post.position.set(0, 1.12, -0.04);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.02), steel);
    plate.position.set(0, 2.2, 0);
    plate.rotation.z = Math.PI / 4;
    const faceMap = T('desert-sign-face', 128, 128, paintSign);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), new THREE.MeshStandardMaterial({
      map: faceMap, color: faceMap ? 0xffffff : 0xdcae24, roughness: 0.62, metalness: 0.1,
    }));
    face.position.set(0, 2.2, 0.0115);
    face.rotation.z = Math.PI / 4;
    post.castShadow = true;
    plate.castShadow = true;
    sign.add(post, plate, face);
    group.add(sign);
  }

  // ---------------------------------------------------- 5 · dry scrub
  {
    const br = lcg(91);
    const bv = [];
    for (let i = 0; i < 44; i++) {
      const a = br() * TAU, phi = 0.12 + br() * 1.2, l = 0.55 + br() * 0.45, wv = 0.07 + br() * 0.07;
      const bx = (br() - 0.5) * 0.25, bz = (br() - 0.5) * 0.25;
      const dx = Math.cos(a) * Math.sin(phi), dy = Math.cos(phi), dz = Math.sin(a) * Math.sin(phi);
      const sa = a + 1.2 + br() * 0.8;
      const sx = Math.cos(sa) * wv, sz = Math.sin(sa) * wv;
      const mx = bx + dx * l * 0.55, my = dy * l * 0.55, mz = bz + dz * l * 0.55;
      const tx = bx + dx * l, ty = dy * l, tz = bz + dz * l;
      bv.push(bx, 0, bz, mx + sx, my, mz + sz, tx, ty, tz, bx, 0, bz, tx, ty, tz, mx - sx, my, mz - sz);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(bv, 3));
    g.computeVertexNormals();
    const n = Math.max(8, Math.min(14, Math.round(wide / 3)));
    const bushes = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 1, metalness: 0, side: THREE.DoubleSide, flatShading: true,
    }), n);
    const tones = [0xb89b5e, 0x8c8a5a, 0x7a664a, 0xa3925a, 0x9a8450];
    for (let i = 0; i < n; i++) {
      let x, z, s;
      if (i === 0) { x = signX + 0.7; z = signZ - 0.35; s = 0.55; }
      else if (i === 1) { x = signX - 1.1; z = signZ - 1.3; s = 0.38; }
      else {
        z = -(4.5 + Math.pow(rnd(), 1.5) * 9);
        x = camX + (rnd() - 0.5) * 1.5 * wide * depth(z);
        s = 0.36 + rnd() * 0.5;
      }
      q4.setFromAxisAngle(Y, rnd() * TAU);
      v3.set(x, level - 0.02, z);
      s3.set(s * (1 + rnd() * 0.5), s, s * (1 + rnd() * 0.3));
      m4.compose(v3, q4, s3);
      bushes.setMatrixAt(i, m4);
      col.setHex(tones[Math.floor(rnd() * tones.length) % tones.length]);
      bushes.setColorAt(i, col);
    }
    s3.set(1, 1, 1);
    bushes.instanceMatrix.needsUpdate = true;
    if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
    bushes.castShadow = true;
    group.add(bushes);
  }

  // ---------------------------------------------------- 6 · tumbleweeds
  const weeds = [];
  {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 0.88 + rnd() * 0.22;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    p.needsUpdate = true;
    const twig = new THREE.MeshStandardMaterial({ color: 0xb08f56, roughness: 1, metalness: 0, wireframe: true });
    const core = new THREE.MeshStandardMaterial({ color: 0x7c6239, roughness: 1, metalness: 0, flatShading: true });
    const coreGeo = new THREE.IcosahedronGeometry(0.5, 1);
    const span = 1.9 * wide;
    const specs = [[-9.5, 0.38, 0.9], [-14, 0.3, 1.35]];
    for (let i = 0; i < specs.length; i++) {
      const tw = new THREE.Group();
      const outer = new THREE.Mesh(g, twig);
      const inner = new THREE.Mesh(coreGeo, core);
      inner.castShadow = true;
      tw.add(outer, inner);
      tw.scale.setScalar(specs[i][1]);
      tw.position.set(camX, level + specs[i][1], specs[i][0]);
      group.add(tw);
      weeds.push({ o: tw, z: specs[i][0], r: specs[i][1], v: specs[i][2], ph: rnd() * span, span, x0: camX - 0.95 * wide });
    }
  }

  // ---------------------------------------------------- 7 · the hawk
  let hawk = null;
  const hk = { cx: 0, cy: 0, cz: 0, R: 0 };
  {
    const V = [];
    const tri = (a, b, d) => V.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]);
    for (let s = -1; s <= 1; s += 2) {
      const rf = [0.13, 0, 0.04 * s], rb = [-0.1, 0, 0.04 * s];
      const mf = [0.11, 0.07, 0.34 * s], mb = [-0.12, 0.07, 0.34 * s];
      const tf = [0.02, 0.05, 0.66 * s], tb = [-0.13, 0.05, 0.62 * s];
      tri(rf, mf, mb); tri(rf, mb, rb); tri(mf, tf, tb); tri(mf, tb, mb);
    }
    const nose = [0.3, 0, 0], sl = [0.05, 0, 0.06], sr = [0.05, 0, -0.06];
    const bl = [-0.18, 0, 0.04], bR = [-0.18, 0, -0.04], fl = [-0.37, 0, 0.12], fr = [-0.37, 0, -0.12];
    tri(nose, sl, sr); tri(sl, bl, bR); tri(sl, bR, sr); tri(bl, fl, fr); tri(bl, fr, bR);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
    g.computeVertexNormals();
    hawk = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
      color: 0x2c221a, roughness: 0.9, metalness: 0, side: THREE.DoubleSide,
    }));
    hawk.rotation.order = 'YXZ';
    hawk.scale.setScalar(1.15);
    hk.cz = -1.2 * wide;
    const k = depth(hk.cz);
    hk.cx = camX + 0.05 * wide * k;
    hk.cy = Math.max(eye + 0.15 * wide * k, level + 0.3 * wide);
    hk.R = 0.17 * wide * k;
    hawk.position.set(hk.cx + hk.R, hk.cy, hk.cz);
    group.add(hawk);
  }

  // ---------------------------------------------------- 8 · dust behind the truck
  const bodies = Array.isArray(f.bodies) ? f.bodies : [];
  let truck = null;
  for (let i = 0; i < bodies.length; i++) {
    if (bodies[i] && bodies[i].sprite === 'truck') { truck = bodies[i]; break; }
  }
  const posX = (b, t, d) => {
    try {
      const p = b.pos(t);
      return p && isFinite(p.x) ? p.x : d;
    } catch (e) { return d; }
  };
  let dust = null, fade = null, speed = 0, life = 1, dtE = 1, tail0 = camX;
  const N = 40;
  const L = Math.min(Math.max(9, 96 * px), 170 * px);
  const dustMap = T('desert-dust-puff', 64, 64, paintDust);
  if (truck && typeof truck.pos === 'function' && dustMap) {
    tail0 = posX(truck, 0, camX);
    try {
      const v = typeof truck.vel === 'function' ? truck.vel(0) : null;
      if (v && isFinite(v.x)) speed = v.x;
    } catch (e) { speed = 0; }
    if (!speed) {
      const tm = fin(f.tMax, 1) || 1;
      speed = (posX(truck, tm, tail0) - tail0) / tm;
    }
    if (Math.abs(speed) > 0.5) {
      const trail = Math.min(36, Math.max(14, 0.85 * wide));
      life = Math.min(8, Math.max(1.2, trail / Math.abs(speed)));
      dtE = life / N;
      const g = new THREE.PlaneGeometry(2, 2);
      fade = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
      g.setAttribute('aFade', fade);
      const tint = new THREE.Color(0xdcc6a0);
      if (c.far && c.far.isColor) tint.lerp(c.far, 0.3);
      const mat = new THREE.MeshBasicMaterial({ map: dustMap, color: tint, transparent: true, depthWrite: false });
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nattribute float aFade;\nvarying float vFade;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vFade;')
          .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vFade;');
      };
      mat.customProgramCacheKey = () => 'desert-dust-fade';
      dust = new THREE.InstancedMesh(g, mat, N);
      dust.frustumCulled = false;
      group.add(dust);
    }
  }
  const strength = 0.3 + 0.3 * Math.min(1, Math.abs(speed) / 14);

  // -------------------------------------------------------------- every frame
  return (t, now, done) => {
    const tt = fin(t, 0);
    const sec = fin(now, 0) * 0.001;

    if (dust) {
      const tail = posX(truck, tt, tail0 + speed * tt);
      const xe = tail + 0.12 * L;
      const kNow = Math.floor(tt / dtE);
      const arr = fade.array;
      for (let i = 0; i < N; i++) {
        const k = kNow - i;
        const age = tt - k * dtE;
        const u = Math.min(1, Math.max(0, age / life));
        const h1 = hash(k), h2 = hash(k + 57.31), h3 = hash(k * 1.7 + 11.9);
        const breathe = 1 + 0.04 * Math.sin(sec * 0.9 + k * 1.7);
        const r = (0.4 + 0.3 * h2 + (1.0 + 0.9 * h3) * Math.sqrt(u)) * breathe;
        const x = xe - speed * age * 0.9 + (h1 - 0.5) * 0.7 + Math.sin(sec * 0.6 + k) * 0.07 * (1 + 2 * u);
        const y = level + r * 0.55 + u * (0.4 + 0.8 * h1);
        const z = -(1.8 + 1.5 * h2 + 1.2 * u * h3);
        m4.makeScale(r, r, 1);
        m4.setPosition(x, y, z);
        dust.setMatrixAt(i, m4);
        arr[i] = strength * Math.min(1, u / 0.06) * Math.pow(1 - u, 1.6) * (0.7 + 0.3 * h1);
      }
      dust.instanceMatrix.needsUpdate = true;
      fade.needsUpdate = true;
    }

    for (let i = 0; i < weeds.length; i++) {
      const w = weeds[i];
      const d = (((sec * w.v + w.ph) % w.span) + w.span) % w.span;
      const hop = Math.abs(Math.sin(d * 0.9 + i * 2.1));
      w.o.position.set(w.x0 + d, level + w.r * (0.92 + 0.5 * hop * hop), w.z);
      w.o.rotation.set(0.3 * Math.sin(d * 0.21 + i), 0.2 * Math.sin(d * 0.13), -d / w.r);
    }

    if (hawk) {
      const th = sec * (TAU / 15) + 1.3;
      const cs = Math.cos(th), sn = Math.sin(th);
      hawk.position.set(
        hk.cx + hk.R * cs,
        hk.cy + 0.02 * wide * Math.sin(th * 0.5 + 1),
        hk.cz + 0.6 * hk.R * sn,
      );
      hawk.rotation.y = Math.atan2(-0.6 * cs, -sn);
      hawk.rotation.x = 0.5 + 0.06 * Math.sin(sec * 0.7);
    }
  };
}
