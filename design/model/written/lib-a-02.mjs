// lib-a-02 — written pairs: back-past-the-start, in-the-air-over-a-wall, two-apples, from-the-bridge, higher-than-far,
// land-together, above-the-roof. Every paper value is worked here from the question's numbers, never read off the engine.
const r = (x, dp = 3) => +x.toFixed(dp);
const rows = [];
const add = (voice, input, scenario, boxes, paper) => rows.push({ input, output: { scenario, boxes }, voice, ...(paper ? { paper } : {}) });
const D = Math.PI / 180;

/* ── back-past-the-start: down to the ground with g, then y = wT − ½gT² gives the rebound speed w ── */
{
  const vin = (U, h, g) => Math.sqrt(U * U + 2 * g * h), w = (y, T, g) => (y + 0.5 * g * T * T) / T;
  add('exam', 'Edexcel. A ball is thrown vertically downwards with speed 3 m s⁻¹ from a point A which is 4 m above horizontal ground. It hits the ground and rebounds vertically upwards, passing A again 0.9 s after it leaves the ground. Take g = 9.8. (a) Find the speed of the ball as it hits the ground. (b) Find the speed with which it rebounds.',
    'back-past-the-start', { start: 'down', h: 4, U: 3, y: 4, T: 0.9, stop: 'y', g: 9.8 }, { find: 'extras.vOut1.value', value: r(w(4, 0.9, 9.8)), tol: 0.002 });
  add('messy', 'ball thrown down 2 m/s off a 6 m high ledge bounces and comes back past where it started 1.2 sec after the bounce, how fast did it bounce up g 10',
    'back-past-the-start', { start: 'down', h: 6, U: 2, y: 6, T: 1.2, stop: 'y', g: 10 }, { find: 'extras.vOut1.value', value: r(w(6, 1.2, 10)), tol: 0.002 });
  add('child', 'I throw my ball down at the floor at 1 metre a second from my hand, 1.5 metres up. It bounces and goes back up past my hand half a second after it bounced. How fast did it bounce up?',
    'back-past-the-start', { start: 'down', h: 1.5, U: 1, y: 1.5, T: 0.5, stop: 'y' }, { find: 'extras.vOut1.value', value: r(w(1.5, 0.5, 9.8)), tol: 0.002 });
  add('exam', 'OCR. A particle is projected vertically downwards with speed 5 m s⁻¹ from a point 7.5 m above a horizontal floor. After hitting the floor it rebounds and passes its point of projection 1 s after the impact. Taking g = 9.8, find the fraction of its speed that the particle keeps in the impact.',
    'back-past-the-start', { start: 'down', h: 7.5, U: 5, y: 7.5, T: 1, stop: 'y', g: 9.8 }, { find: 'params.e', value: r(w(7.5, 1, 9.8) / vin(5, 7.5, 9.8), 4), tol: 0.0005 });
  add('plain', 'I throw a tennis ball down at 4 m/s from 3 m up. After bouncing, it passes a mark 2 m above the ground 0.4 s after leaving the ground. How fast did it leave the ground? Use g = 9.81.',
    'back-past-the-start', { start: 'down', h: 3, U: 4, y: 2, T: 0.4, stop: 'y', g: 9.81 }, { find: 'extras.vOut1.value', value: r(w(2, 0.4, 9.81)), tol: 0.002 });
  add('esl', 'A ball is throw down vertically with 6 m/s from 5 m high. It bounce on the floor and it is going up again and pass the start point after 0.8 s from the bounce. Find the speed just before it touch the floor. g = 9.8',
    'back-past-the-start', { start: 'down', h: 5, U: 6, y: 5, T: 0.8, stop: 'y', g: 9.8 }, { find: 'extras.vIn1.value', value: r(vin(6, 5, 9.8)), tol: 0.002 });
  add('teacher', 'Here is one for my Year 12s: a ball is thrown straight down at 2.5 m/s from a point 3.6 m above the ground. After it bounces it passes the point it was thrown from again 0.75 s after the bounce. g = 9.8. They find the rebound speed and how much speed it lost in the bounce.',
    'back-past-the-start', { start: 'down', h: 3.6, U: 2.5, y: 3.6, T: 0.75, stop: 'y', g: 9.8 }, { find: 'extras.vOut1.value', value: r(w(3.6, 0.75, 9.8)), tol: 0.002 });
  add('distractor', 'Lab sheet 12, trial 3 (room temperature 19 °C): a 45 g ball is thrown vertically downwards at 3.5 m/s from 2.2 m above the bench, bounces, and passes 2.2 m above the bench again 0.6 s after the bounce. Taking g = 9.81, find the speed it rebounds with.',
    'back-past-the-start', { start: 'down', h: 2.2, U: 3.5, y: 2.2, T: 0.6, stop: 'y', g: 9.81 }, { find: 'extras.vOut1.value', value: r(w(2.2, 0.6, 9.81)), tol: 0.002 });
  add('exam', 'WJEC. A ball is thrown vertically downwards from a window 8 m above the ground with speed 4 m s⁻¹. It strikes the ground and rebounds vertically, passing the window on its way up 1.1 s after it strikes the ground. Take g = 9.8. Find the speed of the ball immediately after it rebounds.',
    'back-past-the-start', { start: 'down', h: 8, U: 4, y: 8, T: 1.1, stop: 'y', g: 9.8 }, { find: 'extras.vOut1.value', value: r(w(8, 1.1, 9.8)), tol: 0.002 });
  add('exam', 'CAIE. A small ball is thrown vertically downwards with speed 1.5 m s⁻¹ from a point P, 2.5 m above a horizontal floor. It bounces and next passes through P 0.6 s after bouncing. Find the speed of the ball immediately before it reaches the floor. [Take g = 10.]',
    'back-past-the-start', { start: 'down', h: 2.5, U: 1.5, y: 2.5, T: 0.6, stop: 'y', g: 10 }, { find: 'extras.vIn1.value', value: r(vin(1.5, 2.5, 10)), tol: 0.002 });
}

