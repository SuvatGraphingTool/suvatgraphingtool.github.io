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

// ---------------------------------------------------------------- the scene description (js/scene/ir.js)
const { solve, check } = await import('../js/scene/ir.js');
const ans = (r, q) => r.answers.find((a) => a.ask.q === q && (a.ask.tag == null)).value;

// car window: as the reader would write it — no coordinates, a window height it assumes and says
{
  const r = solve({ course: [{ piece: 'ground', surface: 'road' }], things: [
    { id: 'car', is: 'car', moves: { speed: 20 } },
    { id: 'ball', is: 'ball', start: { in: 'car', spot: 'window' } }],
    asks: [{ q: 'time', thing: 'ball' }, { q: 'distance', thing: 'ball', along: 'ground' }, { q: 'distance', thing: 'ball', from: 'car', along: 'ground', tag: 'rel' }] });
  ok(r.ok, 'scene car window: solves ' + JSON.stringify(r.errors));
  const T = Math.sqrt(2 * 1.2 / g);
  ok(near(ans(r, 'time'), T) && near(r.answers[1].value, 20 * T), `scene car window: dropped from 1.2 m it takes ${T.toFixed(3)} s and goes 20T on`);
  ok(r.assumed.some((x) => /1\.2 m/.test(x)), 'scene car window: the window height is said, as assumed');
  ok(near(r.answers[2].value, 0, 1e-9) || r.answers[2].value < 1e-6, 'scene car window: …and lands level with the window, beside the car');
}

// the train: thrown straight up from a hand inside, caught again
{
  const r = solve({ course: [{ piece: 'ground', surface: 'rails' }], things: [
    { id: 'train', is: 'train', moves: { speed: 15 } },
    { id: 'ball', is: 'ball', start: { in: 'train', spot: 'hand' }, launch: { speed: 8, dir: 'up' }, story: [{ do: 'ride', on: 'train', until: 0 }, { do: 'release', speed: 8, dir: 'up' }, { do: 'fly', until: { height: 2.8, dir: 'down' } }] }],
    asks: [{ q: 'time', thing: 'ball', at: 'height' }, { q: 'distance', thing: 'ball', at: 'height', from: 'train', along: 'ground' }] });
  ok(r.ok && near(r.answers[0].value, 16 / g) && r.answers[1].value < 1e-9, 'scene train: up and down in 2u/g, back in the hand as the train sees it');
}

// the well, from the sound: the depth is the "?" a given fact fixes
{
  const r = solve({ g: 9.81, course: [{ piece: 'well', depth: '?' }], things: [{ id: 'stone', is: 'stone', start: { at: 'well.top' } }],
    given: [{ thing: 'stone', at: 'lands', heard: 3, c: 340 }], asks: [{ q: 'time', thing: 'stone' }] });
  ok(r.ok && near(r.solved['course.0.depth'], 40.693, 1e-4), `scene well: heard after 3 s at 340 m/s, the well is 40.69 m deep (${r.solved?.['course.0.depth']})`);
  ok(near(r.answers[0].value, 2.88, 1e-3), 'scene well: the stone falls for 2.88 s of the 3');
}

// the plane
{
  const r = solve({ course: [{ piece: 'ground' }], things: [{ id: 'plane', is: 'plane', start: { air: 500 }, moves: { speed: 80 } }, { id: 'parcel', is: 'parcel', start: { in: 'plane', height: 0 } }],
    asks: [{ q: 'time', thing: 'parcel' }, { q: 'distance', thing: 'parcel', along: 'ground' }] });
  const T = Math.sqrt(1000 / g);
  ok(r.ok && near(r.answers[0].value, T) && near(r.answers[1].value, 80 * T), `scene plane: ${T.toFixed(2)} s and ${(80 * T).toFixed(0)} m on`);
}

// the skier: a ramp's lip and the slope below it
{
  const r = solve({ course: [{ piece: 'ramp', angle: 20, length: 4 }, { piece: 'slope', angle: 30 }], things: [{ id: 'skier', is: 'skier', start: { at: 'ramp.lip' }, launch: { speed: 15, angle: 20 } }],
    asks: [{ q: 'distance', thing: 'skier', along: 'ground' }, { q: 'time', thing: 'skier' }] });
  const a = 20 * rad, b = 30 * rad, x = ((Math.tan(a) + Math.tan(b)) * 2 * 225 * Math.cos(a) ** 2) / g;
  ok(r.ok && near(r.answers[0].value, x), `scene skier: lands on the slope ${x.toFixed(2)} m out from the lip`);
}

// a block down a rough incline, along the floor, into a spring
{
  const r = solve({ course: [{ piece: 'slope', angle: 30, length: 5, mu: 0.2 }, { piece: 'spring', k: 500, gap: 2 }], things: [{ id: 'block', is: 'block', mass: 2, start: { at: 'slope.top' },
    story: [{ do: 'slide', on: 'slope' }, { do: 'slide', on: 'spring.floor', until: { distance: 2 } }, { do: 'spring', on: 'spring' }] }],
    links: [{ id: 'spring', is: 'spring', k: 500 }], asks: [{ q: 'compression', thing: 'block', at: 'compressed' }] });
  const vb = Math.sqrt(2 * g * (Math.sin(30 * rad) - 0.2 * Math.cos(30 * rad)) * 5);
  ok(r.ok && near(r.answers[0].value, vb * Math.sqrt(2 / 500)), `scene spring: compressed ${(vb * Math.sqrt(2 / 500)).toFixed(4)} m ` + JSON.stringify(r.errors));
}

// the goat and the bus
{
  const r = solve({ course: [{ piece: 'ground' }, ], things: [{ id: 'goat', is: 'goat', start: { at: 'ground.start', height: 0.8 }, launch: { speed: 9, angle: 60 } }],
    asks: [{ q: 'time', thing: 'goat' }] });
  ok(r.ok, 'scene goat (no bus): solves');
  const r2 = solve({ course: [{ piece: 'ground', length: 0.001 }, { piece: 'box', is: 'bus', gap: 4, length: 12, height: 3 }, { piece: 'ground' }], things: [{ id: 'goat', is: 'goat', start: { at: 'ground.start', height: 0.8 }, launch: { speed: 9, angle: 60 } }],
    asks: [{ q: 'time', thing: 'goat' }] });
  const vy = 9 * Math.sin(60 * rad), t = (vy + Math.sqrt(vy * vy - 2 * g * 2.2)) / g;
  ok(r2.ok && near(r2.answers[0].value, t) && r2.run.events.find((e) => e.kind === 'lands').on === 'box.roof', `scene goat: lands on the bus roof after ${t.toFixed(3)} s`);
}

// the crane: a car on a cable over a cliff, let go at the top of its swing
{
  const r = solve({ course: [{ piece: 'cliff', height: 40 }, { piece: 'water' }], things: [{ id: 'car', is: 'car', mass: 1200, start: { hangs: 'cable' },
    story: [{ do: 'swing', on: 'cable', until: 'turn' }, { do: 'release' }, { do: 'fly' }] }],
    links: [{ id: 'cable', is: 'string', length: 12, angle: -40, holds: 'car', pivot: 'cliff.edge', pivotHeight: null }],
    asks: [{ q: 'time', thing: 'car', at: 'lands' }] });
  ok(r.ok, 'scene crane: solves ' + JSON.stringify(r.errors));
  const top = r.run.events.find((e) => e.kind === 'turn'), land = r.run.events.find((e) => e.kind === 'lands');
  const yTop = 40 + 14 - 12 * Math.cos(40 * rad);
  const edge = r.compiled.anchors['cliff.edge'][0];
  ok(near(top.p[0] - edge, 12 * Math.sin(40 * rad), 1e-6) && near(top.p[1], yTop, 1e-6), 'scene crane: the top of the swing is out over the sea, as high as it started');
  ok(land.on === 'water' && near(land.t - top.t, Math.sqrt(2 * yTop / g), 1e-6), `scene crane: let go there at rest, it falls ${yTop.toFixed(2)} m into the sea`);
}

// bounces: dropped from 2 m, e = 0.7 — the second bounce rises e⁴·2
{
  const r = solve({ course: [{ piece: 'ground', e: 0.7 }], things: [{ id: 'ball', is: 'tennis ball', start: { at: 'ground.start', height: 2 } }],
    asks: [{ q: 'max height', thing: 'ball', afterBounce: 2 }, { q: 'time', thing: 'ball', at: 'lands', n: 2 }] });
  const u = Math.sqrt(2 * g * 2), t2 = Math.sqrt(4 / g) + 2 * 0.7 * u / g;
  ok(r.ok && near(r.answers[0].value, 2 * 0.7 ** 4, 1e-6), `scene bounce: after the second bounce it rises ${(2 * 0.7 ** 4).toFixed(4)} m (${r.answers?.[0]?.value})`);
  ok(near(r.answers[1].value, t2, 1e-6), 'scene bounce: and lands the second time at √(2h/g) + 2eu/g');
}

// meeting: dropped from 20 m as another is thrown up at 20 m/s below it — they meet at t = 1 s
{
  const r = solve({ course: [{ piece: 'ground' }], things: [{ id: 'a', is: 'ball', start: { at: 'ground.start', height: 20 } }, { id: 'b', is: 'ball', start: { at: 'ground.start' }, launch: { speed: 20, dir: 'up' } }],
    asks: [{ q: 'time', thing: 'a', at: 'meet', with: 'b' }, { q: 'height', thing: 'a', at: 'meet', with: 'b' }] });
  ok(r.ok && near(r.answers[0].value, 1, 1e-6) && near(r.answers[1].value, 20 - g / 2, 1e-6), 'scene meet: one dropped, one thrown up beneath it, they meet after 20/20 = 1 s');
}

// two trains 2 km apart, 20 and 30 m/s towards each other: they meet after 40 s, 800 m from the first one's start
{
  const r = solve({ course: [{ piece: 'ground', is: 'rails' }], things: [{ id: 'A', is: 'train', moves: { speed: 20 } }, { id: 'B', is: 'train', start: { at: 'ground.start', along: 2000 }, moves: { speed: 30, dir: 'back' } }],
    asks: [{ q: 'time', thing: 'A', at: 'meet', with: 'B' }, { q: 'distance', thing: 'A', at: 'meet', with: 'B', along: 'ground' }] });
  ok(r.ok && near(r.answers[0].value, 40, 1e-6) && near(r.answers[1].value, 800, 1e-4), `scene trains: they meet after 40 s, 800 m on (${r.answers?.map((a) => a.value)})`);
}

// overtaking: a cyclist at 6 m/s passes a car as it starts at 1.5 m/s² — caught after 2·6/1.5 = 8 s
{
  const r = solve({ course: [{ piece: 'ground', is: 'road' }], things: [{ id: 'bike', is: 'cyclist', moves: { speed: 6 } }, { id: 'car', is: 'car', moves: { speed: 0, accel: 1.5 } }],
    asks: [{ q: 'time', thing: 'car', at: 'meet', with: 'bike' }] });
  ok(r.ok && near(r.answers[0].value, 8, 1e-6), `scene overtake: the car catches the cyclist after 8 s (${r.answers?.[0]?.value})`);
}

// a lift accelerating up at 2 m/s²: a bolt from the ceiling 2.5 m up reaches the floor in √(2·2.5/(g + 2))
{
  const r = solve({ course: [{ piece: 'ground' }], things: [{ id: 'lift', is: 'lift', moves: { speed: 0, accel: 2, dir: 'up' } }, { id: 'bolt', is: 'bolt', start: { in: 'lift', spot: 'floor', height: 2.5 } }],
    asks: [{ q: 'time', thing: 'bolt', at: 'lands' }] });
  ok(r.ok && near(r.answers[0].value, Math.sqrt(5 / (g + 2)), 1e-6), `scene lift: the bolt falls to the rising floor in ${Math.sqrt(5 / (g + 2)).toFixed(4)} s (${r.answers?.[0]?.value})`);
}

// a balloon rising at 4 m/s lets go of a sandbag at 60 m: it goes up first, t = (4 + √(16 + 2g·60))/g
{
  const r = solve({ course: [{ piece: 'ground' }], things: [{ id: 'balloon', is: 'balloon', start: { air: 60 }, moves: { speed: 4, dir: 'up' } }, { id: 'bag', is: 'sandbag', start: { in: 'balloon', spot: 'window', height: 0 } }],
    asks: [{ q: 'time', thing: 'bag' }] });
  const T = (4 + Math.sqrt(16 + 2 * g * 60)) / g;
  ok(r.ok && near(r.answers[0].value, T, 1e-6), `scene balloon: the sandbag takes ${T.toFixed(3)} s (${r.answers?.[0]?.value})`);
}

// over a wall: 25 m/s at 45° from the ground, a wall 8 m high 40 m away — at x = 40, y = 40 − g·40²/625
{
  const r = solve({ course: [{ piece: 'ground', length: 40 }, { piece: 'box', is: 'wall', gap: 0, length: 1, height: 8 }, { piece: 'ground' }], things: [{ id: 'm', is: 'watermelon', start: { at: 'ground.start' }, launch: { speed: 25, angle: 45 } }],
    asks: [{ q: 'clearance', thing: 'm', over: 'box' }, { q: 'height', thing: 'm', at: { distance: 40 } }] });
  const y40 = 40 - (g * 1600) / 625;
  ok(r.ok && near(r.answers[1].value, y40, 1e-6) && near(r.answers[0].value, Math.min(y40, 41 - (g * 41 * 41) / 625) - 8, 1e-6), `scene wall: at 40 m it is ${y40.toFixed(3)} m up, ${(y40 - 8).toFixed(3)} m over the wall (${r.answers?.map((a) => a.value)})`);
}

