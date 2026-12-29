// lib-a-05 — written pairs: on-an-elastic-string, round-a-horizontal-circle, centre-of-mass, force-that-changes, passed-at-x,
// last-stretch, change-of-course, slope-and-drop, one-bicycle. Every paper value is worked here from the question's numbers,
// never read off the engine.
const r = (x, dp = 3) => +x.toFixed(dp);
const rows = [];
const add = (voice, input, scenario, boxes, paper) => rows.push({ input, output: { scenario, boxes }, voice, ...(paper ? { paper } : {}) });
const D = Math.PI / 180, sin = (x) => Math.sin(x * D), cos = (x) => Math.cos(x * D);

/* ── on-an-elastic-string: energy, fastest where the tension balances the weight's part along the line ── */
{
  // x0 the extension at the start, k0 the kinetic energy then; moving up (towards O)
  const vmax = (m, lam, l, x0, k0, sa, g) => { const xe = m * g * sa * l / lam; const K = k0 + lam * (x0 * x0 - xe * xe) / (2 * l) - m * g * sa * (x0 - xe); return Math.sqrt(2 * K / m); };
  add('exam', 'Edexcel M3. A particle P of mass 0.5 kg is attached to one end of a light elastic string of natural length 0.6 m and modulus of elasticity 15 N. The other end is fixed at O. P hangs vertically below O and is released from rest at a point A, 1 m below O. Take g = 9.8. Find the greatest speed of P in the motion.',
    'on-an-elastic-string', { m: 0.5, lam: 15, l: 0.6, d0: 1, u0: 0, dir: 'up', g: 9.8 }, { find: 'vmax', value: r(vmax(0.5, 15, 0.6, 0.4, 0, 1, 9.8)), tol: 0.002 });
  add('exam', 'OCR. A particle of mass 0.4 kg is attached to a light elastic string, natural length 0.8 m, modulus 20 N, whose other end is fixed to a point O on a smooth plane inclined at 30°. The particle is held at a point A on the plane, below O, where the elastic energy in the string is 2.5 J, and released from rest. Take g = 10. (i) Find OA. (ii) Find the greatest speed of the particle.',
    'on-an-elastic-string', { m: 0.4, lam: 20, l: 0.8, alpha: 30, E0: 2.5, u0: 0, dir: 'up', g: 10 }, { find: 'OA', value: r(0.8 + Math.sqrt(2.5 * 2 * 0.8 / 20)), tol: 0.002 });
  add('messy', 'mass 0.3 kg on elastic string nat length 0.5 modulus 12 hanging, pulled down to 0.9 m below O and let go, max speed? g 9.8',
    'on-an-elastic-string', { m: 0.3, lam: 12, l: 0.5, d0: 0.9, u0: 0, dir: 'up', g: 9.8 }, { find: 'vmax', value: r(vmax(0.3, 12, 0.5, 0.4, 0, 1, 9.8)), tol: 0.002 });
  add('plain', 'A 200 g ball hangs on a bungee cord, natural length 40 cm and modulus 8 N, from a hook. I pull it down so it is 70 cm below the hook and let go. How fast does it go at its fastest? g = 9.8',
    'on-an-elastic-string', { m: 0.2, lam: 8, l: 0.4, d0: 0.7, u0: 0, dir: 'up', g: 9.8 }, { find: 'vmax', value: r(vmax(0.2, 8, 0.4, 0.3, 0, 1, 9.8)), tol: 0.002 });
  add('esl', 'A particle with mass 0.6 kg is fixed to an elastic string of natural length 1 m and modulus 30 N, the other end in O on a smooth plane of angle 20°. The particle is at 1.4 m from O down the plane and it is moving to O with speed 2 m/s. Find the maximum speed. g = 9.8',
    'on-an-elastic-string', { m: 0.6, lam: 30, l: 1, alpha: 20, d0: 1.4, u0: 2, dir: 'up', g: 9.8 }, { find: 'vmax', value: r(vmax(0.6, 30, 1, 0.4, 0.5 * 0.6 * 4, sin(20), 9.8)), tol: 0.002 });
  add('teacher', 'Elastic energy question for my Year 13 Further Maths: a 0.25 kg particle on an elastic string (natural length 0.5 m, λ = 10 N) hangs from O. It starts 0.8 m below O moving up towards O at 1.5 m/s. g = 9.8. Find its greatest speed.',
    'on-an-elastic-string', { m: 0.25, lam: 10, l: 0.5, d0: 0.8, u0: 1.5, dir: 'up', g: 9.8 }, { find: 'vmax', value: r(vmax(0.25, 10, 0.5, 0.3, 0.5 * 0.25 * 2.25, 1, 9.8)), tol: 0.002 });
  add('distractor', 'In a theme park model (scale 1 : 50), a 0.8 kg carriage is tied by an elastic rope of natural length 1.2 m and modulus 40 N to a point O on a smooth ramp at 25°. It starts 1.5 m from O down the ramp, at rest. The model cost £120. Taking g = 9.8, find OA and its greatest speed.',
    'on-an-elastic-string', { m: 0.8, lam: 40, l: 1.2, alpha: 25, d0: 1.5, u0: 0, dir: 'up', g: 9.8 }, { find: 'vmax', value: r(vmax(0.8, 40, 1.2, 0.3, 0, sin(25), 9.8)), tol: 0.002 });
  add('exam', 'AQA. A particle of mass 0.5 kg is attached to one end of a light elastic string of natural length 0.4 m and modulus of elasticity 16 N, the other end fixed at O on a smooth slope at 30° to the horizontal. At A, below O, the string stores 2 J of elastic energy and the particle has 1 J of kinetic energy, moving up the slope towards O. Using g = 9.8, find the distance OA.',
    'on-an-elastic-string', { m: 0.5, lam: 16, l: 0.4, alpha: 30, E0: 2, K0: 1, dir: 'up', g: 9.8 }, { find: 'OA', value: r(0.4 + Math.sqrt(2 * 2 * 0.4 / 16)), tol: 0.002 });
  add('child', 'My yo-yo toy is 0.1 kg on a stretchy string 30 centimetres long, and its stretchiness number (the modulus) is 5 newtons. It hangs down and I pull it to 50 centimetres below my finger and let go. How fast does it go at the fastest bit? Gravity is 10.',
    'on-an-elastic-string', { m: 0.1, lam: 5, l: 0.3, d0: 0.5, u0: 0, dir: 'up', g: 10 }, { find: 'vmax', value: r(vmax(0.1, 5, 0.3, 0.2, 0, 1, 10)), tol: 0.002 });
  add('exam', 'CAIE Further. A particle P of mass 0.2 kg is attached to a light elastic string of natural length 0.5 m and modulus 9 N, fixed at O on a smooth plane inclined at 40°. P starts at A, below O, with kinetic energy 0.5 J and the string storing 0.9 J, moving up the plane. Find the greatest speed of P. [Take g = 10.]',
    'on-an-elastic-string', { m: 0.2, lam: 9, l: 0.5, alpha: 40, E0: 0.9, K0: 0.5, dir: 'up', g: 10 }, { find: 'vmax', value: r(vmax(0.2, 9, 0.5, Math.sqrt(0.9 * 2 * 0.5 / 9), 0.5, sin(40), 10)), tol: 0.002 });
}

