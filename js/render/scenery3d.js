// scenery3d.js — the country round a scene description's course (js/render/course3d.js): trees that read
// as trees, grass, ferns and flowers in the foreground, rocks, a worn floor under the action, fields seen
// from the air, a far treeline two rings deep and ridges in the haze. Depth in three layers — undergrowth
// and stones in front, trees behind the motion, silhouettes on the horizon — made the way the jungle is
// made (js/render/sets3d/jungle.js): instanced, alpha-tested clusters of painted leaves on flared trunks,
// a painted treeline, a floor that fades out at its edge.
//
// No imports: THREE and the painter (c.tex) come in on c. Every texture is painted once, by name, and kept.
// Each leaf cluster is tinted by where it is in its crown (lit on top and on the sun's side, dark under).
// Nothing here moves.

const TAU = Math.PI * 2;
/** Break a rounded lump into a rock: cut it by k planes at random, each pushing what lies beyond it back onto it, so
    it has the flat faces and sharp edges a stone broken off a bed has. (Its normals are then the faces'.) */
export function fracture(THREE, geo, rnd, k = 8) {
  const q = geo.attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let j = 0; j < k; j++) {
    n.set(rnd() * 2 - 1, rnd() * 1.6 - 0.4, rnd() * 2 - 1).normalize(); const d = 0.55 + rnd() * 0.3;
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const e = v.dot(n) - d; if (e > 0) { v.addScaledVector(n, -e); q.setXYZ(i, v.x, v.y, v.z); } }
  }
  q.needsUpdate = true; return geo;
}
const lcg = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const wrap3 = (w, h, fn) => { for (let dx = -w; dx <= w; dx += w) for (let dy = -h; dy <= h; dy += h) fn(dx, dy); };

/* ── the painters ─────────────────────────────────────────────────────────────── */

function leafShape(g, L, W) {
  g.beginPath(); g.moveTo(0, 0);
  g.quadraticCurveTo(L * 0.42, -W * 0.8, L, 0);
  g.quadraticCurveTo(L * 0.42, W * 0.8, 0, 0);
  g.closePath();
}
function drawLeaf(g, x, y, ang, L, W, hue, sat, lit) {
  g.save(); g.translate(x, y); g.rotate(ang);
  leafShape(g, L, W);
  const gr = g.createLinearGradient(0, -W, L * 0.3, W);
  gr.addColorStop(0, `hsl(${hue},${sat}%,${lit + 7}%)`); gr.addColorStop(1, `hsl(${hue + 5},${sat - 6}%,${lit - 7}%)`);
  g.fillStyle = gr; g.fill();
  g.strokeStyle = `hsla(${hue + 8},${sat}%,${lit + 18}%,0.55)`; g.lineWidth = Math.max(0.8, W * 0.08);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.94, 0); g.stroke();
  g.restore();
}
/** A spray of small leaves, dense in the middle and ragged at its rim (an oak's, an ash's, a beech's). */
function paintCluster(g, w, h) {
  const r = lcg(57); g.clearRect(0, 0, w, h);
  // twigs first, then three layers of leaves: the deep ones dark, the outer ones catching the light
  g.strokeStyle = 'rgba(58,44,30,0.9)'; g.lineWidth = 2;
  for (let k = 0; k < 7; k++) { const a = r() * TAU; g.beginPath(); g.moveTo(w / 2, h / 2); g.quadraticCurveTo(w / 2 + Math.cos(a + 0.4) * w * 0.18, h / 2 + Math.sin(a + 0.4) * h * 0.18, w / 2 + Math.cos(a) * w * 0.36, h / 2 + Math.sin(a) * h * 0.34); g.stroke(); }
  for (let layer = 0; layer < 3; layer++) {
    const n = [70, 60, 40][layer];
    for (let k = 0; k < n; k++) {
      const a = r() * TAU, d = Math.pow(r(), 0.7) * w * (0.42 - layer * 0.06), x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d * 0.88;
      const L = w * (0.075 + r() * 0.05), W = L * (0.46 + r() * 0.14);
      drawLeaf(g, x, y, a + (r() - 0.5) * 1.4, L, W, 84 + r() * 30, 40 + r() * 16, 24 + layer * 8 + r() * 10 + (y < h / 2 ? 4 : 0));
    }
  }
}
/** A conifer's spray: a twig along the card's length with needles combed out either side, drooping at the tip. */
function paintSpray(g, w, h) {
  const r = lcg(29); g.clearRect(0, 0, w, h);
  const mid = h / 2;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 260; i++) {
    const u = r(), x = 4 + u * (w - 8), reach = h * 0.46 * (1 - 0.7 * u) * (0.6 + 0.4 * r()), sd = r() < 0.5 ? -1 : 1;
    const lit = pass ? 26 + r() * 16 : 12 + r() * 10;
    g.strokeStyle = `hsl(${150 + r() * 25},${28 + r() * 18}%,${lit}%)`; g.lineWidth = pass ? 1.4 : 2.2;
    g.beginPath(); g.moveTo(x, mid); g.lineTo(x + reach * 0.55, mid + sd * reach); g.stroke();
  }
  g.strokeStyle = 'rgba(52,40,30,1)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, mid); g.lineTo(w, mid); g.stroke();
}
function paintTuft(g, w, h) {
  const r = lcg(97); g.clearRect(0, 0, w, h);
  for (let k = 0; k < 52; k++) {
    const x0 = w * (0.15 + r() * 0.7), lean = (r() - 0.5) * w * 0.55, top = h * (0.04 + r() * 0.5), wd = 1.6 + r() * 2.8;
    const gr = g.createLinearGradient(0, h, 0, top);
    gr.addColorStop(0, '#2c421c'); gr.addColorStop(0.55, `hsl(${76 + r() * 24},${38 + r() * 16}%,${32 + r() * 14}%)`); gr.addColorStop(1, `hsl(${62 + r() * 16},${40 + r() * 14}%,${56 + r() * 14}%)`);
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(x0 - wd, h); g.quadraticCurveTo(x0 + lean * 0.3, (top + h) / 2, x0 + lean, top); g.quadraticCurveTo(x0 + lean * 0.3 + wd, (top + h) / 2, x0 + wd, h); g.closePath(); g.fill();
  }
}
function paintFern(g, w, h) {
  const r = lcg(83); g.clearRect(0, 0, w, h);
  const mid = h / 2, n = 30;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, x = 6 + u * (w - 12), grow = Math.min(1, u * 8) * (1 - 0.75 * Math.pow(u, 1.6));
    const L = h * 0.44 * grow, W = Math.max(2, L * 0.34);
    for (const sd of [-1, 1]) drawLeaf(g, x, mid, -sd * (1.12 + (r() - 0.5) * 0.12), L, W, 96 + r() * 12, 44, 30 + r() * 10);
  }
  g.strokeStyle = 'rgba(70,95,40,1)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, mid); g.lineTo(w, mid); g.stroke();
}
/** Wild flowers on their stems: daisies and buttercups, a few of each. */
function paintFlowers(g, w, h) {
  const r = lcg(131); g.clearRect(0, 0, w, h);
  for (let k = 0; k < 9; k++) {
    const x = w * (0.12 + r() * 0.76), top = h * (0.1 + r() * 0.45), daisy = r() < 0.6, s = w * (0.045 + r() * 0.03);
    g.strokeStyle = '#3f6a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + (r() - 0.5) * 8, h); g.quadraticCurveTo(x + (r() - 0.5) * 10, (h + top) / 2, x, top); g.stroke();
    g.fillStyle = daisy ? '#fbfaf2' : '#f2c62a';
    for (let p = 0; p < (daisy ? 9 : 5); p++) { const a = (p / (daisy ? 9 : 5)) * TAU; g.beginPath(); g.ellipse(x + Math.cos(a) * s * 0.7, top + Math.sin(a) * s * 0.7, s * (daisy ? 0.62 : 0.55), s * (daisy ? 0.24 : 0.42), a, 0, TAU); g.fill(); }
    g.fillStyle = daisy ? '#f0b81e' : '#c48a12'; g.beginPath(); g.arc(x, top, s * 0.32, 0, TAU); g.fill();
  }
}
/** The far edge of the land: broadleaf crowns, round and billowing, three rows deep, each row a shade nearer the sky;
    each crown lit from above and shaded under. (No poplars: a row of spires reads as a town.) */
