// wonders.js — experiments beyond SUVAT: energy, turning, moments, friction, momentum, waves.
//
// Each is one thing the student does with their own hand and one surprise. A solver returns what every kit's engine does
// (js/core/labs.js `lab`: ok, f, the table, the going-over), and in f what the stage needs to show it: `wonder` (which
// place and apparatus: js/render/wonder3d), `control` (the one thing the student takes hold of), and the motion as
// functions of the time. THE ENGINE CALCULATES (CLAUDE.md rule 4); where a motion has no formula it is stepped here,
// finely, once, and read from the table after that.
//
// AT THE STUDENT'S LEVEL. The going-over uses only what GCSE and A-level physics teach: `uses` names the formulas
// (each with where it is met), and `asks` are the questions a student is most likely to have, answered from the engine's
// own numbers (js/recap.js shows them in Ask Suvat's panel). Each beat is a question they would ask; its `eq` answers it
// in steps, formula first; the last beat says WHY it happened, in words, and `because` is that in one line.

import { M, num } from '../notation.js';
import { lab } from './labs.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const pick = (...xs) => xs.find(have) ?? xs[xs.length - 1];
const n = (x, p = 2) => num(x, p, { trim: true });
const sec = (t) => M`${num(t, 2)} [s]`, m = (x, p = 2) => M`${num(x, p)} [m]`, ms = (v, p = 1) => M`${num(v, p)} [m s^-1]`, J = (e, p = 0) => M`${num(e, p)} [J]`;
/** A line of maths a student can follow: the formula, then their numbers put into it, then what comes out. */
const STEPS = ['Formula', 'Numbers in', 'Answer'];
const steps = (...rows) => `<span class="eqs">${rows.map((r, i) => (r ? `<span class="eql"><small>${STEPS[i]}</small><span>${r}</span></span>` : '')).join('')}</span>`;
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
  const g = have(k.g) ? k.g : 9.81, th0 = pick(k.th, NOSE.max), atFace = th0 > NOSE.max - 1.6, push = pick(k.push, 0), { L, low, kg, R } = NOSE;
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
    title: hit ? 'Pushed, it has enough to hit you.' : atFace ? 'It stops right in front of your nose.' : 'It stops exactly where you let go.',
    because: hit ? 'Your push gave it extra energy to spend.' : 'Higher needs more energy than you gave it.',
    cols: ['Time', 'Energy of height', 'Energy of motion'], units: ['J', 'J'], dp: [0, 0], hot: [0, 1],
    vals: (t) => [Ep(t), Ek(t)],
    uses: [{ f: M`E_p = mgh`, at: 'GCSE' }, { f: M`E_k = 1/2 mv^2`, at: 'GCSE' }],
    asks: [
      { q: 'Why can’t it come back higher?', a: `<p>To get higher it would need more ${M`mgh`} than it had when you let go. All the energy it has is what it started with, and that runs out at exactly the same height.</p>` },
      { q: 'Would a heavier ball hit me?', a: `<p>No. Its height energy is ${M`mgh`} and its motion energy is ${M`1/2 mv^2`}. There is an ${M`m`} in both, so it cancels: any ball stops at the height it started from.</p>` },
    ],
    beats: [
      { t: 0, h: 'How much energy does it start with?', eq: steps(M`E_p = mgh`, M`${n(kg, 1)} × ${n(g)} × ${num(h0, 2)}`, M`${num(kg * g * h0, 0)} [J]`), say: hit ? `Pulling the ball back lifts it ${m(h0)}, and that stores this much energy. Then you push it as well, and that adds ${M`1/2 mv^2 = ${num(0.5 * kg * push * push, 0)} [J]`} more.` : `Pulling the ball back lifts it ${m(h0)}. That is the only energy anybody gives it.` },
      { t: down.end, h: 'How fast is it at the bottom?', eq: steps(M`1/2 mv^2 = mgh`, M`v = sqrt(2gh) = sqrt(2 × ${n(g)} × ${num(hTop, 2)})`, M`${num(vLow, 1)} [m s^-1]`), say: 'All the height has gone, so all of that energy is now speed. This is the fastest it ever goes.' },
      { t: over.end, h: 'How high can it climb again?', eq: steps(M`mgh = 1/2 mv^2`, M`h = v^2/(2g) = ${num(vLow, 2)}^2/(2 × ${n(g)})`, M`${num(hTop, 2)} [m]`), say: hit ? 'It climbs until the speed runs out. It had your push as well, so it gets higher than you let it go from.' : 'It climbs until the speed runs out. The same energy buys the same height, and not a millimetre more.' },
      hit ? { t: atNose.end, h: 'So why does it hit you?', say: `At your nose it has spent exactly the energy of the height. What it has left is the ${M`${num(0.5 * kg * push * push, 0)} [J]`} you put in with your push, so it is still moving when it gets to you.` }
        : { t: tMax, h: 'So why can’t it hit you?', say: `Its path curves upwards. To move even a little past ${atFace ? 'your nose' : 'where you let go'}, it would have to go higher than you lifted it. That takes more than ${M`${num(all, 0)} [J]`}, and nobody gave it any more. So it stops, and swings away again.` },
    ],
    work: [{ f: M`h = L(1 - cos theta)`, s: M`${n(L)} × (1 - cos ${n(th0, 1)}°)`, r: M`${num(h0, 2)} [m]` },
      ...(hit ? [{ f: M`1/2 mv^2 + mgh = mgH`, s: M`H = ${num(h0, 2)} + ${n(push, 1)}^2/(2 × ${n(g)})`, r: M`H = ${num(hTop, 2)} [m]` }] : []),
      { f: M`v = sqrt(2gH)`, s: M`sqrt(2 × ${n(g)} × ${num(hTop, 2)})`, r: M`${num(vLow, 1)} [m s^-1]` }] });
  Object.assign(r.f, { wonder: 'nose', tiles: (t) => [{ k: 'Height', v: num(r.f.pos(t).y - low, 2), unit: 'm', hue: 'disp' }, { k: 'Speed', v: num(Math.hypot(r.f.vel(t).x, r.f.vel(t).y), 2), unit: 'm s⁻¹', hue: 'vel' }], accel: acc, L, low, R, kg, angle: ang, all, hit, tNose: atNose.end, tLow: down.end, tFar: over.end, pivot: low + L, energy: { rows: [['height', Ep], ['motion', Ek]], all },
    graph: { s: [{ label: 'Height above the lowest point', fn: (t) => rise(ang(t)) }], v: [{ label: 'Speed', fn: (t) => Math.abs(v(t)) }], a: [{ label: 'Along its path', fn: (t) => -g * Math.sin(ang(t)) * Math.sign(1) }] },
    control: { key: 'th', lo: 10, hi: NOSE.max, unit: '°', at: () => ({ x: -L * Math.sin(th0 * RAD), y: low + h0, z: 0 }), drag: (px, py) => clamp(Math.round(Math.atan2(-px, low + L - py) / RAD * 2) / 2, 10, NOSE.max), r: R, letGo: true, pull: 0.34, draw: NOSE.max, way: [0, 1], hint: 'Pull it to your nose', say: (q) => (q.th > NOSE.max - 1.6 ? 'It is touching your nose. Let go.' : 'Closer. Right up to your nose.') } });
  return r;
}

/* ── arms in: turning ─────────────────────────────────────────────────────
   Someone turns freely on a turntable, a weight in each hand, arms out. They pull the weights in. Nothing outside turns
   them, so spread × spin (angular momentum) cannot change: less spread, more spin. */
const SPIN = { out: 0.80, body: 1.9, arm: 3.2, rev: 0.35, pull: [0.55, 1.75], T: 4.6 };
const ease = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
function spin(k) {
  const kg = pick(k.kg, 3), rin = pick(k.rin, 0.16), rev = pick(k.rev, SPIN.rev);
  if (!(kg >= 0 && kg <= 20)) return fail('Give the weight in each hand from 0 to 20 kg.');
  if (!(rin >= 0.1 && rin <= SPIN.out)) return fail(`The hands can be from 0.1 m to ${num(SPIN.out, 1)} m from the middle.`);
  if (!(rev > 0 && rev <= 1.5)) return fail('Give the spin to start with, up to 1.5 turns a second.');
  const I = (r) => SPIN.body + 2 * kg * r * r + (2 * SPIN.arm * r * r) / 3, L = I(SPIN.out) * rev * 2 * Math.PI, w = (r) => L / I(r);
  const [a, b] = SPIN.pull, r = (t) => SPIN.out + (rin - SPIN.out) * ease((t - a) / (b - a));
  const turn = step((t) => [w(r(t))], [0], { h: 0.004, T: SPIN.T }).at, rps = (t) => w(r(t)) / (2 * Math.PI), Ek = (t) => 0.5 * L * w(r(t));
  const wIn = w(rin) / (2 * Math.PI), times = wIn / rev, few = times < 1.15;
  const hand = { key: 'hand', name: 'Weight', sprite: 'none', t0: 0, tEnd: SPIN.T, pos: (t) => ({ x: r(t) * Math.cos(turn(t)[0]), y: r(t) * Math.sin(turn(t)[0]) }), vel: (t) => { const q = turn(t)[0], s = r(t) * w(r(t)); return { x: -s * Math.sin(q), y: s * Math.cos(q) }; }, speed: (t) => r(t) * w(r(t)) };
  const res = lab({ id: 'spin', g: 9.81, tMax: SPIN.T, bodies: [hand], kg, rin, rev,
    scene: { backdrop: 'lab', box: { xLo: -1.2, xHi: 1.2, yLo: 0, yHi: 2 }, props: [] },
    title: few ? 'Barely any faster: the weights hardly moved in.' : `${num(times, 1)} times faster, and nobody pushed.`,
    cols: ['Time', 'Spread', 'Spin', 'Spread × spin'], units: ['kg m^2', 'rad s^-1', 'kg m^2 s^-1'], dp: [2, 2, 1], hot: [2],
    vals: (t) => [I(r(t)), w(r(t)), L],
    beats: [
      { t: 0, h: 'Arms out', say: `Turning freely, once every ${sec(1 / rev)}. The weights are far from the middle, so there is a lot of spread: ${M`I = ${num(I(SPIN.out), 1)} [kg m^2]`}.` },
      { t: (a + b) / 2, h: 'Pulling in', say: 'The weights would go straight on if they were let. Your arms haul them inwards across their path, and that is hard work: it is where the extra speed comes from.' },
      { t: b, h: 'Arms in', say: `The spread is down to ${M`${num(I(rin), 1)} [kg m^2]`}. Nothing outside has turned you, so spread times spin must still be the same, and the spin goes up to make it so.`, eq: M`I omega = ${num(I(rin), 2)} × ${num(w(rin), 2)} = ${num(L, 1)} [kg m^2 s^-1]` },
      { t: SPIN.T, h: 'Still going', say: 'It goes on like this for as long as the arms stay in. Let the weights out and the spin drops straight back to what it was: the turning was never yours to add to.' },
    ],
    work: [{ f: M`I = I_0 + 2mr^2`, s: M`${num(I(0), 1)} + 2 × ${n(kg)} × ${n(SPIN.out)}^2 + arms`, r: M`${num(I(SPIN.out), 2)} [kg m^2]` }, { f: M`I_1 omega_1 = I_2 omega_2`, s: M`omega_2 = ${num(I(SPIN.out), 2)} × ${num(rev * 2 * Math.PI, 2)}/${num(I(rin), 2)}`, r: M`${num(w(rin), 2)} [rad s^-1]` }] });
  Object.assign(res.f, { wonder: 'spin', L, I, w, r, rps, out: SPIN.out, turn: (t) => turn(t)[0], Ek, times, Imax: I(SPIN.out), wmax: w(Math.min(rin, 0.16)), accel: (t) => { const q = turn(t)[0], s = r(t) * w(r(t)) ** 2; return { x: -s * Math.cos(q), y: -s * Math.sin(q) }; },
    graph: { s: [{ label: 'How far out the weights are', fn: r }], v: [{ label: 'Turns a second', fn: rps }], a: [{ label: 'Energy of the spin', fn: Ek }] }, graphUnits: ['m', 's⁻¹', 'J'], graphNames: ['Reach–time', 'Spin–time', 'Energy–time'],
    control: { key: 'rin', letGo: true, hint: 'pull a weight in', r: 0.09, say: (q) => (q.rin > 0.7 ? 'Arms out' : `Weights ${num(q.rin, 2)} m from the middle`) } });
  return res;
}

