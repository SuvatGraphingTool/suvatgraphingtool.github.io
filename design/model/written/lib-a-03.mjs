// lib-a-03 — written pairs: the-lift, firework-rocket, take-off, across-the-river, flying-in-a-wind, down-and-across,
// pulled-by-a-rope. Every paper value is worked here from the question's numbers, never read off the engine.
const r = (x, dp = 3) => +x.toFixed(dp);
const rows = [];
const add = (voice, input, scenario, boxes, paper) => rows.push({ input, output: { scenario, boxes }, voice, ...(paper ? { paper } : {}) });
const D = Math.PI / 180, sin = (x) => Math.sin(x * D), cos = (x) => Math.cos(x * D);

/* ── the-lift: the trapezium's area ── */
{
  const lift = (a1, t1, t2, t3) => { const V = a1 * t1; return 0.5 * V * t1 + V * t2 + 0.5 * V * t3; };
  add('exam', 'Edexcel M1. A lift rises from rest with constant acceleration 1.2 m s⁻² for 2.5 s. It then moves at constant speed for 8 s and finally decelerates uniformly, coming to rest in 3 s. (a) Sketch a velocity–time graph for the motion. (b) Find the total distance travelled by the lift.',
    'the-lift', { a1: 1.2, t1: 2.5, t2: 8, t3: 3 }, { find: 'f.range', value: r(lift(1.2, 2.5, 8, 3)), tol: 0.002 });
  add('child', 'In the shopping centre the lift starts still, speeds up for 2 seconds by half a metre a second every second, then goes steady for 10 seconds, then slows down and stops in 2 seconds. How high did we go up?',
    'the-lift', { a1: 0.5, t1: 2, t2: 10, t3: 2 }, { find: 'f.range', value: r(lift(0.5, 2, 10, 2)), tol: 0.002 });
  add('messy', 'lift goes up from rest accel 0.8 for 4s then constant 12 s then slows to stop in 5 s how far does it go',
    'the-lift', { a1: 0.8, t1: 4, t2: 12, t3: 5 }, { find: 'f.range', value: r(lift(0.8, 4, 12, 5)), tol: 0.002 });
  add('plain', 'A goods lift accelerates upward from rest at 1 m/s² for 3 s, then travels steadily for 15 s, then brakes at 1.5 m/s² to a stop. How far up does it travel in total?',
    'the-lift', { a1: 1, t1: 3, t2: 15, a3: 1.5 }, { find: 'f.range', value: r(lift(1, 3, 15, 3 / 1.5)), tol: 0.002 });
  add('esl', 'An elevator is starting from rest and it go up with acceleration 0.6 m/s² during 5 s, then it move with constant velocity during 20 s, at the end it decelerate in 6 s until it stop. Calculate the total height.',
    'the-lift', { a1: 0.6, t1: 5, t2: 20, t3: 6 }, { find: 'f.range', value: r(lift(0.6, 5, 20, 6)), tol: 0.002 });
  add('teacher', 'Write a velocity–time graph question for my Year 12s about a lift: up from rest at 1.5 m/s² for 2 s, steady for 7 s, then a uniform slowdown to rest in 4 s. They sketch the graph and find the total distance risen.',
    'the-lift', { a1: 1.5, t1: 2, t2: 7, t3: 4 }, { find: 'f.range', value: r(lift(1.5, 2, 7, 4)), tol: 0.002 });
  add('distractor', 'A lift in a 22-storey hotel carries 6 people with a total mass of 480 kg. It starts from rest and accelerates upwards at 0.75 m/s² for 4 s, then moves at constant speed for 18 s, then decelerates uniformly to rest in 3 s. How far has the lift risen?',
    'the-lift', { a1: 0.75, t1: 4, t2: 18, t3: 3 }, { find: 'f.range', value: r(lift(0.75, 4, 18, 3)), tol: 0.002 });
  add('exam', 'OCR. A lift starts from rest and moves vertically upwards. It accelerates at 2 m s⁻² for 1.5 s, moves at constant speed for 6 s, and then decelerates at 1 m s⁻² until it comes to rest. Find the total distance moved by the lift.',
    'the-lift', { a1: 2, t1: 1.5, t2: 6, a3: 1 }, { find: 'f.range', value: r(lift(2, 1.5, 6, 3)), tol: 0.002 });
  add('exam', 'AQA. A lift travels upwards from rest. It accelerates uniformly at 0.9 m s⁻² for 2 seconds, then travels at constant speed for 11 seconds, before decelerating uniformly to rest over a further 3 seconds. Find the distance travelled by the lift.',
    'the-lift', { a1: 0.9, t1: 2, t2: 11, t3: 3 }, { find: 'f.range', value: r(lift(0.9, 2, 11, 3)), tol: 0.002 });
  add('exam', 'CAIE. A lift moves upwards from rest. It accelerates at 1.6 m s⁻² for 2.5 s, travels at constant speed for 5 s and then decelerates at 2 m s⁻² to rest. Sketch the velocity–time graph and find the distance travelled.',
    'the-lift', { a1: 1.6, t1: 2.5, t2: 5, a3: 2 }, { find: 'f.range', value: r(lift(1.6, 2.5, 5, 2)), tol: 0.002 });
}

