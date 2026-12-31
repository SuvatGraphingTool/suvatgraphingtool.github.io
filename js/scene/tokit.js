// tokit.js — a sketch the app already has a moving stage for, handed to it.
//
// Ask Suvat answers a pulley, a collision or a car at full power with a sketch:
// its laws solved together, drawn flat (js/scene/sketch.js, js/render/sketch2d.js).
// The app has a kit for each of these (js/kits/), its own engine in js/core/,
// that moves them, in 3D, with their graphs. This reads the sketch's own numbers
// into that kit's boxes, as a Past-paper library scenario takes them
// (applyLibrary in js/app.js), so the question is seen moving.
//
// Nothing is worked out here (rule 4): the numbers are the sketch's, as given or
// as its laws found them, and the kit's engine runs the motion from them. Where
// the kit cannot take the question (the sketch is something else, or the kit's
// engine will not run it), there is no hand-over and the sketch stands.

const fin = (x) => typeof x === 'number' && isFinite(x);

/** the sketch's value of sym (of one thing, or of any), given or found */
function valueOf(res, sym, of) {
  const vs = (res.values || []).filter((v) => v.sym === sym && fin(v.value));
  const hit = of == null ? vs[0] : vs.find((v) => v.of === of) || null;
  return hit ? hit.value : undefined;
}
const words = (t) => `${t?.id || ''} ${t?.is || ''} ${t?.on || ''}`.toLowerCase();
const gOf = (res) => { const g = valueOf(res, 'g'); return [9.8, 9.81, 10].includes(g) ? g : 9.8; };

/** two particles joined over a pulley: one hangs, the other hangs or lies on a table or a slope */
function pulley(res) {
  if (res.setup === 'pulley_time') return null;   // (how far in so long: its own stage, a mark where each began)
  const things = res.things || [];
  if (!/pulley|string|hang|atwood|connected/.test(things.map(words).join(' ')) && !/pulley/.test(res.text || '')) return null;
  const ps = things.filter((t) => fin(valueOf(res, 'm', t.id)));
  if (ps.length !== 2 || !fin(valueOf(res, 'T'))) return null;
  const plane = (t) => (/slope|incline|plane|wedge|ramp/.test(words(t)) ? (fin(+t.angle) ? +t.angle : valueOf(res, 'theta') ?? valueOf(res, 'alpha')) : /table|floor|bench|horizontal|surface/.test(words(t)) ? 0 : undefined);
  const [A, B] = ps;
  const boxes = { mA: valueOf(res, 'm', A.id), mB: valueOf(res, 'm', B.id), g: gOf(res) };
  const aA = plane(A), aB = plane(B);
  if (fin(aA)) boxes.alphaA = aA;
  if (fin(aB)) boxes.alphaB = aB;
  const mu = valueOf(res, 'mu');
  if (fin(mu)) boxes.mu = mu;
  return { library: 'over-a-pulley', boxes, masses: { A: boxes.mA, B: boxes.mB } };
}