/* ── the egg and the sheet: impulse ───────────────────────────────────────
   An egg is thrown at a wall, or at a hanging sheet. Either way it has the same momentum to lose, so force × time is the
   same. The wall takes a few thousandths of a second over it, the sheet a hundred times longer, with a hundredth of the
   force. The film is slowed for the flight and slowed again for the stop: real(t) is the clock on the wall. */
const EGG = { m: 0.058, breaks: 35, D: 3.15, from: [-1.45, 1.78], at: 1.42, wind: 0.16, slowFly: 5, stopFilm: 2.6, after: 1.6, give: { wall: 0.004, sheet: 0.56 } };
function egg(k) {
  const g = have(k.g) ? k.g : 9.81, v = pick(k.v, 18), into = pick(k.into, 1) ? 'sheet' : 'wall', { m: kg, breaks, D, from, at, wind, stopFilm } = EGG, s = pick(k.give, EGG.give[into]);
  if (!(g >= 0)) return fail('Give g as a number of metres a second squared.');
  if (!(v >= 5 && v <= 40)) return fail('Throw it at from 5 to 40 metres a second.');
  if (!(s > 0 && s <= 2)) return fail('The distance it stops in can be up to 2 m.');
  // aimed to arrive at the middle of the target: the flatter of the two throws that do
  const dy = at - from[1], q = v * v, disc = q * q - g * (g * D * D + 2 * dy * q); if (disc < 0) return fail('Thrown that gently it does not reach.');
  const th = g > 0 ? Math.atan((q - Math.sqrt(disc)) / (g * D)) : Math.atan(dy / D), ux = v * Math.cos(th), uy = v * Math.sin(th), fly = D / ux, vy = uy - g * fly, hit = Math.hypot(ux, vy);
  // it is stopped by a steady force over the distance the target gives
  const p = kg * hit, stop = (2 * s) / hit, F = p / stop, whole = F <= breaks, flyFilm = Math.max(0.7, fly * EGG.slowFly), t1 = wind + flyFilm, t2 = t1 + stopFilm, tMax = t2 + EGG.after;
  const real = (t) => (t <= wind ? 0 : t <= t1 ? ((t - wind) / flyFilm) * fly : t <= t2 ? fly + ((t - t1) / stopFilm) * stop : fly + stop + (t - t2)), slow = (t) => (t <= wind || t > t2 ? 1 : t <= t1 ? flyFilm / fly : stopFilm / stop);
  const speed = (t) => { const r = real(t); return t <= wind ? 0 : r <= fly ? Math.hypot(ux, uy - g * r) : Math.max(0, hit * (1 - (r - fly) / stop)); }, force = (t) => (t > t1 && t < t2 ? F : 0), given = (t) => { const r = clamp((real(t) - fly) / stop, 0, 1); return t <= t1 ? 0 : s * (2 * r - r * r); };
  const pos = (t) => { const r = Math.min(real(t), fly); return t <= t1 ? { x: from[0] + ux * r, y: from[1] + uy * r - 0.5 * g * r * r } : { x: from[0] + D + (into === 'sheet' ? given(t) : 0), y: at }; };
  const vel = (t) => { const r = real(t); return t <= wind ? { x: 0, y: 0 } : r < fly ? { x: ux, y: uy - g * r } : { x: speed(t), y: 0 }; };
  const body = { key: 'egg', name: 'Egg', sprite: 'none', t0: wind, tEnd: t2, pos, vel, speed }, ms1 = (x) => (x < 0.01 ? num(x * 1000, 1) : num(x * 1000, 0));
  const other = EGG.give[into === 'sheet' ? 'wall' : 'sheet'], Fo = p * hit / (2 * other);
  const res = lab({ id: 'egg', g, tMax, bodies: [body], v, into: into === 'sheet' ? 1 : 0,
    scene: { backdrop: 'lab', box: { xLo: -2.6, xHi: 2.6, yLo: 0, yHi: 2.6 }, props: [] },
    title: whole ? 'Not a crack, however hard you fire it.' : `Smashed: ${num(F, 0)} N on the shell.`,
    because: into === 'sheet' ? 'A longer stop needs a smaller force.' : 'No time to stop means a huge force.',
    clock: (t) => Math.min(real(t), fly + stop), clockDp: 3, cols: ['Time', 'Momentum', 'Force on the egg'], units: ['kg m s^-1', 'N'], dp: [2, 0], hot: [1],
    vals: (t) => [kg * (t <= wind ? v : speed(t)), force(t)],
    uses: [{ f: M`p = mv`, at: 'GCSE' }, { f: M`s = 1/2 (u + v)t`, at: 'SUVAT' }, { f: M`F = (Delta p)/t`, at: 'GCSE' }],
    asks: [
      { q: 'Why does more time mean less force?', a: `<p>The egg has the same momentum to lose either way: ${M`${num(p, 2)} [kg m s^-1]`}. The force is that momentum shared out over the time, ${M`F = (Delta p)/t`}. Take a hundred times longer and you need a hundredth of the force.</p>` },
      { q: 'Where is this used in real life?', a: '<p>Airbags, seat belts, crumple zones, crash mats and cycle helmets. None of them changes how much momentum you lose. They all make losing it take longer, so the force on you is smaller. Bending your knees when you land does the same.</p>' },
    ],
    beats: [
      { t: wind, h: 'How much momentum does it have?', eq: steps(M`p = mv`, M`${n(kg, 3)} × ${num(hit, 1)}`, M`${num(p, 2)} [kg m s^-1]`), say: 'This is what has to be taken away to stop the egg. It is the same whatever the egg hits.' },
      { t: (t1 + t2) / 2, h: into === 'sheet' ? 'How long does the sheet take to stop it?' : 'How long does the wall take to stop it?', eq: steps(M`s = 1/2 (u + v)t`, M`${n(s, 3)} = 1/2 (${num(hit, 1)} + 0)t`, M`t = ${num(stop, stop < 0.01 ? 5 : 3)} [s]`), say: into === 'sheet' ? `The sheet moves back with the egg, by ${m(s)}. So the egg has all of that distance to slow down in.` : 'The wall does not move at all. The egg can only slow down by as much as its own shell squashes: four millimetres.' },
      { t: t2, h: 'So how hard is it pushed?', eq: steps(M`F = (Delta p)/t`, M`${num(p, stop < 0.01 ? 3 : 2)}/${num(stop, stop < 0.01 ? 5 : 3)}`, M`${num(F, 0)} [N]`), say: whole ? `An eggshell breaks at about ${M`${n(breaks)} [N]`}. This is nowhere near it.` : `An eggshell breaks at about ${M`${n(breaks)} [N]`}. ${F > 3 * breaks ? `This is ${num(F / breaks, 0)} times that.` : 'This is over that.'}` },
      { t: tMax, h: whole ? 'So why doesn’t it break?' : 'So why does it break?', say: into === 'sheet' ? `A wall and the sheet both have to take away the same momentum. The wall will not move, so it has to do it all at once. The sheet moves back with the egg and takes ${num(Fo / F, 0)} times longer, so it only has to push ${num(Fo / F, 0)} times less. ${whole ? 'Airbags save people in the same way.' : ''}` : `A sheet would have to take away the same momentum. But a sheet moves back, and a wall does not, so the wall has to do the whole job in ${M`${ms1(stop)} [ms]`}. The same job in ${num(F / Fo, 0)} times less time takes ${num(F / Fo, 0)} times the push.` },
    ],
    work: [{ f: M`t = 2s/v`, s: M`2 × ${n(s, 3)}/${num(hit, 1)}`, r: M`${num(stop, stop < 0.01 ? 5 : 3)} [s]` }, { f: M`Ft = mv`, s: M`F × ${num(stop, stop < 0.01 ? 5 : 3)} = ${n(kg, 3)} × ${num(hit, 1)}`, r: M`F = ${num(F, 0)} [N]` }] });
  Object.assign(res.f, { wonder: 'egg', sheet: into === 'sheet', whole, F, Fo, stop, stopo: p / Fo, p, hit, t1, t2, wind, give: s, given, force, real, slow, breaks, from, D, at, dir: th,
    clock: (t) => Math.min(real(t), fly + stop), graph: { s: [{ label: 'Momentum', fn: (t) => kg * speed(t) }], v: [{ label: 'Speed', fn: speed }], a: [{ label: 'Force on the egg', fn: force }] }, graphUnits: ['kg m s⁻¹', 'm s⁻¹', 'N'], graphNames: ['Momentum–film', 'Speed–film', 'Force–film'],
    control: { key: 'v', letGo: true, r: 0.06, way: [-1, 0.45], hint: 'Pull the egg back', say: (z) => `Let go: it will leave at ${num(z.v, 0)} metres a second` } });
  return res;
}

/* ── a walk along a trolley: momentum ─────────────────────────────────────
   Someone walks along a trolley that rolls freely. Nothing outside pushes either of them along, so their momenta are
   always equal and opposite, and the point they balance about stays where it is. */
