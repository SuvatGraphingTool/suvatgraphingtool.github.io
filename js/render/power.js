// power.js — the stage for a vehicle driven at a power against a resistance: a
// country road, level or up (or down) a hill at its true angle, the camera
// riding with the car while the distance posts go by. Over it the forces along
// the road — the driving force P ⁄ v forwards, the resistance and the weight's
// part down the hill — each to one scale and labelled; a speedometer reads the
// speed. When the engine is cut the driving force goes and the brake lights come on.
//
// Everything drawn is read from js/core/power.js (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, unview, stroke } from './util.js';
import { env, paper, skyscape, rng } from './scenery.js';
import { car, phaseFor } from './figures.js';
import { T, num } from '../notation.js';

const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'power') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 3); for (const b of HB) Lb.reserve(b);

  const s = f.pos(t), v = f.vel(t), cut = f.tCut != null && t >= f.tCut;
  const ang = Math.asin(f.sa) * (f.up ? 1 : -1), Lc = clamp(w * 0.16, 90, 190), k = Lc / 4.5;     // a car about 4.5 m long
  const cx = w * 0.5, cy = h * 0.62;
  // ── the sky, then the ground and the road turned to the hill's angle about the car
  skyscape(g, 0, 0, w, h * 0.55, { seed: 31, far: 'hills', sun: true });
  g.fillStyle = E.night ? '#3b4732' : '#7f9a5c'; g.fillRect(0, h * 0.55, w, h * 0.45);
  g.save(); g.translate(cx, cy); g.rotate(-ang);
  const span = w * 1.6;
  g.fillStyle = E.night ? '#3b4732' : '#7f9a5c'; g.fillRect(-span, 0, span * 2, h * 2);
  g.fillStyle = E.night ? '#2c2f33' : '#5b5f64'; g.fillRect(-span, -2, span * 2, 16);
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2; g.setLineDash([22, 18]); g.lineDashOffset = (s * k) % 40; g.beginPath(); g.moveTo(-span, 6); g.lineTo(span, 6); g.stroke(); g.setLineDash([]);
  // the distance posts, every so many metres, going by
  const step = [5, 10, 20, 50, 100, 200].find((q) => q * k >= 120) || 200;
  for (let m0 = Math.floor((s - span / k) / step) * step; m0 <= s + span / k; m0 += step) {
    const x = (m0 - s) * k; if (m0 < 0) continue;
    g.fillStyle = '#f4f1ea'; g.fillRect(x - 3, -46, 6, 44); g.fillStyle = '#c23a2c'; g.fillRect(x - 3, -46, 6, 8);
    g.save(); g.rotate(ang); g.font = '700 13px system-ui, sans-serif'; g.fillStyle = P.ink; g.textAlign = 'center'; g.fillText(T`${m0} [m]`, x * Math.cos(ang), -56 + x * Math.sin(-ang) * 0); g.restore();
  }
  // trees and a hedge beside the road, for the sense of speed
  { const r = rng(9); for (let i = 0; i < 26; i++) { const wx = ((r() * 2400 - s * k * 0.9) % 2400 + 2400) % 2400 - 1200; const y0 = -20 - r() * 30; g.fillStyle = E.night ? '#24331f' : '#4f7a3a'; g.beginPath(); g.arc(wx, y0 - 30, 18 + r() * 10, 0, Math.PI * 2); g.fill(); g.fillStyle = '#5a4630'; g.fillRect(wx - 3, y0 - 14, 6, 14 + Math.abs(y0)); } }
  // the car, front at the middle
  car(g, Lc / 2, 0, Lc, P, { dir: 1, phase: phaseFor('car', Lc, s * k), brake: cut && v > 0 });
  // the forces along the road, to one scale (ink: a force has no hue, rule 2)
  const D = !cut && f.P && v > 0.05 ? f.P / v : 0, Fmax = Math.max(D, f.R + Math.max(0, f.Wd), f.R, 1) * 1.05, sc = clamp(w * 0.18, 70, 170) / Fmax;
  const yF = -Lc * 0.2;
  if (D > 0) { arrow(g, Lc / 2 + 4, yF, Lc / 2 + 4 + D * sc, yF, { color: P.ink, width: 2.8, head: 10 }); }
  if (f.R > 0) arrow(g, -Lc / 2 - 4, yF, -Lc / 2 - 4 - f.R * sc, yF, { color: P.ink, width: 2.4, head: 9 });
  const wd = f.up ? -1 : 1;   // the weight's part points down the hill: backwards climbing, forwards descending
  if (f.hill) arrow(g, 0, -Lc * 0.45, wd * f.Wd * sc, -Lc * 0.45, { color: P.ink, width: 2.2, head: 9 });
  g.restore();
  // their labels, upright
  const at = (x, y) => ({ x: cx + x * Math.cos(-ang) - y * Math.sin(-ang), y: cy + x * Math.sin(-ang) + y * Math.cos(-ang) });
  if (D > 0) { const q = at(Lc / 2 + 4 + D * sc + 10, yF); Lb.add(T`P/v = ${sf(D)} [N]`, q.x, q.y + 4, { color: P.ink, size: 13, weight: 800, align: 'left', pri: 9, maxPush: 24 }); }
  if (f.R > 0) { const q = at(-Lc / 2 - 4 - f.R * sc - 10, yF); Lb.add(T`R = ${sf(f.R)} [N]`, q.x, q.y + 4, { color: P.ink, size: 13, weight: 800, align: 'right', pri: 9, maxPush: 24 }); }
  if (f.hill) { const wd2 = f.up ? -1 : 1, q = at(wd2 * (f.Wd * sc + 8), -Lc * 0.45); Lb.add(T`m g sin alpha = ${sf(f.Wd)} [N]`, q.x, q.y - 8, { color: P.ink, size: 13, weight: 800, align: f.up ? 'right' : 'left', pri: 8, maxPush: 24 }); }
  if (cut) Lb.add('engine cut', cx, cy - Lc * 0.9, { color: P.mark, size: 14, weight: 800, pri: 10, maxPush: 20 });
  Lb.draw(g, w, h);

  // ── the speedometer
  unview(g);
  const R0 = phone ? 34 : 46, gx = w - R0 - 24, gy = phone ? h - R0 - 20 : HB[0].h + R0 + 24;
  paper(g, gx - R0 - 12, gy - R0 - 12, 2 * R0 + 24, 2 * R0 + 34);
  const vmax = Math.max(...Array.from({ length: 41 }, (_, i) => f.vel((f.tMax * i) / 40)), 1) * 1.2;
  g.strokeStyle = withAlpha(P.ink, 0.5); g.lineWidth = 3; g.beginPath(); g.arc(gx, gy, R0, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
  const na = Math.PI * 0.75 + (Math.PI * 1.5 * clamp(v, 0, vmax)) / vmax;
  stroke(g, [{ x: gx, y: gy }, { x: gx + Math.cos(na) * R0 * 0.86, y: gy + Math.sin(na) * R0 * 0.86 }], { color: P.vel, width: 3 });
  g.save(); g.font = '700 14px system-ui, sans-serif'; g.fillStyle = P.vel; g.textAlign = 'center'; g.fillText(T`${sf(v)} [m s^-1]`, gx, gy + R0 + 14); g.restore();
  return null;
}

/** The card's sketch: a car on a hill, its driving force. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="60" fill="#cfe3f1"/><path d="M0 52 L120 34 L120 60 L0 60z" fill="#7f9a5c"/><path d="M0 50 L120 32" stroke="#5b5f64" stroke-width="5"/>
    <g transform="translate(58 38) rotate(-8.5)"><rect x="-16" y="-9" width="30" height="8" rx="3" fill="#c23a2c"/><circle cx="-9" cy="-1" r="3" fill="#222"/><circle cx="8" cy="-1" r="3" fill="#222"/></g>
    <path d="M78 33 L98 30" stroke="#222" stroke-width="2"/><path d="M98 30 l-5 -3 v6z" fill="#222"/>
  </svg>`;
}