function paintTreeline(g, w, h) {
  const r = lcg(151); g.clearRect(0, 0, w, h);
  const rows = [[208, 0.62, 0.3], [168, 0.74, 0.26], [126, 0.86, 0.2]];
  for (const [v, base, tall] of rows) {
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, h * base, w, h * (1 - base));
    let x = 0;
    while (x < w) {
      const rad = h * (0.045 + r() * 0.06), top = h * base - h * tall * (0.35 + r() * 0.65);
      for (const dx of [-w, 0, w]) {
        const cx = x + dx;
        // a crown: a few rounded lobes over a body, a trunk of shadow under it
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.beginPath(); g.ellipse(cx, top + rad * 0.9, rad * 1.05, rad * 0.95, 0, 0, TAU); g.fill();
        for (let k = 0; k < 4; k++) { const a = Math.PI * (1.1 + k * 0.27), q = rad * (0.5 + r() * 0.25); g.beginPath(); g.arc(cx + Math.cos(a) * rad * 0.75, top + rad * 0.9 + Math.sin(a) * rad * 0.6, q, 0, TAU); g.fill(); }
        g.fillRect(cx - rad * 1.02, top + rad * 0.9, rad * 2.04, h * base - top - rad * 0.9 + 2);
        const sh = g.createLinearGradient(0, top, 0, h * base);
        sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(0.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.12)');
        g.fillStyle = sh; g.beginPath(); g.ellipse(cx, top + rad * 0.9, rad * 1.0, rad * 0.9, 0, 0, TAU); g.fill();
      }
      x += rad * (1.1 + r() * 0.8);
    }
  }
  g.clearRect(0, 0, w, 3);
}
/** The worn ground under the action: grass in patches, earth showing through, clover, a few fallen leaves and flowers;
    it fades to nothing at its rim, so it lies on the field without an edge. */
