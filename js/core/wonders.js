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

/* ── arms in: turning ─────────────────────────────────────────────────────
   Someone turns freely on a turntable, a weight in each hand, arms out. They pull the weights in. Nothing outside turns
   them, so spread × spin (angular momentum) cannot change: less spread, more spin. */
const SPIN = { out: 0.80, body: 1.9, arm: 3.2, rev: 0.35, pull: [1.4, 2.5], back: [6.2, 7.3], T: 9 };
const ease = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
function spin(k) {
  const kg = pick(k.kg, 3), rin = pick(k.rin, 0.16), rev = pick(k.rev, SPIN.rev);
  if (!(kg >= 0 && kg <= 20)) return fail('Give the weight in each hand from 0 to 20 kg.');
  if (!(rin >= 0.1 && rin <= SPIN.out)) return fail(`The hands can be from 0.1 m to ${num(SPIN.out, 1)} m from the middle.`);
  if (!(rev > 0 && rev <= 1.5)) return fail('Give the spin to start with, up to 1.5 turns a second.');
  const I = (r) => SPIN.body + 2 * kg * r * r + (2 * SPIN.arm * r * r) / 3, L = I(SPIN.out) * rev * 2 * Math.PI, w = (r) => L / I(r);
  const [a, b] = SPIN.pull, [c, d] = SPIN.back, r = (t) => SPIN.out + (rin - SPIN.out) * (ease((t - a) / (b - a)) - ease((t - c) / (d - c)));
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
      { t: SPIN.T, h: 'And out again', say: 'Let the weights out and the spin drops straight back to what it was. It was never lost, and never yours to add to.' },
    ],
    work: [{ f: M`I = I_0 + 2mr^2`, s: M`${num(I(0), 1)} + 2 × ${n(kg)} × ${n(SPIN.out)}^2 + arms`, r: M`${num(I(SPIN.out), 2)} [kg m^2]` }, { f: M`I_1 omega_1 = I_2 omega_2`, s: M`omega_2 = ${num(I(SPIN.out), 2)} × ${num(rev * 2 * Math.PI, 2)}/${num(I(rin), 2)}`, r: M`${num(w(rin), 2)} [rad s^-1]` }] });
  Object.assign(res.f, { wonder: 'spin', L, I, w, r, rps, out: SPIN.out, turn: (t) => turn(t)[0], Ek, times, Imax: I(SPIN.out), wmax: w(Math.min(rin, 0.16)), accel: (t) => { const q = turn(t)[0], s = r(t) * w(r(t)) ** 2; return { x: -s * Math.cos(q), y: -s * Math.sin(q) }; },
    graph: { s: [{ label: 'How far out the weights are', fn: r }], v: [{ label: 'Turns a second', fn: rps }], a: [{ label: 'Energy of the spin', fn: Ek }] }, graphUnits: ['m', 's⁻¹', 'J'], graphNames: ['Reach–time', 'Spin–time', 'Energy–time'],
    control: { key: 'rin', letGo: true, hint: 'pull a weight in', r: 0.09, say: (q) => (q.rin > 0.7 ? 'Arms out' : `Weights ${num(q.rin, 2)} m from the middle`) } });
  return res;
}

/* ── one hand holds a piano: friction round a post ────────────────────────
   A rope from a hanging piano goes round an oak post and into someone's hand. Each bit of rope pressed on the post
   takes a share of the pull, so every whole turn divides it by the same number, e^(2πμ). What is left for the hand is
   next to nothing, or, with too few turns, more than a hand can hold. */
