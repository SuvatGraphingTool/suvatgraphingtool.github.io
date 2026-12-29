// twelve-02 — dropped, thrown straight down, off a platform flat, up off a platform, down off a platform.
// No cliff, tower, building, bridge, well, diving board or balloon is named here: those are the library's
// from-a-height (worker/src/schema.js). Paper values worked from the textbook formula.
const G = 9.81;
const r = (x, d = 3) => +x.toFixed(d);
const P = (find, value, tol) => ({ find, value, ...(tol != null ? { tol } : {}) });
const rad = (d) => (d * Math.PI) / 180;
const dropT = (h, g = G) => Math.sqrt((2 * h) / g);
const dropV = (h, g = G) => Math.sqrt(2 * g * h);
const downT = (u, h, g = G) => (-u + Math.sqrt(u * u + 2 * g * h)) / g;
// launched at th (degrees, + up, − down) from height h: time to the ground
const tLand = (u, th, h, g = G) => { const uy = u * Math.sin(rad(th)); return (uy + Math.sqrt(uy * uy + 2 * g * h)) / g; };
const xLand = (u, th, h, g = G) => u * Math.cos(rad(th)) * tLand(u, th, h, g);
const vLand = (u, h, g = G) => Math.sqrt(u * u + 2 * g * h);

