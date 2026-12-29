// twelve-01 — thrown straight up, a simple arc, time above a line: the twelve read flat.
// Every paper value is worked here from the textbook formula, not taken from the engine.
const G = 9.81;
const r = (x, d = 3) => +x.toFixed(d);
const P = (find, value, tol) => ({ find, value, ...(tol != null ? { tol } : {}) });
const rad = (d) => (d * Math.PI) / 180;
// vertical: greatest height, whole time
const upH = (u, g = G) => (u * u) / (2 * g);
const upT = (u, g = G) => (2 * u) / g;
// level ground at θ
const range = (u, th, g = G) => (u * u * Math.sin(2 * rad(th))) / g;
const apex = (u, th, g = G) => (u * Math.sin(rad(th))) ** 2 / (2 * g);
const flightT = (u, th, g = G) => (2 * u * Math.sin(rad(th))) / g;
// time above a line L for a launch from the ground with vertical speed uy
const above = (uy, L, g = G, h = 0) => (2 * Math.sqrt(uy * uy - 2 * g * (L - h))) / g;

const rows = [
  // ── up ──
  ['A ball is projected vertically upwards from ground level with speed 24.5 m s⁻¹. Take g = 9.8 m s⁻². Find the greatest height reached by the ball.', 'exam',
    { scenario: 'up', h: 0, u: 24.5, g: 9.8 }, P('f.apexHeight', r(upH(24.5, 9.8)), 0.01)],
  ['(Edexcel M1) A stone is thrown vertically upwards from horizontal ground with speed 14 m s⁻¹. (a) Find the time taken for the stone to reach its highest point. (b) Find the total time for which the stone is in the air.', 'exam',
    { scenario: 'up', h: 0, u: 14 }, P('f.tFlight', r(upT(14)), 0.005)],
  ['how high does a ball go if i throw it straight up at 15 m/s', 'plain',
    { scenario: 'up', u: 15 }, P('f.apexHeight', r(upH(15)), 0.01)],
  ['if I throw my teddy straight up as hard as I can, like 8 metres every second, how long until it comes back down to my hands?', 'child',
    { scenario: 'up', u: 8 }, P('f.tFlight', r(upT(8)), 0.005)],
  ['Set my Year 12 class a question: a tennis ball is hit vertically upwards at 18 m/s from the ground. They should find how high it goes and how long it is in the air. Use g = 10.', 'teacher',
    { scenario: 'up', h: 0, u: 18, g: 10 }, P('f.apexHeight', 16.2, 0.01)],
  ['ball thrown up at twenty metres per second how long til it lands', 'messy',
    { scenario: 'up', u: 20 }, P('f.tFlight', r(upT(20)), 0.005)],
  ['A ball is throwed vertical up from the ground with velocity 30 m/s. What is the maximum height it can arrive? g is 9.8.', 'esl',
    { scenario: 'up', h: 0, u: 30, g: 9.8 }, P('f.apexHeight', r(upH(30, 9.8)), 0.01)],
  ['A 0.25 kg ball is kicked vertically upwards from the ground at 12 m s⁻¹ during a match that started at 3 pm. Find its greatest height.', 'distractor',
    { scenario: 'up', h: 0, u: 12 }, P('f.apexHeight', r(upH(12)), 0.01)],
  ['A particle P is projected vertically upwards from a point O on the ground and reaches a greatest height of 20 m above O. Find the speed of projection. (g = 9.8)', 'exam',
    { scenario: 'up', h: 0, apexAboveLaunch: 20, g: 9.8 }, P('params.u', r(Math.sqrt(2 * 9.8 * 20)), 0.01)],
  ['OCR: A small ball is projected vertically upwards with speed 7 m s⁻¹ from the floor. Show that it returns to the floor after approximately 1.43 s.', 'exam',
    { scenario: 'up', h: 0, u: 7 }, P('f.tFlight', 1.43, 0.005)],
  ['My little brother says if you shoot a water rocket straight up at 25 m/s it goes higher than our house which is 12 m. How high does it actually go?', 'plain',
    { scenario: 'up', u: 25 }, P('f.apexHeight', r(upH(25)), 0.01)],
  ['how high does a bouncy ball go if i chuck it up at 6', 'messy',
    { scenario: 'up', u: 6 }, P('f.apexHeight', r(upH(6)), 0.01)],
  ['A juggler tosses a club straight up and catches it 1.2 s later at the same height. Find the speed with which it was thrown.', 'exam',
    { scenario: 'up', h: 0, t: 1.2 }, P('params.u', r(1.2 * G / 2), 0.01)],
  ['Can you show a stone flicked straight up at 9.5 m/s on the moon, where g = 1.62?', 'plain',
    { scenario: 'up', u: 9.5, g: 1.62 }, P('f.apexHeight', r(upH(9.5, 1.62)), 0.01)],
  ['Un ballon est lancé verticalement vers le haut à 11 m/s — sorry my english, a ball thrown vertically up at 11 m/s, what is the time to the top?', 'esl',
    { scenario: 'up', u: 11 }, P('f.tApex', r(11 / G), 0.005)],
  ['how fast do i need to throw my ball straight up so it goes 5 metres high?', 'child',
    { scenario: 'up', apexAboveLaunch: 5 }, P('params.u', r(Math.sqrt(2 * G * 5)), 0.01)],
  ['Page 42, question 7: A ball is thrown vertically upwards from ground level and lands 3.5 seconds later. Taking g as 9.8 m s⁻², find the speed of projection and the maximum height.', 'distractor',
    { scenario: 'up', h: 0, t: 3.5, g: 9.8 }, P('params.u', 17.15, 0.01)],

  // ── arc ──
  ['A particle is projected from a point on horizontal ground with speed 20 m s⁻¹ at an angle of 30° above the horizontal. Find the horizontal range. (g = 9.8)', 'exam',
    { scenario: 'arc', h: 0, u: 20, angleDegrees: 30, g: 9.8 }, P('f.range', r(range(20, 30, 9.8)), 0.01)],
  ['A golf ball is struck from level ground with velocity 35 m s⁻¹ at an angle α above the horizontal, where tan α = 3/4. Find (a) the greatest height, (b) the time of flight, (c) the range.', 'exam',
    { scenario: 'arc', h: 0, u: 35, ratioFn: 'tan', ratioNum: 3, ratioDen: 4 }, P('f.range', r(2 * 35 * 35 * 0.6 * 0.8 / G), 0.01)],
  ['how far does a football go if i kick it at 20 m/s at 45 degrees', 'plain',
    { scenario: 'arc', u: 20, angleDegrees: 45 }, P('f.range', r(range(20, 45)), 0.01)],
  ['if i throw my toy plane at 10 metres a second, pointing up a bit, like 40 degrees, how far does it go before it lands on the grass?', 'child',
    { scenario: 'arc', u: 10, angleDegrees: 40 }, P('f.range', r(range(10, 40)), 0.01)],
  ['AQA: A rugby ball is kicked from the ground with speed 18 m s⁻¹ at 50° to the horizontal. Model the ball as a particle and ignore air resistance. (a) Find the time taken for the ball to land. (b) State one limitation of the model.', 'exam',
    { scenario: 'arc', h: 0, u: 18, angleDegrees: 50 }, P('f.tFlight', r(flightT(18, 50)), 0.005)],
  ['kicked a ball 25 ms at 35 deg off the floor how high does it get', 'messy',
    { scenario: 'arc', h: 0, u: 25, angleDegrees: 35 }, P('f.apexHeight', r(apex(25, 35)), 0.01)],
  ['A stone is projected from level ground and lands 60 m away. It was projected at 40° above the horizontal. Find the speed of projection, taking g = 9.8.', 'exam',
    { scenario: 'arc', h: 0, s: 60, angleDegrees: 40, g: 9.8 }, P('params.u', r(Math.sqrt(60 * 9.8 / Math.sin(rad(80)))), 0.01)],
  ['A particle is projected from a point O on horizontal ground with speed 26 m s⁻¹ at angle θ above the horizontal, where sin θ = 5/13. Take g = 10. Find the greatest height above the ground.', 'exam',
    { scenario: 'arc', h: 0, u: 26, ratioFn: 'sin', ratioNum: 5, ratioDen: 13, g: 10 }, P('f.apexHeight', 5, 0.01)],
  ['For homework: a javelin modelled as a particle is thrown from ground level at 28 m/s at 38 degrees. Students find the range and the speed at the top.', 'teacher',
    { scenario: 'arc', h: 0, u: 28, angleDegrees: 38 }, P('f.range', r(range(28, 38)), 0.01)],
  ['The ball is shooted from the ground with 16 m/s and angle of 60 degree with horizontal. Find how long time it is in the air.', 'esl',
    { scenario: 'arc', h: 0, u: 16, angleDegrees: 60 }, P('f.tFlight', r(flightT(16, 60)), 0.005)],
  ['A 450 g football is kicked from the 18-yard line at 22 m s⁻¹, 30° above the horizontal, towards a goal 40 m away. Find the time it is in the air before landing on level ground.', 'distractor',
    { scenario: 'arc', h: 0, u: 22, angleDegrees: 30 }, P('f.tFlight', r(flightT(22, 30)), 0.005)],
  ['CAIE: A particle is projected with speed 50 m s⁻¹ at an angle of elevation α where cos α = 0.6, from a point on horizontal ground. Find the time for which the particle is in the air. [Take g = 10.]', 'exam',
    { scenario: 'arc', h: 0, u: 50, ratioFn: 'cos', ratioNum: 0.6, ratioDen: 1, g: 10 }, P('f.tFlight', 8, 0.005)],
  ['what angle gives the furthest throw? show me 15 m/s at 45 then', 'messy',
    { scenario: 'arc', u: 15, angleDegrees: 45 }, P('f.range', r(range(15, 45)), 0.01)],
  ['A firework shell leaves a mortar on flat ground at 40 m/s at 75° to the horizontal. How high does it get?', 'plain',
    { scenario: 'arc', h: 0, u: 40, angleDegrees: 75 }, P('f.apexHeight', r(apex(40, 75)), 0.01)],
  ['A ball is kicked from level ground at 30° to the horizontal and is in the air for 2 s. Taking g = 10, find the speed it was kicked with and its range.', 'exam',
    { scenario: 'arc', h: 0, t: 2, angleDegrees: 30, g: 10 }, P('params.u', 20, 0.01)],
  ['How far does a frog jump if it leaves the ground at 3 m/s at 45 degrees?', 'child',
    { scenario: 'arc', u: 3, angleDegrees: 45 }, P('f.range', r(range(3, 45)), 0.005)],
  ['WJEC: A particle is projected from a point on horizontal ground with initial velocity 21 m s⁻¹ at an angle of 25° above the horizontal. Calculate the horizontal distance travelled before it strikes the ground.', 'exam',
    { scenario: 'arc', h: 0, u: 21, angleDegrees: 25 }, P('f.range', r(range(21, 25)), 0.01)],
  ['im doing basketball and the ball goes 9 m/s at 55 degrees from the floor how high', 'messy',
    { scenario: 'arc', u: 9, angleDegrees: 55 }, P('f.apexHeight', r(apex(9, 55)), 0.01)],
  ['A shot is projected from ground level with speed 12 m/s. The angle with ground is 42°. Calculate the range please, gravity 9.8.', 'esl',
    { scenario: 'arc', h: 0, u: 12, angleDegrees: 42, g: 9.8 }, P('f.range', r(range(12, 42, 9.8)), 0.01)],

  // ── time-above ──
  ['A small stone is projected vertically upwards from O with speed 19.6 m s⁻¹. Find the length of time for which the stone is more than 14.7 m above O. (g = 9.8)', 'exam',
    { scenario: 'time-above', h: 0, u: 19.6, angleDegrees: 90, heightLine: 14.7, g: 9.8 }, P('above.above', 2, 0.005)],
  ['A ball is projected from level ground at 25 m s⁻¹ at 53° above the horizontal. Find the time for which the ball is at least 10 m above the ground.', 'exam',
    { scenario: 'time-above', h: 0, u: 25, angleDegrees: 53, heightLine: 10 }, P('above.above', r(above(25 * Math.sin(rad(53)), 10)), 0.005)],
  ['how long is a ball higher than 5 m if i kick it up at 15 m/s at 60 degrees', 'messy',
    { scenario: 'time-above', u: 15, angleDegrees: 60, heightLine: 5 }, P('above.above', r(above(15 * Math.sin(rad(60)), 5)), 0.005)],
  ['Edexcel: A particle P is projected from a point A on horizontal ground with speed 30 m s⁻¹ at an angle α above the horizontal, where sin α = 4/5. (a) Find the greatest height. (b) Find the length of time for which P is 20 m or more above the ground. Take g = 9.8.', 'exam',
    { scenario: 'time-above', h: 0, u: 30, ratioFn: 'sin', ratioNum: 4, ratioDen: 5, heightLine: 20, g: 9.8 }, P('above.above', r(above(24, 20, 9.8)), 0.005)],
  ['I throw my ball straight up at 12 metres a second. How long is it higher than my head? My head is 1 metre.', 'child',
    { scenario: 'time-above', h: 0, u: 12, angleDegrees: 90, heightLine: 1 }, P('above.above', r(above(12, 1)), 0.005)],
  ['A ball is thrown at 20 m/s at 45° from a hand 1.5 m above the ground. For how long is it more than 8 m above the ground?', 'plain',
    { scenario: 'time-above', h: 1.5, u: 20, angleDegrees: 45, heightLine: 8 }, P('above.above', r(above(20 * Math.SQRT1_2, 8, G, 1.5)), 0.005)],
  ['Question for my Year 13s: an arrow is fired from ground level at 40 m/s at 30° to the horizontal. How long is it above 15 m? g = 10 please.', 'teacher',
    { scenario: 'time-above', h: 0, u: 40, angleDegrees: 30, heightLine: 15, g: 10 }, P('above.above', 2, 0.005)],
  ['A stone thrown upward vertical with 21 m/s. How much time it stay above 18 metre?', 'esl',
    { scenario: 'time-above', u: 21, angleDegrees: 90, heightLine: 18 }, P('above.above', r(above(21, 18)), 0.005)],
  ['A volleyball (mass 270 g) is served from the floor at 14 m/s at 70° on a court 18 m long. For how long is it above the 2.43 m net height?', 'distractor',
    { scenario: 'time-above', h: 0, u: 14, angleDegrees: 70, heightLine: 2.43 }, P('above.above', r(above(14 * Math.sin(rad(70)), 2.43)), 0.005)],
  ['Projected vertically upwards at 24.5 m/s, a particle is above a height h for 3 seconds — sorry, find how long it is above 29.4 m. Take g = 9.8.', 'messy',
    { scenario: 'time-above', h: 0, u: 24.5, angleDegrees: 90, heightLine: 29.4, g: 9.8 }, P('above.above', 1, 0.005)],
  ['OCR B: A ball is struck from ground level at 18 m s⁻¹ at an angle θ to the horizontal where tan θ = 4/3. Show that the ball is above a height of 6 m for about 1.82 s. (g = 9.8)', 'exam',
    { scenario: 'time-above', h: 0, u: 18, ratioFn: 'tan', ratioNum: 4, ratioDen: 3, heightLine: 6, g: 9.8 }, P('above.above', r(above(14.4, 6, 9.8), 2), 0.01)],
  ['a frisbee thrown up at 10 ms at 80 degrees how long above 3 metres', 'messy',
    { scenario: 'time-above', u: 10, angleDegrees: 80, heightLine: 3 }, P('above.above', r(above(10 * Math.sin(rad(80)), 3)), 0.005)],
];

for (const [input, voice, output, paper] of rows) console.log(JSON.stringify({ input, output, voice, ...(paper ? { paper } : {}) }));
