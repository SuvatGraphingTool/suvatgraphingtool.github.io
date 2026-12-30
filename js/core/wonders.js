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
      { t: 0, h: 'Thrown', say: `The egg leaves your hand at ${ms(v, 0)}. All that matters now is its momentum, which something has to take away.`, eq: M`p = mv = ${n(kg, 3)} × ${n(v, 1)} = ${num(kg * v, 2)} [kg m s^-1]` },
      { t: t1, h: into === 'sheet' ? 'Into the sheet' : 'Into the wall', say: into === 'sheet' ? `The sheet gives way in front of it, by ${m(s)}, so stopping takes ${M`${ms1(stop)} [ms]`}.` : `The wall does not give at all. The egg has only the few millimetres of its own shell to stop in, so it is over in ${M`${ms1(stop)} [ms]`}.` },
      { t: tMax, h: whole ? 'Whole' : 'Broken', say: whole ? `Force × time has to come to the same momentum, so a long time means a small force: ${M`${num(F, 0)} [N]`}. A shell takes about ${M`${n(breaks)} [N]`} to break. Against the wall it would have been ${M`${num(Fo, 0)} [N]`}.` : `Force × time has to come to the same momentum, so a short time means a huge force: ${M`${num(F, 0)} [N]`}. A shell breaks at about ${M`${n(breaks)} [N]`}. In the sheet it would have been ${M`${num(Fo, 0)} [N]`}.`, eq: M`F = (mv)/t = ${num(p, 2)}/${num(stop, stop < 0.01 ? 5 : 3)} = ${num(F, 0)} [N]` },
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

/* ── the drum that won't come: moments ────────────────────────────────────
   A cable drum stands on the floor and the rope comes off the underneath of its middle. It can only turn about the
   point where it touches the floor, so what matters is which side of that point the rope's line passes. */
