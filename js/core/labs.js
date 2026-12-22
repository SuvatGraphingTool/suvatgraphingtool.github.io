// labs.js — twenty more experiments, each a few particles with a constant
// acceleration and one thing to notice about them.
//
// The first experiments each have an engine file of their own. These are
// smaller: every one is two or three movers, each either at rest, moving
// steadily or accelerating at a constant rate between a start and an end, so
// one `mover` does all of them and each experiment is the short function
// that sets its movers going and says what happened. What they are, and
// where each came from, is in design/experiments.md.
//
// A solver returns what every kit's engine does (ok, f, notes…), and in f:
//   bodies   the movers: { key, name, sprite, pos(t), vel(t), speed(t) }
//   scene    what stands there: { backdrop, box (metres), props }
//   cols     the table's headings; units, dp; vals(t) the numbers under them
//   beats    the going-over: [{ t, h, say, eq }]   (js/recap.js)
//   title    what happened, in a line
//
// CONVENTION. x across, y up from the ground, metres and seconds.
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const RAD = Math.PI / 180;
const n = (x, p = 2) => num(x, p, { trim: true });
const sec = (t) => M`${num(t, 2)} [s]`, m = (x, p = 1) => M`${num(x, p)} [m]`, ms = (v, p = 1) => M`${n(v, p)} [m s^-1]`, deg = (a) => M`${n(a, 1)}°`;
const BAD = 'Give each number as a positive number.';
/** The first of the values that was given as a number, else the last (the default). */
const pick = (...xs) => xs.find(have) ?? xs[xs.length - 1];
/** How long a thing thrown up at vy takes to come down a height h below where it left. */
const tFall = (vy, h, g) => (vy + Math.sqrt(vy * vy + 2 * g * h)) / g;

/** A particle: at rest in place until t0, then a constant acceleration until tEnd, then stopped where it is
    (or, with `on`, carrying on: a ship, a truck). */
function mover(o) {
  const { x = 0, y = 0, vx = 0, vy = 0, ax = 0, ay = 0, t0 = 0, tEnd = Infinity } = o;
  const q = (t) => Math.min(Math.max(t - t0, 0), tEnd - t0);
  const live = (t) => t >= t0 && t < tEnd;
  const v = (t) => ({ x: vx + ax * q(t), y: vy + ay * q(t) });
  return { ...o, t0, tEnd,
    pos: (t) => { const s = q(t); return { x: x + vx * s + 0.5 * ax * s * s, y: y + vy * s + 0.5 * ay * s * s }; },
    vel: (t) => (live(t) ? v(t) : { x: 0, y: 0 }),            // what it is doing now
    speed: (t) => (t < t0 ? 0 : Math.hypot(v(t).x, v(t).y)),  // and, once stopped, what it was doing as it stopped
    gone: (t) => { const s = q(t); return Math.hypot(vx * s + 0.5 * ax * s * s, vy * s + 0.5 * ay * s * s); },
  };
}

function lab(o) {
  const b = o.bodies[0];
  const row = (t) => [sec(t), ...o.vals(t).map((x, i) => {
    const cell = M`${num(x, o.dp?.[i] ?? 1)} [${o.units[i]}]`;
    return o.hot?.includes(i) ? { v: cell, hot: true } : cell;
  })];
  const beats = o.beats.map((x) => ({ ...x, row: row(x.t), nums: o.vals(x.t) }));
  const f = { kind: 'lab', tFlight: o.tMax, ...o, beats, row,
    pos: b.pos, vel: b.vel, accel: () => ({ x: b.ax || 0, y: b.ay || 0 }),
    params: { u: 0, theta: 0, h: 0, g: o.g }, bounces: 0, segments: [], horiz: null, kineticEnergy: () => 0, momentum: () => 0,
    path(k = 60, tEnd = o.tMax) { const out = []; for (let i = 0; i <= k; i++) { const t = (i / k) * tEnd; out.push({ t, ...b.pos(t) }); } return out; } };
  return { ok: true, mode: 'lab', f, id: o.id, title: o.title, verdict: o.verdict || 'done', cols: o.cols, units: o.units, beats, work: o.work || [],
    notes: beats.map((x) => x.say), derived: [], params: f.params,
    convention: 'Across is measured from where it starts, up from the ground.' };
}
const fail = (reason = BAD) => ({ ok: false, reason, derived: [], notes: [] });
const g0 = (k) => (have(k.g) ? k.g : 9.81);

/* ── 1 · the ball from the mast ───────────────────────────────────────── */
function ship(k) {
  const g = g0(k), v = pick(k.v, 6), h = pick(k.h, 12);
  if (!(g > 0 && h > 0 && v >= 0)) return fail();
  const T = Math.sqrt((2 * h) / g), far = v * T;
  const ball = mover({ key: 'ball', name: 'Ball', sprite: 'shot', x: 0, y: h, vx: v, ay: -g, tEnd: T });
  const boat = mover({ key: 'ship', name: 'Ship', sprite: 'ship', mast: h, vx: v });
  return lab({ id: 'ship', g, tMax: T, bodies: [ball, boat], v, h, T,
    scene: { backdrop: 'sea', box: { xLo: -7, xHi: Math.max(far, 6) + 9, yLo: -1.5, yHi: h + 3 }, props: [] },
    title: 'At the foot of the mast.',
    cols: ['Time', 'Ball: across', 'Ship: across', 'Ball: height'], units: ['m', 'm', 'm'], dp: [1, 1, 1], hot: [0, 1],
    vals: (t) => [ball.pos(t).x, boat.pos(t).x, ball.pos(t).y],
    beats: [
      { t: 0, h: 'Let go', say: v > 0 ? `The ball is let go from the top of the mast. The ship is moving at ${ms(v)}, and so, at that instant, is the ball.` : 'The ship is at rest, and the ball is let go from the top of the mast.' },
      { t: T / 2, h: 'Half way down', say: 'Nothing slows the ball across, so it keeps the ship’s speed and stays beside the mast.' },
      { t: T, h: 'On the deck', say: `Ball and ship both went ${m(far)} across in ${sec(T)}. It lands at the foot of the mast, exactly as it would on a ship at rest.`, eq: M`x = vT = ${n(v)} × ${num(T, 2)} = ${num(far, 1)} [m]` },
    ],
    work: [{ f: M`s = ut + 1/2 at^2`, s: M`${n(h)} = 0 + 1/2 × ${n(g)} × T^2`, r: M`T = ${num(T, 2)} [s]` }, { f: M`x = vT`, s: M`${n(v)} × ${num(T, 2)}`, r: M`${num(far, 1)} [m]` }] });
}