/* ── firework-rocket: s = ½aT², v = aT while it burns, then a vertical throw from that height ── */
{
  const rk = (a, T, at, g) => { const s1 = 0.5 * a * T * T, v1 = a * T, t = at - T; return { s1, v1, atY: s1 + v1 * t - 0.5 * g * t * t, Htop: s1 + v1 * v1 / (2 * g) }; };
  add('exam', 'Edexcel. A firework rocket is fired vertically upwards from rest at ground level. It moves with constant acceleration and rises 20 m in the first 2 s, when its fuel burns out. It then moves freely under gravity. Take g = 9.8. (a) Find its acceleration while the fuel burns. (b) Find its height 4 s after it is fired.',
    'firework-rocket', { T: 2, s1: 20, at: 4, g: 9.8 }, { find: 'atY', value: r(rk(10, 2, 4, 9.8).atY), tol: 0.002 });
  add('child', 'My rocket toy shoots straight up for 1 second, getting faster by 15 metres a second every second, then the fizz runs out. How high does it get? Gravity is 10.',
    'firework-rocket', { T: 1, a: 15, g: 10 }, { find: 'Htop', value: r(rk(15, 1, 1, 10).Htop), tol: 0.002 });
  add('messy', 'rocket from ground accel up for 4 s, speed at burnout 32 m/s then just gravity, how high at 6 s g 9.8',
    'firework-rocket', { T: 4, v1: 32, at: 6, g: 9.8 }, { find: 'atY', value: r(rk(8, 4, 6, 9.8).atY), tol: 0.002 });
  add('plain', 'A model rocket goes straight up from the ground with a steady acceleration of 12 m/s² for 2.5 s, then the motor cuts out. What is the greatest height it reaches? Take g = 9.81.',
    'firework-rocket', { T: 2.5, a: 12, g: 9.81 }, { find: 'Htop', value: r(rk(12, 2.5, 2.5, 9.81).Htop), tol: 0.002 });
  add('esl', 'A firework is launch vertically from rest on the ground. During 3 s it accelerate constant and it go up 36 m, then the fuel finish and it move only with gravity. Find its velocity when the fuel finish. g = 9.8',
    'firework-rocket', { T: 3, s1: 36, g: 9.8 }, { find: 'v1', value: 24 });
  add('teacher', 'Two-stage motion for my Year 12s: a rocket accelerates upwards from rest at 5 m/s² for 4 s, then moves freely under gravity (g = 10). Ask for its height 7 s after launch and the time it reaches its greatest height.',
    'firework-rocket', { T: 4, a: 5, at: 7, g: 10 }, { find: 'atY', value: r(rk(5, 4, 7, 10).atY), tol: 0.002 });
  add('distractor', 'On 5 November a 250 g rocket, costing £3.50, is launched vertically from rest at ground level. It accelerates uniformly and rises 45 m in 3 s before its fuel runs out. Taking g = 9.8, find the greatest height it reaches.',
    'firework-rocket', { T: 3, s1: 45, g: 9.8 }, { find: 'Htop', value: r(rk(10, 3, 3, 9.8).Htop), tol: 0.002 });
  add('exam', 'OCR. A rocket starts from rest on the ground and moves vertically upwards with constant acceleration 6 m s⁻² for 5 s. The engine then stops and the rocket moves freely under gravity. Taking g = 9.8, find the time from leaving the ground until the rocket reaches its greatest height.',
    'firework-rocket', { T: 5, a: 6, g: 9.8 }, { find: 'tTop', value: r(5 + 30 / 9.8), tol: 0.002 });
  add('exam', 'AQA. A firework is launched vertically from rest at ground level. It accelerates uniformly for 2 seconds, reaching a speed of 28 m s⁻¹, after which it moves under gravity alone. Using g = 9.8, find the height of the firework 5 seconds after launch.',
    'firework-rocket', { T: 2, v1: 28, at: 5, g: 9.8 }, { find: 'atY', value: r(rk(14, 2, 5, 9.8).atY), tol: 0.002 });
  add('exam', 'WJEC. A rocket is fired vertically upwards from rest at ground level. For the first 4 s it has a constant acceleration and it is 40 m above the ground when its fuel is used up. Take g = 9.8. Find the total time from launch until the rocket lands.',
    'firework-rocket', { T: 4, s1: 40, g: 9.8 }, { find: 'tLand', value: r(4 + (20 + Math.sqrt(400 + 2 * 9.8 * 40)) / 9.8), tol: 0.002 });
}