// a second ball thrown 1 s after the first, both up at 15 m/s: they pass at t = 15/g + 0.5
{
  const r = solve({ course: [{ piece: 'ground' }], things: [{ id: 'a', is: 'ball', start: { at: 'ground.start' }, launch: { speed: 15, dir: 'up' } }, { id: 'b', is: 'ball', start: { at: 'ground.start', when: 1 }, launch: { speed: 15, dir: 'up' } }],
    asks: [{ q: 'time', thing: 'a', at: 'meet', with: 'b' }] });
  ok(r.ok && near(r.answers[0].value, 15 / g + 0.5, 1e-6), `scene later: two balls a second apart pass at u/g + ½ s (${r.answers?.[0]?.value})`);
}

// a spring in the course needs no link of its own
{
  const r = solve({ course: [{ piece: 'ground', length: 0.001 }, { piece: 'spring', k: 800, gap: 1 }], things: [{ id: 'b', is: 'block', mass: 2, start: { at: 'ground.start' }, launch: { speed: 3, angle: 0 }, story: [{ do: 'slide', on: 'spring.floor', until: { distance: 1 } }, { do: 'spring', on: 'spring' }] }],
    asks: [{ q: 'compression', thing: 'b', at: 'compressed' }] });
  ok(r.ok && near(r.answers[0].value, 3 * Math.sqrt(2 / 800), 1e-6), `scene course spring: v√(m/k) with no link written (${JSON.stringify(r.errors || r.answers?.[0]?.value)})`);
}

// along the course: down a smooth 10 m slope at 30°, across 5 m of floor, up a 20° ramp 2 m long and off its lip
{
  const r = solve({ course: [{ piece: 'slope', angle: 30, length: 10 }, { piece: 'ground', length: 5 }, { piece: 'ramp', angle: 20, length: 2 }, { piece: 'ground' }], things: [{ id: 'cart', is: 'cart', start: { at: 'slope.top' } }],
    asks: [{ q: 'speed', thing: 'cart', at: 'leaves' }, { q: 'distance', thing: 'cart', from: 'start', along: 'ground' }] });
  const v0 = Math.sqrt(2 * g * 10 * Math.sin(30 * rad)), v1 = Math.sqrt(v0 * v0 - 2 * g * 2 * Math.sin(20 * rad));
  ok(r.ok && near(r.answers[0].value, v1, 1e-6), `scene follow: off the lip at ${v1.toFixed(3)} m/s, having come down, across and up (${JSON.stringify(r.errors || r.answers?.[0]?.value)})`);
  ok(r.run.events.some((e) => e.kind === 'leaves') && r.run.events.at(-1).kind === 'lands', 'scene follow: it leaves the lip and lands beyond it');
}

// projected up a rough incline (tan α = 3/4, μ = 0.5) it stops after 2.5 m: u² = 2·2.5·g(sin α + μ cos α) — and slides back
{
  const a = Math.atan(3 / 4) / rad;
  const r = solve({ course: [{ piece: 'hill', angle: a, mu: 0.5 }], things: [{ id: 'p', is: 'particle', start: { at: 'hill.bottom' }, launch: { speed: '?' } }],
    given: [{ thing: 'p', at: 'stops', distance: 2.5 }], asks: [{ q: 'speed', thing: 'p', at: 'release' }] });
  const u = Math.sqrt(2 * 2.5 * g * (0.6 + 0.5 * 0.8));
  ok(r.ok && near(r.answers[0].value, u, 1e-6), `scene incline: projected up at ${u.toFixed(4)} m/s (${JSON.stringify(r.errors || r.answers?.[0]?.value)})`);
  ok(r.run.events.filter((e) => e.kind === 'stops').length >= 1 && r.run.bodies.p.segs.length >= 2, 'scene incline: μ < tan α, so it slides back down');
}

// two unknowns: thrown horizontally, lands 30 m away after 2 s — 15 m/s from 2g m up
{
  const r = solve({ course: [{ piece: 'cliff', height: '?', is: 'building' }, { piece: 'ground' }], things: [{ id: 'b', is: 'ball', start: { at: 'cliff.edge' }, launch: { speed: '?', angle: 0 } }],
    given: [{ thing: 'b', at: 'lands', time: 2 }, { thing: 'b', at: 'lands', distance: 30 }], asks: [{ q: 'speed', thing: 'b', at: 'release' }, { q: 'drop', thing: 'b' }] });
  ok(r.ok && near(r.answers[0].value, 15, 1e-6) && near(r.answers[1].value, 2 * g, 1e-6), `scene two unknowns: 15 m/s from ${2 * g} m (${JSON.stringify(r.errors || r.answers?.map((a) => a.value))})`);
}

// a plane drop far beyond 2 km: the last stretch of ground goes on
{
  const r = solve({ course: [{ piece: 'ground' }], things: [{ id: 'plane', is: 'plane', start: { air: 1000 }, moves: { speed: 200 } }, { id: 'pk', is: 'package', start: { in: 'plane', height: 0 } }], asks: { q: 'distance', thing: 'pk', along: 'ground' } });
  ok(r.ok && near(r.answers[0].value, 200 * Math.sqrt(2000 / g), 1e-6), 'scene plane far: 2.9 km on, and a single ask written as an object');
}

// braking: 20 m/s to rest in 5 s — a = −4 found from the fact; a rocket that burns for 3 s at 15 m/s² then coasts
{
  const r = solve({ course: [{ piece: 'ground', is: 'road' }], things: [{ id: 'car', is: 'car', moves: { speed: 20, accel: '?', until: 'stops' } }], given: [{ thing: 'car', at: 'stops', time: 5 }], asks: [{ q: 'distance', thing: 'car', at: 'stops', along: 'ground' }] });
  ok(r.ok && near(r.solved['things.0.moves.accel'], -4, 1e-6) && near(r.answers[0].value, 50, 1e-6), `scene braking: −4 m/s², 50 m (${JSON.stringify(r.errors || r.solved)})`);
  const q = solve({ course: [{ piece: 'ground' }], things: [{ id: 'rocket', is: 'rocket', start: { at: 'ground.start' }, moves: { speed: 0, accel: 15, dir: 'up', until: 3 } }], asks: [{ q: 'max height', thing: 'rocket', from: 'ground' }] });
  ok(q.ok && near(q.answers[0].value, 67.5 + 45 * 45 / (2 * g), 1e-4), `scene rocket: 67.5 m powered, then 45²/2g more (${JSON.stringify(q.errors || q.answers?.[0]?.value)})`);
}

// e from a bounce: dropped from 20 m, rises to 10 m — e = 1/√2; a spring's k from how far it is squeezed
{
  const r = solve({ course: [{ piece: 'ground', e: '?' }], things: [{ id: 'b', is: 'ball', start: { air: 20 }, bounces: 1 }], given: [{ thing: 'b', afterBounce: 1, height: 10 }], asks: [{ q: 'time', thing: 'b' }] });
  ok(r.ok && near(r.solved['course.0.e'], Math.SQRT1_2, 1e-6), `scene e: 1/√2 from 20 m up to 10 m (${JSON.stringify(r.errors || r.solved)})`);
  const k = solve({ course: [{ piece: 'ground', length: 10 }, { piece: 'spring', k: '?', gap: 0 }], things: [{ id: 'b', is: 'block', mass: 10, start: { at: 'ground.start' }, launch: { speed: 5 }, story: [{ do: 'slide', on: 'ground', until: { distance: 10 } }, { do: 'spring', on: 'spring' }] }], given: [{ thing: 'b', compression: 2 }], asks: [{ q: 'compression', thing: 'b', at: 'compressed' }] });
  ok(k.ok && near(k.solved['course.1.k'], 10 * 25 / 4, 1e-6), `scene spring k: mv²/x² = 62.5 N/m (${JSON.stringify(k.errors || k.solved)})`);
}

// a pendulum from the horizontal to 60° from the bottom: v = √(2gL cos 60°)
{
  const r = solve({ course: [{ piece: 'ground' }], things: [{ id: 'bob', is: 'bob', mass: 5, start: { hangs: 'string' }, story: [{ do: 'swing', on: 'string', until: { angle: 60 } }] }], links: [{ id: 'string', is: 'string', length: 10, angle: -90, holds: 'bob', pivot: 'ground.start' }], asks: [{ q: 'speed', thing: 'bob', at: 'end' }] });
  ok(r.ok && near(r.answers[0].value, Math.sqrt(2 * g * 10 * 0.5), 1e-6), `scene pendulum: ${Math.sqrt(g * 10).toFixed(4)} m/s at 60° (${JSON.stringify(r.errors || r.answers?.[0]?.value)})`);
}

// the bench's disagreements, settled by hand
{
  // a hose at 18 m/s must hit a window 10 m up, 15 m away: two angles, both found
  const r = solve({ course: [{ piece: 'ground' }], things: [{ id: 'w', is: 'water', start: { at: 'ground.start' }, launch: { speed: 18, angle: '?' } }], given: [{ thing: 'w', at: { distance: 15 }, height: 10 }], asks: [{ q: 'time', thing: 'w' }] });
  const k = g * 225 / (2 * 324), roots = [1, -1].map((sg) => Math.atan((15 + sg * Math.sqrt(225 - 4 * k * (k + 10))) / (2 * k)) / rad).sort((a, b) => a - b);
  const f = r.answers?.find((a) => a.ask.q === 'found');
  ok(r.ok && near(f.value, roots[0], 1e-5) && near(f.also?.[0], roots[1], 1e-5), `scene hose: both angles, ${roots.map((x) => x.toFixed(2)).join('° and ')}° (${JSON.stringify(r.errors || [f?.value, f?.also])})`);
  // the penguin: down 8 m of ice at 25°, off a 2 m ledge — measured from the ledge, with no phantom top
  const p = solve({ course: [{ piece: 'slope', angle: 25, length: 8 }, { piece: 'cliff', height: 2, is: 'ledge' }, { piece: 'water' }], things: [{ id: 'pg', is: 'penguin', start: { at: 'slope.top' } }], asks: [{ q: 'distance', thing: 'pg', at: 'lands', from: 'cliff.edge', along: 'ground' }] });
  const v = Math.sqrt(2 * g * 8 * Math.sin(25 * rad)), vx = v * Math.cos(25 * rad), vy = v * Math.sin(25 * rad), t = (-vy + Math.sqrt(vy * vy + 4 * g)) / g;
  ok(p.ok && near(p.answers[0].value, vx * t, 1e-6), `scene penguin: ${(vx * t).toFixed(3)} m from the ledge (${JSON.stringify(p.errors || p.answers?.[0]?.value)})`);
  // down 10 m at 30°, up a 20° hill: how far up the hill, from its bottom
  const c = solve({ course: [{ piece: 'slope', angle: 30, length: 10 }, { piece: 'hill', angle: 20 }], things: [{ id: 'cart', is: 'cart', start: { at: 'slope.top' } }], asks: [{ q: 'distance', thing: 'cart', at: 'stops', from: 'hill.bottom' }] });
  ok(c.ok && near(c.answers[0].value, 10 * 0.5 / Math.sin(20 * rad), 1e-6), `scene two slopes: ${(5 / Math.sin(20 * rad)).toFixed(3)} m up the hill (${JSON.stringify(c.errors || c.answers?.[0]?.value)})`);
  // thrown horizontally, 30 m in 2 s: both unknowns come back as answers
  const h = solve({ course: [{ piece: 'ground' }], things: [{ id: 'b', is: 'ball', start: { at: 'ground.start', height: '?' }, launch: { speed: '?', angle: 0 } }], given: [{ thing: 'b', at: 'lands', time: 2 }, { thing: 'b', at: 'lands', distance: 30 }], asks: [{ q: 'drop', thing: 'b' }] });
  const fs2 = h.answers?.filter((a) => a.ask.q === 'found').map((a) => a.value).sort((a, b) => a - b);
  ok(h.ok && near(fs2[0], 15, 1e-6) && near(fs2[1], 2 * g, 1e-6), `scene window: 15 m/s and ${2 * g} m, both reported (${JSON.stringify(h.errors || fs2)})`);
  // a spring on a smooth floor gives back the speed it took; down a slope into one, gravity helps squeeze it
  const sp = solve({ course: [{ piece: 'ground', length: 10 }, { piece: 'spring', k: 400, gap: 0 }], things: [{ id: 'b', is: 'block', mass: 4, start: { at: 'ground.start' }, launch: { speed: 5 }, story: [{ do: 'slide', on: 'ground', until: { distance: 10 } }, { do: 'spring', on: 'spring', until: 'leaves' }] }], asks: [{ q: 'speed', thing: 'b', at: 'leaves' }, { q: 'compression', thing: 'b', at: 'compressed' }] });
  ok(sp.ok && near(sp.answers[0].value, 5, 1e-9) && near(sp.answers[1].value, 5 * Math.sqrt(4 / 400), 1e-9), `scene spring rebound: back out at 5 m/s, after squeezing 0.5 m (${JSON.stringify(sp.errors || sp.answers?.map((a) => a.value))})`);
}