/* ── 2 · fired backwards off a truck ──────────────────────────────────── */
function backfire(k) {
  const g = g0(k), v = pick(k.v, 20), w = pick(k.w, 20), h = pick(k.h, 2);
  if (!(g > 0 && h > 0 && v > 0 && w > 0)) return fail();
  const T = Math.sqrt((2 * h) / g), net = v - w, x = net * T, still = Math.abs(net) < 0.005;
  const ball = mover({ key: 'ball', name: 'Ball', sprite: 'football', x: 0, y: h, vx: net, ay: -g, tEnd: T });
  const truck = mover({ key: 'truck', name: 'Truck', sprite: 'truck', x: 0, vx: v });
  return lab({ id: 'backfire', g, tMax: T, bodies: [ball, truck], v, w, h, T, net,
    scene: { backdrop: 'road', box: { xLo: Math.min(-5, x - 4), xHi: Math.max(v * T, x) + 9, yLo: 0, yHi: h + 3.2 }, props: [{ kind: 'flag', x: 0 }],
      sum: [{ name: 'Truck, forwards', v }, { name: 'Cannon, backwards', v: -w }, { name: 'Ball, over the road', v: net, total: true }] },
    title: still ? 'It dropped straight down.' : net > 0 ? 'It still went forwards.' : 'It went backwards.',
    verdict: still ? 'still' : net > 0 ? 'forwards' : 'backwards',
    cols: ['Time', 'Ball: across', 'Truck: across', 'Ball: height'], units: ['m', 'm', 'm'], dp: [1, 1, 2], hot: [0],
    vals: (t) => [ball.pos(t).x, truck.pos(t).x, ball.pos(t).y],
    beats: [
      { t: 0, h: 'Fired', say: `The cannon rides on the truck, so the ball is already going forwards at ${ms(v)} with it. The cannon then throws it backwards at ${ms(w)}. Someone standing on the road sees both at once. ${still ? 'Forwards and backwards are equal, so they cancel: over the road the ball is not moving across at all.' : `They do not cancel: over the road the ball is left with ${ms(Math.abs(net))} ${net > 0 ? 'forwards' : 'backwards'}.`}`, eq: M`v - w = ${n(v)} - ${n(w)} = ${n(net)} [m s^-1]` },
      { t: T / 2, h: 'Falling', say: still ? 'So all it does is fall, like a ball let go from a hand that is standing still. The truck drives out from under it.' : 'Downwards it is an ordinary drop from rest. The truck’s speed has nothing to do with how fast it falls.' },
      { t: T, h: 'On the road', say: still ? `It lands on the flag, straight under where it was fired, after ${sec(T)}. The truck is ${m(v * T)} down the road by then.` : `It lands ${m(Math.abs(x))} ${net > 0 ? 'ahead of' : 'behind'} the flag, the point it was fired over.` },
    ],
    work: [{ f: M`v - w`, s: M`${n(v)} - ${n(w)}`, r: M`${n(net)} [m s^-1]` }, { f: M`x = (v - w)T`, s: M`${n(net)} × ${num(T, 2)}`, r: M`${num(x, 1)} [m]` }] });
}

/* ── 3 · what goes up ─────────────────────────────────────────────────── */
function upback(k) {
  const g = g0(k), u = pick(k.u, 10);
  if (!(g > 0 && u > 0)) return fail();
  const T = (2 * u) / g, H = (u * u) / (2 * g), y0 = 1.2;
  const ball = mover({ key: 'ball', name: 'Ball', sprite: 'tennisBall', x: 0, y: y0, vy: u, ay: -g, tEnd: T });
  return lab({ id: 'upback', g, tMax: T, bodies: [ball], u, T, H,
    scene: { backdrop: 'field', box: { xLo: -5, xHi: 5, yLo: 0, yHi: y0 + H + 1.5 }, props: [{ kind: 'person', x: -0.55 }, { kind: 'level', y: y0 + H, when: 'end' }] },
    title: 'Back at the speed it left.',
    cols: ['Time', 'Height above the hand', 'Velocity'], units: ['m', 'm s^-1'], dp: [2, 2], hot: [1],
    vals: (t) => [ball.pos(t).y - y0, u - g * Math.min(t, T)],
    beats: [
      { t: 0, h: 'Thrown', say: `Straight up at ${ms(u)}. From here gravity takes ${M`${n(g)} [m s^-1]`} off its speed every second.` },
      { t: T / 2, h: 'The top', say: `Stopped for an instant, ${m(H, 2)} up, after ${sec(T / 2)}.` },
      { t: T, h: 'Back in the hand', say: `On the way down gravity gives back exactly what it took: ${sec(T / 2)} up, ${sec(T / 2)} down, and ${ms(u)} again, the other way.`, eq: M`v = u - gT = ${n(u)} - ${n(g)} × ${num(T, 2)} = ${n(-u)} [m s^-1]` },
    ],
    work: [{ f: M`v = u + at`, s: M`0 = ${n(u)} - ${n(g)} × t`, r: M`t = ${num(T / 2, 2)} [s]` }, { f: M`v^2 = u^2 + 2as`, s: M`0 = ${n(u)}^2 - 2 × ${n(g)} × H`, r: M`H = ${num(H, 2)} [m]` }] });
}

/* ── 4 · two angles, one landing ──────────────────────────────────────── */
function twoangles(k) {
  const g = g0(k), u = pick(k.u, 20), a = pick(k.a, 30);
  if (!(g > 0 && u > 0 && a > 0 && a < 45)) return fail('Give the lower angle as something between 0° and 45°: the other ball goes at 90° less that.');
  const b = 90 - a, R = (u * u * Math.sin(2 * a * RAD)) / g, Ta = (2 * u * Math.sin(a * RAD)) / g, Tb = (2 * u * Math.sin(b * RAD)) / g;
  const lo = mover({ key: 'lo', name: 'Low ball', sprite: 'football', vx: u * Math.cos(a * RAD), vy: u * Math.sin(a * RAD), ay: -g, tEnd: Ta });
  const hi = mover({ key: 'hi', name: 'High ball', sprite: 'football', second: true, vx: u * Math.cos(b * RAD), vy: u * Math.sin(b * RAD), ay: -g, tEnd: Tb });
  return lab({ id: 'twoangles', g, tMax: Tb, bodies: [lo, hi], u, a, b, R,
    scene: { backdrop: 'field', box: { xLo: -4, xHi: R + 6, yLo: 0, yHi: (u * u * Math.sin(b * RAD) ** 2) / (2 * g) + 3 }, props: [{ kind: 'person', x: -0.6 }] },
    title: 'The same landing spot.',
    cols: ['Time', 'Low ball: across', 'High ball: across'], units: ['m', 'm'], dp: [1, 1], hot: [0, 1],
    vals: (t) => [lo.pos(t).x, hi.pos(t).x],
    beats: [
      { t: 0, h: 'Thrown together', say: `Two balls leave at ${ms(u)}: one at ${deg(a)}, one at ${deg(b)}.` },
      { t: Ta, h: 'The low one lands', say: `After ${sec(Ta)}, ${m(R)} away. The high one is still on its way up or over.` },
      { t: Tb, h: 'The high one lands', say: `After ${sec(Tb)}, at the same ${m(R)}. Higher means longer in the air but slower across, and the two trade off exactly.`, eq: M`R = (u^2 sin 2theta)/g = ${num(R, 1)} [m]` },
    ],
    work: [{ f: M`R = (u^2 sin 2theta)/g`, s: M`(${n(u)}^2 × sin ${n(2 * a)}°)/${n(g)}`, r: M`${num(R, 1)} [m]` }, { f: M`sin 2theta`, s: M`sin ${n(2 * a)}° = sin ${n(2 * b)}°`, r: M`${num(Math.sin(2 * a * RAD), 3)}` }] });
}

