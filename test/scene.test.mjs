// scene.test.mjs — the step-by-step engine (js/scene/), held to hand calculations.
//
// The draw-anything plan (design/research/draw-anything-plan.md). Its first tests
// are the nine prompts the research traced through the old pipeline, where six
// lost their physics: each is written here as the stages it really is, and every
// number is checked against the textbook formula worked independently.

import { runWorld } from '../js/scene/engine.js';

let pass = 0, failN = 0;
const ok = (c, msg) => { if (c) pass++; else { failN++; console.log('  FAIL', msg); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const ev = (r, body, kind) => r.events.find((e) => e.body === body && e.kind === kind);
const g = 9.8, rad = Math.PI / 180;

// 1. A ball let go from the window of a car at 20 m/s, 1.2 m up; then thrown 5 m/s sideways
{
  const w = { g, surfaces: [{ id: 'road', x1: -1e4, y1: 0, x2: 1e4, y2: 0 }], bodies: {
    car: { p: [0, 0, 0], v: [20, 0, 0], steps: [{ kind: 'drive' }] },
    ball: { p: [0.5, 1.2, 0.9], v: [20, 0, 0], steps: [{ kind: 'ride', on: 'car', until: { t: 1 } }, { kind: 'release' }, { kind: 'fly' }] },
  } };
  const r = runWorld(w);
  ok(r.ok, 'car window: runs ' + JSON.stringify(r.error));
  const L = ev(r, 'ball', 'lands'), T = Math.sqrt(2 * 1.2 / g);
  ok(near(L.t, 1 + T), `car window: lands ${T.toFixed(4)} s after it is let go (${L.t - 1})`);
  ok(near(L.p[0], 0.5 + 20 + 20 * T), 'car window: it keeps the car’s 20 m/s across, so it lands level with the window');
  ok(near(r.bodies.car.at(L.t).p[0] + 0.5, L.p[0]), 'car window: …beside the car, which has gone just as far');
  const w2 = structuredClone(w); w2.bodies.ball.steps[1] = { kind: 'release', throw: [0, 0, 5] };
  const r2 = runWorld(w2), L2 = ev(r2, 'ball', 'lands');
  ok(near(L2.p[2], 0.9 + 5 * T) && near(L2.p[0], 0.5 + 20 + 20 * T), 'car window: thrown 5 m/s sideways, it also lands 5T out to the side');
}

// 2. A man on a train at 15 m/s throws a ball straight up at 8 m/s; caught at the height thrown
{
  const r = runWorld({ g, surfaces: [], bodies: {
    train: { p: [0, 0, 0], v: [15, 0, 0], steps: [{ kind: 'drive' }] },
    ball: { p: [3, 2.6, 0], v: [15, 0, 0], steps: [{ kind: 'ride', on: 'train', until: { t: 0 } }, { kind: 'release', throw: [0, 8, 0] }, { kind: 'fly', until: { y: 2.6, dir: 'down' } }] },
  } });
  const E = ev(r, 'ball', 'height'), T = 2 * 8 / g;
  ok(r.ok && near(E.t, T), `train: in the air 2u/g = ${T.toFixed(4)} s`);
  ok(near(E.p[0] - r.bodies.train.at(E.t).p[0], 3), 'train: it comes down where it went up, as the train sees it');
  ok(near(E.p[0], 3 + 15 * T), 'train: …having gone 15T across the ground');
}

// 3. A stone dropped down a well: it falls h; the splash comes back at 340 m/s. (The time heard is the scene's.)
{
  const h = 40, r = runWorld({ g, surfaces: [{ id: 'water', x1: -1, y1: -h, x2: 1, y2: -h }], bodies: { stone: { p: [0, 0, 0], v: [0, 0, 0], steps: [{ kind: 'fly' }] } } });
  const L = ev(r, 'stone', 'lands');
  ok(r.ok && near(L.t, Math.sqrt(2 * h / g)) && L.on === 'water', 'well: falls √(2h/g)');
}

// 4. A parcel let go from a plane at 80 m/s, 500 m up
{
  const r = runWorld({ g, surfaces: [{ id: 'ground', x1: -1e5, y1: 0, x2: 1e5, y2: 0 }], bodies: {
    plane: { p: [0, 500, 0], v: [80, 0, 0], steps: [{ kind: 'drive' }] },
    parcel: { p: [0, 500, 0], v: [80, 0, 0], steps: [{ kind: 'ride', on: 'plane', until: { t: 0 } }, { kind: 'release' }, { kind: 'fly' }] },
  } });
  const L = ev(r, 'parcel', 'lands'), T = Math.sqrt(1000 / g);
  ok(r.ok && near(L.t, T) && near(L.p[0], 80 * T), `plane: ${T.toFixed(3)} s, ${(80 * T).toFixed(1)} m on`);
  ok(near(r.bodies.plane.at(L.t).p[0], L.p[0]), 'plane: the plane is right above it when it lands');
}

// 5. A skier leaves a 20° ramp at 15 m/s and lands on a slope falling away at 30° from the lip
{
  const a = 20 * rad, b = 30 * rad, u = 15;
  const r = runWorld({ g, surfaces: [{ id: 'slope', x1: 0, y1: 0, x2: 200 * Math.cos(b), y2: -200 * Math.sin(b) }], bodies: {
    skier: { p: [0, 0, 0], v: [u * Math.cos(a), u * Math.sin(a), 0], steps: [{ kind: 'fly' }] } } });
  const L = ev(r, 'skier', 'lands');
  const x = ((Math.tan(a) + Math.tan(b)) * 2 * u * u * Math.cos(a) ** 2) / g;
  ok(r.ok && L.on === 'slope' && near(L.p[0], x), `skier: lands on the 30° slope at x = ${x.toFixed(3)} m (not on flat snow)`);
  ok(near(L.p[1], -x * Math.tan(b)), 'skier: …on the slope’s line');
}

// 6. A 2 kg block from rest down a 5 m rough ramp at 30° (μ 0.2), across 2 m of smooth floor, into a spring k = 500
{
  const a = 30 * rad, Lr = 5, h = Lr * Math.sin(a);
  const r = runWorld({ g, surfaces: [{ id: 'ramp', x1: 0, y1: h, x2: Lr * Math.cos(a), y2: 0, mu: 0.2 }, { id: 'floor', x1: Lr * Math.cos(a), y1: 0, x2: 50, y2: 0 }],
    links: { sp: { kind: 'spring', k: 500 } },
    bodies: { block: { m: 2, p: [0, h, 0], v: [0, 0, 0], steps: [
      { kind: 'slide', on: 'ramp' },
      { kind: 'slide', on: 'floor', until: { dist: 2 } },
      { kind: 'spring', link: 'sp' }] } } });
  ok(r.ok, 'ramp into spring: runs ' + JSON.stringify(r.error));
  const acc = g * (Math.sin(a) - 0.2 * Math.cos(a)), vb = Math.sqrt(2 * acc * Lr);
  const bottom = r.events.find((e) => e.body === 'block' && e.kind === 'end');
  ok(near(Math.hypot(...bottom.v), vb), `ramp into spring: ${vb.toFixed(4)} m/s at the bottom, g(sin α − μ cos α) down the slope`);
  const C = ev(r, 'block', 'compressed');
  ok(near(C.compression, vb * Math.sqrt(2 / 500)), `ramp into spring: compressed v√(m/k) = ${(vb * Math.sqrt(2 / 500)).toFixed(4)} m`);
}

// 7. A pendulum bob (0.5 kg, 1 m string) let go at 60° strikes an equal bob hanging at rest; e = 0.8
{
  const L = 1, th = 60 * rad, e = 0.8;
  const r = runWorld({ g, surfaces: [], links: { sA: { kind: 'string', pivot: [0, 1, 0], L }, sB: { kind: 'string', pivot: [0, 1, 0], L } },
    bodies: {
      A: { m: 0.5, p: [-L * Math.sin(th), 1 - L * Math.cos(th), 0], v: [0, 0, 0], steps: [{ kind: 'swing', link: 'sA', until: { bottom: true } }, { kind: 'collide', with: 'B', e }, { kind: 'swing', link: 'sA', until: { turn: true } }] },
      B: { m: 0.5, p: [0, 0, 0], v: [0, 0, 0], steps: [{ kind: 'wait', until: { hitBy: 'A' } }, { kind: 'swing', link: 'sB', until: { turn: true } }] },
    } });
  ok(r.ok, 'pendulum: runs ' + JSON.stringify(r.error));
  const u = Math.sqrt(2 * g * L * (1 - Math.cos(th)));
  const C = ev(r, 'A', 'collides');
  ok(C && near(C.t, ev(r, 'A', 'collides').t) && near(Math.hypot(...C.vOther), u * (1 + e) / 2, 1e-6), `pendulum: B moves off at u(1+e)/2 = ${(u * (1 + e) / 2).toFixed(4)} m/s`);
  const quarter = (Math.PI / 2) * Math.sqrt(L / g);   // small angles only: 60° is a little longer
  ok(C.t > quarter && C.t < quarter * 1.08, `pendulum: reaches the bottom a little after a quarter period (${C.t.toFixed(4)} s)`);
  const vB = u * (1 + e) / 2, hB = vB * vB / (2 * g);
  const T = r.events.find((x) => x.body === 'B' && x.kind === 'turn');
  ok(T && near(T.p[1], hB, 1e-6), `pendulum: B rises v²/2g = ${hB.toFixed(4)} m`);
}

// 8. A goat leaves a trampoline 0.8 m up at 9 m/s, 60°, and lands on a bus roof 3 m high, 4 m to 16 m away
{
  const a = 60 * rad, u = 9;
  const r = runWorld({ g, surfaces: [
    { id: 'ground', x1: -50, y1: 0, x2: 100, y2: 0 },
    { id: 'busBack', x1: 4, y1: 0, x2: 4, y2: 3 }, { id: 'roof', x1: 4, y1: 3, x2: 16, y2: 3 }, { id: 'busFront', x1: 16, y1: 3, x2: 16, y2: 0 }],
    bodies: { goat: { p: [0, 0.8, 0], v: [u * Math.cos(a), u * Math.sin(a), 0], steps: [{ kind: 'fly' }] } } });
  const L = ev(r, 'goat', 'lands');
  // y = 0.8 + u sin a t − ½gt² = 3 on the way down
  const vy = u * Math.sin(a), t = (vy + Math.sqrt(vy * vy - 2 * g * (3 - 0.8))) / g;
  ok(r.ok && L.on === 'roof' && near(L.t, t), `goat: lands on the bus roof after ${t.toFixed(4)} s at x = ${(u * Math.cos(a) * t).toFixed(3)} m`);
  const r2 = runWorld({ ...r, g, surfaces: [{ id: 'ground', x1: -50, y1: 0, x2: 100, y2: 0 }, { id: 'busBack', x1: 1, y1: 0, x2: 1, y2: 3 }, { id: 'roof', x1: 1, y1: 3, x2: 13, y2: 3 }],
    bodies: { goat: { p: [0, 0.8, 0], v: [u * Math.cos(a), u * Math.sin(a), 0], steps: [{ kind: 'fly' }] } } });
  const L2 = ev(r2, 'goat', 'lands');
  ok(L2.on === 'busBack', 'goat: with the bus 1 m away (2.3 m up there), it hits the back of the bus before it can clear it');
}

// 9. A crane swings a car on a 12 m cable from 40° and lets go at the top of the swing, over a 40 m cliff
{
  const L = 12, th = 40 * rad, P = [0, 40 + 20, 0];
  const r = runWorld({ g, surfaces: [{ id: 'top', x1: -100, y1: 40, x2: 0, y2: 40 }, { id: 'face', x1: 0, y1: 40, x2: 0, y2: 0 }, { id: 'sea', x1: 0, y1: 0, x2: 500, y2: 0 }],
    links: { cable: { kind: 'string', pivot: P, L } },
    bodies: { car: { m: 1200, p: [P[0] - L * Math.sin(th), P[1] - L * Math.cos(th), 0], v: [0, 0, 0], steps: [
      { kind: 'swing', link: 'cable', until: { turn: true } }, { kind: 'release' }, { kind: 'fly' }] } } });
  ok(r.ok, 'crane: runs ' + JSON.stringify(r.error));
  const Tn = ev(r, 'car', 'turn');
  ok(near(Tn.p[0], L * Math.sin(th), 1e-6) && near(Tn.p[1], P[1] - L * Math.cos(th), 1e-6), 'crane: the top of the swing is level with where it started, on the far side');
  const Lz = ev(r, 'car', 'lands');
  ok(Lz.on === 'sea' && near(Lz.t - Tn.t, Math.sqrt(2 * Tn.p[1] / g), 1e-6), 'crane: let go at rest at the top of the swing, it drops straight into the sea');
  ok(near(Lz.p[0], L * Math.sin(th), 1e-6), 'crane: …straight below where it was let go');
}

// errors a reader can be sent back to mend
{
  const r = runWorld({ g, surfaces: [], bodies: { b: { p: [0, 5, 0], v: [1, 0, 0], steps: [{ kind: 'fly' }] } } });
  ok(!r.ok && r.error.code === 'never-lands' && r.error.body === 'b', 'nothing to land on: a coded error naming the body');
  const r2 = runWorld({ g, bodies: { b: { p: [0, 0, 0], v: [0, 0, 0], steps: [{ kind: 'ride', on: 'van' }] } } });
  ok(!r2.ok && r2.error.code === 'unknown-body', 'riding on something not there: unknown-body');
  const r3 = runWorld({ g, surfaces: [{ id: 'flat', x1: 0, y1: 0, x2: 10, y2: 0, mu: 0.5 }], bodies: { b: { p: [0, 0, 0], v: [2, 0, 0], steps: [{ kind: 'slide', on: 'flat', until: { dist: 5 } }] } } });
  ok(!r3.ok && r3.error.code === 'stops-short', 'friction stops it short of the distance asked: stops-short, saying how far');
}

console.log(`${pass} passed, ${failN} failed`);
if (failN) process.exit(1);
