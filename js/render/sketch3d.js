// sketch3d.js — a solved sketch (js/scene/sketch.js) stood up in three dimensions.
//
// Ask Suvat answers what is not a motion along a course with a sketch: things, forces, laws. Some go to one of the
// app's own kits (js/scene/tokit.js). The rest had only a flat drawing; this gives every one of them a place, real
// objects and its forces in it: a seesaw with two children on it, someone running up the stairs, a car towing a
// caravan, a car held on a bend by friction, a skydiver, a crate on a table, a charge going round in a field.
//
// The numbers are the sketch's, given or found by its laws (rule 4). What is chosen here is staging only: how big the
// room is, how long the road is, how a long or a tiny motion is fitted to the place (then no scale is shown).

import { standsOn, pressing, hungAlike, springAlong, runToCatch, ontoShelf, sinksIn, runsInWheel } from './stages-first3d.js';
import { paperCourse, paperMarks, pumpsUp, swingsUp, bursts } from './stages-paper3d.js';
import { sinksIn as intoMud, hangsBack, stretchedOut, drumSpin, discTurn, twoLoads, upLadder, toolPivot, coasterLoop } from './stages-common3d.js';
import { rodBalanced, onThread, oneOff, swoop, hammered, toHeight, burrows, bandPulled, byBearings, tiltsOver, upWall, onWall, threeWays, kiteHeld, offBlocks } from './stages-book3d.js';
import { parted, compass, atWork, lightRuns } from './stages-simple3d.js';
import { upAndDown } from './stages-stream3d.js';
import { rightThrough } from './stages-rail3d.js';
import { overTheRow, passesBy, guyedPole, overTableEdge, onTheBelt, ontoAirbag, movingWalkway, askedCourse, holdsUp, intoWater, caughtFalling, shotThrough, ijMoves, hatchHeld, poleBetween, shoveOff, spinStation, inLiquid, barrowLift, twoDown, conjured, throughWall, pushAlong, towUp, bothArms, ballastOut, carriedOn, shovedPair, ropesAhead, knockedAside, adrift, penaltyKick, pecks, alongDeck, hammerNail, zipWire, endOfBoard, burrowUp, inTheRain, onTrampoline, liftTrip } from './stages-asked3d.js';
import { classicCourse, classicMarks, overAnEdge, loopFrom, onItsLegs, eitherSide } from './stages-classic3d.js';
import { passingCourse, passingEnd, passingMarks, onePastAnother, dropsOnto, dripping, metreRule, liftedAllDay } from './stages-passing3d.js';
import { trapCourse, trapMarks, partWayBack, twoWorlds, pushedTwoWays, oneOnAnother } from './stages-traps3d.js';
import { onASlant, onATray, upRope } from './stages-slant3d.js';
import { handLift, weighedOn, pendulumSwing, landsLeaves } from './stages-hand3d.js';
import { inLine, overEdge, springGun, offCushion, cueShot } from './stages-wide3d.js';
import { makeObjects } from './objects3d.js';
import { roomKind } from './homes3d.js';
import { objectOf } from '../scene/objects.js';
import { spelt } from '../scene/plainly.js';
import { WHO as PERSON } from '../scene/sizes.js';
import { isPerson } from '../scene/people.js';
import { namedLoads } from '../scene/whose.js';
import { sedan, motorbike, riverBoat } from './models3d/roadsters.js';
import { animal } from './models3d/animals.js';
import { monkey } from './models3d/monkey.js';
import { creatureOf } from './course3d.js';
import { airliner, lightPlane } from './models3d/airliner.js';
import { quantityText } from './sketch2d.js';
import { T } from '../notation.js';
import { hingedRod, elasticDrop, chain, underSea, onChart, toAndFro, alongLine, onAirTable, liftShaft, cornerWalk, steadyFall, onRiver, turningWheel, leaningLadder, caught, goesInto, courseOf } from './stages3d.js';
import { drumRound, sprungUp, climbsUp, smoothRun, windFlight, overBoard, hauled, dragged, pullerIn, hungByTwo, forkLift } from './stages-more3d.js';
import { asLine, lineCourse, withForces, onCable, roundLevel, roundEarth, hosing, springPair, onPivot, overHump, bentKnees } from './stages-line3d.js';
import { escalator, sledDogs, highInTree, shelfLoaded, jetsOff, climbsRope } from './stages-place3d.js';
import { forceFan, rodEnds, yoYo } from './stages-force3d.js';
import { alongRiver, clothPulled } from './stages-river3d.js';
import { twoHung, bowDrawn, gripsSlope, craneBalance, bargeLine } from './stages-hold3d.js';
import { struckBack, inTheTank, heldAside, wallOfDeath, armsIn, catapulted, forceTable, equalsMeet, struckOff, afloat, turnIt, tugOfWar, leansOut, ruleMarks, clockHand } from './stages-body3d.js';
import { castPlain, sizeOf } from './castart.js';
import { setApart, heldLevel, firedUnderSea, gulped } from './stages-apart3d.js';
import { bonePulled, chairLift, letGoOver, dropFalls } from './stages-show3d.js';
import { pastWindow, floatsPart, heldUnder, landsHard, pairInTow } from './stages-seen3d.js';
import { solve } from '../scene/ir.js';
import { sceneLike } from '../scene/like3d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const VAN = /\b(van|ambulance|minibus)\b/i, BULLET = /\b(bullet|pellet)\b/i;
const YOUNG = /\b(boy|girl|child|kid|toddler|baby|brother|sister)\b/i;
const CAR = /\b(car|taxi|van|jeep|racing car|police car|ambulance)\b/i, LORRY = /\b(lorry|truck|tractor|breakdown|locomotive|engine|bus|coach|tanker)\b/i, BIKE = /\b(motor ?bike|motor ?cycle|scooter|moped)\b/i;
const TOWED = /\b(trailer|caravan|carriage|wagon|horse ?box|coach|skip)\b/i;
const BOAT = /\b(boat|ferry|ship|barge|dinghy|yacht|tug|ferryboat|motorboat|speedboat)\b/i, FLOATS = /\b(boat|ferry|ship|barge|canoe|kayak|raft|dinghy|yacht|tug|ferryboat|motorboat|speedboat)\b/i;   // (a canoe, a kayak and a raft have models of their own)
const WEIGHTY = /\b(particle|mass|load|weight|body|object|bob|block)\b/i;

/* ── things the object library has no entry for, described in the same parts ── */
const beastOf = (n) => creatureOf(n) || (/monkey/i.test(String(n || '')) ? { L: 0.6, H: 0.67, top: 0.9 } : null);
const caravan = { size: [4.6, 2.5, 2.1], parts: [
  { s: 'box', d: [4.4, 1.85, 2.1], b: 0.28, at: [0, 1.5, 0], m: 'paint', c: '#f4f1e8' }, { s: 'box', d: [4.42, 0.34, 2.12], b: 0.06, at: [0, 0.98, 0], m: 'paint', c: '#3f7f8f' },
  { s: 'box', d: [0.9, 0.6, 2.13], b: 0.05, at: [-1.2, 1.72, 0], m: 'screen', c: '#26323d' }, { s: 'box', d: [0.9, 0.6, 2.13], b: 0.05, at: [1.25, 1.72, 0], m: 'screen', c: '#26323d' }, { s: 'box', d: [0.62, 1.5, 0.03], b: 0.02, at: [0.1, 1.45, 1.06], m: 'paint', c: '#e6e0d2' }, { s: 'box', d: [0.12, 0.03, 0.04], at: [0.32, 1.45, 1.09], m: 'steel' },
  { s: 'cyl', r: 0.33, h: 0.22, at: [-0.1, 0.33, 0.92], rot: [90, 0, 0], m: 'rubber', mirror: 'z' }, { s: 'cyl', r: 0.17, h: 0.24, at: [-0.1, 0.33, 0.92], rot: [90, 0, 0], m: 'steel', mirror: 'z' }, { s: 'box', d: [4.2, 0.14, 1.6], at: [0, 0.6, 0], m: 'iron' }] };
const trailer = { size: [3.2, 1.35, 1.8], parts: [
  { s: 'box', d: [3.1, 0.1, 1.75], at: [0, 0.62, 0], m: 'darkwood' }, { s: 'box', d: [3.1, 0.42, 0.05], at: [0, 0.86, 0.86], m: 'paint', c: '#c96f2c', mirror: 'z' }, { s: 'box', d: [0.05, 0.42, 1.75], at: [1.54, 0.86, 0], m: 'paint', c: '#c96f2c', mirror: 'x' },
  { s: 'box', d: [0.8, 0.62, 0.8], b: 0.02, at: [-0.7, 0.99, 0.2], m: 'wood' }, { s: 'box', d: [0.7, 0.5, 0.7], b: 0.02, at: [0.35, 0.93, -0.25], m: 'card' }, { s: 'box', d: [0.5, 0.4, 0.5], b: 0.02, at: [0.8, 0.88, 0.4], m: 'wood' },
  { s: 'cyl', r: 0.34, h: 0.2, at: [0, 0.34, 0.98], rot: [90, 0, 0], m: 'rubber', mirror: 'z' }, { s: 'cyl', r: 0.18, h: 0.22, at: [0, 0.34, 0.98], rot: [90, 0, 0], m: 'steel', mirror: 'z' }] };
const van = (c) => ({ size: [4.9, 2.3, 1.95], parts: [
  { s: 'slab', p: [[-2.4, 0.42], [2.35, 0.42], [2.42, 0.95], [1.95, 1.2], [1.35, 2.12], [1.1, 2.26], [-2.3, 2.26], [-2.42, 2.1]], w: 1.9, m: 'paint', c }, { s: 'slab', p: [[1.02, 1.25], [1.78, 1.25], [1.3, 2.0], [1.02, 2.06]], w: 1.93, m: 'screen', c: '#1f2b36' }, { s: 'box', d: [0.03, 0.98, 1.62], b: 0.01, at: [1.68, 1.66, 0], rot: [0, 0, 32.5], m: 'screen', c: '#1f2b36' },
  { s: 'box', d: [0.02, 1.5, 1.93], b: 0.005, at: [0.55, 1.3, 0], m: 'iron' }, { s: 'box', d: [0.14, 0.2, 1.94], b: 0.04, at: [2.42, 0.55, 0], m: 'black' }, { s: 'box', d: [0.12, 0.2, 1.94], b: 0.04, at: [-2.42, 0.55, 0], m: 'black' }, { s: 'ball', d: [0.12, 0.2, 0.32], at: [2.38, 0.9, 0.7], m: 'china', mirror: 'z' }, { s: 'box', d: [0.04, 0.4, 0.12], b: 0.01, at: [-2.42, 1.1, 0.85], m: 'gloss', c: '#c8202c', mirror: 'z' }, { s: 'box', d: [0.16, 0.03, 0.04], at: [0.75, 1.15, 0.97], m: 'steel', mirror: 'z' },
  ...[1.5, -1.5].flatMap((x) => [{ s: 'cyl', r: 0.34, h: 0.24, at: [x, 0.34, 0.86], rot: [90, 0, 0], m: 'rubber', mirror: 'z' }, { s: 'cyl', r: 0.19, h: 0.26, at: [x, 0.34, 0.86], rot: [90, 0, 0], m: 'steel', mirror: 'z' }])] });
const bulletSpec = { size: [0.05, 0.016, 0.016], parts: [{ s: 'lathe', p: [[0, 0], [0.008, 0], [0.008, 0.03], [0.0065, 0.04], [0.003, 0.048], [0, 0.05]], m: 'brass', at: [-0.025, 0.008, 0], rot: [0, 0, -90] }] };
const lorry = { size: [7, 3.2, 2.4], parts: [
  { s: 'box', d: [4.8, 2.1, 2.4], b: 0.06, at: [-1.05, 2.05, 0], m: 'paint', c: '#f0ede4' }, { s: 'box', d: [4.82, 0.3, 2.42], b: 0.02, at: [-1.05, 1.35, 0], m: 'paint', c: '#b5382f' }, { s: 'box', d: [6.8, 0.26, 1.1], at: [0, 0.8, 0], m: 'iron' },
  { s: 'slab', p: [[1.5, 0.62], [3.45, 0.62], [3.45, 1.6], [3.15, 2.65], [1.5, 2.75]], w: 2.3, m: 'paint', c: '#b5382f' }, { s: 'box', d: [0.04, 0.8, 1.9], b: 0.02, at: [3.33, 2.1, 0], rot: [0, 0, 16], m: 'screen', c: '#1f2b36' }, { s: 'box', d: [0.8, 0.62, 2.33], b: 0.05, at: [2.5, 2.12, 0], m: 'screen', c: '#1f2b36' },
  { s: 'box', d: [0.2, 0.34, 2.36], b: 0.05, at: [3.45, 0.62, 0], m: 'iron' }, { s: 'ball', d: [0.08, 0.2, 0.3], at: [3.47, 0.98, 0.85], m: 'china', mirror: 'z' },
  ...[2.45, -1.6, -2.75].flatMap((x) => [{ s: 'cyl', r: 0.5, h: 0.34, at: [x, 0.5, 1.02], rot: [90, 0, 0], m: 'rubber', mirror: 'z' }, { s: 'cyl', r: 0.26, h: 0.36, at: [x, 0.5, 1.02], rot: [90, 0, 0], m: 'steel', mirror: 'z' }])] };

