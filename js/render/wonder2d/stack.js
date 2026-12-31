import { TAU, clamp, smooth, stroke, hall } from './parts.js';

/* ── a little ball on a big one ────────────────────────────────────────── */
// (close in while they fall and knock, and back as the little one goes up)
export const box = (f, t = 0, armed = false) => { const u = armed ? 0 : smooth(t, f.t2 + 0.02, f.t2 + (f.tMax - f.t2) * 0.5), top = Math.max(3, f.reach + 1.3), y1 = 2.05 + (top - 2.05) * u; return { x0: -0.5 * y1, x1: 0.5 * y1, y0: -0.05, y1 }; };
/** The pole it is dropped from, how high the jaws are on it, and the string that opens them (one for the 3D and the flat view). */
export const POLE = -0.42;
export const heldAt = (f) => (f.both ? f.h + f.R - 0.045 : f.h + 2 * f.R + f.r - 0.012);
export function cord(f, p) { const y = heldAt(f) - 0.026, room = Math.max(y - 0.27, 0.12), len = Math.min(0.30, room * 0.5), travel = Math.min(0.26, room * 0.48); return { pts: [[POLE - 0.20, y, 0], [POLE - 0.20, y - len - travel * clamp(p, 0, 1.1), 0]], hang: [0, -1, 0], dir: [0, -1, 0], travel, size: 1.4 }; }
export function flat(g, f, t, S) {
  hall(g, S); const { X, Y, k, armed } = S, go = armed ? 0 : t, q = f.squash(go), y = Math.max(f.y(go), 0), B = f.Y(go), J = heldAt(f), open = armed ? 0 : smooth(go, f.start - 0.08, f.start + 0.03), rod = (x0, y0, x1, y1, W, c) => { g.strokeStyle = c; g.lineWidth = Math.max(2, W * k); g.lineCap = 'butt'; g.beginPath(); g.moveTo(X(x0), Y(y0)); g.lineTo(X(x1), Y(y1)); g.stroke(); };
  // the pole, the collar on it, and the jaws (from the side: one bar under the ball, that swings away)
  rod(POLE - 0.2, 0.02, POLE + 0.2, 0.02, 0.05, '#2a3036'); rod(POLE, 0.03, POLE, 1.97, 0.033, '#c6ccd2'); for (let i = 3; i < 19; i++) rod(POLE - 0.018, i * 0.1, POLE + 0.018, i * 0.1, 0.006, i % 5 ? '#23272c' : '#c23a2c'); rod(POLE - 0.2, J, POLE + 0.255, J, 0.022, '#2a3036'); rod(POLE - 0.036, J, POLE + 0.036, J, 0.09, '#c23a2c'); rod(-0.155, J, -0.155 + (f.both ? 0.266 : 0.186) * (1 - 0.72 * open), J, 0.018, '#aeb6bd');
  const ball = (cy, r, s, c, line) => { g.save(); g.translate(X(0), Y(cy)); g.scale(1 / Math.sqrt(s), s); g.fillStyle = c; g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.fill(); if (line) { g.strokeStyle = 'rgba(30,16,8,0.8)'; g.lineWidth = Math.max(1.2, 0.012 * k); for (const d of [-0.55, 0, 0.55]) { g.beginPath(); g.ellipse(0, 0, Math.abs(d) * r * k, r * k, 0, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(-r * k, 0); g.lineTo(r * k, 0); g.stroke(); } g.restore(); };
  const sb = 1 - 0.13 * q.big, ss = 1 - 0.22 * q.small; if (f.both) ball(B + f.R * sb, f.R, sb, '#c9601f', true); ball((go > f.t1 && go < f.t2 && f.both ? 2 * f.R * sb : y) + f.r * ss, Math.max(f.r, 5 / k), ss, '#18a5c4');
}
export function over(g, f, t, S) {
  const { at, w, phone, P, L, num, T, armed } = S, go = armed ? 0 : t, gold = '#ffe08a', y = Math.max(f.y(go), 0), c = at(0, y + f.r, 0), b = at(0, f.Y(go) + f.R, 0);
  const level = (h, x0, x1, col, s) => { const p = at(x0, h, 0), q = at(x1, h, 0); g.save(); g.setLineDash([4, 7]); g.lineCap = 'round'; for (const [cc, W] of [['rgba(0,0,0,0.4)', 5], [col, 2.4]]) { g.strokeStyle = cc; g.lineWidth = W; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } g.restore(); if (s) L.add(s, q.x + 8, q.y, { color: col, size: phone ? 13 : 15, weight: 700, align: 'left', pri: 7, maxPush: 24 }); };
  if (!armed && go > f.start) level(f.h + 2 * f.R, 0.14, 0.5, '#ffffff', 'dropped from here');
  if (go >= f.t3 - 1e-9) { level(f.reach + f.r, -0.5, 0.5, gold, ''); const q = at(-0.5, f.reach + f.r, 0); L.add(f.bangs ? 'the roof' : T`${num(f.reach, 2)} [m]`, q.x - 10, q.y, { color: gold, size: phone ? 16 : 22, weight: 800, align: 'right', pri: 9, maxPush: 12 }); }
  if (go > f.t2) { const pts = []; const e = Math.min(go, f.t3); for (let i = 0; i <= 24; i++) pts.push(at(0, f.y(f.t2 + ((e - f.t2) * i) / 24) + f.r, 0)); stroke(g, pts, { color: P.disp, width: 2.6 }); }
  if (go >= f.t3 - 1e-9 && c.seen) { g.save(); { const q = g.createRadialGradient(c.x, c.y, 8, c.x, c.y, 46); q.addColorStop(0, 'rgba(120,235,255,0.75)'); q.addColorStop(1, 'rgba(120,235,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(c.x, c.y, 46, 0, TAU); g.fill(); } g.fillStyle = '#18a5c4'; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(c.x, c.y, Math.max(phone ? 8 : 11, f.r * c.s), 0, TAU); g.fill(); g.stroke(); g.restore(); S.noteMover(g, c.x, c.y, 13, { strong: true }); }
  // the pole's metres, to read it off by
  if (!armed && go > f.t2 + 0.7 && !S.flat) for (const m of [2, 4, 6]) if (m < f.reach + 0.8) { const q = at(1.02, m, -0.35); if (q.seen) L.add(T`${m} [m]`, q.x + 8, q.y, { color: '#ffffff', size: phone ? 13 : 15, weight: 700, align: 'left', pri: 8, maxPush: 8 }); }
  // how fast each is going, and which way: the whole of it is in these two
  if (go > f.start && go < f.t3) {
    // (one arrow for the pair of them, while they fall together; then each its own, against its side)
    const one = Math.abs(at(0, 1, 0).y - at(0, 0, 0).y), arrow = (p, v, r, side, name) => { if (Math.abs(v) < 0.3) return; const x = p.x + side * (r * p.s + 14), l = clamp(Math.abs(v) * 0.055 * one, 24, 150) * Math.sign(v); S.arrow(g, x, p.y, x, p.y - l, { color: P.vel, width: 5, head: 15 }); L.add(`${name}${T`${num(Math.abs(v), 1)} [m s^-1]`}`, x + side * 13, p.y - l / 2, { color: '#ffffff', size: phone ? 13 : 16, weight: 800, align: side < 0 ? 'right' : 'left', pri: 9, maxPush: 30 }); };
    const vy = f.vy(go), V = f.V(go); if (f.both && Math.abs(vy - V) < 0.12 && go < f.t2) arrow(b, vy, f.R, 1, 'both '); else { { const q = c.x + f.R * c.s + 14; if (f.both && go < f.t2 + 0.1) { g.save(); g.setLineDash([3, 5]); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(c.x + f.r * c.s + 3, c.y); g.lineTo(q - 5, c.y); g.stroke(); g.restore(); arrow(c, vy, f.R, 1, phone ? '' : 'little ball '); } else arrow(c, vy, f.r, 1, ''); } if (f.both && go < f.t2 + 0.25) arrow(b, V, f.R, -1, phone ? '' : 'big ball '); }
  }
  if (go >= f.start && go < f.t3) S.noteMover(g, c.x, c.y, 12, { strong: true });
  const sl = f.slow(go); if (!armed && sl > 1.1 && go < f.t2) L.add(`slowed ${num(sl, sl < 10 ? 1 : 0, { trim: true })} times`, w / 2, phone ? 150 : 92, { color: '#e6e6ea', size: 14, weight: 700, align: 'center', pri: 7, maxPush: 40 });
}