// the failures of the second bench, settled by hand
{
  // two 2 kg blocks 5 m apart, A at 6 m/s, elastic: A stops, B leaves at 6 m/s, after 5/6 s
  const c = solve({ course: [{ piece: 'ground' }], things: [{ id: 'A', is: 'block', mass: 2, start: { at: 'ground.start' }, launch: { speed: 6 }, story: [{ do: 'hit', thing: 'B', e: 1 }] }, { id: 'B', is: 'block', mass: 2, start: { at: 'ground.start', along: 5 }, story: [{ do: 'wait', until: 'hit', by: 'A' }] }],
    asks: [{ q: 'speed', thing: 'B', at: 'collision' }, { q: 'time', thing: 'A', at: 'collision' }] });
  ok(c.ok && near(c.answers[0].value, 6, 1e-9) && near(c.answers[1].value, 5 / 6, 1e-9), `scene blocks: they meet after 5/6 s and B leaves at 6 m/s (${JSON.stringify(c.errors || c.answers?.map((a) => a.value))})`);
  // down 10 m of a smooth 30° slope into a wall, e = 0.5: back at half the speed
  const w = solve({ course: [{ piece: 'slope', angle: 30, length: 10 }, { piece: 'box', is: 'wall', gap: 0, length: 0.3, height: 1 }], things: [{ id: 'b', is: 'block', mass: 5, start: { at: 'slope.top' }, story: [{ do: 'slide', on: 'slope', until: { distance: 10 } }, { do: 'hit', thing: 'wall', e: 0.5 }] }], asks: [{ q: 'speed', thing: 'b', at: 'bounce' }] });
  ok(w.ok && near(w.answers[0].value, 0.5 * Math.sqrt(g * 10), 1e-9), `scene wall: back off the wall at e·√(2g·5) (${JSON.stringify(w.errors || w.answers?.[0]?.value)})`);
  // a spring gun on a 1 m table: k 800, 5 cm, 20 g — out at x√(k/m) = 10 m/s, lands 10·√(2/g) on
  const gun = solve({ course: [{ piece: 'cliff', height: 1, is: 'table' }, { piece: 'ground' }], things: [{ id: 'ball', is: 'ball', mass: 0.02, start: { at: 'cliff.edge' }, story: [{ do: 'spring', on: 'spring', compressed: 0.05 }, { do: 'fly' }] }], links: [{ id: 'spring', is: 'spring', k: 800 }],
    asks: [{ q: 'distance', thing: 'ball', at: 'lands', from: 'cliff.edge', along: 'ground' }] });
  ok(gun.ok && near(gun.answers[0].value, 10 * Math.sqrt(2 / g), 1e-6), `scene spring gun: ${(10 * Math.sqrt(2 / g)).toFixed(4)} m from the table (${JSON.stringify(gun.errors || gun.answers?.[0]?.value)})`);
  // dropped from 56 m: at head height (1.8 m) after √(2·54.2/g); the runner at 5 m/s has gone 5 times that
  const pisa = solve({ course: [{ piece: 'cliff', height: 56, is: 'tower' }, { piece: 'ground' }], things: [{ id: 'ball', is: 'ball', start: { at: 'cliff.edge' } }, { id: 'tourist', is: 'person', start: { at: 'cliff.foot', along: 20 }, moves: { speed: 5, dir: 'back' } }],
    asks: [{ q: 'time', thing: 'ball', at: { height: 1.8 } }, { q: 'distance', thing: 'tourist', at: { height: 1.8 }, of: 'ball', from: 'start' }] });
  const tp = Math.sqrt(2 * 54.2 / g);
  ok(pisa.ok && near(pisa.answers[0].value, tp, 1e-6), `scene pisa: at head height after ${tp.toFixed(4)} s (${JSON.stringify(pisa.errors || pisa.answers?.map((a) => a.value))})`);
  // a course with an end has ground beyond it: projected at tan α = 3/4 through (20, 5)
  const thr = solve({ course: [{ piece: 'ground', length: 20 }], things: [{ id: 'p', is: 'particle', start: { at: 'ground.start' }, launch: { speed: '?', angle: Math.atan(0.75) / rad } }], given: [{ thing: 'p', at: { distance: 20 }, height: 5 }], asks: [{ q: 'time', thing: 'p' }] });
  const U = Math.sqrt(g * 400 / (2 * 0.64 * (20 * 0.75 - 5)));
  ok(thr.ok && near(thr.answers.find((a) => a.ask.q === 'found').value, U, 1e-6), `scene through a point: U = ${U.toFixed(4)} (${JSON.stringify(thr.errors || thr.solved)})`);
}

// what the second solver caught on a re-check
{
  // the window is the top corner of a building: both angles still found, and "at what angle" is the elevation
  const r = solve({ course: [{ piece: 'ground', length: 15 }, { piece: 'box', is: 'building', gap: 0, length: 1, height: 10 }], things: [{ id: 'w', is: 'water', start: { at: 'ground.start' }, launch: { speed: 18, angle: '?' } }], given: [{ thing: 'w', at: { distance: 15 }, height: 10 }], asks: [{ q: 'angle', thing: 'w' }] });
  const k = g * 225 / (2 * 324), lo = Math.atan((15 - Math.sqrt(225 - 4 * k * (k + 10))) / (2 * k)) / rad, hi = Math.atan((15 + Math.sqrt(225 - 4 * k * (k + 10))) / (2 * k)) / rad;
  const f = r.answers?.find((a) => a.ask.q === 'found');
  ok(r.ok && near(r.answers[0].value, lo, 1e-5) && near(f.value, lo, 1e-5) && near(f.also?.[0], hi, 1e-5), `scene hose at a corner: ${lo.toFixed(2)}° or ${hi.toFixed(2)}°, an elevation (${JSON.stringify(r.errors || r.answers?.map((a) => [a.value, a.also]))})`);
  // told as a story, and asked "how far up the hill": from the hill's bottom
  const c = solve({ course: [{ piece: 'slope', angle: 30, length: 10 }, { piece: 'hill', angle: 20 }], things: [{ id: 'cart', is: 'cart', start: { at: 'slope.top' }, story: [{ do: 'slide', on: 'slope', until: { distance: 10 } }, { do: 'slide', on: 'hill', until: 'stops' }] }], asks: [{ q: 'distance', thing: 'cart', at: 'stops', along: 'hill' }] });
  ok(c.ok && near(c.answers[0].value, 5 / Math.sin(20 * rad), 1e-6), `scene two slopes as a story: along the hill from its bottom (${JSON.stringify(c.errors || c.answers?.[0]?.value)})`);
  // a height asked where it never gets to is not its greatest height
  const n = solve({ course: [{ piece: 'ground' }], things: [{ id: 'b', is: 'ball', start: { at: 'ground.start' }, launch: { speed: 10, angle: 80 } }], asks: [{ q: 'height', thing: 'b', at: { distance: 15 } }] });
  ok(n.ok && n.answers[0].ok === false, `scene: a height at 15 m, which it never reaches, is not answered (${JSON.stringify(n.answers?.[0])})`);
  // a zip line 50 m long and 10 m high: the angle is what they make
  const z = solve({ course: [{ piece: 'slope', id: 'zip', length: 50, height: 10 }, { piece: 'ground' }], things: [{ id: 'p', is: 'person', start: { at: 'zip.top' } }], asks: [{ q: 'speed', thing: 'p', at: 'end' }] });
  ok(z.ok && near(z.answers[0].value, Math.sqrt(2 * g * 10), 1e-6), `scene zip line: √(2g·10) at the bottom (${JSON.stringify(z.errors || z.answers?.[0])})`);
}

// a projectile on an inclined plane: fired at θ to a plane at α, the range along it is 2u² sin θ cos(θ+α) / (g cos² α)
{
  const r = solve({ course: [{ piece: 'hill', id: 'plane', angle: 20, length: 200 }], things: [{ id: 'p', is: 'particle', start: { at: 'plane.bottom' }, launch: { speed: 20, angle: 30, to: 'plane' } }], asks: [{ q: 'distance', thing: 'p', at: 'lands', along: 'plane' }, { q: 'time', thing: 'p' }] });
  const R = 2 * 400 * Math.sin(30 * rad) * Math.cos(50 * rad) / (g * Math.cos(20 * rad) ** 2), T = 2 * 20 * Math.sin(30 * rad) / (g * Math.cos(20 * rad));
  ok(r.ok && near(r.answers[0].value, R, 1e-6) && near(r.answers[1].value, T, 1e-6), `scene inclined plane: range ${R.toFixed(3)} m up it in ${T.toFixed(3)} s (${JSON.stringify(r.errors || r.answers?.map((a) => a.value))})`);
  // and down one: from the top of a 30° slope, at 10° to it, 15 m/s
  const d = solve({ course: [{ piece: 'slope', id: 'plane', angle: 30, length: 500 }], things: [{ id: 'p', is: 'particle', start: { at: 'plane.top' }, launch: { speed: 15, angle: 10, to: 'plane' } }], asks: [{ q: 'distance', thing: 'p', at: 'lands', along: 'plane' }] });
  const Rd = 2 * 225 * Math.sin(10 * rad) * Math.cos(-20 * rad) / (g * Math.cos(30 * rad) ** 2);
  ok(d.ok && near(d.answers[0].value, Rd, 1e-6), `scene down an inclined plane: ${Rd.toFixed(3)} m down it (${JSON.stringify(d.errors || d.answers?.map((a) => a.value))})`);
}

// a cat from a 1.6 m shelf to a 0.8 m table 1.2 m away, leaving horizontally: the gap after the shelf is floor, and "what speed" is the launch
{
  const r = solve({ course: [{ piece: 'cliff', height: 1.6, is: 'shelf' }, { piece: 'gap', length: 1.2 }, { piece: 'box', is: 'table', height: 0.8, gap: 0 }], things: [{ id: 'cat', is: 'cat', start: { at: 'cliff.edge' }, launch: { speed: '?', angle: 0 } }], asks: [{ q: 'speed', thing: 'cat' }], given: [{ thing: 'cat', at: { distance: 1.2 }, height: 0.8 }] });
  ok(r.ok && near(r.answers[0].value, 1.2 / Math.sqrt(1.6 / g), 1e-6), `scene cat: ${(1.2 / Math.sqrt(1.6 / g)).toFixed(3)} m/s (${JSON.stringify(r.errors || r.answers?.map((a) => a.value))})`);
}

// every worked example the reader can be shown is a scene the engine runs and answers
{
  const { EXAMPLES, examplesFor, readerPrompt } = await import('../js/scene/reader.js');
  const { BANK } = await import('../js/scene/examples.js');
  const bad = [...EXAMPLES, ...BANK].filter((e) => e.reply.scene && !(() => { const r = solve(e.reply.scene); return r.ok && r.answers.every((a) => a.ok); })());
  ok(!bad.length, `reader: all ${EXAMPLES.length + BANK.length} worked examples run and are answered (${bad.map((e) => e.text.slice(0, 40)).join(' | ')})`);
  const ex = examplesFor('A projectile is fired at 30° to an inclined plane of 20°. Find the range up the plane.');
  ok(ex.length === 9 && ex.some((e) => /inclined at 20/.test(e.text)) && ex.some((e) => e.reply.sketch && /pulley/.test(e.text)), 'reader: a question about an inclined plane is shown the inclined-plane example, and always the pulley sketch');
  ok(examplesFor('a spring gun fires a ball off a table').some((e) => /spring gun/.test(e.text)) && readerPrompt('a spring gun').length < readerPrompt('x', { examples: [...EXAMPLES, ...BANK] }).length, 'reader: a spring gun is shown the spring gun, in a prompt shorter than the whole bank');
}

// slips readers make, taken the way they mean them (normalise)
{
  // a rocket with a motor and a story: the motor first (15 m/s² for 3 s, then free)
  const r = solve({ course: [{ piece: 'ground' }], things: [{ id: 'r', is: 'rocket', start: { at: 'ground.start' }, moves: { speed: 0, accel: 15, dir: 'up', until: 3 }, story: [{ do: 'fly', until: { height: 'max', dir: 'up' } }] }], asks: [{ q: 'max height', thing: 'r' }] });
  ok(r.ok && near(r.answers[0].value, 67.5 + 45 * 45 / (2 * g), 1e-6), `normalise: a rocket's motor runs before its story (${JSON.stringify(r.errors || r.answers?.[0]?.value)})`);
  // e written as "?" on the floor and on the bounce, one fact: one unknown, 1/√2; and the story falls before it bounces
  const e = solve({ course: [{ piece: 'ground', e: '?' }], things: [{ id: 'b', is: 'ball', start: { at: 'ground.start', height: 20 }, story: [{ do: 'hit', thing: 'ground', e: '?' }] }], given: [{ thing: 'b', afterBounce: 1, 'max height': 10 }], asks: [{ q: 'time', thing: 'b', at: 'lands' }] });
  ok(e.ok && near(e.answers.find((a) => a.ask.q === 'found').value, Math.SQRT1_2, 1e-6), `normalise: one e in two places is one unknown (${JSON.stringify(e.errors || e.solved)})`);
  // a rope "3 m above" the mat, 5 m long: the lowest point is 3 m up, not the pivot
  const p = solve({ course: [{ piece: 'ground', length: 30 }], things: [{ id: 'p', is: 'stunt performer', start: { hangs: 'rope' }, story: [{ do: 'swing', on: 'rope', until: 'bottom' }, { do: 'release' }, { do: 'fly', until: 'lands' }] }], links: [{ id: 'rope', is: 'string', length: 5, angle: 90, holds: 'p', above: 3 }], asks: [{ q: 'distance', thing: 'p', at: 'lands', along: 'ground', from: 'ground.start' }] });
  ok(p.ok && near(p.answers[0].value, Math.sqrt(2 * g * 5) * Math.sqrt(6 / g), 1e-6), `normalise: a short "above" is the clearance under the swing (${JSON.stringify(p.errors || p.answers?.[0]?.value)})`);
  // a ramp "0 m long" is one whose length was not given
  const z = solve({ course: [{ piece: 'ramp', angle: 30, length: 0, height: 0 }, { piece: 'ground' }], things: [{ id: 'j', is: 'jet ski', start: { at: 'ramp.lip' }, launch: { speed: 20, angle: 30 } }], asks: [{ q: 'time', thing: 'j' }] });
  ok(z.ok, `normalise: a ramp 0 m long takes the usual length (${JSON.stringify(z.errors)})`);
}

