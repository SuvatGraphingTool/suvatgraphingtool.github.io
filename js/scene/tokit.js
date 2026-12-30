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
  return { library: 'over-a-pulley', boxes };
}

/** two bodies on one line meeting: their masses, their velocities before, e */
function collision(res) {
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
  return { library: 'a-direct-collision', boxes };
}

/** a vehicle driven at a power against a resistance */
function power(res) {
  const P = valueOf(res, 'P'), R = valueOf(res, 'R') ?? valueOf(res, 'resistance'), m = valueOf(res, 'm');
  if (!fin(P) || !fin(R) || !fin(m) || P < 50) return null;
  const boxes = { m, PkW: P / 1000, R, g: gOf(res) };
  const a = valueOf(res, 'theta') ?? valueOf(res, 'alpha');
  if (fin(a) && a > 0) { boxes.alpha = a; boxes.dir = 'up'; }
  // (a speed the question gave: the acceleration then; else the greatest speed, which the kit finds)
  const v = (res.values || []).find((q) => q.sym === 'v' && q.given && fin(q.value))?.value;
  if (fin(v)) boxes.v = v;
  boxes.find = fin(v) ? 'a' : 'v';
  return { library: 'driven-at-a-power', boxes };
}

const TRY = [pulley, collision, power];

/**
 * The library scenario and its boxes for a solved sketch, or null. `runs(id, boxes)` says whether
 * that kit's engine runs them (the app's KITS; left out in the tests, where any reading is taken).
 */
export function kitFor(res, { text = '', runs = null } = {}) {
  if (!res?.ok || !res.sketch) return null;
  const r = { ...res, text: String(text).toLowerCase() };
  for (const fn of TRY) {
    let k = null;
    try { k = fn(r); } catch { k = null; }
    if (k && Object.values(k.boxes).every((v) => fin(v) || typeof v === 'string') && (!runs || runs(k.library, k.boxes))) return k;
  }
  return null;
}