const ROPE = { mu: 0.3, W: 2256, m: 230, grip: 200, drop: 1.24, free: 0.55, hold: 5.5 };
function rope(k) {
  const g = have(k.g) ? k.g : 9.81, N = pick(k.turns, 3), mu = pick(k.mu, ROPE.mu), kg = pick(k.kg, ROPE.m), W = kg * g, { grip, drop, free } = ROPE;
  if (!(g > 0)) return fail('With no gravity there is nothing to hold: give a value for g.');
  if (!(N >= 0 && N <= 8 && Number.isInteger(N))) return fail('Give a whole number of turns, from 0 to 8.');
  if (!(mu > 0 && mu <= 1.2)) return fail('Give the friction between the rope and the post, μ, from 0 to 1.2.');
  if (!(kg > 0 && kg <= 5000)) return fail('Give the piano’s mass in kilograms, up to 5000 kg.');
  // it comes down on to the post, and leaves it a quarter of a turn further round, whole turns between
  const angle = 2 * Math.PI * N + Math.PI / 2, share = Math.exp(2 * Math.PI * mu), left = W * Math.exp(-mu * angle), holds = left <= grip, a = holds ? 0 : (W - grip * Math.exp(mu * angle)) / kg;
  const land = holds ? Infinity : free + Math.sqrt((2 * drop) / a), tMax = holds ? ROPE.hold : land + 1.2, q = (t) => Math.min(Math.max(t - free, 0), land - free);
  const y = (t) => drop - 0.5 * a * q(t) ** 2, v = (t) => (t >= land ? 0 : -a * q(t)), on = (t) => clamp((t - 0.25) / (free - 0.25), 0, 1), done = (t) => t >= land, held = holds ? W : grip * Math.exp(mu * angle), pull = (t) => (done(t) ? 0 : on(t) * held), handN = (t) => (done(t) ? 0 : on(t) * Math.min(left, grip));
  const N1 = (x) => (x < 10 ? num(x, 1) : num(x, 0));
  const body = { key: 'piano', name: 'Piano', sprite: 'none', ay: -a, t0: free, tEnd: Math.min(land, tMax), pos: (t) => ({ x: 0, y: y(t) }), vel: (t) => ({ x: 0, y: v(t) }), speed: (t) => Math.abs(v(t)) };
  const words = N === 0 ? 'No turns' : N === 1 ? 'One turn' : `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][N]} turns`;
  const r = lab({ id: 'rope', g, tMax, bodies: [body], turns: N, mu, kg,
    scene: { backdrop: 'lab', box: { xLo: -2.6, xHi: 2.4, yLo: 0, yHi: 3.6 }, props: [] },
    title: holds ? `${words}: one hand holds a piano.` : `${words}: ${a > 3 ? 'down it comes.' : 'it slips through your hand.'}`,
    cols: ['Time', 'Pull at the piano', 'Pull at your hand'], units: ['N', 'N'], dp: [0, 1], hot: [1],
    vals: (t) => [pull(t), handN(t)],
    beats: [
      { t: 0, h: 'The catch is on', say: `A steel catch holds the piano. The rope is round the post${N ? `, ${words.toLowerCase()} of it,` : ' once over, with no full turns,'} and its end is in your hand.` },
      { t: free, h: 'Set free', say: `You pull the lever and the piano’s whole weight comes on to the rope.`, eq: M`W = mg = ${n(kg)} × ${n(g)} = ${num(W, 0)} [N]` },
      ...(holds ? [{ t: (free + tMax) / 2, h: 'Round the post', say: `The rope presses on the wood and the wood grips it. Every whole turn leaves only one part in ${num(share, 1)} of the pull that came in, and then the next turn does the same to that.` },
        { t: tMax, h: 'In your hand', say: `${words} and a bit take ${M`${num(W, 0)} [N]`} down to ${M`${N1(left)} [N]`}${left < 12 ? `, about the weight of ${left < 1.6 ? 'an apple' : `${num(left, 0)} apples`}` : ''}. The post is doing the rest.`, eq: M`${num(W, 0)}/${num(share, 1)}^${n(N + 0.25)} = ${N1(left)} [N]` }]
        : [{ t: Math.min(land, tMax), h: 'Too much to hold', say: `To hold it you would have to pull with ${M`${num(left, 0)} [N]`}, and a hand can manage about ${M`${n(grip)} [N]`}. So the rope runs, and the piano is on the mat after ${sec(land - free)}.` }]),
    ],
    work: [{ f: 'What one whole turn divides the pull by', s: M`mu = ${n(mu)}`, r: M`k = ${num(share, 2)}` }, { f: M`T = W/k^n`, s: M`${num(W, 0)}/${num(share, 2)}^${n(N + 0.25)}`, r: M`${N1(left)} [N]` }, ...(holds ? [] : [{ f: M`W - F k^n = ma`, s: M`${num(W, 0)} - ${n(grip)} × ${num(Math.exp(mu * angle), 2)} = ${n(kg)}a`, r: M`a = ${num(a, 2)} [m s^-2]` }])] });
  // the pull as it goes round: the piano's, after each whole turn, and what is left for the hand
  const steps = [{ name: 'the piano', v: W }, ...Array.from({ length: N }, (_, i) => ({ name: i ? `after ${i + 1} turns` : 'after 1 turn', v: W * Math.exp(-mu * 2 * Math.PI * (i + 1)) })), { name: 'your hand', v: left, hand: true }];
  Object.assign(r.f, { wonder: 'rope', W, left, holds, land, free, drop, y, v, a, share, angle, steps, slip: (t) => drop - y(t), pull, handN,
    graph: { s: [{ label: 'Height of the piano above the mat', fn: y }], v: [{ label: 'Speed downwards', fn: (t) => -v(t) }], a: [{ label: 'Your hand’s pull', fn: handN }] }, graphUnits: ['m', 'm s⁻¹', 'N'], graphNames: ['Height–time', 'Speed–time', 'Pull–time'],
    control: { key: 'turns', letGo: false, r: 0.07, hint: 'take the rope round for more turns', say: (z) => (z.turns === 1 ? '1 turn round the post' : `${z.turns} turns round the post`) } });
  return r;
}