const WALK = { M: 65, x0: -1.35, end: 1.6, bell: 3.02, arm: 0.52, start: 0.2, pace: 0.95, after: 1.6 };
function walk(k) {
  const M0 = pick(k.M, WALK.M), mt = pick(k.m, 32.5), D = pick(k.d, 3), { x0, end, bell, arm, start, pace } = WALK;
  if (!(M0 > 0 && M0 <= 300 && mt > 0 && mt <= 5000)) return fail('Give both masses in kilograms: the car’s up to 300, the plank’s up to 5000.');
  if (!(D >= 0.5 && D <= 3.2)) return fail('The plank is long enough to drive from 0.5 to 3.2 metres.');
  const T = (D / pace) * 1.25, tMax = start + T + WALK.after, u = (t) => clamp((t - start) / T, 0, 1), s = (t) => D * ease(u(t)), ds = (t) => (t > start && t < start + T ? (D * 6 * u(t) * (1 - u(t))) / T : 0), a = mt / (M0 + mt), b = M0 / (M0 + mt);
  const you = (t) => a * s(t), car = (t) => -b * s(t), vy = (t) => a * ds(t), vc = (t) => -b * ds(t), rings = a * D >= bell - arm - 1e-9, popAt = (() => { if (!rings) return Infinity; let lo = start, hi = start + T; for (let i = 0; i < 40; i++) { const q = (lo + hi) / 2; if (a * s(q) < bell - arm) lo = q; else hi = q; } return hi; })(), xc0 = x0 + end, com = (M0 * x0 + mt * xc0) / (M0 + mt);
  const dds = (t) => (t > start && t < start + T ? (D * 6 * (1 - 2 * u(t))) / (T * T) : 0);
  const mk = (key, name, x, v, second) => ({ key, name, second, sprite: 'none', t0: start, tEnd: start + T, pos: (t) => ({ x: x(t), y: 0 }), vel: (t) => ({ x: v(t), y: 0 }), speed: (t) => Math.abs(v(t)) });
  const p = M0 * vy(start + T / 2), r = lab({ id: 'walk', g: 9.81, tMax, bodies: [mk('you', 'The car', you, vy), mk('trolley', 'The plank', car, vc, true)], M: M0, m: mt, d: D,
    scene: { backdrop: 'lab', box: { xLo: -4, xHi: 3, yLo: 0, yHi: 2.4 }, props: [] },
    title: rings ? 'On a heavy plank, it gets there.' : `It drove ${n(D, 1)} m and got ${num(a * D, 1)} m.`,
    because: rings ? 'Something heavy hardly moves when you push it.' : 'To go forwards, it had to push the plank back.',
    cols: ['Time', 'The car moved', 'The plank moved'], units: ['m', 'm'], dp: [2, 2], hot: [0, 1],
    vals: (t) => [you(t), car(t)],
    uses: [{ f: M`p = mv`, at: 'GCSE' }, { f: M`m_1 v_1 = m_2 v_2`, at: 'GCSE' }],
    asks: [
      { q: 'Why don’t real roads move back?', a: '<p>They do. Every car that pulls away pushes the whole Earth backwards with the same momentum. But the Earth’s mass is so enormous that its speed comes out far too small for anything to measure.</p>' },
      { q: 'What if the plank were very heavy?', a: `<p>Its momentum always has to match the car’s: ${M`m_1 v_1 = m_2 v_2`}. With a big mass it only needs a tiny speed to do that, so it hardly moves. The ground is the same thing taken to the limit: it has the mass of the Earth.</p>` },
    ],
    beats: [
      { t: 0, h: 'How much momentum is there to start with?', eq: steps(M`p = mv`, M`${n(M0)} × 0 + ${n(mt, 1)} × 0`, M`0`), say: 'Nothing is moving. And nothing outside pushes the car or the plank along, so the total has to stay nothing, whatever the car does.' },
      { t: start + T / 2, h: 'How fast does the plank go?', eq: steps(M`m_1 v_1 = m_2 v_2`, M`${n(M0)} × ${num(vy(start + T / 2), 2)} = ${n(mt, 1)} × v_2`, M`v_2 = ${num(-vc(start + T / 2), 2)} [m s^-1]`), say: `The car goes forwards, so the plank must go backwards with exactly as much momentum. ${mt < M0 - 1 ? 'It is lighter than the car, so it has to go faster.' : mt > M0 + 1 ? 'It is much heavier than the car, so it hardly has to move.' : 'It weighs the same as the car, so it goes just as fast.'}` },
      { t: start + T, h: 'How far does each one get?', eq: steps(M`m_1 s_1 = m_2 s_2`, M`${n(M0)} × s_1 = ${n(mt, 1)} × s_2`, M`s_1 = ${num(a * D, 2)} [m], s_2 = ${num(b * D, 2)} [m]`), say: `They move for the same time, so the distances share out as the speeds do. Between them they make the ${m(D, 1)} that the wheels turned.` },
      { t: tMax, h: rings ? 'So why does it get there now?' : 'So why doesn’t it get there?', say: rings ? 'A car moves by pushing the ground backwards. This plank is so heavy that the push barely shifts it, so nearly all of the driving goes into moving the car. A real road is the same, only much heavier.' : `A car does not pull itself forwards. Its wheels push the ground backwards, and the ground pushes the car forwards just as hard. Here the ground is a plank that is free to roll, so ${m(b * D)} of the driving went into sending the plank away.` },
    ],
    work: [{ f: M`m_1 d_1 = m_2 d_2`, s: M`${n(M0)}d_1 = ${n(mt, 1)}d_2`, r: M`d_1 + d_2 = ${n(D, 1)} [m]` }, { f: M`d_1 = (m_2 d)/(m_1 + m_2)`, s: M`(${n(mt, 1)} × ${n(D, 1)})/(${n(M0)} + ${n(mt, 1)})`, r: M`${num(a * D, 2)} [m]` }] });
  Object.assign(r.f, { wonder: 'walk', s, ds, you, car, vy, vc, rings, popAt, com, x0, xc0, bellAt: x0 + bell, start, walked: start + T, accel: (t) => ({ x: a * dds(t), y: 0 }),
    graph: { s: [{ label: 'The car', fn: you }, { label: 'The plank', fn: car }], v: [{ label: 'The car', fn: vy }, { label: 'The plank', fn: vc }], a: [{ label: 'The car', fn: (t) => M0 * vy(t) }, { label: 'The plank', fn: (t) => mt * vc(t) }] }, graphUnits: ['m', 'm s⁻¹', 'kg m s⁻¹'], graphNames: ['Displacement–time', 'Velocity–time', 'Momentum–time'],
    cord: 'the pin' });
  return r;
}

/* ── a bucket of water overhead: circular motion ──────────────────────────
   A bucket swung in a circle at a steady speed. Turning takes an acceleration of rω² towards the middle. At the top
   gravity is ready to give g of it; if the circle takes more than that, the bucket has to push the water down as well,
   and the water stays pressed into it. If it takes less, the water leaves the circle and is a projectile. */
const PAIL = { over: 0.9, film: 8, R: 0.9, arm: 0.52, y0: 1.42, m: 3, start: 0.10, slow: 1.2 };
function pail(k) {
  const g = have(k.g) ? k.g : 9.81, rate = pick(k.rate, 0.8), { R, y0, m: kg, start, slow: ease0 } = PAIL;
  if (!(g > 0)) return fail('With no gravity the water has no reason to fall: give a value for g.');
  if (!(rate >= 0.2 && rate <= 2)) return fail('Swing it round from 0.2 to 2 times a second.');
  const w = 2 * Math.PI * rate, need = w * w * R, stays = need >= g, back = (15 + 45 * clamp(rate - 0.3, 0, 1)) * RAD, crit = Math.sqrt(g / R) / (2 * Math.PI), vRound = w * R, vMin = Math.sqrt(g * R), W = kg * g, takes = kg * need, full = (stays ? 2 : 1) * 2 * Math.PI;
  // drawn back, brought up to speed by the bottom, round and round, and brought to rest at the bottom
  const t1 = start + (2 * back) / w, t2 = t1 + (full - ease0) / w, t3 = t2 + (2 * ease0) / w;
  // kept in, the film slows as the bucket comes over the top, and ends there, upside down
  const topAt = t1 + (full - Math.PI) / w, from = topAt - PAIL.over / w, topFilm = from + (topAt - from) * PAIL.film, clock = (t) => (stays && t > from ? Math.min(from + (t - from) / PAIL.film, topAt) : t), slow = (t) => (stays && t > from ? PAIL.film : 1);
  const th0 = (t) => (t <= start ? -back : t <= t1 ? -back + 0.5 * ((w * w) / (2 * back)) * (t - start) ** 2 : t <= t2 ? w * (t - t1) : t <= t3 ? full - ease0 + w * (t - t2) - 0.5 * ((w * w) / (2 * ease0)) * (t - t2) ** 2 : full);
  const th = (t) => th0(clock(t)), om0 = (t) => (t <= start || t >= t3 ? 0 : t <= t1 ? ((w * w) / (2 * back)) * (t - start) : t <= t2 ? w : w - ((w * w) / (2 * ease0)) * (t - t2)), om = (t) => om0(clock(t)), on = (a, r = R) => ({ x: r * Math.sin(a), y: y0 - r * Math.cos(a) });
  // where the bucket's push on the water runs out, and the throw from there
  const a0 = stays ? null : Math.acos(-need / g), out = stays ? Infinity : t1 + a0 / w, P = stays ? null : on(a0), u = stays ? null : { x: w * R * Math.cos(a0), y: w * R * Math.sin(a0) }, fallTo = (h) => (u.y + Math.sqrt(u.y * u.y + 2 * g * (P.y - h))) / g;
  const soaked = false, land = stays ? Infinity : out + fallTo(0.02), tMax = stays ? topFilm : Math.max(land, t3) + 1.1;
  const pos = (t) => { if (t <= out) return on(th(t)); const q = Math.min(t, land) - out; return { x: P.x + u.x * q, y: P.y + u.y * q - 0.5 * g * q * q }; }, vel = (t) => { if (t <= out) { const a = th(t), s = om(t) * R; return { x: s * Math.cos(a), y: s * Math.sin(a) }; } return t >= land ? { x: 0, y: 0 } : { x: u.x, y: u.y - g * (t - out) }; }, speed = (t) => { const v = vel(t); return Math.hypot(v.x, v.y); };
  const push = (t) => (t <= start ? kg * g : t > out ? 0 : Math.max(0, kg * (om(t) ** 2 * R + g * Math.cos(th(t))))), top = kg * (need - g);
  const r = lab({ id: 'pail', g, tMax, bodies: [{ key: 'pail', name: 'Water', sprite: 'none', t0: start, tEnd: Math.min(tMax, land), pos, vel, speed }], rate,
    scene: { backdrop: 'lab', box: { xLo: -1.6, xHi: 1.6, yLo: 0, yHi: 2.6 }, props: [] },
    title: stays ? 'Upside down, and not a drop.' : 'Too slow: down it all comes.',
    because: stays ? 'It is turned downwards faster than it can fall.' : 'Too slow, and it can fall faster than it turns.',
    clock: (t) => Math.max(0, clock(t) - start), cols: ['Time', 'Speed', 'The bucket’s push'], units: ['m s^-1', 'N'], dp: [2, 0], hot: [1],
    vals: (t) => [speed(t), push(t)],
    uses: [{ f: M`F = ma`, at: 'GCSE' }, { f: M`F = (mv^2)/r`, at: 'A-level' }],
    asks: [
      { q: 'Isn’t gravity pulling the water out?', a: stays ? `<p>Gravity is pulling it down, with ${M`${num(W, 0)} [N]`}. But at the top, down is also towards the middle of the circle, and the water needs ${M`${num(takes, 0)} [N]`} that way just to keep turning. Gravity’s whole pull is used up turning it, and there is none left to drop it out.</p>` : `<p>This time, yes. Going this slowly the circle needs only ${M`${num(takes, 0)} [N]`} at the top, and gravity pulls with ${M`${num(W, 0)} [N]`}. What is left over pulls the water out of the circle.</p>` },
      { q: 'How slowly could it go round?', a: `<p>The slowest is when gravity alone is just enough: ${M`mg = (mv^2)/r`}. The ${M`m`} cancels, which leaves ${M`v = sqrt(gr) = sqrt(${n(g)} × ${n(R)}) = ${num(vMin, 1)} [m s^-1]`}. That is a turn every ${M`${num(1 / crit, 1)} [s]`}. Any slower and it spills.</p>` },
      { q: 'Where does that formula come from?', a: `<p>Going round in a circle means your direction is always changing, and changing your velocity is an acceleration, even at a steady speed. Go faster and it changes quicker, make the circle tighter and it changes quicker again. That is what ${M`a = v^2/r`} says.</p>` },
    ],
    beats: [
      { t: t1, h: 'How fast is the water going?', eq: steps(M`v = (2 pi r)/T`, M`(2 pi × ${n(R)})/${num(1 / rate, 2)}`, M`${num(vRound, 2)} [m s^-1]`), say: 'One lap is the distance round the circle. Divide it by the time for one lap.' },
      { t: stays ? from : out, h: 'What force keeps it in the circle?', eq: steps(M`F = (mv^2)/r`, M`(${n(kg)} × ${num(vRound, 2)}^2)/${n(R)}`, M`${num(takes, 0)} [N]`), say: 'Left alone, moving water would go straight on. To bend it round a circle, something has to pull it towards the middle all the time, this hard.' },
      { t: stays ? (from + topFilm) / 2 : out, h: 'How much of that can gravity do?', eq: steps(M`W = mg`, M`${n(kg)} × ${n(g)}`, M`${num(W, 0)} [N]`), say: stays ? `At the top, the middle is straight down, so gravity pulls the right way. But it is not enough. The bucket has to push the water down as well, with the other ${M`${num(takes, 0)} - ${num(W, 0)} = ${num(top, 0)} [N]`}.` : `Near the top, gravity pulls the right way, and this time it is more than the ${M`${num(takes, 0)} [N]`} the circle needs. There is some left over.` },
      stays ? { t: tMax, h: 'So why doesn’t it fall out?', say: `Gravity is pulling the water down, all the time. But the bucket is being swung down even faster than the water would drop on its own. So the bottom of the bucket keeps catching the water up and pushing it. For water to fall out, it would have to fall faster than the bucket.` }
        : { t: tMax, h: 'So why does it fall out?', say: `Going this slowly, the bucket curves down more gently than water falls. So the water drops away from the bottom of the bucket, and out. The slowest that works is when gravity alone is just enough: ${M`mg = (mv^2)/r`}, which gives ${M`v = sqrt(gr) = ${num(vMin, 1)} [m s^-1]`}.` },
    ],
    work: [{ f: M`v = (2 pi r)/T`, s: M`(2 pi × ${n(R)})/${num(1 / rate, 2)}`, r: M`${num(vRound, 2)} [m s^-1]` }, { f: M`F = (mv^2)/r`, s: M`(${n(kg)} × ${num(vRound, 2)}^2)/${n(R)}`, r: M`${num(takes, 0)} [N]` }, { f: M`mg = (mv^2)/r`, s: M`v = sqrt(${n(g)} × ${n(R)})`, r: M`v = ${num(vMin, 2)} [m s^-1]` }] });
  Object.assign(r.f, { wonder: 'pail', R, y0, takes, weight: W, arm: PAIL.arm, w, need, stays, back, crit, start, t1, t2, t3: stays ? Infinity : t3, out, land, soaked, th, om, on, topAt, from, clock, slow, push, vol: kg, u, P,
    graph: { s: [{ label: 'Height of the water', fn: (t) => pos(t).y }], v: [{ label: 'Speed', fn: speed }], a: [{ label: 'The bucket’s push', fn: push }] }, graphUnits: ['m', 'm s⁻¹', 'N'], graphNames: stays ? ['Height–film', 'Speed–film', 'Push–film'] : ['Height–time', 'Speed–time', 'Push–time'],
    control: { key: 'rate', letGo: true, r: 0.15, way: [-0.92, -0.38], hint: 'Pull the bucket back', say: (z) => `Let go: ${num(z.rate, 2, { trim: true })} turns a second` } });
  return r;
}

