import { TAU, smooth, yard, stroke } from './parts.js';
import { ARM } from './slinky.js';

/* ── the leak that stops ───────────────────────────────────────────────── */
export const box = () => ({ x0: -1.25, x1: 1.95, y0: -0.05, y1: 2.95 });
/** The hook's height: it stays where it is when it lets go, and comes down with the bottle on its rope when it does not. */
export const hookAt = (f, t, armed) => (armed || f.free ? f.h : f.top(t));
export const dipAt = (t, armed, p) => ARM.dip * (armed ? p : 1 - 0.6 * smooth(t, 0.1, 0.5));
export function cord(f, p, t, armed) { const d = dipAt(t, armed, p), x = -ARM.x * Math.cos(d), y = hookAt(f, t, armed) + ARM.up - ARM.x * Math.sin(d) - 0.026; return { pts: [[x, y, 0], [x, y - 0.40 - 0.16 * Math.max(0, Math.min(1.1, p)), 0]], hang: [0, -1, 0], dir: [0, -1, 0], travel: 0.29, size: 1.5, words: 'left' }; }
export function flat(g, f, t, S) {
  yard(g, S, 'stores'); const { X, Y, k, armed } = S, go = armed ? 0 : t, tug = S.tug || 0, H = hookAt(f, go, armed), top = f.top(go), open = armed ? 0.1 * tug : f.free ? 0.1 + 0.9 * smooth(go, f.wait - 0.09, f.wait + 0.04) : 0.1, dip = dipAt(go, armed, tug), rod = (pts, W, c) => { g.strokeStyle = c; g.lineWidth = Math.max(2, W * k); g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); };
  rod([[-1.23, 0.03], [-0.63, 0.03]], 0.06, '#2a3036'); rod([[-0.93, 0.05], [-0.93, 2.84]], 0.076, '#a8713e'); rod([[-1.02, 2.745], [0.10, 2.745]], 0.06, '#a8713e'); rod([[-0.90, 2.26], [-0.50, 2.72]], 0.028, '#2a3036'); rod([[0, 2.72], [0, H + 0.17]], 0.014, '#e8dcc4');
  g.fillStyle = '#8a5a30'; g.fillRect(X(-0.26), Y(0.19), 0.52 * k, 0.19 * k); g.fillStyle = '#d9b25e'; g.fillRect(X(-0.24), Y(0.19), 0.48 * k, 0.03 * k);
  rod([[0.05 * Math.cos(dip), H + ARM.up + 0.05 * Math.sin(dip)], [-ARM.x * Math.cos(dip), H + ARM.up - ARM.x * Math.sin(dip)]], 0.017, '#aeb6bd'); g.fillStyle = '#d7a44c'; g.fillRect(X(-0.03), Y(H + 0.165), 0.06 * k, 0.08 * k);
  for (const d of [1, -1]) { const a = d * 0.72 * open, c = Math.cos(a), q = Math.sin(a); rod([[0, 0], [0.078, -0.012], [0.108, -0.092], [0.064, -0.118]].map(([x, y]) => [d * x * c - y * q, H + 0.108 + d * x * q + y * c]), 0.017, '#2a3036'); }
  // the bottle: its ring on wires, its cap, the water up to its line
  const b1 = top - f.neck, b0 = b1 - f.tall; rod([[-0.08, top], [0.08, top]], 0.014, '#d7a44c'); for (const s of [-1, 1]) rod([[s * 0.075, top], [s * 0.044, b1 + 0.09]], 0.006, '#c6ccd2');
  g.fillStyle = 'rgba(40,130,220,0.85)'; g.fillRect(X(-f.r), Y(b1 - f.air), 2 * f.r * k, (f.tall - f.air) * k); g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(X(-f.r * 0.8), Y(b1), f.r * 0.35 * k, f.tall * k); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.roundRect(X(-f.r), Y(b1), 2 * f.r * k, f.tall * k, 5); g.stroke(); g.beginPath(); g.moveTo(X(-f.r * 0.9), Y(b1)); g.lineTo(X(-0.044), Y(b1 + 0.06)); g.lineTo(X(0.044), Y(b1 + 0.06)); g.lineTo(X(f.r * 0.9), Y(b1)); g.stroke(); g.fillStyle = '#c23a2c'; g.fillRect(X(-0.048), Y(b1 + 0.12), 0.096 * k, 0.06 * k);
  f.holes.forEach((h, i) => { const y = b1 - f.air - h, P = f.jet(i, go, f.r).map(([x, q]) => ({ x: X(x), y: Y(q) })); g.fillStyle = '#d7a44c'; g.beginPath(); g.arc(X(f.r), Y(y), 4, 0, TAU); g.fill(); if (P.length > 1) { stroke(g, P, { color: '#7fd4ff', width: Math.max(3, 0.016 * k) }); } });
}
export function over(g, f, t, S) {
  const { at, w, h, phone, P, L, num, T, armed } = S, go = armed ? 0 : t, gold = '#ffe08a', u = f.speeds(go), c = Math.max(0, go - f.wait), b1 = f.top(go) - f.neck, low = b1 - f.air - f.holes[2], size = phone ? 14 : 17, off = !armed && c > 0 && u[2] < 0.05, clear = f.clock(go) > 0.05;
  const q = at(f.r + 0.03, low, 0), one = Math.abs(at(0, 1, 0).y - at(0, 0, 0).y);
  if (q.seen) { if (off && !clear) { /* (its last drops are still at the holes: nothing is said until they have left) */ } else if (off) { if (!S.done || S.flat) L.add('no water coming out', q.x + 18, q.y, { color: gold, size, weight: 800, align: 'left', pri: 10, maxPush: 12 }); else L.add('no water coming out', q.x + 18, q.y, { color: gold, size: size + 2, weight: 800, align: 'left', pri: 10, maxPush: 12 }); } else L.add(T`${num(u[2], 1)} [m s^-1]`, q.x + 26, q.y + 30, { color: '#ffffff', size, weight: 800, align: 'left', pri: 8, maxPush: 26 }); }
  // how fast it is coming down
  const v = f.V(go), a = at(-f.r - 0.07, b1 - f.tall * 0.42, 0); if (v > 0.7 && !S.done && a.seen) { const l = Math.max(24, Math.min(140, v * 0.065 * one)); S.arrow(g, a.x, a.y, a.x, a.y + l, { color: P.vel, width: 5, head: 15 }); L.add(T`${num(v, 1)} [m s^-1]`, a.x - 12, a.y + l * 0.5, { color: '#ffffff', size, weight: 800, align: 'right', pri: 8, maxPush: 20 }); }
  { const m = at(0, b1 - f.tall / 2, 0); if (!armed && m.seen) S.noteMover(g, m.x, m.y, 0.2 * one, { strong: true }); }
  const sl = f.slow(go); if (!armed && !S.done && sl > 1.1) L.add(`slowed ${num(sl, 1, { trim: true })} times`, w / 2, phone ? 150 : 92, { color: '#e6e6ea', size: 14, weight: 700, align: 'center', pri: 7, maxPush: 40 });
  // what the water presses with at the lowest hole: that, and nothing else, is the jet
  const W = phone ? 190 : 262, H = 100, x = S.cardX(W), y = phone ? h - H - 48 : 92, bw = W - 28, full = f.press(-1), now = f.press(armed ? -1 : f.clock(go));
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('How hard the water presses', x + 14, y + 20, bw); g.font = `600 13px ${S.FONT}`; g.fillText('at the lowest hole', x + 14, y + 46); g.textAlign = 'right'; g.font = `800 13px ${S.FONT}`; g.fillStyle = now < 0.01 ? '#ff9a80' : '#ffffff'; g.fillText(T`${num(now, 1)} [kPa]`, x + W - 14, y + 46); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 14, y + 62, bw, 12); g.fillStyle = '#4db8ff'; g.fillRect(x + 14, y + 62, (bw * now) / full, 12); g.restore(); L.reserve({ x, y, w: W, h: H });
}