/* ── the egg and the sheet: impulse ───────────────────────────────────────
   An egg is thrown at a wall, or at a hanging sheet. Either way it has the same momentum to lose, so force × time is the
   same. The wall takes a few thousandths of a second over it, the sheet a hundred times longer, with a hundredth of the
   force. The film is slowed for the flight and slowed again for the stop: real(t) is the clock on the wall. */
const EGG = { m: 0.058, breaks: 35, D: 3.15, from: [-1.45, 1.78], at: 1.42, wind: 0.75, slowFly: 5, stopFilm: 2.6, after: 1.6, give: { wall: 0.004, sheet: 0.55 } };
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
    title: whole ? 'Not a crack. It just took longer to stop.' : `Smashed: ${num(F, 0)} N on the shell.`,
    cols: ['Time', 'Momentum', 'Force on the egg'], units: ['kg m s^-1', 'N'], dp: [2, 0], hot: [1],
    vals: (t) => [kg * speed(t), force(t)],
    beats: [
      { t: wind, h: 'Thrown', say: `The egg leaves your hand at ${ms(v, 0)}. All that matters now is its momentum, which something has to take away.`, eq: M`p = mv = ${n(kg, 3)} × ${n(v, 1)} = ${num(kg * v, 2)} [kg m s^-1]` },
      { t: t1, h: into === 'sheet' ? 'Into the sheet' : 'Into the wall', say: into === 'sheet' ? `The sheet gives way in front of it, by ${m(s)}, so stopping takes ${M`${ms1(stop)} [ms]`}.` : `The wall does not give at all. The egg has only the few millimetres of its own shell to stop in, so it is over in ${M`${ms1(stop)} [ms]`}.` },
      { t: t2, h: whole ? 'Whole' : 'Broken', say: whole ? `Force × time has to come to the same momentum, so a long time means a small force: ${M`${num(F, 0)} [N]`}. A shell takes about ${M`${n(breaks)} [N]`} to break. Against the wall it would have been ${M`${num(Fo, 0)} [N]`}.` : `Force × time has to come to the same momentum, so a short time means a huge force: ${M`${num(F, 0)} [N]`}. A shell breaks at about ${M`${n(breaks)} [N]`}. In the sheet it would have been ${M`${num(Fo, 0)} [N]`}.`, eq: M`F = (mv)/t = ${num(p, 2)}/${num(stop, stop < 0.01 ? 5 : 3)} = ${num(F, 0)} [N]` },
    ],
    work: [{ f: M`t = 2s/v`, s: M`2 × ${n(s, 3)}/${num(hit, 1)}`, r: M`${num(stop, stop < 0.01 ? 5 : 3)} [s]` }, { f: M`Ft = mv`, s: M`F × ${num(stop, stop < 0.01 ? 5 : 3)} = ${n(kg, 3)} × ${num(hit, 1)}`, r: M`F = ${num(F, 0)} [N]` }] });
  Object.assign(res.f, { wonder: 'egg', sheet: into === 'sheet', whole, F, Fo, stop, stopo: p / Fo, p, hit, t1, t2, wind, give: s, given, force, real, slow, clock: real, breaks, from, D, at, dir: th,
    graph: { s: [{ label: 'Momentum', fn: (t) => kg * speed(t) }], v: [{ label: 'Speed', fn: speed }], a: [{ label: 'Force on the egg', fn: force }] }, graphUnits: ['kg m s⁻¹', 'm s⁻¹', 'N'], graphNames: ['Momentum–film', 'Speed–film', 'Force–film'],
    control: { key: 'v', letGo: true, r: 0.05, hint: 'pull the egg back', say: (z) => `Thrown at ${num(z.v, 0)} metres a second` } });
  return res;
}

/* ── a walk along a trolley: momentum ─────────────────────────────────────
   Someone walks along a trolley that rolls freely. Nothing outside pushes either of them along, so their momenta are
   always equal and opposite, and the point they balance about stays where it is. */
