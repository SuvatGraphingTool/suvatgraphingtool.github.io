// scene/ir.js — the scene description: what the reader writes, checked, laid out,
// run on the step-by-step engine, and answered.
//
// The draw-anything plan (design/research/draw-anything-plan.md, E2). THE MODEL
// NAMES THINGS AND RELATIONS; CODE WORKS OUT EVERY NUMBER. The research is plain
// that a model writing coordinates does no better than chance (Holodeck) and one
// writing the simulation is right a fifth of the time (SimuScene), so a scene is:
//
//   course  the ground, left to right from where it starts: a road, a cliff and the
//           sea, a ramp and the slope below its lip, a bus to land on, a well
//   things  what is in it: each with what it is, where it starts (an anchor of the
//           course, IN a vehicle, hanging on a string, up in the air) and how it
//           sets off (a vehicle's speed; a launch, as the vehicle it leaves sees it)
//   links   strings, rods and springs
//   story   optional: the stages, when the obvious ones are not enough
//   asks    what the question wants, at which moment
//   given   facts that fix a number written "?": "heard 3 s later", "lands 50 m out"
//
// compile() turns that into the engine's world (js/scene/engine.js) at real sizes,
// filling anything the question leaves out from REAL_SIZE and saying so (assumed);
// check() finds what is wrong with a description and says how to mend it, in codes
// a reader can be sent back with; solve() runs it and answers the asks.

import { runWorld, vec } from './engine.js';
import { checkSet, massOf } from './set.js';
import { heightOf, lengthOf, FLIES, STAYS_UP, INDOORS } from './sizes.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const rad = Math.PI / 180;
const isQ = (x) => x === '?';

/** the ground pieces: what each takes, and its default when the question does not say */
export const PIECES = {
  ground:  { kind: 'flat', what: 'level ground: a field, a road, a track, a floor, a beach, a pitch, snow, ice', takes: ['length', 'mu', 'surface'] },
  water:   { kind: 'flat', what: 'water at this level: the sea, a river, a lake, a pool', takes: ['length'] },
  cliff:   { kind: 'drop', what: 'a high flat top ending at an edge, the face dropping to the next piece (a cliff, a tower, a building, a table, a bridge, a balcony)', takes: ['height', 'is'] },
  drop:    { kind: 'drop', what: 'a sheer drop of this height (no top of its own: from the end of the last piece)', takes: ['height'] },
  ramp:    { kind: 'rise', what: 'a ramp rising at an angle to its lip, which it leaves into the air', takes: ['angle', 'length', 'height', 'mu'] },
  slope:   { kind: 'fall', what: 'a slope falling away at an angle: a ski slope, an incline, a roof, a hill side', takes: ['angle', 'length', 'height', 'mu'] },
  hill:    { kind: 'rise', what: 'a slope rising at an angle (projected up an incline)', takes: ['angle', 'length', 'height', 'mu'] },
  box:     { kind: 'block', what: 'something standing on the ground after a gap, landed on or hit: a bus, a lorry, a wall, a table, a roof, a platform', takes: ['gap', 'length', 'height', 'is'] },
  well:    { kind: 'shaft', what: 'a shaft going down to water: a well, a mine shaft', takes: ['depth', 'is'] },
  gap:     { kind: 'gap', what: 'a gap to jump: a river, a ravine, a ditch, between buildings (same level on the far side unless the next piece says)', takes: ['length', 'depth'] },
  spring:  { kind: 'spring', what: 'a spring fixed to a wall at the end of level ground, after a gap', takes: ['k', 'gap'] },
};

/** real sizes, for whatever a question leaves out: each use is said, as assumed */
export const REAL_SIZE = {
  cliff: 40, tower: 30, building: 20, table: 0.8, bridge: 15, balcony: 4, roof: 6,
  ramp: 5, slope: 300, hill: 300, gap: 4, spring: 2, box: { gap: 4, length: 12, height: 3 },
  bus: { length: 12, height: 3 }, lorry: { length: 10, height: 3.5 }, van: { length: 5, height: 2.2 }, car: { length: 4.5, height: 1.5 },
  window: { car: 1.2, van: 1.4, bus: 2.2, lorry: 2.2, train: 2.2, plane: 0, helicopter: 0, balloon: 0, boat: 1.5, default: 1.2 },
  hand: 1.6,   // a standing person's hand, above their feet
  altitude: { 'hang glider': 80, paraglider: 80, microlight: 120, biplane: 200, plane: 500, aeroplane: 500, airplane: 500, jet: 500, helicopter: 100, drone: 50, balloon: 100, airship: 200, zeppelin: 200, glider: 300 },
  k: 500,      // a spring's stiffness, when no question gives it
  floor: { train: 1.2, tram: 0.4, bus: 0.4, coach: 1.0, lorry: 1.2, truck: 1.2, van: 0.6, lift: 0, elevator: 0, boat: 0.5, ship: 0, skateboard: 0.1, board: 0.1, trolley: 0.3, cart: 0.3, default: 0 },
};
// (vehicles a thing let go inside comes back down onto, rather than out onto the road)
const OPEN = /\b(magnet|electromagnet|drone|plane|aeroplane|airplane|jet(?![- ]?ski)|helicopter|balloon|crane|bird|kite|glider|parachut|cliff|tower|bridge)/i;
const ABOARD = (is) => OPEN.test(is || '') || (FLIES.test(is || '') && !/\b((?<!(?:ski|chair|drag|button) ?-?)lift|elevator|cable ?car|gondola|submarine|spaceship|spacecraft|space ?ship|shuttle)\b/i.test(is || ''));   // (let go from a broomstick or a sleigh, it falls to the ground, not onto a floor)
const CLOSED = (is, spot) => ((spot === 'hand' || spot === 'floor') && !ABOARD(is)) || /\b((?<!(?:ski|chair|drag|button) ?-?)lift|elevator)\b/i.test(is || '');   // (nothing dropped in a lift falls out of it)

const WATERS = /\b(river|stream|brook|canal|ditch|creek|lake|pond|harbour|sea)\b/i;   // (a gap with water in it)
/** coming down through the air under its own steady way, nothing said of when it stops: it does when it is down */
const comesDown = (t, m, ac) => !CABLED.test(t.is || '') && heading(m?.dir, m?.angle)[1] < -1e-9 && !(ac < 0);
const CABLED = /\b(lift|elevator|cage|hoist|gondola|cable ?car)\b/i;   // (held by a cable: it never falls free of its own accord)

// "it never …", in words
const NEVER = { top: 'reaches the top', highest: 'reaches the top', lands: 'lands', land: 'lands', stops: 'stops', bottom: 'reaches the bottom', compressed: 'reaches the spring', collision: 'hits anything', collides: 'hits anything', hit: 'hits anything', impact: 'hits anything', bounce: 'bounces', leaves: 'leaves the spring', turn: 'turns back', release: 'is let go', end: 'gets to the end' };
const num3 = (x) => String(+(+x).toPrecision(3));
const say = (assumed, what) => { if (!assumed.includes(what)) assumed.push(what); };

/** a direction word, in the carrier's own axes: forward along its motion, up, across out of the side */
function throwVector(speed, angle, dir, forward) {
  const f = forward >= 0 ? 1 : -1, a = fin(angle) ? angle * rad : 0;
  switch (dir) {
    case 'up': return [0, speed, 0];
    case 'down': return [0, -speed, 0];
    // (out of the nearside, the passenger's window in Britain: the carrier's left, −z when it drives +x)
    case 'sideways': case 'out': return [0, 0, -f * speed];
    case 'back': case 'backward': case 'backwards': return [-f * speed * Math.cos(a), speed * Math.sin(a), 0];
    default: return [f * speed * Math.cos(a), speed * Math.sin(a), 0];
  }
}

/** which way a vehicle goes: forward, back, up, down — or forward at an angle, a plane on its glide
 *  path at −3° (below the horizontal), a lift up a slope at 20° */
function heading(dir, angle) {
  if (dir === 'up') return [0, 1, 0];
  if (dir === 'down' && !fin(angle)) return [0, -1, 0];
  const a = (fin(angle) ? angle : 0) * rad * (dir === 'down' && angle > 0 ? -1 : 1), f = /^(back|backward|backwards|left)$/.test(dir || '') ? -1 : 1;
  return [f * Math.cos(a), Math.sin(a), 0];
}

// ---------------------------------------------------------------- check

/**
 * What is wrong with a description, each with a code, a path and a hint a reader
 * can mend it from. An empty list: it can be laid out.
 */
export function check(S) {
  const err = [], E = (code, path, hint) => err.push({ code, path, hint });
  if (!S || typeof S !== 'object') return [{ code: 'not-a-scene', path: '', hint: 'A scene is an object with course, things and asks.' }];
  const course = Array.isArray(S.course) ? S.course : [];
  if (!course.length) E('no-course', 'course', 'Give the ground at least: [{"piece":"ground"}].');
  const ids = new Set();
  course.forEach((p, i) => {
    if (!PIECES[p?.piece]) E('unknown-piece', `course[${i}].piece`, `“${p?.piece}” is not a piece: use one of ${Object.keys(PIECES).join(', ')}.`);
    if (p?.piece === 'spring' && p.k == null) E('needs-k', `course[${i}].k`, 'A spring needs its stiffness k in N/m, or "?" with a fact that fixes it (how far it is compressed).');
    if (p?.id) { if (ids.has(p.id)) E('duplicate-id', `course[${i}].id`, `Two things are called “${p.id}”.`); ids.add(p.id); }
    for (const k of ['height', 'length', 'angle', 'depth', 'gap', 'k', 'mu']) {
      const x = p?.[k];
      if (x == null || isQ(x)) continue;
      if (!fin(x)) E('not-a-number', `course[${i}].${k}`, `${k} is a number (or "?" when the question asks for it).`);
      else if (k === 'angle' ? !(x > 0 && x < 90) : k === 'mu' || k === 'gap' ? x < 0 : !(x > 0)) E('out-of-range', `course[${i}].${k}`, k === 'angle' ? 'An angle of a ramp or slope is between 0° and 90°.' : k === 'mu' ? 'μ is 0 or more.' : `${k} is more than 0.`);
    }
  });
  const things = Array.isArray(S.things) ? S.things : [];
  if (!things.length) E('no-things', 'things', 'Name what moves: [{"id":"ball","is":"ball"}].');
  things.forEach((t, i) => {
    if (!t?.id) E('no-id', `things[${i}].id`, 'Each thing has an id.');
    else if (ids.has(t.id)) E('duplicate-id', `things[${i}].id`, `Two things are called “${t.id}”.`); else ids.add(t.id);
  });
  for (const l of S.links || []) if (l?.id) ids.add(l.id);
  const anchorsOk = (a) => typeof a === 'string' && /^[A-Za-z][\w-]*(\.[a-z]+)?$/.test(a);
  things.forEach((t, i) => {
    const s = t?.start || {};
    if (s.in && !things.some((o) => o.id === s.in)) E('unknown-thing', `things[${i}].start.in`, `It starts in “${s.in}”, which is not one of the things.`);
    if (s.in === t.id) E('inside-itself', `things[${i}].start.in`, 'A thing cannot start inside itself.');
    if (s.at && !anchorsOk(s.at)) E('bad-anchor', `things[${i}].start.at`, 'An anchor is a piece and a point on it, like "cliff.edge" or "ramp.lip".');
    if (s.hangs && !(S.links || []).some((l) => l.id === s.hangs)) E('unknown-link', `things[${i}].start.hangs`, `It hangs on “${s.hangs}”, which is not one of the links.`);
    const L = t.launch;
    if (L) {
      if (L.speed != null && !isQ(L.speed) && !(fin(L.speed) && L.speed >= 0)) E('out-of-range', `things[${i}].launch.speed`, 'A speed is 0 or more.');
      if (L.angle != null && !isQ(L.angle) && !(fin(L.angle) && L.angle >= -90 && L.angle <= 90)) E('out-of-range', `things[${i}].launch.angle`, 'A launch angle is from −90° (straight down) to 90° (straight up).');
    }
    if (t.moves && t.moves.speed != null && !isQ(t.moves.speed) && !fin(t.moves.speed)) E('not-a-number', `things[${i}].moves.speed`, 'A speed is a number.');
    if (t.moves?.angle != null && !isQ(t.moves.angle) && !(fin(t.moves.angle) && t.moves.angle > -90 && t.moves.angle < 90)) E('out-of-range', `things[${i}].moves.angle`, 'A heading is between −90° and 90°: below the horizontal is negative (a plane on its glide path, −3°).');
    (t.story || []).forEach((st, j) => { if (st?.do === 'drive' && st.angle != null && !(fin(st.angle) && st.angle > -90 && st.angle < 90)) E('out-of-range', `things[${i}].story[${j}].angle`, 'A heading is between −90° and 90°: below the horizontal is negative.'); });
  });
  (S.links || []).forEach((l, i) => {
    if (!['string', 'rod', 'spring'].includes(l?.is)) E('unknown-link', `links[${i}].is`, 'A link is a "string", a "rod" or a "spring".');
    if (l?.is !== 'spring' && l?.holds && !things.some((t) => t.id === l.holds)) E('unknown-thing', `links[${i}].holds`, `It holds “${l.holds}”, which is not one of the things.`);
  });
  const qs = [];
  const walk = (o, path) => { if (isQ(o)) qs.push(path); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, path ? `${path}.${k}` : k); };
  walk({ course: S.course, things: S.things, links: S.links }, '');
  const given = Array.isArray(S.given) ? S.given : [];
  // (one unknown written in two places counts once, as solve() ties them)
  if (qs.length > given.length) { const k = new Set(); for (const p of qs.slice()) { const n = p.split('.').at(-1); if (k.has(n)) qs.splice(qs.indexOf(p), 1); else k.add(n); } }
  if (qs.length > given.length) E('unknown-without-fact', qs[given.length], `“${qs[given.length]}” is "?" but no fact fixes it: add one to given, or give the number.`);
  // the set: what the place is, every value in range (js/scene/set.js); it never changes a number
  err.push(...checkSet(S.set));
  return err;
}

// ---------------------------------------------------------------- compile