// the second oracle pass
{
  // lands on a slope falling away below the lip: "how far down the slope" is along it
  const r = solve({ course: [{ piece: 'ramp', angle: 20 }, { piece: 'slope', angle: 30 }], things: [{ id: 's', is: 'skier', start: { at: 'ramp.lip' }, launch: { speed: 15, angle: 20 } }], asks: [{ q: 'distance', thing: 's' }] });
  const x = (Math.tan(20 * rad) + Math.tan(30 * rad)) * 2 * 225 * Math.cos(20 * rad) ** 2 / g;
  ok(r.ok && near(r.answers[0].value, x / Math.cos(30 * rad), 1e-6), `oracle: down the slope, ${(x / Math.cos(30 * rad)).toFixed(2)} m along it (${JSON.stringify(r.errors || r.answers?.[0]?.value)})`);
  // dropped from the roof of a lift 20 m high going up at 3 m/s: it falls inside, onto the lift's floor
  const l = solve({ course: [{ piece: 'ground' }], things: [{ id: 'lift', is: 'lift', moves: { speed: 3, dir: 'up' } }, { id: 'b', is: 'ball', start: { in: 'lift', spot: 'roof', height: 20 } }], asks: [{ q: 'time', thing: 'b', at: 'lands' }] });
  ok(l.ok && near(l.answers[0].value, Math.sqrt(40 / g), 1e-6), `oracle: nothing falls out of a lift, √(40/g) (${JSON.stringify(l.errors || l.answers?.[0]?.value)})`);
}

// the third oracle pass
{
  // a stone thrown off a 3 m pier at a boat coming in: level with it after 0.625 s, but 1.09 m above it — it misses
  const c = solve({ course: [{ piece: 'cliff', height: 3, is: 'pier' }, { piece: 'water', is: 'sea' }], things: [{ id: 'stone', is: 'stone', start: { at: 'cliff.edge' }, launch: { speed: 12, angle: 0 } }, { id: 'boat', is: 'boat', start: { at: 'cliff.foot', along: 10 }, moves: { speed: 4, dir: 'back' } }], asks: [{ q: 'time', thing: 'stone', at: 'meet', with: 'boat' }] });
  ok(c.ok && c.answers[0].value == null && near(c.answers[0].miss, 3 - g / 2 * 0.625 ** 2, 1e-3), `oracle: level is not meeting — the stone passes ${(3 - g / 2 * 0.625 ** 2).toFixed(2)} m over the boat (${JSON.stringify(c.errors || c.answers?.[0])})`);
  // down a zip line onto a trampoline, e = 0.5: 14 m/s as it strikes, 7 m/s as it leaves
  const z = solve({ course: [{ piece: 'slope', length: 50, height: 10, id: 'zip' }, { piece: 'ground', length: 5, is: 'trampoline' }], things: [{ id: 'p', is: 'person', start: { at: 'zip.top' }, story: [{ do: 'slide', on: 'zip' }, { do: 'hit', thing: 'ground', e: 0.5 }] }], asks: [{ q: 'speed', thing: 'p', at: 'collision' }, { q: 'speed', thing: 'p', at: 'bounce' }] });
  ok(z.ok && near(z.answers[0].value, 14, 1e-6) && near(z.answers[1].value, 7, 1e-6), `oracle: an impact's speed is the one going in, the bounce's the one coming out (${JSON.stringify(z.errors || z.answers?.map((a) => a.value))})`);
  // a rocket's burn written as a story stage: 3 s from when it starts
  const r = solve({ course: [{ piece: 'ground' }], things: [{ id: 'r', is: 'rocket', start: { at: 'ground.start' }, story: [{ do: 'drive', accel: 15, dir: 'up', until: 3 }, { do: 'fly', until: 'top' }] }], asks: [{ q: 'height', thing: 'r', at: 'top' }] });
  ok(r.ok && near(r.answers[0].value, 67.5 + 45 * 45 / (2 * g), 1e-6), `oracle: "drive until 3" is a 3 s burn (${JSON.stringify(r.errors || r.answers?.[0]?.value)})`);
}

// numbers the question never gave
{
  const { invented } = await import('../js/scene/invented.js');
  const { read, EXAMPLES } = await import('../js/scene/reader.js');
  const { BANK } = await import('../js/scene/examples.js');
  ok([...EXAMPLES, ...BANK].filter((e) => e.reply.scene).every((e) => !invented(e.text, e.reply.scene).length), 'invented: no worked example has a number its question does not give');
  const piano = 'a piano slides 10 m down a 30 degree slope and hits a spring, find the maximum compression';
  const sc = { course: [{ piece: 'slope', angle: 30, length: 10 }, { piece: 'spring', k: 500, gap: 0 }], things: [{ id: 'p', is: 'piano', start: { at: 'slope.top' }, story: [{ do: 'slide', on: 'slope', until: { distance: 10 } }, { do: 'spring', on: 'spring' }] }], asks: [{ q: 'compression', thing: 'p', at: 'compressed' }] };
  const m = invented(piano, sc);
  ok(m.length === 1 && m[0].path === 'course[1].k', `invented: a spring stiffness nobody gave is caught (${JSON.stringify(m)})`);
  ok(!invented('The cable breaks when the cargo is halfway down from 120 m.', { things: [{ start: { air: 60 } }] }).length && !invented('Twelve metres per second, thirty degrees above the horizontal', { things: [{ launch: { speed: 12, angle: 30 } }] }).length, 'invented: halfway, and numbers written as words, are the question\'s own');
  // read(): an invented number goes back once; a worse repair leaves the first answer standing, flagged
  let calls = 0;
  const r = await read(piano, async () => (++calls === 1 ? JSON.stringify({ restate: 'x', scene: sc }) : 'not json'));
  ok(r.ok && calls === 2 && r.invented?.[0]?.path === 'course[1].k', `invented: sent back once, and the first answer kept when the repair is worse (${calls} calls, ${JSON.stringify(r.invented || r.errors)})`);
}

// a far bank lower than the near one: the gap, then a drop
{
  const r = solve({ course: [{ piece: 'ramp', angle: 30 }, { piece: 'gap', length: 15 }, { piece: 'drop', height: 5 }, { piece: 'ground' }], things: [{ id: 'j', is: 'jet ski', start: { at: 'ramp.lip' }, launch: { speed: 20, angle: 30 } }], asks: [{ q: 'distance', thing: 'j', at: 'lands' }] });
  const t = (10 + Math.sqrt(100 + 10 * g)) / g;
  ok(r.ok && near(r.answers[0].value, 20 * Math.cos(30 * rad) * t, 1e-6), `far bank 5 m lower: lands ${(20 * Math.cos(30 * rad) * t).toFixed(2)} m past the lip (${JSON.stringify(r.errors || r.answers?.[0]?.value)})`);
  const { examplesFor } = await import('../js/scene/reader.js');
  ok(examplesFor('A jet ski jumps a 15 m gorge and lands 5 m lower. Will it clear it?').some((e) => /far bank is 3 m lower/.test(e.text)), 'the picker hands a jump to a lower bank its worked example');
  ok(examplesFor('a piano is pushed up a ramp with initial velocity 2m/s, it comes to rest 4m up, what is the coeff of friction?').some((e) => /coefficient of friction/.test(e.text)) && examplesFor('a ball is dropped from 20m onto a trampoline, it bounces back up to 10m, what is the restitution coeff?').some((e) => /coefficient of restitution/.test(e.text)), 'the picker hands "find μ" and "find e" their worked examples');
}

// a spring met after the motion: its compression is a fact, not a spring gun
{
  const r = solve({ course: [{ piece: 'slope', angle: 20, length: 10 }, { piece: 'spring', k: 500, gap: 0 }], things: [{ id: 'b', is: 'block', mass: 5, start: { at: 'slope.top' }, story: [{ do: 'slide', on: 'slope', until: { distance: 10 } }, { do: 'spring', on: 'spring', compressed: 1, until: 'leaves' }] }], asks: [{ q: 'speed', thing: 'b', at: 'end' }] });
  const v = Math.sqrt(2 * g * 10 * Math.sin(20 * rad)), k = 2 * 5 * g * 11 * Math.sin(20 * rad);
  ok(r.ok && near(r.answers[0].value, v, 1e-6) && near(r.answers[1]?.value, k, 1e-3), `spring after a slide, compressed 1 m: leaves at ${v.toFixed(3)} m/s, k = ${k.toFixed(1)} N/m (${JSON.stringify(r.errors || r.answers?.map((a) => a.value))})`);
}

// what the question leaves out, the engine takes and says
{
  const pl = solve({ course: [{ piece: 'ground' }], things: [{ id: 'plane', is: 'plane', moves: { speed: 200 } }, { id: 'pkg', is: 'package', start: { in: 'plane', spot: 'window' } }], asks: [{ q: 'distance', thing: 'pkg', at: 'lands', along: 'ground' }] });
  ok(pl.ok && near(pl.answers[0].value, 200 * Math.sqrt(1000 / g), 1e-6) && pl.assumed.some((a) => /500 m up/.test(a)), `a plane with no height given flies 500 m up, said (${JSON.stringify(pl.errors || pl.answers?.[0]?.value)})`);
  const sp = solve({ g: 3.71, course: [{ piece: 'slope', angle: 30, length: 10 }, { piece: 'spring', gap: 0 }], things: [{ id: 'p', is: 'piano', start: { at: 'slope.top' }, story: [{ do: 'slide', on: 'slope', until: { distance: 10 } }, { do: 'spring', on: 'spring' }] }], asks: [{ q: 'compression', thing: 'p', at: 'compressed' }] });
  // ½kx² = mg(10 + x)sin30 with m = 1: 250x² − 1.855x − 18.55 = 0
  const x = (1.855 + Math.sqrt(1.855 ** 2 + 4 * 250 * 18.55)) / 500;
  ok(sp.ok && near(sp.answers[0].value, x, 1e-4) && sp.assumed.some((a) => /500 N\/m/.test(a)), `a spring with no k given is 500 N/m, said (${JSON.stringify(sp.errors || sp.answers?.[0]?.value)} vs ${x.toFixed(4)})`);
}

// a moment by the clock, and a height above a moving thing
{
  const r = solve({ course: [{ piece: 'ground', is: 'rails' }], things: [{ id: 'train', is: 'train', moves: { speed: 25 } }, { id: 'ball', is: 'ball', start: { in: 'train', spot: 'hand' }, launch: { speed: 10, dir: 'up' } }], asks: [{ q: 'height', thing: 'ball', from: 'train', at: { time: 2 } }, { q: 'distance', thing: 'ball', from: 'train', at: { time: 2 } }] });
  ok(r.ok && near(r.answers[0].value, 20 - g * 2, 1e-9) && near(r.answers[1].value, 0, 1e-9), `after 2 s a ball thrown up at 10 m/s in a train is ${(20 - 2 * g).toFixed(1)} m above where it left the hand, and still over it (${JSON.stringify(r.errors || r.answers?.map((a) => a.value))})`);
  // from the base of a ramp, not its lip
  const k = solve({ course: [{ piece: 'ramp', angle: 30 }, { piece: 'ground' }], things: [{ id: 's', is: 'skateboarder', start: { at: 'ramp.lip' }, launch: { speed: 15, angle: 30 } }], asks: [{ q: 'distance', thing: 's', at: 'lands', from: 'ramp.bottom', along: 'ground' }] });
  const t = (7.5 + Math.sqrt(56.25 + 5 * g)) / g, x = 15 * Math.cos(30 * rad) * t + 5 * Math.cos(30 * rad);
  ok(k.ok && near(k.answers[0].value, x, 1e-6), `from the base of a 5 m ramp: ${x.toFixed(2)} m (${JSON.stringify(k.errors || k.answers?.[0]?.value)})`);
}

// "it travels 2.5 m up before stopping", however it is written
{
  const base = { g: 9.8, course: [{ piece: 'hill', id: 'plane', angle: Math.atan(3 / 4) / rad, mu: 0.5 }], things: [{ id: 'p', is: 'particle', start: { at: 'plane.bottom' }, launch: { speed: '?', dir: 'forward' } }], asks: [{ q: 'speed', thing: 'p', at: 'release' }] };
  for (const given of [[{ thing: 'p', at: { distance: 2.5 }, speed: 0 }], [{ thing: 'p', at: 'top', distance: 2.5 }], [{ thing: 'p', at: 'stops', distance: 2.5 }]]) {
    const r = solve({ ...base, given });
    ok(r.ok && near(r.answers[0].value, 7, 1e-4), `up a rough plane, tan α = 3/4, μ = 0.5, stops after 2.5 m: u = 7 m/s — given ${JSON.stringify(given[0])} (${JSON.stringify(r.errors || r.answers?.[0]?.value)})`);
  }
}

