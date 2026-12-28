// calculus.js — the stage for a particle whose displacement, velocity or
// acceleration is a polynomial in t: a laboratory air track on a bench, a glider
// riding it, the origin O marked, a scale along the track. The glider goes where
// the engine's s(t) puts it, turning round where it is at instantaneous rest;
// its path so far is drawn under the track, each turn ringed. A card shows the
// three polynomials, set as maths.
//
// Everything drawn is read from js/core/calculus.js (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, unview, stroke } from './util.js';
import { env, paper } from './scenery.js';
import { labWall, labBench } from './bench.js';
import { pulse, ageOf } from './effects.js';
import { T, num } from '../notation.js';
import { polySrc } from '../core/calculus.js';

const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

/** An air-track glider, s long, its base centred at (x, y): an aluminium rider with a flag and a mask. */
export function glider(g, x, y, s) {
  const h = s * 0.32;
  g.save();
  const gr = g.createLinearGradient(0, y - h, 0, y);
  gr.addColorStop(0, '#f2f4f7'); gr.addColorStop(0.5, '#b9c1ca'); gr.addColorStop(1, '#7e8892');
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - s / 2, y); g.lineTo(x - s * 0.38, y - h); g.lineTo(x + s * 0.38, y - h); g.lineTo(x + s / 2, y); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(30,40,50,0.55)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = '#d9472b'; g.fillRect(x - s * 0.05, y - h - s * 0.28, s * 0.1, s * 0.28);   // the flag a light gate reads
  g.fillStyle = '#2b2f36'; g.fillRect(x - s * 0.3, y - h * 0.62, s * 0.6, h * 0.22);
  g.restore();
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true, show = {} } = o;
  if (!f || f.kind !== 'calculus') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 3); for (const b of HB) Lb.reserve(b);
  const cardW = phone ? 0 : 250, cardH = 112;
  if (cardW) Lb.reserve({ x: w - cardW - 16, y: 16, w: cardW, h: cardH });

  // ── how far it goes, both ways from O: the track covers all of it
  let lo = 0, hi = 0;
  for (let i = 0; i <= 200; i++) { const s = f.pos((f.tMax * i) / 200); lo = Math.min(lo, s); hi = Math.max(hi, s); }
  const span = Math.max(hi - lo, 1e-6), x0 = phone ? 24 : 60, x1 = w - (phone ? 24 : 60), k = (x1 - x0) / (span * 1.16), X = (s) => x0 + (s - lo + span * 0.08) * k;
  const benchTop = Math.round(h * (phone ? 0.6 : 0.58)), floorY = h - 10;

  // ── the room and the bench, the air track on it
  labWall(g, w, floorY, h);
  labBench(g, 0, w, benchTop, floorY);
  const trackY = benchTop - 26, ta = X(lo - span * 0.06), tb = X(hi + span * 0.06);
  // the track: an extruded aluminium beam, pierced by its air holes, on two feet
  g.fillStyle = E.night ? '#6f7880' : '#aeb6bf'; g.fillRect(ta, trackY, tb - ta, 12);
  g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = ta + 8; x < tb - 6; x += 12) { g.beginPath(); g.arc(x, trackY + 4, 1.3, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = E.night ? '#4c535a' : '#6e7680'; for (const x of [ta + 18, tb - 30]) g.fillRect(x, trackY + 12, 12, benchTop - trackY - 12);
  g.fillStyle = '#3a3f45'; g.fillRect(ta - 10, trackY - 6, 10, 22); g.fillRect(tb, trackY - 6, 10, 22);   // the end stops
  Lb.reserve({ x: ta, y: trackY - 4, w: tb - ta, h: 20 });

  // ── O, and the scale along the front of the bench (horizontal: dashed, rule 2)
  const sy = benchTop + 28;
  stroke(g, [{ x: X(lo), y: sy }, { x: X(hi), y: sy }], { color: P.disp, width: 1.6, dash: [6, 4] });
  const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].find((q) => span / q <= 8) || 100;
  for (let s = Math.ceil(lo / step) * step; s <= hi + 1e-9; s += step) {
    stroke(g, [{ x: X(s), y: sy - 4 }, { x: X(s), y: sy + 4 }], { color: P.disp, width: 1.4 });
    Lb.add(T`${sf(s)} [m]`, X(s), sy + 19, { color: P.disp, size: 13, weight: 700, pri: Math.abs(s) < 1e-9 ? 9 : 5, maxPush: 6 });
  }
  stroke(g, [{ x: X(0), y: trackY + 2 }, { x: X(0), y: sy }], { color: P.ink, width: 1.6, dash: [3, 3] });
  Lb.add('O', X(0) - 10, sy - 10, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 4 });

  // ── where it has been: a line under the track, stepping down a row at each turn, every turn ringed
  const gs0 = clamp(k * span * 0.07, 34, 60);
  const turns = f.rest.filter((r) => r > 0 && r < f.tMax), cuts = [0, ...turns, f.tMax];
  let row = 0;
  for (let i = 1; i < cuts.length; i++) {
    const a0 = cuts[i - 1]; if (a0 > t) break;
    const a1 = Math.min(cuts[i], t), yy = trackY - gs0 * 0.75 - 78 - row * 14;
    const pts = []; for (let j = 0; j <= 30; j++) { const tt = a0 + ((a1 - a0) * j) / 30; pts.push({ x: X(f.pos(tt)), y: yy }); }
    stroke(g, pts, { color: withAlpha(P.disp, 0.8), width: 2.2 });
    if (cuts[i] <= t && i < cuts.length - 1) { const q = X(f.pos(cuts[i])); g.strokeStyle = P.mark; g.lineWidth = 2; g.beginPath(); g.arc(q, yy - 6, 6, 0, Math.PI * 2); g.stroke(); Lb.add(T`t = ${sf(cuts[i])}`, q, yy - 18, { color: P.mark, size: 13, weight: 700, pri: 8, maxPush: 20 }); }
    row++;
  }
  // the glider, where the engine puts it
  const q = X(f.pos(t)), gs = clamp(k * span * 0.07, 34, 60);
  glider(g, q, trackY, gs);
  // at rest for an instant: a pulse
  for (const r of f.rest) if (fired && t >= r && t - r < 0.6 && r > 0) { const e = ageOf(t, r, f.tMax, 0.6); pulse(g, q, trackY - gs * 0.2, e.age, e.life, P.mark, { radius: 22 }); }

  // ── its velocity and acceleration, along the track (horizontal: dashed, rule 2)
  const vmax = Math.max(1e-9, ...Array.from({ length: 81 }, (_, i) => Math.abs(f.vel((f.tMax * i) / 80))));
  const amax = Math.max(1e-9, ...Array.from({ length: 81 }, (_, i) => Math.abs(f.acc((f.tMax * i) / 80))));
  const v = f.vel(t), A = f.acc(t);
  const rowArrow = (val, max, col, unit, yy, wd) => { const len = Math.min((Math.abs(val) / max) * 90, 90); if (!(len >= 5)) return; const sg = Math.sign(val); arrow(g, q, yy, q + sg * len, yy, { color: col, width: wd, head: Math.min(9, len * 0.6), dash: [6, 4] }); Lb.add(T`${sf(Math.abs(val))} [${unit}]`, q + sg * (len + 8), yy + 4, { color: col, size: 13, weight: 700, align: sg > 0 ? 'left' : 'right', pri: 9, maxPush: 20 }); };
  if (show.velocity !== false) rowArrow(v, vmax, P.vel, 'm s^-1', trackY - gs * 0.75 - 18, 2.6);
  rowArrow(A, amax, P.acc, 'm s^-2', trackY - gs * 0.75 - 40, 2.2);
  Lb.draw(g, w, h);

  // ── the three polynomials, set as maths, on a card
  unview(g);
  const line = (txt, x, y, col) => { g.save(); g.font = '700 14px system-ui, sans-serif'; g.fillStyle = col; g.textBaseline = 'middle'; g.fillText(txt, x, y); g.restore(); };
  const S1 = T`s = ${polySrc(f.S)}`, V1 = T`v = ${polySrc(f.V)}`, A1 = T`a = ${polySrc(f.A)}`;
  if (cardW) {
    const cx = w - cardW - 16, cy = 16;
    paper(g, cx, cy, cardW, cardH);
    line(S1, cx + 14, cy + 26, P.disp); line(V1, cx + 14, cy + 56, P.vel); line(A1, cx + 14, cy + 86, P.acc);
  } else {
    g.save(); g.font = '700 13px system-ui, sans-serif'; const tw = Math.max(g.measureText(S1).width, g.measureText(V1).width) + 18; g.restore();
    paper(g, 10, h - 62, tw, 54); line(S1, 18, h - 46, P.disp); line(V1, 18, h - 24, P.vel);
  }
  return null;
}

/** The card's sketch: a glider on an air track, its path doubling back. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="40" fill="#d9d8cb"/><rect x="0" y="40" width="120" height="20" fill="#8f6a44"/>
    <rect x="10" y="32" width="100" height="5" fill="#aeb6bf"/>
    <path d="M52 32 l4 -6 h14 l4 6z" fill="#b9c1ca" stroke="#5c6670" stroke-width="0.8"/><rect x="62" y="19" width="2" height="7" fill="#d9472b"/>
    <path d="M18 14 H90 M90 14 Q96 14 96 18 Q96 22 90 22 H40" stroke="#3b8fd6" stroke-width="1.6" fill="none"/>
  </svg>`;
}