const DRUM = { m: 12, F: 20, R: 0.5, r: 0.3, o: -0.3, start: 0.45, room: 0.75, most: 5, after: 0.9, low: 0.95, far: 2 };
function drum(k) {
  const { F, R, o, start, room } = DRUM, kg = pick(k.kg, DRUM.m), deg = pick(k.ang, 70), r = pick(k.r, DRUM.r), th = deg * RAD, c = Math.cos(th), s = Math.sin(th);
  if (!(deg >= 5 && deg <= 85)) return fail('Give the rope an angle from 5° to 85° above the floor.');
  if (!(r >= 0.05 && r < R)) return fail(`The middle has to be thinner than the ends: from 0.05 m to just under ${n(R)} m.`);
  if (!(kg >= 5 && kg <= 200)) return fail('Give the drum’s mass in kilograms, from 5 to 200.');
  const arm = R * c - r, stuck = Math.abs(arm) < 0.005, way = stuck ? 0 : Math.sign(arm), moment = stuck ? 0 : F * arm, a = stuck ? 0 : (2 * F * arm) / (3 * kg * R), crit = Math.acos(r / R) / RAD;
  const T = stuck ? 2.4 : Math.min(Math.sqrt((2 * room) / Math.abs(a)), DRUM.most), end = start + T, tMax = end + DRUM.after, q = (t) => clamp(t - start, 0, T), x = (t) => 0.5 * a * q(t) ** 2, v = (t) => (t > start && t < end ? a * q(t) : 0), hits = !stuck && T < DRUM.most;
  // where the rope leaves the middle, and the hand on the end of it, for any angle it is held at
  const off = (h) => [r * Math.sin(h), R - r * Math.cos(h)], len = (h) => Math.min(DRUM.far, (DRUM.low - off(h)[1]) / Math.sin(h)), handFor = (d) => { const h = d * RAD, p = off(h), l = len(h); return [o + p[0] + l * Math.cos(h), p[1] + l * Math.sin(h)]; };
  const cx = (t) => o + x(t), [px, py] = off(th), leaves = (t) => [cx(t) + px, py], hand = (t) => { const l = len(th) - (x(t) * r) / R; return [cx(t) + px + l * c, py + l * s]; }, meets = (t) => cx(t) + px - py / Math.tan(th);
  const res = lab({ id: 'drum', g: 9.81, tMax, bodies: [{ key: 'drum', name: 'Drum', sprite: 'none', ax: a, t0: start, tEnd: end, pos: (t) => ({ x: x(t), y: 0 }), vel: (t) => ({ x: v(t), y: 0 }), speed: (t) => Math.abs(v(t)) }], ang: deg, r, kg,
    scene: { backdrop: 'lab', box: { xLo: -1.6, xHi: 2.4, yLo: 0, yHi: 2 }, props: [] },
    title: stuck ? 'Dead on: it will not go either way.' : way < 0 ? 'You pull it closer, and it rolls away.' : 'Held lower, it comes to you.',
    cols: ['Time', 'It has rolled', 'Speed'], units: ['m', 'm s^-1'], dp: [2, 2], hot: [0],
    vals: (t) => [x(t), v(t)],
    beats: [
      { t: 0, h: 'The rope is tight', say: `The rope comes off the underneath of the drum’s middle, and you hold it at ${M`${n(deg)}°`} to the floor. The drum touches the floor at one point, and it can only roll by turning about that point.` },
      { t: start, h: 'You pull', say: stuck ? 'Carry the rope’s line on down and it goes straight through the point the drum stands on. A pull through that point cannot turn it.' : way < 0 ? 'Carry the rope’s line on down and it meets the floor on your side of the point the drum stands on. So your pull turns the drum backwards, away from you.' : 'Carry the rope’s line on down and it meets the floor behind the point the drum stands on. So your pull turns the drum forwards, towards you.', eq: M`F(R cos(theta) - r) = ${n(F)}(${n(R)} × ${num(c, 3)} - ${n(r)}) = ${num(moment, 2)} [N m]` },
      { t: tMax, h: stuck ? 'Going nowhere' : way < 0 ? 'Away it went' : 'Here it is', say: `${stuck ? 'Pull harder and it only skids.' : `It rolled ${m(Math.abs(x(tMax)))} ${way < 0 ? 'away from you' : 'towards you'}${way > 0 ? ', and wound the rope up as it came' : ', and let out more rope as it went'}.`} The changeover is at ${M`${num(crit, 0)}°`}: hold the rope lower than that and it comes, higher and it goes.`, eq: M`cos(theta) = r/R = ${n(r)}/${n(R)}` },
    ],
    work: [{ f: M`F(R cos(theta) - r)`, s: M`${n(F)}(${n(R)} × ${num(c, 3)} - ${n(r)})`, r: M`${num(moment, 2)} [N m]` }, { f: M`F(R cos(theta) - r) = 3/2 mRa`, s: M`${num(moment, 2)} = 3/2 × ${n(kg)} × ${n(R)}a`, r: M`a = ${num(a, 2)} [m s^-2]` }] });
  Object.assign(res.f, { wonder: 'drum', R, F, o, th, crit, arm, way, stuck, moment, a, start, end, hits, room, x, v, cx, leaves, hand, handFor, meets, pull: (t) => (t > 0.2 && t < end ? F * clamp((t - 0.2) / 0.25, 0, 1) : 0),
    graph: { s: [{ label: 'How far it has rolled towards you', fn: x }], v: [{ label: 'Velocity towards you', fn: v }], a: [{ label: 'Acceleration towards you', fn: (t) => (t > start && t < end ? a : 0) }] }, graphUnits: ['m', 'm s⁻¹', 'm s⁻²'], graphNames: ['Displacement–time', 'Velocity–time', 'Acceleration–time'],
    control: { key: 'ang', letGo: true, r: 0.07, hint: 'walk in or out to tilt the rope', say: (z) => `The rope is at ${num(z.ang, 0)}° to the floor` } });
  return res;
}

/* ── a bucket of water overhead: circular motion ──────────────────────────
   A bucket swung in a circle at a steady speed. Turning takes an acceleration of rω² towards the middle. At the top
   gravity is ready to give g of it; if the circle takes more than that, the bucket has to push the water down as well,
   and the water stays pressed into it. If it takes less, the water leaves the circle and is a projectile. */