/* ── round-a-horizontal-circle: T cos θ = mg, T sin θ = m ω² L sin θ ── */
{
  add('exam', 'Edexcel M3. A particle of mass 0.2 kg is attached to one end of a light inextensible string of length 0.8 m, the other end fixed at A. The particle moves in a horizontal circle below A with the string at 40° to the vertical. Taking g = 9.8, find the angular speed of the particle.',
    'round-a-horizontal-circle', { m: 0.2, L: 0.8, theta: 40, g: 9.8 }, { find: 'omega', value: r(Math.sqrt(9.8 / (0.8 * cos(40)))), tol: 0.002 });
  add('exam', 'OCR. A particle P of mass 0.3 kg is attached to a light elastic string of natural length 0.6 m and modulus 18 N, fixed at A. P moves in a horizontal circle below A with AP = 0.75 m. Take g = 10. Find the angle between the string and the vertical, and the angular speed of P.',
    'round-a-horizontal-circle', { m: 0.3, L: 0.75, l0: 0.6, lam: 18, g: 10 }, { find: 'omega', value: r(Math.sqrt((18 * 0.15 / 0.6) / (0.3 * 0.75))), tol: 0.002 });
  add('messy', 'conical pendulum mass 0.5 kg string 1.2m angle 30 to vertical, find omega g 9.8',
    'round-a-horizontal-circle', { m: 0.5, L: 1.2, theta: 30, g: 9.8 }, { find: 'omega', value: r(Math.sqrt(9.8 / (1.2 * cos(30)))), tol: 0.002 });
  add('plain', 'A 100 g ball on a 50 cm string is whirled in a flat circle under my hand, going round at 6 rad/s. What angle does the string make with the vertical? g = 9.8',
    'round-a-horizontal-circle', { m: 0.1, L: 0.5, omega: 6, g: 9.8 }, { find: 'theta', value: r(Math.acos(9.8 / (36 * 0.5)) / D, 2), tol: 0.01 });
  add('child', 'At the fair the swing chairs go round in a circle. If a chair is 2 metres down its chain and the chain leans out at 45 degrees, how fast does it spin round? Gravity is 10, and the chair is 20 kg.',
    'round-a-horizontal-circle', { m: 20, L: 2, theta: 45, g: 10 }, { find: 'omega', value: r(Math.sqrt(10 / (2 * cos(45)))), tol: 0.002 });
  add('esl', 'A particle of mass 0.4 kg is in horizontal circle, it is attach to a string of 0.9 m fix in A, the tension is 6 N. Find the angle of the string with the vertical. Use g = 10.',
    'round-a-horizontal-circle', { m: 0.4, L: 0.9, T: 6, g: 10 }, { find: 'theta', value: r(Math.acos(4 / 6) / D, 2), tol: 0.01 });
  add('teacher', 'Circular motion for Year 13: a 0.25 kg particle on a light string of length 0.6 m fixed at A moves in a horizontal circle of radius 0.36 m below A. g = 9.8. Students find the angle with the vertical, the tension and the angular speed.',
    'round-a-horizontal-circle', { m: 0.25, L: 0.6, r: 0.36, g: 9.8 }, { find: 'omega', value: r(Math.sqrt(9.8 / 0.48)), tol: 0.002 });
  add('distractor', 'A 0.15 kg conker on a 0.4 m string — the 3rd of 12 in the bag — is whirled in a horizontal circle 0.2 m below the hand that holds the string. Using g = 9.8, find its angular speed.',
    'round-a-horizontal-circle', { m: 0.15, L: 0.4, h: 0.2, g: 9.8 }, { find: 'omega', value: r(Math.sqrt(9.8 / 0.2)), tol: 0.002 });
  add('exam', 'AQA. A particle of mass 2 kg is attached to a light inextensible string of length 1.5 m and moves in a horizontal circle with speed 3 m s⁻¹, the string fixed at a point above the centre. Using g = 9.8, find the angle between the string and the vertical.',
    'round-a-horizontal-circle', { m: 2, L: 1.5, v: 3, g: 9.8 }, { find: 'theta', value: r((() => { const c = (-9 + Math.sqrt(81 + 4 * (1.5 * 9.8) ** 2)) / (2 * 1.5 * 9.8); return Math.acos(c) / D; })(), 2), tol: 0.01 });
  add('exam', 'CAIE Further. A particle of mass 0.2 kg on an elastic string of natural length 0.5 m and modulus 16 N, with one end fixed at A, moves in a horizontal circle below A. The string is 0.6 m long while it does so. Find the angle the string makes with the vertical and the angular speed. [Take g = 10.]',
    'round-a-horizontal-circle', { m: 0.2, L: 0.6, l0: 0.5, lam: 16, g: 10 }, { find: 'theta', value: r(Math.acos(2 / (16 * 0.1 / 0.5)) / D, 2), tol: 0.01 });
}

