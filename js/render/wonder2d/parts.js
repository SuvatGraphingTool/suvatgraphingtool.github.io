// parts.js — pieces of what is said over an experiment beyond SUVAT and of its
// flat view. Each experiment's own is beside this: `over` is laid over the 3D and the flat view alike, `flat` is the flat view
// itself, from the side at one true scale, and `box` the piece of the scene it shows, in metres.
// Positions and numbers are the engine's; nothing is worked out here but where a line goes on the screen.
import { stroke } from '../util.js';

export { stroke };
export const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (x, a = 0, b = 1) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

/* ── pieces both views use ─────────────────────────────────────────────── */
/** Energy, as two bars that fill one another: { rows: [[name, value(t), colour]], all }. */
export function energy(g, f, t, S) {
  const { w, h, phone, P, num } = S, W = phone ? 168 : 214, x = w - W - (phone ? 10 : 16), y = phone ? h - 176 : 92, E = f.energy, cols = [P.disp, P.vel], rowH = 34, H = 42 + E.rows.length * rowH + 12;
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y, W, H, 12); g.fill(); g.stroke();
  g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('Energy', x + 14, y + 20); g.textAlign = 'right'; g.font = `600 13px ${S.FONT}`; g.fillStyle = 'rgba(255,255,255,0.72)'; g.fillText(`${num(E.all, 0)} J in all`, x + W - 14, y + 20); g.textAlign = 'left';
  // one bar, the whole of the energy: how much of it is height, how much is motion
  const bx = x + 14, bw = W - 28, by = y + 36; let at = bx; g.save(); g.beginPath(); g.roundRect(bx, by, bw, 14, 7); g.clip(); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(bx, by, bw, 14);
  E.rows.forEach(([, v], i) => { const d = (bw * clamp(v(t), 0, E.all)) / E.all; g.fillStyle = cols[i]; g.fillRect(at, by, d + 0.5, 14); at += d; }); g.restore();
  E.rows.forEach(([name, v], i) => { const yy = y + 68 + i * 24; g.fillStyle = cols[i]; g.beginPath(); g.arc(bx + 5, yy, 5, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.font = `600 13px ${S.FONT}`; g.fillText(name, bx + 17, yy + 0.5); g.textAlign = 'right'; g.font = `700 14px ${S.FONT}`; g.fillText(`${num(v(t), 0)} J`, x + W - 14, yy + 0.5); g.textAlign = 'left'; });
  g.restore(); S.L.reserve({ x, y, w: W, h: H });
}
const line = (S, pts) => { const q = pts.map((p) => S.at(...p)); return q.every((p) => p.s > 0) ? q : null; };
export function dashed(g, S, a, b, color, width = 2) { const q = line(S, [a, b]); if (q) { g.save(); g.lineCap = 'round'; g.setLineDash([2, 7]); g.lineWidth = width + 2; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.moveTo(q[0].x, q[0].y); g.lineTo(q[1].x, q[1].y); g.stroke(); g.lineWidth = width; g.strokeStyle = color; g.beginPath(); g.moveTo(q[0].x, q[0].y); g.lineTo(q[1].x, q[1].y); g.stroke(); g.restore(); } return q; }