/* ── take-off: one stretch of constant acceleration, and what is left of the runway ── */
add('exam', 'Edexcel. An aircraft moves along a straight horizontal runway AB of length 1500 m. It passes A with speed 5 m s⁻¹ and accelerates uniformly, taking off at point C with speed 65 m s⁻¹, 30 s after passing A. (a) Find the acceleration of the aircraft. (b) Find the distance BC.',
  'take-off', { u: 5, v: 65, t: 30, L: 1500 }, { find: 'BC', value: 1500 - 35 * 30 });
add('messy', 'plane starts from rest on a 2 km runway gets to 80 m/s in 40 s and takes off, how much runway is left',
  'take-off', { u: 0, v: 80, t: 40, L: 2000 }, { find: 'BC', value: 2000 - 40 * 40 });
add('child', 'A big plane starts still at the start of a runway that is 1000 metres long. It gets faster by 2 metres a second every second and takes off after 25 seconds. How much runway did it not use?',
  'take-off', { u: 0, a: 2, t: 25, L: 1000 }, { find: 'BC', value: 1000 - 625 });
add('plain', 'A jet rolls onto a 1.8 km runway at 3 m/s, accelerates evenly at 2.4 m/s², and lifts off at 75 m/s. How far from the end of the runway is it when it lifts off?',
  'take-off', { u: 3, v: 75, a: 2.4, L: 1800 }, { find: 'BC', value: r(1800 - (75 ** 2 - 9) / 4.8), tol: 0.002 });
add('esl', 'An airplane is moving on runway of length 1.6 km. It pass the start A with 4 m/s and it accelerate constant until it leave the ground at C with 70 m/s after 22 s. Find acceleration and the distance between C and the end of runway.',
  'take-off', { u: 4, v: 70, t: 22, L: 1600 }, { find: 'a', value: 3 });
add('teacher', 'Make a runway question for Year 12: a light aircraft passes the start of a 900 m runway at 2 m/s, accelerates uniformly and leaves the ground at 38 m/s after 20 s. Students find the acceleration and how much of the runway is left.',
  'take-off', { u: 2, v: 38, t: 20, L: 900 }, { find: 'BC', value: 900 - 20 * 20 });
add('distractor', 'Flight BA 284, carrying 312 passengers, starts its take-off run from rest at the end A of a 3.2 km runway. It accelerates uniformly and leaves the runway at C at 90 m/s after 45 s. Find the distance CB.',
  'take-off', { u: 0, v: 90, t: 45, L: 3200 }, { find: 'BC', value: 3200 - 45 * 45 });