/** two bodies on one line meeting: their masses, their velocities before, e */
function collision(res) {
  // (the two read straight from the words, js/scene/setups.js: they stick, or they part)
  if (res.setup === 'before_joining') { const v = (s) => valueOf(res, s), mA = valueOf(res, 'm', 'A') ?? v('m1'), mB = valueOf(res, 'm', 'B') ?? v('m2'); return { library: 'a-direct-collision', boxes: { mA, mB, uA: v('u'), uB: 0, coalesce: 'yes' }, masses: { A: mA, B: mB } }; }
  // (head on, and the first stopped dead: the second was coming the other way)
  if (res.setup === 'one_stops') { const v = (s) => valueOf(res, s), mA = valueOf(res, 'm', 'A') ?? v('m1'), mB = valueOf(res, 'm', 'B') ?? v('m2'); return { library: 'a-direct-collision', boxes: { mA, mB, uA: v('u1'), uB: -v('u2'), vA: 0 }, masses: { A: mA, B: mB } }; }
  if (res.setup === 'combine' && /\b(?:fish|shark|whale|dolphin|seal|turtle|squid|octopus|pike|salmon|trout|shrimp|krill|minnow)\b/i.test(`${res.text || ''} ${(res.things || []).map((q) => q.is).join(' ')}`)) return null;   // (one swallows the other, under the sea)
  if (res.setup === 'combine' || res.setup === 'collide') {
    const v = (s) => valueOf(res, s), m = (n) => valueOf(res, 'm', n), boxes = { mA: m('A'), mB: m('B'), uA: v('u1'), uB: v('u2') ?? 0 };
    if (res.setup === 'combine') boxes.coalesce = 'yes'; else if (fin(givenOf(res, 'e'))) boxes.e = v('e'); else if (fin(givenOf(res, 'v1'))) boxes.vA = v('v1'); else boxes.vB = v('v2');
    return { library: 'a-direct-collision', boxes, masses: { A: boxes.mA, B: boxes.mB } };
  }
  const ids = [...new Set((res.values || []).filter((v) => v.sym === 'm' && v.of).map((v) => v.of))];
  if (ids.length !== 2) return null;
  const [A, B] = ids;
  const uA = valueOf(res, 'u', A), uB = valueOf(res, 'u', B);
  if (!fin(uA) || !fin(uB) && !/rest|still|stationary/.test(words((res.things || []).find((t) => t.id === B)))) return null;
  const boxes = { mA: valueOf(res, 'm', A), mB: valueOf(res, 'm', B), uA, uB: fin(uB) ? uB : 0 };
  const e = valueOf(res, 'e');
  if (fin(e)) { boxes.e = e; if (e === 0) boxes.coalesce = 'yes'; }
  else {
    const vA = valueOf(res, 'v', A), vB = valueOf(res, 'v', B);
    if (fin(vA)) boxes.vA = vA; else if (fin(vB)) boxes.vB = vB; else return null;
  }
  return { library: 'a-direct-collision', boxes, masses: { A: boxes.mA, B: boxes.mB } };
}

/** a vehicle driven at a power against a resistance */
function power(res) {
  // (that kit drives a car: a cyclist, a lorry, a train keeps its own shape, on the road or the rails of the one-body stage)
  if (/^engine_|^full_power$|^power_hill$/.test(res.setup || '') && /\b(cyclist|bicycle|lorry|truck|bus|coach|train|tram|locomotive|motorbike|motorcycle|van|tractor|boat|ship|ferry|scooter|aeroplane)\b/.test(res.text || '')) return null;
  const P = valueOf(res, 'P'), R = valueOf(res, 'R') ?? valueOf(res, 'resistance'), m = valueOf(res, 'm');
  if (!fin(P) || !fin(R) || !fin(m) || P < 50) return null;
  // (a P in newtons is a pull: a husky's on its sledge was sent here once, and came out a car on a hill)
  if ((res.values || []).some((q) => q.sym === 'P' && q.unit && !/^(?:k|M)?W$/.test(q.unit))) return null;
  // (up a hill, whichever of them was asked: read from the words, every letter known)
  if (res.setup === 'power_hill') {
    const known = (s) => (res.values || []).some((q) => q.sym === s && q.given), v = valueOf(res, 'v'), a = valueOf(res, 'a'), find = ['P', 'v', 'a', 'R'].find((s) => !known(s)); if (!find || !(v > 0) || !(valueOf(res, 'theta') > 0)) return null;
    const b = { m, PkW: P / 1000, R, v, a: a || 0, alpha: valueOf(res, 'theta'), dir: 'up', g: gOf(res), find }; delete b[find === 'P' ? 'PkW' : find]; if (b.a === 0) delete b.a; return { library: 'driven-at-a-power', boxes: b };
  }
  const boxes = { m, PkW: P / 1000, R, g: gOf(res) };
  const a = valueOf(res, 'theta') ?? valueOf(res, 'alpha');
  if (fin(a) && a > 0) { boxes.alpha = a; boxes.dir = 'up'; }
  // (a speed the question gave: the acceleration then; else the greatest speed, which the kit finds)
  const v = (res.values || []).find((q) => q.sym === 'v' && q.given && fin(q.value))?.value;
  if (fin(v)) boxes.v = v;
  boxes.find = fin(v) ? 'a' : 'v';
  return { library: 'driven-at-a-power', boxes };
}

/** a value the question gave (not one a law found) */
function givenOf(res, ...syms) {
  for (const sym of syms) { const v = (res.values || []).find((q) => q.sym === sym && q.given && fin(q.value)); if (v) return v.value; }
  return undefined;
}
const circles = (res) => (res.motion || []).some((m) => m.kind === 'circle') || /\bcircle|\bloop\b|\bround\b|\bwhirl|\bswing/.test(res.text);

