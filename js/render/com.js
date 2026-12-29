// com.js — the stage for a centre of mass: a cross-section through the axis of
// a body made of standard pieces, drawn to scale — solid parts in brass, parts
// cut away left as the hollow they leave — with O on the axis, each piece's own
// centre marked small, and the centre of mass of the whole, G, with its distance
// from O. A plumb line hangs through G.
//
// Everything drawn is read from js/core/com.js (rule 4).

import { fitCanvas, palette, clamp, labels, withAlpha, hudBoxes, stroke } from './util.js';
import { env, softShadow } from './scenery.js';
import { labWall } from './bench.js';
import { pulse } from './effects.js';
import { T, num } from '../notation.js';

const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

/** One piece's cross-section as a path, in metres (axis x = 0, O at y = 0, up positive). */
export function outline(p) {
  const s = p.side, r = p.r, h = p.h, pts = [];
  if (p.shape === 'hemisphere' || p.shape === 'semicircle') for (let i = 0; i <= 48; i++) { const a = Math.PI - (i * Math.PI) / 48; pts.push([r * Math.cos(a), s * r * Math.sin(a)]); }
  else if (p.shape === 'cone') pts.push([-r, 0], [0, s * h], [r, 0]);
  else if (p.shape === 'cylinder' || p.shape === 'rectangle') pts.push([-r, 0], [-r, s * h], [r, s * h], [r, 0]);
  return pts;
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'com') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env();
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 3); for (const b of HB) Lb.reserve(b);
  labWall(g, w, h - 14, h);
  // ── the extent of the body, and the scale
  let xm = 0.1, ylo = 0, yhi = 0;
  for (const p of f.pieces) { if (p.shape === 'particle') { yhi = Math.max(yhi, p.x); ylo = Math.min(ylo, p.x); continue; } for (const [x, y] of outline(p)) { xm = Math.max(xm, Math.abs(x)); ylo = Math.min(ylo, y); yhi = Math.max(yhi, y); } }
  const top = HB[0].h * 0.6 + 50, bot = h - 60, k = Math.min((bot - top) / (yhi - ylo + 1e-9) * 0.9, (w * 0.5) / (2 * xm));
  const cx = w * 0.42, Oy = top + (yhi / (yhi - ylo + 1e-9)) * (bot - top) * 0.95, X = (x) => cx + x * k, Y = (y) => Oy - y * k;
  softShadow(g, cx, Y(ylo) + 6, xm * k, 8, 0.8);
  const brass = (path, cut) => {
    g.beginPath(); path.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath();
    if (cut) { g.fillStyle = E.night ? '#2a2830' : '#d9d8cb'; g.fill(); g.strokeStyle = withAlpha(P.ink, 0.5); g.setLineDash([5, 4]); g.lineWidth = 1.4; g.stroke(); g.setLineDash([]); return; }
    const gr = g.createLinearGradient(X(-xm), 0, X(xm), 0); gr.addColorStop(0, '#f1d27a'); gr.addColorStop(0.5, '#c69a3a'); gr.addColorStop(1, '#8a6420');
    g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(60,40,10,0.6)'; g.lineWidth = 1.4; g.stroke();
  };
  for (const p of f.pieces) if (p.op > 0 && p.shape !== 'particle') brass(outline(p), false);
  for (const p of f.pieces) if (p.op < 0 && p.shape !== 'particle') brass(outline(p), true);
  for (const p of f.pieces) if (p.shape === 'particle') { g.fillStyle = P.ink; g.beginPath(); g.arc(X(0), Y(p.x), 7, 0, Math.PI * 2); g.fill(); }
  // the axis and O
  stroke(g, [{ x: X(0), y: Y(yhi) - 30 }, { x: X(0), y: Y(ylo) + 30 }], { color: withAlpha(P.ink, 0.55), width: 1.2, dash: [8, 3, 2, 3] });
  g.fillStyle = P.ink; g.beginPath(); g.arc(X(0), Y(0), 4, 0, Math.PI * 2); g.fill();
  Lb.add('O', X(0) - 14, Y(0) + 4, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 6, align: 'right' });
  // each piece's own centre, small
  for (const p of f.pieces) { g.strokeStyle = withAlpha(P.ink, 0.7); g.lineWidth = 1.2; g.beginPath(); g.arc(X(0) + 26, Y(p.x), 3, 0, Math.PI * 2); g.stroke(); stroke(g, [{ x: X(0), y: Y(p.x) }, { x: X(0) + 23, y: Y(p.x) }], { color: withAlpha(P.ink, 0.35), width: 1 }); Lb.add(`${p.op < 0 ? 'cut away: ' : ''}${p.S.name}, ${T`${sf(Math.abs(p.x))} [m]`}`, X(xm) + 30, Y(p.x) + 4, { color: P.muted, size: 13, weight: 600, align: 'left', pri: 5, maxPush: 30 }); }
  // G, the centre of mass of the whole, and its distance from O (vertical: solid, rule 2)
  const Gy = Y(f.X);
  g.fillStyle = '#ffffff'; g.strokeStyle = P.ink; g.lineWidth = 2; g.beginPath(); g.arc(X(0), Gy, 9, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = P.ink; g.beginPath(); g.moveTo(X(0), Gy); g.arc(X(0), Gy, 9, -Math.PI / 2, 0); g.lineTo(X(0), Gy); g.arc(X(0), Gy, 9, Math.PI / 2, Math.PI); g.fill();
  if (fired) pulse(g, X(0), Gy, (t % 1.2), 1.2, P.mark, { radius: 26 });
  stroke(g, [{ x: X(-xm) - 26, y: Y(0) }, { x: X(-xm) - 26, y: Gy }], { color: P.disp, width: 1.6 });
  for (const y of [Y(0), Gy]) stroke(g, [{ x: X(-xm) - 32, y }, { x: X(-xm) - 20, y }], { color: P.disp, width: 1.6 });
  Lb.add(T`${sf(Math.abs(f.X))} [m]`, X(-xm) - 34, (Y(0) + Gy) / 2 + 4, { color: P.disp, size: 13, weight: 800, align: 'right', pri: 10, maxPush: 10 });
  Lb.add('G', X(0) - 16, Gy + 4, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 6, align: 'right' });
  if (f.Wfound != null) Lb.add(T`W = ${sf(f.Wfound)} [N]`, X(0), Y(ylo) + 44, { color: P.mark, size: 14, weight: 800, pri: 10, maxPush: 10 });
  Lb.draw(g, w, h);
  return null;
}

/** The card's sketch: a hollowed hemisphere and its centre. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="60" fill="#d9d8cb"/>
    <path d="M30 14 A30 30 0 0 0 90 14 Z" fill="#c69a3a"/><path d="M45 14 A15 15 0 0 0 75 14 Z" fill="#d9d8cb" stroke="#555" stroke-dasharray="2 2"/>
    <circle cx="60" cy="27" r="3.5" fill="#fff" stroke="#222"/>
  </svg>`;
}