/* ── in-the-air-over-a-wall: across kx·d, up ½gT; the wall at m·d is reached at m/kx s ── */
{
  const W = (T, kx, m, g) => { const V0 = g * T / 2, tw = m / kx; return { R: kx * T, V0, H: V0 * tw - 0.5 * g * tw * tw, vyw: V0 - g * tw }; };
  let w = W(2, 2, 1, 9.8);
  add('exam', 'Edexcel. A particle is projected from a point O on level ground and lands 2 s later. Its horizontal component of velocity is 2d m s⁻¹, and it just clears a wall of height H m standing a distance d m from O. Take g = 9.8. (a) Find, in terms of d, the distance from O to where it lands. (b) Find H. (c) The particle passes over the wall at 13 m s⁻¹. Find d.',
    'in-the-air-over-a-wall', { T: 2, kx: 2, V: 13, g: 9.8 }, { find: 'H', value: r(w.H), tol: 0.002 });
  w = W(3, 1.5, 1, 9.8);
  add('exam', 'OCR. A ball is kicked from O on horizontal ground and is in the air for 3 s. The horizontal component of its velocity is 1.5d m s⁻¹. It just passes over a wall which is d m from O, with speed 17 m s⁻¹. Take g = 9.8. Find the vertical component of the initial velocity, and the value of d.',
    'in-the-air-over-a-wall', { T: 3, kx: 1.5, V: 17, g: 9.8 }, { find: 'd', value: r(Math.sqrt(17 ** 2 - w.vyw ** 2) / 1.5), tol: 0.002 });
  w = W(2.5, 4, 2, 10);
  add('messy', 'ball in air 2.5 s, across speed is 4d, wall is 2d away from start and ball just goes over it at 15 m/s, how high is wall and whats d g=10',
    'in-the-air-over-a-wall', { T: 2.5, kx: 4, m: 2, V: 15, g: 10 }, { find: 'H', value: r(w.H), tol: 0.002 });
  w = W(1.6, 3, 1, 9.81);
  add('plain', 'A ball is kicked off flat ground and lands 1.6 s later. Its sideways speed is 3d metres per second, and it just skims a wall d metres from where it was kicked, and d turns out to be 4 m. How fast was it going upwards at the start? g = 9.81',
    'in-the-air-over-a-wall', { T: 1.6, kx: 3, d: 4, g: 9.81 }, { find: 'V0', value: r(w.V0), tol: 0.002 });
  w = W(2, 2.5, 1, 9.8);
  add('esl', 'A stone is projected from the ground and it come back to the ground after 2 s. The horizontal velocity is 2.5d m/s and the stone pass just over a wall at distance d. The speed over the wall is 15 m/s. Find d, with g = 9.8.',
    'in-the-air-over-a-wall', { T: 2, kx: 2.5, V: 15, g: 9.8 }, { find: 'd', value: r(Math.sqrt(225 - w.vyw ** 2) / 2.5), tol: 0.002 });
  w = W(4, 2, 3, 10);
  add('teacher', 'For my Year 13 class: a projectile from O on level ground is in the air for 4 s, with horizontal velocity 2d m/s, and just clears a wall that is 3d m from O, passing over it at 25 m/s. Take g = 10. They should get the landing distance in terms of d, the height of the wall, and d.',
    'in-the-air-over-a-wall', { T: 4, kx: 2, m: 3, V: 25, g: 10 }, { find: 'H', value: r(w.H), tol: 0.002 });
  w = W(2.4, 2, 1, 9.8);
  add('distractor', 'Question 5 (8 marks). A 0.6 kg ball is projected from O on level ground and lands 2.4 s later, 30 cm from a flower bed. Its horizontal velocity is 2d m s⁻¹ and it just clears a wall d m from O, where d = 5. Using g = 9.8, find the height of the wall.',
    'in-the-air-over-a-wall', { T: 2.4, kx: 2, d: 5, g: 9.8 }, { find: 'H', value: r(w.H), tol: 0.002 });
  add('exam', 'AQA. A particle is projected from a point O on horizontal ground. It returns to the ground after 1.8 seconds. The horizontal component of its velocity is 5d m s⁻¹. It just clears a fence 2d m from O. Using g = 9.8, show that the distance from O to the point where it lands is 9d, and find the height of the fence. Given that its speed as it passes over the fence is 20 m s⁻¹, find d.',
    'in-the-air-over-a-wall', { T: 1.8, kx: 5, m: 2, V: 20, g: 9.8 }, { find: 'R', value: 9 });
  w = W(3.2, 1.25, 1, 9.81);
  add('messy', 'projectile lands after 3.2 secs, horizontal speed is 5/4 d, clears a wall at distance d and is going 20 m/s over the wall. find d. g 9.81',
    'in-the-air-over-a-wall', { T: 3.2, kx: '5/4', V: 20, g: 9.81 }, { find: 'd', value: r(Math.sqrt(400 - w.vyw ** 2) / 1.25), tol: 0.002 });
  w = W(2.2, 2, 1, 9.8);
  add('exam', 'CAIE. A particle P is projected from O on horizontal ground and lands 2.2 s later. The horizontal component of the velocity of P is 2d m s⁻¹, where P just clears a vertical wall at distance d m from O. The wall is 12 m from O. Find the height of the wall and the speed of P as it passes over it. [Take g = 9.8.]',
    'in-the-air-over-a-wall', { T: 2.2, kx: 2, d: 12, g: 9.8 }, { find: 'H', value: r(w.H), tol: 0.002 });
}