/* ── centre-of-mass: each piece at its own centre; weights in proportion to volume (area for a lamina) ── */
{
  const hemi = (r) => ({ w: 2 / 3 * Math.PI * r ** 3, c: 3 * r / 8 }), cone = (r, h) => ({ w: Math.PI * r * r * h / 3, c: h / 4 }), cyl = (r, h) => ({ w: Math.PI * r * r * h, c: h / 2 });
  const semi = (r) => ({ w: Math.PI * r * r / 2, c: 4 * r / (3 * Math.PI) }), rect = (r, h) => ({ w: 2 * r * h, c: h / 2 });
  const X = (...ps) => { let W = 0, M = 0; for (const [p, s, op] of ps) { const k = op === 'remove' ? -1 : 1; W += k * p.w; M += k * p.w * s * p.c; } return M / W; };
  add('exam', 'Edexcel M3. A toy is made from a uniform solid right circular cone of radius 0.3 m and height 0.8 m joined by its plane face to the plane face of a uniform solid hemisphere of radius 0.3 m, made of the same material. Find the distance of the centre of mass of the toy from the common plane face.',
    'centre-of-mass', { p1shape: 'cone', p1r: 0.3, p1h: 0.8, p1side: 'up', p2shape: 'hemisphere', p2r: 0.3, p2side: 'down' }, { find: 'absX', value: r(Math.abs(X([cone(0.3, 0.8), 1], [hemi(0.3), -1]))), tol: 0.002 });
  add('exam', 'OCR. A uniform solid cylinder of radius 0.2 m and height 0.5 m has a uniform solid hemisphere of radius 0.2 m, of the same material, attached to one of its plane faces. Find the distance of the centre of mass of the combined solid from the common face.',
    'centre-of-mass', { p1shape: 'cylinder', p1r: 0.2, p1h: 0.5, p1side: 'up', p2shape: 'hemisphere', p2r: 0.2, p2side: 'down' }, { find: 'absX', value: r(Math.abs(X([cyl(0.2, 0.5), 1], [hemi(0.2), -1]))), tol: 0.002 });
  add('messy', 'solid hemisphere radius 0.4 with a cone radius 0.4 height 0.3 cut out of it from the flat face, centre of mass from O?',
    'centre-of-mass', { p1shape: 'hemisphere', p1r: 0.4, p1side: 'down', p2shape: 'cone', p2r: 0.4, p2h: 0.3, p2side: 'down', p2op: 'remove' }, { find: 'absX', value: r(Math.abs(X([hemi(0.4), -1], [cone(0.4, 0.3), -1, 'remove']))), tol: 0.002 });
  add('plain', 'I glue a solid wooden cone (radius 5 cm, height 12 cm) flat-face to flat-face onto a solid wooden cylinder (radius 5 cm, height 10 cm). How far from the joint is the balance point?',
    'centre-of-mass', { p1shape: 'cone', p1r: 0.05, p1h: 0.12, p1side: 'up', p2shape: 'cylinder', p2r: 0.05, p2h: 0.1, p2side: 'down' }, { find: 'absX', value: r(Math.abs(X([cone(0.05, 0.12), 1], [cyl(0.05, 0.1), -1])), 4), tol: 0.0002 });
  add('esl', 'A uniform lamina is formed by a semicircle of radius 0.6 m and a rectangle of width 1.2 m and height 0.5 m, joined along the diameter. Find the distance of the centre of mass from the diameter.',
    'centre-of-mass', { p1shape: 'semicircle', p1r: 0.6, p1side: 'up', p2shape: 'rectangle', p2r: 0.6, p2h: 0.5, p2side: 'down' }, { find: 'absX', value: r(Math.abs(X([semi(0.6), 1], [rect(0.6, 0.5), -1]))), tol: 0.002 });
  add('teacher', 'Centre of mass for Year 13 Further: a uniform solid hemisphere of radius 0.5 m has a smaller hemisphere of radius 0.25 m, with the same centre O, removed. Students find the centre of mass of the bowl from O.',
    'centre-of-mass', { p1shape: 'hemisphere', p1r: 0.5, p1side: 'down', p2shape: 'hemisphere', p2r: 0.25, p2side: 'down', p2op: 'remove' }, { find: 'absX', value: r(Math.abs(X([hemi(0.5), -1], [hemi(0.25), -1, 'remove']))), tol: 0.002 });
  add('distractor', 'A designer lamp base (price £85, 3 colours) is a uniform solid cylinder of radius 0.1 m and height 0.3 m, with a uniform solid cone of radius 0.1 m and height 0.2 m on top. The lamp is 1.4 m tall overall. Find the distance of the centre of mass of the base from the joint.',
    'centre-of-mass', { p1shape: 'cylinder', p1r: 0.1, p1h: 0.3, p1side: 'down', p2shape: 'cone', p2r: 0.1, p2h: 0.2, p2side: 'up' }, { find: 'absX', value: r(Math.abs(X([cyl(0.1, 0.3), -1], [cone(0.1, 0.2), 1])), 4), tol: 0.0005 });
  add('exam', 'AQA. A uniform rectangular lamina of width 0.8 m and height 0.6 m has a semicircle of radius 0.3 m removed, the diameter of the semicircle lying along one 0.8 m edge with its centre O at the midpoint of that edge. Find the distance of the centre of mass of the remaining lamina from that edge.',
    'centre-of-mass', { p1shape: 'rectangle', p1r: 0.4, p1h: 0.6, p1side: 'up', p2shape: 'semicircle', p2r: 0.3, p2side: 'up', p2op: 'remove' }, { find: 'absX', value: r(Math.abs(X([rect(0.4, 0.6), 1], [semi(0.3), 1, 'remove']))), tol: 0.002 });
  add('child', 'I made a rocket out of clay: a cone 4 centimetres wide at the bottom... radius 2 cm, 6 cm tall, stuck on top of a cylinder of radius 2 cm and 8 cm tall. Where does it balance, measured from where they join?',
    'centre-of-mass', { p1shape: 'cone', p1r: 0.02, p1h: 0.06, p1side: 'up', p2shape: 'cylinder', p2r: 0.02, p2h: 0.08, p2side: 'down' }, { find: 'absX', value: r(Math.abs(X([cone(0.02, 0.06), 1], [cyl(0.02, 0.08), -1])), 5), tol: 0.00005 });
  add('exam', 'CAIE. A uniform solid cone of base radius 0.6 m and height 1.2 m has a cone of the same base radius and height 0.4 m removed from its base, the two sharing the same axis and base. Find the distance of the centre of mass of the remaining solid from the base.',
    'centre-of-mass', { p1shape: 'cone', p1r: 0.6, p1h: 1.2, p1side: 'up', p2shape: 'cone', p2r: 0.6, p2h: 0.4, p2side: 'up', p2op: 'remove' }, { find: 'absX', value: r(Math.abs(X([cone(0.6, 1.2), 1], [cone(0.6, 0.4), 1, 'remove']))), tol: 0.002 });
}