/** round a vertical circle: on a string or a rod, a bead on a wire, inside a loop or on top of a sphere */
function vcircle(res) {
  const t = res.text;
  if (res.setup === 'loop') { const m = valueOf(res, 'm'); return { library: 'round-a-vertical-circle', boxes: { a: valueOf(res, 'r'), m, hold: 'inside', th0: 0, from: 'down', u0: valueOf(res, 'u'), g: gOf(res) }, masses: { A: m } }; }
  if (!circles(res) || !/vertical circle|\bloop|\btop\b|\bbottom\b|highest|lowest|sphere|hemisphere|bead|leaves? the surface|loop-the-loop/.test(t) || /horizontal circle|conical|banked|\bbend\b|turntable/.test(t)) return null;
  const a = givenOf(res, 'r', 'a', 'L', 'l'), u = givenOf(res, 'v', 'u'), m = givenOf(res, 'm') ?? valueOf(res, 'm');
  if (!fin(a) || !(a > 0) || !fin(u)) return null;
  const hold = /\bbead|\bwire\b/.test(t) ? 'bead' : /\brod\b/.test(t) ? 'rod' : /on top of|outside|hemisphere|leaves? the surface/.test(t) ? 'outside' : /inside|\bloop|track|roller ?coaster|bowl/.test(t) ? 'inside' : 'string';
  const atTop = /(?:at|from) the top|highest/.test(t) && !/(?:at|from) the bottom|lowest/.test(t);
  return { library: 'round-a-vertical-circle', boxes: { a, m: fin(m) ? m : 1, hold, th0: 0, from: atTop || hold === 'outside' ? 'up' : 'down', u0: u, g: gOf(res) }, ...(fin(m) ? { masses: { A: m } } : {}) };
}

/** a conical pendulum: a particle on a string, round a horizontal circle */
function conical(res) {
  const t = res.text;
  if (!circles(res) || !/conical|horizontal circle|\bstring\b|\bcord\b/.test(t) || /vertical circle|banked|\bbend\b|turntable|\bloop/.test(t)) return null;
  const L = givenOf(res, 'L', 'l'), m = givenOf(res, 'm') ?? valueOf(res, 'm');
  if (!fin(L) || !(L > 0)) return null;
  const boxes = { m: fin(m) ? m : 1, L, g: gOf(res) };
  // one more fact fixes it: the angle, else the radius, the depth, the speed, the angular speed or the tension
  for (const [k, syms] of [['theta', ['theta', 'alpha']], ['r', ['r']], ['h', ['h']], ['v', ['v']], ['omega', ['omega']], ['T', ['T']]]) {
    const v = givenOf(res, ...syms);
    if (fin(v)) { boxes[k] = v; return { library: 'round-a-horizontal-circle', boxes, ...(fin(m) ? { masses: { A: m } } : {}) }; }
  }
  return null;
}

/** a bungee jump, or anything let fall on an elastic rope from where it is tied */
function bungee(res) {
  const t = res.text;
  if (!/bungee|elastic (?:rope|string|cord)|elastic\b.*\b(?:jump|falls?|dropped|released)/.test(t)) return null;
  const l = givenOf(res, 'l', 'l0', 'L'), m = givenOf(res, 'm');
  let lam = givenOf(res, 'lambda', 'lam');
  const k = givenOf(res, 'k');
  if (!fin(lam) && fin(k) && fin(l)) lam = k * l;
  if (!fin(l) || !fin(lam) || !fin(m)) return null;
  return { library: 'on-an-elastic-string', boxes: { m, l, lam, alpha: 90, d0: 0, u0: 0, dir: 'down', g: gOf(res) } };
}

