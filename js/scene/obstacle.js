// obstacle.js — what stands in the way: the thing a ball has to clear, hits, or lands on (the course's `box`), by its name.
// Its height is the question's, and its length along the motion as near as the thing allows; js/render/course3d.js builds it.
// obstacleOf(is) → { how, ... }: 'water' | 'bus' | 'lorry' | 'car' | 'fence' | 'hedge' | 'wall' | 'table' | 'tree' | 'person' |
// 'creature' | 'building' | 'vantage' (js/scene/vantage.js, turned to face what comes) | 'object' (a spec) | 'box'

import { box, ball, cyl, tube, slab, cone, all, cos, sin, FACE, ALONG } from './objects-third.js';
import { objectOf } from './objects.js';
import { vantageOf } from './vantage.js';
import { isPerson } from './people.js';
import { animalFor } from '../render/models3d/animals.js';

/* what only ever stands in the way: across it (z), its middle at x = 0 */
const torusAt = (R, r, y, c) => ({ s: 'torus', R, r, at: [0, y, 0], rot: [90, 0, 0], m: 'gloss', c });
const THINGS = {
  hurdle: { size: [0.7, 1.07, 1.2], parts: [box(0.03, 0.09, 1.2, 0, 1.025, 0, 'white'), ...all(3, (i) => box(0.034, 0.092, 0.2, 0, 1.025, -0.4 + i * 0.4, 'black')), box(0.035, 1, 0.035, 0, 0.5, 0.52, 'steel', undefined, { mirror: 'z' }), box(0.66, 0.035, 0.035, -0.3, 0.02, 0.52, 'steel', undefined, { mirror: 'z' })] },
  bar: { size: [0.5, 2, 4.2], parts: [cyl(0.018, 4, 0, 1.98, 0, 'gloss', '#e8c22c', FACE), ...all(4, (i) => cyl(0.0185, 0.4, 0, 1.98, -1.5 + i, 'gloss', '#c8262a', FACE)), box(0.05, 2.3, 0.05, 0, 1.15, 2.06, 'steel', undefined, { mirror: 'z' }), box(0.6, 0.05, 0.4, 0, 0.03, 2.1, 'steel', undefined, { mirror: 'z' }), box(2.6, 0.6, 4, 1.8, 0.3, 0, 'cloth', '#2f6fc4', { b: 0.08 })] },
  posts: { size: [0.3, 3, 5.6], parts: [cyl(0.07, 5.6, 0, 2.95, 0, 'white', undefined, FACE), cyl(0.08, 9, 0, 4.5, 2.8, 'white', undefined, { mirror: 'z' }), cyl(0.2, 1.7, 0, 0.85, 2.8, 'cloth', '#2f6fc4', { mirror: 'z' })] },
  bush: { size: [1.7, 1.5, 1.9], parts: all(22, (i) => ball(0.8, 0.72, 0.8, 0.46 * cos(i * 137) * (1 - (i % 3) * 0.14), 0.36 + (i % 4) * 0.25, 0.56 * sin(i * 137) * (1 - (i % 3) * 0.14), 'leaf', ['#4f8a34', '#5f9c3e', '#447a2c'][i % 3])) },
  line: { size: [0.1, 2, 7], parts: [cyl(0.05, 2, 0, 1, 3.4, 'steel', undefined, { mirror: 'z' }), cyl(0.008, 6.8, 0, 1.96, 0, 'white', undefined, FACE), ...all(5, (i) => box(0.03, 0.7 + (i % 2) * 0.3, 0.7, 0, 1.6 - (i % 2) * 0.15, -2.4 + i * 1.2, 'cloth', ['#d8504a', '#f2f2ee', '#3f7fc0', '#e8c22c', '#58a06a'][i]))] },
  wire: { size: [0.1, 2, 14], parts: [cyl(0.09, 2.1, 0, 1.05, 6, 'wood', '#7a5c40', { mirror: 'z' }), cyl(0.012, 12, 0, 1.99, 0, 'iron', undefined, FACE)] },
  pole: { size: [0.16, 3, 0.16], parts: [cyl(0.08, 3, 0, 1.5, 0, 'white'), ...all(3, (i) => cyl(0.081, 0.4, 0, 0.5 + i * 0.9, 0, 'gloss', '#c8262a'))] },
  net: { size: [0.12, 2.43, 9.6], parts: [cyl(0.05, 2.5, 0, 1.25, 4.75, 'steel', undefined, { mirror: 'z' }), box(0.02, 0.09, 9.4, 0, 2.38, 0, 'white'), box(0.02, 0.05, 9.4, 0, 1.45, 0, 'white'), ...all(40, (i) => box(0.008, 0.9, 0.012, 0, 1.92, -4.6 + i * 0.236, 'black')), ...all(8, (i) => box(0.008, 0.012, 9.4, 0, 1.54 + i * 0.1, 0, 'black'))] },
  bonfire: { size: [1.9, 1.8, 1.9], parts: [...all(10, (i) => tube([[0.9 * cos(i * 36), 0, 0.9 * sin(i * 36)], [0.12 * cos(i * 36), 1.2, 0.12 * sin(i * 36)]], 0.06, 'bark')), ...all(7, (i) => cone(0.3 - i * 0.02, 0.9 + (i % 3) * 0.26, 0.24 * cos(i * 51), 0.75 + (i % 3) * 0.14, 0.24 * sin(i * 51), 'light', ['#ff8a1c', '#ffc23a', '#ff5a1c'][i % 3]))] },
  bricks: { size: [1.6, 1, 1.4], parts: all(5, (j) => all(5 - j, (i) => box(0.3, 0.19, 1.3 - j * 0.12, (i - (4 - j) / 2) * 0.31, 0.1 + j * 0.2, 0, 'brick', i % 2 ? '#b4583c' : '#a34c34', { b: 0.02 }))) },
  target: { size: [0.3, 1.8, 1.4], parts: [...all(5, (i) => cyl(0.62 - i * 0.12, 0.1 + i * 0.01, -0.02, 1.16, 0, 'gloss', ['#f4f4f0', '#22252a', '#2f8fd0', '#d8322c', '#f2c52c'][i], ALONG)), tube([[0.02, 1.6, 0], [0, 0, 0.6]], 0.03, 'wood'), tube([[0.02, 1.6, 0], [0, 0, -0.6]], 0.03, 'wood'), tube([[0.04, 1.5, 0], [0.6, 0, 0]], 0.03, 'wood')] },
};
THINGS['bucket of water'] = { size: [0.34, 0.36, 0.34], parts: [{ s: 'lathe', p: [[0, 0.01], [0.12, 0.01], [0.165, 0.33], [0.175, 0.33], [0.175, 0.36], [0.155, 0.36], [0.112, 0.03], [0, 0.03]], m: 'metal', c: '#9aa3ab' }, cyl(0.152, 0.01, 0, 0.3, 0, 'glass', '#5fb4dc'), tube([[-0.17, 0.33, 0], [-0.2, 0.22, 0.12], [0, 0.16, 0.2], [0.2, 0.22, 0.12], [0.17, 0.33, 0]], 0.006, 'steel')] };
THINGS['paddling pool'] = { size: [2.4, 0.42, 2.4], parts: [...all(3, (i) => torusAt(1.08, 0.085, 0.085 + i * 0.13, ['#2f8fd0', '#f2c52c', '#e0523c'][i])), cyl(1.05, 0.03, 0, 0.3, 0, 'glass', '#6cc4ea'), cyl(1.06, 0.02, 0, 0.02, 0, 'gloss', '#bfe6f5'), ball(0.24, 0.2, 0.2, 0.4, 0.38, 0.3, 'gloss', '#f7d02c'), ball(0.14, 0.13, 0.13, 0.5, 0.51, 0.3, 'gloss', '#f7d02c'), cone(0.03, 0.07, 0.6, 0.5, 0.3, 'gloss', '#f08a1c', { rot: [0, 0, -90] })] };
THINGS['safety net'] = { size: [6, 2, 5], parts: [cyl(0.05, 2, 2.95, 1, 2.45, 'steel', undefined, { mirror: 'xz' }), tube([[-2.95, 1.96, 2.45], [2.95, 1.96, 2.45]], 0.03, 'steel', undefined, { mirror: 'z' }), tube([[2.95, 1.96, -2.45], [2.95, 1.96, 2.45]], 0.03, 'steel', undefined, { mirror: 'x' }), ...all(19, (i) => { const z = -2.4 + i * 0.267, d = 0.35 * (1 - (z / 2.45) ** 2); return tube(all(7, (j) => { const u = -1 + j / 3; return [u * 2.95, 1.94 - d * (1 - u * u), z]; }), 0.011, 'white'); }), ...all(23, (i) => { const x = -2.9 + i * 0.264, d = 0.35 * (1 - (x / 2.95) ** 2); return tube(all(7, (j) => { const u = -1 + j / 3; return [x, 1.94 - d * (1 - u * u), u * 2.45]; }), 0.011, 'white'); })] };
THINGS['bouncy castle'] = { size: [4.6, 3.4, 4.6], parts: [box(4.6, 0.6, 4.6, 0, 0.3, 0, 'gloss', '#e8402c', { b: 0.25 }), ...all(6, (i) => ({ s: 'cyl', r: 0.3, h: 4, at: [-1.75 + i * 0.7, 0.52, 0], rot: [90, 0, 0], m: 'gloss', c: i % 2 ? '#f7c92c' : '#ef8a2c' })), box(4, 1.5, 0.4, 0, 1.3, -2, 'gloss', '#2f8fd0', { b: 0.18 }), box(0.4, 1.5, 4, 2.02, 1.3, 0, 'gloss', '#2f8fd0', { b: 0.18 }), cyl(0.42, 2.4, 2, 1.5, 2, 'gloss', '#f7c92c', { mirror: 'xz' }), { s: 'cone', r: 0.52, h: 0.8, at: [2, 3.05, 2], m: 'gloss', c: '#e8402c', mirror: 'xz' }] };
THINGS['crash mat'] = { size: [3, 0.5, 2.4], parts: [box(3, 0.42, 2.4, 0, 0.21, 0, 'cloth', '#2f6fc4', { b: 0.07 }), box(3.02, 0.08, 2.42, 0, 0.46, 0, 'cloth', '#3d86dd', { b: 0.03 }), ...all(3, (i) => box(0.05, 0.02, 2.36, -0.9 + i * 0.9, 0.5, 0, 'cloth', '#2558a0')), box(0.3, 0.05, 0.02, 0.8, 0.24, 1.21, 'white'), box(0.3, 0.05, 0.02, -0.8, 0.24, 1.21, 'white')] };
THINGS.mattress = { size: [2, 0.3, 1.5], parts: [box(2, 0.26, 1.5, 0, 0.13, 0, 'cloth', '#eef0f4', { b: 0.06 }), box(2.01, 0.03, 1.51, 0, 0.13, 0, 'cloth', '#7f9cc4'), ...all(15, (i) => ball(0.05, 0.02, 0.05, -0.8 + (i % 5) * 0.4, 0.262, -0.5 + Math.floor(i / 5) * 0.5, 'cloth', '#b9c4d6'))] };
THINGS['low raft'] = { size: [2.6, 0.34, 1.9], parts: [cyl(0.13, 2.6, 0, 0.13, -0.78, 'bark', '#8a6238', { ...ALONG, row: { n: 7, step: [0, 0, 0.26] } }), ...[-0.85, 0, 0.85].map((x) => cyl(0.045, 1.9, x, 0.29, 0, 'wood', undefined, FACE)), ...[-0.85, 0.85].map((x) => tube([[x, 0.3, -0.8], [x + 0.06, 0.34, 0], [x, 0.3, 0.8]], 0.02, 'cloth', '#d8c8a0'))] };
const NAMED = [
  [/\b(?:crash|gym|landing|safety|foam) (?:mat|pad)\b/, 'crash mat'], [/\bmattress\b/, 'mattress'], [/\braft\b/, 'low raft'],
  [/\bbuckets? (?:full )?of water\b|\bwater bucket\b/, 'bucket of water'], [/\b(?:paddling|inflatable|splash) pool\b/, 'paddling pool'], [/\bsafety net\b|\bcatch(?:ing)? net\b/, 'safety net'], [/\bbouncy castle\b/, 'bouncy castle'],
  [/\b(?:volleyball|badminton|tennis|table tennis|ping[- ]pong|sports) net\b|^net$/, 'net'], [/\bhurdles?\b/, 'hurdle'], [/\b(?:high[- ]jump|pole[- ]vault|limbo)\b|^(?:the )?bar$/, 'bar'], [/\b(?:rugby|american football|field goal) (?:goal ?)?(?:posts?|bar|crossbar)\b|\brugby goal\b/, 'posts'], [/\b(?:bush|shrub|gorse|bramble|thicket|flower ?bed)(?:es|s)?\b/, 'bush'],
  [/\b(?:washing|clothes) line\b/, 'line'], [/\b(?:wire|cable|trip ?wire|rope|string)\b/, 'wire'], [/\b(?:pole|post|stake|marker)s?\b(?! ?box| office)/, 'pole'], [/\b(?:bon|camp|open )?fire\b(?! ?(?:engine|truck|station|hydrant|place|escape))/, 'bonfire'], [/\bbricks\b/, 'bricks'], [/\btarget\b/, 'target'],
];
const WATER = /\b(?:river|stream|brook|lake|pond|canal|moat|puddle|water|creek|swimming pool|pool)\b(?! (?:table|tower|tank|bottle|butt|cue|ball))/, HOLLOW = /\b(?:ditch|trench|ravine|pit|hole|bunker|gully)\b/;
const COUNT = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };

/** anything the library has can be stood on, at any height (a fridge, an elephant), but not the land itself: its spec, or null */
export const libraryStand = (is) => (/\b(?:ice(?:berg)?|glacier|ledge|edge|bank|rocks?|boulders?|stones?|ground|moon|mars|crater|tree|branch|table|desk|shelf|stool|chair|bed)\b/.test(String(is || '').toLowerCase()) ? null : objectOf(is));

/** what the box of a course is, and how many of it in a line (a row of parked cars) */
export function obstacleOf(name) {
  const is = String(name || 'box').toLowerCase().replace(/^(?:the|a|an) /, '').trim();
  const many = /\b(?:row|line|stack|pile|set) of\b/.test(is) || /^(?:\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) /.test(is), n0 = /^(\d+|\w+) /.exec(is)?.[1], count = COUNT[n0] || (+n0 > 0 ? Math.min(20, +n0) : null);
  const row = many && /\b(?:row|line) of\b/.test(is) || count ? { row: count || true } : {}, w = is.replace(/^(?:row|line) of /, '').replace(/^(?:\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) /, '');
  const one = w.replace(/\b(\w+?)(?:(?<=ss|x|ch|sh|bus)es|(?<!s|u)s)$/, '$1');
  if (/^(?:box|crate|container|shipping container|block|obstacle|barrier)$/.test(one) && one !== 'crate') return { how: 'box', ...row };
  if (WATER.test(w) && !/\b(?:bucket|glass|bowl|bath|tub|cup|tank|barrel|paddling|inflatable|splash)\b/.test(w)) return { how: 'water' };
  if (HOLLOW.test(w)) return { how: 'hollow' };
  if (/\b(?:police|racing|sports|toy|parked|stationary|family)? ?(?:car|taxi|jeep)s?$/.test(w) && !/cable|roller|dodgem|bumper|toy/.test(w)) return { how: 'car', ...row };
  if (/\b(?:bus(?:es)?|coach(?:es)?|minibus(?:es)?)$/.test(w)) return { how: 'bus', ...row };
  if (/\b(?:lorry|lorries|trucks?|vans?)$/.test(w) && !/fire|ice.?cream|monster/.test(w)) return { how: 'lorry', ...row };
  if (/\bhedges?(?:row)?\b/.test(w)) return { how: 'hedge' };
  if (/\bfenc(?:e|ing)\b|\brailings?\b|\bboundary\b|\bpalisade\b/.test(w)) return { how: 'fence' };
  if (/\bwalls?\b/.test(w) && !/castle|city|fortress|town/.test(w)) return { how: 'wall' };
  if (/\btree ?house\b/.test(w)) return { how: 'vantage', v: vantageOf(w) };
  if (/\b(?:trees?|oak|pine|beech|elm|willow|sycamore)$/.test(w) && !/christmas|palm|coconut/.test(w)) return { how: 'tree', ...row };
  if (/\b(?:table|desk|bench)$/.test(w) && !/snooker|pool|table tennis|ping|picnic|park/.test(w)) return { how: 'table' };
  if (/\bhorse\b/.test(w) && /vault|pommel/.test(w)) return { how: 'vantage', v: vantageOf(w) };
  const own = NAMED.find(([re]) => re.test(w)); if (own && !/lamp|flag|goal ?post/.test(w)) return { how: 'object', o: THINGS[own[1]], ...row };
  if (isPerson(one) || /^(?:man|woman|boy|girl|person|child|player|opponent|defender|goalkeeper|goalie|keeper|friend|people|men|crowd|spectator)$/.test(one)) return { how: 'person', who: one, ...row };
  if (animalFor(one)) return { how: 'creature', who: one, ...row };
  const v = vantageOf(w); if (v && !v.afloat && v.parts.length) return { how: 'vantage', v };
  if (/\b(?:building|house|flats?|office|skyscraper|hotel|school|castle|church|tower|barn|garage|shed|cottage|bungalow|hospital|factory|warehouse|shop|lighthouse|windmill|chimney|silo|block of flats|roof|cathedral|temple|mosque)s?\b/.test(w) && !(objectOf(one) && /shed|toy|model/.test(w))) return { how: 'building' };
  const o = objectOf(w) || objectOf(one); if (o?.parts) return { how: 'object', o, ...row };
  return { how: 'box' };
}
/** a thing turned so that its length lies along the motion, or across it: whichever is nearer the length the course has */
export function fitObstacle(size, L, H) {
  const k = H / size[1], a = size[0] * k, b = size[2] * k, turn = Math.abs(Math.log(b / L)) < Math.abs(Math.log(a / L)) - 0.05;
  const len = turn ? b : a, s = Math.max(0.62, Math.min(1.6, L / len)); return { k, turn, stretch: s, len: len * s };
}
