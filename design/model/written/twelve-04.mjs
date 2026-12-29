// twelve-04 — the twelve again, in the voices the first three batches had least of: units to convert
// (km/h, cm), spoken and phone-typed text, numbers in words, distractors, follow-ups said whole, and
// questions in Arabic (the reader reads them: worker/src/schema.js ARABIC_NOTE). Paper values worked here.
const G = 9.81;
const r = (x, d = 3) => +x.toFixed(d);
const P = (find, value, tol) => ({ find, value, ...(tol != null ? { tol } : {}) });
const rad = (d) => (d * Math.PI) / 180;
const range = (u, th, g = G) => (u * u * Math.sin(2 * rad(th))) / g;
const apex = (u, th, g = G) => (u * Math.sin(rad(th))) ** 2 / (2 * g);
const tLand = (u, th, h, g = G) => { const uy = u * Math.sin(rad(th)); return (uy + Math.sqrt(uy * uy + 2 * g * h)) / g; };
const xLand = (u, th, h, g = G) => u * Math.cos(rad(th)) * tLand(u, th, h, g);

const rows = [
  // units to convert
  ['A ball is dropped from rest from a height of 180 cm. Find the time it takes to reach the floor. (g = 10)', 'exam',
    { scenario: 'dropped', h: 1.8, g: 10 }, P('f.tFlight', 0.6, 0.005)],
  ['A car travelling at 90 km/h brakes uniformly to rest in 62.5 m. Find its deceleration in m s⁻².', 'exam',
    { scenario: 'road', u: 25, v: 0, s: 62.5 }, P('params.a', -5, 0.001)],
  ['A cricket ball is bowled... no, thrown from the ground at 72 km/h at 45°. How far does it go?', 'plain',
    { scenario: 'arc', h: 0, u: 20, angleDegrees: 45 }, P('f.range', r(range(20, 45)), 0.01)],
  ['A marble rolls off a desk 75 cm high at 50 cm per second. How far from the desk does it land? (g = 9.8)', 'exam',
    { scenario: 'platform', h: 0.75, u: 0.5, g: 9.8 }, P('f.range', r(0.5 * Math.sqrt(1.5 / 9.8)), 0.002)],
  ['A cyclist moving at 18 km/h speeds up uniformly to 36 km/h in 10 s. How far does she ride in that time?', 'plain',
    { scenario: 'road', u: 5, v: 10, t: 10 }, P('params.s', 75, 0.01)],
  ['A toy rocket is fired straight up from the ground at 54 km/h. How high does it get, ignoring air?', 'plain',
    { scenario: 'up', h: 0, u: 15 }, P('f.apexHeight', r(225 / (2 * G)), 0.01)],
  ['A bean bag is thrown horizontally at 3 m/s from a hand 120 cm above the floor. How far away does it land?', 'plain',
    { scenario: 'platform', h: 1.2, u: 3 }, P('f.range', r(3 * Math.sqrt(2.4 / G)), 0.005)],
  ['A high-speed train travels at 108 km/h and brakes at 0.5 m/s² to stop at a platform. How long does it take to stop?', 'plain',
    { scenario: 'road', u: 30, a: -0.5, v: 0 }, P('params.t', 60, 0.001)],

  // spoken, numbers in words
  ['so like theres a ball and its kicked off the ground at fifteen metres a second at thirty degrees and i need how far it goes', 'messy',
    { scenario: 'arc', h: 0, u: 15, angleDegrees: 30 }, P('f.range', r(range(15, 30)), 0.01)],
  ['a stone is dropped from forty five metres take g as ten how long does it take', 'messy',
    { scenario: 'dropped', h: 45, g: 10 }, P('f.tFlight', 3, 0.005)],
  ['car does twelve meters per second then speeds up two meters per second squared for five seconds how far', 'messy',
    { scenario: 'road', u: 12, a: 2, t: 5 }, P('params.s', 85, 0.01)],
  ['ok so a ball thrown up at nineteen point six from the ground g nine point eight how high', 'messy',
    { scenario: 'up', h: 0, u: 19.6, g: 9.8 }, P('f.apexHeight', 19.6, 0.01)],
  ['ball thrwon horizontaly 10m/s from 20m hight how far it lands', 'messy',
    { scenario: 'platform', h: 20, u: 10 }, P('f.range', r(10 * Math.sqrt(40 / G)), 0.01)],
  ['projectle at 40 degres speed 18 from grond how long in air', 'messy',
    { scenario: 'arc', h: 0, u: 18, angleDegrees: 40 }, P('f.tFlight', r(2 * 18 * Math.sin(rad(40)) / G), 0.005)],
  ['train brakes from thirty to nothing in a kilometre whats the deceleration', 'messy',
    { scenario: 'road', u: 30, v: 0, s: 1000 }, P('params.a', -0.45, 0.001)],

  // distractors
  ['A ball of mass 0.4 kg and radius 11 cm is projected from horizontal ground at 16 m s⁻¹ at 35° to the horizontal. It is 14:30 on a Tuesday. Find the greatest height of the ball.', 'distractor',
    { scenario: 'arc', h: 0, u: 16, angleDegrees: 35 }, P('f.apexHeight', r(apex(16, 35)), 0.01)],
  ['Question 3 (6 marks). A particle of mass 2 kg is released from rest 12 m above the ground. Find its speed as it reaches the ground.', 'distractor',
    { scenario: 'dropped', h: 12 }, P('f.vLanding', r(Math.sqrt(2 * G * 12)), 0.01)],
  ['Two friends, aged 16 and 17, stand 30 m apart. One throws a ball straight up at 13 m/s. How long is it in the air?', 'distractor',
    { scenario: 'up', u: 13 }, P('f.tFlight', r(26 / G), 0.005)],
  ['A 3-tonne lorry, 12 m long, accelerates from 4 m s⁻¹ to 16 m s⁻¹ over 200 m on a road with a 50 mph limit. Find its acceleration.', 'distractor',
    { scenario: 'road', u: 4, v: 16, s: 200 }, P('params.a', 0.6, 0.001)],
  ['A 57 g tennis ball is hit horizontally at 25 m/s from 2.5 m above the court; the court is 23.77 m long. How long until it reaches the ground?', 'distractor',
    { scenario: 'platform', h: 2.5, u: 25 }, P('f.tFlight', r(Math.sqrt(5 / G)), 0.005)],
  ['Exercise 4C, Q9: a stone is projected from a point 6 m above the ground at 20 m/s at 30° above the horizontal; a second, identical stone sits on the ground 10 m away. Find where the first stone lands.', 'distractor',
    { scenario: 'platform-angle', h: 6, u: 20, angleDegrees: 30 }, P('f.range', r(xLand(20, 30, 6)), 0.01)],

  // follow-ups said whole
  ['Same as before but at 45 degrees: a ball kicked from the ground at 22 m/s. Range?', 'plain',
    { scenario: 'arc', h: 0, u: 22, angleDegrees: 45 }, P('f.range', r(range(22, 45)), 0.01)],
  ['what if it was dropped from 60 m instead, how long then', 'messy',
    { scenario: 'dropped', h: 60 }, P('f.tFlight', r(Math.sqrt(120 / G)), 0.005)],

  // teacher and child
  ['I want my class to see why a horizontal throw and a drop from 5 m land at the same time. Set up the throw at 8 m/s.', 'teacher',
    { scenario: 'platform', h: 5, u: 8 }, P('f.tFlight', r(Math.sqrt(10 / G)), 0.005)],
  ['Give my Year 12s a braking question: a car at 13 m/s, reaction distance aside, brakes at 6.5 m/s² to rest. How far?', 'teacher',
    { scenario: 'road', u: 13, a: -6.5, v: 0 }, P('params.s', 13, 0.01)],
  ['Show the class a ball thrown straight up at 9.8 m/s with g = 9.8 so the time to the top is exactly one second.', 'teacher',
    { scenario: 'up', h: 0, u: 9.8, g: 9.8 }, P('f.tApex', 1, 0.005)],
  ['if i jump off the trampoline going up at 4 metres a second how high do i go', 'child',
    { scenario: 'up', u: 4 }, P('f.apexHeight', r(16 / (2 * G)), 0.005)],
  ['my dad kicked my football really high, 12 metres a second at 70 degrees. how long was it in the sky?', 'child',
    { scenario: 'arc', u: 12, angleDegrees: 70 }, P('f.tFlight', r(2 * 12 * Math.sin(rad(70)) / G), 0.005)],
  ['If my bike is going 4 metres a second and I squeeze the brakes and it slows down by 2 every second, how long until I stop?', 'child',
    { scenario: 'road', u: 4, a: -2, v: 0 }, P('params.t', 2, 0.001)],
  ['I dropped my spoon off the table which is 70 centimetres tall, how long did it fall for?', 'child',
    { scenario: 'dropped', h: 0.7 }, P('f.tFlight', r(Math.sqrt(1.4 / G)), 0.005)],

  // non-native phrasing
  ['A particle is projected with the velocity 24 m/s making 60° with the horizon from the level ground. Calculate the highest point it reaches. Take g = 10.', 'esl',
    { scenario: 'arc', h: 0, u: 24, angleDegrees: 60, g: 10 }, P('f.apexHeight', 21.6, 0.01)],
  ['A body falls free from height of 125 m. With which velocity it strikes the earth? g = 10 m/s².', 'esl',
    { scenario: 'dropped', h: 125, g: 10 }, P('f.vLanding', 50, 0.01)],
  ['The vehicle starting from the rest is accelerating uniformly with 2.5 m/s² . Which velocity it obtains after 100 m?', 'esl',
    { scenario: 'road', u: 0, a: 2.5, s: 100 }, P('params.v', r(Math.sqrt(500)), 0.005)],
  ['From height 9 m a ball is thrown in horizontal with 4 m/s. Find the time of fly and where it meet the ground.', 'esl',
    { scenario: 'platform', h: 9, u: 4 }, P('f.tFlight', r(Math.sqrt(18 / G)), 0.005)],

  // in Arabic: digits and units converted, the recipe in English keys
  ['قُذفت كرة رأسيًا إلى أعلى من سطح الأرض بسرعة ٢٠ م/ث. أوجد أقصى ارتفاع تصل إليه الكرة. (جـ = ١٠ م/ث²)', 'esl',
    { scenario: 'up', h: 0, u: 20, g: 10 }, P('f.apexHeight', 20, 0.01)],
  ['سقط حجر من السكون من ارتفاع ٨٠ م. أوجد زمن وصوله إلى الأرض، علمًا بأن جـ = ١٠ م/ث².', 'esl',
    { scenario: 'dropped', h: 80, g: 10 }, P('f.tFlight', 4, 0.005)],
  ['قُذف جسم من نقطة على أرض أفقية بسرعة ٣٠ م/ث في اتجاه يصنع زاوية ٣٠° مع الأفقي. أوجد المدى الأفقي. (جـ = ٩٫٨)', 'esl',
    { scenario: 'arc', h: 0, u: 30, angleDegrees: 30, g: 9.8 }, P('f.range', r(range(30, 30, 9.8)), 0.01)],
  ['تتحرك سيارة بسرعة ٧٢ كم/س ثم تضغط على المكابح فتتوقف بعد ٤٠ م. أوجد العجلة التناقصية.', 'esl',
    { scenario: 'road', u: 20, v: 0, s: 40 }, P('params.a', -5, 0.001)],
  ['قُذفت كرة أفقيًا بسرعة ١٥ م/ث من نقطة ترتفع ٢٠ م عن سطح الأرض. أوجد المسافة الأفقية التي تقطعها حتى تصل إلى الأرض. (جـ = ١٠)', 'esl',
    { scenario: 'platform', h: 20, u: 15, g: 10 }, P('f.range', 30, 0.01)],
  ['بدأ جسم الحركة من السكون بعجلة منتظمة ٢ م/ث² لمدة ٥ ث. احسب المسافة المقطوعة.', 'esl',
    { scenario: 'road', u: 0, a: 2, t: 5 }, P('params.s', 25, 0.01)],
  ['قُذف جسم رأسيًا إلى أعلى بسرعة ٢٤٫٥ م/ث. أوجد الزمن الذي يبقى فيه الجسم أعلى من ٢٩٫٤ م. (جـ = ٩٫٨)', 'esl',
    { scenario: 'time-above', h: 0, u: 24.5, angleDegrees: 90, heightLine: 29.4, g: 9.8 }, P('above.above', 1, 0.005)],
  ['قفز مظلي من ارتفاع ١٠٠٠ م وسقط سقوطًا حرًا لمدة ٤ ث، ثم فتح المظلة فتباطأ بعجلة ٢٠ م/ث² حتى أصبحت سرعته ٥ م/ث ثابتة. أوجد سرعته لحظة فتح المظلة. (جـ = ١٠)', 'esl',
    { scenario: 'parachute', h: 1000, tOpen: 4, aChute: 20, vTerm: 5, g: 10 }, P('extras.vOpen.value', 40, 0.01)],

  // more exam wording
  ['(i) A particle is projected vertically upwards from ground level with speed 21 m s⁻¹. Find the time it takes to return to the ground. (ii) Find its speed when it is 18 m above the ground. [g = 9.8]', 'exam',
    { scenario: 'up', h: 0, u: 21, g: 9.8 }, P('f.tFlight', r(42 / 9.8), 0.005)],
  ['Edexcel M1: A stone is projected from a point O on level ground with speed 25 m s⁻¹ at an angle α above the horizontal, where tan α = 4/3. Find the length of time for which the stone is at least 15 m above the ground. Take g = 10.', 'exam',
    { scenario: 'time-above', h: 0, u: 25, ratioFn: 'tan', ratioNum: 4, ratioDen: 3, heightLine: 15, g: 10 }, P('above.above', r(2 * Math.sqrt(400 - 300) / 10), 0.005)],
  ['AQA: A ball is thrown from a point 1.2 m above horizontal ground with speed 9 m s⁻¹ at an angle of 40° above the horizontal. Find the horizontal distance from the point of projection to where it lands.', 'exam',
    { scenario: 'platform-angle', h: 1.2, u: 9, angleDegrees: 40 }, P('f.range', r(xLand(9, 40, 1.2)), 0.01)],
  ['OCR MEI: A small stone is projected from a point 8 m above the sea with speed 10 m s⁻¹ at 20° below the horizontal. Calculate the time it takes to reach the sea.', 'exam',
    { scenario: 'platform-down', h: 8, u: 10, angleDegrees: 20, belowHorizontal: true }, P('f.tFlight', r(tLand(10, -20, 8)), 0.005)],
  ['CAIE 9709: A particle is projected vertically downwards with speed 2 m s⁻¹ from a point 6 m above the ground. Find the speed with which it reaches the ground. [Take g = 10.]', 'exam',
    { scenario: 'down', h: 6, u: 2, g: 10 }, P('f.vLanding', r(Math.sqrt(4 + 120)), 0.005)],
  ['WJEC: A car accelerates uniformly from rest to 24 m s⁻¹ in 12 s, along a straight road. Calculate the distance travelled.', 'exam',
    { scenario: 'road', u: 0, v: 24, t: 12 }, P('params.s', 144, 0.01)],
  ['A ball is thrown vertically upwards from the ground and rises to a greatest height of 11.25 m. Taking g = 10, find the speed with which it was thrown and the time it takes to reach that height.', 'exam',
    { scenario: 'up', h: 0, apexAboveLaunch: 11.25, g: 10 }, P('params.u', 15, 0.01)],
  ['Edexcel: A particle P moves with constant acceleration along a straight line. It passes O at 5 m s⁻¹ and, 6 s later, is 66 m from O, moving away. Find its acceleration and its speed when t = 6.', 'exam',
    { scenario: 'road', u: 5, t: 6, s: 66 }, P('params.a', r((66 - 30) * 2 / 36), 0.001)],
];

for (const [input, voice, output, paper] of rows) console.log(JSON.stringify({ input, output, voice, ...(paper ? { paper } : {}) }));
