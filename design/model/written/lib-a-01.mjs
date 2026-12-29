// lib-a-01 — written pairs: pair-vertical, journey-stages, two-on-a-road, vectors-ij, over-the-wall, bounce.
// Every paper value is worked here from the question's own numbers by a textbook formula, never read off the engine.
// node design/model/written/lib-a-01.mjs | node tools/recipe-dataset.mjs check
const r = (x, dp = 3) => +x.toFixed(dp);
const rows = [];
const add = (voice, input, scenario, boxes, paper) => rows.push({ input, output: { scenario, boxes }, voice, ...(paper ? { paper } : {}) });

/* ── pair-vertical: up positive; meet where the heights are equal (the squares cancel, so it is linear in t) ── */
function meet(A, B, g) {
  const y = (P, t) => { const s = t - (P.t0 || 0); return P.h + P.u * s - 0.5 * g * s * s; };
  const t0 = Math.max(A.t0 || 0, B.t0 || 0), d0 = y(A, t0) - y(B, t0), d1 = y(A, t0 + 1) - y(B, t0 + 1);
  const t = t0 - d0 / (d1 - d0);
  return { t, x: y(A, t), dv: Math.abs(Math.abs(A.u - g * (t - (A.t0 || 0))) - Math.abs(B.u - g * (t - (B.t0 || 0)))) };
}
{
  let m = meet({ h: 0, u: 24.5 }, { h: 49, u: 0 }, 9.8);
  add('exam', 'Edexcel M1. A ball P is projected vertically upwards from the ground with speed 24.5 m s⁻¹. At the same instant a second ball Q is released from rest at a point 49 m vertically above P. The balls move freely under gravity. Take g = 9.8 m s⁻². (a) Find the time at which the balls collide. (b) Find the height above the ground at which they collide.',
    'pair-vertical', { 'A.h': 0, 'A.u': 24.5, 'B.h': 49, 'B.u': 0, g: 9.8 }, { find: 'meet.x', value: r(m.x), tol: 0.01 });
  m = meet({ h: 0, u: 15 }, { h: 30, u: 0 }, 10);
  add('messy', 'stone thrown up 15 ms from the ground and another one dropped from 30m right above it same time when n where do they hit g=10',
    'pair-vertical', { 'A.h': 0, 'A.u': 15, 'B.h': 30, 'B.u': 0, g: 10 }, { find: 'meet.t', value: r(m.t) });
  m = meet({ h: 0, u: 8 }, { h: 2, u: 0 }, 10);
  add('child', 'I throw my bouncy ball straight up from the floor at 8 metres a second and at the very same time my brother lets go of his ball 2 metres right above mine. Where do they bump into each other? My teacher says gravity is 10.',
    'pair-vertical', { 'A.h': 0, 'A.u': 8, 'B.h': 2, 'B.u': 0, g: 10 }, { find: 'meet.x', value: r(m.x), tol: 0.001 });
  m = meet({ h: 0, u: 30 }, { h: 100, u: -5, t0: 2 }, 9.8);
  add('teacher', 'Set my Year 12s a collision question: particle A is thrown vertically upwards from the ground at 30 m/s. Two seconds later particle B is thrown vertically downwards at 5 m/s from a point 100 m directly above A’s starting point. Use g = 9.8. They should find when and where the two collide.',
    'pair-vertical', { 'A.h': 0, 'A.u': 30, 'B.h': 100, 'B.u': -5, 'B.t0': 2, g: 9.8 }, { find: 'meet.t', value: r(m.t), tol: 0.002 });
  m = meet({ h: 60, u: -10 }, { h: 0, u: 20 }, 9.8);
  add('esl', 'One ball is throw downward with 10 m/s from the height 60 m, and in same moment other ball is throw upward from the ground below it with 20 m/s. Take g is 9.8. In which height they are meeting?',
    'pair-vertical', { 'A.h': 60, 'A.u': -10, 'B.h': 0, 'B.u': 20, g: 9.8 }, { find: 'meet.x', value: r(m.x), tol: 0.001 });
  m = meet({ h: 0, u: 21 }, { h: 0, u: 28, t0: 1.5 }, 9.8);
  add('distractor', 'Worksheet 7, question 4 (set 3 March). A ball A of mass 0.25 kg is projected vertically upwards from a point O on the ground at 21 m s⁻¹. 1.5 s later a ball B of mass 0.4 kg is projected vertically upwards from O at 28 m s⁻¹. Taking g = 9.8, find how long after A is projected the two balls are at the same height.',
    'pair-vertical', { 'A.h': 0, 'A.u': 21, 'B.h': 0, 'B.u': 28, 'B.t0': 1.5, g: 9.8 }, { find: 'meet.t', value: r(m.t), tol: 0.002 });
  m = meet({ h: 50, u: 0 }, { h: 0, u: 25 }, 10);
  add('exam', 'OCR. Particle A is released from rest at a point 50 m above horizontal ground. At the same instant particle B is projected vertically upwards from the point of the ground directly below A, with speed 25 m s⁻¹. Take g = 10. (i) Show that the particles collide 2 s after they are set in motion. (ii) Find the difference between their speeds at the instant they collide.',
    'pair-vertical', { 'A.h': 50, 'A.u': 0, 'B.h': 0, 'B.u': 25, g: 10 }, { find: 'extras.dSpeed.value', value: r(m.dv), tol: 0.001 });
  m = meet({ h: 20, u: 0 }, { h: 0, u: 10, t0: 1 }, 9.8);
  add('plain', 'If I let go of a stone 20 m up and my friend directly underneath throws another one straight up at 10 m/s a second after I let go, at what height do they pass each other? Use g = 9.8.',
    'pair-vertical', { 'A.h': 20, 'A.u': 0, 'B.h': 0, 'B.u': 10, 'B.t0': 1, g: 9.8 }, { find: 'meet.x', value: r(m.x), tol: 0.002 });
  m = meet({ h: 0, u: 30 }, { h: 0, u: 25, t0: 2 }, 10);
  add('exam', 'CAIE 9709. A particle P is projected vertically upwards from a point O with speed 30 m s⁻¹. Two seconds later a particle Q is projected vertically upwards from O with speed 25 m s⁻¹. Find the time after P is projected at which the particles collide, and the height of the collision above O. [Take g = 10.]',
    'pair-vertical', { 'A.h': 0, 'A.u': 30, 'B.h': 0, 'B.u': 25, 'B.t0': 2, g: 10 }, { find: 'meet.t', value: r(m.t), tol: 0.002 });
  m = meet({ h: 45, u: 0 }, { h: 0, u: 15 }, 9.8);
  add('exam', 'WJEC. A stone A is released from rest at a height of 45 m above level ground. At the same instant a stone B is projected vertically upwards with speed 15 m s⁻¹ from the point on the ground vertically below A. Taking g = 9.8 m s⁻², find the height above the ground at which the stones collide.',
    'pair-vertical', { 'A.h': 45, 'A.u': 0, 'B.h': 0, 'B.u': 15, g: 9.8 }, { find: 'meet.x', value: r(m.x), tol: 0.001 });
}