/* ── a little ball on a big one: a collision ──────────────────────────────
   Both are let go together. The big ball reaches the floor first and comes back up into the little one, which is still
   coming down: two impacts, one after the other, each with its own coefficient of restitution. */
const STACK = { M: 0.62, m: 0.045, R: 0.12, r: 0.034, e1: 0.85, e2: 0.9, start: 0.14, slowFall: 1.8, knock: 0.05, knockFilm: 2.2, roof: 7.15 };
function stack(k) {
  const g = have(k.g) ? k.g : 9.81, h = pick(k.h, 1.2), both = pick(k.both, 1) ? 1 : 0, { M: mb, m: ms_, R, r, e1, e2, start, slowFall, knock, knockFilm, roof } = STACK;
  if (!(g > 0)) return fail('With no gravity nothing drops: give a value for g.');
  if (!(h >= 0.4 && h <= 1.45)) return fail('Let them go from 0.4 to 1.45 metres up.');
  const lift = both ? 2 * R : 0, fallH = both ? h : h + 2 * R, v = Math.sqrt(2 * g * fallH), Tf = v / g, u1 = e1 * v, u2 = -v, up = both ? (mb * u1 + ms_ * u2 + mb * e2 * (u1 - u2)) / (mb + ms_) : e2 * v, big = both ? (mb * u1 + ms_ * u2 - ms_ * e2 * (u1 - u2)) / (mb + ms_) : 0;
  const top = lift + (up * up) / (2 * g), bangs = top + 2 * r > roof, reach = bangs ? roof - 2 * r : top, vTop = bangs ? Math.sqrt(up * up - 2 * g * (reach - lift)) : 0, tUp = (up - vTop) / g, alone = e2 * e2 * (h + 2 * R), times = (reach - lift) / fallH;
  const t1 = start + Tf * slowFall, t2 = t1 + knockFilm, t3 = t2 + tUp, tMax = t3, clock = (t) => (t <= start ? 0 : t <= t1 ? (t - start) / slowFall : t <= t2 ? Tf + ((t - t1) / knockFilm) * knock : Tf + knock + (t - t2)), slow = (t) => (t <= start || t > t2 ? 1 : t <= t1 ? slowFall : knockFilm / knock), knockAt = (t) => clamp((t - t1) / knockFilm, 0, 1);
  // how squashed each one is in the knock: the big ball on the floor first, then the little one on the big one
  const squash = (t) => { const q = knockAt(t); return { big: both && q > 0 && q < 0.6 ? Math.sin((Math.PI * q) / 0.6) : 0, small: both ? (q > 0.5 && q < 1 ? Math.sin((Math.PI * (q - 0.5)) / 0.5) : 0) : q > 0 && q < 1 ? Math.sin(Math.PI * q) : 0 }; };
  const y = (t) => { const c = clock(t); if (t <= t1) return h + 2 * R - 0.5 * g * c * c; if (t <= t2) return lift - 0.02 * squash(t).big; const q = Math.min(t, t3) - t2; return lift + up * q - 0.5 * g * q * q; };
  const vel = (t) => { if (t <= start) return 0; if (t <= t1) return -g * clock(t); if (t <= t2) return knockAt(t) < (both ? 0.72 : 0.5) ? -v : up; return up - g * (Math.min(t, t3) - t2); };
  // the big ball afterwards: smaller and smaller bounces
  const hops = []; { let u = big, at = 0; while (u > 0.35 && hops.length < 9) { hops.push([at, u]); at += (2 * u) / g; u *= e1; } }
  const Y = (t) => { const c = clock(t); if (t <= t1) return Math.max(0, h - 0.5 * g * c * c); if (t <= t2) return 0; const q = t - t2, b = [...hops].reverse().find(([a]) => q >= a); return b ? Math.max(0, b[1] * (q - b[0]) - 0.5 * g * (q - b[0]) ** 2) : 0; };
  const V = (t) => { if (t <= start) return 0; if (t <= t1) return -g * clock(t); if (t <= t2) return knockAt(t) < 0.3 ? -v : knockAt(t) < 0.72 ? u1 : big; const q = t - t2, b = [...hops].reverse().find(([a]) => q >= a); return b && Y(t) > 0 ? b[1] - g * (q - b[0]) : 0; };
  const mk = (key, name, f, w, second) => ({ key, name, second, sprite: 'none', t0: start, tEnd: t3, pos: (t) => ({ x: 0, y: f(t) }), vel: (t) => ({ x: 0, y: w(t) }), speed: (t) => Math.abs(w(t)) }), p = (t) => ms_ * vel(t);
  const res = lab({ id: 'stack', g, tMax, bodies: both ? [mk('small', 'Little ball', y, vel), mk('big', 'Big ball', Y, V, true)] : [mk('small', 'Little ball', y, vel)], h, both,
    scene: { backdrop: 'lab', box: { xLo: -4, xHi: 4, yLo: 0, yHi: 7.4 }, props: [] },
    because: both ? 'It bounced off something coming up at it.' : 'Every bounce loses a little energy.',
    title: !both ? 'On its own it never gets back up.' : bangs ? 'It hit the roof.' : `Up ${n(times, 1)} times as far as it fell.`,
    clock, clockDp: 3, cols: ['Time', 'Little ball: height', ...(both ? ['Big ball: height'] : [])], units: both ? ['m', 'm'] : ['m'], dp: both ? [2, 2] : [2], hot: [0],
    vals: (t) => (both ? [Math.max(y(t), 0), Y(t)] : [Math.max(y(t), 0)]),
    uses: [{ f: M`v^2 = u^2 + 2as`, at: 'SUVAT' }, { f: M`p = mv`, at: 'GCSE' }],
    asks: [
      { q: 'Where does the extra energy come from?', a: both ? `<p>From the big ball. Just before the knock it has ${M`1/2 mv^2 = ${num(0.5 * mb * u1 * u1, 1)} [J]`}, and after it only ${M`${num(0.5 * mb * big * big, 1)} [J]`}. The little ball goes from ${M`${num(0.5 * ms_ * v * v, 1)} [J]`} to ${M`${num(0.5 * ms_ * up * up, 1)} [J]`}. Nothing is made: the big one gives, the little one gets.</p>` : '<p>There is none this time. Drop it with the big ball under it, and the big ball hands over some of its own.</p>' },
      { q: 'Why does the little one go so fast?', a: '<p>Think of a tennis racket. A ball hit by a racket that is moving towards it leaves much faster than one that bounces off a still racket. Here the big ball has just bounced, so it is the racket, and it is on its way up.</p>' },
    ],
    beats: [
      { t: t1, h: 'How fast are they going at the floor?', eq: steps(M`v^2 = u^2 + 2as`, M`v^2 = 0^2 + 2 × ${n(g)} × ${num(fallH, 2)}`, M`v = ${num(v, 2)} [m s^-1]`), say: both ? 'They fall side by side, so both are going at this speed, downwards. The big ball gets to the floor first.' : 'It is dropped from rest, so its starting speed is nothing.' },
      ...(both ? [{ t: t1 + 0.5 * knockFilm, h: 'What does the little ball land on?', eq: steps(M`closing speed = v_big + v_little`, M`${num(u1, 1)} + ${num(v, 1)}`, M`${num(u1 + v, 1)} [m s^-1]`), say: `The big ball has already bounced, and is coming back up at ${ms(u1)}. The little one is still coming down. So they run into each other, almost twice as fast as either is moving.` },
      { t: t2, h: 'How fast does it leave?', eq: steps(M`m_1 u_1 + m_2 u_2 = m_1 v_1 + m_2 v_2`, M`${n(mb)} × ${num(u1, 2)} - ${n(ms_, 3)} × ${num(v, 2)} = ${n(mb)} × ${num(big, 2)} + ${n(ms_, 3)} × v_2`, M`v_2 = ${num(up, 1)} [m s^-1]`), say: `The big ball has fourteen times the mass, so it only has to slow down a little to give the little ball a huge speed: ${num(up / v, 1)} times what it came down with.` }] : []),
      { t: t3, h: 'How high does that take it?', eq: both && bangs ? steps(M`v^2 = u^2 + 2as`, M`0^2 = ${num(up, 1)}^2 - 2 × ${n(g)} × s`, M`s = ${num(top - lift, 1)} [m]`) : steps(M`v^2 = u^2 + 2as`, M`0^2 = ${num(up, 1)}^2 - 2 × ${n(g)} × s`, M`s = ${num(reach - lift, 1)} [m]`), say: both ? `At the top its speed is nothing. The speed is squared in this equation, so ${num(up / v, 1)} times the speed means about ${num((up / v) ** 2, 0)} times the height.${bangs ? ' It would go that high, but there is a roof in the way.' : ''}` : 'It comes off the floor a little slower than it arrived, so it does not get back to where it was dropped.' },
      { t: t3, h: both ? 'So why does it fly so high?' : 'So why so low, this time?', say: both ? 'It never bounced off the floor. It bounced off a heavy ball that was coming up to meet it, the way a tennis ball bounces off a swinging racket. The extra energy is not new: the big ball gave it away, which is why the big one hardly bounces.' : 'The floor is not moving, so all it can do is send the ball back with what it came with, less a little. Put the big ball underneath, and it has something coming up to hit it.' },
    ],
    work: both ? [{ f: M`v_2 - v_1 = e(u_1 - u_2)`, s: M`${n(e2)}(${num(u1, 2)} + ${num(v, 2)})`, r: M`v_2 - v_1 = ${num(up - big, 2)} [m s^-1]` }, { f: M`m_1 v_1 + m_2 v_2 = m_1 u_1 + m_2 u_2`, s: M`${n(mb)}v_1 + ${n(ms_, 3)}v_2 = ${num(mb * u1 + ms_ * u2, 2)}`, r: M`v_2 = ${num(up, 2)} [m s^-1]` }] : [{ f: M`v = eu`, s: M`${n(e2)} × ${num(v, 2)}`, r: M`${num(up, 2)} [m s^-1]` }] });
  Object.assign(res.f, { wonder: 'stack', cord: 'the clamp', R, r, y, Y, vy: vel, V, up, bigUp: big, v, u1, top, reach, bangs, times, alone, lift, fallH, start, t1, t2, t3, clock, slow, squash, knockAt,
    graph: { s: [{ label: 'Little ball', fn: y }, ...(both ? [{ label: 'Big ball', fn: Y }] : [])], v: [{ label: 'Little ball', fn: vel }, ...(both ? [{ label: 'Big ball', fn: V }] : [])], a: [{ label: 'Momentum of the little ball', fn: p }] }, graphUnits: ['m', 'm s⁻¹', 'kg m s⁻¹'], graphNames: ['Height–film', 'Velocity–film', 'Momentum–film'],
    control: { key: 'h', r: 0.13, hint: 'Drag the balls to choose the height', at: () => ({ x: 0, y: h + (both ? R : 2 * R + r), z: 0 }), drag: (x, py) => clamp(Math.round((py - (both ? R : 2 * R + r)) * 20) / 20, 0.4, 1.45), say: (z) => `Held ${num(z.h, 2)} metres up` } });
  return res;
}

