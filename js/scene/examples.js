// examples.js — worked examples for the reader (js/scene/reader.js), and the choice of them for one question.
//
// Retrieved examples beat a fixed list: a question about a spring gun is better served by a spring
// gun than by a car window. The reader always shows the few that teach the whole language (a moving
// frame, a question that is not a scene) and then the ones most like the question, by the ideas they
// share and then their words. Every example here is a scene the engine runs and answers
// (test/scene.test.mjs checks each one), so no example can teach a scene that fails.

export const BANK = [
  {
    text: 'A lift of mass 800 kg rises from rest with an acceleration of 2 m/s² for 3 s. Find the tension in the cable.',
    reply: { restate: 'The 800 kg lift sets off upwards from rest at 2 m/s² for 3 s. The cable must hold its weight and give it that acceleration.',
      scene: { course: [{ piece: 'ground', is: 'floor' }], set: [{ kind: 'building' }], things: [{ id: 'lift', is: 'lift', mass: 800, moves: { speed: 0, dir: 'up', accel: 2, until: 3 } }], asks: [{ q: 'tension', thing: 'lift' }, { q: 'height', thing: 'lift', at: 'end' }] } },
  },
  {
    text: 'A car of mass 1200 kg pulls away from rest with a driving force of 2400 N against a resistance of 400 N. How fast is it going after 8 s?',
    reply: { restate: 'The 1200 kg car starts from rest on a level road, driven by 2400 N against 400 N of resistance, for 8 s.',
      scene: { course: [{ piece: 'ground', is: 'road' }], set: [{ kind: 'road' }], things: [{ id: 'car', is: 'car', mass: 1200, moves: { speed: 0, force: 2400, resistance: 400, until: 8 } }], asks: [{ q: 'acceleration', thing: 'car' }, { q: 'speed', thing: 'car', at: 'end' }, { q: 'distance', thing: 'car', at: 'end' }] } },
  },
  {
    text: 'a car crashes into a wall at 15 m/s',
    reply: { restate: 'A car drives at 15 m/s along a road straight into a wall. How far away the wall is is not given.',
      scene: { course: [{ piece: 'ground', is: 'road' }, { piece: 'box', is: 'wall', length: 0.5, height: 2 }], set: [{ kind: 'road' }], things: [{ id: 'car', is: 'car', moves: { speed: 15 }, story: [{ do: 'hit', thing: 'wall', e: 0 }] }], asks: [{ q: 'speed', thing: 'car', at: 'collision' }, { q: 'time', thing: 'car', at: 'collision' }] } },
  },
  {
    text: 'A particle is projected up a plane inclined at 20° to the horizontal, at 20 m/s at 30° to the plane. Find its range along the plane and its time of flight.',
    reply: { restate: 'The particle sets off from the bottom of a 20° plane, at 20 m/s, 30° above the plane (50° above the horizontal), and lands on the plane further up. The range is measured along the plane.',
      scene: { course: [{ piece: 'hill', id: 'plane', angle: 20 }], things: [{ id: 'p', is: 'particle', start: { at: 'plane.bottom' }, launch: { speed: 20, angle: 30, to: 'plane' } }], asks: [{ q: 'distance', thing: 'p', at: 'lands', along: 'plane' }, { q: 'time', thing: 'p', at: 'lands' }] } },
  },
  {
    text: 'A spring gun on a table 1 m high has a spring of stiffness 800 N/m compressed by 5 cm. It fires a 20 g ball horizontally off the edge. How far from the table does it land?',
    reply: { restate: 'The spring, k = 800 N/m, is held compressed by 0.05 m at the table edge, 1 m up; let go, it pushes the 0.02 kg ball out horizontally, and the ball falls to the floor. Measured from the foot of the table.',
      scene: { course: [{ piece: 'cliff', height: 1, is: 'table' }, { piece: 'ground', is: 'floor' }], things: [{ id: 'ball', is: 'ball', mass: 0.02, start: { at: 'cliff.edge' }, story: [{ do: 'spring', on: 'gun', compressed: 0.05 }, { do: 'fly' }] }], links: [{ id: 'gun', is: 'spring', k: 800 }], asks: [{ q: 'distance', thing: 'ball', at: 'lands', from: 'cliff.edge', along: 'ground' }] } },
  },
  {
    text: 'A block slides from rest 10 m down a smooth 30° slope and hits a wall at the bottom, e = 0.5. With what speed does it rebound?',
    reply: { restate: 'The block slides from rest down 10 m of a smooth 30° slope into a wall at its foot and bounces back with e = 0.5.',
      scene: { course: [{ piece: 'slope', angle: 30, length: 10 }, { piece: 'box', id: 'wall', is: 'wall', gap: 0, length: 0.3, height: 2 }], things: [{ id: 'block', is: 'block', start: { at: 'slope.top' }, story: [{ do: 'slide', on: 'slope', until: { distance: 10 } }, { do: 'hit', thing: 'wall', e: 0.5 }] }], asks: [{ q: 'speed', thing: 'block', at: 'bounce' }] } },
  },
  {
    text: 'Block A, 2 kg, moving at 6 m/s on a smooth floor, hits block B, 3 kg, at rest 4 m ahead. e = 0.5. Find their speeds after the collision.',
    reply: { restate: 'A (2 kg) slides at 6 m/s on a smooth floor towards B (3 kg) at rest 4 m ahead; they collide with e = 0.5.',
      scene: { course: [{ piece: 'ground' }], things: [{ id: 'A', is: 'block', mass: 2, start: { at: 'ground.start' }, launch: { speed: 6 }, story: [{ do: 'hit', thing: 'B', e: 0.5 }] }, { id: 'B', is: 'block', mass: 3, start: { at: 'ground.start', along: 4 }, story: [{ do: 'wait', until: 'hit', by: 'A' }] }], asks: [{ q: 'speed', thing: 'A', at: 'collision' }, { q: 'speed', thing: 'B', at: 'collision' }] } },
  },
  {
    text: 'A stone is dropped from a bridge 45 m above a river just as a boat moving at 5 m/s passes under it. How far has the boat gone when the stone hits the water?',
    reply: { restate: 'The stone falls from rest 45 m to the water. The boat moves at a steady 5 m/s from under the bridge. Find how far the boat has gone at the moment the stone lands.',
      scene: { course: [{ piece: 'cliff', height: 45, is: 'bridge' }, { piece: 'water', is: 'river' }], things: [{ id: 'stone', is: 'stone', start: { at: 'cliff.edge' } }, { id: 'boat', is: 'boat', start: { at: 'cliff.foot' }, moves: { speed: 5 } }], asks: [{ q: 'time', thing: 'stone', at: 'lands' }, { q: 'distance', thing: 'boat', at: 'lands', of: 'stone', from: 'start' }] } },
  },
  {
    text: 'A ball is dropped from the top of a 56 m tower. How long until it is 1.8 m above the ground, at head height?',
    reply: { restate: 'The ball falls from rest from 56 m. Find the time when it is 1.8 m above the ground.',
      scene: { course: [{ piece: 'cliff', height: 56, is: 'tower' }, { piece: 'ground' }], things: [{ id: 'ball', is: 'ball', start: { at: 'cliff.edge' } }], asks: [{ q: 'time', thing: 'ball', at: { height: 1.8 } }] } },
  },
  {
    text: 'A golf ball is hit at 45° from the ground and just clears a 4 m hedge 20 m away. Find its speed of projection.',
    reply: { restate: 'From ground level at 45°, speed unknown. A hedge 4 m high stands 20 m away and the ball just clears it: that fixes the speed.',
      scene: { course: [{ piece: 'ground', length: 20 }, { piece: 'box', id: 'hedge', is: 'hedge', gap: 0, length: 1, height: 4 }, { piece: 'ground' }], things: [{ id: 'ball', is: 'golf ball', start: { at: 'ground.start' }, launch: { speed: '?', angle: 45 } }], given: [{ thing: 'ball', q: 'clearance', over: 'hedge', value: 0 }], asks: [{ q: 'speed', thing: 'ball' }] } },
  },
  {
    text: 'A cat jumps horizontally from a shelf 1.6 m high onto a table 0.8 m high, 1.2 m away. What speed does it need?',
    reply: { restate: 'The cat leaves the shelf edge horizontally, 1.6 m up, speed unknown. The table top, 0.8 m high, is 1.2 m away: it must be 0.8 m up after going 1.2 m.',
      scene: { course: [{ piece: 'cliff', height: 1.6, is: 'shelf' }, { piece: 'gap', length: 1.2 }, { piece: 'box', is: 'table', gap: 0, height: 0.8 }], things: [{ id: 'cat', is: 'cat', start: { at: 'cliff.edge' }, launch: { speed: '?', angle: 0 } }], given: [{ thing: 'cat', at: { distance: 1.2 }, height: 0.8 }], asks: [{ q: 'speed', thing: 'cat' }] } },
  },
  {
    text: 'A penguin slides from rest down an icy 25° slope 8 m long, then off a 2 m ledge into the sea. How far from the ledge does it splash down?',
    reply: { restate: 'Stage 1: from rest down 8 m of a smooth 25° slope. Stage 2: off the end of it, 2 m above the sea, and through the air into the water. Measured from the foot of the ledge.',
      scene: { course: [{ piece: 'slope', angle: 25, length: 8, is: 'ice' }, { piece: 'cliff', height: 2, is: 'ledge' }, { piece: 'water', is: 'sea' }], things: [{ id: 'penguin', is: 'penguin', start: { at: 'slope.top' } }], asks: [{ q: 'distance', thing: 'penguin', at: 'lands', from: 'cliff.edge', along: 'ground' }] } },
  },
  {
    text: 'A car travelling at 20 m/s brakes uniformly and stops in 5 s. Find the deceleration and the stopping distance.',
    reply: { restate: 'The car slows uniformly from 20 m/s to rest in 5 s; the acceleration is unknown and the 5 s fixes it.',
      scene: { course: [{ piece: 'ground', is: 'road' }], things: [{ id: 'car', is: 'car', moves: { speed: 20, accel: '?', until: 'stops' } }], given: [{ thing: 'car', at: 'stops', time: 5 }], asks: [{ q: 'distance', thing: 'car', at: 'stops' }] } },
  },
  {
    text: 'A zip line is 50 m long and drops 10 m. A rider starts from rest at the top. How fast is she going at the bottom?',
    reply: { restate: 'A smooth straight line 50 m long falling 10 m (so its angle is what those make). From rest at the top to the bottom.',
      scene: { course: [{ piece: 'slope', id: 'zip', length: 50, height: 10, is: 'zip line' }, { piece: 'ground' }], things: [{ id: 'rider', is: 'person', start: { at: 'zip.top' } }], asks: [{ q: 'speed', thing: 'rider', at: 'end' }] } },
  },
  {
    text: 'A ball is thrown straight up at 20 m/s. One second later a second ball is thrown up from the same point at 25 m/s. When and how high do they meet?',
    reply: { restate: 'Ball 1 straight up at 20 m/s from ground level. Ball 2 from the same point 1 s later, straight up at 25 m/s. Find when they are level and the height there.',
      scene: { course: [{ piece: 'ground' }], things: [{ id: 'one', is: 'ball', start: { at: 'ground.start' }, launch: { speed: 20, dir: 'up' } }, { id: 'two', is: 'ball', start: { at: 'ground.start', when: 1 }, launch: { speed: 25, dir: 'up' } }], asks: [{ q: 'time', thing: 'two', at: 'meet', with: 'one', from: 'start' }, { q: 'height', thing: 'two', at: 'meet', with: 'one' }] } },
  },
  {
    text: 'A ball is dropped from a height of 20 m onto the floor and bounces back up to 10 m. Find the coefficient of restitution.',
    reply: { restate: 'The ball falls 20 m from rest, bounces once, and rises to 10 m. The floor’s e is unknown; the 10 m bounce fixes it.',
      scene: { course: [{ piece: 'ground', e: '?' }], things: [{ id: 'ball', is: 'ball', start: { at: 'ground.start', height: 20 } }], asks: [{ q: 'max height', thing: 'ball', afterBounce: 1 }], given: [{ thing: 'ball', 'max height': 10, afterBounce: 1 }] } },
  },
  {
    text: 'A crate is pushed up a 20° slope, leaving the bottom at 6 m/s, and comes to rest 2 m up the slope. Find the coefficient of friction.',
    reply: { restate: 'The crate starts up the slope at 6 m/s and slows to rest after 2 m. The slope’s μ is unknown; stopping after 2 m fixes it.',
      scene: { course: [{ piece: 'hill', angle: 20, mu: '?' }], things: [{ id: 'crate', is: 'crate', start: { at: 'hill.bottom' }, launch: { speed: 6, dir: 'forward' } }], asks: [{ q: 'distance', thing: 'crate', at: 'stops' }], given: [{ thing: 'crate', at: 'stops', distance: 2 }] } },
  },
  {
    text: 'A motorbike leaves a ramp at 25° with a speed of 18 m/s to jump a river 20 m wide. The far bank is 3 m lower than the lip of the ramp. How far past the lip does it land?',
    reply: { restate: 'The bike leaves the lip at 18 m/s, 25° up, crosses the 20 m river and comes down on the far bank, 3 m below the lip.',
      scene: { course: [{ piece: 'ramp', angle: 25 }, { piece: 'gap', is: 'river', length: 20 }, { piece: 'drop', height: 3 }, { piece: 'ground', is: 'bank' }], things: [{ id: 'bike', is: 'motorbike', start: { at: 'ramp.lip' }, launch: { speed: 18, angle: 25 } }], asks: [{ q: 'distance', thing: 'bike', at: 'lands' }] } },
  },
  {
    text: 'A drone flying horizontally at 12 m/s, 50 m above the ground, drops a package. How far ahead of the drop point does it land?',
    reply: { restate: 'The drone flies level at 12 m/s, 50 m up. The package is let go with the drone’s 12 m/s forward and falls to the ground.',
      scene: { course: [{ piece: 'ground' }], things: [{ id: 'drone', is: 'drone', start: { air: 50 }, moves: { speed: 12 } }, { id: 'pkg', is: 'package', start: { in: 'drone', spot: 'window' } }], asks: [{ q: 'distance', thing: 'pkg', at: 'lands', along: 'ground' }] } },
  },
  {
    text: 'A pendulum bob on a 2 m string is pulled aside to 60° from the vertical and let go. Find its speed at the bottom.',
    reply: { restate: 'A bob on a 2 m string, let go from rest at 60° to the vertical; find its speed at the lowest point.',
      scene: { course: [{ piece: 'ground' }], things: [{ id: 'bob', is: 'bob', start: { hangs: 'string' } }], links: [{ id: 'string', is: 'string', length: 2, angle: -60, holds: 'bob', above: 3 }], asks: [{ q: 'speed', thing: 'bob', at: 'bottom' }] } },
  },
];