const rows = [
  // ── dropped ──
  ['A particle is released from rest at a point 20 m above horizontal ground. Find the time it takes to reach the ground. (g = 9.8)', 'exam',
    { scenario: 'dropped', h: 20, g: 9.8 }, P('f.tFlight', r(dropT(20, 9.8)), 0.005)],
  ['if i drop my teddy off the top bunk, which is 1.5 metres high, how fast is it going when it hits the floor?', 'child',
    { scenario: 'dropped', h: 1.5 }, P('f.vLanding', r(dropV(1.5)), 0.005)],
  ['A stone falls from rest and takes 2.5 s to reach the ground. Taking g = 10, find the height from which it fell.', 'exam',
    { scenario: 'dropped', t: 2.5, g: 10 }, P('params.h', 31.25, 0.01)],
  ['how long does it take for a phone to fall 1.2 m to the floor', 'plain',
    { scenario: 'dropped', h: 1.2 }, P('f.tFlight', r(dropT(1.2)), 0.005)],
  ['dropped a coin from 80 metres how fast does it hit', 'messy',
    { scenario: 'dropped', h: 80 }, P('f.vLanding', r(dropV(80)), 0.01)],
  ['A heavy ball is let fall from a height and strikes the ground at 14 m s⁻¹. Taking g = 9.8, find the height it fell from.', 'exam',
    { scenario: 'dropped', v: 14, g: 9.8 }, P('params.h', 10, 0.01)],
  ['Please set a starter: an apple, mass 150 g, falls from rest from a branch 3.2 m up. Pupils find its speed on landing. g = 10.', 'teacher',
    { scenario: 'dropped', h: 3.2, g: 10 }, P('f.vLanding', 8, 0.005)],
  ['A object is let go from 45 metre high, without speed at start. In how much seconds it touch the ground? Use g=10.', 'esl',
    { scenario: 'dropped', h: 45, g: 10 }, P('f.tFlight', 3, 0.005)],
  ['On Mars (g = 3.7), a rover drops a sample capsule from 2 m above the surface. How long does it take to land?', 'plain',
    { scenario: 'dropped', h: 2, g: 3.7 }, P('f.tFlight', r(dropT(2, 3.7)), 0.005)],
  ['A 5 kg bag of flour and a 1 kg bag are both let go from 6 m at 10:15. How long does the 5 kg bag take to land? Ignore air resistance.', 'distractor',
    { scenario: 'dropped', h: 6 }, P('f.tFlight', r(dropT(6)), 0.005)],
  ['how high is it if a dropped pebble takes one point eight seconds to land', 'messy',
    { scenario: 'dropped', t: 1.8 }, P('params.h', r(0.5 * G * 1.8 * 1.8), 0.01)],
  ['AQA: A particle is dropped from rest from a height of 50 m above the ground. Find (a) the speed of the particle as it hits the ground, (b) the time taken.', 'exam',
    { scenario: 'dropped', h: 50 }, P('f.vLanding', r(dropV(50)), 0.01)],
  ['my ice lolly fell off my hand from 1 metre how long did it take', 'child',
    { scenario: 'dropped', h: 1 }, P('f.tFlight', r(dropT(1)), 0.005)],

  // ── down ──
  ['A ball is thrown vertically downwards with speed 5 m s⁻¹ from a point 30 m above the ground. Find the speed with which it hits the ground. (g = 9.8)', 'exam',
    { scenario: 'down', h: 30, u: 5, g: 9.8 }, P('f.vLanding', r(vLand(5, 30, 9.8)), 0.01)],
  ['A stone is projected vertically downwards at 4 m/s from a height of 18 m. How long before it lands?', 'plain',
    { scenario: 'down', h: 18, u: 4 }, P('f.tFlight', r(downT(4, 18)), 0.005)],
  ['throwing a ball straight down at 10 from 25 m up how long', 'messy',
    { scenario: 'down', h: 25, u: 10 }, P('f.tFlight', r(downT(10, 25)), 0.005)],
  ['If I throw my rubber duck down from the top of the stairs, 3 metres, at 2 metres a second, how fast does it hit the bottom?', 'child',
    { scenario: 'down', h: 3, u: 2 }, P('f.vLanding', r(vLand(2, 3)), 0.005)],
  ['CAIE: A particle is projected vertically downwards from a point 40 m above the ground with speed 10 m s⁻¹. Find the time taken for the particle to reach the ground. [g = 10]', 'exam',
    { scenario: 'down', h: 40, u: 10, g: 10 }, P('f.tFlight', 2, 0.005)],
  ['A ball is thrown vertically downwards from 15 m and reaches the ground 1 s later. Taking g = 10, find the speed with which it was thrown.', 'exam',
    { scenario: 'down', h: 15, t: 1, g: 10 }, P('params.u', 10, 0.01)],
  ['A stone is thrown down vertically with velocity 8 m/s from height 12 m. What speed it has at ground?', 'esl',
    { scenario: 'down', h: 12, u: 8 }, P('f.vLanding', r(vLand(8, 12)), 0.01)],
  ['Exam warm-up: a 200 g ball is thrown straight down at 6 m s⁻¹ from 9 m above a 20 m wide car park. How long until it lands?', 'distractor',
    { scenario: 'down', h: 9, u: 6 }, P('f.tFlight', r(downT(6, 9)), 0.005)],
  ['For a plenary: a ball is thrown vertically downwards at 3 m/s and hits the ground at 13 m/s. Students find the height. g = 10.', 'teacher',
    { scenario: 'down', u: 3, v: 13, g: 10 }, P('params.h', 8, 0.01)],

  // ── platform (thrown horizontally) ──
  ['A particle is projected horizontally with speed 15 m s⁻¹ from a point 20 m above horizontal ground. Find the horizontal distance it travels before hitting the ground. (g = 9.8)', 'exam',
    { scenario: 'platform', h: 20, u: 15, g: 9.8 }, P('f.range', r(15 * dropT(20, 9.8)), 0.01)],
  ['how far does a ball go if i throw it flat at 12 m/s from 2 m up', 'plain',
    { scenario: 'platform', h: 2, u: 12 }, P('f.range', r(12 * dropT(2)), 0.01)],
  ['if i roll my marble off the kitchen counter at 1 metre per second and the counter is 0.9 metres high, how far from the counter does it land?', 'child',
    { scenario: 'platform', h: 0.9, u: 1 }, P('f.range', r(dropT(0.9)), 0.005)],
  ['A ball is projected horizontally from a point 45 m above the ground and lands 60 m from the point vertically below. Taking g = 10, find the speed of projection.', 'exam',
    { scenario: 'platform', h: 45, s: 60, g: 10 }, P('params.u', 20, 0.01)],
  ['Edexcel: A stone is thrown horizontally with speed 21 m s⁻¹ from a point P, 24.5 m above level ground. (a) Find the time taken to reach the ground. (b) Find the speed of the stone as it hits the ground. Take g = 9.8.', 'exam',
    { scenario: 'platform', h: 24.5, u: 21, g: 9.8 }, P('f.tFlight', r(dropT(24.5, 9.8)), 0.005)],
  ['stone thrown flat 8 ms from 5 metres how fast when it lands', 'messy',
    { scenario: 'platform', h: 5, u: 8 }, P('f.vLanding', r(vLand(8, 5)), 0.01)],
  ['A ball leaves horizontally with 6 m/s from a height 1.25 m. Find where it falls, the distance horizontal. g = 10.', 'esl',
    { scenario: 'platform', h: 1.25, u: 6, g: 10 }, P('f.range', 3, 0.005)],
  ['A darts player throws horizontally at 14 m/s from 1.8 m; the board is 2.37 m away and the bull is at 1.73 m. Ignoring the board, how long until the dart would reach the floor?', 'distractor',
    { scenario: 'platform', h: 1.8, u: 14 }, P('f.tFlight', r(dropT(1.8)), 0.005)],
  ['Set a question: water leaves a horizontal hose at 7 m/s, 1.2 m above a lawn. How far from the hose does it land?', 'teacher',
    { scenario: 'platform', h: 1.2, u: 7 }, P('f.range', r(7 * dropT(1.2)), 0.005)],
  ['A particle is projected horizontally from a height of 10 m and is in the air for some time, hitting the ground at 18 m s⁻¹. Find its speed of projection. (g = 9.8)', 'exam',
    { scenario: 'platform', h: 10, v: 18, g: 9.8 }, P('params.u', r(Math.sqrt(18 * 18 - 2 * 9.8 * 10)), 0.01)],

  // ── platform-angle (up and off a platform) ──
  ['A ball is projected from a point 10 m above horizontal ground with speed 20 m s⁻¹ at 30° above the horizontal. Find the time taken to reach the ground. (g = 9.8)', 'exam',
    { scenario: 'platform-angle', h: 10, u: 20, angleDegrees: 30, g: 9.8 }, P('f.tFlight', r(tLand(20, 30, 10, 9.8)), 0.005)],
  ['OCR: A particle P is projected from a point A, 4 m above the ground, with speed 15 m s⁻¹ at an angle α above the horizontal where tan α = 3/4. Find the horizontal distance from A at which P hits the ground.', 'exam',
    { scenario: 'platform-angle', h: 4, u: 15, ratioFn: 'tan', ratioNum: 3, ratioDen: 4 },
    P('f.range', r(12 * ((9 + Math.sqrt(81 + 2 * G * 4)) / G)), 0.01)],
  ['A shot putter releases the shot at 2.1 m above the ground at 13 m/s and 40°. How far does it go?', 'plain',
    { scenario: 'platform-angle', h: 2.1, u: 13, angleDegrees: 40 }, P('f.range', r(xLand(13, 40, 2.1)), 0.01)],
  ['throw a ball up at 45 degrees 10 ms from 1.5 m how far', 'messy',
    { scenario: 'platform-angle', h: 1.5, u: 10, angleDegrees: 45 }, P('f.range', r(xLand(10, 45, 1.5)), 0.01)],
  ['If I throw my ball from my tree house window that is 3 metres up, at 5 metres a second, aiming a bit up like 30 degrees, how far away does it land?', 'child',
    { scenario: 'platform-angle', h: 3, u: 5, angleDegrees: 30 }, P('f.range', r(xLand(5, 30, 3)), 0.01)],
  ['A stone is throwed from 12 m height with 18 m/s, upward angle 50°. How high maximum from the ground it goes? g = 9.8', 'esl',
    { scenario: 'platform-angle', h: 12, u: 18, angleDegrees: 50, g: 9.8 }, P('f.apexHeight', r(12 + (18 * Math.sin(rad(50))) ** 2 / (2 * 9.8)), 0.01)],
  ['CAIE: A particle is projected from a point O, 7.2 m above horizontal ground, with speed 25 m s⁻¹ at 36.87° above the horizontal. Find the greatest height above the ground. [g = 10]', 'exam',
    { scenario: 'platform-angle', h: 7.2, u: 25, angleDegrees: 36.87, g: 10 }, P('f.apexHeight', r(7.2 + (25 * Math.sin(rad(36.87))) ** 2 / 20), 0.01)],
  ['Year 12 task: a basketball is released 2.2 m above the floor at 8 m/s at 52°. Students find the time it takes to land if it misses everything.', 'teacher',
    { scenario: 'platform-angle', h: 2.2, u: 8, angleDegrees: 52 }, P('f.tFlight', r(tLand(8, 52, 2.2)), 0.005)],
  ['A 7.26 kg shot is put from 1.9 m at 14 m/s, 38° above the horizontal; the world record is 23.56 m. Find how far this put travels horizontally.', 'distractor',
    { scenario: 'platform-angle', h: 1.9, u: 14, angleDegrees: 38 }, P('f.range', r(xLand(14, 38, 1.9)), 0.01)],
  ['A ball is projected at 60° above the horizontal from a point 15 m above the ground and lands 40 m away horizontally. Take g = 9.8. Find the speed of projection.', 'exam',
    { scenario: 'platform-angle', h: 15, s: 40, angleDegrees: 60, g: 9.8 },
    P('params.u', r(Math.sqrt((9.8 * 1600) / (2 * Math.cos(rad(60)) ** 2 * (15 + 40 * Math.tan(rad(60)))))), 0.01)],

  // ── platform-down (below the horizontal) ──
  ['A particle is projected from a point 25 m above horizontal ground with speed 25 m s⁻¹ at 30° below the horizontal. Find the time taken to reach the ground. (g = 9.8)', 'exam',
    { scenario: 'platform-down', h: 25, u: 25, angleDegrees: 30, belowHorizontal: true, g: 9.8 }, P('f.tFlight', r(tLand(25, -30, 25, 9.8)), 0.005)],
  ['A ball is thrown downwards at 10 m/s, 20 degrees below horizontal, from 8 m up. How far out does it land?', 'plain',
    { scenario: 'platform-down', h: 8, u: 10, angleDegrees: 20, belowHorizontal: true }, P('f.range', r(xLand(10, -20, 8)), 0.01)],
  ['Edexcel: A stone is projected from a point A, 30 m above the ground, with speed 14 m s⁻¹ at an angle α below the horizontal where tan α = 3/4. Find (a) the time to reach the ground, (b) the speed with which it hits the ground. (g = 9.8)', 'exam',
    { scenario: 'platform-down', h: 30, u: 14, ratioFn: 'tan', ratioNum: 3, ratioDen: 4, belowHorizontal: true, g: 9.8 },
    P('f.tFlight', r((-8.4 + Math.sqrt(8.4 * 8.4 + 2 * 9.8 * 30)) / 9.8), 0.005)],
  ['chucking a ball down at an angle 45 below flat at 6 from 4 m up how fast when it lands', 'messy',
    { scenario: 'platform-down', h: 4, u: 6, angleDegrees: 45, belowHorizontal: true }, P('f.vLanding', r(vLand(6, 4)), 0.01)],
  ['A tennis player serves from 2.8 m above the court at 40 m/s, angled 6° below the horizontal. How far does the ball travel horizontally before it bounces? Ignore the net.', 'plain',
    { scenario: 'platform-down', h: 2.8, u: 40, angleDegrees: 6, belowHorizontal: true }, P('f.range', r(xLand(40, -6, 2.8)), 0.01)],
  ['A particle projected with 12 m/s with angle 40 degrees under the horizontal, from 6 metre height. Find the time when it reach ground.', 'esl',
    { scenario: 'platform-down', h: 6, u: 12, angleDegrees: 40, belowHorizontal: true }, P('f.tFlight', r(tLand(12, -40, 6)), 0.005)],
  ['I flick my paper ball down from my top bunk, 1.6 metres high, at 3 metres a second, sort of pointing down 30 degrees. How far does it go across the floor?', 'child',
    { scenario: 'platform-down', h: 1.6, u: 3, angleDegrees: 30, belowHorizontal: true }, P('f.range', r(xLand(3, -30, 1.6)), 0.005)],
  ['Please make a question for my class: a ball projected from 20 m up at 15 m/s, 25° below the horizontal; g = 10. They work out where it lands.', 'teacher',
    { scenario: 'platform-down', h: 20, u: 15, angleDegrees: 25, belowHorizontal: true, g: 10 }, P('f.range', r(xLand(15, -25, 20, 10)), 0.01)],
];

for (const [input, voice, output, paper] of rows) console.log(JSON.stringify({ input, output, voice, ...(paper ? { paper } : {}) }));
