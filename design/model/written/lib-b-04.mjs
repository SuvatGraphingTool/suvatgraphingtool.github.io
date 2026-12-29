// lib-b-04 — there-and-back, parachute-stages, two-in-a-plane, three-models, off-the-bench, wall-in-a-letter.
// Paper values are worked here from the question's numbers, independently of the engine.
const P = (find, value, tol) => ({ find, value: +value.toFixed(4), tol: tol ?? Math.max(0.001, Math.abs(value) * 1e-5) });
const deg = (r) => r * 180 / Math.PI, sq = Math.sqrt;

// there and back: a car from rest to v in t1, steady t2, to rest in t3; then on foot back at w for tw,
// a stop of unknown length, and a jog back to the car at j — the whole lasting T
const trip = (v, t1, t2, t3, w, tw, j, T) => ({
  boxes: { T, back: 4, 's1.who': 'car', 's1.v': v, 's1.t': t1, 's2.who': 'car', 's2.v': v, 's2.t': t2, 's3.who': 'car', 's3.v': 0, 's3.t': t3,
    's4.who': 'foot', 's4.u': -w, 's4.v': -w, 's4.t': tw, 's5.who': 'foot', 's5.u': 0, 's5.v': 0, 's6.who': 'foot', 's6.u': j, 's6.v': j },
  shop: T - (t1 + t2 + t3 + tw + w * tw / j), X: v * t1 / 2 + v * t2 + v * t3 / 2,
});
// a parachute jump in three stages
const chute = ({ D, g = 9.8, t1, v1, a2, t2, v2 }) => {
  v1 ??= g * t1; t1 ??= v1 / g; v2 ??= v1 - a2 * t2; t2 ??= (v1 - v2) / a2;
  const s1 = v1 * t1 / 2, s2 = (v1 + v2) / 2 * t2, t3 = (D - s1 - s2) / v2;
  return { v1, v2, T: t1 + t2 + t3 };
};
// braking for a sign: steadily all the way; to the limit then hold; react, then to the limit and hold
const models = (u, D, a, L, r) => {
  const s1 = (u * u - L * L) / (2 * a), tl = (u - L) / a;
  return { v0: sq(u * u - 2 * a * D), t1: tl + (D - s1) / L, t2: r + tl + (D - u * r - s1) / L };
};
// a wall P·a out and Q·a high, landing beyond·a past it
const wall = (Pp, Q, b) => Q * (Pp + b) / (Pp * b);

const t1 = trip(12, 4, 20, 3, 1.5, 30, 3, 120), t2 = trip(10, 5, 30, 4, 1, 60, 4, 180), t3 = trip(8, 4, 10, 2, 1, 20, 2, 100),
  t4 = trip(20, 8, 15, 5, 2, 25, 5, 150), t5 = trip(15, 5, 10, 3, 1.5, 40, 3, 120), t6 = trip(9, 3, 12, 3, 1.2, 25, 2.5, 90),
  t7 = trip(14, 7, 16, 4, 2, 18, 4, 100), t8 = trip(18, 6, 14, 3, 1.8, 20, 4.5, 80), t9 = trip(16, 8, 25, 4, 2, 30, 5, 140),
  t10 = trip(24, 12, 10, 6, 1.6, 45, 4, 200);

