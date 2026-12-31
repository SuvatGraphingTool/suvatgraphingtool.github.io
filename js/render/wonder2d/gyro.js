import { TAU, clamp, smooth, stroke, hall, person2d } from './parts.js';

/* ── the wheel that will not fall ──────────────────────────────────────── */
export const box = () => ({ x0: -1.5, x1: 1.9, y0: -0.05, y1: 2.35 });
export function flat(g, f, t, S) {
  hall(g, S); const { X, Y, k, armed, now } = S, go = armed ? 0 : t, e = f.end(go), q = f.turn(go), a = f.lean(go), off = smooth(go, 0.02, 0.45), back = smooth(go, 0.35, 1.5), dx = Math.sin(a) * Math.cos(q), dy = Math.cos(a), px = 0.80 + 0.36 * back;
  g.strokeStyle = '#d8b878'; g.lineWidth = Math.max(3, 0.022 * k); g.beginPath(); g.moveTo(X(0), 0); g.lineTo(X(0), Y(f.y)); g.stroke();
  person2d(g, S, { hip: [px, 0.92], neck: [px - 0.02, 1.48], head: [px - 0.05, 1.66], handN: [0.27 + (px - 0.42 - 0.27) * off, f.y + 0.02 - 0.16 * off], handF: [0.38 + (px - 0.40 - 0.38) * off, 1.20], footN: [px - 0.12, 0], footF: [px + 0.12, 0] }, { dir: -1, top: '#2f6f8f', hair: '#1c1512', skin: '#9a6646', legs: '#3a3a40' });
  // the wheel from the side: a circle seen at the angle its axle has swung to
  const cx = X(f.arm * dx), cy = Y(f.y + f.arm * dy), R = f.R * k, thin = Math.max(0.16, Math.abs(Math.sin(a) * Math.sin(q))), tilt = Math.atan2(-dy, dx || 1e-6), spin = armed ? (now / 1000) * f.w : f.spin(go), turnd = Math.sin(q) > 0 ? spin : -spin;
  const wheel = () => { g.save(); g.translate(cx, cy); g.rotate(tilt); g.scale(thin, 1); g.strokeStyle = '#17181b'; g.lineWidth = Math.max(5, 0.035 * k); g.beginPath(); g.arc(0, 0, R - g.lineWidth / 2, 0, TAU); g.stroke(); g.strokeStyle = '#c9ced4'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, R * 0.86, 0, TAU); g.stroke(); g.lineWidth = 1.2; for (let i = 0; i < 14; i++) { const b = turnd + (i * TAU) / 14; g.beginPath(); g.moveTo(0, 0); g.lineTo(R * 0.86 * Math.cos(b), R * 0.86 * Math.sin(b)); g.stroke(); } g.strokeStyle = '#c23a2c'; g.lineWidth = Math.max(4, 0.028 * k); for (let i = 0; i < 3; i++) { const b = turnd + (i * TAU) / 3; g.beginPath(); g.arc(0, 0, R * 0.94, b, b + 0.35); g.stroke(); } g.restore(); };
  const rod = () => { g.lineCap = 'round'; g.strokeStyle = '#b9c0c7'; g.lineWidth = Math.max(4, 0.018 * k); g.beginPath(); g.moveTo(X(0), Y(f.y)); g.lineTo(X(e.x), Y(e.y)); g.stroke(); g.strokeStyle = '#c23a2c'; g.lineWidth = Math.max(7, 0.036 * k); g.beginPath(); g.moveTo(X(e.x * 0.76), Y(f.y + (e.y - f.y) * 0.76)); g.lineTo(X(e.x), Y(e.y)); g.stroke(); };
  if (Math.sin(q) < 0) { wheel(); rod(); } else { rod(); wheel(); }
}
export function over(g, f, t, S) {
  const { at, w, h, phone, P, L, num, armed } = S, go = armed ? 0 : t, gold = '#ffe08a', e = f.end(go), p = at(e.x, e.y, e.z), a = f.lean(go), q = f.turn(go), m = [f.arm * Math.sin(a) * Math.cos(q), f.y + f.arm * Math.cos(a), -f.arm * Math.sin(a) * Math.sin(q)];
  if (!armed && go > 0.4) {
    // the way the free end has gone
    if (!S.flat && f.S > 0 && !f.falls) { const rg = []; for (let i = 0; i <= 80; i++) { const b = (i * TAU) / 80; rg.push(at(f.free * Math.cos(b), f.y, f.free * Math.sin(b))); } g.save(); g.globalAlpha = 0.45; g.setLineDash([3, 7]); stroke(g, rg, { color: 'rgba(255,255,255,0.5)', width: 1.4 }); g.restore(); }
    const pts = [], n = Math.ceil(go * 90), from = Math.max(0, go - (f.once || 9)); for (let i = 0; i <= n; i++) { const c = f.end(from + ((go - from) * i) / n); pts.push(at(c.x, c.y, c.z)); } if (!S.flat) stroke(g, pts, { color: P.disp, width: 4 });
    const c = at(...m), a0 = at(0, 0, 0), b0 = at(0, 1, 0), l = clamp((S.flat ? 0.24 : 0.42) * Math.abs(a0.y - b0.y), 40, 150); S.arrow(g, c.x, c.y, c.x, c.y + l, { color: S.FORCE, width: 4.5, head: 14 }); L.add('weight', c.x, c.y + l + 14, { color: S.FORCE, size: phone ? 13 : 15, weight: 700, align: 'center', pri: 7, maxPush: 26 });
    S.noteMover(g, p.x, p.y, 13, { strong: true }); { const sd = p.x > at(0, f.y, 0).x ? 1 : -1, up = sd > 0 ? -1 : 1, lx = p.x + sd * (sd > 0 ? 34 : 6), ly = p.y + up * (sd > 0 ? 40 : 84); g.save(); g.lineCap = 'round'; for (const [cc, W] of [['rgba(0,0,0,0.5)', 5], [gold, 2.2]]) { g.strokeStyle = cc; g.lineWidth = W; g.beginPath(); g.moveTo(p.x + sd * 5, p.y + up * 9); g.lineTo(lx - sd * 4, ly - up * 9); g.stroke(); } g.restore(); L.add('nobody holds this end', lx, ly, { color: gold, size: phone ? 14 : 17, weight: 800, align: sd > 0 ? 'left' : 'center', pri: 9, maxPush: 40 }); }
  }
  // two arrows laid end to end: the turning the wheel has, and the little the weight adds to it
  const W = phone ? 170 : 224, H = phone ? 170 : 190, x = S.cardX(W, 16), y = phone ? h - H - 48 : S.HUD[0].h - 8, cx = x + W / 2, cy = y + H * 0.51, r = Math.min(W * 0.27, H * 0.27);
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('From above', x + 14, y + 20);
  g.strokeStyle = 'rgba(255,255,255,0.28)'; g.setLineDash([2, 6]); g.lineWidth = 1.6; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); g.setLineDash([]); g.fillStyle = '#d8b878'; g.beginPath(); g.arc(cx, cy, 4.5, 0, TAU); g.fill();
  const ex = cx + r * Math.sin(a) * Math.cos(q), ey = cy - r * Math.sin(a) * Math.sin(q); if (f.S > 0) { S.arrow(g, cx, cy, ex, ey, { color: '#ffc64a', width: 4.5, head: 12 }); const u = r * 0.52; S.arrow(g, ex, ey, ex - u * Math.sin(q), ey - u * Math.cos(q), { color: P.vel, width: 3.6, head: 11 }); } else { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex, ey, 5, 0, TAU); g.fill(); }
  g.font = `600 13px ${S.FONT}`; if (f.S > 0) { g.fillStyle = '#ffc64a'; g.fillText('its spin', x + 14, y + H - (phone ? 32 : 14)); g.fillStyle = P.vel; g.textAlign = phone ? 'left' : 'right'; g.fillText('what the weight adds', phone ? x + 14 : x + W - 12, y + H - 14); } else { g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillText('no spin to turn', x + 14, y + H - 14); } g.restore(); L.reserve({ x, y, w: W, h: H });
  if (f.S > 0 && !armed) {
    // which way it spins, drawn on the tyre, and how fast
    const txt = `${num(f.w / TAU, 1, { trim: true })} turns a second`, o2 = { color: '#ffffff', size: phone ? 13 : 15, weight: 700, align: 'center', pri: 8, maxPush: 30 };
    if (S.flat) L.add(txt, at(0, 0, 0).x, at(0, 2.02, 0).y, o2); else {
      const ax = [e.x - m[0], e.y - m[1], e.z - m[2]], n = Math.hypot(...ax) || 1, [i, j, k] = ax.map((v) => v / n), hl = Math.hypot(i, k) || 1, U = [-k / hl, 0, i / hl], V = [U[1] * k - U[2] * j, U[2] * i - U[0] * k, U[0] * j - U[1] * i], R = 0.375, pts = [];
      for (let u = 0; u <= 24; u++) { const b = 0.35 + (2.45 * u) / 24, cb = -Math.cos(b) * R, sb = Math.sin(b) * R; pts.push(at(m[0] + U[0] * cb + V[0] * sb, m[1] + U[1] * cb + V[1] * sb, m[2] + U[2] * cb + V[2] * sb)); }
      stroke(g, pts.slice(0, -3), { color: 'rgba(0,0,0,0.45)', width: 8 }); stroke(g, pts.slice(0, -4), { color: '#ffc64a', width: 5 }); const z = pts[24], y0 = pts[19]; S.arrow(g, y0.x, y0.y, z.x, z.y, { color: '#ffc64a', width: 5, head: 15 }); const top = pts.reduce((p, q) => (q.y < p.y ? q : p)); L.add(txt, top.x, top.y - 16, o2);
    }
  }
}