/* ── force-that-changes: m v dv/dx = F(x) (+ mg sin α down a smooth slope), integrated in x ── */
{
  // F = c0 + c1 x + c2 x² + B e^(−k x); ∫₀ˣ F
  const I = ({ c0 = 0, c1 = 0, c2 = 0, B = 0, kk = 1 }, x) => c0 * x + c1 * x * x / 2 + c2 * x ** 3 / 3 + (B ? B * (1 - Math.exp(-kk * x)) / kk : 0);
  const v = (m, F, u0, x, slope = 0) => Math.sqrt(u0 * u0 + 2 * (I(F, x) + slope * x) / m);
  add('exam', 'Edexcel M3. A particle P of mass 2 kg moves along the positive x-axis under a single force (10 − 4x) N in the direction of x increasing. P passes O with speed 1 m s⁻¹. Find the speed of P when x = 2.',
    'force-that-changes', { m: 2, c0: 10, c1: -4, u0: 1, xAsk: 2 }, { find: 'vAsk', value: r(v(2, { c0: 10, c1: -4 }, 1, 2)), tol: 0.002 });
  add('exam', 'OCR. A particle of mass 0.5 kg is released from rest at O on a smooth plane inclined at 30° to the horizontal. As it moves down the plane, a resistance of magnitude 1.5e⁻ˣ N acts on it, where x m is its distance from O. Take g = 9.8. Find its speed when x = 1.',
    'force-that-changes', { m: 0.5, alpha: 30, B: -1.5, kk: 1, u0: 0, xAsk: 1, g: 9.8 }, { find: 'vAsk', value: r(v(0.5, { B: -1.5, kk: 1 }, 0, 1, 0.5 * 9.8 * 0.5)), tol: 0.002 });
  add('messy', 'particle 3kg on smooth floor force 6 + 2x newtons pushing it, starts at rest at O, speed when x = 3',
    'force-that-changes', { m: 3, c0: 6, c1: 2, u0: 0, xAsk: 3 }, { find: 'vAsk', value: r(v(3, { c0: 6, c1: 2 }, 0, 3)), tol: 0.002 });
  add('plain', 'A 4 kg cart rolls along a level floor at 5 m/s as it passes O, and a resistance of 2x² newtons (x metres past O) slows it down. How fast is it going 3 m past O?',
    'force-that-changes', { m: 4, c2: -2, u0: 5, xAsk: 3 }, { find: 'vAsk', value: r(v(4, { c2: -2 }, 5, 3)), tol: 0.002 });
  add('esl', 'A particle of mass 1 kg is moving on a straight line, the force on it is 8e^(−2x) N in direction of motion. At x = 0 its speed is 2 m/s. Find the speed when x = 0.5.',
    'force-that-changes', { m: 1, B: 8, kk: 2, u0: 2, xAsk: 0.5 }, { find: 'vAsk', value: r(v(1, { B: 8, kk: 2 }, 2, 0.5)), tol: 0.002 });
  add('teacher', 'Variable force task for Year 13 Further: a 0.8 kg particle slides from rest at O down a smooth slope at 20°, held back by a force 0.5x N, x the distance from O. g = 9.8. Students find its speed 2 m down the slope.',
    'force-that-changes', { m: 0.8, alpha: 20, c1: -0.5, u0: 0, xAsk: 2, g: 9.8 }, { find: 'vAsk', value: r(v(0.8, { c1: -0.5 }, 0, 2, 0.8 * 9.8 * sin(20))), tol: 0.002 });
  add('distractor', 'In experiment 4 (run at 14:30) a 0.25 kg glider on a 2 m air track passes O at 0.6 m/s and is pushed on by a force of (0.3 − 0.1x) N, where x m is its distance from O. Find its speed when x = 1.5.',
    'force-that-changes', { m: 0.25, c0: 0.3, c1: -0.1, u0: 0.6, xAsk: 1.5 }, { find: 'vAsk', value: r(v(0.25, { c0: 0.3, c1: -0.1 }, 0.6, 1.5)), tol: 0.002 });
  add('exam', 'AQA Further. A particle of mass 0.6 kg moves in a straight line on a smooth horizontal surface. A force of (4 − 3x²) N acts on it in the direction of motion, x being its displacement from O. It passes O at 2 m s⁻¹. Find its speed when x = 1.',
    'force-that-changes', { m: 0.6, c0: 4, c2: -3, u0: 2, xAsk: 1 }, { find: 'vAsk', value: r(v(0.6, { c0: 4, c2: -3 }, 2, 1)), tol: 0.002 });
  add('child', 'My magnet toy car is 1 kg and starts still. The magnet pushes it with 3 newtons at the start, but the push gets weaker by 1 newton for every metre it goes. How fast is it after 2 metres?',
    'force-that-changes', { m: 1, c0: 3, c1: -1, u0: 0, xAsk: 2 }, { find: 'vAsk', value: r(v(1, { c0: 3, c1: -1 }, 0, 2)), tol: 0.002 });
  add('exam', 'CAIE Further. A particle P of mass 0.4 kg is released from rest at O on a smooth plane inclined at 30°. When P is x m down the plane a force of 2x N acts on P up the plane. Find the speed of P when x = 0.5. [Take g = 10.]',
    'force-that-changes', { m: 0.4, alpha: 30, c1: -2, u0: 0, xAsk: 0.5, g: 10 }, { find: 'vAsk', value: r(v(0.4, { c1: -2 }, 0, 0.5, 0.4 * 10 * 0.5)), tol: 0.002 });
}