add('exam', 'OCR. A plane travels along a straight runway AB of length 1.4 km with constant acceleration. It passes A at 6 m s⁻¹ and leaves the runway at C, where AC = 1050 m, at 66 m s⁻¹. Find the time taken from A to C, and the distance CB.',
  'take-off', { u: 6, v: 66, s: 1050, L: 1400 }, { find: 'BC', value: 350 });
add('exam', 'AQA. An aeroplane accelerates uniformly from rest along a runway of length 2400 m. It takes off after 50 seconds, when its speed is 72 m s⁻¹. Find the acceleration of the aeroplane, and the length of runway remaining when it takes off.',
  'take-off', { u: 0, v: 72, t: 50, L: 2400 }, { find: 'BC', value: 2400 - 36 * 50 });
add('exam', 'CAIE. An aircraft starts from rest at one end of a runway of length 1200 m and accelerates uniformly at 1.8 m s⁻² until it takes off 30 s later. Find the take-off speed and the length of runway that the aircraft does not use.',
  'take-off', { u: 0, a: 1.8, t: 30, L: 1200 }, { find: 'BC', value: 1200 - 0.9 * 900 });

/* ── across-the-river: straight across, the boat points upstream so the along-bank parts cancel ── */
{
  const rv = (d, w, T) => { const R = d / T, V = Math.hypot(R, w); return { R, V, alpha: Math.acos(w / V) / D }; };
  add('exam', 'Edexcel. A river is 24 m wide and flows at 1.5 m s⁻¹. A boat leaves a point A on one bank and travels in a straight line to B, directly opposite A, in 12 s. (a) Find the resultant speed of the boat. (b) Find its speed relative to the water and the angle between its heading and the bank.',
    'across-the-river', { d: 24, w: 1.5, T: 12 }, { find: 'V', value: r(rv(24, 1.5, 12).V), tol: 0.002 });
  add('child', 'I want my toy boat to go straight across the stream to my friend on the other side. The stream is 3 metres wide and the water moves at half a metre a second. If the boat gets there in 5 seconds, how fast does it go through the water?',
    'across-the-river', { d: 3, w: 0.5, T: 5 }, { find: 'V', value: r(rv(3, 0.5, 5).V), tol: 0.002 });
  add('messy', 'river 40m wide current 2 m/s, swimmer goes straight across to the point opposite in 25 s, what angle to the bank does she aim',
    'across-the-river', { d: 40, w: 2, T: 25 }, { find: 'alpha', value: r(rv(40, 2, 25).alpha, 2), tol: 0.01 });
  add('plain', 'A canoeist crosses a 60 m wide river that flows at 0.8 m/s, aiming upstream so that she lands directly opposite where she started. Her speed through the water is 1.7 m/s. How long does the crossing take?',
    'across-the-river', { d: 60, w: 0.8, V: 1.7 }, { find: 'T', value: r(60 / Math.sqrt(1.7 ** 2 - 0.64)), tol: 0.002 });
  add('esl', 'A boat must cross a river of width 50 m going exactly to the point in front. The water is moving with 1.2 m/s and the boat cross in 20 s. Which is the velocity of the boat in the water and the angle with the bank?',
    'across-the-river', { d: 50, w: 1.2, T: 20 }, { find: 'alpha', value: r(rv(50, 1.2, 20).alpha, 2), tol: 0.01 });
  add('teacher', 'Relative velocity starter: a ferry crosses a 200 m river flowing at 1.5 m/s, straight across to the jetty directly opposite, in 80 s. Students find the ferry’s speed through the water and the angle it must head at to the bank.',
    'across-the-river', { d: 200, w: 1.5, T: 80 }, { find: 'V', value: r(rv(200, 1.5, 80).V), tol: 0.002 });
  add('distractor', 'A 4-metre rowing boat with 2 rowers crosses a river 36 m wide that flows at 0.9 m/s. It goes straight across to the landing stage opposite in 30 s; the stage is 150 m downstream of the bridge. Find the speed of the boat relative to the water.',
    'across-the-river', { d: 36, w: 0.9, T: 30 }, { find: 'V', value: r(rv(36, 0.9, 30).V), tol: 0.002 });
  add('exam', 'OCR. A swimmer can swim at 1.3 m s⁻¹ in still water. She swims across a river 45 m wide, flowing at 0.5 m s⁻¹, so that she reaches the point directly opposite her starting point. Find the angle between her direction of swimming and the upstream bank, and the time taken.',
    'across-the-river', { d: 45, w: 0.5, V: 1.3 }, { find: 'T', value: r(45 / 1.2), tol: 0.002 });
  add('exam', 'AQA. A boat crosses a river of width 30 m in which the current flows at 2 m s⁻¹ parallel to the banks. The boat travels in a straight line perpendicular to the banks and takes 15 s. Show that the resultant speed of the boat is 2 m s⁻¹, and find the speed of the boat relative to the water.',
    'across-the-river', { d: 30, w: 2, T: 15 }, { find: 'V', value: r(Math.sqrt(8)), tol: 0.002 });
  add('exam', 'CAIE. A motor boat crosses a river 80 m wide in which the water flows at 3 m s⁻¹. The boat crosses along the line perpendicular to the banks in 20 s. Find the speed of the boat relative to the water and the angle its heading makes with the upstream direction of the bank.',
    'across-the-river', { d: 80, w: 3, T: 20 }, { find: 'alpha', value: r(Math.acos(3 / 5) / D, 2), tol: 0.01 });
}