const like = (id, tMax, bodies, scene) => ({ kind: 'lab', any3: true, kit3: id, id: `sketch:${id}`, tMax, bodies, units: ['m'], title: '', moments: [], still: !['tow', 'bend'].includes(id), scene: { props: [], noVel: true, ink: { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' }, ...scene } });
function mover(key, name, tMax, pos, vel, o = {}) {
  const at = (t) => clamp(t, 0, tMax);
  return { key, name, sprite: 'none', t0: 0, tEnd: tMax, pos: (t) => pos(at(t)), vel: (t) => (t < 0 || t > tMax ? { x: 0, y: 0 } : vel(at(t))), speed(t) { const v = this.vel(t); return Math.hypot(v.x, v.y, v.z || 0); }, noPath: true, ...o };
}
const arrowAt = (x, y, dx, dy, len, label, o = {}) => ({ x, y, z: o.z || 0, dx: dx * len, dy: dy * len, dz: (o.dz || 0) * len, label, hue: o.hue });
const homeOf = (words, x0, x1, h = 2.7) => ({ home: roomKind(words), x0, x1, back: -2.4, front: 4, h: Math.max(2.7, h), stand: null });

/** down a pole or a rope, held back by the friction of the hands on it */
function downThePole(x) {
  const out = onCable({ ...x, words: `${x.words} who climbs a rope`, v: (s, of) => (s === 'P' ? x.v('R') : s === 'R' ? undefined : x.v(s, of)) }, upRope); if (!out) return null; const f0 = out.scene.forces, b0 = out.scene.build, top = out.scene.box.yHi - 0.3;
  out.scene.forces = (t) => (f0?.(t) || []).map((f) => (/^T\b/.test(f.label || '') ? { ...f, label: quantityText(x.hold || 'F', x.v('R'), 'N') } : f));
  if (/\bpole|drainpipe\b/.test(x.words)) out.scene.build = (c) => { b0(c); const { P: K, THREE } = c, q = K.mesh(new THREE.CylinderGeometry(0.035, 0.035, top, 24), K.M.steel); q.position.set(0.2, top / 2, 0); c.add(q); };
  return out;
}
/** let fall, and stopped in so far: its speed as it lands, and then the deceleration that stops it (no mass told, so no force is shown) */
function fallsStops(x) {
  if (x.v('h') > 4 && x.v('d') >= 0.3 && !/\b(?:floor|stairs?|room|indoors?|gym|mat)\b/.test(x.words)) { const out = ontoAirbag(x); if (out) return out; }
  const a = x.v('a'), u = x.v('v'), h = x.v('h'), d = x.v('d'), out = landsHard({ ...x, words: `${x.words} floor`, res: { setup: 'drop_stopped' }, v: (s, of) => (s === 'm' ? 1 : s === 'R' ? 20 : s === 'g' ? 9.8 : s === 't' ? undefined : x.v(s, of)) }); if (!out) return null; const b = out.bodies[0], S = out.scene, y0 = b.pos(4).y, tc = 1.6;
  S.forces = (t) => { const p = b.pos(t); return t < tc ? [{ ...x.arrowAt(0.42, p.y + 0.3, 0, -1, 0.3 + 0.4 * (t / tc), t > tc - 0.35 ? quantityText('v', u, 'm s^-1') : '', { z: 0.2 }), hue: 'vel' }] : [{ ...x.arrowAt(0.42, y0 + 0.15, 0, 1, 0.8, quantityText('a', a, 'm s^-2'), { z: 0.2 }), hue: 'acc' }]; };
  S.marks = (t) => [{ x: -0.75, y: 1.5, z: 0.1, label: `falls ${quantityText('h', h, 'm').replace(/^[^\d]*/, '')}`, small: true, bare: true }, ...(t > tc ? [{ x: -0.75, y: 0.5, z: 0.1, label: `stops in ${quantityText('d', d, 'm').replace(/^[^\d]*/, '')}`, small: true, bare: true }] : [])]; return out;
}
const atRestPushed = (x) => dragged({ ...x, words: /\b(?:push|pull|drag|haul|tow)/.test(x.words) ? x.words : `${x.words} pushed`, v: (s, of) => (s === 'theta' ? 0 : s === 'R' ? x.v('N') : s === 'a' ? x.v('a') || 0 : x.v(s, of)) });   // (along the level, and it may not budge)
const PAPER_STAGES = { slant_faster: (x) => onASlant(x), third_force: (x) => forceTable(x), two_forces: (x) => (/^(?:block|load|particle|object|body|point|ring)$/.test(x.things?.[0]?.is || 'block') && !/\b(?:box|crate|boat|barge|sledge|log|car|tug|dogs?)\b/.test(x.words) ? onAirTable(x) : null), leans_in: (x) => bend(x), share_lost: (x) => smoothRun({ ...x, v: (s, of) => (s === 'g' ? x.v('v') ** 2 / (2 * x.v('h')) : x.v(s, of)) }), wall_slips: onWall, how_many_over: overTheRow, lands_leaves: (x) => landsLeaves({ ...x, onTrampoline }), pendulum: pendulumSwing, pendulum_g: pendulumSwing, holds_up: holdsUp, pole_between: poleBetween, plunge: intoWater, lift_mass: liftShaft, energy_rate: (x) => { const o = liftShaft({ ...x, res: { ...x.res, setup: 'lift_mass' }, v: (s, of) => (s === 'a' ? 0 : x.v(s, of)) }); if (!o) return null; const m0 = o.scene.marks, b = o.bodies[0], up = !/down|descend/.test(x.words); o.scene.marks = (t) => { const q = b.pos(t); return [...(m0?.(t) || []), { x: q.x + 1.7, y: q.y + 1.3, z: 1.2, label: `${up ? '+' : '−'}${quantityText('', x.v('E'), 'J').replace(/^[\s=:]+/, '')} each second`, bare: true }]; }; return o; }, in_contact: shovedPair, in_contact_rough: shovedPair, ropes_ahead: ropesAhead, ij_impulse: knockedAside, push_pair: pushAlong, tow_up: towUp, by_both_arms: bothArms, ballast: ballastOut, barrow: barrowLift, after_the_first: twoDown, floats_down: (x) => steadyFall({ ...x, words: `${x.words} parachute` }), towed_one: (x) => tow({ ...x, say: (s, of, word) => x.say(s === 'R2' ? 'R' : s, of, word), v: (s, of) => (s === 'm1' ? x.v('M') : s === 'm2' ? x.v('m') : s === 'R2' ? x.v('R') : s === 'T' || s === 'a' ? x.v(s, of) : undefined) }), held_edge: hatchHeld, lands_stops: fallsStops, stops_dead: (x) => struckBack({ ...x, words: `${x.words} wall` }), shot_through: shotThrough, ij_moves: ijMoves, holds_still: atRestPushed, gets_going: atRestPushed, tips_over: overAnEdge, loop_from: loopFrom, legs_share: onItsLegs, either_side: eitherSide, passes_same_way: onePastAnother, passes_other_way: onePastAnother, drops_onto: dropsOnto, fall_apart: dripping, metre_rule: metreRule, part_way_back: partWayBack, weight_elsewhere: twoWorlds, weight_two: twoWorlds, rests_on: onTrampoline, lift_trip: (x) => liftTrip({ ...x, liftShaft }), rod_com: (x) => rodOnTwo(x), rod_ratio: (x) => rodOnTwo(x), beam_centre: (x) => rodOnTwo(x), clears_row: overTheRow, row_pulled: (x) => chain({ ...x, tens: [1, 2, 3].map((k) => x.v(`T${k}`)).slice(0, (x.v('n') || 1) - 1), asked: (x.res.answers || []).map((q) => q.ask?.sym || q.sym), v: (q) => x.v(q === 'T' ? 'T1' : q) }), off_the_wall: (x) => struckBack({ ...x, v: (q) => (q === 'I' ? x.v('I') ?? 0 : q === 'm' ? x.v('m') ?? 0 : x.v(q)) }), carried_on: (x) => (/\bescalator/.test(x.words) ? escalator({ ...x, v: (q) => (q === 'h' ? (x.v('L') || 12) * 0.5 : x.v(q)) }) : movingWalkway(x)), rain_slant: inTheRain, burrows_up: burrowUp, compass_three: onAirTable, ij_from_rest: onAirTable, up_steps: climb, hinge_near: turnIt, end_of_board: endOfBoard, pulled_over: (x) => bonePulled(x) || tugOfWar({ ...x, v: (s, of) => x.v({ P: 'F1', Q: 'F2' }[s] || s, of) }), hoist_stages: hoistStages, circle_ends: whirl, near_end: (x) => beam({ ...x, say: (s, of, word) => (s === 'R1' ? quantityText('P', x.v('P'), 'N') : s === 'R2' ? quantityText('Q', x.v('Q'), 'N') : x.say(s, of, word)), v: (s, of) => ({ x1: 0, x2: x.v('x'), R1: x.v('P'), R2: x.v('Q') })[s] ?? (s === 'M' || s === 'x3' || s === 'xc' ? undefined : x.v(s, of)) }), scales_read: (x) => liftShaft({ ...x, res: { ...x.res, setup: 'lift_stood' }, things: x.things.length > 1 ? x.things : [x.things[0], x.things[0]] }), held_rough: gripsSlope, tugs_steady: (x) => ropesAhead({ ...x, v: (s, of) => (s === 'a' ? 0 : x.v(s, of)) }), pushed_two_ways: pushedTwoWays, one_on_another: oneOnAnother, on_a_slant: onASlant, on_a_tray: onATray, through: rightThrough, up_and_down: upAndDown, orbit_timed: (x) => roundEarth(x), roped_level: (x) => dragged({ ...x, words: `${x.words} steady pull`, v: (s, of) => (s === 'P' ? x.v('T') : s === 'R' ? x.v('N') : s === 'theta' ? 0 : x.v(s, of)) }), against_stream: alongRiver, with_stream: alongRiver, slips_under: clothPulled, crane_balance: craneBalance, tow_line: (x) => (/\bbarge/.test(x.words) ? bargeLine(x) : chain(x)), two_hung: twoHung, bow_drawn: bowDrawn, grips_slope: gripsSlope, two_legs: byBearings, goes_over: tiltsOver, on_a_wall: onWall, three_ways: threeWays, kite_held: kiteHeld, push_off: offBlocks, com_two: rodBalanced, two_arms: toolPivot, least_loop: coasterLoop, sags: (x) => hungByTwo({ ...x, words: `${x.words} wire`, v: (s, of) => (/^theta[12]$/.test(s) ? 90 - x.v('theta') : /^T[12]$/.test(s) ? x.v('T') : x.v(s, of)) }), same_spring: twoLoads, beam_loads: (x) => shelfLoaded(x) || beam({ ...x, v: (s, of) => (s === 'M' ? (x.v('P') || 0) / 9.8 : x.v(s, of)) }), turned_by: (x) => (/hamster|mouse|rat|gerbil|squirrel/.test(x.words) && runsInWheel(x)) || discTurn(x) || turningWheel(x), lost_on_way: (x) => { const y = smoothRun({ ...x, v: (s, of) => (s === 'g' ? (x.v('v') ** 2 - x.v('u') ** 2) / (2 * x.v('h')) : x.v(s, of)) }); if (y) { const m0 = y.scene.marks, b = y.scene.box; y.scene.marks = (t) => [...(m0?.(t) || []), { x: b.xHi - 1.6, y: 1.9, z: 0.6, label: `${quantityText('E', x.v('E'), 'J')} lost to friction` }]; } return y; }, sinks_in: intoMud, hangs_back: hangsBack, stretched_out: stretchedOut, hangs_still: onThread, one_jumps_off: oneOff, swoops: swoop, speed_to_height: toHeight, circle_force: (x) => roundLevel({ ...x, turntable, bend }), round_rate: (x) => roundLevel({ ...x, turntable, bend }), stops_twice: (x) => alongLine({ ...x, res: { ...x.res, setup: 'varying' }, v: (s, of) => (s === 't' ? x.v('t2') : s === 'C' ? 0 : x.v(s, of)) }), gravity_here: standsOn, force_parts: parted, work_slant: (x) => dragged({ ...x, words: `${x.words}. steady pull`, v: (s, of) => (s === 'P' ? x.v('F') : s === 'F' ? undefined : x.v(s, of)) }), opposed: (x) => bonePulled(x) || (/\bwrestl\w*|\bpush(?:es|ing)? (?:against )?each other\b|\bshov\w*|\brugby\b/.test(x.words) && shoveOff(x)) || (/\brope\b|tug|people|team/.test(x.words) ? tugOfWar({ ...x, v: (s) => ({ P: x.v('F1'), Q: x.v('F2'), a: 0.4, quiet: 1 })[s] }) : null), velocity_parts: parted, compass_forces: compass, power_time: atWork, steady_pace: (x) => (/\b(?:climbs?|climbing|up)\b/.test(x.words) && upWall({ ...x, v: (k) => (k === 'h' ? x.v('s') : k === 'v' || k === 't' ? x.v(k) : undefined) })) || (x.things[0]?.is === 'light' ? lightRuns(x) :  /\b(?:submarine|diver|scuba|whale|turtle|dolphin|seal)\b/.test(x.words) && !/\bburrow|\bdig/.test(x.words) ? underSea({ ...x, rise: true }) : burrows(x)), spring_gun: springGun, cable_strut: (x) => hingedRod({ ...x, light: true, things: [x.things[0], x.things[0]] }), drift_apart: (x) => recoil(x), sent_off: catapulted, blocks_in_line: inLine, over_edge: overEdge, round_fast: roundEarth, jets_off: jetsOff, force_fan: forceFan, rod_com: rodEnds, comes_down: (x) => (/\b(?:lake|sea|pond|river|water|pool|ocean|lagoon|harbour)\b/.test(x.words) ? underSea({ ...x, rise: true }) : yoYo(x)), string_limit: (x) => roundLevel({ ...x, turntable, bend }),
  run_between: (x) => { const h = x.v('h1'), h2 = x.v('h2'), u = x.v('u') || 0, g = x.v('g') || 9.8; return h2 < h ? smoothRun({ ...x, partway: { h: h2, v: x.v('v') }, v: (s, of) => (s === 'h' ? h : s === 'v' ? Math.sqrt(u * u + 2 * g * h) : x.v(s, of)) }) : null; },
  full_circle: (x) => whirl(x), pumped: (x) => liftedAllDay(x) || pumpsUp(x), hung_block: swingsUp, in_current: windFlight, pulled_along: (x) => dragged({ ...x, words: `${x.words} pull`, v: (s, of) => (s === 'R' ? x.v('N') : x.v(s, of)) }), bursts, vector_letters: onAirTable, vector_motion: (x) => { const g = (s) => x.v(s); return onChart({ ...x, v: (s) => ({ x0: 0, y0: 0, X: g('P1'), Y: g('P2'), U: g('U1'), V: g('U2'), t: g('t'), d: Math.hypot(g('P1'), g('P2')) })[s], bend: [g('A1'), g('A2')], end: x.res.answers?.some((q) => q.ask?.sym === 'S') ? g('S') : null }); } };
const FIRST_STAGES = { ...PAPER_STAGES, along_deck: (x) => alongDeck(x), push_off_alike: (x) => recoil(x), bobs_up: (x) => underSea({ ...x, rise: true, still: !/\b(?:let go|released?|releases)\b/.test(x.words) }), pass_by: passesBy, guyed: guyedPole, table_time: overTableEdge, pulley_time: letGoOver, tow_pair: (x) => (/\b(?:barge|boat)/.test(x.words) ? bargeLine(x) : pairInTow(x)), drop_stopped: landsHard, shared_lift: hungAlike, held_under: heldUnder, passes_window: pastWindow, float_part: floatsPart, float_under: floatsPart, vector_three: onAirTable, apart_same: setApart, apart_accel: setApart, carried_along: (x) => (/\bbelt\b|\btrolley\b|\btray\b/.test(x.words) && !/\b(?:lorry|truck|van|train|bus|brak\w*|decelerat\w*)\b/.test(x.words) && carriedOn(x)) || grip(x), apart_away: setApart, apart_square: setApart, held_level: heldLevel, stretched_to: stretchedOut, pushed_down: (x) => dragged({ ...x, v: (s, of) => x.v(s === 'R' ? 'N' : s, of) }), seesaw_mass: (x) => seesaw({ ...x, v: (k) => x.v({ F1: 'm1', F2: 'm2' }[k] || k), say: (s, of, word) => x.say({ F1: 'm1', F2: 'm2' }[s] || s, of, word), who: x.things.map((q) => q.is) }), crossed: (x) => { const dir = (s) => ({ up: 0, right: 90, down: 180, left: 270 })[(x.res.arrows || []).find((a) => a.sym === s)?.dir], L = ['P', 'A', 'Q', 'B'].filter((s) => x.v(s) > 0); return forceFan({ ...x, v: (k) => (k === 'names' ? Object.fromEntries(L.map((s, i) => [i + 1, /[AB]/.test(s) ? '' : s])) : /^F\d$/.test(k) ? x.v(L[+k[1] - 1]) : /^D\d$/.test(k) ? dir(L[+k[1] - 1]) : /^[XYR]$/.test(k) ? 0 : x.v(k)) }); }, weight_here: standsOn, stands_on: standsOn, hydraulic: pressing, held_alike: hungAlike, spring_pulled: (x) => bandPulled(x) || springAlong(x), run_to_catch: runToCatch, height_energy: (x) => handLift(x) || ontoShelf(x) || highInTree(x) || climb(x), upward: (x) => climbsRope(x) || (/\b(submarine|under ?water|sea ?bed|scuba)\b|\b(?:held|pushed|kept|pulled) (?:under|below|beneath) (?:the )?(?:water|sea|surface)\b/.test(x.words) ? underSea({ ...x, rise: true }) : (/\b(?:lift|elevator)\b(?! force)/.test(x.words) && x.v('P') > 0 ? liftShaft({ ...x, v: (s, of) => (s === 'T' ? x.v('P') : x.v(s, of)) }) : null) || onCable(x, climb)), raised_power: (x) => upLadder(x) || climb(x), raised_work: (x) => escalator(x) || upRope(x) || upWall(x) || upLadder(x) || climb(x), cable_limit: (x) => liftShaft(x) || onCable({ ...x, res: { ...x.res, setup: 'upward' }, v: (q, of) => (q === 'P' ? x.v('T') : q === 'W' ? x.v('m') * (x.v('g') || 9.8) : x.v(q, of)) }, climb), orbit_held: roundEarth };
export function sketchLike(res, { title = '', text = '' } = {}) {
  if (!res?.ok || !res.sketch || !(res.things || []).length) return null;
  { const n = (s) => (res.values || []).find((q) => q.sym === s)?.value; if (res.setup === 'in_g' && n('v') < n('u')) res = { ...res, values: res.values.map((q) => (q.sym === 'a' ? { ...q, value: -q.value } : q)) }; }
  // ("they stick together": no stick)
  const words = spelt(`${title} ${text}`).toLowerCase().replace(/\bstick(s|ing)?(?= (?:together|to\b))/g, 'join$1').replace(/\btoy (?:truck|lorry|van|bus)\b/g, 'toy car').replace(/^(?=[^]*\btugs?\b)([^]*?)\b(?:oil |super)?tanker\b/, '$1ship'), things = res.things.map((t) => (/^(?:car|truck|lorry|van|bus)$/.test(t.is) && /\btoy (?:car|truck|lorry|van|bus)\b/.test(words) ? { ...t, is: 'toy car' } : t));
  const v = (sym, of) => { const list = (res.values || []).filter((q) => q.sym === sym && fin(q.value)); return (list.find((q) => q.of === of) || (of == null ? list[0] : list.find((q) => !q.of)))?.value; };
  const unitOf = (sym) => (res.values || []).find((q) => q.sym === sym)?.unit;
  const say = (sym, of, word) => { const x = v(sym, of); return fin(x) ? `${word} ${quantityText('', x, unitOf(sym)).replace(/^[^\d−-]*/, '')}` : word; };
  // (each asked thing named by what the question calls it, where the reader left it a letter)
  const nounAt = (i, re, dflt) => { const all = [...words.matchAll(new RegExp(re.source, 'gi'))].map((m) => m[0]); return re.test(things[i]?.is || '') ? things[i].is : all[Math.min(i, all.length - 1)] || things[i]?.is || dflt; };
  // (a thing the reader left as "particle" or "load" is what the question calls it: the monkey, the piano)
  const PLAIN = /^(?:a |the )?(?:particle|object|body|mass|load|thing|item|block|person)s?$/i, NOT = /^(?:force|string|rope|cable|table|slope|plane|floor|ground|wall|surface|spring|field|circle|ring|road|river|line|point|ball bearing|time|speed|mass|weight|normal|light|horizontal|vertical|page|magnetic|electric|coefficient|end|bank|moment|resultant|tension|acceleration|crane|hoist|winch|gantry)$/i;
  const called = [...words.matchAll(/\b(?:a|an|the|her|his|one)\s+(?:[\d.,]+ ?(?:kg|g|tonnes?|n)\s+)?((?:[a-z-]+\s+){0,2}?[a-z-]+)\b/g)].map((m) => m[1].split(/\s+/).at(-1)).filter((w) => !NOT.test(w) && (objectOf(w) || beastOf(w) || PERSON.test(w) || CAR.test(w) || LORRY.test(w) || BOAT.test(w)));
  if (things.length === 1 && PLAIN.test(String(things[0].is || 'particle')) && called.length && !/\bparticle\b/.test(words)) things[0] = { ...things[0], is: called.find((w) => !/^(?:crane|hoist|winch|motor|machine|forklift|pulley)$/.test(w)) || called[0] };   // (what is lifted, and not the crane)
  const X = { res, words, things, v, say, nounAt, unitFor: unitOf, like, mover, arrowAt, figureOf, makeObjects, castPlain, sizeOf };
  const make = { ...FIRST_STAGES, leaves_ball: offTheBall, falls_in_lift: insideTheLift, seesaw, climb: (x) => chairLift(x) || upRope(x) || upWall(x) || upLadder(x) || climb(x), tow, bend, banked: bend, beam, combine, floor_grip: grip, vertical_circle: whirl, sticks_energy: combine, seesaw_extra: seesaw, efficiency: climb, hinged_rod: hingedRod, elastic_drop: elasticDrop, chain, depth_pressure: underSea, vector_path: onChart, shm: toAndFro, varying: alongLine, vector_forces: onAirTable, lift: liftShaft, lift_man: (x) => (Math.abs(x.v('a') || 0) < 1e-9 && chairLift(x)) || liftShaft(x), river_across: onRiver, river_steer: onRiver, corner_walk: cornerWalk, steady_fall: (x) => dropFalls(x) || steadyFall(x), rim_speed: (x) => drumSpin(x) || discTurn(x) || turningWheel(x), ladder: leaningLadder, average_force: (x) => { if (Math.abs(x.v('u')) < 1e-9 && x.v('v') > 0) return cueShot(x) || struckOff(x); if (Math.abs(x.v('v')) < 1e-9) { const down = landsHard(x); if (down) return down; } const y = { ...x, v: (s, of) => (s === 'v' ? -x.v('v') : x.v(s, of)) }; return (x.v('v') < 0 ? (/\b(?:cushion|snooker|billiard|pool (?:ball|table))\b/.test(words) && offCushion(y)) || struckBack(y) : null) || caught(x) || hammered(x) || (Math.abs(x.v('v')) < 1e-9 && /\b(?:racket|bat|stick|paddle)\b/.test(words) ? struckBack(y) : null); }, penetrates: goesInto, lift_stood: liftShaft, round_bend: bend, drum: drumRound, big_wheel: drumRound, spring_up: sprungUp, climb_steady: (x) => { const y = /\b(crane|hoist|winch)\b/.test(words) ? onCable({ ...x, res: { ...x.res, setup: 'upward' }, v: (s, of) => (s === 'a' ? 0 : s === 'u' ? x.v('v') : s === 'P' ? x.v('W') : s === 's' || s === 't' || s === 'R' ? undefined : x.v(s, of)) }, climb) : null; if (!y) return climbsUp(x); const m0 = y.scene.marks; y.scene.marks = (t) => [...(m0?.(t) || []), { x: -1.3, y: 0.6, z: 0.4, label: `${quantityText('v', x.v('v'), 'm s^-1')}, ${quantityText('P', x.v('P'), 'W')}`, bare: true }]; return y; }, beam_centre: (x) => beam({ ...x, v: (s, of) => (s === 'x1' ? 0 : s === 'x2' ? x.v('L') : s === 'xc' ? x.v('d') : x.v(s, of)) }), smooth_run: smoothRun, wind: windFlight, overhang: overBoard, recoil, pull: dragged, two_ropes: hungByTwo, downward: (x) => (/\bslid(?:es?|ing) down\b/.test(words) && onCable({ ...x, words: `${words} who climbs a rope` }, upRope)) || (/parachut/.test(x.words) && x.v('R') > 0 ? steadyFall({ ...x, v: (s, of) => (s === 'D' ? x.v('R') : x.v(s, of)) }) : null) || (/\b(?:lift|elevator)\b/.test(words) && x.v('P') > 0 ? liftShaft({ ...x, v: (s, of) => (s === 'T' ? x.v('P') : s === 'a' ? -x.v('a') : x.v(s, of)) }) : null) || onCable(x, climb), turning: (x) => (x.v('r') > 1e6 && roundEarth(x)) || (/\b(?:minute|second|hour) hand\b/.test(x.words) && clockHand(x)) || (/\b(?:wheel|flywheel|gear|cog|pulley)$/.test(x.things[0]?.is || '') && turningWheel(x)) || (/\bspace ?station\b/.test(x.words) && spinStation(x)) || roundLevel({ ...x, turntable, bend }), turntable_slip: turntable, orbit: roundEarth, jet: hosing, spring_length: springPair, rod_balance: onPivot, sign_pole: hingedRod, hump: overHump, soft_landing: (x) => (PERSON.test(x.things[0]?.is || '') ? bentKnees(x) : sinksIn(x)), net_up: (x) => (/\b(?:sea|water(?! rocket)|submarine|balloon|lake|bubble|diver|buoy)\b/.test(x.words) ? underSea({ ...x, rise: true }) : null), struck: (x) => (/\b(?:snooker|pool|billiard)/.test(x.words) && offCushion(x)) || struckBack(x), under_water: inTheTank, blown_aside: heldAside, wall_ride: wallOfDeath, arms_in: armsIn, fired_by_energy: catapulted, displaced: inTheTank, three_forces: forceTable, equal_hit: equalsMeet, struck_off: (x) => cueShot(x) || struckOff(x), floating: afloat, turning_moment: turnIt, tug_of_war: tugOfWar, leaning_out: leansOut, rule_marks: ruleMarks, once_round: (x) => (/\b(?:second|minute|hour) hand\b/.test(words) ? clockHand(x) : /\b(?:earth|sun|planet)\b/.test(words) ? roundEarth(x) : /\bwheel\b/.test(words) && /\b(hamster|mouse|gerbil|rat)\b/.test(words) ? runsInWheel(x) : /\b(wheel|london eye)\b/.test(words) ? drumRound(x) : roundLevel({ ...x, turntable, bend })), bungee_cord: (x) => elasticDrop({ ...x, words: `bungee ${words}`, v: (s) => (s === 'lambda' ? v('k') * v('l') : v(s)) }) }[res.setup === 'lap_time' ? 'turning' : res.setup];
  try {
    // (a tractor and its log, a horse and its cart: both in the picture, where all that is told is what they pull with)
    if (res.setup === 'level' && fin(v('m')) && fin(v('P')) && /^(?:tractor|horse|pony|elephant|ox|donkey|husky|camel|reindeer|lorry|truck|car|jeep|bulldozer)$/.test(pullerIn(words) || '') && things[0]?.is !== pullerIn(words) && !(res.values || []).some((q) => ['u', 'v', 's', 't'].includes(q.sym) && q.given && fin(q.value) && q.value !== 0)) { const out = dragged({ ...X, words: `${words}${fin(v('a')) && Math.abs(v('a')) > 1e-9 ? '' : ' steady'}`, v: (s, of) => (s === 'theta' ? 0 : s === 'R' ? undefined : s === 'F' ? v('F') ?? v('R') : v(s, of)) }); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'work_along' && !fin(v('m')) && /^(?:tractor|horse|pony|elephant|ox|donkey|husky|camel|reindeer|lorry|truck|jeep|bulldozer|dog)$/.test(pullerIn(words) || '') && things[0]?.is !== pullerIn(words)) { const out = dragged({ ...X, words: `${words} steady`, v: (s, of) => (s === 'theta' ? 0 : s === 'P' ? v('F') : s === 'F' || s === 'R' ? undefined : v(s, of)) }); if (out) { out.title = title; out.moments = []; return out; } }
    // (a motion along a course after all: the course engine's own stage, run on the numbers found)
    if (res.setup === 'bounce_lost' || res.setup === 'bounce_energy') res = { ...res, setup: 'rebound' };
    const course = courseOf(res, words) || paperCourse(res, words) || trapCourse(res, words) || passingCourse(res, words) || classicCourse(res) || askedCourse(res, words); if (course) { const r = solve(course), stop = passingEnd(res); if (res.setup === 'down_a_hill') for (const s of r.compiled?.shapes || []) s.noAngle = true; if (stop > 0 && r.ok && stop < r.run.end) r.run.end = stop; const out = r.ok && sceneLike(r, { title }); if (!r.ok) console.warn('course', res.setup, r.errors?.[0]); if (out && res.setup === 'bounce_share') { out.scene.noVel = true; out.scene.ruler = false; } if (out) return classicMarks(passingMarks(trapMarks(paperMarks(out, res), res), res), res); }
    // (one body along a line: the course engine's stage too, with the forces the laws found laid over it)
    if (res.setup === 'swing_up') res = { ...res, setup: 'swing_down', rises: v('h') };
    // (caught, and stopped in the distance the hands give: the catch itself)
    if (res.setup === 'level' && v('u') > 0 && Math.abs(v('v')) < 1e-9 && v('R') > 0 && v('t') > 0 && v('m') > 0 && /\b(?:is|was) caught\b|\bcatches\b/.test(words)) { const out = caught({ ...X, v: (s, of) => (s === 'F' ? v('R') : v(s, of)) }); if (out) { out.title = title; out.moments = []; return out; } }
    // (a diver, a seal, a submarine that its upthrust does not hold up: going down through the sea)
    if (res.setup === 'downward' && v('P') > 0 && /\bupthrust\b/.test(words) && /\b(?:diver|swimmer|seal|submarine|whale|turtle|anchor|sea|ocean)\b/.test(words)) { const out = underSea({ ...X, rise: true, words: `${words} it sinks` }); if (out) { out.title = title; out.moments = []; return out; } }
    // (a pulley with a second stage to its question: the pulley's own stage)
    if (res.setup === 'string_breaks' || res.setup === 'pulley_rise') res = { ...res, setup: 'pulley' };
    if (res.setup === 'brake_work') res = { ...res, setup: 'level' };
    // (a skydiver at a steady speed: falling through the sky, the air's push and the weight on them)
    if (res.setup === 'downward' && v('R') > 0 && (Math.abs(v('a') || 0) < 1e-9 || !(v('t') > 0) && !(v('s') > 0)) && /\bsky[- ]?diver|\bparachutist/.test(words)) { const out = steadyFall({ ...X, v: (s, of) => (s === 'D' ? v('R') : v(s, of)) }); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'downward' && /\b(?:water|sea|pool|lake)\b/.test(words) && v('u') > 0) { const out = intoWater(X); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'downward' && /\b(?:catch\w*|caught)\b/.test(words) && v('u') > 0) { const out = caughtFalling(X); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'downward' && v('P') > 0 && !(v('R') > 0) && PERSON.test(things[0]?.is || '') && /\b(?:slid(?:es?|ing)|abseil(?:s|ing)?|climbs|lowers (?:him|her|them)sel(?:f|ves)) down (?:a|an|the|his|her) (?:[a-z]+ )?rope\b/.test(spelt(words))) { const out = downThePole({ ...X, v: (s, of) => (s === 'R' ? v('P') : s === 'P' ? undefined : v(s, of)), hold: 'T' }); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'downward' && v('R') > 0 && !(v('P') > 0) && /\bslid(?:es?|ing) down\b/.test(words)) { const out = downThePole(X); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'moving_energy' && /\bthrough (?:an?|the) (?:[a-z]+ )?walls?\b/.test(words)) { const out = throughWall(X); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'penetrates' || res.setup === 'sinks_in') { const out = hammerNail(X); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'drops_against' && /\bzip-? ?(?:wire|line)\b/.test(words)) { const out = zipWire(X); if (out) { out.title = title; out.moments = []; return out; } }
    if (['steady_pace', 'level'].includes(res.setup) && /\bescalator/.test(words) && !/\b(?:down|walks?|runs?|walking|running|accelerat\w*|moving walkway)\b/.test(words) && Math.abs(v('a') || 0) < 1e-9) { const out = escalator(X); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'weight_here') { const out = weighedOn(X); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'steady_pace' && /\b(?:conveyor|belt|travelator|moving walkway)\b/.test(words) && !/\b(?:walks?|runs?|walking|running)\b/.test(words)) { const out = onTheBelt(X); if (out) { out.title = title; out.moments = []; return out; } }
    if (/\bwoodpecker\b/.test(X.words)) { const out = pecks(X); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'steady_pace') { const out = penaltyKick(X); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'steady_pace') { const out = adrift(X); if (out) { out.title = title; out.moments = []; return out; } }
    if (res.setup === 'climb' && /\b(?:levitat\w*|wizards?|witch(?:es)?|magicians?|sorcerers?|sorceress|spell|telekine\w*|jedi)\b/.test(words)) { const out = conjured(X); if (out) { out.title = title; return out; } }
    if (res.setup === 'downward' && /\b(?:oil|glycerine|glycerol|syrup|honey|treacle|liquid|water|gel)\b/.test(words)) { const out = inLiquid(X); if (out) { out.title = title; out.moments = []; return out; } }
    const one = asLine(res, words, res.setup === 'slope_pull' ? castPlain(words, { A: v('m') }).names.A : null), way = lineCourse(one, words); if (way) { const r = solve(way.scene); if (r.ok) { if (way.noSwing) for (const l of Object.values(r.compiled?.world?.links || {})) l.noAngle = true; for (const s of r.compiled?.shapes || []) if (!fin(way.told)) delete s.mu; else if (fin(s.mu)) s.mu = way.told; if (!way.long) for (const s of r.compiled?.shapes || []) { s.unsaid = true; if (way.noAngle) s.noAngle = true; if (fin(way.tall ?? one.tall)) { s.tall = way.tall ?? one.tall; s.noAngle = true; } } /* the question is about the slope: it ends at the foot of it, not out on the floor */ const foot = r.answers?.[0]?.ask?.at === 'bottom' ? r.answers[0].t : null; if (foot > 0.05 && foot < r.run.end) r.run.end = foot; const out = sceneLike(r, { title }); if (out) return withForces(out, one, way, arrowAt, { words, figureOf, makeObjects }); } else console.warn('line', res.setup, r.errors?.[0]); }
    const out = (res.setup === 'two_forces' && sledDogs(X)) || (res.setup === 'combine' && gulped(X)) || make?.(X) || general(X);
    if (out) { out.title = title; out.moments = []; }
    return out;
  } catch (e) { console.error('sketch3d', e); return null; }
}

/** the second of two alike in other colours: what is brightly coloured on it turned half way round the wheel */
export function turned(THREE, g) {
  const made = new Map(), h = { h: 0, s: 0, l: 0 };
  g.traverse((q) => { const one = (m) => { if (!m?.color?.getHSL) return m; if (!made.has(m)) { m.color.getHSL(h); let n = m; if (h.s > 0.3 && h.l > 0.08 && h.l < 0.92 && !(h.h > 0.02 && h.h < 0.11 && h.s < 0.75)) { n = m.clone(); n.color.setHSL((h.h + 0.5) % 1, h.s, h.l); } made.set(m, n); } return made.get(m); }; if (q.material) q.material = Array.isArray(q.material) ? q.material.map(one) : one(q.material); });
}

/** the second of two people in a shirt of another colour, so that they are told apart */
export function recolour(g, to) {
  const made = new Map();
  g.traverse((q) => { const m = q.material; if (m?.color?.getHex?.() === 0xd6262b) { if (!made.has(m)) { const n = m.clone(); n.color.set(to); made.set(m, n); } q.material = made.get(m); } });
}

/* ── the figure of one thing: { o, h (its height), L (its length), live? }, standing on y = 0 ── */
export function figureOf(c, O, noun, { kg = null, scale = 1, look = null, second = false } = {}) {
  // (a toy one is the thing itself, small enough to pull along on a string)
  if (/^toy (?:car|truck|lorry|van|bus)$/.test(noun)) { const f = figureOf(c, O, 'car', { scale, look, second }), k = 0.62 / f.L; const g = new c.THREE.Group(); f.o.scale.multiplyScalar(k); g.add(f.o); return { ...f, o: g, L: f.L * k, h: f.h * k }; }
  const { THREE, P: K } = c, n0 = String(noun || ''), n = /\b(?:motor-? ?cyclist|biker|motorbike rider|motorcycle rider)$/i.test(n0) ? 'motorbike' : n0;
  // a cyclist: in the saddle, hands on the bars, the feet going round with the pedals (roll: so many metres along)
  if (/\b(?:cyclist|bike rider)$/i.test(n)) {
    const H = 1.76, L = 0.245 * H, Lu = 0.165 * H, Lf = 0.15 * H, g = new THREE.Group(), p = c.person(false, n, second), all = new THREE.Group(); p.scale.setScalar(H); all.add(O.build(objectOf('bicycle')), p); all.scale.setScalar(scale); g.add(all);
    const two = (dx, dy, a, q) => { const d = Math.min(Math.hypot(dx, dy), (a + q) * 0.995), h = Math.acos(clamp((a * a + d * d - q * q) / (2 * a * d), -1, 1)), k = Math.PI - Math.acos(clamp((a * a + q * q - d * d) / (2 * a * q), -1, 1)); return [Math.atan2(dx, -dy), h, k]; }, seat = [-0.2, 0.95], lean = -0.62;
    const roll = (s) => { const ph = -Math.abs(s) / 0.82, leg = (q) => { const [w, h, k] = two(-0.05 + 0.16 * Math.cos(q) - seat[0], 0.39 + 0.16 * Math.sin(q) - seat[1], L, L); return [w + h, k]; }, [hN, kN] = leg(ph), [hF, kF] = leg(ph + Math.PI), sh = [seat[0] - 0.285 * H * Math.sin(lean), seat[1] + 0.285 * H * Math.cos(lean)], [w, h, e] = two(0.34 - sh[0], 1.02 - sh[1], Lu, Lf), sN = w - h - lean, R = (a, k) => [L * (Math.sin(a) + Math.sin(a - k)), L * (Math.cos(a) + Math.cos(a - k))], A = R(hN, kN), B = R(hF, kF);
      p.userData.animate?.({ act: 'stand', now: 0, pose: { lean, chest: 0, head: 0.45, twist: 0, hN, kN, hF, kF, fN: 0, fF: 0, sN, sF: sN, eN: e, eF: e, aN: 0.12, aF: 0.12, gN: 1.1, gF: 1.1 } }); p.position.set(seat[0] + (A[0] + B[0]) / 2, seat[1] - 0.045 * H - Math.max(A[1], B[1]), 0); };
    roll(0); return { o: g, h: 1.75 * scale, L: 1.72 * scale, roll };
  }
  if ((PERSON.test(n) || isPerson(n)) && !/\b(?:skateboarder|snowboarder|surfer|skier)\b/i.test(n)) {
    const H = (/baby|toddler/i.test(n) ? 0.85 : YOUNG.test(n) ? 1.32 : 1.76) * scale, g = c.person(/astronaut|cosmonaut/i.test(n), n, second); g.scale.setScalar(H);
    return { o: g, h: H, L: 0.5 * H, person: true, live: (o) => g.userData.animate?.(o) };
  }
  // a stone: a lump of rock, not a parcel
  if (/\b(stone|rock|pebble|boulder)$/i.test(n) && (!objectOf(n, look) || /^(?:a |the )?rock$/i.test(n) && !look)) {
    if (/rock$/i.test(n)) kg = Math.max(kg || 0, 60);
    const r = (kg > 0 ? clamp(Math.cbrt((3 * kg) / (4 * Math.PI * 2600)), 0.03, 1.2) : 0.06) * scale, geo = new THREE.IcosahedronGeometry(r, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + 0.11 * Math.sin(3.1 * x + 1.7 * y) * Math.cos(2.3 * z - 1.1 * y) + 0.05 * Math.sin(7 * x * z + 4 * y); p.setXYZ(i, p.getX(i) * k * 1.12, p.getY(i) * k * 0.9, p.getZ(i) * k); } geo.computeVertexNormals();
    const o = new THREE.Group(), q = K.mesh(geo, K.matt(0x8d8a83, { roughness: 0.95, flatShading: true })); q.position.y = 0.9 * r; o.add(q); return { o, h: 1.8 * r, L: 2.24 * r };
  }
  // somebody on a board, or on skis: stood on it, side on to the way it goes
  if (/\b(skateboarder|snowboarder|surfer|skier)\b/i.test(n)) {
    const ski = /skier/i.test(n), H = 1.72 * scale, g = new THREE.Group(), p = c.person(false, n, second), up = (/skateboarder/i.test(n) ? 0.13 : 0.04) * scale; p.scale.setScalar(H); p.position.y = up; g.add(p);
    if (/skateboarder/i.test(n)) g.add(O.build(objectOf('skateboard'), { scale })); else for (const z of ski ? [-0.1, 0.1] : [0]) { const b = K.rounded((ski ? 1.7 : 1.5) * scale, 0.025, (ski ? 0.08 : 0.28) * scale, 0.01, K.paint(ski ? 0xc8322c : 0x2f77b5)); b.position.set(0.1, 0.02, z); g.add(b); }
    return { o: g, h: H + up, L: 0.8 * scale, person: true, live: (o) => p.userData.animate?.(o) };
  }
  const wheels = (o, h, L, ws, r) => ({ o, h, L, roll: (s) => { for (const w of ws || []) w.rotation.z = -s / r; } });
  if (/\bcable car$/i.test(n)) { const s = objectOf('cable car'); return { o: O.build(s), h: s.size[1], L: s.size[0] }; }
  if (/\bjeep$/i.test(n)) { const s = objectOf('jeep'); return { o: O.build(s), h: s.size[1], L: s.size[0] }; }
  if (TOWED.test(n) && !/\bcoach\b/i.test(n)) { const s = /caravan/i.test(n) ? caravan : trailer; return { o: O.build(s), h: s.size[1], L: s.size[0], towed: true }; }
  if (/roller-?\s?coaster/i.test(n)) { const s = objectOf('roller coaster car'); return { o: O.build(s), h: s.size[1], L: s.size[0] }; }
  if (/\btractor\b/i.test(n)) { const s = objectOf('tractor'); return { o: O.build(s), h: s.size[1], L: s.size[0] }; }
  if (LORRY.test(n)) return { o: O.build(lorry), h: lorry.size[1], L: lorry.size[0] };
  if (BULLET.test(n)) return { o: O.build(bulletSpec), h: 0.016, L: 0.05 };
  if (VAN.test(n)) { const s = van(/ambulance/i.test(n) ? '#f3f1ea' : '#e9e6dd'); return { o: O.build(s), h: s.size[1], L: s.size[0] }; }
  if (CAR.test(n)) { const s = sedan(THREE, second ? { color: 0x2f62b0 } : {}); return { ...wheels(s.o, 1.45, 4.4, s.wheels, s.r || 0.33), spin: s.spin }; }
  if (BIKE.test(n)) { const s = motorbike(THREE, {}); return { ...wheels(s.o, 1.2, 2.1, s.wheels, s.r || 0.3), spin: s.spin }; }
  // an aeroplane in the air: its wheels up, its propeller turning if it has one
  if (/\b(?:aeroplane|airplane|plane|aircraft|airliner|jet)$/i.test(n) && !/paper|toy|model/i.test(n)) { const big = /airliner|jet|aircraft/i.test(n), A = (big ? airliner : lightPlane)(THREE, {}), g = new THREE.Group(); if (big) A.gear?.(0); g.add(A.o); const s = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()); return { o: g, h: s.y, L: Math.max(s.x, s.z), fly: (now) => A.spin?.(now || 0) }; }
  if (BOAT.test(n)) { const g = new THREE.Group(), b = riverBoat(THREE); g.add(b.o || b); return { o: g, h: 2.2, L: 8 }; }
  if (/\bmonkey|\bape\b|chimp/i.test(n)) { const m = monkey(THREE), g = new THREE.Group(); m.scale.setScalar(1.6); m.position.y = 0.9; g.add(m); return { o: g, h: 0.9, L: 0.6, live: ({ now }) => m.userData.animate?.({ t: 0, now, falling: false, caught: false }) }; }
  // a four-legged animal: the stage's own, trotting where it moves
  const C4 = creatureOf(n);
  if (C4) {
    const q = animal(THREE, C4.key), g = new THREE.Group(); g.add(q.outer); g.scale.setScalar(scale);
    return { o: g, h: C4.top * scale, L: C4.long * scale, step: (s) => { q.legs.forEach((l, i) => { const w = Math.sin((s / (C4.L * scale)) * 7 + (l.front ? 0 : Math.PI) + (i % 2 ? Math.PI : 0)); l.hip.rotation.z = 0.4 * w; l.knee.rotation.z = -0.3 * Math.max(0, w); }); } };
  }
  // (a ball by its own name, its own size and colour)
  const kick = /\b(football|soccer ball|golf ball|tennis ball|baseball|hockey ball|squash ball|ping-?\s?pong ball|beach ball|rounders ball|volleyball|netball|bouncy ball|cannon ?ball)$/i.exec(n)?.[1].toLowerCase().replace(/[ -]/g, '');
  if (kick) {
    const [r0, col, rough] = { football: [0.11, 0xffffff, 0.5], soccerball: [0.11, 0xffffff, 0.5], golfball: [0.022, 0xf8f8f4, 0.4], tennisball: [0.034, 0xd3ea45, 0.95], baseball: [0.037, 0xf4efe2, 0.7], hockeyball: [0.036, 0xf4f4f0, 0.4], squashball: [0.02, 0x23262b, 0.7], pingpongball: [0.02, 0xf6a13a, 0.5], beachball: [0.2, 0xf2c230, 0.4], roundersball: [0.03, 0xf4efe2, 0.7], volleyball: [0.105, 0xf6f2e4, 0.6], netball: [0.112, 0xf2f2ee, 0.6], bouncyball: [0.02, 0xe0457a, 0.3], cannonball: [kg > 0 ? clamp(Math.cbrt((3 * kg) / (4 * Math.PI * 7200)), 0.03, 0.4) : 0.08, 0x34383e, 0.45] }[kick];
    const r = r0 * scale, o = new THREE.Group(), q = K.mesh(new THREE.SphereGeometry(r, 40, 28), /football|soccer/.test(kick) && c.TEX?.ball ? new THREE.MeshStandardMaterial({ map: c.TEX.ball(), roughness: rough }) : K.matt(col, { roughness: rough })); q.position.y = r; o.add(q); return { o, h: 2 * r, L: 2 * r, ball: true };
  }
  const spec = objectOf(n, look);
  if (spec) { const o = O.build(spec, { scale }); return { o, h: spec.size[1] * scale, L: spec.size[0] * scale }; }
  // (a snowball: a lump of packed snow)
  if (/\bsnow ?ball$/i.test(n)) { const r = 0.05 * scale, geo = new THREE.IcosahedronGeometry(r, 3), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + 0.05 * Math.sin(5 * x + 3 * y) * Math.cos(4 * z - 2 * y); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } geo.computeVertexNormals(); const o = new THREE.Group(), q = K.mesh(geo, K.matt(0xf7fafc, { roughness: 0.95 })); q.position.y = r; o.add(q); return { o, h: 2 * r, L: 2 * r }; }
  if (/\bbasketball$/i.test(n)) { const r = 0.12 * scale, o = new THREE.Group(), s = K.mesh(new THREE.SphereGeometry(r, 40, 30), K.matt(0xd8692a, { roughness: 0.75 })), dark = K.matt(0x2a1c14); s.position.y = r; o.add(s); for (const [x, y] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) { const t = K.mesh(new THREE.TorusGeometry(r * 0.996, r * 0.028, 8, 60), dark, false); t.position.y = r; t.rotation.set(x, y, 0); o.add(t); } return { o, h: 2 * r, L: 2 * r, ball: true }; }
  if (/\b(ball|netball|volleyball|softball|sphere|bob|marble|bead|shot|planet|satellite|moon|proton|electron|ion|charge)\b/i.test(n)) {
    const r = 0.16 * scale, g = new THREE.Group(), m = O.build({ size: [2 * r, 2 * r, 2 * r], parts: [{ s: 'ball', d: [2 * r, 2 * r, 2 * r], at: [0, r, 0], m: 'gloss', c: '#c7462f' }] }); g.add(m); return { o: g, h: 2 * r, L: 2 * r, ball: true };
  }
  // a mass with no more said of it: a block sized by its kilograms
  const s = clamp(0.3 * Math.cbrt((kg || 5) / 5), 0.18, 0.9) * scale;
  return { o: K.block(s, s * 0.85, s, WEIGHTY.test(n) ? 'wood' : 'parcel'), h: s * 0.85, L: s };
}

/* ── a seesaw in a playground: the plank level on its pivot, each where the moments put them ── */
function seesaw({ words, things, v, nounAt, say, who: told }) {
  const d1 = v('d1'), d2 = v('d2'), F1 = v('F1'), F2 = v('F2'); if (!(d1 > 0 && d2 > 0)) return null;
  // (a balance smaller than a playground's is a rule on a bench)
  const reach = Math.max(d1, d2), small = reach < 0.75, H = small ? 0.12 : 0.62, base = small ? 0.92 : 0, L = 2 * (reach + (small ? 0.08 : 0.35)), kids = !small && (!/weight of|\bmasses\b|\bloads?\b/.test(words) || /\b(?:child(?:ren)?|kids?|boys?|girls?|friends)\b/.test(words));
  const said = byMass(words.replace(/\b(?:plank|beam|see-?saw|board|pole)\b[^?]{0,26}? (?:of|with a|has a) mass (?:of )?[\d.]+ ?kg/, 'plank'), 2, null), /* (the words can come twice over: as the title and as the text) */ all2 = namedLoads(words), loads = all2.length === 4 && [0, 1].every((i) => all2[i].value === all2[i + 2].value) ? all2.slice(0, 2) : all2, mine = [F1, F2].map((f, i, all) => (all[0] === all[1] ? loads[i] : loads.find((q) => [1, 9.8, v('g') || 9.8].some((k) => Math.abs(q.value * k - f) < 1e-6 * f)))?.name || null), AS = { son: 'boy', grandson: 'boy', nephew: 'boy', daughter: 'girl', granddaughter: 'girl', niece: 'girl', kids: 'child' }, whose = loads.length === 2 && mine.some(Boolean), who = [0, 1].map((i) => (whose ? AS[mine[i]] || (mine[i] && (isPerson(mine[i]) || beastOf(mine[i]) || objectOf(mine[i])) ? mine[i] : mine[i] ? 'child' : null) : null) || (/^(?:lighter|heavier|other|one|they)$/.test(told?.[i]) ? 'child' : told?.[i]) || AS[said[i]] || said[i] || (kids ? nounAt(i, PERSON, 'child') : things[i]?.is || 'mass')), tMax = 5;
  // it has just been balanced: a last small rock that dies away to level
  const tilt = (t) => (small ? 0.02 : 0.05) * Math.exp(-1.5 * t) * Math.cos(3.4 * t);
  const at = (x, t, up = 0) => { const a = tilt(t); return { x: x * Math.cos(a) - up * Math.sin(a), y: base + H + x * Math.sin(a) + up * Math.cos(a) }; };
  const extra = v('F'), side = 1, F = [F1, F2], X = [-d1, d2], big = Math.max(F1 || 1, F2 || 1), len = small ? 0.22 : 0.95, name = (i) => (kids ? ((q) => q.charAt(0).toUpperCase() + q.slice(1))((whose && mine[i]) || who[i]) : `Load ${i + 1}`);
  const bodies = X.map((x, i) => mover(`p${i}`, '', tMax, (t) => at(x, t), () => ({ x: 0, y: 0 }), { second: i === 1, size: { lift: 0, r: 0.2, top: small ? 0.1 : 1 } }));
  return like('seesaw', tMax, bodies, {
    backdrop: small ? 'room' : 'field', mood: 'evening', ...(small ? { room: { x0: -2.5, x1: 2.5 } } : {}), ruler: false,
    box: { xLo: -L / 2 - (small ? 0.12 : 0.5), xHi: L / 2 + (small ? 0.12 : 0.5), yLo: small ? 0.8 : 0, yHi: base + H + (small ? 0.3 : 1.3) },
    cam: { fit: true, frame: 1.12, yaw: 18, pitch: small ? 12 : 9, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), beam = new THREE.Group(); beam.position.set(0, base + H, 0); c.add(beam);
      if (small) {
        c.add(K.bench(-1.7, 1.7, base, 0.8));
        const wedge = K.lamina([{ x: -0.07, y: 0 }, { x: 0.07, y: 0 }, { x: 0, y: H - 0.012 }], 0.09, K.M.oak); wedge.position.set(0, base, 0); c.add(wedge);
        const r = K.plank(L, 0.012, 0.05); r.position.y = -0.006; beam.add(r);
      } else {
        // the playground's: a painted beam on an A-frame, a handle and a seat at each end, on a patch of rubber
        const paint = K.paint(0x2f77b5), red = K.paint(0xd4452f), bar = (a, q, r, m) => { const d = new THREE.Vector3(q[0] - a[0], q[1] - a[1], q[2] - a[2]), b = K.mesh(new THREE.CylinderGeometry(r, r, d.length(), 14), m); b.position.set((a[0] + q[0]) / 2, (a[1] + q[1]) / 2, (a[2] + q[2]) / 2); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return b; };
        const mat = K.rounded(L + 1.6, 0.05, 2.6, 0.02, K.matt(0x7d4a3a, { roughness: 1 })); mat.position.y = 0.005; c.add(mat);
        for (const z of [-0.24, 0.24]) for (const x of [-0.34, 0.34]) c.add(bar([x, 0.03, z * 1.5], [0, H - 0.05, z], 0.035, red));
        c.add(bar([0, H - 0.05, -0.3], [0, H - 0.05, 0.3], 0.045, K.M.steel));
        const pl = K.rounded(L, 0.09, 0.2, 0.03, paint); pl.position.y = -0.045; beam.add(pl);
        for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, x = X[i], hx = x - s * 0.43; const seat = K.rounded(0.34, 0.035, 0.3, 0.015, red); seat.position.set(x, 0.017, 0); beam.add(seat); beam.add(bar([hx, 0, 0], [hx, 0.52, 0], 0.016, K.M.steel), bar([hx, 0.52, -0.19], [hx, 0.52, 0.19], 0.018, K.M.black)); }
        c.add(K.country(0, 22, { back: 17, trees: 22, seed: 11 }));
      }
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1, f = small ? null : figureOf(c, O, who[i], { look: things[i]?.look, kg: F[i] > 80 ? F[i] / 9.8 : F[i] });
        if (f && !f.person) { const k = clamp(0.42 * L / Math.max(f.L, f.h), 0, 1); f.o.scale.multiplyScalar(k); f.o.rotation.y = s > 0 && f.L > f.h * 0.6 ? Math.PI : 0; }
        if (f?.person) {
          // sat astride facing the pivot, hands on the bar: the seat at the hips
          const g = f.o, k = f.h; if (i) recolour(g, 0x2f62b0); g.rotation.y = s > 0 ? Math.PI : 0; g.position.set(X[i], 0.035 - 0.255 * k, 0); beam.add(g);
          c.live((t, done, now) => f.live({ act: 'stand', now, pose: { hN: 1.15, hF: 1.15, kN: 1.35, kF: 1.35, fN: 0, fF: 0, lean: 0.02, sN: 0.95, sF: 0.95, aN: 0.12, aF: 0.12, eN: 0.35, eF: 0.35, gN: 1, gF: 1 } }));
        } else { const m = small ? K.slotted((F[i] || 5) / 9.8, 0.8) : f.o; if (small) m.scale.setScalar(clamp(0.1 / (m.userData.height || 0.1), 0.2, 1.4)); m.position.set(X[i], 0, 0); beam.add(m); }
      }
      c.live((t) => { beam.rotation.z = tilt(clamp(t, 0, tMax)); });
    },
    forces: (t) => X.map((x, i) => { const p = at(x, t, small ? 0.02 : 0.1); return arrowAt(p.x, p.y - (small ? 0.03 : 0.16), 0, -1, len * (0.45 + 0.55 * F[i] / big), say(`F${i + 1}`, null, name(i)), { z: small ? 0.03 : 0.3 }); }).concat(extra > 0 ? (() => { const p = at(X[side], t, 0.75); return [arrowAt(p.x + (side ? 0.3 : -0.3), p.y + len * 0.6, 0, -1, len * 0.8, quantityText('F', extra, 'N'), { z: 0.3 })]; })() : []),
    marks: (t) => [{ ...at(0, t, 0), label: 'pivot', small: true }, ...X.map((x, i) => ({ ...at(x / 2, t, 0), z: small ? 0.03 : 0.12, label: T`${+Number(Math.abs(x)).toPrecision(3)} [m]`, small: false }))],
  });
}