/** lay the course out as surfaces, left to right from x = 0, and name its points */
function layCourse(S, assumed) {
  const surfaces = [], anchors = {}, shapes = [];
  let x = 0, y = 0;
  const seg = (id, x1, y1, x2, y2, extra = {}) => surfaces.push({ id, x1, y1, x2, y2, ...extra });
  const count = {};
  S.course.forEach((p, i) => {
    const P = PIECES[p.piece], id = p.id || (count[p.piece] ? `${p.piece}${++count[p.piece]}` : ((count[p.piece] = 1), p.piece));
    const num = (k, d, label) => { if (fin(p[k])) return p[k]; if (d == null) return null; say(assumed, label); return d; };
    const start = [x, y];
    if (P.kind === 'flat') {
      // (the last stretch goes on as far as anything goes; a stretch before a wall something runs into: 30 m of it, said)
      const nx = S.course[i + 1], hitNext = nx && PIECES[nx.piece]?.kind !== 'flat' && (S.things || []).some((t) => (t.story || []).some((st) => ['hit', 'collide', 'bounce'].includes(st?.do) && (st.thing === (nx.id || nx.piece) || st.thing === nx.is || st.on === (nx.id || nx.piece))));
      if (hitNext && !fin(p.length) && !fin(nx.gap)) S.course[i + 1] = { ...nx, gap: 0 };   // (the 30 m is all the way to it)
      // (something starting on this stretch that rolls on into a hill or a ramp: 20 m of run-up, not 2 km)
      const rollsInto = !hitNext && nx && PIECES[nx.piece]?.kind === 'rise' && (S.things || []).some((t) => String(t.start?.at || t.start?.on || '').split('.')[0] === (p.id || p.piece) && (fin(t.launch?.speed) || fin(t.moves?.speed)));
      const L = fin(p.length) ? p.length : i === S.course.length - 1 ? 1e6 : rollsInto ? (say(assumed, `the ${nx.is || nx.piece} starts 20 m ahead (not given)`), (S.fills ??= []).push({ path: `course[${i}].length`, value: 20, unit: 'm', word: `how far ahead the ${nx.is || nx.piece} is`, text: `the ${nx.is || nx.piece} starts 20 m ahead` }), 20) : hitNext ? (say(assumed, `the ${nx.is || 'wall'} is 30 m ahead (not given)`), (S.fills ??= []).push({ path: `course[${i}].length`, value: 30, unit: 'm', word: `how far ahead the ${nx.is || 'wall'} is`, text: `the ${nx.is || 'wall'} is 30 m ahead` }), 30) : 2000;
      seg(id, x, y, x + L, y, { water: p.piece === 'water', mu: p.mu, what: p.surface || p.piece });
      anchors[`${id}.start`] = [x, y]; anchors[`${id}.end`] = [x + L, y]; anchors[id] = [x, y];
      shapes.push({ id, piece: p.piece, is: p.is || p.surface, from: [x, y], to: [x + L, y] });
      x += L;
    } else if (P.kind === 'drop') {
      const what = p.is || (p.piece === 'cliff' ? 'cliff' : 'drop');
      const usual = heightOf(what) ?? REAL_SIZE[what] ?? REAL_SIZE.cliff;   // (by what it is: a shelf is a shelf's height, not a cliff's)
      const h = num('height', usual, `${what === 'drop' ? 'the drop' : `the ${what}`} is ${usual} m high (not given)`);
      if (!fin(p.height) && !isQ(p.height)) (S.fills ??= []).push({ path: `course[${i}].height`, value: usual, unit: 'm', word: `the ${what}’s height`, text: `the ${what} is ${usual} m high (not given)` });
      const top = p.piece !== 'cliff' ? 0 : fin(p.length) ? p.length : i === 0 ? (INDOORS.test(what) || usual < 3 ? lengthOf(what) ?? 1.5 : 30) : 0;   // (after a slope or a floor, its edge is where that ends)
      if (top) { seg(`${id}.top`, x, y, x + top, y); anchors[`${id}.back`] = [x, y]; x += top; }
      seg(`${id}.face`, x, y, x, y - h);
      anchors[`${id}.edge`] = [x, y]; anchors[`${id}.foot`] = [x, y - h]; anchors[id] = [x, y];
      shapes.push({ id, piece: p.piece, is: what, from: [x - top, y], edge: [x, y], foot: [x, y - h], height: h });
      y -= h;
    } else if (P.kind === 'rise' || P.kind === 'fall') {
      // (a length and a height and no angle: the angle is what they make)
      const a = !fin(p.angle) && fin(p.length) && fin(p.height) && p.height > 0 && p.height < p.length ? Math.asin(p.height / p.length) / rad : num('angle', 20, 'the angle is 20° (not given)');
      const L = fin(p.length) ? p.length : fin(p.height) ? p.height / Math.sin(a * rad) : num('length', REAL_SIZE[p.piece] ?? 5, p.piece === 'ramp' ? `the ramp is ${REAL_SIZE.ramp} m long (not given)` : null) ?? REAL_SIZE[p.piece];
      const s = P.kind === 'rise' ? 1 : -1, x2 = x + L * Math.cos(a * rad), y2 = y + s * L * Math.sin(a * rad);
      seg(id, x, y, x2, y2, { mu: p.mu });
      if (P.kind === 'rise') { anchors[`${id}.bottom`] = [x, y]; anchors[`${id}.lip`] = anchors[`${id}.top`] = [x2, y2]; }
      else { anchors[`${id}.top`] = [x, y]; anchors[`${id}.bottom`] = [x2, y2]; }
      anchors[id] = [x, y];
      shapes.push({ id, piece: p.piece, ...(p.is ? { is: p.is } : {}), from: [x, y], to: [x2, y2], angle: a, mu: p.mu });
      x = x2; y = y2;
      // a ramp's lip stands over the ground below it: drop straight back down to where it started
      if (p.piece === 'ramp' && !['slope', 'drop', 'gap', 'water'].includes(S.course[i + 1]?.piece)) { seg(`${id}.back`, x, y, x, start[1]); y = start[1]; }
    } else if (P.kind === 'block') {
      const what = p.is || 'box', d0 = REAL_SIZE[what] && typeof REAL_SIZE[what] === 'object' ? REAL_SIZE[what] : REAL_SIZE.box;
      const d = p.is && REAL_SIZE[what] !== d0 ? { length: lengthOf(what) ?? d0.length, height: heightOf(what) ?? d0.height } : d0;   // (a table is a table's size, not a building's)
      const away = p.is && INDOORS.test(what) ? 1 : REAL_SIZE.box.gap;
      const gap = num('gap', away, `the ${what} is ${away} m away (not given)`);
      const L = num('length', d.length, `the ${what} is ${d.length} m long (not given)`), h = num('height', d.height, `the ${what} is ${d.height} m high (not given)`);
      seg(`${id}.lead`, x, y, x + gap, y);
      seg(`${id}.back`, x + gap, y, x + gap, y + h);
      seg(`${id}.roof`, x + gap, y + h, x + gap + L, y + h);
      seg(`${id}.front`, x + gap + L, y + h, x + gap + L, y);
      anchors[`${id}.roof`] = [x + gap, y + h]; anchors[`${id}.far`] = [x + gap + L, y + h]; anchors[id] = [x + gap, y];
      shapes.push({ id, piece: 'box', is: what, from: [x + gap, y], length: L, height: h });
      x += gap + L;
    } else if (P.kind === 'shaft') {
      const d = num('depth', null), w = 1.6;
      if (!fin(d)) throw Object.assign(new Error('the well’s depth'), { code: 'needs-depth' });
      seg(`${id}.lip`, x - 6, y, x, y);
      seg(`${id}.wallL`, x, y, x, y - d);
      seg(`${id}.water`, x, y - d, x + w, y - d, { water: true });
      seg(`${id}.wallR`, x + w, y - d, x + w, y);
      anchors[`${id}.top`] = [x + w / 2, y]; anchors[`${id}.bottom`] = [x + w / 2, y - d]; anchors[id] = [x + w / 2, y];
      shapes.push({ id, piece: 'well', is: p.is || 'well', from: [x, y], width: w, depth: d });
      x += w;
    } else if (P.kind === 'gap') {
      // (straight after a drop it is already at the bottom: "a shelf 1.6 m high, a table 1.2 m away" is floor between them)
      const afterDrop = i > 0 && ['cliff', 'drop', 'tower', 'table', 'roof', 'building', 'wall', 'bridge'].includes(S.course[i - 1]?.piece);
      const L = num('length', REAL_SIZE.gap, `the gap is ${REAL_SIZE.gap} m wide (not given)`); let d = fin(p.depth) ? p.depth : afterDrop ? 0 : WATERS.test(p.is || '') ? (/\b(river|canal|lake|harbour|sea)\b/i.test(p.is) ? 2.5 : 1) : 30;
      // (a river's banks stand a few metres above its water, a stream's or a ditch's a metre: a gorge is only one when it says so)
      // (and a far bank lower than the near one still stands a metre above the water, the near one that much higher again)
      const nxt = S.course[i + 1], low = nxt?.piece === 'drop' && fin(nxt.height) ? nxt.height : 0;
      if (!fin(p.depth) && !afterDrop && WATERS.test(p.is || '') && low > 0) d = Math.max(d, low + 1);
      if (!fin(p.depth) && !afterDrop && WATERS.test(p.is || '')) say(assumed, low > 0 ? `the near bank is ${num3(d)} m above the ${p.is}, the far one ${num3(d - low)} m (not given)` : `the banks are ${num3(d)} m above the ${p.is} (not given)`);
      seg(`${id}.near`, x, y, x, y - d); seg(`${id}.floor`, x, y - d, x + L, y - d, { water: p.is === 'river' }); seg(`${id}.far`, x + L, y - d, x + L, y);
      anchors[`${id}.near`] = [x, y]; anchors[`${id}.far`] = [x + L, y]; anchors[id] = [x, y];
      shapes.push({ id, piece: 'gap', is: p.is, from: [x, y], length: L, depth: d });
      x += L;
    } else if (P.kind === 'spring') {
      const gap = num('gap', REAL_SIZE.spring, `the spring is ${REAL_SIZE.spring} m on (not given)`);
      seg(`${id}.floor`, x, y, x + gap + 3, y, { mu: p.mu });
      anchors[`${id}.contact`] = [x + gap, y]; anchors[id] = [x + gap, y];
      if (p.kAssumed) say(assumed, `the spring’s stiffness is ${p.k} N/m (not given)`);
      shapes.push({ id, piece: 'spring', from: [x + gap, y], k: p.k });
      x += gap + 3;
    }
  });
  // everything rests on the lowest level, at 0
  const low = Math.min(0, ...surfaces.flatMap((s) => [s.y1, s.y2]));
  for (const s of surfaces) { s.y1 -= low; s.y2 -= low; }
  for (const k of Object.keys(anchors)) anchors[k] = [anchors[k][0], anchors[k][1] - low];
  for (const sh of shapes) for (const k of ['from', 'to', 'edge', 'foot']) if (sh[k]) sh[k] = [sh[k][0], sh[k][1] - low];
  // ground before the start, at the level the course starts, so something thrown backwards still lands
  const y0 = (surfaces[0]?.y1 ?? 0);
  surfaces.push({ id: 'behind', x1: -1e6, y1: y0, x2: 0, y2: y0, behind: true });
  // and level ground on past the end of the course, at the level it ends, unless it already goes on for ever
  // (at the far end, the lowest point there: past a box or a wall, the ground it stands on)
  const xe = Math.max(...surfaces.filter((q) => !q.behind).map((q) => Math.max(q.x1, q.x2)));
  if (Number.isFinite(xe) && xe < 1e5) {
    const ye = Math.min(...surfaces.filter((q) => !q.behind).flatMap((q) => [[q.x1, q.y1], [q.x2, q.y2]]).filter(([qx]) => Math.abs(qx - xe) < 1e-9).map(([, qy]) => qy));
    surfaces.push({ id: 'beyond', x1: xe, y1: ye, x2: 1e6, y2: ye, beyond: true }); anchors['beyond'] = [xe, ye];
  }
  return { surfaces, anchors, shapes, low };
}