/* ── 5 · the farthest throw ───────────────────────────────────────────── */
function bestangle(k) {
  const g = g0(k), u = pick(k.u, 20), th = pick(k.theta, 30);
  if (!(g > 0 && u > 0 && th > 0 && th < 90)) return fail('Give the angle as something between 0° and 90°.');
  const ux = u * Math.cos(th * RAD), uy = u * Math.sin(th * RAD), T = (2 * uy) / g, R = ux * T, best = (u * u) / g, is45 = Math.abs(th - 45) < 0.5;
  const ball = mover({ key: 'ball', name: 'Ball', sprite: 'cricketBall', vx: ux, vy: uy, ay: -g, tEnd: T });
  return lab({ id: 'bestangle', g, tMax: T, bodies: [ball], u, theta: th, R, best, T,
    scene: { backdrop: 'field', box: { xLo: -4, xHi: best + 6, yLo: 0, yHi: (u * u) / (2 * g) * 0.95 + 3 }, props: [{ kind: 'person', x: -0.6 }, { kind: 'flag', x: best, when: 'end' }] },
    title: is45 ? 'As far as it can go.' : `${num(best - R, 1)} m short of the farthest.`, verdict: is45 ? 'best' : th < 45 ? 'flat' : 'steep',
    cols: ['Time', 'Across', 'Height'], units: ['m', 'm'], dp: [1, 1], hot: [0],
    vals: (t) => [ball.pos(t).x, ball.pos(t).y],
    beats: [
      { t: 0, h: 'Thrown', say: `At ${deg(th)}, the ${ms(u)} is ${ms(ux)} across and ${ms(uy)} upwards.` },
      { t: T / 2, h: 'The top', say: `The upward part is used up after ${sec(T / 2)}. The part across is untouched.` },
      { t: T, h: 'Landed', say: `In the air for ${sec(T)}, and ${m(R)} away. ${is45 ? 'More upwards means longer in the air; more across means faster over the ground. 45° is the best trade between the two.' : th < 45 ? 'It was fast across, but not in the air for long. Aim higher.' : 'It was in the air a long time, but slow across. Aim lower.'}`, eq: M`R = (u^2 sin 2theta)/g = ${num(R, 1)} [m]` },
    ],
    work: [{ f: M`T = (2u sin theta)/g`, s: M`(2 × ${n(u)} × sin ${n(th)}°)/${n(g)}`, r: M`${num(T, 2)} [s]` }, { f: M`R = u cos theta × T`, s: M`${num(ux, 2)} × ${num(T, 2)}`, r: M`${num(R, 1)} [m]` }] });
}

/* ── 6 · up, flat or down off a cliff ─────────────────────────────────── */
function cliff(k) {
  const g = g0(k), u = pick(k.u, 12), h = pick(k.h, 20);
  if (!(g > 0 && u > 0 && h > 0)) return fail();
  const V = Math.sqrt(u * u + 2 * g * h);
  const mk = (key, name, th, second) => { const vy = u * Math.sin(th * RAD); return mover({ key, name, sprite: 'cricketBall', second, x: 0, y: h, vx: u * Math.cos(th * RAD), vy, ay: -g, tEnd: tFall(vy, h, g) }); };
  const dn = mk('down', 'Thrown down', -60, false), fl = mk('flat', 'Thrown flat', 0, true), up = mk('up', 'Thrown up', 60, false);
  return lab({ id: 'cliff', g, tMax: up.tEnd, bodies: [dn, fl, up], u, h, V,
    scene: { backdrop: 'field', box: { xLo: -6, xHi: fl.pos(fl.tEnd).x + 8, yLo: 0, yHi: h + (u * u * 0.75) / (2 * g) + 3 }, props: [{ kind: 'cliff', x: 0, h }, { kind: 'person', x: -0.6, y: h }] },
    title: 'All three land at the same speed.',
    cols: ['Time', 'Down: speed', 'Flat: speed', 'Up: speed'], units: ['m s^-1', 'm s^-1', 'm s^-1'], dp: [1, 1, 1], hot: [0, 1, 2],
    vals: (t) => [dn.speed(t), fl.speed(t), up.speed(t)],
    beats: [
      { t: 0, h: 'Thrown together', say: `Three balls leave the cliff top at ${ms(u)}: one thrown down, one flat, one up.` },
      { t: dn.tEnd, h: 'The first is down', say: `The one thrown down lands after ${sec(dn.tEnd)}, doing ${ms(V)}.` },
      { t: fl.tEnd, h: 'The second is down', say: `The flat one lands later and further out, and at the same ${ms(V)}.` },
      { t: up.tEnd, h: 'The third is down', say: 'Different times, different places, one speed. Each lost the same height, and the speed gained depends on nothing else.', eq: M`v = sqrt(u^2 + 2gh) = ${num(V, 1)} [m s^-1]` },
    ],
    work: [{ f: M`v^2 = u^2 + 2gh`, s: M`${n(u)}^2 + 2 × ${n(g)} × ${n(h)}`, r: M`v = ${num(V, 1)} [m s^-1]` }] });
}

/* ── 7 · twice the speed, four times the stop ─────────────────────────── */
function stopping(k) {
  const g = g0(k), v = pick(k.v, 15), a = pick(k.a, 7);
  if (!(v > 0 && a > 0)) return fail();
  const t1 = v / a, t2 = (2 * v) / a, d1 = (v * v) / (2 * a), d2 = 4 * d1;
  const slow = mover({ key: 'slow', name: 'Slower car', sprite: 'car', lane: 1, vx: v, ax: -a, tEnd: t1 });
  const fast = mover({ key: 'fast', name: 'Faster car', sprite: 'car', second: true, vx: 2 * v, ax: -a, tEnd: t2 });
  return lab({ id: 'stopping', g, tMax: t2, bodies: [fast, slow], v, a, d1, d2,
    scene: { backdrop: 'road', road3d: true, box: { xLo: -8, xHi: d2 + 8, yLo: 0, yHi: 6 }, props: [{ kind: 'flag', x: 0 }] },
    title: 'Four times as far.',
    cols: ['Time', 'Slower car: distance', 'Faster car: distance'], units: ['m', 'm'], dp: [1, 1], hot: [0, 1],
    vals: (t) => [slow.pos(t).x, fast.pos(t).x],
    beats: [
      { t: 0, h: 'Brakes on', say: `Both cars brake equally hard, losing ${ms(a)} every second. One is doing ${ms(v)}, the other ${ms(2 * v)}.` },
      { t: t1, h: 'The slower car has stopped', say: `After ${sec(t1)} and ${m(d1)}. The faster one is still doing ${ms(v)}.` },
      { t: t2, h: 'The faster car has stopped', say: `It braked for twice as long, and all that time it was going faster. Twice the time at twice the average speed: ${m(d2)}.`, eq: M`s = v^2/(2a)` },
    ],
    work: [{ f: M`v^2 = u^2 + 2as`, s: M`0 = ${n(v)}^2 - 2 × ${n(a)} × s`, r: M`s = ${num(d1, 1)} [m]` }, { f: M`v^2 = u^2 + 2as`, s: M`0 = ${n(2 * v)}^2 - 2 × ${n(a)} × s`, r: M`s = ${num(d2, 1)} [m]` }] });
}

