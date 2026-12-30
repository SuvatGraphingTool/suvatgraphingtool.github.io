import { TAU, clamp, smooth, hall, person2d } from './parts.js';

/* ── walk to the bell ──────────────────────────────────────────────────── */
export const box = () => ({ x0: -4.1, x1: 3.3, y0: -0.05, y1: 2.6 });
export function flat(g, f, t, S) {
  hall(g, S); const { X, Y, k, armed } = S, go = armed ? 0 : t, cx = f.xc0 + f.car(go), px = f.x0 + f.you(go), s = f.s(go), mv = clamp(f.ds(go) / 0.6, 0, 1), near = smooth(go, f.walked - 0.35, f.walked + 0.45), B = f.bellAt;
  g.strokeStyle = '#2a3036'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(B + 0.30), Y(0)); g.lineTo(X(B + 0.30), Y(1.9)); g.lineTo(X(B), Y(1.9)); g.lineTo(X(B), Y(1.8)); g.stroke(); g.fillStyle = '#d7a44c'; g.beginPath(); g.moveTo(X(B - 0.03), Y(1.80)); g.quadraticCurveTo(X(B - 0.07), Y(1.72), X(B - 0.115), Y(1.62)); g.lineTo(X(B + 0.115), Y(1.62)); g.quadraticCurveTo(X(B + 0.07), Y(1.72), X(B + 0.03), Y(1.80)); g.fill(); g.strokeStyle = '#b92e22'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(B), Y(1.6)); g.lineTo(X(B), Y(1.43)); g.stroke();
  const st = Math.sin((s / 0.62) * Math.PI) * 0.26 * mv, hx = px; person2d(g, S, { hip: [hx, 1.13], neck: [hx + 0.02 + 0.05 * near, 1.69], head: [hx + 0.06 + 0.06 * near, 1.87], handN: [hx + 0.08 + st + (0.56 - st) * near, 1.22 + 0.26 * near], handF: [hx + 0.08 - st, 1.22], footN: [hx - 0.04 - st, 0.235], footF: [hx - 0.06 + st, 0.235] }, { top: '#d99a2e', hair: '#5a3820', skin: '#e2ab8c' });
  g.fillStyle = '#a8713e'; g.beginPath(); g.roundRect(X(cx - 2.1), Y(0.235), 4.2 * k, 0.045 * k, 3); g.fill(); g.fillStyle = '#2a3036'; g.fillRect(X(cx - 2.1), Y(0.19), 4.2 * k, 0.045 * k);
  for (const x of [-1.6, 1.6]) { const a = -f.car(go) / 0.095, wx = X(cx + x), wy = Y(0.095), r = 0.095 * k; g.fillStyle = '#1b1c1f'; g.beginPath(); g.arc(wx, wy, r, 0, TAU); g.fill(); g.strokeStyle = '#c23a2c'; g.lineWidth = r * 0.22; g.beginPath(); g.arc(wx, wy, r * 0.62, 0, TAU); for (let i = 0; i < 5; i++) { g.moveTo(wx, wy); g.lineTo(wx + r * 0.6 * Math.cos(a + (i * TAU) / 5), wy + r * 0.6 * Math.sin(a + (i * TAU) / 5)); } g.stroke(); }
  // the pennant they mean to walk to
  { const fx = X(f.x0 + f.d + f.car(go)), y = Y(0.235), t = Y(0.75); g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.beginPath(); g.moveTo(fx, y); g.lineTo(fx, t); g.stroke(); g.fillStyle = '#e2331f'; g.beginPath(); g.moveTo(fx, t); g.lineTo(fx - 0.24 * k, t + 0.075 * k); g.lineTo(fx, t + 0.15 * k); g.closePath(); g.fill(); }
}
export function over(g, f, t, S) {
  const { at, w, phone, P, L, num, T, armed } = S, go = armed ? 0 : t, z = S.flat ? 0 : 0.74, px = f.x0 + f.you(go), c0 = f.xc0 - 1.6;
  // the point they balance about: a line that does not move
  const a = at(f.com, 0.02, z), b = at(f.com, 2.25, 0); g.save(); g.setLineDash([2, 8]); g.lineCap = 'round'; for (const [c, W] of [['rgba(0,0,0,0.4)', 5], ['#ffe08a', 2.6]]) { g.strokeStyle = c; g.lineWidth = W; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } g.restore(); L.add('balance point', b.x, b.y - 14, { color: '#ffe08a', size: 13, weight: 700, align: 'center', pri: 7, maxPush: 30 });
  // how far each has gone, along the floor
  const run = (x0, d, y, c, name, side) => { if (Math.abs(d) < 0.04) return; const p = at(x0, y, z), q = at(x0 + d, y, z); S.arrow(g, p.x, p.y, q.x, q.y, { color: c, width: 4, head: 13 }); L.add(`${name} ${T`${num(Math.abs(d), 2)} [m]`}`, d > 0 ? q.x + 52 : (p.x + q.x) / 2 - 18, d > 0 ? q.y : (p.y + q.y) / 2 + side, { color: '#ffffff', size: phone ? 13 : 15, weight: 800, align: 'center', pri: 9, maxPush: 46 }); };
  if (!armed) { const y = S.flat ? -0.16 : 0.0; run(f.x0, f.you(go), y, P.disp, 'you', 20); run(c0, f.car(go), y, P.second, 'trolley', 20); }
  if (armed) { const p = at(f.x0, 0.25, S.flat ? 0 : 0.42), q = at(f.x0 + f.d, 0.25, S.flat ? 0 : 0.42); g.save(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2.4; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); g.restore(); L.add(`walk ${T`${num(f.d, 1)} [m]`}`, (p.x + q.x) / 2, p.y + 24, { color: '#ffffff', size: 15, weight: 800, align: 'center', pri: 8, maxPush: 20 }); }
  { const q = at(px, 1.2, 0); if (q.seen) S.noteMover(g, q.x, q.y, 30, { strong: true }); }
  // the two momenta, back to back
  const W = phone ? 180 : 250, H = 118, x = phone ? w - W - 10 : 16, y = phone ? S.h - H - 48 : 92, mid = x + W / 2, pm = Math.max(f.M * f.vy(f.start + (f.walked - f.start) / 2), 1), p = f.M * f.vy(go), half = W / 2 - 18, len = (half * p) / pm;
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('Momentum', x + 14, y + 20); g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,0.72)'; g.font = `600 13px ${S.FONT}`; g.fillText('adds to nothing', x + W - 14, y + 20);
  g.strokeStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.moveTo(mid, y + 36); g.lineTo(mid, y + 72); g.stroke(); if (len > 5) { S.arrow(g, mid + 2, y + 54, mid + 2 + len, y + 54, { color: P.disp, width: 7, head: 15 }); S.arrow(g, mid - 2, y + 54, mid - 2 - len, y + 54, { color: P.second, width: 7, head: 15 }); }
  g.fillStyle = '#ffffff'; g.font = `700 13px ${S.FONT}`; g.textAlign = 'center'; g.fillText(`trolley ${num(p, 0)}`, x + W * 0.26, y + 92); g.fillText(`you ${num(p, 0)}`, x + W * 0.74, y + 92); g.restore(); L.reserve({ x, y, w: W, h: H });
}