/** the scene as the engine's world */
export function compile(S0) {
  const S = structuredClone(S0), assumed = [];
  if (S.gOn && fin(S.g)) say(assumed, `g on ${S.gOn} = ${S.g} m s⁻²`);
  const { surfaces, anchors, shapes } = layCourse(S, assumed);
  const things = S.things || [], links = {}, bodies = {};
  const byId = Object.fromEntries(things.map((t) => [t.id, t]));
  const anchor = (a) => {
    if (anchors[a]) return anchors[a].slice();
    const base = String(a).split('.')[0];
    if (anchors[base]) return anchors[base].slice();
    throw Object.assign(new Error(`no point called “${a}”`), { code: 'unknown-anchor', path: a, hint: `Use one of: ${Object.keys(anchors).join(', ')}.` });
  };
  // where each thing starts, in order (a passenger after its vehicle)
  const pos = {}, vel = {}, order = [];
  const visit = (t, seen = new Set()) => { if (order.includes(t)) return; if (seen.has(t.id)) return; seen.add(t.id); if (t.start?.in && byId[t.start.in]) visit(byId[t.start.in], seen); order.push(t); };
  things.forEach((t) => visit(t));
  for (const t of order) {
    const s = t.start || {};
    if (s.in) {
      const host = byId[s.in], hp = pos[host.id], spot = s.spot || 'window';
      const floor = REAL_SIZE.floor[host.is] ?? REAL_SIZE.floor.default;
      // (carried by something already in the air — a drone 50 m up — it starts where that is; a height near the craft's own is taken as above the ground, a small one as above the craft)
      const flown = fin(host.start?.air) && host.start.air > 5 && host.moves && !/\b(?:car|bus|coach|train|tram|lorry|truck|van|taxi|bike|bicycle|cyclist|motorbike)\b/i.test(host.is || ''), aloft = hp && hp[1] > 1e-9 && (ABOARD(host.is) || flown) && ((spot !== 'hand' && spot !== 'floor') || hp[1] > 5);   // (dropped by a witch 50 m up, it falls 50 m)
      const h = aloft ? (fin(s.height) ? (s.height >= hp[1] * 0.5 ? s.height - hp[1] : s.height) : 0)
        : spot === 'roof' ? (fin(s.height) ? s.height : REAL_SIZE[host.is]?.height ?? 1.5) : spot === 'hand' || spot === 'floor' ? floor + (fin(s.height) ? s.height : spot === 'hand' ? REAL_SIZE.hand : 0)
        : fin(s.height) ? s.height : (REAL_SIZE.window[host.is] ?? REAL_SIZE.window.default);
      if (!fin(s.height) && h > 0 && !aloft) say(assumed, `it starts ${h} m above the ${/boat|ship|yacht|ferry|canoe|kayak|raft/i.test(host.is || '') ? 'water' : /train|tram/i.test(host.is || '') ? 'rails' : /car|bus|lorry|truck|van|coach|taxi|motor|bike|cycl/i.test(host.is || '') ? 'road' : 'ground'} in the ${host.is || 'vehicle'} (not given)`);
      // (the window is on its left, the passenger's side: −z for a carrier driving +x, +z driving −x)
      // (one standing still is turned by the 3D to face the camera, its window to the sea: kept where it was)
      const vx = vel[host.id]?.[0] ?? 0, left = vx > 1e-9 ? -1 : 1;
      pos[t.id] = [hp[0], hp[1] + h, s.spot === 'window' || !s.spot ? 0.9 * left : 0];
      vel[t.id] = vel[host.id].slice();
    } else if (s.hangs) {
      pos[t.id] = null;   // placed with its link below
    } else {
      const p = s.at ? anchor(s.at) : [0, surfaces[0] ? surfaces[0].y1 : 0];
      // (an aircraft no height was given for is flying, not parked: at a usual height, said)
      const craft = !s.at && !fin(s.air) && !fin(s.height) && t.moves && !/^(up|down)$/.test(t.moves.dir || '') ? Object.keys(REAL_SIZE.altitude).find((k) => new RegExp(`\\b${k}s?\\b(?![- ]?ski)`, 'i').test(t.is || '')) : null;
      if (craft) { s.air = /\b(paper|toy|model|remote|rc)\b/i.test(t.is || '') ? 2 : REAL_SIZE.altitude[craft]; say(assumed, `the ${t.is} flies ${s.air} m up (not given)`); }
      const hAbove = fin(s.air) ? s.air : fin(s.height) ? s.height : 0;
      if (fin(s.air)) p[1] += s.air; else if (fin(s.height)) p[1] += s.height;
      // this far on along the course from the point (ahead of another, across a field): up or down a slope, along its face
      if (fin(s.along)) {
        const on = s.at && hAbove === 0 ? surfaces.find((q) => q.x2 > q.x1 && Math.abs(q.y2 - q.y1) > 1e-9 && ((Math.abs(q.x1 - p[0]) < 1e-6 && Math.abs(q.y1 - p[1]) < 1e-6) || (s.along < 0 && Math.abs(q.x2 - p[0]) < 1e-6 && Math.abs(q.y2 - p[1]) < 1e-6))) : null, L = on && Math.hypot(on.x2 - on.x1, on.y2 - on.y1);
        if (on && Math.abs(s.along) <= L + 1e-6) { p[0] += (s.along * (on.x2 - on.x1)) / L; p[1] += (s.along * (on.y2 - on.y1)) / L; } else p[0] += s.along;
      }
      if (hAbove === 0 && (t.launch?.by === 'person' || t.launch?.thrown)) { p[1] += REAL_SIZE.hand; say(assumed, `it leaves a hand ${REAL_SIZE.hand} m above the ground (not given)`); }
      pos[t.id] = [p[0], p[1], 0];
      vel[t.id] = [0, 0, 0];
    }
    if (t.moves) {
      const sp = fin(t.moves.speed) ? t.moves.speed : 0;
      vel[t.id] = heading(t.moves.dir, t.moves.angle).map((c) => c * sp);
    }
  }
  for (const sh of shapes) if (sh.piece === 'spring') links[sh.id] = { kind: 'spring', k: sh.k };   // a spring in the course is its own link
  for (const l of S.links || []) {
    if (l.is === 'spring') { links[l.id] = { kind: 'spring', k: fin(l.k) ? l.k : links[l.id]?.k }; continue; }
    const t = byId[l.holds], L = fin(l.length) ? l.length : (say(assumed, `the ${l.is} is 2 m long (not given)`), 2);
    const th = (fin(l.angle) ? l.angle : 0) * rad;
    let P;
    if (l.pivot && anchors[l.pivot]) {
      // a crane's jib or a ceiling: its pivot stands above the point it is over, clear of the ground
      const above = fin(l.above) ? l.above : (say(assumed, `the pivot is ${L + 2} m above ${l.pivot.replace('.', '’s ')} (not given)`), L + 2);
      P = [anchors[l.pivot][0], anchors[l.pivot][1] + above];
    }
    else if (fin(l.pivotHeight)) P = [0, l.pivotHeight];
    else if (fin(l.above) || fin(l.clear)) {
      // no point to stand over: "above" is the pivot's height over the ground, "clear" the lowest point's
      const x0 = 0, y0 = surfaces[0]?.y1 ?? 0;
      // ("above" no longer than the rope would swing it into the ground: it is how far the lowest point is above it)
      P = [x0, y0 + (fin(l.above) && l.above >= L ? l.above : L + (fin(l.clear) ? l.clear : l.above))];
    } else {
      // a crane or a ceiling: the pivot over the start of the course, high enough to swing clear
      P = [anchors[l.over] ? anchors[l.over][0] : 0, (anchors[l.over] ? anchors[l.over][1] : 0) + L + (fin(l.clear) ? l.clear : 1)];
    }
    links[l.id] = { kind: l.is, pivot: [P[0], P[1], 0], L };
    // θ from straight down, positive the way the course runs (the engine's own convention)
    if (t) { pos[t.id] = [P[0] + L * Math.sin(th), P[1] - L * Math.cos(th), 0]; vel[t.id] = [0, 0, 0]; }
  }
  // the surface a thing starts on, when it goes along the course rather than through the air: at rest at the top
  // of a slope, or sent along a floor or up an incline (a launch with no angle, from the surface itself)
  const onSurface = (t) => {
    const s = t.start || {}, L = t.launch;
    if (s.in || s.hangs || fin(s.air) || (fin(s.height) && s.height > 0) || L?.by || L?.thrown) return null;
    const name = s.on || s.at; if (!name) return null;
    const [base, point] = String(name).split('.'), sh = shapes.find((q) => q.id === base), kind = sh && PIECES[sh.piece]?.kind;
    if (!kind) return null;
    const along = L ? (L.angle == null || L.angle === 0) && !/^(up|down|sideways|out)$/.test(L.dir || '') : true;   // (at 0°, along the ground it is on)
    if (!along) return null;
    const ok = s.on || (kind === 'fall' && point === 'top') || (kind === 'rise' && point === 'bottom' && L) || (kind === 'flat' && L && point !== 'end');
    return ok ? surfaces.find((q) => q.id === base) || null : null;
  };
  // something that stands where it is put, and the ground under a point (it rests there, given no motion of its own)
  const STANDS = /\b(car|bus|coach|lorry|truck|van|taxi|jeep|tractor|train|tram|crane|cannon|gun|catapult|trebuchet|tank|house|building|tower|tree|person|man|woman|boy|girl|child|student|teacher|archer|player|thrower|launcher|platform|table|wall)s?\b/i;
  const restsOn = (p) => !!p && surfaces.some((q) => !q.behind && Math.abs(q.x2 - q.x1) > 1e-9 && p[0] >= Math.min(q.x1, q.x2) - 1e-6 && p[0] <= Math.max(q.x1, q.x2) + 1e-6 && Math.abs(q.y1 + ((p[0] - q.x1) * (q.y2 - q.y1)) / (q.x2 - q.x1) - p[1]) < 1e-6);
  // "at 30° to the plane": the angle of the surface it stands on, leading away, added to the one given
  const TO_SURFACE = /^(slope|surface|plane|incline|inclined plane|hill|ramp|the slope|the plane)$/i;
  const surfaceAngle = (p) => {
    if (!p) return 0;
    const sf = surfaces.find((q) => !q.behind && q.x2 > q.x1 + 1e-9 && p[0] >= q.x1 - 1e-6 && p[0] < q.x2 - 1e-6 && Math.abs(q.y1 + ((p[0] - q.x1) * (q.y2 - q.y1)) / (q.x2 - q.x1) - p[1]) < 1e-6);
    return sf ? Math.atan2(sf.y2 - sf.y1, sf.x2 - sf.x1) / rad : 0;
  };
  // the stages: the story where given, else the obvious ones from how each starts
  for (const t of things) {
    let steps = [];
    const launch = t.launch && fin(t.launch.angle) && TO_SURFACE.test(String(t.launch.to ?? t.launch.from ?? t.launch.relative ?? ''))
      ? { ...t.launch, angle: t.launch.angle + surfaceAngle(pos[t.id]) } : t.launch;
    const host = t.start?.in && byId[t.start.in];
    // (told how it is thrown and, for a story, only to wait first: it sets off that much later, and does set off)
    if (launch && !host && t.start && !t.start.hangs && Array.isArray(t.story) && t.story.length === 1 && t.story[0]?.do === 'wait' && !fin(t.start.when)) { const w = t.story[0].until?.time ?? t.story[0].time; if (fin(w) && w > 0) { t.start.when = w; t.story = null; } }
    if (Array.isArray(t.story) && t.story.length) {
      // (a piece of the course named by what it is — "the wall" — is the piece itself)
      const pieceOf = (w) => !w || byId[w] || shapes.some((q) => q.id === w) ? w : shapes.find((q) => q.is === w || q.piece === w)?.id ?? w;
      steps = t.story.map((st) => stageOf(['hit', 'collide', 'bounce'].includes(st?.do) ? { ...st, thing: pieceOf(st.thing), ...(st.on ? { on: pieceOf(st.on) } : {}) } : st, t, byId, links, host, vel));
      // (sent through the air at a wall: it flies there first, then strikes it)
      if (steps[0]?.kind === 'bounce' && steps[0].on && launch && fin(launch.speed) && !host && !t.start?.hangs && ((launch.angle ?? 0) !== 0 || launch.by === 'person' || launch.thrown || fin(t.start?.height) && t.start.height > 0)) steps.unshift({ kind: 'fly' });
      // set off with its launch, unless a vehicle carries it first (then the story's release throws it)
      if (launch && !host && !t.start?.hangs && fin(launch.speed)) vel[t.id] = throwVector(launch.speed, launch.angle, launch.dir || 'forward', 1);
    }
    else if (t.moves && !launch) {
      // braking to a stop on a road with a μ and no deceleration given: it skids, so it slows at μg
      const skid = !fin(t.moves.accel) && t.moves.until === 'stops' && !fin(t.moves.force) && !fin(t.moves.resistance)
        ? (S.course || []).find((p) => PIECES[p?.piece]?.kind === 'flat' && fin(p.mu))?.mu : null;
      const ac = fin(t.moves.accel) ? t.moves.accel : fin(skid) ? -skid * (fin(S.g) ? S.g : 9.8) : 0;
      steps = [{ kind: 'drive', a: heading(t.moves.dir, t.moves.angle).map((c) => c * ac), ...(fin(t.moves.until) ? { until: { t: t.moves.until } } : t.moves.until === 'stops' ? { until: { stop: true } } : comesDown(t, t.moves, ac) ? { until: { hit: 'any' } } : {}) }];
      // (a cow in a UFO's beam, a crate on a hoist: what lifts it holds on, unless the question goes on to its top or its landing)
      const heldUp = t.moves.dir === 'up' && !/rocket|missile|firework|balloon|drone|helicopter|plane|jet(?![- ]?ski)|space|ball\b/i.test(t.is || '') && !(S.asks || []).some((q) => /lands|land|top|highest|max/.test(`${typeof q?.at === 'string' ? q.at : ''} ${q?.q}`) || q?.q === 'time') && (!(S.asks || []).length || (S.asks || []).some((q) => q?.at && typeof q.at === 'object' && q.at.time === t.moves.until));
      // (an aeroplane, a helicopter, a bird: it goes on flying when the timed stage is over — nothing said its engine failed —
      // so its story ends there too, unless the question goes on to a fall or a landing)
      const flyer = STAYS_UP.test(t.is || '') && !/rocket|missile|firework|jet ?pack/i.test(t.is || '') && !(S.asks || []).some((q) => /lands|land|top|highest|max|ground/.test(`${typeof q?.at === 'string' ? q.at : ''} ${q?.q}`) || q?.q === 'time');
      // a rocket whose fuel runs out: after its powered time it is free (unless on the ground). A lift is held by its
      // cable, so its story ends there, where the question's timed stage ends ("the cable snaps" is a story of its own)
      if (fin(t.moves.until) && !CABLED.test(t.is || '') && !heldUp && !flyer && (/^(up|down)$/.test(t.moves.dir || '') || (pos[t.id]?.[1] ?? 0) > 1e-9)) steps.push({ kind: 'fly' });
    }
    else if (host && !launch && !fin(t.start.when) && !(t.start.height > 0) && /^(floor|seat|deck|bed|back|boot|roof|trailer)$/.test(t.start.spot || '')) {
      // put down on its floor or a seat, never thrown or let go: it goes where the vehicle goes
      steps = [{ kind: 'ride', on: host.id }];
    }
    else if (host) {
      const when = fin(t.start.when) ? t.start.when : 0;
      if (launch && launch.speed == null) say(assumed, `no speed is given for the throw: it is let go moving with the ${host.is || 'vehicle'}`);
      const fwd = vel[host.id][0];
      steps = [{ kind: 'ride', on: host.id, until: { t: when } }, { kind: 'release', throw: launch ? throwVector(launch.speed ?? 0, launch.angle, launch.dir || (launch.angle == null && t.start.spot !== 'hand' ? 'sideways' : 'forward'), fwd) : [0, 0, 0] }, CLOSED(host.is, t.start.spot) ? { kind: 'fly', until: { meets: host.id, lift: REAL_SIZE.floor[host.is] ?? REAL_SIZE.floor.default } } : { kind: 'fly' }];
    } else if (t.start?.hangs) {
      steps = [{ kind: 'swing', link: t.start.hangs, until: { bottom: true } }];
    } else if (onSurface(t)) {
      // on the course itself: it slides (or is sent along it), round each join, off each edge
      const sf = onSurface(t);
      if (launch && fin(launch.speed)) { const d = [sf.x2 - sf.x1, sf.y2 - sf.y1], L = Math.hypot(...d), f = /^back/.test(launch.dir || '') ? -1 : 1; vel[t.id] = [f * launch.speed * d[0] / L, f * launch.speed * d[1] / L, 0]; }
      steps = [{ kind: 'follow', on: sf.id }];
    } else if (launch) {
      steps = [{ kind: 'fly' }];
      // (thrown, with no speed given: an ordinary one, said and theirs to change — never a silent 0)
      if (launch.speed == null) {
        const up = pos[t.id]?.[1] ?? 0, v = launch.dir === 'up' || launch.angle > 0 ? 8 : up > 0 && up < 3 ? 2 : 8;
        launch.speed = v; const text = `it is thrown at ${v} m/s (not given)`; say(assumed, text);
        (S.fills ??= []).push({ path: `things[${S.things.indexOf(t)}].launch.speed`, value: v, unit: 'm/s', word: 'the speed of the throw', text });
      }
      // (off the lip of a ramp, with no angle of its own: the way the ramp points)
      const [base, point] = String(t.start?.at || '').split('.'), lip = point === 'lip' && launch.angle == null && !launch.dir && !launch.by && !launch.thrown && !fin(t.start?.air) && !(t.start?.height > 0) ? shapes.find((q) => q.id === base) : null;
      vel[t.id] = throwVector(launch.speed ?? 0, lip && fin(lip.angle) ? lip.angle : launch.angle, launch.dir || 'forward', 1);
    } else if ((pos[t.id]?.[1] ?? 0) > 1e-9 && !(STANDS.test(String(t.is || t.id)) && restsOn(pos[t.id]) && !(S.asks || []).concat(S.given || []).some((a) => a && a.at === 'lands' && (a.thing === t.id || (a.thing == null && S.things.length === 1))))) steps = [{ kind: 'fly' }];
    // (a car parked on a cliff top, a crane, a person standing there — given no motion — stays where it is: steps none, at rest; one asked about as it lands has stepped off)
    // bounces: off whatever it lands on, e from the thing or the course, as many times as asked (3 if only e is given)
    const eB = fin(t.e) ? t.e : S.course.map((p) => p.e).find(fin);
    const nB = eB === 0 ? 0 : fin(t.bounces) ? t.bounces : fin(eB) && steps.at(-1)?.kind === 'fly' ? 3 : 0;   // (e = 0: it lands, and that is that)
    if (nB > 0 && steps.at(-1)?.kind === 'fly') {
      if (!fin(eB)) say(assumed, 'the bounces are perfectly elastic, e = 1 (not given)');
      for (let k = 0; k < nB; k++) steps.push({ kind: 'bounce', e: fin(eB) ? eB : 1 }, { kind: 'fly' });
    }
    // set off later than the others: at rest (or carried on as it was) until then
    const when = t.start && !t.start.in && fin(t.start.when) ? t.start.when : 0;
    if (when > 0) { const v0 = vel[t.id] || [0, 0, 0]; steps.unshift({ kind: 'wait', until: { t: when } }, { kind: 'release', throw: v0 }); vel[t.id] = [0, 0, 0]; }
    bodies[t.id] = { m: fin(t.mass) ? t.mass : 1, p: pos[t.id] || [0, 0, 0], v: vel[t.id] || [0, 0, 0], steps, is: t.is };
  }
  // (a note may carry the number it took and where that goes in the question's own scene: a value to change)
  const fills = [...(S.fills || [])];
  for (const t of S.things || []) for (const n of t?.notes || []) {
    const text = `the ${t.is || t.id}: ${typeof n === 'string' ? n : n.text}`;
    say(assumed, text);
    if (n && typeof n === 'object' && n.path && !fills.some((f) => f.path === n.path)) fills.push({ ...n, text });
  }
  for (const s of S.took || []) assumed.push(String(s));   // (what the reader took for granted, said: js/scene/setups-break.js)
  return { world: { g: fin(S.g) ? S.g : 9.8, surfaces, links, bodies }, anchors, shapes, assumed, fills };
}

