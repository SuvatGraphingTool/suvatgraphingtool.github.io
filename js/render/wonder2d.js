// wonder2d.js — what is said over an experiment beyond SUVAT (OVER: the same over the 3D and the flat view), and the flat
// view itself (FLAT), from the side at one true scale. BOX is the piece of the scene the flat view shows, in metres.
// Positions and numbers are the engine's; nothing is worked out here but where a line goes on the screen.
import { stroke } from './util.js';

const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (x, a = 0, b = 1) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

/* ── pieces both views use ─────────────────────────────────────────────── */
/** Energy, as two bars that fill one another: { rows: [[name, value(t), colour]], all }. */
function energy(g, f, t, S) {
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
function dashed(g, S, a, b, color, width = 2) { const q = line(S, [a, b]); if (q) { g.save(); g.lineCap = 'round'; g.setLineDash([2, 7]); g.lineWidth = width + 2; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.moveTo(q[0].x, q[0].y); g.lineTo(q[1].x, q[1].y); g.stroke(); g.lineWidth = width; g.strokeStyle = color; g.beginPath(); g.moveTo(q[0].x, q[0].y); g.lineTo(q[1].x, q[1].y); g.stroke(); g.restore(); } return q; }

/* ── the flat hall, and a person in it ─────────────────────────────────── */
function hall(g, { X, Y, k, w, h }) {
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

/* ── the ball and the nose ─────────────────────────────────────────────── */
const noseBox = (f) => ({ x0: -4.35, x1: 4.2, y0: -0.05, y1: Math.max(3.1, f.low + f.hTop + 0.6) });
function noseFlat(g, f, t, S) {
  hall(g, S); const { X, Y, k, armed } = S, p = f.pos(t), R = f.R, nx = -f.L * Math.sin((f.th * Math.PI) / 180), ny = f.low + f.h0, face = smooth(ny, 1.40, 1.60), sx = nx - R - 0.09 - 0.10 * (1 - face);
  const duck = f.hit && !armed ? smooth(t, f.tNose - 0.62, f.tNose - 0.1) : 0, free = armed ? 0 : smooth(t, 0.02, 0.38), d = 0.42 * duck;
  person2d(g, S, { hip: [sx - 0.14 - 0.12 * duck, 0.90 - d], neck: [sx - 0.13 + 0.10 * duck, 1.46 - d * 1.15], head: [sx - 0.085 + 0.22 * duck, 1.64 - d * 1.35], handN: [nx - 0.05 + (sx + 0.1 - nx) * free, ny - 0.07 + (0.95 - ny) * free], handF: [nx + (sx + 0.16 - nx) * free, ny - 0.05 + (1.0 - ny) * free], footN: [sx - 0.02, 0], footF: [sx - 0.26, 0] });
  g.strokeStyle = '#d9dee4'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(0), Y(f.pivot)); g.lineTo(X(p.x), Y(p.y)); g.stroke();
  const x = X(p.x), y = Y(p.y), r = Math.max(R * k, 7), b = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); b.addColorStop(0, '#8fc3f2'); b.addColorStop(0.35, '#2f6fc0'); b.addColorStop(1, '#0a1f52'); g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
function noseOver(g, f, t, S) {
  const { at, P, L, armed, done, num, T } = S, nx = -f.L * Math.sin((f.th * Math.PI) / 180), ny = f.low + f.h0, fly = !armed && t > 0;
  // the height it was let go from, right across
  dashed(g, S, [nx, ny, 0], [-nx, ny, 0], '#ffe08a', 2.4); const far = at(-nx, ny, 0); if (far.seen && !armed) L.add('the height it started at', far.x - 12, far.y - 16, { color: '#ffe08a', size: 13, weight: 700, align: 'right', pri: 6, maxPush: 30 });
  if (fly) {
    const pts = [], n = 90; for (let i = 0; i <= n; i++) { const q = f.pos((t * i) / n), a = at(q.x, q.y, 0); if (a.seen) pts.push(a); else if (pts.length > 1) { stroke(g, pts.splice(0), { color: P.disp, width: 2.4 }); } else pts.length = 0; } if (pts.length > 1) stroke(g, pts, { color: P.disp, width: 2.4 });
    for (let s = 0.2; s < t - 0.02; s += 0.2) { const q = f.pos(s), a = at(q.x, q.y, 0); if (a.seen) { g.fillStyle = P.disp; g.beginPath(); g.arc(a.x, a.y, 3, 0, TAU); g.fill(); } }
    const p = f.pos(t), v = f.vel(t), sp = Math.hypot(v.x, v.y), a = at(p.x, p.y, 0), b = at(p.x + v.x * 0.24, p.y + v.y * 0.24, 0);
    if (a.seen && !done && sp > 0.25) { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, r = f.R * a.s + 4; if (l > 8) S.arrow(g, a.x + (dx / l) * r, a.y + (dy / l) * r, b.x + (dx / l) * r, b.y + (dy / l) * r, { color: P.vel, width: 3, head: 10 }); L.add(T`${num(sp, 1)} [m s^-1]`, b.x + (dx / l) * (r + 14), b.y + (dy / l) * r - 14, { color: '#ffffff', size: 15, weight: 700, align: dx < 0 ? 'right' : 'left', pri: 8, maxPush: 26 }); }
    if (a.seen) S.noteMover(g, a.x, a.y, f.R * a.s + 6, { strong: true });
  }
  energy(g, f, t, S);
}

export const BOX = { nose: noseBox };
export const FLAT = { nose: noseFlat };
export const OVER = { nose: noseOver };