/* ── work done against gravity: up a flight of stairs, or a load hoisted by a crane ── */
function climb(X0) {
  const lift = forkLift(X0) || handLift(X0); if (lift) return lift; const { words, things, v, nounAt, say } = X0;
  const h = v('h'), T0 = v('t'), W = v('W'), P = v('P'), m = v('m'); if (!(h > 0)) return null;
  const tMax = T0 > 0 ? T0 : clamp(h / 1.2, 2, 8), stairs = /stair|steps|flight/.test(words), noun = nounAt(0, PERSON, stairs ? 'person' : things[0]?.is || 'load'), person = PERSON.test(noun) && !/crane|hoist|lift (?:a|the)|raise/.test(words.replace(/^.*?(?=stairs)/, ''));
  if (!stairs) {
    // a load on a cable from a gantry, going up at a steady speed
    const k = Math.min(1, 14 / h), H = h * k, y = (t) => 0.05 + H * (X0.rise ? X0.rise(clamp(t, 0, tMax)) : clamp(t, 0, tMax) / tMax), named = /\b(?:an?|the) ((?:[a-z]+ )?[a-z]+(?: of [a-z]+)?) (?:of|has a|with a) mass\b/.exec(words)?.[1], what = person ? 'crate' : /particle|person/.test(things[0]?.is || '') && named && objectOf(named) ? named : /particle|person/.test(things[0]?.is || '') ? (words.match(/\b(piano|crate|car|box|barrel|girder|bucket|bricks?|engine|container|safe|boat|elephant)\b/) || ['crate'])[0] : /^(?:beam|girder|bar)$/.test(things[0]?.is || '') ? 'steel beam' : things[0]?.is || 'crate';
    const inside = /\b(?:chandelier|disco ball|glitter ball|curtain|theatre|stage light|projector|ceiling|ballroom|church bell)\b/.test(words);   // (indoors it comes down from the ceiling, not off a gantry in a field)
    const deep = !inside && /\b(?:up|down|from|out of) (?:the|a|an) (?:[a-z]+ )?(?:well|mine ?shaft|shaft)\b/.test(words), chop = !inside && !deep && /\b(?:helicopter|chopper)\b/.test(words), top = H + (chop ? 5.6 : 2.6), body = mover('p', '', tMax, (t) => ({ x: 0, y: y(t) }), () => ({ x: 0, y: H / tMax }), { size: { lift: 0.3, r: 0.6, top: 1 } });
    return like('climb', tMax, [body], {
      backdrop: inside ? 'room' : 'field', mood: inside ? 'evening' : 'day', ruler: false, ...(inside ? { room: { home: 'living', x0: -4 - H * 0.3, x1: 4 + H * 0.3, back: -2.6, front: 5, h: top + 0.25, stand: null } } : {}), box: { xLo: -2.6 - H * 0.25, xHi: 2.6 + H * 0.25, yLo: 0, yHi: top + (inside ? 0.2 : 0.4) }, cam: { fit: true, frame: inside ? 1.05 : 1.3, yaw: 20, pitch: 7, fov: 40, lookY: 0.5, lim: 70 },
      build(c) {
        const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, what, { kg: m }), yel = K.paint(0xf0b42a), big = clamp(1.1 / Math.max(f.h, 0.4), 0.6, 2); const by = f.L > 3 ? 2.7 / f.L : f.h < 0.6 ? big : f.h < 1.3 ? 1.3 / f.h : 1; f.o.scale.multiplyScalar(by); const fh = f.h * by;
        const beam = (w, hh, d, x, yy, z, mt = yel) => { const b = K.rounded(w, hh, d, 0.03, mt); b.position.set(x, yy, z); c.add(b); return b; };
        const half = Math.max(2, H * 0.22); if (inside) { const ce = K.rounded(9 + H * 0.6, 0.05, 8, 0.01, new THREE.MeshBasicMaterial({ color: 0xe6e1d6 })); ce.position.set(0, top + 0.27, 1.1); ce.castShadow = false; const rose = K.mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.1, 40), K.matt(0xf4f0e6)); rose.position.set(0, top + 0.2, 0); c.add(ce, rose); }
        else if (deep) {
          // a well cut down the middle: earth either side, a stone lining behind, grass at the top, and a windlass over it
          const g0 = H + 0.7, soil = K.matt(0x8a6442, { roughness: 1 }), under = K.matt(0x6f4f35, { roughness: 1 }), turf = K.matt(0x9ccf63, { roughness: 1 }), stone = K.matt(0xb9b2a4, { roughness: 1 }), joint = K.matt(0x8f8a7e, { roughness: 1 }), wide = 26;
          for (const s of [-1, 1]) { const e = K.rounded(wide, g0 + 6, 3.4, 0.02, soil), t = K.rounded(wide, 0.14, 3.4, 0.02, turf); e.position.set(s * (1.15 + wide / 2), g0 / 2 - 3, -1.2); t.position.set(s * (1.15 + wide / 2), g0 + 0.05, -1.2); c.add(e, t); for (let i = 0; i < 26; i++) { const q = K.mesh(new THREE.IcosahedronGeometry(0.07 + 0.09 * ((i * 7) % 5) / 5, 0), joint); q.position.set(s * (1.6 + ((i * 37) % 60) / 9), ((i * 53) % 100) / 100 * g0, 0.5); c.add(q); } }
          const bk = K.rounded(2.4, g0 + 6, 0.4, 0.02, under); bk.position.set(0, g0 / 2 - 3, -1.5); c.add(bk); const rows = Math.ceil((g0 + 0.55) / 0.34); for (let i = 0; i < rows; i++) for (let j = 0; j < 11; j++) { const a0 = Math.PI + ((j + 0.5 + (i % 2) * 0.5) / 11.5) * Math.PI, q = K.rounded(0.3, 0.31, 0.18, 0.04, (i * 5 + j * 3) % 4 ? stone : joint); q.position.set(1.08 * Math.cos(a0), 0.17 + i * 0.34, 1.08 * Math.sin(a0) * 0.95); q.rotation.y = -a0 + Math.PI / 2; c.add(q); }
          const wet = K.mesh(new THREE.CircleGeometry(1.05, 40).rotateX(-Math.PI / 2), K.matt(0x4aa9c8, { roughness: 0.15 })); wet.position.set(0, 0.03, -0.1); c.add(wet); for (const s of [-1, 1]) beam(0.12, top - g0, 0.12, s * 1.2, (top + g0) / 2, -0.1, K.M.darkWood); const drum = K.mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.5, 24).rotateZ(Math.PI / 2), K.M.oak); drum.position.set(0, top - 0.12, -0.1); c.add(drum); beam(0.05, 0.36, 0.05, 1.33, top - 0.28, -0.1, K.M.iron); beam(0.25, 0.05, 0.05, 1.46, top - 0.45, -0.1, K.M.iron);
          const land = K.country(0, 40, { back: 14, trees: 30, seed: 5 }); land.position.y = g0; c.add(land);
        }
        else if (!chop) { for (const s of [-1, 1]) for (const z of [-1.1, 1.1]) { beam(0.18, top, 0.18, s * half, top / 2, z); beam(0.5, 0.1, 0.5, s * half, 0.05, z, K.M.concrete); }
        for (const s of [-1, 1]) for (let q = 1.6; q < top - 0.3; q += 1.6) beam(0.09, 0.09, 2.2, s * half, q, 0); for (const z of [-1.1, 1.1]) beam(2 * half + 0.6, 0.3, 0.2, 0, top, z); beam(0.5, 0.35, 2.5, 0, top + 0.3, 0, K.paint(0x3a3f46)); }
        const craft = chop ? figureOf(c, O, 'helicopter') : null; if (craft) { craft.o.scale.multiplyScalar(5.2 / Math.max(craft.L, 1)); c.add(craft.o); }   // (it goes up with what it lifts, on a cable of one length)
        const cable = K.mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 10), K.M.steel); c.add(cable, f.o); const hook = K.mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 20), K.M.steel); c.add(hook);
        const slings = [-1, 1].map((s) => { const q = K.mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.75, 8), K.M.black); q.userData.s = s; c.add(q); return q; });
        if (!inside && !deep) { const pad = K.rounded(4, 0.06, 3, 0.02, K.M.concrete); pad.position.y = 0.0; c.add(pad, K.country(0, 40, { back: 14, trees: 40, seed: 5 })); }
        c.live((t) => { const q = y(t); f.o.position.set(0, q, 0); const hy = q + fh + 0.6, up = craft ? hy + 1.3 : top; if (craft) { craft.o.position.set(-0.2, up - 0.1, 0); craft.spin?.(t * 9); } hook.position.set(0, hy, 0); cable.position.set(0, (hy + up) / 2, 0); cable.scale.y = Math.max(0.05, up - hy); for (const s of slings) { s.position.set(s.userData.s * 0.2, q + fh + 0.28, 0); s.rotation.z = s.userData.s * 0.6; } });
      },
      forces: (t) => [arrowAt(0.75, y(t) + 0.6, 0, -1, 1.5, m > 0 ? `Weight ${quantityText('', m * (v('g') || 9.8), 'N').replace(/^[^\d]*/, '')}` : 'Weight', { z: 0.8 })],
      marks: () => [{ x: -1.2, y: 0.05, label: 'start', small: true }, { x: -1.2, y: H + 0.05, label: T`${+h.toPrecision(3)} [m]` }],
    });
  }
  // stairs: real ones, 17 cm a step; indoors for one flight or two, a long flight of stone steps outdoors
  const n = Math.max(3, Math.round(h / 0.17)), rise = h / n, go = 0.28, len = n * go, indoor = h < 4.2, f0 = { x: 0, y: 0 };
  const at = (t) => { const u = clamp(t, 0, tMax) / tMax, s = u * n, k = Math.min(n, Math.floor(s)), q = s - k; return { x: f0.x + (s * go) - go * 0.4, y: Math.min(h, k * rise + rise * Math.min(1, q * 1.8)) }; };
  const box = { xLo: -1.1, xHi: len + 1.3, yLo: 0, yHi: h + 2.2 };
  return like('climb', tMax, [mover('p', '', tMax, at, () => ({ x: len / tMax, y: h / tMax }), { size: { lift: 0.9, r: 0.3, top: 1.8 } })], {
    backdrop: indoor ? 'room' : 'field', mood: 'evening', ruler: false, box, ...(indoor ? { room: { home: 'living', x0: -1.6, x1: len + 2, back: -1.7, front: 4, h: h + 2.7, stand: null } } : {}),
    cam: { fit: true, frame: 1.28, yaw: 16, pitch: 7, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), W3 = indoor ? 1.5 : 3.4, zc = indoor ? -0.5 : -0.4, face = indoor ? K.matt(0xf3efe6) : K.M.concrete, tread = indoor ? K.M.oak : K.matt(0xcfc8ba, { roughness: 0.95 });
      for (let i = 0; i < n; i++) { const top = (i + 1) * rise, b = K.mesh(new THREE.BoxGeometry(go, top, W3), face); b.position.set((i + 0.5) * go, top / 2, zc); const q = K.rounded(go + 0.035, 0.035, W3 + 0.03, 0.01, tread); q.position.set((i + 0.5) * go - 0.015, top - 0.0175 + 0.002, zc); c.add(b, q); }
      const land = K.mesh(new THREE.BoxGeometry(1.6, h, W3), face), lt = K.rounded(1.6, 0.035, W3 + 0.03, 0.01, tread); land.position.set(len + 0.8, h / 2, zc); lt.position.set(len + 0.8, h - 0.0155, zc); c.add(land, lt);
      // the rail along the far side: a post every other step, a handrail over them
      const zr = zc - W3 / 2 + 0.08, rm = indoor ? K.M.darkWood : K.M.steel; for (let i = 0; i <= n; i += 2) { const p = K.mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 10), indoor ? face : rm); p.position.set((i + 0.5) * go, Math.min(h, (i + 1) * rise) + 0.45, zr); c.add(p); }
      const a = [0.5 * go, rise + 0.9], q = [(n - 0.5) * go, h + 0.9], rl = Math.hypot(q[0] - a[0], q[1] - a[1]), r = K.rounded(rl + 0.2, 0.06, 0.07, 0.025, rm); r.position.set((a[0] + q[0]) / 2, (a[1] + q[1]) / 2, zr); r.rotation.z = Math.atan2(q[1] - a[1], q[0] - a[0]); c.add(r);
      if (!indoor) c.add(K.country(len / 2, 26, { back: 12, trees: 40, seed: 9 }));
      const f = figureOf(c, O, person ? noun : 'person'); c.add(f.o);
      c.live((t, done, now) => { const p = at(t); f.o.position.set(p.x, p.y, 0); f.live(t > 0 && t < tMax ? { act: 'run', dist: ((t / tMax) * n) * 0.31, now } : { act: 'stand', now }); });
    },
    forces: (t) => { const p = at(t); return [arrowAt(p.x, p.y + 0.85, 0, -1, 1.25, m > 0 ? `Weight ${quantityText('', m * (v('g') || 9.8), 'N').replace(/^[^\d]*/, '')}` : 'Weight', { z: 0.35 })]; },
    marks: () => [{ x: len + 0.9, y: h, z: 0.3, label: T`${+h.toPrecision(3)} [m] ${'up'}` }],
  });
}