/** one stage of a story, as the engine has it */
function stageOf(st, t, byId, links, host, vel) {
  // (a stage's seconds are counted from when that stage begins: "drive until 3" is a 3 s burn)
  const until = (u) => u == null ? undefined : fin(u) ? { dt: u } : (u?.height === 'max' || u?.height === 'top') ? { top: true } : u === 'lands' ? { hit: 'any' } : u === 'top' ? { top: true } : u === 'bottom' ? { bottom: true } : u === 'turn' ? { turn: true } : u === 'end' ? { end: true } : u === 'stops' ? { stop: true }
    : typeof u === 'object' ? { ...(fin(u.height) ? { y: u.height, dir: u.dir } : {}), ...(fin(u.time) ? { dt: u.time } : {}), ...(fin(u.distance) ? { dist: u.distance } : {}), ...(fin(u.angle) ? { angle: u.angle } : {}), ...(u.lands ? { hit: [].concat(u.lands) } : {}) } : undefined;
  switch (st.do) {
    case 'ride': return { kind: 'ride', on: st.on || host?.id, until: fin(st.until) ? { t: st.until } : until(st.until) || { t: 0 } };
    case 'release': case 'throw': case 'let go': {
      const fwd = host ? vel[host.id][0] : 1;
      return { kind: 'release', throw: fin(st.speed) ? throwVector(st.speed, st.angle, st.dir, fwd) : [0, 0, 0] };
    }
    case 'fly': return { kind: 'fly', until: until(st.until) };
    case 'drive': {
      // (its own heading where it says one — down the glide path, then level along the runway — else the vehicle's)
      const own = st.dir != null || st.angle != null;
      const d = heading(own ? st.dir || 'forward' : t.moves?.dir, own ? st.angle : t.moves?.angle), ac = fin(st.accel) ? st.accel : 0;
      const leg = ac ? null : fin(st.speed) ? st.speed : fin(st.until?.distance) && st.until.time > 0 ? st.until.distance / st.until.time : null;
      return { kind: 'drive', a: d.map((c) => c * ac), ...(leg != null ? { speed: leg, dir: d } : {}), ...(own ? { along: d } : {}), until: until(st.until), ...(typeof st.name === 'string' ? { name: st.name } : {}) };
    }
    case 'slide': return { kind: 'slide', on: st.on, mu: st.mu, until: until(st.until) };
    case 'swing': return { kind: 'swing', link: st.on, until: until(st.until) || { bottom: true } };
    case 'spring': if (fin(st.compressed) || fin(st.from)) {
      // a spring gun: held compressed, then let go
      const a = fin(st.angle) ? st.angle * rad : 0, f = /^back/.test(st.dir || '') ? -1 : 1;
      return { kind: 'fire', link: st.on, x0: fin(st.compressed) ? st.compressed : st.from, mu: st.mu, dir: st.dir === 'up' ? [0, 1, 0] : [f * Math.cos(a), Math.sin(a), 0] };
    }
    return { kind: 'spring', link: st.on, mu: st.mu, ...(st.until === 'leaves' || st.until === 'rebound' || st.until === 'back' ? { until: 'leaves' } : {}) };
    case 'hit': case 'collide': case 'bounce':
      // a thing is struck; a wall, a floor, a trampoline is bounced off
      return byId[st.thing] ? { kind: 'collide', with: st.thing, e: st.e } : { kind: 'bounce', on: st.thing || st.on, e: st.e };
    case 'wait': return { kind: 'wait', until: st.until === 'hit' || st.hitBy ? { hitBy: st.hitBy || st.by } : fin(st.until) ? { t: st.until } : fin(st.until?.time) || fin(st.time) ? { dt: st.until?.time ?? st.time } : undefined };
    default: return { kind: st.do };
  }
}

// ---------------------------------------------------------------- answers

/** the event an ask means: the n-th of its kind (the first by default) */
function eventFor(run, thing, at, n = 1) {
  const evs = run.events.filter((e) => e.body === thing);
  const kinds = { lands: ['lands'], land: ['lands'], landing: ['lands'], hits: ['lands', 'collides'], top: ['top', 'turn', 'stops'], highest: ['top', 'turn', 'stops'], release: ['released'], bottom: ['bottom', 'end'], end: ['end'], compressed: ['compressed'], stops: ['stops'], collision: ['collides', 'bounces', 'lands'], collides: ['collides', 'bounces'], hit: ['collides', 'bounces', 'lands'], impact: ['collides', 'bounces', 'lands'], turn: ['turn'], bounce: ['bounces'], bounces: ['bounces'], rebound: ['bounces', 'leaves'], leaves: ['leaves', 'released'], rest: ['stops'], 'comes to rest': ['stops'], stop: ['stops'], 'lifts off': ['lifts off'], 'lift off': ['lifts off'], liftoff: ['lifts off'], 'take off': ['lifts off'], takeoff: ['lifts off'], 'takes off': ['lifts off'], 'leaves the ground': ['lifts off'], touchdown: ['lands'], 'touches down': ['lands'] };
  const want = kinds[at] || [at];
  return evs.filter((e) => want.includes(e.kind) || want.includes(e.was))[Math.max(0, (fin(n) ? n : 1) - 1)] || null;
}

/** the top of a flight that nothing marks: where it stops rising (its speed there is what it goes along at) */
function topOf(run, thing, start) {
  const b = run.bodies[thing]; if (!(start?.v?.[1] > 1e-9)) return null; const t = firstCross((x) => b.at(x)?.v?.[1] ?? null, start.t, horizon(run)); if (t == null) return null; const q = b.at(t); return { t, p: q.p, v: [q.v[0], 0, ...q.v.slice(2)], kind: 'top' };
}