// up a ramp to its top; "never" said in words; a gap no deeper than the ground is ground
{
  const r = solve({ course: [{ piece: 'ground', length: 20 }, { piece: 'ramp', height: 5, angle: 30 }], things: [{ id: 'b', is: 'block', start: { at: 'ground.start' }, launch: { speed: 10, angle: 0 }, story: [{ do: 'slide', on: 'ground', until: { distance: 20 } }, { do: 'slide', on: 'ramp', until: 'top' }] }], asks: [{ q: 'speed', thing: 'b', at: 'top' }] });
  ok(r.ok && near(r.answers[0].value, Math.sqrt(100 - 10 * g), 1e-6), `slid up a 5 m ramp from 10 m/s: ${Math.sqrt(100 - 10 * g).toFixed(3)} m/s at the top (${JSON.stringify(r.errors || r.answers?.[0])})`);
  const c = solve({ course: [{ piece: 'ground' }, { piece: 'ramp', id: 'incline', height: 5 }], things: [{ id: 'cart', is: 'cart', start: { at: 'ground.start' }, moves: { speed: 3 } }], asks: [{ q: 'speed', thing: 'cart', at: 'top' }] });
  ok(c.ok && c.answers[0].why === 'it never reaches the top', `3 m/s does not climb 5 m, and the answer says so in words (${JSON.stringify(c.answers?.[0]?.why || c.errors)})`);
  const z = solve({ course: [{ piece: 'ground' }, { piece: 'gap', length: 5, depth: 0 }, { piece: 'ground' }], things: [{ id: 'b', is: 'ball', start: { at: 'ground.start' }, launch: { speed: 10, angle: 45 } }], asks: [{ q: 'distance', thing: 'b' }] });
  ok(z.ok && near(z.answers[0].value, 100 / g, 1e-6), `a gap 0 m deep is level ground (${JSON.stringify(z.errors || z.answers?.[0]?.value)})`);
}

// check(): mistakes a reader is sent back with
{
  ok(check({ course: [{ piece: 'trampoline' }], things: [{ id: 'a' }] }).some((e) => e.code === 'unknown-piece'), 'check: an unknown piece is named, with the pieces there are');
  ok(check({ course: [{ piece: 'ground' }], things: [{ id: 'b', start: { in: 'van' } }] }).some((e) => e.code === 'unknown-thing'), 'check: in a vehicle that is not there');
  ok(check({ course: [{ piece: 'slope', angle: 95 }], things: [{ id: 'b' }] }).some((e) => e.code === 'out-of-range'), 'check: a 95° slope');
  ok(check({ course: [{ piece: 'well', depth: '?' }], things: [{ id: 'b' }] }).some((e) => e.code === 'unknown-without-fact'), 'check: a "?" with no fact to fix it');
}


// ── never refuse: anything at all is drawn, as a scene or as a sketch its laws solve ──
{
  const { solveLaws } = await import('../js/scene/laws.js');
  const { solveSketch } = await import('../js/scene/sketch.js');
  const { inventedInSketch, numbersIn } = await import('../js/scene/invented.js');
  const { read: readQ, EXAMPLES: EX, readerSystem: sys } = await import('../js/scene/reader.js');
  const val = (r, k) => r.values.get(k)?.value;
  // one law: the jelly
  let r = solveLaws([{ sym: 'F', of: 'j', value: 20 }, { sym: 'm', of: 'j', value: 0.5 }, { sym: 'a', of: 'j', value: '?' }], [{ law: 'newton2', of: 'j' }]);
  ok(r.ok && near(val(r, 'a@j'), 40, 1e-9), 'laws: F = ma gives the jelly 40 m s⁻²');
  // laws that share their unknowns, solved together: the pulley
  r = solveLaws([{ sym: 'm', of: 'A', value: 3 }, { sym: 'm', of: 'B', value: 5 }],
    [{ law: 'weight', of: 'A' }, { law: 'weight', of: 'B' }, { law: 'resultant', bind: { R: 'F@A', P: 'T', Q: 'W@A' } }, { law: 'resultant', bind: { R: 'F@B', P: 'W@B', Q: 'T' } }, { law: 'newton2', of: 'A', bind: { a: 'a' } }, { law: 'newton2', of: 'B', bind: { a: 'a' } }], { g: 9.8 });
  ok(r.ok && near(val(r, 'a'), 2 * 9.8 / 8, 1e-9) && near(val(r, 'T'), 2 * 3 * 5 * 9.8 / 8, 1e-9), 'laws: the pulley’s acceleration and tension, solved together');
  // an angle, found from its cosine; a quadratic's two roots, the smaller first
  r = solveLaws([{ sym: 'R', value: 4 * 9.8 * Math.cos(Math.PI / 6) }, { sym: 'm', value: 4 }], [{ law: 'normal' }], { g: 9.8 });
  ok(r.ok && near(val(r, 'theta'), 30, 1e-6), 'laws: an angle comes back from R = mg cos θ');
  r = solveLaws([{ sym: 's', value: 10 }, { sym: 'u', value: 20 }, { sym: 'a', value: -9.8 }], [{ law: 'suvat_s' }]);
  ok(r.ok && near(val(r, 't'), (20 - Math.sqrt(400 - 196)) / 9.8, 1e-9) && r.values.get('t').also?.length === 1, 'laws: s = ut + ½at² gives both times, the first one first');
  // a law that is broken by the numbers given is said, not passed over
  r = solveLaws([{ sym: 'F', value: 10 }, { sym: 'm', value: 2 }, { sym: 'a', value: 3 }], [{ law: 'newton2' }]);
  ok(!r.ok && r.errors.some((e) => e.code === 'disagrees'), 'laws: F = ma with F = 10, m = 2, a = 3 is said to disagree');
  ok(!solveLaws([], [{ law: 'flux' }]).ok, 'laws: a law that is not one is an error');
  // every sketch the reader is shown runs, invents nothing, and answers its asks
  for (const e of EX.filter((x) => x.reply.sketch)) {
    const s = solveSketch(e.reply.sketch);
    ok(s.ok && s.answers.every((a) => a.ok) && !inventedInSketch(e.text, e.reply.sketch).length, `sketch: the example “${e.text.slice(0, 40)}…” runs and invents nothing (${JSON.stringify(s.errors || '')})`);
  }
  const pulley = solveSketch(EX.find((e) => /pulley/.test(e.text) && e.reply.sketch).reply.sketch);
  ok(near(pulley.answers.find((a) => a.ask.sym === 'a').value, 2.45, 1e-9) && near(pulley.answers.find((a) => a.ask.sym === 'T').value, 36.75, 1e-9), 'sketch: the pulley example gives a = 2.45, T = 36.75');
  const proton = solveSketch(EX.find((e) => /proton/.test(e.text)).reply.sketch);
  ok(proton.motion[0].kind === 'circle' && near(proton.motion[0].r, 1.67e-27 * 2e6 / (1.6e-19 * 0.5), 1e-9) && proton.assumed.length === 2, 'sketch: the proton goes round a circle of r = mv/(qB), its mass and charge said to be assumed');
  // a number the sketch put in and did not say it assumed is caught; one it said it assumed is not
  const sk = { things: [{ id: 'j', is: 'jelly' }], quantities: [{ sym: 'F', of: 'j', value: 20 }, { sym: 'm', of: 'j', value: 0.7 }], laws: [{ law: 'newton2', of: 'j' }] };
  ok(inventedInSketch('hit a jelly with 20 N', sk).length === 1 && !inventedInSketch('hit a jelly with 20 N', { ...sk, quantities: [sk.quantities[0], { ...sk.quantities[1], assumed: 'a jelly' }] }).length, 'sketch: an unsaid 0.7 kg is invented; said as assumed, it is not');
  ok(numbersIn('a proton at 2 × 10^6 m/s, charge 1.6x10⁻¹⁹ C').some((x) => near(x, 2e6, 1e-9)) && numbersIn('1.6x10⁻¹⁹').some((x) => near(x, 1.6e-19, 1e-9)), 'invented: powers of ten as a student types them are numbers the question gives');
  // the reader: "outside" is never taken; a sketch is read and solved
  const jelly = EX.find((e) => /jelly/.test(e.text));
  let said = 0;
  const outsideFirst = async () => (said++ ? JSON.stringify(jelly.reply) : JSON.stringify({ restate: 'x', outside: { kind: 'forces' } }));
  const rr = await readQ(jelly.text, outsideFirst, { repairs: 2 });
  ok(rr.ok && rr.result.sketch && said === 2 && near(rr.result.answers[0].value, 40, 1e-9), 'reader: “outside” is sent back, never taken; the sketch that follows is solved');
  ok(!/reply with "outside"/i.test(sys()) && /THE SKETCH/.test(sys()), 'reader: the prompt offers a sketch, and never “outside”');
}


// ── the question asked NOW, small talk, and the same projectile in 2D and 3D ──
{
  const { questionFrom, isGreeting, wantsScene } = await import('../js/ai/drawn.js').catch(() => ({}));
  if (questionFrom) {
    ok(questionFrom(['a ball off a 100 m cliff', 'a bowl is thrown off a moving truck on the highway']) === 'a bowl is thrown off a moving truck on the highway', 'ask: a new question is read alone — the cliff before it is not carried over');
    ok(/cliff/.test(questionFrom(['a ball off a 100 m cliff at 10 m/s', 'now make it 30 m/s'])), 'ask: “now make it 30 m/s” is read with the question it leans on');
    ok(['yoo', 'wsp', 'yo wsp', 'hey!', 'thanks'].every(isGreeting) && !isGreeting('yo a ball is thrown off a car'), 'ask: small talk is small talk; a question that starts “yo” is a question');
    ok(wantsScene('a board is thrown off a car') && wantsScene('a truck going along a highway and a ball thrown off the window') && !wantsScene('a car accelerates from rest at 2 m/s²'), 'ask: a thing leaving a vehicle is drawn by the scene engine; a car on its own road is not');
  } else ok(true, 'ask: (drawn.js needs a page)');
  const { flightsOf, readingOf, sceneOfCard } = await import('../js/scene/flight2d.js');
  const { toApp } = await import('../js/core/question.js');
  const { solveLaunch } = await import('../js/core/solve.js');
  const truck = solve({ course: [{ piece: 'ground', is: 'highway' }], things: [{ id: 'truck', is: 'truck', moves: { speed: 20 } }, { id: 'ball', is: 'ball', start: { in: 'truck', spot: 'window' }, launch: { speed: 5, angle: 30 } }], asks: [{ q: 'time', thing: 'ball' }] });
  const x = readingOf(flightsOf(truck)[0]), app = toApp(x);
  const back = solveLaunch({ ...app.given, theta: app.theta, h: app.h }, {});
  ok(app.ok && x.scenario === 'platform-angle' && near(back.ok ? (x.h + Math.sqrt(0)) : NaN, 1.2, 1e-9), `2D: the ball off the truck is a launch card, 1.2 m up (${JSON.stringify(x)})`);
  // the same flight both ways: the card's time of flight is the scene's
  const t2 = (() => { const { u, theta, h, g } = back.params; const uy = u * Math.sin(theta * Math.PI / 180); return (uy + Math.sqrt(uy * uy + 2 * g * h)) / g; })();
  ok(near(t2, truck.answers[0].value, 1e-6), `2D: its time of flight is the scene's (${t2} vs ${truck.answers[0].value})`);
  for (const c of [{ u: 20, theta: 30, h: 10, g: 9.81 }, { u: 0, theta: 0, h: 45, g: 9.81 }, { u: 15, theta: 40, h: 0, g: 9.81 }, { u: 12, theta: -20, h: 30, g: 10 }]) {
    const r = solve(sceneOfCard(c)), y = readingOf(flightsOf(r)[0]), a = toApp(y);
    ok(r.ok && a.ok && near(a.h ?? 0, c.h, 1e-6) && near(a.given.u ?? 0, c.u, 1e-6), `3D: a card (u ${c.u}, θ ${c.theta}, h ${c.h}) drawn in 3D comes back as itself`);
  }
}


// ── the studio's motion: every graph read off the engine, at any time ──
{
  const { movers, motionOf, resolveAt } = await import('../js/scene/motion.js');
  const r = solve({ course: [{ piece: 'cliff', height: 30 }, { piece: 'water' }], things: [{ id: 'car', is: 'car', start: { at: 'cliff.start' }, moves: { speed: 15 } }, { id: 'ball', is: 'ball', start: { in: 'car', spot: 'window' }, launch: { speed: 8, angle: 40 } }], asks: [{ q: 'time', thing: 'ball' }] });
  ok(movers(r)[0].id === 'ball', 'motion: the thing asked about is the one the studio shows');
  const m = motionOf(r, 'ball'), uy = 8 * Math.sin(40 * Math.PI / 180), ux = 15 + 8 * Math.cos(40 * Math.PI / 180);
  ok(near(m.vy(0), uy, 1e-9) && near(m.vx(0), ux, 1e-9), 'motion: at the release it is flying, at its own speed and the car’s');
  ok([0, 0.5, 1.5, m.tMax].every((t) => near(m.ay(t), -9.8, 1e-6) && Math.abs(m.ax(t)) < 1e-6), 'motion: its acceleration is −g all the way, with no spike at the release');
  ok(near(m.speed(1), Math.hypot(ux, uy - 9.8), 1e-9), 'motion: the speed is the size of the velocity');
  const straight = Math.hypot(m.x(m.tMax) - m.x(0), m.y(m.tMax) - m.y(0));
  ok(m.distance(m.tMax) > straight && m.distance(m.tMax) < straight * 1.2, 'motion: the distance gone is along the curve, a little more than straight there');
  const at = resolveAt(m, 0.5);
  ok(near(at.vx, ux, 1e-9) && near(at.vy, uy - 4.9, 1e-9), 'motion: resolved at 0.5 s, the two parts of its velocity');
  const b = solve({ course: [{ piece: 'ground', e: 0.7 }], things: [{ id: 'ball', is: 'tennis ball', start: { at: 'ground.start', height: 2 } }], asks: [{ q: 'max height', thing: 'ball', afterBounce: 2 }] });
  const mb = motionOf(b, 'ball'), tb = b.run.bodies.ball.segs[0].t1;
  ok(mb.vy(tb) > 0 && mb.vy(tb - 1e-3) < 0 && near(mb.ay(tb), -9.8, 1e-6), 'motion: a bounce flips the velocity, and the acceleration stays −g');
}