/* ── flying-in-a-wind: ground velocity = air velocity + wind, as east and north parts ── */
{
  const fw = (V, hd, W, wd) => { const x = V * sin(hd) + W * sin(wd), y = V * cos(hd) + W * cos(wd); return { R: Math.hypot(x, y), b: ((Math.atan2(x, y) / D) + 360) % 360 }; };
  add('exam', 'Edexcel. An aeroplane flies with speed 120 m s⁻¹ relative to the air, heading due north. The wind blows from the west at 25 m s⁻¹. (a) Find the magnitude of the resultant velocity of the aeroplane. (b) Find the bearing on which it travels, to the nearest degree.',
    'flying-in-a-wind', { V: 120, heading: 0, W: 25, wind: 90 }, { find: 'R', value: r(fw(120, 0, 25, 90).R), tol: 0.002 });
  add('child', 'A bird flies north at 10 metres a second but the wind pushes it east at 4 metres a second. How fast is it really going over the ground?',
    'flying-in-a-wind', { V: 10, heading: 0, W: 4, wind: 90 }, { find: 'R', value: r(Math.hypot(10, 4)), tol: 0.002 });
  add('messy', 'plane heading east 200 m/s, wind blowing south 40 m/s, whats the speed over ground and bearing',
    'flying-in-a-wind', { V: 200, heading: 90, W: 40, wind: 180 }, { find: 'bearing', value: r(fw(200, 90, 40, 180).b, 2), tol: 0.05 });
  add('plain', 'A light aircraft points due west at 60 m/s through the air while a 15 m/s wind blows towards the north. What bearing does it actually travel on?',
    'flying-in-a-wind', { V: 60, heading: 270, W: 15, wind: 0 }, { find: 'bearing', value: r(fw(60, 270, 15, 0).b, 2), tol: 0.05 });
  add('esl', 'A plane have velocity 150 m/s relative to air and it is heading on bearing 045°. The wind blow toward the east with 30 m/s. Find the resultant speed of the plane.',
    'flying-in-a-wind', { V: 150, heading: 45, W: 30, wind: 90 }, { find: 'R', value: r(fw(150, 45, 30, 90).R), tol: 0.002 });
  add('teacher', 'Vectors question for my Year 12s: a drone flies at 18 m/s relative to the air on a heading of due south, in a wind of 6 m/s blowing towards the west. They find its resultant speed and the bearing of its track.',
    'flying-in-a-wind', { V: 18, heading: 180, W: 6, wind: 270 }, { find: 'bearing', value: r(fw(18, 180, 6, 270).b, 2), tol: 0.05 });
  add('distractor', 'A 70-seat airliner cruising at 9000 m flies north at 220 m/s relative to the air. A wind blows towards the east at 50 m/s. The flight is 2 hours 15 minutes long. Find the resultant speed of the airliner.',
    'flying-in-a-wind', { V: 220, heading: 0, W: 50, wind: 90 }, { find: 'R', value: r(Math.hypot(220, 50)), tol: 0.002 });
  add('exam', 'OCR. A helicopter flies on a heading of 030° at 50 m s⁻¹ relative to the air. The wind blows towards bearing 120° at 20 m s⁻¹. Find the speed of the helicopter relative to the ground.',
    'flying-in-a-wind', { V: 50, heading: 30, W: 20, wind: 120 }, { find: 'R', value: r(Math.hypot(50, 20)), tol: 0.002 });
  add('exam', 'AQA. An aeroplane has speed 90 m s⁻¹ in still air. It flies on a heading of due north while the wind blows due east at 20 m s⁻¹. Find the bearing on which the aeroplane is travelling, to the nearest degree.',
    'flying-in-a-wind', { V: 90, heading: 0, W: 20, wind: 90 }, { find: 'bearing', value: r(Math.atan(20 / 90) / D, 2), tol: 0.05 });
  add('exam', 'CAIE. A small plane flies at 80 m s⁻¹ relative to the air on a heading of 300°. There is a wind of 25 m s⁻¹ blowing towards 210°. Find the magnitude of the resultant velocity.',
    'flying-in-a-wind', { V: 80, heading: 300, W: 25, wind: 210 }, { find: 'R', value: r(Math.hypot(80, 25)), tol: 0.002 });
}