function paintFloor(g, w, h) {
  const r = lcg(173); g.fillStyle = '#5c7a3e'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 300; k++) {
    const x = r() * w, y = r() * h, rad = 6 + r() * 42, a = 0.1 + r() * 0.22, pick = r();
    const col = pick < 0.3 ? '44,62,28' : pick < 0.55 ? '120,138,70' : pick < 0.75 ? '98,80,54' : pick < 0.9 ? '74,98,46' : '150,150,96';
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let k = 0; k < 2600; k++) { const x = r() * w, y = r() * h, v = r(); g.strokeStyle = v < 0.5 ? `rgba(40,60,24,${0.3 + r() * 0.3})` : `rgba(170,190,110,${0.2 + r() * 0.3})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 4); g.stroke(); }
  for (let k = 0; k < 160; k++) { const x = r() * w, y = r() * h; g.fillStyle = `rgba(${70 + r() * 30 | 0},${110 + r() * 30 | 0},${50 + r() * 20 | 0},0.8)`; for (let p = 0; p < 3; p++) { g.beginPath(); g.arc(x + Math.cos(p * 2.1) * 2, y + Math.sin(p * 2.1) * 2, 2, 0, TAU); g.fill(); } }
  for (let k = 0; k < 90; k++) { g.fillStyle = r() < 0.6 ? 'rgba(250,250,240,0.95)' : 'rgba(242,200,50,0.95)'; g.beginPath(); g.arc(r() * w, r() * h, 1.4 + r() * 1.2, 0, TAU); g.fill(); }
  for (let k = 0; k < 70; k++) { const x = r() * w, y = r() * h, L = 4 + r() * 6; g.save(); g.translate(x, y); g.rotate(r() * TAU); leafShape(g, L, L * 0.45); g.fillStyle = `hsla(${24 + r() * 30},${45 + r() * 20}%,${28 + r() * 18}%,0.85)`; g.fill(); g.restore(); }
  g.globalCompositeOperation = 'destination-in';
  const q = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.5, 'rgba(0,0,0,0.9)'); q.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
}
function paintBark(g, w, h) {
  const r = lcg(31); g.fillStyle = '#5f5448'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 30; k++) { const x = r() * w, y = r() * h, rad = 14 + r() * 40, dark = r() < 0.55, a = 0.1 + r() * 0.14; wrap3(w, h, (dx, dy) => { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); const c = dark ? '36,30,24' : '160,150,130'; q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); }); }
  for (let k = 0; k < 18; k++) { const x0 = (k + r() * 0.6) * (w / 18), amp = 2 + r() * 4, ph = r() * TAU; for (const dx of [-w, 0, w]) { g.beginPath(); for (let y = 0; y <= h; y += 8) { const x = x0 + dx + amp * Math.sin((y / h) * TAU * 2 + ph); if (!y) g.moveTo(x, y); else g.lineTo(x, y); } g.strokeStyle = 'rgba(26,20,14,0.85)'; g.lineWidth = 1.5 + r() * 2.5; g.stroke(); } }
  for (let k = 0; k < 40; k++) { const x = r() * w, y = r() * h; g.fillStyle = r() < 0.5 ? 'rgba(96,120,60,0.45)' : 'rgba(190,196,170,0.35)'; g.beginPath(); g.ellipse(x, y, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, TAU); g.fill(); }
}
function paintShadow(g, w, h) {
  const q = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  q.addColorStop(0, 'rgba(0,0,0,0.62)'); q.addColorStop(0.45, 'rgba(0,0,0,0.32)'); q.addColorStop(1, 'rgba(0,0,0,0)');
  g.clearRect(0, 0, w, h); g.fillStyle = q; g.fillRect(0, 0, w, h);
}

/* ── painters for the made things (js/render/course3d.js): a road, timber, dressed stone ── */

/** A country road's tarmac, 7.2 m across (canvas top is the far verge), worn where the wheels go, patched and cracked. */
export function paintTarmac(c, w, h) {
  const r = lcg(7);
  c.fillStyle = '#45474b'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = 40 + r() * 90; c.fillStyle = `rgba(${v},${v},${v + 4},${0.25 + r() * 0.4})`; c.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6); }
  const zy = (z) => ((z + 3.6) / 7.2) * h;
  // the verges: grit and a little mud washed onto the edge
  for (const [y0, y1] of [[0, h * 0.07], [h, h * 0.93]]) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(110,100,80,0.55)'); g.addColorStop(1, 'rgba(110,100,80,0)'); c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0)); }
  // where the wheels go: darker and smoother
  const track = (z, half, a) => { const y = zy(z), hw = (half / 7.2) * h, g = c.createLinearGradient(0, y - hw, 0, y + hw); g.addColorStop(0, 'rgba(14,14,16,0)'); g.addColorStop(0.5, `rgba(14,14,16,${a})`); g.addColorStop(1, 'rgba(14,14,16,0)'); c.fillStyle = g; c.fillRect(0, y - hw, w, hw * 2); };
  for (const z of [-2.7, -0.9, 0.9, 2.7]) track(z, 0.4, 0.26);
  // patches of newer tar, a drain cover's ring, cracks
  c.fillStyle = 'rgba(10,10,12,0.22)'; c.fillRect(w * 0.18, zy(0.3), w * 0.12, zy(2.2) - zy(0.3));
  c.fillStyle = 'rgba(150,146,138,0.12)'; c.fillRect(w * 0.6, zy(-3.0), w * 0.15, zy(-0.9) - zy(-3.0));
  c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    let x = ((i + 0.2 + 0.6 * r()) * w) / 7, y = h * (0.05 + 0.5 * r()); const y1 = y + h * (0.15 + 0.35 * r());
    c.strokeStyle = `rgba(12,12,14,${0.35 + r() * 0.25})`; c.lineWidth = 0.9 + r() * 0.9; c.beginPath(); c.moveTo(x, y);
    while (y < y1) { y += 5 + r() * 9; x += (r() - 0.5) * 6; c.lineTo(x, Math.min(y, y1)); }
    c.stroke();
  }
}
/** A painted line's dash: white, chipped. */
export function paintDash(c, w, h) {
  const r = lcg(11);
  c.fillStyle = '#ecebe4'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.3)' : 'rgba(90,90,90,0.22)'; c.fillRect(r() * w, r() * h, 2 + r() * 8, 1 + r() * 2); }
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(0,0,0,${0.35 + r() * 0.6})`; const e = r(), x = e < 0.3 ? r() * 5 : e < 0.6 ? w - r() * 6 : r() * w; c.fillRect(x, r() * h, 1 + r() * 5, 1 + r() * 2.5); }
  c.globalCompositeOperation = 'source-over';
}
/** Planks side by side, along the canvas's height: grain, joints, a knot or two. */
export function paintPlanks(c, w, h) {
  const r = lcg(37), n = 6, pw = w / n;
  for (let k = 0; k < n; k++) {
    const g = 0.82 + r() * 0.36;
    c.fillStyle = `rgb(${(150 * g) | 0},${(108 * g) | 0},${(68 * g) | 0})`; c.fillRect(k * pw, 0, pw, h);
    for (let q = 0; q < 14; q++) { c.fillStyle = r() < 0.5 ? 'rgba(60,36,16,0.2)' : 'rgba(230,190,140,0.14)'; c.fillRect(k * pw + 3 + r() * (pw - 6), 0, 1 + r() * 1.5, h); }
    if (r() < 0.6) { const y = r() * h; c.fillStyle = 'rgba(70,40,18,0.6)'; c.beginPath(); c.ellipse(k * pw + pw * (0.3 + r() * 0.4), y, 3 + r() * 3, 6 + r() * 6, 0, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(34,20,8,0.7)'; c.fillRect(k * pw, 0, 2, h);
    c.fillStyle = 'rgba(34,20,8,0.5)'; for (const y of [h * r(), h * r()]) c.fillRect(k * pw, y, pw, 2);
  }
}
/** Dressed stone in courses: blocks of different lengths, the joints set back, warm and cool stones mixed. */
export function paintStoneWall(c, w, h) {
  const r = lcg(11);
  c.fillStyle = '#5c5448'; c.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  for (let j = 0; j < rows; j++) {
    const n = 3 + (j % 3), ws = []; let sum = 0;
    for (let k = 0; k < n; k++) { const q = 0.7 + r() * 0.8; ws.push(q); sum += q; }
    let x = -r() * w * 0.2;
    for (let k = 0; k < n; k++) {
      const bw = (ws[k] / sum) * w, g = 140 + r() * 55, warm = 6 + r() * 20, col = `rgb(${(g + warm) | 0},${(g + warm * 0.45) | 0},${(g - warm * 0.6) | 0})`;
      for (let rep = 0; rep < 2; rep++) {
        const xx = x + rep * w, yy = j * rh;
        c.fillStyle = col; c.fillRect(xx + 3, yy + 3, bw - 6, rh - 6);
        c.fillStyle = 'rgba(255,246,222,0.14)'; c.fillRect(xx + 3, yy + 3, bw - 6, 4);
        c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(xx + 3, yy + rh - 7, bw - 6, 4);
      }
      x += bw;
    }
  }
  for (let k = 0; k < 30; k++) { const x = r() * w, y = r() * h, rad = 20 + r() * 70, dark = r() < 0.6, a = 0.08 + r() * 0.12; wrap3(w, h, (dx, dy) => { const q = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); const k2 = dark ? '40,44,30' : '255,238,200'; q.addColorStop(0, `rgba(${k2},${a})`); q.addColorStop(1, `rgba(${k2},0)`); c.fillStyle = q; c.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); }); }
}