/* ── one vehicle towing another along a road ── */
function tow(X0) {
  const h = hauled(X0); if (h) return h; const { words, v, say } = X0;
  const a = v('a'), D = v('D'), Te = v('T'), R1 = v('R1'), R2 = v('R2'); if (!fin(a)) return null;
  const tMax = clamp(Math.sqrt(60 / Math.max(Math.abs(a), 0.05)), 4, 8), s = (t) => 0.5 * a * t * t, front = (words.match(/\b(lorry|truck|tractor|van|car|bus|locomotive|engine)\b/) || ['car'])[0], back = (words.match(/\b(caravan|trailer|horse ?box|carriage|truck|car)\b(?!.*\bcaravan\b)/) || words.match(/caravan/) || ['trailer'])[0], second = front === back ? 'trailer' : back;
  const LF = front === 'tractor' ? 3.46 : LORRY.test(front) ? 7 : 4.4, LB = /caravan/.test(second) ? 4.6 : CAR.test(second) ? 4.4 : LORRY.test(second) ? 7 : 3.2, bar = 1.3, S = s(tMax), xB = -LF / 2 - bar - LB / 2;
  const big = Math.max(D || 0, Te || 0, R1 || 0, R2 || 0, 1e-6), len = (f) => 3.4 * (0.3 + 0.7 * Math.abs(f) / big);
  return like('tow', tMax, [mover('A', '', tMax, (t) => ({ x: s(t) + xB / 2, y: 0 }), (t) => ({ x: a * t, y: 0 }), { size: { lift: 0.7, r: LF / 2, top: 1.6 }, line: true })], {
    backdrop: 'hill', mood: 'day', box: { xLo: xB - LB / 2 - 3, xHi: S + LF / 2 + 5, yLo: 0, yHi: 4 },
    cam: { fit: true, yaw: 24, pitch: 9, fov: 42, near: 17, far: Math.max(28, S * 0.7 + 18), lookY: 0.2, lim: 80 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), x0 = -260, x1 = S + 500;
      const ground = K.mesh(new THREE.PlaneGeometry(x1 - x0, 900), c.grass((x1 - x0) / 9, 100), false); ground.rotation.x = -Math.PI / 2; ground.position.set((x0 + x1) / 2, -0.02, -300); c.add(ground, K.road(x0, x1, 10), K.country((x0 + x1) / 2, 420, { back: 12, trees: 60, seed: 5 }));
      const A = figureOf(c, O, front), B = figureOf(c, O, second), g = new THREE.Group(); g.position.z = 1.7; c.add(g); g.add(A.o, B.o); B.o.position.x = xB;
      const rod = K.mesh(new THREE.CylinderGeometry(0.05, 0.05, bar + 0.5, 12), K.M.steel); rod.rotation.z = Math.PI / 2; rod.position.set(-LF / 2 - bar / 2, 0.62, 0); g.add(rod); for (const z of [-1, 1]) { const y = K.mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 8), K.M.black); y.rotation.set(0, z * 0.5, Math.PI / 2); y.position.set(-LF / 2 - bar + 0.25, 0.6, z * 0.22); g.add(y); }
      c.live((t) => { const q = s(clamp(t, 0, tMax)); g.position.x = q; for (const f of [A, B]) { f.spin ? f.spin(q) : f.roll?.(q); } });
    },
    forces(t) {
      const x = s(t), out = [], z = 2.9, y = 1.0;
      if (D > 0) out.push(arrowAt(x + LF / 2 + 0.1, y, 1, 0, len(D), say('D', null, 'Driving force'), { z }));
      if (R1 > 0) out.push(arrowAt(x - 0.4, y + 0.85, -1, 0, len(R1) * 0.8, say('R1', null, 'Resistance'), { z }));
      if (R2 > 0) out.push(arrowAt(x + xB - LB / 2, y, -1, 0, len(R2), say('R2', null, 'Resistance'), { z }));
      if (Te > 0) out.push(arrowAt(x + xB + LB / 2, 0.62, 1, 0, 1.25, say('T', null, 'Tension'), { z: 1.8 }));
      if (Math.abs(a) > 1e-9) out.push(arrowAt(x + xB / 2 - 0.9 * Math.sign(a), 3.5, Math.sign(a), 0, 1.8, quantityText('a', Math.abs(a), 'm s^-2'), { z: 1.7, hue: 'acc' }));
      return out;
    },
  });
}

