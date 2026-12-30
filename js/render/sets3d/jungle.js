// The jungle: Monkey vs Hunter. A great buttressed rainforest tree stands just beyond the
// branch the monkey hangs from; its thick limb reaches out and a branch runs along z through
// the exact hanging point. Round it, at a distance, more jungle: tall trees with layered
// crowns, palms, ferns, bushes, mossy rocks and a still pond with lily pads, a far treeline,
// and shafts of low dusk sun. Fireflies and dust motes drift in the light. When the monkey
// lets go the branch springs up and rings down, and leaves shaken loose drift to the floor.
// The corridor from the hunter to the branch is kept clear, and nothing stands in the line
// of the aim. Every moving thing is a pure function of t and now.

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lcg = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const fin = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);

/* ---------------- textures (painted once, each with its own fixed seed) ---------------- */

function wrap3(w, h, fn) { for (let dx = -w; dx <= w; dx += w) for (let dy = -h; dy <= h; dy += h) fn(dx, dy); }

function barkPaint(c, w, h, mono) {
  const r = lcg(31);
  c.fillStyle = mono ? '#7a7a7a' : '#5e4f40';
  c.fillRect(0, 0, w, h);
  // broad tonal blotches
  for (let k = 0; k < 40; k++) {
    const x = r() * w, y = r() * h, rad = 20 + r() * 70, a = 0.08 + r() * 0.14, dark = r() < 0.55;
    wrap3(w, h, (dx, dy) => {
      const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
      const col = mono ? (dark ? '40,40,40' : '200,200,200') : (dark ? '38,30,22' : '170,150,120');
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
    });
  }
  // vertical ridges and fissures, seamless top to bottom
  const n = 22;
  for (let k = 0; k < n; k++) {
    const x0 = (k + r() * 0.6) * (w / n), amp = 3 + r() * 6, cyc = 1 + ((r() * 3) | 0), ph = r() * TAU;
    const wd = 1.5 + r() * 3.5;
    for (let pass = 0; pass < 2; pass++) {
      for (let dx = -w; dx <= w; dx += w) {
        c.beginPath();
        for (let y = 0; y <= h; y += 8) {
          const x = x0 + dx + amp * Math.sin((y / h) * TAU * cyc + ph) + 2 * Math.sin((y / h) * TAU * 7 + ph * 2);
          if (y === 0) c.moveTo(x + pass * (wd + 1.5), y); else c.lineTo(x + pass * (wd + 1.5), y);
        }
        if (pass === 0) { c.strokeStyle = mono ? '#141414' : 'rgba(24,17,12,0.9)'; c.lineWidth = wd; }
        else { c.strokeStyle = mono ? 'rgba(235,235,235,0.7)' : 'rgba(190,170,140,0.35)'; c.lineWidth = wd * 0.8; }
        c.stroke();
      }
    }
  }
  // cross cracks
  for (let k = 0; k < 70; k++) {
    const x = r() * w, y = r() * h, l = 4 + r() * 12;
    c.strokeStyle = mono ? 'rgba(20,20,20,0.8)' : 'rgba(30,22,16,0.7)'; c.lineWidth = 1 + r();
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + (r() - 0.5) * 5); c.stroke();
  }
  // lichen and moss
  for (let k = 0; k < 55; k++) {
    const x = r() * w, y = r() * h, rx = 3 + r() * 14, ry = 2 + r() * 8, moss = r() < 0.5;
    wrap3(w, h, (dx, dy) => {
      c.fillStyle = mono ? 'rgba(170,170,170,0.5)' : (moss ? `rgba(${70 + r() * 30 | 0},${100 + r() * 40 | 0},${40 + r() * 20 | 0},0.55)` : `rgba(${170 + r() * 40 | 0},${175 + r() * 35 | 0},${150 + r() * 30 | 0},0.4)`);
      c.beginPath(); c.ellipse(x + dx, y + dy, rx, ry, r() * 3, 0, TAU); c.fill();
    });
  }
}
const paintBark = (c, w, h) => barkPaint(c, w, h, false);
const paintBarkBump = (c, w, h) => barkPaint(c, w, h, true);