// ── the set: the place as parameters, checked, never read by the engine ──
{
  const S = await import('../js/scene/set.js');
  const { applyEdit, pathOf } = await import('../js/scene/patch.js');
  const { read } = await import('../js/scene/reader.js');
  const truck = { course: [{ piece: 'ground', is: 'highway' }], things: [{ id: 'truck', is: 'truck', moves: { speed: 20 } }, { id: 'ball', is: 'ball', start: { in: 'truck', spot: 'window' }, launch: { speed: 5, angle: 30 } }], asks: [{ q: 'time', thing: 'ball' }] };
  const plain = solve(truck), narrow = solve({ ...truck, set: [{ kind: 'road', width: 3, lanes: 1 }] });
  ok(narrow.ok && near(narrow.answers[0].value, plain.answers[0].value, 1e-12), 'set: a road 3 m wide changes the drawing, never a number');
  const bad = solve({ ...truck, set: [{ kind: 'road', width: 300, colr: 1 }, { kind: 'spaceport' }] });
  ok(!bad.ok && bad.errors.length === 3 && bad.errors.every((e) => e.code === 'set' && e.hint), 'set: an impossible width, an unknown value and an unknown kind each come back with a hint');
  ok(S.normaliseSet(truck)[0].kind === 'highway' && S.normaliseSet(truck)[0].lanes === 3, 'set: none given, a highway in the words is a highway, with its real lanes');
  ok(S.normaliseSet({ ...truck, course: [{ piece: 'ground' }] })[0].kind === 'road', 'set: a truck with no place named is on a road, never in a park');
  ok(S.defaultSet({ things: [{ id: 'p', is: 'plane' }], course: [{ piece: 'ground' }] }, 'a plane landing on a runway')[0].kind === 'runway', 'set: a plane landing is on a runway');
  const n = S.normaliseSet({ set: [{ kind: 'road', width: 3 }] })[0];
  ok(n.width === 3 && n.lanes === 2 && n.surface === 'tarmac', 'set: what is said is kept, the rest is the real default');
  ok(S.sizeOf('red sports car')[0] === 4.5 && S.sizeOf('Boeing plane')[1] > 30, 'set: a thing\'s real size, by the last word of its name');
  ok(S.checkSet([{ kind: 'assembly', name: 'goalpost', parts: [{ shape: 'cylinder', size: [0.12, 2.44, 0.12], at: [0, 1.22, -3.66] }] }]).length === 0 && S.checkSet([{ kind: 'assembly', parts: [{ shape: 'blob', size: [1] }] }]).length === 2, 'set: an assembly of real shapes passes; a made-up shape and a bad size do not');
  // edits: one value changed, on a copy
  const base = { ...truck, set: [{ kind: 'highway' }] };
  const e1 = applyEdit(base, [{ op: 'set', path: 'set[0]', value: { kind: 'road', width: 3 } }, { op: 'add', path: 'set', value: { kind: 'sky', time: 'night' } }, { op: 'set', path: 'things[0].moves.speed', value: 30 }]);
  ok(e1.ok && e1.scene.set[0].width === 3 && e1.scene.set[1].time === 'night' && e1.scene.things[0].moves.speed === 30 && base.set[0].kind === 'highway' && base.things[0].moves.speed === 20, 'edit: the road made 3 m wide, night added, the truck faster — on a copy');
  ok(applyEdit(base, [{ op: 'remove', path: 'set[0]' }]).scene.set.length === 0, 'edit: one taken out of a list');
  ok(!applyEdit(base, [{ op: 'set', path: '__proto__.x', value: 1 }]).ok && !applyEdit(base, [{ op: 'set', path: 'window.x', value: 1 }]).ok && pathOf('things[0].constructor') === null, 'edit: only the scene\'s own paths, never a prototype');
  ok(!applyEdit(base, [{ op: 'remove', path: 'set[5]' }]).ok && !applyEdit(base, []).ok, 'edit: nothing there, or no edits, is an error to mend');
  // the reader: a follow-up shown the scene drawn now, answered with an edit, run by the engine
  const asked = [];
  const fake = async (prompt, ctx) => { asked.push({ prompt, ctx }); return JSON.stringify({ edit: [{ op: 'set', path: 'set[0]', value: { kind: 'road', width: 3 } }], restate: 'A ball thrown from a truck on a road 3 m wide' }); };
  const r = await read('make the road 3 m wide', fake, { base: { text: 'a ball is thrown at 5 m/s at 30 degrees from a truck doing 20 m/s on the highway', scene: base } });
  ok(r.ok && r.reply.scene.set[0].width === 3 && r.reply.edited && asked.length === 1 && /THE SCENE DRAWN NOW/.test(asked[0].prompt) && asked[0].ctx.base, 'edit: "make the road 3 m wide" is one call, the scene drawn again with the road changed');
  ok(near(r.result.answers[0].value, plain.answers[0].value, 1e-12), 'edit: and the engine\'s answer is the same as before');
  const r2 = await read('make it 2 lanes', async () => JSON.stringify({ edit: [{ op: 'remove', path: 'set[7]' }] }), { repairs: 0, base: { text: 'q', scene: base } });
  ok(!r2.ok && r2.errors?.[0]?.code === 'bad-edit', 'edit: one that cannot be made is mended, not drawn as if it were');
  const { looksLikeEdit } = await import('../js/ai/drawn.js').catch(() => ({}));
  const { wantsScene: ws } = await import('../js/ai/drawn.js');
  ok(['a plane is landing on a runway', 'a jet takes off from rest', 'the aircraft touches down at 70 m/s'].every(ws) && !ws('a plane flies at 200 m/s for 3 s'), 'route: a plane landing or taking off goes to the scene engine');
  if (looksLikeEdit) ok(['make the road 3 m wide', 'the road is 3 metres wide', 'at night', 'two lanes', 'now make it faster'].every(looksLikeEdit) && !['a ball is dropped from a 20 m tower', 'yo', 'a crane swings a car off a cliff'].some(looksLikeEdit), 'edit: a change is told from a new question');
  // the engine: a vehicle at a heading — a plane on its glide path, down to the runway and braking to a stop
  const plane = solve({ course: [{ piece: 'ground', is: 'runway' }], things: [{ id: 'plane', is: 'plane', start: { height: 50 }, moves: { speed: 70, angle: -3 }, story: [{ do: 'drive', angle: -3, until: { height: 0 } }, { do: 'drive', dir: 'forward', accel: -2.5, until: 'stops' }] }], asks: [{ q: 'time', thing: 'plane', at: 'lands' }, { q: 'time', thing: 'plane', at: 'stops' }, { q: 'distance', thing: 'plane', at: 'stops', along: 'ground' }] });
  const sink = 70 * Math.sin(3 * Math.PI / 180), run = 70 * Math.cos(3 * Math.PI / 180);
  ok(plane.ok && near(plane.answers[0].value, 50 / sink, 1e-9), 'heading: down a −3° glide path from 50 m at 70 m/s, it touches down at 50 ÷ (70 sin 3°)');
  ok(near(plane.answers[1].value - plane.answers[0].value, run / 2.5, 1e-9), 'heading: on the runway it keeps its speed along the ground, and stops after v ÷ 2.5');
  ok(near(plane.answers[2].value, 50 / Math.tan(3 * Math.PI / 180) + run * run / 5, 1e-6), 'heading: over the ground, the glide path and then the roll');
  ok(!solve({ course: [{ piece: 'ground' }], things: [{ id: 'c', is: 'car', moves: { speed: 5, angle: 95 } }], asks: [] }).ok, 'heading: past straight up is an error');
}


// ── forces along the way: F = ma inside the scene, never a force diagram beside it ──
{
  const { massOf } = await import('../js/scene/set.js');
  ok(massOf('propeller plane') === 1100 && massOf('a propellor plane') === 1100 && massOf('plane') === 70000 && massOf('red sports car') === 1500 && massOf('widget') === null, 'mass: a typical mass by what it is, a propeller plane before a plane');
  const car = solve({ course: [{ piece: 'ground', is: 'road' }], things: [{ id: 'car', is: 'car', mass: 1200, moves: { speed: 0, force: 2400, resistance: 400, until: 8 } }], asks: [{ q: 'speed', thing: 'car', at: 'end' }, { q: 'acceleration', thing: 'car' }, { q: 'force', thing: 'car' }] });
  ok(car.ok && near(car.answers[0].value, (2000 / 1200) * 8, 1e-9) && near(car.answers[1].value, 2000 / 1200, 1e-6) && near(car.answers[2].value, 2000, 1e-3), 'force: 2400 N against 400 N on 1200 kg from rest for 8 s is (2000 ÷ 1200) × 8 m/s; its acceleration and resultant force are asked and found');
  const plane = solve({ course: [{ piece: 'ground', is: 'runway' }], things: [{ id: 'plane', is: 'propeller plane', story: [{ do: 'take off', thrust: 3000 }] }], asks: [{ q: 'acceleration', thing: 'plane' }, { q: 'distance', thing: 'plane', at: { height: 0.01, dir: 'up' }, along: 'ground' }] });
  ok(plane.ok && near(plane.answers[0].value, 3000 / 1100, 1e-6) && plane.assumed.some((a) => /1100 kg/.test(a)) && plane.assumed.some((a) => /30 m\/s/.test(a)), 'thrust: a propeller plane with 3000 N, mass not given, takes 1100 kg and a light aircraft\'s 30 m/s lift-off, both said');
  ok(near(plane.answers[1].value, 30 * 30 / (2 * 3000 / 1100), 0.2), 'thrust: and leaves the ground after v² ÷ 2a along the runway');
}


// ── into a wall, up in a lift, up on a rocket: the motion carries the force ──
{
  const wall = solve({ course: [{ piece: 'ground' }, { piece: 'box', is: 'wall', length: 0.5, height: 2 }], things: [{ id: 'car', is: 'car', moves: { speed: 15 }, story: [{ do: 'hit', thing: 'wall', e: 0 }] }], asks: [{ q: 'speed', thing: 'car', at: 'collision' }, { q: 'time', thing: 'car', at: 'collision' }] });
  ok(wall.ok && wall.answers[0].value === 15 && near(wall.answers[1].value, 2, 1e-9) && wall.assumed.some((a) => /30 m ahead/.test(a)), 'wall: a car driven into "the wall" goes the 30 m to it first (said), and strikes it at its speed');
  const lift = solve({ course: [{ piece: 'ground' }], things: [{ id: 'lift', is: 'lift', mass: 800, moves: { speed: 0, dir: 'up', accel: 2, until: 3 } }], asks: [{ q: 'tension', thing: 'lift' }] });
  ok(lift.ok && near(lift.answers[0].value, 800 * (9.8 + 2), 1e-3), 'lift: the cable\'s tension rising at 2 m/s² is m(g + a)');
  const rocket = solve({ course: [{ piece: 'ground' }], things: [{ id: 'r', is: 'rocket', mass: 1000, moves: { speed: 0, dir: 'up', thrust: 20000, until: 10 } }], asks: [{ q: 'acceleration', thing: 'r' }, { q: 'max height', thing: 'r' }] });
  const ar = 20000 / 1000 - 9.8, vb = ar * 10, hb = 0.5 * ar * 100;
  ok(rocket.ok && near(rocket.answers[0].value, ar, 1e-6) && near(rocket.answers[1].value, hb + vb * vb / (2 * 9.8), 0.05), 'rocket: thrust less its weight while it burns, then up freely to its top');
  const { solveLaws } = await import('../js/scene/laws.js');
  const sk = solveLaws([{ sym: 'm', of: 'lift', value: 800 }, { sym: 'a', of: 'lift', value: 2 }, { sym: 'T', value: '?' }, { sym: 'W', value: '?' }], [{ law: 'weight', of: 'lift' }, { law: 'newton2', of: 'lift', bind: { F: 'R', m: 'm', a: 'a' } }, { law: 'resultant', bind: { R: 'R', P: 'T', Q: 'W' } }]);
  ok(sk.ok && near(sk.values.get('T').value, 9440, 1e-6), 'sketch: a loosely bound law ("m" for the lift\'s m, W of no one) still finds its quantity');
}


