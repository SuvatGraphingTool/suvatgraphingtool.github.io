// lib-a-04 — written pairs: over-a-pulley, plank-on-two-supports, variable-acceleration, held-in-equilibrium,
// a-direct-collision, driven-at-a-power. Every paper value is worked here from the question's numbers, never read off the engine.
const r = (x, dp = 3) => +x.toFixed(dp);
const rows = [];
const add = (voice, input, scenario, boxes, paper) => rows.push({ input, output: { scenario, boxes }, voice, ...(paper ? { paper } : {}) });
const D = Math.PI / 180, sin = (x) => Math.sin(x * D), cos = (x) => Math.cos(x * D);

/* ── over-a-pulley: (heavier − lighter)g over the total; the rising one carries on up with v² = 2ah ── */
{
  const hang = (M, m, g) => ({ a: (M - m) * g / (M + m), T: 2 * M * m * g / (M + m) });
  let p = hang(0.5, 0.3, 9.8);
  add('exam', 'Edexcel M1. Two particles A and B, of masses 0.5 kg and 0.3 kg, are attached to the ends of a light inextensible string which passes over a smooth fixed pulley. The particles are released from rest with the string taut and the hanging parts vertical. Take g = 9.8. (a) Find the acceleration of A. (b) Find the tension in the string.',
    'over-a-pulley', { mA: 0.5, mB: 0.3, g: 9.8 }, { find: 'T', value: r(p.T), tol: 0.002 });
  p = hang(3, 2, 10);
  add('exam', 'OCR. Particles P and Q, of masses 3 kg and 2 kg, are connected by a light inextensible string passing over a smooth pulley. P is 1.2 m above the floor and Q is on the floor when the system is released from rest. Take g = 10. Find the speed of Q when P hits the floor, and the greatest height of Q above the floor.',
    'over-a-pulley', { mA: 3, mB: 2, h: 1.2, hUp: 0, g: 10 }, { find: 'top', value: r(1.2 + 2 * p.a * 1.2 / 20), tol: 0.002 });
  add('plain', 'A 3 kg block sits on a rough table (μ = 0.2), tied by a string over a pulley at the edge to a hanging 2 kg weight, which is 1.5 m above the floor. Let go from rest: how fast is the block moving when the weight hits the floor? g = 9.8',
    'over-a-pulley', { mA: 3, alphaA: 0, mB: 2, mu: 0.2, h: 1.5, g: 9.8 }, { find: 'v1', value: r(Math.sqrt(2 * ((2 - 0.6) * 9.8 / 5) * 1.5)), tol: 0.002 });
  add('child', 'I tie my 1 kg toy truck on the smooth table to a string that goes over the edge to a 0.5 kg bag hanging down. When I let go, how fast does the truck speed up? Gravity is 10.',
    'over-a-pulley', { mA: 1, alphaA: 0, mB: 0.5, g: 10 }, { find: 'a', value: r(5 / 1.5), tol: 0.002 });
  p = hang(1.5, 1, 9.8);
  add('messy', 'masses 1.5 and 1 kg over smooth pulley released from rest whats the accel and tension g 9.8',
    'over-a-pulley', { mA: 1.5, mB: 1, g: 9.8 }, { find: 'a', value: r(p.a), tol: 0.002 });
  add('esl', 'Two particles of 0.6 kg and 0.4 kg are connected with string over a smooth pulley. The heavy one fall and touch the floor after 0.8 s. Find the height it fall. Use g = 10.',
    'over-a-pulley', { mA: 0.6, mB: 0.4, tFloor: 0.8, g: 10 }, { find: 'h', value: r(0.5 * 2 * 0.64), tol: 0.002 });
  add('teacher', 'Connected particles for my Year 13s: a 4 kg box on a smooth plane at 30° is joined by a string over a smooth pulley at the top to a 3 kg mass hanging freely. Use g = 9.8. Ask for the acceleration and the tension.',
    'over-a-pulley', { mA: 3, mB: 4, alphaB: 30, g: 9.8 }, { find: 'a', value: r((3 * 9.8 - 4 * 9.8 * 0.5) / 7), tol: 0.002 });
  p = hang(5, 3, 9.8);
  add('distractor', 'A builder, standing 2 m from the wall, uses a rope over a smooth pulley 8 m up to lower a 5 kg bucket of sand, balanced by a 3 kg sack on the other end. The system is released from rest. Taking g = 9.8, find the tension in the rope.',
    'over-a-pulley', { mA: 5, mB: 3, g: 9.8 }, { find: 'T', value: r(p.T), tol: 0.002 });
  add('exam', 'AQA. A particle A of mass 2 kg rests on a rough horizontal table. It is attached by a light string, passing over a smooth pulley at the edge of the table, to a particle B of mass 1.5 kg hanging freely. The coefficient of friction between A and the table is 0.25. Using g = 9.8, find the acceleration of the particles.',
    'over-a-pulley', { mA: 2, alphaA: 0, mB: 1.5, mu: 0.25, g: 9.8 }, { find: 'a', value: r((1.5 - 0.5) * 9.8 / 3.5), tol: 0.002 });
  add('exam', 'CAIE. Particles A and B, of masses 1 kg and 1.5 kg, lie on two smooth faces of a wedge inclined at 30° and 50° to the horizontal, connected by a string over a smooth pulley at the top. Find the acceleration of the particles. [Take g = 10.]',
    'over-a-pulley', { mA: 1, mB: 1.5, alphaA: 30, alphaB: 50, g: 10 }, { find: 'a', value: r((1.5 * 10 * sin(50) - 1 * 10 * sin(30)) / 2.5), tol: 0.002 });
}