/** a ladder against a wall (smooth wall, rough ground), or a rod hinged to a wall */
function ladder(res) {
  const t = res.text;
  if (!/\bladder\b|\brod\b.*\bhinged\b|\bhinged\b.*\brod\b/.test(t)) return null;
  const L = givenOf(res, 'L', 'l'), m = givenOf(res, 'm') ?? valueOf(res, 'm'), W = givenOf(res, 'W');
  if (!fin(L) || !(fin(m) || fin(W))) return null;
  if (res.setup === 'ladder_stood') return { library: 'ladder-against-a-wall', boxes: { setup: 'ladder', L, m, mp: valueOf(res, 'M'), xp: valueOf(res, 'x'), theta: valueOf(res, 'theta'), g: gOf(res), find: 'mu' }, masses: { P: valueOf(res, 'M') } };
  const boxes = { setup: /hinged/.test(t) ? 'hinge' : 'ladder', L, g: gOf(res) };
  if (fin(m)) boxes.m = m; else boxes.W = W;
  // (a hinged rod's angle is its string's, turned up from the rod; the string at its far end)
  if (boxes.setup === 'hinge') { const b = givenOf(res, 'theta', 'beta', 'alpha', 'angle'); if (!fin(b)) return null; return { library: 'ladder-against-a-wall', boxes: { ...boxes, beta: b, c: L } }; }
  // its angle: with the wall where the question says so, else with the ground
  const ang = givenOf(res, 'theta', 'alpha', 'angle');
  if (fin(ang)) { if (/(?:to|with) the (?:wall|vertical)/.test(t)) boxes.alpha = ang; else boxes.theta = ang; }
  const mu = givenOf(res, 'mu');
  if (fin(mu)) boxes.mu = mu;
  const muW = givenOf(res, 'muW', 'mu2');
  if (fin(muW)) boxes.muW = muW;
  if (!fin(ang) && !fin(mu)) return null;
  boxes.find = fin(ang) && fin(mu) ? 'check' : fin(ang) ? 'mu' : 'theta';
  return { library: 'ladder-against-a-wall', boxes };
}

/** a particle held still by two strings */
function strings(res) {
  const t = res.text;
  if (!/\b(?:two|2) (?:strings|ropes|cables|wires)|strings?\b.*\bequilibrium|hangs? (?:from|by) (?:two|2)|suspended by (?:two|2)/.test(t)) return null;
  const m = givenOf(res, 'm'), W = givenOf(res, 'W');
  const angles = (res.values || []).filter((q) => q.given && fin(q.value) && /^(theta|alpha|beta|phi|angle)\d?$|^(theta|alpha|beta)_?[12AB]$/i.test(q.sym)).map((q) => q.value);
  if (angles.length !== 2 || !(fin(m) || fin(W))) return null;
  const boxes = { mode: 'strings', a1: angles[0], a2: angles[1], g: gOf(res) };
  if (fin(W)) boxes.W = W; else boxes.m = m;
  // (the laws of two ropes measure both angles from the vertical, whatever the words did: js/scene/setups.js)
  if (res.setup === 'two_ropes' || /(?:to|with) the (?:upward |downward )?vertical/.test(t)) boxes.fromVertical = 'yes';
  return { library: 'held-in-equilibrium', boxes, masses: { A: fin(m) ? m : W / 9.8 } };   // (its weight names it as well as its mass would)
}

const TRY = [pulley, collision, power, vcircle, conical, bungee, ladder, strings];

/**
 * The library scenario and its boxes for a solved sketch, or null. `runs(id, boxes)` says whether
 * that kit's engine runs them (the app's KITS; left out in the tests, where any reading is taken).
 * `masses` is each body's mass by its letter, for js/scene/cast.js to give it its name back.
 */
export function kitFor(res, { text = '', runs = null } = {}) {
  if (!res?.ok || !res.sketch) return null;
  // (a kit's own gravity is the Earth's)
  { const g = res.sketch.g; if (fin(g) && ![9.8, 9.81, 10].includes(g)) return null; }
  const r = { ...res, text: String(text).toLowerCase() };
  for (const fn of TRY) {
    let k = null;
    try { k = fn(r); } catch { k = null; }
    if (k && Object.values(k.boxes).every((v) => fin(v) || typeof v === 'string') && (!runs || runs(k.library, k.boxes))) return k;
  }
  return null;
}

// ── read from the words themselves: a motion given as a formula in t ───────────────────────
// "v = 3t^2 - 12t + 5", "a = 6t - 4, from rest at the origin", "s = t³ − 6t² + 9t": the formula is
// the question's own, so it is read here and not asked of a model. Only a polynomial in t (to t⁴) is
// taken; anything else (sin t, e^t, 1/t) is left for the reader.

const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4' };