/* ── the yard, flat: the warehouse, the quay or the farm behind what is done ───────────── */
export function yard(g, { X, Y, k, w, h }, side) {
  const gy = Y(0), rect = (x, y, W, H, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(X(x), Y(y), W * k, H * k, r); g.fill(); }, xa = -(X(0) / k) - 0.2, xb = (w - X(0)) / k + 0.2, sky = g.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#5f97cf'); sky.addColorStop(1, '#cfe2ea'); g.fillStyle = sky; g.fillRect(0, 0, w, gy);
  const cloud = (x, y, s) => { g.fillStyle = 'rgba(255,255,255,0.8)'; for (const [a, b, r] of [[0, 0, 0.34], [0.36, 0.05, 0.42], [0.78, 0, 0.30], [0.4, -0.12, 0.34]]) { g.beginPath(); g.ellipse(X(x + a * s), Y(y + b * s), r * s * k * 1.3, r * s * k * 0.62, 0, 0, TAU); g.fill(); } };
  if (side === 'stores') {
    g.fillStyle = '#94503a'; g.fillRect(0, 0, w, gy); g.strokeStyle = 'rgba(60,24,14,0.28)'; g.lineWidth = 1; for (let y = 0.7, r = 0; Y(y) > 0; y += 0.15, r++) { g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(w, Y(y)); for (let x = Math.floor(xa) + (r % 2) * 0.225; x < xb; x += 0.45) { g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(y + 0.15)); } g.stroke(); }
    for (const x of [-6.6, -4.2, 5.6]) { rect(x - 0.06, 2.66, 1.32, 1.72, '#d6cebc', 4); rect(x, 2.6, 1.2, 1.5, '#2d4656'); for (let i = 1; i < 3; i++) rect(x + i * 0.4 - 0.02, 2.6, 0.04, 1.5, '#ece8de'); for (let i = 1; i < 4; i++) rect(x, 1.1 + i * 0.375, 1.2, 0.04, '#ece8de'); }
    rect(2.75, 3.1, 2.5, 3.1, '#d6cebc', 6); rect(2.88, 2.98, 2.24, 2.98, '#2c6854'); g.strokeStyle = 'rgba(10,30,24,0.5)'; for (let x = 3.1; x < 5.1; x += 0.22) { g.beginPath(); g.moveTo(X(x), Y(2.98)); g.lineTo(X(x), gy); g.stroke(); }
    rect(xa, 0.55, xb - xa, 0.55, '#cbc3b0'); rect(xa, 4.2, xb - xa, 0.16, '#cbc3b0');
  } else if (side === 'quay') {
    cloud(-2.4, 2.0, 0.9); cloud(1.7, 2.35, 1.1); g.fillStyle = '#a9bccb'; g.beginPath(); g.moveTo(0, Y(0.95)); g.quadraticCurveTo(X(-1.6), Y(1.35), X(0.2), Y(0.95)); g.fill(); const sea = g.createLinearGradient(0, Y(0.95), 0, gy); sea.addColorStop(0, '#6f9fb6'); sea.addColorStop(1, '#2f6f86'); g.fillStyle = sea; g.fillRect(0, Y(0.95), w, gy - Y(0.95));
    rect(3.18, 1.75, 0.24, 0.85, '#f0eee6'); rect(3.18, 1.45, 0.24, 0.22, '#b23a2a'); rect(3.21, 1.95, 0.18, 0.20, '#b23a2a', 3); rect(2.95, 0.98, 0.9, 0.12, '#8d8674');
    g.fillStyle = '#2c6096'; g.beginPath(); g.moveTo(X(1.25), Y(0.62)); g.lineTo(X(2.75), Y(0.70)); g.lineTo(X(2.5), Y(0.18)); g.lineTo(X(1.4), Y(0.18)); g.fill(); rect(1.45, 1.05, 0.5, 0.42, '#f0eee6', 2); rect(1.40, 1.09, 0.6, 0.06, '#b23a2a'); rect(2.14, 1.75, 0.03, 1.1, '#7a5a3a'); rect(xa, 0.20, xb - xa, 0.20, '#cbc3b0'); for (const x of [-0.9, 2.45]) { rect(x - 0.05, 0.36, 0.10, 0.18, '#2a3036'); rect(x - 0.08, 0.40, 0.16, 0.07, '#2a3036', 4); }
  } else {
    cloud(-1.9, 2.35, 0.8); cloud(0.9, 2.5, 0.9); g.fillStyle = '#9db7a4'; g.beginPath(); g.moveTo(0, Y(1.15)); g.quadraticCurveTo(X(-0.6), Y(1.75), w, Y(1.2)); g.lineTo(w, gy); g.lineTo(0, gy); g.fill(); g.fillStyle = '#86a850'; g.fillRect(0, Y(1.12), w, gy - Y(1.12));
    rect(-1.95, 1.60, 1.05, 0.7, '#f3efe4'); g.fillStyle = '#5c6674'; g.beginPath(); g.moveTo(X(-2.02), Y(1.58)); g.lineTo(X(-1.85), Y(2.0)); g.lineTo(X(-1.0), Y(2.0)); g.lineTo(X(-0.83), Y(1.58)); g.fill(); rect(-1.8, 2.16, 0.13, 0.24, '#f3efe4'); rect(-1.42, 1.38, 0.16, 0.4, '#2c6096'); for (const x of [-1.78, -1.14]) rect(x, 1.40, 0.16, 0.16, '#2d4656');
    rect(1.52, 1.5, 0.07, 0.6, '#624e3c'); g.fillStyle = '#4f7f36'; for (const [x, y, r] of [[1.30, 1.72, 0.26], [1.62, 1.92, 0.33], [1.86, 1.66, 0.25], [1.55, 1.62, 0.24]]) { g.beginPath(); g.arc(X(x), Y(y), r * k, 0, TAU); g.fill(); }
    rect(xa, 0.86, xb - xa, 0.86, '#8f8877'); g.strokeStyle = 'rgba(40,34,26,0.45)'; g.lineWidth = 1.2; for (let y = 0.17, r = 0; y < 0.9; y += 0.17, r++) { g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(w, Y(y)); for (let x = Math.floor(xa) + (r % 2) * 0.17; x < xb; x += 0.34) { g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(y - 0.17)); } g.stroke(); } for (let x = Math.floor(xa * 7) / 7; x < xb; x += 1 / 7) rect(x, 0.98, 0.12, 0.13, '#a39c8a', 2);
  }
  g.fillStyle = '#847d72'; g.fillRect(0, gy, w, h - gy); g.strokeStyle = 'rgba(40,36,30,0.35)'; g.lineWidth = 1; for (let i = 0, y = gy; y < h; i++, y += 11 + i * 1.5) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); for (let x = (i % 2) * 16; x < w; x += 32) { g.moveTo(x, y); g.lineTo(x, y + 11 + i * 1.5); } g.stroke(); }
}