/* ── plank-on-two-supports: up = down, and moments about A ── */
{
  add('exam', 'Edexcel M1. A uniform plank AB, of length 5 m and mass 30 kg, rests horizontally on two supports at C and D, where AC = 1 m and AD = 4 m. A man of mass 70 kg stands on the plank. The reactions at C and D are equal. Take g = 9.8. (a) Find the reaction at each support. (b) Find the distance of the man from A.',
    'plank-on-two-supports', { L: 5, m: 30, c: 1, d: 4, mp: 70, find: 'p', cond: 'equal', g: 9.8 }, { find: 'R', value: r(100 * 9.8 / 2), tol: 0.002 });
  add('exam', 'OCR. A uniform beam AB of length 6 m and weight 300 N rests on supports at C and D, where AC = 1 m and DB = 1 m. A load of weight 200 N is placed at B. Find the distance from A at which a man of mass 60 kg must stand so that the reaction at C is 400 N. Take g = 9.8.',
    'plank-on-two-supports', { L: 6, W: 300, c: 1, d: 5, w: 200, mp: 60, find: 'p', RC: 400, g: 9.8 }, { find: 'x', value: r((400 * 1 + (1088 - 400) * 5 - 300 * 3 - 200 * 6) / 588), tol: 0.002 });
  add('plain', 'A 4 m plank weighing 120 N rests on two bricks, one under each end. Where must I put a 200 N box so that the brick at the left end pushes up with 220 N?',
    'plank-on-two-supports', { L: 4, W: 120, w: 200, find: 'b', RC: 220 }, { find: 'x', value: r(((320 - 220) * 4 - 120 * 2) / 200), tol: 0.002 });
  add('child', 'My see-saw plank is 3 metres long and weighs 100 newtons. It rests on two blocks, one under the left end and one 2.5 metres from the left end. I weigh 300 newtons. Where do I sit so both blocks push up the same amount?',
    'plank-on-two-supports', { L: 3, W: 100, c: 0, d: 2.5, wp: 300, find: 'p', cond: 'equal' }, { find: 'x', value: r((200 * 2.5 - 150) / 300), tol: 0.002 });
  add('messy', 'uniform plank 5m 50kg on supports at A and 4m from A, man 75kg stands on it, reactions equal, where is he g 9.8',
    'plank-on-two-supports', { L: 5, m: 50, c: 0, d: 4, mp: 75, find: 'p', cond: 'equal', g: 9.8 }, { find: 'x', value: r((612.5 * 4 - 490 * 2.5) / 735), tol: 0.002 });
  add('esl', 'A uniform rod AB of length 4 m and weight 200 N is resting on two supports, one at C with AC = 0.5 m and one at D. The reaction in D is 120 N. Find the distance CD.',
    'plank-on-two-supports', { L: 4, W: 200, c: 0.5, find: 'd', RD: 120 }, { find: 'CD', value: r((400 - 80 * 0.5) / 120 - 0.5), tol: 0.002 });
  add('teacher', 'Moments question for Year 12: a uniform plank AB, 4 m long and weighing 160 N, rests on supports at C and D with AC = 1 m and AD = 2.5 m. A rock is placed at B and the plank is just on the point of tilting about D. Students find the weight of the rock and the reaction at D.',
    'plank-on-two-supports', { L: 4, W: 160, c: 1, d: 2.5, find: 'w', cond: 'tiltD' }, { find: 'x', value: r(160 * 0.5 / 1.5), tol: 0.002 });
  add('distractor', 'A uniform scaffold board, 5 m long, weight 150 N, costing £28, rests on two trestles 0.5 m from each end. A painter of weight 750 N, holding a 2.5 litre tin, stands on it. The reaction at the left trestle is twice the reaction at the right trestle. How far from the left end is the painter?',
    'plank-on-two-supports', { L: 5, W: 150, c: 0.5, d: 4.5, wp: 750, find: 'p', cond: 'ratio', ratio: 2 }, { find: 'x', value: r((600 * 0.5 + 300 * 4.5 - 150 * 2.5) / 750), tol: 0.002 });
  add('exam', 'AQA. A uniform plank AB has weight 100 N. It rests horizontally on two supports, one at A and one at C, where AC = 2.5 m. A particle of weight 30 N is placed at B. The reaction at C is 120 N. Find the length of the plank.',
    'plank-on-two-supports', { W: 100, c: 0, d: 2.5, w: 30, find: 'L', RD: 120 }, { find: 'x', value: r(300 / 80), tol: 0.002 });
  add('exam', 'CAIE. A uniform beam AB of length 4 m and weight 120 N rests on two supports at C and D, where D is 3 m from A. A particle of weight 40 N is attached at B. The support C is placed so that the reaction at D is twice the reaction at C. Find AC.',
    'plank-on-two-supports', { L: 4, W: 120, d: 3, w: 40, find: 'c', cond: 'ratioD', ratio: 2 }, { find: 'x', value: r((400 - (320 / 3) * 3) / (160 / 3)), tol: 0.002 });
}