/* ── down-and-across: g sin α down the smooth slope, then friction alone on the level ── */
{
  add('exam', 'Edexcel. A particle of mass 0.4 kg is released from rest at the top of a smooth slope inclined at 25° to the horizontal. The slope is 5 m long. At the bottom it moves onto rough horizontal ground, where the frictional force is 1.6 N. Take g = 9.8. Find the distance it travels along the ground before coming to rest.',
    'down-and-across', { look: 'ramp', alpha: 25, L: 5, m: 0.4, F2: 1.6, g: 9.8 }, { find: 's2', value: r(2 * 9.8 * sin(25) * 5 / (2 * 4)), tol: 0.002 });
  add('child', 'I slide my teddy down the smooth slide, which is 2 metres long and tilted at 30 degrees, and then he slides along the rough floor. The floor has friction 0.5 for him. How far along the floor does he go? Gravity is 10.',
    'down-and-across', { look: 'ramp', alpha: 30, L: 2, mu2: 0.5, g: 10 }, { find: 's2', value: r(2 * 10 * 0.5 * 2 / (2 * 5)), tol: 0.002 });
  add('messy', 'sledge from rest down smooth snowy slope 20 deg 10m long then flat snow with mu 0.15 how far does it go on the flat g 9.8',
    'down-and-across', { look: 'snow', alpha: 20, L: 10, mu2: 0.15, g: 9.8 }, { find: 's2', value: r(10 * sin(20) / 0.15), tol: 0.002 });
  add('plain', 'A box slides from rest down a smooth ramp at 30°. How long does it take to reach 3 m/s, and if the ramp is 2 m long and the floor after it gives 4 N of friction on the 2 kg box, how far does it slide on the floor? g = 9.8',
    'down-and-across', { look: 'ramp', alpha: 30, L: 2, m: 2, F2: 4, vAsk: 3, g: 9.8 }, { find: 'tAsk', value: r(3 / 4.9), tol: 0.002 });
  add('esl', 'A small object of 0.5 kg start from rest on a smooth inclined plane of 35° and length 4 m. After, it move on a horizontal rough surface with coefficient of friction 0.3. Calculate the distance on the horizontal surface. g = 9.8',
    'down-and-across', { look: 'ramp', alpha: 35, L: 4, m: 0.5, mu2: 0.3, g: 9.8 }, { find: 's2', value: r(4 * sin(35) / 0.3), tol: 0.002 });
  add('teacher', 'For Year 12: a 3 kg sledge starts from rest at the top of a smooth snow slope at 15°, 12 m long, then runs onto level snow where friction is 6 N. They find its speed at the bottom of the slope and how far it slides on the level. Use g = 9.8.',
    'down-and-across', { look: 'snow', alpha: 15, L: 12, m: 3, F2: 6, g: 9.8 }, { find: 'vBot', value: r(Math.sqrt(2 * 9.8 * sin(15) * 12)), tol: 0.002 });
  add('distractor', 'At a ski centre open 7 days a week, a 25 kg child on a 4 kg sledge (total 29 kg) starts from rest down a smooth slope at 18°, 15 m long, then onto flat snow where the friction force is 58 N. Taking g = 9.8, how far does the sledge travel on the flat?',
    'down-and-across', { look: 'snow', alpha: 18, L: 15, m: 29, F2: 58, g: 9.8 }, { find: 's2', value: r(2 * 9.8 * sin(18) * 15 / (2 * 2)), tol: 0.002 });
  add('exam', 'OCR. A suitcase slides down a rough ramp inclined at 15°. It passes the top of the ramp at 8 m s⁻¹ and, 4 m further down, its speed is 6 m s⁻¹. The suitcase has mass 12 kg. Take g = 9.8. (i) Find its deceleration. (ii) Find the coefficient of friction between the suitcase and the ramp.',
    'down-and-across', { look: 'ramp', alpha: 15, u: 8, vB: 6, dB: 4, m: 12, g: 9.8 }, { find: 'dec', value: r((64 - 36) / 8), tol: 0.002 });
  add('exam', 'AQA. A parcel is released from rest at the top of a smooth slope at 40° to the horizontal. Find the time it takes to reach a speed of 5 m s⁻¹. The slope is 2.5 m long; at the bottom the parcel moves onto horizontal ground where the coefficient of friction is 0.4. Find how far it slides on the ground. Use g = 9.8.',
    'down-and-across', { look: 'ramp', alpha: 40, L: 2.5, mu2: 0.4, vAsk: 5, g: 9.8 }, { find: 's2', value: r(2.5 * sin(40) / 0.4), tol: 0.002 });
  add('exam', 'CAIE. A particle of mass 0.2 kg slides from rest down a smooth plane inclined at 30° to the horizontal, a distance of 1.6 m, and then continues along a rough horizontal surface where the frictional force is 0.5 N. Find the distance it moves along the horizontal surface before stopping. [Take g = 10.]',
    'down-and-across', { look: 'ramp', alpha: 30, L: 1.6, m: 0.2, F2: 0.5, g: 10 }, { find: 's2', value: r(2 * 5 * 1.6 / (2 * 2.5)), tol: 0.002 });
}