/* ── the flat hall, and a person in it ─────────────────────────────────── */
export function hall(g, { X, Y, k, w, h }) {
  const gy = Y(0), wall = g.createLinearGradient(0, 0, 0, gy); wall.addColorStop(0, '#24514d'); wall.addColorStop(1, '#2f655f'); g.fillStyle = wall; g.fillRect(0, 0, w, gy);
  for (const cx of [-3.6, 0, 3.6]) {
    const x = X(cx), ww = 1.5 * k, y1 = Y(1.7), y0 = Y(3.3); g.fillStyle = '#cfc4b0'; g.beginPath(); g.moveTo(x - ww / 2 - 0.12 * k, y1); g.lineTo(x - ww / 2 - 0.12 * k, y0); g.arc(x, y0, ww / 2 + 0.12 * k, Math.PI, 0); g.lineTo(x + ww / 2 + 0.12 * k, y1); g.closePath(); g.fill();
    const sky = g.createLinearGradient(0, y0 - ww / 2, 0, y1); sky.addColorStop(0, '#dcebf7'); sky.addColorStop(0.6, '#eef3e2'); sky.addColorStop(1, '#b9d08e'); g.fillStyle = sky; g.beginPath(); g.moveTo(x - ww / 2, y1); g.lineTo(x - ww / 2, y0); g.arc(x, y0, ww / 2, Math.PI, 0); g.lineTo(x + ww / 2, y1); g.closePath(); g.fill();
    g.strokeStyle = '#f3efe6'; g.lineWidth = Math.max(1.5, 0.035 * k); g.beginPath(); for (const d of [-1 / 6, 1 / 6]) { g.moveTo(x + ww * d, y1); g.lineTo(x + ww * d, y0 - ww * 0.47); } for (let i = 0; i < 4; i++) { const y = y0 + ((y1 - y0) * i) / 4; g.moveTo(x - ww / 2, y); g.lineTo(x + ww / 2, y); } g.stroke();
  }
  const py = Y(1.15); g.fillStyle = '#5c3720'; g.fillRect(0, py, w, gy - py); g.fillStyle = '#754a2c'; g.fillRect(0, py - 4, w, 6); g.strokeStyle = 'rgba(30,14,6,0.4)'; g.lineWidth = 1.5; for (let x = X(0) % (0.62 * k); x < w; x += 0.62 * k) g.strokeRect(x + 0.07 * k, py + 0.16 * k, 0.48 * k, gy - py - 0.34 * k);
  const fl = g.createLinearGradient(0, gy, 0, h); fl.addColorStop(0, '#b98550'); fl.addColorStop(1, '#8a5c34'); g.fillStyle = fl; g.fillRect(0, gy, w, h - gy); g.fillStyle = 'rgba(255,240,214,0.35)'; g.fillRect(0, gy, w, 2);
}
/** A person from the side. J: joints in metres { hip, neck, head, handN, handF, footN, footF }; dir ±1 the way they face. */
export function person2d(g, S, J, { dir = 1, top = '#c9553f', legs = '#2c3650', skin = '#dba184', hair = '#33231a' } = {}) {
  const { X, Y, k } = S, bend = (a, b, l1, l2, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), (l1 + l2) * 0.999) || 1e-6, c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), t0 = Math.atan2(dy, dx) + s * Math.acos(c); return [a[0] + l1 * Math.cos(t0), a[1] + l1 * Math.sin(t0)]; };
  const limb = (pts, r, c) => { g.strokeStyle = c; g.lineWidth = r * 2 * k; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.stroke(); };
  const dot = (p, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(X(p[0]), Y(p[1]), r * k, 0, TAU); g.fill(); }, sh = [J.neck[0] + 0.0 * dir, J.neck[1] - 0.075];
  const arm = (to, c) => { const e = bend(sh, to, 0.27, 0.27, -dir); limb([sh, e], 0.047, c); limb([[e[0] + (to[0] - e[0]) * 0.1, e[1] + (to[1] - e[1]) * 0.1], to], 0.030, skin); dot(to, 0.042, skin); };
  const leg = (to, c) => { const a = [to[0] - 0.02 * dir, to[1] + 0.085], kn = bend(J.hip, a, 0.42, 0.42, dir); limb([J.hip, kn, a], 0.068, c); g.fillStyle = '#f0eee8'; g.beginPath(); g.ellipse(X(to[0] + 0.045 * dir), Y(to[1] + 0.035), 0.125 * k, 0.045 * k, 0, 0, TAU); g.fill(); };
  arm(J.handF, '#9d3f2f'); leg(J.footF, '#222a40'); leg(J.footN, legs); limb([[J.hip[0], J.hip[1] + 0.05], [J.neck[0], J.neck[1] - 0.10]], 0.115, top); limb([[J.neck[0], J.neck[1] - 0.05], [J.head[0] - 0.01 * dir, J.head[1] - 0.07]], 0.045, skin);
  const hx = X(J.head[0]), hy = Y(J.head[1]); g.fillStyle = skin; g.beginPath(); g.ellipse(hx, hy, 0.088 * k, 0.112 * k, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(hx + dir * 0.088 * k, hy + 0.012 * k, 0.020 * k, 0.018 * k, 0, 0, TAU); g.fill();
  g.fillStyle = hair; g.beginPath(); g.ellipse(hx - dir * 0.018 * k, hy - 0.035 * k, 0.098 * k, 0.092 * k, 0, dir > 0 ? Math.PI * 0.78 : Math.PI * 1.02, dir > 0 ? Math.PI * 1.98 : Math.PI * 2.22); g.fill(); g.beginPath(); g.ellipse(hx - dir * 0.12 * k, hy + 0.03 * k, 0.035 * k, 0.09 * k, dir * 0.25, 0, TAU); g.fill();
  g.fillStyle = '#1a1210'; g.beginPath(); g.arc(hx + dir * 0.055 * k, hy - 0.012 * k, 0.011 * k, 0, TAU); g.fill(); arm(J.handN, top);
}