/* ── variable-acceleration: differentiate the polynomial ── */
{
  add('exam', 'Edexcel. A particle P moves along a straight line. At time t seconds its displacement from O is s m, where s = t³ − 6t² + 9t. (a) Find an expression for the velocity of P. (b) Find the times when P is at instantaneous rest. (c) Find the minimum velocity of P.',
    'variable-acceleration', { kind: 's', c0: 0, c1: 9, c2: -6, c3: 1 }, { find: 'vMin', value: -3 });
  add('messy', 'v = 2t^2 - 8t + 6 find accel at t=3 and when its at rest',
    'variable-acceleration', { kind: 'v', c0: 6, c1: -8, c2: 2, c3: 0, c4: 0, tAsk: 3 }, { find: 'aAsk', value: 4 });
  add('plain', 'A toy car’s position along a track is x = 2t³ − 15t² + 24t metres after t seconds. When is it momentarily stopped?',
    'variable-acceleration', { kind: 's', c0: 0, c1: 24, c2: -15, c3: 2 }, { find: 'restLast', value: 4 });
  add('esl', 'The velocity of a particle is v = 12 − 3t² (m/s). At t = 0 the particle is in O. Find the time when the particle stop instantly, and the velocity at the beginning.',
    'variable-acceleration', { kind: 'v', c0: 12, c1: 0, c2: -3, c3: 0, c4: 0 }, { find: 'vStart', value: 12 });
  add('teacher', 'Calculus in kinematics for my Year 13s: s = t³ − 9t² + 24t + 2. They find v, the two times it is at rest, and its minimum velocity.',
    'variable-acceleration', { kind: 's', c0: 2, c1: 24, c2: -9, c3: 1 }, { find: 'vMin', value: -3 });
  add('exam', 'OCR. A particle moves in a straight line. Its velocity v m s⁻¹ at time t s is given by v = pt + qt², where p and q are constants. When t = 1, v = 5 and when t = 2, v = 6. The particle is at O when t = 0. Find the acceleration when t = 1.',
    'variable-acceleration', { kind: 'v', c0: 0, c3: 0, c4: 0, k1t: 1, k1v: 5, k2t: 2, k2v: 6, tAsk: 1 }, { find: 'aAsk', value: 7 - 4 * 1 });
  add('distractor', 'Exercise 8C, question 11 (published 2017). A particle of mass 0.5 kg moves so that its displacement from O after t seconds is s = t³ − 3t² + 3 metres, for 0 ≤ t ≤ 4. Find its velocity when it leaves its starting point and its minimum velocity.',
    'variable-acceleration', { kind: 's', c0: 3, c1: 0, c2: -3, c3: 1 }, { find: 'vMin', value: -3 });
  add('exam', 'AQA. A particle moves along a straight line so that its displacement s metres from O at time t seconds is s = 2t³ − 9t² + 12t. Find the values of t when the particle is instantaneously at rest.',
    'variable-acceleration', { kind: 's', c0: 0, c1: 12, c2: -9, c3: 2 }, { find: 'restLast', value: 2 });
  add('child', 'My teacher wrote that my robot is s = t³ − 3t metres from the start after t seconds. When does it stop for a moment?',
    'variable-acceleration', { kind: 's', c0: 0, c1: -3, c2: 0, c3: 1 }, { find: 'restLast', value: 1 });
  add('exam', 'CAIE. A particle P moves in a straight line, starting from O. Its velocity at time t s is v = 3t² − 18t + 24 m s⁻¹. Find the minimum velocity of P and the value of t at which P is instantaneously at rest for the second time.',
    'variable-acceleration', { kind: 'v', c0: 24, c1: -18, c2: 3, c3: 0, c4: 0 }, { find: 'restLast', value: 4 });
}

