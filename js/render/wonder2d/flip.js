import { TAU, smooth, yard, person2d } from './parts.js';

/* ── the racket that turns itself over ─────────────────────────────────── */
export const box = (f) => ({ x0: -1.7, x1: 1.7, y0: -0.05, y1: f.topY + 0.45 });
const spun = ([w, x, y, z], [a, b, c]) => { const p = 2 * (y * c - z * b), q = 2 * (z * a - x * c), r = 2 * (x * b - y * a); return [a + w * p + y * r - z * q, b + w * q + z * p - x * r, c + w * r + x * q - y * p]; };
export function flat(g, f, t, S) {
  yard(g, S, 'farm'); const { X, Y, k, armed } = S, go = armed ? 0 : t, y = f.y(go) - (go < f.wait ? 0.16 * Math.sin((Math.PI * go) / f.wait) : 0), Q = f.quat(go), away = smooth(go, f.wait, f.wait + 0.35) * (1 - smooth(go, f.tMax - 0.75, f.tMax - 0.05));
  // (seen a little from above, so that the side that is up can be told)
  const E = 0.42, put = (v) => { const [a, b, c] = spun(Q, v); return [X(a), Y(y + c * Math.cos(E) + b * Math.sin(E))]; }, up = spun(Q, [0, 0, 1]), sees = up[2] * Math.sin(E) - up[1] * Math.cos(E) > 0, h = spun(Q, [-0.27, 0, 0]);
  person2d(g, S, { hip: [-0.86, 0.90], neck: [-0.84, 1.46], head: [-0.80, 1.64], handN: [(h[0]) * (1 - away) - 0.40 * away, (y + h[2] * Math.cos(E) + h[1] * Math.sin(E)) * (1 - away) + 1.02 * away], handF: [-0.46, 1.08], footN: [-0.72, 0], footF: [-0.98, 0] }, { top: '#d99a2e', hair: '#5a3820', skin: '#e2ab8c' });
  g.lineCap = 'round'; g.strokeStyle = '#17181b'; g.lineWidth = Math.max(6, 0.034 * k); g.beginPath(); g.moveTo(...put([-0.335, 0, 0])); g.lineTo(...put([-0.10, 0, 0])); g.stroke(); g.strokeStyle = '#f2efe8'; g.lineWidth = Math.max(4, 0.020 * k); g.beginPath(); g.moveTo(...put([-0.10, 0, 0])); g.lineTo(...put([0.02, 0, 0])); g.stroke();
  g.beginPath(); for (let i = 0; i <= 48; i++) { const a = (i * TAU) / 48; g.lineTo(...put([0.175 + 0.168 * Math.cos(a), 0.128 * Math.sin(a), 0])); } g.closePath(); g.fillStyle = sees ? '#e2331f' : '#1668d8'; g.fill(); g.stroke();
}
export function over(g, f, t, S) {
  const { at, w, h, phone, L, num, armed } = S, go = armed ? 0 : t, y = f.y(go), c = at(0.12, y, 0), up = f.over(go) < 90;
  // the three ways to spin it: the two that are steady, and the one between them that is not
  const W = phone ? 172 : 232, H = phone ? 132 : 150, x = w - W - (phone ? 10 : 16), yy = phone ? h - H - 48 : 92, rows = [['about the handle', 'steady', 1], ['end over end', 'never steady', 2], ['flat, like a plate', 'steady', 3]];
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, yy, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('Three ways to spin it', x + 14, yy + 20);
  rows.forEach(([a, b, k], i) => { const Y = yy + 46 + i * (phone ? 32 : 36), on = k === f.axis; if (on) { g.fillStyle = 'rgba(255,255,255,0.13)'; g.beginPath(); g.roundRect(x + 7, Y - 15, W - 14, 30, 8); g.fill(); } g.font = `${on ? 700 : 600} 13px ${S.FONT}`; g.textAlign = 'left'; g.fillStyle = on ? '#ffffff' : 'rgba(255,255,255,0.66)'; g.fillText(a, x + 14, Y); g.textAlign = 'right'; g.fillStyle = k === 2 ? '#ff8f6b' : '#7fe0c8'; g.globalAlpha = on ? 1 : 0.75; if (!phone) g.fillText(b, x + W - 14, Y); else { g.beginPath(); g.arc(x + W - 18, Y, 5, 0, TAU); g.fill(); } g.globalAlpha = 1; });
  g.restore(); L.reserve({ x, y: yy, w: W, h: H });
  if (armed && c.seen) L.add('red side up', at(0.36, y, 0).x + 10, c.y - 6, { color: '#ff8b78', size: phone ? 15 : 19, weight: 800, align: phone ? 'center' : 'left', pri: 9, maxPush: 30 });
  if (S.done && f.rolls && !S.flat) { const q = at(0.16, f.y0 + 0.26, 0); L.add('it went up like this', q.x, q.y, { color: '#ff8b78', size: phone ? 14 : 16, weight: 700, align: 'center', pri: 8, maxPush: 30 }); }
  if (!armed && go > f.wait && c.seen) { S.noteMover(g, c.x, c.y, 12, { strong: true }); if (S.done || go < f.wait + 0.6) L.add(up ? 'red side up' : 'blue side up', c.x + (phone ? 0 : 0.30 * c.s), c.y + (phone ? 40 : -6), { color: up ? '#ff8b78' : '#7db4ff', size: phone ? 15 : 19, weight: 800, align: phone ? 'center' : 'left', pri: 9, maxPush: 30 }); else if (f.rolls && f.over(go) > 25 && f.over(go) < 150) L.add('rolling over', c.x + 0.30 * c.s, c.y - 6, { color: '#ffe08a', size: phone ? 14 : 17, weight: 800, align: 'left', pri: 9, maxPush: 30 }); }
  const sl = f.slow(go); if (!armed && !S.done && sl > 1.1) L.add(`slowed ${num(sl, 0)} times`, w / 2, phone ? 214 : h - 40, { color: '#e6e6ea', size: 14, weight: 700, align: 'center', pri: 7, maxPush: 40 });
}