/* ── 8 · the chase ────────────────────────────────────────────────────── */
function chase(k) {
  const g = g0(k), v = pick(k.v, 25), a = pick(k.a, 3);
  if (!(v > 0 && a > 0)) return fail();
  const T = (2 * v) / a, X = v * T, gap = (v * v) / (2 * a);
  const car = mover({ key: 'car', name: 'Speeder', sprite: 'car', lane: 1, vx: v });
  const cop = mover({ key: 'cop', name: 'Police car', sprite: 'police', second: true, ax: a });
  return lab({ id: 'chase', g, tMax: T, bodies: [cop, car], v, a, T, X,
    scene: { backdrop: 'road', box: { xLo: -10, xHi: X + 14, yLo: 0, yHi: 8 }, props: [{ kind: 'flag', x: 0 }] },
    title: 'Level, and going twice as fast.',
    cols: ['Time', 'Speeder: distance', 'Police: distance', 'Police: speed'], units: ['m', 'm', 'm s^-1'], dp: [0, 0, 1], hot: [2],
    vals: (t) => [car.pos(t).x, cop.pos(t).x, cop.speed(t)],
    beats: [
      { t: 0, h: 'It goes past', say: `The speeder passes at a steady ${ms(v)}. The police car sets off from rest, gaining ${ms(a)} every second.` },
      { t: T / 2, h: 'The same speed', say: `After ${sec(T / 2)} the police car is doing ${ms(v)} too. But it has been the slower one all this time, and is ${m(gap, 0)} behind.` },
      { t: T, h: 'Level', say: `To make that up it has to go on getting faster. It draws level after ${sec(T)}, and by then it is doing ${ms(2 * v)}.`, eq: M`vT = 1/2 aT^2` },
    ],
    work: [{ f: M`vT = 1/2 aT^2`, s: M`${n(v)} × T = 1/2 × ${n(a)} × T^2`, r: M`T = ${num(T, 2)} [s]` }, { f: M`v = u + at`, s: M`0 + ${n(a)} × ${num(T, 2)}`, r: M`${n(2 * v)} [m s^-1]` }] });
}

/* ── 9 · run for the bus ──────────────────────────────────────────────── */
function bus(k) {
  const g = g0(k), v = pick(k.v, 6), a = pick(k.a, 1), d = pick(k.d, 20);
  if (!(v > 0 && a > 0 && d > 0)) return fail();
  const disc = v * v - 2 * a * d, caught = disc >= 0, tc = caught ? (v - Math.sqrt(disc)) / a : null, tm = v / a, gap = d - (v * v) / (2 * a);
  const T = caught ? tc : tm + 3;
  const run = mover({ key: 'run', name: 'Runner', sprite: 'runner', vx: v, tEnd: caught ? tc : Infinity });
  const coach = mover({ key: 'bus', name: 'Bus', sprite: 'bus', second: true, x: d, ax: a, tEnd: caught ? tc : Infinity });
  const sep = (t) => coach.pos(t).x - run.pos(t).x;
  return lab({ id: 'bus', g, tMax: T, bodies: [run, coach], v, a, d, caught, gap,
    scene: { backdrop: 'road', box: { xLo: -5, xHi: coach.pos(T).x + 14, yLo: 0, yHi: 7 }, props: [] },
    title: caught ? 'On the bus.' : `${num(gap, 1)} m short, and it is gone.`, verdict: caught ? 'caught' : 'missed',
    cols: ['Time', 'Runner: distance', 'Bus door: distance', 'Gap'], units: ['m', 'm', 'm'], dp: [1, 1, 1], hot: [2],
    vals: (t) => [run.pos(t).x, coach.pos(t).x, sep(t)],
    beats: caught ? [
      { t: 0, h: 'The bus pulls away', say: `Its door is ${m(d)} ahead as it sets off, gaining ${ms(a)} every second. The runner does a steady ${ms(v)}.` },
      { t: tc / 2, h: 'Closing', say: 'The bus is still the slower of the two, so the gap is shrinking.' },
      { t: tc, h: 'At the door', say: `Level after ${sec(tc)}, while the bus is doing only ${ms(a * tc)}.`, eq: M`vt = d + 1/2 at^2` },
    ] : [
      { t: 0, h: 'The bus pulls away', say: `Its door is ${m(d)} ahead as it sets off, gaining ${ms(a)} every second. The runner does a steady ${ms(v)}.` },
      { t: tm, h: 'As close as it gets', say: `After ${sec(tm)} the bus is doing ${ms(v)} as well, and the gap is down to ${m(gap)}. That is the closest it will ever be.` },
      { t: T, h: 'Gone', say: 'From here the bus is the faster one, so the gap can only grow.', eq: M`d - v^2/(2a) = ${num(gap, 1)} [m]` },
    ],
    work: [{ f: M`"closest when" at = v`, s: M`${n(a)} × t = ${n(v)}`, r: M`t = ${num(tm, 2)} [s]` }, { f: M`d - v^2/(2a)`, s: M`${n(d)} - ${n(v)}^2/(2 × ${n(a)})`, r: M`${num(gap, 1)} [m]` }] });
}

