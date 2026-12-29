// lib-b-03 — down-the-ice, over-the-rock, from-a-height (the common one: a named cliff, tower, bridge,
// board, well or balloon), catch-it. Paper values are worked here from the question's numbers, independently.
const P = (find, value, tol) => ({ find, value: +value.toFixed(4), tol: tol ?? Math.max(0.001, Math.abs(value) * 1e-5) });
const rad = (d) => d * Math.PI / 180;
const S = Math.sin, C = Math.cos, sq = Math.sqrt;

// a launch from height h at u, θ: time to land, where, and how fast
const fly = (h, u, th, g = 9.8) => {
  const uy = u * S(rad(th)), ux = u * C(rad(th));
  const T = (uy + sq(uy * uy + 2 * g * h)) / g;
  return { T, out: ux * T, top: h + (uy > 0 ? uy * uy / (2 * g) : 0), vL: sq(u * u + 2 * g * h) };
};
// the ball's catch on its way down at height yc, and where
const caught = (h, u, th, yc, g = 9.8) => {
  const uy = u * S(rad(th)), ux = u * C(rad(th));
  const tc = (uy + sq(uy * uy + 2 * g * (h - yc))) / g;
  return { tc, xc: ux * tc };
};
const dogA = (c, t0, cu = 0) => 2 * (c.xc - cu * (c.tc - t0)) / (c.tc - t0) ** 2;

// a path r0 + u t + ½ a t² at time t
const at = (r0, u, a, t) => [r0[0] + u[0] * t + a[0] * t * t / 2, r0[1] + u[1] * t + a[1] * t * t / 2];