// ── a river's banks stand a few metres above its water (no gorge unless the question says so); the landing is unchanged ──
{
  const ex = Object.values(await import('../js/scene/examples.js')).find(Array.isArray);
  const e = ex.find((x) => /river 20 m wide/i.test(x.text)), r = solve(structuredClone(e.reply.scene));
  const deep = structuredClone(e.reply.scene); deep.course.find((p) => p.piece === 'gap').depth = 30;
  ok(r.ok && near(r.answers[0].value, solve(deep).answers[0].value), 'river: shallow banks, the same landing');
  ok(r.assumed.some((a) => /near bank is 4 m above the river, the far one 1 m/.test(a)), 'river: the near bank 4 m above the water, the 3 m lower far bank 1 m ' + JSON.stringify(r.assumed));
  const plain = solve({ course: [{ piece: 'ramp', angle: 20 }, { piece: 'gap', is: 'stream', length: 4 }, { piece: 'ground' }], things: [{ id: 'b', is: 'bike', start: { at: 'ramp.lip' }, launch: { speed: 12, angle: 20 } }] });
  ok(plain.ok && plain.assumed.some((a) => /banks are 1 m above the stream/.test(a)), 'stream: banks 1 m above it ' + JSON.stringify(plain.assumed || plain.error));
}

// ── a cup off a kitchen shelf (30 Dec, a student's question): a shelf's height, not a cliff's; and however the reader
// words it, it falls — nothing slides on through the air with nothing under it, unless it can fly ──
{
  const cup = (o, is = 'kitchen shelf') => solve({ course: [{ piece: 'cliff', is }, { piece: 'ground', is: 'floor', e: 0 }], things: [{ id: 'cup', is: 'cup', start: { at: 'cliff.edge' }, ...o }], asks: [{ q: 'time', thing: 'cup', at: 'lands' }] });
  const T = Math.sqrt(2 * 1.5 / g);
  for (const [what, o] of Object.entries({ 'falls, then hits': { story: [{ do: 'fly' }, { do: 'hit', thing: 'floor', e: 0 }] }, 'thrown, then hits': { launch: { speed: 1 }, story: [{ do: 'hit', thing: 'floor', e: 0 }] }, 'moves': { moves: { speed: 1 } }, 'drives': { story: [{ do: 'drive', speed: 1 }] }, 'nothing said': {} })) {
    const r = cup(o); ok(r.ok && near(r.answers[0].value, T), `cup, ${what}: 1.5 m down in ${T.toFixed(3)} s (${r.answers?.[0]?.value ?? JSON.stringify(r.errors)})`);
  }
  ok(cup({ launch: { angle: 0 } }).assumed.some((a) => /thrown at 2 m\/s \(not given\)/.test(a)), 'cup: thrown with no speed given, one is taken and said');
  for (const [is, h] of [['desk', 0.75], ['the garden wall', 1.5], ['cliff', 40], ['bedroom window', 4], ['castle walls', 10], ['bridge', 15]]) { const r = cup({}, is); ok(r.ok && near(r.answers[0].value, Math.sqrt(2 * h / g)), `heights: ${is} is ${h} m (${r.assumed})`); }
  const car = solve({ course: [{ piece: 'cliff', height: 20, length: 30 }, { piece: 'ground' }], things: [{ id: 'car', is: 'car', start: { at: 'cliff.back' }, moves: { speed: 0, accel: 5 } }], asks: [{ q: 'speed', thing: 'car', at: 'lands' }] });
  ok(car.ok && near(car.answers[0].value, Math.sqrt(2 * 5 * 30 + 2 * g * 20)), `car: speeds up over the cliff's edge, then falls (${car.answers?.[0]?.value})`);
  const fly = solve({ course: [{ piece: 'cliff', height: 20, length: 30 }, { piece: 'ground' }], things: [{ id: 'd', is: 'drone', start: { at: 'cliff.edge' }, moves: { speed: 5 } }] });
  ok(fly.ok && near(fly.run.bodies.d.at(3).p[1], 20), 'drone: flies on over the edge');
}

// ── a lift held by its cable: after its timed stage it is where that stage left it, never falling back to the floor ──
{
  const { EXAMPLES: EX } = await import('../js/scene/reader.js');
  const e = (EX || []).find((x) => /lift of mass 800/.test(x.text)) || (Object.values(await import('../js/scene/examples.js')).find(Array.isArray) || []).find((x) => /lift of mass 800/.test(x.text));
  const r = solve(structuredClone(e.reply.scene)), L = r.run.bodies.lift;
  ok(r.ok && near(L.at(3).p[1], 9) && near(L.at(6).p[1], 9), `lift: 9 m up at the end of its 3 s, and still 9 m up after (${L.at(6).p[1]})`);
  ok(!r.run.events.some((q) => q.body === 'lift' && q.kind === 'lands'), 'lift: it never lands');
}

// ── a parked car stays parked; "bounces back at" finds e; a sideways throw keeps its sideways speed ──
{
  const park = solve({ course: [{ piece: 'cliff', height: 100 }, { piece: 'water' }], things: [{ id: 'car', is: 'car', start: { at: 'cliff.edge', along: -4 } }, { id: 'ball', is: 'ball', start: { in: 'car', spot: 'window' }, launch: { speed: 8, angle: 40 } }], asks: [{ q: 'time', thing: 'ball' }] });
  ok(park.ok && park.answers[0].ok, 'parked: a car put on a cliff top with no motion stays there, and the ball thrown from it flies');
  const bounce = solve({ course: [{ piece: 'ground', is: 'road' }, { piece: 'box', is: 'wall', length: 0.5, height: 3 }], things: [{ id: 'lorry', is: 'lorry', moves: { speed: 20 }, story: [{ do: 'hit', thing: 'wall', e: '?' }] }], asks: [{ q: 'speed', thing: 'lorry', at: 'collision' }], given: [{ thing: 'lorry', at: 'collision', speed: 2 }] });
  ok(bounce.ok && near(bounce.answers.find((a) => a.ask.q === 'found')?.value, 0.1, 1e-3), 'rebound: in at 20 m/s, back at 2 m/s, e is 0.1');
  const { resolveAt } = await import('../js/scene/motion.js');
  const r3 = resolveAt({ at: () => ({ p: [0, 1, 0], v: [3, 0, 4] }), distance: () => 0, ax: () => 0, ay: () => 0 }, 0);
  ok(near(r3.speed, 5, 1e-9) && near(r3.vx, 5, 1e-9), 'resolve: the horizontal part is along and sideways together');
}

// ── a pulley's numbered masses; a mass the question leaves out; a reply that runs but cannot answer every ask ──
{
  const { solveSketch: sketchOf } = await import('../js/scene/sketch.js');
  // (as the reader writes it: each mass its own weight and its own F = ma, the letters numbered by the mass)
  const pul = sketchOf({ things: [{ id: 'A', is: 'mass' }, { id: 'B', is: 'mass' }], quantities: [{ sym: 'm1', of: 'A', value: 5 }, { sym: 'm2', of: 'B', value: 10 }, { sym: 'a', value: '?' }, { sym: 'T', value: '?' }],
    laws: [{ law: 'weight', of: 'A' }, { law: 'weight', of: 'B' }, { law: 'newton2', of: 'A', bind: { F: 'F1' } }, { law: 'newton2', of: 'B', bind: { F: 'F2' } },
      { law: 'resultant', bind: { R: 'F1', P: 'T', Q: 'W1' } }, { law: 'resultant', bind: { R: 'F2', P: 'W2', Q: 'T' } }] });
  ok(pul.ok && near(pul.answers.find((a) => a.ask.sym === 'a').value, 9.8 * 5 / 15, 1e-3) && near(pul.answers.find((a) => a.ask.sym === 'T').value, 2 * 5 * 10 * 9.8 / 15, 1e-2), 'pulley: 5 kg and 10 kg, a = g/3 and T = 65.3 N');
  const box = sketchOf({ things: [{ id: 'box', is: 'box' }], quantities: [{ sym: 'F', of: 'box', value: 40 }, { sym: 'a', of: 'box', value: '?' }], laws: [{ law: 'newton2', of: 'box' }] });
  ok(box.ok && box.answers[0].value === 8 && box.assumed.some((a) => /5 kg: typical for a box/.test(a)), 'no mass given: a box is taken as a typical 5 kg, said so, and pushed with 40 N it accelerates at 8');
  const { read: readQ } = await import('../js/scene/reader.js');
  const one = JSON.stringify({ restate: 'a ball dropped from 20 m', scene: { course: [{ piece: 'cliff', height: 20 }, { piece: 'ground' }], things: [{ id: 'ball', is: 'ball', start: { at: 'cliff.edge' }, launch: { speed: 0, angle: 0 } }], asks: [{ q: 'time', thing: 'ball' }, { q: 'colour', thing: 'ball' }] } });
  const rp = await readQ('a ball is dropped off a 20 m cliff, how long does it take and what colour is it', async () => one, { repairs: 1 });
  ok(rp.ok && rp.partial && rp.result.answers.some((a) => a.ok), 'a reply that runs but cannot answer one ask is still drawn, with what it found');
}

// ── a target already moving when it is struck; a skid's μ; two numbers in one fact ──
{
  const trucks = solve({ course: [{ piece: 'ground', is: 'road' }], things: [{ id: 'A', is: 'truck', mass: 1000, start: { at: 'ground.start' }, launch: { speed: 4 }, story: [{ do: 'hit', thing: 'B', e: 0.6 }] }, { id: 'B', is: 'truck', mass: 1500, start: { at: 'ground.start', along: 10 }, launch: { speed: 1 }, story: [{ do: 'wait', until: 'hit', by: 'A' }] }], asks: [{ q: 'speed', thing: 'A', at: 'collision' }, { q: 'speed', thing: 'B', at: 'collision' }] });
  ok(trucks.ok && near(trucks.answers[0].value, 1.12, 1e-9) && near(trucks.answers[1].value, 2.92, 1e-9), 'collision: a truck at 4 m/s catches one going at 1 m/s (e = 0.6): 1.12 and 2.92 m/s');
  const skid = solve({ course: [{ piece: 'ground', is: 'road', mu: '?' }], things: [{ id: 'car', is: 'car', moves: { speed: 25, accel: '?', until: 'stops' } }], given: [{ thing: 'car', at: 'stops', distance: 40 }], asks: [{ q: 'acceleration', thing: 'car' }] });
  ok(skid.ok && near(skid.answers[0].value, -7.8125, 1e-6) && near(skid.solved['course.0.mu'], 625 / 784, 1e-9), 'skid: 25 m/s to rest in 40 m is −7.81 m/s², and μ = 0.797');
  const two = solve({ g: 9.8, course: [{ piece: 'cliff', height: '?' }, { piece: 'ground' }], things: [{ id: 'ball', is: 'ball', start: { at: 'cliff.edge' }, launch: { speed: '?', angle: 0 } }], given: [{ thing: 'ball', at: 'lands', time: 2, distance: 30 }], asks: [{ q: 'speed', thing: 'ball' }] });
  ok(two.ok && near(two.solved['things.0.launch.speed'], 15, 1e-6) && near(two.solved['course.0.height'], 19.6, 1e-6), 'one fact, two numbers: lands 2 s later 30 m away is 15 m/s from 19.6 m');
}

// ── a sketch the app has a moving kit for is handed to it, with the sketch's own numbers ──
{
  const { kitFor } = await import('../js/scene/tokit.js');
  const { solveSketch } = await import('../js/scene/sketch.js');
  const { EXAMPLES } = await import('../js/scene/reader.js');
  const { KITS } = await import('../js/kits/index.js');
  const { byId } = await import('../js/scenarios.js');
  const runOf = (k) => { const K = KITS[byId(k.library).kit]; return K.solve(K.read({ g: 9.8, ...k.boxes })); };
  const hang = solveSketch(EXAMPLES.find((e) => e.reply.sketch && /pulley/.test(e.text)).reply.sketch);
  const k1 = kitFor(hang);
  ok(k1?.library === 'over-a-pulley' && near(runOf(k1).a, 2.45, 1e-9) && near(runOf(k1).T, 36.75, 1e-9), 'to a kit: the pulley sketch moves as the pulley kit, a = 2.45 and T = 36.75 both ways');
  const table = solveSketch({ things: [{ id: 'A', is: '3 kg block', on: 'table' }, { id: 'B', is: '5 kg particle', on: 'string' }], quantities: [{ sym: 'm', of: 'A', value: 3 }, { sym: 'm', of: 'B', value: 5 }, { sym: 'mu', value: 0.2 }, { sym: 'a', value: '?' }, { sym: 'T', value: '?' }],
    laws: [{ law: 'weight', of: 'A' }, { law: 'weight', of: 'B' }, { law: 'normal', of: 'A', bind: { theta: 0 } }, { law: 'friction', of: 'A', bind: { F: 'Ff@A' } }, { law: 'resultant', bind: { R: 'F@A', P: 'T', Q: 'Ff@A' } }, { law: 'resultant', bind: { R: 'F@B', P: 'W@B', Q: 'T' } }, { law: 'newton2', of: 'A', bind: { a: 'a' } }, { law: 'newton2', of: 'B', bind: { a: 'a' } }], asks: [{ sym: 'a' }, { sym: 'T' }] });
  const k2 = kitFor(table);
  ok(k2?.boxes.alphaA === 0 && k2.boxes.mu === 0.2 && near(runOf(k2).a, table.answers[0].value, 1e-9), 'to a kit: one on a rough table, one hanging — the kit agrees with the sketch');
  const hit = solveSketch({ things: [{ id: 'A', is: '2 kg ball' }, { id: 'B', is: '3 kg ball at rest' }], quantities: [{ sym: 'm', of: 'A', value: 2 }, { sym: 'm', of: 'B', value: 3 }, { sym: 'u', of: 'A', value: 5 }, { sym: 'u', of: 'B', value: 0 }, { sym: 'e', value: 0.5 }, { sym: 'v', of: 'A', value: '?' }, { sym: 'v', of: 'B', value: '?' }],
    laws: [{ law: 'conserve', bind: { m1: 'm@A', u1: 'u@A', m2: 'm@B', u2: 'u@B', v1: 'v@A', v2: 'v@B' } }, { law: 'restitution', bind: { u1: 'u@A', u2: 'u@B', v1: 'v@A', v2: 'v@B' } }], asks: [{ sym: 'v', of: 'A' }, { sym: 'v', of: 'B' }] });
  const k3 = kitFor(hit);
  ok(k3?.library === 'a-direct-collision' && near(runOf(k3).vA, 0.5, 1e-9) && near(runOf(k3).vB, 3, 1e-9), 'to a kit: a collision sketch moves as the collision kit, 0.5 and 3 m/s');
  const car = solveSketch({ things: [{ id: 'car', is: 'car', on: 'road' }], quantities: [{ sym: 'm', value: 1000 }, { sym: 'P', value: 30000 }, { sym: 'R', value: 600 }, { sym: 'v', value: '?' }], laws: [{ law: 'power', bind: { F: 'R' } }], asks: [{ sym: 'v' }] });
  const k4 = kitFor(car);
  ok(k4?.library === 'driven-at-a-power' && k4.boxes.find === 'v' && k4.boxes.v == null && runOf(k4).ok, 'to a kit: full power against a resistance moves as the power kit, which finds the top speed');
  ok(kitFor(solveSketch(EXAMPLES.find((e) => e.reply.sketch && /jelly/.test(e.text)).reply.sketch)) === null, 'to a kit: a sketch no kit moves stays a sketch');
}