const PAIL = { R: 0.9, arm: 0.52, y0: 1.42, m: 3, start: 0.45, slow: 1.2, head: 1.7 };
function pail(k) {
  const g = have(k.g) ? k.g : 9.81, rate = pick(k.rate, 0.8), { R, y0, m: kg, start, slow } = PAIL;
  if (!(g > 0)) return fail('With no gravity the water has no reason to fall: give a value for g.');
  if (!(rate >= 0.2 && rate <= 2)) return fail('Swing it round from 0.2 to 2 times a second.');
  const w = 2 * Math.PI * rate, need = w * w * R, stays = need >= g, back = (15 + 45 * clamp(rate - 0.3, 0, 1)) * RAD, crit = Math.sqrt(g / R) / (2 * Math.PI), full = (stays ? 2 : 1) * 2 * Math.PI;
  // drawn back, brought up to speed by the bottom, round and round, and brought to rest at the bottom
  const t1 = start + (2 * back) / w, t2 = t1 + (full - slow) / w, t3 = t2 + (2 * slow) / w;
  const th = (t) => (t <= start ? -back : t <= t1 ? -back + 0.5 * ((w * w) / (2 * back)) * (t - start) ** 2 : t <= t2 ? w * (t - t1) : t <= t3 ? full - slow + w * (t - t2) - 0.5 * ((w * w) / (2 * slow)) * (t - t2) ** 2 : full);
  const om = (t) => (t <= start || t >= t3 ? 0 : t <= t1 ? ((w * w) / (2 * back)) * (t - start) : t <= t2 ? w : w - ((w * w) / (2 * slow)) * (t - t2)), on = (a, r = R) => ({ x: r * Math.sin(a), y: y0 - r * Math.cos(a) });
  // where the bucket's push on the water runs out, and the throw from there
  const a0 = stays ? null : Math.acos(-need / g), out = stays ? Infinity : t1 + a0 / w, P = stays ? null : on(a0), u = stays ? null : { x: w * R * Math.cos(a0), y: w * R * Math.sin(a0) }, fallTo = (h) => (u.y + Math.sqrt(u.y * u.y + 2 * g * (P.y - h))) / g;
  const atHead = stays ? null : P.x + u.x * fallTo(PAIL.head), soaked = !stays && Math.abs(atHead) < 0.22, land = stays ? Infinity : out + fallTo(soaked ? PAIL.head : 0.02), tMax = stays ? t3 + 0.9 : Math.max(land, t3) + 1.1;
  const pos = (t) => { if (t <= out) return on(th(t)); const q = Math.min(t, land) - out; return { x: P.x + u.x * q, y: P.y + u.y * q - 0.5 * g * q * q }; }, vel = (t) => { if (t <= out) { const a = th(t), s = om(t) * R; return { x: s * Math.cos(a), y: s * Math.sin(a) }; } return t >= land ? { x: 0, y: 0 } : { x: u.x, y: u.y - g * (t - out) }; }, speed = (t) => { const v = vel(t); return Math.hypot(v.x, v.y); };
  const push = (t) => (t > out ? 0 : Math.max(0, kg * (om(t) ** 2 * R + g * Math.cos(th(t))))), top = kg * (need - g), topAt = t1 + (full - Math.PI) / w;
  const r = lab({ id: 'pail', g, tMax, bodies: [{ key: 'pail', name: 'Water', sprite: 'none', t0: start, tEnd: Math.min(tMax, stays ? t3 : land), pos, vel, speed }], rate,
    scene: { backdrop: 'lab', box: { xLo: -1.6, xHi: 1.6, yLo: 0, yHi: 2.6 }, props: [] },
    title: stays ? 'Upside down, and not a drop.' : soaked ? 'Too slow: all of it, on your head.' : 'Too slow: down it all comes.',
    cols: ['Time', 'Speed', 'The bucket’s push on the water'], units: ['m s^-1', 'N'], dp: [2, 0], hot: [1],
    vals: (t) => [speed(t), push(t)],
    beats: [
      { t: 0, h: 'Drawn back', say: `${M`${n(kg)} [kg]`} of water in a bucket, at the end of your arm. You are going to swing it right round, over your own head.` },
      { t: t1, h: 'Up to speed', say: `Round it goes, ${n(rate)} times a second. To keep turning, the water needs an acceleration of ${M`${num(need, 1)} [m s^-2]`} towards the middle of the circle the whole way.`, eq: M`a = r omega^2 = ${n(R)} × ${num(w, 2)}^2 = ${num(need, 1)} [m s^-2]` },
      stays ? { t: topAt, h: 'Over your head', say: `Upside down, gravity pulls the water towards the middle too, but only gives it ${M`${n(g)} [m s^-2]`}. That is not enough to turn it this sharply, so the bucket’s bottom has to push it down as well. The water is pressed into the bucket, not falling out of it.`, eq: M`N = m(r omega^2 - g) = ${n(kg)}(${num(need, 1)} - ${n(g)}) = ${num(top, 0)} [N]` }
        : { t: out, h: 'The push runs out', say: `Near the top gravity alone pulls it in harder than this circle needs. The bucket has nothing left to push with, so the water leaves the circle and is simply a projectile.`, eq: M`r omega^2 = ${num(need, 1)} < ${n(g)}` },
      { t: tMax, h: stays ? 'Dry' : soaked ? 'Wet' : 'On the floor', say: `${stays ? 'Not a drop out of place.' : soaked ? 'And the throw comes down exactly where you are standing.' : 'It comes down behind you.'} The slowest that would do is ${M`${num(crit, 2)}`} turns a second, whatever the bucket holds: the mass cancels.`, eq: M`r omega^2 = g` },
    ],
    work: [{ f: M`a = r omega^2`, s: M`${n(R)} × ${num(w, 2)}^2`, r: M`${num(need, 1)} [m s^-2]` }, { f: M`omega = sqrt(g/r)`, s: M`sqrt(${n(g)}/${n(R)})`, r: M`${num(Math.sqrt(g / R), 2)} [rad s^-1]` }] });
  Object.assign(r.f, { wonder: 'pail', R, y0, arm: PAIL.arm, w, need, stays, back, crit, start, t1, t2, t3, out, land, soaked, th, om, on, topAt, push, vol: kg, u, P,
    graph: { s: [{ label: 'Height of the water', fn: (t) => pos(t).y }], v: [{ label: 'Speed', fn: speed }], a: [{ label: 'The bucket’s push', fn: push }] }, graphUnits: ['m', 'm s⁻¹', 'N'], graphNames: ['Height–time', 'Speed–time', 'Push–time'],
    control: { key: 'rate', letGo: true, r: 0.15, hint: 'draw it further back to swing faster', say: (z) => `${num(z.rate, 2, { trim: true })} turns a second` } });
  return r;
}