/* ── passed-at-x: both trapezia have the area XY; the later stopper sets the time ── */
{
  const pass = (uA, uB, hB, line) => { const tB = 2 * (line - uB * hB) / uB, Ts = hB + tB; return { T: (line - 0.5 * uA * Ts) / (0.5 * uA), Ts }; };
  add('exam', 'Edexcel. Two trains M and N run on parallel tracks. At time t = 0 train M, at 30 m s⁻¹, overtakes train N, at 20 m s⁻¹, beside a point X. Train N keeps its speed for 40 s, then decelerates uniformly to rest beside a point Y. Train M keeps its speed for T s, then decelerates uniformly to rest beside Y at the same instant as N. XY = 1000 m. (a) Sketch both speed–time graphs. (b) Find T.',
    'passed-at-x', { 'A.u': 30, 'A.ends': 'line', 'B.u': 20, 'B.hold': 40, 'B.ends': 'line', find: 'A.hold', line: 1000, where: 'rail' }, { find: 'found.value', value: r(pass(30, 20, 40, 1000).T), tol: 0.002 });
  add('messy', 'train A 35 m/s passes train B doing 25 at point X, B holds 30 s then brakes, A holds T s then brakes, both stop at Y together XY 1200m find T',
    'passed-at-x', { 'A.u': 35, 'A.ends': 'line', 'B.u': 25, 'B.hold': 30, 'B.ends': 'line', find: 'A.hold', line: 1200, where: 'rail' }, { find: 'found.value', value: r(pass(35, 25, 30, 1200).T), tol: 0.002 });
  add('plain', 'On the motorway a car doing 30 m/s passes a lorry doing 20 m/s at a bridge. The lorry keeps going for 20 s then brakes steadily to a stop; the car keeps its speed for a while then brakes too, and they both stop next to the same lay-by 600 m from the bridge at the same moment. How long did the car keep its speed?',
    'passed-at-x', { 'A.u': 30, 'A.ends': 'line', 'A.fig': 'car', 'B.u': 20, 'B.hold': 20, 'B.ends': 'line', 'B.fig': 'lorry', find: 'A.hold', line: 600 }, { find: 'found.value', value: r(pass(30, 20, 20, 600).T), tol: 0.002 });
  add('esl', 'Two trains on parallel rails: train P with 40 m/s pass train Q with 30 m/s at the point X. Q keep constant speed 20 s and then it decelerate uniform until stop at Y. P keep its speed T seconds and decelerate also, they stop in Y in same moment. XY = 900 m. Calculate T and the total time.',
    'passed-at-x', { 'A.u': 40, 'A.ends': 'line', 'B.u': 30, 'B.hold': 20, 'B.ends': 'line', find: 'A.hold', line: 900, where: 'rail' }, { find: 'f.tMax', value: r(pass(40, 30, 20, 900).Ts), tol: 0.002 });
  add('teacher', 'Speed–time graph task for Year 12: express train at 35 m/s overtakes a slow train at 25 m/s at signal X. The slow train holds its speed for 60 s then brakes uniformly to rest at station Y; the express holds 35 m/s for T s then brakes uniformly, stopping beside Y at the same instant. XY = 2000 m. Find T.',
    'passed-at-x', { 'A.u': 35, 'A.ends': 'line', 'B.u': 25, 'B.hold': 60, 'B.ends': 'line', find: 'A.hold', line: 2000, where: 'rail' }, { find: 'found.value', value: r(pass(35, 25, 60, 2000).T), tol: 0.002 });
  add('distractor', 'The 08:15 service (8 carriages) passes the 07:50 stopping train beside milepost X. The 08:15 is doing 30 m/s and the stopping train 24 m/s. The stopping train holds its speed for 25 s and then brakes uniformly to rest at Y; the 08:15 holds its speed for T s and then brakes uniformly to rest at Y at the same moment. XY is 960 m. Find T.',
    'passed-at-x', { 'A.u': 30, 'A.ends': 'line', 'B.u': 24, 'B.hold': 25, 'B.ends': 'line', find: 'A.hold', line: 960, where: 'rail' }, { find: 'found.value', value: r(pass(30, 24, 25, 960).T), tol: 0.002 });
  add('exam', 'OCR. Two cars A and B are travelling along parallel lanes. At the instant A, moving at 20 m s⁻¹, passes B, moving at 15 m s⁻¹, they are beside a point P. B continues at constant speed for 12 s and then decelerates uniformly, coming to rest at Q. A continues at constant speed for T s and then decelerates uniformly, coming to rest at Q at the same time as B. PQ = 270 m. Find T.',
    'passed-at-x', { 'A.u': 20, 'A.ends': 'line', 'B.u': 15, 'B.hold': 12, 'B.ends': 'line', find: 'A.hold', line: 270 }, { find: 'found.value', value: r(pass(20, 15, 12, 270).T), tol: 0.002 });
  add('child', 'My two toy trains are on side-by-side tracks. The red one goes 3 metres a second and passes the blue one going 2 metres a second at the tunnel. The blue one keeps going for 4 seconds and then slows down and stops at the station 12 metres away. The red one stops there at the same time. How long did the red one keep its speed?',
    'passed-at-x', { 'A.u': 3, 'A.ends': 'line', 'B.u': 2, 'B.hold': 4, 'B.ends': 'line', find: 'A.hold', line: 12, where: 'rail' }, { find: 'found.value', value: r(pass(3, 2, 4, 12).T), tol: 0.002 });
  add('exam', 'AQA. Two trains travel on parallel straight tracks. Train A, at 32 m s⁻¹, passes train B, at 24 m s⁻¹, at a signal S. Train B maintains its speed for 30 s, then decelerates uniformly to rest at a station Z. Train A maintains its speed for a time T, then decelerates uniformly and stops at Z at the same instant as B. SZ = 1080 m. Find the time from S to Z, and the value of T.',
    'passed-at-x', { 'A.u': 32, 'A.ends': 'line', 'B.u': 24, 'B.hold': 30, 'B.ends': 'line', find: 'A.hold', line: 1080, where: 'rail' }, { find: 'f.tMax', value: r(pass(32, 24, 30, 1080).Ts), tol: 0.002 });
  add('exam', 'CAIE. Particles P and Q move along parallel straight lines. P, at 18 m s⁻¹, passes Q, at 12 m s⁻¹, beside a point A at time t = 0. Q moves at constant speed for 15 s and then decelerates uniformly to rest beside B. P moves at constant speed for T s and then decelerates uniformly to rest beside B at the same time as Q. AB = 252 m. Find T.',
    'passed-at-x', { 'A.u': 18, 'A.ends': 'line', 'B.u': 12, 'B.hold': 15, 'B.ends': 'line', find: 'A.hold', line: 252 }, { find: 'found.value', value: r(pass(18, 12, 15, 252).T), tol: 0.002 });
}

