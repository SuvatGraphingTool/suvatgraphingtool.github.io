// The castle: the dropped stone's tower becomes the keep of a small castle in a meadow.
// A curtain wall runs left from behind the keep to a round corner turret with a slate
// cone, then back toward the horizon; a gatehouse with an oak door stands in the wall;
// banners hang on the keep, pennants ripple, ivy climbs the stone, and a hay cart,
// barrels and a well stand in the yard. Crows circle behind the keep's top.
// Everything here is left of the keep or well behind the motion plane.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const lcg = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);

/* ---------- textures (painted once, with their own fixed seeds) ---------- */

function paintStone(c, w, h) {
  const r = lcg(11);
  c.fillStyle = '#6b6252';
  c.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  for (let j = 0; j < rows; j++) {
    const n = 4 + (j % 3);
    const ws = [];
    let sum = 0;
    for (let k = 0; k < n; k++) { const q = 0.7 + r() * 0.8; ws.push(q); sum += q; }
    let x = -r() * w * 0.2;
    for (let k = 0; k < n; k++) {
      const bw = (ws[k] / sum) * w;
      const g = 146 + r() * 50, warm = 10 + r() * 18;
      const col = `rgb(${(g + warm) | 0},${(g + warm * 0.45) | 0},${(g - warm) | 0})`;
      for (let rep = 0; rep < 2; rep++) {
        const xx = x + rep * w, yy = j * rh;
        c.fillStyle = col;
        c.fillRect(xx + 2, yy + 2, bw - 4, rh - 4);
        c.fillStyle = 'rgba(255,246,222,0.13)';
        c.fillRect(xx + 2, yy + 2, bw - 4, 4);
        c.fillStyle = 'rgba(0,0,0,0.18)';
        c.fillRect(xx + 2, yy + rh - 6, bw - 4, 4);
      }
      x += bw;
    }
  }
  for (let k = 0; k < 34; k++) {
    const x = r() * w, y = r() * h, rad = 30 + r() * 100;
    const dark = r() < 0.6, a = 0.08 + r() * 0.12;
    for (let dx = -w; dx <= w; dx += w) {
      for (let dy = -h; dy <= h; dy += h) {
        const gr = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
        gr.addColorStop(0, dark ? `rgba(46,38,26,${a})` : `rgba(255,238,200,${a})`);
        gr.addColorStop(1, dark ? 'rgba(46,38,26,0)' : 'rgba(255,238,200,0)');
        c.fillStyle = gr;
        c.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
      }
    }
  }
}

function paintSlate(c, w, h) {
  const r = lcg(23);
  c.fillStyle = '#232a33';
  c.fillRect(0, 0, w, h);
  const rows = 8, cols = 8, rh = h / rows, cw = w / cols;
  for (let j = 0; j < rows; j++) {
    for (let k = -1; k < cols; k++) {
      const x = (k + (j % 2) * 0.5) * cw;
      const g = 58 + r() * 40;
      c.fillStyle = `rgb(${(g * 0.84) | 0},${(g * 0.95) | 0},${(g * 1.14) | 0})`;
      c.fillRect(x + 1, j * rh + 1, cw - 2, rh - 2);
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.fillRect(x + 1, j * rh + 1, cw - 2, 4);
      c.fillStyle = 'rgba(255,255,255,0.08)';
      c.fillRect(x + 1, j * rh + rh - 5, cw - 2, 3);
    }
  }
}

function paintWood(c, w, h) {
  const r = lcg(37);
  const n = 8, pw = w / n;
  for (let k = 0; k < n; k++) {
    const g = 0.8 + r() * 0.4;
    c.fillStyle = `rgb(${(104 * g) | 0},${(72 * g) | 0},${(44 * g) | 0})`;
    c.fillRect(k * pw, 0, pw, h);
    c.fillStyle = 'rgba(30,18,8,0.55)';
    c.fillRect(k * pw, 0, 2, h);
    for (let q = 0; q < 7; q++) {
      c.fillStyle = r() < 0.5 ? 'rgba(40,24,10,0.22)' : 'rgba(210,170,120,0.12)';
      c.fillRect(k * pw + 3 + r() * (pw - 6), 0, 1.5, h);
    }
  }
}

function paintDoor(c, w, h) {
  const r = lcg(41);
  const n = 6, pw = w / n;
  for (let k = 0; k < n; k++) {
    const g = 0.8 + r() * 0.35;
    c.fillStyle = `rgb(${(76 * g) | 0},${(50 * g) | 0},${(30 * g) | 0})`;
    c.fillRect(k * pw, 0, pw, h);
    c.fillStyle = 'rgba(12,7,3,0.7)';
    c.fillRect(k * pw, 0, 3, h);
  }
  c.fillStyle = 'rgba(8,5,2,0.9)';
  c.fillRect(w / 2 - 3, 0, 6, h);
  for (let b = 0; b < 3; b++) {
    const y = h * (0.2 + b * 0.3);
    c.fillStyle = '#191715';
    c.fillRect(0, y - 12, w, 24);
    c.fillStyle = '#6f6a62';
    for (let k = 0; k < 8; k++) {
      c.beginPath();
      c.arc((k + 0.5) * (w / 8), y, 4, 0, TAU);
      c.fill();
    }
  }
  c.strokeStyle = '#8a8378';
  c.lineWidth = 5;
  for (let sgn = -1; sgn <= 1; sgn += 2) {
    c.beginPath();
    c.arc(w / 2 + sgn * 26, h * 0.6, 12, 0, TAU);
    c.stroke();
  }
}