/* ── 10 · Galileo's chords ────────────────────────────────────────────── */
function chords(k) {
  const g = g0(k), R = pick(k.R, 2), ang = [pick(k.a1, 15), pick(k.a2, -40), pick(k.a3, 68)];
  if (!(g > 0 && R > 0) || !ang.every((a) => Math.abs(a) <= 85)) return fail();
  const T = 2 * Math.sqrt(R / g), top = 2 * R;
  const mk = (i) => { const phi = ang[i], c = Math.cos(phi * RAD), s = Math.sin(phi * RAD);
    return mover({ key: `w${i + 1}`, name: `Wire ${i + 1}`, sprite: 'bead', second: i === 1, phi, len: 2 * R * c, acc: g * c, drag: `a${i + 1}`, x: 0, y: top, ax: g * c * s, ay: -g * c * c, tEnd: T }); };
  const beads = [mk(0), mk(1), mk(2)], [A, B, C] = beads;
  const end = (b) => ({ x: b.len * Math.sin(b.phi * RAD), y: top - b.len * Math.cos(b.phi * RAD) });
  const wire = (b) => ({ kind: 'wire', x0: 0, y0: top, x1: end(b).x, y1: end(b).y, len: b.len, acc: b.acc });
  const steep = [...beads].sort((p, q) => Math.abs(p.phi) - Math.abs(q.phi))[0], gentle = [...beads].sort((p, q) => Math.abs(q.phi) - Math.abs(p.phi))[0];
  const a2 = (x) => M`${num(x, 1)} [m s^-2]`;
  return lab({ id: 'chords', g, tMax: T, bodies: beads, R, T, a1: ang[0], a2: ang[1], a3: ang[2],
    scene: { backdrop: 'lab', box: { xLo: -R - 2.2, xHi: R + 2.2, yLo: 0, yHi: top + 0.5 }, props: [{ kind: 'ring', cx: 0, cy: R, r: R }, wire(A), wire(B), wire(C)],
      // the end of a wire can be taken round the rim: where it is let go says the wire's angle from the vertical
      handles: beads.map((b) => ({ key: b.drag, ...end(b) })),
      drag: (key, x, y) => Math.max(-85, Math.min(85, Math.round(Math.atan2(x, Math.max(top - y, 1e-6)) / RAD))),
      // at any moment the beads are all on one circle through the top: its diameter is how far a free fall has gone
      grow: (t) => { const d = Math.min(0.5 * g * t * t, top); return { cx: 0, cy: top - d / 2, r: d / 2 }; } },
    title: 'All three arrive together.',
    cols: ['Time', 'Wire 1: gone', 'Wire 2: gone', 'Wire 3: gone'], units: ['m', 'm', 'm'], dp: [2, 2, 2],
    vals: (t) => [A.gone(t), B.gone(t), C.gone(t)],
    beats: [
      { t: 0, h: 'Let go together', say: 'Three beads, three straight wires, each from the top of the hoop to somewhere on its rim. They are let go at the same moment. Which gets to the rim first?' },
      { t: T * 0.02, h: 'Longer means steeper', say: `Look at the wires. The longest is ${m(steep.len, 2)}, but it is also the steepest, so its bead picks up ${a2(steep.acc)}. The shortest is only ${m(gentle.len, 2)}, and its bead picks up just ${a2(gentle.acc)}. A wire that has further to go is always the one that speeds its bead up more.` },
      { t: T / 2, h: 'On one circle', say: 'Half way through, join the three beads up: they sit on one circle that hangs from the top and keeps growing. No bead is ahead and none is behind.' },
      { t: T, h: 'At the rim', say: `That circle has now grown into the hoop itself, so all three beads are on the rim at once. Length and acceleration go up and down together, in the same proportion, and it cancels: every wire takes ${sec(T)}.`, eq: M`t = 2 sqrt(R/g) = ${num(T, 2)} [s]` },
    ],
    work: [{ f: M`s = 1/2 at^2`, s: M`2R cos phi = 1/2 × g cos phi × t^2`, r: M`t = 2 sqrt(R/g)` }, { f: M`t = 2 sqrt(R/g)`, s: M`2 × sqrt(${n(R)}/${n(g)})`, r: M`${num(T, 2)} [s]` }] });
}

/* ── 11 · steep or gentle ─────────────────────────────────────────────── */
function ramps(k) {
  const g = g0(k), h = pick(k.h, 2);
  if (!(g > 0 && h > 0)) return fail();
  const V = Math.sqrt(2 * g * h);
  const mk = (key, name, th, dir, second) => { const s = Math.sin(th * RAD), c = Math.cos(th * RAD);
    return mover({ key, name, sprite: 'block', second, th, dir, x: 0, y: h, ax: dir * g * s * c, ay: -g * s * s, tEnd: Math.sqrt((2 * h) / g) / s, foot: (dir * h * c) / s }); };
  const S = mk('steep', 'Steep slope', 55, -1, false), G = mk('gentle', 'Gentle slope', 20, 1, true);
  return lab({ id: 'ramps', g, tMax: G.tEnd, bodies: [S, G], h, V,
    scene: { backdrop: 'field', box: { xLo: S.foot - 2.5, xHi: G.foot + 2.5, yLo: 0, yHi: h + 1.6 }, props: [{ kind: 'ramp', x0: 0, y0: h, x1: S.foot }, { kind: 'ramp', x0: 0, y0: h, x1: G.foot }] },
    title: 'The same speed at the bottom.',
    cols: ['Time', 'Steep slope: speed', 'Gentle slope: speed'], units: ['m s^-1', 'm s^-1'], dp: [2, 2], hot: [0, 1],
    vals: (t) => [S.speed(t), G.speed(t)],
    beats: [
      { t: 0, h: 'Let go together', say: `Two blocks slide from ${m(h)} up: one down a steep smooth slope, one down a gentle one.` },
      { t: S.tEnd, h: 'The steep one is down', say: `After ${sec(S.tEnd)}, doing ${ms(V, 2)}. The other is still on its way.` },
      { t: G.tEnd, h: 'The gentle one is down', say: `It took ${sec(G.tEnd)}, far longer, and it arrives doing the same ${ms(V, 2)}. The speed comes from the height lost, not from the slope.`, eq: M`v = sqrt(2gh) = ${num(V, 2)} [m s^-1]` },
    ],
    work: [{ f: M`v^2 = u^2 + 2as`, s: M`2 × g sin theta × h/(sin theta)`, r: M`v^2 = 2gh` }, { f: M`v = sqrt(2gh)`, s: M`sqrt(2 × ${n(g)} × ${n(h)})`, r: M`${num(V, 2)} [m s^-1]` }] });
}

/* ── 12 · thrown twice as hard ────────────────────────────────────────── */
function twice(k) {
  const g = g0(k), u = pick(k.u, 6);
  if (!(g > 0 && u > 0)) return fail();
  const T1 = (2 * u) / g, T2 = 2 * T1, H1 = (u * u) / (2 * g), H2 = 4 * H1, y0 = 1.2;
  const A = mover({ key: 'a', name: 'Slower ball', sprite: 'tennisBall', x: -1.2, y: y0, vy: u, ay: -g, tEnd: T1 });
  const B = mover({ key: 'b', name: 'Faster ball', sprite: 'tennisBall', second: true, x: 1.2, y: y0, vy: 2 * u, ay: -g, tEnd: T2 });
  return lab({ id: 'twice', g, tMax: T2, bodies: [A, B], u, H1, H2,
    scene: { backdrop: 'field', box: { xLo: -7, xHi: 7, yLo: 0, yHi: y0 + H2 + 1.5 }, props: [{ kind: 'person', x: -1.75 }, { kind: 'person', x: 0.65 }, { kind: 'level', y: y0 + H1, when: 'end' }, { kind: 'level', y: y0 + H2, when: 'end' }] },
    title: 'Twice as long, four times as high.',
    cols: ['Time', 'Slower ball: highest yet', 'Faster ball: highest yet'], units: ['m', 'm'], dp: [2, 2], hot: [0, 1],
    vals: (t) => [A.pos(Math.min(t, T1 / 2)).y - y0, B.pos(Math.min(t, T2 / 2)).y - y0],
    beats: [
      { t: 0, h: 'Thrown together', say: `One ball goes up at ${ms(u)}, the other at ${ms(2 * u)}.` },
      { t: T1 / 2, h: 'The slower one is at its top', say: `${m(H1, 2)} up, after ${sec(T1 / 2)}.` },
      { t: T2 / 2, h: 'The faster one is at its top', say: `It took twice as long to run out of speed, and it was going twice as fast on average while it did. So it is four times as high: ${m(H2, 2)}.`, eq: M`H = u^2/(2g)` },
      { t: T2, h: 'Both back', say: `The slower ball was in the air for ${sec(T1)}, the faster for ${sec(T2)}.` },
    ],
    work: [{ f: M`H = u^2/(2g)`, s: M`${n(u)}^2/(2 × ${n(g)})`, r: M`${num(H1, 2)} [m]` }, { f: M`H = u^2/(2g)`, s: M`${n(2 * u)}^2/(2 × ${n(g)})`, r: M`${num(H2, 2)} [m]` }] });
}