/* ── last-stretch: the last p metres, with V unknown ── */
{
  add('exam', 'Edexcel. A stone is released from rest at the top of a tower and falls freely. It passes a point 25 m above the ground with speed (V − 8) m s⁻¹ and reaches the ground with speed V m s⁻¹. Take g = 9.8. (a) Find V. (b) Find the height of the tower.',
    'last-stretch', { look: 'tower', p: 25, dv: 8, g: 9.8 }, { find: 'V', value: r((2 * 9.8 * 25 + 64) / 16), tol: 0.002 });
  add('messy', 'stone dropped off cliff, the last 20 m takes 1 second, how high is the cliff g 9.8',
    'last-stretch', { look: 'cliff', p: 20, tau: 1, g: 9.8 }, { find: 'H', value: r(((20 + 4.9) / 1) ** 2 / 19.6), tol: 0.002 });
  add('plain', 'A conker falls from rest out of a tall tree. It takes 0.5 s to fall the last 6 m. How fast does it hit the ground? g = 9.81',
    'last-stretch', { look: 'tower', p: 6, tau: 0.5, g: 9.81 }, { find: 'V', value: r((6 + 0.5 * 9.81 * 0.25) / 0.5), tol: 0.002 });
  add('esl', 'A ball fall freely from rest. It pass a point at 40 m above the ground and there its speed is 3/4 of the speed it hit the ground. Find the height where it was released. g = 10',
    'last-stretch', { look: 'tower', p: 40, k: '4/3', g: 10 }, { find: 'H', value: r(800 / (1 - 9 / 16) / 20), tol: 0.002 });
  add('teacher', 'Falling bodies for Year 12: a stone dropped from rest from a cliff falls the last 30 m in 1.2 s. g = 9.8. They find the speed at the bottom, the height of the cliff and the total time.',
    'last-stretch', { look: 'cliff', p: 30, tau: 1.2, g: 9.8 }, { find: 'tG', value: r(((30 + 4.9 * 1.44) / 1.2) / 9.8), tol: 0.002 });
  add('child', 'I dropped a pebble down from the top of the climbing tower. It went the last 5 metres in half a second. How high is the tower? Gravity is 10.',
    'last-stretch', { look: 'tower', p: 5, tau: 0.5, g: 10 }, { find: 'H', value: r(((5 + 1.25) / 0.5) ** 2 / 20), tol: 0.002 });
  add('distractor', 'A 2 kg stone (one of 15 collected on a 3-hour walk) is released from rest at the top of a cliff. It passes a ledge 45 m above the beach with speed (V − 15) m/s and hits the beach at V m/s. Taking g = 10, find V and the height of the cliff.',
    'last-stretch', { look: 'cliff', p: 45, dv: 15, g: 10 }, { find: 'H', value: r(((900 + 225) / 30) ** 2 / 20), tol: 0.002 });
  add('exam', 'OCR. A particle is projected vertically downwards with speed 5 m s⁻¹ from the top of a tower. It passes a point 21 m above the ground with speed (V − 7) m s⁻¹ and hits the ground with speed V m s⁻¹. Take g = 9.8. Find the height of the tower.',
    'last-stretch', { look: 'tower', p: 21, dv: 7, u: 5, g: 9.8 }, { find: 'H', value: r((((2 * 9.8 * 21 + 49) / 14) ** 2 - 25) / 19.6), tol: 0.002 });
  add('exam', 'AQA. A ball is dropped from rest from a height H metres. In the last 0.4 seconds of its fall it travels 10 metres. Using g = 9.8, find the time it takes to fall to the ground, and H.',
    'last-stretch', { look: 'tower', p: 10, tau: 0.4, g: 9.8 }, { find: 'tG', value: r(((10 + 4.9 * 0.16) / 0.4) / 9.8), tol: 0.002 });
  add('exam', 'CAIE. A particle falls freely from rest. It passes a point 60 m above the ground with speed half the speed with which it reaches the ground. Find the speed with which it reaches the ground. [Take g = 10.]',
    'last-stretch', { look: 'cliff', p: 60, k: 2, g: 10 }, { find: 'V', value: r(Math.sqrt(1200 / 0.75)), tol: 0.002 });
}

/* ── change-of-course: positions in i and j, times on the 24-hour clock ── */
{
  add('exam', 'Edexcel. [i and j are unit vectors due east and due north; distances in km.] At 0900 a ship is at the point with position vector (2i + 3j) km, moving with constant velocity (4i + 3j) km h⁻¹. (a) Find its speed and the bearing on which it moves. (b) On this course it would reach a rock R at 1100. Find the position vector of R. At 1000 it turns and moves due east at 8 km h⁻¹. (c) Find the time when it is due south of R. (d) Find its distance from R at 1100.',
    'change-of-course', { units: 'km', t0: 900, 'r0.x': 2, 'r0.y': 3, 'v1.x': 4, 'v1.y': 3, tHit: 1100, tc: 1000, sp2: 8, dir2: 'E', due: 'S', T: 1100 }, { find: 'answers.at.dist', value: 5 });
  // 1200 at (−5, 10), v (3, −4): speed 5 on 143.13°; rock at 1400 (1, 2); 1300 at (−2, 6), then due east 6: x = −2 + 6t = 1 → t = 0.5, 1330
  add('messy', 'boat at noon at -5i+10j km velocity 3i-4j km/h, would hit rock at 1400, at 1300 it turns due east at 6 km/h, when is it due north of rock',
    'change-of-course', { units: 'km', t0: 1200, 'r0.x': -5, 'r0.y': 10, 'v1.x': 3, 'v1.y': -4, tHit: 1400, tc: 1300, sp2: 6, dir2: 'E', due: 'N' }, { find: 'answers.due.hhmm', value: 1330 });
  add('plain', 'A yacht at 08:00 is at 6i + 1j km and sails at (−2i + 5j) km/h. A buoy is at 0i + 16j km. At 09:00 it changes to sailing due west at 4 km/h. At what time is it due south of the buoy?',
    'change-of-course', { units: 'km', t0: 800, 'r0.x': 6, 'r0.y': 1, 'v1.x': -2, 'v1.y': 5, 'R.x': 0, 'R.y': 16, tc: 900, sp2: 4, dir2: 'W', due: 'S' }, { find: 'answers.due.hhmm', value: 1000 });
  add('esl', 'A ship is in the position (10i + 2j) km at time 1400 and move with velocity (−3i + 4j) km/h. Find the speed and the bearing of the ship.',
    'change-of-course', { units: 'km', t0: 1400, 'r0.x': 10, 'r0.y': 2, 'v1.x': -3, 'v1.y': 4 }, { find: 'heads.0.br', value: r(360 - Math.atan2(3, 4) / D, 2), tol: 0.01 });
  // 1000 at (0, 0), v (6, 8); rock at 1200 = (12, 16); 1100 at (6, 8), then due north 10: y = 8 + 10t = 16 → t = 0.8, 1148; at 1200 (6, 18): from rock (−6, 2) → √40
  add('teacher', 'Vectors-and-time question for Year 12: at 1000 a ferry leaves port O with velocity (6i + 8j) km/h; on that course it would hit a sandbank at 1200. At 1100 it turns due north at 10 km/h. Students find the sandbank’s position, when the ferry is due west of it, and how far from it the ferry is at 1200.',
    'change-of-course', { units: 'km', t0: 1000, 'r0.x': 0, 'r0.y': 0, 'v1.x': 6, 'v1.y': 8, tHit: 1200, tc: 1100, sp2: 10, dir2: 'N', due: 'W', T: 1200 }, { find: 'answers.at.dist', value: r(Math.sqrt(40)), tol: 0.002 });
  add('distractor', 'A 40 m fishing boat with a crew of 6 is at (3i − 4j) km at 0600, moving at (5i + 12j) km/h; the harbour master records it on channel 16. Find its speed and the bearing on which it moves.',
    'change-of-course', { units: 'km', t0: 600, 'r0.x': 3, 'r0.y': -4, 'v1.x': 5, 'v1.y': 12 }, { find: 'heads.0.sp', value: 13 });
  // t from 0 (hours): r0 (1, 1), v (2, 2); rock at t = 3: (7, 7); at t = 2 (5, 5) turns due east at 3: y stays 5 — due south of rock when x = 7: t = 2 + 2/3
  add('exam', 'OCR. At time t = 0 a boat is at (i + j) km and moves with velocity (2i + 2j) km h⁻¹. If it kept this course it would reach a rock at t = 3. At t = 2 it changes course to move due east at 3 km h⁻¹. Find the value of t when the boat is due south of the rock.',
    'change-of-course', { units: 'km', 'r0.x': 1, 'r0.y': 1, 'v1.x': 2, 'v1.y': 2, tHit: 3, tc: 2, sp2: 3, dir2: 'E', due: 'S' }, { find: 'answers.due.t', value: r(2 + 2 / 3, 4), tol: 0.001 });
  add('exam', 'AQA. A ship sets off at 1300 from the point with position vector (−4i + 6j) km, with velocity (8i − 6j) km h⁻¹. Find the speed of the ship and the bearing on which it travels.',
    'change-of-course', { units: 'km', t0: 1300, 'r0.x': -4, 'r0.y': 6, 'v1.x': 8, 'v1.y': -6 }, { find: 'heads.0.br', value: r(180 - Math.atan2(8, 6) / D, 2), tol: 0.01 });
  // 0700 at (4, −2), v (−1, 2); rock at 0900 (2, 2); 0800 at (3, 0), turns due west at 2: x = 3 − 2t = 2 → t = 0.5, 0830; at 0900 (1, 0): from rock (−1, −2) → √5
  add('exam', 'CAIE. At 0700 a ship P is at (4i − 2j) km, moving with velocity (−i + 2j) km h⁻¹, on course for a rock which it would reach at 0900. At 0800 P turns and moves due west at 2 km h⁻¹. Find the time at which P is due south of the rock, and the distance of P from the rock at 0900.',
    'change-of-course', { units: 'km', t0: 700, 'r0.x': 4, 'r0.y': -2, 'v1.x': -1, 'v1.y': 2, tHit: 900, tc: 800, sp2: 2, dir2: 'W', due: 'S', T: 900 }, { find: 'answers.at.dist', value: r(Math.sqrt(5)), tol: 0.002 });
  add('child', 'In my pirate game my ship starts at (1i + 1j) km at 1500 and moves (3i + 4j) km every hour. How fast is it going, and which way is it heading?',
    'change-of-course', { units: 'km', t0: 1500, 'r0.x': 1, 'r0.y': 1, 'v1.x': 3, 'v1.y': 4 }, { find: 'heads.0.sp', value: 5 });
}