/* ── held-in-equilibrium: resolve both ways (Lami for two strings) ── */
{
  const two = (W, a1, a2) => ({ T1: W * cos(a2) / sin(a1 + a2), T2: W * cos(a1) / sin(a1 + a2) });
  let s = two(50, 40, 40);
  add('exam', 'Edexcel. A particle of weight 50 N hangs in equilibrium, supported by two light strings, each inclined at 40° to the horizontal. Find the tension in each string.',
    'held-in-equilibrium', { mode: 'strings', W: 50, a1: 40, a2: 40 }, { find: 'T1', value: r(s.T1), tol: 0.002 });
  s = two(30, 0, 45);
  add('messy', 'weight 30N held by 2 strings one horizontal one at 45 degrees to horizontal tensions?',
    'held-in-equilibrium', { mode: 'strings', W: 30, a1: 0, a2: 45 }, { find: 'T2', value: r(s.T2), tol: 0.002 });
  s = two(20 * 9.8, 30, 60);
  add('plain', 'A 20 kg hanging basket is held up by two chains, one at 30° to the horizontal and the other at 60°. What is the tension in each chain? Take g = 9.8.',
    'held-in-equilibrium', { mode: 'strings', m: 20, a1: 30, a2: 60, g: 9.8 }, { find: 'T2', value: r(s.T2), tol: 0.002 });
  s = two(10, 50, 50);
  add('child', 'My piñata weighs 10 newtons and hangs from two ropes that both make 50 degrees with the flat ceiling. How hard does each rope pull?',
    'held-in-equilibrium', { mode: 'strings', W: 10, a1: 50, a2: 50 }, { find: 'T1', value: r(s.T1), tol: 0.002 });
  s = two(60, 90 - 20, 90 - 35);
  add('esl', 'A particle of weight 60 N is in equilibrium with two strings. The left string make 20° with the vertical and the right string make 35° with the vertical. Calculate the tensions.',
    'held-in-equilibrium', { mode: 'strings', W: 60, a1: 20, a2: 35, fromVertical: 'yes' }, { find: 'T1', value: r(s.T1), tol: 0.002 });
  add('teacher', 'Friction on a plane, for Year 13: a 3.2 kg particle on a rough plane at 15°, μ = 0.35, held by a force P acting up the line of greatest slope, on the point of moving up. g = 9.8. Find P and the normal reaction.',
    'held-in-equilibrium', { mode: 'plane', m: 3.2, alpha: 15, mu: 0.35, state: 'up', find: 'P', g: 9.8 }, { find: 'P', value: r(3.2 * 9.8 * (sin(15) + 0.35 * cos(15))), tol: 0.002 });
  add('exam', 'OCR. A box of mass 3 kg rests on a rough plane inclined at 25° to the horizontal. It is held in limiting equilibrium, on the point of sliding up the plane, by a horizontal force of P N. The coefficient of friction is 0.3. Taking g = 9.8, find P.',
    'held-in-equilibrium', { mode: 'plane', m: 3, alpha: 25, mu: 0.3, horiz: 'yes', state: 'up', find: 'P', g: 9.8 }, { find: 'P', value: r(3 * 9.8 * (sin(25) + 0.3 * cos(25)) / (cos(25) - 0.3 * sin(25))), tol: 0.002 });
  add('exam', 'AQA. A particle of mass 4 kg is on a rough plane inclined at 30°. A force of 15 N acting up the plane, parallel to the line of greatest slope, keeps the particle on the point of sliding down. Using g = 9.8, find the coefficient of friction.',
    'held-in-equilibrium', { mode: 'plane', m: 4, alpha: 30, P: 15, state: 'down', find: 'mu', g: 9.8 }, { find: 'mu', value: r((4 * 9.8 * 0.5 - 15) / (4 * 9.8 * cos(30)), 4), tol: 0.0005 });
  s = two(48, 30, 30);
  add('distractor', 'A 48 N traffic light hangs above a junction 12 m wide, supported by two cables each at 30° to the horizontal; the lamp has 3 lights of 0.3 m diameter. Find the tension in each cable.',
    'held-in-equilibrium', { mode: 'strings', W: 48, a1: 30, a2: 30 }, { find: 'T1', value: r(s.T1), tol: 0.002 });
  add('exam', 'CAIE. A particle of mass 2 kg on a rough plane inclined at 25° to the horizontal is acted on by a force of P N at 15° above the line of greatest slope. The coefficient of friction is 0.25. The particle is about to move up the plane. Find P. [Take g = 10.]',
    'held-in-equilibrium', { mode: 'plane', m: 2, alpha: 25, mu: 0.25, theta: 15, state: 'up', find: 'P', g: 10 }, { find: 'P', value: r(20 * (sin(25) + 0.25 * cos(25)) / (cos(15) + 0.25 * sin(15))), tol: 0.002 });
}

