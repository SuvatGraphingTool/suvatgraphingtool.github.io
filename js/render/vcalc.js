// vcalc.js — the stage for a particle whose position, velocity or acceleration
// is a vector of polynomials in t: a delivery robot crossing a warehouse floor,
// seen from above.
//
// The paper's "particle moving on a horizontal plane" is, in a real building, a
// floor: polished concrete in its cast bays, the joints between them, painted
// walkways and parking boxes, pallets and racking round the edges kept off the
// robot's path. An automated robot is driven by a program, which is exactly
// what a velocity given as a function of t is: the robot follows it, nose first.
//
// Everything about the motion — the path, the position vector from O, the
// velocity and its components, the acceleration now (it changes: it is drawn
// at the moment shown, not once), and each moment the paper asks about, pegged
// where it happened — is the plane's own stage (js/render/vectors.js), so a
// motion in i and j looks the same wherever it is. This file is the floor and
// the robot.
//
// Everything drawn is read from js/core/vcalc.js (rule 4).

import { drawPlane } from './vectors.js';
import { env, rng, softShadow } from './scenery.js';
import { withAlpha } from './util.js';

const TAU = Math.PI * 2;
const clearOf = (pts, x, y) => pts.reduce((m, p) => Math.min(m, Math.hypot(p.x - x, p.y - y)), Infinity);

/** A warehouse floor from above: cast bays and their joints, scuffs, painted lines, pallets kept off the path. */
export function warehouseFloor(g, x, y, w, h, o = {}) {
  const E = env(), r = rng(o.seed ?? 71), avoid = o.avoid || [], keep = o.keep || [];
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const base = g.createLinearGradient(x, y, x + w, y + h);
  base.addColorStop(0, E.night ? '#3a3b3d' : '#c9c6bf'); base.addColorStop(0.6, E.night ? '#414345' : '#d4d1ca'); base.addColorStop(1, E.night ? '#353638' : '#c2beb6');
  g.fillStyle = base; g.fillRect(x, y, w, h);
  // the trowel's swirls and the polish: soft light and dark clouds
  for (let i = 0; i < Math.max(8, (w * h) / 20000); i++) {
    const cx = x + r() * w, cy = y + r() * h, R = 40 + r() * 110, dark = r() < 0.5;
    const pg = g.createRadialGradient(cx, cy, 0, cx, cy, R);
    pg.addColorStop(0, dark ? withAlpha('#000000', E.night ? 0.10 : 0.05) : withAlpha('#ffffff', E.night ? 0.05 : 0.16)); pg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = pg; g.beginPath(); g.ellipse(cx, cy, R, R * (0.5 + r() * 0.5), r() * 3, 0, TAU); g.fill();
  }
  // the saw-cut joints between the cast bays: faint, so they are never read as the metre grid
  const bay = o.bay ?? 150;
  g.strokeStyle = withAlpha(E.night ? '#1c1c1e' : '#8f8b84', 0.22); g.lineWidth = 1;
  for (let xx = x + bay * 0.4; xx < x + w; xx += bay) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + h); g.stroke(); }
  for (let yy = y + bay * 0.3; yy < y + h; yy += bay) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
  // tyre scuffs
  g.strokeStyle = withAlpha('#000000', E.night ? 0.18 : 0.09); g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 7; i++) { const sx = x + r() * w, sy = y + r() * h, a = r() * TAU, L = 30 + r() * 60; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + Math.cos(a) * L * 0.6, sy + Math.sin(a) * L * 0.2, sx + Math.cos(a) * L, sy + Math.sin(a + 0.4) * L); g.stroke(); }
  g.lineCap = 'butt';
  // a painted walkway along the bottom and the right, and yellow parking boxes for pallets
  const yellow = E.night ? '#b8962f' : '#e2b62a';
  g.fillStyle = withAlpha(E.night ? '#3e6b4a' : '#5e9a6b', 0.35); g.fillRect(x, y + h - 26, w, 18);
  g.strokeStyle = withAlpha(yellow, 0.85); g.lineWidth = 3;
  g.beginPath(); g.moveTo(x, y + h - 26); g.lineTo(x + w, y + h - 26); g.moveTo(x, y + h - 8); g.lineTo(x + w, y + h - 8); g.stroke();
  // pallets with boxes, round the edges, never on the path or under the readouts
  // nor on the axes through O, nor on each other
  const axes = o.axes || [], placed = [];
  const blocked = (px, py, R) => clearOf(avoid, px, py) < R + 30 || keep.some((b) => px > b.x - R && px < b.x + b.w + R && py > b.y - R && py < b.y + b.h + R)
    || axes.some((a) => Math.abs(px - a.x) < R + 12 || Math.abs(py - a.y) < R + 12) || placed.some((q) => Math.abs(q.x - px) < q.R + R + 8 && Math.abs(q.y - py) < q.R + R + 8);
  for (let i = 0, put = 0; i < 60 && put < 7; i++) {
    const edge = r(), S = 34 + r() * 16;
    const px = edge < 0.5 ? x + 20 + r() * (w - 40) : (r() < 0.5 ? x + 26 : x + w - 26);
    const py = edge < 0.5 ? (r() < 0.5 ? y + 24 : y + h - 56) : y + 30 + r() * (h - 80);
    if (blocked(px, py, S)) continue;
    put++; placed.push({ x: px, y: py, R: S * 0.68 });
    g.strokeStyle = withAlpha(yellow, 0.8); g.lineWidth = 2; g.strokeRect(px - S * 0.68, py - S * 0.68, S * 1.36, S * 1.36);
    softShadow(g, px + 4, py + 5, S * 0.62, S * 0.5, 0.8);
    g.fillStyle = E.night ? '#6b5a42' : '#b99a6b'; g.fillRect(px - S / 2, py - S / 2, S, S);
    g.strokeStyle = withAlpha('#000000', 0.25); g.lineWidth = 1;
    for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(px - S / 2, py - S / 2 + (S * k) / 5); g.lineTo(px + S / 2, py - S / 2 + (S * k) / 5); g.stroke(); }
    // cartons on it, taped
    const n = 1 + Math.floor(r() * 3);
    for (let b = 0; b < n; b++) {
      const bw = S * (0.38 + r() * 0.2), bh = S * (0.38 + r() * 0.2), bx = px - S / 2 + 3 + r() * (S - bw - 6), by = py - S / 2 + 3 + r() * (S - bh - 6);
      g.fillStyle = E.night ? '#8a6f4c' : '#c9a273'; g.fillRect(bx, by, bw, bh);
      g.strokeStyle = withAlpha(E.night ? '#d9cbb0' : '#f2e6cc', 0.75); g.lineWidth = 2; g.beginPath(); g.moveTo(bx + bw / 2, by); g.lineTo(bx + bw / 2, by + bh); g.stroke();
      g.strokeStyle = withAlpha('#000000', 0.3); g.lineWidth = 1; g.strokeRect(bx, by, bw, bh);
    }
  }
  g.restore();
}

