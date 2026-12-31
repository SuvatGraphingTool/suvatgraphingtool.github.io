import { TAU, smooth, yard, person2d } from './parts.js';

/* ── two blocks, one hit off its middle ────────────────────────────────── */
export const box = (f) => ({ x0: -1.7, x1: 2.0, y0: -0.05, y1: Math.max(2.5, f.base + f.top + 0.45) });
export function flat(g, f, t, S) {
  yard(g, S, 'stores'); const { X, Y, k, armed } = S, go = armed ? 0 : t, rect = (x, y, W, H, c, r = 3) => { g.fillStyle = c; g.beginPath(); g.roundRect(X(x), Y(y), W * k, H * k, r); g.fill(); };
  for (const x of f.X) { rect(x - 0.20, 0.03, 0.40, 0.03, '#2a3036'); rect(x - 0.028, 0.87, 0.056, 0.55, '#b9c0c7'); rect(x - 0.075, 0.34, 0.15, 0.31, '#b92e22', 5); rect(x - 0.036, 0.60, 0.072, 0.035, '#c9a24a'); rect(x - 0.21, 0.90, 0.42, 0.028, '#8a5a30'); g.strokeStyle = '#2a3036'; g.lineWidth = Math.max(2, 0.016 * k); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(x + s * 0.17), Y(0.03)); g.lineTo(X(x + s * 0.03), Y(0.575)); g.stroke(); } }
  const pull = smooth(go, 0.12, f.fire), th = 0.40 - 0.54 * pull, L = [0.88, 0.32], tip = [L[0] + Math.sin(th) * 0.70, L[1] + Math.cos(th) * 0.70]; rect(L[0] - 0.05, 0.34, 0.10, 0.34, '#2a3036'); g.lineCap = 'round'; g.strokeStyle = '#c6ccd2'; g.lineWidth = 5; g.beginPath(); g.moveTo(X(L[0]), Y(L[1])); g.lineTo(X(tip[0]), Y(tip[1])); g.stroke(); g.strokeStyle = '#b92e22'; g.lineWidth = 9; g.beginPath(); g.moveTo(X(L[0] + Math.sin(th) * 0.58), Y(L[1] + Math.cos(th) * 0.58)); g.lineTo(X(L[0] + Math.sin(th) * 0.74), Y(L[1] + Math.cos(th) * 0.74)); g.stroke();
  person2d(g, S, { hip: [1.36, 0.90], neck: [1.33, 1.46], head: [1.29, 1.64], handN: tip, handF: [1.22, 0.92], footN: [1.24, 0], footF: [1.48, 0] }, { dir: -1, top: '#c9553f', hair: '#33231a' });
  const one = (x, tt, a, al) => { g.save(); g.globalAlpha = al; g.translate(X(x), Y(f.base + f.rise(tt))); g.rotate(a); const w = f.w * k, h = f.h * k; g.fillStyle = '#d0a066'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 4); g.fill(); g.fillStyle = '#f0ede4'; g.fillRect(-w / 2, -h / 2, w * 0.135, h); g.fillStyle = '#b92e22'; g.fillRect(w / 2 - w * 0.135, -h / 2, w * 0.135, h); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 0.034 * k, 0, TAU); g.fill(); g.fillStyle = '#17181b'; g.beginPath(); g.arc(0, 0, 0.026 * k, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 0.010 * k, 0, TAU); g.fill(); g.restore(); };
  for (const u of [0.10, 0.27, 0.50]) { const tj = f.fire + u * (f.tMax - f.fire); if (go > f.fire && f.rise(go) - f.rise(tj) > 0.15) { one(f.X[0], tj, 0, 0.28); one(f.X[1] + f.off, tj, f.turn(tj), 0.28); } }
  one(f.X[0], go, 0, 1); one(f.X[1] + f.off, go, f.turn(go), 1);
}
export function over(g, f, t, S) {
  const { at, w, h, phone, P, L, num, T, armed } = S, go = armed ? 0 : t, gold = '#ffe08a', y = f.base + f.rise(go), xs = [f.X[0], f.X[1] + f.off], q = xs.map((x) => at(x, y, S.flat ? 0 : 0.06)), z = S.flat ? 0 : 0.10;
  const dash = (a, b, c, W = 2.4) => { g.save(); g.setLineDash([4, 7]); g.lineCap = 'round'; for (const [cc, lw] of [['rgba(0,0,0,0.4)', W + 2.6], [c, W]]) { g.strokeStyle = cc; g.lineWidth = lw; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } g.restore(); };
  if (armed) {
    // where each gun points, and how far that is from the block's middle
    for (const x of f.X) dash(at(x, f.shelf - 0.02, z), at(x, f.base + 0.20, z), P.vel, 2.6);
    if (f.off > 0) { const a = at(f.X[1], f.base + 0.13, z), b = at(xs[1], f.base + 0.13, z); L.add(`${num(f.off * 100, 1, { trim: true })} cm off`, b.x + 10, a.y - 16, { color: '#ffffff', size: phone ? 13 : 16, weight: 800, align: 'left', pri: 9, maxPush: 26 }); }
    const a = at(f.X[0], f.base + 0.13, z); L.add('in the middle', a.x, a.y - 30, { color: '#ffffff', size: phone ? 13 : 16, weight: 800, align: 'center', pri: 8, maxPush: 26 });
  }
  if (go > f.fire) {
    // the way each middle has come
    for (const x of xs) { const a = at(x, f.base, z), b = at(x, y, z); g.save(); g.lineCap = 'round'; for (const [cc, lw] of [['rgba(0,0,0,0.35)', 6], [P.disp, 3]]) { g.strokeStyle = cc; g.lineWidth = lw; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } g.restore(); }
    // one line across the pair of them: level all the way up
    const a = at(xs[0] - 0.30, y, z), b = at(xs[1] + 0.30, y, z); if (!S.done) dash(a, b, 'rgba(255,255,255,0.75)', 1.8);
    if (S.done) { const p = at(xs[0] - 0.42, y, z), r = at(xs[1] + 0.34, y, z); dash(p, r, gold, 3); L.add(T`${num(f.top, 2)} [m]`, (q[0].x + q[1].x) / 2, p.y + (phone ? 16 : 22), { color: gold, size: phone ? 15 : 20, weight: 800, align: 'center', pri: 9, maxPush: 26 }); }
    const v = f.vy(go), l = 0.075 * v; if (l > 0.05) for (const x of xs) { const s = at(x, y + 0.02, z), e = at(x, y + 0.02 + l, z); S.arrow(g, s.x, s.y, e.x, e.y, { color: P.vel, width: 5, head: 15 }); }
    if (l > 0.05) xs.forEach((x, i) => { const e = at(x, y + 0.02 + l, z); if (!i || !phone) L.add(T`${num(v, 1)} [m s^-1]`, e.x + (i ? 14 : -14), e.y + 6, { color: '#ffffff', size: phone ? 13 : 16, weight: 800, align: i ? 'left' : 'right', pri: 8, maxPush: 30 }); });
    if (f.off > 0 && go > f.fire + 0.5) L.add(`${num(f.rev, 1)} turns a second`, phone ? (q[0].x + q[1].x) / 2 : q[1].x + 0.13 * q[1].s, S.done ? q[1].y + (phone ? 40 : 24) : q[1].y - (phone ? 0.36 : 0.17) * q[1].s, { color: '#ffffff', size: phone ? 13 : 15, weight: 700, align: phone ? 'center' : 'left', pri: 7, maxPush: 34 });
    q.forEach((c) => S.noteMover(g, c.x, c.y, 0.09 * c.s, { strong: true }));
  }
  // what each slug's energy turns into
  const W = phone ? 226 : 290, rowH = phone ? 22 : 29, H = 42 + rowH * 3, x = S.cardX(W), yy = phone ? h - H - 48 : 92, c1 = x + W - (phone ? 82 : 96), c2 = x + W - 14;
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, yy, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 ${phone ? 14 : 16}px ${S.FONT}`; g.fillText(T`${num(f.E, 0)} [J] ${''}`.trim() + ' each', x + 14, yy + 20); g.font = `600 ${phone ? 13 : 15}px ${S.FONT}`; g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillText('middle', c1, yy + 20); g.fillText(f.off > 0 ? `${num(f.off * 100, 1, { trim: true })} cm off` : 'middle', c2, yy + 20);
  f.share.forEach(([name, a, b], i) => { const Y = yy + 48 + i * rowH, on = i < 2; g.textAlign = 'left'; g.font = `600 ${phone ? 13 : 15}px ${S.FONT}`; g.fillStyle = on ? '#ffffff' : 'rgba(255,255,255,0.7)'; g.fillText(name, x + 14, Y); g.textAlign = 'right'; g.font = `${on ? 800 : 600} ${phone ? 13 : 15}px ${S.FONT}`; g.fillStyle = i === 0 ? gold : on ? '#ffffff' : 'rgba(255,255,255,0.7)'; if (go > f.fire) { g.globalAlpha = smooth(go, f.fire, f.fire + 0.3); g.fillText(T`${num(a, 1)} [J]`, c1, Y); g.fillText(T`${num(b, 1)} [J]`, c2, Y); g.globalAlpha = 1; } else { g.fillText('?', c1, Y); g.fillText('?', c2, Y); } });
  g.restore(); L.reserve({ x, y: yy, w: W, h: H });
  const sl = f.slow(go); if (!armed && !S.done && sl > 1.1) L.add(`slowed ${num(sl, 0)} times`, w / 2, phone ? 150 : 92, { color: '#e6e6ea', size: 14, weight: 700, align: 'center', pri: 7, maxPush: 40 });
}