/* ── 13 · further every second ────────────────────────────────────────── */
function odd(k) {
  const g = g0(k), h = pick(k.h, 80);
  if (!(g > 0 && h > 0)) return fail();
  const T = Math.sqrt((2 * h) / g), N = Math.min(4, Math.floor(T));
  if (N < 2) return fail('Give a tower high enough for the stone to fall for at least two seconds.');
  const stone = mover({ key: 'stone', name: 'Stone', sprite: 'shot', x: 0, y: h, ay: -g, tEnd: T });
  const inSec = (t) => { const a = Math.floor(Math.min(t, T) - 1e-9), from = Math.max(a, 0); return stone.gone(Math.min(t, T)) - stone.gone(from); };
  const each = (i) => stone.gone(i) - stone.gone(i - 1), words = ['', '', 'three', 'five', 'seven'];
  return lab({ id: 'odd', g, tMax: T, bodies: [stone], h, T,
    scene: { backdrop: 'field', box: { xLo: -h * 0.42, xHi: h * 0.42, yLo: 0, yHi: h + 6 }, props: [{ kind: 'tower', x: -1.2, h, w: h * 0.09 }, ...Array.from({ length: N }, (_, i) => ({ kind: 'level', y: h - stone.gone(i + 1), short: true }))] },
    title: 'Further every second: 1, 3, 5, 7.',
    cols: ['Time', 'Fallen so far', 'Fallen in that second'], units: ['m', 'm'], dp: [1, 1], hot: [1],
    vals: (t) => [stone.gone(t), t <= 0 ? 0 : inSec(t)],
    beats: [
      { t: 0, h: 'Let go', say: 'A stone is let go from the top of a tower. Watch how far it falls in each second.' },
      { t: 1, h: 'One second', say: `In its first second it falls ${m(each(1))}.` },
      ...Array.from({ length: N - 1 }, (_, j) => ({ t: j + 2, h: ['Two seconds', 'Three seconds', 'Four seconds'][j],
        say: `In that second it fell ${m(each(j + 2))}: ${words[j + 2]} times as far as in the first.${j + 2 === N ? ' It gains the same speed every second, so every second it covers that much more ground.' : ''}` })),
      { t: T, h: 'On the ground', say: `It lands after ${sec(T)}.`, eq: M`s = 1/2 gt^2` },
    ],
    work: [{ f: M`s = 1/2 gt^2`, s: M`1/2 × ${n(g)} × 1^2`, r: M`${num(each(1), 1)} [m]` }, { f: M`s = 1/2 gt^2`, s: M`1/2 × ${n(g)} × 2^2`, r: M`${num(stone.gone(2), 1)} [m]` }] });
}

/* ── 14 · the same jump, on the Moon ──────────────────────────────────── */
function moonjump(k) {
  const u = pick(k.u, 3), gE = 9.81, gM = 1.62;
  if (!(u > 0)) return fail();
  const TE = (2 * u) / gE, TM = (2 * u) / gM, HE = (u * u) / (2 * gE), HM = (u * u) / (2 * gM), ratio = gE / gM;
  const E = mover({ key: 'earth', name: 'On the Earth', sprite: 'jumper', x: -3, vy: u, ay: -gE, tEnd: TE });
  const Mn = mover({ key: 'moon', name: 'On the Moon', sprite: 'astronaut', second: true, x: 3, vy: u, ay: -gM, tEnd: TM });
  return lab({ id: 'moonjump', g: gE, tMax: TM, bodies: [E, Mn], u, HE, HM, ratio,
    scene: { backdrop: 'earthmoon', box: { xLo: -6.5, xHi: 6.5, yLo: 0, yHi: HM + 2.6 }, props: [{ kind: 'level', y: HE, when: 'end', side: -1 }, { kind: 'level', y: HM, when: 'end', side: 1 }] },
    title: `${n(ratio, 1)} times as high, for ${n(ratio, 1)} times as long.`,
    cols: ['Time', 'On the Earth: height', 'On the Moon: height'], units: ['m', 'm'], dp: [2, 2], hot: [0, 1],
    vals: (t) => [E.pos(t).y, Mn.pos(t).y],
    beats: [
      { t: 0, h: 'The jump', say: `The same push off the ground: both leave at ${ms(u)}.` },
      { t: TE / 2, h: 'The top, on the Earth', say: `${m(HE, 2)} up after ${sec(TE / 2)}. Gravity took ${M`${n(gE)} [m s^-1]`} off the speed every second.` },
      { t: TM / 2, h: 'The top, on the Moon', say: `There gravity takes only ${M`${n(gM)} [m s^-1]`} every second. The same speed lasts ${n(ratio, 1)} times as long and carries ${n(ratio, 1)} times as high: ${m(HM, 2)}.`, eq: M`H = u^2/(2g)` },
      { t: TM, h: 'Down again', say: `Back on the ground after ${sec(TM)}. On the Earth it was ${sec(TE)}.` },
    ],
    work: [{ f: M`H = u^2/(2g)`, s: M`${n(u)}^2/(2 × ${n(gE)})`, r: M`${num(HE, 2)} [m]` }, { f: M`H = u^2/(2g)`, s: M`${n(u)}^2/(2 × ${n(gM)})`, r: M`${num(HM, 2)} [m]` }] });
}

