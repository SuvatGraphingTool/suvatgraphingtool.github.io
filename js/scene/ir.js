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

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const rad = Math.PI / 180;
const isQ = (x) => x === '?';

/** the ground pieces: what each takes, and its default when the question does not say */
export const PIECES = {
  ground:  { kind: 'flat', what: 'level ground: a field, a road, a track, a floor, a beach, a pitch, snow, ice', takes: ['length', 'mu', 'surface'] },
  water:   { kind: 'flat', what: 'water at this level: the sea, a river, a lake, a pool', takes: ['length'] },
  cliff:   { kind: 'drop', what: 'a high flat top ending at an edge, the face dropping to the next piece (a cliff, a tower, a building, a table, a bridge, a balcony)', takes: ['height', 'is'] },
  drop:    { kind: 'drop', what: 'a sheer drop of this height (no top of its own: from the end of the last piece)', takes: ['height'] },
  ramp:    { kind: 'rise', what: 'a ramp rising at an angle to its lip', takes: ['angle', 'length', 'mu'] },
  slope:   { kind: 'fall', what: 'a slope falling away at an angle: a ski slope, an incline, a hill side', takes: ['angle', 'length', 'mu'] },
  hill:    { kind: 'rise', what: 'a slope rising at an angle', takes: ['angle', 'length', 'mu'] },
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
};

const say = (assumed, what) => { if (!assumed.includes(what)) assumed.push(what); };