/** a point of the course named as the moment ("at the ramp's lip", "ramp.top", "the cliff edge"): when it first passes over it */
function passes(run, thing, at, compiled, t0 = 0) {
  if (typeof at !== 'string') return null;
  const an = compiled?.anchors || {}, words = at.replace(/[’']s\b/g, '').replace(/^the\s+/, '').trim().split(/[.\s]+/);
  const key = an[at] ? at : an[words.join('.')] ? words.join('.') : null;
  const SAME = { lip: ['top', 'end'], top: ['lip', 'end', 'edge'], edge: ['lip', 'top', 'end'], bottom: ['start', 'foot'], foot: ['bottom', 'start'], end: ['lip', 'edge'] };
  const k = key || (words.length === 2 ? [words[1], ...(SAME[words[1]] || [])].map((w) => `${words[0]}.${w}`).find((n) => an[n]) : null);
  if (!k) return null;
  const x = an[k][0], b = run.bodies[thing], H = horizon(run);
  const p0 = b.at(t0)?.p; if (!p0) return null;
  if (Math.abs(p0[0] - x) < 1e-9) return { t: t0, ...b.at(t0), kind: 'passes' };
  const t = firstCross((t) => { const q = b.at(t); return q ? q.p[0] - x : null; }, t0, H);
  if (t == null) return null;
  const q = b.at(t); return { t, p: q.p, v: q.v, kind: 'passes' };
}

/** how long the run goes on for looking (a vehicle driving for ever: long enough for anything to meet it) */
const horizon = (run) => Math.max(Number.isFinite(run.end) ? run.end : 0, 1) * 1.5 + 60;

/** the first moment after t0 at which f changes sign (scanned, then halved) */
function firstCross(f, t0, t1, n = 20000) {
  let a = t0 + 1e-6, fa = f(a);
  for (let i = 1; i <= n; i++) {
    const b = t0 + ((t1 - t0) * i) / n, fb = f(b);
    if (fb != null && Math.abs(fb) < 1e-12 && fa != null && Math.abs(fa) >= 1e-12) return b;   // (reaches it exactly and stays: a wall it stops against)
    if (fa != null && fb != null && (fa === 0 || Math.sign(fa) !== Math.sign(fb))) {
      let lo = a, hi = b, flo = fa;
      for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2, fm = f(m); if (fm == null) break; if (Math.sign(fm) === Math.sign(flo)) { lo = m; flo = fm; } else hi = m; }
      return (lo + hi) / 2;
    }
    a = b; fa = fb;
  }
  return null;
}

/** when two bodies are in the same place: along the line they are apart in (one catches, they meet, one overtakes) */
function meeting(run, A, B, t0 = 0) {
  const a = run.bodies[A], b = run.bodies[B];
  if (!a || !b) return null;
  const H = horizon(run);
  let axis = 0, big = -1;
  for (let i = 0; i <= 200; i++) { const t = t0 + (H * i) / 200, p = a.at(t), q = b.at(t); if (!p || !q) continue; for (const k of [0, 1]) { const d = Math.abs(p.p[k] - q.p[k]); if (d > big) { big = d; axis = k; } } }
  const apartAt = (t) => { const p = a.at(t), q = b.at(t); return p && q ? p.p[axis] - q.p[axis] : null; };
  let t = firstCross(apartAt, t0, t0 + H);
  // (still closing when the look ends — a snail after a slug: on to when they would be level, and look again there)
  for (let k = 0; t == null && k < 4; k++) {
    const T = t0 + H * 4 ** k, d1 = apartAt(T), d0 = apartAt(T - 1);
    if (d1 == null || d0 == null || !(Math.abs(d1) < Math.abs(d0))) break;
    const more = Math.abs(d1) / (Math.abs(d0) - Math.abs(d1)); if (!(more < 1e7)) break;
    t = firstCross(apartAt, T, T + more * 1.5 + 1);
  }
  if (t == null) return null;
  const s = a.at(t), o = b.at(t);
  // level along one line is not meeting if they are apart on the other: a stone that passes over a boat
  const apart = Math.hypot(...[0, 1, 2].filter((k) => k !== axis).map((k) => (s.p[k] ?? 0) - (o.p[k] ?? 0)));
  const p0 = a.at(t0), q0 = b.at(t0), sep0 = p0 && q0 ? Math.hypot(p0.p[0] - q0.p[0], p0.p[1] - q0.p[1]) : 0;
  if (apart > 0.25 + 0.01 * sep0) return { miss: apart, t };
  return { t, p: s.p, v: s.v, kind: 'meets', with: B };
}

/** where a body is when it has gone a distance d from where it set off: across the ground, or up or down for a thing that only goes up and down */
function atDistance(run, thing, p0, d) {
  const b = run.bodies[thing], H = horizon(run);
  let flat = false; for (let i = 0; i <= 50 && !flat; i++) { const s = b.at((H * i) / 50); if (s && Math.abs(s.p[0] - p0[0]) > 1e-6) flat = true; }
  const t = firstCross((t) => { const s = b.at(t); return s ? (flat ? Math.abs(s.p[0] - p0[0]) : Math.abs(s.p[1] - p0[1])) - d : null; }, 0, H);
  if (t == null) return null;
  const s = b.at(t);
  return { t, p: s.p, v: s.v, kind: 'distance' };
}

/** when a body is at a height above the ground (on the way down unless "up" is said) */
function atHeight(run, thing, h, dir, t0 = 0) {
  const b = run.bodies[thing], H = horizon(run);
  let from = t0;
  for (let k = 0; k < 4; k++) {
    const t = firstCross((t) => { const s = b.at(t); return s ? s.p[1] - h : null; }, from, t0 + H);
    if (t == null) return null;
    const s = b.at(t);
    if (!dir || (dir === 'up' ? s.v[1] > 0 : s.v[1] <= 0)) return { t, p: s.p, v: s.v, kind: 'height' };
    from = t + 1e-6;
  }
  return null;
}

/** the highest point of a body's path after a time (sampled, then refined) */
function highest(run, thing, after = 0, before = Infinity) {
  const b = run.bodies[thing];
  let best = -Infinity, tb = 0;
  const end = Math.min(Number.isFinite(run.end) && run.end > after ? run.end : after + 10, before);
  for (let i = 0; i <= 4000; i++) { const t = after + ((end - after) * i) / 4000, s = b.at(t); if (s && s.p[1] > best) { best = s.p[1]; tb = t; } }
  // (its own moments too — where it stops, turns, tops out — which a long run's samples can step over)
  for (const e of run.events) if (e.body === thing && e.t >= after && e.t <= end) { const s = b.at(e.t); if (s && s.p[1] > best) { best = s.p[1]; tb = e.t; } }
  return { y: best, t: tb };
}

/** answer each ask from the run (all numbers the engine's) */
export function answer(S, run, compiled) {
  const out = [];
  // its mass: given, else the forces block's, else a typical one for what it is (said once, as assumed)
  const massFor = (id) => {
    const i = (S.things || []).findIndex((x) => x.id === id), t = S.things?.[i];
    if (fin(t?.mass) && t.mass > 0) return t.mass;
    const k = massOf(t?.is) ?? massOf(id) ?? 1;
    const said = `its mass is ${k} kg, typical for ${/^[aeiou]/i.test(t?.is || '') ? 'an' : 'a'} ${t?.is || 'thing like it'} (not given)`;
    if (!(compiled.assumed ||= []).includes(said)) {
      compiled.assumed.push(said);
      if (i >= 0) (compiled.fills ||= []).push({ text: said, path: `things[${i}].mass`, value: k, unit: 'kg', word: 'mass' });
    }
    return k;
  };
  for (const a of S.asks || []) {
    const thing = a.thing || S.things?.[0]?.id, b = run.bodies[thing];
    if (!b) {
      // a piece of the course asked about ("the height of the drop", "how long is the ramp"): the piece itself, as solved
      const pc = (S.course || []).find((p) => p && ((p.id || p.piece) === thing || p.is === thing || p.piece === thing));
      const k = { height: 'height', 'max height': 'height', drop: 'height', depth: 'depth', length: 'length', distance: 'length', angle: 'angle', gap: 'gap', width: 'gap' }[a.q];
      const v = pc && k ? (fin(pc[k]) ? pc[k] : k === 'height' && fin(pc.depth) ? pc.depth : null) : null;
      if (fin(v)) { out.push({ ask: a, ok: true, value: v, unit: k === 'angle' ? '°' : 'm' }); continue; }
      out.push({ ask: a, ok: false, why: `nothing called “${thing}”` }); continue;
    }
    const start = run.events.find((e) => e.body === thing && e.kind === 'released') || { t: 0, ...b.at(0) };
    const DRIVING = ['driving force', 'tension', 'thrust', 'lift', 'engine force', 'braking force', ...(a.q === 'power' && Math.hypot(...(b.at(0)?.v || [0])) > 1e-9 ? ['power'] : [])];
    // (never seen to land: a plane that takes off is asked about as it lifts off; a thing thrown up and caught on its way down, as it is caught)
    const unlanded = () => { const es = run.events.filter((e) => e.body === thing); if (es.some((e) => e.kind === 'lands')) return null; if (es.some((e) => e.kind === 'lifts off')) return 'takes off'; const z = es.at(-1); return z?.kind === 'height' && z.v?.[1] < 0 && es.some((e) => e.kind === 'released') ? 'end' : null; };
    const at = a.at || (['angle', 'acceleration', 'force', ...DRIVING].includes(a.q) ? 'start' : /^(?:average|mean) speed$/.test(a.q) ? 'end' : /^(?:power|work)$/.test(a.q) ? 'driven' : unlanded() || 'lands');
    // ("at what angle must it be fired": the launch; "its acceleration": as it sets off)
    // by how long one beats another over the same course: when each gets to the place, from the same start
    if (a.q === 'lead') {
      const o = run.bodies[a.with || a.other], d = at && typeof at === 'object' ? at.distance : null; if (!o || !fin(d)) { out.push({ ask: a, ok: false, why: 'say who against, and how long the race is' }); continue; }
      const xa = b.at(0).p[0], xb = o.at(0).p[0], X = Math.min(xa, xb) + d, slow = Math.min(...[b, o].map((q) => Math.abs(q.at(0).v?.[0] || 0)).filter((x) => x > 0)), H = Math.max(horizon(run), Number.isFinite(slow) ? Math.min((1.1 * d) / slow, 1e6) : 0), when = (q) => firstCross((t) => { const w = q.at(t); return w ? w.p[0] - X : null; }, 0, H), ta = when(b), tb = when(o);
      if (ta == null || tb == null) { out.push({ ask: a, ok: false, why: `they do not both get to ${num3(d)} m` }); continue; }
      run.end = Math.max(run.end || 0, ta, tb); out.push({ ask: a, ok: true, value: Math.abs(ta - tb), unit: 's', t: Math.max(ta, tb), first: ta <= tb ? thing : a.with || a.other }); continue;
    }
    // for how long it is above a height: from passing it going up to passing it coming down
    if (a.q === 'time above') {
      const h0 = fin(a.height) ? a.height : at && typeof at === 'object' ? at.height : null, h = fin(h0) ? (a.from === 'start' || at?.from === 'start' ? start.p[1] + h0 : h0) : null; if (h == null) { out.push({ ask: a, ok: false, why: 'say above what height' }); continue; }
      const up = start.p[1] > h ? { t: start.t } : atHeight(run, thing, h, 'up', start.t), dn = up && atHeight(run, thing, h, 'down', up.t + 1e-6);
      out.push(up && dn ? { ask: a, ok: true, value: +(dn.t - up.t).toPrecision(10), unit: 's', t: dn.t } : { ask: a, ok: false, why: `it is never above ${num3(h)} m` }); continue;
    }
    let E = at === 'start' || (at === 'release' && !run.events.some((e) => e.body === thing && e.kind === 'released')) ? { t: start.t, p: start.p, v: start.v }
      : at === 'meet' || at === 'meets' || at === 'catch' ? meeting(run, thing, a.with || a.other, start.t)
      : at && typeof at === 'object' && (at.meet || at.meets || at.with) ? meeting(run, thing, at.meet || at.meets || at.with, start.t)
      : typeof at === 'string' && !eventFor(run, thing, at, a.n) && !['meet', 'meets', 'catch', 'start', 'end', 'driven', 'release'].includes(at) && (() => { const who = [...new Set(run.events.filter((e) => e.body !== thing && eventFor(run, e.body, at, a.n)).map((e) => e.body))]; return who.length === 1; })()
        ? (() => { const o = run.events.find((e) => e.body !== thing && eventFor(run, e.body, at, a.n)); const ev = eventFor(run, o.body, at, a.n); const q = b.at(ev.t); return { t: ev.t, p: q.p, v: q.v, kind: 'of' }; })()
      : a.of && run.bodies[a.of] ? (() => { const o = at === 'meet' ? null : eventFor(run, a.of, at, a.n); if (!o) return null; const q = b.at(o.t); return { t: o.t, p: q.p, v: q.v, kind: 'of' }; })()
      // a moment by the clock: "after 2 s", from when it set off
      : at && typeof at === 'object' && fin(at.time) ? (() => { const q = b.at(start.t + at.time); return q ? { t: start.t + at.time, p: q.p, v: q.v, kind: 'time' } : null; })()
      : at && typeof at === 'object' && fin(at.distance) ? atDistance(run, thing, start.p, at.distance)
      : at && typeof at === 'object' && fin(at.height) ? atHeight(run, thing, at.height < 0 || at.from === 'start' ? start.p[1] + at.height : at.height, at.dir, start.t)
      : at === 'driven' ? run.events.find((e) => e.body === thing) || null   // (as the engine's own stage ends, before it is let go)
      : at === 'end' ? run.events.filter((e) => e.body === thing).at(-1) || null
      : eventFor(run, thing, at, a.n) || passes(run, thing, at, compiled, start.t) || (/^(?:top|highest)$/.test(at) ? topOf(run, thing, start) : null);
    if (E?.kind === 'meets' && fin(E.t) && E.t > (run.end || 0) && E.t < 1e7) run.end = E.t;   // (played as far as the moment asked about)
    if (E?.miss != null) { out.push({ ask: a, ok: true, value: null, why: `they never meet: when level they are ${num3(E.miss)} m apart`, miss: E.miss, t: E.t }); continue; }
    // (a height asked at a moment that never comes is not the greatest height)
    const atAMoment = a.at && !['lands', 'top', 'highest', 'max', 'peak'].includes(a.at);
    if (!E && (!['height', 'max height', 'clearance'].includes(a.q) || (a.q === 'height' && atAMoment))) { out.push({ ask: a, ok: false, why: at === 'meet' ? `it never meets ${a.with}` : `it never ${typeof at === 'object' ? (fin(at.distance) ? `goes ${at.distance} m` : fin(at.height) ? `is at a height of ${at.height} m` : 'gets there') : NEVER[at] || at}` }); continue; }
    let value = null, unit = '';
    switch (a.q) {
      case 'time': value = E.t - (a.from === 'start' ? 0 : a.from === 'top' ? (eventFor(run, thing, 'top', a.n) || topOf(run, thing, start) || start).t : start.t); unit = 's'; break;   // ('top': how long it is coming down for)
      // the whole way there over the whole time, its rests included
      case 'average speed': case 'mean speed': {
        const T = E.t - start.t, N = 2000; let L = 0, q0 = b.at(start.t)?.p;
        // (each stage's own ends among the steps, so a turn between two of them is not cut across)
        const ts = [...Array.from({ length: N }, (_, i) => start.t + (T * (i + 1)) / N), ...(run.bodies?.[a.thing]?.segs || b.segs || []).map((s) => s.t1).filter((x) => x > start.t && x < E.t)].sort((x, y) => x - y);
        for (const x of q0 ? ts : []) { const q = b.at(x)?.p; if (!q) break; L += vec.len(vec.sub(q, q0)); q0 = q; }
        value = T > 0 ? +(L / T).toPrecision(9) : null; unit = 'm s^-1'; break;
      }
      case 'distance': case 'range': {
        // measured from: another thing (where it is then), a point of the course ("cliff.edge", "hill.bottom"), an earlier landing, or where it set off
        // ("how far up the hill" with no from: from where the hill begins)
        // ("how far along the ground" of what came down a slope first: from where the ground begins)
        const T0 = S.things?.find((t) => t.id === thing)?.start, first = (S.course || []).find((p) => p && (p.id || p.piece) === String(T0?.at || T0?.on || '').split('.')[0]), floor = E && !a.from && a.along === 'ground' && ['stops', 'end'].includes(E.kind) && ['fall', 'rise'].includes(PIECES[first?.piece]?.kind) ? (compiled.world.surfaces || []).find((q) => !q.behind && !q.beyond && Math.abs(q.y2 - q.y1) < 1e-9 && E.p[0] >= Math.min(q.x1, q.x2) - 1e-6 && E.p[0] <= Math.max(q.x1, q.x2) + 1e-6 && Math.abs(E.p[1] - q.y1) < 0.05) : null;
        const alongPiece = !a.from && a.along && !['ground', 'slope', 'surface'].includes(a.along) && compiled.anchors[a.along] ? a.along : null;
        const anchorAt = (a.from && (compiled.anchors[a.from] || compiled.anchors[String(a.from).split('.')[0]])) || (alongPiece && compiled.anchors[alongPiece]);
        const evFrom = fin(a.fromLanding) ? eventFor(run, thing, 'lands', a.fromLanding) : null;
        // (it slid or rolled first, then flew: "lands 2 m away" is from where it left the surface, the edge or the lip)
        const steps0 = compiled.world.bodies[thing]?.steps || [];
        const tookOff = !a.from && !alongPiece && E && ['lands', 'land', 'landing'].includes(at) && ['slide', 'follow'].includes(steps0[0]?.kind)
          ? run.events.filter((e) => e.body === thing && e.t < E.t - 1e-9 && ['leaves', 'end', 'distance', 'released', 'edge'].includes(e.kind)).at(-1) : null;
        const other = !a.from && a.with && !/^(meets?|catch)$/.test(at) && run.bodies[a.with] ? a.with : null;   // ("how far apart are they")
        if (other) {
          // (both of them coming to a stop: how far apart once the second has)
          const o = at === 'stops' ? eventFor(run, other, at) : at === 'end' ? run.events.filter((e) => e.body === other).at(-1) : null, m = o && o.t > E.t ? o.t : E.t, me = m > E.t ? b.at(m) : E;
          value = vec.len(vec.sub(me.p, run.bodies[other].at(m).p)); unit = 'm'; if (m > E.t) E = { ...E, t: m, p: me.p, v: me.v }; break; }
        const ref = floor ? [E.p[0] >= start.p[0] ? Math.min(floor.x1, floor.x2) : Math.max(floor.x1, floor.x2), floor.y1, 0] : a.from && run.bodies[a.from] ? run.bodies[a.from].at(E.t).p : anchorAt ? [anchorAt[0], anchorAt[1], 0] : evFrom ? evFrom.p : a.from === 'start' ? b.at(0).p : tookOff ? tookOff.p : start.p;
        // along a slope (it stops, reaches the end, meets the spring): the distance along it; through the air: over the ground
        // (it lands on a slope: "how far down the slope" — measured along it)
        const landSf = E.kind === 'lands' && compiled.world?.surfaces?.find((q) => q.id === E.on);
        const ontoSlope = landSf && Math.abs(landSf.y2 - landSf.y1) > 1e-9 && Math.abs(landSf.x2 - landSf.x1) > 1e-9 && !a.along;
        const onSlope = (['stops', 'end', 'compressed', 'leaves'].includes(E.kind) || evFrom || alongPiece || ontoSlope || a.along === 'slope' || a.along === 'surface') && a.along !== 'ground';
        value = a.along === 'ground' || a.q === 'range' ? Math.abs(E.p[0] - ref[0]) : onSlope ? vec.len(vec.sub(E.p, ref)) : Math.hypot(E.p[0] - ref[0], E.p[2] - ref[2]);
        if (a.signed) value = E.p[0] - ref[0];
        unit = 'm'; break;
      }
      case 'height': case 'max height': {
        const ref = a.from === 'ground' ? 0 : a.from === 'start' || a.q === 'max height' ? start.p[1] : 0;
        // two of them, one above the other: how far apart
        if (E && a.q === 'height' && !a.from && a.with && a.with !== thing && run.bodies[a.with] && at && typeof at === 'object' && fin(at.time)) { value = Math.abs(E.p[1] - run.bodies[a.with].at(E.t).p[1]); unit = 'm'; break; }
        // above another thing: a train, a lift, a platform — above where it was let go in it, if it started in it
        if (E && a.q === 'height' && a.from && run.bodies[a.from]) {
          const o = run.bodies[a.from], inIt = S.things?.find((t) => t.id === thing)?.start?.in === a.from;
          value = E.p[1] - o.at(E.t).p[1] - (inIt ? start.p[1] - o.at(start.t).p[1] : 0); unit = 'm'; break;
        }
        if (E && a.q === 'height' && at !== 'lands' && at !== 'top') { value = E.p[1] - (a.from === 'start' ? start.p[1] : 0); unit = 'm'; break; }
        // the greatest height, after the n-th bounce if asked ("how high does it go after the second bounce")
        const after = fin(a.afterBounce) ? eventFor(run, thing, 'bounce', a.afterBounce)?.t ?? null : start.t;
        if (after == null) { out.push({ ask: a, ok: false, why: `it does not bounce ${a.afterBounce} times` }); continue; }
        const next = fin(a.afterBounce) ? eventFor(run, thing, 'bounce', a.afterBounce + 1)?.t ?? Infinity : Infinity;
        const h = highest(run, thing, after, next);
        value = h.y - (fin(a.afterBounce) ? 0 : ref); unit = 'm'; break;
      }
      case 'clearance': {
        // how far over the top of a wall (a box in the course) it passes: below zero, it hits it
        const sh = compiled.shapes.find((q) => q.id === a.over) || compiled.shapes.find((q) => q.piece === 'box');
        if (!sh) { out.push({ ask: a, ok: false, why: 'there is nothing in the course to clear' }); continue; }
        const top = sh.from[1] + sh.height, xs = a.face === 'front' ? [sh.from[0]] : [sh.from[0], sh.from[0] + sh.length];   // (a net so far away is met at that distance, whatever it is thick)
        const b2 = run.bodies[thing], H = horizon(run);
        let low = Infinity;
        for (const X of xs) { const t = firstCross((t) => { const q = b2.at(t); return q ? q.p[0] - X : null; }, start.t, start.t + H); if (t != null) low = Math.min(low, b2.at(t).p[1] - top); }
        const landedOn = run.events.find((e) => e.body === thing && e.kind === 'lands' && String(e.on).startsWith(`${sh.id}.`));
        if (low === Infinity && landedOn) low = landedOn.on === `${sh.id}.roof` ? 0 : -Infinity;
        value = low === Infinity ? null : low; unit = 'm'; break;
      }
      case 'drop': value = start.p[1] - E.p[1]; unit = 'm'; break;
      // at an impact with a floor, a wall, a trampoline: the speed as it strikes; at the bounce or rebound, the speed it leaves with
      case 'speed': value = vec.len(E.kind === 'bounces' && E.vIn && !a.after && (a.before || ['collision', 'collides', 'hit', 'impact', 'lands', 'land'].includes(at)) ? E.vIn : E.v); unit = 'm s^-1'; break;
      // below the horizontal as it lands or strikes; above it at the start, as it is fired (an elevation)
      case 'angle': value = (Math.atan2((at === 'start' || at === 'release' || at === 'leaves' ? 1 : -1) * E.v[1], Math.hypot(E.v[0], E.v[2])) * 180) / Math.PI; unit = '°'; break;
      case 'kinetic energy': value = 0.5 * massFor(thing) * vec.len(E.v) ** 2; unit = 'J'; break;
      case 'potential energy': value = massFor(thing) * (compiled.world.g ?? 9.8) * E.p[1]; unit = 'J'; break;
      case 'momentum': value = massFor(thing) * vec.len(E.v); unit = 'kg m s^-1'; break;
      case 'compression': value = E.compression; unit = 'm'; break;
      case 'acceleration': case 'force': {
        // its acceleration then, from the run itself: the change in its velocity over a moment inside the
        // stage it is in (just before a moment a stage ends at, just after one it begins at); the force is m a
        const h = 1e-4, [t0, t1] = E.t >= 2 * h ? [E.t - 2 * h, E.t - h] : [E.t + h, E.t + 2 * h];
        const v0 = b.at(t0)?.v, v1 = b.at(t1)?.v;
        if (!v0 || !v1) { value = null; break; }
        const dv = vec.sub(v1, v0), acc = vec.len(dv) / (t1 - t0), sp = vec.len(v1);
        // along its own line (a car braking, a lift slowing) it is signed: negative while it slows down
        const along = sp > 1e-9 ? (dv[0] * v1[0] + dv[1] * v1[1] + dv[2] * v1[2]) / sp / (t1 - t0) : acc;
        const signed = Math.abs(Math.abs(along) - acc) < 1e-6 * Math.max(1, acc) ? along : acc;
        if (a.q === 'acceleration') { value = signed; unit = 'm s^-2'; }
        else { value = massFor(thing) * acc; unit = 'N'; }
        break;
      }
      case 'power': case 'work': case 'driving force': case 'tension': case 'thrust': case 'lift': case 'engine force': case 'braking force': {
        // what the engine, the cable or the brakes must supply: m a along the way it goes, and its weight's share of that way
        const h = 1e-4, [t0, t1] = E.t >= 2 * h ? [E.t - 2 * h, E.t - h] : [E.t + h, E.t + 2 * h];
        const v0 = b.at(t0)?.v, v1 = b.at(t1)?.v;
        if (!v0 || !v1) { value = null; break; }
        const av = vec.sub(v1, v0).map((c) => c / (t1 - t0)), vv = vec.len(v1) > 1e-9 ? v1 : av;
        const L = vec.len(vv) || 1, u = vv.map((c) => c / L), m = massFor(thing);
        // (and what resists it, in the stage it is in then: the question's own newtons)
        // (on a string or a rod about its pivot: what turns it as well as what holds it up, along the string)
        const sw = a.q === 'tension' ? (b.segs || []).find((q) => q.kind === 'swing' && t0 >= q.t0 - 1e-9 && t0 <= q.t1 + 1e-9) : null;
        if (sw) { const p = b.at(E.t)?.p || b.at(t0).p, n = vec.sub(sw.pivot, p), d = vec.len(n) || 1; value = (m * (av[0] * n[0] + (av[1] + (compiled.world.g ?? 9.8)) * n[1] + av[2] * n[2])) / d; unit = 'N'; break; }
        const T = (S.things || []).find((q) => q.id === thing) || {}, st = Array.isArray(T.story) && T.story.length === b.segs?.length ? T.story[b.segs.findIndex((q) => t0 >= q.t0 - 1e-9 && t0 < q.t1)] : null, against = [st?.resists, st?.resistance, T.moves?.resists, T.moves?.resistance].find(fin) ?? 0;
        const D = m * (av[0] * u[0] + av[1] * u[1] + av[2] * u[2]) + m * (compiled.world.g ?? 9.8) * u[1] + Math.abs(against); value = D;
        if (a.q === 'power') { value = D * vec.len(b.at(E.t)?.v || v1); unit = 'W'; break; }
        if (a.q === 'work') {
          // (over the way it has gone; for one that pulls the same all the way, which is what one stage is)
          const p0 = b.at(start.t)?.p, p1 = E.p || b.at(E.t)?.p; if (!p0 || !p1 || (b.segs || []).filter((q) => q.t0 < E.t - 1e-9).length > 1) { value = null; break; }
          value = D * vec.len(vec.sub(p1, p0)); unit = 'J'; break;
        }
        // (a cable only ever pulls up, whichever way the lift on it is going)
        if (['tension', 'lift'].includes(a.q) && Math.abs(u[1]) > 0.999) value = Math.abs(value);
        if (a.q === 'braking force') value = -value;
        unit = 'N'; break;
      }
      case 'heard': value = E.t + vec.len(vec.sub(E.p, a.listener ? compiled.anchors[a.listener] ?? start.p : start.p)) / (a.c || 340); unit = 's'; break;
      default: out.push({ ask: a, ok: false, why: `“${a.q}” is not an ask the engine answers yet` }); continue;
    }
    out.push({ ask: a, ok: fin(value), value, unit, t: E?.t });
  }
  return out;
}

// ---------------------------------------------------------------- the whole

/** set the value at a dotted path ("things.1.launch.speed") in a copy */
function setPath(o, path, v) {
  const c = structuredClone(o), ks = path.split('.');
  let x = c;
  for (let i = 0; i < ks.length - 1; i++) x = x[ks[i]];
  x[ks.at(-1)] = v;
  return c;
}

/**
 * NOTHING HANGS IN THE AIR. A stage that moves something along the level ("moves at 1 m/s", "drives at 20 m/s")
 * holds only while there is something under it. Past the edge of the shelf, the table or the cliff, it falls — a
 * cup cannot slide on through the air — unless it is a thing that holds itself up (js/scene/sizes.js FLIES). The
 * run is looked over for the moment each body loses what it stood on, and run again with a fall from there.
 */
function supported(C, run0) {
  let run = run0;
  const W = C.world, flat = W.surfaces.filter((q) => Math.abs(q.x2 - q.x1) > 1e-9);
  // (what flies along up there with something in its hand is flying, whatever it is called: a wizard, a genie, a goat on a wardrobe)
  const carries = new Set(Object.values(W.bodies).flatMap((b) => (b.steps || []).filter((q) => q.kind === 'ride').map((q) => q.on)));
  const under = (p) => flat.some((q) => { const u = (p[0] - q.x1) / (q.x2 - q.x1); return u >= -1e-9 && u <= 1 + 1e-9 && q.y1 + u * (q.y2 - q.y1) > p[1] - 0.02; });
  for (let guard = 0; guard < 6 && run.ok; guard++) {
    let mended = false;
    for (const [id, B] of Object.entries(W.bodies)) {
      if (FLIES.test(String(B.is || id)) || B.held) continue;
      const segs = run.bodies[id]?.segs || []; if (carries.has(id) && segs[0]?.kind === 'drive' && !under(segs[0].at(segs[0].t0).p)) continue;
      const steps = B.steps || [];
      let nth = -1;
      for (const s of segs) {
        if (s.kind !== 'drive') continue;
        nth++;
        const v0 = s.at(s.t0).v, t1 = fin(s.t1) ? s.t1 : s.t0 + 600, v1 = s.at(Math.min(t1, s.t0 + 1)).v;
        if (Math.abs(v0[1]) > 1e-9 || Math.abs(v1[1]) > 1e-9 || Math.abs(v0[0]) + Math.abs(v1[0]) < 1e-9) continue;   // (up, down, or at rest: a lift, a climb, something held)
        // the first moment there is nothing under it: a coarse look, then halved
        let lo = s.t0, off = under(s.at(s.t0).p) ? null : s.t0;
        for (let i = 1; off == null && i <= 2400; i++) { const t = s.t0 + ((t1 - s.t0) * i) / 2400; if (!under(s.at(t).p)) { let a = lo, b = t; for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (under(s.at(m).p)) a = m; else b = m; } off = b; } lo = t; }
        if (off == null || off >= t1 - 1e-9) continue;
        const i = steps.map((q, j) => (q.kind === 'drive' ? j : -1)).filter((j) => j >= 0)[nth];
        if (i == null) continue;
        const next = steps[i + 1]?.kind === 'fly' ? [] : [{ kind: 'fly' }], lead = off - s.t0 > 1e-6 ? [{ ...steps[i], until: { dt: off - s.t0 } }] : [];
        B.steps = [...steps.slice(0, i), ...lead, ...next, ...steps.slice(i + 1)];
        mended = true; break;
      }
    }
    if (!mended) break;
    run = runWorld(W);
  }
  return run.ok || !run0.ok ? run : run0;
}