/* ── slope-and-drop: Q's fall equals P's run times sin θ, sin θ = a/g ── */
{
  const meetT = (u, a, w, g) => { const s = a / g; return (u * s - w) / (0.5 * g - 0.5 * a * s); };
  add('exam', 'Edexcel. A particle P is projected down a line of greatest slope of a smooth plane from a point X with speed 4 m s⁻¹; it accelerates at 4.9 m s⁻². At the same instant a particle Q is released from rest at a point Y, level with X, and falls vertically. P and Q collide on the slope directly below Y. Take g = 9.8. (a) Find the angle of the slope. (b) Find the time until they collide.',
    'slope-and-drop', { u: 4, a: 4.9, g: 9.8 }, { find: 'T', value: r(meetT(4, 4.9, 0, 9.8), 4), tol: 0.0005 });
  add('messy', 'P goes down smooth slope at 40 deg starting 2 m/s, Q thrown straight down at 1 m/s from Y level with P start, they hit on the slope under Y, when? g 9.8',
    'slope-and-drop', { u: 2, theta: 40, w: 1, g: 9.8 }, { find: 'T', value: r(meetT(2, 9.8 * sin(40), 1, 9.8), 4), tol: 0.0005 });
  add('plain', 'One ball rolls down a smooth ramp at 30° starting at 6 m/s; at the same moment another is dropped from a point level with where the first started, out over the ramp. They meet on the ramp right below the drop point. How long does that take? g = 9.8',
    'slope-and-drop', { u: 6, theta: 30, g: 9.8 }, { find: 'T', value: r(meetT(6, 4.9, 0, 9.8), 4), tol: 0.0005 });
  add('esl', 'Particle P is sent down a smooth inclined plane from X with speed 3 m/s and acceleration 6 m/s². In same moment particle Q is let go from rest from Y, at the same level as X. They collide on the plane under Y. Find the angle of the plane and the time. g = 10',
    'slope-and-drop', { u: 3, a: 6, g: 10 }, { find: 'theta', value: r(Math.asin(0.6) / D, 2), tol: 0.01 });
  add('teacher', 'Hard projectile/slope question for Year 13: P is projected down a smooth slope at 25° from X with speed 5 m/s; Q is projected vertically downwards at 0.5 m/s from Y, level with X, at the same instant; they collide on the slope below Y. g = 9.8. Find when.',
    'slope-and-drop', { u: 5, theta: 25, w: 0.5, g: 9.8 }, { find: 'T', value: r(meetT(5, 9.8 * sin(25), 0.5, 9.8), 4), tol: 0.0005 });
  add('child', 'I push my marble down the smooth slide at 2 metres a second and the slide makes it go faster by 5 metres a second every second. My friend drops her marble from the same height as where mine started, over the slide. They crash on the slide under her hand! When? Gravity is 10.',
    'slope-and-drop', { u: 2, a: 5, g: 10 }, { find: 'T', value: r(meetT(2, 5, 0, 10), 4), tol: 0.0005 });
  add('distractor', 'In a 3-part question worth 9 marks: a 0.2 kg particle P is projected from X down a smooth slope inclined at 35° with speed 4.5 m s⁻¹, and a 0.3 kg particle Q is released from rest at Y, level with X, at the same instant. They collide on the slope vertically below Y. Taking g = 9.8, find the time to the collision.',
    'slope-and-drop', { u: 4.5, theta: 35, g: 9.8 }, { find: 'T', value: r(meetT(4.5, 9.8 * sin(35), 0, 9.8), 4), tol: 0.0005 });
  add('exam', 'OCR. Particle A slides from X down a smooth plane inclined at 45°, starting with speed 3 m s⁻¹. At the same moment particle B is released from rest at Y, which is at the same level as X. They collide at a point of the plane vertically below Y. Take g = 9.8. Find the time from release to collision.',
    'slope-and-drop', { u: 3, theta: 45, g: 9.8 }, { find: 'T', value: r(meetT(3, 9.8 * sin(45), 0, 9.8), 4), tol: 0.0005 });
  add('exam', 'AQA. A particle P moves down a smooth slope from point X, with initial speed 2.45 m s⁻¹ and acceleration 2.45 m s⁻². At the same instant particle Q is released from rest at Y, level with X, and they collide on the slope directly below Y. Using g = 9.8, find the angle of the slope and show that the collision happens after about 0.29 s.',
    'slope-and-drop', { u: 2.45, a: 2.45, g: 9.8 }, { find: 'T', value: r(meetT(2.45, 2.45, 0, 9.8), 4), tol: 0.0005 });
  add('exam', 'CAIE. A particle P is projected with speed 6 m s⁻¹ down a line of greatest slope of a smooth plane inclined at 20° from X. Simultaneously Q is projected vertically downwards with speed 1 m s⁻¹ from Y, at the same horizontal level as X. They collide on the plane vertically below Y. Find the time taken. [Take g = 10.]',
    'slope-and-drop', { u: 6, theta: 20, w: 1, g: 10 }, { find: 'T', value: r(meetT(6, 10 * sin(20), 1, 10), 4), tol: 0.0005 });
}