/* ── two-apples: each fall from rest is ½gt²; the gap is the difference, in cm ── */
{
  const h = (t, g) => 0.5 * g * t * t, cm = (a, b, g) => r(100 * (h(b, g) - h(a, g)), 2);
  add('exam', 'Edexcel AS. Two apples, A and B, fall from rest from different branches of the same tree at the same instant. Apple A hits the ground after 0.6 s and apple B hits the ground 0.15 s later. Take g = 9.8. Show that the vertical distance between the apples before they fell is about 99 cm.',
    'two-apples', { 'A.t': 0.6, later: 0.15, g: 9.8 }, { find: 'dCm', value: cm(0.6, 0.75, 9.8), tol: 0.02 });
  add('child', 'Two conkers fall off our tree at exactly the same time. One lands after half a second and the other one lands after 0.7 seconds. How far apart were they hanging? Gravity is 10.',
    'two-apples', { 'A.t': 0.5, 'B.t': 0.7, g: 10 }, { find: 'dCm', value: cm(0.5, 0.7, 10), tol: 0.02 });
  add('messy', 'two pears drop from rest same time one hits floor 0.8 s the other 0.1 s after that how far apart were they g 9.8',
    'two-apples', { 'A.t': 0.8, later: 0.1, g: 9.8 }, { find: 'dCm', value: cm(0.8, 0.9, 9.8), tol: 0.02 });
  add('plain', 'Two coconuts let go at the same moment. The lower one takes 1.2 s to hit the sand and the higher one lands 0.3 s after it. What was the height difference between them, in centimetres? Take g = 9.81.',
    'two-apples', { 'A.t': 1.2, later: 0.3, g: 9.81 }, { find: 'dCm', value: cm(1.2, 1.5, 9.81), tol: 0.02 });
  add('esl', 'Two fruits fall in same time from a tree, both from rest. The first arrive on the ground after 0.4 s, the second arrive 0.2 s more later. Calculate the vertical distance between them. g = 9.8 m/s².',
    'two-apples', { 'A.t': 0.4, later: 0.2, g: 9.8 }, { find: 'dCm', value: cm(0.4, 0.6, 9.8), tol: 0.02 });
  add('teacher', 'Set a quick AS question: two icicles break off a gutter line at the same instant and fall from rest; one takes 0.9 s and the other 1.1 s to reach the ground. Use g = 9.8. Find how far apart vertically they started.',
    'two-apples', { 'A.t': 0.9, 'B.t': 1.1, g: 9.8 }, { find: 'dCm', value: cm(0.9, 1.1, 9.8), tol: 0.02 });
  add('distractor', 'In an orchard with 240 trees, two 150 g apples fall from rest at the same instant. The first lands 0.5 s after they start to fall, 0.12 s before the second. Taking g = 9.8, find the vertical distance between the apples.',
    'two-apples', { 'A.t': 0.5, later: 0.12, g: 9.8 }, { find: 'dCm', value: cm(0.5, 0.62, 9.8), tol: 0.02 });
  add('exam', 'OCR. Two small stones are released from rest at the same instant from points at different heights above the ground. The lower stone reaches the ground after 0.45 s and the higher one after 0.55 s. Take g = 9.8. Find the vertical distance between the two points of release, in cm.',
    'two-apples', { 'A.t': 0.45, 'B.t': 0.55, g: 9.8 }, { find: 'dCm', value: cm(0.45, 0.55, 9.8), tol: 0.02 });
  add('messy', '2 apples fall together from rest, low one takes 0.64 sec to land, the higher one lands 0.15 s after, distance between them? g 9.81',
    'two-apples', { 'A.t': 0.64, later: 0.15, g: 9.81 }, { find: 'dCm', value: cm(0.64, 0.79, 9.81), tol: 0.02 });
  add('exam', 'WJEC. Two apples hang at rest on a tree, one vertically above the other. Both begin to fall at the same time. The lower apple reaches the ground in 0.7 s and the upper apple reaches the ground 0.05 s after the lower one. Taking g = 9.81, calculate the distance between the apples.',
    'two-apples', { 'A.t': 0.7, later: 0.05, g: 9.81 }, { find: 'dCm', value: cm(0.7, 0.75, 9.81), tol: 0.02 });
}