/** Value noise, 0..1. */
export function noise2(x, y) {
  const hs = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hs(i, j), b = hs(i + 1, j), c = hs(i, j + 1), d = hs(i + 1, j + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/** The country's makings, for one scene. */
export function makeScenery(c, { seed = 7, sun = [-0.16, 2, 0.62], snow = false } = {}) {
  const { THREE } = c, rnd = lcg(seed * 7919 + 13);
  const R = (a, b) => a + (b - a) * rnd();
  const S = new THREE.Vector3(...sun).normalize();
  const tex = (name, w, h, paint, srgb = true) => { try { return c.tex ? c.tex(name, w, h, paint, srgb) : null; } catch { return null; } };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
  const srgb = (r, g, b) => (THREE.SRGBColorSpace ? C.setRGB(r, g, b, THREE.SRGBColorSpace) : C.setRGB(r, g, b));
  // (what tools/peek3d.mjs, which has no painted textures, takes each to be: its mask's shape and its mean colour)
  const peek = (m, kind, tint) => { if (kind) m.userData.peek = kind; if (tint) m.userData.peekTint = tint; return m; };
  const leafM = peek(std({ map: tex('scenery-cluster', 256, 256, paintCluster), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.7 }), 'leaf', [0.2, 0.32, 0.09]);
  const coreM = peek(std({ color: 0x1b2c14, roughness: 0.95 }), null, null);
  const barkM = peek(std({ map: tex('scenery-bark', 128, 256, paintBark), color: 0xc8c0b4, roughness: 0.95 }), null, [0.25, 0.21, 0.17]);
  const sprayM = peek(std({ map: tex('scenery-spray', 256, 128, paintSpray), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 }), 'spray', [0.05, 0.12, 0.09]);
  const needleM = peek(std({ color: 0x1d3a33, roughness: 0.92, vertexColors: true, flatShading: true }), null, null);
  const tuftM = peek(std({ map: tex('scenery-tuft', 128, 128, paintTuft), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9, color: snow ? 0xc7d0c0 : 0xffffff }), 'tuft', [0.2, 0.3, 0.1]);
  const fernM = peek(std({ map: tex('scenery-fern', 256, 128, paintFern), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.75 }), 'spray', [0.15, 0.3, 0.07]);
  const flowerM = peek(std({ map: tex('scenery-flowers', 128, 128, paintFlowers), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7 }), 'tuft', [0.5, 0.5, 0.3]);
  const lineT = tex('scenery-treeline', 1024, 256, paintTreeline), floorT = tex('scenery-floor', 512, 512, paintFloor), shadowT = tex('scenery-shadow', 128, 128, paintShadow);
  const inst = (geo, mat, n, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.count = n; m.castShadow = shadow; m.receiveShadow = true; return m; };
  const done = (...ms) => { for (const m of ms) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere?.(); } };
  // a limb from a to b: a tapered cylinder of height 1 along y, set between them
  const limb = (m, k, a, b, r) => { D.subVectors(b, a); const L = D.length(); Q.setFromUnitVectors(UP, D.normalize()); m.setMatrixAt(k, M4.compose(a, Q, SC.set(r, L, r))); };

  /* the geometries, made once */
  let trunkG = null, clusterG = null, sprayG = null, coneG = null, fernG = null, cardG = null;
  const trunkGeo = () => trunkG ||= (() => {
    // a trunk 1 high and 1 across at its foot: flared into roots, fluted, narrowing to the crown
    const pts = []; for (let k = 0; k <= 14; k++) { const y = Math.pow(k / 14, 1.4); pts.push(new THREE.Vector2(0.5 * (1 - 0.5 * y) + 0.42 * Math.exp(-y * 22), y)); }
    const g = new THREE.LatheGeometry(pts, 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = Math.atan2(z, x), fl = 1 + 0.14 * Math.sin(5 * th + 1) * Math.exp(-y * 9) + 0.04 * Math.sin(11 * th); p.setXYZ(i, x * fl, y, z * fl); }
    g.computeVertexNormals();
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 3);
    return g;
  })();
  const branchG = new THREE.CylinderGeometry(0.55, 1, 1, 7, 1, true).translate(0, 0.5, 0);
  const clusterGeo = () => clusterG ||= (() => {
    // three cards through one point, their normals bent outward and up, so a crown of them is lit as a crown
    const a = new THREE.PlaneGeometry(1, 1).rotateX(0.3), b = new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2).rotateZ(0.25), d = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2 + 0.15);
    const g = merge([a, b, d]), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { V.set(p.getX(i), p.getY(i) + 0.35, p.getZ(i)).normalize(); n.setXYZ(i, V.x, V.y, V.z); }
    return g;
  })();
  const sprayGeo = () => sprayG ||= (() => {
    // a spray hinged at the trunk (x = 0), reaching out along x and drooping towards its tip
    const g = new THREE.PlaneGeometry(1, 0.55, 6, 1).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5; p.setXYZ(i, u, -0.28 * u * u + Math.abs(p.getZ(i)) * 0.18, p.getZ(i) * (1 - 0.55 * u)); }
    g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setY(i, Math.abs(n.getY(i)) + 0.4);
    return g;
  })();
  const fernGeo = () => fernG ||= (() => {
    const g = new THREE.PlaneGeometry(1, 1, 6, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i), wv = 0.34 * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 1.08))); p.setXYZ(i, u, 0.55 * u - 0.75 * u * u + Math.abs(v) * wv * 0.25, v * wv); }
    g.computeVertexNormals(); return g;
  })();
  const cardGeo = () => cardG ||= merge([new THREE.PlaneGeometry(1, 1), new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2)]);

  /** Broad-leaved trees: [{ x, y, z, h }], each a flared trunk, boughs, and a crown of leaf clusters in lobes.
      far: true for trees seen from far off (from the air): fewer, larger clusters. */
  function broadleaf(list, { far = false, crowns = false } = {}) {
    const g = new THREE.Group(); if (!list.length) return g;
    const lobesN = far ? 2 : 4, per = far ? 5 : 24;   // (near, the crown is filled with leaves through to its middle — no solid core to show between them)
    const cards = inst(clusterGeo(), leafM, list.length * (lobesN + 1) * per), cores = inst(new THREE.IcosahedronGeometry(1, 1), coreM, list.length * (lobesN + 1), !far);
    const trunks = inst(trunkGeo(), barkM, list.length), boughs = inst(branchG, barkM, far ? 0 : list.length * 3);
    let k = 0, kc = 0, kb = 0;
    const A = new THREE.Vector3(), B = new THREE.Vector3();
    list.forEach((t, i) => {
      const H = t.h, tw = H * R(0.05, 0.065), crownY = t.y + H * 0.64, spread = H * R(0.24, 0.32), lean = R(-0.04, 0.04);
      trunks.setMatrixAt(i, M4.compose(V.set(t.x, t.y - 0.15, t.z), Q.setFromEuler(E.set(R(-0.03, 0.03), R(0, TAU), lean)), SC.set(tw * 2, H * 0.62, tw * 2)));
      // the lobes of the crown: round the top of the trunk, one above, uneven
      const lobes = [[0, H * 0.14, 0, H * R(0.2, 0.25)]];
      for (let j = 0; j < lobesN; j++) { const a = (j / lobesN) * TAU + R(-0.5, 0.5); lobes.push([Math.cos(a) * spread * R(0.6, 1), R(-0.12, 0.06) * H, Math.sin(a) * spread * R(0.5, 0.9), H * R(0.16, 0.22)]); }
      for (const [ox, oy, oz, rl] of lobes) {
        const lx = t.x + ox, ly = crownY + oy, lz = t.z + oz;
        if (far) cores.setMatrixAt(kc++, M4.compose(V.set(lx, ly, lz), Q.identity(), SC.set(rl * 0.66, rl * 0.52, rl * 0.66)));
        if (!far && kb < list.length * 3 && oy < H * 0.1) { A.set(t.x, t.y + H * R(0.36, 0.48), t.z); B.set(lx, ly - rl * 0.3, lz); limb(boughs, kb++, A, B, tw * 0.55); }
        for (let q = 0; q < per; q++) {
          const th = R(0, TAU), ph = Math.acos(R(-0.7, 1)), dd = far ? 0.55 + 0.45 * Math.sqrt(rnd()) : 0.2 + 0.8 * Math.sqrt(rnd()), sy = Math.cos(ph), sx = Math.sin(ph) * Math.cos(th), sz = Math.sin(ph) * Math.sin(th);
          V.set(lx + sx * dd * rl, ly + sy * dd * rl * 0.8, lz + sz * dd * rl);
          const s = rl * R(0.85, 1.25) * (far ? 1.5 : 1), sh = Math.min(1, Math.max(0, 0.18 + 0.42 * (sy * 0.5 + 0.5) + 0.22 * Math.max(0, sx * S.x + sz * S.z) + 0.25 * rnd())) * (far ? 1 : 0.45 + 0.55 * dd), warm = rnd();   // (darker inside)
          cards.setMatrixAt(k, M4.compose(V, Q.setFromEuler(E.set(R(-0.6, 0.6), R(0, TAU), R(-0.6, 0.6))), SC.set(s, s, s)));
          cards.setColorAt(k++, srgb(0.42 + 0.5 * sh + warm * 0.06, 0.55 + 0.45 * sh, 0.3 + 0.26 * sh - warm * 0.05));
        }
      }
    });
    boughs.count = kb; cards.count = k; cores.count = kc;
    done(cards, cores, trunks, boughs);
    if (crowns) { g.add(cards); return g; }   // (leaves alone, for a tree whose trunk and boughs are its own)
    g.add(trunks, cores, cards); if (kb) g.add(boughs);
    return g;
  }
  /** Conifers: [{ x, y, z, h }] — a dark blue-green spire of drooping sprays round a core, its trunk hidden under its
      lowest boughs; snow on the tiers where it lies. */
  function conifers(list) {
    const g = new THREE.Group(); if (!list.length) return g;
    const tiers = 7, sprays = 7, m = inst(jaggedCone(), needleM, list.length * tiers), sp = inst(sprayGeo(), sprayM, list.length * tiers * sprays);
    const trunks = inst(new THREE.CylinderGeometry(0.6, 1, 1, 6).translate(0, 0.5, 0), peek(std({ color: 0x3b3029, roughness: 1 }), null, null), list.length);
    let k = 0, ks = 0;
    list.forEach((t, i) => {
      const H = t.h, w = H * R(0.19, 0.24), v0 = R(0.8, 1.1);
      trunks.setMatrixAt(i, M4.compose(V.set(t.x, t.y - 0.2, t.z), Q.identity(), SC.set(H * 0.022, H * 0.14, H * 0.022)));
      for (let j = 0; j < tiers; j++) {
        const u = j / tiers, r = w * (1 - u * 0.86), y = t.y + H * (0.07 + u * 0.8), th = H * 0.24 * (1 - u * 0.4);
        m.setMatrixAt(k, M4.compose(V.set(t.x, y, t.z), Q.setFromEuler(E.set(0, R(0, TAU), 0)), SC.set(r * 0.82, th, r * 0.82)));
        const v = v0 * R(0.85, 1.1); m.setColorAt(k++, snow ? srgb(0.9 * v, 0.95 * v, 1 * v) : srgb(0.85 * v, 0.95 * v, 0.95 * v));
        for (let q = 0; q < sprays; q++) {
          const a = (q / sprays) * TAU + R(-0.3, 0.3) + j, s = r * R(1.05, 1.3), lit = Math.min(1, Math.max(0, 0.45 + 0.35 * Math.max(0, Math.cos(a) * S.x - Math.sin(a) * S.z) + 0.25 * u + 0.15 * rnd()));
          sp.setMatrixAt(ks, M4.compose(V.set(t.x, y + th * 0.12, t.z), Q.setFromEuler(E.set(0, a, -R(0.15, 0.4), 'YXZ')), SC.set(s, s, s)));
          sp.setColorAt(ks++, snow && rnd() < 0.55 ? srgb(0.95, 0.97, 1) : srgb(0.55 + 0.4 * lit, 0.72 + 0.28 * lit, 0.72 + 0.28 * lit));
        }
      }
    });
    done(m, sp, trunks);
    g.add(trunks, m, sp);
    return g;
  }
  function jaggedCone() {
    const geo = new THREE.ConeGeometry(1, 1, 12, 2, false), p = geo.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), base = y < -0.49;
      if (base) { const j = 1 + 0.16 * Math.sin(a * 7) + 0.08 * Math.sin(a * 13); p.setX(i, p.getX(i) * j); p.setZ(i, p.getZ(i) * j); p.setY(i, y - 0.06 * Math.abs(Math.sin(a * 7))); }
      const up = y + 0.5;   // 0 at the rim, 1 at the tip
      if (snow) { const s = up > 0.35 ? 1 : 0.6; col.push(0.6 + 0.4 * s, 0.64 + 0.36 * s, 0.7 + 0.3 * s); }
      else { const v = 0.5 + 0.5 * up; col.push(v, v, v); }
    }
    geo.translate(0, 0.5, 0); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    return geo;
  }
  function merge(gs) {
    const pos = [], nor = [], uv = [], idx = []; let o = 0;
    for (const q of gs) { const p = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), Math.abs(n.getY(i)) + 0.5, n.getZ(i)); uv.push(u.getX(i), u.getY(i)); } for (let i = 0; i < q.index.count; i++) idx.push(q.index.getX(i) + o); o += p.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  }
  /** Grass tufts: [{ x, y, z, s }]. */
  function tufts(list) {
    const m = inst(cardGeo(), tuftM, list.length, false);
    list.forEach((t, i) => { m.setMatrixAt(i, M4.compose(V.set(t.x, t.y + t.s * 0.45, t.z), Q.setFromEuler(E.set(0, R(0, TAU), 0)), SC.set(t.s * 1.3, t.s, t.s * 1.3))); m.setColorAt(i, srgb(R(0.8, 1), R(0.85, 1), R(0.65, 0.9))); });
    done(m); return m;
  }
  /** Undergrowth: [{ x, y, z, s }] — tufts of grass, ferns spread low, and wild flowers among them; by a road or a
      railway ({ verge: true }) rough grass and a fern or two, no flowers: a verge, not a meadow. */
  function undergrowth(list, { verge = false } = {}) {
    const g = new THREE.Group(), grass = [], fern = [], flower = [];
    for (const t of list) { const q = rnd(); (verge ? (q < 0.82 ? grass : fern) : q < 0.5 ? grass : q < 0.8 ? fern : flower).push(t); }
    if (grass.length) g.add(tufts(grass));
    if (fern.length) {
      const n = 7, m = inst(fernGeo(), fernM, fern.length * n, false); let k = 0;
      for (const t of fern) {
        const yaw0 = R(0, TAU), tint = rnd();
        for (let q = 0; q < n; q++) {
          m.setMatrixAt(k, M4.compose(V.set(t.x, t.y + 0.02, t.z), Q.setFromEuler(E.set(R(-0.15, 0.15), yaw0 + (q / n) * TAU + R(-0.2, 0.2), R(0.3, 0.8), 'YZX')), SC.setScalar(t.s * R(0.9, 1.25))));
          m.setColorAt(k++, srgb(0.62 + 0.3 * tint, 0.8 + 0.2 * tint, 0.48 + 0.2 * tint));
        }
      }
      done(m); g.add(m);
    }
    if (flower.length) {
      const m = inst(cardGeo(), flowerM, flower.length, false);
      flower.forEach((t, i) => { m.setMatrixAt(i, M4.compose(V.set(t.x, t.y + t.s * 0.4, t.z), Q.setFromEuler(E.set(0, R(0, TAU), 0)), SC.set(t.s, t.s * 0.85, t.s))); m.setColorAt(i, srgb(1, 1, 1)); });
      done(m); g.add(m);
    }
    return g;
  }
  /** Stones and boulders: [{ x, y, z, s, sink }], weathered and sat into the ground. */
  function rocks(list, color = 0x9d9a92) {
    const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const n = 1 + 0.22 * (noise2(V.x * 2.2 + 5, V.z * 2.2 + V.y) - 0.5) + 0.1 * (noise2(V.x * 6, V.y * 6) - 0.5); p.setXYZ(i, V.x * n, Math.min(V.y * n, 0.85), V.z * n); /* (flattened a little on top, not to a disc: a flat one reads as a cowpat) */ const v = 0.62 + 0.38 * (V.y + 1) / 2; col.push(v * (V.y > 0.4 ? 0.92 : 1), v, v * (V.y > 0.4 ? 0.88 : 0.97)); }
    fracture(THREE, geo, lcg(seed * 31 + 7), 7);   // (broken faces, not river-rounded pebbles)
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = inst(geo, std({ color, roughness: 0.93, vertexColors: true, map: c.TEX?.rock ? c.TEX.rock() : null }), list.length);
    list.forEach((t, i) => { m.setMatrixAt(i, M4.compose(V.set(t.x, t.y - t.s * (t.sink ?? 0.25), t.z), Q.setFromEuler(E.set(R(-0.2, 0.2), R(0, TAU), R(-0.2, 0.2))), SC.set(t.s * R(1, 1.35), t.s * R(0.75, 1.05), t.s * R(0.9, 1.2)))); m.setColorAt(i, C.setRGB(R(0.85, 1.05), R(0.85, 1.02), R(0.85, 1))); });
    done(m); return m;
  }
  /** The worn floor under the action: x, z its middle, rx × rz its size; it fades out at its rim. */
  function floor({ x, z, rx, rz, y = 0, tint = 0xffffff }) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), peek(std({ map: floorT, color: tint, transparent: true, depthWrite: false, roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 'floor', [0.34, 0.46, 0.22]));
    m.receiveShadow = true; m.renderOrder = -1; m.position.set(x, y + 0.01, z); m.scale.set(rx * 2, 1, rz * 2);
    return m;
  }
  /** A far treeline, two rings deep, round the place behind it: painted crowns tinted to the haze, the nearer ring darker. */
  function treeline({ cx, cz = 0, r, h, color, haze = null, round = false }) {
    const g = new THREE.Group();
    // (behind the place, or — `round` — all the way round it, for a camera that looks along it, as down a runway, where
    // the ends of a part ring show against the sky as grey slabs)
    const ring = (rr, hh, col, off, rep) => {
      const geo = round ? new THREE.CylinderGeometry(rr, rr, hh, 192, 1, true) : new THREE.CylinderGeometry(rr, rr, hh, 96, 1, true, Math.PI * 0.55, Math.PI * 0.9); geo.translate(0, hh / 2 - 1.2, 0);
      if (round) rep = Math.round(rep * 2.2);
      const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * rep + off);
      // (clamped top and bottom: a repeat there drags a sliver of the solid foot over the crowns' tops, which shows as
      // dashes floating in the sky)
      const t = lineT ? lineT.clone() : null; if (t) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; }
      const m = new THREE.Mesh(geo, peek(new THREE.MeshBasicMaterial({ map: t, color: col, alphaTest: 0.5, side: THREE.DoubleSide, fog: true }), 'treeline', null));
      m.position.set(cx, 0, cz); g.add(m);
    };
    const base = new THREE.Color(color), sky = haze ? new THREE.Color(haze) : base.clone();
    ring(r * 1.35, h * 1.15, base.clone().lerp(sky, 0.5), 0.37, 11);
    ring(r, h, base, 0, 9);
    return g;
  }
  /** A ridge of hills or mountains against the sky: a jagged silhouette from x0 to x1, at z, its foot at y0; its foot
      lost in the haze (aerial perspective: the valleys between are full of it). */
  function ridge({ x0, x1, z, y0 = 0, h, color, haze = null, jag = 0.5, peaks = 6, snowline = null, seedR = 1 }) {
    const n = 220, pos = [], col = [], idx = [], base = new THREE.Color(color), white = new THREE.Color(0xf4f6fa).lerp(haze ? new THREE.Color(haze) : base, 0.2), foot = haze ? base.clone().lerp(new THREE.Color(haze), 0.75) : base;
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = x0 + (x1 - x0) * u;
      const y = y0 + h * (0.4 + 0.45 * noise2(u * peaks + seedR * 3.1, seedR) + jag * 0.3 * (noise2(u * peaks * 4 + seedR, 7) - 0.5) + jag * 0.12 * (noise2(u * peaks * 13, 3) - 0.5));
      // (three to a column: the foot, the snowline and the crest, so the snow is a cap above a level, not a column of
      // white that starts and stops with the peaks — which showed as a seam where a crest dropped below the line)
      const sl = snowline != null ? Math.min(y, snowline) : (y0 + y) / 2, snowy = snowline != null && y > snowline;
      const mid = foot.clone().lerp(base, snowline != null ? 1 : 0.5), top = snowy ? white : base;
      pos.push(x, y0 - 2, z, x, sl, z, x, y, z);
      col.push(foot.r, foot.g, foot.b, mid.r, mid.g, mid.b, top.r, top.g, top.b);
      if (i < n) { const a = i * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));   // (its haze is in its colour: the scene's fog would wash it out at that distance)
  }
  /** Fields seen from the air: a patchwork of crops and pasture over x0..x1 and z0..z1, on y = 0 — every field with a
      hedgerow round it and its crop in rows, lanes winding between them with hedges along them, a river with trees
      along its banks, and a village where a lane crosses it: houses with their roofs, a church tower, gardens. */
  function farmland({ x0, x1, z0, z1, cell = 90, river = null, road = null, lanes = [], village = null }) {
    const C2 = new THREE.Color(), g = new THREE.Group(), pos = [], col = [], uv = [], idx = [], crops = [0x6f9a4a, 0x86a94e, 0xc4b46a, 0x8c9a42, 0x5f8a44, 0xa7b46a, 0xd2bc78, 0x7a8f48, 0x9a7a4a, 0x6a8a3c];
    const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell);
    const jit = (i, j) => [x0 + i * cell + (i > 0 && i < nx ? (noise2(i * 3.1, j * 1.7) - 0.5) * cell * 0.5 : 0), z0 + j * cell + (j > 0 && j < nz ? (noise2(i * 1.3, j * 2.9) - 0.5) * cell * 0.5 : 0)];
    const hedges = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a = jit(i, j), b = jit(i + 1, j), cc = jit(i + 1, j + 1), d = jit(i, j + 1), k = pos.length / 3;
      for (const q of [a, b, cc, d]) pos.push(q[0], 0.02, q[1]);
      // (its rows run one way or the other, field by field: the uv turned with them)
      const ang = noise2(i * 2.3, j * 4.1) * Math.PI, ca = Math.cos(ang), sa = Math.sin(ang);
      for (const q of [a, b, cc, d]) uv.push((q[0] * ca - q[1] * sa) / 14, (q[0] * sa + q[1] * ca) / 14);
      const crop = (p, q) => C2.setHex(crops[Math.floor(noise2(p * 7.7, q * 5.3) * crops.length * 0.999)]);
      crop(i, j); C.copy(C2);
      [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([di, dj], v) => { const s = 0.92 + 0.12 * noise2(i + v, j); const n = C.clone().lerp(crop(i + (di ? 1 : -1), j + (dj ? 1 : -1)), 0.12); col.push(n.r * s, n.g * s, n.b * s); });
      idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
      // (a hedge on every side: from the air the hedgerows are what make it farmland and not a quilt)
      hedges.push([a, b], [a, d]); if (i === nx - 1) hedges.push([b, cc]); if (j === nz - 1) hedges.push([d, cc]);
    }
    const rowsT = tex('scenery-croprows', 64, 64, (q, w, h) => { q.fillStyle = '#ffffff'; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(60,50,30,0.22)'; for (let y = 0; y < h; y += 8) q.fillRect(0, y, w, 3); });
    if (rowsT) { rowsT.wrapS = rowsT.wrapT = THREE.RepeatWrapping; rowsT.needsUpdate = true; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const fm = new THREE.Mesh(geo, std({ vertexColors: true, map: rowsT, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 })); fm.receiveShadow = true; g.add(fm);
    // a ribbon along a wandering line: a lane, a river
    const ribbon = (pts, w, mat, y) => {
      const curve = new THREE.CatmullRomCurve3(pts), rp = [], ri = [], n = Math.max(60, pts.length * 12);
      for (let i = 0; i <= n; i++) { const q = curve.getPoint(i / n), tg = curve.getTangent(i / n), nxv = -tg.z, nzv = tg.x; rp.push(q.x + nxv * w / 2, y, q.z + nzv * w / 2, q.x - nxv * w / 2, y, q.z - nzv * w / 2); if (i < n) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setIndex(ri); rg.computeVertexNormals();
      const m = new THREE.Mesh(rg, mat); m.receiveShadow = true; g.add(m); return curve;
    };
    const wander = (za, amp, ph, k = 5) => { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(new THREE.Vector3(x0 + (x1 - x0) * u, 0, za + Math.sin(u * k + ph) * amp + Math.sin(u * k * 2.7 + ph * 2) * amp * 0.3)); } return pts; };
    const near = []; // (lanes and the river: no hedge across them)
    const laneM = std({ color: 0x9a948a, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3 });
    const hedgeLine = [], treesAlong = [];
    for (const ln of lanes) {
      const pts = ln.pts ? ln.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)) : wander(ln.z, ln.amp ?? 40, ln.ph ?? 1);
      const cv = ribbon(pts, ln.w || 6, laneM, 0.06); near.push(cv);
      // hedges along both sides of it, trees in them
      for (let i = 0; i < 160; i++) { const u = i / 160, q = cv.getPoint(u), tg = cv.getTangent(u); for (const s2 of [-1, 1]) hedgeLine.push([q.x - tg.z * s2 * ((ln.w || 6) / 2 + 2), q.z + tg.x * s2 * ((ln.w || 6) / 2 + 2), Math.atan2(tg.z, tg.x), cv.getLength() / 160 + 1]); if (rnd() < 0.08) treesAlong.push({ x: q.x - tg.z * 7, y: 0, z: q.z + tg.x * 7, h: R(9, 14) }); }
    }
    if (road) near.push(ribbon(wander(road.z, 0, 0), road.w || 8, std({ color: 0x4a4b4f, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3 }), 0.05));
    if (river) {
      const cv = ribbon(wander(river.z, river.amp, 0.4, 7), river.w, std({ color: 0x3a6a86, roughness: 0.12, metalness: 0.15, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }), 0.08); near.push(cv);
      // its banks: willows and alders all along, close together
      for (let i = 0; i < 260; i++) { const u = rnd(), q = cv.getPoint(u), tg = cv.getTangent(u), s2 = rnd() < 0.5 ? -1 : 1, d = river.w / 2 + R(3, 12); treesAlong.push({ x: q.x - tg.z * s2 * d, y: 0, z: q.z + tg.x * s2 * d, h: R(8, 14) }); }
    }
    // (the field hedges stop where a lane or the river runs through them)
    const clear = (x, z) => near.every((cv) => { for (let i = 0; i <= 80; i++) { const q = cv.getPoint(i / 80); if (Math.abs(q.x - x) < 40 && Math.abs(q.z - z) < 14) return false; } return true; });
    const hs = hedges.filter(([a, b]) => clear((a[0] + b[0]) / 2, (a[1] + b[1]) / 2));
    const hm = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), std({ color: 0x3a5a2e, roughness: 1 }), hs.length + hedgeLine.length), trees = [...treesAlong];
    hs.forEach(([a, b], i) => {
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      hm.setMatrixAt(i, M4.compose(V.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2), Q.setFromEuler(E.set(0, -Math.atan2(dz, dx), 0)), SC.set(L, 2.6, 3.6)));
      const nT = Math.floor((L / 30) * rnd() + 0.4); for (let q = 0; q < nT; q++) { const u = rnd(); trees.push({ x: a[0] + dx * u, y: 0, z: a[1] + dz * u, h: R(9, 15) }); }
    });
    hedgeLine.forEach(([x, z, a2, L], i) => hm.setMatrixAt(hs.length + i, M4.compose(V.set(x, 0, z), Q.setFromEuler(E.set(0, -a2, 0)), SC.set(L, 2.4, 3))));
    done(hm); g.add(hm, broadleaf(trees, { far: true }));
    // the village: houses along its lanes in their gardens, red-tiled and slated, a church with its tower, a green
    if (village) {
      const rv = (() => { let sd = 77; return () => (sd = (sd * 16807) % 2147483647) / 2147483647; })(), n = village.n || 40, wallC = [0xe8dcc4, 0xd8c8a8, 0xc9a27a, 0xefe8da, 0xb88a64], roofC = [0x9a4a32, 0x7a3a2a, 0x5a5e66, 0x8a5038, 0x4a4e56];
      const body = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), std({ color: 0xffffff, roughness: 0.9 }), n), roofG = (() => { const sh = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]); const q = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); q.translate(0, 0, -0.5); q.rotateY(Math.PI / 2); return q; })(), roof = inst(roofG, std({ color: 0xffffff, roughness: 0.8, flatShading: true }), n);
      const garden = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), std({ color: 0x5e8a40, roughness: 1 }), n);
      for (let i = 0; i < n; i++) {
        const a2 = rv() * TAU, d = Math.sqrt(rv()) * (village.r || 140), x = village.x + Math.cos(a2) * d, z = village.z + Math.sin(a2) * d * 0.7, w = 6 + rv() * 5, l = 8 + rv() * 8, h = 5 + rv() * 3, rot = Math.round(a2 / (Math.PI / 2)) * (Math.PI / 2) + (rv() - 0.5) * 0.3;
        body.setMatrixAt(i, M4.compose(V.set(x, 0, z), Q.setFromEuler(E.set(0, rot, 0)), SC.set(l, h, w))); body.setColorAt(i, C.setHex(wallC[i % wallC.length]));
        roof.setMatrixAt(i, M4.compose(V.set(x, h, z), Q.setFromEuler(E.set(0, rot, 0)), SC.set(l + 0.8, w * 0.45, w + 1))); roof.setColorAt(i, C.setHex(roofC[(i * 7) % roofC.length]));
        garden.setMatrixAt(i, M4.compose(V.set(x - Math.sin(rot) * (w + 6), 0, z + Math.cos(rot) * (w + 6)), Q.setFromEuler(E.set(0, rot, 0)), SC.set(l + 4, 0.15, 12))); garden.setColorAt(i, C.setHex(i % 3 ? 0x5e8a40 : 0x6f9a4a));
      }
      done(body, roof, garden); g.add(body, roof, garden);
      const church = new THREE.Group(), stone = std({ color: 0xbfb29a, roughness: 0.9 }), slate = std({ color: 0x4a4e56, roughness: 0.7, flatShading: true });
      church.add(new THREE.Mesh(new THREE.BoxGeometry(26, 9, 11).translate(0, 4.5, 0), stone));
      const cr = new THREE.Mesh(roofG.clone(), slate); cr.scale.set(27, 6, 12); cr.position.y = 9; church.add(cr);
      church.add(new THREE.Mesh(new THREE.BoxGeometry(7, 22, 7).translate(-16, 11, 0), stone));
      const sp = new THREE.Mesh(new THREE.ConeGeometry(4.6, 12, 4).rotateY(Math.PI / 4), slate); sp.position.set(-16, 28, 0); church.add(sp);
      church.position.set(village.x, 0, village.z); church.rotation.y = 0.2; church.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); g.add(church);
      const trees2 = []; for (let i = 0; i < 70; i++) { const a2 = rv() * TAU, d = Math.sqrt(rv()) * (village.r || 140) * 1.1; trees2.push({ x: village.x + Math.cos(a2) * d, y: 0, z: village.z + Math.sin(a2) * d * 0.7, h: R(7, 13) }); }
      g.add(broadleaf(trees2, { far: true }));
    }
    return g;
  }
  /** A soft dark patch on the ground under a thing: [{ x, y, z, r }] fixed, or live(get) for one that moves. */
  function contact(r0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowT, transparent: true, depthWrite: false, opacity: 0.9, polygonOffset: true, polygonOffsetFactor: -6 }));
    m.material.userData.peek = 'shadow'; m.renderOrder = 2; m.scale.set(r0 * 2, 1, r0 * 2);
    return m;
  }
  /** A hedge's leaves: [{ x, y, z, s, sh }] — leaf clusters (the trees' own) over a hedge's body, sh its light (0 deep
      inside, 1 on its sunlit top). */
  function hedgeLeaves(list) {
    const m = inst(clusterGeo(), leafM, list.length);
    list.forEach((t, i) => {
      m.setMatrixAt(i, M4.compose(V.set(t.x, t.y, t.z), Q.setFromEuler(E.set(R(-0.7, 0.7), R(0, TAU), R(-0.7, 0.7))), SC.set(t.s, t.s, t.s)));
      const warm = rnd(); m.setColorAt(i, srgb(0.36 + 0.5 * t.sh + warm * 0.05, 0.5 + 0.45 * t.sh, 0.26 + 0.22 * t.sh - warm * 0.04));
    });
    done(m); return m;
  }
  return { broadleaf, conifers, tufts, undergrowth, rocks, floor, treeline, ridge, farmland, contact, hedgeLeaves, R, rnd };
}
