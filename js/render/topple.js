// topple.js — the stage for slide-or-topple: a laboratory, a hinged wooden
// ramp with a strip of grit along it and a screw jack under its high end (or
// the floor, when α = 0), and the body on it drawn as the paper's cross-section
// through G — oak for a block, cast iron with section hatching for a solid of
// pieces (a cut-away piece shown hollow), painted steel for a prism. G is
// marked, with the vertical through it dropped to the plane: while it falls
// inside the base the body can stand. The weight, the force P where it acts,
// the normal reaction R at the point of the base where it acts now, and the
// friction F are drawn to one scale. The plane tilts, or P grows, to the moment
// it goes; then it tips about the edge, or slides.
//
// A card shows the base as a bar, R's point moving along it, and the friction
// needed against the most there is, μR.
//
// Everything drawn is read from js/core/topple.js (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, unview, stroke } from './util.js';
import { env, paper, softShadow, floorboards, rng } from './scenery.js';
import { labWall } from './bench.js';
import { pulse, ageOf } from './effects.js';
import { T, num } from '../notation.js';

const D2R = Math.PI / 180;
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true, show = {} } = o;
  if (!f || f.kind !== 'topple') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, f.tilt ? 1 : 2); for (const b of HB) Lb.reserve(b);   // (the kit reads out one or two on the left)
  const cardW = phone ? 0 : 232, cardH = 124, cardX = w - cardW - 16, cardY = h - cardH - 26;
  if (cardW) Lb.reserve({ x: cardX, y: cardY, w: cardW, h: cardH });
  const floorY = h - 18, onFloor = f.alpha === 0 && !f.tilt;
  // on a floor the body stands on the floorboards, raised enough to leave room for W and R below its base
  labWall(g, w, onFloor ? floorY - 34 : floorY, h); floorboards(g, 0, w, onFloor ? floorY - 34 : floorY, h);

  // ── the scale: the body, the plane at its steepest, all inside the space left
  const pts = f.shapes.flatMap((s) => s.pts), bw = Math.max(f.b, ...pts.map((p) => p[0])) - Math.min(0, ...pts.map((p) => p[0])), bh = Math.max(...pts.map((p) => p[1]), f.yG * 1.6);
  const alNow = (f.tilt ? f.ctrl(t) : f.alpha) * D2R, alMax = (f.tilt ? Math.max(f.ctrlEnd, 10) : f.alpha) * D2R;
  // frame the body, not the whole ramp: the body large in the space clear of the readouts and the card, at its
  // steepest; the ramp runs up to it from a hinge on the floor (perhaps off to the left, under the readouts)
  const freeL = phone ? 16 : HB[0].w + 12, freeT = HB[1].h + 20, freeR = cardW ? cardX - 24 : w - 16, freeB = floorY - 30;
  const Hy = floorY - 34, big = Math.max(bw, bh);
  const fitK = (l, tp) => Math.min((freeR - l) / (big * 2.8), (freeB - tp) / (big * 1.9));
  const below = { l: phone ? 16 : 30, t: HB[0].h + 12 }, beside = { l: freeL, t: freeT };
  const lay = phone || fitK(below.l, below.t) >= fitK(beside.l, beside.t) ? below : beside;
  const k = fitK(lay.l, lay.t);
  const tgx = (lay.l + freeR) / 2, tgy = Math.min(Hy - 2, (lay.t + freeB) / 2 + bh * k * 0.45);
  const half = (f.b * k) / 2;
  let Hx, dAlong;
  if (alMax > 0.01) {
    const Etx = tgx - half * Math.cos(alMax), Ety = tgy + half * Math.sin(alMax), D = Math.max((Hy - Ety) / Math.sin(alMax), half);
    Hx = Etx - D * Math.cos(alMax); dAlong = D / k;
  } else { Hx = lay.l - 40; dAlong = (tgx - half - Hx) / k; }
  const plen = dAlong + f.b + Math.max(bw, f.b) * 1.1;
  const ux = Math.cos(alNow), uy = -Math.sin(alNow), nx = -Math.sin(alNow), ny = -Math.cos(alNow);   // up the plane; out of it (screen)

  // ── the ramp, or the floor
  if (f.alpha > 0 || f.tilt) ramp(); else grit(Math.max(0, Hx), Hy, Math.min(w, Hx + plen * k), Hy);

  // ── the body: from its frame to the screen, with the slide along the plane and the turn about its edge
  const slide = f.slide(t) * (f.W == null ? 1 : 1);
  const Ex = Hx + (dAlong + slide * (f.W == null ? 1 : 1)) * k * ux, Ey = Hy + (dAlong + slide) * k * uy;
  const turn = f.turn(t), pivX = f.edge === 'upper' ? f.b : 0, sgn = f.edge === 'upper' ? -1 : 1;   // lower: turns anticlockwise (to the left, downhill)
  const toScr = ([x, y]) => {
    let bx = x - pivX, by = y; const c = Math.cos(sgn * turn), s = Math.sin(sgn * turn);
    const rx = bx * c - by * s + pivX, ry = bx * s + by * c;
    return { x: Ex + (rx * ux + ry * nx) * k, y: Ey + (rx * uy + ry * ny) * k };
  };
  // its shadow on the plane
  { const a0 = toScr([0, 0]), a1 = toScr([f.b, 0]); softShadow(g, (a0.x + a1.x) / 2, (a0.y + a1.y) / 2 + 3, Math.abs(a1.x - a0.x) * 0.6 + 6, 5, 0.9); }
  body();
  // G, and the vertical through it, down to the plane: inside the base, it stands
  const G = toScr([f.xG, f.yG]);
  const gy = (G.x - Ex) * Math.tan(-alNow) + Ey;   // where the vertical through G meets the plane's line (before any turn)
  const inside = (() => { const s = f.tilt ? f.xG - f.yG * Math.tan(alNow) : f.xG - f.yG * Math.tan(alNow); return s >= -1e-9 && s <= f.b + 1e-9; })();
  stroke(g, [G, { x: G.x, y: Math.max(gy, G.y) + 18 }], { color: inside || f.force ? withAlpha(P.ink, 0.55) : P.mark, width: 1.2 });
  g.save(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(G.x, G.y, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1b1d20'; g.beginPath(); g.moveTo(G.x, G.y); g.arc(G.x, G.y, 6, -Math.PI / 2, 0); g.closePath(); g.fill(); g.beginPath(); g.moveTo(G.x, G.y); g.arc(G.x, G.y, 6, Math.PI / 2, Math.PI); g.closePath(); g.fill(); g.strokeStyle = '#1b1d20'; g.lineWidth = 1.2; g.beginPath(); g.arc(G.x, G.y, 6, 0, Math.PI * 2); g.stroke(); g.restore();
  Lb.add('G', G.x + 12, G.y - 10, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 8, align: 'left' });
  // the base's two edges, the one it goes about pulsing
  const eL = toScr([0, 0]), eU = toScr([f.b, 0]);
  for (const [e, nm] of [[eL, 'lower'], [eU, 'upper']]) { g.fillStyle = f.edge === nm && f.kindGo === 'topple' ? P.mark : withAlpha(P.ink, 0.6); g.beginPath(); g.arc(e.x, e.y, 3.5, 0, Math.PI * 2); g.fill(); }
  if (fired && f.breaks && t >= f.t1) { const e = f.kindGo === 'topple' ? (f.edge === 'upper' ? eU : eL) : G; pulse(g, e.x, e.y, ageOf(t, f.t1, f.tMax, 0.6), 0.6, P.mark); }

  // ── the forces, to one scale (ink: forces have no hue)
  const standing = !(f.breaks && t > f.t1);
  const c = f.ctrl(Math.min(t, f.t1)), Wn = f.Wn, unit = f.W == null ? ' W' : ' [N]';
  const R = f.tilt ? Wn * Math.cos(alNow) : f.force.R(c), Fr = f.tilt ? Wn * Math.sin(alNow) : f.force.F(c), sR = f.tilt ? f.xG - f.yG * Math.tan(alNow) : f.force.s(c);
  const fmax = Math.max(Wn, f.tilt ? 0 : Math.abs(f.ctrlEnd), 1e-9), sc = clamp(Math.min(w, h) * 0.2, 60, 130) / fmax;
  if (show.forces !== false) {
    arrow(g, G.x, G.y, G.x, G.y + Wn * sc, { color: P.ink, width: 2.4, head: 9 });
    Lb.add(f.W == null ? T`W` : T`W = ${sf(Wn)} [N]`, G.x - 8, G.y + Wn * sc + 4, { color: P.ink, size: 13, weight: 800, pri: 9, maxPush: 18, align: 'right' });
    if (f.force && c > 1e-9) {
      const A = toScr([f.force.xP, f.force.yP]), bta = f.force.beta * D2R, dx = Math.cos(bta), dy = -Math.sin(bta), len = Math.max(c * sc, c > 1e-9 ? 30 : 0);   // a small push still shows
      arrow(g, A.x - dx * len, A.y - dy * len, A.x, A.y, { color: P.ink, width: 2.6, head: 10 });
      Lb.add(T`P = ${sf(c)}${unit}`, A.x - dx * (len + 8), A.y - dy * (len + 8), { color: P.ink, size: 13, weight: 800, pri: 10, maxPush: 20, align: dx > 0.3 ? 'right' : dx < -0.3 ? 'left' : 'center' });
    }
    if (standing && R > 1e-9 && sR != null) {
      const at = toScr([clamp(sR, 0, f.b), 0]), len = R * sc;
      arrow(g, at.x - nx * len, at.y - ny * len + 0, at.x, at.y, { color: P.ink, width: 2.2, head: 8 });
      // R pushes out of the plane, so it is drawn from below the surface up to the base
      Lb.add(T`R`, at.x - nx * (len + 12) + 8, at.y - ny * (len + 12), { color: P.ink, size: 13, weight: 800, pri: 8, maxPush: 18 });
      if (Math.abs(Fr) * sc > 4) { const s2 = Math.sign(Fr), b0 = toScr([f.b * 0.5, 0]); arrow(g, b0.x, b0.y + 2, b0.x + s2 * ux * Math.abs(Fr) * sc, b0.y + 2 + s2 * uy * Math.abs(Fr) * sc, { color: P.ink, width: 2, head: 8 }); Lb.add(T`F`, b0.x + s2 * ux * (Math.abs(Fr) * sc + 12), b0.y + s2 * uy * (Math.abs(Fr) * sc + 12) + 14, { color: P.ink, size: 13, weight: 800, pri: 7, maxPush: 16 }); }
    }
  }
  // the angle of the plane
  if (alNow > 1e-3) {
    g.strokeStyle = P.ink; g.lineWidth = 1.3; g.beginPath(); g.arc(Hx, Hy, 52, -alNow, 0); g.stroke();
    Lb.add(T`alpha = ${sf(alNow / D2R)}°`, Hx + 62, Hy - 14, { color: P.ink, size: 13, weight: 800, pri: 9, maxPush: 10, align: 'left' });
  }
  if (f.breaks && t > f.t1) Lb.add(f.kindGo === 'topple' ? `topples about the ${f.alpha === 0 && !f.tilt ? (f.edge === 'upper' ? 'right' : 'left') : f.edge} edge` : `slides ${f.slide(f.tMax) > 0 ? 'up' : 'down'}`, G.x, G.y - 40, { color: P.mark, size: 14, weight: 800, pri: 10, maxPush: 30 });
  Lb.draw(g, w, h);
  unview(g);
  if (cardW) card();
  return null;

  function grit(x0, y0, x1, y1) {
    const r = rng(23), L = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / L, dy = (y1 - y0) / L;
    g.fillStyle = withAlpha('#3a3632', 0.55);
    for (let s = 0; s < L; s += 3) { const o2 = r() * 3; g.fillRect(x0 + dx * s - dy * o2 - 0.6, y0 + dy * s + dx * o2 - 0.6, 1.3, 1.3); }
  }
  function ramp() {
    const L = plen * k, x1 = Hx + L * ux, y1 = Hy + L * uy, th = 12;
    // the screw jack under the high end
    if (alNow > 0.01) {
      const jx = x1 - 10, jTop = y1 + th * 0.9;
      g.fillStyle = E.night ? '#3a3f45' : '#4b535c'; g.beginPath(); g.roundRect(jx - 22, Hy - 4, 44, 10, 3); g.fill();
      g.fillStyle = E.night ? '#9aa3ab' : '#9aa3ab'; g.fillRect(jx - 4, jTop, 8, Hy - 4 - jTop);
      g.strokeStyle = withAlpha('#2a2e33', 0.6); g.lineWidth = 1; for (let yy = jTop + 3; yy < Hy - 6; yy += 4) { g.beginPath(); g.moveTo(jx - 4, yy); g.lineTo(jx + 4, yy + 2); g.stroke(); }
      g.fillStyle = '#2d3136'; g.fillRect(jx - 14, jTop + (Hy - jTop) * 0.55, 28, 6);
    }
    // the board: oak, with its grain, its edge showing below
    g.save(); g.translate(Hx, Hy); g.rotate(-alNow);
    const wg = g.createLinearGradient(0, 0, 0, th); wg.addColorStop(0, E.night ? '#8a6a48' : '#c99a68'); wg.addColorStop(1, E.night ? '#5a4430' : '#8d6640');
    g.fillStyle = wg; g.beginPath(); g.roundRect(-6, 0, L + 12, th, 3); g.fill();
    g.strokeStyle = withAlpha('#4a2f18', 0.35); g.lineWidth = 1; const r = rng(31); for (let i = 0; i < 5; i++) { const yy = 2 + i * 2.2; g.beginPath(); g.moveTo(0, yy); for (let x = 0; x <= L; x += 30) g.lineTo(x, yy + (r() - 0.5) * 1.2); g.stroke(); }
    g.restore();
    // the hinge
    g.fillStyle = '#2d3136'; g.beginPath(); g.arc(Hx, Hy + 4, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = '#9aa3ab'; g.beginPath(); g.arc(Hx, Hy + 4, 2.5, 0, Math.PI * 2); g.fill();
    grit(Hx + 6 * ux, Hy + 6 * uy, x1, y1);
    stroke(g, [{ x: Hx, y: Hy }, { x: x1, y: y1 }], { color: withAlpha('#2a2018', 0.6), width: 1 });
  }
  function body() {
    const mat = f.body === 'block' ? ['#d9b27c', '#a77a45'] : f.body === 'prism' ? ['#7fa6c8', '#3f6a8f'] : ['#9aa4ad', '#4f5961'];
    const path = (poly) => { g.beginPath(); poly.forEach((p2, i) => { const q = toScr(p2); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); }); g.closePath(); };
    const solidPieces = f.shapes.filter((s) => !s.hole), holes = f.shapes.filter((s) => s.hole);
    const a = toScr([0, 0]), b2 = toScr([0, bh]);
    const gr = g.createLinearGradient(a.x, a.y, b2.x, b2.y); gr.addColorStop(0, mat[1]); gr.addColorStop(1, mat[0]);
    g.save();
    for (const s of solidPieces) { path(s.pts); g.fillStyle = gr; g.fill(); }
    // section hatching on a solid's cross-section, the cut face
    if (f.body === 'solid') { g.save(); g.beginPath(); for (const s of solidPieces) { s.pts.forEach((p2, i) => { const q = toScr(p2); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); }); g.closePath(); } g.clip(); g.strokeStyle = withAlpha('#1d2226', 0.28); g.lineWidth = 1; const cx = (a.x + b2.x) / 2, cy = (a.y + b2.y) / 2, Rr = bh * k * 2 + bw * k; for (let d = -Rr; d < Rr; d += 7) { g.beginPath(); g.moveTo(cx + d - Rr, cy + Rr); g.lineTo(cx + d + Rr, cy - Rr); g.stroke(); } g.restore(); }
    // a piece cut away: hollow, its inside in shade
    for (const s of holes) { path(s.pts); const hg = g.createLinearGradient(a.x, a.y, b2.x, b2.y); hg.addColorStop(0, E.night ? '#14171a' : '#3a3f45'); hg.addColorStop(1, E.night ? '#24292e' : '#6b737b'); g.fillStyle = hg; g.fill(); }
    // outlines; a block's grain; a highlight on the lit edge
    g.strokeStyle = withAlpha('#15181b', 0.85); g.lineWidth = 1.6;
    for (const s of f.shapes) { path(s.pts); g.stroke(); }
    if (f.body === 'block') { const r = rng(7); g.strokeStyle = withAlpha('#6a4420', 0.35); g.lineWidth = 1; for (let i = 1; i < 6; i++) { const yy = (bh * i) / 6; g.beginPath(); const s0 = toScr([0.02 * f.b, yy + (r() - 0.5) * bh * 0.04]), s1 = toScr([0.98 * f.b, yy + (r() - 0.5) * bh * 0.04]); g.moveTo(s0.x, s0.y); g.lineTo(s1.x, s1.y); g.stroke(); } }
    g.restore();
  }

  // ── the card: the base as a bar, where R acts on it; the friction needed against μR
  function card() {
    paper(g, cardX, cardY, cardW, cardH);
    const txt = (s, x, y, col = P.ink, al = 'left', wt = 700) => { g.save(); g.font = `${wt} 13px system-ui, sans-serif`; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); g.restore(); };
    const flat = f.alpha === 0 && !f.tilt;
    txt(sR != null && standing && sR >= -1e-9 && sR <= f.b + 1e-9 ? (sR < 1e-6 ? `${T`R`} at the ${flat ? 'left' : 'lower'} edge` : sR > f.b - 1e-6 ? `${T`R`} at the ${flat ? 'right' : 'upper'} edge` : `${T`R`} ${sf(sR)} m from the ${flat ? 'left' : 'lower'} edge`) : 'Where R acts on the base', cardX + 12, cardY + 16, P.muted);
    const x0 = cardX + 22, x1 = cardX + cardW - 22, y = cardY + 42, X = (s) => x0 + (s / f.b) * (x1 - x0);
    g.fillStyle = withAlpha(P.ink, 0.15); g.fillRect(x0, y - 5, x1 - x0, 10);
    g.fillStyle = P.ink; g.fillRect(x0 - 2, y - 9, 3, 18); g.fillRect(x1 - 1, y - 9, 3, 18);
    txt(flat ? 'left edge' : 'lower edge', x0, y + 20, P.muted, 'left'); txt(flat ? 'right edge' : 'upper edge', x1, y + 20, P.muted, 'right');
    if (sR != null && standing) { const sx = clamp(sR, -f.b * 0.1, f.b * 1.1); g.fillStyle = sR < -1e-9 || sR > f.b + 1e-9 ? P.mark : P.ink; g.beginPath(); g.arc(X(sx), y, 6, 0, Math.PI * 2); g.fill(); }
    // friction gauge
    const gy = cardY + 92; txt('Friction needed', cardX + 12, gy - 12, P.muted);
    if (f.mu != null && R > 0) {
      const lim = f.mu * R, m2 = Math.max(lim, Math.abs(Fr), 1e-9) * 1.15, mid = (x0 + x1) / 2, Xf = (F) => mid + (F / m2) * (x1 - x0) / 2;
      g.fillStyle = withAlpha(P.mark, 0.18); g.fillRect(Xf(-lim), gy, Xf(lim) - Xf(-lim), 10);
      g.fillStyle = P.ink; g.fillRect(Math.min(mid, Xf(Fr)), gy + 2, Math.abs(Xf(Fr) - mid), 6);
      txt(T`mu R`, Xf(lim), gy + 22, P.mark, 'center');
    } else if (f.mu == null && standing && R > 1e-9) txt(`${T`F = ${sf(Math.abs(Fr))}`}${f.W == null ? ` ${T`W`}` : ' N'}, so ${T`mu >= ${sf(Math.abs(Fr) / R)}`}`, cardX + 12, gy + 8, P.ink);
    else txt(f.mu == null ? `${T`mu`} not given: friction taken as enough` : '—', cardX + 12, gy + 8, P.muted);
  }
}

/** The card's sketch: a block on a hinged ramp, the vertical through G just inside its lower edge. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="60" fill="#d9d8cb"/><rect x="0" y="54" width="120" height="6" fill="#a98b62"/>
    <path d="M8 52 L110 18 L110 22 L8 56 Z" fill="#c99a68"/><rect x="104" y="22" width="4" height="32" fill="#9aa3ab"/>
    <g transform="translate(46 39) rotate(-18)"><rect x="0" y="-26" width="14" height="26" fill="#d9b27c" stroke="#333"/><circle cx="7" cy="-13" r="2" fill="#111"/></g>
    <path d="M52 27 V47" stroke="#c0392b" stroke-dasharray="2 2"/>
  </svg>`;
}