/* ── round a level or a banked bend: the road a ring, the friction towards the middle ── */
function bend({ res, words, v, say }) {
  const r = v('r'), sp = v('v'), th = (res.setup === 'banked' ? v('theta') || 0 : 0) * RAD; if (!(r > 0 && sp > 0)) return null;
  if (r < 3) return turntable({ res, words, v });
  const lean = res.setup === 'leans_in' ? (v('theta') || 0) * RAD : 0, half = Math.min(0.75, 34 / r), tMax = (2 * half * r) / sp, w0 = 3.8, bike = BIKE.test(words) || /cyclist|bicycle/.test(words), lorryish = LORRY.test(words), H0 = w0 * Math.sin(th), zs = th ? -1 : 1;
  const ph = (t) => -half + (2 * half * clamp(t, 0, tMax)) / tMax, P = (t, q = 0) => ({ x: (r + q) * Math.sin(ph(t)), y: H0, z: zs * (-r + (r + q) * Math.cos(ph(t))) });
  return like('bend', tMax, [mover('car', '', tMax, (t) => { const p = P(t); return { x: p.x, y: p.y }; }, (t) => ({ x: sp * Math.cos(ph(t)), y: 0, z: -zs * sp * Math.sin(ph(t)) }), { zAt: (t) => P(t).z, size: { lift: 0.7, r: 2.2, top: 1.5 }, line: true })], {
    backdrop: 'hill', mood: 'day', ruler: false, box: { xLo: -r * Math.sin(half) - 3, xHi: r * Math.sin(half) + 3, yLo: 0, yHi: 5 },
    cam: { fit: true, yaw: 14, pitch: th ? 9 : 19, fov: 42, near: 15, far: 30, lookY: 0.2, lim: 80, ...(th || lean ? { flat: 'ahead', above: th ? 0.05 : 0.015, across: bike ? 5.2 : lorryish ? 11 : 8.5 } : { flat: 'above', deep: r < 45 ? r + 12 : r * Math.sin(half) * 1.5, midZ: r < 45 ? -r / 2 + 1 : -r * Math.sin(half) * 0.3 }) },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), tar = c.TEX.tarmac ? new THREE.MeshStandardMaterial({ map: c.tiled(c.TEX.tarmac(), r * 1.5, 2), roughness: 0.86, side: THREE.DoubleSide }) : K.matt(0x55585c);
      const ground = K.mesh(new THREE.PlaneGeometry(1400, 1400), c.grass(150, 150), false); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.03, -r); c.add(ground);
      const cs = Math.cos(th), sn = Math.sin(th), seg = Math.max(96, Math.round(r * 2.4));
      const ring = (a, b, m, lift = 0) => { const q = K.mesh(new THREE.LatheGeometry([new THREE.Vector2(r + a * cs, H0 + a * sn + lift), new THREE.Vector2(r + b * cs, H0 + b * sn + lift)], seg), m, false); q.position.z = -r * zs; q.material.side = THREE.DoubleSide; c.add(q); return q; };
      ring(-w0, w0, tar, 0.012); const white = K.matt(0xf1efe4); ring(-w0 + 0.3, -w0 + 0.44, white, 0.024); ring(w0 - 0.44, w0 - 0.3, white, 0.024);
      // (the middle's broken line, laid stroke by stroke round the ring)
      const nd = Math.max(8, Math.round((TAU * r) / 9)), dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(3, 0.13).rotateX(-Math.PI / 2), white, nd), m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
      for (let i = 0; i < nd; i++) { const p = (i / nd) * TAU; dash.setMatrixAt(i, m4.compose(new THREE.Vector3(r * Math.sin(p), H0 + 0.026, zs * (-r + r * Math.cos(p))), qq.setFromAxisAngle(up, p), one)); } if (!th) c.add(dash);
      if (th) { const skirt = K.mesh(new THREE.LatheGeometry([new THREE.Vector2(r + w0 * cs, H0 + w0 * sn), new THREE.Vector2(r + w0 * cs + H0 * 1.6 + 0.6, -0.02)], seg), c.grass(40, 2), false); skirt.position.z = -r * zs; skirt.material.side = THREE.DoubleSide; c.add(skirt); }
      // red and white kerbs round the inside, posts round the outside, trees in the middle of it
      const nk = Math.round((TAU * (r - w0)) / 1.6), kerb = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.1, 0.32), new THREE.MeshStandardMaterial({ roughness: 0.7 }), nk), col = new THREE.Color();
      for (let i = 0; i < nk; i++) { const p = (i / nk) * TAU, R = r - w0 * cs - 0.16; kerb.setMatrixAt(i, m4.compose(new THREE.Vector3(R * Math.sin(p), H0 - w0 * sn + 0.03, zs * (-r + R * Math.cos(p))), qq.setFromAxisAngle(up, p * zs), one)); kerb.setColorAt(i, col.set(i % 2 ? 0xc8322c : 0xf4f1ea)); } c.add(kerb);
      const trees = K.country(0, Math.max(26, r * 1.1), { back: 0, trees: 34, seed: 3 }); trees.position.z = -r - w0 - 12; if (!th && r > 24) { const inner = K.country(0, r * 0.32, { back: 0, trees: 9, seed: 8 }); inner.position.z = -r * 0.62; inner.scale.setScalar(0.8); c.add(inner); } trees.position.z = th ? -w0 - 16 : -2 * r - 12; c.add(trees);
      const f = figureOf(c, O, bike ? (/\b(?:cyclist|bicycle|pedal\w*|velodrome)\b/.test(words) && !/motor/.test(words) ? 'cyclist' : 'motorbike') : lorryish ? 'lorry' : words.match(/\b(ice cream van|van|ambulance|minibus|bus|coach|tractor|fire engine|taxi|tank|golf buggy|go-?kart|go kart|racing car|formula one car|dragster|quad bike|dodgem)\b/)?.[0] || 'car'), tiltG = new THREE.Group(), turn = new THREE.Group(); tiltG.add(f.o); turn.add(tiltG); c.add(turn); tiltG.rotation.x = -(th || lean) * zs;
      c.live((t) => { const p = P(t); turn.position.set(p.x, p.y + 0.02, p.z); turn.rotation.y = zs * ph(t); const s = r * ph(t); f.spin ? f.spin(s) : f.roll?.(s); });
    },
    forces(t) {
      const p = P(t), a = ph(t), out = [];
      out.push(arrowAt(p.x, p.y + (lean ? 0.06 : 0.35), -Math.sin(a), 0, lean ? 1.7 : 5, th ? 'towards the centre' : v('F') > 0 && v('m') > 0 && !(res.values || []).find((q) => q.sym === 'm')?.assumed ? quantityText('F', v('F'), 'N') : 'Friction', { z: p.z - (lean ? 0 : zs * Math.cos(a)), dz: -zs * Math.cos(a) }));
      if (lean) out.push(arrowAt(p.x - Math.sin(a) * Math.sin(lean), p.y + Math.cos(lean), 0, -1, 1.35, 'Weight', { z: p.z - zs * Math.cos(a) * Math.sin(lean) }), arrowAt(p.x, p.y + 0.05, 0, 1, 1.5, 'N', { z: p.z }));   // (the pair that would tip the rider over, and what the lean is for)
      if (th) out.push(arrowAt(p.x, p.y + 0.6, 0, -1, 2.6, 'Weight', { z: p.z }), arrowAt(p.x - Math.sin(a) * Math.sin(th) * 1.3, p.y + 0.6 + 1.3 * Math.cos(th), -Math.sin(a) * Math.sin(th), Math.cos(th), 2.3, 'N', { z: p.z - zs * Math.cos(a) * Math.sin(th) * 1.3, dz: -zs * Math.cos(a) * Math.sin(th) }));   // (square to the banked road: the part of it that points at the centre is what turns the car)
      out.push(arrowAt(p.x + 2.3 * Math.cos(a), p.y + 0.9, Math.cos(a), 0, 4, quantityText('v', sp, 'm s^-1'), { z: p.z - zs * 2.3 * Math.sin(a), dz: -zs * Math.sin(a), hue: 'vel' }));
      return out;
    },
    marks: (t) => (th ? [{ x: P(t).x + 6.5 * Math.cos(ph(t)), y: H0 + 0.1, z: P(t).z - zs * 6.5 * Math.sin(ph(t)) - zs * 2.4, label: `banked at ${Math.round((v('theta') || 0) * 10) / 10}°`, bare: true, small: true }] : [{ x: 0, y: 0.05, z: -r, label: 'centre', small: true }, ...(lean ? [{ x: P(t).x - 0.4, y: 2.2, z: P(t).z, label: `leans in ${Math.round(v('theta') * 10) / 10}°`, bare: true }] : [])]),
  });
}
/* ── something riding a turntable or a roundabout ── */
function turntable({ words, v, things = [], F: Fc = null }) {
  const r = v('r'), sp = v('v'), w = sp / r, big = r > 0.8, R = r * 1.25 + 0.05, top = big ? 0.32 : 1.02, tMax = clamp(TAU / w * 2, 3, 12), noun = (words.match(/\b(coin|penny|child|girl|boy|person|block|toy|mug|cup|box)\b/) || [things[0]?.is && !/^(car|particle|object|body|mass)$/.test(things[0].is) ? things[0].is : big ? 'child' : 'coin'])[0];
  const P = (t) => { const p = 1.2 - w * clamp(t, 0, tMax); return { x: r * Math.cos(p), y: top, z: r * Math.sin(p), p }; };
  return like('bend', tMax, [mover('p', '', tMax, (t) => { const q = P(t); return { x: q.x, y: q.y }; }, (t) => { const q = P(t); return { x: sp * Math.sin(q.p), y: 0, z: -sp * Math.cos(q.p) }; }, { zAt: (t) => P(t).z, size: { lift: 0.05, r: 0.1, top: big ? 1.4 : 0.1 } })], {
    backdrop: big ? 'field' : 'room', mood: 'evening', ruler: false, ...(big ? {} : { room: { x0: -2.4, x1: 2.4 } }), box: { xLo: -R - 0.2, xHi: R + 0.2, yLo: big ? 0 : 0.85, yHi: top + (big ? 1.7 : 0.35) }, cam: { fit: true, frame: 1.15, yaw: 14, pitch: 26, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), g = new THREE.Group(); c.add(g);
      if (!big) c.add(K.bench(-1.6, 1.6, 0.92, 0.95)); else c.add(K.country(0, 16, { back: 9, trees: 26, seed: 4 }));
      const disc = K.mesh(new THREE.CylinderGeometry(R, R, 0.03, 72), big ? K.paint(0x2f77b5) : K.matt(0x23262b, { roughness: 0.6 })); disc.position.y = top - 0.015; g.add(disc);
      for (let i = 0; i < 6; i++) { const s = K.mesh(new THREE.BoxGeometry(R * 0.96, 0.004, R * 0.03), K.matt(0xf2efe6)); s.position.set(Math.cos(i * TAU / 6) * R * 0.5, top + 0.001, Math.sin(i * TAU / 6) * R * 0.5); s.rotation.y = -i * TAU / 6; g.add(s); }
      const foot = K.mesh(new THREE.CylinderGeometry(R * 0.2, R * 0.3, top - (big ? 0 : 0.92), 32), K.M.satin); foot.position.y = (top + (big ? 0 : 0.92)) / 2 - 0.02; c.add(foot);
      const f = figureOf(c, O, noun); c.add(f.o); c.live((t, done, now) => { const q = P(t); g.rotation.y = w * clamp(t, 0, tMax); f.o.position.set(q.x, top, q.z); f.o.rotation.y = w * clamp(t, 0, tMax); f.live?.({ act: 'stand', now }); });
    },
    forces: (t) => { const q = P(t), y = top + (big ? 0.5 : 0.02); return [arrowAt(q.x, y, -Math.cos(q.p), 0, r * 0.75, Fc > 0 ? quantityText('F', Fc, 'N') : 'Friction', { z: q.z, dz: -Math.sin(q.p) }), arrowAt(q.x, y, Math.sin(q.p), 0, r * 0.6, quantityText('v', sp, 'm s^-1'), { z: q.z, dz: -Math.cos(q.p), hue: 'vel' })]; },
    marks: () => [{ x: 0, y: top, label: 'centre', small: true }],
  });
}

