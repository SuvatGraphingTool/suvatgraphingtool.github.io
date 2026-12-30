import { TAU, clamp, smooth, stroke, energy, dashed, hall, person2d } from './parts.js';

/* ── the ball and the nose ─────────────────────────────────────────────── */
export const box = (f) => ({ x0: -4.35, x1: 4.2, y0: -0.05, y1: Math.max(3.1, f.low + f.hTop + 0.6) });
export function flat(g, f, t, S) {
  hall(g, S); const { X, Y, k, armed } = S, p = f.pos(t), R = f.R, nx = -f.L * Math.sin((f.th * Math.PI) / 180), ny = f.low + f.h0, face = smooth(ny, 1.40, 1.60), sx = nx - R - 0.09 - 0.10 * (1 - face);
  const duck = f.hit && !armed ? smooth(t, f.tNose - 0.62, f.tNose - 0.1) : 0, free = armed ? 0 : smooth(t, 0.02, 0.38), d = 0.42 * duck;
  person2d(g, S, { hip: [sx - 0.14 - 0.12 * duck, 0.90 - d], neck: [sx - 0.13 + 0.10 * duck, 1.46 - d * 1.15], head: [sx - 0.085 + 0.22 * duck, 1.64 - d * 1.35], handN: [nx - 0.05 + (sx + 0.1 - nx) * free, ny - 0.07 + (0.95 - ny) * free], handF: [nx + (sx + 0.16 - nx) * free, ny - 0.05 + (1.0 - ny) * free], footN: [sx - 0.02, 0], footF: [sx - 0.26, 0] });
  g.strokeStyle = '#d9dee4'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(0), Y(f.pivot)); g.lineTo(X(p.x), Y(p.y)); g.stroke();
  const x = X(p.x), y = Y(p.y), r = Math.max(R * k, 7), b = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); b.addColorStop(0, '#8fc3f2'); b.addColorStop(0.35, '#2f6fc0'); b.addColorStop(1, '#0a1f52'); g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
export function over(g, f, t, S) {
  const { at, P, L, armed, done, num, T } = S, nx = -f.L * Math.sin((f.th * Math.PI) / 180), ny = f.low + f.h0, fly = !armed && t > 0;
  // the height it was let go from, right across
  { let u = -1; while (u < 0.9 && !(at(nx * u, ny, 0).s > 0 && Math.abs(at(nx * u, ny, 0).x) < 3 * S.w)) u += 0.05; dashed(g, S, [nx, ny, 0], [nx * u, ny, 0], '#ffe08a', 2.4); } { const u = done ? 0.78 : 0.42, m = at(nx * u, ny, 0); if (m.seen && !armed) L.add('the height it started at', m.x, m.y - 16, { color: '#ffe08a', size: 14, weight: 700, align: done ? 'left' : 'center', pri: 6, maxPush: 30 }); }
  if (fly) {
    const pts = [], n = 90; for (let i = 0; i <= n; i++) { const q = f.pos((t * i) / n), a = at(q.x, q.y, 0); if (a.seen) pts.push(a); else if (pts.length > 1) { stroke(g, pts.splice(0), { color: P.disp, width: 2.4 }); } else pts.length = 0; } if (pts.length > 1) stroke(g, pts, { color: P.disp, width: 2.4 });
    for (let s = 0.2; s < t - 0.02; s += 0.2) { const q = f.pos(s), a = at(q.x, q.y, 0); if (a.seen) { g.fillStyle = P.disp; g.beginPath(); g.arc(a.x, a.y, 3, 0, TAU); g.fill(); } }
    const p = f.pos(t), v = f.vel(t), sp = Math.hypot(v.x, v.y), a = at(p.x, p.y, 0), b = at(p.x + v.x * 0.24, p.y + v.y * 0.24, 0);
    if (a.seen && !done && sp > 0.25) { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, r = f.R * a.s + 4; if (l > 8) S.arrow(g, a.x + (dx / l) * r, a.y + (dy / l) * r, b.x + (dx / l) * r, b.y + (dy / l) * r, { color: P.vel, width: 3, head: 10 }); L.add(T`${num(sp, 1)} [m s^-1]`, b.x + (dx / l) * (r + 14), b.y + (dy / l) * r - 14, { color: '#ffffff', size: 15, weight: 700, align: dx < 0 ? 'right' : 'left', pri: 8, maxPush: 26 }); }
    if (a.seen) S.noteMover(g, a.x, a.y, f.R * a.s + 6, { strong: true });
  }
  energy(g, f, t, S);
}