function paintBanner(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#ad222c');
  g.addColorStop(1, '#7c1521');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(0,0,0,0.13)';
  c.fillRect(w / 2, 0, w / 2, h);
  const gold = '#ecbd45';
  c.fillStyle = gold;
  c.fillRect(0, 0, w, h * 0.05);
  c.fillRect(0, 0, w * 0.065, h);
  c.fillRect(w * 0.935, 0, w * 0.065, h);
  const cx = w / 2, cy = h * 0.23, r0 = w * 0.19;
  c.beginPath();
  c.arc(cx, cy, r0, 0, TAU);
  c.fill();
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    c.beginPath();
    c.moveTo(cx + Math.cos(a - 0.14) * r0 * 1.12, cy + Math.sin(a - 0.14) * r0 * 1.12);
    c.lineTo(cx + Math.cos(a) * r0 * 1.8, cy + Math.sin(a) * r0 * 1.8);
    c.lineTo(cx + Math.cos(a + 0.14) * r0 * 1.12, cy + Math.sin(a + 0.14) * r0 * 1.12);
    c.fill();
  }
  c.strokeStyle = gold;
  c.lineWidth = w * 0.1;
  c.lineJoin = 'miter';
  for (let k = 0; k < 3; k++) {
    const y = h * (0.47 + k * 0.115);
    c.beginPath();
    c.moveTo(w * 0.06, y + h * 0.065);
    c.lineTo(w / 2, y);
    c.lineTo(w * 0.94, y + h * 0.065);
    c.stroke();
  }
  c.lineWidth = w * 0.06;
  c.beginPath();
  c.moveTo(0, h);
  c.lineTo(w / 2, h * 0.875);
  c.lineTo(w, h);
  c.stroke();
  c.globalCompositeOperation = 'destination-out';
  c.beginPath();
  c.moveTo(w * 0.05, h + 2);
  c.lineTo(w / 2, h * 0.895);
  c.lineTo(w * 0.95, h + 2);
  c.closePath();
  c.fill();
  c.globalCompositeOperation = 'source-over';
}