/** a direction word, in the carrier's own axes: forward along its motion, up, across out of the side */
function throwVector(speed, angle, dir, forward) {
  const f = forward >= 0 ? 1 : -1, a = fin(angle) ? angle * rad : 0;
  switch (dir) {
    case 'up': return [0, speed, 0];
    case 'down': return [0, -speed, 0];
    case 'sideways': case 'out': return [0, 0, speed];
    case 'back': case 'backward': case 'backwards': return [-f * speed * Math.cos(a), speed * Math.sin(a), 0];
    default: return [f * speed * Math.cos(a), speed * Math.sin(a), 0];
  }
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
    if (p?.id) { if (ids.has(p.id)) E('duplicate-id', `course[${i}].id`, `Two things are called “${p.id}”.`); ids.add(p.id); }
    for (const k of ['height', 'length', 'angle', 'depth', 'gap', 'k', 'mu']) {
      const x = p?.[k];
      if (x == null || isQ(x)) continue;
      if (!fin(x)) E('not-a-number', `course[${i}].${k}`, `${k} is a number (or "?" when the question asks for it).`);
      else if (k === 'angle' ? !(x > 0 && x < 90) : k === 'mu' ? x < 0 : !(x > 0)) E('out-of-range', `course[${i}].${k}`, k === 'angle' ? 'An angle of a ramp or slope is between 0° and 90°.' : k === 'mu' ? 'μ is 0 or more.' : `${k} is more than 0.`);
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
  });
  (S.links || []).forEach((l, i) => {
    if (!['string', 'rod', 'spring'].includes(l?.is)) E('unknown-link', `links[${i}].is`, 'A link is a "string", a "rod" or a "spring".');
    if (l?.is !== 'spring' && l?.holds && !things.some((t) => t.id === l.holds)) E('unknown-thing', `links[${i}].holds`, `It holds “${l.holds}”, which is not one of the things.`);
  });
  const qs = [];
  const walk = (o, path) => { if (isQ(o)) qs.push(path); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, path ? `${path}.${k}` : k); };
  walk({ course: S.course, things: S.things, links: S.links }, '');
  const given = Array.isArray(S.given) ? S.given : [];
  if (qs.length > given.length) E('unknown-without-fact', qs[given.length], `“${qs[given.length]}” is "?" but no fact fixes it: add one to given, or give the number.`);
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
      const L = fin(p.length) ? p.length : 2000;
      seg(id, x, y, x + L, y, { water: p.piece === 'water', mu: p.mu, what: p.surface || p.piece });
      anchors[`${id}.start`] = [x, y]; anchors[`${id}.end`] = [x + L, y]; anchors[id] = [x, y];
      shapes.push({ id, piece: p.piece, is: p.is || p.surface, from: [x, y], to: [x + L, y] });
      x += L;
    } else if (P.kind === 'drop') {
      const what = p.is || (p.piece === 'cliff' ? 'cliff' : 'drop');
      const h = num('height', REAL_SIZE[what] ?? REAL_SIZE.cliff, `${what === 'drop' ? 'the drop' : `the ${what}`} is ${REAL_SIZE[what] ?? REAL_SIZE.cliff} m high (not given)`);
      const top = p.piece === 'cliff' ? 30 : 0;
      if (top) { seg(`${id}.top`, x, y, x + top, y); anchors[`${id}.back`] = [x, y]; x += top; }
      seg(`${id}.face`, x, y, x, y - h);
      anchors[`${id}.edge`] = [x, y]; anchors[`${id}.foot`] = [x, y - h]; anchors[id] = [x, y];
      shapes.push({ id, piece: p.piece, is: what, from: [x - top, y], edge: [x, y], foot: [x, y - h], height: h });
      y -= h;
    } else if (P.kind === 'rise' || P.kind === 'fall') {
      const a = num('angle', 20, 'the angle is 20° (not given)');
      const L = num('length', REAL_SIZE[p.piece] ?? 5, p.piece === 'ramp' ? `the ramp is ${REAL_SIZE.ramp} m long (not given)` : null) ?? REAL_SIZE[p.piece];
      const s = P.kind === 'rise' ? 1 : -1, x2 = x + L * Math.cos(a * rad), y2 = y + s * L * Math.sin(a * rad);
      seg(id, x, y, x2, y2, { mu: p.mu });
      if (P.kind === 'rise') { anchors[`${id}.bottom`] = [x, y]; anchors[`${id}.lip`] = anchors[`${id}.top`] = [x2, y2]; }
      else { anchors[`${id}.top`] = [x, y]; anchors[`${id}.bottom`] = [x2, y2]; }
      anchors[id] = [x, y];
      shapes.push({ id, piece: p.piece, from: [x, y], to: [x2, y2], angle: a, mu: p.mu });
      x = x2; y = y2;
      // a ramp's lip stands over the ground below it: drop straight back down to where it started
      if (p.piece === 'ramp' && !['slope', 'drop', 'gap', 'water'].includes(S.course[i + 1]?.piece)) { seg(`${id}.back`, x, y, x, start[1]); y = start[1]; }
    } else if (P.kind === 'block') {
      const what = p.is || 'box', d = REAL_SIZE[what] && typeof REAL_SIZE[what] === 'object' ? REAL_SIZE[what] : REAL_SIZE.box;
      const gap = num('gap', REAL_SIZE.box.gap, `the ${what} is ${REAL_SIZE.box.gap} m away (not given)`);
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
      const L = num('length', REAL_SIZE.gap, `the gap is ${REAL_SIZE.gap} m wide (not given)`), d = fin(p.depth) ? p.depth : 30;
      seg(`${id}.near`, x, y, x, y - d); seg(`${id}.floor`, x, y - d, x + L, y - d, { water: p.is === 'river' }); seg(`${id}.far`, x + L, y - d, x + L, y);
      anchors[`${id}.near`] = [x, y]; anchors[`${id}.far`] = [x + L, y]; anchors[id] = [x, y];
      shapes.push({ id, piece: 'gap', is: p.is, from: [x, y], length: L, depth: d });
      x += L;
    } else if (P.kind === 'spring') {
      const gap = num('gap', REAL_SIZE.spring, `the spring is ${REAL_SIZE.spring} m on (not given)`);
      seg(`${id}.floor`, x, y, x + gap + 3, y, { mu: p.mu });
      anchors[`${id}.contact`] = [x + gap, y]; anchors[id] = [x + gap, y];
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
  surfaces.push({ id: 'behind', x1: -2000, y1: y0, x2: 0, y2: y0, behind: true });
  return { surfaces, anchors, shapes, low };
}

