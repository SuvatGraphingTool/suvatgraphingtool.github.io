// circular.js — the stage for a conical pendulum: a fixing A under a beam, the
// string sweeping out a cone, the particle going round its horizontal circle
// seen a little from above (the near half of the circle in front of the
// string, the far half behind). The angle at A, the radius and the depth are
// marked; a card shows the forces in the plane of the string: the tension, the
// weight, and their sum, m ω² r towards the centre.
//
// Everything drawn is read from js/core/circular.js (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, unview, stroke } from './util.js';
import { env, paper } from './scenery.js';
import { labWall } from './bench.js';
import { T, num } from '../notation.js';
import { castNow } from '../scene/cast.js';

const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true, show = {} } = o;
  if (!f || f.kind !== 'circular') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 3); for (const b of HB) Lb.reserve(b);
  labWall(g, w, h - 14, h);
  const cardW = phone ? 0 : 230; if (cardW) Lb.reserve({ x: w - cardW - 16, y: h - 200, w: cardW, h: 184 });

  // ── the scale: the cone fits between the beam and the floor
  const top = HB[0].h * (phone ? 1.1 : 0.55) + 40, k = Math.min((h - top - 70) / (f.h * 1.15), (w - (cardW ? cardW + 80 : 40)) / (2 * f.r * 1.25));
  const Ax = cardW ? (w - cardW - 40) / 2 + 10 : w / 2, Ay = top, Cy = Ay + f.h * k, R = f.r * k, tilt = 0.28;   // the circle seen from a little above
  g.fillStyle = E.night ? '#3a3f45' : '#59616a'; g.fillRect(Ax - 60, Ay - 12, 120, 12);
  g.fillStyle = P.ink; g.beginPath(); g.arc(Ax, Ay, 4, 0, Math.PI * 2); g.fill();
  Lb.add('A', Ax + 12, Ay - 2, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 6, align: 'left' });
  const phi = f.phi(t), px = Ax + R * Math.cos(phi), py = Cy + R * tilt * Math.sin(phi), front = Math.sin(phi) > 0;
  // the circle: its far half, the cone's edges, the axis
  g.strokeStyle = withAlpha(P.disp, 0.55); g.lineWidth = 1.6; g.setLineDash([6, 4]);
  g.beginPath(); g.ellipse(Ax, Cy, R, R * tilt, 0, Math.PI, Math.PI * 2); g.stroke();
  g.setLineDash([]); g.strokeStyle = withAlpha(P.ink, 0.18); g.lineWidth = 1;
  g.beginPath(); g.moveTo(Ax, Ay); g.lineTo(Ax - R, Cy); g.moveTo(Ax, Ay); g.lineTo(Ax + R, Cy); g.stroke();
  stroke(g, [{ x: Ax, y: Ay }, { x: Ax, y: Cy }], { color: P.disp, width: 1.4 });   // the depth: vertical, solid (rule 2)
  // the string and the particle (behind first if it is on the far side)
  const cord = f.elastic ? (E.night ? '#e8c46a' : '#b9862d') : (E.night ? '#e9e2cf' : '#7d6c4c');
  const drawP = () => {
    g.strokeStyle = cord; g.lineWidth = f.elastic ? 2.6 : 2; g.beginPath(); g.moveTo(Ax, Ay); g.lineTo(px, py); g.stroke();
    const rr = clamp(k * 0.04, 8, 16), gr = g.createRadialGradient(px - rr * 0.35, py - rr * 0.35, 1, px, py, rr);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, '#c23a2c'); gr.addColorStop(1, '#5a1610');
    const who = castNow(), n = who?.names?.A, w = clamp(k * 0.13, 28, 60) * (front ? 1.05 : 0.95);
    if (!n || !who.flat?.(g, n, px, py - 2, w, w, { hung: true })) { g.fillStyle = gr; g.beginPath(); g.arc(px, py, rr * (front ? 1.08 : 0.92), 0, Math.PI * 2); g.fill(); }
  };
  if (!front) drawP();
  g.strokeStyle = withAlpha(P.disp, 0.85); g.lineWidth = 1.8; g.setLineDash([6, 4]);
  g.beginPath(); g.ellipse(Ax, Cy, R, R * tilt, 0, 0, Math.PI); g.stroke(); g.setLineDash([]);
  if (front) drawP();
  // its velocity: along the circle, horizontal, so dashed (rule 2)
  if (fired && show.velocity !== false) { const tx = -Math.sin(phi), ty = tilt * Math.cos(phi), n = Math.hypot(tx, ty), len = 60; arrow(g, px, py, px + (tx / n) * len, py + (ty / n) * len, { color: P.vel, width: 2.6, head: 9, dash: [6, 4] }); Lb.add(T`${sf(f.v)} [m s^-1]`, px + (tx / n) * (len + 16), py + (ty / n) * (len + 16), { color: P.vel, size: 13, weight: 700, pri: 9, maxPush: 20 }); }
  // the radius and the depth, the angle at A
  stroke(g, [{ x: Ax, y: Cy }, { x: Ax + R, y: Cy }], { color: P.disp, width: 1.4, dash: [6, 4] });
  Lb.add(T`r = ${sf(f.r)} [m]`, Ax + R / 2, Cy + 18, { color: P.disp, size: 13, weight: 700, pri: 8, maxPush: 14 });
  Lb.add(T`${sf(f.h)} [m]`, Ax - 10, (Ay + Cy) / 2, { color: P.disp, size: 13, weight: 700, pri: 7, maxPush: 14, align: 'right' });
  g.strokeStyle = P.ink; g.lineWidth = 1.4; g.beginPath(); g.arc(Ax, Ay, 34, Math.PI / 2 - (f.theta * Math.PI) / 180, Math.PI / 2); g.stroke();
  Lb.add(`${sf(f.theta)}°`, Ax + 26, Ay + 46, { color: P.ink, size: 13, weight: 700, pri: 9, maxPush: 10, align: 'left' });
  Lb.draw(g, w, h);

  // ── the forces in the string's plane: T, m g, and their sum towards the centre
  unview(g);
  if (cardW) {
    const cx = w - cardW - 16, cy = h - 200; paper(g, cx, cy, cardW, 184);
    const lab = (txt, x, y, al = 'left') => { g.save(); g.font = '700 13px system-ui, sans-serif'; g.fillStyle = P.ink; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(txt, x, y); g.restore(); };
    lab('The forces on it', cx + 12, cy + 16);
    const bx = cx + 70, by = cy + 100, sc = 56 / Math.max(f.T, f.m * f.params.g), th = (f.theta * Math.PI) / 180;
    arrow(g, bx, by, bx - Math.sin(th) * f.T * sc, by - Math.cos(th) * f.T * sc, { color: P.ink, width: 2.4, head: 9 });
    arrow(g, bx, by, bx, by + f.m * f.params.g * sc, { color: P.ink, width: 2.2, head: 8 });
    arrow(g, bx, by, bx - f.m * f.omega ** 2 * f.r * sc, by, { color: P.mark, width: 2.2, head: 8 });
    g.fillStyle = P.ink; g.beginPath(); g.arc(bx, by, 5, 0, Math.PI * 2); g.fill();
    lab(T`T = ${sf(f.T)} [N]`, cx + cardW - 12, cy + 44, 'right'); lab(T`m g = ${sf(f.m * f.params.g)} [N]`, cx + cardW - 12, cy + 66, 'right');
    g.save(); g.font = '700 13px system-ui, sans-serif'; g.fillStyle = P.mark; g.textAlign = 'right'; g.fillText(T`m omega^2 r = ${sf(f.m * f.omega ** 2 * f.r)} [N]`, cx + cardW - 12, cy + 88); g.restore();
    lab('towards the centre', cx + cardW - 12, cy + 108, 'right');
  }
  return null;
}

/** The card's sketch: a conical pendulum. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="60" fill="#d9d8cb"/><rect x="40" y="4" width="40" height="3" fill="#59616a"/>
    <ellipse cx="60" cy="46" rx="30" ry="7" fill="none" stroke="#3b8fd6" stroke-dasharray="3 2"/>
    <path d="M60 7 L86 49" stroke="#7d6c4c" stroke-width="1.2"/><circle cx="86" cy="49" r="3.5" fill="#c23a2c"/>
  </svg>`;
}
