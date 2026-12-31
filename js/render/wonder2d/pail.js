import { TAU, clamp, smooth, yard } from './parts.js';

/* ── the bucket that won't spill ──────────────────────────────────── */
const at0 = (f, r) => ({ x: r * Math.sin(-f.back), y: f.y0 - r * Math.cos(f.back) });
export const box = () => ({ x0: -2.1, x1: 2.1, y0: -0.05, y1: 2.62 });
export const grip = (f) => { const h = at0(f, f.arm); return { x: h.x, y: h.y - 0.33, z: 0 }; };
/** How far back it is drawn says how fast it goes. */
export const drag = (p, f) => { const b = (Math.atan2(-p.x, Math.max(f.y0 - (p.y + 0.33), 0.05)) * 180) / Math.PI; return Math.round((0.3 + clamp((b - 15) / 45, 0, 1)) * 20) / 20; };
export function flat(g, f, t, S) {
  yard(g, S, 'farm'); const { X, Y, k, armed } = S, go = armed ? 0 : t, a = f.th(go), hang = smooth(go, f.start, f.start + 0.3), h = { x: f.arm * Math.sin(a), y: f.y0 - f.arm * Math.cos(a) }, c = a * hang, rod = (p, q, W, col) => { g.strokeStyle = col; g.lineWidth = Math.max(2, W * k); g.lineCap = 'round'; g.beginPath(); g.moveTo(X(p[0]), Y(p[1])); g.lineTo(X(q[0]), Y(q[1])); g.stroke(); };
// the post, the drum of the spring on it, and the arm with its weight
  rod([-0.4, 0.03], [0.4, 0.03], 0.055, '#2a3036'); rod([-0.33, 0.05], [-0.03, 0.62], 0.03, '#2a3036'); rod([0.33, 0.05], [0.03, 0.62], 0.03, '#2a3036'); rod([0, 0.05], [0, f.y0], 0.085, '#2f6b4a'); g.fillStyle = '#b92e22'; g.beginPath(); g.arc(X(0), Y(f.y0), 0.13 * k, 0, TAU); g.fill(); g.strokeStyle = '#d7a44c'; g.lineWidth = Math.max(2, 0.022 * k); g.beginPath(); g.arc(X(0), Y(f.y0), 0.105 * k, 0, TAU); g.stroke();
  { const u = [Math.sin(a), -Math.cos(a)]; rod([-u[0] * 0.2, f.y0 - u[1] * 0.2], [u[0] * 0.53, f.y0 + u[1] * 0.53], 0.048, '#a8713e'); g.fillStyle = '#2a3036'; g.beginPath(); g.arc(X(-u[0] * 0.245), Y(f.y0 - u[1] * 0.245), 0.088 * k, 0, TAU); g.fill(); g.fillStyle = '#d7a44c'; g.beginPath(); g.arc(X(0), Y(f.y0), 0.03 * k, 0, TAU); g.fill(); }
  g.save(); g.translate(X(h.x), Y(h.y)); g.rotate(-c); const q = (v) => v * k; g.strokeStyle = '#8d959c'; g.lineWidth = 3; g.beginPath(); g.moveTo(q(-0.14), q(0.21)); g.quadraticCurveTo(q(-0.13), q(0.0), 0, 0); g.quadraticCurveTo(q(0.13), q(0.0), q(0.14), q(0.21)); g.stroke();
  g.fillStyle = '#b3bcc3'; g.beginPath(); g.moveTo(q(-0.15), q(0.20)); g.lineTo(q(0.15), q(0.20)); g.lineTo(q(0.105), q(0.47)); g.lineTo(q(-0.105), q(0.47)); g.fill(); if (go <= f.out) { g.fillStyle = '#4fb4d8'; g.beginPath(); g.moveTo(q(-0.128), q(0.27)); g.lineTo(q(0.128), q(0.27)); g.lineTo(q(0.098), q(0.455)); g.lineTo(q(-0.098), q(0.455)); g.fill(); } g.fillStyle = '#8d959c'; g.fillRect(q(-0.158), q(0.19), q(0.316), q(0.02)); g.restore();
  if (go > f.out) { const s = go - f.out, p = f.pos(Math.min(go, f.land)), o = 0.08 + 0.3 * Math.min(s, 1.2), af = Math.max(0, go - f.land); g.fillStyle = '#4fb4d8'; for (let i = 0; i < 70; i++) { const u = (i * 0.618) % 1, b = i * 2.4, r = o * Math.sqrt(u) * (1 + af * 2), y = p.y + r * Math.sin(b) - 4.9 * af * af; if (y < 0.01 && af > 0.5) continue; g.beginPath(); g.arc(X(p.x + r * Math.cos(b)), Y(Math.max(y, 0.01)), k * (0.012 + 0.022 * ((i * 0.37) % 1)), 0, TAU); g.fill(); } const w = smooth(go, f.land, f.land + 0.9); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(X(p.x), Y(0) + 4, k * 0.55 * w, 5 * w, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
}
export function over(g, f, t, S) {
  const { at, w, phone, P, L, num, T, armed } = S, PUSH = '#fbbf24', go = armed ? 0 : t, z = S.flat ? 0 : 0.38, gold = '#ffe08a', p = f.pos(Math.min(go, f.land)), q = at(p.x, p.y, z), u = at(p.x, p.y + 0.1, z), one = Math.hypot(u.x - q.x, u.y - q.y) * 10;
  // the circle, and the slowest throw off it
  if (go <= f.t3) { g.save(); g.setLineDash([3, 8]); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 60; i++) { const c = f.on((i / 60) * TAU), a = at(c.x, c.y, z); i ? g.lineTo(a.x, a.y) : g.moveTo(a.x, a.y); } g.stroke(); g.restore(); }
  if (go > f.out) { g.save(); g.strokeStyle = P.disp; g.lineWidth = 2.6; g.beginPath(); const e = Math.min(go, f.land); for (let i = 0; i <= 30; i++) { const c = f.pos(f.out + ((e - f.out) * i) / 30), a = at(c.x, c.y, z); i ? g.lineTo(a.x, a.y) : g.moveTo(a.x, a.y); } g.stroke(); g.restore(); }
  if (go > f.start && go < Math.min(f.land, f.t3)) {
    S.noteMover(g, q.x, q.y, 0.12 * one, { strong: true });
    const v = f.vel(go), s = 0.085, e = at(p.x + v.x * s, p.y + v.y * s, z); const off = 0.17 * one + 10, vl = Math.hypot(e.x - q.x, e.y - q.y) || 1, vx = ((e.x - q.x) / vl) * (off + 14), vy = ((e.y - q.y) / vl) * (off + 14); if (vl > 14 && f.slow(go) < 1.1 && !(S.done && !S.flat)) S.arrow(g, q.x + vx, q.y + vy, e.x + vx, e.y + vy, { color: P.vel, width: 4, head: 13 });
    const F = 0.0062, N = f.push(go), a = f.th(go), end = S.done && !S.flat, WT = T`${num(9.81 * f.vol, 0)} [N]`, NT = T`${num(N, 0)} [N]`, aa = Math.min(0.42, 0.0125 * f.need);
    if (end) {
      // upside down and still: the two pushes one under the other on the left (together they are what the circle takes), the acceleration on the right, and nothing over the water
      const x = q.x - off - 4, k1 = 9.81 * f.vol * F * one, k2 = N * F * one, y = q.y - 26, ax = q.x + off + 4, ay = q.y + 16, size = phone ? 13 : 15;
      S.arrow(g, x, y, x, y + k1, { color: S.FORCE, width: 5, head: 14 }); L.add(`weight ${WT}`, x - 12, y + k1 / 2, { color: S.FORCE, size, weight: 700, align: 'right', pri: 8, maxPush: 14 });
      S.arrow(g, x, y + k1 + 5, x, y + k1 + 5 + k2, { color: PUSH, width: 5, head: 14 }); L.add(`${phone ? 'push' : 'the bucket’s push'} ${NT}`, x - 12, y + k1 + 5 + k2 / 2, { color: PUSH, size, weight: 700, align: 'right', pri: 8, maxPush: 14 });
      S.arrow(g, ax, ay, ax, ay + aa * one, { color: '#a78bfa', width: 5, head: 14 }); L.add('acceleration', ax + 12, ay + aa * one * 0.62, { color: '#c9b8ff', size, weight: 800, align: 'left', pri: 8, maxPush: 14 });
      if (S.h > 300) { const e = at(p.x + 0.11, p.y - 0.105, z + 0.02), lx = q.x + off + 18, ly = q.y - 34; g.save(); g.lineCap = 'round'; for (const [c, lw] of [['rgba(0,0,0,0.6)', 5], ['#c9efff', 2]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(lx, ly + 6); g.lineTo(e.x, e.y); g.stroke(); } g.fillStyle = '#ffffff'; g.beginPath(); g.arc(e.x, e.y, 3.5, 0, TAU); g.fill(); g.restore(); L.add('the water', lx + 4, ly, { color: '#c9efff', size: size + 1, weight: 800, align: 'left', pri: 9, maxPush: 6 }); }
      if (!phone) L.reserve({ x: w / 2 - 8, y: 72, w: 16, h: 40 });
    } else {
      const W = at(p.x, p.y - 9.81 * f.vol * F, z); S.arrow(g, q.x - off, q.y, W.x - off, W.y, { color: S.FORCE, width: 5, head: 15 }); L.add(`weight ${WT}`, W.x - off - 12, (q.y + W.y) / 2, { color: S.FORCE, size: 13, weight: 700, align: 'right', pri: 6, maxPush: 30 });
      // (the push from the bucket itself, the acceleration beside it, the same way)
      const M = at(p.x - Math.sin(a) * N * F, p.y + Math.cos(a) * N * F, z); if (N > 6) { S.arrow(g, q.x, q.y, M.x, M.y, { color: PUSH, width: 5, head: 15 }); L.add(`the bucket’s push ${NT}`, Math.max(M.x, q.x) + off + 12, (q.y + M.y) / 2 + (f.slow(go) > 1.1 ? 14 : 0), { color: PUSH, size: 13, weight: 700, align: 'left', pri: 7, maxPush: 34 }); }
      const nx = Math.cos(a) * (off + 4), ny = -Math.sin(a) * (off + 4), A = at(p.x - Math.sin(a) * aa, p.y + Math.cos(a) * aa, z); S.arrow(g, q.x - nx, q.y - ny, A.x - nx, A.y - ny, { color: '#a78bfa', width: 5, head: 15 }); if (go > f.from - 0.6 || f.slow(go) > 1.1 || go < f.start + 1.2) L.add('acceleration', A.x - nx + (nx > 0 ? -12 : 12), A.y - ny + (A.y > q.y ? 20 : -18), { color: '#c9b8ff', size: phone ? 13 : 15, weight: 800, align: nx > 0 ? 'right' : 'left', pri: 8, maxPush: 30 });
    }
  }
  const sl = f.slow(go); if (!armed && !S.done && sl > 1.1) L.add(`slowed ${num(sl, 0)} times`, w / 2, S.h - (phone ? 64 : 40), { color: '#e6e6ea', size: 14, weight: 700, align: 'center', pri: 7, maxPush: 40 });
  // what the circle takes, against what gravity has to give, at the top
  const W = phone ? 184 : 246, H = 132, x0 = S.cardX(W), y0 = phone ? S.h - H - 48 : 92, m = Math.max(f.takes, f.weight) * 1.05, full = W - 28, row = (y, name, v, c) => { g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.font = `600 13px ${S.FONT}`; g.fillText(name, x0 + 14, y); g.textAlign = 'right'; g.font = `800 13px ${S.FONT}`; g.fillText(T`${num(v, 0)} [N]`, x0 + W - 14, y); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x0 + 14, y + 11, full, 8); g.fillStyle = c; g.fillRect(x0 + 14, y + 11, (full * v) / m, 8); };
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x0, y0, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.textAlign = 'left'; g.fillText('At the top', x0 + 14, y0 + 20); g.textAlign = 'right'; g.font = `700 13px ${S.FONT}`; g.fillStyle = f.stays ? '#7fe3cf' : '#ff9a80'; g.fillText(f.stays ? 'stays in' : 'falls out', x0 + W - 14, y0 + 20);
  row(y0 + 48, 'force needed', f.takes, '#a78bfa'); row(y0 + 94, 'gravity gives', f.weight, S.FORCE); g.restore(); L.reserve({ x: x0, y: y0, w: W, h: H });
}
