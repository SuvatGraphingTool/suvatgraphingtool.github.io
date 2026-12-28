// varforce.js — the stage for a particle pushed by a force that changes with
// its displacement: a laboratory track (level, or a smooth ramp at its angle), O
// and a scale along it, the particle, and the force on it drawn to scale where
// it is now — growing, shrinking, turning round. A card draws the force against
// x, the place where it is zero (the greatest speed) marked.
//
// Everything drawn is read from js/core/varforce.js (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, unview, stroke } from './util.js';
import { env, paper, softShadow } from './scenery.js';
import { labWall } from './bench.js';
import { parcel } from './statics.js';
import { T, num } from '../notation.js';

const D2R = Math.PI / 180;
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true, show = {} } = o;
  if (!f || f.kind !== 'varforce') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 3); for (const b of HB) Lb.reserve(b);
  const floorY = h - 16; labWall(g, w, floorY, h);
  const cardW = phone ? 0 : 240, cardH = 150; if (cardW) Lb.reserve({ x: w - cardW - 16, y: HB[0].h * 0.6 + 16, w: cardW, h: cardH });

  // ── the track from O, at its angle (down the slope is the way it moves)
  const al = f.alpha * D2R, ux = Math.cos(al), uy = Math.sin(al), span = Math.max(f.xEnd, 0.1) * 1.12;
  const x0 = phone ? 24 : 50, availW = w - x0 - 40 - (al ? 0 : 0), availH = floorY - (HB[0].h * 0.6 + cardH + 60);
  const k = Math.min(availW / (span * ux), al ? availH / (span * uy) : Infinity);
  const Oy = al ? floorY - 30 - span * uy * k : floorY - 70, at = (x) => ({ x: x0 + x * ux * k, y: Oy + x * uy * k });
  const a = at(-0.05 * span), b = at(span);
  softShadow(g, (a.x + b.x) / 2, floorY + 2, (b.x - a.x) * 0.5, 6, 0.8);
  const wg = g.createLinearGradient(0, a.y, 0, floorY); wg.addColorStop(0, E.night ? '#6f7880' : '#aeb6bf'); wg.addColorStop(1, E.night ? '#4c535a' : '#7e8892');
  g.fillStyle = wg; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(b.x, floorY); g.lineTo(a.x, floorY); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(30,35,40,0.5)'; g.lineWidth = 1.2; g.stroke();
  if (al) Lb.add(`${sf(f.alpha)}°`, b.x - 46, floorY - 10, { color: P.ink, size: 14, weight: 700, pri: 8, maxPush: 10 });
  // O and the scale along the track (along a slope: solid; level: dashed, rule 2)
  const step = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5].find((q) => span / q <= 8) || 5;
  for (let x = 0; x <= span + 1e-9; x += step) { const q = at(x); stroke(g, [{ x: q.x - uy * 6, y: q.y + ux * 6 }, { x: q.x + uy * 4, y: q.y - ux * 4 }], { color: P.disp, width: 1.4 }); Lb.add(T`${sf(x)} [m]`, q.x - uy * 22, q.y + ux * 22 + 4, { color: P.disp, size: 13, weight: 700, pri: 5, maxPush: 8 }); }
  Lb.add('O', at(0).x - 12, at(0).y - 10, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 6 });
  if (f.xs != null) { const q = at(f.xs); stroke(g, [{ x: q.x + uy * 8, y: q.y - ux * 8 }, { x: q.x + uy * 30, y: q.y - ux * 30 }], { color: P.mark, width: 1.6 }); Lb.add('fastest here', q.x + uy * 40, q.y - ux * 40, { color: P.mark, size: 13, weight: 700, pri: 8, maxPush: 20 }); }
  if (f.xStop != null) { const q = at(f.xStop); stroke(g, [{ x: q.x + uy * 8, y: q.y - ux * 8 }, { x: q.x + uy * 30, y: q.y - ux * 30 }], { color: P.mark, width: 1.6 }); Lb.add('stops', q.x + uy * 40, q.y - ux * 40, { color: P.mark, size: 13, weight: 700, pri: 8, maxPush: 20 }); }

  // ── the particle, and the force on it where it is (a force has no hue: ink)
  const x = f.pos(t), q = at(x), bs = clamp(k * span * 0.07, 28, 52);
  parcel(g, q.x, q.y, bs, al);
  const ctr = { x: q.x + uy * bs * 0.35, y: q.y - ux * bs * 0.35 };
  const Fmax = Math.max(...Array.from({ length: 41 }, (_, i) => Math.abs(f.force((f.xEnd * i) / 40))), 1e-9), F = f.force(x), fl = (Math.abs(F) / Fmax) * 90;
  if (fl > 4) { const sg = Math.sign(F); arrow(g, ctr.x + sg * ux * bs * 0.5, ctr.y + sg * uy * bs * 0.5, ctr.x + sg * ux * (bs * 0.5 + fl), ctr.y + sg * uy * (bs * 0.5 + fl), { color: P.ink, width: 2.6, head: 9 }); Lb.add(T`F = ${sf(Math.abs(F))} [N]`, ctr.x + sg * ux * (bs * 0.5 + fl + 14), ctr.y + sg * uy * (bs * 0.5 + fl + 14) - 12, { color: P.ink, size: 13, weight: 800, pri: 9, maxPush: 20 }); }
  const v = f.vel(t), vl = Math.min(80, (v / Math.max(f.vmax ?? 0, ...Array.from({ length: 21 }, (_, i) => f.vel((f.tMax * i) / 20)), 1e-9)) * 80);
  if (fired && vl > 4 && show.velocity !== false) { const y0 = -bs * 1.1; arrow(g, ctr.x + uy * y0 * -1, ctr.y - ux * -y0, ctr.x + uy * -y0 + ux * vl, ctr.y + ux * y0 + uy * vl, { color: P.vel, width: 2.6, head: 9, dash: al ? null : [6, 4] }); Lb.add(T`${sf(v)} [m s^-1]`, ctr.x + ux * (vl + 14), ctr.y - bs * 1.1 + uy * vl - 6, { color: P.vel, size: 13, weight: 700, pri: 9, maxPush: 20, align: 'left' }); }
  Lb.draw(g, w, h);

  // ── the force against x, on a card
  unview(g);
  if (cardW) {
    const cx = w - cardW - 16, cy = HB[0].h * 0.6 + 16; paper(g, cx, cy, cardW, cardH);
    g.save(); g.font = '700 13px system-ui, sans-serif'; g.fillStyle = P.muted; g.textBaseline = 'middle'; g.fillText('The force along the line, against x', cx + 12, cy + 16); g.restore();
    const gx0 = cx + 16, gx1 = cx + cardW - 16, gy0 = cy + 34, gy1 = cy + cardH - 14, mid = (gy0 + gy1) / 2, X = (xx) => gx0 + (xx / span) * (gx1 - gx0), Y = (F0) => mid - (F0 / Fmax) * (gy1 - gy0) * 0.45;
    stroke(g, [{ x: gx0, y: mid }, { x: gx1, y: mid }], { color: withAlpha(P.ink, 0.4), width: 1 });
    const pts = Array.from({ length: 81 }, (_, i) => ({ x: X((span * i) / 80), y: Y(f.force((span * i) / 80)) }));
    stroke(g, pts, { color: P.ink, width: 2 });
    g.fillStyle = P.mark; g.beginPath(); g.arc(X(x), Y(F), 4, 0, Math.PI * 2); g.fill();
  }
  return null;
}

/** The card's sketch: a block on a track pushed by a force that changes. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="60" fill="#d9d8cb"/><rect x="6" y="42" width="108" height="8" fill="#aeb6bf"/>
    <rect x="44" y="30" width="14" height="12" fill="#d8b27a"/><path d="M58 36 H86" stroke="#222" stroke-width="2"/><path d="M86 36 l-5 -3 v6z" fill="#222"/>
    <path d="M10 22 Q40 8 70 20 T112 26" stroke="#555" fill="none"/>
  </svg>`;
}