/* ── journey-stages ── */
add('exam', 'AQA. A train starts from rest at a station and accelerates uniformly to a speed of 30 m s⁻¹ in 60 seconds. It travels at this speed for 4 minutes and then decelerates uniformly to rest at the next station in 90 seconds. (a) Sketch a speed–time graph for the journey. (b) Find the distance between the two stations.',
  'journey-stages', { n: 3, u: 0, k1: 'up', v1: 30, t1: 60, k2: 'hold', t2: 240, k3: 'down', v3: 0, t3: 90, who: 'train' }, { find: 'J.D', value: 0.5 * 30 * 60 + 30 * 240 + 0.5 * 30 * 90 });
add('messy', 'car goes from 0 to 72 kmh in 10 secs then stays at that for half a minute then brakes and stops in 4 s how far did it go altogether',
  'journey-stages', { n: 3, u: 0, k1: 'up', v1: 20, t1: 10, k2: 'hold', t2: 30, k3: 'down', v3: 0, t3: 4, who: 'car' }, { find: 'J.D', value: 0.5 * 20 * 10 + 20 * 30 + 0.5 * 20 * 4 });
add('child', 'My toy train starts still and speeds up to 2 metres a second in 4 seconds, then goes steady for 10 seconds, then stops in 2 seconds. How far did it go?',
  'journey-stages', { n: 3, u: 0, k1: 'up', v1: 2, t1: 4, k2: 'hold', t2: 10, k3: 'down', v3: 0, t3: 2, who: 'train' }, { find: 'J.D', value: 4 + 20 + 2 });
{ // 4 → 10 at 0.5 (12 s, 84 m); 10 → 0 at 1 (10 s, 50 m); the rest of 300 m held at 10
  add('teacher', 'Question for my Year 12 class: a cyclist passes A at 4 m/s and accelerates uniformly at 0.5 m/s² to 10 m/s. She keeps this speed for a while, then decelerates uniformly at 1 m/s² and stops at B. AB is 300 m. Ask them for the time she spends at constant speed.',
    'journey-stages', { n: 3, u: 4, k1: 'up', v1: 10, a1: 0.5, k2: 'hold', k3: 'down', v3: 0, a3: 1, D: 300, who: 'cyclist' }, { find: 'J.tHold', value: (300 - (4 + 10) / 2 * 12 - 50) / 10 });
}
add('esl', 'A runner start from rest and accelerate during 5 s until the speed 8 m/s, after he keep this speed, then he decelerate in 4 s until he stop. The total time is 45 s. Find please the total distance.',
  'journey-stages', { n: 3, u: 0, k1: 'up', v1: 8, t1: 5, k2: 'hold', k3: 'down', v3: 0, t3: 4, T: 45, who: 'runner' }, { find: 'J.D', value: 0.5 * 8 * 5 + 8 * 36 + 0.5 * 8 * 4 });