// the ideas a question can be about: each a pattern on the words
const IDEAS = {
  vehicle: /\b(car|bus|train|lift|elevator|lorry|truck|van|tram|boat|ship|drone|plane|helicopter|balloon|conveyor|moving)\b/i,
  plane: /\b(inclined|incline|plane|to the slope|up the plane|down the plane)\b/i,
  slope: /\b(slope|ramp|hill|incline|ski|slides?|sliding|zip ?line)\b/i,
  spring: /\b(spring|stiffness|n\/m|compress)/i,
  bounce: /\b(bounce|bounces|rebound|restitution|e ?= ?0?\.\d)/i,
  collide: /\b(collide|collision|hits? (a|the) (stationary|block|particle|car)|impact)\b/i,
  sound: /\b(heard|splash|sound|echo)\b/i,
  meet: /\b(meet|meets|catch|catches|overtake|level with|same time|later)\b/i,
  clear: /\b(clear|clears|wall|hedge|net|fence|over the|just)\b/i,
  swing: /\b(pendulum|string|cable|rope|swing|swings|bob)\b/i,
  unknown: /\b(what speed|what angle|find (the )?(speed|angle|height|depth|acceleration|deceleration|coefficient)|how deep|needs?|coefficient|restitution|coeff)\b/i,
  edge: /\b(cliff|ledge|table|shelf|tower|roof|bridge|building|edge|off)\b/i,
  height: /\b(head height|above the ground|metres? up|at a height)\b/i,
  brake: /\b(brake|brakes|braking|decelerat|stops|comes to rest)\b/i,
  units: /\b(mph|km\/h|kmh|ft|feet|cm|km)\b/i,
  gap: /\b(jump|jumps|gap|gorge|ravine|river|canyon|chasm|far (bank|side)|lower than|below the)\b/i,
  // a force in newtons on something that moves along: a scene of its own (F = ma drives it), not a sketch
  driven: /\b(thrust|driving force|engine|tractive|resistance|friction|propell?[eo]r|take ?off|taking off|rocket|lift (cable|of mass)|elevator|kn\b|\d+ ?k?N\b)/i,
  sketch: /\b(pulley|tension|connected|friction force|moment|torque|power|work done|impulse|momentum|equilibrium|circle|orbit|magnetic|electric|charge|field|proton|electron|hit|push(es|ed)?|pull(s|ed)?)\b/i,
};
const STOP = new Set('the a an and of to at in on is it its from with by for as how what when find far long does do are was be into off that this then has have after each up down'.split(' '));
const words = (t) => new Set(String(t).toLowerCase().match(/[a-z]{3,}/g)?.filter((w) => !STOP.has(w)) || []);
const ideas = (t) => new Set(Object.entries(IDEAS).filter(([, re]) => re.test(t)).map(([k]) => k));

/**
 * The examples for one question: those that always come (the language's frame, and a sketch), then the
 * nearest of the rest.
 * @param {string} text
 * @param {{ always: object[], pool: object[], k?: number }} from
 */
export function pick(text, { always, pool, k = 6 }) {
  const qi = ideas(text), qw = words(text);
  const scored = pool.map((e, i) => {
    const ei = ideas(e.text), ew = words(e.text);
    let s = 0;
    for (const x of qi) if (ei.has(x)) s += 3;
    for (const x of qw) if (ew.has(x)) s += 1;
    return { e, s, i };
  }).sort((a, b) => b.s - a.s || a.i - b.i);
  return [...always, ...scored.slice(0, k).map((x) => x.e)];
}
