import { TAU, clamp, smooth, yard, person2d } from './parts.js';

/* ── the spring that waits ─────────────────────────────────────────────── */
export const box = () => ({ x0: -1.7, x1: 1.7, y0: -0.05, y1: 2.55 });
const hue = (q) => `hsl(${Math.round(353 - 288 * q)} 82% 56%)`;
export function flat(g, f, t, S) {
  yard(g, S, 'quay'); const { X, Y, k, armed } = S, go = armed ? 0 : t, open = smooth(go, f.wait - 0.14, f.wait + 0.12), H = 0.44;
  g.fillStyle = '#8a5a30'; g.fillRect(X(-0.78), Y(H), 0.62 * k, H * k); g.strokeStyle = 'rgba(40,20,8,0.5)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) g.strokeRect(X(-0.78), Y(H - i * H / 3), 0.62 * k, (H / 3) * k);
  person2d(g, S, { hip: [-0.46, H + 0.92], neck: [-0.43, H + 1.48], head: [-0.39, H + 1.66], handN: [-0.08 - 0.10 * open, f.h + 0.05 * open], handF: [-0.07 - 0.02 * open, f.h + 0.02 + 0.12 * open], footN: [-0.36, H], footF: [-0.56, H] }, { top: '#c9553f', hair: '#33231a' });
  const N = 44, R = 0.086; g.lineWidth = Math.max(2, 0.011 * k); for (let i = 0; i < N; i++) { const q = (i + 0.5) / N, y = f.coil(q, go); g.strokeStyle = hue(q); g.beginPath(); g.ellipse(X(0), Y(y), R * k, 0.020 * k, 0, 0, TAU); g.stroke(); }
  if (f.tied) { g.strokeStyle = '#f2efe8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(0), Y(f.base)); g.lineTo(X(0), Y(f.base - 0.07)); g.stroke(); g.fillStyle = '#c9dc2e'; g.beginPath(); g.arc(X(0), Y(f.base - 0.102), 0.034 * k, 0, TAU); g.fill(); }
}
export function over(g, f, t, S) {
  const { at, w, phone, L, num, T, armed } = S, go = armed ? 0 : t, gold = '#ffe08a', low = f.base - (f.tied ? 0.14 : 0.02);
  // a line under the bottom of it, where it hung from the first: it is still there at the end
  const level = (y, x0, x1, c, s, pri) => { const p = at(x0, y, 0), q = at(x1, y, 0); g.save(); g.setLineDash([4, 7]); g.lineCap = 'round'; for (const [cc, W] of [['rgba(0,0,0,0.4)', 5], [c, 2.4]]) { g.strokeStyle = cc; g.lineWidth = W; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } g.restore(); if (s) L.add(s, q.x + 8, q.y, { color: c, size: phone ? 14 : 17, weight: 800, align: 'left', pri, maxPush: 26 }); };
  level(low, -0.26, 0.26, gold, !armed && go > f.wait + 0.2 ? 'it has not moved' : null, 9);
  // how high above the ground that is
  { const p = at(0, low, 0), q = at(0, 0, 0); if (p.seen && q.y > p.y + 30) { g.save(); g.lineCap = 'round'; for (const [cc, W] of [['rgba(0,0,0,0.45)', 5], ['#ffffff', 2.2]]) { g.strokeStyle = cc; g.lineWidth = W; g.beginPath(); g.moveTo(p.x, p.y + 4); g.lineTo(q.x, q.y); for (const e of [p.y + 4, q.y]) { g.moveTo(p.x - 7, e); g.lineTo(p.x + 7, e); } g.stroke(); } g.restore(); L.add(`${num(f.base, 2)} m up`, p.x + 12, (p.y + Math.min(q.y, S.h - 20)) / 2 + 6, { color: '#ffffff', size: phone ? 13 : 15, weight: 800, align: 'left', pri: 7, maxPush: 20 }); } }
  if (go > f.wait + 0.3) level(f.h, -0.20, 0.24, '#ffffff', 'dropped from here', 6);
  if (go > f.wait) {
    const c = at(0.10, f.top(go), 0), v = f.vTop(go), a = at(0, 0, 0), b = at(0, 1, 0), one = Math.abs(a.y - b.y), l = clamp(v * 0.05 * one, 22, 130); S.noteMover(g, at(0, f.top(go), 0).x, c.y, 10, { strong: true });
    if (!S.done) { S.arrow(g, c.x + 8, c.y, c.x + 8, c.y + l, { color: S.P.vel, width: 5, head: 15 }); L.add(`the top ${T`${num(v, 1)} [m s^-1]`}`, c.x + 24, c.y + l * 0.35, { color: '#ffffff', size: phone ? 13 : 16, weight: 800, align: 'left', pri: 8, maxPush: 30 }); }
    // the middle of all of it, which falls as anything would
    const m = at(0.10, f.mid(go), 0), m0 = at(0.10, f.mid(0), 0); if (go > f.wait + 0.5) { g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 6; g.beginPath(); g.moveTo(m0.x + 34, m0.y); g.lineTo(m.x + 34, m.y); g.stroke(); g.strokeStyle = S.P.disp; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(m.x + 34, m.y, 5.5, 0, TAU); g.fill(); g.strokeStyle = S.P.disp; g.stroke(); g.restore(); L.add(S.done ? `its middle fell ${num(f.mid(0) - f.mid(go), 2)} m` : 'middle of mass', m.x + 46, S.done ? m0.y + 4 : m.y, { color: '#ffffff', size: phone ? 13 : 14, weight: 700, align: 'left', pri: 6, maxPush: 26 }); }
  }
  const sl = f.slow(go); if (!armed && !S.done && sl > 1.1) L.add(`slowed ${num(sl, 0)} times`, w / 2, phone ? 150 : 92, { color: '#e6e6ea', size: 14, weight: 700, align: 'center', pri: 7, maxPush: 40 });
}