add('exam', 'Edexcel. A car passes a point P travelling at 15 m s⁻¹ and keeps this speed for 20 s. It then decelerates uniformly at 0.5 m s⁻² until its speed is 5 m s⁻¹, and then travels at 5 m s⁻¹ until it reaches Q. The distance PQ is 1000 m. (a) Sketch a speed–time graph. (b) Find the total time taken to travel from P to Q.',
  'journey-stages', { n: 3, u: 15, k1: 'hold', t1: 20, k2: 'down', v2: 5, a2: 0.5, k3: 'hold', D: 1000, who: 'car' }, { find: 'J.T', value: 20 + 20 + (1000 - 300 - 200) / 5 });
add('distractor', 'At 7:45 am a 1200 kg lorry carrying 18 pallets leaves the depot from rest. It accelerates at 0.8 m/s² for 25 s, then travels at constant speed for 2 minutes, then decelerates at 1 m/s² until it stops at the first of its 6 drops. How far is the first drop from the depot?',
  'journey-stages', { n: 3, u: 0, k1: 'up', a1: 0.8, t1: 25, k2: 'hold', t2: 120, k3: 'down', v3: 0, a3: 1, who: 'car' }, { find: 'J.D', value: 0.5 * 20 * 25 + 20 * 120 + 0.5 * 20 * 20 });
add('plain', 'An underground train leaves a station, accelerates at 1.25 m/s² up to 25 m/s, cruises, and then brakes at 1 m/s² to stop at the next station 2 km away. How long does the trip take?',
  'journey-stages', { n: 3, u: 0, k1: 'up', v1: 25, a1: 1.25, k2: 'hold', k3: 'down', v3: 0, a3: 1, D: 2000, who: 'train' }, { find: 'J.T', value: 20 + 25 + (2000 - 250 - 312.5) / 25 });