/* ── the spring that waits: news takes time to travel ─────────────────────
   A long soft spring hangs from a hand, stretched by nothing but its own weight (and a tennis ball, if one is tied on).
   Let go, and it shuts from the top: each coil is still held up by the one above until the shut part reaches it. What
   is shut falls as one lump, driven by the weight of all of it; the bottom does not move until the lump gets there. */
const SPRING = { kg: 0.24, L: 1.15, shut: 0.075, ball: 0.058, wait: 0.16, slow: 12 };
function slinky(k) {
  const g = have(k.g) ? k.g : 9.81, h = pick(k.h, 2.3), tied = pick(k.ball, 0) > 0, { kg, shut, wait, slow: by } = SPRING, mu = tied ? SPRING.ball / kg : 0, L = SPRING.L * (g / 9.81);
  if (!(g > 0)) return fail('With no gravity it does not stretch, and does not fall: give a value for g.');
  if (!(g <= 15)) return fail('It would stretch to the floor: give a smaller g, up to 15.');
  if (!(h >= 1.9 && h <= 2.4)) return fail('Hang the top between 1.9 and 2.4 metres up.');
  // how high the coil a share q of the way up hangs above the bottom one; how much of the shutting is done by then
  const up = (q) => shut * q + 2 * L * (mu * q + (q * q) / 2), whole = up(1), base = h - whole, done = (q) => (mu * (1 - q) ** 2) / 2 + 1 / 6 - (q * q) / 2 + (q * q * q) / 3;
  if (base < 0.1) return fail('It would hang down to the floor: hold it higher.');
  const T = Math.sqrt((4 * L * done(0)) / ((1 + mu) * g)), tMax = wait + T * by, clock = (t) => clamp((t - wait) / by, 0, T), slow = (t) => (t < wait ? 1 : by);
  const front = (c) => { if (c <= 0) return 1; if (c >= T) return 0; const want = ((1 + mu) * g * c * c) / (4 * L); let a = 0, b = 1; for (let i = 0; i < 44; i++) { const q = (a + b) / 2; if (done(q) > want) a = q; else b = q; } return (a + b) / 2; };
  const coil = (q, t) => { const s = front(clock(t)); return base + (q <= s ? up(q) : up(s) + shut * (q - s)); }, top = (t) => coil(1, t), low = () => base;
  const first = (1 + mu) * Math.sqrt(2 * g * L), vTop = (t) => { const c = clock(t); return t <= wait ? 0 : c < 1e-6 ? first : ((1 + mu) * g * c) / Math.max(1 - front(c), 1e-6); }, last = (1 + mu) * g * T;
  // its middle of mass, ball and all: that falls like anything dropped
  const mid0 = base + (shut / 2 + 2 * L * (mu / 2 + 1 / 6)) / (1 + mu), mid = (t) => mid0 - 0.5 * g * clock(t) ** 2, fell = 0.5 * g * T * T;
  const mk = (key, name, f, w, second) => ({ key, name, second, sprite: 'none', t0: 0, tEnd: tMax, pos: (t) => ({ x: 0, y: f(t) }), vel: (t) => ({ x: 0, y: -w(t) }), speed: w }), what = tied ? 'the ball' : 'the bottom';
  const res = lab({ id: 'slinky', g, tMax, bodies: [mk('top', 'Top', top, vTop), mk('low', tied ? 'Ball' : 'Bottom', low, () => 0, true)], h, ball: tied ? 1 : 0,
    scene: { backdrop: 'lab', box: { xLo: -2, xHi: 2, yLo: 0, yHi: 2.6 }, props: [] },
    title: tied ? 'The ball hangs there, held by nothing.' : 'The top falls. The bottom waits.',
    because: 'The coil above it holds it up, not the hook.',
    clock, clockDp: 3, cols: ['Time', 'Top', tied ? 'Ball' : 'Bottom', 'Centre of mass'], units: ['m', 'm', 'm'], dp: [2, 2, 2], hot: [1],
    vals: (t) => [top(t), base, mid(t)],
    uses: [{ f: M`F = ma`, at: 'GCSE' }, { f: M`s = ut + 1/2 at^2`, at: 'SUVAT' }],
    asks: [
      { q: 'Isn’t gravity pulling the bottom down?', a: '<p>Yes, the whole time. But the stretched spring above is pulling it up just as hard. Two equal and opposite forces make a resultant of nothing, so it does not accelerate. Only when the coils above close up does that upward pull stop.</p>' },
      { q: 'So does the spring break the rules?', a: `<p>No. The top comes down much faster than a dropped stone, because it has its own weight and the pull of the spring below it. The bottom does not move at all. Take the two together, and the spring’s middle falls ${m(fell)} in ${M`${num(T, 2)} [s]`}, exactly as a stone would.</p>` },
    ],
    beats: [
      { t: 0, h: `What is holding ${what} up?`, eq: steps(M`F = T - W`, M`${num((kg / 44 + (tied ? SPRING.ball : 0)) * g, 2)} [N] - ${num((kg / 44 + (tied ? SPRING.ball : 0)) * g, 2)} [N]`, M`0 [N]`), say: `Look at ${tied ? 'the ball' : 'the very last coil'}. Its weight ${M`W`} pulls it down. The stretched coil just above pulls it up with ${M`T`}. It hangs still, so the two are equal. Notice that the hook is not touching it.` },
      { t: wait + 0.45 * T * by, h: 'The hook lets go. What changes down there?', eq: steps(M`a = F/m`, M`(T - W)/m = 0/m`, M`0 [m s^-2]`), say: `Nothing. The top is falling at ${ms(vTop(wait + 0.45 * T * by))}, but the coils near the bottom are still stretched, so they still pull up exactly as hard. No resultant force means no acceleration, so it stays where it is.` },
      { t: tMax, h: 'Is it cheating gravity?', eq: steps(M`s = ut + 1/2 at^2`, M`0 + 1/2 × ${n(g)} × ${num(T, 3)}^2`, M`${num(fell, 2)} [m]`), say: `No. The top falls faster than a dropped stone, and the bottom does not fall at all. Take them together, and the middle of the spring came down ${m(fell)} in ${M`${num(T, 2)} [s]`}, which is just what a dropped stone does.` },
      { t: tMax, h: `So why does ${what} wait?`, say: `Think of a line of people holding hands. If the first one lets go, the last one feels nothing until everyone in between has let go too. A stretched coil only stops pulling when it closes up, and they close one after another, from the top. Until that reaches ${what}, it is still being held.` },
    ],
    work: [{ f: M`T = W_below`, s: M`${n(kg)} × ${n(g)}${tied ? ` + ${n(SPRING.ball, 3)} × ${n(g)}` : ''}`, r: M`${num((kg + (tied ? SPRING.ball : 0)) * g, 2)} [N]` }, { f: M`s = 1/2 gt^2`, s: M`1/2 × ${n(g)} × ${num(T, 3)}^2`, r: M`${num(fell, 2)} [m]` }] });
  Object.assign(res.f, { wonder: 'slinky', tied, coil, front: (t) => front(clock(t)), top, base, whole, mid, T, wait, clock, slow, vTop, first, shut, last,
    graph: { s: [{ label: 'Top', fn: top }, { label: tied ? 'Ball' : 'Bottom', fn: low }], v: [{ label: 'Speed of the top', fn: vTop }], a: [{ label: 'Middle of mass', fn: mid }] }, graphUnits: ['m', 'm s⁻¹', 'm'], graphNames: ['Height–film', 'Speed–film', 'Middle–film'],
    cord: 'the hook' });
  return res;
}

/* ── the race down a ramp: only the shape counts ──────────────────────────
   Four things let go together at the top of a slope, rolling without slipping. Each one's energy is shared between
   going along and going round, in a proportion that its shape settles alone: mass and size both cancel. */