/** what each thing with a mass is called: the first word after its mass, or before it, that can be drawn */
function byMass(words, n, dflt) {
  const can = (w) => !/^(lighter|heavier|mass|body|object|speed|light|rest|track|table|ground|floor|road|line|string|rope|wood|plank|beam|support|moving|running|standing|sits?|end|point|weight|weights|load|see-?saw|pivot)$/.test(w) && (PERSON.test(w) || CAR.test(w) || LORRY.test(w) || BOAT.test(w) || objectOf(w) || beastOf(w) || /^(trolley|truck|wagon|block|ballerina|wrestler|bullet|ball)$/.test(w));
  const out = [...words.matchAll(/\d[\d.]*\s*(?:kg|g|tonnes?|n|newtons?)\b/g)].slice(0, n).map((m) => { const post = words.slice(m.index + m[0].length, m.index + m[0].length + 45).split(/[^a-z-]+/), pre = words.slice(Math.max(0, m.index - 45), m.index).split(/[^a-z-]+/).reverse(); const own = /\b(?:mass|weight|weighs|weighing|is|has|\() ?(?:of |is )?$/.test(words.slice(Math.max(0, m.index - 14), m.index)) && pre.find(can), a = own || post.slice(0, 4).find(can) || pre.find(can) || post.find(can); return a || dflt; });
  while (out.length < n) out.push(dflt); return out;
}

/* ── a parcel on the open back of a lorry, held only by friction, as it brakes or pulls away ── */
function grip({ words, v }) {
  const a = v('a'), slow = /decel|retard|brak|slow/.test(words); if (!(a > 0)) return null;
  const t1 = 3, v0 = a * t1, tMax = slow ? 4 : 3.2, s = (t) => (slow ? (t < t1 ? v0 * t - 0.5 * a * t * t : 0.5 * v0 * t1) : 0.5 * a * t * t), sp = (t) => (slow ? Math.max(0, v0 - a * t) : a * t), S = s(tMax);
  const what = (words.match(/\b(parcel|crate|box|barrel|suitcase|piano|fridge|package|cow|sofa|washing machine|book|laptop|vase|cake|bag|toolbox|bicycle|table|chair|wardrobe|statue|pumpkin|melon|cooler|fish tank|television)\b/) || ['crate'])[0], bed = 1.06, xp = -1.3, sgn = slow ? -1 : 1;
  return like('grip', tMax, [mover('A', '', tMax, (t) => ({ x: s(t) + xp, y: bed }), (t) => ({ x: sp(t), y: 0 }), { size: { lift: 0.5, r: 2.4, top: 2, dx: 1.35 }, line: true })], {   // (the lorry kept in the middle, not its load)
    backdrop: 'hill', mood: 'day', box: { xLo: -5, xHi: S + 6, yLo: 0, yHi: 4 }, cam: { fit: true, yaw: 26, pitch: 11, fov: 42, near: 11.5, far: Math.max(22, S * 1.1 + 13), lookY: 0.2, lim: 80 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), x0 = -260, x1 = S + 500, ground = K.mesh(new THREE.PlaneGeometry(x1 - x0, 900), c.grass((x1 - x0) / 9, 100), false);
      ground.rotation.x = -Math.PI / 2; ground.position.set((x0 + x1) / 2, -0.02, -300); c.add(ground, K.road(x0, x1, 10), K.country((x0 + x1) / 2, 420, { back: 12, trees: 60, seed: 5 }));
      const flat = { size: lorry.size, parts: [...lorry.parts.slice(2), { s: 'box', d: [4.85, 0.12, 2.4], b: 0.02, at: [-1.05, 1, 0], m: 'darkwood' }, { s: 'box', d: [0.08, 1.0, 2.3], b: 0.02, at: [1.38, 1.5, 0], m: 'iron' }, { s: 'box', d: [4.85, 0.1, 0.06], b: 0.02, at: [-1.05, 0.98, 1.2], m: 'paint', c: '#b5382f', mirror: 'z' }] };
      const g = new THREE.Group(), L = O.build(flat), f = figureOf(c, O, what, { kg: 40 }), k = clamp(1.05 / Math.max(f.h, f.L * 0.8, 0.12), 1, 4.5);
      g.position.z = 1.7; f.o.scale.multiplyScalar(k); f.o.position.set(xp, bed, 0); g.add(L, f.o); c.add(g); c.live((t) => { g.position.x = s(clamp(t, 0, tMax)); });
    },
    // (friction and the acceleration it gives point the same way: back while it brakes, forward while it pulls away)
    forces: (t) => (slow && t >= t1 ? [] : [arrowAt(s(t) + xp + sgn * 0.7, bed + 0.12, sgn, 0, 1.5, fin(v('F')) ? quantityText('F', v('F'), 'N') : 'Friction', { z: 2.9 }), arrowAt(s(t) + xp + sgn * 0.7, bed + 2.15, sgn, 0, 1.9, quantityText('a', a, 'm s^-2'), { z: 1.7, hue: 'acc' })]),
  });
}

/* ── a stone whirled in an upright circle: quick at the bottom, slowest at the top, by the energy it has ── */
function whirl({ res, words, v }) {
  const r = v('r'), g = v('g') || 9.8, top = v('v') ?? Math.sqrt(g * r); if (!(r > 0)) return null;
  // the angle from the bottom against the time, stepped from the speed the energy gives at each height
  const w = (a) => Math.sqrt(top * top + 2 * g * r * (1 + Math.cos(a))) / r, dt = 0.002, A = [0];
  while (A.at(-1) < 2 * TAU && A.length < 20000) { const a = A.at(-1); A.push(a + w(a + (w(a) * dt) / 2) * dt); }
  const tMax = (A.length - 1) * dt, ang = (t) => { const x = clamp(t, 0, tMax) / dt, i = Math.min(Math.floor(x), A.length - 2); return A[i] + (A[i + 1] - A[i]) * (x - i); };
  const k = r > 1.6 ? 1.6 / r : r < 0.5 ? 0.5 / r : 1, R = r * k, py = R + 0.55, P = (t) => ({ x: R * Math.sin(ang(t)), y: py - R * Math.cos(ang(t)) });
  const noun = (words.match(/\b(stone|ball|bucket|conker|apple|yo-?yo|rock)\b/) || ['ball'])[0], wire = /\b(bead|wire|hoop)\b/.test(words), rod = !wire && /\brod\b/.test(words), low = res.answers?.some((q) => q.ask.sym === 'u'), at = low ? 0 : Math.PI;
  return like('whirl', tMax, [mover('A', '', tMax, P, (t) => { const a = ang(t), s = w(a) * r; return { x: s * Math.cos(a), y: s * Math.sin(a) }; }, { noPath: false, size: { lift: 0, r: 0.1, top: 0.1 } })], {
    backdrop: 'field', mood: 'evening', ruler: false, box: { xLo: -R - 0.5, xHi: R + 0.5, yLo: 0, yHi: py + R + 0.4 }, cam: { fit: true, frame: 1.14, yaw: 14, pitch: 6, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), z = -0.32, post = K.mesh(new THREE.CylinderGeometry(0.035, 0.045, py, 20), K.M.steel), foot = K.rounded(0.7, 0.08, 0.6, 0.02, K.M.iron), pin = K.mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 16).rotateX(Math.PI / 2), K.M.satin);
      post.position.set(0, py / 2, z); foot.position.set(0, 0.04, z); pin.position.set(0, py, z / 2); c.add(post, foot, pin, K.country(0, 16, { back: 11, trees: 24, seed: 6 }));
      const f = /ball|stone|rock/.test(noun) ? figureOf(c, O, 'ball', { scale: 0.7 }) : figureOf(c, O, noun), cd = K.cord(0.006), q = new THREE.Group(); f.o.position.y = -f.h / 2; q.add(f.o); if (rod) cd.o.scale.set(3, 1, 3); c.add(q); if (wire) { const w2 = K.mesh(new THREE.TorusGeometry(R, 0.014, 14, 160), K.M.satin || K.M.steel); w2.position.set(0, py, 0); c.add(w2); pin.visible = false; const st = K.mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 12).rotateX(Math.PI / 2), K.M.steel); st.position.set(0, py - R, z / 2); post.scale.y = (py - R) / py; post.position.y = (py - R) / 2; c.add(st); f.o.visible = false; const bd = K.mesh(new THREE.SphereGeometry(0.075, 32, 22), K.paint(0xc8322c)), hole = K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.152, 20).rotateZ(Math.PI / 2), K.M.brass); q.add(bd, hole); } else c.add(cd.o);
      c.live((t) => { const p = P(t); q.position.set(p.x, p.y, 0); q.rotation.z = ang(t); if (!wire) cd.set({ x: 0, y: py }, { x: p.x, y: p.y }); });
    },
    forces: (t) => { const a = ang(t), p = P(t), s = w(a) * r, near = Math.abs(((((a - at + Math.PI) % TAU) + TAU) % TAU) - Math.PI) < 0.5; return [arrowAt(p.x, p.y, Math.cos(a), Math.sin(a), 0.25 + 0.55 * R * (s / (w(0) * r)), near ? quantityText('v', low ? v('u') : top, 'm s^-1') : quantityText('v'), { hue: 'vel' }), arrowAt(p.x, p.y, 0, -1, 0.42 * R, 'Weight')]; },
    marks: () => [{ x: 0, y: py, label: 'centre', small: true }, { x: 0, y: low ? py - R : py + R, label: low ? 'lowest point' : 'highest point', small: true }],
  });
}

/** from rest at the top of the outside of a smooth ball or dome, round it until it leaves, and down through the air */
function offTheBall({ words, things, v }) {
  const r = v('r'), g = v('g') || 9.8; if (!(r > 0)) return null; const whole = !/\bhemispher|\bdome\b|\bigloo\b/.test(words), k = clamp(r, 0.9, 1.8) / r, R0 = r * k, cy = whole ? R0 : 0;
  // (a slight push to start it; stepped round the surface until only its weight is left holding it there, and then a free flight)
  const dt = 0.002, A = [0.07]; let w = Math.sqrt((2 * g / r) * (1 - Math.cos(0.07))); while (Math.cos(A.at(-1)) > 2 / 3 && A.length < 20000) { const q = A.at(-1); w += (g / r) * Math.sin(q) * dt; A.push(q + w * dt); }
  const t1 = (A.length - 1) * dt, al = Math.acos(2 / 3), V = Math.sqrt((2 * g * r) / 3), vx = V * Math.cos(al), vy = -V * Math.sin(al), y1 = (cy + R0 * (2 / 3)) / k, t2 = (vy + Math.sqrt(vy * vy + 2 * g * y1)) / g, tMax = t1 + t2;
  const at = (t) => { if (t < t1) { const x = t / dt, i = Math.min(Math.floor(x), A.length - 2), q = A[i] + (A[i + 1] - A[i]) * (x - i); return { x: R0 * Math.sin(q), y: cy + R0 * Math.cos(q), a: q }; } const s = Math.min(t, tMax) - t1; return { x: k * (r * Math.sin(al) + vx * s), y: k * (y1 + vy * s - 0.5 * g * s * s), a: al }; };
  const vel = (t) => { const e = 1e-3, p = at(Math.max(0, t - e)), q = at(Math.min(tMax, t + e)); return { x: (q.x - p.x) / (2 * e * k), y: (q.y - p.y) / (2 * e * k) }; }, xHi = at(tMax).x, L = at(t1);
  return like('offTheBall', tMax, [mover('A', '', tMax, at, vel, { noPath: false, size: { lift: 0.08, r: 0.1, top: 0.16 } })], {
    backdrop: 'field', mood: 'evening', ruler: false, box: { xLo: -R0 - 0.4, xHi: Math.max(xHi, R0) + 0.5, yLo: 0, yHi: cy + R0 + 0.5 }, cam: { fit: true, frame: 1.16, yaw: 14, pitch: 7, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), b = K.mesh(new THREE.SphereGeometry(R0, 72, 48, 0, TAU, 0, whole ? Math.PI : Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x8fb8c9, roughness: 0.16, clearcoat: 1 })); b.position.y = cy; c.add(b, K.country(0, 16, { back: 11, trees: 24, seed: 6 }));
      const f = figureOf(c, O, things[0]?.is || 'bead'), q = new THREE.Group(), sc = clamp(Math.max(f.h, f.L || 0), 0.12, 0.3) / Math.max(f.h, f.L || 0, 1e-3); f.o.scale.setScalar(sc); q.add(f.o); c.add(q); c.live((t) => { const p = at(t); q.position.set(p.x, p.y, 0); q.rotation.z = -p.a; });
    },
    forces: (t) => { const p = at(t), u = vel(t), n = Math.hypot(u.x, u.y) || 1, near = Math.abs(t - t1) < 0.06; return [arrowAt(p.x, p.y, 0, -1, 0.4 * R0, 'Weight'), ...(n > 0.05 * V ? [arrowAt(p.x, p.y, u.x / n, u.y / n, 0.2 + 0.4 * R0 * Math.min(1, n / V), near ? quantityText('v', V, 'm s^-1') : quantityText('v'), { hue: 'vel' })] : [])]; },
    marks: () => [{ x: 0, y: cy, label: 'centre', small: true }, { x: L.x, y: L.y, label: 'leaves here', small: true }],
  });
}

/** something falling from the ceiling of a lift while the floor comes up (or goes down) under it */
function insideTheLift({ things, v }) {
  const h = v('h'), g = v('g') || 9.8, a = v('a'), T = v('t'); if (!(h > 0) || !fin(a) || !(T > 0)) return null; const y0 = a < 0 ? -0.5 * a * T * T + 0.3 : 0.3, floor = (t) => y0 + 0.5 * a * Math.min(t, T) ** 2, W = 1.05;
  const at = (t) => ({ x: 0, y: y0 + h - 0.5 * g * Math.min(t, T) ** 2 }), xs = Math.max(floor(T), y0) + h;
  return like('insideTheLift', T, [mover('A', '', T, at, (t) => ({ x: 0, y: -g * t }), { noPath: false, size: { lift: 0.05, r: 0.08, top: 0.1 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -W - 0.9, xHi: W + 1.1, yLo: 0, yHi: xs + 0.5 }, cam: { fit: true, frame: 1.14, yaw: 16, pitch: 6, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), cage = new THREE.Group(), bar = (w, hh, d, x, y, z, m) => { const b = K.rounded(w, hh, d, 0.015, m); b.position.set(x, y + hh / 2, z); return b; };
      cage.add(bar(2 * W, 0.08, 1.7, 0, -0.08, 0, K.M.steel), bar(2 * W, 0.08, 1.7, 0, h, 0, K.M.steel), bar(2 * W, h, 0.05, 0, 0, -0.84, K.paint(0xb9c4cc))); for (const x of [-W + 0.03, W - 0.03]) for (const z of [-0.8, 0.8]) cage.add(bar(0.06, h, 0.06, x, 0, z, K.M.steel));
      const top = xs + 1.5; for (const x of [-W - 0.16, W + 0.16]) c.add(bar(0.1, top, 0.14, x, 0, -0.5, K.M.iron)); const cd = K.cord(0.02); c.add(cage, cd.o, K.country(0, 16, { back: 11, trees: 24, seed: 6 }));
      const f = figureOf(c, O, things[0]?.is || 'bolt'), q = new THREE.Group(), sc = Math.max(1, 0.16 / Math.max(f.h, f.L || 0, 1e-3)); f.o.scale.setScalar(sc); q.add(f.o); c.add(q);
      c.live((t) => { const y = floor(t); cage.position.y = y; cd.set({ x: 0, y: top }, { x: 0, y: y + h + 0.08 }); q.position.set(0, Math.max(at(t).y - f.h * sc * (1 - Math.min(1, t / T)), y), 0); });
    },
    forces: (t) => [arrowAt(0, at(t).y, 0, -1, 0.5, quantityText('g', g, 'm s^-2'), { hue: 'acc' }), arrowAt(W + 0.55, floor(t) + h / 2, 0, a < 0 ? -1 : 1, 0.5, quantityText('a', Math.abs(a), 'm s^-2'), { hue: 'acc' })],
  });
}

/** a load hoisted in stages: speeding up, steady, slowing, with the pull of the cable in each */
function hoistStages(x) {
  const { v } = x, a1 = v('a1'), a3 = v('a3'), m = v('m'), g = v('g') || 9.8, T1 = v('T1'), T2 = v('T2'), T3 = v('T3'); if (![a1, m, T1, T2].every(fin)) return null; const t1 = v('t1') > 0 ? v('t1') : 3, V = a1 * t1, t3 = a3 > 0 ? V / a3 : 0, t2 = v('t2') > 0 ? v('t2') : clamp(t1, 2, 4), h1 = (V * t1) / 2, h2 = V * t2, h = h1 + h2 + (V * t3) / 2, tMax = t1 + t2 + t3;
  const up = (t) => (t < t1 ? 0.5 * a1 * t * t : t < t1 + t2 ? h1 + V * (t - t1) : h1 + h2 + V * (t - t1 - t2) - 0.5 * a3 * (t - t1 - t2) ** 2) / h, out = climb({ ...x, words: x.words.replace(/\b(?:stairs?|steps?|flight)\b/g, ' '), rise: up, v: (s, of) => (s === 'h' ? h : s === 't' ? tMax : x.v(s, of)) }); if (!out) return null; const b = out.bodies[0], len = (f) => (1.35 * f) / Math.max(T1, 1);
  out.scene.forces = (t) => { const p = b.pos(t), k = t < t1 ? 0 : t < t1 + t2 || !(t3 > 0) ? 1 : 2, T0 = [T1, T2, T3][k]; return [x.arrowAt(0.95, p.y + 0.6, 0, 1, len(T0), quantityText(`T_${k + 1}`, T0, 'N'), { z: 0.8 }), x.arrowAt(0.95, p.y + 0.5, 0, -1, len(m * g), quantityText('W', m * g, 'N'), { z: 0.8 }), ...(k === 1 ? [] : [{ ...x.arrowAt(-1.15, p.y + (k ? 1.1 : 0.2), 0, k ? -1 : 1, 0.8, quantityText('a', k ? a3 : a1, 'm s^-2'), { z: 0.8 }), hue: 'acc' }])]; };
  out.scene.marks = (t) => [{ x: -1.3, y: b.pos(t).y + 1.6, z: 0.8, label: t < t1 ? 'speeding up' : t < t1 + t2 || !(t3 > 0) ? 'steady speed' : 'slowing down', bare: true, small: true }]; return out;
}

/* ── a beam level on two supports, a load on it, the supports pushing up ── */
function beam({ words, v, say }) {
  const L = v('L'), x1 = v('x1'), x2 = v('x2'), M = v('M') || 0, x3 = v('x3'), R1 = v('R1'), R2 = v('R2'), W = v('W'); if (!(L > 0) || !fin(x1) || !fin(x2)) return null;
  // (at its real length where that is a plank's; a bridge's length is drawn to fit, and no scale is shown)
  const k = L > 12 ? 12 / L : L < 1.2 ? 1.2 / L : 1, X = (x) => (x - L / 2) * k, H = 1.0, th = 0.09, who = M ? byMass(words, 2, 'person').find((w) => !/plank|beam/.test(w)) || 'person' : null, tMax = 4, big = Math.max(R1, R2, W, M * 9.8, 1e-9), len = (f) => 0.35 + 0.85 * Math.abs(f) / big, half = (L * k) / 2, hung = /\bvertical (?:light |inextensible )*(?:ropes|strings|cables|wires|chains)\b/.test(words);
  return like('beam', tMax, [mover('b', '', tMax, () => ({ x: 0, y: H }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: half, top: 0.3 } })], {
    backdrop: 'field', mood: 'evening', ruler: false, box: { xLo: -half - (hung ? 0.9 : 0.5), xHi: half + (hung ? 0.9 : 0.5), yLo: 0, yHi: H + (hung ? 2.05 : who ? 2.1 : 1.35) }, cam: { fit: true, frame: 1.14, yaw: 16, pitch: 8, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), pl = K.plank(2 * half, th, 0.42); pl.position.set(0, H + th / 2, 0); c.add(pl);
      if (hung) { const top = H + 1.75, bar = K.rounded(2 * half + 0.9, 0.12, 0.14, 0.015, K.M.darkWood); bar.position.set(0, top + 0.06, 0); c.add(bar); for (const s of [-1, 1]) { const p = K.rounded(0.12, top + 0.1, 0.14, 0.015, K.M.darkWood), ft = K.rounded(0.16, 0.08, 1.2, 0.015, K.M.darkWood); p.position.set(s * (half + 0.36), (top + 0.1) / 2, 0); ft.position.set(s * (half + 0.36), 0.04, 0); c.add(p, ft); } for (const x of [x1, x2]) for (const z of [-0.19, 0.19]) { const cd = K.cord(0.011); c.add(cd.o); cd.set({ x: X(x), y: top, z: 0 }, { x: X(x), y: H, z }); } }
      else for (const x of [x1, x2]) { const g = new THREE.Group(); g.position.x = X(x); c.add(g);   // a trestle: a cross-piece on two splayed pairs of legs
        const top = K.rounded(0.1, 0.1, 0.62, 0.015, K.M.darkWood); top.position.y = H - 0.05; g.add(top);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = K.rounded(0.055, H * 1.03, 0.055, 0.01, K.M.oak); l.position.set(sx * 0.15, H * 0.49, sz * 0.27); l.rotation.set(-sz * 0.07, 0, sx * 0.27); g.add(l); }
        const t = K.rounded(0.42, 0.045, 0.03, 0.008, K.M.oak); for (const sz of [-1, 1]) { const q = t.clone(); q.position.set(0, H * 0.42, sz * 0.28); g.add(q); } }
      if (who) { const f = figureOf(c, O, who, { kg: M }); f.o.position.set(X(x3), H + th, 0); c.add(f.o); c.live((t, d, now) => f.live?.({ act: 'stand', now })); }
      c.add(K.country(0, 22, { back: 14, trees: 26, seed: 12 }));
    },
    forces: () => [arrowAt(X(x1), H + th, 0, 1, len(R1), say('R1', null, hung ? 'Tension' : 'Reaction'), { z: 0.24 }), arrowAt(X(x2), H + th, 0, 1, len(R2), say('R2', null, hung ? 'Tension' : 'Reaction'), { z: 0.24 }), arrowAt(fin(v('xc')) ? X(v('xc')) : 0, H, 0, -1, len(W) * 0.75, say('W', null, 'Weight'), { z: 0.24 }), ...(M ? [arrowAt(X(x3), H, 0, -1, len(M * 9.8) * 0.75, `Weight of the ${who} ${quantityText('', M * (v('g') || 9.8), 'N').replace(/^[^\d]*/, '')}`, { z: 0.24 })] : [])],
    marks: () => (Math.abs(x2 - x1) > 0 ? [{ x: (X(x1) + X(x2)) / 2, y: 0.12, z: 0.3, label: T`${+(x2 - x1).toPrecision(3)} [m] ${'apart'}` }] : []),
  });
}