const rows = [
  // ── there-and-back ──
  { voice: 'exam', input: 'Edexcel. A car starts from rest and accelerates uniformly to 12 m s⁻¹ in 4 s, travels at 12 m s⁻¹ for 20 s, then decelerates uniformly to rest in 3 s. The driver gets out and walks back along the road at 1.5 m s⁻¹ for 30 s to a shop, stays in the shop, and then jogs back to the car at 3 m s⁻¹. The whole motion, from the car setting off to the driver reaching it again, takes 120 s. (a) Sketch a velocity–time graph. (b) Find how long the driver spends in the shop.',
    output: { scenario: 'there-and-back', boxes: t1.boxes }, paper: P('S.4.t', t1.shop) },
  { voice: 'plain', input: 'I pulled away from rest, got to 10 m/s in 5 s, cruised for 30 s and stopped in 4 s. Then I walked back at 1 m/s for 60 s to a café, was inside for a while, and ran back to the car at 4 m/s. From pulling away to getting back to the car took 3 minutes. How far did the car go?',
    output: { scenario: 'there-and-back', boxes: t2.boxes }, paper: P('X', t2.X) },
  { voice: 'child', input: 'Mum drove our car from stopped up to 8 metres a second in 4 seconds, kept going for 10 seconds and then stopped in 2 seconds. Then we walked back at 1 metre a second for 20 seconds to the ice cream van, and then we ran back to the car at 2 metres a second. It all took 100 seconds. How long were we at the ice cream van?',
    output: { scenario: 'there-and-back', boxes: t3.boxes }, paper: P('S.4.t', t3.shop) },
  { voice: 'teacher', input: 'Graph question for Year 12: a car goes from rest to 20 m/s in 8 s, holds it for 15 s, brakes to rest in 5 s. The driver walks back at 2 m/s for 25 s to a shop, waits, then jogs back at 5 m/s; 150 s in total. Ask how far the car travels and how long the driver is in the shop.',
    output: { scenario: 'there-and-back', boxes: t4.boxes }, paper: P('X', t4.X) },
  { voice: 'messy', input: 'car speeds up 0 to 15 in 5s then 15 for 10s then stops in 3s, driver walks back 1.5 m/s for 40 s to shop then jogs back 3 m/s, total 2 mins how long in shop',
    output: { scenario: 'there-and-back', boxes: t5.boxes }, paper: P('S.4.t', t5.shop) },
  { voice: 'esl', input: 'A car start from rest and in 3 s its speed become 9 m/s, it go with constant speed during 12 s and then slow to stop in 3 s. The man walk back with 1.2 m/s during 25 s until the bank, he stay some time, then he run back to his car with 2.5 m/s. All this take 90 s. Find the acceleration of car at the start, and the time in the bank.',
    output: { scenario: 'there-and-back', boxes: t6.boxes }, paper: P('S.0.a', 3) },
  { voice: 'distractor', input: 'At 14:05 a red 2019 hatchback with 3 passengers pulls away from rest, reaching 14 m/s in 7 s. It holds that speed for 16 s and brakes to rest in 4 s. The driver walks back at 2 m/s for 18 s to a post office (open until 17:30), goes in, then jogs back to the car at 4 m/s. The whole thing takes 100 s. How long is the driver inside?',
    output: { scenario: 'there-and-back', boxes: t7.boxes }, paper: P('S.4.t', t7.shop) },
  { voice: 'exam', input: 'AQA. A car accelerates uniformly from rest to 18 m s⁻¹ in 6 s, moves at that speed for 14 s and then decelerates uniformly to rest in 3 s. Its driver walks back at 1.8 m s⁻¹ for 20 s to a shop, spends some time there and jogs back to the car at 4.5 m s⁻¹, 80 s after the car set off. (a) Find the car\'s acceleration as it sets off and as it stops. (b) Find the time spent in the shop.',
    output: { scenario: 'there-and-back', boxes: t8.boxes }, paper: P('S.2.a', -6) },
  { voice: 'exam', input: 'OCR. A car sets off from rest, reaching 16 m s⁻¹ after 8 s. It travels at this speed for 25 s and then slows uniformly to rest in 4 s. The driver then walks back at 2 m s⁻¹ for 30 s, stops for a time, and jogs back at 5 m s⁻¹, arriving at the car 140 s after it first set off. Find the total distance travelled by the car.',
    output: { scenario: 'there-and-back', boxes: t9.boxes }, paper: P('X', t9.X) },
  { voice: 'exam', input: 'CAIE. A car starts from rest and accelerates uniformly to 24 m s⁻¹ in 12 s, continues at this speed for 10 s and then decelerates to rest in 6 s. The driver walks back at 1.6 m s⁻¹ for 45 s to a shop, stays there, and then jogs back to the car at 4 m s⁻¹. The total time is 200 s. Find the time the driver spends in the shop.',
    output: { scenario: 'there-and-back', boxes: t10.boxes }, paper: P('S.4.t', t10.shop) },

  // ── parachute-stages ──
  { voice: 'exam', input: 'Edexcel. A parachutist steps out of a hovering helicopter 800 m above the ground and falls freely for 4 s. Her parachute then opens and she decelerates uniformly at 9 m s⁻² for 3 s, after which she falls at constant speed to the ground. Take g = 9.8. Find the total time from leaving the helicopter to reaching the ground.',
    output: { scenario: 'parachute-stages', boxes: { g: 9.8, D: 800, t1: 4, a2: 9, t2: 3 } }, paper: P('J.T', chute({ D: 800, t1: 4, a2: 9, t2: 3 }).T) },
  { voice: 'plain', input: 'A skydiver jumps from 1200 m and falls freely for 5 seconds. Her chute then slows her at 15 m/s² until she is doing 4 m/s, and she drifts down at that speed. How long does the whole jump take?',
    output: { scenario: 'parachute-stages', boxes: { D: 1200, t1: 5, a2: 15, v2: 4 } }, paper: P('J.T', chute({ D: 1200, t1: 5, a2: 15, v2: 4 }).T) },
  { voice: 'child', input: 'I dropped my toy parachute man from the 30 metre high balcony. He fell for 1 second and then his parachute opened and slowed him down by 8 every second for 1 second, then he floated down steady. How fast was he going when he was floating?',
    output: { scenario: 'parachute-stages', boxes: { D: 30, t1: 1, a2: 8, t2: 1 } }, paper: P('J.v2', 9.8 - 8) },
  { voice: 'teacher', input: 'Set a parachute question: jump from 1000 m, free fall until the speed is 50 m/s, then a deceleration of 11 m/s² down to 6 m/s, then steady. g = 10. They find the total time.',
    output: { scenario: 'parachute-stages', boxes: { g: 10, D: 1000, v1: 50, a2: 11, v2: 6 } }, paper: P('J.T', chute({ D: 1000, g: 10, v1: 50, a2: 11, v2: 6 }).T) },
  { voice: 'messy', input: 'parachutist free falls 3 secs then decels 10 m/s2 for 2 s, jumped from 600m, g 10, how fast when chute opens and total time',
    output: { scenario: 'parachute-stages', boxes: { g: 10, D: 600, t1: 3, a2: 10, t2: 2 } }, paper: P('J.T', chute({ D: 600, g: 10, t1: 3, a2: 10, t2: 2 }).T) },
  { voice: 'esl', input: 'A parachutist jump from a plane at height 2000 m. She fall free for 6 seconds, then the parachute open and she decelerate 12 m/s² during 4 s, after this she fall with constant velocity. g = 9.8. Find this constant velocity.',
    output: { scenario: 'parachute-stages', boxes: { g: 9.8, D: 2000, t1: 6, a2: 12, t2: 4 } }, paper: P('J.v2', 58.8 - 48) },
  { voice: 'distractor', input: 'A 75 kg parachutist carrying 12 kg of kit leaves a plane flying at 50 m/s, 1500 m up. She falls freely for 4 s, then her canopy slows her at 13 m/s² for 2.5 s, and she descends steadily after that. How long does she take to reach the ground?',
    output: { scenario: 'parachute-stages', boxes: { D: 1500, t1: 4, a2: 13, t2: 2.5 } }, paper: P('J.T', chute({ D: 1500, t1: 4, a2: 13, t2: 2.5 }).T) },
  { voice: 'exam', input: 'AQA. A skydiver falls from rest freely for 3 s, then opens her parachute and decelerates at 8 m s⁻² for 3 s, then descends at constant speed. She reaches the ground 90 s after jumping. Take g = 9.8. Find the height from which she jumped.',
    output: { scenario: 'parachute-stages', boxes: { g: 9.8, T: 90, t1: 3, a2: 8, t2: 3 } }, paper: P('J.D', 44.1 + (29.4 + 5.4) / 2 * 3 + 5.4 * 84) },
  { voice: 'exam', input: 'OCR. A parachutist jumps from a height of 900 m and falls freely for 3.5 s before her parachute opens. She then decelerates at 10 m s⁻² for 2.5 s and afterwards falls at constant speed. Take g = 9.8. (i) Find her speed when the parachute opens. (ii) Find the constant speed.',
    output: { scenario: 'parachute-stages', boxes: { g: 9.8, D: 900, t1: 3.5, a2: 10, t2: 2.5 } }, paper: P('J.v1', 34.3) },
  { voice: 'exam', input: 'CAIE 9709. A parachutist jumps from a height of 1200 m and falls freely for 4 s. The parachute then opens and she decelerates uniformly at 7 m s⁻² for 5 s, then moves at constant speed until she lands. Take g = 10. Find the total time taken.',
    output: { scenario: 'parachute-stages', boxes: { g: 10, D: 1200, t1: 4, a2: 7, t2: 5 } }, paper: P('J.T', chute({ D: 1200, g: 10, t1: 4, a2: 7, t2: 5 }).T) },

  // ── two-in-a-plane ──
  { voice: 'exam', input: 'Edexcel M1. [i and j are unit vectors due east and due north, distances in km.] At noon ship A is at the origin moving with velocity (6i + 8j) km h⁻¹ and ship B is at (20i + 2j) km moving with velocity (−2i + 6j) km h⁻¹. (a) Find the speed of A. (b) Find the time at which A is due west of B. (c) Find the distance between the ships at that time.',
    output: { scenario: 'two-in-a-plane', boxes: { units: 'km', look: 'ships', 'A.r0.x': 0, 'A.r0.y': 0, 'A.v.x': 6, 'A.v.y': 8, 'B.r0.x': 20, 'B.r0.y': 2, 'B.v.x': -2, 'B.v.y': 6, due: 'W' } }, paper: P('answers.0.t', 1) },
  { voice: 'plain', input: 'Two boats on a lake: A starts at (i + 2j) km moving at (3i + 4j) km/h, B starts at (10i − 4j) km moving at (−i + 7j) km/h. When is A due west of B, and how far apart are they then?',
    output: { scenario: 'two-in-a-plane', boxes: { units: 'km', look: 'ships', 'A.r0.x': 1, 'A.r0.y': 2, 'A.v.x': 3, 'A.v.y': 4, 'B.r0.x': 10, 'B.r0.y': -4, 'B.v.x': -1, 'B.v.y': 7, due: 'W' } }, paper: P('answers.0.dist', 1) },
  { voice: 'child', input: 'Two birds fly over the park. Bird A starts at 0 and flies 2 i plus 1 j metres every second. Bird B starts at 30 i plus 20 j and flies minus 1 i every second. When is bird A right underneath bird B on the map, so due south of it?',
    output: { scenario: 'two-in-a-plane', boxes: { units: 'm', look: 'birds', 'A.r0.x': 0, 'A.r0.y': 0, 'A.v.x': 2, 'A.v.y': 1, 'B.r0.x': 30, 'B.r0.y': 20, 'B.v.x': -1, 'B.v.y': 0, due: 'S' } }, paper: P('answers.0.t', 10) },
  { voice: 'teacher', input: 'For the vectors lesson: ship A starts at 10i km with velocity (−5i + 12j) km/h; ship B starts at −10j km with velocity 3j km/h. Ask for the speed of A, and when A is due north of B.',
    output: { scenario: 'two-in-a-plane', boxes: { units: 'km', look: 'ships', 'A.r0.x': 10, 'A.r0.y': 0, 'A.v.x': -5, 'A.v.y': 12, 'B.r0.x': 0, 'B.r0.y': -10, 'B.v.x': 0, 'B.v.y': 3, due: 'N' } }, paper: P('heads.0.sp', 13) },
  { voice: 'messy', input: 'ship A at 3i+4j km moving 2i+j km/h, ship B at 15i+j km moving -i+2j km/h, when is B due east of A',
    output: { scenario: 'two-in-a-plane', boxes: { units: 'km', look: 'ships', 'A.r0.x': 3, 'A.r0.y': 4, 'A.v.x': 2, 'A.v.y': 1, 'B.r0.x': 15, 'B.r0.y': 1, 'B.v.x': -1, 'B.v.y': 2, due: 'E', bOfA: 'BofA' } }, paper: P('answers.0.t', 3) },
  { voice: 'esl', input: 'Two ships. Ship A begin at origin with velocity (4i + 3j) km/h and ship B begin at (6i + 20j) km with velocity (3i − 4j) km/h. Find the speed of ship B, and find when ship A is due north of ship B.',
    output: { scenario: 'two-in-a-plane', boxes: { units: 'km', look: 'ships', 'A.r0.x': 0, 'A.r0.y': 0, 'A.v.x': 4, 'A.v.y': 3, 'B.r0.x': 6, 'B.r0.y': 20, 'B.v.x': 3, 'B.v.y': -4, due: 'N' } }, paper: P('heads.1.sp', 5) },
  { voice: 'distractor', input: 'At noon a ferry A carrying 300 passengers is at (5i) km moving at (10i + 10j) km/h, and a 12 m fishing boat B is at (30i + 5j) km moving at 5j km/h. The sea temperature is 14 °C. When is the ferry due west of the fishing boat?',
    output: { scenario: 'two-in-a-plane', boxes: { units: 'km', look: 'ships', 'A.r0.x': 5, 'A.r0.y': 0, 'A.v.x': 10, 'A.v.y': 10, 'B.r0.x': 30, 'B.r0.y': 5, 'B.v.x': 0, 'B.v.y': 5, due: 'W' } }, paper: P('answers.0.t', 1) },
  { voice: 'exam', input: 'AQA. Two boats move with constant velocities. Boat A starts at (−4i + 6j) km with velocity (5i − 2j) km h⁻¹; boat B starts at (10i − 9j) km with velocity (i + 3j) km h⁻¹. (a) Find when A is due west of B. (b) Find the distance between the boats at this time.',
    output: { scenario: 'two-in-a-plane', boxes: { units: 'km', look: 'ships', 'A.r0.x': -4, 'A.r0.y': 6, 'A.v.x': 5, 'A.v.y': -2, 'B.r0.x': 10, 'B.r0.y': -9, 'B.v.x': 1, 'B.v.y': 3, due: 'W' } }, paper: P('answers.0.dist', 2) },
  { voice: 'exam', input: 'OCR. Ship A starts from (2i + j) km and moves with velocity (i + 3j) km h⁻¹. Ship B starts from (−4i + 20j) km and moves with velocity (3i + j) km h⁻¹. Find the time at which A is due south of B and the distance between them then.',
    output: { scenario: 'two-in-a-plane', boxes: { units: 'km', look: 'ships', 'A.r0.x': 2, 'A.r0.y': 1, 'A.v.x': 1, 'A.v.y': 3, 'B.r0.x': -4, 'B.r0.y': 20, 'B.v.x': 3, 'B.v.y': 1, due: 'S' } }, paper: P('answers.0.dist', 13) },
  { voice: 'exam', input: 'CAIE. Two model boats on a pond start at the same moment: A from the origin with velocity (2i + j) m s⁻¹, B from (40i − 10j) m with velocity (−2i + 3j) m s⁻¹. Find when A is due west of B and how far apart they are then.',
    output: { scenario: 'two-in-a-plane', boxes: { units: 'm', look: 'ships', 'A.r0.x': 0, 'A.r0.y': 0, 'A.v.x': 2, 'A.v.y': 1, 'B.r0.x': 40, 'B.r0.y': -10, 'B.v.x': -2, 'B.v.y': 3, due: 'W' } }, paper: P('answers.0.dist', 20) },

  // ── three-models ──
  { voice: 'exam', input: 'Edexcel. A car travelling at 30 m s⁻¹ passes a point 60 m before a sign with a speed limit of 20 m s⁻¹. It can decelerate at 5 m s⁻². (a) In model 1 it decelerates all the way to the sign: find its speed at the sign. (b) In model 2 it decelerates to 20 m s⁻¹ and then keeps that speed: find the time to reach the sign. (c) In model 3 the driver takes 0.3 s to react before braking as in model 2: find the time now.',
    output: { scenario: 'three-models', boxes: { u: 30, D: 60, a: 5, limit: 20, react: 0.3 } }, paper: P('models.0.vSign', models(30, 60, 5, 20, 0.3).v0) },
  { voice: 'plain', input: "I'm doing 20 m/s when I see a sign 50 m ahead with a limit of 12 m/s. If I brake at 3.5 m/s² down to 12 and then hold it, how long until I reach the sign? My reaction time is about 0.5 s if that matters.",
    output: { scenario: 'three-models', boxes: { u: 20, D: 50, a: 3.5, limit: 12, react: 0.5 } }, paper: P('models.1.tSign', models(20, 50, 3.5, 12, 0.5).t1) },
  { voice: 'child', input: "Dad's car is going 15 metres a second and there's a school sign 40 metres away that says go 8. If he slows down by 2 every second all the way, how fast is he going at the sign? Is that slow enough?",
    output: { scenario: 'three-models', boxes: { u: 15, D: 40, a: 2, limit: 8 } }, paper: P('models.0.vSign', models(15, 40, 2, 8, 0).v0) },
  { voice: 'teacher', input: 'Modelling task: a car at 24 m/s is 70 m from a 14 m/s limit sign, braking at 4 m/s², and the driver reacts in 0.25 s. Have the class compare the three models and find the time to the sign when the reaction time is included.',
    output: { scenario: 'three-models', boxes: { u: 24, D: 70, a: 4, limit: 14, react: 0.25 } }, paper: P('models.2.tSign', models(24, 70, 4, 14, 0.25).t2) },
  { voice: 'messy', input: 'car 18 m/s sign 45 m away limit 10 brakes 3.2 reaction 0.4s speed at the sign if it brakes all the way and how long each way',
    output: { scenario: 'three-models', boxes: { u: 18, D: 45, a: 3.2, limit: 10, react: 0.4 } }, paper: P('models.0.vSign', 6) },
  { voice: 'esl', input: 'A car is moving with 22 m/s and there is a sign of speed limit 12 m/s at distance 55 m. The car can decelerate with 4 m/s² and the driver need 0.3 s to react. If the car slows until 12 m/s and then keep this speed, how much time to arrive at the sign?',
    output: { scenario: 'three-models', boxes: { u: 22, D: 55, a: 4, limit: 12, react: 0.3 } }, paper: P('models.1.tSign', models(22, 55, 4, 12, 0.3).t1) },
  { voice: 'distractor', input: 'A 1400 kg car with 4 passengers is doing 28 m/s on the A40 when the driver, 42, sees a sign 90 m ahead with an 18 m/s limit. The car decelerates at 3.5 m/s² and the driver\'s reaction time is 0.6 s. If the car brakes all the way to the sign, how fast is it going there?',
    output: { scenario: 'three-models', boxes: { u: 28, D: 90, a: 3.5, limit: 18, react: 0.6 } }, paper: P('models.0.vSign', models(28, 90, 3.5, 18, 0.6).v0) },
  { voice: 'exam', input: 'AQA. A driver travelling at 26 m s⁻¹ sees a speed-limit sign 80 m ahead showing 15 m s⁻¹. After a reaction time of 0.5 s she brakes at 4.5 m s⁻² until her speed is 15 m s⁻¹ and then continues at that speed. Find the time taken to reach the sign.',
    output: { scenario: 'three-models', boxes: { u: 26, D: 80, a: 4.5, limit: 15, react: 0.5 } }, paper: P('models.2.tSign', models(26, 80, 4.5, 15, 0.5).t2) },
  { voice: 'exam', input: 'OCR. A car moving at 32 m s⁻¹ is 100 m from a sign with a limit of 20 m s⁻¹. The car decelerates at 6 m s⁻² until it reaches 20 m s⁻¹ and then travels at constant speed. The driver\'s reaction time is 0.4 s. (i) Ignoring the reaction time, find how long it takes to reach the sign. (ii) Including it, find the time.',
    output: { scenario: 'three-models', boxes: { u: 32, D: 100, a: 6, limit: 20, react: 0.4 } }, paper: P('models.1.tSign', 4.4) },
  { voice: 'exam', input: 'CAIE. A car travels at 20 m s⁻¹ towards a sign 36 m away showing a speed limit of 10 m s⁻¹. The car can decelerate at 5 m s⁻² and the driver has a reaction time of 0.2 s. Using the model in which the driver reacts, slows to the limit and then holds it, find the time to reach the sign.',
    output: { scenario: 'three-models', boxes: { u: 20, D: 36, a: 5, limit: 10, react: 0.2 } }, paper: P('models.2.tSign', 2.4) },

  // ── off-the-bench ──
  { voice: 'exam', input: 'Edexcel. A ball bearing rolls off the edge of a horizontal bench. Two vertical strips of foil are placed so that the first is at the edge of the bench and the second is 0.6 m further out horizontally. The ball breaks the two strips 0.15 s apart. Take g = 9.81. Find the speed with which the ball leaves the bench.',
    output: { scenario: 'off-the-bench', boxes: { look: 'foil', g: 9.81, d: 0.6, tGap: 0.15 } }, paper: P('u', 4) },
  { voice: 'plain', input: 'A marble rolls off the edge of a table and breaks two paper strips hung 0.45 m apart, the first right at the edge. A phone timer shows 0.1 s between the two breaks. How fast did it leave the table?',
    output: { scenario: 'off-the-bench', boxes: { look: 'table', d: 0.45, tGap: 0.1 } }, paper: P('u', 4.5) },
  { voice: 'child', input: 'My marble rolled off the table and went through two paper strips that were 30 cm apart, and it took 0.2 seconds between them. How fast was my marble going?',
    output: { scenario: 'off-the-bench', boxes: { look: 'table', d: 0.3, tGap: 0.2 } }, paper: P('u', 1.5) },
  { voice: 'teacher', input: 'Practical write-up question: a ball bearing leaves the bench and breaks foil strips 0.8 m apart, 0.2 s apart, the first at the edge; the second strip\'s centre is 20 cm lower than the first. g = 9.81. Is the second strip broken at its centre?',
    output: { scenario: 'off-the-bench', boxes: { look: 'foil', g: 9.81, d: 0.8, tGap: 0.2, drop: 0.2 } }, paper: P('fall', 4.905 * 0.04) },
  { voice: 'messy', input: 'ball bearing off bench thru 2 foil strips 0.5m apart 0.12 s apart, 2nd strip 7cm lower is it hit at centre g 9.8',
    output: { scenario: 'off-the-bench', boxes: { look: 'foil', g: 9.8, d: 0.5, tGap: 0.12, drop: 0.07 } }, paper: P('fall', 4.9 * 0.0144) },
  { voice: 'esl', input: 'A small steel ball leave the edge of a bench which is 0.9 m high, moving horizontally. It break two foils, the distance between them is 0.36 m and the time between is 0.09 s. Find the speed of the ball when it leave the bench.',
    output: { scenario: 'off-the-bench', boxes: { look: 'foil', H: 0.9, d: 0.36, tGap: 0.09 } }, paper: P('u', 4) },
  { voice: 'distractor', input: 'In lesson 3, in room B12, a class of 24 fires a 5 g ball bearing off an 85 cm high bench through two foil strips 40 cm apart; the strips break 0.16 s apart. Find the speed of the ball as it leaves the bench.',
    output: { scenario: 'off-the-bench', boxes: { look: 'foil', H: 0.85, d: 0.4, tGap: 0.16 } }, paper: P('u', 2.5) },
  { voice: 'exam', input: 'AQA. A ball is projected horizontally with speed 3 m s⁻¹ from the edge of a table 1.0 m above the floor. Take g = 9.8. Find the horizontal distance from the edge of the table to where the ball lands.',
    output: { scenario: 'off-the-bench', boxes: { look: 'table', u: 3, H: 1, g: 9.8 } }, paper: P('R', 3 * sq(2 / 9.8)) },
  { voice: 'exam', input: 'OCR. In an experiment a ball bearing leaves a bench of height 1.2 m horizontally and breaks two strips of foil 0.5 m apart, taking 0.125 s between them. Take g = 9.81. (i) Find the speed at which it leaves the bench. (ii) Find how far from the bench it lands.',
    output: { scenario: 'off-the-bench', boxes: { look: 'foil', g: 9.81, H: 1.2, d: 0.5, tGap: 0.125 } }, paper: P('u', 4) },
  { voice: 'exam', input: 'CAIE. A small ball is fired horizontally off a bench and passes through two thin foil sheets 0.3 m apart horizontally, the first at the edge, in 0.1 s. The centre of the second sheet is 5 cm below the edge. Take g = 10. Show that the ball breaks the second sheet at its centre.',
    output: { scenario: 'off-the-bench', boxes: { look: 'foil', g: 10, d: 0.3, tGap: 0.1, drop: 0.05 } }, paper: P('fall', 0.05) },

  // ── wall-in-a-letter ──
  { voice: 'exam', input: 'Edexcel. A ball is projected from a point O on level ground. It just clears a wall of height a at a horizontal distance 2a from O and lands at a point 2a beyond the wall. (a) Find the angle of projection. (b) Given the speed of projection is 21 m s⁻¹ and g = 9.8, find a.',
    output: { scenario: 'wall-in-a-letter', boxes: { g: 9.8, P: 2, Q: 1, beyond: 2, u: 21 } }, paper: P('theta', 45) },
  { voice: 'plain', input: 'A ball kicked from the ground just clears a wall that is a distance a away and 0.75a tall, then lands another a beyond the wall. It was kicked at 15 m/s. At what angle?',
    output: { scenario: 'wall-in-a-letter', boxes: { P: 1, Q: 0.75, beyond: 1, u: 15 } }, paper: P('theta', deg(Math.atan(wall(1, 0.75, 1)))) },
  { voice: 'child', input: 'I kicked my ball over the garden fence and it only just got over! Calling the length a: the fence is 3a away and a high, and the ball landed 3a past it. I kicked it at 10 metres a second. What angle did I kick it at?',
    output: { scenario: 'wall-in-a-letter', boxes: { P: 3, Q: 1, beyond: 3, u: 10 } }, paper: P('theta', deg(Math.atan(wall(3, 1, 3)))) },
  { voice: 'teacher', input: 'A projectile in letters for the class: it just clears a wall 2a away and a high and lands a beyond it. The speed is 20 m/s, g = 9.8. They find the angle, then a.',
    output: { scenario: 'wall-in-a-letter', boxes: { g: 9.8, P: 2, Q: 1, beyond: 1, u: 20 } }, paper: P('a', 400 * (2 * 1.5 / 3.25) / 9.8 / 3) },
  { voice: 'messy', input: 'ball just clears wall 4a away height a lands a beyond the wall what angle, speed 30 g 10',
    output: { scenario: 'wall-in-a-letter', boxes: { g: 10, P: 4, Q: 1, beyond: 1, u: 30 } }, paper: P('theta', deg(Math.atan(1.25))) },
  { voice: 'esl', input: 'A ball is projected from the ground and it pass just over a wall. The wall is at distance a and the height of wall is 0.4a. The ball fall on the ground at 2a after the wall, and its speed of projection is 18 m/s. Find the angle of projection.',
    output: { scenario: 'wall-in-a-letter', boxes: { P: 1, Q: 0.4, beyond: 2, u: 18 } }, paper: P('theta', deg(Math.atan(0.6))) },
  { voice: 'distractor', input: 'A ball of mass 0.45 kg is kicked over an old wall built in 1850. It just clears the wall, which is 3a from the kicker and 1.5a high, and lands 2a beyond it. The kick is at 25 m/s; g = 9.8. Find the greatest height of the ball.',
    output: { scenario: 'wall-in-a-letter', boxes: { g: 9.8, P: 3, Q: 1.5, beyond: 2, u: 25 } }, paper: P('Hmax', 625 * (1.5625 / 2.5625) / 19.6) },
  { voice: 'exam', input: 'AQA. A particle projected from O just clears a wall of height 0.6a at a horizontal distance a from O, and lands on the ground 4a beyond the wall. (a) Show that tan θ = 3/4. (b) The speed of projection is 35 m s⁻¹. Taking g = 9.8, find a.',
    output: { scenario: 'wall-in-a-letter', boxes: { g: 9.8, P: 1, Q: 0.6, beyond: 4, u: 35 } }, paper: P('a', 1225 * 0.96 / 9.8 / 5) },
  { voice: 'exam', input: 'OCR. A ball is projected from ground level, passes just over the top of a wall of height 0.5a which is 2a horizontally from the point of projection, and lands 2a beyond the wall. (i) Find the angle of projection. (ii) The speed of projection is 24 m s⁻¹. Find a.',
    output: { scenario: 'wall-in-a-letter', boxes: { P: 2, Q: 0.5, beyond: 2, u: 24 } }, paper: P('theta', deg(Math.atan(0.5))) },
  { voice: 'exam', input: 'CAIE. A ball is projected with speed 20 m s⁻¹ from a point on horizontal ground and just clears a wall of height 0.8a whose foot is a from the point of projection; it lands a beyond the wall. Take g = 10. Find the greatest height of the ball.',
    output: { scenario: 'wall-in-a-letter', boxes: { g: 10, P: 1, Q: 0.8, beyond: 1, u: 20 } }, paper: P('Hmax', 400 * (2.56 / 3.56) / 20) },
];
for (const r of rows) console.log(JSON.stringify({ input: r.input, output: r.output, voice: r.voice, ...(r.paper ? { paper: r.paper } : {}) }));