/* ── a-direct-collision: momentum, and Newton's law of restitution ── */
{
  add('exam', 'Edexcel M1. Particle A of mass 2 kg moving at 6 m s⁻¹ collides directly with particle B of mass 3 kg moving at 1 m s⁻¹ in the same direction. After the collision A moves at 2 m s⁻¹ in its original direction. (a) Find the speed of B after the collision. (b) Find the magnitude of the impulse exerted on B.',
    'a-direct-collision', { mA: 2, mB: 3, uA: 6, uB: 1, vA: 2 }, { find: 'vB', value: r((12 + 3 - 4) / 3), tol: 0.002 });
  add('child', 'My toy train (2 kg) rolls at 3 metres a second into my brother’s train (1 kg) which is not moving, and they hook together. How fast do they go?',
    'a-direct-collision', { mA: 2, mB: 1, uA: 3, uB: 0, coalesce: 'yes' }, { find: 'vB', value: 2 });
  add('messy', 'trolley 4kg at 5ms hits 6kg one coming the other way at 2 ms they stick together, speed after?',
    'a-direct-collision', { mA: 4, mB: 6, uA: 5, uB: -2, coalesce: 'yes' }, { find: 'vB', value: r((20 - 12) / 10), tol: 0.002 });
  add('plain', 'A 1200 kg car at 15 m/s rear-ends a 900 kg car at 5 m/s. Straight after, the first car is doing 9 m/s. How fast is the second car going?',
    'a-direct-collision', { mA: 1200, mB: 900, uA: 15, uB: 5, vA: 9 }, { find: 'vB', value: r((18000 + 4500 - 10800) / 900), tol: 0.002 });
  add('esl', 'Two spheres A (2 kg) and B (3 kg) move one against the other, A with 5 m/s and B with 2 m/s. The coefficient of restitution is 0.5. Find the velocities after the impact.',
    'a-direct-collision', { mA: 2, mB: 3, uA: 5, uB: -2, e: 0.5 }, { find: 'vB', value: 2.2 });
  add('teacher', 'Momentum task for Year 12: a 2000 kg truck at 12 m/s runs into a 3000 kg truck moving at 6 m/s the same way; afterwards the first truck moves at 6 m/s and is then braked by a constant 800 N. They find the second truck’s speed and how far the first goes while braking.',
    'a-direct-collision', { mA: 2000, mB: 3000, uA: 12, uB: 6, vA: 6, brake: 800, brakeOn: 'A' }, { find: 'brakeS', value: r(2000 * 36 / (2 * 800)), tol: 0.002 });
  add('distractor', 'On a 30 m bowling green, a 1.5 kg bowl, one of 4 in the set, rolls at 2 m/s into a stationary 0.5 kg jack. After the impact the bowl moves at 1.2 m/s in the same direction. Find the speed of the jack.',
    'a-direct-collision', { mA: 1.5, mB: 0.5, uA: 2, uB: 0, vA: 1.2 }, { find: 'vB', value: r(1.5 * 0.8 / 0.5), tol: 0.002 });
  add('exam', 'OCR. Two particles P and Q of masses 0.2 kg and 0.1 kg are on a smooth horizontal surface. P moves at 4 m s⁻¹ towards Q, which is at rest. After they collide P moves at 1.5 m s⁻¹ in its original direction. Find the speed of Q and the impulse on Q in the collision.',
    'a-direct-collision', { mA: 0.2, mB: 0.1, uA: 4, uB: 0, vA: 1.5 }, { find: 'I', value: r(0.1 * (0.8 - 0.3) / 0.1), tol: 0.002 });
  add('exam', 'AQA. A ball A of mass 0.5 kg moving at 4 m s⁻¹ collides directly with a ball B of mass 0.3 kg at rest. The coefficient of restitution is 0.6. Find the speed of B after the collision.',
    'a-direct-collision', { mA: 0.5, mB: 0.3, uA: 4, uB: 0, e: 0.6 }, { find: 'vB', value: r((2 + 0.5 * 2.4) / 0.8), tol: 0.002 });
  add('exam', 'CAIE. A railway truck of mass 8000 kg moving at 3 m s⁻¹ collides with a stationary truck of mass 4000 kg and they couple together. Find their common speed.',
    'a-direct-collision', { mA: 8000, mB: 4000, uA: 3, uB: 0, coalesce: 'yes' }, { find: 'vB', value: 2 });
}

