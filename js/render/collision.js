// collision.js — the stage for two particles colliding directly on a line:
// railway trucks on a siding when they are heavy, two balls on a smooth table
// when they are small. They close, meet with a flash and a jolt at the point
// of collision, and part at the speeds the engine says; a braked truck's wheels
// spark until it stops. A card adds up the momentum before and after.
//
// Everything drawn is read from js/core/collision.js (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, unview, stroke } from './util.js';
import { env, paper, softShadow, skyscape, railBed, floorboards } from './scenery.js';
import { labWall } from './bench.js';
import { pulse, ageOf, dust } from './effects.js';
import { T, num } from '../notation.js';

const sf = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true });

/** A polished ball of radius r centred at (x, y), in its colour, lit from the upper left. */
export function pool(g, x, y, r, tint) {
  softShadow(g, x + r * 0.2, y + r + 1, r * 0.9, 3, 0.8);
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.18, tint); gr.addColorStop(1, withAlpha('#000000', 0.55));
  g.fillStyle = tint; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = gr; g.fill();
  g.fillStyle = '#f6f3ea'; g.beginPath(); g.arc(x + r * 0.1, y + r * 0.05, r * 0.36, 0, Math.PI * 2); g.fill();
}

/** A railway truck, its body Lw long, its left end at x, rails at y: planks, ironwork, buffers, wheels turned by `turn`. */
export function truck(g, x, y, Lw, tint, turn = 0, braking = false) {
  const H = Lw * 0.42, wr = Lw * 0.11, by = y - wr * 2 - 4;
  g.save();
  softShadow(g, x + Lw / 2, y + 2, Lw * 0.55, 5, 0.9);
  // the body: planked sides on an iron frame
  const gr = g.createLinearGradient(0, by - H, 0, by);
  gr.addColorStop(0, tint); gr.addColorStop(1, withAlpha('#000000', 0.0)); g.fillStyle = tint; g.fillRect(x, by - H, Lw, H);
  g.fillStyle = gr; g.fillRect(x, by - H, Lw, H);
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x, by - (H * i) / 4); g.lineTo(x + Lw, by - (H * i) / 4); g.stroke(); }
  for (const fx of [0.02, 0.5, 0.98]) { g.fillStyle = '#2f3237'; g.fillRect(x + Lw * fx - 3, by - H, 6, H); }
  g.fillStyle = '#25282c'; g.fillRect(x - 2, by, Lw + 4, 7);
  // buffers at each end
  for (const [bx, dir] of [[x, -1], [x + Lw, 1]]) { g.fillStyle = '#3a3e44'; g.fillRect(bx + (dir < 0 ? -10 : 0), by - 3, 10, 6); g.fillStyle = '#9aa0a6'; g.beginPath(); g.arc(bx + dir * 12, by, 5, 0, Math.PI * 2); g.fill(); }
  // wheels
  for (const wx of [x + Lw * 0.22, x + Lw * 0.78]) {
    g.fillStyle = '#1f2226'; g.beginPath(); g.arc(wx, y - wr, wr, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#7c838b'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = turn + (i * Math.PI * 2) / 3; g.beginPath(); g.moveTo(wx, y - wr); g.lineTo(wx + Math.cos(a) * wr * 0.8, y - wr + Math.sin(a) * wr * 0.8); g.stroke(); }
    if (braking) { g.fillStyle = 'rgba(255,190,90,0.9)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(wx - wr * 0.6 - i * 4, y - 2 - i * 2, 1.6, 0, Math.PI * 2); g.fill(); } }
  }
  g.restore();
  return { top: by - H, H };
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true, show = {} } = o;
  if (!f || f.kind !== 'collision') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 3); for (const b of HB) Lb.reserve(b);
  const heavy = Math.max(f.mA, f.mB) >= 50;

  // ── the line: every place either one reaches, with room for their bodies
  let lo = 0, hi = 0;
  for (let i = 0; i <= 120; i++) { const tt = (f.tMax * i) / 120; lo = Math.min(lo, f.xA(tt), f.xB(tt)); hi = Math.max(hi, f.xA(tt), f.xB(tt)); }
  const span = Math.max(hi - lo, 1e-6), body = clamp(w * 0.13, 60, 150), x0 = (phone ? 16 : 40) + body * 1.15, x1 = w - (phone ? 16 : 40) - body * 1.15;
  const k = (x1 - x0) / span, X = (x) => x0 + (x - lo) * k, groundY = Math.round(h * 0.68);

  // ── the place
  if (heavy) {
    skyscape(g, 0, 0, w, groundY - 10, { seed: 12, far: 'hills', sun: true });
    g.fillStyle = E.night ? '#3e4636' : '#7b8f5a'; g.fillRect(0, groundY - 10, w, h - groundY + 10);
    railBed(g, 0, w, groundY);
  } else {
    labWall(g, w, groundY + 40, h);
    // a smooth table top, felt-green, its edge in front
    g.fillStyle = E.night ? '#1f4a35' : '#2f7a53'; g.fillRect(0, groundY - 14, w, 30);
    g.fillStyle = E.night ? '#3b2a1c' : '#6b4a2f'; g.fillRect(0, groundY + 16, w, 18);
    void floorboards;
  }
  // the point of collision, marked on the ground
  const cx = X(0);
  stroke(g, [{ x: cx, y: groundY + 4 }, { x: cx, y: groundY + 26 }], { color: P.mark, width: 2 });
  Lb.add('collision', cx, groundY + 40, { color: P.mark, size: 13, weight: 700, pri: 8, maxPush: 10 });

  // ── the two bodies: A's front and B's back meet at the point of collision
  const before = t < f.tc, xa = X(f.xA(t)), xb = X(f.xB(t));
  const braking = (n) => f.brake && (f.brake.together || f.brake.on === n) && t > f.tc && t - f.tc < f.brake.t;
  let topA, topB;
  if (heavy) {
    topA = truck(g, xa - body, groundY, body, E.night ? '#5d3f30' : '#8c4a33', (f.xA(t) * k) / (body * 0.11), braking('A')).top;
    topB = truck(g, xb, groundY, body, E.night ? '#2f4357' : '#3f6a8f', (f.xB(t) * k) / (body * 0.11), braking('B')).top;
  } else {
    const r = clamp(body * 0.32, 16, 34);
    pool(g, xa - r, groundY - 14 - r, r, '#c23a2c'); pool(g, xb + r, groundY - 14 - r, r, '#d9b52a');
    topA = topB = groundY - 14 - 2 * r;
  }
  const midA = heavy ? xa - body / 2 : xa - clamp(body * 0.32, 16, 34), midB = heavy ? xb + body / 2 : xb + clamp(body * 0.32, 16, 34);
  if (!(f.coalesce && t >= f.tc)) Lb.add(`A ${T`${sf(f.mA)} [kg]`}`, midA, topA - 12, { color: P.ink, size: 14, weight: 800, pri: 9, maxPush: 20 });
  const joined = f.coalesce && t >= f.tc;
  if (joined) Lb.add(`A and B, ${T`${sf(f.mTot)} [kg]`} together`, (midA + midB) / 2, Math.min(topA, topB) - 30, { color: P.ink, size: 14, weight: 800, pri: 10, maxPush: 20 });
  else Lb.add(`B ${T`${sf(f.mB)} [kg]`}`, midB, topB - 12, { color: P.ink, size: 14, weight: 800, pri: 9, maxPush: 20 });
  // the jolt: a flash where they meet
  if (fired && t >= f.tc) { const e = ageOf(t, f.tc, f.tMax, 0.6); pulse(g, cx, (topA + groundY) / 2, e.age, e.life, P.mark, { radius: 34 }); if (heavy) dust(g, cx, groundY - 4, e.age, e.life, { size: 0.6 }); }
  // the braked one comes to rest: ringed
  if (fired && f.tStop != null && t >= f.tStop) { const e = ageOf(t, f.tStop, f.tMax, 0.6); const q = f.brake.on === 'B' ? midB : midA; pulse(g, q, groundY - 20, e.age, e.life, P.mark, { radius: 28 }); }

  // ── each one's velocity, over it (along the line: dashed, rule 2)
  const vmax = Math.max(Math.abs(f.uA), Math.abs(f.uB), Math.abs(f.vA), Math.abs(f.vB), 1e-9);
  const vel = (v, xm, top) => { const len = (Math.abs(v) / vmax) * 90; if (len < 5 || show.velocity === false) return; const y = top - 34, sg = Math.sign(v); arrow(g, xm - sg * len / 2, y, xm + sg * len / 2, y, { color: P.vel, width: 2.6, head: 9, dash: [6, 4] }); Lb.add(T`${sf(Math.abs(v))} [m s^-1]`, xm, y - 12, { color: P.vel, size: 13, weight: 700, pri: 8, maxPush: 20 }); };
  if (fired) { if (joined) vel(f.velA(t), (midA + midB) / 2, Math.min(topA, topB)); else { vel(f.velA(t), midA, topA); vel(f.velB(t), midB, topB); } }
  // a braked one's stopping distance, under the line, once it has stopped
  if (f.brake && fired && t >= f.tStop) {
    const a0 = X(0), a1 = X(f.brake.on === 'B' ? f.xB(f.tMax) : f.xA(f.tMax)), y = groundY + 58;
    stroke(g, [{ x: a0, y }, { x: a1, y }], { color: P.disp, width: 1.6, dash: [6, 4] });
    for (const x of [a0, a1]) stroke(g, [{ x, y: y - 6 }, { x, y: y + 6 }], { color: P.disp, width: 1.6 });
    Lb.add(T`${sf(f.brake.s)} [m] "to rest"`, (a0 + a1) / 2, y + 18, { color: P.disp, size: 13, weight: 700, pri: 9, maxPush: 14 });
  }
  Lb.draw(g, w, h);

  // ── the momentum, before and after, on a card
  unview(g);
  const cw = phone ? w - 20 : 330, cy0 = h - (phone ? 70 : 86), cx0 = phone ? 10 : w - cw - 16;
  paper(g, cx0, cy0, cw, phone ? 60 : 72);
  const line = (txt, y, col) => { g.save(); g.font = '700 13px system-ui, sans-serif'; g.fillStyle = col; g.textBaseline = 'middle'; g.fillText(txt, cx0 + 12, y); g.restore(); };
  const p0 = f.pBefore;
  line(`${before ? '▶ ' : ''}before: ${T`${sf(f.mA)} * ${sf(f.uA)} + ${sf(f.mB)} * ${f.uB < 0 ? `(${sf(f.uB)})` : sf(f.uB)} = ${sf(p0)}`}`, cy0 + 18, P.ink);
  line(`${before ? '' : '▶ '}after: ${T`${sf(f.mA)} * ${f.vA < 0 ? `(${sf(f.vA)})` : sf(f.vA)} + ${sf(f.mB)} * ${f.vB < 0 ? `(${sf(f.vB)})` : sf(f.vB)} = ${sf(f.pAfter)}`}`, cy0 + 40, P.ink);
  if (!phone) line(`kinetic energy lost: ${T`${sf(f.lost)} [J]`}`, cy0 + 60, P.muted);
  return null;
}

/** The card's sketch: two trucks meeting. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="42" fill="#cfe3f1"/><rect x="0" y="42" width="120" height="18" fill="#7b8f5a"/>
    <rect x="0" y="44" width="120" height="3" fill="#6b5a48"/>
    <rect x="14" y="24" width="38" height="15" fill="#8c4a33"/><circle cx="22" cy="42" r="3.5" fill="#1f2226"/><circle cx="44" cy="42" r="3.5" fill="#1f2226"/>
    <rect x="58" y="24" width="38" height="15" fill="#3f6a8f"/><circle cx="66" cy="42" r="3.5" fill="#1f2226"/><circle cx="88" cy="42" r="3.5" fill="#1f2226"/>
    <path d="M53 28 l2 -4 l1 4 l2 -3" stroke="#e8b23a" stroke-width="1.4" fill="none"/>
  </svg>`;
}