/** run once, with no unknowns left */
function runOnce(S) {
  let C;
  try { C = compile(S); } catch (e) { return { ok: false, errors: [{ code: e.code || 'cannot-lay-out', path: e.path || '', hint: e.hint || e.message }] }; }
  const run = supported(C, runWorld(C.world));
  if (!run.ok) return { ok: false, errors: [{ code: run.error.code, path: `things.${run.error.body}.stage ${run.error.step}`, hint: run.error.hint }], compiled: C };
  return { ok: true, run, compiled: C };
}

/** a "given" fact as a number to make zero */
function residual(S, g0, r) {
  // ("both hit the ground together": the same thing happens to each at the same moment)
  if (g0.same) { const [a, b] = [g0.thing || S.things?.[0]?.id, g0.same].map((id) => eventFor(r.run, id, g0.at || 'lands', g0.n)); if (a && b) return a.t - b.t;
    // (a mouse on the ground does not land: it is to be there as the nut does)
    const e = a || b, me = g0.thing || S.things?.[0]?.id; if (!e || !['lands', 'land', 'hits', undefined].includes(g0.at)) return null; const [p, q] = [me, g0.same].map((id) => r.run.bodies[id]?.at(e.t)?.p); return p && q ? p[0] - q[0] : null; }
  // (a fact written with the ask's name as its key: {"max height": 10})
  const g = { ...g0 };
  for (const [k, q] of [['max height', 'max height'], ['maxHeight', 'max height'], ['range', 'range'], ['drop', 'drop']]) if (fin(g[k]) && !g.q) { g.q = q; g.value = g[k]; }
  const thing = g.thing || S.things?.[0]?.id;
  // ("it bounces back at 2 m/s", the e to be found: the speed given is the one it leaves with, not the one it strikes at)
  if (fin(g.speed) && !g.before && /"e":"\?"/.test(JSON.stringify(S.things || [])) && ['collision', 'collides', 'hit', 'impact', 'bounce', 'rebound'].includes(g.at)) g.after = true;
  const a = answer(S, r.run, r.compiled).length; void a;
  const [ans] = answer({ ...S, asks: [{ ...g, q: g.q || (fin(g.compression) ? 'compression' : fin(g.angle) ? 'angle' : fin(g.heard) ? 'heard' : g.time != null ? 'time' : g.distance != null ? 'distance' : fin(g.afterBounce) ? 'max height' : g.height != null ? 'height' : 'speed'), thing, at: g.at || (fin(g.afterBounce) ? undefined : fin(g.compression) ? 'compressed' : 'lands') }] }, r.run, r.compiled);
  if (!ans?.ok || !fin(ans.value)) return null;
  const target = fin(g.value) ? g.value : fin(g.heard) ? g.heard : fin(g.time) ? g.time : fin(g.distance) ? g.distance : fin(g.height) ? g.height : fin(g.compression) ? g.compression : fin(g.angle) ? g.angle : g.speed;
  return ans.value - target;
}

/**
 * Check, lay out, solve for any "?" from the given facts, run, and answer.
 * @returns {{ ok, errors?, answers, run, compiled, assumed, solved }}
 */
const DEG = Math.PI / 180;
/**
 * The slips a small reader makes in the shape of a scene, not in what it says: an ask written as one word, a height
 * put beside "start" and not in it, the height of a flight given a second time as a cliff, a roller coaster's drop
 * told to slide down a sheer face, a stone thrown straight up from a cliff's edge that is asked about at the sea.
 */
export function meant(S0) {
  const S = structuredClone(S0), kindOf = (p) => PIECES[p?.piece]?.kind;
  if (typeof S.asks === 'string') S.asks = [{ q: S.asks }];
  if (Array.isArray(S.asks)) S.asks = S.asks.map((a) => (typeof a === 'string' ? { q: a } : a)).filter(Boolean);
  if (!Array.isArray(S.course) || !Array.isArray(S.things)) return S;
  // (a stage by another name: falls, descends, climbs, brakes)
  const STAGE = { fall: 'fly', 'free fall': 'fly', freefall: 'fly', drop: 'fly', falls: 'fly', descend: 'drive', sink: 'drive', climb: 'drive', rise: 'drive', move: 'drive', travel: 'drive', brake: 'drive', cruise: 'drive', float: 'drive' };
  for (const t of S.things) if (Array.isArray(t?.story)) t.story = t.story.map((st) => { const to = STAGE[String(st?.do || '').toLowerCase()]; return to ? { ...(to === 'drive' && /^(descend|sink|float)$/.test(st.do) && !st.dir && !fin(st.angle) ? { dir: 'down' } : to === 'drive' && /^(climb|rise)$/.test(st.do) && !st.dir && !fin(st.angle) ? { dir: 'up' } : {}), ...st, do: to } : st; });
  const refs = (from, to) => { for (const o of [...S.things.map((t) => t?.start), ...(S.asks || [])]) for (const k of ['at', 'on', 'from', 'along']) if (o?.[k] === from) o[k] = to; };
  for (const t of S.things) {
    if (!t || typeof t !== 'object') continue;
    for (const k of ['air', 'height']) if (fin(t[k]) && (k === 'air' || t.moves || t.launch || t.start)) { if (!t.start?.in && !fin(t.start?.air) && !fin(t.start?.height) && !(k === 'height' && t.start?.at)) t.start = { ...(t.start || {}), [k]: t[k] }; delete t[k]; }
  }
  // a wall with no distance to it, and what is asked is asked at a distance: the wall is there ("a building 20 m away")
  if (S.course.length >= 2 && kindOf(S.course[0]) === 'flat' && S.course[0].length == null && S.course[1]?.piece === 'box' && S.things.length === 1 && !fin(S.things[0]?.start?.along) && S.things[0]?.launch) { const d = [...new Set([...(S.asks || []), ...(Array.isArray(S.given) ? S.given : [])].map((a) => a?.at?.distance).filter(fin))]; if (d.length === 1 && d[0] > 0) { S.course[0].length = d[0]; S.course[1].gap ??= 0; } }
  // the same height twice: "80 m above the rooftops" as a cliff of 80 m and a sleigh 80 m up — the flight's, over level roofs
  const c0 = S.course[0], up = S.things.map((t) => t?.start).filter((s) => s && !s.at && !s.in && fin(s.air));
  if (kindOf(c0) === 'drop' && fin(c0.height) && up.length && up.every((s) => Math.abs(s.air - c0.height) < 1e-9) && !S.things.some((t) => t?.start?.at || t?.start?.hangs)) {
    const { height, ...rest } = c0, next = S.course[1];
    S.course = kindOf(next) === 'flat' && !/roof/i.test(c0.is || '') ? S.course.slice(1) : [{ ...rest, piece: 'ground' }, ...S.course.slice(kindOf(next) === 'flat' ? 2 : 1)];
  }
  // let go by something moving along, not said to be in it: a car from a scrapyard's magnet, 20 m up — it goes on at its speed
  for (const t of S.things) {
    if (!t || t.start?.in || t.start?.at || !fin(t.start?.air) || t.launch || fin(t.moves?.speed) || !/^(release|let go|drop)$/.test(t.story?.[0]?.do || '')) continue;
    const host = S.things.find((o) => o && o !== t && ABOARD(o.is) && fin(o.moves?.speed) && o.moves.speed > 0 && !/^(up|down)$/.test(o.moves.dir || '')); if (!host) continue;
    if (!host.start?.at && !fin(host.start?.air)) host.start = { ...(host.start || {}), air: t.start.air };
    t.start = { in: host.id, spot: 'hand' };
  }
  for (const t of S.things) {
    if (!t || typeof t !== 'object') continue;
    // a piece called by what it is, "on the tunnel", where its own name is "ground"
    for (const st of t.story || []) if (typeof st?.on === 'string' && !S.course.some((p) => p && (p.id || p.piece) === st.on)) { const p = S.course.find((q) => q?.is === st.on); if (p) st.on = p.id || p.piece; }
    // along the level for a distance ("until it has gone 600 m"): one stage of driving
    const u = t.moves?.until; if (u && typeof u === 'object' && (fin(u.distance) || fin(u.time)) && !(t.story || []).length && !t.launch) { if (fin(u.time) && !fin(u.distance)) t.moves.until = u.time; else { const { accel = 0, force, thrust, resistance } = t.moves; delete t.moves.until; if (force == null && thrust == null && resistance == null && accel !== '?') { delete t.moves.accel; t.story = [{ do: 'drive', accel, until: { distance: u.distance } }]; } } }
    // (a course that ends before the distance it is driven: the ground goes on)
    const far = (t.story || []).reduce((a, st) => a + (st?.do === 'drive' && fin(st.until?.distance) ? st.until.distance : 0), 0), end = S.course.at(-1); if (far > 0 && S.course.length === 1 && kindOf(end) === 'flat' && fin(end.length) && end.length < far + (t.start?.along || 0)) delete end.length;
  }
  for (const t of S.things) {
    const at = String(t?.start?.at || ''), [base, point] = at.split('.'), i = S.course.findIndex((p) => p && (p.id === base || (!p.id && p.piece === base)));
    if (i < 0) continue;
    const p = S.course[i], next = S.course[i + 1];
    // the height it starts from said twice: at the edge of the 24.5 m cliff, and 24.5 m up
    if (kindOf(p) === 'drop' && fin(p.height) && ['edge', 'top', 'start'].includes(point) && Math.abs((t.start.height ?? t.start.air ?? 0) - p.height) < 1e-9) { delete t.start.height; delete t.start.air; }
    // sliding from rest from the bottom of a slope, with nothing to send it up: it is at the top, coming down
    const pushed = [t.launch, t.moves, ...(t.story || [])].some((o) => o && (o.speed > 0 || (fin(o.accel) && o.accel) || o.force || o.thrust || o.speed === '?' || o.by));
    if (['rise', 'fall'].includes(kindOf(p)) && fin(p.angle) && ['bottom', 'start'].includes(point) && !pushed && !t.start.in && !t.start.hangs && ((t.story || []).some((st) => /^(slide|roll|follow)$/.test(st?.do || '')) || t.moves || fin(p.length) && t.start.along === p.length) && !S.things.some((o) => o !== t && [o?.start?.at, o?.with].includes(t.id))) {
      const from = `${base}.${point}`; S.course[i] = { ...p, id: base, piece: 'slope' }; t.start = { at: `${base}.top` }; delete t.moves; delete t.story;
      for (const a of S.asks || []) if (a && (a.at === from || a.at === `${base}.top` || ['end', 'bottom', 'top', 'stops', undefined].includes(a.at)) && a.q !== 'time') a.at = 'bottom';
    }
    // at rest at the lip of a ramp, with nothing to send it off: it is about to come down it, and what is asked is asked at the bottom
    if (kindOf(p) === 'rise' && ['lip', 'top', 'end'].includes(point) && !pushed && !t.start.in && !t.start.hangs && !(t.story || []).some((st) => /^(fly|release|drive|ride|wait)$/.test(st?.do || ''))) {
      const { length, ...rest } = p, L2 = fin(p.height) && (fin(length) || fin(p.angle)) && !(fin(length) && fin(p.angle)) && !(fin(length) && length <= p.height) ? { length } : fin(p.height) ? {} : { length };
      S.course[i] = { ...rest, ...(fin(L2.length) ? L2 : {}), id: base, piece: 'slope' }; if (fin(p.height) && fin(length) && fin(p.angle)) delete S.course[i].angle; t.start = { at: `${base}.top` }; delete t.moves; delete t.story;
      for (const a of S.asks || []) if (a && a.q !== 'time' && ['end', 'bottom', 'lands', 'start', 'stops', `${base}.start`, `${base}.bottom`, undefined].includes(a.at)) a.at = 'bottom';
    }
    // down a slope at an acceleration the question gives: the slope is the one that gives it (smooth, or rough where its angle is given)
    { const p1 = S.course[i], m = fin(t.moves?.accel) ? t.moves : ((t.story || []).length === 1 && /^(drive|slide)$/.test(t.story[0]?.do || '') ? t.story[0] : null), a = m?.accel, g = fin(S.g) ? S.g : 9.8;
      if (kindOf(p1) === 'fall' && point === 'top' && fin(a) && a > 0 && a < g && !m.force && !m.thrust && !m.resistance && p1.mu == null && !t.launch && (m.speed == null || fin(m.speed))) {
        const known = fin(p1.angle) ? p1.angle : fin(p1.height) && fin(p1.length) && p1.height < p1.length ? Math.asin(p1.height / p1.length) / DEG : null, mu = known != null ? Math.tan(known * DEG) - a / (g * Math.cos(known * DEG)) : 0;
        if (mu > -1e-9) {
          S.course[i] = { ...p1, ...(known == null ? { angle: Math.asin(a / g) / DEG } : { mu: Math.max(0, mu) }) }; const v = t.moves?.speed ?? m.speed; delete t.moves; delete t.story; if (v > 0) t.launch = { speed: v };
          t.notes = [...(t.notes || []), known == null ? { text: `the slope is drawn at ${(Math.asin(a / g) / DEG).toFixed(1)}° (not given): a smooth slope gives that acceleration at that angle`, path: `course[${i}].angle`, value: S.course[i].angle, unit: '°', word: 'the slope’s angle' } : { text: `the slope is drawn rough enough to give that acceleration`, path: `course[${i}].mu`, value: S.course[i].mu, unit: '', word: 'the slope’s friction' }];
          for (const q of S.asks || []) if (q && (['end', 'lands', 'stops', undefined].includes(q.at) || (fin(p1.length) && q.at?.distance === p1.length))) q.at = 'bottom';
        }
      } }
    // sliding down a sheer drop: a track down it, smooth unless it says so
    if (kindOf(p) === 'drop' && (t.story || []).some((st, j) => j === 0 && /^(slide|follow|roll)$/.test(st?.do || '') && (!st.on || st.on === base))) {
      S.course[i] = { ...p, id: base, piece: 'slope', angle: fin(p.angle) ? p.angle : 40, mu: fin(p.mu) ? p.mu : 0, is: p.is || 'track' };
      t.start.at = `${base}.top`; t.story = t.story.map((st) => (/^(slide|follow|roll)$/.test(st?.do || '') && !st.on ? { ...st, on: base } : st));
      refs(`${base}.edge`, `${base}.top`); refs(`${base}.foot`, `${base}.bottom`);
      if (!fin(p.angle)) t.notes = [...(t.notes || []), { text: 'the track goes down at 40° (not given; on a smooth one the speed at the bottom is the same at any angle)', path: `course[${i}].angle`, value: 40, unit: '°', word: 'the track’s angle' }];
    }
    // a jump of exactly the gap's width: it sets off from the brink, and lands on the far one
    if (point === 'start' && kindOf(p) === 'flat' && kindOf(next) === 'gap' && fin(next.length) && (S.given || []).some((g) => g && (g.thing == null || g.thing === t.id) && g.distance === next.length)) {
      t.start.at = `${base}.end`; S.course[i + 1] = { ...next, length: next.length * (1 - 1e-6) };
    }
    // straight up from the edge of a cliff, a tower or a roof: it comes down past the edge, to what is below
    const L = t.launch, sheer = L && !L.by && (L.dir === 'up' || L.angle === 90 || L.angle === -90 || L.dir === 'down');
    if (sheer && kindOf(p) === 'drop' && point === 'edge' && next && !fin(t.start.along)) t.start.along = 1e-4;
  }
  return S;
}