/* ── driven-at-a-power: P = Fv, and F − R − mg sin α = ma ── */
{
  add('exam', 'Edexcel M2. A car of mass 1200 kg moves along a straight horizontal road against a constant resistance of 800 N. The engine works at 32 kW. Find the steady speed of the car.',
    'driven-at-a-power', { m: 1200, R: 800, PkW: 32, find: 'v' }, { find: 'v', value: 40 });
  add('messy', 'car 1000 kg, 24 kW engine, resistance 600N, top speed on the flat?',
    'driven-at-a-power', { m: 1000, R: 600, PkW: 24, find: 'v' }, { find: 'v', value: 40 });
  add('plain', 'A 1500 kg van drives up a hill with sin α = 1/20, against 900 N of resistance, at a steady 15 m/s. What power is the engine putting out, in kW? Use g = 9.8.',
    'driven-at-a-power', { m: 1500, R: 900, v: 15, sinA: 0.05, dir: 'up', find: 'P', g: 9.8 }, { find: 'PkW', value: r((900 + 1500 * 9.8 * 0.05) * 15 / 1000), tol: 0.002 });
  add('esl', 'A lorry of mass 5000 kg is going on horizontal road with power 60 kW. When its speed is 20 m/s the acceleration is 0.2 m/s². Find the resistance to the motion.',
    'driven-at-a-power', { m: 5000, PkW: 60, v: 20, a: 0.2, find: 'R' }, { find: 'R', value: 3000 - 1000 });
  add('teacher', 'Power question for Year 13: a 1100 kg car climbs a hill at sin α = 0.08 against 700 N, engine at 45 kW, g = 10. They find the steady speed.',
    'driven-at-a-power', { m: 1100, R: 700, PkW: 45, sinA: 0.08, dir: 'up', find: 'v', g: 10 }, { find: 'v', value: r(45000 / (700 + 880)), tol: 0.002 });
  add('child', 'My dad’s car is 1200 kg and its engine gives 40 kilowatts and the air and road push back with 1000 newtons. On a flat road, what is the fastest it can go?',
    'driven-at-a-power', { m: 1200, R: 1000, PkW: 40, find: 'v' }, { find: 'v', value: 40 });
  add('distractor', 'A 1400 kg hatchback with 5 seats and a 50-litre tank travels on a level motorway at a constant 30 m/s with the engine working at 27 kW. Find the resistance to motion.',
    'driven-at-a-power', { m: 1400, PkW: 27, v: 30, find: 'R' }, { find: 'R', value: 900 });
  add('exam', 'OCR. A cyclist and her bicycle have total mass 80 kg. She rides up a slope inclined at 3° to the horizontal against a resistance of 20 N, working at 300 W. Taking g = 9.8, find her maximum steady speed.',
    'driven-at-a-power', { m: 80, R: 20, PkW: 0.3, alpha: 3, dir: 'up', find: 'v', g: 9.8 }, { find: 'v', value: r(300 / (20 + 80 * 9.8 * sin(3))), tol: 0.002 });
  add('exam', 'AQA. A car of mass 900 kg travels along a horizontal road with its engine working at 18 kW. The resistance to motion is 500 N. Find the acceleration of the car when its speed is 20 m s⁻¹.',
    'driven-at-a-power', { m: 900, PkW: 18, R: 500, v: 20, find: 'a' }, { find: 'a', value: r((900 - 500) / 900), tol: 0.002 });
  add('exam', 'CAIE. A lorry of mass 2500 kg climbs a hill inclined at 2° against a resistance of 900 N at a constant 25 m s⁻¹. Find the power of the engine in kW. [Take g = 10.]',
    'driven-at-a-power', { m: 2500, R: 900, v: 25, alpha: 2, dir: 'up', find: 'P', g: 10 }, { find: 'PkW', value: r((900 + 25000 * sin(2)) * 25 / 1000), tol: 0.002 });
}

for (const x of rows) console.log(JSON.stringify(x));
