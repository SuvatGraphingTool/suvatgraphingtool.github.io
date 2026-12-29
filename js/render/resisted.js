// resisted.js — the stage for motion against a resistance that grows with speed.
//
//   a short fall   a laboratory: a tall glass cylinder of oil on a bench, rubber
//                  bands round it as markers, a steel ball sinking through it
//   a long fall,   outdoors: sky, hills and a field, a scale up the side, the
//   a throw up     ball falling (or thrown up from a launcher and coming back)
//   the level      a lake with a far shore, a motor boat coasting or driven
//                  along a line of buoys, its wake behind it
//
// Over every one: ghost images of the particle at equal steps of time — the gaps
// shrink to a steady spacing as it nears its terminal speed, or close up as it
// coasts to a stop — the weight and the resistance drawn to one scale (the
// resistance grows with the speed), its velocity, and a card plotting the
// resistance against the speed, with the push forwards as a level line: where
// they cross is the terminal speed.
//
// Everything drawn is read from js/core/resisted.js (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, unview, stroke, ballSprite } from './util.js';
import { env, paper, softShadow, skyscape, grass, water, rng } from './scenery.js';
import { labWall, table } from './bench.js';
import { speedboat } from './vehicles.js';
import { T, num } from '../notation.js';

const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });
const STEPS = 10;

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true, show = {} } = o;
  if (!f || f.kind !== 'resisted') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 3); for (const b of HB) Lb.reserve(b);
  const cardW = phone ? 0 : 236, cardH = 162, cardX = w - cardW - 16, cardY = h - cardH - 28;
  if (cardW) Lb.reserve({ x: cardX, y: cardY, w: cardW, h: cardH });
  const top = HB[0].h * (phone ? 1.1 : 0.62) + 28;
  const vMaxSeen = Math.max(f.u, f.V ?? 0, ...Array.from({ length: 41 }, (_, i) => Math.abs(f.vel((f.tMax * i) / 40))), 1e-9);
  const ghosts = Array.from({ length: STEPS + 1 }, (_, i) => (f.tMax * i) / STEPS).filter((tt) => tt <= t + 1e-9);

  if (f.setting === 'level') level(); else if (f.setting === 'fall' && f.xEnd < 3 && !f.alpha) column(); else outdoors();
  Lb.draw(g, w, h);
  unview(g);
  if (cardW) card();
  return null;

  // ── a short fall: a glass cylinder of oil in a laboratory
  function column() {
    const floorY = h - 14; labWall(g, w, floorY, h);
    const benchTop = floorY - 70; table(g, 20, w - (cardW ? cardW + 40 : 20), benchTop, floorY);
    const avail = benchTop - top - 30, depth = f.ground ? f.ground : f.xEnd * 1.08, k = (f.ground ? avail + 4 : avail) / depth, cw = clamp(k * 0.12, 46, 90);
    // clear of the readouts, with room for the scale's labels on its left
    const cx = phone ? w / 2 : Math.min(Math.max((w - cardW - 40) * 0.42, HB[0].x + HB[0].w + 80 + cw / 2), w - cardW - 60 - cw);
    const y0 = top + 20, yAt = (x) => y0 + x * k, yBot = benchTop - 6;
    // the cylinder: its foot, the oil, the glass with its highlights, the graduations
    softShadow(g, cx, benchTop, cw * 0.8, 6, 0.9);
    g.fillStyle = E.night ? '#5a5f66' : '#9aa3ab'; g.beginPath(); g.ellipse(cx, benchTop - 4, cw * 0.85, 7, 0, 0, Math.PI * 2); g.fill();
    const og = g.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0); og.addColorStop(0, '#9c6a12'); og.addColorStop(0.45, '#e3a83a'); og.addColorStop(1, '#8a5a0e');
    g.fillStyle = withAlpha('#c98f25', 0.0); g.fillStyle = og; g.globalAlpha = 0.78; g.fillRect(cx - cw / 2, y0 - 6, cw, yBot - y0 + 6); g.globalAlpha = 1;
    g.fillStyle = withAlpha('#ffe2a0', 0.5); g.beginPath(); g.ellipse(cx, y0 - 6, cw / 2, 5, 0, 0, Math.PI * 2); g.fill();   // the meniscus
    g.strokeStyle = withAlpha(E.night ? '#d8e6f0' : '#6f8796', 0.85); g.lineWidth = 2; g.strokeRect(cx - cw / 2, top - 4, cw, yBot - top + 4);
    g.fillStyle = withAlpha('#ffffff', 0.35); g.fillRect(cx - cw / 2 + 5, top, 5, yBot - top - 4);
    // rubber bands at even depths, and the scale beside the glass (vertical: solid, rule 2)
    const step = [0.05, 0.1, 0.2, 0.25, 0.5, 1].find((q) => depth / q <= 8) || 1;
    for (let x = 0; x <= depth + 1e-9; x += step) {
      const y = yAt(x); g.fillStyle = '#2b2b2e'; g.fillRect(cx - cw / 2 - 2, y - 2, cw + 4, 4);
      stroke(g, [{ x: cx - cw / 2 - 14, y }, { x: cx - cw / 2 - 4, y }], { color: P.disp, width: 1.4 });
      Lb.add(T`${sf(x)} [m]`, cx - cw / 2 - 18, y, { color: P.disp, size: 13, weight: 700, pri: 5, maxPush: 6, align: 'right' });
    }
    ghostsAndBall((x) => ({ x: cx, y: yAt(x) }), clamp(cw * 0.18, 7, 13), 'down');
    // the bottom of the oil is the ground; when the paper puts it where the asked speed comes, one mark says both
    const atBottom = f.ground && f.xAtV != null && Math.abs(f.xAtV - f.ground) < 1e-6;
    if (f.ground) Lb.add(atBottom ? `the bottom, ${T`v = ${sf(f.vAsk)} [m s^-1]`}` : 'the bottom', cx + cw / 2 + 48, yAt(f.ground) - 2, { color: P.mark, size: 13, weight: 800, pri: 11, maxPush: 16, align: 'left' });
    if (f.ground) stroke(g, [{ x: cx + cw / 2 + 2, y: yAt(f.ground) }, { x: cx + cw / 2 + 44, y: yAt(f.ground) }], { color: P.mark, width: 1.4 });
    if (!atBottom) speedMark((x) => ({ x: cx, y: yAt(x) }), cw / 2 + 6);
  }
  // where the asked-for speed is reached: a mark across the path, and the speed said beside it
  function speedMark(at, half, across = 'h') {
    if (f.tAtV == null || f.xAtV == null) return;
    const p = at(f.xAtV);
    if (across === 'h') stroke(g, [{ x: p.x - half, y: p.y }, { x: p.x + half, y: p.y }], { color: P.mark, width: 2 });
    else stroke(g, [{ x: p.x, y: p.y - half }, { x: p.x, y: p.y + half }], { color: P.mark, width: 2 });
    Lb.add(T`v = ${sf(f.vAsk)} [m s^-1]`, across === 'h' ? p.x + half + 8 : p.x, across === 'h' ? p.y : p.y - half - 12, { color: P.mark, size: 13, weight: 800, pri: 9, maxPush: 20, align: across === 'h' ? 'left' : 'center' });
  }

  // ── a long fall, or a throw upwards: outdoors
  function outdoors() {
    const groundY = h - 46;
    skyscape(g, 0, 0, w, groundY, { seed: 5 }); grass(g, 0, w, groundY, h, { seed: 9 });
    const r = rng(12); g.fillStyle = withAlpha(E.night ? '#1d2a24' : '#6f8f6a', 0.7);
    g.beginPath(); g.moveTo(0, groundY); for (let x = 0; x <= w; x += 40) g.lineTo(x, groundY - 18 - 22 * Math.sin(x / 130 + 1) - r() * 6); g.lineTo(w, groundY); g.fill();
    const up = f.setting === 'up', span = (up ? f.H : f.xEnd) * 1.12, k = (groundY - 20 - top) / span, cx = cardW ? (w - cardW - 40) * 0.45 : w / 2;
    const yAt = up ? (x) => groundY - 12 - x * k : (x) => top + x * k;
    // a launcher on the ground (a throw), or a balcony to fall from
    if (up) { g.fillStyle = '#4a4f57'; g.beginPath(); g.roundRect(cx - 14, groundY - 16, 28, 16, 3); g.fill(); g.fillStyle = '#2d3138'; g.fillRect(cx - 5, groundY - 26, 10, 12); softShadow(g, cx, groundY, 24, 5, 0.9); }
    else { g.fillStyle = E.night ? '#3b3f46' : '#8a8f96'; g.fillRect(cx - 70, top - 8, 56, 8); g.fillRect(cx - 74, top - 8, 6, groundY - top + 8); }
    const step = [0.5, 1, 2, 5, 10, 20, 25, 50, 100].find((q) => span / q <= 8) || 100;
    for (let x = 0; x <= span + 1e-9; x += step) {
      const y = yAt(x); stroke(g, [{ x: cx + 48, y }, { x: cx + 58, y }], { color: P.disp, width: 1.4 });
      Lb.add(T`${sf(x)} [m]`, cx + 62, y, { color: P.disp, size: 13, weight: 700, pri: 5, maxPush: 6, align: 'left' });
    }
    stroke(g, [{ x: cx + 53, y: yAt(0) }, { x: cx + 53, y: yAt(span) }], { color: withAlpha(P.disp, 0.6), width: 1.2 });
    if (f.ground) { const y = yAt(f.ground); stroke(g, [{ x: cx - 40, y }, { x: cx + 40, y }], { color: P.mark, width: 1.4, dash: [4, 4] }); }
    if (up) { const y = yAt(f.H); stroke(g, [{ x: cx - 46, y }, { x: cx + 40, y }], { color: P.mark, width: 1.4, dash: [4, 4] }); Lb.add(T`H = ${sf(f.H)} [m]`, cx - 50, y, { color: P.mark, size: 13, weight: 800, pri: 9, align: 'right' }); }
    ghostsAndBall((x) => ({ x: cx, y: yAt(x) }), 9, up ? 'up' : 'down');
    if (!up) speedMark((x) => ({ x: cx, y: yAt(x) }), 34);
  }

  // ── on the level: a boat on a lake
  function level() {
    const horizon = top + (h - top) * 0.32, Y = horizon + (h - horizon) * 0.5;
    skyscape(g, 0, 0, w, horizon, { seed: 3 });
    g.fillStyle = E.night ? '#24302c' : '#5f7d58'; g.beginPath(); g.moveTo(0, horizon); for (let x = 0; x <= w; x += 30) g.lineTo(x, horizon - 10 - 8 * Math.sin(x / 90) - 5 * Math.sin(x / 31)); g.lineTo(w, horizon); g.fill();
    water(g, 0, w, horizon, h, { phase: t * 0.6 });
    const x0 = phone ? 40 : 70, span = Math.max(f.xEnd, 1e-3) * 1.15, avail = w - x0 - (cardW ? cardW + 50 : 30), k = avail / span, xAt = (x) => x0 + x * k;
    // buoys along the course at even distances: the scale (horizontal: dashed, rule 2)
    const step = [0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200].find((q) => span / q <= 7) || 200;
    for (let x = 0; x <= span + 1e-9; x += step) {
      const X = xAt(x), bob = Math.sin(t * 3 + x) * 1.5; g.fillStyle = x === 0 ? '#e0a21e' : '#d24b2b'; g.beginPath(); g.arc(X, Y + 26 + bob, 6, Math.PI, 0); g.fill(); g.fillStyle = '#f3efe6'; g.fillRect(X - 6, Y + 25 + bob, 12, 3);
      Lb.add(T`${sf(x)} [m]`, X, Y + 46, { color: P.disp, size: 13, weight: 700, pri: 5, maxPush: 6 });
    }
    stroke(g, [{ x: xAt(0), y: Y + 34 }, { x: xAt(span), y: Y + 34 }], { color: withAlpha(P.disp, 0.6), width: 1.2, dash: [6, 4] });
    if (f.xStop != null) { const X = xAt(f.xStop); stroke(g, [{ x: X, y: Y - 60 }, { x: X, y: Y + 30 }], { color: P.mark, width: 1.4 }); Lb.add(`${T`${sf(f.xStop)} [m]`}: as far as it ever gets`, X, Y - 70, { color: P.mark, size: 13, weight: 800, pri: 8 }); }
    // ghosts: the boat's bow at equal steps of time
    for (const tt of ghosts) { const X = xAt(f.pos(tt)); g.strokeStyle = withAlpha(P.ink, 0.3); g.lineWidth = 1.4; g.beginPath(); g.moveTo(X, Y - 14); g.lineTo(X, Y + 6); g.stroke(); }
    const L = clamp(k * span * 0.09, 60, 120), X = xAt(f.pos(t)), v = Math.abs(f.vel(t));
    // the wake: two widening lines behind it, stronger the faster it goes
    const wk = clamp(v / vMaxSeen, 0, 1);
    g.strokeStyle = withAlpha('#ffffff', 0.25 + 0.5 * wk); g.lineWidth = 1.6;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X - L, Y + 2); g.lineTo(X - L - 90 * wk - 10, Y + 2 + s * 12 * wk); g.stroke(); }
    speedboat(g, X, Y, L, P, { phase: t });
    const ctr = { x: X - L * 0.5, y: Y - L * 0.22 };
    forces(ctr, v, 'right', L * 0.5);
    speedMark((x) => ({ x: xAt(x), y: Y - 10 }), 40, 'v');
  }

  function ghostsAndBall(at, R, dirWay) {
    for (const tt of ghosts) { const q = at(f.pos(tt)); g.fillStyle = withAlpha(P.ink, 0.18); g.beginPath(); g.arc(q.x + (dirWay === 'up' && f.vel(tt) < 0 ? 16 : 0), q.y, R * 0.8, 0, Math.PI * 2); g.fill(); }
    const q = at(f.pos(t)); ballSprite(g, q.x, q.y, R, { fired });
    forces(q, f.vel(t), dirWay, R);
  }

  /** the weight (vertical motion), the resistance against the motion, the velocity — forces in ink, one scale */
  function forces(q, vSigned, way, R) {
    const v = Math.abs(vSigned), res = f.res(t), Wt = f.m * f.g * (f.sa || 1), drive = f.D;
    const Fm = Math.max(Wt * (f.setting === 'level' ? 0 : 1), drive, f.k1 * vMaxSeen + f.k2 * vMaxSeen ** 2, 1e-9), sc = 70 / Fm;
    const vert = f.setting !== 'level', down = way === 'down' || (way === 'up' && vSigned < 0);
    if (vert && show.forces !== false) {
      arrow(g, q.x - R - 10, q.y, q.x - R - 10, q.y + Wt * sc, { color: P.ink, width: 2.4, head: 9 });
      Lb.add(f.alpha ? T`m g sin alpha = ${sf(Wt)} [N]` : T`m g = ${sf(Wt)} [N]`, q.x - R - 16, q.y + Wt * sc - 4, { color: P.ink, size: 13, weight: 800, pri: 8, align: 'right', maxPush: 20 });
    }
    if (res * sc > 3) {
      const dx = vert ? 0 : -1, dy = vert ? (down ? -1 : 1) : 0, ox = vert ? R + 10 : 0, oy = vert ? 0 : 0;
      const sx = q.x + ox + (vert ? 0 : -R * 2), sy = q.y + oy;
      arrow(g, sx, sy, sx + dx * res * sc, sy + dy * res * sc, { color: P.ink, width: 2.4, head: 9 });
      Lb.add(T`R = ${sf(res)} [N]`, sx + dx * res * sc + (vert ? 8 : -6), sy + dy * res * sc + (vert ? 0 : -14), { color: P.ink, size: 13, weight: 800, pri: 9, align: vert ? 'left' : 'right', maxPush: 20 });
    }
    if (!vert && drive > 0) { arrow(g, q.x + R, q.y, q.x + R + drive * sc, q.y, { color: P.ink, width: 2.4, head: 9 }); Lb.add(T`D = ${sf(drive)} [N]`, q.x + R + drive * sc + 6, q.y - 12, { color: P.ink, size: 13, weight: 800, pri: 8, align: 'left' }); }
    if (fired && show.velocity !== false && v > 1e-3) {
      const len = clamp((v / vMaxSeen) * 80, 6, 80);
      if (vert) { const s = down ? 1 : -1, x = q.x + R + 34; arrow(g, x, q.y, x, q.y + s * len, { color: P.vel, width: 2.6, head: 9 }); Lb.add(T`${sf(v)} [m s^-1]`, x + 8, q.y + s * len * 0.6, { color: P.vel, size: 13, weight: 800, pri: 9, align: 'left', maxPush: 20 }); }
      else { const y = q.y - R * 2.2; arrow(g, q.x - R, y, q.x - R + len, y, { color: P.vel, width: 2.6, head: 9, dash: [6, 4] }); Lb.add(T`${sf(v)} [m s^-1]`, q.x - R + len + 8, y - 2, { color: P.vel, size: 13, weight: 800, pri: 9, align: 'left', maxPush: 20 }); }
    }
  }

  // ── the card: the resistance against the speed, and the push forwards; they cross at the terminal speed
  function card() {
    paper(g, cardX, cardY, cardW, cardH);
    const txt = (s, x, y, col = P.ink, al = 'left', wt = 700) => { g.save(); g.font = `${wt} 13px system-ui, sans-serif`; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); g.restore(); };
    txt('The resistance against the speed', cardX + 12, cardY + 16, P.muted);
    const gx0 = cardX + 18, gx1 = cardX + cardW - 16, gy0 = cardY + 34, gy1 = cardY + cardH - 26;
    const vTop = vMaxSeen * 1.15, push = f.setting === 'up' ? f.m * f.g * (f.sa || 1) : f.m * f.A, Rtop = Math.max(f.k1 * vTop + f.k2 * vTop * vTop, push, 1e-9) * 1.1;
    const X = (v) => gx0 + (v / vTop) * (gx1 - gx0), Y = (F) => gy1 - (F / Rtop) * (gy1 - gy0);
    stroke(g, [{ x: gx0, y: gy0 }, { x: gx0, y: gy1 }, { x: gx1, y: gy1 }], { color: withAlpha(P.ink, 0.5), width: 1 });
    stroke(g, Array.from({ length: 41 }, (_, i) => { const v = (vTop * i) / 40; return { x: X(v), y: Y(f.k1 * v + f.k2 * v * v) }; }), { color: P.ink, width: 2 });
    if (push > 0) { stroke(g, [{ x: gx0, y: Y(push) }, { x: gx1, y: Y(push) }], { color: P.mark, width: 1.6 }); txt(f.setting === 'level' ? 'the driving force' : 'the weight', gx0 + 6, Y(push) - 10, P.mark); }
    if (f.V != null) { stroke(g, [{ x: X(f.V), y: Y(push) }, { x: X(f.V), y: gy1 }], { color: withAlpha(P.mark, 0.7), width: 1 }); txt(T`V = ${sf(f.V)}`, X(f.V), gy1 + 13, P.mark, 'center', 800); }
    const v = Math.abs(f.vel(t)); g.fillStyle = P.vel; g.beginPath(); g.arc(X(v), Y(f.k1 * v + f.k2 * v * v), 4.5, 0, Math.PI * 2); g.fill();
    txt(T`v`, gx1, gy1 - 7, P.muted, 'right');
  }
}

/** The card's sketch: a ball sinking through a cylinder of oil, its images closing to a steady spacing. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="60" fill="#d9d8cb"/><rect x="0" y="52" width="120" height="8" fill="#a98b62"/>
    <rect x="48" y="4" width="24" height="48" fill="#e3a83a" opacity="0.8" stroke="#6f8796"/>
    <circle cx="60" cy="10" r="2.5" fill="#888" opacity="0.4"/><circle cx="60" cy="18" r="2.5" fill="#888" opacity="0.4"/><circle cx="60" cy="28" r="2.5" fill="#888" opacity="0.4"/><circle cx="60" cy="39" r="3" fill="#444"/>
    <path d="M80 44 Q90 20 112 16" stroke="#333" fill="none"/><path d="M80 16 H112" stroke="#c0392b" stroke-dasharray="2 2"/>
  </svg>`;
}