// ── a motion given as a formula in t is read from the words, no model asked: the calculus kit ──
{
  const { calculusFrom, polyIn } = await import('../js/scene/tokit.js');
  const { KITS } = await import('../js/kits/index.js');
  ok(JSON.stringify(polyIn('3t^2 - 12t + 5')) === '[5,-12,3,0,0]' && JSON.stringify(polyIn('t³ − 6t² + 9t')) === '[0,9,-6,1,0]' && polyIn('sin t') === null && polyIn('2/t') === null, 'formula: a polynomial in t read as its coefficients; sin t and 2/t are not');
  const v = calculusFrom('a particle moves with v = 3t^2 - 12t + 5, find when it is at rest and the distance in the first 4 s');
  const fv = KITS.calculus.solve(KITS.calculus.read({ g: 9.8, ...v.boxes }));
  ok(v.boxes.kind === 'v' && v.boxes.tEnd === 4 && fv.ok && near(fv.rest[0], 2 - Math.sqrt(4 - 5 / 3), 1e-3) && v.parts.length === 2, 'formula: v = 3t² − 12t + 5 — at rest at 0.47 s and 3.53 s, the first 4 s shown, two parts asked');
  const a = calculusFrom('acceleration is 6t - 4, starts from rest at the origin, where is it after 3 s');
  const fa = KITS.calculus.solve(KITS.calculus.read({ g: 9.8, ...a.boxes }));
  ok(a.boxes.kind === 'a' && a.boxes.v0 === 0 && a.boxes.s0 === 0 && a.boxes.tAsk === 3 && fa.ok && near(fa.sAsk, 27 - 18, 1e-9) && JSON.stringify(fa.S) === '[0,0,-2,1]' && a.parts.length === 1, 'formula: a = 6t − 4 from rest at O is at s = t³ − 2t², 9 m after 3 s');
  ok(calculusFrom('x = 4t - t^2 metres, find the max displacement')?.boxes.kind === 's' && calculusFrom('a ball is thrown up at 20 m/s') === null && calculusFrom('a = 2 - 0.5v, from rest') === null, 'formula: x = 4t − t² is a displacement; a speed with no t, or a in terms of v, is not a formula in t');
}

// ── circles and a bungee: handed to the vertical-circle, conical-pendulum and elastic kits ──
{
  const { kitFor } = await import('../js/scene/tokit.js');
  const { KITS } = await import('../js/kits/index.js');
  const { byId } = await import('../js/scenarios.js');
  const runOf = (k) => { const K = KITS[byId(k.library).kit]; return K.solve(K.read({ g: 9.8, ...k.boxes })); };
  const as = (text, sk) => kitFor({ ok: true, sketch: true, values: sk.quantities.filter((q) => typeof q.value === 'number').map((q) => ({ ...q, given: !q.assumed })), motion: sk.motion || [], things: sk.things }, { text });
  const v = as('a ball on a string whirled in a vertical circle of radius 0.8 m, speed 7 m/s at the bottom, find the tension at the top',
    { things: [{ id: 'ball', is: 'ball', on: 'string' }], quantities: [{ sym: 'r', value: 0.8 }, { sym: 'v', value: 7 }, { sym: 'm', value: 0.5, assumed: 'a ball' }, { sym: 'T', value: '?' }], motion: [{ of: 'ball', kind: 'circle' }] });
  ok(v?.library === 'round-a-vertical-circle' && v.boxes.from === 'down' && near(runOf(v).Tmin, 6.125, 1e-9), 'to a kit: a vertical circle on a string, 7 m/s at the bottom — 6.125 N at the top');
  const c = as('conical pendulum: a 0.5 kg bob on a 1.2 m string moves in a horizontal circle with the string at 30 degrees to the vertical. find the speed',
    { things: [{ id: 'bob', is: 'bob', on: 'string' }], quantities: [{ sym: 'm', value: 0.5 }, { sym: 'L', value: 1.2 }, { sym: 'theta', value: 30 }, { sym: 'v', value: '?' }], motion: [{ of: 'bob', kind: 'circle' }] });
  ok(c?.library === 'round-a-horizontal-circle' && near(runOf(c).v, Math.sqrt(0.6 * 9.8 * Math.tan(Math.PI / 6)), 1e-9), 'to a kit: a conical pendulum at 30° on 1.2 m — 1.84 m/s');
  const b = as('bungee jumper 70 kg, rope natural length 20 m, lambda 1400 N, how far does he fall', { things: [{ id: 'j', is: 'bungee jumper' }], quantities: [{ sym: 'm', value: 70 }, { sym: 'l', value: 20 }, { sym: 'lambda', value: 1400 }, { sym: 'x', value: '?' }] });
  ok(b?.library === 'on-an-elastic-string' && near(runOf(b).lowest, 20 + (686 + Math.sqrt(686 ** 2 + 4 * 35 * 13720)) / 70, 1e-9), 'to a kit: a bungee jump (70 kg, 20 m, λ 1400 N) falls 51.9 m');
  ok(as('a car goes round a bend of radius 50 m at 15 m/s, friction needed', { things: [{ id: 'car', is: 'car' }], quantities: [{ sym: 'r', value: 50 }, { sym: 'v', value: 15 }], motion: [{ of: 'car', kind: 'circle' }] }) === null, 'to a kit: a car round a bend is no pendulum: it stays a sketch');
}

// ── a ladder, and a particle on two strings: handed to the ladder and equilibrium kits ──
{
  const { kitFor } = await import('../js/scene/tokit.js');
  const { KITS } = await import('../js/kits/index.js');
  const { byId } = await import('../js/scenarios.js');
  const runOf = (k) => { const K = KITS[byId(k.library).kit]; return K.solve(K.read({ g: 9.8, ...k.boxes })); };
  const as = (text, q) => kitFor({ ok: true, sketch: true, values: q.map(([sym, value]) => ({ sym, value, given: true })), motion: [], things: [] }, { text });
  const l1 = as('a uniform ladder 5 m long of mass 20 kg rests against a smooth wall at 60 degrees to the ground, rough ground, find the least coefficient of friction', [['L', 5], ['m', 20], ['theta', 60]]);
  ok(l1?.boxes.find === 'mu' && near(runOf(l1).mu, 1 / (2 * Math.tan(Math.PI / 3)), 1e-3), 'to a kit: a ladder at 60° to the ground needs μ = 1/(2 tan 60°)');
  const l2 = as('a uniform ladder of length 4 m and mass 25 kg rests against a smooth wall, ground rough with mu 0.3, find the angle at which it slips', [['L', 4], ['m', 25], ['mu', 0.3]]);
  ok(l2?.boxes.find === 'theta' && near(runOf(l2).theta, Math.atan(1 / 0.6) * 180 / Math.PI, 1e-2), 'to a kit: with μ = 0.3 it slips at tan θ = 1/(2μ), 59.0°');
  const s2 = as('a particle of mass 3 kg hangs in equilibrium from two strings at 30 and 60 degrees to the horizontal, find the tensions', [['m', 3], ['theta1', 30], ['theta2', 60]]);
  ok(s2?.library === 'held-in-equilibrium' && near(runOf(s2).T1, 14.7, 1e-9) && near(runOf(s2).T2, 14.7 * Math.sqrt(3), 1e-9), 'to a kit: 3 kg on strings at 30° and 60° — 14.7 N and 25.5 N');
}

// the forces on a thing in a scene: the engine's acceleration, F = ma, and nothing where no mass was given
{
  const { pullsOn } = await import('../js/scene/pulls.js'), { solve: run } = await import('../js/scene/ir.js'), { DEMOS: shown } = await import('../js/scene/demos.js');
  const of = (scene, id, t) => Object.fromEntries((pullsOn(run(scene), id, t) || []).map((q) => [q.sym, q.value])), about = (a, b) => Math.abs(a - b) < 1e-3 * Math.abs(b);
  const rise = (mass) => ({ course: [{ piece: 'ground', is: 'floor' }], set: [{ kind: 'building' }], things: [{ id: 'lift', is: 'lift', ...(mass ? { mass } : {}), moves: { speed: 0, dir: 'up', accel: 2, until: 3 } }], asks: [{ q: 'speed', thing: 'lift', at: 'end' }] });
  const up = of(rise(800), 'lift', 1); ok(about(up.T, 800 * 11.8) && about(up.W, 7840) && about(up.a, 2), 'forces: an 800 kg lift going up at 2 m/s² hangs on 9440 N, and weighs 7840 N');
  ok(Object.keys(of(rise(0), 'lift', 1)).length === 0, 'forces: a lift of no given mass has no newtons written on it');
  const tr = of({ course: [{ piece: 'ground', is: 'rails' }], things: [{ id: 'train', is: 'train', mass: 200000, moves: { speed: 0, accel: 0.3, resistance: 15000, until: 20 } }], asks: [{ q: 'driving force', thing: 'train' }] }, 'train', 5);
  ok(about(tr.D, 75000) && about(tr.R, 15000), 'forces: a 200 tonne train at 0.3 m/s² against 15 kN is driven by 75 kN');
  const silent = Object.entries(shown).filter(([, d]) => d.scene && (d.scene.asks || []).length).filter(([, d]) => { const r = run(d.scene); return !r.ok || !r.answers.length || r.answers.some((a) => !a.ok); }).map(([k2]) => k2);
  ok(silent.length === 0, `every demo answers what it asks${silent.length ? ` — not ${silent.join(', ')}` : ''}`);
}

// a wrecking ball that comes down 4 m on a cable of no given length: its speed at the bottom, and no angle, no tension and no speed on the way
{
  const { setupFrom } = await import('../js/scene/setups.js'), { solveSketch: work } = await import('../js/scene/sketch.js'), { sketchLike: draw } = await import('../js/render/sketch3d.js');
  const said = 'A wrecking ball of mass 500 kg swings from rest, dropping through a vertical height of 4 m. Find its speed at the lowest point.', at0 = setupFrom(said), r = work(at0.sketch || at0), pic = draw(r, { title: said, text: said }), S3 = pic.scene || pic;
  const words = [0, 0.25, 0.5, 0.75].flatMap((u) => (S3.forces?.(u * pic.tMax) || []).map((f) => f.label)).join(' ');
  ok(S3.noVel && /8[.]85/.test(words) && !/T/.test(words), 'a swing of no given length: only the speed at the lowest point is written on it');
}

// the tension in a string that is turning: what turns it as well as what holds it up (3mg at the bottom, from level)
{
  const { solve: work } = await import('../js/scene/ir.js'), near = (x, y) => Math.abs(x - y) < 2e-3 * Math.abs(y);
  const r = work({ course: [{ piece: 'ground' }], things: [{ id: 'a', is: 'acrobat', mass: 50, start: { hangs: 'rope' }, story: [{ do: 'swing', on: 'rope', until: 'bottom' }] }], links: [{ id: 'rope', is: 'string', length: 3, angle: 90, holds: 'a', above: 4 }], asks: [{ q: 'tension', thing: 'a', at: 'bottom' }] });
  ok(r.ok && near(r.answers[0].value, 1470), `an acrobat at the bottom of a swing from level: 3mg (${r.answers?.[0]?.value})`);
  // a mouse on the ground does not land: to be there as the nut does
  const m = work({ course: [{ piece: 'cliff', height: 8, is: 'branch' }, { piece: 'ground' }], things: [{ id: 'nut', is: 'nut', start: { at: 'cliff.edge' } }, { id: 'mouse', is: 'mouse', start: { at: 'cliff.foot', along: -6 }, moves: { speed: '?', dir: 'forward' } }], given: [{ thing: 'mouse', at: 'lands', with: 'nut' }], asks: [{ q: 'speed', thing: 'mouse' }] });
  ok(m.ok && near(m.answers[0].value, 6 / Math.sqrt(8 / 4.9)), `a mouse that has to be where the nut comes down, as it does (${m.answers?.[0]?.value})`);
}

console.log(`${pass} passed, ${failN} failed`);
if (failN) process.exit(1);