/* ── from-the-bridge: across, the ball keeps pace with the runner; up, −drop = uy·T − ½gT² ── */
{
  const B = (V, T, drop, g) => { const uy = (0.5 * g * T * T - drop) / T; return { uy, u: Math.hypot(V, uy), alpha: Math.atan2(uy, V) / D }; };
  let b = B(5, 2, 1.2, 9.8);
  add('exam', 'Edexcel. A girl on a footbridge throws a ball at the instant a jogger, running at a constant 5 m s⁻¹ along the path below, passes directly beneath her. The jogger catches the ball 2 s later at a point 1.2 m below the point of projection. Take g = 9.8. (a) Find the vertical component of the initial velocity. (b) Find the speed of projection.',
    'from-the-bridge', { V: 5, T: 2, drop: 1.2, g: 9.8 }, { find: 'u', value: r(b.u), tol: 0.002 });
  b = B(3, 1.5, 2, 10);
  add('messy', 'guy on a bridge throws ball as runner goes underneath at 3 m/s, runner catches it 1.5 s later 2 m below where it was thrown, what angle was it thrown at, g = 10',
    'from-the-bridge', { V: 3, T: 1.5, drop: 2, g: 10 }, { find: 'alpha', value: r(b.alpha, 2), tol: 0.01 });
  b = B(2, 1, 1, 10);
  add('child', 'My dad is on a little bridge and throws a ball just when I run under it. I run at 2 metres a second and I catch it 1 second later, 1 metre below his hand. How fast did it go up at the start? Gravity is 10.',
    'from-the-bridge', { V: 2, T: 1, drop: 1, g: 10 }, { find: 'uy', value: r(b.uy), tol: 0.002 });
  b = B(4.5, 2.2, 3, 9.8);
  add('plain', 'Someone on a footbridge throws a ball just as a runner going 4.5 m/s passes under them. The runner catches it 2.2 s later, 3 m below where it was thrown from. What was the speed of the throw? g = 9.8',
    'from-the-bridge', { V: 4.5, T: 2.2, drop: 3, g: 9.8 }, { find: 'u', value: r(b.u), tol: 0.002 });
  b = B(6, 1.8, 4, 9.8);
  add('esl', 'A man on a bridge throw a ball at the moment a cyclist pass under him with constant speed 6 m/s. The cyclist catch the ball 1.8 s after, 4 m lower than the point of throw. Find the angle of the throw with the horizontal. Use g = 9.8.',
    'from-the-bridge', { V: 6, T: 1.8, drop: 4, g: 9.8 }, { find: 'alpha', value: r(b.alpha, 2), tol: 0.01 });
  b = B(3.5, 2.6, 2.8, 9.8);
  add('teacher', 'Year 13 projectiles task: a ball is thrown from a footbridge as a runner moving at a steady 3.5 m/s passes directly underneath. She catches it 2.6 s later, 2.8 m below the point of release. g = 9.8. Students find the vertical component, the speed and the angle of projection.',
    'from-the-bridge', { V: 3.5, T: 2.6, drop: 2.8, g: 9.8 }, { find: 'uy', value: r(b.uy), tol: 0.002 });
  b = B(4, 2, 2.5, 9.81);
  add('distractor', 'At the 5 km mark of a 10 km race a marshal on a footbridge 6 m above the road throws a bottle as a runner wearing number 418 passes directly below at 4 m/s. The runner catches it 2 s later, 2.5 m below the point of release. Taking g = 9.81, find the speed of projection.',
    'from-the-bridge', { V: 4, T: 2, drop: 2.5, g: 9.81 }, { find: 'u', value: r(b.u), tol: 0.002 });
  b = B(5.5, 1.6, 1.5, 9.8);
  add('exam', 'OCR. A ball is projected from a point on a bridge at the instant a cyclist, travelling at a constant 5.5 m s⁻¹, passes directly underneath. The cyclist catches the ball 1.6 s later at a point 1.5 m vertically below the point of projection. Take g = 9.8. Find the angle of projection above the horizontal.',
    'from-the-bridge', { V: 5.5, T: 1.6, drop: 1.5, g: 9.8 }, { find: 'alpha', value: r(b.alpha, 2), tol: 0.01 });
  b = B(3, 2.4, 3.6, 9.8);
  add('exam', 'AQA. A ball is thrown from a footbridge just as a runner, moving at a constant speed of 3 m s⁻¹, passes underneath the point of projection. The runner catches the ball 2.4 seconds later, 3.6 m below the point of projection. Use g = 9.8. Find the speed with which the ball was thrown.',
    'from-the-bridge', { V: 3, T: 2.4, drop: 3.6, g: 9.8 }, { find: 'u', value: r(b.u), tol: 0.002 });
  b = B(4, 3, 5, 10);
  add('exam', 'CAIE. A boy on a bridge throws a ball as a girl on a scooter, moving with constant speed 4 m s⁻¹, passes directly below him. She catches the ball 3 s later, 5 m below the point from which it was thrown. Find the vertical component of the initial velocity. [Take g = 10.]',
    'from-the-bridge', { V: 4, T: 3, drop: 5, g: 10 }, { find: 'uy', value: r(b.uy), tol: 0.002 });
}