/* ── 15 · gravity, slowed down: two masses over a pulley ──────────────── */
function atwood(k) {
  const g = g0(k), m1 = pick(k.m1, 1.1), m2 = pick(k.m2, 1), h = pick(k.h, 1.5);
  if (!(g > 0 && m2 > 0 && h > 0)) return fail();
  if (!(m1 > m2)) return fail('Give the first mass as the heavier of the two: it is the one that goes down.');
  const a = ((m1 - m2) * g) / (m1 + m2), T = Math.sqrt((2 * h) / a), TF = Math.sqrt((2 * h) / g);
  const heavy = mover({ key: 'heavy', name: 'Heavy mass', sprite: 'mass', kg: m1, x: -0.45, y: h, ay: -a, tEnd: T });
  const light = mover({ key: 'light', name: 'Light mass', sprite: 'mass', kg: m2, second: true, x: 0.45, y: 0, ay: a, tEnd: T });
  const free = mover({ key: 'free', name: 'Free ball', sprite: 'shot', x: 1.7, y: h, ay: -g, tEnd: TF });
  return lab({ id: 'atwood', g, tMax: T, bodies: [heavy, light, free], m1, m2, h, a, T, TF,
    scene: { backdrop: 'lab', box: { xLo: -3.2, xHi: 3.6, yLo: 0, yHi: 2 * h + 1.2 }, props: [{ kind: 'pulley', x: 0, y: 2 * h + 0.55, a: 'heavy', b: 'light' }] },
    title: `${n(T / TF, 1)} times as long as a free fall.`,
    cols: ['Time', 'Heavy mass: fallen', 'Free ball: fallen'], units: ['m', 'm'], dp: [2, 2], hot: [0],
    vals: (t) => [heavy.gone(t), free.gone(t)],
    beats: [
      { t: 0, h: 'Let go', say: `The ${M`${n(m1)} [kg]`} mass is pulled down by its weight, but to move at all it has to haul the ${M`${n(m2)} [kg]`} mass up with it.` },
      { t: TF, h: 'A free fall is over already', say: `A ball dropped beside it has landed, after ${sec(TF)}. The heavy mass has gone only ${m(heavy.gone(TF), 2)}.` },
      { t: T, h: 'Down', say: `Only the difference between the two weights drives it, and it has both masses to get moving. So it speeds up at ${M`${num(a, 2)} [m s^-2]`}, not ${M`${n(g)} [m s^-2]`}.`, eq: M`a = ((m_1 - m_2)g)/(m_1 + m_2) = ${num(a, 2)} [m s^-2]` },
    ],
    work: [{ f: M`a = ((m_1 - m_2)g)/(m_1 + m_2)`, s: M`((${n(m1)} - ${n(m2)}) × ${n(g)})/(${n(m1)} + ${n(m2)})`, r: M`${num(a, 2)} [m s^-2]` }, { f: M`s = 1/2 at^2`, s: M`${n(h)} = 1/2 × ${num(a, 2)} × T^2`, r: M`T = ${num(T, 2)} [s]` }] });
}

/* ── 16 · faster off the table ────────────────────────────────────────── */
function tablespeed(k) {
  const g = g0(k), v = pick(k.v, 2), h = pick(k.h, 1);
  if (!(g > 0 && v > 0 && h > 0)) return fail();
  const T = Math.sqrt((2 * h) / g);
  const A = mover({ key: 'a', name: 'Slower ball', sprite: 'shot', x: 0, y: h, vx: v, ay: -g, tEnd: T });
  const B = mover({ key: 'b', name: 'Faster ball', sprite: 'shot', second: true, x: 0, y: h, vx: 2 * v, ay: -g, tEnd: T });
  return lab({ id: 'tablespeed', g, tMax: T, bodies: [A, B], v, h, T,
    scene: { backdrop: 'lab', box: { xLo: -1.6, xHi: 2 * v * T + 1, yLo: 0, yHi: h + 1 }, props: [{ kind: 'table', x: 0, h }] },
    title: 'Down together, twice as far out.',
    cols: ['Time', 'Slower ball: across', 'Faster ball: across', 'Height of both'], units: ['m', 'm', 'm'], dp: [2, 2, 2], hot: [2],
    vals: (t) => [A.pos(t).x, B.pos(t).x, A.pos(t).y],
    beats: [
      { t: 0, h: 'Off the edge', say: `Two balls roll off the table together, one at ${ms(v)}, one at ${ms(2 * v)}.` },
      { t: T / 2, h: 'Half way down', say: 'One is twice as far out as the other. They are at exactly the same height.' },
      { t: T, h: 'On the floor', say: `Both took ${sec(T)}: the fall does not know how fast they were rolling. The faster one simply went twice as far in that time.`, eq: M`t = sqrt((2h)/g) = ${num(T, 2)} [s]` },
    ],
    work: [{ f: M`s = 1/2 gt^2`, s: M`${n(h)} = 1/2 × ${n(g)} × T^2`, r: M`T = ${num(T, 2)} [s]` }, { f: M`x = vT`, s: M`${n(2 * v)} × ${num(T, 2)}`, r: M`${num(2 * v * T, 2)} [m]` }] });
}

/* ── 17 · dropped a moment apart ──────────────────────────────────────── */
function gap(k) {
  const g = g0(k), tau = pick(k.tau, 1), h = pick(k.h, 60);
  if (!(g > 0 && tau > 0 && h > 0)) return fail();
  const T = Math.sqrt((2 * h) / g);
  if (!(tau < T)) return fail('Give a wait shorter than the fall, so that both are in the air together.');
  const A = mover({ key: 'a', name: 'First stone', sprite: 'shot', x: -0.9, y: h, ay: -g, tEnd: T });
  const B = mover({ key: 'b', name: 'Second stone', sprite: 'shot', second: true, x: 0.9, y: h, ay: -g, t0: tau, tEnd: T + tau });
  const sep = (t) => A.gone(t) - B.gone(t);
  return lab({ id: 'gap', g, tMax: T + tau, bodies: [A, B], tau, h, T,
    scene: { backdrop: 'field', box: { xLo: -h * 0.42, xHi: h * 0.42, yLo: 0, yHi: h + 6 }, props: [{ kind: 'tower', x: -3, h, w: h * 0.09 }] },
    title: 'The gap keeps growing.',
    cols: ['Time', 'First: fallen', 'Second: fallen', 'Gap'], units: ['m', 'm', 'm'], dp: [1, 1, 1], hot: [2],
    vals: (t) => [A.gone(t), B.gone(t), sep(t)],
    beats: [
      { t: 0, h: 'The first is let go', say: 'One stone is dropped from the top of the tower.' },
      { t: tau, h: 'The second is let go', say: `${sec(tau)} later. By now the first has fallen ${m(A.gone(tau))} and is doing ${ms(g * tau)}.` },
      { t: (tau + T) / 2, h: 'Both falling', say: `Both gain speed at the same rate, so the first is always ${ms(g * tau)} the faster. The gap between them grows by that much every second.`, eq: M`"gap" = g tau t - 1/2 g tau^2` },
      { t: T, h: 'The first lands', say: `The gap had grown to ${m(sep(T))}.` },
      { t: T + tau, h: 'The second lands', say: `${sec(tau)} after the first, as it left.` },
    ],
    work: [{ f: M`v = u + at`, s: M`0 + ${n(g)} × ${n(tau)}`, r: M`${num(g * tau, 1)} [m s^-1]` }] });
}

