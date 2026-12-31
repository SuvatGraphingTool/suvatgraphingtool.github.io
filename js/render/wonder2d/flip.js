import { TAU, smooth, yard, person2d } from './parts.js';

/* ── the racket that turns itself over ─────────────────────────────────── */
export const box = (f) => ({ x0: -1.7, x1: 3.3, y0: -0.05, y1: f.topY + 0.45 });
const spun = ([w, x, y, z], [a, b, c]) => { const p = 2 * (y * c - z * b), q = 2 * (z * a - x * c), r = 2 * (x * b - y * a); return [a + w * p + y * r - z * q, b + w * q + z * p - x * r, c + w * r + x * q - y * p]; };
export function flat(g, f, t, S) {
  yard(g, S, 'farm'); const { X, Y, k, armed } = S, go = armed ? 0 : t, over = f.tMax - f.wait, y = f.y(go) - (go < f.wait ? 0.16 * Math.sin((Math.PI * go) / f.wait) : 0), away = smooth(go, f.wait, f.wait + 0.35), near = smooth(go, f.tMax - 0.75, f.tMax - 0.05);
  // (seen a little from above, so that the side that is up can be told)
  const E = 0.42, bat = (Q, x, y, a) => {
    const put = (v) => { const [p, q, r] = spun(Q, v); return [X(x + p), Y(y + r * Math.cos(E) + q * Math.sin(E))]; }, up = spun(Q, [0, 0, 1]), sees = up[2] * Math.sin(E) - up[1] * Math.cos(E) > 0; g.save(); g.globalAlpha = a;
    g.lineCap = 'round'; g.strokeStyle = '#17181b'; g.lineWidth = Math.max(5, 0.034 * k); g.beginPath(); g.moveTo(...put([-0.335, 0, 0])); g.lineTo(...put([-0.10, 0, 0])); g.stroke(); g.strokeStyle = '#f2efe8'; g.lineWidth = Math.max(3, 0.020 * k); g.beginPath(); g.moveTo(...put([-0.10, 0, 0])); g.lineTo(...put([0.02, 0, 0])); g.stroke();
    g.beginPath(); for (let i = 0; i <= 48; i++) { const q = (i * TAU) / 48; g.lineTo(...put([0.175 + 0.168 * Math.cos(q), 0.128 * Math.sin(q), 0])); } g.closePath(); g.fillStyle = sees ? '#e2331f' : '#1668d8'; g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1; for (let i = -3; i <= 3; i++) { const e = i / 4, d = Math.sqrt(1 - e * e); g.beginPath(); g.moveTo(...put([0.175 + 0.168 * e, -0.128 * d, 0])); g.lineTo(...put([0.175 + 0.168 * e, 0.128 * d, 0])); g.moveTo(...put([0.175 - 0.168 * d, 0.128 * e, 0])); g.lineTo(...put([0.175 + 0.168 * d, 0.128 * e, 0])); g.stroke(); } g.restore(); };
  const D = f.D, Q = f.quat(go), h = spun(Q, [-0.27, 0, 0]);
  person2d(g, S, { hip: [-0.86, 0.90], neck: [-0.84, 1.46], head: [-0.80, 1.64], handN: [h[0] * (1 - away) - 0.34 * away, (y + h[2] * Math.cos(E) + h[1] * Math.sin(E)) * (1 - away) + 1.02 * away], handF: [-0.46, 1.08], footN: [-0.72, 0], footF: [-0.98, 0] }, { top: '#d99a2e', hair: '#5a3820', skin: '#e2ab8c' });
  person2d(g, S, { hip: [D + 0.90, 0.90], neck: [D + 0.86, 1.46], head: [D + 0.81, 1.64], handN: [D + 0.48 - 0.16 * near, 1.12 + 0.06 * near], handF: [D + 0.50 - 0.16 * near, 1.16 + 0.04 * near], footN: [D + 0.78, 0], footF: [D + 1.04, 0] }, { dir: -1 });
  for (const a of [0, 0.17, 0.34, 0.50, 0.66, 0.83]) { const w = f.wait + a * over; if (!armed && go > w + 0.10 * over) bat(f.quat(w), f.x(w), f.y(w), 0.55); }
  bat(Q, f.x(go), y, 1);
}
export function over(g, f, t, S) {
  const { at, w, h, phone, L, num, armed } = S, go = armed ? 0 : t, y = f.y(go), spot = (x, q) => { if (S.flat) return at(x, q, 0); const z = 0.42 - x * Math.sin(0.50); return at(-0.80 + x * Math.cos(0.50), q, z); }, c = spot(f.x(go) + 0.12, y), up = f.over(go) < 90;
  // the three ways to spin it: the two that are steady, and the one between them that is not
  const W = phone ? 172 : 232, H = phone ? 132 : 150, x = S.cardX(W), yy = phone ? h - H - 48 : 92, rows = [['about the handle', 'steady', 1], ['end over end', 'never steady', 2], ['flat, like a plate', 'steady', 3]];
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, yy, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('Three ways to spin it', x + 14, yy + 20);
  rows.forEach(([a, b, k], i) => { const Y = yy + 46 + i * (phone ? 32 : 36), on = k === f.axis; if (on) { g.fillStyle = 'rgba(255,255,255,0.13)'; g.beginPath(); g.roundRect(x + 7, Y - 15, W - 14, 30, 8); g.fill(); } g.font = `${on ? 700 : 600} 13px ${S.FONT}`; g.textAlign = 'left'; g.fillStyle = on ? '#ffffff' : 'rgba(255,255,255,0.66)'; g.fillText(a, x + 14, Y); g.textAlign = 'right'; g.fillStyle = k === 2 ? '#ff8f6b' : '#7fe0c8'; g.globalAlpha = on ? 1 : 0.75; if (!phone) g.fillText(b, x + W - 14, Y); else { g.beginPath(); g.arc(x + W - 18, Y, 5, 0, TAU); g.fill(); } g.globalAlpha = 1; });
  g.restore(); L.reserve({ x, y: yy, w: W, h: H });
  // its way over, drawn; and which side is up, at the start, now, and at the end
  if (!armed && go > f.wait) { g.save(); g.lineCap = 'round'; g.setLineDash([]); for (const [cc, lw] of [['rgba(0,0,0,0.35)', 5], [S.P.disp, 2.2]]) { g.strokeStyle = cc; g.lineWidth = lw; g.beginPath(); for (let i = 0, e = Math.min(go, f.tMax); i <= 50; i++) { const q = f.wait + ((e - f.wait) * i) / 50, p = spot(f.x(q), f.y(q)); g.lineTo(p.x, p.y); } g.stroke(); } g.restore(); }
  const RED = '#ff8b78', BLUE = '#7db4ff', size = phone ? 15 : 19, start = spot(0.14, f.y0), tag = (txt, p, col) => L.add(txt, p.x, p.y + (phone ? 30 : 38), { color: col, size, weight: 800, align: 'center', pri: 9, maxPush: 30 });
  if (start.seen && (armed || S.done || go < f.wait + 0.6)) tag('red side up', armed ? spot(0.14, y) : start, RED);
  if (S.done && c.seen) tag(up ? 'red side up' : 'blue side up', c, up ? RED : BLUE); else if (!armed && go > f.wait && c.seen) { S.noteMover(g, c.x, c.y, 12, { strong: true }); if (f.rolls && f.over(go) > 25 && f.over(go) < 150) L.add('rolling over', c.x, c.y - 34, { color: '#ffe08a', size: phone ? 14 : 17, weight: 800, align: 'center', pri: 9, maxPush: 30 }); }
  const sl = f.slow(go); if (!armed && !S.done && sl > 1.1) L.add(`slowed ${num(sl, 0)} times`, w / 2, phone ? 150 : h - 40, { color: '#e6e6ea', size: 14, weight: 700, align: 'center', pri: 7, maxPush: 40 });
}