/* ── higher-than-far: the comparison of the greatest height with the range. R = u² sin 2θ / g; H > kR when tan θ > 4k ── */
{
  const R = (u, th, g) => u * u * Math.sin(2 * th * D) / g, star = (k) => Math.atan(4 * k) / D;
  add('exam', 'Edexcel. A particle is projected from level ground with speed u at angle θ above the horizontal. (a) Show that the range is (2u² sin θ cos θ)/g. (b) Find the set of acute angles for which the greatest height is greater than the range. Draw the case u = 15 m s⁻¹, θ = 70°, g = 9.8.',
    'higher-than-far', { u: 15, theta: 70, g: 9.8 }, { find: 'thStar', value: r(star(1), 2), tol: 0.01 });
  add('plain', 'At what launch angles does a ball thrown from flat ground go higher than half the distance it travels? Use 18 m/s at 65° as the example, g = 9.8.',
    'higher-than-far', { u: 18, theta: 65, ratio: 0.5, g: 9.8 }, { find: 'thStar', value: r(star(0.5), 2), tol: 0.01 });
  add('child', 'If I throw my ball really steep, does it go higher than it goes far? Say I throw it at 10 metres a second at 80 degrees. Gravity is 10.',
    'higher-than-far', { u: 10, theta: 80, g: 10 }, { find: 'R', value: r(R(10, 80, 10)), tol: 0.002 });
  add('messy', 'show range is 2u^2 sin cos over g then which angles make the max height bigger than the range, example 25 m/s at 40 degrees g 9.8',
    'higher-than-far', { u: 25, theta: 40, g: 9.8 }, { find: 'R', value: r(R(25, 40, 9.8)), tol: 0.002 });
  add('esl', 'For a projectile from horizontal ground, for which angles the maximum height is more big than two times the range? Example throw is 20 m/s and 85°, g = 9.81.',
    'higher-than-far', { u: 20, theta: 85, ratio: 2, g: 9.81 }, { find: 'thStar', value: r(star(2), 2), tol: 0.01 });
  add('teacher', 'Proof question for my Year 13s: derive the range of a projectile from level ground, then find the acute angles for which the greatest height exceeds the range. Use a throw of 12 m/s at 78° to illustrate, g = 9.8.',
    'higher-than-far', { u: 12, theta: 78, g: 9.8 }, { find: 'R', value: r(R(12, 78, 9.8)), tol: 0.002 });
  add('distractor', 'A 0.4 kg shot is put from level ground at 11 m/s at 35° (the athlete is 1.9 m tall, but treat the launch as from the ground). Taking g = 9.8, show that R = 2u² sin θ cos θ / g, find R, and say whether any acute angle would make the shot go higher than it goes far.',
    'higher-than-far', { u: 11, theta: 35, g: 9.8 }, { find: 'R', value: r(R(11, 35, 9.8)), tol: 0.002 });
  add('exam', 'OCR. A particle is projected with speed u m s⁻¹ at an angle θ above the horizontal from a point on horizontal ground. Show that its greatest height exceeds three times its range when tan θ > 12, and draw the motion for u = 20, θ = 87°, taking g = 9.8.',
    'higher-than-far', { u: 20, theta: 87, ratio: 3, g: 9.8 }, { find: 'thStar', value: r(star(3), 2), tol: 0.01 });
  add('exam', 'AQA. A ball is struck from level ground with speed 30 m s⁻¹ at 25° above the horizontal. Using g = 9.81, (a) show that the horizontal range is given by R = 2u² sin θ cos θ / g and find R; (b) find the acute angles of projection for which the greatest height would be more than the range.',
    'higher-than-far', { u: 30, theta: 25, g: 9.81 }, { find: 'R', value: r(R(30, 25, 9.81)), tol: 0.002 });
  add('messy', 'which angles make greatest height bigger than range?? use 16 ms 77 deg g 9.8',
    'higher-than-far', { u: 16, theta: 77, g: 9.8 }, { find: 'thStar', value: r(star(1), 2), tol: 0.01 });
}