add('exam', 'OCR. A car starts from rest and accelerates uniformly to 12 m s⁻¹ in 8 s. It travels at 12 m s⁻¹ for 30 s, then decelerates uniformly to 6 m s⁻¹ in 6 s, and then travels at 6 m s⁻¹ for a further 20 s. Find the distance the car travels in the first 20 s.',
  'journey-stages', { n: 4, u: 0, k1: 'up', v1: 12, t1: 8, k2: 'hold', t2: 30, k3: 'down', v3: 6, t3: 6, k4: 'hold', t4: 20, 'at.t': 20, who: 'car' }, { find: 'f.answers.0.s', value: 0.5 * 12 * 8 + 12 * 12 });
add('exam', 'AQA AS. A motorcyclist starts from rest, accelerates uniformly for 12 seconds and then decelerates uniformly for 8 seconds, coming to rest. The total distance travelled is 200 metres. Find the greatest speed of the motorcyclist.',
  'journey-stages', { n: 2, u: 0, k1: 'up', t1: 12, k2: 'down', v2: 0, t2: 8, D: 200, who: 'motorcycle' }, { find: 'J.V', value: 2 * 200 / 20 });

/* ── two-on-a-road ── */
add('exam', 'Edexcel M1. A car A passes a set of traffic lights at a constant speed of 14 m s⁻¹. At the instant A passes the lights, a motorcycle B, at rest at the lights, sets off in the same direction with constant acceleration 2 m s⁻². Find the time taken for B to draw level with A.',
  'two-on-a-road', { 'A.u': 14, 'A.fig': 'car', 'B.u': 0, 'B.a': 2, 'B.fig': 'motorcycle', where: 'lights' }, { find: 'events.overtake.t', value: 14 });
add('messy', 'lorry doing 15 ms steady, car 10 secs later starts from stop and goes 3 m/s2 up to 30 m/s then stays, when does the car catch the lorry',
  'two-on-a-road', { 'A.u': 15, 'A.fig': 'lorry', 'B.t0': 10, 'B.u': 0, 'B.a': 3, 'B.V': 30, 'B.fig': 'car' }, { find: 'events.overtake.t', value: 30 });
add('child', 'Me and my friend have a race. I run at 5 metres every second the whole time. My friend starts 2 seconds after me, from standing still, and gets 2 metres a second faster every second. When does my friend catch me?',
  'two-on-a-road', { 'A.u': 5, 'A.fig': 'runner', 'B.t0': 2, 'B.u': 0, 'B.a': 2, 'B.fig': 'runner' }, { find: 'events.overtake.t', value: r((9 + Math.sqrt(65)) / 2) });
add('plain', 'A car doing 25 m/s brakes evenly to a stop in 10 seconds. Just as it starts braking, a cyclist doing a steady 5 m/s rides past it. How long until the cyclist is level with the car again?',
  'two-on-a-road', { 'A.u': 25, 'A.V': 0, 'A.tau': 10, 'A.fig': 'car', 'B.u': 5, 'B.fig': 'cyclist' }, { find: 'events.overtake.t', value: 125 / 5 });
add('esl', 'Car A start from rest with acceleration 2 m/s² until speed 16 m/s and after it go constant. Car B start 4 s later also from rest, it accelerate with a and it catch A at 256 m from the start. Find a.',
  'two-on-a-road', { 'A.u': 0, 'A.a': 2, 'A.V': 16, 'B.t0': 4, 'B.u': 0, find: 'B.a', line: 256 }, { find: 'found.value', value: 2 * 256 / 16 ** 2 });
add('distractor', 'At 09:00 a car P of mass 1.2 tonnes passes a junction at 30 m s⁻¹ and decelerates uniformly at 0.5 m s⁻² until its speed is 20 m s⁻¹, which it then keeps. At the same instant a van Q, carrying 4 passengers, passes the junction in the next lane at a constant 24 m s⁻¹. Find the time at which Q overtakes P.',
  'two-on-a-road', { 'A.u': 30, 'A.a': -0.5, 'A.V': 20, 'B.u': 24 }, { find: 'events.overtake.t', value: 25 });