const RACE = { L: 3.6, run: 0.75, lanes: [
  { key: 'marble', name: 'Marble', R: 0.04, kg: 0.67, k: 0.4 }, { key: 'ball', name: 'Bowling ball', R: 0.108, kg: 5.4, k: 0.4 },
  { key: 'log', name: 'Solid roller', R: 0.09, kg: 3, k: 0.5 }, { key: 'hoop', name: 'Steel hoop', R: 0.16, kg: 1.6, k: 1 }] };
function race(k) {
  const g = have(k.g) ? k.g : 9.81, th = pick(k.th, 10), { L, run } = RACE;
  if (!(g > 0)) return fail('With no gravity nothing rolls: give a value for g.');
  if (!(th >= 2 && th <= 25)) return fail('Tilt the ramp by from 2° to 25°.');
  const pull = g * Math.sin(th * RAD), wait = 0.12, lanes = RACE.lanes.map((b) => { const a = pull / (1 + b.k), T = Math.sqrt((2 * L) / a), v = a * T; return { ...b, a, T, v, turning: b.k / (1 + b.k), s: (t) => { const c = Math.max(0, t - wait); if (c <= T) return (a * c * c) / 2; const stop = (2 * run) / v, q = Math.min(c - T, stop); return L + v * q - (v * q * q) / (2 * stop); }, u: (t) => { const c = t - wait; if (c <= 0) return 0; if (c <= T) return a * c; return Math.max(0, v * (1 - (c - T) / ((2 * run) / v))); } }; });
  const [mar, ball, , hoop] = lanes, tMax = wait + ball.T + 1e-6, clock = (t) => clamp(t - wait, 0, ball.T), body = (b, i) => ({ key: b.key, name: b.name, second: i > 0, sprite: 'none', t0: wait, tEnd: tMax, pos: (t) => ({ x: b.s(t) * Math.cos(th * RAD), y: (L - Math.min(b.s(t), L)) * Math.sin(th * RAD) }), vel: (t) => ({ x: b.u(t) * Math.cos(th * RAD), y: -b.u(t) * Math.sin(th * RAD) }), speed: b.u });
  const H = L * Math.sin(th * RAD), heavy = ball.kg / mar.kg, res = lab({ id: 'race', g, tMax, bodies: lanes.map(body), th,
    scene: { backdrop: 'lab', box: { xLo: -2, xHi: 3, yLo: 0, yHi: 2 }, props: [] },
    title: 'A dead heat: marble and bowling ball.',
    because: 'Heavier gets more energy, but needs more too.',
    uses: [{ f: M`E_p = mgh`, at: 'GCSE' }, { f: M`E_k = 1/2 mv^2`, at: 'GCSE' }, { f: M`s = ut + 1/2 at^2`, at: 'SUVAT' }],
    asks: [
      { q: 'Why did both balls beat the hoop?', a: '<p>A hoop has all its mass out at the rim, and the rim whizzes round at full speed. So half of its energy goes into turning. In a ball, most of the mass is nearer the middle, which hardly moves as it turns. It wastes less on turning, so there is more left for speed.</p>' },
      { q: 'What if nothing rolled?', a: '<p>If the ramp were ice and everything slid without turning, nothing would be spent on turning, and all four would tie. It would be the same as dropping them: heavy and light fall together.</p>' },
    ],
    clock, cols: ['Time', 'Marble', 'Bowling ball', 'Hoop'], units: ['m', 'm', 'm'], dp: [2, 2, 2], hot: [0, 1],
    vals: (t) => [mar, ball, hoop].map((b) => Math.min(b.s(t), L)),
    beats: [
      { t: 0, h: 'How much energy does each one get?', eq: steps(M`E_p = mgh`, `${M`${n(mar.kg)} × ${n(g)} × ${num(H, 2)}`}<br>${M`${n(ball.kg, 1)} × ${n(g)} × ${num(H, 2)}`}`, `${M`${num(mar.kg * g * H, 1)} [J]`} for the marble<br>${M`${num(ball.kg * g * H, 1)} [J]`} for the bowling ball`), say: `They all start ${m(H)} up. The bowling ball has ${n(heavy, 0)} times the mass, so it gets ${n(heavy, 0)} times the energy. It looks as if it should win easily.` },
      { t: wait + ball.T * 0.62, h: 'So why doesn’t the heavy one win?', eq: steps(M`E_k = 1/2 mv^2`, `${M`1/2 × ${n(mar.kg)} × 1^2 = ${num(mar.kg / 2, 2)} [J]`}<br>${M`1/2 × ${n(ball.kg, 1)} × 1^2 = ${num(ball.kg / 2, 2)} [J]`}`, `${n(heavy, 0)} times as much, for the same speed`), say: `This is what it costs to get each one up to ${ms(1, 0)}. The bowling ball has ${n(heavy, 0)} times the energy, but it needs ${n(heavy, 0)} times as much to go just as fast. The two cancel out.` },
      { t: wait + ball.T * 0.85, h: 'Then why is the hoop so slow?', eq: steps(M`mgh = 1/2 mv^2 + turning`, `${M`1/2 mv^2 + 1/2 mv^2`} for the hoop`, `Half of it goes into turning`), say: `To roll, a thing has to turn as well as move, and both cost energy. All of a hoop’s mass is at the rim, spinning round as fast as the hoop goes along, so turning costs as much as moving. A ball’s mass is mostly near its middle, which hardly has to move as it turns, so only ${M`2/7`} is lost.` },
      { t: tMax, h: 'So who wins, and why?', say: `The marble and the bowling ball cross together, after ${M`${num(ball.T, 2)} [s]`}, with the hoop still ${M`${num(L - hoop.s(tMax), 2)} [m]`} behind. Being heavy does not help, because a heavy thing gets more energy and needs more. All that matters is the shape: the nearer the mass is to the middle, the less is wasted on turning. Both balls are the same shape, so they tie.` },
    ],
    work: [{ f: M`mgh = 1/2 mv^2 + 1/2 I omega^2`, s: M`I = kmr^2, omega = v/r`, r: M`a = (g sin theta)/(1 + k)` }, { f: M`T = sqrt(2L/a)`, s: M`sqrt(2 × ${n(L, 1)}/${num(ball.a, 2)})`, r: M`${num(ball.T, 2)} [s]` }] });
  Object.assign(res.f, { wonder: 'race', L, run, lanes, wait, clock, gate: (t) => clamp(t / wait, 0, 1),
    graph: { s: [{ label: 'Bowling ball', fn: ball.s }, { label: 'Hoop', fn: hoop.s }], v: [{ label: 'Bowling ball', fn: ball.u }, { label: 'Hoop', fn: hoop.u }], a: [{ label: 'Bowling ball', fn: (t) => (t > wait && t < wait + ball.T ? ball.a : 0) }, { label: 'Hoop', fn: (t) => (t > wait && t < wait + hoop.T ? hoop.a : 0) }] }, graphNames: ['Distance–time', 'Speed–time', 'Acceleration–time'],
    cord: 'the gate' });
  return res;
}

/* ── which string snaps: the load, and how long it has ─────────────────────
   A stone ball on a string, the same string again underneath, ending in the student's hand. Both snap at the same pull.
   Drawn out slowly, the ball is always all but still, so the top string carries its weight and the hand's pull together.
   Yanked, the ball has to be got moving before the top one can stretch at all, and the bottom one is gone by then.
   Both strings are springs of one stiffness; the ball is stepped from the moment the slack is out. */