/* ── land-together: ½gT² = U(T−d) + ½g(T−d)², so T = (Ud − ½gd²)/(U − gd) ── */
{
  const LT = (d, U, g) => { const T = (U * d - 0.5 * g * d * d) / (U - g * d); return 0.5 * g * T * T; };
  add('exam', 'Edexcel. A stone is released from rest from a point above the ground. One second later a second stone is thrown vertically downwards from the same point with speed 15 m s⁻¹. The two stones hit the ground at the same time. Taking g = 9.8, find the height of the point above the ground.',
    'land-together', { d: 1, U: 15, g: 9.8 }, { find: 'h', value: r(LT(1, 15, 9.8)), tol: 0.002 });
  add('messy', 'drop a stone then half a second later chuck another one straight down at 10 m/s from same spot they land together how high up are we g 10',
    'land-together', { d: 0.5, U: 10, g: 10 }, { find: 'h', value: r(LT(0.5, 10, 10)), tol: 0.002 });
  add('child', 'I drop a pebble, and 1 second later my sister throws a pebble straight down at 20 metres a second from the same place. They land at the same time! How high up are we? Gravity is 10.',
    'land-together', { d: 1, U: 20, g: 10 }, { find: 'h', value: r(LT(1, 20, 10)), tol: 0.002 });
  add('plain', 'One stone is let go, and 0.8 s later a second is thrown straight down at 12 m/s from the same spot. Both hit the ground together. How high is the spot? Take g = 9.81.',
    'land-together', { d: 0.8, U: 12, g: 9.81 }, { find: 'h', value: r(LT(0.8, 12, 9.81)), tol: 0.002 });
  add('esl', 'A ball is let fall from rest from a point. After 2 s, other ball is throw vertically down with 25 m/s from same point. They arrive on the ground in the same moment. Find the height of the point, g = 9.8.',
    'land-together', { d: 2, U: 25, g: 9.8 }, { find: 'h', value: r(LT(2, 25, 9.8)), tol: 0.002 });
  add('teacher', 'Short question for Year 12: stone A dropped from rest, stone B thrown vertically down 1.5 s later at 22 m/s from the same point; they land at the same instant. g = 9.8. Find the height.',
    'land-together', { d: 1.5, U: 22, g: 9.8 }, { find: 'h', value: r(LT(1.5, 22, 9.8)), tol: 0.002 });
  add('distractor', 'Standing 3 m from the edge of a platform, a student drops a 200 g stone, and 1 s later throws a 350 g stone down at 14.7 m/s from the same point. They strike the ground together. Taking g = 9.8, find the height of the point of release.',
    'land-together', { d: 1, U: 14.7, g: 9.8 }, { find: 'h', value: r(LT(1, 14.7, 9.8)), tol: 0.002 });
  add('exam', 'OCR. Particle P is released from rest at a height h m above the ground. 0.5 s later particle Q is projected vertically downwards from the same point with speed 9.8 m s⁻¹. P and Q reach the ground simultaneously. Take g = 9.8. Find h.',
    'land-together', { d: 0.5, U: 9.8, g: 9.8 }, { find: 'h', value: r(LT(0.5, 9.8, 9.8)), tol: 0.002 });
  add('exam', 'CAIE. A particle A is released from rest at a point O. One second later a particle B is projected vertically downwards from O with speed 18 m s⁻¹. A and B reach the ground at the same time. Find the height of O above the ground. [Take g = 10.]',
    'land-together', { d: 1, U: 18, g: 10 }, { find: 'h', value: r(LT(1, 18, 10)), tol: 0.002 });
  add('exam', 'WJEC. A stone is dropped from rest from a point 20 m above the ground. Half a second later a second stone is thrown vertically downwards from the same point, and the two stones reach the ground at the same instant. Taking g = 9.8, find the speed with which the second stone is thrown.',
    'land-together', { d: 0.5, h: 20, g: 9.8 }, { find: 'U', value: r((20 - 4.9 * (Math.sqrt(40 / 9.8) - 0.5) ** 2) / (Math.sqrt(40 / 9.8) - 0.5)), tol: 0.002 });
}

