// beam.js — the stage for a plank resting on two supports: a garden over a
// stream, two brick piers, a wooden plank across them, and on it whatever the
// question puts there — a rock, a crate, a person who walks along it. Every
// force is drawn where it acts: the reactions up at the piers, the weights down,
// each labelled with its size, and a scale along the bottom measured from A.
// When the person walks so far that a reaction would have to pull, the plank
// tips about the other pier.
//
// Everything drawn is read from js/core/beam.js (rule 4): the reactions at each
// instant, where the person stands, when it tips.

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, stroke } from './util.js';
import { fitSide, env, softShadow, landscape, stone, rng } from './scenery.js';
import { runner, phaseFor } from './figures.js';
import { pulse, ageOf } from './effects.js';
import { T, num } from '../notation.js';

const TAU = Math.PI * 2;
const sf = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true });

/** A rough rock, about s across, sitting on (x, y). */
export function rock(g, x, y, s, seed = 7) {
  const r = rng(seed), n = 9, pts = [];
  for (let i = 0; i < n; i++) { const a = Math.PI + (i / (n - 1)) * Math.PI, rr = s * (0.42 + r() * 0.12); pts.push({ x: x + Math.cos(a) * rr * 1.15, y: y + Math.sin(a) * rr * 0.95 }); }
  softShadow(g, x, y + 1, s * 0.55, 4, 0.8);
  const gr = g.createLinearGradient(x - s / 2, y - s, x + s / 2, y);
  gr.addColorStop(0, '#b4aea4'); gr.addColorStop(0.55, '#857e74'); gr.addColorStop(1, '#5a554e');
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - s * 0.55, y); pts.forEach((q) => g.lineTo(q.x, q.y)); g.lineTo(x + s * 0.55, y); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(30,28,25,0.5)'; g.lineWidth = 1.2; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.moveTo(x - s * 0.25, y - s * 0.38); g.lineTo(x + s * 0.05, y - s * 0.45); g.stroke();
}