const rows = [
  // ── down-the-ice ──
  { voice: 'exam', input: 'Edexcel. A puck slides in a straight line across ice with constant deceleration. It passes lines A, B and C at speeds 18 m s⁻¹, 12 m s⁻¹ and 6 m s⁻¹ and comes to rest at D, where AD = 54 m. (a) Find the deceleration. (b) Find the distance BC.',
    output: { scenario: 'down-the-ice', boxes: { uA: 18, uB: 12, uC: 6, AD: 54 } }, paper: P('BC', (144 - 36) / 6) },
  { voice: 'plain', input: 'A curling stone slows down steadily on the ice. It passes three markers at 6 m/s, 4 m/s and 2 m/s, and the first two markers are 10 m apart. How far apart are the second and third markers?',
    output: { scenario: 'down-the-ice', boxes: { uA: 6, uB: 4, uC: 2, AB: 10 } }, paper: P('BC', 12 / 2) },
  { voice: 'child', input: 'My toy penguin slides on the ice! It goes 5 metres a second at the first line, 4 at the second line and 3 at the third line, and it stops 25 metres after the first line. How much is it slowing down each second?',
    output: { scenario: 'down-the-ice', boxes: { uA: 5, uB: 4, uC: 3, AD: 25 } }, paper: P('a', 0.5) },
  { voice: 'teacher', input: 'Quick one for the class: a sledge on ice passes A, B and C at 20, 15 and 10 m/s with a constant deceleration of 2.5 m/s². Ask them for AB and BC, and where it stops.',
    output: { scenario: 'down-the-ice', boxes: { uA: 20, uB: 15, uC: 10, a: 2.5 } }, paper: P('AB', 175 / 5) },
  { voice: 'messy', input: 'sled on ice speeds 16 12 8 at A B C, BC = 20 m, find decel and AB',
    output: { scenario: 'down-the-ice', boxes: { uA: 16, uB: 12, uC: 8, BC: 20 } }, paper: P('AB', (256 - 144) / 4) },
  { voice: 'esl', input: 'A stone slide on a frozen lake with constant deceleration. It has speed 10 m/s at A, 8 m/s at B and 2 m/s at C, and it stop at D which is 50 m from A. Find the distance AB.',
    output: { scenario: 'down-the-ice', boxes: { uA: 10, uB: 8, uC: 2, AD: 50 } }, paper: P('AB', 18) },
  { voice: 'distractor', input: 'On a 60 m rink, player number 9 shoots a 170 g puck. Slowing uniformly, it crosses three lines at 14 m/s, 10 m/s and 4 m/s and stops 49 m beyond the first line. Find the distance between the second and third lines.',
    output: { scenario: 'down-the-ice', boxes: { uA: 14, uB: 10, uC: 4, AD: 49 } }, paper: P('BC', (100 - 16) / 4) },
  { voice: 'exam', input: 'AQA. A stone slides across ice, decelerating uniformly. Its speeds at points A, B and C are 15 m s⁻¹, 9 m s⁻¹ and 3 m s⁻¹. (a) Using the speeds alone, find the ratio AB : BC. (b) Given AB = 24 m, find BC.',
    output: { scenario: 'down-the-ice', boxes: { uA: 15, uB: 9, uC: 3, AB: 24 } }, paper: P('BC', 12) },
  { voice: 'exam', input: 'OCR. A particle slides along a straight icy track with constant deceleration, passing A at 21 m s⁻¹, B at 14 m s⁻¹ and C at 7 m s⁻¹. It comes to rest at D with AD = 73.5 m. Find the time taken to travel from A to B.',
    output: { scenario: 'down-the-ice', boxes: { uA: 21, uB: 14, uC: 7, AD: 73.5 } }, paper: P('tB', 7 / 3) },
  { voice: 'exam', input: 'CAIE. A block slides on ice with constant deceleration 0.8 m s⁻², passing A, B and C with speeds 12 m s⁻¹, 8 m s⁻¹ and 4 m s⁻¹. Find the distance from A to the point D where it comes to rest.',
    output: { scenario: 'down-the-ice', boxes: { uA: 12, uB: 8, uC: 4, a: 0.8 } }, paper: P('AD', 144 / 1.6) },

  // ── over-the-rock ──
  { voice: 'exam', input: 'Edexcel M1. A helicopter leaves a point O above a lighthouse with velocity (10i − 5j) m s⁻¹ and constant acceleration (−0.5i + j) m s⁻². A rock R has position vector (100i + 100j) m relative to O. (a) Show that the helicopter passes directly over R and find when. (b) Find the magnitude of its average velocity from O to R.',
    output: { scenario: 'over-the-rock', boxes: { 'r0.x': 0, 'r0.y': 0, 'u.x': 10, 'u.y': -5, 'a.x': -0.5, 'a.y': 1, 'P.x': 100, 'P.y': 100 } }, paper: P('answers.P.t', 20) },
  { voice: 'plain', input: 'A helicopter hovering over a lighthouse sets off, accelerating at 0.4 m/s² east and 0.3 m/s² north. How fast is it going after 10 seconds?',
    output: { scenario: 'over-the-rock', boxes: { 'r0.x': 0, 'r0.y': 0, 'u.x': 0, 'u.y': 0, 'a.x': 0.4, 'a.y': 0.3, T: 10 } }, paper: P('answers.T.speed', 5) },
  { voice: 'child', input: 'The rescue helicopter is hovering over the lighthouse and then it speeds up going 0.6 east and 0.8 north every second. How long until it is 100 metres away from the lighthouse?',
    output: { scenario: 'over-the-rock', boxes: { 'r0.x': 0, 'r0.y': 0, 'u.x': 0, 'u.y': 0, 'a.x': 0.6, 'a.y': 0.8, D: 100 } }, paper: P('answers.D.t', sq(200)) },
  { voice: 'teacher', input: 'Set this for Year 13: a helicopter over the sea is at (300i + 100j) m with velocity (−10i − 20j) m/s and acceleration (0.4i + 0.2j) m/s². A rock is at (175i − 337.5j) m. Show it passes directly over the rock and find when.',
    output: { scenario: 'over-the-rock', boxes: { 'r0.x': 300, 'r0.y': 100, 'u.x': -10, 'u.y': -20, 'a.x': 0.4, 'a.y': 0.2, 'P.x': 175, 'P.y': -337.5 } }, paper: P('answers.P.t', 25) },
  { voice: 'messy', input: 'helicopter over lighthouse starts from rest accel 0.3i + 0.4j how fast after 20 s and what bearing',
    output: { scenario: 'over-the-rock', boxes: { 'r0.x': 0, 'r0.y': 0, 'u.x': 0, 'u.y': 0, 'a.x': 0.3, 'a.y': 0.4, T: 20 } }, paper: P('answers.T.speed', 10) },
  { voice: 'esl', input: 'A helicopter start from the lighthouse O with velocity 5i m/s and acceleration 0.5j m/s². There is a rock at position 50i + 25j metres. Show that the helicopter is passing exactly over the rock, and find the time.',
    output: { scenario: 'over-the-rock', boxes: { 'r0.x': 0, 'r0.y': 0, 'u.x': 5, 'u.y': 0, 'a.x': 0, 'a.y': 0.5, 'P.x': 50, 'P.y': 25 } }, paper: P('answers.P.t', 10) },
  { voice: 'distractor', input: 'At 09:15 a coastguard helicopter, call sign R-177 with 4 crew, leaves hovering over a 30 m tall lighthouse and accelerates at (1.2i + 0.5j) m/s². How long after setting off is it 650 m from where it started?',
    output: { scenario: 'over-the-rock', boxes: { 'r0.x': 0, 'r0.y': 0, 'u.x': 0, 'u.y': 0, 'a.x': 1.2, 'a.y': 0.5, D: 650 } }, paper: P('answers.D.t', sq(1000)) },
  { voice: 'exam', input: 'AQA. A helicopter is at the point (200i − 100j) m, moving with velocity (−8i + 12j) m s⁻¹ and constant acceleration (0.4i − 0.5j) m s⁻². A rock is at (120i + 40j) m. (a) Show that the helicopter passes directly above the rock. (b) Find the size of its average velocity until then.',
    output: { scenario: 'over-the-rock', boxes: { 'r0.x': 200, 'r0.y': -100, 'u.x': -8, 'u.y': 12, 'a.x': 0.4, 'a.y': -0.5, 'P.x': 120, 'P.y': 40 } }, paper: P('answers.P.avs', sq(80 * 80 + 140 * 140) / 20) },
  { voice: 'exam', input: 'OCR. A helicopter sets off from hovering over a lighthouse, accelerating at 0.6 m s⁻² west and 0.8 m s⁻² north (i east, j north). Find its speed 15 s later and the bearing on which it is then travelling.',
    output: { scenario: 'over-the-rock', boxes: { 'r0.x': 0, 'r0.y': 0, 'u.x': 0, 'u.y': 0, 'a.x': -0.6, 'a.y': 0.8, T: 15 } }, paper: P('answers.T.speed', 15) },
  { voice: 'exam', input: 'CAIE. A helicopter leaves O with velocity (12i + 9j) m s⁻¹ and moves with constant acceleration (−0.3i − 0.4j) m s⁻². A rock lies at the point (225i + 90j) m. Show that the helicopter passes over the rock and find when.',
    output: { scenario: 'over-the-rock', boxes: { 'r0.x': 0, 'r0.y': 0, 'u.x': 12, 'u.y': 9, 'a.x': -0.3, 'a.y': -0.4, 'P.x': 225, 'P.y': 90 } }, paper: P('answers.P.t', 30) },

  // ── from-a-height ──
  { voice: 'exam', input: 'Edexcel M1. A ball is thrown vertically upwards with speed 15 m s⁻¹ from the top of a tower 40 m high. Take g = 9.8. (a) Find the greatest height of the ball above the ground. (b) Find the time it takes to reach the ground. (c) Find its speed as it hits the ground.',
    output: { scenario: 'from-a-height', boxes: { place: 'tower', h: 40, u: 15, theta: 90, g: 9.8 } }, paper: P('top', fly(40, 15, 90).top) },
  { voice: 'exam', input: 'AQA. A stone is projected from the top of a cliff 60 m above the sea with speed 20 m s⁻¹ at 30° above the horizontal. Take g = 9.8. Find the horizontal distance from the foot of the cliff to where the stone enters the sea.',
    output: { scenario: 'from-a-height', boxes: { place: 'cliff', h: 60, u: 20, theta: 30, g: 9.8 } }, paper: P('out', fly(60, 20, 30).out) },
  { voice: 'exam', input: 'OCR. A diver jumps vertically upwards at 4 m s⁻¹ from a diving board 10 m above the water. Modelling the diver as a particle and taking g = 9.8, find the time taken for the diver to reach the water.',
    output: { scenario: 'from-a-height', boxes: { place: 'board', h: 10, u: 4, theta: 90, g: 9.8 } }, paper: P('T', fly(10, 4, 90).T) },
  { voice: 'exam', input: 'CAIE 9709. A stone is thrown horizontally with speed 12 m s⁻¹ from a bridge 20 m above a river. Take g = 10. Find the horizontal distance the stone travels before it hits the water.',
    output: { scenario: 'from-a-height', boxes: { place: 'bridge', h: 20, u: 12, theta: 0, g: 10 } }, paper: P('out', 24) },
  { voice: 'exam', input: 'WJEC. A stone is dropped from rest down a well. The splash is heard 3 s after the stone is released. Taking the speed of sound as 340 m s⁻¹ and g = 9.8, find the depth of the well.',
    output: { scenario: 'from-a-height', boxes: { place: 'well', u: 0, theta: -90, heard: 3, cSound: 340, g: 9.8 } },
    paper: P('h', (() => { const k = 4.9 / 340, t = (-1 + sq(1 + 12 * k)) / (2 * k); return 4.9 * t * t; })(), 0.01) },
  { voice: 'exam', input: 'Edexcel. A hot-air balloon is rising vertically at 5 m s⁻¹. When it is 50 m above the ground a sandbag is released from it. Take g = 9.8. Find the time taken for the sandbag to reach the ground.',
    output: { scenario: 'from-a-height', boxes: { place: 'balloon', h: 50, u: 5, theta: 90, g: 9.8 } }, paper: P('T', fly(50, 5, 90).T) },
  { voice: 'exam', input: 'AQA. A ball is thrown horizontally from the top of a building 80 m tall and lands 60 m from the base of the building. Take g = 9.8. Find the speed with which the ball was thrown.',
    output: { scenario: 'from-a-height', boxes: { place: 'tower', h: 80, theta: 0, s: 60, g: 9.8 } }, paper: P('params.u', 60 / sq(160 / 9.8)) },
  { voice: 'exam', input: 'OCR. A ball is projected vertically upwards at 25 m s⁻¹ from the top of a tower 30 m high. Take g = 9.8. Find the two times at which the ball is 20 m above the top of the tower.',
    output: { scenario: 'from-a-height', boxes: { place: 'tower', h: 30, u: 25, theta: 90, level: 20, g: 9.8 } }, paper: P('level.times.0', (25 - sq(625 - 392)) / 9.8) },
  { voice: 'exam', input: 'Edexcel. A stone is thrown vertically upwards at 14 m s⁻¹ from the edge of a cliff 20 m above the beach. Take g = 9.8. Find the length of time for which the stone is more than 5 m above the top of the cliff.',
    output: { scenario: 'from-a-height', boxes: { place: 'cliff', h: 20, u: 14, theta: 90, level: 5, g: 9.8 } }, paper: P('level.above', 2 * sq(196 - 98) / 9.8) },
  { voice: 'exam', input: 'AQA. A pebble is released from rest at the top of a well and hits the water 2 s later. Take g = 9.8. Find how far below the top of the well the water is.',
    output: { scenario: 'from-a-height', boxes: { place: 'well', u: 0, theta: -90, t: 2, g: 9.8 } }, paper: P('h', 19.6) },
  { voice: 'exam', input: 'CAIE. A ball is projected from the top of a cliff 25 m high with speed 18 m s⁻¹ at 40° above the horizontal. Take g = 10. Find the speed of the ball when it hits the sea.',
    output: { scenario: 'from-a-height', boxes: { place: 'cliff', h: 25, u: 18, theta: 40, g: 10 } }, paper: P('vL', sq(324 + 500)) },
  { voice: 'exam', input: 'Edexcel. A particle is projected from the top of a cliff 20 m high at 30° above the horizontal. It hits the sea 4 s later. Take g = 9.8. Find the speed of projection.',
    output: { scenario: 'from-a-height', boxes: { place: 'cliff', h: 20, theta: 30, t: 4, g: 9.8 } }, paper: P('params.u', (4.9 * 16 - 20) / 2) },
  { voice: 'plain', input: 'If I drop my phone off a 30 m bridge, how long before it hits the water?',
    output: { scenario: 'from-a-height', boxes: { place: 'bridge', h: 30, u: 0, theta: 0 } }, paper: P('T', sq(60 / 9.8)) },
  { voice: 'plain', input: "I'm standing on a cliff 50 m above the beach and I throw a stone out flat at 10 m/s. How far out from the bottom of the cliff does it land?",
    output: { scenario: 'from-a-height', boxes: { place: 'cliff', h: 50, u: 10, theta: 0 } }, paper: P('out', 10 * sq(100 / 9.8)) },
  { voice: 'plain', input: 'Someone throws a ball straight down at 5 m/s from the top of a 100 m tower. How fast is it going when it hits the ground?',
    output: { scenario: 'from-a-height', boxes: { place: 'tower', h: 100, u: 5, theta: -90 } }, paper: P('vL', sq(25 + 1960)) },
  { voice: 'plain', input: 'Throwing a frisbee off a 15 m cliff at 8 m/s, aimed 20° above the horizontal — how long is it in the air, ignoring air resistance?',
    output: { scenario: 'from-a-height', boxes: { place: 'cliff', h: 15, u: 8, theta: 20 } }, paper: P('T', fly(15, 8, 20).T) },
  { voice: 'child', input: 'If I jump off the diving board which is 3 metres high, how fast am I going when I hit the water?',
    output: { scenario: 'from-a-height', boxes: { place: 'board', h: 3, u: 0, theta: 0 } }, paper: P('vL', sq(58.8)) },
  { voice: 'child', input: 'I dropped my teddy down the wishing well and it went splash after one and a half seconds. How deep is the well?',
    output: { scenario: 'from-a-height', boxes: { place: 'well', u: 0, theta: -90, t: 1.5 } }, paper: P('h', 4.9 * 2.25) },
  { voice: 'child', input: 'Our balloon is 20 metres up and not moving and I drop a sweet out of the basket. How long does it take to land?',
    output: { scenario: 'from-a-height', boxes: { place: 'balloon', h: 20, u: 0, theta: 0 } }, paper: P('T', sq(40 / 9.8)) },
  { voice: 'teacher', input: 'Make a question for my Year 12s: a ball is projected at 20 m/s at 35° above the horizontal from the top of a 15 m tower. Use g = 9.81. Ask for the greatest height above the ground, the time of flight and the range.',
    output: { scenario: 'from-a-height', boxes: { place: 'tower', h: 15, u: 20, theta: 35, g: 9.81 } }, paper: P('top', fly(15, 20, 35, 9.81).top) },
  { voice: 'teacher', input: 'Set one where a stone is thrown from a bridge 12 m above the river at 10 m/s, 45° below the horizontal. How far from the bridge does it hit the water?',
    output: { scenario: 'from-a-height', boxes: { place: 'bridge', h: 12, u: 10, theta: -45 } }, paper: P('out', fly(12, 10, -45).out) },
  { voice: 'messy', input: 'stone thrown up 10ms from 20m cliff how long till it hits the bottom g 9.8',
    output: { scenario: 'from-a-height', boxes: { place: 'cliff', h: 20, u: 10, theta: 90, g: 9.8 } }, paper: P('T', fly(20, 10, 90).T) },
  { voice: 'messy', input: 'ball droped off a building 45 m how fast does it hit the ground take g 10',
    output: { scenario: 'from-a-height', boxes: { place: 'tower', h: 45, u: 0, theta: 0, g: 10 } }, paper: P('vL', 30) },
  { voice: 'messy', input: 'kicked flat off a cliff eighty metre at fifteen m/s how far out',
    output: { scenario: 'from-a-height', boxes: { place: 'cliff', h: 80, u: 15, theta: 0 } }, paper: P('out', 15 * sq(160 / 9.8)) },
  { voice: 'esl', input: 'A boy throws a ball from the top of a tower which height is 35 m with velocity 12 m/s making 60° with the horizontal. Find the maximum height the ball reach from the ground. g = 9.8',
    output: { scenario: 'from-a-height', boxes: { place: 'tower', h: 35, u: 12, theta: 60, g: 9.8 } }, paper: P('top', 35 + 108 / 19.6) },
  { voice: 'esl', input: 'From a bridge of 25 m high, a stone is thrown vertically upward with speed 6 m/s. After how many seconds it reach the river?',
    output: { scenario: 'from-a-height', boxes: { place: 'bridge', h: 25, u: 6, theta: 90 } }, paper: P('T', fly(25, 6, 90).T) },
  { voice: 'esl', input: 'A balloon is going down with 4 m/s. When it is at 60 m height, a man is dropping a bag from it. With what speed the bag hit the ground?',
    output: { scenario: 'from-a-height', boxes: { place: 'balloon', h: 60, u: 4, theta: -90 } }, paper: P('vL', sq(16 + 1176)) },
  { voice: 'distractor', input: 'A 65 kg diver stands on the 10 m board above a 50 m Olympic pool that is 5 m deep. She jumps vertically upwards at 3 m/s. How long is it before she reaches the water?',
    output: { scenario: 'from-a-height', boxes: { place: 'board', h: 10, u: 3, theta: 90 } }, paper: P('T', fly(10, 3, 90).T) },
  { voice: 'distractor', input: 'In 1589 Galileo is said to have dropped a 1 kg ball and a 10 kg ball from the 56 m Tower of Pisa. Ignoring air resistance, how long does the 10 kg ball take to land?',
    output: { scenario: 'from-a-height', boxes: { place: 'tower', h: 56, u: 0, theta: 0 } }, paper: P('T', sq(112 / 9.8)) },
  { voice: 'distractor', input: 'A 200 g ball is thrown horizontally at 8 m/s from a 12th-floor window, 36 m up a tower block. The street below is 20 m wide. How far from the foot of the building does the ball land?',
    output: { scenario: 'from-a-height', boxes: { place: 'tower', h: 36, u: 8, theta: 0 } }, paper: P('out', 8 * sq(72 / 9.8)) },

  // ── catch-it ──
  { voice: 'exam', input: 'Edexcel. A ball is thrown from a point 2 m above level ground with speed 15 m s⁻¹ at 45° above the horizontal. A dog, standing at the thrower\'s feet, sets off from rest 0.5 s later, running with constant acceleration in the direction of the throw, and catches the ball when it is 0.5 m above the ground on its way down. Take g = 9.8. Find the dog\'s acceleration.',
    output: { scenario: 'catch-it', boxes: { g: 9.8, h: 2, u: 15, theta: 45, yc: 0.5, 'c.t0': 0.5, find: 'c.a' } }, paper: P('catcher.a', dogA(caught(2, 15, 45, 0.5), 0.5)) },
  { voice: 'plain', input: 'On the beach I throw a ball for my dog from 1.6 m up, at 10 m/s and 50° above horizontal. The dog starts from rest beside me 1 second later and catches it 0.4 m above the sand. How hard does the dog have to accelerate?',
    output: { scenario: 'catch-it', boxes: { h: 1.6, u: 10, theta: 50, yc: 0.4, 'c.t0': 1, find: 'c.a' } }, paper: P('catcher.a', dogA(caught(1.6, 10, 50, 0.4), 1)) },
  { voice: 'child', input: 'I throw a ball really high for my dog from my hand 1 metre up at 8 metres a second at 60 degrees. My dog starts running at 3 metres a second straight away and speeds up and catches it when it is 50 cm off the ground. How much does he speed up?',
    output: { scenario: 'catch-it', boxes: { h: 1, u: 8, theta: 60, yc: 0.5, 'c.t0': 0, 'c.u': 3, find: 'c.a' } }, paper: P('catcher.a', dogA(caught(1, 8, 60, 0.5), 0, 3)) },
  { voice: 'teacher', input: 'Set a question: a ball is thrown from 1.8 m at 10 m/s, 60° above horizontal; a fielder who runs at a steady 7 m/s from the thrower catches it at 1.2 m on the way down. g = 9.8. How long after the throw can the fielder wait before setting off?',
    output: { scenario: 'catch-it', boxes: { g: 9.8, h: 1.8, u: 10, theta: 60, yc: 1.2, 'c.u': 7, 'c.a': 0, find: 'c.t0' } }, paper: P('catcher.t0', (() => { const c = caught(1.8, 10, 60, 1.2); return c.tc - c.xc / 7; })()) },
  { voice: 'messy', input: 'ball thrown from 1.5m at 20ms 30 deg dog starts from rest 0.5 s after catches it at 0.5 m whats the dogs accel',
    output: { scenario: 'catch-it', boxes: { h: 1.5, u: 20, theta: 30, yc: 0.5, 'c.t0': 0.5, find: 'c.a' } }, paper: P('catcher.a', dogA(caught(1.5, 20, 30, 0.5), 0.5)) },
  { voice: 'esl', input: 'A girl throws a ball from 1.7 m height with 12 m/s at 50 degrees over the horizontal. Her brother start to run from rest beside her in the same moment, with constant acceleration, and he catches the ball at 1.0 m height when it comes down. Find his acceleration.',
    output: { scenario: 'catch-it', boxes: { h: 1.7, u: 12, theta: 50, yc: 1, 'c.t0': 0, find: 'c.a' } }, paper: P('catcher.a', dogA(caught(1.7, 12, 50, 1), 0)) },
  { voice: 'distractor', input: 'Max, a 6-year-old labrador weighing 30 kg, chases a 58 g tennis ball thrown from 1.8 m at 13 m/s at 45° above horizontal. He sets off from rest at the thrower\'s feet 0.4 s after the throw and catches it 0.6 m above the grass. Find his acceleration.',
    output: { scenario: 'catch-it', boxes: { h: 1.8, u: 13, theta: 45, yc: 0.6, 'c.t0': 0.4, find: 'c.a' } }, paper: P('catcher.a', dogA(caught(1.8, 13, 45, 0.6), 0.4)) },
  { voice: 'exam', input: 'AQA. A ball is thrown from a height of 1.5 m with speed 11 m s⁻¹ at 55° above the horizontal. Take g = 9.8. (a) Find the time at which the ball is 0.2 m above the ground on its way down. (b) A dog starts from rest at the point of projection 0.3 s after the throw and catches the ball at that moment. Find the dog\'s constant acceleration.',
    output: { scenario: 'catch-it', boxes: { g: 9.8, h: 1.5, u: 11, theta: 55, yc: 0.2, 'c.t0': 0.3, find: 'c.a' } }, paper: P('tc', caught(1.5, 11, 55, 0.2).tc) },
  { voice: 'exam', input: 'OCR. A ball is projected from a point 2 m above the ground with speed 14 m s⁻¹ at 55° above the horizontal. A boy starts running from the point of projection 0.3 s later with acceleration 2 m s⁻² and catches the ball 1 m above the ground as it falls. Take g = 9.8. Find the boy\'s initial speed.',
    output: { scenario: 'catch-it', boxes: { g: 9.8, h: 2, u: 14, theta: 55, yc: 1, 'c.t0': 0.3, 'c.a': 2, find: 'c.u' } },
    paper: P('catcher.u', (() => { const c = caught(2, 14, 55, 1), d = c.tc - 0.3; return (c.xc - d * d) / d; })()) },
  { voice: 'exam', input: 'CAIE. A ball is thrown from a height of 1.5 m with speed 16 m s⁻¹ at 40° above the horizontal. A dog starts from rest at the point below the throw 0.25 s later and runs with constant acceleration, catching the ball 0.3 m above the ground. Take g = 10. Find the acceleration of the dog.',
    output: { scenario: 'catch-it', boxes: { g: 10, h: 1.5, u: 16, theta: 40, yc: 0.3, 'c.t0': 0.25, find: 'c.a' } }, paper: P('catcher.a', dogA(caught(1.5, 16, 40, 0.3, 10), 0.25)) },
];
for (const r of rows) console.log(JSON.stringify({ input: r.input, output: r.output, voice: r.voice, ...(r.paper ? { paper: r.paper } : {}) }));