/** a rod that is not uniform, a support at each end: its weight acts where its centre of mass is */
function rodOnTwo(x) {
  const d = x.v('x') ?? x.v('d'), L = x.v('L'), A = x.v('RA') ?? x.v('R1'), B = x.v('RB') ?? x.v('R2'), as = { x1: 0, x2: L, R1: A, R2: B, M: 0, xc: d, L, W: x.v('W'), g: x.v('g') }; if (![d, L, A, B, as.W].every(fin)) return null;
  const out = beam({ ...x, v: (s) => as[s], say: (s, of, word) => quantityText({ R1: 'R_A', R2: 'R_B' }[s] || s, as[s], 'N') }); if (!out) return null;
  const k = L > 12 ? 12 / L : L < 1.2 ? 1.2 / L : 1, X = (q) => (q - L / 2) * k; out.scene.marks = () => [{ x: X(0), y: 1.42, z: 0.24, label: 'A', bare: true }, { x: X(L), y: 1.42, z: 0.24, label: 'B', bare: true }, { x: (X(0) + X(d)) / 2, y: 0.86, z: 0.34, label: `${quantityText('', d, 'm').replace(/^[^\d]*/, '')} from A`, small: true, bare: true }, { x: X(d), y: 1.12, z: 0.26, label: 'centre of mass', small: true }]; return out;
}

/* ── two that meet and go on as one ── */
function combine({ words, v }) {
  const m1 = v('m', 'A') ?? v('m1'), m2 = v('m', 'B') ?? v('m2'), u1 = v('u1'), u2 = v('u2') || 0, V = v('v'); if (![u1, V].every(fin)) return null;
  let [a, b] = byMass(words, 2, 'block'); const am = [...words.matchAll(/(\d[\d.]*)\s*(kg|g|tonnes?)\b/g)].map((m) => +m[1] * (m[2] === 'g' ? 1e-3 : /^t/.test(m[2]) ? 1000 : 1)); if (am.length === 2 && Math.abs(am[0] - m1) > 1e-6 * m1 && Math.abs(am[1] - m1) < 1e-6 * m1) [a, b] = [b, a];
  // (a ball somebody catches is a ball, caught in their hands)
  const caughtBy = (p, q0, mp, mq) => PERSON.test(p) && mq < mp / 4 && (/\bball$/.test(q0) || (/^block$/.test(q0) && /\bball\b/.test(words))) && /\bcatch\w*|caught|holds? on/.test(words); const inA = caughtBy(b, a, m2, m1), inB = caughtBy(a, b, m1, m2), kept = inA || inB; if (inA && a === 'block') a = 'ball'; if (inB && b === 'block') b = 'ball'; const side = u2 > u1 + 1e-9 ? -1 : 1;
  const bullet = /bullet|pellet|arrow|dart/.test(a), road = [a, b].some((w) => CAR.test(w) || LORRY.test(w)), wagon = (w) => /trolley|truck|wagon|carriage/.test(w) && !/shopping|supermarket/.test(words);
  const railed = !road && [a, b].every(wagon), lab = /trolley/.test(a) && railed, sz = (w) => (lab ? 0.34 : railed ? 5 : PERSON.test(w) ? 0.7 : LORRY.test(w) ? 7 : CAR.test(w) ? 4.4 : objectOf(w)?.size?.[0] || beastOf(w)?.L || (w === 'ball' ? 0.32 : 0.42)), La = sz(a), Lb = sz(b), top = lab || (bullet && !PERSON.test(b)) ? 0.92 : 0;
  const space = /\bspace\b|astronaut|spacecraft|space ?ship/.test(words) && !/\bmoon\b|\bmars\b/.test(words);
  // it is told in the same time whatever the speeds: before, the meeting, after, each at its own share of the pace
  const fast = Math.max(Math.abs(u1), Math.abs(u2), Math.abs(V)), t1 = 1.8, tMax = 4.6, room = Math.max(1.1, (La + Lb) * (road ? 1.4 : 1.7)), k = room / (fast * t1), gap = side * (kept ? 0.62 : ((La + Lb) / 2) * (PERSON.test(a) ? 0.62 : bullet ? 0.35 : 1)), up = (i) => (i ? inB : inA) ? 1.12 : 0;
  const xa = (t) => (t < t1 ? -gap + u1 * k * (t - t1) : V * k * (t - t1)) - (t < t1 ? 0 : gap), xb = (t) => (t < t1 ? u2 * k * (t - t1) : V * k * (t - t1)), hs = [a, b].map((w) => (lab ? 0.2 : railed ? 2 : PERSON.test(w) ? 1.76 : LORRY.test(w) ? 3.2 : CAR.test(w) ? 1.45 : bullet && w === a ? 0.05 : objectOf(w)?.size?.[1] || (beastOf(w)?.top || (w === 'ball' ? 0.32 : 0.405))));
  const tag = (w, m) => `${w.charAt(0).toUpperCase()}${w.slice(1)}${fin(m) ? ` · ${quantityText('', m, 'kg').replace(/^[^\d]*/, '')}` : ''}`, ends = [xa(0), xa(tMax), xb(0), xb(tMax)], pad = Math.max(La, Lb) * 0.7 + 0.3;
  return like('combine', tMax, [mover('A', a === b ? tag(a, m1) : tag(a, m1), tMax, (t) => ({ x: xa(t), y: top + up(0) }), (t) => ({ x: (t < t1 ? u1 : V), y: 0 }), { size: { lift: hs[0] / 2, r: La / 2, top: hs[0] } }), mover('B', tag(b, m2), tMax, (t) => ({ x: xb(t), y: top + up(1) }), (t) => ({ x: (t < t1 ? u2 : V), y: 0 }), { second: true, size: { lift: hs[1] / 2, r: Lb / 2, top: hs[1] } })], {
    backdrop: space ? 'hill' : top || /court|gym|dance|ballerina|ballet/.test(words) ? 'room' : 'field', mood: space ? 'moon' : 'evening', ruler: false, ...(space ? { ink: { text: '#ffffff', halo: 'rgba(8,12,24,0.85)' } } : {}), ...(top || /ballerina|dance/.test(words) ? { room: top ? { x0: Math.min(...ends) - 2, x1: Math.max(...ends) + 2 } : homeOf('gym hall', Math.min(...ends) - 1.5, Math.max(...ends) + 1.5, 3.4) } : {}),
    box: { xLo: Math.min(...ends) - pad, xHi: Math.max(...ends) + pad, yLo: top ? top - 0.12 : 0, yHi: top + Math.max(...hs) * 1.35 + (top ? 0.12 : 0.4) }, cam: { fit: true, frame: 1.12, yaw: 18, pitch: 10, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), ice = /\b(?:ice|icy|frozen|rink|ice skat\w*)\b/.test(words), mid = (Math.min(...ends) + Math.max(...ends)) / 2, W = Math.max(...ends) - Math.min(...ends) + 2 * pad;
      if (top) c.add(K.bench(mid - W / 2 - 0.5, mid + W / 2 + 0.5, top - (lab ? 0.02 : 0), 0.8)); if (lab) { const tr = K.rounded(W + 0.4, 0.02, 0.24, 0.005, K.M.satin); tr.position.set(mid, top - 0.01, 0); c.add(tr); }
      if (road) c.add(K.road(mid - 200, mid + 200, 10)); if (railed && !lab) c.add(K.rails(mid - 90, mid + 90)); if (space) { const st = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 380), M0 = new THREE.Matrix4(), rn = K.rng(23); for (let i = 0; i < 380; i++) { const s = 0.03 + 0.05 * rn(); M0.makeScale(s, s, s); M0.setPosition(mid + (rn() - 0.5) * 110, (rn() - 0.4) * 64, -34 - rn() * 14); st.setMatrixAt(i, M0); } const e = K.mesh(new THREE.SphereGeometry(11, 64, 44), K.matt(0x4a90c4, { roughness: 0.9 }), false); e.position.set(mid + 20, -14, -46); c.add(st, e); } else if (!top && !/ballerina|dance/.test(words)) c.add(K.country(mid, Math.max(24, W * 1.6), { back: road ? 14 : 15, trees: 30, seed: 7 })); if (ice && !space && !top && !road && !railed) { const disc = (rx, rz, y, m) => { const d = K.mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), m, false); d.scale.set(rx, 1, rz); d.position.set(mid, y, 0); d.receiveShadow = true; c.add(d); }; disc(W * 0.8 + 3.6, 6, 0.004, K.matt(0xf3f7fa, { roughness: 1 })); disc(W * 0.75 + 3, 5.2, 0.008, new THREE.MeshPhysicalMaterial({ color: 0x86b9d2, roughness: 0.16, clearcoat: 0.9 })); }
      const make = (w, m, i) => { if (!railed) return figureOf(c, O, w, { kg: m, second: i === 1 });
        const S = lab ? 0.34 : 5, H = lab ? 0.09 : 1.5, g = new THREE.Group(), body = K.rounded(S * 0.94, H, S * 0.5, S * 0.02, K.paint(i ? 0x2f62b0 : 0xc8402c)); body.position.y = S * 0.13 + H / 2; g.add(body); const wh = []; for (const x of [-0.3, 0.3]) for (const z of [-0.23, 0.23]) { const q = K.mesh(new THREE.CylinderGeometry(S * 0.085, S * 0.085, S * 0.04, 24).rotateX(Math.PI / 2), K.M.black); q.position.set(x * S, S * 0.085, z * S); g.add(q); wh.push(q); }
        const n = clamp(Math.round((m / Math.min(m1 || m, m2 || m)) || 1), 1, 4); for (let j = 0; j < n; j++) { const s = K.rounded(S * 0.5, S * 0.07, S * 0.3, S * 0.01, K.M.iron); s.position.y = S * 0.13 + H + S * (0.036 + 0.072 * j); g.add(s); } return { o: g, h: hs[i], L: S, roll: (d) => { for (const q of wh) q.rotation.z = -d / (S * 0.085); } }; };
      const fa = make(a, m1, 0), fb = make(b, m2, 1); if (fa.person && fb.person) recolour(fb.o, /ballerina|princess/.test(b) ? 0xe58fb2 : 0x2f62b0); for (const [f, w] of [[fa, a], [fb, b]]) if (/sumo|wrestler/.test(w)) { f.o.scale.x *= 1.3; f.o.scale.z *= 1.45; } if (bullet) fa.o.scale.multiplyScalar(0.12 / Math.max(fa.L, 0.02)); /* (a bullet twice its size, to be seen) */ c.add(fa.o, fb.o); const yb = bullet ? hs[1] / 2 : 0;
      c.live((t, done, now) => { [[fa, xa, u1, 0], [fb, xb, u2, 1]].forEach(([f, x, u, i]) => { const p = x(t), w = t < t1 ? u : V, moved = p - x(0); f.o.position.set(p, top + (i ? 0 : yb) + up(i), 0); f.spin ? f.spin(moved) : f.roll?.(moved); f.step?.(moved);
        if (f.person && kept) { f.o.rotation.y = (i ? -side : side) < 0 ? Math.PI : 0; f.live({ act: 'stand', now, pose: { sN: 1.4, sF: 1.4, eN: 0.35, eF: 0.35, lean: Math.abs(w) > 0 ? -0.08 : 0, hN: 0.22, hF: -0.14, kN: 0.24, kF: 0.16 } }); } else if (f.person) { f.o.rotation.y = (i && t < t1 && !u) || (w || (i ? -1 : 1)) < 0 ? Math.PI : 0; f.live(t > 0 && t < tMax && Math.abs(w) > 0 ? { act: space ? 'stand' : 'run', dist: Math.abs(moved) / f.h * 0.55, now, ...(t > t1 && !i ? { pose: { sN: 1.35, sF: 1.35, eN: 0.5, eF: 0.5 } } : {}) } : { act: 'stand', now }); } }); });
    },
    // before they meet each has its own velocity; after, one between them
    forces(t) {
      const y = (i) => top + up(i) + hs[i] * 0.55 + (bullet && !i ? 0.12 : 0), l = (u) => 0.35 * room * Math.abs(u) / fast + 0.12 * room, z = Math.max(0.1, 0.25 * Math.max(...hs));
      const one = (x, u, i, L0, name) => arrowAt(x + Math.sign(u) * L0 * 0.5, y(i), Math.sign(u), 0, l(u), quantityText(name, Math.abs(u), 'm s^-1'), { z, hue: 'vel' });
      if (t < t1) return [...(u1 ? [one(xa(t), u1, 0, La, 'u_1')] : []), ...(u2 ? [one(xb(t), u2, 1, Lb, 'u_2')] : [])];
      const lead = xb(t) > xa(t) === V > 0 ? 1 : 0; return V ? [one(lead ? xb(t) : xa(t), V, lead, lead ? Lb : La, 'v')] : [];
    },
  });
}

/* ── two at rest together, then thrown apart: a cannon and its shell, two skaters who push off each other ── */
function recoil(X) {
  const { words, v } = X;
  if (/\b(?:shell|firework|grenade|rocket|bomb|missile|asteroid|satellite)\b/.test(words) && /\b(?:explodes|bursts|breaks|splits) (?:into|in) two\b/.test(words)) { const a = v('m', 'A') ?? v('m1'), b = v('m', 'B') ?? v('m2'), out = bursts({ ...X, v: (s) => ({ m: a, m1: a, m2: b, M: a + b, u: 0, v1: -v('v1'), v2: v('v2') })[s] }); if (out) return out; }
  const alike = X.res?.setup === 'push_off_alike', m1 = v('m', 'A') ?? v('m1') ?? (alike ? 60 : null), m2 = v('m', 'B') ?? v('m2') ?? (alike ? 60 : null), v1 = v('v1'), v2 = v('v2'); if (![m1, m2, v1, v2].every(fin)) return null;
  if (/\b(?:submarine|torpedo|squid|octopus|jellyfish|scallop|underwater)\b/.test(words)) { const sea = firedUnderSea(X, { m1, m2, v1, v2 }); if (sea) return sea; }
  const float = /\b(rowing boat|boat|raft|canoe|kayak|dinghy|punt)\b/.exec(words)?.[1]; const small = /canoe|kayak/.test(float || '') ? float : 'punt'; if (float && /\b(?:jumps?|leaps?|steps?|dives?)\b/.test(words) && v1 > 0 && v2 > 0) return oneOff({ ...X, things: [{ is: /\b(man|woman|boy|girl|child|dog|person)\b/.exec(words)?.[1] || 'person' }], v: (s) => ({ n: 1, u: v2, V: v1 })[s] }, { hull: float === 'raft' ? null : small, names: ['v_2', 'v_1'] });
  const who = castPlain(words, { A: m1, B: m2 }); if (alike) who.names = { A: X.things?.[0]?.is, B: X.things?.[1]?.is }; if (/\bskateboard\b/.test(words) && PERSON.test(who.names.A || '')) who.names = { ...who.names, A: 'skateboarder' };
  const shot = /\b(fires?|fired|shoots?|throws?|recoils?)\b/.test(words) && m2 < m1 / 4, tc = 1.2, tMax = tc + 2.4, go = (t) => Math.max(0, t - tc);
  return who.meet({ tMax, tc, mA: m1, mB: m2, xA: (t) => -v1 * go(t), xB: (t) => v2 * go(t), velA: (t) => (t > tc ? -v1 : 0), velB: (t) => (t > tc ? v2 : 0), apart: true, shot, unsaid: alike }, who, { like: (id, tm, bodies, scene) => like('recoil', tm, bodies, scene), mover, space: /\bspace\b|astronaut|spacecraft|space ?ship/.test(words) && !/\bmoon\b/.test(words) });
}