add('plain', 'A bus is 50 m ahead of me, going a steady 8 m/s. I am in a car doing 4 m/s and I speed up at 1 m/s². How long until I am level with the bus?',
  'two-on-a-road', { 'A.x0': 50, 'A.u': 8, 'B.u': 4, 'B.a': 1 }, { find: 'events.overtake.t', value: r(4 + Math.sqrt(116)) });
add('exam', 'OCR A. Car A starts from rest and accelerates at 1.2 m s⁻² until it reaches 18 m s⁻¹, and then travels at that speed. At the moment A starts, car B passes it travelling at a constant 12 m s⁻¹. Find the distance from the start at which A overtakes B.',
  'two-on-a-road', { 'A.u': 0, 'A.a': 1.2, 'A.V': 18, 'B.u': 12 }, { find: 'events.overtake.x', value: 270 });
add('teacher', 'Write me a train question on two parallel tracks for Year 13: train A passes a signal at a constant 20 m/s. At that instant train B starts from rest at the signal and accelerates at 0.5 m/s² up to 25 m/s, then holds that speed. Students find when B overtakes A.',
  'two-on-a-road', { 'A.u': 20, 'B.u': 0, 'B.a': 0.5, 'B.V': 25, where: 'rail' }, { find: 'events.overtake.t', value: 125 });
add('exam', 'WJEC. A motorcyclist M, at rest at the start of a straight road, sets off with constant acceleration 1.5 m s⁻² for 12 s and then travels at constant speed. Eight seconds after M sets off, a car C starts from rest at the same point and accelerates at 2.5 m s⁻². Find how long C takes, from when it sets off, to draw level with M.',
  'two-on-a-road', { 'A.u': 0, 'A.a': 1.5, 'A.tau': 12, 'A.fig': 'motorcycle', 'B.t0': 8, 'B.u': 0, 'B.a': 2.5, 'B.fig': 'car' },
  // M: 108 m at 12 s, then 18 m/s. C (τ = t − 8): 1.25τ² = 108 + 18(τ − 4) → 1.25τ² − 18τ − 36 = 0
  { find: 'meet.sinceLater', value: r((18 + Math.sqrt(324 + 180)) / 2.5) });

/* ── vectors-ij ── */
add('exam', 'Edexcel. A particle P moves with constant acceleration (2i − 3j) m s⁻². At time t = 0, P has velocity (−4i + 9j) m s⁻¹. Find the value of t when P is moving due east.',
  'vectors-ij', { 'u.x': -4, 'u.y': 9, 'a.x': 2, 'a.y': -3, 'at.moving': 'E' }, { find: 'answers.moving.t', value: 3 });
add('messy', 'particle starts at origin velocity 6i+2j accel -i + 0.5j when is it moving north',
  'vectors-ij', { 'r0.x': 0, 'r0.y': 0, 'u.x': 6, 'u.y': 2, 'a.x': -1, 'a.y': 0.5, 'at.moving': 'N' }, { find: 'answers.moving.t', value: 6 });
add('plain', 'An object starts with velocity (3i − 2j) m/s and has a constant acceleration of (0.5i + j) m/s². How fast is it going after 4 seconds?',
  'vectors-ij', { 'u.x': 3, 'u.y': -2, 'a.x': 0.5, 'a.y': 1, 'at.t': 4 }, { find: 'answers.t.speed', value: r(Math.sqrt(29)) });
add('exam', 'CAIE. A particle starts at the point with position vector (−8i) m relative to O, with velocity (2i + 3j) m s⁻¹ and constant acceleration (i − 0.2j) m s⁻². Find the time at which the particle is due north of O.',
  'vectors-ij', { 'r0.x': -8, 'r0.y': 0, 'u.x': 2, 'u.y': 3, 'a.x': 1, 'a.y': -0.2, 'at.due': 'N' }, { find: 'answers.due.t', value: r(-2 + Math.sqrt(20)) });
add('child', 'My robot car on the playground is going 4 metres a second to the east, and a fan blows it north so it gets 2 metres a second faster northwards every second (it isn’t going north at the start). How fast is it going after 3 seconds?',
  'vectors-ij', { 'u.x': 4, 'u.y': 0, 'a.x': 0, 'a.y': 2, 'at.t': 3 }, { find: 'answers.t.speed', value: r(Math.sqrt(52)) });
