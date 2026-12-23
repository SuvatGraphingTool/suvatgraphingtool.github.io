// sets3d/cart.js — the cart that catches its own ball, as a place to stand in:
// a sunny school physics lab, and on its middle bench a precision aluminium
// track on levelling trestles, a sprung plunger at one end, a light gate with
// its beam across the track, the timer it is wired to, and the cart: machined,
// anodised, on wheels that turn by the distance it has gone, with a sprung
// launcher tube and a brass funnel that fires a steel ball straight up.
//
// Where the cart and the ball are is not decided here: f.state(t) hands over
// the engine's positions (and, before the clock starts, the rig's staging: the
// pull on the plunger, the run-in to the gate). This only builds things and
// puts them there. What moves by itself is cosmetic: the spring, the beam the
// cart breaks, a puff of dust and a little bounce in the funnel on the catch.
// Everything is a function of (t, now); nothing random but ctx.rnd.

export function dress(ctx) {
  const noop = () => {};
  try { return build(ctx) || noop; } catch (e) { if (typeof console !== 'undefined') console.error('sets3d cart', e); return noop; }
}

function build(ctx) {
  const THREE = ctx && ctx.THREE, scene = ctx && ctx.scene, f = ctx && ctx.f;
  if (!THREE || !scene || !f || !f.geo || typeof f.state !== 'function') return null;
  const G = f.geo, box = f.scene.box, rnd = ctx.rnd || Math.random, TAU = Math.PI * 2;
  const tex = typeof ctx.tex === 'function' ? ctx.tex : () => null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const prop = (f.scene.props || []).find((p) => p.kind === 'cartrig') || {};
  const funnel = clamp(typeof prop.funnel === 'number' ? prop.funnel : 0.04, 0.02, 0.12);
  const felt = typeof prop.a === 'number' && prop.a < 0;
  const RUN = f.run || 0.5, PULL = f.pullMax || 0.2, PER_M = f.perM || 10;
  const CL = G.cartL, RAIL = G.rail, R = G.wheel, MOUTH = G.mouth - G.rail;   // the funnel's mouth, above the rail

  const root = new THREE.Group(); root.name = 'cart-lab'; scene.add(root);

  // ── materials and making ────────────────────────────────────────────────
  const std = (o) => new THREE.MeshStandardMaterial(o), phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const mesh = (geo, mat, cast = true, recv = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; };
  const put = (parent, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); parent.add(m); return m; };
  const tiled = (t, rx, ry) => { if (!t) return null; const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); c.wrapS = c.wrapT = THREE.RepeatWrapping; return c; };
  function rrect(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.max(1e-5, Math.min(r, w / 2, h / 2));
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  /** A box w × h × d (x, y, z) with every edge rounded by r, centred. */
  const made = new Map();
  function rbox(w, h, d, r, seg = 1) {
    const key = [w, h, d, r, seg].map((v) => Math.round(v * 1e5)).join(':');
    if (made.has(key)) return made.get(key);
    const g = rboxGeo(w, h, d, r, seg); made.set(key, g); return g;
  }
  function rboxGeo(w, h, d, r, seg) {
    r = Math.max(1e-5, Math.min(r, w / 2 - 1e-5, h / 2 - 1e-5, d / 2 - 1e-5));
    const g = new THREE.ExtrudeGeometry(rrect(w - 2 * r, h - 2 * r, r * 0.6), { depth: Math.max(d - 2 * r, 1e-5), bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: seg, curveSegments: 2 });
    g.translate(0, 0, -(d - 2 * r) / 2);
    return g;
  }
  const cyl = (r0, r1, h, n = 24) => new THREE.CylinderGeometry(r0, r1, h, n);
  /** A cylinder lying along z (its axis), or along x. */
  const cylZ = (r, h, n = 24) => cyl(r, r, h, n).rotateX(Math.PI / 2);
  const cylX = (r, h, n = 24) => cyl(r, r, h, n).rotateZ(Math.PI / 2);

  // ── textures (painted once and kept) ───────────────────────────────────
  const speck = (g, w, h, n, lo, hi, a0, a1, q) => { for (let i = 0; i < n; i++) { const v = Math.round(lo + q() * (hi - lo)); g.fillStyle = `rgba(${v},${v},${v},${a0 + q() * (a1 - a0)})`; g.fillRect(q() * w, q() * h, 1 + q() * 2, 1 + q() * 2); } };
  const seeded = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const T = {
    vinyl: tex('cartlab-vinyl', 512, 512, (g, w, h) => {
      const q = seeded(11); g.fillStyle = '#c9ccca'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { const x = q() * w, y = q() * h, r = 30 + q() * 90, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(${q() < 0.5 ? '255,255,255' : '90,96,100'},0.06)`); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      speck(g, w, h, 9000, 60, 250, 0.15, 0.6, q);
      for (let i = 0; i < 900; i++) { g.fillStyle = ['rgba(70,110,140,0.5)', 'rgba(150,120,90,0.45)', 'rgba(40,44,48,0.5)'][i % 3]; g.fillRect(q() * w, q() * h, 1.5, 1.5); }
      g.fillStyle = 'rgba(80,84,86,0.35)'; g.fillRect(0, h - 2, w, 1.4);
    }),
    blocks: tex('cartlab-blocks', 512, 512, (g, w, h) => {
      // painted blockwork: two blocks across, four courses, a running bond; the paint is in the material's colour
      const q = seeded(23); g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, w, h);
      speck(g, w, h, 7000, 170, 255, 0.12, 0.4, q);
      for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(120,120,120,0.18)'; g.beginPath(); g.arc(q() * w, q() * h, 0.6 + q() * 1.6, 0, TAU); g.fill(); }
      const bh = h / 4, bw = w / 2;
      for (let j = 0; j < 4; j++) {
        const y = j * bh; g.fillStyle = 'rgba(150,148,140,0.55)'; g.fillRect(0, y, w, 4); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, y + 4, w, 1.5);
        for (let x = (j % 2 ? bw / 2 : 0); x < w + 1; x += bw) { g.fillStyle = 'rgba(150,148,140,0.55)'; g.fillRect(x - 2, y, 4, bh); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 2, y, 1.5, bh); }
      }
    }),
    epoxy: tex('cartlab-epoxy', 256, 256, (g, w, h) => { const q = seeded(5); g.fillStyle = '#2a2d32'; g.fillRect(0, 0, w, h); speck(g, w, h, 2600, 20, 120, 0.2, 0.5, q); }),
    brushed: tex('cartlab-brushed', 256, 256, (g, w, h) => {
      const q = seeded(7); g.fillStyle = '#dcdfe3'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) { const v = 170 + Math.round(q() * 85); g.fillStyle = `rgba(${v},${v},${v},${0.18 + q() * 0.3})`; g.fillRect(q() * w - 40, q() * h, 40 + q() * 160, 0.8 + q()); }
    }),
    ceiling: tex('cartlab-ceiling', 256, 256, (g, w, h) => {
      const q = seeded(31); g.fillStyle = '#f1f0eb'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(110,110,100,${0.1 + q() * 0.25})`; g.fillRect(q() * w, q() * h, 1 + q() * 2.5, 0.8 + q()); }
      g.fillStyle = '#c9cac6'; g.fillRect(0, 0, w, 5); g.fillRect(0, 0, 5, h); g.fillStyle = '#ffffff'; g.fillRect(5, 5, w, 1.5); g.fillRect(5, 5, 1.5, h);
    }),
    view: tex('cartlab-view2', 2048, 1024, (g, w, h) => {
      // out of the window: a June morning over the playing field, trees in full leaf, the far block of the school
      const q = seeded(41), HZ = h * 0.6;
      const s = g.createLinearGradient(0, 0, 0, HZ); s.addColorStop(0, '#3f86dc'); s.addColorStop(0.55, '#8fc0ef'); s.addColorStop(1, '#e6f2fb'); g.fillStyle = s; g.fillRect(0, 0, w, HZ + 4);
      const sun = g.createRadialGradient(w * 0.16, h * 0.06, 0, w * 0.16, h * 0.06, w * 0.4); sun.addColorStop(0, 'rgba(255,252,236,1)'); sun.addColorStop(0.12, 'rgba(255,248,225,0.55)'); sun.addColorStop(1, 'rgba(255,248,225,0)'); g.fillStyle = sun; g.fillRect(0, 0, w, h);
      // clouds: soft heaps, lit from above, shaded under
      for (let i = 0; i < 11; i++) {
        const cx = q() * w, cy = h * (0.1 + q() * 0.3), cw = 90 + q() * 200;
        for (let j = 0; j < 14; j++) { const x = cx + (q() - 0.5) * cw * 1.8, y = cy + (q() - 0.5) * cw * 0.22, r = cw * (0.16 + q() * 0.24); let rg = g.createRadialGradient(x, y + r * 0.25, 0, x, y + r * 0.25, r); rg.addColorStop(0, 'rgba(170,185,210,0.35)'); rg.addColorStop(1, 'rgba(170,185,210,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r); rg = g.createRadialGradient(x - r * 0.1, y - r * 0.15, 0, x, y, r * 0.9); rg.addColorStop(0, 'rgba(255,255,255,0.85)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      }
      // far hills in the haze
      g.fillStyle = '#9fb7c4'; g.beginPath(); g.moveTo(0, HZ); for (let x = 0; x <= w; x += 16) g.lineTo(x, HZ - 30 - 26 * Math.sin(x / 260) - 14 * Math.sin(x / 90 + 1)); g.lineTo(w, HZ); g.fill();
      // a far line of trees, small and blue-green
      for (let i = 0; i < 900; i++) { const x = q() * w, y = HZ - q() * 34, r = 5 + q() * 10, v = q(); g.fillStyle = `rgb(${70 + v * 40 | 0},${110 + v * 40 | 0},${90 + v * 30 | 0})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
      // the far block: brick, two bands of windows, a flat roof
      const bx = w * 0.58, bw = w * 0.3, by = HZ - 150;
      g.fillStyle = '#b4735a'; g.fillRect(bx, by, bw, 150); g.fillStyle = '#d9d4cc'; g.fillRect(bx - 4, by - 8, bw + 8, 10);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 18; i++) { const x = bx + 14 + i * (bw - 20) / 18; g.fillStyle = '#e8e4dc'; g.fillRect(x - 2, by + 22 + r * 62, (bw - 20) / 18 - 6, 44); const gl = g.createLinearGradient(0, by + 24 + r * 62, 0, by + 64 + r * 62); gl.addColorStop(0, '#9cc0dc'); gl.addColorStop(1, '#4f6f8c'); g.fillStyle = gl; g.fillRect(x, by + 24 + r * 62, (bw - 20) / 18 - 10, 40); }
      // the field, mown in stripes, its white lines, a goal
      const fl = g.createLinearGradient(0, HZ, 0, h); fl.addColorStop(0, '#9cc768'); fl.addColorStop(1, '#4f8f35'); g.fillStyle = fl; g.fillRect(0, HZ, w, h - HZ);
      for (let i = 0; i < 16; i++) { const x0 = (i / 16) * w; g.fillStyle = i % 2 ? 'rgba(255,255,230,0.07)' : 'rgba(0,40,0,0.05)'; g.beginPath(); g.moveTo(x0, HZ); g.lineTo(x0 + w / 16, HZ); g.lineTo((x0 + w / 16 - w / 2) * 3 + w / 2, h); g.lineTo((x0 - w / 2) * 3 + w / 2, h); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, HZ + 70); g.lineTo(w, HZ + 58); g.stroke();
      g.lineWidth = 5; g.strokeStyle = '#f6f6f2'; g.beginPath(); g.moveTo(w * 0.3, HZ + 40); g.lineTo(w * 0.3, HZ - 8); g.lineTo(w * 0.36, HZ - 8); g.lineTo(w * 0.36, HZ + 38); g.stroke();
      // a fence along the far side of the field
      g.strokeStyle = 'rgba(60,70,60,0.55)'; g.lineWidth = 1.5; for (let x = 0; x < w; x += 9) { g.beginPath(); g.moveTo(x, HZ + 6); g.lineTo(x, HZ - 12); g.stroke(); } g.beginPath(); g.moveTo(0, HZ - 12); g.lineTo(w, HZ - 12); g.stroke();
      // near trees: trunks, and crowns of many small leaf-dabs, lit from the upper left
      const tree = (x, y, R) => {
        g.fillStyle = '#5a4330'; g.fillRect(x - R * 0.06, y - R * 0.2, R * 0.12, R * 1.0);
        for (let i = 0; i < 520; i++) {
          const a = q() * TAU, rr = Math.sqrt(q()) * R, px = x + Math.cos(a) * rr * 1.1, py = y - R * 0.9 + Math.sin(a) * rr * 0.85, lit = (x - px) / R * 0.5 + (y - R * 0.9 - py) / R * 0.5 + 0.5;
          const v = clamp(lit + (q() - 0.5) * 0.35, 0, 1); g.fillStyle = `rgb(${38 + v * 80 | 0},${78 + v * 95 | 0},${30 + v * 40 | 0})`; g.beginPath(); g.arc(px, py, 3 + q() * 7, 0, TAU); g.fill();
        }
      };
      for (const [x, R] of [[0.06, 110], [0.22, 80], [0.46, 130], [0.52, 90], [0.94, 120], [0.75, 70]]) tree(w * x, HZ + 4, R);
    }),
    board: tex('cartlab-board', 1024, 512, (g, w, h) => {
      // last lesson's board, half wiped: the same experiment sketched, with marks where a ball was at equal times
      const q = seeded(53); g.fillStyle = '#fbfbf9'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 12; i++) { const x = q() * w, y = q() * h, r = 60 + q() * 160, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(150,160,175,0.08)'); rg.addColorStop(1, 'rgba(150,160,175,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      g.lineCap = 'round'; g.lineJoin = 'round';
      const pen = (c, wd) => { g.strokeStyle = c; g.lineWidth = wd; };
      pen('#2a4fa8', 5); g.beginPath(); g.moveTo(90, 400); g.lineTo(560, 400); g.stroke();
      pen('#1f2228', 5); g.strokeRect(150, 360, 80, 34); g.beginPath(); g.arc(165, 400, 9, 0, TAU); g.arc(215, 400, 9, 0, TAU); g.stroke(); g.strokeRect(422, 360, 80, 34);
      pen('#2a4fa8', 4); g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; g.lineTo(190 + u * 272, 350 - 260 * 4 * u * (1 - u)); } g.stroke();
      for (let i = 0; i <= 8; i++) { const u = i / 8, x = 190 + u * 272, y = 350 - 260 * 4 * u * (1 - u); g.fillStyle = '#c23a3a'; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); pen('rgba(40,40,40,0.35)', 2); g.setLineDash([6, 8]); g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x, 356); g.stroke(); g.setLineDash([]); }
      pen('#c23a3a', 5); g.beginPath(); g.moveTo(240, 300); g.lineTo(330, 300); g.moveTo(318, 290); g.lineTo(332, 300); g.lineTo(318, 310); g.stroke();
      // the rest is wiped scribble, too faint and too quick to read
      for (let l = 0; l < 9; l++) { const y0 = 70 + l * 44, x0 = 640 + (l % 3) * 12; pen(l % 4 === 0 ? 'rgba(42,79,168,0.75)' : 'rgba(30,34,40,0.7)', 3.4); g.beginPath(); let x = x0; g.moveTo(x, y0); while (x < x0 + 260 + q() * 60) { x += 6 + q() * 7; g.lineTo(x, y0 + (q() - 0.5) * 14); if (q() < 0.12) { x += 12; g.moveTo(x, y0); } } g.stroke(); }
      g.fillStyle = 'rgba(250,250,248,0.6)'; g.fillRect(600, 260, 400, 120);
    }),
    table: tex('cartlab-table', 512, 300, (g, w, h) => {
      // a periodic table on the wall: its colours and its shape (too far off to read)
      g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f3c6e'; g.fillRect(0, 0, w, 30);
      const cw = (w - 20) / 18, chh = 26, col = (c, r) => (c <= 1 ? '#e8826a' : c >= 12 && r > 0 ? ['#7cc0a8', '#8fb3df', '#f2c24f', '#c3a8e0'][(c + r) % 4] : '#9ccbe8');
      for (let r = 0; r < 7; r++) for (let c = 0; c < 18; c++) { if (r === 0 && c > 0 && c < 17) continue; if (r < 3 && c > 1 && c < 12) continue; g.fillStyle = col(c, r); g.fillRect(10 + c * cw + 1, 38 + r * chh + 1, cw - 2, chh - 2); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(10 + c * cw + 6, 38 + r * chh + 8, cw * 0.45, 4); }
      for (let r = 0; r < 2; r++) for (let c = 2; c < 17; c++) { g.fillStyle = r ? '#f2a6b6' : '#f6c9a0'; g.fillRect(10 + c * cw + 1, 236 + r * chh + 1, cw - 2, chh - 2); }
    }),
    felt: tex('cartlab-felt', 256, 256, (g, w, h) => { const q = seeded(61); g.fillStyle = '#3f8a4c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2400; i++) { const v = q() < 0.5 ? '20,60,30' : '140,200,140'; g.strokeStyle = `rgba(${v},${0.1 + q() * 0.25})`; g.lineWidth = 0.8; const x = q() * w, y = q() * h, a = q() * TAU, l = 2 + q() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }),
    tape: tex('cartlab-tape', 1024, 32, (g, w, h) => {
      // a metre of measuring tape along the track's face: millimetres, centimetres, every tenth longer
      g.fillStyle = '#f3e9b8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1c1c';
      for (let i = 0; i < 1000; i += 2) { const cm = i % 10 === 0, dm = i % 100 === 0; g.fillRect((i / 1000) * w, 0, dm ? 2.4 : cm ? 1.6 : 0.8, dm ? h * 0.9 : cm ? h * 0.55 : h * 0.28); }
      g.fillStyle = '#c23a3a'; for (let i = 0; i < 1000; i += 100) g.fillRect((i / 1000) * w + 4, h * 0.62, 10, 6);
    }),
    plate: tex('cartlab-plate', 256, 32, (g, w, h) => { g.fillStyle = '#1f2125'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8eaee'; for (let i = 0; i <= 4; i++) { const x = 6 + (i / 4) * (w - 12); g.fillRect(x - 1.5, 0, 3, i % 2 ? h * 0.45 : h * 0.8); } g.fillStyle = 'rgba(70,160,255,0.9)'; g.fillRect(6, h - 5, w - 12, 3); }),
    patch: tex('cartlab-patch', 256, 256, (g, w, h) => {
      // the window's light on the floor: four panes, the mullion and the transom between them, soft at the edges
      g.clearRect(0, 0, w, h); g.shadowColor = 'rgba(255,255,255,1)'; g.shadowBlur = 14; g.fillStyle = 'rgba(255,255,255,0.95)';
      const gap = 10, m = 26, tx = h * 0.3;
      for (const [x0, y0, x1, y1] of [[m, m, w / 2 - gap / 2, tx - gap / 2], [w / 2 + gap / 2, m, w - m, tx - gap / 2], [m, tx + gap / 2, w / 2 - gap / 2, h - m], [w / 2 + gap / 2, tx + gap / 2, w - m, h - m]]) g.fillRect(x0, y0, x1 - x0, y1 - y0);
    }),
    bloom: tex('cartlab-bloom', 128, 128, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, w, h); g.shadowColor = 'rgba(255,255,255,1)'; g.shadowBlur = 22; g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(30, 30, w - 60, h - 60); }),
    blob: tex('cartlab-blob', 128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,0.85)'); r.addColorStop(0.5, 'rgba(0,0,0,0.4)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }),
    soft: tex('cartlab-soft', 64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }),
    shaft: tex('cartlab-shaft', 64, 256, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(255,240,205,0.9)'); s.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(0.2, 'rgba(0,0,0,0)'); e.addColorStop(0.8, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = e; g.fillRect(0, 0, w, h); }),
    screen: tex('cartlab-screen', 512, 320, (g, w, h) => {
      // the data-logging software: three graphs against time, as the app draws them
      g.fillStyle = '#16181d'; g.fillRect(0, 0, w, h); g.fillStyle = '#23262d'; g.fillRect(0, 0, w, 22);
      for (let i = 0; i < 3; i++) { g.fillStyle = ['#e5484d', '#f2c24f', '#3ad26a'][i]; g.beginPath(); g.arc(14 + i * 16, 11, 4.5, 0, TAU); g.fill(); }
      const pane = (y0, fn, c) => { g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(30, y0 + i * 20); g.lineTo(w - 14, y0 + i * 20); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(30, y0); g.lineTo(30, y0 + 80); g.lineTo(w - 14, y0 + 80); g.stroke(); g.strokeStyle = c; g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60; g.lineTo(30 + u * (w - 44), y0 + 80 - fn(u) * 76); } g.stroke(); };
      pane(32, (u) => 4 * u * (1 - u), '#5ec8f0'); pane(128, (u) => 1 - u, '#f0a35e'); pane(224, () => 0.5, '#c87ef0');
    }),
    papers: tex('cartlab-papers', 512, 384, (g, w, h) => {
      const q = seeded(71); g.fillStyle = '#b98e5c'; g.fillRect(0, 0, w, h); speck(g, w, h, 4000, 60, 200, 0.2, 0.5, q);
      for (let i = 0; i < 11; i++) { const pw = 70 + q() * 70, ph = pw * 1.3, x = 14 + q() * (w - pw - 28), y = 14 + q() * (h - ph - 28); g.save(); g.translate(x + pw / 2, y + ph / 2); g.rotate((q() - 0.5) * 0.12); g.fillStyle = ['#fbfaf4', '#fdf3b0', '#d9ecf7', '#f8d9e0'][i % 4]; g.fillRect(-pw / 2, -ph / 2, pw, ph); g.fillStyle = 'rgba(40,50,70,0.5)'; for (let l = 0; l < 7; l++) g.fillRect(-pw / 2 + 8, -ph / 2 + 14 + l * (ph / 9), pw * (0.4 + q() * 0.45), 3); g.fillStyle = '#d23a3a'; g.beginPath(); g.arc(0, -ph / 2 + 5, 4, 0, TAU); g.fill(); g.restore(); }
    }),
  };

  // materials
  const alu = std({ color: 0xd7dadf, metalness: 1, roughness: 0.3, map: tiled(T.brushed, 6, 2) });
  const aluDark = std({ color: 0x8c9198, metalness: 1, roughness: 0.38 });
  const anod = phys({ color: 0x2457b8, metalness: 0.75, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const blackAnod = std({ color: 0x1b1d22, metalness: 0.65, roughness: 0.38 });
  const rubber = std({ color: 0x141518, roughness: 0.9 });
  const brass = phys({ color: 0xe2b452, metalness: 1, roughness: 0.18, clearcoat: 0.3, clearcoatRoughness: 0.2, side: THREE.DoubleSide });
  const chrome = phys({ color: 0xf4f6f9, metalness: 1, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03 });
  const steel = std({ color: 0xbfc5cc, metalness: 1, roughness: 0.24 });
  const castIron = std({ color: 0x2d3136, metalness: 0.4, roughness: 0.62 });
  const abs = std({ color: 0x17181b, roughness: 0.55 });
  const epoxy = std({ color: 0x474c54, roughness: 0.34, metalness: 0, map: tiled(T.epoxy, 4, 2) });
  const carcass = std({ color: 0xe6e3dc, roughness: 0.6 });
  const door = std({ color: 0x9fb4c4, roughness: 0.42 });
  const plinth = std({ color: 0x2a2c30, roughness: 0.7 });
  const handle = std({ color: 0xd5d9de, metalness: 1, roughness: 0.22 });
  const glass = phys({ color: 0xe8f4f8, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.22, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false });
  const white = std({ color: 0xf3f3f0, roughness: 0.5 });
  const shadowMat = (o) => new THREE.MeshBasicMaterial({ map: T.blob, transparent: true, depthWrite: false, opacity: o, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  /** A soft dark patch under something: contact shadow, the light that does not get in under it. */
  const blob = (parent, x, y, z, w, d, o = 0.5) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), shadowMat(o)); m.renderOrder = 1; return put(parent, m, x, y, z); };

  // ── the room: a school physics lab, the sun coming in at the back ─────────
  const cx0 = typeof ctx.camX === 'number' ? ctx.camX : 0;
  const X0 = cx0 - 8.5, X1 = cx0 + 9.5, Z0 = -4.4, Z1 = 6.5, H = 3.3;
  const RW = X1 - X0, RD = Z1 - Z0;
  const room = new THREE.Group(); root.add(room);
  // the floor: speckled sheet vinyl
  put(room, mesh(new THREE.PlaneGeometry(RW, RD).rotateX(-Math.PI / 2), std({ map: tiled(T.vinyl, RW / 2.2, RD / 2.2), color: 0xd4d7d6, roughness: 0.42, envMapIntensity: 0.55 }), false, true), (X0 + X1) / 2, 0.003, (Z0 + Z1) / 2);
  // the walls, inward-facing only (so a camera that strays outside one sees in), painted blockwork over a coloured dado
  const paint = std({ map: tiled(T.blocks, 1, 1), color: 0xf0ece4, roughness: 0.88 });
  const dado = std({ map: tiled(T.blocks, 1, 1), color: 0x5d8f9b, roughness: 0.8 });
  function wall(x0, x1, y0, y1, z, face, mat) {
    // face: the way it looks: 'z+', 'z-', 'x+', 'x-'; x0..x1 are along the wall
    const w = x1 - x0, hh = y1 - y0, m = mat.clone(); if (m.map) { m.map = tiled(T.blocks, w / 0.88, hh / 0.86); m.map.offset.set((x0 / 0.88) % 1, (y0 / 0.86) % 1); }
    const q = mesh(new THREE.PlaneGeometry(w, hh), m, false, true);
    if (face === 'z+') q.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
    if (face === 'z-') { q.rotation.y = Math.PI; q.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); }
    if (face === 'x+') { q.rotation.y = Math.PI / 2; q.position.set(z, (y0 + y1) / 2, (x0 + x1) / 2); }
    if (face === 'x-') { q.rotation.y = -Math.PI / 2; q.position.set(z, (y0 + y1) / 2, (x0 + x1) / 2); }
    room.add(q); return q;
  }
  // the back wall, with a long band of windows in it
  const WIN = [cx0 - 4.2, cx0 - 1.35, cx0 + 1.5, cx0 + 4.35], WW = 2.5, SILL = 1.22, HEAD = 2.86;
  wall(X0, X1, 0, 1.0, Z0, 'z+', dado); wall(X0, X1, 1.0, SILL, Z0, 'z+', paint); wall(X0, X1, HEAD, H, Z0, 'z+', paint);
  let px0 = X0; for (const wx of WIN) { wall(px0, wx - WW / 2, SILL, HEAD, Z0, 'z+', paint); px0 = wx + WW / 2; } wall(px0, X1, SILL, HEAD, Z0, 'z+', paint);
  put(room, new THREE.Mesh(new THREE.BoxGeometry(RW, 0.05, 0.04), std({ color: 0x3f6f7b, roughness: 0.6 })), (X0 + X1) / 2, 1.0, Z0 + 0.02);
  // what is outside: one picture behind all the openings, a little back so it shifts as the camera moves
  const view = new THREE.Mesh(new THREE.PlaneGeometry(RW * 1.1, (HEAD - SILL) * 2.6), new THREE.MeshBasicMaterial({ map: T.view, color: new THREE.Color(1.35, 1.33, 1.3), fog: false }));
  put(room, view, (X0 + X1) / 2, (SILL + HEAD) / 2 + 0.25, Z0 - 1.2);
  // the side walls and the one behind the camera
  wall(Z0, Z1, 0, 1.0, X0, 'x+', dado); wall(Z0, Z1, 1.0, H, X0, 'x+', paint);
  wall(Z0, Z1, 0, 1.0, X1, 'x-', dado); wall(Z0, Z1, 1.0, H, X1, 'x-', paint);
  wall(X0, X1, 0, 1.0, Z1, 'z-', dado); wall(X0, X1, 1.0, H, Z1, 'z-', paint);
  // skirting
  const skirt = std({ color: 0x2f3236, roughness: 0.7 });
  put(room, new THREE.Mesh(new THREE.BoxGeometry(RW, 0.1, 0.02), skirt), (X0 + X1) / 2, 0.05, Z0 + 0.01);
  put(room, new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, RD), skirt), X0 + 0.01, 0.05, (Z0 + Z1) / 2);
  put(room, new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, RD), skirt), X1 - 0.01, 0.05, (Z0 + Z1) / 2);
  // the ceiling: suspended tiles, LED panels, facing down only (from above it is not there)
  const ceil = mesh(new THREE.PlaneGeometry(RW, RD).rotateX(Math.PI / 2), std({ map: tiled(T.ceiling, RW / 0.6, RD / 0.6), color: 0xf4f3ee, roughness: 0.95, emissive: 0xffffff, emissiveMap: tiled(T.ceiling, RW / 0.6, RD / 0.6), emissiveIntensity: 0.62 }), false, false);
  put(room, ceil, (X0 + X1) / 2, H, (Z0 + Z1) / 2);
  {
    const panels = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.18, 0.58).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.55) }), 24);
    const M = new THREE.Matrix4(); let i = 0;
    for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { M.makeTranslation(cx0 - 6 + a * 2.4, H - 0.024, -3.0 + b * 2.4); panels.setMatrixAt(i++, M); }
    room.add(panels);
    const rim = new THREE.InstancedMesh(new THREE.BoxGeometry(1.24, 0.02, 0.64), std({ color: 0xe8e8e4, roughness: 0.5 }), 24); i = 0;
    for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { M.makeTranslation(cx0 - 6 + a * 2.4, H - 0.012, -3.0 + b * 2.4); rim.setMatrixAt(i++, M); }
    room.add(rim);
  }
  // a projector hanging over the room
  { const pj = new THREE.Group(); put(room, pj, cx0 + 0.6, H, 1.6); put(pj, mesh(cyl(0.02, 0.02, 0.5, 12), steel), 0, -0.25, 0); put(pj, mesh(rbox(0.36, 0.12, 0.3, 0.03), white), 0, -0.56, 0); put(pj, mesh(cylZ(0.035, 0.03, 20), abs), 0.08, -0.56, -0.16); }

  // the windows: frames, a sill, a blind half down, and the sun coming through
  const frame = std({ color: 0xeeeeea, roughness: 0.4, metalness: 0.1 });
  const slatMat = std({ color: 0xf2efe6, roughness: 0.6, side: THREE.DoubleSide });
  for (const wx of WIN) {
    const fr = new THREE.Group(); put(room, fr, wx, 0, Z0);
    for (const sx of [-1, 1]) put(fr, mesh(new THREE.BoxGeometry(0.07, HEAD - SILL, 0.1), frame), sx * (WW / 2 - 0.035), (SILL + HEAD) / 2, 0);
    put(fr, mesh(new THREE.BoxGeometry(WW, 0.07, 0.1), frame), 0, HEAD - 0.035, 0); put(fr, mesh(new THREE.BoxGeometry(WW, 0.06, 0.1), frame), 0, SILL + 0.03, 0);
    put(fr, mesh(new THREE.BoxGeometry(0.05, HEAD - SILL, 0.08), frame), 0, (SILL + HEAD) / 2, 0); put(fr, mesh(new THREE.BoxGeometry(WW, 0.04, 0.07), frame), 0, SILL + (HEAD - SILL) * 0.72, 0);
    put(fr, mesh(rbox(WW + 0.12, 0.03, 0.2, 0.008), white), 0, SILL - 0.015, 0.08);
    // the blind: a headrail and slats, tilted to let the light in
    put(fr, mesh(new THREE.BoxGeometry(WW - 0.1, 0.05, 0.06), white), 0, HEAD - 0.1, 0.09);
    const n = 14, slats = new THREE.InstancedMesh(new THREE.PlaneGeometry(WW - 0.14, 0.045), slatMat, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.0, 0, 0)), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
    const drop = 0.28 + rnd() * 0.3;
    for (let i = 0; i < n; i++) slats.setMatrixAt(i, M.compose(V.set(0, HEAD - 0.15 - (i / (n - 1)) * drop, 0.09), Q, S));
    slats.castShadow = false; slats.receiveShadow = true; fr.add(slats);
    put(fr, mesh(new THREE.BoxGeometry(WW - 0.12, 0.02, 0.05), white), 0, HEAD - 0.17 - drop, 0.09);
    // the glare round a bright window, as an eye (or a lens) sees it
    const glare = new THREE.Mesh(new THREE.PlaneGeometry(WW + 1.0, HEAD - SILL + 1.0), new THREE.MeshBasicMaterial({ map: T.bloom, color: 0xfff4e2, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    glare.position.set(0, (SILL + HEAD) / 2, 0.14); glare.renderOrder = 2; fr.add(glare);
    // the light through it: a shaft down to the floor, and dust in it
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(WW * 0.9, 3.6), new THREE.MeshBasicMaterial({ map: T.shaft, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
    sh.position.set(0.25, HEAD - 1.45, 1.25); sh.rotation.x = -0.72; sh.rotation.y = 0.12; sh.renderOrder = 3; fr.add(sh);
    // and where it lands: the shape of the window, warm, on the floor
    const pt = new THREE.Mesh(new THREE.PlaneGeometry(WW * 0.95, 1.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: T.patch, color: 0xffd9a0, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    pt.position.set(0.4, 0.007, 2.55); pt.renderOrder = 2; fr.add(pt);
  }
  // dust in the window light (moves with `now`, nothing else)
  const DUST = 90, dustPos = new Float32Array(DUST * 3), dustBase = [];
  for (let i = 0; i < DUST; i++) dustBase.push({ x: WIN[i % WIN.length] + (rnd() - 0.5) * 2, y: 0.6 + rnd() * 2.2, z: Z0 + 0.4 + rnd() * 2.2, s: 0.2 + rnd(), p: rnd() * TAU });
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.012, map: T.soft, color: 0xfff2d6, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  dust.frustumCulled = false; room.add(dust);
  // light from the windows: warm, from behind and above, rimming the things on the bench
  // the sun through the window falls across the bench: a warm pool of light on the track, and the apparatus's shadows
  // thrown forward across the bench top, towards whoever is looking
  const sunIn = new THREE.SpotLight(0xffdcae, 280, 12, 0.38, 0.8, 2);
  sunIn.position.set(0.2 - 1.6, 3.25, Z0 + 0.5); sunIn.target.position.set(0.35, G.bench, -0.05);
  sunIn.castShadow = true; sunIn.shadow.mapSize.set(1024, 1024); sunIn.shadow.bias = -0.0004; sunIn.shadow.normalBias = 0.01; sunIn.shadow.camera.near = 1; sunIn.shadow.camera.far = 8;
  root.add(sunIn, sunIn.target);

  // ── benches ───────────────────────────────────────────────────────────────
  /** A lab bench: cabinets under a resin top. x0..x1 along x, z0..z1 across; doors face `face` (+1: +z). */
  function bench(x0, x1, z0, z1, face = 1, top = G.bench, drawers = true) {
    const b = new THREE.Group(), L = x1 - x0, D = z1 - z0, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, th = 0.032, kick = 0.1;
    root.add(b);
    put(b, mesh(rbox(L, th, D, 0.006), epoxy), xm, top - th / 2, zm);
    put(b, mesh(new THREE.BoxGeometry(L - 0.04, top - th - kick, D - 0.06), carcass), xm, kick + (top - th - kick) / 2, zm - face * 0.01);
    put(b, mesh(new THREE.BoxGeometry(L - 0.06, kick, D - 0.14), plinth, false), xm, kick / 2, zm - face * 0.03);
    const n = Math.max(1, Math.round(L / 0.6)), dw = (L - 0.04) / n, fz = (face > 0 ? z1 - 0.03 : z0 + 0.03) + face * 0.009;
    // the doors, the drawers and their handles: one draw each, however long the bench
    const hd = top - th - kick - 0.03, hr = hd / 3, sets = { door: [], drawer: [], bar: [], post: [] };
    for (let i = 0; i < n; i++) {
      const x = x0 + 0.02 + dw * (i + 0.5);
      if (drawers && i % 3 === 1) for (let j = 0; j < 3; j++) { sets.drawer.push([x, kick + 0.015 + hr * (j + 0.5), fz]); sets.bar.push([x, kick + 0.015 + hr * (j + 0.5) + hr * 0.3, fz + face * 0.016]); }
      else { sets.door.push([x, kick + 0.015 + hd / 2, fz]); sets.post.push([x + (i % 2 ? -1 : 1) * (dw / 2 - 0.05), kick + hd - 0.1, fz + face * 0.016]); }
    }
    const M = new THREE.Matrix4();
    for (const [key, geo, mat] of [['door', new THREE.BoxGeometry(dw - 0.008, hd, 0.018), door], ['drawer', new THREE.BoxGeometry(dw - 0.008, hr - 0.008, 0.018), door], ['bar', new THREE.BoxGeometry(0.12, 0.012, 0.022), handle], ['post', new THREE.BoxGeometry(0.012, 0.12, 0.022), handle]]) {
      const list = sets[key]; if (!list.length) continue;
      const im = new THREE.InstancedMesh(geo, mat, list.length); im.castShadow = false; im.receiveShadow = true;
      list.forEach((q, i) => im.setMatrixAt(i, M.makeTranslation(q[0], q[1], q[2])));
      b.add(im);
    }
    blob(room, xm, 0.005, zm, L + 0.25, D + 0.25, 0.42);
    return b;
  }

  // the bench the experiment is on, and the track along it
  const tx0 = box.xLo + 0.04, tx1 = Math.max(box.xHi + 0.25, 1.35);
  const bx0 = Math.min(tx0 - 0.5, -1.45), bx1 = Math.max(tx1 + 0.55, 2.3);
  const BZ0 = -0.46, BZ1 = 0.3;
  bench(bx0, bx1, BZ0, BZ1, 1);
  // a low upstand along its back, with sockets and a gas tap
  put(root, mesh(new THREE.BoxGeometry(bx1 - bx0, 0.1, 0.03), epoxy), (bx0 + bx1) / 2, G.bench + 0.05, BZ0 + 0.015);
  for (let x = bx0 + 0.4; x < bx1 - 0.2; x += 1.1) { put(root, mesh(rbox(0.15, 0.08, 0.02, 0.004), white), x, G.bench + 0.05, BZ0 + 0.035); for (const s of [-1, 1]) put(root, mesh(new THREE.BoxGeometry(0.02, 0.026, 0.004), abs), x + s * 0.035, G.bench + 0.05, BZ0 + 0.046); }

  // ── the track: an aluminium extrusion on trestles, a tape along its face ───────
  const L = tx1 - tx0;
  {
    const s = new THREE.Shape(), P = [[-0.06, 0], [-0.051, 0], [-0.051, -0.003], [-0.039, -0.003], [-0.039, 0], [0.039, 0], [0.039, -0.003], [0.051, -0.003], [0.051, 0], [0.06, 0], [0.06, -0.012], [0.028, -0.015], [0.028, -0.027], [0.045, -0.028], [0.045, -0.034], [-0.045, -0.034], [-0.045, -0.028], [-0.028, -0.027], [-0.028, -0.015], [-0.06, -0.012]];
    s.moveTo(P[0][0], P[0][1]); for (const p of P.slice(1)) s.lineTo(p[0], p[1]); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false, curveSegments: 1 }).rotateY(Math.PI / 2);
    const track = mesh(geo, std({ color: 0xd9dce0, metalness: 1, roughness: 0.27, map: tiled(T.brushed, 0.5, 30) }));
    put(root, track, tx0, RAIL, 0);
    const tape = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.0095), std({ map: tiled(T.tape, L, 1), roughness: 0.55 }));
    if (tape.material.map) tape.material.map.offset.x = tx0 % 1; tape.receiveShadow = true; put(root, tape, tx0 + L / 2, RAIL - 0.0062, 0.0606);
    for (const ex of [tx0 - 0.006, tx1 + 0.006]) put(root, mesh(rbox(0.012, 0.04, 0.125, 0.003), abs), ex, RAIL - 0.016, 0);
    blob(root, tx0 + L / 2, G.bench + 0.001, 0, L + 0.1, 0.22, 0.32);
  }
  // the trestles: a cast foot, two levelling screws, a column, a saddle under the track
  const trestle = (x) => {
    const g = new THREE.Group(); put(root, g, x, G.bench, 0);
    const top = RAIL - 0.034 - G.bench;
    put(g, mesh(rbox(0.07, 0.016, 0.17, 0.005), castIron), 0, 0.012, 0);
    for (const s of [-1, 1]) { put(g, mesh(cyl(0.0045, 0.0045, 0.03, 12), steel), 0, 0.01, s * 0.065); put(g, mesh(cyl(0.011, 0.011, 0.008, 18), blackAnod), 0, 0.024, s * 0.065); put(g, mesh(cyl(0.008, 0.009, 0.004, 16), rubber), 0, 0.002, s * 0.065); }
    put(g, mesh(rbox(0.032, top - 0.03, 0.032, 0.004), aluDark), 0, 0.02 + (top - 0.03) / 2, 0);
    put(g, mesh(rbox(0.05, 0.012, 0.1, 0.003), blackAnod), 0, top - 0.006, 0);
    put(g, mesh(cylX(0.004, 0.06, 12), steel), 0, top - 0.02, 0.0);
    blob(g, 0, 0.0012, 0, 0.14, 0.24, 0.55);
  };
  for (const x of [tx0 + 0.2, tx1 - 0.22]) trestle(x);
  if (tx1 - tx0 > 2) trestle(0.45 + (tx1 - 0.22 - 0.45) * 0.5); else trestle(0.5);

  // felt on the track after the gate: the cart slows on it
  if (felt) {
    const fl = mesh(new THREE.BoxGeometry(tx1 - 0.05, 0.0025, 0.104), phys({ color: 0x3f8a4c, roughness: 1, map: tiled(T.felt, (tx1 - 0.05) / 0.12, 1), sheen: 1, sheenColor: new THREE.Color(0x9fe0a8), sheenRoughness: 0.6 }));
    put(root, fl, (tx1 - 0.05) / 2 + 0.002, RAIL + 0.00125, 0);
    for (const s of [-1, 1]) put(root, mesh(new THREE.BoxGeometry(tx1 - 0.05, 0.0006, 0.004), std({ color: 0x2f6a3a, roughness: 1 })), (tx1 - 0.05) / 2, RAIL + 0.0027, s * 0.05);
  }

  // ── the plunger at the start: an end block, a rod through a spring, a rubber pad, a scale of speeds ─
  const restPad = -RUN - CL / 2, face0 = restPad - 0.014 - PULL - 0.03, PY = RAIL + 0.034;   // (the spring is 3 cm when fully closed)
  put(root, mesh(rbox(0.05, 0.075, 0.12, 0.006), blackAnod), face0 - 0.025, RAIL + 0.021, 0);
  for (const s of [-1, 1]) put(root, mesh(cylX(0.0045, 0.004, 12), steel), face0 + 0.0005, RAIL + 0.045, s * 0.04);
  put(root, mesh(cylX(0.007, 0.01, 18), steel), face0 + 0.004, PY, 0);
  class Helix extends THREE.Curve { getPoint(u, v = new THREE.Vector3()) { const a = u * TAU * 9; return v.set(u, Math.cos(a) * 0.011, Math.sin(a) * 0.011); } }
  const spring = mesh(new THREE.TubeGeometry(new Helix(), 216, 0.0014, 5, false), steel);
  put(root, spring, face0, PY, 0);
  const rod = put(root, mesh(cylX(0.0035, 1, 12), chrome), face0, PY, 0);
  const pad = new THREE.Group(); put(root, pad, restPad - 0.014, PY, 0);
  put(pad, mesh(cylX(0.018, 0.004, 28), steel), -0.008, 0, 0); put(pad, mesh(cylX(0.016, 0.006, 28), rubber), -0.003, 0, 0);
  {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(PULL, 0.016).rotateX(-Math.PI / 2), std({ map: T.plate, roughness: 0.4, metalness: 0.4 }));
    put(root, plate, restPad - PULL / 2, RAIL + 0.0006, 0);
  }
  // the stop at the far end
  put(root, mesh(rbox(0.035, 0.06, 0.12, 0.005), blackAnod), tx1 - 0.02, RAIL + 0.016, 0);
  put(root, mesh(cylX(0.016, 0.02, 24), rubber), tx1 - 0.047, RAIL + 0.034, 0);

  // ── the light gate at x = 0: a U the cart runs through, its beam across, its lamp ─────
  const gateG = new THREE.Group(); put(root, gateG, 0, 0, 0);
  const BEAM = RAIL + 0.04, ARMZ = 0.085, ARMTOP = RAIL + 0.1;
  put(gateG, mesh(rbox(0.03, 0.026, 0.2, 0.006), abs), 0, RAIL - 0.034 - 0.016, 0);
  for (const s of [-1, 1]) {
    const hh = ARMTOP - (RAIL - 0.063);
    put(gateG, mesh(rbox(0.03, hh, 0.026, 0.006), abs), 0, RAIL - 0.063 + hh / 2, s * ARMZ);
    put(gateG, mesh(cylZ(0.0055, 0.004, 16), std({ color: 0x220707, roughness: 0.05, metalness: 0.2 })), 0, BEAM, s * (ARMZ - 0.014));
  }
  const led = put(gateG, mesh(new THREE.SphereGeometry(0.0045, 14, 10), std({ color: 0x330000, emissive: 0xff2020, emissiveIntensity: 2.2 })), 0, ARMTOP + 0.002, ARMZ);
  const ledGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.soft, color: 0xff3030, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  ledGlow.scale.setScalar(0.035); put(gateG, ledGlow, 0, ARMTOP + 0.003, ARMZ + 0.004);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const beam = put(gateG, new THREE.Mesh(cylZ(0.0015, 1, 6), beamMat), 0, BEAM, 0);
  const beamGlow = [-1, 1].map((s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.soft, color: 0xff3a2a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sp.scale.setScalar(0.022); return put(gateG, sp, 0, BEAM, s * (ARMZ - 0.017)); });
  // its stand behind the bench's track, and the cable to the timer
  put(gateG, mesh(cylZ(0.005, 0.2, 12), steel), 0, RAIL - 0.05, -0.19);
  put(gateG, mesh(rbox(0.13, 0.016, 0.18, 0.005), castIron), 0, G.bench + 0.008, -0.31);
  put(gateG, mesh(cyl(0.006, 0.006, 0.3, 12), steel), 0, G.bench + 0.15, -0.3);
  put(gateG, mesh(rbox(0.03, 0.03, 0.03, 0.004), castIron), 0, RAIL - 0.05, -0.3);
  put(gateG, mesh(cylX(0.0035, 0.03, 10), steel), 0.025, RAIL - 0.05, -0.3); put(gateG, mesh(new THREE.SphereGeometry(0.008, 12, 8), abs), 0.042, RAIL - 0.05, -0.3);
  blob(gateG, 0, G.bench + 0.0012, -0.31, 0.2, 0.26, 0.5);
  const TIMER = { x: 0.62, z: -0.3 };
  const cable = new THREE.CatmullRomCurve3([new THREE.Vector3(0, RAIL - 0.06, -ARMZ - 0.01), new THREE.Vector3(0.02, RAIL - 0.09, -0.16), new THREE.Vector3(0.1, G.bench + 0.004, -0.2), new THREE.Vector3(0.35, G.bench + 0.004, -0.17), new THREE.Vector3(TIMER.x - 0.13, G.bench + 0.006, TIMER.z + 0.04), new THREE.Vector3(TIMER.x - 0.1, G.bench + 0.03, TIMER.z)]);
  put(root, mesh(new THREE.TubeGeometry(cable, 60, 0.0028, 6, false), std({ color: 0x24262b, roughness: 0.7 })));

  // the timer it is wired to: its display counts the time since the cart broke the beam
  const timer = new THREE.Group(); put(root, timer, TIMER.x, G.bench, TIMER.z);
  put(timer, mesh(rbox(0.2, 0.075, 0.15, 0.012), std({ color: 0x33404f, roughness: 0.5 })), 0, 0.0375 + 0.006, 0);
  for (const s of [-1, 1]) for (const r of [-1, 1]) put(timer, mesh(cyl(0.008, 0.008, 0.006, 12), rubber), s * 0.08, 0.003, r * 0.055);
  put(timer, mesh(rbox(0.15, 0.04, 0.004, 0.004), std({ color: 0x111215, roughness: 0.2 })), 0, 0.052, 0.0755);
  let lcd = null, lcdCanvas = null, lcdShown = '';
  if (typeof document !== 'undefined') {
    lcdCanvas = document.createElement('canvas'); lcdCanvas.width = 256; lcdCanvas.height = 64;
    lcd = new THREE.CanvasTexture(lcdCanvas); lcd.colorSpace = THREE.SRGBColorSpace;
    put(timer, new THREE.Mesh(new THREE.PlaneGeometry(0.136, 0.034), new THREE.MeshBasicMaterial({ map: lcd, toneMapped: false })), 0, 0.052, 0.078);
  }
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  function paintLcd(text) {
    if (!lcdCanvas) return;
    const g = lcdCanvas.getContext('2d'), w = 256, h = 64; g.fillStyle = '#140405'; g.fillRect(0, 0, w, h);
    const digit = (x, d, on) => {
      const W = 34, Hh = 48, y = 8, t = 6, seg = { a: [x + 3, y, W - 6, t], b: [x + W - t, y + 3, t, Hh / 2 - 4], c: [x + W - t, y + Hh / 2 + 1, t, Hh / 2 - 4], d: [x + 3, y + Hh - t, W - 6, t], e: [x, y + Hh / 2 + 1, t, Hh / 2 - 4], f: [x, y + 3, t, Hh / 2 - 4], g: [x + 3, y + Hh / 2 - t / 2, W - 6, t] };
      for (const k of 'abcdefg') { g.fillStyle = on && SEG[d].includes(k) ? '#ff3b2b' : 'rgba(255,60,40,0.08)'; const r = seg[k]; g.fillRect(r[0], r[1], r[2], r[3]); }
    };
    let x = 40; for (const ch of text) { if (ch === '.') { g.fillStyle = '#ff3b2b'; g.fillRect(x - 2, 50, 7, 6); x += 10; } else { digit(x, +ch, true); x += 44; } }
    lcd.needsUpdate = true;
  }
  put(timer, mesh(cylZ(0.008, 0.01, 18), std({ color: 0x2bbf5a, roughness: 0.4 })), 0.04, 0.02, 0.077);
  put(timer, mesh(cylZ(0.008, 0.01, 18), std({ color: 0xd23a3a, roughness: 0.4 })), 0.065, 0.02, 0.077);
  put(timer, mesh(cylZ(0.011, 0.014, 24), handle), -0.055, 0.02, 0.078);
  blob(timer, 0, 0.0013, 0, 0.27, 0.22, 0.55);

  // ── the cart ──────────────────────────────────────────────────────────────
  const cart = new THREE.Group(); put(root, cart, -RUN, RAIL, 0);
  put(cart, mesh(rbox(CL, 0.05, 0.07, 0.008, 3), anod), 0, 0.037, 0);
  put(cart, mesh(rbox(CL - 0.05, 0.004, 0.06, 0.0015), blackAnod), 0, 0.0635, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(cart, mesh(cyl(0.0028, 0.0028, 0.0016, 12), steel), sx * (CL / 2 - 0.035), 0.0662, sz * 0.022);
  for (const sz of [-1, 1]) put(cart, mesh(new THREE.BoxGeometry(CL - 0.04, 0.004, 0.0012), steel), 0, 0.03, sz * 0.0352);
  for (const sx of [-1, 1]) { put(cart, mesh(rbox(0.012, 0.038, 0.06, 0.004), abs), sx * (CL / 2 + 0.004), 0.036, 0); put(cart, mesh(cylX(0.006, 0.004, 16), steel), sx * (CL / 2 + 0.011), 0.036, 0); }
  // the wheels: rubber tyres on machined hubs with holes through them, so they can be seen to turn
  const hubShape = new THREE.Shape(); hubShape.absarc(0, 0, R - 0.0055, 0, TAU, false);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, hole = new THREE.Path(); hole.absarc(Math.cos(a) * (R * 0.5), Math.sin(a) * (R * 0.5), R * 0.17, 0, TAU, true); hubShape.holes.push(hole); }
  const hubGeo = new THREE.ExtrudeGeometry(hubShape, { depth: 0.005, bevelEnabled: true, bevelSize: 0.0006, bevelThickness: 0.0006, bevelSegments: 1, curveSegments: 18 }).translate(0, 0, -0.0025);
  const tyreGeo = new THREE.TorusGeometry(R - 0.0035, 0.0036, 10, 36), wheels = [];
  for (const sx of [-1, 1]) {
    put(cart, mesh(cylZ(0.0025, 0.104, 10), steel), sx * 0.085, R - 0.003, 0);
    for (const sz of [-1, 1]) {
      const w = new THREE.Group(); put(cart, w, sx * 0.085, R - 0.003, sz * 0.045);
      w.add(mesh(tyreGeo, rubber)); w.add(mesh(hubGeo, alu)); put(w, mesh(cylZ(0.003, 0.008, 12), chrome), 0, 0, 0);
      wheels.push(w);
    }
  }
  // the launcher: a block, a sprung tube with its slot and cocking pin, a knurled collar, a trip lever, the brass funnel
  const LT = 0.068, TUBE0 = LT + 0.012, TUBE1 = MOUTH - 0.035;
  put(cart, mesh(rbox(0.05, 0.014, 0.052, 0.003), blackAnod), 0, LT + 0.006, 0);
  put(cart, mesh(cyl(0.011, 0.011, TUBE1 - TUBE0, 32), std({ color: 0xcfd4da, metalness: 1, roughness: 0.22, map: tiled(T.brushed, 1, 3) })), 0, (TUBE0 + TUBE1) / 2, 0);
  put(cart, mesh(cyl(0.0135, 0.0135, 0.012, 40), std({ color: 0x9ea4ab, metalness: 1, roughness: 0.5 })), 0, TUBE0 + 0.01, 0);
  put(cart, mesh(new THREE.BoxGeometry(0.0032, (TUBE1 - TUBE0) * 0.55, 0.002), abs), 0, (TUBE0 + TUBE1) / 2 + 0.008, 0.0105);
  const pin = put(cart, mesh(cylZ(0.0026, 0.012, 12), std({ color: 0xd8302c, roughness: 0.35 })), 0, TUBE0 + 0.03, 0.014);
  const lever = new THREE.Group(); put(cart, lever, -0.02, LT + 0.006, -0.026);
  put(lever, mesh(new THREE.BoxGeometry(0.004, 0.004, 0.03), steel), 0, 0, -0.015); put(lever, mesh(new THREE.SphereGeometry(0.0055, 12, 8), abs), 0, 0, -0.031);
  const fr2 = funnel / 0.04, pts = [];
  for (const [r, y] of [[0.0108, 0], [0.0115, 0.003], [0.013, 0.008], [0.017, 0.014], [0.024, 0.021], [0.032, 0.028], [0.038, 0.033], [0.04, 0.035]]) pts.push(new THREE.Vector2(r === 0.0108 || r === 0.0115 ? r : r * fr2, y));
  put(cart, mesh(new THREE.LatheGeometry(pts, 48), brass), 0, TUBE1, 0);
  const lip = mesh(new THREE.TorusGeometry(0.04 * fr2, 0.0017, 8, 64).rotateX(Math.PI / 2), brass); put(cart, lip, 0, MOUTH, 0);
  put(cart, mesh(cyl(0.0105, 0.0105, 0.002, 24), std({ color: 0x3a3d42, metalness: 0.8, roughness: 0.4 })), 0, TUBE1 + 0.001, 0);   // the piston's face, in the tube
  const cartShadow = blob(root, -RUN, RAIL + 0.0011, 0, CL + 0.06, 0.12, 0.6);

  // the steel ball
  const ball = mesh(new THREE.SphereGeometry(G.ball, 32, 20), chrome); root.add(ball);
  // the puff on the catch, and on the shot
  const puffs = [];
  for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.soft, color: 0xcfc6b4, transparent: true, opacity: 0, depthWrite: false })); sp.visible = false; root.add(sp); const a = (i / 14) * TAU + rnd() * 0.3; puffs.push({ sp, dx: Math.cos(a), dz: Math.sin(a), up: 0.3 + rnd() * 0.7, sp0: 0.6 + rnd() * 0.6 }); }

  // ── the rest of the room ──────────────────────────────────────────────────
  // on this bench: a laptop logging the run, a tray of spare balls, a notebook, goggles
  {
    const lp = new THREE.Group(); put(root, lp, Math.min(bx1 - 0.45, tx1 + 0.05), G.bench, -0.24); lp.rotation.y = -0.18;
    const shell = std({ color: 0xb9bdc3, metalness: 0.9, roughness: 0.35 });
    put(lp, mesh(rbox(0.34, 0.016, 0.23, 0.006), shell), 0, 0.008, 0);
    put(lp, mesh(new THREE.PlaneGeometry(0.3, 0.12).rotateX(-Math.PI / 2), std({ color: 0x1f2125, roughness: 0.6 })), 0, 0.0165, 0.02);
    const lid = new THREE.Group(); put(lp, lid, 0, 0.016, -0.112); lid.rotation.x = -0.32;
    put(lid, mesh(rbox(0.34, 0.22, 0.008, 0.005), shell), 0, 0.11, 0);
    put(lid, new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.19), new THREE.MeshBasicMaterial({ map: T.screen, color: new THREE.Color(0.95, 0.95, 0.95), toneMapped: false })), 0, 0.11, 0.0045);
    blob(lp, 0, 0.0012, 0, 0.42, 0.3, 0.5);
  }
  {
    const tray = new THREE.Group(); put(root, tray, bx0 + 0.3, G.bench, -0.22);
    put(tray, mesh(rbox(0.16, 0.025, 0.11, 0.005), std({ color: 0x2a5d8f, roughness: 0.5 })), 0, 0.0125, 0);
    put(tray, mesh(new THREE.BoxGeometry(0.14, 0.004, 0.09), std({ color: 0x18191c, roughness: 0.95 })), 0, 0.024, 0);
    for (let i = 0; i < 6; i++) put(tray, mesh(new THREE.SphereGeometry(G.ball, 12, 8), chrome), -0.05 + (i % 3) * 0.05, 0.026 + G.ball * 0.7, i < 3 ? -0.02 : 0.02);
    blob(tray, 0, 0.0012, 0, 0.24, 0.18, 0.5);
    const book = new THREE.Group(); put(root, book, bx0 + 0.32, G.bench, 0.14); book.rotation.y = 0.22;
    put(book, mesh(rbox(0.21, 0.012, 0.15, 0.002), std({ color: 0xc23a3a, roughness: 0.7 })), 0, 0.006, 0);
    put(book, mesh(new THREE.BoxGeometry(0.2, 0.002, 0.14), std({ color: 0xf7f5ee, roughness: 0.9 })), 0.002, 0.0125, 0);
    put(book, mesh(cylX(0.0035, 0.14, 10), std({ color: 0x1f3c6e, roughness: 0.4 })), 0.02, 0.016, 0.03).rotation.y = 0.5;
    blob(book, 0, 0.0012, 0, 0.28, 0.2, 0.4);
    const gog = new THREE.Group(); put(root, gog, bx1 - 0.25, G.bench, 0.15); gog.rotation.y = -0.4;
    put(gog, mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 24).scale(1.6, 0.8, 1).rotateX(Math.PI / 2 - 0.3), phys({ color: 0xbfe0ef, roughness: 0.1, transparent: true, opacity: 0.55, clearcoat: 1 })), 0, 0.03, 0);
    put(gog, mesh(new THREE.TorusGeometry(0.06, 0.004, 6, 24).scale(1.6, 0.8, 1).rotateX(Math.PI / 2 - 0.3), std({ color: 0x2a6fd0, roughness: 0.6 })), 0, 0.03, 0);
  }

  // along the back wall, under the windows: a long bench with a sink, taps, and the glassware of the last lesson
  bench(X0 + 0.6, X1 - 2.8, Z0, Z0 + 0.68, 1);
  {
    const sx = cx0 - 2.6, sink = new THREE.Group(); put(root, sink, sx, G.bench, Z0 + 0.34);
    put(sink, mesh(new THREE.BoxGeometry(0.46, 0.004, 0.36), std({ color: 0x0e0f11, roughness: 0.3 })), 0, 0.0025, 0);
    put(sink, mesh(rbox(0.5, 0.012, 0.4, 0.004), std({ color: 0x1d1f22, roughness: 0.35 })), 0, -0.004, 0);
    const neck = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, -0.26), new THREE.Vector3(0, 0.26, -0.26), new THREE.Vector3(0, 0.36, -0.18), new THREE.Vector3(0, 0.3, -0.08), new THREE.Vector3(0, 0.22, -0.06)]);
    put(sink, mesh(new THREE.TubeGeometry(neck, 40, 0.011, 12, false), chrome));
    for (const s of [-1, 1]) { put(sink, mesh(cyl(0.016, 0.016, 0.03, 18), chrome), s * 0.12, 0.05, -0.27); put(sink, mesh(new THREE.BoxGeometry(0.07, 0.008, 0.012), chrome), s * 0.12, 0.07, -0.27); }
  }
  // gas taps along its upstand, yellow-handled
  put(root, mesh(new THREE.BoxGeometry(X1 - 2.8 - X0 - 0.6, 0.12, 0.03), epoxy), (X0 + 0.6 + X1 - 2.8) / 2, G.bench + 0.06, Z0 + 0.015);
  for (let x = X0 + 1.2; x < X1 - 3.2; x += 1.4) { const gt = new THREE.Group(); put(root, gt, x, G.bench + 0.08, Z0 + 0.05); put(gt, mesh(cylZ(0.012, 0.04, 14), brass)); put(gt, mesh(new THREE.BoxGeometry(0.05, 0.01, 0.01), std({ color: 0xf2c24f, roughness: 0.4 })), 0, 0, 0.025); put(gt, mesh(cylX(0.005, 0.05, 10), brass), 0.03, -0.02, 0.02); }
  // glassware: beakers, flasks, a measuring cylinder, on the back bench (glass is cheap here: thin and bright, no refraction)
  const lathe = (prof, mat) => mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 32), mat, false, false);
  const beaker = (x, z, s = 1) => { const b = new THREE.Group(); put(root, b, x, G.bench, z); b.scale.setScalar(s); b.add(lathe([[0, 0.001], [0.035, 0.001], [0.036, 0.004], [0.036, 0.1], [0.039, 0.104]], glass)); if (s > 0.9) put(b, mesh(cyl(0.034, 0.034, 0.04, 24), phys({ color: 0x6fb5e8, transparent: true, opacity: 0.45, roughness: 0.1 }), false, false), 0, 0.022, 0); return b; };
  const flask = (x, z, tint) => { const b = new THREE.Group(); put(root, b, x, G.bench, z); b.add(lathe([[0, 0.001], [0.045, 0.002], [0.047, 0.012], [0.016, 0.1], [0.014, 0.14], [0.017, 0.145]], glass)); put(b, mesh(new THREE.ConeGeometry(0.04, 0.045, 24, 1, true).translate(0, 0.024, 0), phys({ color: tint, transparent: true, opacity: 0.55, roughness: 0.1, side: THREE.DoubleSide }), false, false)); return b; };
  beaker(cx0 - 3.4, Z0 + 0.4); beaker(cx0 - 3.28, Z0 + 0.5, 0.7); flask(cx0 - 1.6, Z0 + 0.42, 0xe8a23a); flask(cx0 - 1.45, Z0 + 0.32, 0x8a4fd0); beaker(cx0 + 0.9, Z0 + 0.45, 1.2);
  { const mc = new THREE.Group(); put(root, mc, cx0 + 1.2, G.bench, Z0 + 0.4); mc.add(lathe([[0, 0.001], [0.03, 0.001], [0.03, 0.01], [0.013, 0.012], [0.013, 0.25], [0.016, 0.255]], glass)); put(mc, mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 6), std({ color: 0x2a6fd0, roughness: 0.5 })), 0, 0.005, 0); }
  // a retort stand with a clamp, a bunsen burner, a stack of textbooks, a power pack, a plant on the sill
  { const rs = new THREE.Group(); put(root, rs, cx0 + 2.6, G.bench, Z0 + 0.36); put(rs, mesh(rbox(0.16, 0.015, 0.24, 0.004), castIron), 0, 0.0075, 0); put(rs, mesh(cyl(0.006, 0.006, 0.6, 12), steel), 0, 0.3, -0.08); put(rs, mesh(rbox(0.03, 0.03, 0.03, 0.004), castIron), 0, 0.42, -0.08); put(rs, mesh(cylZ(0.004, 0.16, 10), steel), 0, 0.42, 0); for (const s of [-1, 1]) put(rs, mesh(new THREE.BoxGeometry(0.008, 0.03, 0.012), std({ color: 0xc8802a, roughness: 0.7 })), s * 0.012, 0.42, 0.08); }
  { const bb = new THREE.Group(); put(root, bb, cx0 - 0.4, G.bench, Z0 + 0.42); put(bb, mesh(cyl(0.035, 0.04, 0.015, 24), std({ color: 0x1f3c8e, roughness: 0.5 })), 0, 0.0075, 0); put(bb, mesh(cyl(0.008, 0.008, 0.13, 16), chrome), 0, 0.08, 0); put(bb, mesh(cylX(0.003, 0.2, 8), std({ color: 0xd06a2a, roughness: 0.6 })), -0.1, 0.012, -0.02); }
  { const books = new THREE.Group(); put(root, books, cx0 + 3.6, G.bench, Z0 + 0.36); const cols = [0x1f3c6e, 0xc23a3a, 0x2f7a4a, 0xe0a02e, 0x5a3f8a]; let y = 0; for (let i = 0; i < 5; i++) { const th = 0.025 + rnd() * 0.02; const bk = put(books, mesh(rbox(0.25, th, 0.19, 0.003), std({ color: cols[i], roughness: 0.75 })), (rnd() - 0.5) * 0.02, y + th / 2, 0); bk.rotation.y = (rnd() - 0.5) * 0.2; y += th; } }
  { const pp = new THREE.Group(); put(root, pp, cx0 + 0.15, G.bench, Z0 + 0.38); put(pp, mesh(rbox(0.22, 0.1, 0.16, 0.01), std({ color: 0xe9e6dc, roughness: 0.5 })), 0, 0.05, 0); put(pp, mesh(new THREE.BoxGeometry(0.2, 0.06, 0.002), std({ color: 0x3a3d44, roughness: 0.4 })), 0, 0.05, 0.081); for (let i = 0; i < 4; i++) put(pp, mesh(cylZ(0.006, 0.01, 12), std({ color: i % 2 ? 0xd23a3a : 0x1b1d22, roughness: 0.4 })), -0.06 + i * 0.04, 0.035, 0.086); put(pp, mesh(cylZ(0.012, 0.012, 20), handle), 0.07, 0.06, 0.086); }
  const leafMat = std({ color: 0x3f8f3f, roughness: 0.6, side: THREE.DoubleSide }), potMat = std({ color: 0xc2643a, roughness: 0.8 });
  for (const [wx, k] of [[WIN[1] + 0.7, 0], [WIN[3] - 0.5, 1]]) {
    const pl = new THREE.Group(); put(root, pl, wx, SILL + 0.002, Z0 + 0.14);
    put(pl, mesh(cyl(0.07, 0.055, 0.12, 20), potMat), 0, 0.06, 0);
    const leaves = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6).scale(1, 0.25, 0.55), leafMat, 26), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
    for (let i = 0; i < 26; i++) { const a = rnd() * TAU, r = 0.03 + rnd() * 0.09, y = 0.12 + rnd() * (k ? 0.12 : 0.2); E.set((rnd() - 0.5) * 0.8, a, -0.4 - rnd() * 0.5); leaves.setMatrixAt(i, M.compose(V.set(Math.cos(a) * r, y, Math.sin(a) * r), Q.setFromEuler(E), S.setScalar(0.035 + rnd() * 0.025))); }
    leaves.castShadow = true; pl.add(leaves);
  }

  // the right-hand wall: a whiteboard, tall cupboards, a fume cupboard
  {
    // the whiteboard on the back wall, past the windows, where it is seen over the bench
    const wb = new THREE.Group(); put(root, wb, cx0 + 7.2, 0, Z0 + 0.02);
    put(wb, mesh(rbox(2.9, 1.2, 0.03, 0.01), std({ color: 0xbfc4ca, metalness: 0.9, roughness: 0.35 })), 0, 1.74, 0);
    put(wb, new THREE.Mesh(new THREE.PlaneGeometry(2.84, 1.14), phys({ map: T.board, roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.15 })), 0, 1.74, 0.016);
    put(wb, mesh(rbox(1.2, 0.02, 0.07, 0.006), std({ color: 0xbfc4ca, metalness: 0.9, roughness: 0.35 })), 0.4, 1.12, 0.035);
    [0x1f2228, 0x2a4fa8, 0xc23a3a].forEach((c, i) => put(wb, mesh(cylX(0.009, 0.13, 12), std({ color: c, roughness: 0.4 })), 0.1 + i * 0.18, 1.14, 0.045));
    // and on the right-hand wall a noticeboard
    const nb = new THREE.Group(); put(root, nb, X1 - 0.03, 0, -0.6); nb.rotation.y = -Math.PI / 2;
    put(nb, mesh(rbox(1.8, 1.1, 0.025, 0.006), std({ map: T.papers, roughness: 0.9 })), 0, 1.7, 0.012);
  }
  {
    const cup = new THREE.Group(); put(root, cup, X1 - 0.33, 0, -3.2);
    put(cup, mesh(new THREE.BoxGeometry(0.6, 2.1, 1.8), carcass), 0, 1.05, 0);
    for (const s of [-1, 1]) { put(cup, mesh(rbox(0.02, 1.0, 0.88, 0.004), door), -0.31, 0.55, s * 0.45); put(cup, mesh(new THREE.BoxGeometry(0.02, 0.9, 0.88), glass), -0.31, 1.58, s * 0.45); put(cup, mesh(rbox(0.024, 0.13, 0.012, 0.005), handle), -0.33, 0.95, s * 0.06); }
    for (const y of [1.3, 1.62, 1.94]) { put(cup, mesh(new THREE.BoxGeometry(0.5, 0.015, 1.7), carcass), 0, y, 0); for (let i = 0; i < 6; i++) put(cup, mesh(rbox(0.3, 0.16 + rnd() * 0.08, 0.2 + rnd() * 0.1, 0.006), std({ color: [0x2a5d8f, 0xe0a02e, 0xd8d4c8, 0x2f7a4a][(i + Math.round(y * 3)) % 4], roughness: 0.7 })), -0.05, y + 0.1, -0.72 + i * 0.28); }
  }
  {
    const fc = new THREE.Group(); put(root, fc, X1 - 0.45, 0, 2.6);
    put(fc, mesh(new THREE.BoxGeometry(0.85, 2.3, 1.5), std({ color: 0xe9e6de, roughness: 0.5 })), 0, 1.15, 0);
    put(fc, mesh(new THREE.BoxGeometry(0.02, 0.75, 1.3), glass), -0.43, 1.35, 0);
    put(fc, mesh(new THREE.BoxGeometry(0.03, 0.04, 1.3), std({ color: 0xbfc4ca, metalness: 0.9, roughness: 0.3 })), -0.44, 1.0, 0);
    put(fc, new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.05).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.4, 1.35) })), -0.42, 1.7, 0);
    put(fc, mesh(new THREE.BoxGeometry(0.86, 0.04, 1.5), epoxy), 0, 0.92, 0);
  }
  // the left-hand wall: a periodic table, a noticeboard, a door, the extinguisher and the eyewash
  {
    const lw = new THREE.Group(); put(root, lw, X0 + 0.02, 0, 0); lw.rotation.y = Math.PI / 2;
    put(lw, new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.94), std({ map: T.table, roughness: 0.6 })), 1.4, 1.85, 0.002);
    put(lw, mesh(rbox(1.5, 1.0, 0.025, 0.006), std({ map: T.papers, roughness: 0.9 })), -0.6, 1.75, 0.012);
    put(lw, mesh(new THREE.BoxGeometry(1.0, 2.1, 0.05), std({ map: tiled(T.brushed, 1, 1), color: 0xa9784a, roughness: 0.55 })), -2.7, 1.05, 0.02);
    put(lw, new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.7), glass), -2.7, 1.45, 0.05);
    put(lw, mesh(rbox(0.14, 0.03, 0.05, 0.01), handle), -2.32, 1.02, 0.06);
    put(lw, mesh(new THREE.CapsuleGeometry(0.07, 0.38, 6, 16), std({ color: 0xc8231d, roughness: 0.35, metalness: 0.2 })), 0.55, 0.42, 0.09);
    put(lw, mesh(new THREE.BoxGeometry(0.2, 0.2, 0.01), std({ color: 0x1f9a4f, roughness: 0.6 })), 3.2, 1.9, 0.005);
    put(lw, mesh(new THREE.BoxGeometry(0.24, 0.24, 0.01), std({ color: 0xc8231d, roughness: 0.6 })), 0.55, 1.05, 0.005);
  }
  // another island bench on the left, with stools, and stools tucked under this one's ends
  bench(cx0 - 7.4, cx0 - 3.3, -2.55, -1.75, 1);
  const stool = (x, z, s) => { const st = new THREE.Group(); put(root, st, x, 0, z); st.rotation.y = s; put(st, mesh(cyl(0.17, 0.16, 0.05, 28), std({ color: 0x24456e, roughness: 0.6 })), 0, 0.66, 0); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4, lg = put(st, mesh(cyl(0.012, 0.012, 0.68, 10), steel), Math.cos(a) * 0.13, 0.32, Math.sin(a) * 0.13); lg.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); } put(st, mesh(new THREE.TorusGeometry(0.15, 0.008, 6, 28).rotateX(Math.PI / 2), steel), 0, 0.25, 0); blob(room, x, 0.006, z, 0.5, 0.5, 0.35); };
  stool(bx0 - 0.45, 0.1, 0.3); stool(bx1 + 0.45, -0.05, 1.1); stool(cx0 - 6.6, -1.3, 0.2); stool(cx0 - 5.4, -1.25, 0.9); stool(cx0 - 4.2, -1.32, 0.5);
  // and behind the camera: a bench along that wall, and a clock over it
  bench(X0 + 1.2, X1 - 1.6, Z1 - 0.68, Z1, -1);
  { const ck = new THREE.Group(); put(root, ck, cx0, 2.45, Z1 - 0.03); ck.rotation.y = Math.PI; put(ck, mesh(cylZ(0.17, 0.04, 40), white)); put(ck, mesh(new THREE.TorusGeometry(0.17, 0.012, 8, 40), abs)); }

  // only what is near the track throws a real shadow (the sun's shadow map is the costly part); the rest has its soft patch
  root.updateMatrixWorld(true);
  { const v = new THREE.Vector3(); root.traverse((o) => { if (!o.isMesh || !o.castShadow) return; o.getWorldPosition(v); if (Math.abs(v.z) > 0.7 || v.x < bx0 - 0.3 || v.x > bx1 + 0.3) o.castShadow = false; }); }

  // what never moves is baked together, one mesh to a material: hundreds of small things, a few dozen draws
  bake(THREE, root, new Set([cart, ball, pad, spring, rod, beam, led]));

  // ── each instant ────────────────────────────────────────────────────────
  const restBall = G.ball * 0.3;     // how far into the funnel the ball sits when at rest in it
  return (t, now, done) => {
    const st = f.state(t);
    const cx = st.cx;
    // the cart, its wheels by the distance it has gone, its shadow
    cart.position.x = cx;
    for (const w of wheels) w.rotation.z = -cx / R;
    cartShadow.position.x = cx;
    // the plunger: the pad rests against the cart until the cart leaves it
    const padX = Math.min(cx, -RUN) - CL / 2 - 0.014;
    pad.position.x = padX; spring.scale.x = Math.max(padX - 0.008 - face0, 0.01); rod.scale.x = Math.max(padX - face0, 0.01); rod.position.x = face0 + (padX - face0) / 2;
    // the launcher: cocked until it fires, then the pin is up the slot
    const shot = st.flown ? clamp(st.t / 0.05, 0, 1) : 0;
    pin.position.y = TUBE0 + 0.03 + shot * 0.042;
    lever.rotation.y = shot * 0.6;
    // the gate: red until the cart has broken the beam, green after; the beam stops at the cart while it is in the gate
    const lit = !!st.lit;
    led.material.emissive.setHex(lit ? 0x20ff50 : 0xff2020); ledGlow.material.color.setHex(lit ? 0x30ff60 : 0xff3030);
    const inGate = Math.abs(cx) < CL / 2 + 0.012;
    const z0b = -(ARMZ - 0.017), z1b = inGate ? -0.037 : ARMZ - 0.017;
    beam.scale.z = Math.max(z1b - z0b, 0.001); beam.position.z = (z0b + z1b) / 2; beamGlow[1].visible = !inGate;
    // the timer: the time since the beam was broken
    const shown = (lit ? st.t : 0).toFixed(3);
    if (shown !== lcdShown) { lcdShown = shown; paintLcd(shown); }
    // the ball: where the engine says, sitting into the funnel when at rest in it; a little bounce on the catch
    const age = st.doneAt != null ? Math.max(0, (now - st.doneAt) / 1000) : st.down ? 9 : -1;
    let bx = st.bx, by = G.mouth + st.by;
    if (!st.flown) by -= restBall;
    else if (st.down && st.caught) by += -restBall * (1 - Math.exp(-age * 9)) + 0.012 * Math.exp(-age * 6) * Math.abs(Math.sin(age * 18));
    else if (st.down) {
      // not caught: it falls on whatever is under it, the cart's deck or the track, and bounces a little
      const onCart = Math.abs(st.xb - st.xc) < CL / 2 + 0.004, rest = RAIL + (onCart ? 0.066 : 0.001) + G.ball;
      const fall = Math.sqrt((2 * Math.max(G.mouth - rest, 0)) / 9.81);
      by = age < fall ? G.mouth - 4.905 * age * age : rest + 0.02 * Math.exp(-(age - fall) * 5) * Math.abs(Math.sin((age - fall) * 14));
      bx = st.xb + (age > fall && !onCart ? Math.min((age - fall) * 0.04, 0.03) : 0);
    }
    ball.position.set(bx, by, 0); ball.rotation.z = -bx / G.ball * 0.2;
    // the puff: out of the funnel as it fires, and again as the ball comes back into it
    const fireAge = st.flown ? st.t : -1, catchAge = st.down && st.caught ? age : -1;
    const puffAge = catchAge >= 0 && catchAge < 1 ? catchAge : fireAge >= 0 && fireAge < 0.35 ? fireAge * 2 : -1;
    const mx = catchAge >= 0 ? cx : 0;
    for (const p of puffs) {
      if (puffAge < 0) { p.sp.visible = false; continue; }
      const u = puffAge, r = (0.012 + u * 0.07) * p.sp0;
      p.sp.visible = true; p.sp.position.set(mx + p.dx * r, G.mouth + 0.004 + u * 0.03 * p.up, p.dz * r);
      p.sp.scale.setScalar(0.012 + u * 0.03); p.sp.material.opacity = 0.5 * Math.pow(Math.max(0, 1 - u), 2);
    }
    // dust in the light
    const s = now / 1000;
    for (let i = 0; i < DUST; i++) { const d = dustBase[i]; dustPos[i * 3] = d.x + Math.sin(s * 0.13 * d.s + d.p) * 0.25; dustPos[i * 3 + 1] = d.y + Math.sin(s * 0.09 * d.s + d.p * 2) * 0.18; dustPos[i * 3 + 2] = d.z + Math.cos(s * 0.11 * d.s + d.p) * 0.2; }
    dustGeo.attributes.position.needsUpdate = true;
  };
}

/** Merge the still meshes under `group` that share a material (and the same shadow flags) into one mesh each. */
function bake(THREE, group, keep) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.renderOrder || !o.visible) return;
    for (let a = o; a; a = a.parent) if (keep.has(a)) return;
    const k = `${o.material.uuid}:${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}`;
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(o);
  });
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), M = new THREE.Matrix4();
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const parts = list.map((o) => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld)); return g; });
    if (!parts.every((g) => g.attributes.position && g.attributes.normal && g.attributes.uv && g.attributes.uv.itemSize === 2)) { for (const g of parts) g.dispose(); continue; }
    let n = 0; for (const g of parts) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let i = 0;
    for (const g of parts) { pos.set(g.attributes.position.array, i * 3); nor.set(g.attributes.normal.array, i * 3); uv.set(g.attributes.uv.array, i * 2); i += g.attributes.position.count; g.dispose(); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow;
    group.add(m);
    for (const o of list) o.parent.remove(o);
  }
}