/** the scene as the engine's world */
export function compile(S0) {
  const S = structuredClone(S0), assumed = [];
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
      const h = spot === 'roof' ? (REAL_SIZE[host.is]?.height ?? 1.5) : spot === 'hand' || spot === 'floor' ? (fin(s.height) ? s.height : (host.is === 'train' ? 1.2 : 0) + (spot === 'hand' ? REAL_SIZE.hand : 0))
        : fin(s.height) ? s.height : (REAL_SIZE.window[host.is] ?? REAL_SIZE.window.default);
      if (!fin(s.height) && h > 0) say(assumed, `it starts ${h} m above the ${host.is === 'plane' || host.is === 'helicopter' ? 'ground' : 'road'} in the ${host.is || 'vehicle'} (not given)`);
      pos[t.id] = [hp[0], hp[1] + h, s.spot === 'window' || !s.spot ? 0.9 : 0];
      vel[t.id] = vel[host.id].slice();
    } else if (s.hangs) {
      pos[t.id] = null;   // placed with its link below
    } else {
      const p = s.at ? anchor(s.at) : [0, surfaces[0] ? surfaces[0].y1 : 0];
      const hAbove = fin(s.air) ? s.air : fin(s.height) ? s.height : 0;
      if (fin(s.air)) p[1] += s.air; else if (fin(s.height)) p[1] += s.height;
      if (hAbove === 0 && (t.launch?.by === 'person' || t.launch?.thrown)) { p[1] += REAL_SIZE.hand; say(assumed, `it leaves a hand ${REAL_SIZE.hand} m above the ground (not given)`); }
      pos[t.id] = [p[0], p[1], 0];
      vel[t.id] = [0, 0, 0];
    }
    if (t.moves) {
      const sp = fin(t.moves.speed) ? t.moves.speed : 0, f = t.moves.dir === 'back' || t.moves.dir === 'left' ? -1 : 1;
      vel[t.id] = [f * sp, 0, 0];
    }
  }
  for (const l of S.links || []) {
    if (l.is === 'spring') { links[l.id] = { kind: 'spring', k: l.k }; continue; }
    const t = byId[l.holds], L = fin(l.length) ? l.length : (say(assumed, `the ${l.is} is 2 m long (not given)`), 2);
    const th = (fin(l.angle) ? l.angle : 0) * rad;
    let P;
    if (l.pivot && anchors[l.pivot]) {
      // a crane's jib or a ceiling: its pivot stands above the point it is over, clear of the ground
      const above = fin(l.above) ? l.above : (say(assumed, `the pivot is ${L + 2} m above ${l.pivot.replace('.', '’s ')} (not given)`), L + 2);
      P = [anchors[l.pivot][0], anchors[l.pivot][1] + above];
    }
    else if (fin(l.pivotHeight)) P = [0, l.pivotHeight];
    else {
      // a crane or a ceiling: the pivot over the start of the course, high enough to swing clear
      P = [anchors[l.over] ? anchors[l.over][0] : 0, (anchors[l.over] ? anchors[l.over][1] : 0) + L + (fin(l.clear) ? l.clear : 1)];
    }
    links[l.id] = { kind: l.is, pivot: [P[0], P[1], 0], L };
    // θ from straight down, positive the way the course runs (the engine's own convention)
    if (t) { pos[t.id] = [P[0] + L * Math.sin(th), P[1] - L * Math.cos(th), 0]; vel[t.id] = [0, 0, 0]; }
  }
  // the stages: the story where given, else the obvious ones from how each starts
  for (const t of things) {
    let steps = [];
    const launch = t.launch;
    const host = t.start?.in && byId[t.start.in];
    if (Array.isArray(t.story) && t.story.length) steps = t.story.map((st) => stageOf(st, t, byId, links, host, vel));
    else if (t.moves && !launch) steps = [{ kind: 'drive', a: [fin(t.moves.accel) ? (t.moves.dir === 'back' ? -1 : 1) * t.moves.accel : 0, 0, 0] }];
    else if (host) {
      const when = fin(t.start.when) ? t.start.when : 0;
      const fwd = vel[host.id][0];
      steps = [{ kind: 'ride', on: host.id, until: { t: when } }, { kind: 'release', throw: launch ? throwVector(launch.speed ?? 0, launch.angle, launch.dir || (launch.angle == null && t.start.spot !== 'hand' ? 'sideways' : 'forward'), fwd) : [0, 0, 0] }, { kind: 'fly' }];
    } else if (t.start?.hangs) {
      steps = [{ kind: 'swing', link: t.start.hangs, until: { bottom: true } }];
    } else if (t.start?.on || /\.(top)$/.test(t.start?.at || '') && PIECES[S.course.find((p) => (p.id || p.piece) === String(t.start.at).split('.')[0])?.piece]?.kind === 'fall') {
      steps = [{ kind: 'slide', on: t.start.on || String(t.start.at).split('.')[0] }];
    } else if (launch) {
      steps = [{ kind: 'fly' }];
      vel[t.id] = throwVector(launch.speed ?? 0, launch.angle, launch.dir || 'forward', 1);
    } else if ((pos[t.id]?.[1] ?? 0) > 1e-9) steps = [{ kind: 'fly' }];
    bodies[t.id] = { m: fin(t.mass) ? t.mass : 1, p: pos[t.id] || [0, 0, 0], v: vel[t.id] || [0, 0, 0], steps, is: t.is };
  }
  return { world: { g: fin(S.g) ? S.g : 9.8, surfaces, links, bodies }, anchors, shapes, assumed };
}

