// The old physics workshop: an oak bench with its instruments on the window side,
// a longcase clock, a step-ladder, a stool, a barrel of charts and crates on the
// bookshelf side, a worn rug and dust in the window light. Scene dressing only:
// nothing here calculates anything, and nothing stands near the plane of the motion.

export function dress(ctx) {
  const noop = () => {};
  try { return build(ctx) || noop; } catch (e) { return noop; }
}

function build(ctx) {
  const THREE = ctx && ctx.THREE, scene = ctx && ctx.scene;
  if (!THREE || !scene) return null;

  const fin = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wide = Math.max(3, fin(ctx.wide, 9));
  const camX = fin(ctx.camX, 0), level = fin(ctx.level, 0);
  const px = Math.max(1e-4, fin(ctx.px, wide / 1200));
  let seed = 0x9e3779b9;
  const rnd = typeof ctx.rnd === 'function' ? ctx.rnd
    : () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const tex = typeof ctx.tex === 'function' ? ctx.tex : () => null;
  const f = ctx.f || {};
  const TAU = Math.PI * 2;

  // how far out the sides begin: clear of the apparatus, never nearer than 0.24 of the view
  const bx0 = f.scene && f.scene.box;
  let half = 0;
  if (bx0 && isFinite(bx0.xLo) && isFinite(bx0.xHi)) half = Math.max(camX - bx0.xLo, bx0.xHi - camX);
  const inner = clamp(half + 0.2, 0.24 * wide, 0.3 * wide);
  const k = clamp(wide / 9.5, 0.78, 1.2);

  // ---------------------------------------------------------------- textures
  const woodMap = tex('workshop-wood-grain', 512, 256, (g, w, h) => {
    g.fillStyle = '#eadcc6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = `rgba(120,80,40,${(0.03 + rnd() * 0.06).toFixed(3)})`;
      g.fillRect(0, rnd() * h, w, 8 + rnd() * 40);
    }
    for (let i = 0; i < 170; i++) {
      const y = rnd() * h, wob = (rnd() - 0.5) * 9, ph = rnd() * TAU;
      g.strokeStyle = `rgba(${90 + rnd() * 40 | 0},${56 + rnd() * 26 | 0},${28 + rnd() * 18 | 0},${(0.05 + rnd() * 0.17).toFixed(3)})`;
      g.lineWidth = 0.6 + rnd() * 2.2;
      g.beginPath(); g.moveTo(0, y + Math.sin(ph) * wob);
      for (let x = 32; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * TAU + ph) * wob);
      g.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const x = 60 + rnd() * (w - 120), y = 30 + rnd() * (h - 60);
      for (let r = 14; r > 2; r -= 3) {
        g.strokeStyle = `rgba(70,42,20,${(0.10 + (14 - r) * 0.012).toFixed(3)})`;
        g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, r * 2.2, r, 0, 0, TAU); g.stroke();
      }
    }
  });

  const rugMap = tex('workshop-rug-oval', 512, 512, (g, w, h) => {
    const cx = w / 2, cy = h / 2, R = w / 2;
    const disc = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(cx, cy, r * R, 0, TAU); g.fill(); };
    g.fillStyle = '#6f2a22'; g.fillRect(0, 0, w, h);
    disc(1.0, '#d8c7a1'); disc(0.955, '#1f2a44'); disc(0.9, '#b98a3b'); disc(0.878, '#7b2c24');
    disc(0.7, '#b98a3b'); disc(0.682, '#222b46'); disc(0.655, '#8b3429');
    g.strokeStyle = '#bfae88'; g.lineWidth = 1.5;
    for (let i = 0; i < 180; i++) {
      const a = i / 180 * TAU;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.958, cy + Math.sin(a) * R * 0.958);
      g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke();
    }
    const motif = (r, n, size, colA, colB) => {
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, x = cx + Math.cos(a) * r * R, y = cy + Math.sin(a) * r * R;
        g.save(); g.translate(x, y); g.rotate(a + Math.PI / 4);
        g.fillStyle = i % 2 ? colA : colB; g.fillRect(-size, -size, size * 2, size * 2);
        g.fillStyle = '#7b2c24'; g.fillRect(-size * 0.4, -size * 0.4, size * 0.8, size * 0.8);
        g.restore();
      }
    };
    motif(0.79, 30, 9, '#d8c7a1', '#b98a3b');
    motif(0.5, 16, 8, '#222b46', '#b98a3b');
    motif(0.33, 10, 6, '#d8c7a1', '#222b46');
    disc(0.21, '#222b46'); disc(0.18, '#b98a3b'); disc(0.155, '#7b2c24'); disc(0.06, '#d8c7a1');
    for (let i = 0; i < 80; i++) {
      g.fillStyle = `rgba(216,198,162,${(0.02 + rnd() * 0.06).toFixed(3)})`;
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 10 + rnd() * 55, 0, TAU); g.fill();
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(28,16,10,${(0.02 + rnd() * 0.05).toFixed(3)})`;
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 8 + rnd() * 40, 0, TAU); g.fill();
    }
  });

  const dialMap = tex('workshop-clock-dial', 256, 256, (g, w) => {
    const c = w / 2;
    g.fillStyle = '#3a2416'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#efe6cf'; g.beginPath(); g.arc(c, c, c * 0.98, 0, TAU); g.fill();
    g.strokeStyle = '#2a211a'; g.lineWidth = 3; g.beginPath(); g.arc(c, c, c * 0.86, 0, TAU); g.stroke();
    g.lineCap = 'butt';
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * TAU, big = i % 5 === 0, r1 = c * (big ? 0.68 : 0.8), r2 = c * 0.86;
      g.lineWidth = big ? 6 : 1.5;
      g.beginPath(); g.moveTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1);
      g.lineTo(c + Math.sin(a) * r2, c - Math.cos(a) * r2); g.stroke();
    }
    const hand = (a, len, lw) => {
      g.lineWidth = lw; g.lineCap = 'round'; g.strokeStyle = '#1c1612';
      g.beginPath(); g.moveTo(c - Math.sin(a) * len * 0.15, c + Math.cos(a) * len * 0.15);
      g.lineTo(c + Math.sin(a) * len, c - Math.cos(a) * len); g.stroke();
    };
    hand((10 + 9 / 60) / 12 * TAU, c * 0.46, 8);
    hand(9 / 60 * TAU, c * 0.7, 5);
    g.fillStyle = '#b98a3b'; g.beginPath(); g.arc(c, c, 8, 0, TAU); g.fill();
  });

  const flameMap = tex('workshop-lamp-flame', 64, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h * 0.52); g.scale(1, 2.2);
    const gr = g.createRadialGradient(0, 4, 0, 0, 0, w * 0.42);
    gr.addColorStop(0, '#fff7dc'); gr.addColorStop(0.35, '#ffc452');
    gr.addColorStop(0.7, 'rgba(255,120,24,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(-w, -h, w * 2, h * 2); g.restore();
  });

  const glowMap = tex('workshop-lamp-glow', 128, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,196,120,1)'); gr.addColorStop(0.22, 'rgba(255,156,70,0.42)');
    gr.addColorStop(0.6, 'rgba(255,120,40,0.1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  const moteMap = tex('workshop-dust-mote', 32, 32, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  // --------------------------------------------------------------- materials
  const mWood = new THREE.MeshStandardMaterial({ color: 0xffffff, map: woodMap || null, vertexColors: true, roughness: 0.6, metalness: 0 });
  const mMetal = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.27, metalness: 1 });
  const mIron = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.58, metalness: 0.75 });
  const mMatte = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0 });
  const mGlass = new THREE.MeshStandardMaterial({
    color: 0xfff1d6, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.26, depthWrite: false,
    side: THREE.DoubleSide, emissive: 0xff9a3c, emissiveIntensity: 0.55,
  });
  const mRug = new THREE.MeshStandardMaterial({ color: 0xffffff, map: rugMap || null, roughness: 1, metalness: 0 });
  if (!rugMap) mRug.color.set(0x7b2c24);
  const mDial = new THREE.MeshStandardMaterial({ color: 0xffffff, map: dialMap || null, roughness: 0.5, metalness: 0 });
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const mFlame = new THREE.MeshBasicMaterial({ map: flameMap || null, color: 0xffffff, opacity: 1, ...add });
  const mGlow = new THREE.MeshBasicMaterial({ map: glowMap || null, color: 0xffc27a, opacity: 0.3, ...add });
  const mMote = new THREE.MeshBasicMaterial({ map: moteMap || null, color: 0xffe9bd, opacity: 0.62, ...add });

  const OAK = 0xb07840, OAK_D = 0x8a5a30, WALNUT = 0x5c3822, PINE = 0xd0a56c, PINE_D = 0xb98a52;
  const BRASS = 0xcaa24e, STEEL = 0xb8bdc4, IRON = 0x303236, ROPE = 0xc8ab7a, PAPER = 0xeadfc6;

  // ----------------------------------------------- batching: one mesh a material
  const B = new THREE.Matrix4(), Bs = new THREE.Matrix4(), Tm = new THREE.Matrix4(), M = new THREE.Matrix4();
  const Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
  const V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  const bins = Object.create(null);

  const base = (x, y, z, ry = 0) => { B.makeRotationY(ry).setPosition(x, y, z); };
  const sub = (x, y, z, ry, fn) => { Bs.copy(B); B.multiply(Tm.makeRotationY(ry).setPosition(x, y, z)); fn(); B.copy(Bs); };
  const stash = (key, geo, col) => {
    geo.applyMatrix4(M);
    const n = geo.attributes.position.count, c = new Float32Array(n * 3);
    C.set(col);
    for (let i = 0; i < n; i++) { c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    (bins[key] || (bins[key] = [])).push(geo);
    return geo;
  };
  const put = (key, geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    E.set(rx, ry, rz); Q.setFromEuler(E); P.set(x, y, z); S.set(sx, sy, sz);
    M.compose(P, Q, S).premultiply(B);
    return stash(key, geo, col);
  };
  const rod = (key, col, ra, rb, ax, ay, az, bx, by, bz, seg = 10, open = false) => {
    V.set(bx - ax, by - ay, bz - az);
    const len = Math.max(1e-5, V.length()); V.divideScalar(len);
    Q.setFromUnitVectors(UP, V); P.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); S.set(1, 1, 1);
    M.compose(P, Q, S).premultiply(B);
    return stash(key, new THREE.CylinderGeometry(rb, ra, len, seg, 1, open), col);
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
  const sph = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
  const torus = (R, r, a = 8, b = 28) => new THREE.TorusGeometry(R, r, a, b);
  // grain up the piece instead of round it
  const vg = (geo) => {
    const u = geo.attributes.uv;
    if (u) { const a = u.array; for (let i = 0; i < a.length; i += 2) { const t0 = a[i]; a[i] = a[i + 1]; a[i + 1] = t0; } }
    return geo;
  };
  const merge = (list) => {
    let nv = 0, ni = 0;
    for (const g of list) { const n = g.attributes.position.count; nv += n; ni += g.index ? g.index.count : n; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io = 0;
    for (const g of list) {
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color;
      pos.set(p.array, vo * 3);
      if (n) nor.set(n.array, vo * 3);
      if (c) col.set(c.array, vo * 3);
      if (u) uv.set(u.array, vo * 2);
      if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[io + i] = a[i] + vo; io += a.length; }
      else { for (let i = 0; i < p.count; i++) idx[io + i] = vo + i; io += p.count; }
      vo += p.count; g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    out.computeBoundingSphere(); out.computeBoundingBox();
    return out;
  };

  const book = (x, y, z, w, th, d, ry, col) => {
    put('matte', box(w, th, d), col, x, y + th / 2, z, 0, ry, 0);
    put('matte', box(w - 0.014, th - 0.012, d), PAPER, x + Math.sin(ry) * 0.007, y + th / 2, z + Math.cos(ry) * 0.007, 0, ry, 0);
  };

  // ============================================================ THE BENCH (window side)
  const TOP = 0.9;
  base(camX - inner - 0.02 * wide - 1.05, level, -2.42, 0.05);
  put('wood', box(2.0, 0.07, 0.72), OAK, 0, TOP - 0.035, 0);
  put('wood', box(1.62, 0.11, 0.03), OAK_D, 0, 0.775, 0.27);
  put('wood', box(1.62, 0.11, 0.03), OAK_D, 0, 0.775, -0.27);
  put('wood', box(0.03, 0.11, 0.44), OAK_D, 0.86, 0.775, 0);
  put('wood', box(0.03, 0.11, 0.44), OAK_D, -0.86, 0.775, 0);
  const LEG = [[0, 0], [0.034, 0], [0.042, 0.025], [0.036, 0.07], [0.026, 0.11], [0.034, 0.17], [0.05, 0.27],
    [0.055, 0.36], [0.048, 0.45], [0.034, 0.51], [0.046, 0.54], [0.034, 0.565], [0.044, 0.585], [0.044, 0.6]];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    put('wood', vg(lathe(LEG, 14)), OAK, sx * 0.86, 0, sz * 0.27);
    put('wood', vg(box(0.1, 0.24, 0.1)), OAK, sx * 0.86, 0.71, sz * 0.27);
  }
  put('wood', box(1.62, 0.05, 0.04), OAK_D, 0, 0.22, 0.27);
  put('wood', box(1.62, 0.05, 0.04), OAK_D, 0, 0.22, -0.27);
  put('wood', box(1.7, 0.022, 0.5), OAK_D, 0, 0.256, 0);
  // a tool tote on the shelf
  put('wood', box(0.5, 0.15, 0.22), PINE_D, 0.4, 0.342, 0);
  put('wood', vg(box(0.02, 0.3, 0.22)), PINE_D, 0.15, 0.417, 0);
  put('wood', vg(box(0.02, 0.3, 0.22)), PINE_D, 0.65, 0.417, 0);
  rod('wood', PINE, 0.014, 0.014, 0.15, 0.53, 0, 0.65, 0.53, 0, 10);
  book(-0.45, 0.267, 0.02, 0.3, 0.05, 0.22, 0.1, 0x27344f);
  book(-0.47, 0.317, 0.02, 0.27, 0.04, 0.2, -0.08, 0x6b2a25);

  // the vice, at the inner end of the front edge
  sub(0.8, TOP, 0.24, 0, () => {
    put('iron', box(0.2, 0.03, 0.16), IRON, 0, 0.015, 0);
    put('iron', box(0.12, 0.1, 0.11), IRON, 0.02, 0.08, 0);
    put('iron', box(0.045, 0.16, 0.15), IRON, -0.04, 0.13, 0);
    put('iron', box(0.3, 0.045, 0.06), IRON, -0.12, 0.085, 0);
    put('iron', box(0.045, 0.15, 0.15), IRON, -0.15, 0.135, 0);
    put('iron', box(0.07, 0.02, 0.09), IRON, 0.07, 0.14, 0);
    put('metal', box(0.008, 0.035, 0.15), STEEL, -0.0665, 0.19, 0);
    put('metal', box(0.008, 0.035, 0.15), STEEL, -0.1235, 0.19, 0);
    rod('iron', IRON, 0.028, 0.026, -0.17, 0.085, 0, -0.3, 0.085, 0, 12);
    rod('metal', STEEL, 0.008, 0.008, -0.285, 0.02, 0.03, -0.285, 0.21, -0.03, 8);
    put('metal', sph(0.015), STEEL, -0.285, 0.02, 0.03);
    put('metal', sph(0.015), STEEL, -0.285, 0.21, -0.03);
  });

  // the brass balance
  sub(0.02, TOP, -0.1, 0, () => {
    const th = 0.07, py = 0.405, arm = 0.25;
    put('wood', box(0.44, 0.04, 0.17), WALNUT, 0, 0.02, 0);
    put('metal', sph(0.012), BRASS, 0, 0.02, 0.088);
    put('metal', lathe([[0, 0], [0.034, 0], [0.034, 0.012], [0.014, 0.03], [0.01, 0.34], [0.018, 0.355],
      [0.018, 0.37], [0.006, 0.385], [0, 0.4]], 16), BRASS, 0, 0.04, 0);
    put('metal', box(0.52, 0.014, 0.008), BRASS, 0, py, 0, 0, 0, th);
    put('metal', box(0.005, 0.16, 0.004), BRASS, 0.08 * Math.sin(th), py - 0.08 * Math.cos(th), 0.006, 0, 0, th);
    const PAN = [[0, 0], [0.05, 0.004], [0.068, 0.016], [0.073, 0.021], [0.066, 0.018], [0.048, 0.008], [0, 0.005]];
    for (const s of [-1, 1]) {
      const ex = s * arm * Math.cos(th), ey = py + s * arm * Math.sin(th), pan = ey - 0.2;
      put('metal', sph(0.011), BRASS, ex, ey, 0);
      put('metal', lathe(PAN, 18), BRASS, ex, pan, 0);
      for (let i = 0; i < 3; i++) {
        const a = i / 3 * TAU + 0.5;
        rod('metal', BRASS, 0.0028, 0.0028, ex + 0.068 * Math.cos(a), pan + 0.019, 0.068 * Math.sin(a), ex, ey, 0, 5);
      }
      if (s < 0) put('metal', lathe([[0, 0], [0.022, 0], [0.022, 0.03], [0.008, 0.034], [0.007, 0.042], [0.011, 0.046], [0, 0.05]], 14), BRASS, ex, pan + 0.006, 0);
    }
  });

  // a set of brass weights, largest first
  {
    const R = [0.05, 0.042, 0.035, 0.028, 0.022, 0.017];
    let x = 0.36;
    for (let i = 0; i < R.length; i++) {
      const r = R[i];
      put('metal', lathe([[0, 0], [r, 0], [r, 1.3 * r], [0.9 * r, 1.42 * r], [0.35 * r, 1.47 * r], [0.3 * r, 1.72 * r],
        [0.5 * r, 1.82 * r], [0.5 * r, 2.0 * r], [0, 2.05 * r]], 18), BRASS, x, TOP, 0.15);
      if (i + 1 < R.length) x += r + R[i + 1] + 0.012;
    }
  }

  // books
  book(-0.42, TOP, 0.04, 0.3, 0.05, 0.21, 0.12, 0x2f4a3a);
  book(-0.43, TOP + 0.05, 0.03, 0.27, 0.045, 0.2, -0.1, 0x6b2a25);
  book(-0.41, TOP + 0.095, 0.04, 0.24, 0.035, 0.18, 0.22, 0x27344f);

  // a rope coiled on a peg on the front rail
  rod('wood', OAK, 0.012, 0.012, -0.3, 0.8, 0.27, -0.3, 0.805, 0.35, 8);
  for (let i = 0; i < 5; i++) {
    put('matte', torus(0.15 + rnd() * 0.035, 0.013, 7, 30), ROPE,
      -0.3 + (rnd() - 0.5) * 0.03, 0.635 + (rnd() - 0.5) * 0.02, 0.31 + i * 0.008, (rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.12, rnd() * 3);
  }
  rod('matte', ROPE, 0.02, 0.02, -0.33, 0.79, 0.325, -0.27, 0.79, 0.325, 8);

  // the oil lamp
  const lx = -0.8, lz = -0.1;
  put('metal', lathe([[0, 0], [0.06, 0], [0.065, 0.01], [0.04, 0.03], [0.03, 0.05], [0.055, 0.075], [0.07, 0.1],
    [0.06, 0.125], [0.03, 0.14], [0.028, 0.16], [0.037, 0.165], [0.037, 0.18], [0, 0.18]], 18), BRASS, lx, TOP, lz);
  rod('metal', BRASS, 0.004, 0.004, lx + 0.03, TOP + 0.168, lz, lx + 0.065, TOP + 0.168, lz, 6);
  put('metal', sph(0.009, 8, 6), BRASS, lx + 0.068, TOP + 0.168, lz);
  put('glass', lathe([[0.034, 0.18], [0.05, 0.22], [0.052, 0.26], [0.036, 0.33], [0.028, 0.42], [0.03, 0.44]], 18), 0xffffff, lx, TOP, lz);
  const flameP = new THREE.Vector3(lx, TOP + 0.183, lz).applyMatrix4(B);
  put('glow', new THREE.PlaneGeometry(0.85, 0.85), 0xffffff, lx, TOP + 0.24, lz + 0.07);
  put('glow', new THREE.PlaneGeometry(0.74, 0.58), 0xffffff, -0.62, TOP + 0.003, -0.06, -Math.PI / 2, 0, 0);

  // ============================================================ THE BOOKSHELF SIDE
  const xr = camX + inner;

  // a longcase clock
  base(xr + 0.42 * k, level, -2.95, -0.12);
  put('wood', box(0.54, 0.07, 0.33), WALNUT, 0, 0.035, 0);
  put('wood', vg(box(0.5, 0.42, 0.3)), WALNUT, 0, 0.21, 0);
  put('wood', box(0.42, 0.04, 0.27), WALNUT, 0, 0.44, 0);
  put('wood', vg(box(0.36, 1.08, 0.02)), 0x24160e, 0, 0.96, -0.1);
  put('wood', vg(box(0.03, 1.08, 0.22)), WALNUT, 0.165, 0.96, 0);
  put('wood', vg(box(0.03, 1.08, 0.22)), WALNUT, -0.165, 0.96, 0);
  put('wood', vg(box(0.045, 1.08, 0.02)), WALNUT, 0.1575, 0.96, 0.1);
  put('wood', vg(box(0.045, 1.08, 0.02)), WALNUT, -0.1575, 0.96, 0.1);
  put('wood', box(0.36, 0.09, 0.021), WALNUT, 0, 0.465, 0.1);
  put('wood', box(0.36, 0.09, 0.021), WALNUT, 0, 1.455, 0.1);
  put('wood', box(0.44, 0.04, 0.27), WALNUT, 0, 1.5, 0);
  put('wood', vg(box(0.46, 0.46, 0.28)), WALNUT, 0, 1.75, 0);
  put('wood', box(0.56, 0.05, 0.33), WALNUT, 0, 2.005, 0);
  put('wood', box(0.4, 0.05, 0.24), WALNUT, 0, 2.055, 0);
  put('dial', new THREE.CircleGeometry(0.165, 40), 0xffffff, 0, 1.75, 0.142);
  put('metal', torus(0.168, 0.012, 8, 36), BRASS, 0, 1.75, 0.146);
  const pendP = new THREE.Vector3(0, 1.44, 0.01).applyMatrix4(B);

  // a stool
  base(xr + 0.95 * k, level, -2.08, 0.3);
  put('wood', lathe([[0, 0.565], [0.15, 0.565], [0.17, 0.575], [0.172, 0.59], [0.16, 0.6], [0, 0.6]], 22), OAK_D);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    rod('wood', OAK_D, 0.024, 0.019, 0.17 * c, 0, 0.17 * s, 0.1 * c, 0.57, 0.1 * s, 10);
  }
  put('wood', torus(0.143, 0.009, 6, 24), OAK_D, 0, 0.2, 0, Math.PI / 2, 0, 0);

  // a step-ladder, standing open
  base(xr + 1.5 * k, level, -2.85, -0.45);
  for (const s of [-1, 1]) {
    put('wood', vg(box(0.036, 1.745, 0.075)), PINE, s * 0.24, 0.85, 0.19, -0.22, 0, 0);
    put('wood', vg(box(0.03, 1.745, 0.05)), PINE_D, s * 0.22, 0.85, -0.19, 0.22, 0, 0);
    put('metal', box(0.006, 0.02, 0.402), STEEL, s * 0.262, 0.8, 0);
  }
  for (let i = 1; i <= 5; i++) {
    const h = i * 0.29;
    put('wood', box(0.5, 0.026, 0.14), PINE, 0, h, 0.38 * (1 - h / 1.7));
  }
  put('wood', box(0.54, 0.035, 0.24), PINE, 0, 1.715, 0);
  for (const h of [0.45, 1.1]) put('wood', box(0.46, 0.045, 0.02), PINE_D, 0, h, -0.38 * (1 - h / 1.7), 0.22, 0, 0);

  // a barrel of rolled charts
  base(xr + 2.05 * k, level, -2.1, 0);
  put('wood', vg(lathe([[0, 0], [0.2, 0], [0.235, 0.12], [0.255, 0.36], [0.235, 0.6], [0.2, 0.72], [0.18, 0.72],
    [0.21, 0.5], [0.2, 0.3], [0, 0.3]], 26)), OAK_D);
  rod('iron', IRON, 0.226, 0.239, 0, 0.08, 0, 0, 0.12, 0, 26, true);
  rod('iron', IRON, 0.252, 0.256, 0, 0.27, 0, 0, 0.31, 0, 26, true);
  rod('iron', IRON, 0.256, 0.252, 0, 0.41, 0, 0, 0.45, 0, 26, true);
  rod('iron', IRON, 0.24, 0.229, 0, 0.6, 0, 0, 0.64, 0, 26, true);
  const CHARTS = [[-0.06, 0.02, -0.16, 0.05, 1.28, 0xeadfc6], [0.07, -0.03, 0.2, -0.06, 1.18, 0xdccfae],
    [0.0, 0.07, 0.05, 0.12, 1.36, 0xa9bcc6], [-0.02, -0.08, -0.05, -0.14, 1.1, 0xe6d6b4], [0.09, 0.06, 0.3, 0.1, 1.02, 0xcdb98f]];
  for (const [ax, az, tx, tz, ty, col] of CHARTS) {
    rod('matte', col, 0.03, 0.03, ax, 0.31, az, tx, ty, tz, 12);
    const u0 = 0.6, u1 = 0.63, y0 = 0.31;
    rod('matte', 0x8c2f2a, 0.0316, 0.0316, ax + (tx - ax) * u0, y0 + (ty - y0) * u0, az + (tz - az) * u0,
      ax + (tx - ax) * u1, y0 + (ty - y0) * u1, az + (tz - az) * u1, 12);
  }

  // crates
  const crate = (w, h, d, tint, tint2) => {
    put('wood', box(w - 0.03, h - 0.03, d - 0.03), 0x5e3f22, 0, h / 2, 0);
    const sh = h / 4 - 0.012;
    for (let i = 0; i < 4; i++) {
      const y = (i + 0.5) * h / 4;
      put('wood', box(w, sh, 0.016), rnd() < 0.5 ? tint : tint2, 0, y, d / 2 - 0.008);
      put('wood', box(w, sh, 0.016), tint2, 0, y, -d / 2 + 0.008);
      put('wood', box(0.016, sh, d), rnd() < 0.5 ? tint : tint2, w / 2 - 0.008, y, 0);
      put('wood', box(0.016, sh, d), rnd() < 0.5 ? tint : tint2, -w / 2 + 0.008, y, 0);
    }
    for (let j = -1; j <= 1; j++) put('wood', box(w, 0.016, d / 3 - 0.012), rnd() < 0.5 ? tint : tint2, 0, h - 0.008, j * d / 3);
    for (const s of [-1, 1]) put('wood', vg(box(0.05, h, 0.014)), tint, s * (w / 2 - 0.025), h / 2, d / 2 + 0.006);
  };
  base(xr + 2.75 * k, level, -2.75, 0.1);
  sub(0, 0, 0, 0, () => crate(0.72, 0.5, 0.52, PINE, PINE_D));
  sub(0.72, 0, 0.05, -0.15, () => {
    crate(0.56, 0.44, 0.46, PINE_D, 0xa87c48);
    book(0.02, 0.44, 0.02, 0.28, 0.05, 0.2, 0.3, 0x2f4a3a);
    book(0.03, 0.49, 0.02, 0.25, 0.04, 0.19, 0.12, 0x7a5a2a);
  });
  sub(0.05, 0.5, 0, 0.22, () => crate(0.58, 0.4, 0.46, 0xc79a60, PINE_D));

  // a worn oval rug, flat on the floor under the stool and the barrel
  base(0, 0, 0, 0);
  put('rug', new THREE.CircleGeometry(1, 56), 0xffffff, xr + 0.3 + 1.45, level + 0.012, -1.8, -Math.PI / 2, 0, 0, 1.45, 0.82, 1);

  // the pendulum, built about its pivot
  put('pend', box(0.008, 0.78, 0.004), BRASS, 0, -0.39, 0);
  put('pend', new THREE.CylinderGeometry(0.065, 0.065, 0.014, 28), BRASS, 0, -0.78, 0, Math.PI / 2, 0, 0);
  put('pend', sph(0.012, 8, 6), BRASS, 0, 0, 0);

  // ------------------------------------------------------------------ meshes
  const root = new THREE.Group();
  root.name = 'workshop-set';
  const mesh = (key, mat, cast, recv, order = 0) => {
    const list = bins[key];
    if (!list || !list.length) return null;
    const m = new THREE.Mesh(merge(list), mat);
    m.castShadow = cast; m.receiveShadow = recv; m.renderOrder = order;
    return m;
  };
  for (const [key, mat, cast, recv, order] of [
    ['wood', mWood, true, true, 0], ['metal', mMetal, true, true, 0], ['iron', mIron, true, true, 0],
    ['matte', mMatte, true, true, 0], ['dial', mDial, false, true, 0], ['rug', mRug, false, true, 0],
    ['glass', mGlass, false, false, 1], ['glow', mGlow, false, false, 3],
  ]) { const m = mesh(key, mat, cast, recv, order); if (m) root.add(m); }

  const pendG = new THREE.Group();
  pendG.position.copy(pendP); pendG.rotation.y = -0.12;
  const pend = mesh('pend', mMetal, true, false) || new THREE.Object3D();
  pendG.add(pend); root.add(pendG);

  const flameGeo = new THREE.PlaneGeometry(0.05, 0.11); flameGeo.translate(0, 0.055, 0);
  const flame = new THREE.Mesh(flameGeo, mFlame);
  flame.position.copy(flameP); flame.renderOrder = 2;
  root.add(flame);
  const flameX = flameP.x;

  // dust in the window light: a slanting band on the window side, behind the plane
  const N = 110, H = clamp(0.36 * wide, 2.4, 3.8);
  const mx0 = camX - 0.56 * wide, mspanAll = Math.max(0.6, (camX - 0.24 * wide - 0.4) - mx0);
  const slant = 0.3 * mspanAll, mspan = mspanAll - slant, my0 = level + 0.25;
  const mp = new Float32Array(N * 10);
  const motes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mMote, N);
  motes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  motes.frustumCulled = false; motes.renderOrder = 4;
  const arr = motes.instanceMatrix.array;
  for (let i = 0, o = 0, q = 0; i < N; i++, o += 10, q += 16) {
    mp[o] = rnd(); mp[o + 1] = rnd() * H; mp[o + 2] = -1.92 - rnd() * 1.5;
    mp[o + 3] = (rnd() - 0.62) * 0.03; mp[o + 4] = clamp(px * (2.2 + rnd() * 3.4), 0.014, 0.06);
    mp[o + 5] = rnd() * TAU; mp[o + 6] = 0.15 + rnd() * 0.3; mp[o + 7] = rnd() * TAU;
    mp[o + 8] = 0.6 + rnd() * 1.5; mp[o + 9] = 0.06 + rnd() * 0.14;
    for (let j = 0; j < 16; j++) arr[q + j] = 0;
    arr[q] = arr[q + 5] = mp[o + 4]; arr[q + 10] = 1; arr[q + 15] = 1;
    arr[q + 12] = mx0 + mp[o] * mspan; arr[q + 13] = my0 + mp[o + 1]; arr[q + 14] = mp[o + 2];
  }
  root.add(motes);

  scene.add(root);

  // ----------------------------------------------------------------- animate
  return (t, now) => {
    const s = (typeof now === 'number' && isFinite(now) ? now : 0) * 0.001;

    // the lamp: a soft flicker, never a strobe
    const fl = 1 + 0.07 * Math.sin(s * 9.7) + 0.045 * Math.sin(s * 17.3 + 1.1) + 0.03 * Math.sin(s * 31.1 + 2.3);
    flame.scale.set(1 - 0.4 * (fl - 1), fl, 1);
    flame.position.x = flameX + 0.003 * Math.sin(s * 6.1) + 0.002 * Math.sin(s * 13.7);
    mGlow.opacity = 0.3 * (0.85 + 0.6 * (fl - 0.85));
    mGlass.emissiveIntensity = 0.55 * fl;

    // the clock: a seconds pendulum
    pend.rotation.z = 0.08 * Math.sin(s * Math.PI);

    // the dust
    for (let i = 0, o = 0, q = 0; i < N; i++, o += 10, q += 16) {
      let yy = (mp[o + 1] + s * mp[o + 3]) % H; if (yy < 0) yy += H;
      const fade = Math.min(1, yy / 0.35, (H - yy) / 0.35);
      const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(s * mp[o + 8] + mp[o + 7]));
      const sc = mp[o + 4] * tw * fade;
      arr[q] = sc; arr[q + 5] = sc;
      arr[q + 12] = mx0 + mp[o] * mspan + slant * (1 - yy / H) + mp[o + 9] * Math.sin(s * mp[o + 6] + mp[o + 5]);
      arr[q + 13] = my0 + yy;
      arr[q + 14] = mp[o + 2] + 0.5 * mp[o + 9] * Math.cos(s * mp[o + 6] * 0.7 + mp[o + 7]);
    }
    motes.instanceMatrix.needsUpdate = true;
  };
}
