import { TAU, stroke, energy, dashed, hall } from './parts.js';

/* ── the ball and the nose ─────────────────────────────────────────────── */
/** Your nose, where the ball touches it when it is right back, and your eyes just behind (one for the 3D and the flat view). */
export const NOSE = { x: -3.575, y: 1.64 }, EYE = { x: -3.71, y: 1.70 };
export const box = (f) => ({ x0: -4.35, x1: 4.2, y0: -0.05, y1: Math.max(3.1, f.low + f.hTop + 0.6) });
export function flat(g, f, t, S) {
  hall(g, S); const { X, Y, k, armed } = S, p = f.pos(t), R = f.R;
  g.strokeStyle = '#d9dee4'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(0), Y(f.pivot)); g.lineTo(X(p.x), Y(p.y)); g.stroke();
  const x = X(p.x), y = Y(p.y), r = Math.max(R * k, 7), b = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); b.addColorStop(0, '#8fc3f2'); b.addColorStop(0.35, '#2f6fc0'); b.addColorStop(1, '#0a1f52'); g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
export function over(g, f, t, S) {
  const { at, P, L, armed, done, num, T } = S, nx = -f.L * Math.sin((f.th * Math.PI) / 180), ny = f.low + f.h0, fly = !armed && t > 0;
  const mine = !S.flat && !S.telling && !S.wide;
  if (!mine) {
    // from the side, where you are: an eye, and the line your nose is on
    const n = at(NOSE.x, NOSE.y, 0), e = at(EYE.x - 0.10, EYE.y + 0.04, 0), hit = f.hit && !armed && t >= f.tNose; if (n.seen) { g.save(); g.lineCap = 'round'; for (const [c, W] of [['rgba(0,0,0,0.5)', 7], [hit ? '#ff7d5e' : '#ffd666', 3.6]]) { g.strokeStyle = c; g.lineWidth = W; g.beginPath(); g.moveTo(n.x, n.y - 0.42 * n.s); g.lineTo(n.x, n.y + 0.42 * n.s); g.stroke(); } const r = Math.max(11, 0.10 * n.s); g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 2; g.beginPath(); g.ellipse(e.x, e.y, r, r * 0.62, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#2f6fc0'; g.beginPath(); g.arc(e.x + r * 0.42, e.y, r * 0.42, 0, TAU); g.fill(); g.fillStyle = '#0c1018'; g.beginPath(); g.arc(e.x + r * 0.5, e.y, r * 0.2, 0, TAU); g.fill(); g.restore(); L.add('your nose', Math.max(n.x, 46), n.y - 0.42 * n.s - 14, { color: hit ? '#ffab94' : '#ffd666', size: S.phone ? 13 : 16, weight: 800, align: 'center', pri: 9, maxPush: 24 }); }
  }
  // the height it was let go from, right across
  if (mine) {
    // the tip of your own nose, as you always half see it; and, once it has gone, the ring the ball filled when you let it go: it comes back and fills it again
    if (!armed) { const x = S.w / 2, r = S.h * 0.13, q = g.createRadialGradient(0, 0, r * 0.55, 0, 0, r); q.addColorStop(0, 'rgba(46,29,22,0.94)'); q.addColorStop(0.72, 'rgba(58,37,28,0.86)'); q.addColorStop(1, 'rgba(58,37,28,0)'); g.save(); g.translate(x, S.h + r * 0.10); g.scale(0.92, 1); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); L.add('your nose', x, S.h - r * 0.36, { color: '#ffd666', size: S.phone ? 13 : 16, weight: 800, align: 'center', pri: 9, maxPush: 4 }); }
    if (fly && !(f.hit && t >= f.tNose)) { const c = at(nx, ny, 0), up = at(nx, ny + 0.1, 0), r = f.R * Math.hypot(up.x - c.x, up.y - c.y) * 10 * 1.14; g.save(); g.setLineDash([10, 9]); g.lineCap = 'round'; for (const [k, W] of [['rgba(0,0,0,0.4)', 6], ['#ffe08a', 3]]) { g.strokeStyle = k; g.lineWidth = W; g.beginPath(); g.arc(c.x, c.y, r, 0, TAU); g.stroke(); } g.restore(); L.add(done ? 'back to here, and no further' : 'where you let go', c.x, done ? c.y + r * 0.12 : Math.max(c.y - r - 16, 150), { color: '#ffe08a', size: S.phone ? 14 : 18, weight: 800, align: 'center', pri: 9, maxPush: 20 }); }
  }
  else { let u = -1; while (u < 0.9 && !(at(nx * u, ny, 0).s > 0 && Math.abs(at(nx * u, ny, 0).x) < 3 * S.w)) u += 0.05; dashed(g, S, [nx, ny, 0], [nx * u, ny, 0], '#ffe08a', 2.4); } if (!mine) { const u = done ? 0.78 : 0.42, m = at(nx * u, ny, 0); if (m.seen && !armed) L.add('the height it started at', m.x, m.y - 16, { color: '#ffe08a', size: 14, weight: 700, align: done ? 'left' : 'center', pri: 6, maxPush: 30 }); }
  if (fly) {
    const pts = [], n = mine ? -1 : 90; for (let i = 0; i <= n; i++) { const q = f.pos((t * i) / n), a = at(q.x, q.y, 0); if (a.seen) pts.push(a); else if (pts.length > 1) { stroke(g, pts.splice(0), { color: P.disp, width: 2.4 }); } else pts.length = 0; } if (pts.length > 1) stroke(g, pts, { color: P.disp, width: 2.4 });
    if (!mine) for (let s = 0.2; s < t - 0.02; s += 0.2) { const q = f.pos(s), a = at(q.x, q.y, 0); if (a.seen) { g.fillStyle = P.disp; g.beginPath(); g.arc(a.x, a.y, 3, 0, TAU); g.fill(); } }
    const p = f.pos(t), v = f.vel(t), sp = Math.hypot(v.x, v.y), a = at(p.x, p.y, 0), b = at(p.x + v.x * 0.24, p.y + v.y * 0.24, 0);
    if (a.seen && !done && sp > 0.25 && mine) L.add(T`${num(sp, 1)} [m s^-1]`, a.x + f.R * a.s + 14, a.y, { color: '#ffffff', size: 15, weight: 700, align: 'left', pri: 8, maxPush: 26 }); else if (a.seen && !done && sp > 0.25) { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, r = f.R * a.s + 4; if (l > 8) S.arrow(g, a.x + (dx / l) * r, a.y + (dy / l) * r, b.x + (dx / l) * r, b.y + (dy / l) * r, { color: P.vel, width: 3, head: 10 }); L.add(T`${num(sp, 1)} [m s^-1]`, b.x + (dx / l) * (r + 14), b.y + (dy / l) * r - 14, { color: '#ffffff', size: 15, weight: 700, align: dx < 0 ? 'right' : 'left', pri: 8, maxPush: 26 }); }
    if (a.seen) S.noteMover(g, a.x, a.y, f.R * a.s + 6, { strong: true });
  }
  // it was pushed, and here it is
  if (mine && f.hit && !armed && t >= f.tNose) {
    const cx = S.w / 2, cy = S.h * 0.52, q = Math.min(1, (t - f.tNose) / 0.10), R = Math.hypot(S.w, S.h) * 0.62 * q; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU + 0.18 * Math.sin(i * 5.3), l = R * (0.55 + 0.45 * Math.abs(Math.sin(i * 3.1))), pt = []; for (let j = 0; j <= 6; j++) { const u = j / 6, b = a + 0.10 * Math.sin(i * 7.7 + j * 2.3) * u; pt.push([cx + Math.cos(b) * l * u, cy + Math.sin(b) * l * u]); } for (const [c, W, o] of [['rgba(0,0,0,0.5)', 3.4, 1.2], ['rgba(255,255,255,0.92)', 1.7, 0]]) { g.strokeStyle = c; g.lineWidth = W; g.beginPath(); pt.forEach(([x, y], j) => (j ? g.lineTo(x + o, y + o) : g.moveTo(x + o, y + o))); g.stroke(); } }
    for (const r of [0.10, 0.22, 0.38]) { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i <= 15; i++) { const a = (i / 15) * TAU + 0.18 * Math.sin((i % 15) * 5.3), l = R * r * (0.86 + 0.24 * Math.abs(Math.sin((i % 15) * 2.1))); i ? g.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l) : g.moveTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); } g.stroke(); } g.restore();
    L.add('Ouch.', cx, S.h * 0.30, { color: '#ff9a80', size: S.phone ? 26 : 40, weight: 800, align: 'center', pri: 12, maxPush: 40 });
  }
  energy(g, f, t, S);
}