/** the coefficients c0…c4 of a polynomial in t written as a student types it, or null */
export function polyIn(src) {
  let s = String(src).replace(/[−–]/g, '-').replace(/[⁰¹²³⁴]/g, (c) => `^${SUP[c]}`).replace(/\*\*/g, '^').replace(/\s+/g, '').replace(/\*/g, '');
  if (!s || /[^0-9t.^+\-/]/.test(s)) return null;
  if (!/^[+-]/.test(s)) s = `+${s}`;
  const c = [0, 0, 0, 0, 0];
  const terms = s.match(/[+-][^+-]+/g);
  if (!terms || terms.join('') !== s) return null;
  for (const term of terms) {
    const m = /^([+-])(\d*\.?\d*(?:\/\d+(?:\.\d+)?)?)(t(?:\^(\d))?)?$/.exec(term);
    if (!m || (!m[2] && !m[3])) return null;
    const k = m[2] ? (m[2].includes('/') ? m[2].split('/').reduce((a, b) => +a / +b) : +m[2]) : 1;
    const p = m[3] ? (m[4] ? +m[4] : 1) : 0;
    if (!fin(k) || p > 4) return null;
    c[p] += (m[1] === '-' ? -1 : 1) * k;
  }
  return c;
}

const KIND = { v: 'v', velocity: 'v', a: 'a', acceleration: 'a', s: 's', x: 's', displacement: 's', position: 's' };

/** a question that gives s, v or a as a polynomial in t, read into the calculus kit's boxes; or null */
export function calculusFrom(text) {
  const t = String(text).replace(/[−–]/g, '-');
  const m = /\b(velocity|acceleration|displacement|position|[vasx])\s*(?:\(\s*t\s*\))?\s*(?:=|is)\s*([-+0-9t.\s^*/⁰¹²³⁴]+?)(?=\s*(?:m\s*s|ms|m\/s|metres?\b|meters?\b|m\b|,|;|\.(?:\s|$)|\bfor\b|\bwhere\b|\bwhen\b|\bfrom\b|\bstarts?\b|\band\b|\bfind\b|$))/i.exec(t);
  if (!m) return null;
  const c = polyIn(m[2]);
  if (!c || !/t/.test(m[2]) || c.every((x) => x === 0)) return null;
  const boxes = { kind: KIND[m[1].toLowerCase()], c0: c[0], c1: c[1], c2: c[2], c3: c[3], c4: c[4] };
  // where it starts: "from rest", "at (the origin|O)", "when t = 0 … at rest"
  if (boxes.kind === 'a' && /\bfrom rest\b|\bat rest\b.*\bt\s*=\s*0|\binitially at rest\b|\bstarts? from rest\b/i.test(t)) { boxes.v0t = 0; boxes.v0 = 0; }
  if (boxes.kind !== 's' && /\b(?:at|from|passes through) (?:the )?(?:origin|o|point o|fixed point o)\b/i.test(t)) { boxes.s0t = 0; boxes.s0 = 0; }
  // a time it asks about: "after 3 s", "when t = 3", "at t = 3"; "in the first 4 s" shows it to there
  const at = /\b(?:after|at|when)\s*t?\s*=?\s*(\d+(?:\.\d+)?)\s*(?:s\b|seconds?\b)/i.exec(t) || /\bt\s*=\s*(\d+(?:\.\d+)?)/i.exec(t.slice(m.index + m[0].length));
  if (at && +at[1] > 0) boxes.tAsk = +at[1];
  const first = /\bfirst\s+(\d+(?:\.\d+)?)\s*(?:s\b|seconds?\b)/i.exec(t);
  if (first) boxes.tEnd = +first[1];
  const span = /\bbetween\s*t\s*=\s*(\d+(?:\.\d+)?)\s*(?:s\b)?\s*and\s*t\s*=\s*(\d+(?:\.\d+)?)/i.exec(t);
  if (span && +span[2] > 0) boxes.tEnd = +span[2];
  // what it asks, in its own words, as the library's parts (js/parts/answers.js matches each to an answer)
  const rest = t.slice(m.index + m[0].length);
  const asks = rest.split(/[.?;]|,\s*(?=find|when|where|how|what|show|calculate|work out)|\band\s+(?=the|find|when|where|how|what)/i)
    .map((x) => x.replace(/^[\s,]+/, '').trim()).filter((x) => !/^(it\s+)?(starts?|started|from rest|initially|is initially|at the origin|passes)/i.test(x)).filter((x) => /\b(find|when|where|how|what|show|calculate|work out|distance|speed|velocity|acceleration|displacement|rest|maximum|greatest|least)\b/i.test(x)).slice(0, 4);
  const parts = asks.map((x, i) => ({ label: String.fromCharCode(97 + i), asks: x }));
  return { library: 'variable-acceleration', boxes, parts };
}