/** one stage of a story, as the engine has it */
function stageOf(st, t, byId, links, host, vel) {
  const until = (u) => u == null ? undefined : u === 'lands' ? { hit: 'any' } : u === 'top' ? { top: true } : u === 'bottom' ? { bottom: true } : u === 'turn' ? { turn: true } : u === 'end' ? { end: true } : u === 'stops' ? { stop: true }
    : typeof u === 'object' ? { ...(fin(u.height) ? { y: u.height, dir: u.dir } : {}), ...(fin(u.time) ? { t: u.time } : {}), ...(fin(u.distance) ? { dist: u.distance } : {}), ...(fin(u.angle) ? { angle: u.angle } : {}), ...(u.lands ? { hit: [].concat(u.lands) } : {}) } : undefined;
  switch (st.do) {
    case 'ride': return { kind: 'ride', on: st.on || host?.id, until: fin(st.until) ? { t: st.until } : until(st.until) || { t: 0 } };
    case 'release': case 'throw': case 'let go': {
      const fwd = host ? vel[host.id][0] : 1;
      return { kind: 'release', throw: fin(st.speed) ? throwVector(st.speed, st.angle, st.dir, fwd) : [0, 0, 0] };
    }
    case 'fly': return { kind: 'fly', until: until(st.until) };
    case 'drive': return { kind: 'drive', a: [fin(st.accel) ? st.accel : 0, 0, 0], until: until(st.until) };
    case 'slide': return { kind: 'slide', on: st.on, mu: st.mu, until: until(st.until) };
    case 'swing': return { kind: 'swing', link: st.on, until: until(st.until) || { bottom: true } };
    case 'spring': return { kind: 'spring', link: st.on, mu: st.mu };
    case 'hit': case 'collide': return { kind: 'collide', with: st.thing, e: st.e };
    case 'wait': return { kind: 'wait', until: st.until === 'hit' || st.hitBy ? { hitBy: st.hitBy || st.by } : fin(st.until) ? { t: st.until } : undefined };
    default: return { kind: st.do };
  }
}

// ---------------------------------------------------------------- answers

/** the event an ask means */
function eventFor(run, thing, at) {
  const evs = run.events.filter((e) => e.body === thing);
  const kinds = { lands: ['lands'], land: ['lands'], landing: ['lands'], hits: ['lands', 'collides'], top: ['top', 'turn'], highest: ['top', 'turn'], release: ['released'], bottom: ['bottom', 'end'], end: ['end'], compressed: ['compressed'], stops: ['stops'], collision: ['collides'], turn: ['turn'] };
  const want = kinds[at] || [at];
  return evs.find((e) => want.includes(e.kind)) || null;
}

/** the highest point of a body's path (sampled, then refined) */
function highest(run, thing) {
  const b = run.bodies[thing];
  let best = -Infinity, tb = 0;
  const end = Number.isFinite(run.end) ? run.end : 10;
  for (let i = 0; i <= 4000; i++) { const t = (end * i) / 4000, s = b.at(t); if (s && s.p[1] > best) { best = s.p[1]; tb = t; } }
  return { y: best, t: tb };
}

