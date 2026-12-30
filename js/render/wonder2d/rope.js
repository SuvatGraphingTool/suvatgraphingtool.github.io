import { TAU, clamp, smooth, yard, person2d } from './parts.js';

/* ── one hand holds a piano ────────────────────────────────────────────── */
const PX = -1.75, DX = 0.92, DY = 1.15, R = 0.154, MAT = 0.31;
export const box = () => ({ x0: -2.9, x1: 2.9, y0: -0.05, y1: 3.75 });
export function flat(g, f, t, S) {
  yard(g, S, 'stores'); const { X, Y, k, armed } = S, go = armed ? 0 : t, y = MAT + f.y(go), rr = (x, y1, w, h, c, r = 4) => { g.fillStyle = c; g.beginPath(); g.roundRect(X(x), Y(y1), w * k, h * k, r); g.fill(); };
  const path = (P, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.stroke(); }, rope = '#d9b27a';
  rr(PX - 1.02, MAT, 2.04, MAT, '#23508f', 8);
  path([[PX - 0.5, y + 1.2], [PX, y + 2.05], [PX + 0.5, y + 1.2]], '#e8a92c', 5); path([[PX, y + 2.05], [PX, 9]], rope, 5); path([[DX - R, 9], [DX - R, DY]], rope, 5);
  // the piano, from the front
  rr(PX - 0.74, y + 1.21, 1.48, 1.15, '#121214', 5); rr(PX - 0.60, y + 1.13, 1.20, 0.30, '#1f1f24'); rr(PX - 0.76, y + 1.235, 1.52, 0.04, '#26262c', 3); rr(PX - 0.68, y + 0.74, 1.36, 0.11, '#f4efe2', 2); for (let i = 0; i < 36; i++) if (![2, 6].includes(i % 7)) { g.fillStyle = '#121214'; g.fillRect(X(PX - 0.665 + i * 0.0374), Y(y + 0.74), 0.018 * k, 0.065 * k); } rr(PX - 0.64, y + 0.56, 1.28, 0.44, '#1c1c21'); for (const x of [-0.70, 0.62]) rr(PX + x, y + 0.08, 0.08, 0.08, '#d7a44c', 2);
  // the post, end on, and the rope round it: a ring for every turn
  path([[DX, DY], [DX - 0.34, 0.03]], '#8a5a30', 12); path([[DX, DY], [DX + 0.34, 0.03]], '#8a5a30', 12); g.fillStyle = '#b07a44'; g.beginPath(); g.arc(X(DX), Y(DY), 0.142 * k, 0, TAU); g.fill(); g.strokeStyle = '#7a4c26'; g.lineWidth = 1.5; for (const q of [0.1, 0.06]) { g.beginPath(); g.arc(X(DX), Y(DY), q * k, 0, TAU); g.stroke(); }
  const P = []; for (let i = 0, A = f.angle; i <= 40 * (f.turns + 1); i++) { const b = (A * i) / (40 * (f.turns + 1)), q = Math.PI + b, d = R + 0.030 * (f.turns - b / TAU); P.push([DX + d * Math.cos(q), DY + d * Math.sin(q)]); } P.unshift([DX - R - 0.03 * f.turns, DY + 0.5], [DX - R - 0.03 * f.turns, DY + 0.2]);
  const lost = f.holds ? 0 : smooth(go, f.a > 3 ? f.free + 0.1 : f.land, (f.a > 3 ? f.free : f.land) + 0.35); path([...P, lost > 0.4 ? [1.35, 0.05] : [1.56, 1.02]], rope, 5);
  const up = smooth(go, 0.02, 0.3), th = 0.42 - 0.84 * up; path([[1.62, 0.3], [1.62, 0.02]], '#2a3036', 14); path([[1.62, 0.32], [1.62 + Math.sin(th) * 0.6, 0.32 + Math.cos(th) * 0.6]], '#c6ccd2', 5); path([[1.62 + Math.sin(th) * 0.55, 0.32 + Math.cos(th) * 0.55], [1.62 + Math.sin(th) * 0.72, 0.32 + Math.cos(th) * 0.72]], '#b92e22', 9);
  const rest = smooth(go, 0.9, 1.7), tip = [1.62 + Math.sin(th) * 0.7, 0.32 + Math.cos(th) * 0.7]; person2d(g, S, { hip: [2.12, 0.90], neck: [2.10, 1.46], head: [2.06, 1.64], handF: lost > 0.4 ? [1.75, 1.5] : [1.56, 1.02], handN: [tip[0] + (2.02 - tip[0]) * rest, tip[1] + (0.98 - tip[1]) * rest], footN: [2.02, 0], footF: [2.28, 0] }, { dir: -1 });
}
export const grip = () => ({ x: 1.56, y: 1.02, z: 0 });
/* Taken round the post, the rope gains a turn each time it comes about (anticlockwise), and loses one the other way. */
const wind = { last: null, sum: 0, from: 0, at: 0 };
export function drag(p, f) {
  const n = Date.now(), a = Math.atan2(p.y - DY, p.x - DX); if (n - wind.at > 400 || wind.last == null) { wind.last = a; wind.sum = 0; wind.from = f.turns; } wind.at = n;
  let d = a - wind.last; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; wind.sum += d; wind.last = a; return clamp(Math.round(wind.from + wind.sum / TAU), 0, 6);
}
export function over(g, f, t, S) {
  const { at, w, phone, P, L, num, T, armed } = S, on = armed ? 0 : clamp((t - 0.25) / (f.free - 0.25), 0, 1), gone = !armed && t >= f.land, y = MAT + f.y(armed ? 0 : t);
  const N1 = (x) => T`${num(x, x < 10 ? 1 : 0)} [N]`;
  // the two pulls, where they are: the piano's, down; the hand's, along the rope
  const a = at(PX + 0.95, y + 1.0, 0), b = at(PX + 0.95, y + 0.25, 0); if (on > 0 && !gone && a.seen) { S.arrow(g, a.x, a.y, a.x, a.y + (b.y - a.y) * on, { color: '#ffe08a', width: 4, head: 13 }); L.add(`weight ${N1(f.W)}`, a.x + 12, (a.y + b.y) / 2, { color: '#ffffff', size: phone ? 14 : 17, weight: 800, align: 'left', pri: 9, maxPush: 20 }); }
  const h = S.flat ? at(1.52, 1.02, 0) : at(DX + 0.60 * 0.652, 1.02, -0.60 * 0.758); if (on > 0 && !gone && h.seen) { const F = f.holds ? f.left : 200, l = Math.max(13, ((b.y - a.y) * F) / f.W); S.arrow(g, h.x, h.y + 12, h.x, h.y + 12 + l * on, { color: '#ffe08a', width: 4, head: 11 }); } if (on > 0 && !gone && h.seen) L.add(`your hand ${N1(f.holds ? f.left : 200)}`, h.x + (h.y - at(DX, 0, 0).y) * -0.18, h.y + (at(DX, 1.96, 0).y - at(DX, 1.02, 0).y), { color: '#ffffff', size: phone ? 15 : 19, weight: 800, align: 'center', pri: 9, maxPush: 26 });
  if (armed) { const q = at(DX, DY + 0.30, 0); L.add(f.turns === 1 ? '1 turn' : `${f.turns} turns`, q.x + 34, q.y - 6, { color: '#ffffff', size: 15, weight: 800, align: 'left', pri: 8, maxPush: 20 }); }
  // the pull as it goes round, turn by turn
  const rows = f.steps, W = phone ? 226 : 250, rh = phone ? 21 : 25, H = 40 + rows.length * rh + 10, x = w - W - (phone ? 10 : 16), y0 = phone ? S.h - H - 48 : 92, bx = x + 104, bw = W - 104 - 66;
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y0, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('The pull it takes to hold it', x + 14, y0 + 20);
  rows.forEach((r, i) => { const yy = y0 + 40 + rh * (i + 0.5), hot = r.hand, v = r.v; g.font = `${hot ? 800 : 600} 13px ${S.FONT}`; g.fillStyle = hot ? '#ffe08a' : 'rgba(255,255,255,0.86)'; g.fillText(r.name, x + 14, yy); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(bx, yy - 5, bw, 10); g.fillStyle = hot ? '#ffe08a' : P.vel; g.fillRect(bx, yy - 5, Math.max(1.5, (bw * v) / f.W) * (armed ? 1 : 1), 10); g.textAlign = 'right'; g.fillStyle = hot ? '#ffe08a' : '#ffffff'; g.fillText(N1(v), x + W - 12, yy); g.textAlign = 'left'; });
  g.restore(); L.reserve({ x, y: y0, w: W, h: H });
}