/* ── above-the-roof: it passes the roof ½·above either side of its top, at u/g ── */
{
  const roof = (u, above, g) => { const t1 = u / g - above / 2; return u * t1 - 0.5 * g * t1 * t1; };
  const mt = (u, h, Bu, B0, g) => { // A: ut − ½gt², B: h + Bu(t−B0) − ½g(t−B0)²; the difference is linear
    const f = (t) => u * t - 0.5 * g * t * t - (h + Bu * (t - B0) - 0.5 * g * (t - B0) ** 2); const a = f(B0), b = f(B0 + 1); return B0 - a / (b - a); };
  add('exam', 'Edexcel. A particle P is projected vertically upwards from the ground, beside a building, with speed 30 m s⁻¹. P is above the level of the roof for 2 s. Take g = 9.8. Find the height of the building.',
    'above-the-roof', { u: 30, above: 2, g: 9.8 }, { find: 'h', value: r(roof(30, 2, 9.8)), tol: 0.002 });
  add('exam', 'OCR. A ball is thrown vertically upwards with speed 25 m s⁻¹ from ground level next to a block of flats. It is above the roof of the block for 3 s. One second after the first ball is thrown, a second ball is thrown vertically upwards from the roof with speed 10 m s⁻¹. Take g = 10. (i) Find the height of the block. (ii) Find the time, after the first ball is thrown, at which the two balls are at the same height.',
    'above-the-roof', { u: 25, above: 3, 'B.u': 10, 'B.t0': 1, g: 10 }, { find: 'meet.t', value: r(mt(25, roof(25, 3, 10), 10, 1, 10)), tol: 0.002 });
  add('messy', 'thrown up from ground next to a building at 20 m/s, its above the roof for 2 secs, how tall is the building g=10',
    'above-the-roof', { u: 20, above: 2, g: 10 }, { find: 'h', value: r(roof(20, 2, 10)), tol: 0.002 });
  add('child', 'I throw my ball straight up next to our school at 15 metres a second and it is higher than the roof for 1 second. How tall is the school? Gravity is 10.',
    'above-the-roof', { u: 15, above: 1, g: 10 }, { find: 'h', value: r(roof(15, 1, 10)), tol: 0.002 });
  add('plain', 'A ball is thrown straight up at 22 m/s from the pavement beside a shop, and spends 2.5 s above the level of the shop roof. How tall is the shop? Use g = 9.81.',
    'above-the-roof', { u: 22, above: 2.5, g: 9.81 }, { find: 'h', value: r(roof(22, 2.5, 9.81)), tol: 0.002 });
  add('esl', 'One particle is throw vertical up from the ground near a building with 35 m/s. It stay over the level of the roof during 4 s. Find the height of the building. Take g = 9.8.',
    'above-the-roof', { u: 35, above: 4, g: 9.8 }, { find: 'h', value: r(roof(35, 4, 9.8)), tol: 0.002 });
  add('teacher', 'For my Year 12 group: a particle is thrown up from the ground at 40 m/s beside a building 60 m tall; 2 s later a second particle is thrown up from the roof at 15 m/s. g = 10. They find when the two are level.',
    'above-the-roof', { u: 40, h: 60, 'B.u': 15, 'B.t0': 2, g: 10 }, { find: 'meet.t', value: r(mt(40, 60, 15, 2, 10)), tol: 0.002 });
  add('distractor', 'A 0.3 kg ball is thrown vertically upwards at 28 m/s from the ground beside a 12-storey office block, and is above the roof of the block for 3 s. Take g = 9.8. Find the height of the block.',
    'above-the-roof', { u: 28, above: 3, g: 9.8 }, { find: 'h', value: r(roof(28, 3, 9.8)), tol: 0.002 });
  add('exam', 'AQA. A particle is projected vertically upwards from ground level with speed 30 m s⁻¹, alongside a building of height 40 m. One second later a second particle is projected vertically upwards from the roof of the building with speed 5 m s⁻¹. Using g = 10, find the time after the first particle is projected at which the particles are at the same height.',
    'above-the-roof', { u: 30, h: 40, 'B.u': 5, 'B.t0': 1, g: 10 }, { find: 'meet.t', value: r(mt(30, 40, 5, 1, 10)), tol: 0.002 });
  add('exam', 'CAIE. A small stone is projected vertically upwards from a point at the foot of a building with speed 24 m s⁻¹. The stone is above the level of the top of the building for a total of 2.4 s. Find the height of the building. [Take g = 10.]',
    'above-the-roof', { u: 24, above: 2.4, g: 10 }, { find: 'h', value: r(roof(24, 2.4, 10)), tol: 0.002 });
}

for (const x of rows) console.log(JSON.stringify(x));