/** answer each ask from the run (all numbers the engine's) */
export function answer(S, run, compiled) {
  const out = [];
  for (const a of S.asks || []) {
    const thing = a.thing || S.things?.[0]?.id, b = run.bodies[thing];
    if (!b) { out.push({ ask: a, ok: false, why: `nothing called “${thing}”` }); continue; }
    const start = run.events.find((e) => e.body === thing && e.kind === 'released') || { t: 0, ...b.at(0) };
    const at = a.at || 'lands';
    const E = at === 'start' ? { t: start.t, p: start.p, v: start.v } : eventFor(run, thing, at);
    if (!E && !['height', 'max height'].includes(a.q)) { out.push({ ask: a, ok: false, why: `it never ${at}` }); continue; }
    let value = null, unit = '';
    switch (a.q) {
      case 'time': value = E.t - (a.from === 'start' ? 0 : start.t); unit = 's'; break;
      case 'distance': case 'range': {
        const ref = a.from && run.bodies[a.from] ? run.bodies[a.from].at(E.t).p : a.from === 'start' ? b.at(0).p : start.p;
        value = a.along === 'ground' || a.q === 'range' ? Math.abs(E.p[0] - ref[0]) : Math.hypot(E.p[0] - ref[0], E.p[2] - ref[2]);
        if (a.signed) value = E.p[0] - ref[0];
        unit = 'm'; break;
      }
      case 'height': case 'max height': {
        const h = highest(run, thing), ref = a.from === 'ground' ? 0 : start.p[1];
        value = h.y - ref; unit = 'm'; break;
      }
      case 'drop': value = start.p[1] - E.p[1]; unit = 'm'; break;
      case 'speed': value = vec.len(E.v); unit = 'm s^-1'; break;
      case 'angle': value = (Math.atan2(-E.v[1], Math.hypot(E.v[0], E.v[2])) * 180) / Math.PI; unit = '°'; break;
      case 'compression': value = E.compression; unit = 'm'; break;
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

/** run once, with no unknowns left */
function runOnce(S) {
  let C;
  try { C = compile(S); } catch (e) { return { ok: false, errors: [{ code: e.code || 'cannot-lay-out', path: e.path || '', hint: e.hint || e.message }] }; }
  const run = runWorld(C.world);
  if (!run.ok) return { ok: false, errors: [{ code: run.error.code, path: `things.${run.error.body}.stage ${run.error.step}`, hint: run.error.hint }], compiled: C };
  return { ok: true, run, compiled: C };
}

/** a "given" fact as a number to make zero */
function residual(S, g, r) {
  const thing = g.thing || S.things?.[0]?.id;
  const a = answer(S, r.run, r.compiled).length; void a;
  const [ans] = answer({ ...S, asks: [{ q: g.q || (fin(g.heard) ? 'heard' : g.time != null ? 'time' : g.distance != null ? 'distance' : g.height != null ? 'height' : 'speed'), thing, at: g.at || 'lands', from: g.from, c: g.c, along: g.along }] }, r.run, r.compiled);
  if (!ans?.ok) return null;
  const target = fin(g.heard) ? g.heard : fin(g.time) ? g.time : fin(g.distance) ? g.distance : fin(g.height) ? g.height : g.speed;
  return ans.value - target;
}

/**
 * Check, lay out, solve for any "?" from the given facts, run, and answer.
 * @returns {{ ok, errors?, answers, run, compiled, assumed, solved }}
 */
export function solve(S) {
  const errors = check(S);
  if (errors.length) return { ok: false, errors };
  const qs = [];
  const walk = (o, path) => { if (isQ(o)) qs.push(path); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, path ? `${path}.${k}` : k); };
  walk({ course: S.course, things: S.things, links: S.links }, '');
  let T = S;
  const solved = {};
  if (qs.length) {
    if (qs.length > 1) return { ok: false, errors: [{ code: 'too-many-unknowns', path: qs[1], hint: 'Only one number at a time can be found from a given fact: give the others.' }] };
    const path = qs[0], g = S.given[0];
    const f = (x) => { const r = runOnce(setPath(S, path, x)); return r.ok ? residual(S, g, r) : null; };
    // scan for a change of sign, then halve
    const xs = []; for (let i = 0; i <= 160; i++) xs.push(1e-3 * Math.pow(10, (i / 160) * 7));
    const isAngle = /angle$/.test(path);
    const grid = isAngle ? Array.from({ length: 179 }, (_, i) => -89 + i) : xs;
    let root = null, prev = null;
    for (const x of grid) {
      const y = f(x);
      if (y == null) { prev = null; continue; }
      if (prev && Math.sign(y) !== Math.sign(prev.y)) {
        let lo = prev.x, hi = x, ylo = prev.y;
        for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2, ym = f(m); if (ym == null) break; if (Math.sign(ym) === Math.sign(ylo)) { lo = m; ylo = ym; } else hi = m; if (hi - lo < 1e-12 * Math.max(1, Math.abs(m))) break; }
        root = (lo + hi) / 2; break;
      }
      if (y === 0) { root = x; break; }
      prev = { x, y };
    }
    if (root == null) return { ok: false, errors: [{ code: 'no-solution', path, hint: 'No value of it makes the given fact true: check the numbers.' }] };
    solved[path] = root;
    T = setPath(S, path, root);
  }
  const r = runOnce(T);
  if (!r.ok) return { ok: false, errors: r.errors };
  return { ok: true, answers: answer(T, r.run, r.compiled), run: r.run, compiled: r.compiled, assumed: r.compiled.assumed, solved, scene: T };
}