const SNAP = { eye: 2.66, L: 0.55, low: 0.50, give: 0.12, breaks: 80, rho: 2700, floor: 0.30, first: 2.6, after: 3, rest: 0.9 };
function snap(k) {
  const g = have(k.g) ? k.g : 9.81, M0 = pick(k.m, 5), v = pick(k.v, 0.2), { eye, L, low, give, breaks, rho, floor } = SNAP, W = M0 * g, K = breaks / (0.5 * give), R = Math.cbrt((3 * M0) / (4 * Math.PI * rho));
  if (!(g > 0)) return fail('With no gravity the ball weighs nothing: give a value for g.');
  if (!(M0 >= 0.5)) return fail('Give the ball a mass of at least half a kilogram.');
  if (!(W < breaks * 0.95)) return fail(`The top string snaps at ${breaks} newtons, and the ball alone weighs ${num(W, 0)}: give it less mass.`);
  if (!(v >= 0.02 && v <= 6)) return fail('Pull at between 0.02 and 6 metres a second.');
  // [how far the ball has gone down, how fast], from where it hung; the hand goes down at v
  // (it does not jump to that speed: a slow hand takes a tenth of a second to get there, a quick one far less)
  const ease = Math.min(0.1, 0.02 / v), out = (c) => v * (c - ease * (1 - Math.exp(-c / ease))), T2 = (c, x) => K * Math.max(0, out(c) - x), T1 = (x) => Math.max(0, W + K * x), F = (c, [x, u]) => [u, (T2(c, x) - K * x) / M0];
  const S = step(F, [0, 0], { h: Math.min(0.0005, 0.02 / v / 60), T: 12, stop: (p, q, c) => { const h = Math.min(0.0005, 0.02 / v / 60), a = Math.max(T1(p[0]), T2(c, p[0])), b = Math.max(T1(q[0]), T2(c + h, q[0])); return b >= breaks ? (breaks - a) / (b - a) : null; } });
  const tS = S.end, [xS, uS] = S.at(tS), topGoes = T1(xS) >= T2(tS, xS), rest0 = eye - L - W / K - R - 0.03, y0 = rest0, w = Math.sqrt(K / M0), hand = T2(tS, xS);
  const drop = Math.max(0.01, y0 - xS - R - floor), tF = topGoes ? (-uS + Math.sqrt(uS * uS + 2 * g * drop)) / g : 0.62, fA = Math.max(SNAP.first, tS), wait = 0.25, tA = wait + fA, tB = tA + tF * SNAP.after, tMax = tB + (topGoes ? SNAP.rest : 0.3);
  const clock = (t) => (t <= wait ? 0 : t <= tA ? ((t - wait) / fA) * tS : tS + Math.min(t - tA, tF * SNAP.after) / SNAP.after), slow = (t) => (t <= wait || t > tB ? 1 : t <= tA ? fA / tS : SNAP.after);
  const down = (t) => { const c = clock(t); if (c <= tS) return S.at(c)[0]; const s = c - tS; return topGoes ? Math.min(xS + uS * s + 0.5 * g * s * s, y0 - R - floor) : xS * Math.cos(w * s) + (uS / w) * Math.sin(w * s); };
  const speed = (t) => { const c = clock(t); if (c <= tS) return S.at(c)[1]; const s = c - tS; return topGoes ? (s >= tF ? 0 : uS + g * s) : uS * Math.cos(w * s) - xS * w * Math.sin(w * s); };
  const top = (t) => { const c = clock(t); return c > tS && topGoes ? 0 : T1(down(t)); }, bottom = (t) => { const c = clock(t); return c > tS ? 0 : T2(c, S.at(c)[0]); }, gone = (t) => clock(t) > tS - 1e-12 && t > tA;
  const ball = { key: 'ball', name: 'Ball', sprite: 'none', t0: 0, tEnd: tMax, pos: (t) => ({ x: 0, y: y0 - down(t) }), vel: (t) => ({ x: 0, y: -speed(t) }), speed: (t) => Math.abs(speed(t)) };
  const N1 = (x) => M`${num(x, 0)} [N]`, kg = n(M0), took = tS < 0.1 ? M`${num(tS * 1000, 0)} [ms]` : sec(tS);
  const res = lab({ id: 'snap', g, tMax, bodies: [ball], m: M0, v,
    scene: { backdrop: 'lab', box: { xLo: -2, xHi: 2, yLo: 0, yHi: 2.6 }, props: [] },
    title: topGoes ? 'Pull slowly, and the top string snaps.' : 'Yank it, and the bottom string snaps.',
    because: topGoes ? 'The top one holds the ball and your pull.' : 'It snapped before the heavy ball could move.',
    clock, clockDp: 3, cols: ['Time', 'Top string', 'Bottom string'], units: ['N', 'N'], dp: [0, 0], hot: [0, 1],
    vals: (t) => [top(t), bottom(t)],
    uses: [{ f: M`W = mg`, at: 'GCSE' }, { f: M`F = ma`, at: 'GCSE' }],
    asks: [
      { q: 'Aren’t the two strings the same?', a: `<p>Exactly the same: each one snaps at ${N1(breaks)}. The only difference is where they are. The top one has the ball hanging on it before you even start, so it is already carrying ${N1(W)}.</p>` },
      { q: 'How fast do I have to pull?', a: `<p>You pulled at ${ms(v, 2)}, and it was over in ${took}. ${topGoes ? 'Do it as one sharp jerk, like pulling a tablecloth from under the plates, and the bottom one goes instead.' : 'Lean on it gently instead, over a second or so, and the top one goes.'}</p>` },
    ],
    beats: topGoes ? [
      { t: 0, h: 'What is the top string holding already?', eq: steps(M`W = mg`, M`${kg} × ${n(g)}`, N1(W)), say: `The ball hangs on the top string, so that string pulls up with ${N1(W)} before you touch anything. The bottom string holds nothing yet.` },
      { t: tA - 0.02, h: 'Now you pull, slowly. What does each one feel?', eq: steps(`${M`top = W + pull`}`, M`${num(W, 0)} + ${num(breaks - W, 0)}`, N1(breaks)), say: `The bottom string feels only your pull. The top one feels your pull and the ball’s weight as well. So a pull of just ${N1(breaks - W)} is enough to snap the top one, and the bottom one could have taken ${N1(breaks)}.` },
      { t: tMax, h: 'So why the top one?', say: 'Think of two people hanging from one rope, one under the other. The upper hands hold both of them; the lower hands hold only one. Now do it again, but yank the string as fast as you can.' },
    ] : [
      { t: 0, h: 'What is the top string holding already?', eq: steps(M`W = mg`, M`${kg} × ${n(g)}`, N1(W)), say: `The top string carries the ball, ${N1(W)}, and the bottom one carries nothing. So the top one ought to snap first. It did not.` },
      { t: tA - 0.02, h: 'You yank. How hard does the ball resist?', eq: steps(M`a = F/m`, M`${num(hand, 0)}/${kg}`, M`${num(hand / M0, 0)} [m s^-2]`), say: `Your yank pulls the ball down with ${N1(hand)}, and that is the most it can speed up. But the ball is heavy, so it only starts to speed up, and it had just ${took} to do it in. In that time it moved ${M`${num(xS * 1000, 0)} [mm]`}.` },
      { t: tA - 0.01, h: 'What did the top string feel?', eq: steps(M`top = W + kx`, M`${num(W, 0)} + ${num(K, 0)} × ${num(xS, 3)}`, N1(T1(xS))), say: `The top string only pulls harder if the ball comes down and stretches it, and the ball hardly moved. So it never got near ${N1(breaks)}. The bottom one did.` },
      { t: tMax, h: 'So why the bottom one?', say: 'It is the tablecloth trick. Pull the cloth away fast enough and the plates stay, because they have no time to get going. Here the ball is the plate. Now do it again, slowly.' },
    ],
    work: [{ f: M`W = mg`, s: M`${kg} × ${n(g)}`, r: M`${num(W, 1)} [N]` }, topGoes ? { f: M`pull = 80 - W`, s: M`80 - ${num(W, 1)}`, r: M`${num(breaks - W, 1)} [N]` } : { f: M`a = F/m`, s: M`${num(hand, 0)}/${kg}`, r: M`${num(hand / M0, 1)} [m s^-2]` }] });
  Object.assign(res.f, { wonder: 'snap', topGoes, R, W, breaks, y0, eye, L, low, floor, down, gone, tA, tB, tF, wait, clock, slow, top, bottom, hand, drawn: (t) => out(Math.min(clock(t), tS)), since: (t) => Math.max(0, clock(t) - tS), felt: 'v', vMin: 0.05, vMax: 4,
    graph: { s: [{ label: 'How far the ball has dropped', fn: down }], v: [{ label: 'Speed of the ball', fn: ball.speed }], a: [{ label: 'Top string', fn: top }, { label: 'Bottom string', fn: bottom }] }, graphUnits: ['m', 'm s⁻¹', 'N'], graphNames: ['Drop–film', 'Speed–film', 'Pull–film'],
    cord: 'the string' });
  return res;
}

/* ── the leak that stops: nothing is weighed while it falls ────────────────
   A tall bottle with three holes in its side hangs from a hook. What pushes the water out of each is the water over it,
   which presses down with its weight: h ρ g while it hangs. Coming down at a, it presses with only h ρ (g − a). */
const LEAK = { ring: 2.25, neck: 0.16, tall: 0.62, air: 0.06, r: 0.125, holes: [0.12, 0.27, 0.42], drop: 1.26, wait: 0.5, rho: 1000, steady: 0.8 };
function leak(k) {
  const g = have(k.g) ? k.g : 9.81, a0 = pick(k.a, g), { ring, neck, tall, air, drop, wait, rho, holes, steady } = LEAK, free = a0 >= g - 0.02, still = a0 <= 0.02;
  if (!(g > 0)) return fail('With no gravity the water presses on nothing, and never leaks: give a value for g.');
  if (!(a0 >= 0 && a0 <= g + 0.02)) return fail(`It can come down with an acceleration from 0 to ${num(g, 2)}: anything more would need a push.`);
  // (lowered at a steady speed, it first has to get to it)
  const aa = free ? g : a0, tu = still ? 0.6 : 0, w = (c) => clamp(c / tu, 0, 1), acc = (c) => (c <= 0 ? 0 : still ? (steady * 6 * w(c) * (1 - w(c))) / tu : aa), V = (c) => (c <= 0 ? 0 : still ? steady * w(c) ** 2 * (3 - 2 * w(c)) : aa * c), D = (c) => (c <= 0 ? 0 : still ? steady * (tu * (w(c) ** 3 - w(c) ** 4 / 2) + Math.max(0, c - tu)) : 0.5 * aa * c * c);
  const T = still ? tu / 2 + drop / steady : Math.sqrt((2 * drop) / aa), by = still ? 1.8 : free ? 7 : 5, tMax = wait + T * by, clock = (t) => clamp((t - wait) / by, wait === 0 ? 0 : -wait, T), slow = (t) => (t < wait ? 1 : by);
  const deep = holes[2], out = (h, c) => Math.sqrt(2 * Math.max(0, g - acc(c)) * h), top = (t) => ring - D(clock(t)), hole = (h, c) => ring - neck - air - h - D(c), press = (c, h = deep) => (h * rho * Math.max(0, g - acc(c))) / 1000;
  /** The water that is in the air at that moment, out of hole i: points from the hole outwards, each let out `age` ago. */
  const jet = (i, t, r) => { const c = clock(t), h = holes[i], P = []; for (let age = 0; age <= 0.9; age += 0.012) { const e = c - age, u = out(h, e); if (u < 0.05) continue; const y = hole(h, e) - V(e) * age - 0.5 * g * age * age; if (y < 0) break; P.push([r + u * age, y, age]); } return P; };
  const late = (t) => Math.max(clock(t), 0), vEnd = V(T), u0 = Math.sqrt(2 * g * deep), uE = out(deep, T), body = { key: 'bottle', name: 'Bottle', sprite: 'none', t0: 0, tEnd: tMax, pos: (t) => ({ x: 0, y: top(t) }), vel: (t) => ({ x: 0, y: -V(late(t)) }), speed: (t) => V(late(t)) };
  const res = lab({ id: 'leak', g, tMax, bodies: [body], a: a0,
    scene: { backdrop: 'lab', box: { xLo: -2, xHi: 2, yLo: 0, yHi: 2.6 }, props: [] },
    title: free ? 'It falls, and the leak stops.' : still ? 'Lowered steadily, it leaks just the same.' : 'It still leaks, but only weakly.',
    because: free ? 'Falling together, the water can’t press on itself.' : still ? 'No acceleration, so the water presses as before.' : 'Falling slower than g, it still presses a little.',
    clock: late, clockDp: 2, cols: ['Time', 'Speed coming down', 'Water comes out at'], units: ['m s^-1', 'm s^-1'], dp: [1, 1], hot: [1],
    vals: (t) => [V(late(t)), out(deep, clock(t))],
    uses: [{ f: M`p = h rho g`, at: 'GCSE' }, { f: M`F = ma`, at: 'GCSE' }],
    asks: [
      { q: 'Is this why astronauts float?', a: '<p>Yes, it is the very same thing. There is plenty of gravity up at the space station. But the station, the astronauts and their water are all falling round the Earth together, so nothing presses on anything else.</p>' },
      { q: 'What if I threw the bottle upwards?', a: `<p>It would stop leaking the moment it left your hand, on the way up as well as down. Once nobody is holding it, its acceleration is ${M`g`} downwards all the way, whichever way it is moving.</p>` },
    ],
    beats: [
      { t: 0, h: 'What pushes the water out?', eq: steps(M`p = h rho g`, M`${n(deep)} × ${n(rho)} × ${n(g)}`, M`${num(deep * rho * g, 0)} [Pa]`), say: `The water above a hole has weight, so it squashes the water underneath it, and that squash shoots it out sideways at ${ms(u0)}. The lowest hole has the most water over it, so its jet goes furthest.` },
      { t: wait + 0.55 * T * by, h: free ? 'It is falling. How hard does the water press now?' : 'It is coming down. How hard does the water press now?', eq: steps(M`mg - R = ma`, M`m(${n(g)} - ${still ? '0' : n(aa)})`, free ? M`R = 0 [N]` : still ? M`R = mg` : M`R = ${num((g - aa) / g, 2)} × mg`), say: free ? `Take the water above the hole. Gravity pulls it down with ${M`mg`}, and the water underneath holds it up with ${M`R`}. But it is falling at ${M`g`}, so nothing is holding it up: ${M`R`} is zero. No squash, no jet.` : still ? `Take the water above the hole. Gravity pulls it down with ${M`mg`}, and the water underneath holds it up with ${M`R`}. Its speed is steady, so ${M`a`} is zero, and the water underneath still holds up all of its weight.` : `Take the water above the hole. Gravity pulls it down with ${M`mg`}, and the water underneath holds it up with ${M`R`}. The rope lets it fall at only ${M`${n(aa)} [m s^-2]`}, so the water underneath still has some of the weight to hold.` },
      { t: tMax, h: 'Did it stop because it was going fast?', eq: steps(M`v^2 = u^2 + 2as`, still ? null : M`0 + 2 × ${n(aa)} × ${n(drop)}`, M`v = ${num(vEnd, 1)} [m s^-1]`), say: free ? `No. It was going slowly at first, and the jets had already stopped. It is how fast the speed changes that counts. Lower the bottle at a steady speed and it leaks exactly as if it were hanging still: try it.` : still ? 'It is moving all the way down, and the jets do not care. Speed changes nothing. Only an acceleration does: let it fall freely and see.' : 'Its speed is not what weakened the jets: they went weak at once, when it had hardly moved. The acceleration did it. Let it go completely, and they stop.' },
      { t: tMax, h: free ? 'So why does it stop?' : still ? 'So why does it still leak?' : 'So why is it only weak?', say: free ? 'Lay a book on your palm and you feel it press. Drop your hand as fast as the book falls, and you feel nothing, though the book weighs what it always did. In the bottle each layer of water is the book, and the layer below it is the hand.' : still ? 'Think of a book on your palm in a lift that is going down steadily. It presses on your hand just as it does on the ground. Every layer of water presses on the next in the same way, so the holes leak as before.' : 'Lay a book on your palm and let your hand sink, but slower than the book would fall. It still presses, only less. Every layer of water does that to the one below, so the jets are there, but feeble.' },
    ],
    work: [{ f: M`p = h rho g`, s: M`${n(deep)} × ${n(rho)} × ${n(g)}`, r: M`${num(deep * rho * g, 0)} [Pa]` }, { f: M`v = sqrt(2(g - a)h)`, s: M`sqrt(2 × ${num(Math.max(0, g - aa), 2)} × ${n(deep)})`, r: M`${num(uE, 2)} [m s^-1]` }] });
  Object.assign(res.f, { wonder: 'leak', free, still, h: ring, top, jet, wait, clock: late, slow, out, press, holes, T, neck, tall, air, r: LEAK.r, drop, D: (t) => D(clock(t)), V: (t) => V(late(t)), speeds: (t) => holes.map((h) => out(h, clock(t))),
    graph: { s: [{ label: 'How far it has come down', fn: (t) => D(clock(t)) }], v: [{ label: 'Speed coming down', fn: (t) => V(late(t)) }], a: [{ label: 'Water comes out at', fn: (t) => out(deep, clock(t)) }] }, graphUnits: ['m', 'm s⁻¹', 'm s⁻¹'], graphNames: ['Drop–film', 'Speed–film', 'Jet–film'],
    cord: free ? 'the hook' : 'the brake' });
  return res;
}