/* ── pulled-by-a-rope: the rope lifts, so R = mg − T sin θ; friction μR; let go, friction μmg alone ── */
{
  const pull = (m, mu, th, T, g) => { const R = m * g - T * sin(th); return { R, a: (T * cos(th) - mu * R) / m }; };
  add('exam', 'Edexcel M1. A sledge of mass 25 kg is pulled across horizontal snow by a rope inclined at 30° above the horizontal. The tension in the rope is 120 N and the coefficient of friction between the sledge and the snow is 0.25. Take g = 9.8. (a) Find the normal reaction. (b) Find the acceleration of the sledge.',
    'pulled-by-a-rope', { m: 25, mu: 0.25, theta: 30, T: 120, g: 9.8 }, { find: 'a', value: r(pull(25, 0.25, 30, 120, 9.8).a), tol: 0.002 });
  add('child', 'I pull my little sister on her sledge with a rope. Together they are 20 kg, the rope is at 30 degrees, I pull with 60 newtons, and the snow has friction 0.1. How fast does it speed up? Gravity is 10.',
    'pulled-by-a-rope', { m: 20, mu: 0.1, theta: 30, T: 60, g: 10 }, { find: 'a', value: r(pull(20, 0.1, 30, 60, 10).a), tol: 0.002 });
  add('messy', 'box 40kg pulled on rough floor mu 0.3, rope at 25 deg tension 200N, find normal reaction and accel g 9.8',
    'pulled-by-a-rope', { m: 40, mu: 0.3, theta: 25, T: 200, g: 9.8 }, { find: 'R', value: r(pull(40, 0.3, 25, 200, 9.8).R), tol: 0.002 });
  add('plain', 'I drag a 15 kg crate along the floor with a rope at 20° above the horizontal, pulling with 80 N. The coefficient of friction is 0.35. When it is moving at 2 m/s I let go of the rope. How far does it slide before stopping? g = 9.8',
    'pulled-by-a-rope', { m: 15, mu: 0.35, theta: 20, T: 80, v: 2, g: 9.8 }, { find: 's2', value: r(4 / (2 * 0.35 * 9.8)), tol: 0.002 });
  add('esl', 'A box of 3 kg is pulled up a rough inclined plane of 25° by a rope parallel to the plane with tension 30 N. The coefficient of friction is 0.5. Find the normal reaction of the plane on the box. g = 9.8',
    'pulled-by-a-rope', { m: 3, mu: 0.5, alpha: 25, T: 30, g: 9.8 }, { find: 'R', value: r(3 * 9.8 * cos(25)), tol: 0.002 });
  add('teacher', 'A friction question for Year 13: a 50 kg sledge is towed over level snow by a rope at 15° to the horizontal with tension 180 N; μ = 0.2. The rope is released when the sledge reaches 6 m/s. Use g = 9.8. They find the acceleration while towed and the distance it slides after release.',
    'pulled-by-a-rope', { m: 50, mu: 0.2, theta: 15, T: 180, v: 6, g: 9.8 }, { find: 's2', value: r(36 / (2 * 0.2 * 9.8)), tol: 0.002 });
  add('distractor', 'A removal company charges £45 per hour. One of its workers pulls a 60 kg wardrobe on a trolley board along a level floor, 12 m long, with a strap at 35° above the horizontal and tension 250 N. The coefficient of friction is 0.3. Taking g = 9.8, find the acceleration of the wardrobe.',
    'pulled-by-a-rope', { m: 60, mu: 0.3, theta: 35, T: 250, g: 9.8 }, { find: 'a', value: r(pull(60, 0.3, 35, 250, 9.8).a), tol: 0.002 });
  add('exam', 'OCR. A box of mass 5 kg is pulled along a rough horizontal floor by a rope inclined at 40° to the horizontal. The tension in the rope is 30 N and the coefficient of friction is 0.4. Take g = 9.8. Find the normal reaction of the floor on the box.',
    'pulled-by-a-rope', { m: 5, mu: 0.4, theta: 40, T: 30, g: 9.8 }, { find: 'R', value: r(pull(5, 0.4, 40, 30, 9.8).R), tol: 0.002 });
  add('exam', 'AQA. A crate of mass 4 kg is pulled up a rough slope inclined at 25° to the horizontal by a rope parallel to the slope. The tension in the rope is 40 N and the coefficient of friction is 0.3. Using g = 9.8, find the acceleration of the crate up the slope.',
    'pulled-by-a-rope', { m: 4, mu: 0.3, alpha: 25, T: 40, g: 9.8 }, { find: 'a', value: r((40 - 0.3 * 4 * 9.8 * cos(25) - 4 * 9.8 * sin(25)) / 4), tol: 0.002 });
  add('exam', 'CAIE. A block of mass 8 kg is pulled across a rough horizontal surface by a force of 50 N acting at 20° above the horizontal. The coefficient of friction is 0.25. The force is removed when the block is moving at 3 m s⁻¹. Find the acceleration while the force acts and the distance moved after it is removed. [Take g = 10.]',
    'pulled-by-a-rope', { m: 8, mu: 0.25, theta: 20, T: 50, v: 3, g: 10 }, { find: 's2', value: r(9 / (2 * 0.25 * 10)), tol: 0.002 });
}

for (const x of rows) console.log(JSON.stringify(x));