/* ── one-bicycle: they set off together and arrive together ── */
{
  const bike = (ar, art, aw, bw, br) => { const D1 = ar * art, tb = D1 / bw, T = (br * tb - aw * art) / (br - aw); return { T, J: D1 + aw * (T - art) }; };
  add('exam', 'MEI. Ann and Ben set off together along a road with one bicycle. Ann cycles at 18 km h⁻¹ for 30 minutes, leaves the bicycle and walks on at 6 km h⁻¹. Ben walks at 5 km h⁻¹ until he reaches the bicycle, then cycles at 12 km h⁻¹. They arrive at the same time. (a) How long does Ben walk? (b) Find the time the journey takes and its length.',
    'one-bicycle', { 'A.ride': 18, 'A.rideT': 0.5, 'A.walk': 6, 'B.walk': 5, 'B.ride': 12 }, { find: 'T', value: r(bike(18, 0.5, 6, 5, 12).T), tol: 0.002 });
  add('messy', 'two friends one bike, A rides 16 kmh for 1 hr then walks 4 kmh, B walks 5 kmh then rides bike at 20, they get there same time, how far is it',
    'one-bicycle', { 'A.ride': 16, 'A.rideT': 1, 'A.walk': 4, 'B.walk': 5, 'B.ride': 20 }, { find: 'J', value: r(bike(16, 1, 4, 5, 20).J), tol: 0.002 });
  add('plain', 'Two of us share one bike for a trip. I cycle at 20 km/h for 45 minutes, leave the bike by the road and walk the rest at 5 km/h. My friend walks at 6 km/h until she finds the bike, then rides at 15 km/h. We arrive together. How long does the trip take?',
    'one-bicycle', { 'A.ride': 20, 'A.rideT': 0.75, 'A.walk': 5, 'B.walk': 6, 'B.ride': 15 }, { find: 'T', value: r(bike(20, 0.75, 5, 6, 15).T), tol: 0.002 });
  add('esl', 'Two brothers must go to the village with only one bicycle. The first go with bicycle at 15 km/h during 2 hours, he leave the bicycle and continue walking at 5 km/h. The second walk at 4 km/h, take the bicycle and go at 15 km/h. They arrive in the same moment. Find the time of the journey.',
    'one-bicycle', { 'A.ride': 15, 'A.rideT': 2, 'A.walk': 5, 'B.walk': 4, 'B.ride': 15 }, { find: 'T', value: r(bike(15, 2, 5, 4, 15).T), tol: 0.002 });
  add('teacher', 'A puzzle for my Year 12s: A cycles 12 km at 24 km/h, leaves the bike and walks at 6 km/h; B walks at 4 km/h to the bike and then cycles at 16 km/h; they set off and arrive together. Find the total time and the distance.',
    'one-bicycle', { 'A.ride': 24, 'A.rideD': 12, 'A.walk': 6, 'B.walk': 4, 'B.ride': 16 }, { find: 'J', value: r(bike(24, 0.5, 6, 4, 16).J), tol: 0.002 });
  add('child', 'Me and my big sister have one scooter... I mean bike. She rides it at 10 km an hour for 1 hour and leaves it for me, then she walks at 4 km an hour. I walk at 2 km an hour to the bike and then ride at 10 km an hour. We get to Grandma’s at the same time. How long did it take?',
    'one-bicycle', { 'A.ride': 10, 'A.rideT': 1, 'A.walk': 4, 'B.walk': 2, 'B.ride': 10 }, { find: 'T', value: r(bike(10, 1, 4, 2, 10).T), tol: 0.002 });
  add('distractor', 'On a 2-day walking holiday costing £180, Priya and Tom share one hired bicycle (hire £12). Priya cycles at 18 km/h for 40 minutes, then leaves the bike and walks at 6 km/h. Tom walks at 4.5 km/h to the bike and cycles on at 13.5 km/h. They arrive at the hostel together. Find the total time.',
    'one-bicycle', { 'A.ride': 18, 'A.rideT': 2 / 3, 'A.walk': 6, 'B.walk': 4.5, 'B.ride': 13.5 }, { find: 'T', value: r(bike(18, 2 / 3, 6, 4.5, 13.5).T), tol: 0.002 });
  add('exam', 'OCR MEI. A and B set out at the same time along a road. A cycles for 1.5 hours at 12 km h⁻¹, leaves the bicycle and walks at 5 km h⁻¹. B walks at 6 km h⁻¹ to the bicycle and then cycles at 18 km h⁻¹. They arrive together. Find how long B walks, and the total time.',
    'one-bicycle', { 'A.ride': 12, 'A.rideT': 1.5, 'A.walk': 5, 'B.walk': 6, 'B.ride': 18 }, { find: 'T', value: r(bike(12, 1.5, 5, 6, 18).T), tol: 0.002 });
  add('exam', 'AQA. Two friends travel along the same road with a single bicycle. The first cycles at 20 km h⁻¹ for 15 km, leaves the bicycle and walks at 5 km h⁻¹. The second walks at 4 km h⁻¹ to the bicycle and then cycles at 16 km h⁻¹. They arrive at the same time. Find how far each travels.',
    'one-bicycle', { 'A.ride': 20, 'A.rideD': 15, 'A.walk': 5, 'B.walk': 4, 'B.ride': 16 }, { find: 'J', value: r(bike(20, 0.75, 5, 4, 16).J), tol: 0.002 });
  add('exam', 'WJEC. P and Q set off together. P cycles at 25 km h⁻¹ for 24 minutes, then leaves the bicycle and walks at 5 km h⁻¹. Q walks at 5 km h⁻¹ until reaching the bicycle and then cycles at 20 km h⁻¹. They finish at the same time. Find the total time taken.',
    'one-bicycle', { 'A.ride': 25, 'A.rideT': 0.4, 'A.walk': 5, 'B.walk': 5, 'B.ride': 20 }, { find: 'T', value: r(bike(25, 0.4, 5, 5, 20).T), tol: 0.002 });
}

for (const x of rows) console.log(JSON.stringify(x));
