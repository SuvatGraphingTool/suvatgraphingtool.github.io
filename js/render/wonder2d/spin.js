import { TAU, clamp, stroke, hall, person2d } from './parts.js';

/* ── arms in ───────────────────────────────────────────────────────────── */
export const box = () => ({ x0: -1.9, x1: 1.9, y0: -0.05, y1: 2.35 });
const round = { a: 0, last: null };
export function flat(g, f, t, S) {
  hall(g, S); const { X, Y, k, armed, held, now } = S, r = armed ? (held ? f.rin : f.out) : f.r(t);
  if (armed) { if (round.last != null) round.a += f.w(r) * clamp((now - round.last) / 1000, 0, 0.1); round.last = now; } else round.last = null;
  const a = (armed ? round.a : round.a + f.turn(t)) + 0.35, c = Math.cos(a), inn = 1 - clamp((r - 0.16) / (f.out - 0.16), 0, 1), y = 1.49 - 0.13 * inn;
  g.fillStyle = '#2a2e33'; g.beginPath(); g.roundRect(X(-0.42), Y(0.07), 0.84 * k, 0.07 * k, 4); g.fill(); g.fillStyle = '#b9c0c7'; g.beginPath(); g.roundRect(X(-0.455), Y(0.13), 0.91 * k, 0.045 * k, 3); g.fill(); g.fillStyle = '#c23a2c'; if (Math.sin(a) > 0) g.fillRect(X(c * 0.44) - 4, Y(0.125), 8, 0.034 * k);
  const front = Math.sin(a) >= 0, h1 = [r * c, y], h2 = [-r * c, y], bell = (p) => { g.fillStyle = '#1b1c1f'; const w = 0.10 * k * (0.7 + 0.1 * f.kg), q = 0.085 * k; g.beginPath(); g.roundRect(X(p[0]) - w / 2, Y(p[1]) - q / 2, w, q, 5); g.fill(); g.fillStyle = '#c23a2c'; g.fillRect(X(p[0]) - w * 0.12, Y(p[1]) - q / 2, w * 0.24, q); };
  bell(front ? h2 : h1); person2d(g, S, { hip: [0, 1.02], neck: [0, 1.60], head: [c >= 0 ? 0.02 : -0.02, 1.78], handN: front ? h1 : h2, handF: front ? h2 : h1, footN: [0.05, 0.13], footF: [-0.07, 0.13] }, { dir: c >= 0 ? 1 : -1, top: '#d99a2e', hair: '#5a3820', skin: '#e2ab8c' }); bell(front ? h1 : h2);
}
/** Where the flat view's handle is, and what a drag of it means. */
export const grip = (f, S) => { const r = S.held ? f.rin : f.out; return { x: r, y: 1.49, z: 0 }; };
export const drag = (p) => clamp(Math.round(Math.hypot(p.x, p.z || 0) * 50) / 50, 0.16, 0.8);
export function over(g, f, t, S) {
  const { at, w, phone, P, L, num, armed } = S, r = S.reach ?? (armed ? (S.held ? f.rin : f.out) : f.r(t)), I = f.I(r), om = f.w(r), rps = om / TAU;
  // which way, and how fast: an arrow round the turntable that grows with the spin
  if (!S.flat) {
    // the circle the weights went round in, and the one they go round in now
    for (const [R, c, wd] of [[f.out, 'rgba(255,255,255,0.75)', 2], [r, P.disp, 3]]) { if (R === f.out && (armed || Math.abs(r - f.out) < 0.03)) continue; const hy = 0.13 + 1.33 - 0.09 * clamp((f.out - R) / (f.out - 0.16), 0, 1); for (const back of [0, 1]) { g.save(); g.strokeStyle = c; g.lineWidth = wd; g.globalAlpha = back ? 0.35 : 0.95; if (R === f.out) g.setLineDash([3, 7]); g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 40; i++) { const q = Math.PI * (back + i / 40), rr = Math.hypot(R, R === f.out ? 0.05 : 0.05 + 0.22 * clamp((1 - (R - 0.16) / (f.out - 0.16) - 0.25) / 0.75, 0, 1)), a = at(rr * Math.cos(q), hy, rr * Math.sin(q)); g.lineTo(a.x, a.y); } g.stroke(); g.restore(); } }
    const n = 48, sweep = clamp(rps * 2.7, 0.45, 5.2), pts = []; for (let i = 0; i <= n; i++) { const q = 2.2 - (sweep * i) / n, a = at(0.62 * Math.cos(q), 0.03, 0.62 * Math.sin(q)); if (a.s > 0) pts.push(a); }
    if (pts.length > 6) { stroke(g, pts.slice(0, -5), { color: 'rgba(0,0,0,0.42)', width: 10 }); stroke(g, pts.slice(0, -8), { color: P.vel, width: 6 }); const e = pts[pts.length - 1], b = pts[Math.max(0, pts.length - (sweep > 1.6 ? 8 : 14))]; S.arrow(g, b.x, b.y, e.x, e.y, { color: P.vel, width: 6, head: 22 }); }
  }
  const lb = at(S.flat ? 0 : 0.60, S.flat ? 0 : 0.06, S.flat ? 0 : 0.25); if (S.done) L.add(`it was ${num(f.w(f.out) / TAU, 2)}`, lb.x + (S.flat ? 0 : 38), lb.y + (S.flat ? 44 : 24), { color: '#e6e6ea', size: phone ? 13 : 15, weight: 700, align: S.flat ? 'center' : 'left', pri: 8, maxPush: 30 }); L.add(`${num(rps, 2)} turns a second`, lb.x + (S.flat ? 0 : 38), lb.y + (S.flat ? 22 : 0), { color: '#ffffff', size: phone ? 14 : 17, weight: 800, align: S.flat ? 'center' : 'left', pri: 9, maxPush: 30 });
  // the thing itself: spread across, spin up. The area is what cannot change
  const W = phone ? 170 : 236, H = phone ? 178 : 252, x = S.cardX(W), y = phone ? S.h - H - 48 : 92, px = x + 40, py = y + H - 44, pw = W - 58, ph = H - 96, bw = (pw * I) / f.Imax, bh = (ph * om) / f.wmax;
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('Spread × spin', x + 14, y + 20); g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,0.72)'; g.font = `600 13px ${S.FONT}`; g.fillText('same area', x + W - 14, y + 20);
  if (!armed && f.I(f.out) - I > 0.2) { const b0 = (pw * f.I(f.out)) / f.Imax, h0 = (ph * f.w(f.out)) / f.wmax; g.fillStyle = 'rgba(255,214,110,0.20)'; g.fillRect(px, py - h0, b0, h0); g.setLineDash([4, 4]); g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,214,110,0.95)'; g.strokeRect(px, py - h0, b0, h0); g.setLineDash([]); g.font = `600 13px ${S.FONT}`; g.textAlign = 'right'; g.fillStyle = '#ffe08a'; if (b0 - bw > 58) g.fillText('before', px + b0 - 6, py - h0 / 2); }
  const gr = g.createLinearGradient(0, py - ph, 0, py); gr.addColorStop(0, '#ffd66e'); gr.addColorStop(1, '#f2a33c'); g.fillStyle = gr; g.fillRect(px, py - bh, bw, bh);
  // the same product at every spread: the curve its corner slides along
  g.strokeStyle = 'rgba(255,255,255,0.6)'; g.setLineDash([2, 6]); g.lineCap = 'round'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 60; i++) { const q = f.Imax * (0.15 + (0.85 * i) / 60), yy = (ph * (f.L / q)) / f.wmax; if (yy <= ph * 1.02) g.lineTo(px + (pw * q) / f.Imax, py - yy); } g.stroke(); g.setLineDash([]);
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py - ph - 4); g.lineTo(px, py); g.lineTo(px + pw + 4, py); g.stroke();
  g.fillStyle = '#ffffff'; g.font = `600 13px ${S.FONT}`; g.textAlign = 'center'; g.fillText('spread', px + pw / 2, py + 14); g.save(); g.translate(x + 20, py - ph / 2); g.rotate(-Math.PI / 2); g.fillText('spin', 0, 0); g.restore(); g.fillStyle = 'rgba(255,255,255,0.82)'; g.fillText(`${num(I, 1)} × ${num(om, 1)} = ${num(f.L, 1)}`, x + W / 2, py + 32); g.restore(); L.reserve({ x, y, w: W, h: H });
}