/* ── a little ball on a big one: a collision ──────────────────────────────
   Both are let go together. The big ball reaches the floor first and comes back up into the little one, which is still
   coming down: two impacts, one after the other, each with its own coefficient of restitution. */
const STACK = { M: 0.62, m: 0.045, R: 0.12, r: 0.034, e1: 0.85, e2: 0.9, start: 0.45, slowFall: 1.8, knock: 0.05, knockFilm: 2.2, hand: 1.35, roof: 7.15 };
function stack(k) {
  const g = have(k.g) ? k.g : 9.81, h = pick(k.h, 1.2), both = pick(k.both, 1) ? 1 : 0, { M: mb, m: ms_, R, r, e1, e2, start, slowFall, knock, knockFilm, roof } = STACK;
  if (!(g > 0)) return fail('With no gravity nothing drops: give a value for g.');
  if (!(h >= 0.4 && h <= 1.45)) return fail('Let them go from 0.4 to 1.45 metres up.');
  const lift = both ? 2 * R : 0, fallH = both ? h : h + 2 * R, v = Math.sqrt(2 * g * fallH), Tf = v / g, u1 = e1 * v, u2 = -v, up = both ? (mb * u1 + ms_ * u2 + mb * e2 * (u1 - u2)) / (mb + ms_) : e2 * v, big = both ? (mb * u1 + ms_ * u2 - ms_ * e2 * (u1 - u2)) / (mb + ms_) : 0;
  const top = lift + (up * up) / (2 * g), bangs = top + 2 * r > roof, reach = bangs ? roof - 2 * r : top, vTop = bangs ? Math.sqrt(up * up - 2 * g * (reach - lift)) : 0, tUp = (up - vTop) / g, alone = e2 * e2 * (h + 2 * R), times = (reach - lift) / fallH;
  // it comes back down to the hand that let it go (off the roof, a little faster)
  const down0 = bangs ? 0.5 * vTop : 0, hand = Math.min(STACK.hand, reach - 0.02), tDown = (-down0 + Math.sqrt(down0 * down0 + 2 * g * (reach - hand))) / g;
  const t1 = start + Tf * slowFall, t2 = t1 + knockFilm, t3 = t2 + tUp, t4 = t3 + tDown, tMax = t4 + 1.1, clock = (t) => (t <= start ? 0 : t <= t1 ? (t - start) / slowFall : t <= t2 ? Tf + ((t - t1) / knockFilm) * knock : Tf + knock + (t - t2)), slow = (t) => (t <= start || t > t2 ? 1 : t <= t1 ? slowFall : knockFilm / knock), knockAt = (t) => clamp((t - t1) / knockFilm, 0, 1);
  // how squashed each one is in the knock: the big ball on the floor first, then the little one on the big one
  const squash = (t) => { const q = knockAt(t); return { big: both && q > 0 && q < 0.6 ? Math.sin((Math.PI * q) / 0.6) : 0, small: both ? (q > 0.5 && q < 1 ? Math.sin((Math.PI * (q - 0.5)) / 0.5) : 0) : q > 0 && q < 1 ? Math.sin(Math.PI * q) : 0 }; };
  const y = (t) => { const c = clock(t); if (t <= t1) return h + 2 * R - 0.5 * g * c * c; if (t <= t2) return lift - 0.02 * squash(t).big; const q = t - t2; if (t <= t3) return lift + up * q - 0.5 * g * q * q; const d = Math.min(t, t4) - t3; return reach - down0 * d - 0.5 * g * d * d; };
  const vel = (t) => { if (t <= start || t >= t4) return 0; if (t <= t1) return -g * clock(t); if (t <= t2) return knockAt(t) < (both ? 0.72 : 0.5) ? -v : up; return t <= t3 ? up - g * (t - t2) : -down0 - g * (t - t3); };
  // the big ball afterwards: smaller and smaller bounces
  const hops = []; { let u = big, at = 0; while (u > 0.35 && hops.length < 9) { hops.push([at, u]); at += (2 * u) / g; u *= e1; } }
  const Y = (t) => { const c = clock(t); if (t <= t1) return Math.max(0, h - 0.5 * g * c * c); if (t <= t2) return 0; const q = t - t2, b = [...hops].reverse().find(([a]) => q >= a); return b ? Math.max(0, b[1] * (q - b[0]) - 0.5 * g * (q - b[0]) ** 2) : 0; };
  const V = (t) => { if (t <= start) return 0; if (t <= t1) return -g * clock(t); if (t <= t2) return knockAt(t) < 0.3 ? -v : knockAt(t) < 0.72 ? u1 : big; const q = t - t2, b = [...hops].reverse().find(([a]) => q >= a); return b && Y(t) > 0 ? b[1] - g * (q - b[0]) : 0; };
  const mk = (key, name, f, w, second) => ({ key, name, second, sprite: 'none', t0: start, tEnd: t4, pos: (t) => ({ x: 0, y: f(t) }), vel: (t) => ({ x: 0, y: w(t) }), speed: (t) => Math.abs(w(t)) }), p = (t) => ms_ * vel(t);
  const res = lab({ id: 'stack', g, tMax, bodies: both ? [mk('small', 'Little ball', y, vel), mk('big', 'Big ball', Y, V, true)] : [mk('small', 'Little ball', y, vel)], h, both,
    scene: { backdrop: 'lab', box: { xLo: -4, xHi: 4, yLo: 0, yHi: 7.4 }, props: [] },
    title: !both ? 'On its own it never gets back up.' : bangs ? 'It hit the roof.' : `Up ${n(times, 1)} times as far as it fell.`,
    cols: ['Time', 'Little ball: height', ...(both ? ['Big ball: height'] : [])], units: both ? ['m', 'm'] : ['m'], dp: both ? [2, 2] : [2], hot: [0],
    vals: (t) => (both ? [Math.max(y(t), 0), Y(t)] : [Math.max(y(t), 0)]),
    beats: [
      { t: 0, h: 'Let go together', say: both ? `The little ball sits on the big one, ${m(h)} above the floor, and you let them both go. They fall together, side by side in speed.` : `This time the little ball is dropped alone, from the same place.` },
      { t: t1, h: 'The floor', say: `${both ? 'They have' : 'It has'} fallen ${m(fallH)} and ${both ? 'are' : 'is'} going at ${ms(v)}.${both ? ` The big ball hits the floor first and bounces, at ${ms(u1)} upwards. The little one is right above it, and still coming down.` : ''}`, eq: M`v = sqrt(2gh) = ${num(v, 2)} [m s^-1]` },
      ...(both ? [{ t: t2, h: 'The knock', say: `So they meet at ${ms(u1 - u2)}. The big ball has fourteen times the mass, so it hardly notices, and the little one is thrown off it at ${ms(up)}: more than twice as fast as it came down.`, eq: M`${n(mb)}v_1 + ${n(ms_, 3)}v_2 = ${n(mb)} × ${num(u1, 2)} - ${n(ms_, 3)} × ${num(v, 2)}` }] : []),
      { t: t3, h: bangs ? 'The roof' : 'The top', say: both ? `Height goes with the square of the speed, so ${num(up / v, 1)} times the speed is about ${num((up / v) ** 2, 0)} times the height.${bangs ? ' There is a roof in the way.' : ` It gets ${m(reach - lift, 1)} up.`} None of that energy is new. The big ball gave it, and is left with a poor bounce.` : `Alone it gets ${m(reach)} up, less than it fell: every bounce costs it something.`, eq: M`h = v^2/(2g)` },
      { t: tMax, h: 'Caught', say: both ? 'An exploding star does the same. The outside falls in, meets the core coming out, and is thrown off far faster than it fell.' : 'Now put the big ball under it.' },
    ],
    work: both ? [{ f: M`v_2 - v_1 = e(u_1 - u_2)`, s: M`${n(e2)}(${num(u1, 2)} + ${num(v, 2)})`, r: M`v_2 - v_1 = ${num(up - big, 2)} [m s^-1]` }, { f: M`m_1 v_1 + m_2 v_2 = m_1 u_1 + m_2 u_2`, s: M`${n(mb)}v_1 + ${n(ms_, 3)}v_2 = ${num(mb * u1 + ms_ * u2, 2)}`, r: M`v_2 = ${num(up, 2)} [m s^-1]` }] : [{ f: M`v = eu`, s: M`${n(e2)} × ${num(v, 2)}`, r: M`${num(up, 2)} [m s^-1]` }] });
  Object.assign(res.f, { wonder: 'stack', R, r, y, Y, vy: vel, V, up, bigUp: big, v, u1, top, reach, bangs, times, alone, lift, fallH, start, t1, t2, t3, t4, hand, clock, slow, squash, knockAt,
    graph: { s: [{ label: 'Little ball', fn: y }, ...(both ? [{ label: 'Big ball', fn: Y }] : [])], v: [{ label: 'Little ball', fn: vel }, ...(both ? [{ label: 'Big ball', fn: V }] : [])], a: [{ label: 'Momentum of the little ball', fn: p }] }, graphUnits: ['m', 'm s⁻¹', 'kg m s⁻¹'], graphNames: ['Height–film', 'Velocity–film', 'Momentum–film'],
    control: { key: 'h', letGo: true, r: 0.13, hint: 'lift them higher or lower', at: () => ({ x: 0, y: h + (both ? R : 2 * R + r), z: 0 }), drag: (x, py) => clamp(Math.round((py - (both ? R : 2 * R + r)) * 20) / 20, 0.4, 1.45), say: (z) => `Held ${num(z.h, 2)} metres up` } });
  return res;
}

export const WONDER_SOLVERS = { nose, spin, rope, egg, walk, drum, pail, stack };