/* ── 18 · thrown after it ─────────────────────────────────────────────── */
function after(k) {
  const g = g0(k), tau = pick(k.tau, 1), w = pick(k.w, 12), h = pick(k.h, 60);
  if (!(g > 0 && tau > 0 && w > 0 && h > 0)) return fail();
  const T1 = Math.sqrt((2 * h) / g), lead = g * tau;
  if (!(tau < T1)) return fail('Give a wait shorter than the fall, so that both are in the air together.');
  const s = w > lead ? (0.5 * g * tau * tau) / (w - lead) : Infinity, tc = tau + s, caught = tc < T1;
  const T2 = tau + tFall(-w, h, g);   // thrown down: the upward speed is −w
  const T = caught ? tc : Math.max(T1, T2);
  const A = mover({ key: 'a', name: 'Dropped stone', sprite: 'shot', x: -0.9, y: h, ay: -g, tEnd: caught ? tc : T1 });
  const B = mover({ key: 'b', name: 'Thrown stone', sprite: 'shot', second: true, x: 0.9, y: h, vy: -w, ay: -g, t0: tau, tEnd: caught ? tc : T2 });
  const sep = (t) => A.gone(t) - B.gone(t);
  return lab({ id: 'after', g, tMax: T, bodies: [A, B], tau, w, h, caught, lead,
    scene: { backdrop: 'field', box: { xLo: -h * 0.42, xHi: h * 0.42, yLo: 0, yHi: h + 6 }, props: [{ kind: 'tower', x: -3, h, w: h * 0.09 }] },
    title: caught ? 'Caught up.' : 'It never catches up.', verdict: caught ? 'caught' : w > lead ? 'ground' : 'never',
    cols: ['Time', 'Dropped: fallen', 'Thrown: fallen', 'Gap'], units: ['m', 'm', 'm'], dp: [1, 1, 1], hot: [2],
    vals: (t) => [A.gone(t), B.gone(t), sep(t)],
    beats: [
      { t: 0, h: 'The first is dropped', say: 'One stone is let go from the top of the tower.' },
      { t: tau, h: 'The second is thrown', say: `${sec(tau)} on, the first is ${m(A.gone(tau))} down and already doing ${ms(lead)}. The second is thrown down after it at ${ms(w)}.` },
      { t: T, h: caught ? 'Level' : 'On the ground', say: caught ? `It was thrown faster than the first was moving, and both gain speed at the same rate. So it closes on it at a steady ${ms(w - lead)}, and is level after ${sec(tc)}.`
        : w > lead ? 'It was closing on the first, but the ground came before it got there.'
        : 'It was thrown slower than the first was already moving. Both gain speed at the same rate, so it stays the slower one and falls further behind all the way down.', eq: M`g tau = ${num(lead, 2)} [m s^-1]` },
    ],
    work: [{ f: M`v = u + at`, s: M`0 + ${n(g)} × ${n(tau)}`, r: M`${num(lead, 2)} [m s^-1]` }] });
}

/* ── 19 · the gap jump ────────────────────────────────────────────────── */
function stunt(k) {
  const g = g0(k), v = pick(k.v, 15), D = pick(k.D, 18), th = pick(k.theta, 20), mass = pick(k.m, 90), h0 = 3;
  if (!(g > 0 && v > 0 && D > 0 && mass > 0 && th > 0 && th < 90)) return fail();
  const vx = v * Math.cos(th * RAD), vy = v * Math.sin(th * RAD), R = (v * v * Math.sin(2 * th * RAD)) / g, clear = R >= D;
  const T = clear ? (2 * vy) / g : Math.min(tFall(vy, h0, g), D / vx);
  const bike = mover({ key: 'bike', name: 'Bike', sprite: 'motorcycle', x: 0, y: h0, vx, vy, ay: -g, tEnd: T });
  return lab({ id: 'stunt', g, tMax: T, bodies: [bike], v, D, theta: th, mass, m: mass, R, clear,
    scene: { backdrop: 'field', box: { xLo: -7, xHi: Math.max(D, R) + 8, yLo: 0, yHi: h0 + (vy * vy) / (2 * g) + 3 }, props: [{ kind: 'gap', x0: 0, x1: D, h: h0, th }] },
    title: clear ? `Over, with ${num(R - D, 1)} m to spare.` : `${num(D - R, 1)} m short.`, verdict: clear ? 'clear' : 'short',
    cols: ['Time', 'Across', 'Height above the ramp'], units: ['m', 'm'], dp: [1, 2], hot: [0],
    vals: (t) => [bike.pos(t).x, bike.pos(t).y - h0],
    beats: [
      { t: 0, h: 'Off the ramp', say: `It leaves at ${ms(v)}, ${deg(th)} up. Rider and bike are ${M`${n(mass)} [kg]`}, and there is no m in any line of what follows.` },
      { t: Math.min(vy / g, T), h: 'The top', say: `Its upward speed is used up after ${sec(vy / g)}. It is still crossing at ${ms(vx)}.` },
      { t: T, h: clear ? 'Landed' : 'Into the gap', say: clear ? `Back at the ramp’s height ${m(R)} out. The gap is ${m(D)}.` : `It would be back at the ramp’s height only ${m(R)} out, and the gap is ${m(D)}. More speed is the only thing that helps.`, eq: M`R = (v^2 sin 2theta)/g = ${num(R, 1)} [m]` },
    ],
    work: [{ f: M`R = (v^2 sin 2theta)/g`, s: M`(${n(v)}^2 × sin ${n(2 * th)}°)/${n(g)}`, r: M`${num(R, 1)} [m]` }] });
}

/* ── 20 · braking on ice ──────────────────────────────────────────────── */
function ice(k) {
  const g = g0(k), v = pick(k.v, 15), mr = 0.7, mi = 0.1;
  if (!(g > 0 && v > 0)) return fail();
  const ar = mr * g, ai = mi * g, tr = v / ar, ti = v / ai, dr = (v * v) / (2 * ar), di = (v * v) / (2 * ai);
  const road = mover({ key: 'road', name: 'On the road', sprite: 'car', vx: v, ax: -ar, tEnd: tr });
  const icy = mover({ key: 'ice', name: 'On ice', sprite: 'car', second: true, lane: 1, vx: v, ax: -ai, tEnd: ti });
  return lab({ id: 'ice', g, tMax: ti, bodies: [icy, road], v, dr, di,
    scene: { backdrop: 'ice', box: { xLo: -8, xHi: di + 10, yLo: 0, yHi: 8 }, props: [{ kind: 'flag', x: 0 }] },
    title: `${n(di / dr, 0)} times as far on ice.`,
    cols: ['Time', 'On the road: distance', 'On ice: distance'], units: ['m', 'm'], dp: [1, 1], hot: [0, 1],
    vals: (t) => [road.pos(t).x, icy.pos(t).x],
    beats: [
      { t: 0, h: 'Brakes on', say: `Both cars are doing ${ms(v)} with their wheels locked. What stops them is friction: ${M`mu`} times the weight, where ${M`mu`} is 0.7 on a dry road and 0.1 on ice.`, eq: M`a = mu g` },
      { t: tr, h: 'Stopped, on the road', say: `${m(dr)}, in ${sec(tr)}.` },
      { t: ti, h: 'Stopped, on ice', say: `A seventh of the grip is a seventh of the deceleration. So the same speed takes seven times as long to lose, and seven times as far: ${m(di)}.`, eq: M`s = v^2/(2 mu g)` },
    ],
    work: [{ f: M`s = v^2/(2 mu g)`, s: M`${n(v)}^2/(2 × 0.7 × ${n(g)})`, r: M`${num(dr, 1)} [m]` }, { f: M`s = v^2/(2 mu g)`, s: M`${n(v)}^2/(2 × 0.1 × ${n(g)})`, r: M`${num(di, 1)} [m]` }] });
}

export const LAB_SOLVERS = { ship, backfire, upback, twoangles, bestangle, cliff, stopping, chase, bus, chords, ramps, twice, odd, moonjump, atwood, tablespeed, gap, after, stunt, ice };