/* ── the longer road wins: v² = u² + 2as, down and up again ────────────────
   Two toy cars let go together down the same little ramp. One road runs level to the line; the other dips and climbs back
   to the same height. Each straight piece is one constant acceleration, g sin θ along it, with nothing lost. */
const ROADS = { up: 0.16, x0: -2.2, x1: -1.7, a: -1.45, b: 1.45, over: 0.55, end: 1.75, stop: 2.02, level: 0.98, wait: 0.2, by: 1.7, rest: 0.5 };
function roads(k) {
  const g = have(k.g) ? k.g : 9.81, d = pick(k.d, 0.5), { up, x0, x1, a, b, over, end, stop, level, wait, by } = ROADS;
  if (!(g > 0)) return fail('With no gravity neither car sets off: give a value for g.');
  if (!(d >= -0.13 && d <= 0.7) || Math.abs(d) < 0.01) return fail('Make the dip between 0.01 and 0.7 metres deep, or a hill of up to 0.13 (a minus depth).');
  /** A road, as straight pieces: where each begins, how long, the acceleration along it, how fast it is entered and when. */
  const road = (pts) => { let u = 0, t = 0; const S = []; for (let i = 1; i < pts.length; i++) { const [xa, ya] = pts[i - 1], [xb, yb] = pts[i], s = Math.hypot(xb - xa, yb - ya), acc = (g * (ya - yb)) / s, v = Math.sqrt(Math.max(0, u * u + 2 * acc * s)), T = (2 * s) / (u + v); S.push({ xa, ya, xb, yb, s, a: acc, u, v, t, T }); u = v; t += T; } return S; };
  const start = [[x0, level + up], [x1, level]], A = road([...start, [end, level], [stop, level]]), B = road([...start, [a, level], [a + over, level - d], [b - over, level - d], [b, level], [end, level], [stop, level]]);
  const on = (S, t) => { let q = S[S.length - 1]; for (const p of S) if (t < p.t + p.T) { q = p; break; } const c = clamp(t - q.t, 0, q.T), s = q.u * c + 0.5 * q.a * c * c, f = s / q.s; return { x: q.xa + (q.xb - q.xa) * f, y: q.ya + (q.yb - q.ya) * f, v: t >= q.t + q.T ? 0 : q.u + q.a * c, tilt: Math.atan2(q.yb - q.ya, q.xb - q.xa) }; };
  const line = (S) => S[S.length - 1].t, TA = line(A), TB = line(B), wins = TB < TA, last = Math.max(TA, TB), tMax = wait + last * by + ROADS.rest, clock = (t) => clamp((t - wait) / by, 0, last + ROADS.rest / by), slow = (t) => (t < wait ? 1 : by);
  const sum = (S) => S.slice(1, -1).reduce((q, p) => q + p.s, 0), LA = sum(A), LB = sum(B), u = A[0].v, slope = B[2], low = B[3], hill = d < 0, gap = Math.abs(TA - TB), sA = A[0].s, first = wins ? TB : TA;
  const mk = (key, name, S, second) => ({ key, name, second, sprite: 'none', t0: wait, tEnd: tMax, pos: (t) => { const q = on(S, clock(t)); return { x: q.x, y: q.y }; }, vel: (t) => { const q = on(S, clock(t)); return { x: q.v * Math.cos(q.tilt), y: q.v * Math.sin(q.tilt) }; }, speed: (t) => on(S, clock(t)).v });
  const res = lab({ id: 'roads', g, tMax, bodies: [mk('dip', 'Blue car', B), mk('flat', 'Red car', A, true)], d,
    scene: { backdrop: 'lab', box: { xLo: -3, xHi: 3, yLo: 0, yHi: 2 }, props: [] },
    title: hill ? 'Over the hill, the longer road loses.' : 'The longer road wins.',
    because: hill ? 'It was slower all the way over the top.' : 'It was faster all the way through the dip.',
    clock: (t) => Math.min(clock(t), last), clockDp: 2, cols: ['Time', 'Blue car', 'Red car'], units: ['m s^-1', 'm s^-1'], dp: [1, 1], hot: [0, 1],
    vals: (t) => [[B, TB], [A, TA]].map(([S, T]) => (clock(t) >= T ? S[S.length - 1].u : on(S, clock(t)).v)),
    uses: [{ f: M`v^2 = u^2 + 2as`, at: 'SUVAT' }, { f: M`s = vt`, at: 'GCSE' }],
    asks: [
      { q: 'Doesn’t it slow down coming back up?', a: `<p>Yes, and it loses exactly what it gained: it comes out at ${ms(u)}, the same as the other car. But that only makes them level in speed at the end. ${hill ? 'By then it has already crawled over the top, and it never gets that time back.' : 'By then it is already far ahead, and nothing takes that lead away.'}</p>` },
      { q: hill ? 'What if the road dips instead?' : 'What if the road went over a hill instead?', a: hill ? '<p>Then it is the other way round. It goes faster than the red car through the whole dip, and wins, although its road is longer. Choose a dip and see.</p>' : '<p>Then it loses. It slows down going up, crawls over the top, and only gets its speed back on the way down. Choose the hill and see.</p>' },
    ],
    beats: [
      { t: wait + A[0].T * by, h: 'How fast are they at the bottom of the ramp?', eq: steps(M`v^2 = u^2 + 2as`, M`0 + 2 × ${num(A[0].a, 2)} × ${num(sA, 2)}`, M`v = ${num(u, 2)} [m s^-1]`), say: `Both cars start from rest and roll down the same ramp, so they come off it together at the same speed. The red car’s road is level after that, so it keeps this speed to the end.` },
      { t: wait + (low.t + low.T / 2) * by, h: hill ? 'And the blue car, once it is up the hill?' : 'And the blue car, once it is down in the dip?', eq: steps(M`v^2 = u^2 + 2as`, M`${num(u, 2)}^2 ${hill ? '-' : '+'} 2 × ${num(Math.abs(slope.a), 2)} × ${num(slope.s, 2)}`, M`v = ${num(slope.v, 2)} [m s^-1]`), say: hill ? 'Going up slows it down, and it has to do the whole of the top at this crawl.' : `Going down speeds it up, and it does the whole of the bottom at this speed: ${num(slope.v / u, 1, { trim: true })} times as fast as the red car.` },
      { t: wait + first * by, h: 'From the ramp to the line, how long is each?', eq: steps(M`t = s/v`, M`${num(A[1].s, 2)}/${num(u, 2)}`, `${M`${num(A[1].T, 2)} [s]`} for the red car`), say: `The blue road is ${m(LB - LA)} longer. Add up its pieces, with ${M`s = 1/2 (u + v)t`} for the slopes, and it takes ${sec(TB - B[0].T)}. The ${hill ? 'red' : 'blue'} car is first by ${sec(gap)}.` },
      { t: tMax, h: hill ? 'So why does it lose?' : 'So why does the longer road win?', say: hill ? 'A race is won by whoever goes faster for longer. The blue car was never faster than the red one, only slower, and its road was longer as well.' : 'It is like leaving town by the motorway: further, but you arrive first. The blue car borrows speed from the drop, uses it all the way along the bottom, and gives it back at the end. The red car never has any to use.' },
    ],
    work: [{ f: M`v^2 = u^2 + 2as`, s: M`${num(u, 2)}^2 + 2 × (${num(slope.a, 2)}) × ${num(slope.s, 2)}`, r: M`v = ${num(slope.v, 2)} [m s^-1]` }, { f: M`t = 2s/(u + v)`, s: M`2 × ${num(slope.s, 2)}/(${num(slope.u, 2)} + ${num(slope.v, 2)})`, r: M`${num(slope.T, 2)} [s]` }] });
  Object.assign(res.f, { wonder: 'roads', hill, wait, clock, slow, on, A, B, TA, TB, wins, gap, end, stop, level, up, x0, x1, uEnd: u, LA, LB, red: (t) => on(A, clock(t)), blue: (t) => on(B, clock(t)),
    graph: { s: [{ label: 'Blue car', fn: (t) => on(B, clock(t)).x - x0 }, { label: 'Red car', fn: (t) => on(A, clock(t)).x - x0 }], v: [{ label: 'Blue car', fn: (t) => on(B, clock(t)).v }, { label: 'Red car', fn: (t) => on(A, clock(t)).v }], a: [{ label: 'Blue car', fn: (t) => on(B, clock(t)).y }, { label: 'Red car', fn: (t) => on(A, clock(t)).y }] }, graphUnits: ['m', 'm s⁻¹', 'm'], graphNames: ['Across–film', 'Speed–film', 'Height–film'],
    cord: 'the gate' });
  return res;
}

export const WONDER_SOLVERS = { nose, spin, egg, walk, pail, stack, slinky, race, snap, leak, roads };