/* ── anything else: the things stood where the sketch says, on the floor, a table, a slope, a string, in the air, in space ── */
const SPACE = /\b(space|spacecraft|spaceship|space ?probe|proton|electron|ion|charge|nucleus|alpha particle|satellite|planet|orbit|galaxy|star|asteroid|magnetic field|electric field)\b/;
function general(X) {
  const { res, words, things, v } = X, arrowsOf = (s) => (res.arrows || []).find((a) => a.sym === s), on = (t) => String(t.on || '').toLowerCase(), any = (w) => things.some((t) => on(t) === w);
  if (res.field || any('space') || SPACE.test(words)) return space(X);
  const mo = new Map((res.motion || []).map((m) => [m.of, m]));
  const slope = things.find((t) => on(t) === 'slope' && fin(+t.angle)), al = slope ? clamp(+slope.angle, 1, 75) * RAD : 0;
  // (the table, the slope, the rope and the wall are places here, not things put on themselves)
  const SET = /^(?:a |the )?(?:rough |smooth |horizontal |vertical |inclined |light |fixed )*(table|slope|plane|incline|floor|ground|wall|ceiling|string|rope|cable|road|surface|hinge|pivot|pulley)$/i, list = things.filter((t) => !SET.test(String(t.is || t.id))), stand = (list.length ? list : things).slice(0, 5);
  const aloft = stand.every((t) => on(t) === 'air') && !/\btable|floor|ground|road\b/.test(words) && /\b(sky|skydiver|parachut|balloon|helicopter|plane|rocket|drone|kite|bird|fall\w*)\b/.test(words), hung = stand.filter((t) => on(t) === 'string');
  const pulled = res.setup === 'pull' && v('theta') > 3 && v('theta') < 70 ? v('theta') * RAD : 0;
  const vehicles = stand.some((t) => CAR.test(t.is || '') || LORRY.test(t.is || '') || BIKE.test(t.is || '') || TOWED.test(t.is || '')), outdoors = aloft || vehicles || /\b(road|field|park|street|hill|ice rink|lake|river|playground|garden|mountain|beach|snow|sea)\b/.test(words) || any('water') || stand.some((t) => FLOATS.test(t.is || '')) || stand.some((t) => (beastOf(t.is)?.L || 0) > 1.25 || (objectOf(t.is, t.look)?.size?.[0] || 0) > 2.6);
  const afloat = stand.some((t) => FLOATS.test(t.is || '')), plan = afloat || any('water') && /\b(river|current|stream|still water|bank)\b/.test(words), ice = /\b(ice|skat\w*|rink)\b/.test(words) && !aloft;
  const table = any('table') && !vehicles, rope = hung.length > 0, top = table ? 0.92 : 0;
  // where each stands: in a row, a body's width between them; the hung ones under a beam
  const size = (t) => { const n = String(t.is || ''); return PERSON.test(n) ? 0.9 : LORRY.test(n) ? 7 : TOWED.test(n) || CAR.test(n) ? 4.4 : BIKE.test(n) ? 2.1 : BOAT.test(n) ? 8 : objectOf(n, t.look)?.size?.[0] || beastOf(n)?.L || 0.35; };
  const gap = Math.max(0.5, Math.max(...stand.map(size)) * 0.5), xs = []; let x = 0; for (const t of stand) { const w = size(t); xs.push(x + w / 2); x += w + gap; } const mid = (x - gap) / 2; xs.forEach((q, i) => { xs[i] = q - mid; });
  const beam = 2.35, L = clamp(v('L') || v('l') || 0.9, 0.4, 1.25), span = Math.max(1, x - gap), unit = Math.max(...stand.map(size), 0.5);
  // how each moves: its own u and a, real if it fits the place, else fitted to it
  const run = stand.map((t) => { const m = mo.get(t.id); return m && m.kind === 'line' && (m.u || m.a) ? m : null; }), T0 = Math.max(0, ...run.map((m) => (m && fin(m.for) ? m.for : 0)));
  const tMax = run.some(Boolean) ? clamp(T0 || 4, 0.8, 8) : 4, sAt = (m, t) => m.u * t + 0.5 * m.a * t * t, far = Math.max(0, ...run.map((m) => (m ? Math.abs(sAt(m, tMax)) : 0)));
  const room = vehicles ? 45 : plan ? 9 : aloft ? 5 : rope ? 0.7 : table ? 1.3 : outdoors ? 10 : 3.2, k = far > room ? room / far : far > 0 && far < 0.2 * unit ? (0.8 * unit) / far : 1;
  const place = (i, t) => {
    const m = run[i], s = m ? sAt(m, clamp(t, 0, tMax)) * k : 0, d = (m?.dir ?? 0) * RAD, T1 = stand[i];
    if (slope && on(T1) === 'slope') { const u0 = 1.1, sg = m ? Math.sign(Math.cos(d - al)) || 1 : 1, q = u0 + sg * s; return { x: (q - 1.1) * Math.cos(al), y: 0.08 + q * Math.sin(al), a: al }; }
    if (on(T1) === 'string') return { x: xs[i], y: beam - L + s * Math.sin(d) };
    if (plan) return { x: xs[i] + s * Math.cos(d), y: 0.02, z: 1 - s * Math.sin(d) };   // (a river is seen from its bank: what the sketch draws up the page goes across it)
    return { x: xs[i] + s * Math.cos(d), y: top + (aloft ? 34 : on(T1) === 'air' && !rope ? 1.1 : 0) + s * Math.sin(d) };
  };
  const hs = stand.map((t) => (PERSON.test(t.is || '') ? (YOUNG.test(t.is) ? 1.3 : 1.76) : LORRY.test(t.is || '') ? 3.2 : TOWED.test(t.is || '') ? 2.3 : CAR.test(t.is || '') ? 1.45 : BOAT.test(t.is || '') ? 2.2 : objectOf(t.is, t.look)?.size?.[1] || (beastOf(t.is)?.top || 0.297)));
  const pts = stand.flatMap((_, i) => [0, 0.5, 1].flatMap((u) => { const p = place(i, u * tMax); return [p, { x: p.x, y: p.y + hs[i] }]; })), pad = Math.max(0.7, unit * 0.9);
  const box = { xLo: Math.min(...pts.map((p) => p.x)) - pad, xHi: Math.max(...pts.map((p) => p.x)) + pad, yLo: aloft ? Math.min(...pts.map((p) => p.y)) - 1.5 : 0, yHi: Math.max(...pts.map((p) => p.y), rope ? beam : 0) + Math.max(0.5, unit * 0.35) };
  const zAt = plan ? (i) => ({ zAt: (q) => place(i, q).z }) : () => ({});
  const bodies = stand.map((t, i) => mover(t.id, stand.length > 1 ? String(t.is || t.id) : '', tMax, (q) => place(i, q), (q) => { const m = run[i]; if (!m) return { x: 0, y: 0 }; const w = (m.u + m.a * q) * k, d = (m.dir ?? 0) * RAD; return { x: w * Math.cos(d), y: w * Math.sin(d) }; }, { second: i === 1, ...zAt(i), kg: v('m', t.id), size: { lift: hs[i] / 2, r: size(t) / 2, top: hs[i] } }));
  if (pulled) { box.xHi = Math.max(box.xHi, ...[0, tMax].map((q) => place(0, q).x + 1.0 / Math.tan(pulled) + 0.9)); box.yHi = Math.max(box.yHi, 2.15); }
  const tugs = afloat && res.setup === 'two_forces'; if (tugs) { box.xHi += 13; box.yHi += 1; }
  const mid0 = (box.xLo + box.xHi) / 2, forceMax = Math.max(1e-12, ...(res.arrows || []).filter((a) => a.kind === 'force' && fin(a.value)).map((a) => Math.abs(a.value))), reach = clamp(Math.max(unit * 0.9, (box.yHi - box.yLo) * 0.22), 0.32, 4) * (tugs ? 1.7 : 1);
  return like('general', tMax, bodies, {
    backdrop: outdoors ? 'field' : 'room', mood: aloft ? 'day' : 'evening', ruler: false, box, ...(outdoors ? {} : { room: table || rope || slope || (roomKind(words) === 'living' && !/home|house|living|sofa|carpet|rug|lounge|teddy|\btoy\b|cat|dog/.test(words)) ? { x0: box.xLo - 2, x1: box.xHi + 2 } : homeOf(words, box.xLo - 0.6, box.xHi + 0.6, box.yHi + 0.6) }),
    cam: { fit: true, frame: 1.12, ...(tugs ? { flat: 'above' } : {}), yaw: 20, pitch: plan ? 22 : aloft ? 3 : 10, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX);
      if (table) c.add(K.bench(box.xLo - 0.3, box.xHi + 0.3, top, 0.8));
      if (slope) { const w = K.wedge(2.4, al / RAD, 0.7, 1); w.position.set(-1.1 * Math.cos(al), 0.08, 0); c.add(w); }
      if (vehicles) c.add(K.road(box.xLo - 200, box.xHi + 200, 10));
      if (ice) { const w = K.mesh(new THREE.PlaneGeometry(60, 26), new THREE.MeshPhysicalMaterial({ color: 0xd9e9f1, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.12 }), false); w.rotation.x = -Math.PI / 2; w.position.set(mid0, 0.012, -6); c.add(w); const bd = K.rounded(60, 1, 0.12, 0.04, K.paint(0xf4f4f0)), kick = K.rounded(60.02, 0.18, 0.14, 0.03, K.paint(0xe0b52e)); bd.position.set(mid0, 0.5, -9); kick.position.set(mid0, 0.1, -9); c.add(bd, kick); }
      if (plan) { const w = K.mesh(new THREE.PlaneGeometry(700, tugs ? 37 : 26), new THREE.MeshPhysicalMaterial({ color: 0x3d7f9e, roughness: 0.14, clearcoat: 1 }), false); w.rotation.x = -Math.PI / 2; w.position.set(0, 0.03, tugs ? -0.5 : -6); c.add(w); for (const z of [-19.4, tugs ? 18.4 : 7.4]) { const b = K.rounded(700, 0.5, 1.4, 0.2, K.matt(0x9a8560, { roughness: 1 })); b.position.set(0, 0, z); c.add(b); } }
      else if (any('water')) { const w = K.mesh(new THREE.PlaneGeometry(400, 260), new THREE.MeshPhysicalMaterial({ color: 0x3d7f9e, roughness: 0.12, metalness: 0.1, clearcoat: 1 }), false); w.rotation.x = -Math.PI / 2; w.position.set(0, 0.02, -60); c.add(w); }
      if (outdoors && !aloft) c.add(K.country(mid0, Math.max(26, span * 2.2), { back: plan ? 24 : ice ? 13 : vehicles ? 14 : 15, trees: 34, seed: 6 }));
      if (rope) { const w = box.xHi - box.xLo, b = K.rounded(w, 0.1, 0.12, 0.015, K.M.darkWood); b.position.set((box.xLo + box.xHi) / 2, beam + 0.05, 0); c.add(b); for (const s of [box.xLo + 0.08, box.xHi - 0.08]) { const l = K.rounded(0.06, beam + 0.05, 0.06, 0.01, K.M.darkWood); l.position.set(s, (beam + 0.05) / 2, 0); c.add(l); } }
      // whoever is pulling, the rope from their hand to the thing at the angle the question gives
      if (pulled) { const f = figureOf(c, O, 'person'), cd = K.cord(0.011), yh = 0.98, y0 = hs[0] * 0.55, L0 = (yh - y0) / Math.tan(pulled), x0 = size(stand[0]) / 2; c.add(f.o, cd.o); c.live((q, done, now) => { const p = place(0, q), hx = p.x + x0 + L0; f.o.position.set(hx + 0.14, 0, 0); f.live({ act: q > 0 && q < tMax ? 'run' : 'stand', dist: ((p.x - xs[0]) / f.h) * 0.6, now, pose: { sN: -0.5, sF: -0.5, eN: 0.15, eF: 0.15, lean: -0.16 } }); cd.set({ x: p.x + x0, y: y0 }, { x: hx, y: yh }); }); }
      // two tugs on their ropes, either side of the way it goes
      const f1 = arrowsOf('F1'), f2 = arrowsOf('F2');
      if (afloat && res.setup === 'two_forces' && f1 && f2) for (const a of [f1, f2]) { const d = a.angle * RAD, D = 12, b = riverBoat(THREE, { color: 0xa8322a }), h = new THREE.Group(), cd = K.cord(0.045); h.add(b.o || b); h.scale.setScalar(0.6); h.rotation.y = d; c.add(h, cd.o); c.live((q) => { const p = place(0, q), z = p.z || 0; h.position.set(p.x + 3.6 + D * Math.cos(d), 0, z - D * Math.sin(d)); cd.set({ x: p.x + 3.6, y: 0.95, z }, { x: p.x + 3.6 + (D - 2.4) * Math.cos(d), y: 0.75, z: z - (D - 2.4) * Math.sin(d) }); }); }
      stand.forEach((t, i) => {
        const f = figureOf(c, O, t.is || t.id, { kg: v('m', t.id), look: t.look }), g = new THREE.Group(); g.add(f.o); c.add(g); hs[i] = f.h;
        const spring = on(t) === 'string' && /spring/.test(words), cd = on(t) === 'string' && !spring ? K.cord(0.0045) : null; if (cd) c.add(cd.o);
        let coil = null; if (spring) { const q = []; for (let j = 0; j <= 260; j++) { const u = j / 260, a = u * TAU * 13; q.push(new THREE.Vector3(Math.cos(a) * 0.045, -u, Math.sin(a) * 0.045)); } coil = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 420, 0.006, 6), K.M.steel); coil.position.set(xs[i], beam, 0); c.add(coil); }
        c.live((q, done, now) => {
          const p = place(i, q); g.position.set(p.x, on(t) === 'string' ? p.y - f.h : p.y, p.z || 0); g.rotation.z = p.a || 0;
          if (f.person) { const w = bodies[i].vel(q).x; f.o.rotation.y = w < -0.05 ? Math.PI : 0; const falling = aloft || on(t) === 'air'; f.live(falling && aloft ? { act: 'stand', now, pose: { lean: -1.35, sN: 0.9, sF: 0.9, aN: 1.1, aF: 1.1, eN: 0.7, eF: 0.7, hN: -0.25, hF: -0.25, kN: 0.8, kF: 0.8, head: 0.7 } } : Math.abs(w) > 0.05 && q < tMax && !/skat|slid|ski/.test(words) ? { act: 'run', dist: Math.abs(p.x - xs[i]) / f.h * 0.55, now } : { act: 'stand', now }); }
          const s = p.x - xs[i]; f.spin ? f.spin(s) : f.roll?.(s); f.step?.(s); if (!f.person) f.live?.({ now });
          cd?.set({ x: xs[i], y: beam }, { x: p.x, y: p.y }); if (coil) coil.scale.y = Math.max(0.05, beam - p.y);
        });
      });
    },
    // every arrow the sketch puts on a thing, from its middle, the longest force the biggest
    forces(t) {
      const out = [];
      for (const [i, th] of stand.entries()) {
        const p = place(i, t), c = { x: p.x, y: on(th) === 'string' ? p.y - hs[i] / 2 : p.y + hs[i] / 2 };
        const mine = (res.arrows || []).filter((a) => a.of === th.id && a.angle != null), done = [];
        for (const a of mine) {
          const d = a.angle * RAD, f = a.kind === 'force', len = reach * (f ? (fin(a.value) ? 0.4 + 0.6 * Math.abs(a.value) / forceMax : 0.7) : 0.75), side = done.filter((q) => Math.abs(((q - a.angle) % 360 + 540) % 360 - 180) < 25).length * reach * 0.28; done.push(a.angle);
          const px = -Math.sin(d) * side, py = Math.cos(d) * side; out.push(arrowAt(c.x + px + Math.cos(d) * Math.min(size(th), hs[i] * 1.5) * 0.3, c.y + py + Math.sin(d) * hs[i] * 0.3, Math.cos(d), plan ? 0 : Math.sin(d), len, quantityText(a.sym, a.value, a.unit, a.say), { z: (p.z || 0) + (plan ? 0 : 0.3), dz: plan ? -Math.sin(d) : 0, hue: a.kind === 'velocity' ? 'vel' : a.kind === 'acceleration' ? 'acc' : undefined }));
        }
      }
      return out;
    },
  });
}

/* ── in space, or in a field: dark all round, the field drawn through it, the thing lit in the middle ── */
function space({ res, words, things, v }) {
  const mo = new Map((res.motion || []).map((m) => [m.of, m])), orbit = [...mo.values()].find((m) => m.kind === 'circle'), planet = things.find((t) => /planet|earth|moon|sun|star|mars|jupiter/i.test(`${t.is} ${t.id}`)), list = things.filter((t) => !/field|plate|space(?! ?(?:craft|ship|probe|station))/i.test(String(t.is))).slice(0, 4);
  const R = 1.35, tMax = 6, C = { x: 0, y: 1.9 }, small = /proton|electron|ion|charge|alpha|nucleus/.test(words);
  const place = (i, t) => {
    const m = mo.get(list[i].id), u = clamp(t, 0, tMax) / tMax;
    if (m?.kind === 'circle') { const a = -Math.PI / 2 + (m.dir || 1) * TAU * 1.5 * u; return { x: C.x + R * Math.cos(a), y: C.y + R * Math.sin(a), a: a + (m.dir || 1) * Math.PI / 2 }; }
    if (list[i] === planet && orbit) return { ...C, a: 0 };
    const row = (i - (list.length - 1) / 2) * 2.2, d = (m?.dir ?? 0) * RAD, s = m?.kind === 'line' && (m.u || m.a) ? (m.a ? (m.u ? u * 0.6 + u * u * 0.4 : u * u) : u) * 2 : 0; return { x: row + (s - (s ? 0 : 0)) * Math.cos(d) - (m?.kind === 'line' ? Math.cos(d) : 0), y: C.y + s * Math.sin(d), a: 0 };
  };
  const bodies = list.map((t, i) => mover(t.id, String(t.is || t.id), tMax, (q) => place(i, q), () => ({ x: 0, y: 0 }), { second: i === 1, noPath: !(mo.get(t.id) && mo.get(t.id).kind !== 'still'), size: { lift: 0, r: 0.25, top: 0.3 } }));
  const forceMax = Math.max(1e-300, ...(res.arrows || []).filter((a) => a.kind === 'force' && fin(a.value)).map((a) => Math.abs(a.value)));
  return like('space', tMax, bodies, {
    backdrop: 'hill', mood: 'moon', ruler: false, ink: { text: '#f3efe6', halo: 'rgba(8,11,20,0.85)' }, box: { xLo: -2.6, xHi: 2.6, yLo: 0.1, yHi: 3.7 }, cam: { fit: true, frame: 1.1, yaw: 16, pitch: 8, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX);
      // (the stars all round it: far off, and not over the ground there is none of)
      { const r = K.rng(29), st = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 420), M4 = new THREE.Matrix4(); for (let i = 0; i < 420; i++) { const k = 0.012 + 0.03 * r() ** 3; M4.makeScale(k, k, k).setPosition((r() - 0.5) * 34, (r() - 0.42) * 20, -7 - r() * 7); st.setMatrixAt(i, M4); } st.castShadow = false; if (!res.field) c.add(st); }
      if (res.field) {
        // the field: its lines right through the place, arrowheads along them; two plates for a uniform electric one
        const col = new THREE.MeshBasicMaterial({ color: res.field.kind === 'electric' ? 0xffc86b : 0x6fb7ff, transparent: true, opacity: 0.5 }), dir = { into: [0, 0, -1], out: [0, 0, 1], up: [0, 1, 0], down: [0, -1, 0], left: [-1, 0, 0], right: [1, 0, 0] }[res.field.dir] || [0, 0, -1], D = new THREE.Vector3(...dir), up = new THREE.Vector3(0, 1, 0), z = Math.abs(dir[2]) > 0;
        for (let i = -3; i <= 3; i++) for (let j = -1; j <= 1; j++) { const p = z ? [i * 0.85, C.y + j * 1.15, 0] : dir[1] ? [i * 0.85, C.y, j * 0.9 - 0.2] : [0, C.y + i * 0.5, j * 0.9 - 0.2], l = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, z ? 3 : dir[1] ? 3.2 : 5, 6), col), h = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 12), col); l.quaternion.setFromUnitVectors(up, D); h.quaternion.copy(l.quaternion); l.position.set(...p); h.position.set(p[0] + dir[0] * 0.6, p[1] + dir[1] * 0.6, p[2] + dir[2] * 1.1); c.add(l, h); }
        if (res.field.kind === 'electric' && !z) for (const s of [-1, 1]) { const pl = K.rounded(dir[1] ? 5.4 : 0.08, dir[1] ? 0.08 : 3.3, 2.4, 0.02, K.M.satin); pl.position.set(dir[1] ? 0 : s * 2.55, dir[1] ? C.y + s * 1.65 : C.y, -0.2); c.add(pl); }
      }
      list.forEach((t, i) => {
        const nm = `${t.is} ${t.id}`.toLowerCase(), big = t === planet, r = big ? (orbit ? 0.6 : 0.75) : small ? 0.17 : 0.2, colr = /electron|negative/.test(nm) ? 0x4f9dff : /proton|positive|alpha|ion|nucleus/.test(nm) ? 0xff5a4a : /sun|star/.test(nm) ? 0xffc23d : /mars/.test(nm) ? 0xc1552f : /moon/.test(nm) ? 0xb9b6ae : big ? 0x3f7fc4 : 0xffcf6b, g = new THREE.Group();
        if (/satellite|space ?station|probe/.test(nm)) g.add(O.build({ parts: [{ s: 'box', d: [0.24, 0.24, 0.24], b: 0.02, at: [0, 0, 0], m: 'gold' }, { s: 'box', d: [0.46, 0.02, 0.2], at: [0.38, 0, 0], m: 'screen', c: '#1f3f8c', mirror: 'x' }, { s: 'cone', r: 0.09, h: 0.08, at: [0, 0.17, 0], rot: [180, 0, 0], m: 'china' }] }));
        else if (PERSON.test(nm)) { const f = figureOf(c, O, t.is); f.o.position.y = -f.h / 2; g.add(f.o); } else if (objectOf(t.is) && !big) { const s = objectOf(t.is), o = O.build(s, { scale: (list.length === 1 ? 1.7 : 0.7) / Math.max(...s.size) }); o.position.y = -0.25; g.add(o); }
        else { const b = K.mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshPhysicalMaterial({ color: colr, roughness: big ? 0.8 : 0.25, clearcoat: big ? 0.1 : 1, emissive: colr, emissiveIntensity: /sun|star/.test(nm) ? 1 : big ? 0.12 : 0.35 })); g.add(b); if (big && !/sun|star|moon|mars/.test(nm)) { const land = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 1.004, 5), new THREE.MeshStandardMaterial({ color: 0x5f9a58, roughness: 1, transparent: true, opacity: 0.95 })), po = land.geometry.attributes.position; for (let j = 0; j < po.count; j += 3) { const a = po.getX(j) / r, d = po.getY(j) / r, e = po.getZ(j) / r; if (Math.sin(3.1 * a + 1) + Math.sin(4.3 * d) + Math.sin(3.7 * e + 2 * a) < 0.75) for (let z = 0; z < 3; z++) po.setXYZ(j + z, 0, 0, 0); } g.add(land); } }
        c.add(g); c.live((q2) => { const p = place(i, q2); g.position.set(p.x, p.y, 0); if (big) g.rotation.y = q2 * 0.15; });
        if (mo.get(t.id)?.kind === 'circle') { const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.006, 6, 120), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })); ring.position.set(C.x, C.y, 0); c.add(ring); }
      });
    },
    forces(t) {
      const out = [];
      list.forEach((th, i) => { const p = place(i, t), m = mo.get(th.id), turn = m?.kind === 'circle' ? (p.a || 0) : 0;
        for (const a of (res.arrows || []).filter((q) => q.of === th.id && q.angle != null)) {
          // (round a circle: the velocity along it and the force to its centre, wherever it has got to)
          const d = m?.kind === 'circle' ? (a.kind === 'velocity' ? turn : Math.atan2(C.y - p.y, C.x - p.x)) : a.angle * RAD, r = th === planet ? 0.62 : list.length === 1 && objectOf(th.is) ? (a.kind === 'force' ? 0.95 : 0.35) : 0.2, up = list.length === 1 && a.kind === 'acceleration' ? 0.62 : 0;
          out.push(arrowAt(p.x + Math.cos(d) * r, p.y + up + Math.sin(d) * r, Math.cos(d), Math.sin(d), a.kind === 'force' ? 0.4 + 0.45 * (fin(a.value) ? Math.abs(a.value) / forceMax : 0.6) : 0.7, quantityText(a.sym, a.value, a.unit, a.say), { hue: a.kind === 'velocity' ? 'vel' : a.kind === 'acceleration' ? 'acc' : undefined })); } });
      return out;
    },
  });
}