add('teacher', 'I want a vectors question for my class: a particle at O has velocity (2i + j) m/s and constant acceleration i m/s². They should find when its x-coordinate is 20 m.',
  'vectors-ij', { 'r0.x': 0, 'r0.y': 0, 'u.x': 2, 'u.y': 1, 'a.x': 1, 'a.y': 0, 'at.x': 20 }, { find: 'answers.0.t', value: r(-2 + Math.sqrt(44)) });
add('esl', 'A particle have initial velocity (2i + j) m/s and constant acceleration (−i + 0.5j) m/s². In what time it move in the direction north-west, and which is its speed in this moment?',
  'vectors-ij', { 'u.x': 2, 'u.y': 1, 'a.x': -1, 'a.y': 0.5, 'at.moving': 'NW' }, { find: 'answers.moving.speed', value: r(4 * Math.SQRT2) });
add('distractor', 'A particle of mass 3 kg, in question 6 of exercise 2B, has velocity 10i m s⁻¹ at t = 0 and moves with constant acceleration (−2i + 1.5j) m s⁻². Find the time when the particle is moving parallel to j.',
  'vectors-ij', { 'u.x': 10, 'u.y': 0, 'a.x': -2, 'a.y': 1.5, 'par.x': 0, 'par.y': 1 }, { find: 'answers.0.t', value: 5 });
add('exam', 'OCR. A particle P is at the origin O at t = 0 with velocity (−2i + 4j) m s⁻¹, and moves with constant acceleration (0.4i − 0.5j) m s⁻². (i) Find the value of t when P is due east of O. (ii) Find the speed of P at the instant it is moving south-east.',
  'vectors-ij', { 'r0.x': 0, 'r0.y': 0, 'u.x': -2, 'u.y': 4, 'a.x': 0.4, 'a.y': -0.5, 'at.due': 'E', 'at.moving': 'SE' }, { find: 'answers.due.t', value: 16 });
add('exam', 'AQA. A particle starts at the point (2i + 2j) m with velocity (i − 3j) m s⁻¹ and has constant acceleration (0.5i + j) m s⁻². Find the distance of the particle from the origin at the instant it is moving due east.',
  'vectors-ij', { 'r0.x': 2, 'r0.y': 2, 'u.x': 1, 'u.y': -3, 'a.x': 0.5, 'a.y': 1, 'at.moving': 'E' }, { find: 'answers.moving.dist', value: r(Math.hypot(2 + 3 + 0.25 * 9, 2 - 9 + 4.5)) });

/* ── over-the-wall ── */
const at = (u, th, d, h0, g) => { const c = Math.cos(th * Math.PI / 180), s = Math.sin(th * Math.PI / 180), t = d / (u * c); return { t, y: h0 + u * s * t - 0.5 * g * t * t, v: Math.hypot(u * c, u * s - g * t) }; };
add('exam', 'Edexcel. A ball is kicked from a point O on horizontal ground with speed 20 m s⁻¹ at 35° above the horizontal, towards a vertical wall 3 m high and 25 m from O. Taking g = 9.8, find by how much the ball clears the wall.',
  'over-the-wall', { h0: 0, u: 20, theta: 35, d: 25, H: 3, kind: 'wall', g: 9.8 }, { find: 'shown.at.clear', value: r(at(20, 35, 25, 0, 9.8).y - 3), tol: 0.002 });
add('plain', 'A tennis player hits the ball horizontally at 25 m/s from 2.5 m above the court. The net is 11.9 m away and 0.91 m high. Does it clear the net, and by how much? g = 9.81.',
  'over-the-wall', { h0: 2.5, u: 25, theta: 0, d: 11.9, H: 0.91, kind: 'net', g: 9.81 }, { find: 'shown.at.clear', value: r(at(25, 0, 11.9, 2.5, 9.81).y - 0.91), tol: 0.002 });