function paintIvy(c, w, h) {
  const r = lcg(53);
  c.clearRect(0, 0, w, h);
  c.strokeStyle = '#3a2a18';
  c.lineWidth = 3;
  for (let k = 0; k < 6; k++) {
    let x = w / 2 + (r() - 0.5) * w * 0.4, y = h;
    c.beginPath();
    c.moveTo(x, y);
    const top = h * (0.08 + r() * 0.4);
    while (y > top) {
      x = clamp(x + (r() - 0.5) * 30, 20, w - 20);
      y -= 14 + r() * 14;
      c.lineTo(x, y);
    }
    c.stroke();
  }
  const greens = ['#27491c', '#31601f', '#3f7426', '#4d8430', '#1f3a17', '#5f8f2f', '#2c5420'];
  for (let i = 0; i < 520; i++) {
    const v = Math.pow(r(), 1.5);
    const y = h - 8 - v * (h - 26);
    const half = (w * 0.45) * (1 - 0.72 * v);
    const x = clamp(w / 2 + (r() * 2 - 1) * half + Math.sin(v * 7 + i * 0.01) * 16 * v, 14, w - 14);
    const sz = 6 + r() * 8;
    c.fillStyle = r() < 0.06 ? '#8a4b22' : greens[(r() * greens.length) | 0];
    c.beginPath();
    c.ellipse(x, y, sz, sz * 0.62, r() * Math.PI, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(190,225,120,0.22)';
    c.beginPath();
    c.ellipse(x - sz * 0.2, y - sz * 0.2, sz * 0.4, sz * 0.22, 0.6, 0, TAU);
    c.fill();
  }
}

function paintHay(c, w, h) {
  const r = lcg(61);
  c.fillStyle = '#c29c40';
  c.fillRect(0, 0, w, h);
  const cols = ['#e6c86a', '#a7832e', '#d8b452', '#f0d98a', '#8f6d24'];
  c.lineWidth = 1.5;
  for (let i = 0; i < 700; i++) {
    const x = r() * w, y = r() * h, a = (r() - 0.5) * 1.4, l = 7 + r() * 14;
    c.strokeStyle = cols[(r() * cols.length) | 0];
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    c.stroke();
  }
}

function paintDirt(c, w, h) {
  const r = lcg(71);
  c.clearRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    const rad = 16 + r() * 44;
    const x = clamp(w / 2 + (r() + r() - 1) * w * 0.46, rad + 2, w - rad - 2);
    const y = clamp(h / 2 + (r() + r() - 1) * h * 0.42, rad + 2, h - rad - 2);
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    const t = r();
    g.addColorStop(0, t < 0.7 ? 'rgba(132,106,72,0.34)' : 'rgba(96,78,52,0.3)');
    g.addColorStop(1, 'rgba(120,98,66,0)');
    c.fillStyle = g;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

/* ---------- the set ---------- */

function build(ctx, THREE, group) {
  const { f, tex } = ctx;
  const noop = () => {};
  const props = (f && f.scene && Array.isArray(f.scene.props)) ? f.scene.props : [];
  const p = props.find((q) => q && q.kind === 'tower');
  if (!p || !(p.h > 0) || !Number.isFinite(p.x)) return noop;

  const wide = ctx.wide > 0 ? ctx.wide : 100;
  const D = ctx.D > 0 ? ctx.D : 1.25 * wide;
  const ppx = ctx.px > 0 ? ctx.px : wide / 1200;
  const y0 = Number.isFinite(ctx.level) ? ctx.level : 0;
  const R = typeof ctx.rnd === 'function' ? ctx.rnd : lcg(7);
  const T = (name, w, h, paint) => (typeof tex === 'function' ? tex(name, w, h, paint, true) : null);
  const tMax = f && f.tMax > 0 ? f.tMax : 0;

  /* --- measures, all from the tower --- */
  const ww = Math.max(26 * ppx, p.w || 0);
  const H = p.h;
  const xL = p.x - ww;                                        // the keep's left face
  const wh = Math.min(Math.max(6, 0.29 * H), Math.max(3, 0.8 * H));   // curtain wall height
  const s = clamp(wh / 9, 1, 1.8);                            // yard props: real size, a little larger by a big castle
  const tw = clamp(0.16 * wh, 1.4, 3.6);                      // wall thickness
  const yard = 2.8 * s + 0.9;                                 // the strip between the plane and the wall
  const zF = -Math.max(1.7 + yard, ww / 2 - 0.1);             // front face of the wall
  const tr = clamp(0.55 * ww, 1.8, Math.max(1.8, 0.4 * wh));  // turret radius
  const La = Math.max(4.5 * ww, 3.2 * wh, Math.min(0.9 * H + ww, 0.42 * wide));
  const Lb = 0.75 * La;
  const xT = xL - La;
  const zT = Math.min(zF - tw / 2, -(1.7 + 1.36 * tr));
  const th = Math.max(Math.min(1.5 * wh, 0.6 * H), 1.15 * wh);
  const ph = clamp(0.16 * wh, 0.9, 2.4);                      // parapet height
  const mw = ph;                                              // merlon width
  const pt = 0.3 * tw;                                        // parapet thickness
  const o = 0.12 * tw;                                        // corbel overhang
  const tile = clamp(0.7 * wh, 4, 14);                        // metres per stone tile (eight courses)
  const eps = clamp(0.0005 * D, 0.06, 0.25);
  const yW = y0 + wh;

  const gw = clamp(0.95 * wh, 4, 0.24 * La);                  // gatehouse
  const gh = 1.32 * wh;
  const gd = 1.6 * tw;
  const xG = xL - 0.5 * La;
  const zGf = zF + 0.3 * tw;
  const dw = Math.min(0.42 * wh, 0.5 * gw);
  const dh0 = 0.75 * dw;
  const dk = 0.12 * dw;
  const doorTop = dh0 + dw / 2;

  /* --- a small geometry merger: one mesh per material --- */
  const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const _p = new THREE.Vector3(), _s = new THREE.Vector3();
  const bucket = () => ({ p: [], n: [], u: [], i: [] });
  const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
  const put = (b, g, m, til = 0, su = 1, sv = 1) => {
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, idx = g.index;
    const base = b.p.length / 3;
    _nm.getNormalMatrix(m);
    for (let k = 0; k < pos.count; k++) {
      _v.fromBufferAttribute(pos, k).applyMatrix4(m);
      _n.fromBufferAttribute(nor, k).applyMatrix3(_nm).normalize();
      b.p.push(_v.x, _v.y, _v.z);
      b.n.push(_n.x, _n.y, _n.z);
      if (til > 0) {
        const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
        if (ay >= ax && ay >= az) b.u.push(_v.x / til, _v.z / til);
        else if (ax > az) b.u.push(_v.z / til, _v.y / til);
        else b.u.push(_v.x / til, _v.y / til);
      } else {
        b.u.push(uv ? uv.getX(k) * su : 0, uv ? uv.getY(k) * sv : 0);
      }
    }
    if (idx) for (let k = 0; k < idx.count; k++) b.i.push(base + idx.getX(k));
    else for (let k = 0; k < pos.count; k++) b.i.push(base + k);
    g.dispose();
  };
  const box = (b, x, y, z, sx, sy, sz, til = 0, rx = 0, ry = 0, rz = 0) =>
    put(b, new THREE.BoxGeometry(sx, sy, sz), at(x, y, z, rx, ry, rz), til);
  const cyl = (b, x, y, z, rt, rb, h, seg, open, su = 1, sv = 1, rx = 0, rz = 0) =>
    put(b, new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), at(x, y, z, rx, 0, rz), 0, su, sv);
  const bake = (b, mat, cast = true, recv = true) => {
    if (!b.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    g.setIndex(b.i);
    const mesh = new THREE.Mesh(g, mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = recv;
    group.add(mesh);
    return mesh;
  };

  const S = bucket(), TR = bucket(), SL = bucket(), W = bucket(), DK = bucket(), HY = bucket(), GL = bucket(), DR = bucket();

  /* --- curtain wall, leg A: from behind the keep away to the left --- */
  const xR = p.x - 0.55 * ww;
  box(S, (xT + xR) / 2, y0 + wh / 2 - 0.2, zF - tw / 2, xR - xT, wh + 0.4, tw, tile);
  if (-ww / 2 - zF > 0.3) {                                   // join the keep to the wall behind it
    const za = zF - 0.1, zb = -ww / 2 + 0.1;
    box(S, p.x - 0.7 * ww, y0 + 0.48 * wh - 0.2, (za + zb) / 2, 0.5 * ww, 0.96 * wh + 0.4, zb - za, tile);
  }
  const xm = (xT + xL) / 2, lx = xL - xT;
  box(S, xm, yW - 0.05 * wh, zF + (o - 0.1) / 2, lx, 0.07 * wh, o + 0.1, tile);       // corbel course
  box(S, xm, yW + 0.2 * ph, zF + o - pt / 2, lx, 0.4 * ph, pt, tile);                 // parapet
  box(S, xm, yW + 0.25 * ph, zF - tw + pt / 2, lx, 0.5 * ph, pt, tile);               // rear parapet
  const nA = Math.max(0, Math.floor((lx - 1.3 * tr) / (2 * mw)));
  for (let k = 0; k < nA && k < 400; k++) {
    const x = xL - (k + 0.6) * 2 * mw;
    if (Math.abs(x - xG) < gw / 2 + 0.6 * mw) continue;
    box(S, x, yW + 0.7 * ph, zF + o - pt / 2, mw, 0.6 * ph, pt, tile);
  }

  /* --- leg B: from the corner turret back toward the horizon --- */
  box(S, xT, y0 + wh / 2 - 0.2, zT - Lb / 2, tw, wh + 0.4, Lb, tile);
  box(S, xT + tw / 2 + o - pt / 2, yW + 0.2 * ph, zT - Lb / 2, pt, 0.4 * ph, Lb, tile);
  box(S, xT - tw / 2 + pt / 2, yW + 0.25 * ph, zT - Lb / 2, pt, 0.5 * ph, Lb, tile);
  const nB = Math.max(0, Math.floor((Lb - 1.3 * tr) / (2 * mw)));
  for (let k = 0; k < nB && k < 400; k++) {
    box(S, xT + tw / 2 + o - pt / 2, yW + 0.7 * ph, zT - 1.3 * tr - (k + 0.5) * 2 * mw, pt, 0.6 * ph, mw, tile);
  }
  box(S, xT, y0 + 0.625 * wh - 0.2, zT - Lb, 1.7 * tw, 1.25 * wh + 0.4, 1.7 * tw, tile);   // end bastion

  /* --- gatehouse --- */
  box(S, xG, y0 + gh / 2 - 0.2, zGf - gd / 2, gw, gh + 0.4, gd, tile);
  for (let sg = -1; sg <= 1; sg += 2) {
    box(S, xG + sg * 0.43 * gw, y0 + gh / 2 - 0.2, zGf + 0.09 * tw - 0.05, 0.14 * gw, gh + 0.4, 0.18 * tw + 0.1, tile);
  }
  const zSlabF = zGf + 0.2 * tw;
  box(S, xG, y0 + gh + 0.15 * ph, zGf - gd / 2 + 0.05 * tw, 1.06 * gw, 0.3 * ph, gd + 0.3 * tw, tile);
  const mg = (1.06 * gw) / 7;
  for (let i = 0; i < 7; i += 2) {
    box(S, xG - 0.53 * gw + (i + 0.5) * mg, y0 + gh + 0.65 * ph, zSlabF - pt / 2, mg, 0.7 * ph, pt, tile);
  }
  const arch = (w, hs) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(w, 0);
    sh.lineTo(w, hs);
    sh.absarc(w / 2, hs, w / 2, 0, Math.PI, false);
    sh.lineTo(0, 0);
    return sh;
  };
  put(TR, new THREE.ShapeGeometry(arch(dw + 2 * dk, dh0), 12), at(xG - dw / 2 - dk, y0, zGf + eps));
  put(DR, new THREE.ShapeGeometry(arch(dw, dh0), 12), at(xG - dw / 2, y0, zGf + 2 * eps), 0, 1 / dw, 1 / doorTop);
  const yWin = y0 + doorTop + dk + (gh - doorTop - dk) * 0.5;
  box(DK, xG, yWin, zGf, 0.17 * gw, 0.2 * wh, 2 * eps);
  box(GL, xG, yWin, zGf, 0.1 * gw, 0.15 * wh, 4 * eps);

  /* --- the corner turret and its slate cone --- */
  const dh = 0.1 * th, rh = 2.1 * tr, ch = 0.12 * th;
  const su = Math.max(2, Math.round((TAU * tr) / tile));
  cyl(S, xT, y0 + th / 2 - 0.2, zT, 0.96 * tr, 1.05 * tr, th + 0.4, 28, true, su, th / tile);
  cyl(S, xT, y0 + th - ch / 2, zT, 1.18 * tr, 0.97 * tr, ch, 28, true, su, ch / tile);
  cyl(S, xT, y0 + th + dh / 2, zT, 1.18 * tr, 1.18 * tr, dh, 28, false, su, dh / tile);
  put(SL, new THREE.ConeGeometry(1.32 * tr, rh, 28, 1, false), at(xT, y0 + th + dh + rh / 2, zT), 0, 3, 2);
  const yApex = y0 + th + dh + rh;
  const polH = 1.5 * tr, pr = Math.max(0.07, 0.035 * tr);
  cyl(W, xT, yApex + polH / 2 - 0.15 * rh, zT, pr, pr, polH + 0.3 * rh, 6, false);
  const slit = (b, ang, y, w, h, d, rad) =>
    box(b, xT + Math.sin(ang) * rad, y, zT + Math.cos(ang) * rad, w, h, d, 0, 0, ang, 0);
  slit(DK, 0.3, y0 + 0.42 * th, 0.16 * tr, 0.55 * tr, 0.14 * tr, 1.0 * tr);
  slit(DK, -0.35, y0 + 0.74 * th, 0.3 * tr, 0.46 * tr, 0.12 * tr, 0.99 * tr);
  slit(GL, -0.35, y0 + 0.74 * th, 0.19 * tr, 0.35 * tr, 0.16 * tr, 1.0 * tr);
  const pol2 = 0.55 * gw, pr2 = Math.max(0.06, 0.012 * gw);
  cyl(W, xG, y0 + gh + pol2 / 2, zGf - gd / 2, pr2, pr2, pol2, 6, false);

  /* --- the yard: a well, barrels, a hay cart --- */
  const zY = zF + 0.5 * yard;
  const wx = xL - 0.3 * La, rw = 0.85 * s;
  cyl(S, wx, y0 + 0.4 * s, zY, rw, 1.05 * rw, 0.8 * s, 16, false, 2, 0.25);
  cyl(DK, wx, y0 + 0.8 * s + 0.03, zY, 0.78 * rw, 0.78 * rw, 0.04, 16, false);
  for (let sg = -1; sg <= 1; sg += 2) box(W, wx + sg * 0.9 * rw, y0 + 1.1 * s, zY, 0.14 * s, 2.2 * s, 0.14 * s, 1.5 * s);
  cyl(W, wx, y0 + 1.55 * s, zY, 0.08 * s, 0.08 * s, 1.9 * rw, 8, false, 1, 1, 0, Math.PI / 2);
  cyl(W, wx + 0.1 * s, y0 + 1.05 * s, zY, 0.17 * s, 0.14 * s, 0.3 * s, 8, false);
  for (let sg = -1; sg <= 1; sg += 2) {
    box(SL, wx, y0 + 2.35 * s, zY + sg * 0.38 * s, 2.5 * rw, 0.07 * s, 0.95 * s, 1.6 * s, sg * 0.62, 0, 0);
  }

  const V2 = (x, y) => new THREE.Vector2(x, y);
  const barrel = (x, y, z, ry) => {
    put(W, new THREE.LatheGeometry([V2(0.001, 0), V2(0.3, 0), V2(0.37, 0.25), V2(0.385, 0.5), V2(0.37, 0.75), V2(0.3, 1), V2(0.001, 1)], 12),
      at(x, y, z, 0, ry, 0, s, s, s), 0, 3, 1);
    cyl(DK, x, y + 0.2 * s, z, 0.368 * s, 0.36 * s, 0.07 * s, 12, true);
    cyl(DK, x, y + 0.8 * s, z, 0.36 * s, 0.368 * s, 0.07 * s, 12, true);
  };
  const bx0 = xL - 0.13 * La, zb = zF + 0.42 * s + 0.15;
  barrel(bx0, y0, zb, 0.3);
  barrel(bx0 - 0.85 * s, y0, zb + 0.1 * s, 1.4);
  barrel(bx0 - 0.4 * s, y0, zb + 0.78 * s, 2.2);
  barrel(bx0 - 0.42 * s, y0 + s, zb + 0.05 * s, 0.9);

  const cx = xL - 0.75 * La, cz = zY, wt = 1.5 * s;
  box(W, cx, y0 + 0.85 * s, cz, 3.0 * s, 0.14 * s, 1.5 * s, wt);
  for (let sg = -1; sg <= 1; sg += 2) {
    box(W, cx, y0 + 1.15 * s, cz + sg * 0.72 * s, 3.0 * s, 0.5 * s, 0.07 * s, wt);
    box(W, cx + sg * 1.47 * s, y0 + 1.15 * s, cz, 0.07 * s, 0.5 * s, 1.5 * s, wt);
    box(W, cx + sg * 0.95 * s, y0 + 0.55 * s, cz, 0.09 * s, 0.09 * s, 1.75 * s, wt);
    box(W, cx + 2.25 * s, y0 + 0.66 * s, cz + sg * 0.5 * s, 1.7 * s, 0.07 * s, 0.07 * s, wt, 0, 0, -0.2);
    for (let sx = -1; sx <= 1; sx += 2) {
      const hx = cx + sx * 0.95 * s, hz = cz + sg * 0.86 * s;
      put(W, new THREE.TorusGeometry(0.5 * s, 0.065 * s, 6, 18), at(hx, y0 + 0.565 * s, hz), 0, 4, 1);
      for (let k = 0; k < 3; k++) box(W, hx, y0 + 0.565 * s, hz, 1.0 * s, 0.06 * s, 0.05 * s, 0, 0, 0, (k * Math.PI) / 3);
      cyl(DK, hx, y0 + 0.565 * s, hz, 0.1 * s, 0.1 * s, 0.18 * s, 8, false, 1, 1, Math.PI / 2, 0);
    }
  }
  put(HY, new THREE.SphereGeometry(1, 14, 10), at(cx + 0.15 * s, y0 + 1.3 * s, cz, 0, 0, 0, 1.5 * s, 0.82 * s, 0.8 * s), 0, 3, 2);
  put(HY, new THREE.SphereGeometry(1, 12, 8), at(cx - 0.75 * s, y0 + 1.5 * s, cz + 0.1 * s, 0, 0.4, 0, 0.9 * s, 0.6 * s, 0.7 * s), 0, 2, 2);
  put(HY, new THREE.SphereGeometry(1, 12, 8), at(cx - 2.3 * s, y0 + 0.05 * s, cz + 0.2 * s, 0, 0, 0, 0.9 * s, 0.5 * s, 0.75 * s), 0, 2, 2);

  /* --- banners on the keep: the front face and the left face --- */
  const bw = 0.34 * ww;
  const bl = Math.max(1.5 * bw, Math.min(clamp(0.3 * H, 3.2 * bw, 7 * bw), 0.88 * H - wh));
  const by = y0 + 0.93 * H;
  const zBan = ww / 2 + 0.05, xBanL = xL - 0.05;
  const rod = Math.max(0.12, 0.05 * bw);
  box(W, p.x - 0.5 * ww, by, zBan + rod / 2, 1.15 * bw, rod, rod);
  box(W, xBanL - rod / 2, by, 0, rod, rod, 1.15 * bw);

  /* --- materials and the merged meshes --- */
  const stoneMat = new THREE.MeshStandardMaterial({ map: T('castle-stone', 512, 512, paintStone), color: 0xffffff, roughness: 0.93, metalness: 0 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd9ccae, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const slateMat = new THREE.MeshStandardMaterial({ map: T('castle-slate', 256, 256, paintSlate), color: 0xffffff, roughness: 0.55, metalness: 0.12 });
  const woodMat = new THREE.MeshStandardMaterial({ map: T('castle-wood', 256, 256, paintWood), color: 0xffffff, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x17130f, roughness: 0.95, metalness: 0.1 });
  const hayMat = new THREE.MeshStandardMaterial({ map: T('castle-hay', 128, 128, paintHay), color: 0xffffff, roughness: 1, metalness: 0 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0x3a1c06, emissive: 0xffa742, emissiveIntensity: 1.6, roughness: 0.6 });
  const doorMat = new THREE.MeshStandardMaterial({ map: T('castle-door', 256, 384, paintDoor), color: 0xffffff, roughness: 0.8, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  bake(S, stoneMat);
  bake(TR, trimMat, false, true);
  bake(SL, slateMat);
  bake(W, woodMat);
  bake(DK, darkMat, false, false);
  bake(HY, hayMat);
  bake(GL, glowMat, false, false);
  bake(DR, doorMat, false, true);

  /* --- worn earth in the yard, flat on the grass --- */
  const dirtTex = T('castle-dirt', 256, 256, paintDirt);
  if (dirtTex) {
    const dd = Math.max(1, -0.7 - zF);
    const dg = new THREE.PlaneGeometry(La * 0.98, dd);
    dg.rotateX(-Math.PI / 2);
    const dirt = new THREE.Mesh(dg, new THREE.MeshStandardMaterial({
      map: dirtTex, transparent: true, depthWrite: false, roughness: 1, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }));
    dirt.position.set(xL - La * 0.5, y0 + 0.03, zF + dd / 2);
    dirt.receiveShadow = true;
    dirt.renderOrder = 1;
    group.add(dirt);
  }

  /* --- ivy on the stone --- */
  const dummy = new THREE.Object3D();
  const ivyTex = T('castle-ivy', 256, 256, paintIvy);
  if (ivyTex) {
    const ig = new THREE.PlaneGeometry(1, 1);
    ig.translate(0, 0.5, 0);
    const ivyMat = new THREE.MeshStandardMaterial({
      map: ivyTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const tiw = 0.78 * ww;
    const patches = [
      [xL - 0.45 * wh, zF + eps, 0.9 * wh, 0.85 * wh, 1],
      [xL - 0.8 * La, zF + eps, 0.62 * wh, 0.74 * wh, -1],
      [p.x - 0.6 * ww, ww / 2 + eps, tiw, clamp(0.24 * H, 1.1 * tiw, 1.75 * tiw), 1],
      [xT + 0.12 * tr, zT + 1.06 * tr + eps, 1.15 * tr, 0.55 * th, -1],
    ];
    const ivy = new THREE.InstancedMesh(ig, ivyMat, patches.length);
    for (let k = 0; k < patches.length; k++) {
      const q = patches[k];
      dummy.position.set(q[0], y0, q[1]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(q[2] * q[4], q[3], 1);
      dummy.updateMatrix();
      ivy.setMatrixAt(k, dummy.matrix);
    }
    ivy.instanceMatrix.needsUpdate = true;
    ivy.receiveShadow = true;
    ivy.frustumCulled = false;
    group.add(ivy);
  }

  /* --- the banners' cloth: one geometry, swayed each frame --- */
  const BC = 4, BR = 12, bPer = (BC + 1) * (BR + 1);
  const bPos = new Float32Array(2 * bPer * 3), bNor = new Float32Array(2 * bPer * 3), bUv = new Float32Array(2 * bPer * 2);
  const bIdx = [];
  for (let j = 0; j < 2; j++) {
    for (let r = 0; r <= BR; r++) {
      for (let c = 0; c <= BC; c++) {
        const k = j * bPer + r * (BC + 1) + c;
        bUv[k * 2] = c / BC;
        bUv[k * 2 + 1] = 1 - r / BR;
        bNor[k * 3] = j === 0 ? 0 : -1;
        bNor[k * 3 + 1] = 0;
        bNor[k * 3 + 2] = j === 0 ? 1 : 0;
        if (r < BR && c < BC) {
          const a = k, b = k + 1, c2 = k + BC + 1, d = c2 + 1;
          bIdx.push(a, c2, b, b, c2, d);
        }
      }
    }
  }
  const bGeo = new THREE.BufferGeometry();
  const bPosAttr = new THREE.BufferAttribute(bPos, 3);
  bPosAttr.setUsage(THREE.DynamicDrawUsage);
  bGeo.setAttribute('position', bPosAttr);
  bGeo.setAttribute('normal', new THREE.BufferAttribute(bNor, 3));
  bGeo.setAttribute('uv', new THREE.BufferAttribute(bUv, 2));
  bGeo.setIndex(bIdx);
  const bannerTex = T('castle-banner', 256, 1024, paintBanner);
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex, color: bannerTex ? 0xffffff : 0xa3202a, alphaTest: bannerTex ? 0.5 : 0, side: THREE.DoubleSide,
    roughness: 0.82, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const banners = new THREE.Mesh(bGeo, bannerMat);
  banners.frustumCulled = false;
  banners.receiveShadow = true;
  group.add(banners);
  const bAmp = 0.12 * bw, bxc = p.x - 0.5 * ww;
  const swayBanners = (now) => {
    let k = 0;
    for (let j = 0; j < 2; j++) {
      for (let r = 0; r <= BR; r++) {
        const fr = r / BR, y = by - fr * bl;
        for (let c = 0; c <= BC; c++) {
          const sw = 0.02 + bAmp * fr * (0.55 + 0.45 * Math.sin(now * 0.0012 + r * 0.5 + c * 0.35 + j * 1.9));
          const across = (c / BC - 0.5) * bw;
          if (j === 0) { bPos[k] = bxc + across; bPos[k + 1] = y; bPos[k + 2] = zBan + sw; }
          else { bPos[k] = xBanL - sw; bPos[k + 1] = y; bPos[k + 2] = across; }
          k += 3;
        }
      }
    }
    bPosAttr.needsUpdate = true;
  };

  /* --- pennants: turret apex and gatehouse, rippling in the wind --- */
  const PN = 12, pPer = (PN + 1) * 2;
  const pens = [
    { x: xT, y: yApex + polH, z: zT, L: 1.9 * tr, hh: 0.32 * tr, a: 0.2 * tr, sp: 1, ph: 0 },
    { x: xG, y: y0 + gh + pol2, z: zGf - gd / 2, L: 0.5 * gw, hh: 0.09 * gw, a: 0.055 * gw, sp: 1.2, ph: 2.1 },
  ];
  const pPos = new Float32Array(pens.length * pPer * 3), pNor = new Float32Array(pens.length * pPer * 3), pCol = new Float32Array(pens.length * pPer * 3);
  const pIdx = [];
  const cA = new THREE.Color(0xb3202b), cB = new THREE.Color(0xedb93e);
  for (let j = 0; j < pens.length; j++) {
    for (let i = 0; i <= PN; i++) {
      const col = ((i / PN) > 0.62) === (j === 0) ? cB : cA;
      for (let e = 0; e < 2; e++) {
        const k = (j * pPer + i * 2 + e) * 3;
        pCol[k] = col.r; pCol[k + 1] = col.g; pCol[k + 2] = col.b;
      }
      if (i < PN) {
        const a = j * pPer + i * 2;
        pIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  }
  const pGeo = new THREE.BufferGeometry();
  const pPosAttr = new THREE.BufferAttribute(pPos, 3), pNorAttr = new THREE.BufferAttribute(pNor, 3);
  pPosAttr.setUsage(THREE.DynamicDrawUsage);
  pNorAttr.setUsage(THREE.DynamicDrawUsage);
  pGeo.setAttribute('position', pPosAttr);
  pGeo.setAttribute('normal', pNorAttr);
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  pGeo.setIndex(pIdx);
  const pennants = new THREE.Mesh(pGeo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, metalness: 0 }));
  pennants.frustumCulled = false;
  pennants.castShadow = true;
  group.add(pennants);
  const ripple = (now) => {
    let k = 0;
    for (let j = 0; j < pens.length; j++) {
      const q = pens[j];
      for (let i = 0; i <= PN; i++) {
        const u = i / PN;
        const a = u * 6.2 - now * 0.0052 * q.sp + q.ph;
        const dz = q.a * u * (Math.sin(a) + 0.35 * Math.sin(a * 2.1 + 1.3));
        const slope = (q.a * u * 6.2 * Math.cos(a)) / q.L;
        const il = 1 / Math.hypot(slope, 1);
        const x = q.x - q.L * u * (0.96 + 0.04 * Math.cos(a));
        const yc = q.y - q.hh - 0.2 * q.L * u * u + 0.05 * q.L * u * Math.sin(a * 0.5);
        const hh = q.hh * (1 - 0.92 * u);
        for (let e = 0; e < 2; e++) {
          pPos[k] = x; pPos[k + 1] = yc + (e === 0 ? hh : -hh); pPos[k + 2] = q.z + dz;
          pNor[k] = slope * il; pNor[k + 1] = 0; pNor[k + 2] = il;
          k += 3;
        }
      }
    }
    pPosAttr.needsUpdate = true;
    pNorAttr.needsUpdate = true;
  };

  /* --- crows, circling behind the keep's top --- */
  const NC = 5;
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([
    0.30, 0, 0, -0.34, 0, 0, 0.02, 0, 0.07,
    0.14, 0, 0.05, -0.12, 0, 0.05, 0.06, 0, 0.30,
    -0.12, 0, 0.05, -0.10, 0, 0.32, 0.06, 0, 0.30,
    0.06, 0, 0.30, -0.10, 0, 0.32, -0.16, 0, 0.52,
  ], 3));
  wing.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(36).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const crows = new THREE.InstancedMesh(wing, new THREE.MeshStandardMaterial({ color: 0x15151b, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }), NC * 2);
  crows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  crows.frustumCulled = false;
  group.add(crows);
  const Rc = Math.max(1.6 * ww, 0.14 * H, 6);
  const ccx = p.x - 0.5 * ww - 0.5 * Rc, ccz = -(ww + Rc + 1.5);
  const span = Math.max(1.1, 10 * ppx);
  const crow = [];
  for (let i = 0; i < NC; i++) {
    crow.push({
      r: Rc * (0.7 + 0.45 * R()), y: y0 + H * (0.97 + 0.17 * R()), a: R() * TAU,
      sp: (0.75 + 0.5 * R()) * (i % 2 ? -1 : 1), fl: 0.8 + 0.4 * R(),
    });
  }
  const fly = (t, now) => {
    const lift = tMax > 0 ? clamp((t - (tMax - 0.4)) / 0.4, 0, 1) : 0;      // they lift as the stone lands
    const e = lift * lift * (3 - 2 * lift);
    dummy.rotation.order = 'YXZ';
    for (let i = 0; i < NC; i++) {
      const q = crow[i], d = q.sp < 0 ? -1 : 1;
      const a = q.a + now * 0.00022 * q.sp;
      const r = q.r * (1 + 0.12 * e);
      const ca = Math.cos(a), sa = Math.sin(a);
      const x = ccx + r * ca, z = ccz + 0.7 * r * sa;
      const y = q.y + 0.04 * H * e + 0.5 * Math.sin(now * 0.0007 + i * 1.3);
      const yaw = Math.atan2(-d * 0.7 * ca, -d * sa);
      const beat = 0.5 + 0.5 * Math.sin(now * 0.0006 * q.fl + i * 2.1);
      const flap = 0.22 + (0.12 + 0.4 * beat + 0.3 * e) * Math.sin(now * 0.009 * q.fl + i * 1.7);
      const roll = 0.22 * d;
      dummy.position.set(x, y, z);
      dummy.rotation.set(roll - flap, yaw, 0);
      dummy.scale.set(span, span, span);
      dummy.updateMatrix();
      crows.setMatrixAt(i * 2, dummy.matrix);
      dummy.rotation.set(roll + flap, yaw, 0);
      dummy.scale.set(span, span, -span);
      dummy.updateMatrix();
      crows.setMatrixAt(i * 2 + 1, dummy.matrix);
    }
    crows.instanceMatrix.needsUpdate = true;
  };

  swayBanners(0);
  ripple(0);
  fly(0, 0);

  return (t, now) => {
    swayBanners(now);
    ripple(now);
    fly(t, now);
    glowMat.emissiveIntensity = 1.5 + 0.18 * Math.sin(now * 0.0031) + 0.1 * Math.sin(now * 0.0113 + 1.7);
  };
}

export function dress(ctx) {
  const noop = () => {};
  if (!ctx || !ctx.THREE || !ctx.scene) return noop;
  const { THREE, scene } = ctx;
  const group = new THREE.Group();
  group.name = 'castle-set';
  let anim = noop;
  try {
    anim = build(ctx, THREE, group) || noop;
    scene.add(group);
  } catch (e) {
    return noop;
  }
  return (t, now, done) => {
    try { anim(t || 0, now || 0, !!done); } catch (e) { /* the stage carries on without the dressing */ }
  };
}