function leafShape(c, L, W) {
  c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(L * 0.42, -W * 0.8, L, 0);
  c.quadraticCurveTo(L * 0.42, W * 0.8, 0, 0);
  c.closePath();
}
function drawLeaf(c, x, y, ang, L, W, hue, sat, lit, r) {
  c.save(); c.translate(x, y); c.rotate(ang);
  leafShape(c, L, W);
  const g = c.createLinearGradient(0, -W, L * 0.3, W);
  g.addColorStop(0, `hsl(${hue},${sat}%,${lit + 8}%)`);
  g.addColorStop(1, `hsl(${hue + 6},${sat - 6}%,${lit - 8}%)`);
  c.fillStyle = g; c.fill();
  c.strokeStyle = `hsla(${hue + 10},${sat}%,${lit + 22}%,0.7)`; c.lineWidth = Math.max(1, W * 0.07);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.96, 0); c.stroke();
  c.lineWidth = Math.max(0.6, W * 0.03); c.strokeStyle = `hsla(${hue + 10},${sat}%,${lit + 16}%,0.45)`;
  for (let k = 1; k < 6; k++) {
    const u = k / 6 * L * 0.9, s = (1 - k / 7) * W * 0.6;
    c.beginPath(); c.moveTo(u, 0); c.lineTo(u + s * 0.7, -s); c.moveTo(u, 0); c.lineTo(u + s * 0.7, s); c.stroke();
  }
  if (r() < 0.5) { c.fillStyle = 'rgba(255,255,220,0.08)'; leafShape(c, L * 0.6, W * 0.4); c.fill(); }
  c.restore();
}
function paintCluster(c, w, h) {
  const r = lcg(57);
  c.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2;
  for (let layer = 0; layer < 3; layer++) {
    const n = layer === 0 ? 14 : layer === 1 ? 12 : 8;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + r() * 0.5 + layer * 0.7;
      const L = w * (layer === 2 ? 0.24 : 0.3 + r() * 0.15), W = L * (0.36 + r() * 0.12);
      const off = w * (0.02 + layer * 0.03) * r();
      drawLeaf(c, cx + Math.cos(a) * off, cy + Math.sin(a) * off, a, L, W, 92 + r() * 22, 46 + r() * 14, 30 + layer * 7 + r() * 8, r);
    }
  }
}
function paintLeaf(c, w, h) {
  const r = lcg(71);
  c.clearRect(0, 0, w, h);
  drawLeaf(c, w * 0.5, h * 0.96, -Math.PI / 2, h * 0.9, w * 0.42, 60, 30, 62, r);
  c.strokeStyle = 'rgba(90,70,40,0.8)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(w * 0.5, h); c.lineTo(w * 0.5, h * 0.9); c.stroke();
}
function paintFrond(c, w, h, fern) {
  const r = lcg(fern ? 97 : 83);
  c.clearRect(0, 0, w, h);
  const mid = h / 2, n = fern ? 30 : 44;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, x = 6 + u * (w - 12);
    const grow = Math.min(1, u * 8) * (1 - 0.75 * Math.pow(u, 1.6));
    const L = h * (fern ? 0.44 : 0.47) * grow, W = Math.max(2, L * (fern ? 0.36 : 0.16));
    for (const side of [-1, 1]) {
      const ang = side * (fern ? 1.15 : 0.95) + (r() - 0.5) * 0.12;
      drawLeaf(c, x, mid, -ang + 0, L, W, fern ? 100 + r() * 10 : 88 + r() * 14, 48, fern ? 34 + r() * 8 : 28 + r() * 8, r);
    }
  }
  c.strokeStyle = fern ? 'rgba(70,95,40,1)' : 'rgba(110,105,60,1)'; c.lineWidth = fern ? 3 : 4;
  c.beginPath(); c.moveTo(0, mid); c.lineTo(w, mid); c.stroke();
}
const paintPalm = (c, w, h) => paintFrond(c, w, h, false);
const paintFern = (c, w, h) => paintFrond(c, w, h, true);
function paintGrass(c, w, h) {
  const r = lcg(113);
  c.clearRect(0, 0, w, h);
  for (let k = 0; k < 34; k++) {
    const bx = w * (0.12 + r() * 0.76), tipx = bx + (r() - 0.5) * w * 0.5, tipy = h * (0.02 + r() * 0.45), bw = 2 + r() * 3;
    const g = c.createLinearGradient(0, h, 0, tipy);
    g.addColorStop(0, '#2f4a1c'); g.addColorStop(0.6, `hsl(${80 + r() * 20},45%,${36 + r() * 12}%)`); g.addColorStop(1, '#b8c86a');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(bx - bw, h);
    c.quadraticCurveTo(bx + (tipx - bx) * 0.2, (h + tipy) / 2, tipx, tipy);
    c.quadraticCurveTo(bx + (tipx - bx) * 0.3 + bw, (h + tipy) / 2, bx + bw, h);
    c.closePath(); c.fill();
  }
}
function paintFlower(c, w, h) {
  const r = lcg(131);
  c.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU + 0.3;
    c.save(); c.translate(cx, cy); c.rotate(a);
    const g = c.createLinearGradient(0, 0, w * 0.46, 0);
    g.addColorStop(0, '#fff3e0'); g.addColorStop(0.35, '#ffffff'); g.addColorStop(1, '#f2e6ee');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(w * 0.22, 0, w * 0.24, w * 0.14, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(160,120,140,0.35)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(4, 0); c.lineTo(w * 0.42, 0); c.stroke();
    c.restore();
  }
  c.fillStyle = '#f4c430'; c.beginPath(); c.arc(cx, cy, w * 0.07, 0, TAU); c.fill();
  for (let k = 0; k < 12; k++) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(cx + (r() - 0.5) * w * 0.12, cy + (r() - 0.5) * w * 0.12, 1.6, 0, TAU); c.fill(); }
}
function paintGlow(c, w, h) {
  c.clearRect(0, 0, w, h);
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
function paintRay(c, w, h) {
  c.clearRect(0, 0, w, h);
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.12, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'destination-in';
  const s = c.createLinearGradient(0, 0, w, 0);
  s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(0.5, 'rgba(0,0,0,1)'); s.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = s; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
}
function paintTreeline(c, w, h) {
  const r = lcg(151);
  c.clearRect(0, 0, w, h);
  const layers = [['#9aa8b0', 0.62, 0.42], ['#6c7c7a', 0.72, 0.34], ['#3c4a44', 0.84, 0.26]];
  for (const [col, base, tall] of layers) {
    c.fillStyle = col;
    c.fillRect(0, h * base, w, h * (1 - base));
    let x = 0;
    while (x < w) {
      const rad = h * (0.05 + r() * 0.09), y = h * base - r() * h * tall * 0.7;
      for (const dx of [-w, 0, w]) {
        c.beginPath(); c.arc(x + dx, y, rad, 0, TAU); c.fill();
        c.fillRect(x + dx - rad * 0.12, y, rad * 0.24, h * base - y + 2);
        c.beginPath(); c.arc(x + dx + rad * 0.6, y + rad * 0.5, rad * 0.75, 0, TAU); c.fill();
      }
      if (r() < 0.12) { // a palm against the sky
        const px = x + rad, top = h * base - h * tall * (0.9 + r() * 0.3);
        for (const dx of [-w, 0, w]) {
          c.strokeStyle = col; c.lineWidth = 3;
          c.beginPath(); c.moveTo(px + dx, h * base); c.quadraticCurveTo(px + dx + 6, (top + h * base) / 2, px + dx + 4, top); c.stroke();
          c.lineWidth = 4;
          for (let k = 0; k < 7; k++) { const a = Math.PI + (k / 6) * Math.PI; c.beginPath(); c.moveTo(px + dx + 4, top); c.quadraticCurveTo(px + dx + 4 + Math.cos(a) * 18, top + Math.sin(a) * 14, px + dx + 4 + Math.cos(a) * 30, top + 12); c.stroke(); }
        }
      }
      x += rad * (0.9 + r() * 0.7);
    }
  }
}
function paintFloor(c, w, h) {
  const r = lcg(173);
  c.fillStyle = '#3a2d20'; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 260; k++) {
    const x = r() * w, y = r() * h, rad = 6 + r() * 40, a = 0.08 + r() * 0.2;
    const pick = r(), col = pick < 0.4 ? '24,18,12' : pick < 0.7 ? '92,70,42' : pick < 0.88 ? '70,88,40' : '120,92,52';
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let k = 0; k < 700; k++) {
    const x = r() * w, y = r() * h, L = 5 + r() * 9;
    c.save(); c.translate(x, y); c.rotate(r() * TAU);
    leafShape(c, L, L * 0.45);
    const hue = 18 + r() * 40, lit = 18 + r() * 26;
    c.fillStyle = `hsla(${hue},${40 + r() * 30}%,${lit}%,0.85)`; c.fill();
    c.restore();
  }
  c.globalCompositeOperation = 'destination-in';
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.92)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
}
function paintRipple(c, w, h) {
  const img = c.createImageData(w, h), d = img.data;
  const waves = [[1, 2, 0.6, 0.3], [3, -1, 0.35, 1.7], [-2, 5, 0.22, 2.9], [5, 3, 0.15, 4.1], [-6, -4, 0.1, 0.8]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let gx = 0, gy = 0;
    for (const [kx, ky, a, p] of waves) {
      const ph = TAU * (kx * x / w + ky * y / h) + p, cs = Math.cos(ph) * a * TAU;
      gx += cs * kx / w * 6; gy += cs * ky / h * 6;
    }
    const nx = -gx, ny = -gy, l = Math.sqrt(nx * nx + ny * ny + 1);
    const i = (y * w + x) * 4;
    d[i] = ((nx / l) * 0.5 + 0.5) * 255; d[i + 1] = ((ny / l) * 0.5 + 0.5) * 255; d[i + 2] = ((1 / l) * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
}
function paintStone(c, w, h) {
  const r = lcg(191);
  c.fillStyle = '#7b776e'; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 120; k++) {
    const x = r() * w, y = r() * h, rad = 4 + r() * 30, a = 0.08 + r() * 0.2, dark = r() < 0.55;
    wrap3(w, h, (dx, dy) => {
      const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
      const col = dark ? '40,38,34' : '190,184,170';
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
    });
  }
  for (let k = 0; k < 900; k++) { c.fillStyle = r() < 0.5 ? 'rgba(30,28,25,0.35)' : 'rgba(220,214,200,0.3)'; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
}

/* ---------------- the set ---------------- */

export function dress(ctx) {
  const c = ctx || {};
  const THREE = c.THREE, scene = c.scene;
  const idle = () => {};
  if (!THREE || !scene) return idle;
  try { return build(c, THREE, scene); } catch (e) { try { console.error('sets3d/jungle', e); } catch (_) { /* nothing */ } return idle; }
}

function build(c, THREE, scene) {
  const f = c.f || {};
  const wide = Math.max(4, fin(c.wide, 24));
  const camX = fin(c.camX, wide * 0.4);
  const D = Math.max(2, fin(c.D, 1.25 * wide));
  let seed = 90210;
  const rnd = typeof c.rnd === 'function' ? c.rnd : () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const R = (a, b) => a + (b - a) * rnd();
  const tex = (name, w, h, paint, srgb) => {
    if (typeof c.tex !== 'function') return null;
    try { return c.tex(name, w, h, paint, srgb !== false) || null; } catch (e) { return null; }
  };

  // where the monkey hangs
  let bx = 10, by = 8;
  try { const m = f.bodies && f.bodies[1]; if (m && typeof m.pos === 'function') { const p = m.pos(0); bx = fin(p.x, bx); by = fin(p.y, by); } } catch (e) { /* keep defaults */ }
  const props = f.scene && Array.isArray(f.scene.props) ? f.scene.props : [];
  for (const p of props) if (p && p.kind === 'branch') { bx = fin(p.x, bx); by = fin(p.y, by); }
  bx = clamp(bx, 2, 60); by = clamp(by, 1.5, 40);
  // A tree with every branch a monkey can be on (the flat stage's own list, f.scene.branches): the monkey moves
  // between them without the place being made again, and whichever one it is on springs back when it lets go.
  const BR = Array.isArray(f.scene?.branches) && f.scene.branches.length ? f.scene.branches.filter((b) => isFinite(b.x) && isFinite(b.y)) : null;
  const multi = !!(BR && BR.length);
  const bxC = multi ? Math.max(bx, ...BR.map((b) => b.x)) : bx, byC = multi ? Math.max(by, ...BR.map((b) => b.y)) : by;

  // the sun
  let sd = [1.4, 0.8, 0.35];
  const Lt = c.light;
  if (Lt) { const d = Lt.dir || Lt.direction || Lt.position; if (Array.isArray(d) && d.length >= 3) sd = d; else if (d && isFinite(d.x)) sd = [d.x, d.y, d.z]; }
  const sun = new THREE.Vector3(fin(sd[0], 1.4), Math.max(0.15, fin(sd[1], 0.8)), fin(sd[2], 0.35)).normalize();

  const group = new THREE.Group();
  group.name = 'set-jungle';
  scene.add(group);

  // scratch, reused everywhere (build and frames)
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3();
  const Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
  const YUP = new THREE.Vector3(0, 1, 0);

  /* ---------- the keep-clear rules ---------- */
  const HX = -0.5; // the hunter
  const LX0 = 0, LY0 = 1.5, LX1 = bx, LY1 = by;
  const LDX = LX1 - LX0, LDY = LY1 - LY0, LL2 = LDX * LDX + LDY * LDY || 1;
  const nearLine = (x, y, z, r) => {
    const s = clamp(((x - LX0) * LDX + (y - LY0) * LDY) / LL2, -0.05, 1.02);
    const qx = LX0 + s * LDX - x, qy = LY0 + s * LDY - y;
    return qx * qx + qy * qy + z * z < r * r;
  };
  const inCorridor = (x, z, r) => (x + r > -1 && x - r < bxC + 0.5 && Math.abs(z) - r < 2) || ((x - HX) * (x - HX) + z * z < (1.8 + r) * (1.8 + r));
  const inFront = (x, z, r) => z + r > 2.2 && z - r < D + 3 && Math.abs(x - camX) - r < 0.6 * D + 3;
  const nearCam = (x, z, r) => (x - camX) * (x - camX) + (z - D) * (z - D) < (3 + r) * (3 + r);
  const PC = { x: Math.min(-6, bx * 0.5 - 14), z: -11, rx: 5.6, rz: 3.3 }; // the pond
  const inPond = (x, z, pad) => { const u = (x - PC.x) / (PC.rx + pad), v = (z - PC.z) / (PC.rz + pad); return u * u + v * v < 1; };
  // (the tree of many branches stands in a clearing: nothing tall between the hunter, the tree and the camera)
  const inClearing = (x, z, r) => multi && x + r > -12 && x - r < bxC + 14 && z + r > -20;
  const tall = (x, z, r) => inCorridor(x, z, r) || inFront(x, z, r) || nearCam(x, z, r) || inPond(x, z, r + 0.5) || inClearing(x, z, r);

  /* ---------- geometry helpers ---------- */
  function merge(list) {
    let nv = 0, ni = 0;
    for (const g of list) {
      if (!g.attributes.normal) g.computeVertexNormals();
      nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count;
    }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let ov = 0, oi = 0;
    for (const g of list) {
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const o = (ov + i) * 3;
        pos[o] = p.getX(i); pos[o + 1] = p.getY(i); pos[o + 2] = p.getZ(i);
        nor[o] = n.getX(i); nor[o + 1] = n.getY(i); nor[o + 2] = n.getZ(i);
        if (u) { uv[(ov + i) * 2] = u.getX(i); uv[(ov + i) * 2 + 1] = u.getY(i); }
      }
      if (g.index) for (let k = 0; k < g.index.count; k++) idx[oi + k] = g.index.getX(k) + ov;
      else for (let k = 0; k < p.count; k++) idx[oi + k] = ov + k;
      ov += p.count; oi += g.index ? g.index.count : p.count;
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    out.computeBoundingSphere();
    return out;
  }
  const scaleUV = (g, su, sv) => { const u = g.attributes.uv; if (!u) return g; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * su, u.getY(i) * sv); return g; };
  // a tube whose radius follows rf(u), u = 0..1 along the curve
  function tube(curve, segs, radial, rf) {
    const g = new THREE.TubeGeometry(curve, segs, 1, radial, false);
    const p = g.attributes.position;
    for (let i = 0; i <= segs; i++) {
      curve.getPointAt(i / segs, V);
      const rr = rf(i / segs);
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j;
        p.setXYZ(k, V.x + (p.getX(k) - V.x) * rr, V.y + (p.getY(k) - V.y) * rr, V.z + (p.getZ(k) - V.z) * rr);
      }
    }
    // bark grain runs along the tube: its length goes to the texture's v
    const len = curve.getLength(), uv = g.attributes.uv, kl = Math.max(1, len / 2.2);
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v, u * kl); }
    return g;
  }
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const curveOf = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const mesh = (geo, mat, cast = true, recv = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; };

  /* ---------- materials ---------- */
  const barkT = tex('jungle-bark', 256, 512, paintBark);
  const barkB = tex('jungle-bark-bump', 256, 512, paintBarkBump, false);
  const barkV = new THREE.MeshStandardMaterial({ color: 0xffffff, map: barkT, bumpMap: barkB, bumpScale: 2.2, roughness: 0.94, metalness: 0, vertexColors: true });
  const barkM = new THREE.MeshStandardMaterial({ color: 0x9b9080, map: barkT, bumpMap: barkB, bumpScale: 2.2, roughness: 0.95, metalness: 0 });
  const vineM = new THREE.MeshStandardMaterial({ color: 0x6f7a4a, map: barkT, bumpMap: barkB, bumpScale: 1.4, roughness: 0.9 });
  const leafT = tex('jungle-leafcluster', 256, 256, paintCluster);
  const leafM = new THREE.MeshStandardMaterial({ map: leafT, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.68, metalness: 0 });
  const oneT = tex('jungle-leaf', 128, 128, paintLeaf);
  const oneM = new THREE.MeshStandardMaterial({ map: oneT, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 });
  const palmT = tex('jungle-palm', 512, 128, paintPalm);
  const palmM = new THREE.MeshStandardMaterial({ map: palmT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, color: 0xd8e0b8 });
  const fernT = tex('jungle-fern', 256, 128, paintFern);
  const fernM = new THREE.MeshStandardMaterial({ map: fernT, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.72 });
  const grassT = tex('jungle-grass', 128, 128, paintGrass);
  const grassM = new THREE.MeshStandardMaterial({ map: grassT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 });
  const flowerT = tex('jungle-flower', 128, 128, paintFlower);
  const flowerM = new THREE.MeshStandardMaterial({ map: flowerT, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.55, emissive: 0x331a20, emissiveMap: flowerT, emissiveIntensity: 0.6 });
  const stoneT = tex('jungle-stone', 256, 256, paintStone);
  const rockM = new THREE.MeshStandardMaterial({ map: stoneT, bumpMap: stoneT, bumpScale: 1.5, roughness: 0.9, vertexColors: true });
  const glowT = tex('jungle-glow', 64, 64, paintGlow);
  const rayT = tex('jungle-ray', 64, 256, paintRay);
  const lineT = tex('jungle-treeline', 1024, 256, paintTreeline);
  const floorT = tex('jungle-floor', 512, 512, paintFloor);
  const rippleT = tex('jungle-ripple', 128, 128, paintRipple, false);

  /* ---------- leaf clusters: gathered, then one instanced mesh ---------- */
  const leafs = []; // x,y,z,s,rx,ry,rz,r,g,b
  const corridorRoof = byC + 1.2;
  function addLeaf(x, y, z, s, shade, list = leafs) {
    if (nearLine(x, y, z, s * 0.55 + 0.35)) return false;
    if (list === leafs && y - s * 0.75 < corridorRoof && inCorridor(x, z, s * 0.75)) return false;
    if (y - s * 0.5 < 3 && (inFront(x, z, s * 0.4) || nearCam(x, z, s))) return false;
    const sh = clamp(shade, 0, 1), warm = rnd();
    C.setRGB(0.34 + 0.5 * sh + warm * 0.08, 0.48 + 0.48 * sh, 0.22 + 0.25 * sh - warm * 0.05, THREE.SRGBColorSpace);
    list.push(x, y, z, s, R(-0.6, 0.6), R(0, TAU), R(-0.6, 0.6), C.r, C.g, C.b);
    return true;
  }
  function clusterGeo() {
    const a = new THREE.PlaneGeometry(1, 1); a.rotateX(0.3);
    const b = new THREE.PlaneGeometry(1, 1); b.rotateY(Math.PI / 2); b.rotateZ(0.25);
    const d = new THREE.PlaneGeometry(1, 1); d.rotateX(-Math.PI / 2 + 0.15);
    const g = merge([a, b, d]);
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { V.set(p.getX(i), p.getY(i) + 0.35, p.getZ(i)).normalize(); n.setXYZ(i, V.x, V.y, V.z); }
    return g;
  }
  function instanced(geo, mat, list, stride, cast, recv) {
    const n = (list.length / stride) | 0;
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
    im.count = n;
    for (let i = 0; i < n; i++) {
      const o = i * stride;
      E.set(list[o + 4], list[o + 5], list[o + 6]);
      Q.setFromEuler(E);
      P.set(list[o], list[o + 1], list[o + 2]);
      S.setScalar(list[o + 3]);
      M.compose(P, Q, S);
      im.setMatrixAt(i, M);
      if (stride >= 10) { C.setRGB(list[o + 7], list[o + 8], list[o + 9]); im.setColorAt(i, C); }
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = cast; im.receiveShadow = recv;
    im.computeBoundingSphere && im.computeBoundingSphere();
    return im;
  }

  /* ---------- the great tree ---------- */
  const tx = multi ? fin(f.scene.trunk, bxC + 3.4) : bx + 2.4, tz = multi ? -0.9 : -1.5;
  const H = multi ? Math.max(byC + 3.6, 15) : Math.max(by + 6.5, 15);
  const lean = (y) => 0.35 * (y / H) * (y / H);
  const trunkR = (y) => 0.46 + 0.45 * Math.exp(-y / 1.3) + 0.1 * (1 - y / H);
  const wood = [];
  {
    const pts = [];
    for (let k = 0; k <= 30; k++) { const y = H * Math.pow(k / 30, 1.35); pts.push(new THREE.Vector2(trunkR(y), y)); }
    const g = new THREE.LatheGeometry(pts, 30, Math.PI, TAU);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = Math.atan2(z, x);
      const fl = 1 + 0.07 * Math.sin(6 * th + y * 0.35) + 0.05 * Math.sin(13 * th - y * 0.8) * Math.exp(-y / 3);
      p.setXYZ(i, x * fl + lean(y) + tx, y, z * fl + tz);
    }
    g.computeVertexNormals();
    scaleUV(g, 3, H / 2.6);
    wood.push(g);
  }
  // buttress roots, kept out of the corridor
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU + 0.35 + R(-0.15, 0.15);
    const dx = Math.cos(a), dz = Math.sin(a);
    let L = R(1.8, 3.0);
    const hgt = R(2.0, 3.4);
    // shorten until its tall part stays out of the corridor
    for (let tries = 0; tries < 8; tries++) {
      const ex = tx + dx * (0.75 + L * 0.45), ez = tz + dz * (0.75 + L * 0.45);
      if (!inCorridor(ex, ez, 0.1) && !inCorridor(tx + dx * (0.75 + L * 0.85), tz + dz * (0.75 + L * 0.85), 0)) break;
      L *= 0.75;
    }
    const sh = new THREE.Shape();
    sh.moveTo(-0.2, 0); sh.lineTo(L, 0);
    sh.quadraticCurveTo(L * 0.18, hgt * 0.12, 0.05, hgt);
    sh.lineTo(-0.2, hgt); sh.closePath();
    const thick = R(0.16, 0.26);
    const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, curveSegments: 10, steps: 1 });
    g.translate(0, -0.02, -thick / 2);
    g.rotateY(-a);
    g.translate(tx + dx * (trunkR(0.4) - 0.25), 0, tz + dz * (trunkR(0.4) - 0.25));
    scaleUV(g, 0.45, 0.45);
    wood.push(g);
  }
  // the limb, from the trunk out to the branch
  const yL = Math.min(by + 1.6, H - 2);
  const limbCurve = multi ? null : curveOf([v3(tx - 0.05 + lean(yL), yL + 0.35, tz), v3(tx - 0.95, yL - 0.05, tz - 0.25), v3(bx + 0.85, by + 0.32, -1.62), v3(bx + 0.18, by + 0.08, -1.32), v3(bx, by + 0.03, -1.0)]);
  if (!multi) {
    wood.push(tube(limbCurve, 28, 12, (u) => 0.44 + (0.1 - 0.44) * Math.pow(u, 0.75)));
    { const k = new THREE.SphereGeometry(0.13, 12, 8); k.scale(1, 0.9, 1.2); k.translate(bx, by + 0.03, -1.0); wood.push(k); }
  }
  // (every branch: a limb from the trunk, rising to it as the flat stage's does, out to an elbow; past the elbow the
  //  end that the monkey holds, made below so that it can spring)
  const ELB = 1.5, limbs = [];
  if (multi) for (const b of BR) {
    const yT = Math.min(b.y + Math.min(1.4, 0.22 * (tx - b.x)) + 0.4, H - 1.2), ex = b.x + ELB, ey = b.y + 0.03 + 0.05, ez = -0.12;
    const cv = curveOf([v3(tx - 0.1 + lean(yT), yT, tz + 0.05), v3(tx - 0.9, yT - 0.12, tz + 0.2), v3((tx + ex) / 2, (yT + ey) / 2 - 0.05, (tz + ez) / 2 + 0.15), v3(ex, ey, ez)]);
    const r0 = clamp(0.1 + 0.022 * (tx - b.x), 0.16, 0.3);
    wood.push(tube(cv, 26, 10, (u) => r0 + (0.075 - r0) * Math.pow(u, 0.8)));
    { const k = new THREE.SphereGeometry(0.078, 10, 8); k.translate(ex, ey, ez); wood.push(k); }
    limbs.push({ b, curve: cv, ex, ey, ez });
  }
  // boughs up into the crown, and the crown's lobes
  const lobes = [];
  const lobeN = 7;
  for (let k = 0; k < lobeN; k++) {
    const a = (k / lobeN) * TAU + 0.4;
    let lx = tx + lean(H) + Math.cos(a) * R(2.6, 4.8), lz = tz + Math.sin(a) * R(2.2, 4.2);
    lz = Math.min(lz, 1.4);
    const ly = H + R(-1.2, 1.6);
    lobes.push([lx, ly, lz, R(2.2, 3.1), R(1.3, 1.9)]);
  }
  lobes.push([tx + lean(H) + 0.3, H + 2.2, tz, 3, 1.6]);
  if (!multi) lobes.push([bx - 0.6, Math.max(H - 1.2, by + 4), -1.6, 2.4, 1.3]); // overhanging the branch, well above it
  for (const [lx, ly, lz] of lobes) {
    const y0 = H * R(0.78, 0.92);
    const cv = curveOf([v3(tx + lean(y0), y0, tz), v3((tx + lx) / 2, (y0 + ly) / 2 + 0.6, (tz + lz) / 2), v3(lx, ly - 0.4, lz)]);
    wood.push(tube(cv, 12, 8, (u) => 0.3 - 0.22 * u));
  }
  // lianas: a helix up the trunk and loops down to the floor behind
  {
    const pts = [];
    for (let k = 0; k <= 40; k++) { const u = k / 40, y = 0.2 + u * H * 0.7, th = u * TAU * 2.2 + 1.2; const rr = trunkR(y) * 1.06 + 0.05; pts.push(v3(tx + lean(y) + Math.cos(th) * rr, y, tz + Math.sin(th) * rr)); }
    wood.push(tube(curveOf(pts), 90, 5, () => 0.045));
  }
  const vines = [];
  for (let k = 0; k < 4; k++) {
    const y0 = H * R(0.35, 0.65), a = R(-1.2, 0.6);
    const ex = tx + Math.cos(a) * R(3, 5.5), ez = tz - Math.abs(Math.sin(a)) * R(2.5, 5) - 1.5;
    const cv = curveOf([v3(tx + lean(y0) + 0.3, y0, tz - 0.3), v3((tx + ex) / 2 + 0.3, y0 * 0.35, (tz + ez) / 2), v3(ex, 0.4, ez), v3(ex + 0.4, -0.05, ez - 0.4)]);
    vines.push(tube(cv, 30, 6, (u) => 0.07 - 0.025 * u));
  }
  // hanging vines from the crown and the limb, with a few leaves along them
  function hangVine(x, y, z, L, rad) {
    const pts = [v3(x, y, z)];
    const n = 5;
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      pts.push(v3(x + Math.sin(u * 3 + x) * 0.25 * u, y - L * u, z + Math.cos(u * 2.4 + z) * 0.2 * u));
    }
    for (const p of pts) if (nearLine(p.x, p.y, p.z, 0.55) || (p.y < corridorRoof && inCorridor(p.x, p.z, 0.15)) || (p.y < 3.5 && (inFront(p.x, p.z, 0.2) || nearCam(p.x, p.z, 0.2)))) return;
    const end = pts[pts.length - 1];
    pts.push(v3(end.x + 0.12, end.y - 0.12, end.z + 0.05));
    vines.push(tube(curveOf(pts), 22, 5, (u) => rad * (1 - 0.4 * u)));
    for (let d = 0.6; d < L; d += R(0.7, 1.2)) {
      const u = d / L;
      addLeaf(x + Math.sin(u * 3 + x) * 0.25 * u + R(-0.15, 0.15), y - d, z + Math.cos(u * 2.4 + z) * 0.2 * u + R(-0.15, 0.15), R(0.28, 0.5), R(0.2, 0.7));
    }
  }
  for (let k = 0; k < 16; k++) {
    const lb = lobes[k % lobes.length];
    const x = lb[0] + R(-lb[3], lb[3]) * 0.8, z = lb[2] + R(-lb[3], lb[3]) * 0.8, y = lb[1] - lb[4] * 0.7;
    hangVine(x, y, z, R(3, Math.max(3.2, y - 0.8)), R(0.018, 0.035));
  }
  for (let k = 0; k < (multi ? 0 : 6); k++) {
    limbCurve.getPointAt(R(0.08, 0.6), V);
    if (V.x < bx + 0.75) continue;
    hangVine(V.x + R(-0.1, 0.1), V.y - 0.3, V.z + R(-0.3, 0.05), R(1.5, Math.max(1.6, V.y - 1.2)), R(0.016, 0.03));
  }

  // the crown's leaves: layered, darker in and under, lighter on top
  for (const [lx, ly, lz, rr, ry] of lobes) {
    const n = 46;
    for (let i = 0; i < n; i++) {
      const th = R(0, TAU), ph = Math.acos(R(-0.85, 1)), d = 0.5 + 0.5 * Math.sqrt(rnd());
      const ox = Math.sin(ph) * Math.cos(th) * d, oy = Math.cos(ph) * d, oz = Math.sin(ph) * Math.sin(th) * d;
      addLeaf(lx + ox * rr, ly + oy * ry, lz + oz * rr, R(1.3, 2.3), 0.15 + 0.45 * (oy * 0.5 + 0.5) + 0.35 * d * rnd());
    }
  }
  // leaves along the top of the limb
  for (let i = 0; i < 18; i++) {
    if (multi) { const L = limbs[i % limbs.length]; L.curve.getPointAt(R(0.15, 0.7), V); addLeaf(V.x + R(-0.4, 0.4), V.y + R(0.5, 1.1), V.z + R(-1.3, -0.4), R(0.7, 1.2), R(0.3, 0.8)); continue; }
    limbCurve.getPointAt(R(0.1, 0.85), V);
    addLeaf(V.x + R(-0.4, 0.4), V.y + R(0.45, 1.1), V.z + R(-1.3, 0.1), R(0.8, 1.4), R(0.3, 0.8));
  }

  const trunkGeo = merge(wood);
  { // moss low down and on the tops of things, as vertex colours
    const p = trunkGeo.attributes.position, n = trunkGeo.attributes.normal, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), up = n.getY(i);
      const moss = clamp(Math.exp(-y / 1.6) * 0.75 + Math.max(0, up - 0.35) * 0.9, 0, 1) * (0.7 + 0.3 * Math.sin(p.getX(i) * 3.1 + p.getZ(i) * 2.3));
      C.setRGB(0.74 + (0.42 - 0.74) * moss, 0.68 + (0.6 - 0.68) * moss, 0.6 + (0.26 - 0.6) * moss, THREE.SRGBColorSpace);
      col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b;
    }
    trunkGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  group.add(mesh(trunkGeo, barkV));
  if (vines.length) group.add(mesh(merge(vines), vineM));

  /* ---------- the branch: it flexes about where it leaves the limb ---------- */
  // (one branch, along z through the hanging point; or, on the tree of many, the end of each limb past its elbow)
  const ends = [];
  function branchEnd(pivot, pts, twigs, axis) {
    const branchG = new THREE.Group();
    branchG.position.copy(pivot);
    group.add(branchG);
    const bwood = [];
    bwood.push(tube(curveOf(pts), 30, 10, (u) => 0.03 + (axis === 'z' ? 0.07 : 0.045) * Math.pow(1 - u, 1.6)));
    { const e = pts[pts.length - 1], tip = new THREE.SphereGeometry(0.032, 8, 6); tip.translate(e.x, e.y, e.z); bwood.push(tip); }
    const bleafs = [];
    for (const tw of twigs) {
      bwood.push(tube(curveOf(tw), 8, 5, (u) => 0.022 - 0.014 * u));
      const e = tw[2];
      for (let k = 0; k < 3; k++) addLeaf(e.x + R(-0.25, 0.25), e.y + R(-0.05, 0.3), e.z + R(-0.25, 0.25), R(0.5, 0.85), R(0.35, 0.85), bleafs);
    }
    const bGeo = merge(bwood);
    bGeo.translate(-pivot.x, -pivot.y, -pivot.z);
    branchG.add(mesh(bGeo, barkM));
    for (let i = 0; i < bleafs.length; i += 10) { bleafs[i] -= pivot.x; bleafs[i + 1] -= pivot.y; bleafs[i + 2] -= pivot.z; }
    if (bleafs.length) branchG.add(instanced(clusterGeo(), leafM, bleafs, 10, true, true));
    return branchG;
  }
  if (!multi) {
    const pivot = v3(bx, by + 0.03, -1.0);
    const g = branchEnd(pivot, [v3(bx, by + 0.03, -1.0), v3(bx, by + 0.012, -0.5), v3(bx, by, 0), v3(bx + 0.02, by - 0.03, 0.7), v3(bx + 0.06, by - 0.1, 1.5)], [
      [v3(bx + 0.02, by - 0.03, 0.75), v3(bx + 0.22, by + 0.35, 0.92), v3(bx + 0.34, by + 0.72, 1.06)],
      [v3(bx, by + 0.01, -0.55), v3(bx - 0.14, by + 0.42, -0.72), v3(bx - 0.18, by + 0.8, -0.88)],
      [v3(bx + 0.05, by - 0.08, 1.3), v3(bx - 0.1, by + 0.2, 1.62), v3(bx - 0.2, by + 0.45, 1.9)],
      [v3(bx, by + 0.02, -0.8), v3(bx + 0.3, by + 0.5, -0.95), v3(bx + 0.45, by + 0.95, -1.05)],
    ], 'z');
    ends.push({ x: bx, y: by, g, axis: 'z' });
  } else for (const L of limbs) {
    const { b, ex, ey, ez } = L, gx = b.x, gy = b.y + 0.03;
    // out from the elbow to where the monkey's hands are, and a little on past them, towards the hunter
    const g = branchEnd(v3(ex, ey, ez), [v3(ex, ey, ez), v3(gx + 0.75, gy + 0.03, -0.06), v3(gx, gy, 0), v3(gx - 0.45, gy + 0.04, 0.04)], [
      [v3(gx + 0.55, gy + 0.02, -0.05), v3(gx + 0.7, gy + 0.36, -0.3), v3(gx + 0.85, gy + 0.66, -0.5)],
      [v3(gx - 0.3, gy + 0.03, 0.03), v3(gx - 0.5, gy + 0.32, -0.25), v3(gx - 0.62, gy + 0.6, -0.42)],
      [v3(gx + 1.0, gy + 0.05, -0.08), v3(gx + 1.1, gy + 0.4, 0.2), v3(gx + 1.2, gy + 0.7, 0.32)],
    ], 'x');
    ends.push({ x: b.x, y: b.y, g, axis: 'x', arm: Math.hypot(ex - gx, ey - gy) });
  }

  /* ---------- the jungle round about ---------- */
  const cxj = bx * 0.5, czj = -2;
  const placed = [[tx, tz, 4]];
  const free = (x, z, r) => { for (const q of placed) { const dx = x - q[0], dz = z - q[1]; if (dx * dx + dz * dz < (r + q[2]) * (r + q[2])) return false; } return true; };
  // tall trees
  const bgT = [];
  let tries = 0, trees = 0;
  while (trees < (multi ? 40 : 58) && tries++ < 900) {
    const a = R(0, TAU), d = R(multi ? 13 : 9, 52);
    const x = cxj + Math.cos(a) * d * 1.15, z = czj + Math.sin(a) * d;
    const r0 = R(0.28, 0.62);
    if (tall(x, z, 2.5) || !free(x, z, 2.2)) continue;
    const h = R(10, 23) * (d > 30 ? 1.15 : 1);
    placed.push([x, z, 2.2]);
    bgT.push(x, 0, z, 0, 0, R(0, TAU), 0, r0, h); // x, y, z, -, -, yaw, -, radius, height
    trees++;
    const nl = rnd() < 0.5 ? 2 : 1;
    for (let l = 0; l < nl; l++) {
      const lx = x + (l ? R(-2.5, 2.5) : 0), lz = z + (l ? R(-2.5, 2.5) : 0), ly = h + (l ? R(-2.5, -0.5) : R(0, 1));
      const rr = R(2.4, 4.4), ry = R(1.2, 2.1), n = 18 + ((rnd() * 10) | 0);
      for (let i = 0; i < n; i++) {
        const th = R(0, TAU), ph = Math.acos(R(-0.8, 1)), dd = 0.5 + 0.5 * Math.sqrt(rnd());
        const oy = Math.cos(ph) * dd;
        addLeaf(lx + Math.sin(ph) * Math.cos(th) * dd * rr, ly + oy * ry, lz + Math.sin(ph) * Math.sin(th) * dd * rr, R(1.6, 2.8), 0.12 + 0.5 * (oy * 0.5 + 0.5) + 0.25 * rnd());
      }
    }
    if (rnd() < 0.3) hangVine(x + R(-1.5, 1.5), h - 0.8, z + R(-1.5, 1.5), R(3, h - 2), R(0.02, 0.035));
  }
  {
    const g = new THREE.CylinderGeometry(0.62, 1, 1, 10, 5, true);
    g.translate(0, 0.5, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); const fl = 1 + 0.6 * Math.exp(-y * 14); p.setXYZ(i, p.getX(i) * fl, y, p.getZ(i) * fl); }
    g.computeVertexNormals();
    scaleUV(g, 2, 6);
    const n = bgT.length / 9;
    const im = new THREE.InstancedMesh(g, barkM, Math.max(1, n));
    im.count = n;
    for (let i = 0; i < n; i++) {
      const o = i * 9;
      E.set(0, bgT[o + 5], 0); Q.setFromEuler(E);
      P.set(bgT[o], 0, bgT[o + 2]); S.set(bgT[o + 7], bgT[o + 8], bgT[o + 7]);
      M.compose(P, Q, S); im.setMatrixAt(i, M);
    }
    im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true;
    im.computeBoundingSphere && im.computeBoundingSphere();
    group.add(im);
  }

  // palms
  {
    const pc = curveOf([v3(0, 0, 0), v3(0.12, 2.5, 0), v3(0.38, 5, 0), v3(0.75, 7, 0)]);
    const g = new THREE.TubeGeometry(pc, 28, 1, 8, false);
    const p = g.attributes.position;
    for (let i = 0; i <= 28; i++) {
      pc.getPointAt(i / 28, V);
      const u = i / 28, rr = (0.21 - 0.07 * u) * (1 + 0.09 * (i % 2)) * (1 + 0.5 * Math.exp(-u * 18));
      for (let j = 0; j <= 8; j++) { const k = i * 9 + j; p.setXYZ(k, V.x + (p.getX(k) - V.x) * rr, V.y + (p.getY(k) - V.y) * rr, V.z + (p.getZ(k) - V.z) * rr); }
    }
    { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v, u * 3); } }
    const fr = new THREE.PlaneGeometry(1, 1, 8, 2);
    const fp = fr.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const u = fp.getX(i) + 0.5, v = fp.getY(i);
      const wv = 0.42 * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, u * 1.1))) * (1 - 0.35 * u);
      fp.setXYZ(i, u, 0.28 * u - 0.55 * u * u + Math.abs(v) * wv * 0.35, v * wv);
    }
    fr.computeVertexNormals();
    const palms = [], fronds = [];
    let n = 0, tr = 0;
    while (n < 24 && tr++ < 500) {
      const a = R(0, TAU), d = R(7, 40);
      const x = cxj + Math.cos(a) * d * 1.2, z = czj + Math.sin(a) * d;
      if (tall(x, z, 3.5) || !free(x, z, 1.4)) continue;
      placed.push([x, z, 1.4]);
      const s = R(0.75, 1.4), yaw = R(0, TAU);
      E.set(0, yaw, 0); Q.setFromEuler(E); P.set(x, 0, z); S.setScalar(s); M.compose(P, Q, S);
      palms.push(M.clone());
      V.set(0.75, 7, 0).applyMatrix4(M);
      const tx0 = V.x, ty0 = V.y, tz0 = V.z;
      const nf = 11 + ((rnd() * 4) | 0);
      for (let k = 0; k < nf; k++) {
        const fy = (k / nf) * TAU + R(-0.2, 0.2), pitch = R(-0.25, 0.6), fs = s * R(2.8, 3.7);
        E.set(R(-0.2, 0.2), fy, pitch, 'YZX'); Q.setFromEuler(E); P.set(tx0, ty0, tz0); S.setScalar(fs); M.compose(P, Q, S);
        fronds.push(M.clone());
      }
      n++;
    }
    const pim = new THREE.InstancedMesh(g, barkM, Math.max(1, palms.length)); pim.count = palms.length;
    palms.forEach((m, i) => pim.setMatrixAt(i, m));
    const fim = new THREE.InstancedMesh(fr, palmM, Math.max(1, fronds.length)); fim.count = fronds.length;
    fronds.forEach((m, i) => { fim.setMatrixAt(i, m); C.setRGB(R(0.7, 1), R(0.8, 1), R(0.55, 0.8), THREE.SRGBColorSpace); fim.setColorAt(i, C); });
    for (const im of [pim, fim]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere && im.computeBoundingSphere(); group.add(im); }
  }

  // bushes: low clusters of the same leaves
  {
    let n = 0, tr = 0;
    while (n < 70 && tr++ < 800) {
      const a = R(0, TAU), d = R(3.5, 34);
      const x = cxj + Math.cos(a) * d * 1.2, z = czj + Math.sin(a) * d;
      if (tall(x, z, 1.4) || !free(x, z, 0.6)) continue;
      n++;
      const k = 4 + ((rnd() * 5) | 0), hb = R(0.6, 1.5);
      for (let i = 0; i < k; i++) addLeaf(x + R(-0.7, 0.7), R(0.35, hb), z + R(-0.7, 0.7), R(0.8, 1.4), R(0.1, 0.65));
    }
  }

  // ferns
  {
    const fg = new THREE.PlaneGeometry(1, 1, 6, 2);
    const fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const u = fp.getX(i) + 0.5, v = fp.getY(i);
      const wv = 0.34 * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 1.08)));
      fp.setXYZ(i, u, 0.55 * u - 0.75 * u * u + Math.abs(v) * wv * 0.25, v * wv);
    }
    fg.computeVertexNormals();
    const list = [];
    let n = 0, tr = 0;
    while (n < 230 && tr++ < 2500) {
      const near = rnd() < 0.45;
      const a = R(0, TAU), d = near ? R(1.5, 7) : R(4, 32);
      const x = (near ? tx : cxj) + Math.cos(a) * d * 1.15, z = (near ? tz : czj) + Math.sin(a) * d;
      let s = R(0.55, 1.45);
      if (inCorridor(x, z, s * 1.2) || nearCam(x, z, 0.5) || inPond(x, z, 0.3)) continue;
      if (inFront(x, z, 0.5)) s = Math.min(s, 0.7);
      if (Math.hypot(x - tx, z - tz) < 1.3) continue;
      n++;
      const nf = 6 + ((rnd() * 4) | 0), yaw0 = R(0, TAU);
      const tint = R(0, 1);
      for (let k = 0; k < nf; k++) {
        const pitch = R(0.3, 0.8), fs = s * R(0.8, 1.1);
        E.set(R(-0.15, 0.15), yaw0 + (k / nf) * TAU + R(-0.2, 0.2), pitch, 'YZX');
        C.setRGB(0.6 + 0.35 * tint + R(-0.05, 0.05), 0.75 + 0.25 * tint, 0.45 + 0.2 * tint, THREE.SRGBColorSpace);
        list.push(x, 0.02, z, fs, E.x, E.y, E.z, C.r, C.g, C.b);
      }
    }
    // the instanced helper uses XYZ euler; build here with the YZX order instead
    const cnt = list.length / 10;
    const im = new THREE.InstancedMesh(fg, fernM, Math.max(1, cnt)); im.count = cnt;
    for (let i = 0; i < cnt; i++) {
      const o = i * 10;
      E.set(list[o + 4], list[o + 5], list[o + 6], 'YZX'); Q.setFromEuler(E);
      P.set(list[o], list[o + 1], list[o + 2]); S.setScalar(list[o + 3]); M.compose(P, Q, S); im.setMatrixAt(i, M);
      C.setRGB(list[o + 7], list[o + 8], list[o + 9]); im.setColorAt(i, C);
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere && im.computeBoundingSphere();
    group.add(im);
  }

  // the canopy, crowns and bushes: one instanced mesh
  group.add(instanced(clusterGeo(), leafM, leafs, 10, true, true));

  // grass tufts (short in the corridor), reeds by the pond
  {
    const parts = [];
    for (let k = 0; k < 3; k++) { const p = new THREE.PlaneGeometry(1, 1); p.translate(0, 0.5, 0); p.rotateY((k / 3) * Math.PI); parts.push(p); }
    const g = merge(parts);
    const nn = g.attributes.normal;
    for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
    const list = [];
    const put = (x, z, w, h, reed) => {
      C.setRGB(R(0.7, 1), R(0.8, 1), R(0.55, 0.85) * (reed ? 0.85 : 1), THREE.SRGBColorSpace);
      list.push(x, 0, z, w, h, R(0, TAU), C.r, C.g, C.b);
    };
    for (let i = 0; i < 1700; i++) {
      const x = R(cxj - 30, cxj + 32), z = R(-30, D + 8);
      if (inPond(x, z, 0.1)) continue;
      let h = R(0.25, 0.55);
      if (inCorridor(x, z, h * 0.95)) h = R(0.12, 0.27);
      if (nearCam(x, z, 0)) h = Math.min(h, 0.25);
      put(x, z, h * R(1.2, 1.8), h, false);
    }
    for (let i = 0; i < 70; i++) {
      const a = R(0, TAU), q = R(0.92, 1.15);
      put(PC.x + Math.cos(a) * PC.rx * q, PC.z + Math.sin(a) * PC.rz * q, R(0.5, 0.9), R(0.8, 1.5), true);
    }
    const cnt = list.length / 9;
    const im = new THREE.InstancedMesh(g, grassM, Math.max(1, cnt)); im.count = cnt;
    for (let i = 0; i < cnt; i++) {
      const o = i * 9;
      E.set(0, list[o + 5], 0); Q.setFromEuler(E); P.set(list[o], 0, list[o + 2]); S.set(list[o + 3], list[o + 4], list[o + 3]);
      M.compose(P, Q, S); im.setMatrixAt(i, M); C.setRGB(list[o + 6], list[o + 7], list[o + 8]); im.setColorAt(i, C);
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.receiveShadow = true; im.computeBoundingSphere && im.computeBoundingSphere();
    group.add(im);
  }

  // flowers, low among the grass and on the bushes, and a few on the lily pads
  const lily = [];
  {
    const parts = [];
    const a = new THREE.PlaneGeometry(1, 1); a.rotateX(-Math.PI / 2); parts.push(a);
    const b = new THREE.PlaneGeometry(0.8, 0.8); b.rotateX(-1.0); b.translate(0, 0.1, 0); parts.push(b);
    const d = new THREE.PlaneGeometry(0.8, 0.8); d.rotateX(-1.0); d.rotateY(Math.PI); d.translate(0, 0.1, 0); parts.push(d);
    const g = merge(parts);
    const hues = [[0.95, 0.25, 0.3], [1, 0.55, 0.2], [0.95, 0.85, 0.3], [0.85, 0.35, 0.75], [1, 0.95, 0.95], [0.95, 0.4, 0.55]];
    const list = [];
    let n = 0, tr = 0;
    while (n < 190 && tr++ < 2000) {
      const x = R(cxj - 22, cxj + 26), z = R(-22, D + 4);
      if (inPond(x, z, 0.2)) continue;
      const y = inCorridor(x, z, 0.2) || inFront(x, z, 0) ? R(0.08, 0.22) : R(0.08, 0.9);
      if (nearLine(x, y, z, 0.6)) continue;
      const hc = hues[(rnd() * hues.length) | 0];
      list.push(x, y, z, R(0.1, 0.2), R(-0.4, 0.4), R(0, TAU), R(-0.4, 0.4), hc[0], hc[1], hc[2]);
      n++;
    }
    for (let i = 0; i < 16; i++) {
      const a2 = R(0, TAU), q = Math.sqrt(R(0.05, 0.75));
      const x = PC.x + Math.cos(a2) * PC.rx * q, z = PC.z + Math.sin(a2) * PC.rz * q, s = R(0.22, 0.48);
      lily.push(x, 0.048, z, s, 0, R(0, TAU), 0);
      if (rnd() < 0.35) list.push(x, 0.07, z, R(0.12, 0.17), 0, R(0, TAU), 0, 1, 0.6, 0.8);
    }
    group.add(instanced(g, flowerM, list, 10, false, true));
  }

  // leaf litter
  const leafFlat = new THREE.PlaneGeometry(1, 1); leafFlat.rotateX(-Math.PI / 2);
  {
    const list = [];
    for (let i = 0; i < 1100; i++) {
      const near = rnd() < 0.55;
      const a = R(0, TAU), d = near ? Math.sqrt(rnd()) * 9 : R(3, 26);
      const x = (near ? tx : cxj) + Math.cos(a) * d, z = (near ? tz : czj) + Math.sin(a) * d;
      if (inPond(x, z, 0)) continue;
      const k = rnd();
      if (k < 0.35) C.setRGB(R(0.55, 0.75), R(0.32, 0.45), R(0.12, 0.2), THREE.SRGBColorSpace);
      else if (k < 0.6) C.setRGB(R(0.75, 0.95), R(0.5, 0.65), R(0.15, 0.25), THREE.SRGBColorSpace);
      else if (k < 0.85) C.setRGB(R(0.35, 0.5), R(0.25, 0.32), R(0.15, 0.2), THREE.SRGBColorSpace);
      else C.setRGB(R(0.45, 0.6), R(0.6, 0.75), R(0.25, 0.35), THREE.SRGBColorSpace);
      list.push(x, 0.012 + (i % 7) * 0.0012, z, R(0.12, 0.28), R(-0.15, 0.15), R(0, TAU), R(-0.15, 0.15), C.r, C.g, C.b);
    }
    group.add(instanced(leafFlat, oneM, list, 10, false, true));
  }

  // rocks: smooth, lumpy, moss on their tops
  {
    const g = new THREE.SphereGeometry(1, 14, 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 1 + 0.16 * Math.sin(x * 3.1 + y * 1.7) * Math.cos(z * 2.6 - x) + 0.08 * Math.sin(x * 7 + z * 5 + y * 3);
      p.setXYZ(i, x * n, Math.max(-0.25, y) * n * 0.62, z * n);
    }
    g.computeVertexNormals();
    const nr = g.attributes.normal, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const m = clamp((nr.getY(i) - 0.35) * 1.8, 0, 1);
      C.setRGB(0.78 + (0.42 - 0.78) * m, 0.76 + (0.62 - 0.76) * m, 0.72 + (0.28 - 0.72) * m, THREE.SRGBColorSpace);
      col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const list = [];
    let n = 0, tr = 0;
    while (n < 40 && tr++ < 600) {
      const a = R(0, TAU), d = R(4, 34);
      const x = cxj + Math.cos(a) * d * 1.2, z = czj + Math.sin(a) * d, s = R(0.25, 1.5);
      if (tall(x, z, s) || !free(x, z, s)) continue;
      n++; list.push(x, -0.05, z, s, R(-0.2, 0.2), R(0, TAU), R(-0.2, 0.2), R(0.85, 1), R(0.85, 1), R(0.85, 1));
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + R(-0.1, 0.1), q = R(1.0, 1.12), s = R(0.25, 0.7);
      list.push(PC.x + Math.cos(a) * PC.rx * q, -0.04, PC.z + Math.sin(a) * PC.rz * q, s, 0, R(0, TAU), 0, 0.8, 0.82, 0.8);
    }
    for (let i = 0; i < 5; i++) { // by the great tree's roots, behind it
      const a = R(-2.6, -0.4), d = R(2.5, 4.5), x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d, s = R(0.3, 0.7);
      if (!inCorridor(x, z, s)) list.push(x, -0.04, z, s, 0, R(0, TAU), 0, 0.9, 0.9, 0.9);
    }
    group.add(instanced(g, rockM, list, 10, true, true));
  }

  // the forest floor under the trees, the pond and its mud
  {
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshStandardMaterial({ map: floorT, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const fl = mesh(g, m, false, true);
    fl.position.set(cxj + 3, 0.004, -5); fl.scale.set(56, 1, 46); fl.renderOrder = -1;
    group.add(fl);
    const sh = new THREE.Shape();
    for (let k = 0; k <= 48; k++) {
      const a = (k / 48) * TAU, w = 1 + 0.08 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7);
      const x = Math.cos(a) * PC.rx * w, y = Math.sin(a) * PC.rz * w;
      if (k === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
    }
    const water = new THREE.ShapeGeometry(sh, 4); water.rotateX(-Math.PI / 2);
    scaleUV(water, 0.35, 0.35);
    const mud = new THREE.ShapeGeometry(sh, 4); mud.rotateX(-Math.PI / 2); mud.scale(1.16, 1, 1.22);
    const wm = new THREE.MeshStandardMaterial({ color: 0x10282a, roughness: 0.05, metalness: 0.15, normalMap: rippleT, normalScale: new THREE.Vector2(0.3, 0.3), transparent: true, opacity: 0.92, envMapIntensity: 1.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    const mm = new THREE.MeshStandardMaterial({ color: 0x2c231a, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const wMesh = mesh(water, wm, false, true); wMesh.position.set(PC.x, 0.035, PC.z);
    const mMesh = mesh(mud, mm, false, true); mMesh.position.set(PC.x, 0.016, PC.z);
    group.add(mMesh, wMesh);
    const pad = new THREE.CircleGeometry(1, 16, 0.35, TAU - 0.35); pad.rotateX(-Math.PI / 2);
    const lm = new THREE.MeshStandardMaterial({ color: 0x3d6a2c, roughness: 0.45, side: THREE.DoubleSide });
    group.add(instanced(pad, lm, lily, 7, false, true));
  }

  // the far treeline, two rings deep
  {
    const Rr = clamp(1.4 * D + 45, 60, 150);
    const a = new THREE.CylinderGeometry(Rr, Rr, Rr * 0.3, 64, 1, true); a.translate(0, Rr * 0.15 - 1, 0); scaleUV(a, 7, 1);
    const b = new THREE.CylinderGeometry(Rr * 0.78, Rr * 0.78, Rr * 0.22, 64, 1, true); b.translate(0, Rr * 0.11 - 1, 0); scaleUV(b, 6, 1);
    const ub = b.attributes.uv; for (let i = 0; i < ub.count; i++) ub.setX(i, ub.getX(i) + 0.37);
    const g = merge([a, b]);
    const col = new THREE.Color(0x2a3a34);
    if (c.far && c.far.isColor) col.lerp(c.far, 0.25);
    const m = new THREE.MeshBasicMaterial({ map: lineT, color: col, alphaTest: 0.5, side: THREE.DoubleSide });
    const ring = mesh(g, m, false, false);
    ring.position.set(cxj, 0, czj);
    group.add(ring);
  }

  // shafts of low sun through the trees behind
  const rayMat = new THREE.MeshBasicMaterial({ map: rayT, color: 0xffb27a, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false });
  {
    const parts = [];
    const down = v3(-sun.x, -sun.y, -sun.z);
    const zAx = v3(0, 0, 1);
    const nrm = zAx.clone().addScaledVector(down, -zAx.dot(down)).normalize();
    const yAx = sun.clone(), xAx = new THREE.Vector3().crossVectors(yAx, nrm).normalize();
    const B = new THREE.Matrix4().makeBasis(xAx, yAx, nrm);
    for (let k = 0; k < 7; k++) {
      const sx = R(bx - 5, bx + 14), sy = R(11, 19), sz = R(-14, -4.5);
      const len = Math.min(26, sy / Math.max(0.2, sun.y) * 1.05), w = R(1.2, 3.2);
      const g = new THREE.PlaneGeometry(1, 1); g.translate(0, -0.5, 0); g.scale(w, len, 1);
      g.applyMatrix4(B); g.translate(sx, sy, sz);
      parts.push(g);
    }
    const rays = mesh(merge(parts), rayMat, false, false);
    rays.renderOrder = 5;
    group.add(rays);
  }

  /* ---------- the living things: fireflies, motes, shaken leaves ---------- */
  const NF = 110, ffB = new Float32Array(NF * 7);
  {
    let n = 0, tr = 0;
    while (n < NF && tr++ < 4000) {
      const a = R(0, TAU), d = R(2.5, 26);
      const x = cxj + 2 + Math.cos(a) * d * 1.2, z = czj + Math.sin(a) * d, y = R(0.3, 3.8);
      if (inCorridor(x, z, 0.9) || nearLine(x, y, z, 1.2) || nearCam(x, z, 1)) continue;
      const o = n * 7;
      ffB[o] = x; ffB[o + 1] = y; ffB[o + 2] = z; ffB[o + 3] = R(0, TAU); ffB[o + 4] = R(0.00025, 0.0007); ffB[o + 5] = R(0.0012, 0.003); ffB[o + 6] = R(0, TAU);
      n++;
    }
  }
  const ffPos = new Float32Array(NF * 3), ffCol = new Float32Array(NF * 3);
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  ffGeo.setAttribute('color', new THREE.BufferAttribute(ffCol, 3));
  const ffMat = new THREE.PointsMaterial({ size: 0.16, map: glowT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, sizeAttenuation: true, toneMapped: false });
  const ff = new THREE.Points(ffGeo, ffMat); ff.frustumCulled = false; ff.renderOrder = 6;
  group.add(ff);

  const ND = 240, dB = new Float32Array(ND * 6);
  {
    let n = 0, tr = 0;
    while (n < ND && tr++ < 5000) {
      const inShaft = rnd() < 0.7;
      const x = inShaft ? R(bx - 4, bx + 12) : R(cxj - 18, cxj + 22), y = inShaft ? R(0.4, 9) : R(0.4, 5), z = inShaft ? R(-11, -2.6) : R(-16, 1);
      if (inCorridor(x, z, 0.5) || nearLine(x, y, z, 1)) continue;
      const o = n * 6;
      dB[o] = x; dB[o + 1] = y; dB[o + 2] = z; dB[o + 3] = R(0, TAU); dB[o + 4] = R(0.00008, 0.00025); dB[o + 5] = R(0, TAU);
      n++;
    }
  }
  const dPos = new Float32Array(ND * 3), dCol = new Float32Array(ND * 3);
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
  const dMat = new THREE.PointsMaterial({ size: 0.05, map: glowT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, sizeAttenuation: true, toneMapped: false });
  const dust = new THREE.Points(dGeo, dMat); dust.frustumCulled = false; dust.renderOrder = 6;
  group.add(dust);

  const NL = 30, flB = new Float32Array(NL * 10);
  for (let i = 0; i < NL; i++) {
    const o = i * 10;
    let z = R(-0.95, 1.6); if (Math.abs(z) < 0.3) z = z < 0 ? -0.3 - rnd() * 0.4 : 0.3 + rnd() * 0.5;
    flB[o] = R(-0.45, 0.5); flB[o + 1] = R(0.05, 0.9); flB[o + 2] = z;     // (from the branch the monkey is on, wherever that is)
    flB[o + 3] = R(0.02, 0.6);      // let go after
    flB[o + 4] = R(0.55, 1.05);     // falling speed
    flB[o + 5] = R(0.18, 0.42);     // sway
    flB[o + 6] = R(1.6, 3.2);       // sway rate
    flB[o + 7] = R(0, TAU);         // phase
    flB[o + 8] = R(0.1, 0.2);       // size
    flB[o + 9] = R(0, TAU);         // yaw
  }
  const fallM = new THREE.InstancedMesh(leafFlat, oneM, NL);
  for (let i = 0; i < NL; i++) {
    const k = rnd();
    if (k < 0.5) C.setRGB(R(0.45, 0.6), R(0.65, 0.8), R(0.25, 0.35), THREE.SRGBColorSpace);
    else C.setRGB(R(0.75, 0.95), R(0.6, 0.75), R(0.2, 0.3), THREE.SRGBColorSpace);
    fallM.setColorAt(i, C);
  }
  if (fallM.instanceColor) fallM.instanceColor.needsUpdate = true;
  fallM.castShadow = true; fallM.receiveShadow = true; fallM.frustumCulled = false;
  group.add(fallM);

  /* ---------- the frame ---------- */
  const FLEX_A = 0.075, FLEX_W = TAU * 2.1, FLEX_TAU = 0.75, ARM = 1.0;
  const KF = 3; // how fast a falling leaf reaches its speed
  let latchT = NaN, latchNow = 0;
  const lastLeafT = { v: NaN };
  const setLeaves = (te) => {
    for (let i = 0; i < NL; i++) {
      const o = i * 10;
      const tau = te - flB[o + 3];
      if (!(tau > 0)) { S.setScalar(0); P.set(flB[o], flB[o + 1], flB[o + 2]); Q.identity(); M.compose(P, Q, S); fallM.setMatrixAt(i, M); continue; }
      const v = flB[o + 4], y0 = flB[o + 1] + OY;
      const tLand = (y0 - 0.02) / v + 1 / KF;
      const tc = Math.min(tau, tLand);
      const y = Math.max(0.018, y0 - v * (tc - (1 - Math.exp(-KF * tc)) / KF));
      const sw = flB[o + 5] * Math.min(1, tc * 1.5), w = flB[o + 6], ph = flB[o + 7];
      const x = flB[o] + OX + Math.sin(tc * w + ph) * sw - 0.12 * tc;
      const z = flB[o + 2] + Math.cos(tc * w * 0.7 + ph) * sw * 0.7;
      const landed = tau >= tLand;
      if (landed) E.set(0, flB[o + 9] + tLand * 0.8, 0);
      else E.set(Math.sin(tc * w + ph) * 0.9, flB[o + 9] + tc * 0.8, Math.cos(tc * w * 1.3 + ph) * 0.6);
      Q.setFromEuler(E); P.set(x, y, z); S.setScalar(flB[o + 8]);
      M.compose(P, Q, S); fallM.setMatrixAt(i, M);
    }
    fallM.instanceMatrix.needsUpdate = true;
  };
  setLeaves(0);

  let lastF = null;
  let OX = bx, OY = by, onEnd = ends[0];
  return (t, now, done, fNow) => {
    try {
      // which branch the monkey is on now (it can be moved without the place being made again)
      if (multi && fNow && fNow !== lastF) {
        lastF = fNow;
        try { const p = fNow.bodies[1].pos(0); let best = ends[0], bd = Infinity; for (const e of ends) { const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2; if (d < bd) { bd = d; best = e; } } if (best !== onEnd) { onEnd.g.rotation.set(0, 0, 0); onEnd = best; OX = best.x; OY = best.y; lastLeafT.v = NaN; } } catch (e) { /* keep the last */ }
      }
      const tt = fin(t, 0), nn = fin(now, 0);
      let te = tt;
      if (done && tt > 0) {
        if (latchT !== tt) { latchT = tt; latchNow = nn; }
        te = tt + Math.max(0, nn - latchNow) / 1000;
      } else latchT = NaN;

      // the branch: held down by the monkey, then free — it springs up and rings down
      const disp = te > 0 ? FLEX_A * (1 - Math.exp(-te / FLEX_TAU) * Math.cos(FLEX_W * te)) : 0;
      const ring = te > 0 ? 0.012 * Math.exp(-te / 0.5) * Math.sin(TAU * 3.3 * te) : 0;
      if (onEnd.axis === 'z') { onEnd.g.rotation.x = -Math.atan(disp / ARM); onEnd.g.rotation.z = ring; }
      else { onEnd.g.rotation.z = -Math.atan((disp * 1.6) / onEnd.arm); onEnd.g.rotation.x = ring; }

      if (te !== lastLeafT.v) { lastLeafT.v = te; setLeaves(te); }

      // fireflies: they wander, and blink
      const s = nn;
      for (let i = 0; i < NF; i++) {
        const o = i * 7, ph = ffB[o + 3], w = ffB[o + 4], bw = ffB[o + 5];
        ffPos[i * 3] = ffB[o] + Math.sin(s * w + ph) * 0.7 + Math.sin(s * w * 2.3 + ph * 1.7) * 0.25;
        ffPos[i * 3 + 1] = ffB[o + 1] + Math.sin(s * w * 1.4 + ph * 0.6) * 0.35;
        ffPos[i * 3 + 2] = ffB[o + 2] + Math.cos(s * w * 0.9 + ph) * 0.7;
        const b = Math.pow(Math.max(0, Math.sin(s * bw + ffB[o + 6])), 6);
        ffCol[i * 3] = 0.75 * b; ffCol[i * 3 + 1] = 1.0 * b; ffCol[i * 3 + 2] = 0.35 * b;
      }
      ffGeo.attributes.position.needsUpdate = true; ffGeo.attributes.color.needsUpdate = true;

      // motes: slow, catching the light now and then
      for (let i = 0; i < ND; i++) {
        const o = i * 6, ph = dB[o + 3], w = dB[o + 4];
        dPos[i * 3] = dB[o] + Math.sin(s * w + ph) * 0.45;
        dPos[i * 3 + 1] = dB[o + 1] + Math.sin(s * w * 0.6 + ph * 2) * 0.35;
        dPos[i * 3 + 2] = dB[o + 2] + Math.cos(s * w * 1.3 + ph) * 0.4;
        const b = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(s * w * 6 + dB[o + 5])), 3);
        dCol[i * 3] = 0.55 * b; dCol[i * 3 + 1] = 0.4 * b; dCol[i * 3 + 2] = 0.25 * b;
      }
      dGeo.attributes.position.needsUpdate = true; dGeo.attributes.color.needsUpdate = true;

      rayMat.opacity = 0.14 + 0.03 * Math.sin(s * 0.0007) + 0.015 * Math.sin(s * 0.0019 + 1.3);
      if (rippleT) { rippleT.offset.x = (s * 0.000012) % 1; rippleT.offset.y = (s * 0.000007) % 1; }
    } catch (e) { /* a frame never throws */ }
  };
}