add('exam', 'OCR. A particle is projected from O with speed 20 m s⁻¹ and passes through the point which is 30 m horizontally from O and 5 m above it. Taking g = 10, find the two possible angles of projection.',
  'over-the-wall', { u: 20, d: 30, H: 5, kind: 'point', find: 'theta', g: 10 });
add('messy', 'kick ball 15 m/s at 50 degrees, tree 12 m away is 6m tall, how high is the ball when it gets to the tree g 9.81',
  'over-the-wall', { h0: 0, u: 15, theta: 50, d: 12, H: 6, kind: 'tree', g: 9.81 }, { find: 'shown.at.y', value: r(at(15, 50, 12, 0, 9.81).y), tol: 0.002 });
add('child', 'I kick my football at 10 metres a second at 45 degrees towards the garden fence which is 6 metres away and 1.5 metres tall. Does it go over? Gravity is 10.',
  'over-the-wall', { h0: 0, u: 10, theta: 45, d: 6, H: 1.5, kind: 'fence', g: 10 }, { find: 'shown.at.clear', value: r(at(10, 45, 6, 0, 10).y - 1.5), tol: 0.002 });
add('esl', 'A ball is throw with 16 m/s with angle 45° from the ground to a vertical rock face which is 18 m far. With g = 9.81, how fast is the ball when it arrive to the face?',
  'over-the-wall', { u: 16, theta: 45, d: 18, kind: 'face', g: 9.81 }, { find: 'shown.at.speed', value: r(at(16, 45, 18, 0, 9.81).v), tol: 0.002 });
add('teacher', 'Make me a question for Year 13: a ball projected at 30° above the horizontal must pass through a point 20 m away horizontally and 4 m higher than the launch point. They find the speed of projection. Use g = 9.8.',
  'over-the-wall', { u: undefined, theta: 30, d: 20, H: 4, kind: 'point', find: 'u', g: 9.8 },
  { find: 'flights.0.u', value: r(Math.sqrt(9.8 * 400 / (2 * 0.75 * (20 * Math.tan(Math.PI / 6) - 4)))), tol: 0.002 });
add('exam', 'CAIE. A small ball is projected from ground level with speed 16 m s⁻¹ at an angle of 60° above the horizontal towards a fence 10 m away. Find the time taken for the ball to reach the fence and its height above the ground at that instant. [Take g = 10.]',
  'over-the-wall', { h0: 0, u: 16, theta: 60, d: 10, kind: 'fence', g: 10 }, { find: 'shown.at.t', value: r(10 / 8, 4) });
add('distractor', 'In the 82nd minute a 450 g football is kicked from the ground at 24 m/s at 28° above the horizontal, towards a wall of 5 players standing 9.15 m away. The wall is 1.9 m high. Taking g as 9.81, by how much does the ball clear the wall?',
  'over-the-wall', { h0: 0, u: 24, theta: 28, d: 9.15, H: 1.9, kind: 'wall', g: 9.81 }, { find: 'shown.at.clear', value: r(at(24, 28, 9.15, 0, 9.81).y - 1.9), tol: 0.002 });
add('exam', 'WJEC. A dart is thrown horizontally with speed 12 m s⁻¹ from a point 1.8 m above the floor towards a vertical board 2.37 m away. Find how far below its point of release the dart hits the board. Take g = 9.81.',
  'over-the-wall', { h0: 1.8, u: 12, theta: 0, d: 2.37, kind: 'face', g: 9.81 }, { find: 'shown.at.y', value: r(at(12, 0, 2.37, 1.8, 9.81).y), tol: 0.002 });