/**
 * What a reader means, said the way the engine takes it — each a slip the bench found readers making:
 * a ramp "0 m long" is one whose length was not given; a rocket with both a motor (moves) and a story
 * fires its motor first; a story that begins with a bounce while in the air falls first, and one that
 * ends with a bounce goes on flying.
 */
export function normalise(S0) {
  if (!S0 || typeof S0 !== 'object') return S0;
  S0 = meant(S0);
  const S = { ...S0, asks: S0.asks && !Array.isArray(S0.asks) ? [S0.asks] : S0.asks, given: S0.given && !Array.isArray(S0.given) ? [S0.given] : S0.given };
  // "it travels 2.5 m up the plane before stopping", written as a speed of 0 at 2.5 m: where it stops
  if (Array.isArray(S.given)) S.given = S.given.map((g) => (g && g.speed === 0 && g.at && typeof g.at === 'object' && fin(g.at.distance) ? (({ speed, at, ...r }) => ({ ...r, at: 'stops', distance: at.distance }))(g) : g));
  // a car skidding to a stop with both its deceleration and the road's μ unknown: one unknown, μ (the skid gives a = μg)
  for (const t of S.things || []) {
    const road = (S.course || []).find((p) => PIECES[p?.piece]?.kind === 'flat' && p.mu === '?');
    if (road && t?.moves && t.moves.accel === '?' && t.moves.until === 'stops') delete t.moves.accel;
  }
  // dropped from something so many seconds before it lands, and "how high was it?": the height it was let go at, which is what is not known
  for (const a of S.asks || []) if (a?.q === 'height' && a.from === 'start' && !a.at && (S.given || []).some((g) => g?.thing === a.thing && g.at === 'lands' && (fin(g.time) || (g.q === 'time' && fin(g.value))))) {
    const t = (S.things || []).find((x) => x?.id === a.thing), h = t?.start?.in ? (S.things || []).find((x) => x?.id === t.start.in) : t, st = h?.start;
    if (h && !h.start?.in && !['air', 'height', 'at', 'on'].some((k) => st?.[k] != null) && (h.moves?.dir === 'up' || h.moves?.dir === 'down' || !h.moves)) { h.start = { ...(st || {}), air: '?' }; a.at = 'start'; a.from = 'ground'; }
  }
  // moving along a course that rises, falls or ends, with nothing said to drive it: it rolls along the course itself
  // (up the hill until it stops, off the edge), not on in a straight line through it
  if ((S.course || []).some((p) => ['rise', 'fall', 'drop', 'gap', 'spring'].includes(PIECES[p?.piece]?.kind)))
    S.things = (S.things || []).map((t) => {
      const m = t?.moves;
      if (!m || t.launch || t.start?.in || t.start?.hangs || (Array.isArray(t.story) && t.story.length) || !fin(m.speed) || m.speed <= 0) return t;
      if (m.accel != null || m.force != null || m.thrust != null || m.resistance != null || /^(up|down)$/.test(m.dir || '') || m.until !== 'stops') return t;
      const { moves, ...rest } = t;
      const first = S.course[0], at = t.start?.at || t.start?.on ? t.start : { ...(t.start || {}), at: `${first?.id || first?.piece}.start` };
      return { ...rest, start: at, launch: { speed: m.speed, ...(m.dir ? { dir: m.dir } : {}) } };
    });
  // a force with "accel": 0 beside it is a force: the engine finds the acceleration from it
  for (const t of S.things || []) for (const o of [t?.moves, ...(Array.isArray(t?.story) ? t.story : [])])
    if (o && o.accel === 0 && (fin(o.force) || fin(o.thrust))) delete o.accel;
  // "they land together", written with the other's name and no number (or as "0 s later" when it set off later): one moment
  if (Array.isArray(S.given)) S.given = S.given.map((g) => {
    if (!g || typeof g.at !== 'string' || /^(meets?|catch)$/.test(g.at)) return g; const me = g.thing || S.things?.[0]?.id, o = g.with || g.of || g.same || (g.time === 0 && (S.things || []).length === 2 ? S.things.find((t) => t.id !== me)?.id : null);
    const bare = !['time', 'distance', 'height', 'speed', 'angle', 'compression', 'heard', 'value'].some((k) => fin(g[k]) && !(k === 'time' && g[k] === 0)); return o && o !== me && bare && (S.things || []).some((t) => t.id === o) ? { thing: me, at: g.at, ...(g.n ? { n: g.n } : {}), same: o } : g;
  });
  // one fact said with two numbers ("it lands 2 s later, 30 m away") is two facts: each fixes its own "?"
  if (Array.isArray(S.given)) S.given = S.given.flatMap((g) => {
    const FACTS = ['time', 'distance', 'height', 'speed', 'angle', 'compression', 'heard'];
    const has = g && !g.q && g.value == null ? FACTS.filter((k) => fin(g[k])) : [];
    if (has.length < 2) return [g];
    const rest = Object.fromEntries(Object.entries(g).filter(([k]) => !FACTS.includes(k)));
    return has.map((k) => ({ ...rest, [k]: g[k] }));
  });
  // a spring nobody gave the stiffness of: fixed by a compression the question gives, or else a usual one, said
  const compressionGiven = (S.given || []).some((g) => fin(g?.compression)) || (S.things || []).some((t) => (t?.story || []).some((st, i) => i > 0 && st?.do === 'spring' && fin(st.compressed)));
  if (Array.isArray(S.course)) S.course = S.course.map((p) => (p?.piece === 'spring' && p.k == null ? (compressionGiven ? { ...p, k: '?' } : { ...p, k: REAL_SIZE.k, kAssumed: true }) : p));
  if (Array.isArray(S.course)) S.course = S.course.map((p) => {
    if (p?.piece === 'gap' && p.depth === 0) return { piece: 'ground', ...(p.id ? { id: p.id } : {}), ...(fin(p.length) ? { length: p.length } : {}), ...(p.is ? { is: p.is } : {}) };   // (a gap 0 m deep is level ground)
    if (!p || !['ramp', 'slope', 'hill'].includes(p.piece)) return p;
    const q = { ...p };
    for (const k of ['length', 'height']) if (q[k] === 0) delete q[k];
    return q;
  });
  // FORCES ALONG THE WAY: a driving force or thrust, and a resistance, in newtons, on something moving
  // along the course — turned into its acceleration by F = ma (Newton's second law: the engine's own sum),
  // with its mass from the question, else a typical one for what it is, said. So "a propeller plane with
  // 3000 N of thrust" is a plane accelerating down its runway, not a force diagram beside it.
  if (Array.isArray(S.things)) S.things = S.things.map((t, ti) => {
    if (!t) return t;
    const forced = (o) => o && (fin(o.force) || fin(o.thrust) || fin(o.resistance)) && !fin(o.accel);
    if (!forced(t.moves) && !(t.story || []).some(forced)) return t;
    const notes = [...(t.notes || [])];
    let m = fin(t.mass) && t.mass > 0 ? t.mass : null;
    if (m == null) {
      m = massOf(t.is) ?? massOf(t.id) ?? 1000;
      notes.push({ text: `its mass is ${m} kg, typical for ${/^[aeiou]/i.test(t.is || '') ? 'an' : 'a'} ${t.is || 'thing like it'} (not given)`, path: `things[${ti}].mass`, value: m, unit: 'kg', word: 'mass' });
    }
    const g = fin(S.g) ? S.g : 9.8;
    const accelOf = (o, dirOf = o) => {
      const F = fin(o.force) ? o.force : fin(o.thrust) ? o.thrust : 0, R = fin(o.resistance) ? Math.abs(o.resistance) : 0;
      const { force: _f, thrust: _t, resistance: _r, ...rest } = o;
      // on the level, a pull at an angle: what goes along the ground, less friction on what is left of its weight
      const floor = (S.course || [])[0], level = fin(o.force) && F > 0 && (S.course || []).every((p) => PIECES[p?.piece]?.kind === 'flat') && !fin(t.start?.air) && !t.start?.in && !/^(up|down)$/.test(dirOf.dir || '') && !/\b(plane|rocket|jet(?![- ]?ski)|helicopter|drone)\b/i.test(t.is || '');
      const th = level && fin(dirOf.angle) && dirOf.angle > 0 && dirOf.angle < 90 ? (dirOf.angle * Math.PI) / 180 : 0, mu = level && fin(floor?.mu) ? floor.mu : 0, N = m * g - F * Math.sin(th);
      if (level && (th || mu) && N > 0) {
        const f = mu * N, said = Math.abs(R - f) < 0.02 * Math.max(f, 1e-9) ? 0 : R, { angle: _a, ...flat } = rest;
        return { ...flat, accel: (F * Math.cos(th) - f - said) / m, resists: f + said };
      }
      // its weight along the way it goes: all of it straight up or down (a rocket, a lift, a helicopter), m g sin θ up a slope
      const d = heading(dirOf.dir, dirOf.angle), along = -g * d[1];
      return { ...rest, accel: (F - R) / m + along, ...(R ? { resists: R } : {}) };
    };
    const q = { ...t, mass: m, notes };
    if (forced(t.moves)) q.moves = accelOf(t.moves);
    if (Array.isArray(t.story)) q.story = t.story.map((st) => (forced(st) ? accelOf(st, st.dir != null || st.angle != null ? st : t.moves || {}) : st));
    return q;
  });
  // LANDING AND TAKING OFF: a plane's two usual stages, in the five's own terms — down a glide path to
  // the runway, then braking to a stop; or speeding up along the runway, then climbing away. What the
  // question leaves out takes the usual value, and is said.
  if (Array.isArray(S.things)) S.things = S.things.map((t) => {
    if (!t || !Array.isArray(t.story) || !t.story.some((st) => /^(land|landing|take ?off|takeoff)$/.test(st?.do || ''))) return t;
    const ti = S.things.indexOf(t);
    // (a value taken, with where it goes: the student can change it, and the engine runs again)
    const took = (text, j, key, value, unit, word) => (notes.push({ text, path: `things[${ti}].story[${j}].${key}`, value, unit, word }), value);
    // (the stages are its whole motion: a burn time or an acceleration written on "moves" as well is the stage's own)
    const { until: _u, accel: _a, ...mv } = t.moves || {};
    const q = { ...t, moves: mv, start: { ...(t.start || {}) } }, notes = [...(t.notes || [])], story = [];
    // (a light aircraft — a propeller plane, a glider — takes off and lands far slower than an airliner)
    const light = (fin(t.mass) ? t.mass : massOf(t.is) ?? 70000) < 6000;
    for (const [j, st] of t.story.entries()) {
      if (/^(land|landing)$/.test(st?.do || '')) {
        const ang = fin(st.angle) ? -Math.abs(st.angle) : -took('a glide path of 3°, the usual one (not given)', j, 'angle', 3, '°', 'glide path');
        if (!story.length) {
          if (!fin(q.moves.speed)) { q.moves.speed = light ? 30 : 70; notes.push({ text: `it comes in at ${q.moves.speed} m/s (not given)`, path: `things[${ti}].moves.speed`, value: q.moves.speed, unit: 'm/s', word: 'landing speed' }); }
          q.moves.angle = ang;
          if (!fin(q.start.height) && !fin(q.start.air) && !q.start.at && !q.start.in) { q.start.height = 50; notes.push('it is 50 m up when it is first drawn (not given)'); }
        }
        const brake = fin(st.decel) ? Math.abs(st.decel) : fin(st.accel) ? Math.abs(st.accel) : took('it brakes at 2 m/s² along the runway (not given)', j, 'decel', 2, 'm/s²', 'braking');
        story.push({ do: 'drive', angle: ang, until: { height: 0 } }, { do: 'drive', dir: 'forward', accel: -brake, until: 'stops' });
      } else if (/^(take ?off|takeoff)$/.test(st?.do || '')) {
        if (!story.length && !fin(q.moves.speed)) q.moves.speed = 0;
        if (!story.length && !fin(q.start.height) && !fin(q.start.air) && !q.start.at && !q.start.in) q.start.height = 0;   // (on the runway, not up at a cruising height)
        const a = fin(st.accel) ? Math.abs(st.accel) : fin(t.moves?.accel) && t.moves.accel > 0 ? t.moves.accel : took('it speeds up at 2.5 m/s² along the runway (not given)', j, 'accel', 2.5, 'm/s²', 'acceleration on the runway');
        const vr = fin(st.speed) ? st.speed : took(`it lifts off at ${light ? 30 : 80} m/s (not given)`, j, 'speed', light ? 30 : 80, 'm/s', 'lift-off speed');
        const climb = fin(st.angle) ? Math.abs(st.angle) : took(`it climbs away at ${light ? 6 : 8}° (not given)`, j, 'angle', light ? 6 : 8, '°', 'climb angle');
        const h = fin(st.height) ? st.height : (notes.push('it is followed until it is 100 m up'), 100);
        const u0 = story.length ? 0 : q.moves.speed || 0;
        if (vr > u0) story.push({ do: 'drive', dir: 'forward', accel: a, until: { time: (vr - u0) / a }, name: 'lifts off' });
        story.push({ do: 'drive', angle: climb, until: { height: h } });
      } else story.push(st);
    }
    return { ...q, story, notes };
  });
  if (Array.isArray(S.things)) S.things = S.things.map((t) => {
    if (!t || !Array.isArray(t.story) || !t.story.length) return t;
    let story = t.story.slice();
    // a speed written on its first stage ("drives at 20 m/s") is the speed it has from the start
    if (story[0]?.do === 'drive' && fin(story[0].speed) && !fin(t.moves?.speed) && !fin(t.launch?.speed) && !t.start?.in) t = { ...t, moves: { ...(t.moves || {}), speed: story[0].speed } };
    // (its first stage in "moves", and the ones after it in the story, that drive too: 2.5 for 8 s, then steady, then braking)
    const first = story[0]?.do === 'drive' && fin(t.moves?.accel) && t.moves.accel !== 0 && fin(t.moves.until) && story[0].accel !== t.moves.accel && !fin(story[0].speed);
    if (t.moves && !t.launch && !t.start?.in && (story[0]?.do !== 'drive' || first) && (fin(t.moves.until) || t.moves.until === 'stops')) {
      story.unshift({ do: 'drive', accel: t.moves.accel, dir: t.moves.dir, ...(fin(t.moves.angle) ? { angle: t.moves.angle } : {}), until: fin(t.moves.until) ? { time: t.moves.until } : 'stops' });
    }
    const hit = (st) => st && ['hit', 'bounce', 'collide'].includes(st.do) && !(S.things || []).some((o) => o?.id === st.thing);
    // (up in the air, or at the edge of something it can only come off: a shelf, a cliff, a roof)
    const at0 = String(t.start?.at || '').split('.'), on0 = (S.course || []).find((p) => p && (p.id === at0[0] || (!p.id && p.piece === at0[0])));
    const aloft = fin(t.start?.height) && t.start.height > 0 || fin(t.start?.air) || (PIECES[on0?.piece]?.kind === 'drop' && at0[1] !== 'foot' && at0[1] !== 'back');
    if (hit(story[0]) && aloft) story.unshift({ do: 'fly', until: 'lands' });
    // a spring met after the thing has been moving: "it compresses the spring 1 m" is a fact about the motion, not
    // where it starts (a spring gun is held compressed from the outset). The stiffness is then what that fact fixes.
    story = story.map((st, i) => {
      if (st?.do !== 'spring' || i === 0 || !fin(st.compressed)) return st;
      const { compressed, ...rest } = st;
      const pi = (S.course || []).findIndex((p) => p?.piece === 'spring' && (!st.on || p.id === st.on || st.on === 'spring'));
      if (pi >= 0 && !isQ(S.course[pi].k)) {
        S.course = S.course.map((p, j) => (j === pi ? { ...p, k: '?' } : p));
        S.given = [...(S.given || []), { thing: t.id, at: 'compressed', compression: compressed }];
      }
      return { ...rest, until: rest.until || 'leaves' };
    });
    if (hit(story.at(-1)) && story.at(-1).e !== 0 && (story.length === 1 || story.at(-2)?.do === 'fly')) story.push({ do: 'fly' });   // (a ball off the floor goes up again; a block off a wall at the foot of its slope stays where it is told)
    return { ...t, story };
  });
  return S;
}