const WALK = { M: 65, x0: -1.35, end: 1.6, bell: 2.92, arm: 0.52, start: 0.5, pace: 0.95, after: 1.6 };
function walk(k) {
  const M0 = pick(k.M, WALK.M), mt = pick(k.m, 32.5), D = pick(k.d, 3), { x0, end, bell, arm, start, pace } = WALK;
  if (!(M0 > 0 && M0 <= 300 && mt > 0 && mt <= 5000)) return fail('Give both masses in kilograms: yours up to 300, the trolley’s up to 5000.');
  if (!(D >= 0.5 && D <= 3.2)) return fail('The trolley is long enough to walk from 0.5 to 3.2 metres.');
  const T = (D / pace) * 1.25, tMax = start + T + WALK.after, u = (t) => clamp((t - start) / T, 0, 1), s = (t) => D * ease(u(t)), ds = (t) => (t > start && t < start + T ? (D * 6 * u(t) * (1 - u(t))) / T : 0), a = mt / (M0 + mt), b = M0 / (M0 + mt);
  const you = (t) => a * s(t), car = (t) => -b * s(t), vy = (t) => a * ds(t), vc = (t) => -b * ds(t), rings = a * D >= bell - arm - 1e-9, xc0 = x0 + end, com = (M0 * x0 + mt * xc0) / (M0 + mt);
  const dds = (t) => (t > start && t < start + T ? (D * 6 * (1 - 2 * u(t))) / (T * T) : 0);
  const mk = (key, name, x, v, second) => ({ key, name, second, sprite: 'none', t0: start, tEnd: start + T, pos: (t) => ({ x: x(t), y: 0 }), vel: (t) => ({ x: v(t), y: 0 }), speed: (t) => Math.abs(v(t)) });
  const p = M0 * vy(start + T / 2), r = lab({ id: 'walk', g: 9.81, tMax, bodies: [mk('you', 'You', you, vy), mk('trolley', 'The trolley', car, vc, true)], M: M0, m: mt, d: D,
    scene: { backdrop: 'lab', box: { xLo: -4, xHi: 3, yLo: 0, yHi: 2.4 }, props: [] },
    title: rings ? 'Heavy as ground: you reach the bell.' : `You walked ${n(D, 1)} m and got ${num(a * D, 1)}.`,
    cols: ['Time', 'You moved', 'The trolley moved'], units: ['m', 'm'], dp: [2, 2], hot: [0, 1],
    vals: (t) => [you(t), car(t)],
    beats: [
      { t: 0, h: 'Standing still', say: `You stand at one end of a trolley that rolls freely, and there is a bell to ring. Nothing is moving, so the momentum altogether is nothing.` },
      { t: start + T / 2, h: 'Walking', say: `To go forwards you push the trolley back with your feet. Your momentum and its are equal and opposite, so together they are still nothing.`, eq: M`${n(M0)} × ${num(vy(start + T / 2), 2)} = ${n(mt, 1)} × ${num(-vc(start + T / 2), 2)} = ${num(p, 0)} [kg m s^-1]` },
      { t: start + T, h: rings ? 'At the bell' : 'Out of reach', say: rings ? `You went ${m(a * D)} and the trolley only ${m(b * D)}. The heavier it is, the less it gives way, and the more like solid ground it feels.` : `You took ${m(D, 1)} of steps, but the trolley rolled ${m(b * D)} back beneath you, so you are only ${m(a * D)} nearer. The bell is still ${m(bell - a * D)} away.` },
      { t: tMax, h: 'What did not move', say: 'The point where the two of you would balance is exactly where it was. However you walk, you cannot shift it.', eq: M`${n(M0)} × ${num(a * D, 2)} = ${n(mt, 1)} × ${num(b * D, 2)}` },
    ],
    work: [{ f: M`m_1 d_1 = m_2 d_2`, s: M`${n(M0)}d_1 = ${n(mt, 1)}d_2`, r: M`d_1 + d_2 = ${n(D, 1)} [m]` }, { f: M`d_1 = (m_2 d)/(m_1 + m_2)`, s: M`(${n(mt, 1)} × ${n(D, 1)})/(${n(M0)} + ${n(mt, 1)})`, r: M`${num(a * D, 2)} [m]` }] });
  Object.assign(r.f, { wonder: 'walk', s, ds, you, car, vy, vc, rings, com, x0, xc0, bellAt: x0 + bell, start, walked: start + T, accel: (t) => ({ x: a * dds(t), y: 0 }),
    graph: { s: [{ label: 'You', fn: you }, { label: 'The trolley', fn: car }], v: [{ label: 'You', fn: vy }, { label: 'The trolley', fn: vc }], a: [{ label: 'You', fn: (t) => M0 * vy(t) }, { label: 'The trolley', fn: (t) => mt * vc(t) }] }, graphUnits: ['m', 'm s⁻¹', 'kg m s⁻¹'], graphNames: ['Displacement–time', 'Velocity–time', 'Momentum–time'],
    control: { key: 'd', letGo: true, r: 0.16, hint: 'drag along to say how far to walk', at: () => ({ x: x0 + D, y: 0.30, z: 0.28 }), drag: (x) => clamp(Math.round((x - x0) * 10) / 10, 0.5, 3.2), say: (z) => `Walk ${num(z.d, 1)} metres along the trolley` } });
  return r;
}

export const WONDER_SOLVERS = { nose, spin, rope, egg, walk };