/* ── bounce ── */
{
  const s = (g, h) => Math.sqrt(2 * g * h);
  add('exam', 'Edexcel M1. A ball of mass 0.2 kg is released from rest at a height of 3.2 m above horizontal ground. It rebounds to a height of 1.8 m. Taking g = 9.8, find the magnitude of the impulse exerted on the ball by the ground.',
    'bounce', { start: 'drop', h: 3.2, H: 1.8, m: 0.2, g: 9.8 }, { find: 'params.I', value: r(0.2 * (s(9.8, 3.2) + s(9.8, 1.8))), tol: 0.002 });
  add('plain', 'A ball dropped from 5 m bounces with a coefficient of restitution of 0.7 with the floor. How high does it go after the first bounce? Take g = 9.8.',
    'bounce', { start: 'drop', h: 5, e: 0.7, g: 9.8 }, { find: 'extras.H1.value', value: r(0.49 * 5), tol: 0.002 });
  add('exam', 'OCR. A ball of mass 0.5 kg is thrown vertically downwards with speed 4 m s⁻¹ from a point 2 m above the ground. It rebounds from the ground with speed 5 m s⁻¹. Taking g = 9.8, find the impulse of the ground on the ball.',
    'bounce', { start: 'down', h: 2, U: 4, w: 5, m: 0.5, g: 9.8 }, { find: 'params.I', value: r(0.5 * (Math.sqrt(16 + 2 * 9.8 * 2) + 5)), tol: 0.002 });
  add('child', 'I dropped my bouncy ball from 1 metre and it bounced back up to 80 centimetres. How fast was it going when it hit the floor?',
    'bounce', { start: 'drop', h: 1, H: 0.8 }, { find: 'extras.vIn1.value', value: r(s(9.8, 1)), tol: 0.002 });
  add('esl', 'A ball is throw vertically upward with 6 m/s from a point 1.5 m above the floor, after it fall and hit the floor and bounce with coefficient 0.5. What is the speed just before it hit the floor? g = 9.81',
    'bounce', { start: 'up', h: 1.5, U: 6, e: 0.5, g: 9.81 }, { find: 'extras.vIn1.value', value: r(Math.sqrt(36 + 2 * 9.81 * 1.5)), tol: 0.002 });
  add('messy', 'ball dropped 2.5m bounces back up 1.6 m mass 100g whats the impulse g 9.8',
    'bounce', { start: 'drop', h: 2.5, H: 1.6, m: 0.1, g: 9.8 }, { find: 'params.I', value: r(0.1 * (s(9.8, 2.5) + s(9.8, 1.6))), tol: 0.002 });
  add('teacher', 'Give my Year 12s this: a ball is dropped from 1.25 m onto a hard floor and rebounds with coefficient of restitution e = 0.8. Using g = 10, they find the time from release to the second impact.',
    'bounce', { start: 'drop', h: 1.25, e: 0.8, g: 10 }, { find: 'f.tMax', value: r(0.5 + 2 * 4 / 10) });
  add('exam', 'AQA. A ball falls from rest from a height of 4.9 m and rebounds to a height of 2.5 m. Take g = 9.8. (a) Find the speed of the ball just before it hits the ground. (b) Find its speed just after it leaves the ground.',
    'bounce', { start: 'drop', h: 4.9, H: 2.5, g: 9.8 }, { find: 'extras.vOut1.value', value: r(s(9.8, 2.5)), tol: 0.002 });
  add('distractor', 'Practical 3, table 2: a 58 g tennis ball at 21 °C is dropped from 1.8 m onto concrete and bounces back up to 1.2 m. Using g = 9.81, find its speed just after the bounce.',
    'bounce', { start: 'drop', h: 1.8, H: 1.2, m: 0.058, g: 9.81 }, { find: 'extras.vOut1.value', value: r(s(9.81, 1.2)), tol: 0.002 });
  add('exam', 'CAIE. A ball of mass 0.25 kg is released from rest 4 m above the ground. The ground exerts an impulse of 3 N s on the ball. Taking g = 9.8, find the greatest height the ball reaches after the bounce.',
    'bounce', { start: 'drop', h: 4, I: 3, m: 0.25, g: 9.8 }, { find: 'extras.H1.value', value: r((12 - s(9.8, 4)) ** 2 / (2 * 9.8)), tol: 0.002 });
}

for (const x of rows) {
  for (const k of Object.keys(x.output.boxes)) if (x.output.boxes[k] === undefined) delete x.output.boxes[k];
  console.log(JSON.stringify(x));
}