export function solve(S0) {
  // (a single ask or fact written as an object, not a list: take it as a list of one)
  const S = normalise(S0);
  const errors = check(S);
  if (errors.length) return { ok: false, errors };
  const qs = [];
  const walk = (o, path) => { if (isQ(o)) qs.push(path); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, path ? `${path}.${k}` : k); };
  walk({ course: S.course, things: S.things, links: S.links }, '');
  let T = S, ties = new Map();
  const solved = {};
  const setAll = (S1, path, x) => (ties.get(path) || []).reduce((a, p) => setPath(a, p, x), setPath(S1, path, x));
  if (qs.length) {
    // the same unknown written in two places (the course's e and the bounce's e): one unknown
    if (qs.length > (S.given || []).length) {
      const last = (p) => p.split('.').at(-1), seen = new Map();
      for (const p of qs.slice()) { const k = last(p); if (seen.has(k)) { (seen.get(k).ties ??= []).push(p); qs.splice(qs.indexOf(p), 1); } else seen.set(k, { p }); }
      ties = new Map([...seen.values()].filter((v) => v.ties).map((v) => [v.p, v.ties]));
    }
    if (qs.length > 2) return { ok: false, errors: [{ code: 'too-many-unknowns', path: qs[2], hint: 'At most two numbers can be found from given facts: give the others.' }] };
    if (qs.length > (S.given || []).length) return { ok: false, errors: [{ code: 'unknown-without-fact', path: qs[qs.length - 1], hint: 'Each "?" needs a fact in given that fixes it.' }] };
    const isAngle = (path) => /angle$/.test(path);
    const pos1 = (n) => Array.from({ length: n + 1 }, (_, i) => 1e-3 * Math.pow(10, (i / n) * 7));
    const grid1 = (path, n = 160) => isAngle(path) ? Array.from({ length: 179 }, (_, i) => -89 + i) : /accel$/.test(path) ? [...pos1(n).reverse().map((x) => -x), ...pos1(n)] : /\.e$/.test(path) ? Array.from({ length: n + 1 }, (_, i) => i / n) : pos1(n);
    if (qs.length === 1) {
    const path = qs[0], g = S.given[0];
    const f = (x) => { const r = runOnce(setAll(S, path, x)); return r.ok ? residual(S, g, r) : null; };
    // scan for every change of sign, then halve; a jump (it clears a wall, or does not) is not a root
    const roots = []; let prev = null;
    const tol = (y) => Math.abs(y) < 1e-6 * Math.max(1, Math.abs([g.heard, g.time, g.distance, g.height, g.speed, g.value, g.compression, g.angle].find(fin) ?? 1));
    for (const x of grid1(path)) {
      const y = f(x);
      if (y == null) { prev = null; continue; }
      if (y === 0) roots.push(x);
      else if (prev && prev.y !== 0 && Math.sign(y) !== Math.sign(prev.y)) {
        let lo = prev.x, hi = x, ylo = prev.y, yhi = y;
        for (let k = 0; k < 200; k++) {
          const m = (lo + hi) / 2, ym = f(m);
          if (ym == null) { const q = f(m + (hi - lo) * 1e-3); if (q == null) break; if (Math.sign(q) === Math.sign(ylo)) { lo = m; ylo = q; } else { hi = m; yhi = q; } continue; }   // (a point it cannot say, such as a corner it just grazes: step past it)
          if (Math.sign(ym) === Math.sign(ylo)) { lo = m; ylo = ym; } else { hi = m; yhi = ym; }
          if (hi - lo < 1e-12 * Math.max(1, Math.abs(m))) break;
        }
        // the end of the bracket nearer the fact; a jump across it (it clears a wall, or does not) is no root
        const [m, ym] = Math.abs(ylo) <= Math.abs(yhi) ? [lo, ylo] : [hi, yhi];
        if (tol(ym)) roots.push(m);
      }
      prev = { x, y };
    }
    // (two accelerations make a car do 24 m/s at B: the one that takes it there, and one that stops it short and brings it
    // back through; the question means the first, the sooner there)
    if (roots.length > 1 && /accel$/.test(path) && g.at) {
      const when = (x) => { const r = runOnce(setAll(S, path, x)); const [a] = r.ok ? answer({ ...S, asks: [{ q: 'time', thing: g.thing || S.things?.[0]?.id, at: g.at }] }, r.run, r.compiled) : []; if (!(a?.ok && fin(a.value))) return Infinity;
        const b = r.run.bodies[g.thing || S.things?.[0]?.id], v0 = b?.at(1e-6)?.v, v1 = b?.at(a.t ?? a.value)?.v, back = v0 && v1 && vec.len(v0) > 1e-6 && v0[0] * v1[0] + v0[1] * v1[1] + v0[2] * v1[2] < -1e-9;   // (25 m/s down to 15 in 4 s: not 15 the other way)
        return a.value + (back ? 1e9 : 0); };
      const T0 = new Map(roots.map((x) => [x, when(x)])); roots.sort((x, y) => T0.get(x) - T0.get(y));
    }
    const root = roots.length ? roots[0] : null;
    if (root == null) return { ok: false, errors: [{ code: 'no-solution', path, hint: 'No value of it makes the given fact true: check the numbers.' }] };
    if (roots.length > 1) solved.others = { [path]: roots.slice(1) };
    solved[path] = root;
    T = setAll(S, path, root);
    } else {
      // two unknowns, two facts ("it lands 30 m away after 2 s: the speed and the height"): a grid, then Newton
      const set = (x) => setAll(setAll(S, qs[0], x[0]), qs[1], x[1]);
      const F = (x) => { const r = runOnce(set(x)); if (!r.ok) return null; const a = residual(S, S.given[0], r), b = residual(S, S.given[1], r); return a == null || b == null ? null : [a, b]; };
      const scale = S.given.map((g) => Math.max(1e-6, Math.abs([g.heard, g.time, g.distance, g.height, g.speed].find(fin) ?? 1)));
      const norm = (r) => Math.hypot(r[0] / scale[0], r[1] / scale[1]);
      let best = null;
      for (const a of grid1(qs[0], 50)) for (const b of grid1(qs[1], 50)) { const r = F([a, b]); if (r && (!best || norm(r) < best.n)) best = { x: [a, b], n: norm(r) }; }
      if (!best) return { ok: false, errors: [{ code: 'no-solution', path: qs.join(' & '), hint: 'No values of them make the given facts true: check the numbers.' }] };
      let x = best.x;
      for (let it = 0; it < 100 && best.n > 1e-12; it++) {
        const r = F(x), h = x.map((v) => Math.max(1e-7, Math.abs(v) * 1e-6));
        const c0 = F([x[0] + h[0], x[1]]), c1 = F([x[0], x[1] + h[1]]);
        if (!r || !c0 || !c1) break;
        const J = [[(c0[0] - r[0]) / h[0], (c1[0] - r[0]) / h[1]], [(c0[1] - r[1]) / h[0], (c1[1] - r[1]) / h[1]]], det = J[0][0] * J[1][1] - J[0][1] * J[1][0];
        if (!Number.isFinite(det) || Math.abs(det) < 1e-300) break;
        const dx = [(J[1][1] * r[0] - J[0][1] * r[1]) / det, (-J[1][0] * r[0] + J[0][0] * r[1]) / det];
        let lam = 1, moved = false;
        for (let k = 0; k < 30; k++, lam /= 2) { const y = [x[0] - lam * dx[0], x[1] - lam * dx[1]], ry = F(y); if (ry && norm(ry) < best.n) { x = y; best = { x: y, n: norm(ry) }; moved = true; break; } }
        if (!moved) break;
      }
      if (!(best.n < 1e-6)) return { ok: false, errors: [{ code: 'no-solution', path: qs.join(' & '), hint: 'No values of them make the given facts true: check the numbers.' }] };
      solved[qs[0]] = x[0]; solved[qs[1]] = x[1];
      T = set(x);
    }
  }
  const r = runOnce(T);
  if (!r.ok) return { ok: false, errors: r.errors };
  // what was found from the facts is an answer too ("find the speed and the height of the window")
  const unitOf = (p) => /speed$/.test(p) ? 'm s^-1' : /accel$/.test(p) ? 'm s^-2' : /angle$/.test(p) ? '°' : /\.k$/.test(p) ? 'N m^-1' : /\.(e|mu)$/.test(p) ? '' : /when$/.test(p) ? 's' : 'm';
  const found = Object.entries(solved).filter(([p]) => p !== 'others').map(([p, v]) => ({ ask: { q: 'found', path: p }, ok: true, value: v, unit: unitOf(p), also: solved.others?.[p] }));
  // "what speed does it need", when its launch speed was the unknown: the speed it is launched at, not the one it lands with
  const unknownOf = (id, k) => qs.some((p) => p === `things.${S.things.findIndex((t) => t.id === id)}.launch.${k}`);
  const T2 = { ...T, asks: (T.asks || []).map((a) => (!a.at && (a.q === 'speed' || a.q === 'angle') && unknownOf(a.thing || S.things?.[0]?.id, a.q) ? { ...a, at: 'start' } : a)) };
  const said = answer(T2, r.run, r.compiled);
  // (asked about a moment part way, and nothing after it: played as far as that moment)
  if (S.playTo === 'asked' && said.length && said.every((a) => a.ok && fin(a.t) && a.t > 1e-6)) r.run.end = Math.max(...said.map((a) => a.t));
  return { ok: true, answers: [...said, ...found], run: r.run, compiled: r.compiled, assumed: r.compiled.assumed, fills: r.compiled.fills || [], solved, scene: T };
}