/** A wooden plank from (x0, y) to (x1, y), its top at y, th thick. */
function plank(g, x0, x1, y, th) {
  const E = env(), gr = g.createLinearGradient(0, y, 0, y + th);
  gr.addColorStop(0, E.night ? '#a07a52' : '#d9a86e'); gr.addColorStop(0.4, E.night ? '#8a6644' : '#b9884f'); gr.addColorStop(1, E.night ? '#5d4430' : '#7d5733');
  g.fillStyle = gr; g.beginPath(); g.roundRect(x0, y, x1 - x0, th, 2); g.fill();
  g.strokeStyle = 'rgba(50,30,10,0.55)'; g.lineWidth = 1; g.stroke();
  g.strokeStyle = 'rgba(70,40,15,0.25)';
  for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x0 + 4, y + (th * i) / 3); g.bezierCurveTo(x0 + (x1 - x0) * 0.3, y + (th * i) / 3 - 1.5, x0 + (x1 - x0) * 0.7, y + (th * i) / 3 + 1.5, x1 - 4, y + (th * i) / 3); g.stroke(); }
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'beam') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 3); for (const bx of HB) Lb.reserve(bx);

  // ── the plank in metres, A at 0; room above for the person and the arrows, below for the piers and the scale
  const L = f.L, Hp = L * 0.3;
  const area = { left: phone ? 16 : HB[0].w + 30, right: w - (phone ? 16 : 40), top: HB[0].h * (phone ? 1.1 : 0.55) + 30, bottom: h - (phone ? 70 : 54) };
  const fit = fitSide({ xLo: -L * 0.08, xHi: L * 1.08, yLo: -Hp * 1.25, yHi: L * 0.42 }, area, { sky: 0.55 });
  const { k, X, Y } = fit;
  const th = clamp(k * L * 0.025, 9, 16), top = Y(0), groundY = Y(-Hp), pierW = clamp(k * L * 0.06, 18, 34);
  const Lpx = clamp(k * 1.7, 46, 140);   // the person, at about their own height when the plank allows

  // ── the place: sky, a garden, a stream under the plank between the piers
  landscape(g, w, h, groundY, { seed: 23, far: 'hills', sun: true });
  { const x0 = X(f.c) + pierW, x1 = X(f.d) - pierW; if (x1 - x0 > 30) {
    const wg = g.createLinearGradient(0, groundY, 0, h); wg.addColorStop(0, E.night ? '#2c4a63' : '#6fa7c9'); wg.addColorStop(1, E.night ? '#1d3346' : '#3f7fa5');
    g.fillStyle = wg; g.beginPath(); g.moveTo(x0 - 20, groundY + 2); g.bezierCurveTo(x0, groundY + 12, x0 + 10, h, x0 - 30, h); g.lineTo(x1 + 30, h); g.bezierCurveTo(x1 - 10, h, x1, groundY + 12, x1 + 20, groundY + 2); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.2; const r = rng(4);
    for (let i = 0; i < 10; i++) { const yy = groundY + 14 + r() * (h - groundY - 20), xx = x0 + r() * (x1 - x0 - 30); g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + 10, yy - 2, xx + 24, yy); g.stroke(); }
  } }

  // ── the piers: brick, from the ground up to the plank's underside
  for (const [x, n] of [[f.c, 'C'], [f.d, 'D']]) {
    const cx = X(x);
    softShadow(g, cx, groundY + 2, pierW * 0.9, 5, 0.9);
    stone(g, cx - pierW / 2, top + th, pierW, groundY - top - th, { seed: n === 'C' ? 3 : 9, course: 8, color: E.night ? '#7a5a4a' : '#a5654e' });
    Lb.add(n, cx, groundY + 18, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 8 });
  }

  // ── the plank (tipped about a pier after a tip)
  const ang = f.tipAngle(t), pivX = f.tipAbout === 'C' ? X(f.c) : X(f.d), sgn = f.tipAbout === 'C' ? -1 : 1;
  g.save();
  if (ang) { g.translate(pivX, top + th); g.rotate(sgn * ang); g.translate(-pivX, -(top + th)); }
  plank(g, X(0), X(L), top, th);
  Lb.reserve({ x: X(0), y: top - 2, w: X(L) - X(0), h: th + 4 });
  // the ends
  const rot = (x, y) => (ang ? { x: pivX + (x - pivX) * Math.cos(sgn * ang) - (y - top - th) * Math.sin(sgn * ang), y: top + th + (x - pivX) * Math.sin(sgn * ang) + (y - top - th) * Math.cos(sgn * ang) } : { x, y });
  for (const [x, n] of [[0, 'A'], [L, 'B']]) Lb.add(n, rot(X(x) + (x === 0 ? -14 : 14), top + th / 2 + 5).x, rot(X(x) + (x === 0 ? -14 : 14), top + th / 2 + 5).y, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 6, align: x === 0 ? 'right' : 'left' });
  // the rock (or crate) on it: placed at its moment
  if (f.loaded) {
    const bx = X(f.b), placed = f.placed(t), drop = placed ? 0 : 40 * (1 - clamp(t / f.PLACE, 0, 1)) + 20, s = clamp(k * L * 0.09, 22, 46);
    g.globalAlpha = placed ? 1 : clamp(t / f.PLACE, 0.25, 1); rock(g, bx, top - drop, s); g.globalAlpha = 1;
    if (placed && fired && !f.person) { const e = ageOf(t, f.PLACE, f.tMax, 0.6); pulse(g, bx, top - 4, e.age, e.life, P.mark, { radius: 18 }); }
  }
  // the person: walking along it from A, or standing where the paper puts them
  if (f.person) {
    const px = X(f.where(t)), walking = fired && t < f.tWalk;
    runner(g, px, top, Lpx, P, { dir: 1, still: !walking, phase: phaseFor('runner', Lpx, f.where(t) * k * 0.8) });
    Lb.reserve({ x: px - Lpx * 0.3, y: top - Lpx, w: Lpx * 0.6, h: Lpx });
  }
  g.restore();

  // ── the forces, each where it acts (ink: a force has no hue of its own, rule 2), every arrow to one scale
  const R = f.reactions(t), maxF = Math.max(f.W + (f.w || 0) + (f.wp || 0), 1e-9), room = Math.min(top - area.top - 30, groundY - top - th - 34), sc = clamp(room, 40, 130) / maxF, len = (F) => Math.max(14, F * sc);
  if (!ang) {
    for (const [x, Rv, n] of [[f.c, R.RC, 'C'], [f.d, R.RD, 'D']]) {
      const cx = X(x) + (n === 'C' ? -8 : 8);
      if (Rv > 1e-6) { arrow(g, cx, top - 2, cx, top - 2 - len(Rv), { color: P.ink, width: 2.6, head: 10 }); Lb.add(`${T`${sf(Rv)} [N]`} at ${n}`, cx + (n === 'C' ? -6 : 6), top - 10 - len(Rv), { color: P.ink, size: 13, weight: 800, align: n === 'C' ? 'right' : 'left', pri: 9, maxPush: 30 }); }
      else Lb.add(`no reaction at ${n}`, cx, top - 18, { color: P.mark, size: 13, weight: 800, pri: 10, maxPush: 30 });
    }
    const down = (x, F, lab, y0 = top + th) => { arrow(g, X(x), y0 + 2, X(x), y0 + 2 + len(F), { color: P.ink, width: 2.2, head: 9 }); Lb.add(lab, X(x) + 8, y0 + 8 + len(F), { color: P.ink, size: 13, weight: 700, align: 'left', pri: 8, maxPush: 30 }); };
    down(f.G, f.W, T`${sf(f.W)} [N]`);
    if (f.loaded && f.placed(t)) down(f.b, f.w, T`${sf(f.w)} [N]`);
    if (f.person) down(f.where(t), f.wp, T`${sf(f.wp)} [N]`);
  }

  // ── the scale along the bottom: from A, each place that matters
  const sy = Math.min(h - 26, groundY + 40);
  stroke(g, [{ x: X(0), y: sy }, { x: X(L), y: sy }], { color: P.disp, width: 1.6, dash: [6, 4] });   // across: dashed (rule 2)
  const marks = [[0, '0'], [L, sf(L)], [f.c, sf(f.c)], [f.d, sf(f.d)], ...(f.loaded ? [[f.b, sf(f.b)]] : []), ...(f.mid ? [] : [[f.G, sf(f.G)]]), ...(f.person ? [[f.where(t), sf(f.where(t))]] : [])];
  const seen = new Set();
  for (const [x, s] of marks) {
    const key = Math.round(x * 1000); if (seen.has(key)) continue; seen.add(key);
    stroke(g, [{ x: X(x), y: sy - 5 }, { x: X(x), y: sy + 5 }], { color: P.disp, width: 1.6 });
    Lb.add(T`${s} [m]`, X(x), sy + 20, { color: P.disp, size: 13, weight: 700, pri: x === 0 || x === L ? 9 : 7, maxPush: 14 });
  }
  Lb.add('from A', X(0) - 10, sy + 1, { color: P.muted, size: 13, weight: 600, align: 'right', pri: 6, maxPush: 6 });

  // ── what is happening, in words
  if (f.tilt && !f.person) Lb.add(`on the point of tilting about ${f.tilt}`, X(f.tilt === 'C' ? f.c : f.d), top - len(Math.max(R.RC, R.RD)) - 34, { color: P.mark, size: 13, weight: 700, pri: 10, maxPush: 30 });
  if (f.tTip != null && fired && t >= f.tTip) {
    const e = ageOf(t, f.tTip, f.tMax, 0.8); pulse(g, pivX, top + th, e.age, e.life, P.mark, { radius: 28 });
    Lb.add(`it tips about ${f.tipAbout}`, pivX, top - Lpx - 20, { color: P.mark, size: 14, weight: 800, pri: 10, maxPush: 30 });
  }
  if (f.person && f.tP != null && Math.abs(t - f.tP) < 0.25) Lb.add('where the paper puts them', X(f.p), top - Lpx - 14, { color: P.mark, size: 13, weight: 700, pri: 9, maxPush: 20 });
  Lb.draw(g, w, h);
  return null;
}

/** The card's sketch: a plank on two piers, a person on it. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="44" fill="#cfe3f1"/><rect x="0" y="44" width="120" height="16" fill="#7fa65a"/>
    <rect x="34" y="44" width="56" height="16" fill="#5f9cc2"/>
    <rect x="18" y="30" width="8" height="14" fill="#a5654e"/><rect x="84" y="30" width="8" height="14" fill="#a5654e"/>
    <rect x="10" y="26" width="100" height="4" rx="1" fill="#b9884f"/>
    <circle cx="70" cy="11" r="2.6" fill="#d9a988"/><path d="M70 14 V20 L67 26 M70 20 L73 26" stroke="#5f7392" stroke-width="2" fill="none"/>
    <path d="M42 26 l3 -4 l4 -1 l3 2 l1 3z" fill="#857e74"/>
  </svg>`;
}
