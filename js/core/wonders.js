// wonders.js — experiments beyond SUVAT: energy, turning, moments, friction, momentum.
//
// Each is one thing a person does by hand and one surprise. A solver returns what every kit's engine does
// (js/core/labs.js `lab`: ok, f, the table, the going-over), and in f what the stage needs to show it: `wonder` (which
// place and apparatus: js/render/wonder3d), `control` (the one thing the student takes hold of), and the motion as
// functions of the time. THE ENGINE CALCULATES (CLAUDE.md rule 4); where a motion has no formula it is stepped here,
// finely, once, and read from the table after that.

import { M, num } from '../notation.js';
import { lab } from './labs.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const pick = (...xs) => xs.find(have) ?? xs[xs.length - 1];
const n = (x, p = 2) => num(x, p, { trim: true });
const sec = (t) => M`${num(t, 2)} [s]`, m = (x, p = 2) => M`${num(x, p)} [m]`, ms = (v, p = 1) => M`${num(v, p)} [m s^-1]`, J = (e, p = 0) => M`${num(e, p)} [J]`;
const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
const RAD = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** Step y' = F(t, y) to where `stop` first turns true (or T), at a fixed small step: { at(t) → y, end }. */
export function step(F, y0, { h = 0.002, T = 30, stop = null } = {}) {
  const ys = [y0.slice()]; let y = y0.slice(), t = 0; const add = (a, b, k) => a.map((v, i) => v + b[i] * k);
  while (t < T - 1e-9) {
    const a = F(t, y), b = F(t + h / 2, add(y, a, h / 2)), c = F(t + h / 2, add(y, b, h / 2)), d = F(t + h, add(y, c, h));
    const y1 = y.map((v, i) => v + (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
    const s = stop ? stop(y, y1, t) : null;
    if (s != null) { const e = add(y, y1.map((v, i) => v - y[i]), s); ys.push(e); return { at: read(ys, h, t + s * h), end: t + s * h }; }
    y = y1; t += h; ys.push(y);
  }
  return { at: read(ys, h, t), end: t };
}
const read = (ys, h, end) => (t) => { const u = clamp(t, 0, end) / h, i = Math.min(Math.floor(u), ys.length - 2), last = i === ys.length - 2, k = last ? clamp((u - i) * h / Math.max(end - i * h, 1e-9), 0, 1) : u - i; return ys[i].map((v, j) => v + (ys[i + 1][j] - v) * k); };

/* ── the bowling ball and the nose: energy ────────────────────────────────
   A 5.4 kg ball on a 6.1 m cable, held to the nose and let go. It swings away, over, and back. No higher than it
   started: so let go, it stops at the nose. Pushed, it has more energy than that, and comes back past it. */
const NOSE = { L: 6.12, low: 0.55, kg: 5.4, R: 0.108, max: 34.5 };
export const noseAngle = (h) => Math.acos(1 - (h - NOSE.low) / NOSE.L) / RAD;
function nose(k) {
  const g = have(k.g) ? k.g : 9.81, th0 = pick(k.th, NOSE.max), push = pick(k.push, 0), { L, low, kg, R } = NOSE;
  if (!(g > 0)) return fail('With no gravity it hangs where it is left: give a value for g.');
  if (!(th0 >= 5 && th0 <= 60)) return fail('Pull the ball back by an angle between 5° and 60°.');
  if (!(push >= 0 && push <= 5)) return fail('Give the push as a speed from 0 to 5 metres a second.');
  // angle from straight down, + towards the far side; it starts on the near side, at −th0
  const F = (t, [a, w]) => [w, -(g / L) * Math.sin(a)], start = [-th0 * RAD, push / L];
  const cross = (i, dir) => (p, q, t) => (t > 0.05 && (dir > 0 ? p[i] < 0 && q[i] >= 0 : p[i] > 0 && q[i] <= 0) ? p[i] / (p[i] - q[i]) : null);
  const down = step(F, start, { stop: cross(0, 1) }), over = step(F, start, { stop: cross(1, -1) });
  // back: at rest again on the near side; pushed, first through where it was let go from
  const turned = step(F, start, { stop: (p, q, t) => (t > over.end + 0.05 && p[1] < 0 && q[1] >= 0 ? p[1] / (p[1] - q[1]) : null) });
  const atNose = push > 0 ? step(F, start, { stop: (p, q, t) => (t > over.end && p[0] > start[0] && q[0] <= start[0] ? (p[0] - start[0]) / (p[0] - q[0]) : null) }) : turned;
  const tMax = turned.end, A = (t) => turned.at(t), ang = (t) => A(t)[0], x = (t) => L * Math.sin(ang(t)), rise = (a) => L * (1 - Math.cos(a)), y = (t) => low + rise(ang(t));
  const v = (t) => L * A(t)[1], h0 = rise(th0 * RAD), hTop = h0 + (push * push) / (2 * g), Ep = (t) => kg * g * rise(ang(t)), Ek = (t) => 0.5 * kg * v(t) ** 2, all = kg * g * hTop, vLow = Math.sqrt(2 * g * hTop);
  const body = { key: 'ball', name: 'Ball', sprite: 'none', t0: 0, tEnd: tMax, pos: (t) => ({ x: x(t), y: y(t) }), vel: (t) => { const a = ang(t), s = v(t); return { x: s * Math.cos(a), y: s * Math.sin(a) }; }, speed: (t) => Math.abs(v(t)) };
  const acc = (t) => { const a = ang(t), s = v(t), at = -g * Math.sin(a), ar = (s * s) / L; return { x: at * Math.cos(a) - ar * Math.sin(a), y: at * Math.sin(a) + ar * Math.cos(a) }; };
  const hit = push > 0;
  const r = lab({ id: 'nose', g, tMax, bodies: [body], th: th0, push, h0, hTop,
    scene: { backdrop: 'lab', box: { xLo: -4.2, xHi: 4.2, yLo: 0, yHi: 3 }, props: [] },
    title: hit ? `Back at your nose, still doing ${n(push, 1)} m s⁻¹.` : 'It stops at your nose.',
    cols: ['Time', 'Energy of height', 'Energy of motion'], units: ['J', 'J'], dp: [0, 0], hot: [0, 1],
    vals: (t) => [Ep(t), Ek(t)],
    beats: [
      { t: 0, h: hit ? 'Pushed' : 'Let go', say: hit ? `The ball is ${m(h0)} above its lowest point, and you push it off at ${ms(push)}. So it starts with the energy of its height and a little more.` : `The ball is held at your nose, ${m(h0)} above its lowest point, and let go. All its energy is energy of height.`, eq: M`E = mgh = ${n(kg, 1)} × ${n(g)} × ${num(h0, 2)} = ${num(kg * g * h0, 0)} [J]` },
      { t: down.end, h: 'At the bottom', say: `The height is spent: every joule of it is now speed. It passes at ${ms(vLow)}.`, eq: M`v = sqrt(2gh) = ${num(vLow, 1)} [m s^-1]` },
      { t: over.end, h: 'The far side', say: `It climbs until the speed is spent again: ${m(hTop)} up${hit ? ', higher than you let it go from' : ', exactly as high as your nose'}.` },
      hit ? { t: atNose.end, h: 'Back at your nose', say: `Here it has just the energy it left with: the height, and the push. So it goes past your nose at the ${ms(push)} you gave it, and on up.` }
        : { t: tMax, h: 'Back at your nose', say: 'To go one millimetre further it would have to climb higher than it started, and it has no energy to do that with. It stops, and it hangs there for an instant, touching your nose.' },
    ],
    work: [{ f: M`h = L(1 - cos theta)`, s: M`${n(L)} × (1 - cos ${n(th0, 1)}°)`, r: M`${num(h0, 2)} [m]` },
      ...(hit ? [{ f: M`1/2 mv^2 + mgh = mgH`, s: M`H = ${num(h0, 2)} + ${n(push, 1)}^2/(2 × ${n(g)})`, r: M`H = ${num(hTop, 2)} [m]` }] : []),
      { f: M`v = sqrt(2gH)`, s: M`sqrt(2 × ${n(g)} × ${num(hTop, 2)})`, r: M`${num(vLow, 1)} [m s^-1]` }] });
  Object.assign(r.f, { wonder: 'nose', accel: acc, L, low, R, kg, angle: ang, all, hit, tNose: atNose.end, tLow: down.end, tFar: over.end, pivot: low + L, energy: { rows: [['height', Ep], ['motion', Ek]], all },
    graph: { s: [{ label: 'Height above the lowest point', fn: (t) => rise(ang(t)) }], v: [{ label: 'Speed', fn: (t) => Math.abs(v(t)) }], a: [{ label: 'Along its path', fn: (t) => -g * Math.sin(ang(t)) * Math.sign(1) }] },
    control: { key: 'th', lo: 12, hi: NOSE.max, unit: '°', at: () => ({ x: -L * Math.sin(th0 * RAD), y: low + h0, z: 0 }), drag: (px, py) => clamp(Math.round(Math.atan2(-px, low + L - py) / RAD * 2) / 2, 12, NOSE.max), r: R, letGo: true, hint: 'pull the ball back', say: (q) => `Held ${num(q.low + q.h0, 2)} m up${q.low + q.h0 > 1.55 ? ', at the nose' : ''}` } });
  return r;
}

export const WONDER_SOLVERS = { nose };
