import { TAU, clamp, smooth, yard, person2d } from './parts.js';

/* ── one hand holds a piano ────────────────────────────────────────────── */
// Where everything is: the piano hangs from a block, and its rope runs down from the block in one straight line, past the bollard, to the hand.
export const ROPE_PLAN = (() => {
  const PX = -1.95, DX = 0.80, DY = 1.45, r = 0.019, RAD = 0.142 + r, UP = 3.96, BEAM = 6.33, MAT = 0.31, q = Math.atan2(UP - DY, DX - PX - 0.14) - Math.asin((RAD - 0.14) / Math.hypot(UP - DY, DX - PX - 0.14)), ux = Math.cos(q), uy = -Math.sin(q), AT = Math.atan2(-ux, uy), TX = DX + RAD * uy, TY = DY - RAD * ux, l = 0.56;
  return { PX, DX, DY, r, RAD, UP, BEAM, MAT, ux, uy, AT, TX, TY, HX: TX + ux * l, HY: TY + uy * l };
})();
const { PX, DX, DY, UP, MAT, ux, uy, AT, TX, TY, HX, HY } = ROPE_PLAN, R = 0.154;
export const box = () => ({ x0: -2.9, x1: 2.9, y0: -0.05, y1: 3.75 });
export function flat(g, f, t, S) {
  yard(g, S, 'stores'); const { X, Y, k, armed } = S, go = armed ? 0 : t, y = MAT + f.y(go), rr = (x, y1, w, h, c, r = 4) => { g.fillStyle = c; g.beginPath(); g.roundRect(X(x), Y(y1), w * k, h * k, r); g.fill(); };
  const path = (P, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.stroke(); }, rope = '#d9b27a';
  rr(PX - 1.02, MAT, 2.04, MAT, '#23508f', 8);
  const topX = PX + 0.14, tx = topX - 0.14 * uy, ty = UP + 0.14 * ux;
  path([[PX - 0.5, y + 1.2], [PX, y + 2.05], [PX + 0.5, y + 1.2]], '#e8a92c', 5); path([[PX, y + 2.05], [PX, UP]], rope, 5); path([[topX, UP], [topX, 9]], '#4b5258', 5); path([[tx, ty], [TX, TY]], rope, 5); g.fillStyle = '#c89a4a'; g.beginPath(); g.arc(X(topX), Y(UP), 0.13 * k, 0, TAU); g.fill(); g.fillStyle = '#23272c'; g.beginPath(); g.arc(X(topX), Y(UP), 0.08 * k, 0, TAU); g.fill();
  // the piano, from the front
  rr(PX - 0.74, y + 1.21, 1.48, 1.15, '#121214', 5); rr(PX - 0.60, y + 1.13, 1.20, 0.30, '#1f1f24'); rr(PX - 0.76, y + 1.235, 1.52, 0.04, '#26262c', 3); rr(PX - 0.68, y + 0.74, 1.36, 0.11, '#f4efe2', 2); for (let i = 0; i < 36; i++) if (![2, 6].includes(i % 7)) { g.fillStyle = '#121214'; g.fillRect(X(PX - 0.665 + i * 0.0374), Y(y + 0.74), 0.018 * k, 0.065 * k); } rr(PX - 0.64, y + 0.56, 1.28, 0.44, '#1c1c21'); for (const x of [-0.70, 0.62]) rr(PX + x, y + 0.08, 0.08, 0.08, '#d7a44c', 2);
  // the post, end on, and the rope round it: a ring for every turn
  rr(DX - 0.31, DY + 0.33, 0.62, DY + 0.33, '#a9a59c', 5); rr(DX - 0.42, 0.10, 0.84, 0.10, '#918d84', 4); g.fillStyle = '#3a4148'; g.beginPath(); g.arc(X(DX), Y(DY), 0.25 * k, 0, TAU); g.fill(); g.fillStyle = '#c6ccd2'; for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * TAU) / 8; g.beginPath(); g.arc(X(DX + 0.205 * Math.cos(a)), Y(DY + 0.205 * Math.sin(a)), 0.018 * k, 0, TAU); g.fill(); } g.fillStyle = '#23272c'; g.beginPath(); g.arc(X(DX), Y(DY), 0.142 * k, 0, TAU); g.fill();
  const P = []; if (f.turns) for (let i = 0, n = 40 * f.turns; i <= n; i++) { const b = (f.angle * i) / n, a = AT + b, d = R + 0.026 * Math.sin((Math.PI * i) / n) * f.turns * 0.5 + 0.020 * (b / TAU) * (1 - i / n); P.push([DX + d * Math.cos(a), DY + d * Math.sin(a)]); }
  const lost = f.holds ? 0 : smooth(go, f.a > 3 ? f.free + 0.1 : f.land, (f.a > 3 ? f.free : f.land) + 0.35), hx = HX + 0.02, hy = HY; path([[TX, TY], ...P, [TX, TY], lost > 0.4 ? [HX - 0.18, 0.05] : [hx, hy]], rope, 5); if (lost < 0.4) path([[hx, hy], [hx + 0.10, 0.35], [hx + 0.30, 0.03]], rope, 4);
  const LX = HX + 0.22, up = smooth(go, 0.02, 0.3), th = 0.42 - 0.84 * up; path([[LX, 0.3], [LX, 0.02]], '#2a3036', 14); path([[LX, 0.32], [LX + Math.sin(th) * 0.6, 0.32 + Math.cos(th) * 0.6]], '#c6ccd2', 5); path([[LX + Math.sin(th) * 0.55, 0.32 + Math.cos(th) * 0.55], [LX + Math.sin(th) * 0.72, 0.32 + Math.cos(th) * 0.72]], '#b92e22', 9);
  const rest = smooth(go, 0.9, 1.7), tip = [LX + Math.sin(th) * 0.7, 0.32 + Math.cos(th) * 0.7]; person2d(g, S, { hip: [HX + 0.56, 0.90], neck: [HX + 0.54, 1.46], head: [HX + 0.50, 1.64], handF: lost > 0.4 ? [HX + 0.20, 1.5] : [hx, hy], handN: [tip[0] + (HX + 0.46 - tip[0]) * rest, tip[1] + (0.98 - tip[1]) * rest], footN: [HX + 0.46, 0], footF: [HX + 0.72, 0] }, { dir: -1 });
}
export const grip = () => ({ x: HX, y: HY, z: 0 });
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
  const a = at(PX + 0.95, y + 1.0, S.flat ? 0 : 0.55), b = at(PX + 0.95, y + 0.25, S.flat ? 0 : 0.55); if (on > 0 && !gone && a.seen) { S.arrow(g, a.x, a.y, a.x, a.y + (b.y - a.y) * on, { color: S.FORCE, width: 4, head: 13 }); L.add(`weight ${N1(f.W)}`, a.x + 12, (a.y + b.y) / 2, { color: S.FORCE, size: phone ? 14 : 17, weight: 800, align: 'left', pri: 9, maxPush: 20 }); }
  const cy = Math.cos(0.62), sy = Math.sin(0.62), h = S.flat ? at(HX, HY, 0) : at(DX + (HX - DX) * cy, HY, -(HX - DX) * sy); if (on > 0 && !gone && h.seen) { const e = S.flat ? at(HX + ux, HY + uy, 0) : at(DX + (HX + ux - DX) * cy, HY + uy, -(HX + ux - DX) * sy), m = Math.hypot(e.x - h.x, e.y - h.y) || 1, l = phone ? 40 : 54; S.arrow(g, h.x, h.y, h.x + ((e.x - h.x) / m) * l * on, h.y + ((e.y - h.y) / m) * l * on, { color: S.FORCE, width: 5, head: 16 }); } if (on > 0 && !gone && h.seen) L.add(`your hand ${N1(f.holds ? f.left : 200)}`, h.x, at(DX, 2.06, 0).y, { color: S.FORCE, size: phone ? 15 : 19, weight: 800, align: 'center', pri: 9, maxPush: 26 });
  if (armed) { const q = at(DX, DY + 0.30, 0); L.add(f.turns === 1 ? '1 turn' : `${f.turns} turns`, q.x + 34, q.y - 6, { color: '#ffffff', size: 15, weight: 800, align: 'left', pri: 8, maxPush: 20 }); }
  // the pull as it goes round, turn by turn
  const rows = f.steps, W = phone ? 226 : 250, rh = phone ? 21 : 25, H = 40 + rows.length * rh + 10, x = S.cardX(W), y0 = phone ? S.h - H - 48 : 92, bx = x + 104, bw = W - 104 - 66;
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y0, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('The pull it takes to hold it', x + 14, y0 + 20);
  rows.forEach((r, i) => { const yy = y0 + 40 + rh * (i + 0.5), hot = r.hand, v = r.v; g.font = `${hot ? 800 : 600} 13px ${S.FONT}`; g.fillStyle = hot ? '#ffe08a' : 'rgba(255,255,255,0.86)'; g.fillText(r.name, x + 14, yy); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(bx, yy - 5, bw, 10); g.fillStyle = hot ? '#ffe08a' : P.vel; g.fillRect(bx, yy - 5, Math.max(1.5, (bw * v) / f.W) * (armed ? 1 : 1), 10); g.textAlign = 'right'; g.fillStyle = hot ? '#ffe08a' : '#ffffff'; g.fillText(N1(v), x + W - 12, yy); g.textAlign = 'left'; });
  g.restore(); L.reserve({ x, y: y0, w: W, h: H });
  if (!phone && f.turns && S.h > 470) closeUp(g, f, S, x, y0 + H + 10, W);
}
/** The post close up, its rope laid out along it: each turn numbered, and as thick as the pull left in it. */
function closeUp(g, f, S, x, y, W) {
  const n = f.turns, H = 128, cy = y + 72, h = 58, x0 = x + 22, x1 = x + W - 22, gap = Math.min(54, (x1 - x0 - 44) / n), a = (x0 + x1) / 2 - (gap * n) / 2, share = f.steps.map((r) => Math.sqrt(r.v / f.W)), thick = (i) => 5 + 9 * (share[Math.min(i, share.length - 1)] || 0);
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y, W, H, 12); g.fill(); g.stroke();
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('The post, close up', x + 14, y + 19);
  const s = g.createLinearGradient(0, cy - h / 2, 0, cy + h / 2); s.addColorStop(0, '#6a737c'); s.addColorStop(0.35, '#8c96a0'); s.addColorStop(1, '#2b3138'); g.fillStyle = s; g.beginPath(); g.roundRect(x0, cy - h / 2, x1 - x0, h, 8); g.fill();
  g.lineCap = 'round'; const line = (P, w) => { for (const [c, q] of [['rgba(0,0,0,0.55)', w + 4], ['#e2b877', w]]) { g.strokeStyle = c; g.lineWidth = q; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); } };
  line([[a, y + 34], [a, cy - h / 2 + 2]], thick(0)); for (let i = 0; i < n; i++) line([[a + gap * i, cy - h / 2], [a + gap * (i + 0.5), cy + h / 2]], thick(i)); line([[a + gap * n, cy - h / 2], [a + gap * n, y + 34]], thick(n));
  g.textAlign = 'center'; g.font = `800 14px ${S.FONT}`; for (let i = 0; i < n; i++) { const bx = a + gap * (i + 0.25), by = cy; g.fillStyle = '#12161c'; g.beginPath(); g.arc(bx, by, 11, 0, TAU); g.fill(); g.strokeStyle = '#ffe08a'; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#ffffff'; g.fillText(String(i + 1), bx, by + 1); }
  g.font = `700 13px ${S.FONT}`; g.fillStyle = '#ffffff'; g.fillText('piano', Math.max(x + 34, a), y + H - 14); g.fillStyle = '#ffe08a'; g.fillText('hand', Math.min(x + W - 30, a + gap * n), y + H - 14); g.restore(); S.L.reserve({ x, y, w: W, h: H });
}