/** The robot from above at (x, y), s px long, nose along `ang` (radians, screen): a rounded body, bumper, lidar, status light. */
export function robotTop(g, x, y, s, ang, { moving = true } = {}) {
  const E = env();
  g.save(); g.translate(x, y); g.rotate(ang);
  softShadow(g, 3, 5, s * 0.62, s * 0.5, 0.9);
  const L = s, W = s * 0.74, rr = s * 0.18;
  const body = g.createLinearGradient(0, -W / 2, 0, W / 2);
  body.addColorStop(0, E.night ? '#e08a3a' : '#f39a3f'); body.addColorStop(1, E.night ? '#b0611f' : '#cf6f1e');
  g.fillStyle = body; g.beginPath(); g.roundRect(-L / 2, -W / 2, L, W, rr); g.fill();
  g.strokeStyle = withAlpha('#2a1a0c', 0.55); g.lineWidth = 1.2; g.stroke();
  // the black bumper round the nose
  g.strokeStyle = '#26272a'; g.lineWidth = 3.2; g.beginPath(); g.arc(L / 2 - rr, -W / 2 + rr, rr, -Math.PI / 2, 0); g.lineTo(L / 2, W / 2 - rr); g.arc(L / 2 - rr, W / 2 - rr, rr, 0, Math.PI / 2); g.stroke();
  // the deck plate and the lidar dome at the front
  g.fillStyle = E.night ? '#3b3d42' : '#4a4d54'; g.beginPath(); g.roundRect(-L / 2 + L * 0.12, -W / 2 + W * 0.18, L * 0.5, W * 0.64, rr * 0.5); g.fill();
  g.fillStyle = '#1e1f22'; g.beginPath(); g.arc(L * 0.22, 0, W * 0.17, 0, TAU); g.fill();
  g.fillStyle = withAlpha('#9fd3ff', 0.7); g.beginPath(); g.arc(L * 0.22 - W * 0.05, -W * 0.05, W * 0.06, 0, TAU); g.fill();
  // the status light: green moving, amber stopped
  g.fillStyle = moving ? '#47d16c' : '#f0b429'; g.beginPath(); g.arc(-L * 0.36, 0, W * 0.07, 0, TAU); g.fill();
  g.restore();
}

export function render(canvas, cam, o) {
  const f = o.traj;
  if (!f || f.kind !== 'vcalc') return null;
  let heading = 0;   // the last direction it moved in, kept while it is at rest
  return drawPlane(canvas, o, {
    ground: (g, w, h, opt) => warehouseFloor(g, 0, 0, w, h, opt),
    bodyR: 18,
    body: (g, x, y, s) => {
      const v = s.f.vel(s.t), sp = Math.hypot(v.x, v.y);
      if (sp > 1e-6) heading = Math.atan2(-v.y, v.x);
      else {
        // at rest: face the way it is about to go, or failing that the way it came
        const e = s.f.vel(Math.min(s.f.tMax, s.t + 1e-3)), b = s.f.vel(Math.max(0, s.t - 1e-3));
        if (Math.hypot(e.x, e.y) > 1e-9) heading = Math.atan2(-e.y, e.x); else if (Math.hypot(b.x, b.y) > 1e-9) heading = Math.atan2(-b.y, b.x);
      }
      robotTop(g, x, y, 30, heading, { moving: sp > 1e-6 });
    },
  });
}

/** The card's sketch: a curved path across a floor, the robot at its end. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="60" rx="4" fill="var(--card)"/>
    <path d="M40 0 V60 M100 0 V60 M0 22 H120" stroke="var(--border)" stroke-width="0.8"/>
    <path d="M12 50 C 30 50, 38 14, 62 20 S 96 44, 104 16" fill="none" stroke="var(--ink-faint)" stroke-width="2" stroke-dasharray="3 3"/>
    <path d="M12 50 L 12 50" stroke="var(--disp)" stroke-width="3" stroke-linecap="round"/>
    <circle cx="12" cy="50" r="2.4" fill="var(--card)" stroke="var(--ink)" stroke-width="1.4"/>
    <g transform="translate(104 16) rotate(-70)"><rect x="-7" y="-5" width="14" height="10" rx="2.5" fill="#f39a3f" stroke="#26272a" stroke-width="1"/><circle cx="2" cy="0" r="1.8" fill="#26272a"/></g>
    <path d="M104 16 L 108 4" stroke="var(--vel)" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}
