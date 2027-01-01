// scene2d.js — a drawn scene in 2D, side on: the place and the things in it, as the app's own 2D has
// always drawn them. The sky; the course as what it is (a runway with its markings, a road, grass, a cliff
// of rock, the sea, a ramp, a wall); and every thing in the run drawn as itself — the plane pitched along
// its velocity, the car on its wheels, the person, the ball — where the engine has it at that moment.
//
// It paints only. Every position and every velocity is read from the engine's run (rule 4); the place is
// read from the compiled course and the scene's set. Labels and arrows are the studio's (js/render/studio.js).

import { skyscape, grass, tarmac, water, railBed, stone, softShadow, env, inDaylight, interior, floorboards, sandGround, rng } from './scenery.js';
import { drawFigure, phaseFor, dog, hedge, fence, tree, bush } from './figures.js';
import { CARRIER_ART } from './carriers.js';
import { VEHICLES } from './vehicles.js';
import { PROPS, drawProp } from './props.js';
import { drawFlat, flatOf } from './flat.js';
import { mayBeAnimal, sideOf } from './side.js';
import { drawBroken, drawCrash, drawPane } from './breaks2d.js';
import { objectOf } from '../scene/objects.js';
import { vantageOf } from '../scene/vantage.js';
import { fitObstacle, libraryStand, obstacleOf } from '../scene/obstacle.js';
import { carriesOn, slideParts, slopeOf, slopeParts } from '../scene/surface.js';
import { launcherOf } from '../scene/launcher.js';
import { besideOf } from '../scene/beside.js';
import { roomKind } from './homes3d.js';
import { placeOf } from './places3d.js';
import { WHO, INDOORS, OUTDOORS } from '../scene/sizes.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ── what a thing is, from its words: which drawing, and how big it really is (m) ── */
const KINDS = [
  [/\b(propell?er|prop|light aircraft|cessna|glider|microlight)\b/, 'plane', 9],
  [/\b(plane|aeroplane|airplane|jet|aircraft|airliner|jumbo|boeing|airbus)\b/, 'plane', 36],
  [/\b(helicopter|chopper)\b/, 'helicopter', 12], [/\bdrone\b/, 'drone', 0.6], [/\b(bird|eagle|pigeon|gull|seagull|hawk)\b/, 'bird', 0.5],
  [/\b(lorry|truck|hgv|tanker|van)\b/, 'lorry', 9], [/\b(bus|coach)\b/, 'bus', 12], [/\b(train|tram|locomotive|carriage)\b/, 'train', 40],
  [/\bmonster truck\b/, 'monsterTruck', 5], [/\btractor\b/, 'tractor', 4], [/\b(motor ?bike|motor ?cycle|scooter)\b/, 'motorcycle', 2.1],
  [/\b(car|taxi|jeep|suv|racing car|sports car|vehicle)\b/, 'car', 4.5], [/\b(bike|bicycle|cyclist)\b/, 'cyclist', 1.8],
  [/\b(boat|ship|ferry|speedboat|yacht|dinghy|canoe|kayak)\b/, 'speedboat', 7], [/\bjet ?ski\b/, 'jetski', 3],
  [/\bsnowboard/, 'snowboarder', 1.8], [/\b(skier|ski)\b(?! ?(?:poles?|boots?|goggles|helmet|lift|sticks?)\b)/, 'skier', 1.8], [/\bsnowmobile\b/, 'snowmobile', 3], [/\bhorse\b/, 'horse', 2.4],
  [/\b(rocket|missile|firework)\b/, 'rocket', 12], [/\b(lift|elevator)\b/, 'lift', 2.4], [/\b(hot.?air )?balloon\b/, 'balloon', 16],
  [/\bdog\b/, 'dog', 1],
  [/\b(person|man|woman|boy|girl|child|kid|runner|student|tourist|athlete|sprinter|jumper|diver|teacher|player|pilot|skydiver|parachutist|climber|he|she|someone|stuntman|gymnast)\b/, 'person', 1.8],
  [/\b(box|crate|parcel|package|fridge|piano|block|sledge|sled|trolley|cart|sack|suitcase|wardrobe|safe|load|bag)\b/, 'box', 1],
  [/\bfootball|soccer\b/, 'football', 0.22], [/\btennis\b/, 'tennisBall', 0.067], [/\bgolf\b/, 'golfBall', 0.043], [/\bbasketball\b/, 'basketball', 0.24],
  [/\bcricket\b/, 'cricketBall', 0.072], [/\brugby\b/, 'rugbyBall', 0.28], [/\bbaseball\b/, 'baseball', 0.074], [/\bvolleyball\b/, 'volleyball', 0.21],
  [/\b(phone|mobile)\b/, 'phone', 0.15], [/\bbrick\b/, 'brick', 0.22], [/\begg\b/, 'egg', 0.06], [/\b(bullet|shell|pellet)\b/, 'bullet', 0.03],
  [/\bcoconut\b/, 'coconut', 0.15], [/\bbottle\b/, 'bottle', 0.3], [/\bcan\b/, 'can', 0.12], [/\bkey\b/, 'key', 0.06], [/\bhammer\b/, 'hammer', 0.3],
  [/\bbook\b/, 'book', 0.25], [/\b(shot|shot put)\b/, 'shot', 0.12], [/\bsnowball\b/, 'snowball', 0.08], [/\bhail/, 'hailstone', 0.03],
  [/\bfrisbee\b/, 'frisbee', 0.27], [/\bdart\b/, 'dart', 0.15], [/\bjavelin|arrow\b/, 'dart', 1],
];
/* (a jet of water is water, not an aeroplane) */
const STREAM = /\b(?:water|foam|hose)[ -]?(?:jet|stream|spray)\b|\b(?:jet|stream|spray|squirt) of \w+|^(?:the )?water$/;
const asObject = (w, look) => { let spec = null; try { spec = objectOf(w, look); } catch { /* none */ } const f = spec && flatOf(spec); return f ? { kind: 'object', spec, size: Math.max(f.hi[0] - f.lo[0], f.hi[1] - f.lo[1]) } : null; };
export function kindOf(words = '', look = null) {
  if (/\b(?:party|toy|helium|birthday|water) balloon\b/i.test(words)) { const o = asObject(String(words).toLowerCase(), look); if (o) return o; }
  const w = String(words).toLowerCase();
  if (STREAM.test(w)) return { kind: 'stream', size: 0.3 };
  // (a wagon on rails, a bumper car, a pellet of paper, a clay: their own models, not a lorry, a car, a bullet, a bird)
  if (/\b(?:railway|goods|freight|coal|mine) (?:truck|wagon)$|\b(?:bumper|dodgem) ?cars?$|\bdodgem$|\bpaper pellet$|\bball of paper$|\bclay (?:pigeon|disc|target)$|\b(?:ski|chair) ?lift$/.test(w)) { const q = asObject(w.replace(/bumper ?cars?|dodgem ?cars?/, 'dodgem').replace(/(?:ski|chair) ?lift/, 'cable car'), look); if (q) return q; }
  // (a toy car is a small thing; a sofa, a kettle, a piano as itself: the same object the 3D builds, side on)
  if (/\b(toy|model)\b/.test(w)) { const q = asObject(w, look); if (q) return q; }
  // (an animal, once its model is here: the one the 3D walks about, side on)
  if (mayBeAnimal(w)) { const it = sideOf(w); if (it) return { kind: 'animal', it, size: it.long }; }
  for (const [re, kind, size] of KINDS) if (re.test(w)) return (kind === 'box' && !/\b(box|crate|block|load)\b/.test(w) && asObject(w, look)) || { kind, size };
  { const q = asObject(w, look); if (q) return q; }
  if (WHO.test(w)) return { kind: 'person', size: 1.8 };
  return { kind: 'ball', size: /\b(stone|rock|pebble)\b/.test(w) ? 0.1 : 0.22 };
}

/* ── where it is: the Moon, a room, the ice, or outdoors ── */
function whereOf(res, set) {
  const g = res?.run?.g || res?.scene?.g || 9.8, w = [res?.words || '', ...(res?.compiled?.shapes || []).map((s) => s.is || ''), ...(res?.scene?.things || []).map((x) => x.is || ''), ...set.map((s) => `${s?.kind || ''} ${s?.name || ''}`)].join(' ').toLowerCase();
  if (placeOf(w, { g }) === 'space') return 'space';
  if (/\bmoon\b|\blunar\b/.test(w) || Math.abs(g - 1.62) < 0.07) return 'moon';
  if (/\bmars\b|\bmartian\b/.test(w) || Math.abs(g - 3.7) < 0.06) return 'mars';
  const over = (res?.compiled?.shapes || []).map((s) => s.is || '').join(' ').toLowerCase();
  if (/\b(sands?|sandy|beach|dunes?|desert)\b/.test(over)) return 'sand';
  if (INDOORS.test(w) && !OUTDOORS.test(w.replace(/\b(?:toy|model)\s+\w+/g, ''))) return 'room';
  { const sl = (res?.compiled?.shapes || []).filter((s) => ['slope', 'ramp', 'hill'].includes(s.piece)); if (sl.length && !OUTDOORS.test(w) && sl.every((s) => { const q = slopeOf(s.is); return ['conveyor', 'bannister', 'table', 'glass', 'lane'].includes(q) || (['plank', 'gutter'].includes(q) && s.to && Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < 4.5); })) return 'room'; }
  if (/\bice\b(?![ -]?(?:cream|berg|cube|lolly|pack))/.test(w) && !/block of ice|ice block/.test(w)) return 'ice';
  if (/\b(snow\w*|ski(?:er|ers|ing|s)?|sledge|toboggan|avalanche)\b/.test(w)) return 'snow';
  if (/\b(beach|desert|dunes?|sahara|camel)\b/.test(w)) return 'sand';
  return 'open';
}
/** the black sky over the Moon, with the Earth in it; the rusty one of Mars */
function otherSky(g, w, h, where) {
  const moon = where !== 'mars', gr = g.createLinearGradient(0, 0, 0, h), r = rng(9); gr.addColorStop(0, moon ? '#05070d' : '#c98f63'); gr.addColorStop(1, moon ? '#141a27' : '#ecc79d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (!moon) { g.fillStyle = 'rgba(255,248,230,0.9)'; g.beginPath(); g.arc(w * 0.14, h * 0.2, 9, 0, Math.PI * 2); g.fill(); return; }
  g.fillStyle = '#ffffff'; for (let i = 0; i < 110; i++) { g.globalAlpha = 0.25 + 0.7 * r(); const s = 0.5 + r(); g.fillRect(r() * w, r() * h * 0.8, s, s); } g.globalAlpha = 1;
  const x = w * 0.14, y = h * 0.2, R = Math.min(22, h * 0.07); g.save(); g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.clip(); g.fillStyle = '#2f6fb7'; g.fillRect(x - R, y - R, 2 * R, 2 * R); g.fillStyle = '#4f9a57'; for (const [a, b, c, d] of [[-0.3, -0.2, 0.42, 0.3], [0.3, 0.35, 0.3, 0.38]]) { g.beginPath(); g.ellipse(x + a * R, y + b * R, c * R, d * R, 0.5, 0, Math.PI * 2); g.fill(); } g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.arc(x + R * 0.75, y + R * 0.2, R * 1.15, 0, Math.PI * 2); g.fill(); g.restore();
}
/** dusty ground with craters in it */
function regolith(g, x0, x1, Y, y1, where) {
  const c = where === 'moon' ? ['#b9bcc2', '#7f838b', 'rgba(60,64,74,0.35)', 'rgba(255,255,255,0.45)'] : ['#c4774a', '#86472c', 'rgba(80,34,18,0.35)', 'rgba(255,220,190,0.4)'], gr = g.createLinearGradient(0, Y, 0, y1), r = rng(21); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(x0, Y, x1 - x0, y1 - Y);
  for (let x = x0 + 20 + r() * 40; x < x1; x += 50 + r() * 70) { const R = 8 + r() * 14, y = Y + 10 + r() * Math.max(4, y1 - Y - 24); g.fillStyle = c[2]; g.beginPath(); g.ellipse(x, y, R, R * 0.3, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = c[3]; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y + 1, R, R * 0.3, 0, 0.1, Math.PI - 0.1); g.stroke(); }
}
/** what it stands on, up from the ground, its top at Y and its edge at x: a tree's branch, a table, a building's front; true if it was drawn */
/** a model side on, its own (0, 0) at (x, G): sx, sy px a metre along and up; turned to face the other way if asked */
function place(g, spec, x, G, sx, sy, { flip = false, under = false } = {}) {
  const f = flatOf(spec); if (!f) return false;
  g.save(); g.beginPath(); g.rect(-1e4, -1e4, 3e4, 1e4 + G + (under ? 60 : 0)); g.clip();
  g.translate(x, G); g.scale((flip ? -1 : 1) * (sx / sy), 1); drawFlat(g, spec, ((f.lo[0] + f.hi[0]) / 2) * sy, -f.lo[1] * sy, sy); g.restore(); return true;
}
/** what stands in the way (js/scene/obstacle.js), from (x0, G), L long and H tall in metres; false if it is only a box */
function obstacle(g, is, x0, G, L, H, k, P) {
  const o = obstacleOf(is), W = L * k, T = H * k, line = (one, len, f) => { const n = o.row === true ? Math.max(2, Math.round(L / len)) : o.row || 1; for (let i = 0; i < n; i++) f(x0 + (W * (i + 0.5)) / n, W / n, i); return true; };
  if (o.how === 'water') { water(g, x0, x0 + W, G, G + Math.max(10, Math.min(26, W * 0.2)), {}); return true; }
  if (o.how === 'hollow') { g.save(); g.fillStyle = /bunker/.test(is) ? '#e2cc94' : '#3d2f22'; g.beginPath(); g.moveTo(x0, G); g.quadraticCurveTo(x0 + W / 2, G + Math.max(16, W * 0.4), x0 + W, G); g.closePath(); g.fill(); g.restore(); return true; }
  if (o.how === 'bus') return line(null, 10, (x, w) => VEHICLES.bus.draw(g, x + w / 2 - 1, G, w - 2, P, {}));
  if (o.how === 'car' || o.how === 'lorry') return line(null, o.how === 'car' ? 4.6 : 8, (x, w) => drawFigure(g, o.how, x + w / 2 - 1, G, w - 2, P, { dir: 1, phase: 0 }));
  if (o.how === 'person') return line(null, 0.7, (x) => { const t = Math.max(26, T); drawFigure(g, 'runner', x, G, t, P, { dir: -1, still: true, phase: 0, airborne: false }); });
  if (o.how === 'creature') { const it = sideOf(o.who); if (it) return line(null, 2.4, (x) => { const w = (it.long * Math.max(20, T)) / it.top; g.save(); g.translate(x, G); g.scale(-1, 1); it.draw(g, 0, 0, w, {}); g.restore(); }); }
  if (o.how === 'tree') return line(null, 4, (x, w, i) => tree(g, x, G, Math.max(30, T), { seed: 5 + i }));
  if (o.how === 'hedge') { hedge(g, x0, x0 + Math.max(16, W), G, Math.max(14, T)); return true; }
  if (o.how === 'fence') { fence(g, x0, x0 + Math.max(8, W), G, Math.max(14, T), { gap: Math.max(8, W) }); return true; }
  if (o.how === 'vantage') { const f = Math.max(1, 22 / T), q = (T * f) / o.v.top; return place(g, o.v, x0, G, o.v.rigid ? Math.max(0.85 * k, Math.min(1.25 * k, q)) : q, q, { flip: true }); }
  if (o.how === 'object') return line(null, Math.max(0.2, (o.o.size[0] * H) / o.o.size[1]), (x, w) => { const F = fitObstacle(o.o.size, w / k, H), f = Math.max(1, 20 / T); place(g, F.turn ? endOn(o.o) : o.o, x, G, F.k * F.stretch * k * f, F.k * k * f); });
  return false;
}
/** the same thing seen end on: every part turned a quarter about the upright (kept, since the outlines are kept by it) */
const ENDS = new WeakMap();
function endOn(spec) {
  if (ENDS.has(spec)) return ENDS.get(spec);
  const f = (q) => { const [x = 0, y = 0, z = 0] = q.at || []; if (q.s === 'tube') return { ...q, at: [z, y, -x], p: q.p.map(([a, b, c]) => [c, b, -a]) }; if (q.s === 'box' && !q.rot) return { ...q, at: [z, y, -x], d: [q.d[2], q.d[1], q.d[0]] }; const r = q.rot || [0, 0, 0]; return { ...q, at: [z, y, -x], rot: [r[0], r[1] + 90, r[2]], mirror: q.mirror && q.mirror.replace(/[xz]/g, (m) => (m === 'x' ? 'z' : 'x')) }; };
  const out = { ...spec, parts: spec.parts.map((q) => { const o = f(q); if (q.mirror && !o.rot) o.mirror = q.mirror.replace(/[xz]/g, (m) => (m === 'x' ? 'z' : 'x')); return o; }) }; ENDS.set(spec, out); return out;
}
function standIn(g, what, x, Y, G, k, is = what) {
  const v = vantageOf(is, (G - Y) / k);
  if (v && !v.afloat) { const q = (G - Y) / v.top; if (q * v.top >= 8) return place(g, v, x, G, v.rigid ? Math.max(0.85 * k, Math.min(1.25 * k, q)) : q, q); }
  if (v?.afloat) { const o = objectOf(is); if (o) return place(g, o, x, Y - 2, k, k); }
  const lib = !v && libraryStand(is); if (lib && G - Y >= 8) { const f = flatOf(lib), q = (G - Y) / Math.max(0.01, f.hi[1]), w = Math.max(0.5 * k, Math.min(G - Y > 3.5 * k ? 1e9 : 2.2 * k, q)); return place(g, lib, x - f.hi[0] * w, G, w, q); }
  const H = G - Y; if (H < 8) return false; const line = 'rgba(40,28,18,0.75)';
  if (/\b(tree|branch|bough)\b/.test(what)) {
    const tx = x - Math.min(70, H * 0.3 + 16), r = rng(4), w = Math.max(7, Math.min(20, H * 0.09)); g.save(); g.lineCap = 'round'; for (const [c, e] of [[line, 3], ['#7a5a3c', 0]]) { g.strokeStyle = c; g.lineWidth = w + e; g.beginPath(); g.moveTo(tx, G); g.quadraticCurveTo(tx + 4, (G + Y) / 2, tx - 2, Y - H * 0.18); g.stroke(); g.lineWidth = w * 0.5 + e; g.beginPath(); g.moveTo(tx, Y + H * 0.14); g.quadraticCurveTo((tx + x) / 2, Y + 4, x, Y + 2 + w * 0.25); g.stroke(); g.beginPath(); g.moveTo(tx, Y + H * 0.2); g.lineTo(tx - H * 0.2 - 10, Y - 2); g.stroke(); }
    for (const [c, d] of [['#3f7a35', 0], ['#5c9a48', -4]]) { g.fillStyle = c; for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, R = Math.max(14, H * 0.17) * (0.8 + 0.4 * r()); g.beginPath(); g.arc(tx - 4 + Math.cos(a) * R * 1.25 + d, Y - H * 0.24 - 10 + Math.sin(a) * R * 0.7 + d, R * (d ? 0.7 : 1), 0, Math.PI * 2); g.fill(); } } g.restore(); return true;
  }
  if (/\b(table|desk|bench|worktop|counter|stand|stool|chair|shelf|shelves|bookcase|bookshelf|cupboard|wardrobe|fridge|bed|platform|ledge|sill|board)\b/.test(what)) {
    const L = Math.max(70, Math.min(220, H * 1.4)), t = Math.max(5, Math.min(12, H * 0.09)); g.save(); g.strokeStyle = line; g.lineWidth = 1.5;
    const plank = (a, b, c, d) => { const gr = g.createLinearGradient(0, b, 0, b + d); gr.addColorStop(0, '#d09a62'); gr.addColorStop(1, '#9a6a3c'); g.fillStyle = gr; g.fillRect(a, b, c, d); g.strokeRect(a, b, c, d); };
    if (/shelf|shelves|bookcase|bookshelf|cupboard|wardrobe|fridge/.test(what) && !/^shelf$/.test(what)) { plank(x - L * 0.6, Y, L * 0.6, H); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x - L * 0.6, Y + (H * i) / 4); g.lineTo(x, Y + (H * i) / 4); g.stroke(); } }
    else if (/shelf|ledge|sill/.test(what)) { plank(x - L * 0.7, Y, L * 0.7, t); for (const u of [0.2, 0.8]) { g.beginPath(); g.moveTo(x - L * 0.7 * u, Y + t); g.lineTo(x - L * 0.7 * u, Y + t + 14); g.stroke(); } }
    else { for (const a of [x - L + 6, x - 6 - t]) plank(a, Y + t, t, H - t); plank(x - L, Y, L, t); } g.restore(); return true;
  }
  if (/\b(building|house|flats?|tower|roof|rooftop|office|hotel|school|skyscraper|block|balcony|window|storey|castle)\b/.test(what)) { front(g, x - Math.max(90, Math.min(200, H * 0.8)), Y, Math.max(90, Math.min(200, H * 0.8)), H, k); return true; }
  return false;
}
/** the front of a building: courses of brick, rows of windows, a door */
function front(g, x, y, w, h, k) {
  g.save(); const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#c98a6c'); gr.addColorStop(1, '#a86a50'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(255,240,225,0.25)'; g.lineWidth = 1; for (let q = y + 6; q < y + h; q += 6) { g.beginPath(); g.moveTo(x, q); g.lineTo(x + w, q); g.stroke(); }
  const st = Math.max(24, Math.min(60, 3 * k)), n = Math.max(1, Math.floor((h - 8) / st)), m = Math.max(1, Math.floor(w / (st * 0.9))), sw = w / m, sh = h / n; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const door = i === n - 1 && j === Math.floor(m / 2), a = x + sw * (j + 0.28), b = y + sh * i + sh * (door ? 0.3 : 0.26), c = sw * 0.44, d = sh * (door ? 0.7 : 0.5); g.fillStyle = '#f4efe6'; g.fillRect(a - 2, b - 2, c + 4, d + (door ? 2 : 4)); g.fillStyle = door ? '#2f5145' : '#4a6a80'; g.fillRect(a, b, c, d); if (!door) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(a, b, c * 0.45, d * 0.45); } }
  g.fillStyle = '#e9e1d4'; g.fillRect(x - 3, y, w + 6, 5); g.strokeStyle = 'rgba(40,24,16,0.7)'; g.lineWidth = 1.5; g.strokeRect(x, y, w, h); g.restore();
}

/* ── the place: the ground's surface, from the set ── */
function surfaceOf(set = [], what = '') {
  const kinds = new Set((set || []).map((s) => s?.kind));
  if (/runway/.test(what) || kinds.has('runway')) return 'runway';
  if (/rail/.test(what) || kinds.has('railway')) return 'rail';
  if (/cobbl/.test(what)) return 'cobbles';
  if (/velodrome/.test(what)) return 'floor';
  if (/drive ?way|road|street|tarmac|motorway|highway|car park/.test(what) || ['road', 'street', 'highway', 'carpark', 'bridge'].some((k) => kinds.has(k))) return 'road';
  if (/snow|\bski(?!p|n|d)/.test(what) || ['ski', 'snow', 'slope'].some((k) => kinds.has(k))) return 'snow';
  if (/ice/.test(what)) return 'ice';
  if (/track/.test(what) || kinds.has('track')) return 'track';
  if (/floor|table|lab|indoor/.test(what)) return 'floor';
  return 'grass';
}

/**
 * Paint the place and everything in it at time t.
 * @param view  { X(x), Y(y), k (px per m), x0, x1 } — the studio's fit
 * @param res   the engine's result: { run, compiled, scene }
 * @param skip  the id drawn by the studio itself on top (its resolved point), or null
 */
export function paintScene(g, w, h, view, res, t, P, opts = {}) {
  // (by day, as the 3D is)
  return inDaylight(() => paint(g, w, h, view, res, t, P, opts));
}

/** the back wall of the room it is in, flat on: an aisle's shelves, a corridor's doors, a bowling alley, the racking of a store */
function backWall(g, room, w, G, k) {
  const m = Math.max(26, Math.min(90, k)), H = Math.min(G - 6, m * 2.1), cols = ['#c8372d', '#e0a42a', '#2f6fb0', '#3f8a52', '#d8703a', '#7a4a92', '#f0ede2', '#2b9aa0'];
  g.save(); g.lineWidth = 1;
  if (room === 'shop') { g.fillStyle = '#dfe2de'; g.fillRect(0, G - H, w, H); const n = 5, s = H / n, b = Math.max(7, m * 0.15); for (let i = 0; i < n; i++) { const y = G - i * s - s * 0.1; for (let x = 4, j = 0; x < w; x += b, j++) { const q = Math.floor(j / 6) + i * 3, t = s * (0.45 + ((q * 7) % 5) * 0.08); g.fillStyle = cols[(q * 5 + i) % cols.length]; g.fillRect(x, y - t, b - 1.5, t); } g.fillStyle = '#f7f7f3'; g.fillRect(0, y, w, 4); g.fillStyle = i % 2 ? '#e0a42a' : '#c8372d'; g.fillRect(0, y + 1, w, 2.5); } g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, G - H, w, H); }
  else if (room === 'corridor') { g.fillStyle = '#8fb0a7'; g.fillRect(0, G - m * 0.95, w, m * 0.95); g.fillStyle = '#b98a55'; g.fillRect(0, G - m, w, 4); for (let x = m * 0.8; x < w; x += m * 2.9) { g.fillStyle = '#f4f2ea'; g.fillRect(x - m * 0.5, G - m * 2.1, m, m * 2.1); g.fillStyle = '#b5713a'; g.fillRect(x - m * 0.43, G - m * 2.03, m * 0.86, m * 2.03); g.fillStyle = '#cfe2ea'; g.fillRect(x + m * 0.1, G - m * 1.8, m * 0.2, m * 0.7); g.fillStyle = '#d9dde0'; g.fillRect(x - m * 0.38, G - m * 1.05, m * 0.14, 3); } }
  else if (room === 'alley') { const q = g.createLinearGradient(0, 0, 0, G); q.addColorStop(0, '#2b2840'); q.addColorStop(1, '#463f5e'); g.fillStyle = q; g.fillRect(0, 0, w, G); g.fillStyle = '#ff7a4a'; g.fillRect(0, G - m * 1.9, w, 7); g.fillStyle = '#5ad0e0'; g.fillRect(0, G - m * 1.6, w, 3); }
  else if (room === 'games') { const q = g.createLinearGradient(0, 0, 0, G); q.addColorStop(0, '#6b4e40'); q.addColorStop(1, '#4a3329'); g.fillStyle = q; g.fillRect(0, 0, w, G); g.fillStyle = '#2f5a44'; g.beginPath(); g.moveTo(w * 0.3, G * 0.3); g.lineTo(w * 0.7, G * 0.3); g.lineTo(w * 0.66, G * 0.2); g.lineTo(w * 0.34, G * 0.2); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,226,160,0.13)'; g.beginPath(); g.moveTo(w * 0.31, G * 0.3); g.lineTo(w * 0.69, G * 0.3); g.lineTo(w * 0.92, G); g.lineTo(w * 0.08, G); g.closePath(); g.fill(); }
  else if (room === 'warehouse') { const n = 3, s = H / n; for (let i = 0; i < n; i++) { const y = G - i * s; let x = 6; for (let j = 0; x < w; j++) { const b = s * (0.45 + ((j * 7 + i * 5) % 4) * 0.09); g.fillStyle = (i + j) % 2 ? '#cfa878' : '#c09a68'; g.fillRect(x, y - b, b * 1.15, b); g.strokeStyle = 'rgba(90,60,30,0.35)'; g.strokeRect(x, y - b, b * 1.15, b); x += b * 1.15 + 8 + ((j * 5) % 3) * 6; } if (i) { g.fillStyle = '#e07a24'; g.fillRect(0, y, w, 5); } } g.fillStyle = '#2f5fa8'; for (let x = 10; x < w; x += m * 2.2) g.fillRect(x, G - H, 6, H); g.fillStyle = 'rgba(236,226,214,0.45)'; g.fillRect(0, G - H - 2, w, H + 2); }
  g.restore();
}
/** somebody sat on a slide or a bannister, legs out in front, leaning back: along the slope at ang (radians, down to dir) */
function seated(g, x, y, L, dir, ang) {
  const u = L / 1.8, limb = (pts, w, c) => { for (const [col, e] of [['rgba(30,20,14,0.85)', 2], [c, 0]]) { g.strokeStyle = col; g.lineWidth = w * u + e; g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a * u, -b * u)); g.stroke(); } }, dot = (a, b, R, c) => { g.fillStyle = c; g.beginPath(); g.arc(a * u, -b * u, R * u, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(30,20,14,0.85)'; g.lineWidth = 1; g.stroke(); };
  g.save(); g.translate(x, y); g.scale(dir, 1); g.rotate(ang); g.lineCap = g.lineJoin = 'round';
  limb([[-0.08, 0.42], [-0.34, 0.2]], 0.075, '#d9a98a'); limb([[0, 0.1], [0.44, 0.2], [0.84, 0.07]], 0.13, '#d9a98a'); limb([[0, 0.11], [0.4, 0.19]], 0.17, '#2d3346'); limb([[0.84, 0.09], [0.87, 0.2]], 0.1, '#23262d'); limb([[0, 0.14], [-0.1, 0.5]], 0.22, '#54789f'); limb([[-0.09, 0.52], [0.16, 0.36], [0.3, 0.46]], 0.08, '#d9a98a'); dot(-0.12, 0.8, 0.125, '#d9a98a'); g.fillStyle = '#33241b'; g.beginPath(); g.arc(-0.13 * u, -0.82 * u, 0.13 * u, Math.PI * 0.75, Math.PI * 1.95); g.fill(); g.restore();
}
/** whoever and whatever set it off, where it leaves (js/scene/launcher.js; the 3D's are js/render/launchers3d.js) */
function launcher2(g, res, t, X, Y, k) {
  const ids = Object.keys(res?.run?.bodies || {}); if (ids.length !== 1) return;
  const b = res.run.bodies[ids[0]], T = (res.scene?.things || []).find((q) => q.id === ids[0]), s0 = b.segs?.[0]; if (s0?.kind !== 'fly') return;
  const p = s0.at(s0.t0).p, v = s0.at(s0.t0).v, L = launcherOf(res.words, T?.is || ids[0], T?.launch?.by); if (!L || !v || Math.hypot(v[0], v[1]) < 1 || Math.abs(v[0]) < 1e-6 || p[1] > (L.hold === 'swing' ? 3.3 : 1.9) || (STREAM.test(String(T?.is || '').toLowerCase()) && L.kind !== 'water pistol')) return;
  const dir = v[0] < 0 ? -1 : 1, a = Math.atan2(v[1], Math.abs(v[0])), floor = L.hold === 'floor', q = floor ? Math.max(k, 62 / Math.max(L.spec.size[0], 0.2)) : Math.max(k, 30), G = Y(Math.min(0, p[1])), high = p[1] > 0.55, gone = t > s0.t0 + 1e-6, px = X(p[0]);
  const oy = floor ? Math.max(0, p[1] * k) : high ? Math.max(p[1] * k, 1.36 * q) : Math.max(p[1] * k, 0.1 * q);   // (drawn larger than life in a wide picture: what they hold is still at their shoulder)
  const limb = (pts, w, c) => { for (const [col, e] of [['rgba(30,20,14,0.85)', 2], [c, 0]]) { g.strokeStyle = col; g.lineWidth = w * q + e; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * q, -y * q)); g.stroke(); } }, SKIN = '#d9a98a', SHIRT = '#54789f', LEGS = '#2d3346', SHOE = '#23262d';
  const head = (x, y) => { g.fillStyle = SKIN; g.strokeStyle = 'rgba(30,20,14,0.85)'; g.lineWidth = 1; g.beginPath(); g.arc(x * q, -y * q, 0.125 * q, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#33241b'; g.beginPath(); g.arc((x - 0.01) * q, -(y + 0.02) * q, 0.13 * q, Math.PI * 0.75, Math.PI * 1.95); g.fill(); };
  g.save(); g.translate(px, G); g.scale(dir, 1); g.lineCap = g.lineJoin = 'round';
  const y0 = oy / q;
  if (L.hold === 'kick') { limb([[-0.55, 0.92], [-0.5, 0.48], [-0.56, 0.04]], 0.15, LEGS); limb([[-0.56, 0.04], [-0.44, 0.03]], 0.09, SHOE); const e = gone ? 0.42 : 0; limb([[-0.55, 0.92], [-0.28 + e * 0.3, 0.56], [-0.08 + e, 0.1 + e * 0.9]], 0.15, LEGS); limb([[-0.08 + e, 0.1 + e * 0.9], [0.05 + e, 0.13 + e * 1.1]], 0.09, SHOE); limb([[-0.55, 0.95], [-0.62, 1.4]], 0.24, SHIRT); limb([[-0.62, 1.38], [-0.9, 1.14]], 0.08, SKIN); limb([[-0.62, 1.38], [-0.3, 1.2]], 0.08, SKIN); head(-0.6, 1.66); g.restore(); return; }
  if (L.hold === 'swing' && p[1] > 1.75) {
    const o = objectOf(L.name), hand = gone ? [0.1, 1.0] : [-0.12, 2.02], S = [-0.34, 1.38];
    limb([[-0.36, 0.92], [-0.24, 0.48], [-0.28, 0.04]], 0.15, LEGS); limb([[-0.36, 0.92], [-0.52, 0.48], [-0.64, 0.05]], 0.15, LEGS); limb([[-0.28, 0.04], [-0.16, 0.03]], 0.09, SHOE); limb([[-0.64, 0.05], [-0.52, 0.03]], 0.09, SHOE); limb([[-0.36, 0.95], S], 0.24, SHIRT); head(-0.3, 1.64);
    if (o) { g.save(); g.translate(hand[0] * q, -hand[1] * q); g.rotate(gone ? 1.9 : 0.3); drawFlat(g, o, 0, 0.06 * q, q); g.restore(); }
    limb([S, [(S[0] + hand[0]) / 2 - 0.02, (S[1] + hand[1]) / 2], hand], 0.085, SKIN); g.restore(); return;
  }
  if (L.hold === 'swing') {
    const o = objectOf(L.name), len = o ? Math.max(...o.size) : 0.95, low = y0 < 0.5, hx = -0.32, hy = low ? Math.min(0.92, y0 + len * 0.86) : y0 + 0.1, S = [-0.5, Math.max(1.36, hy + 0.3) > 1.36 ? 1.36 : 1.36], to = gone ? [0.02, 1.75] : [hx, hy];
    limb([[-0.5, 0.9], [-0.38, 0.48], [-0.42, 0.04]], 0.15, LEGS); limb([[-0.5, 0.9], [-0.66, 0.48], [-0.72, 0.04]], 0.15, LEGS); limb([[-0.42, 0.04], [-0.3, 0.03]], 0.09, SHOE); limb([[-0.72, 0.04], [-0.6, 0.03]], 0.09, SHOE); limb([[-0.5, 0.93], S], 0.24, SHIRT); head(-0.47, 1.62);
    const ang = gone ? 2.4 : Math.atan2(-hx, hy - y0); g.save(); g.translate(to[0] * q, -to[1] * q); g.rotate(-ang);
    if (o) { const f = flatOf(o), up = /racket|table/.test(L.name) ? -1 : 1; g.save(); if (up < 0) g.scale(1, -1); if (o.size[0] > o.size[1]) { g.rotate(Math.PI / 2); drawFlat(g, o, len * 0.45 * q, (f.hi[1] - f.lo[1]) * q / 2, q); } else drawFlat(g, o, 0, up < 0 ? 0.06 * q : (len - 0.1) * q, q); g.restore(); } else { limb([[0, 0.05], [0, -0.92]], 0.02, '#b8bec6'); limb([[-0.02, -0.92], [0.09, -0.92]], 0.05, '#4a4e56'); }
    g.restore(); limb([[S[0], S[1] - 0.04], [(S[0] + to[0]) / 2 - 0.03, (S[1] + to[1]) / 2 - 0.06], to], 0.085, SKIN); g.restore(); return;
  }
  const at = (s, n = 0) => [Math.cos(a) * s - Math.sin(a) * n, y0 + Math.sin(a) * s + Math.cos(a) * n], reach = Math.min(0.42, L.spec.size[0] * 0.5), flat = !high && a < 0.75 && /rifle|crossbow|tube|pistol/.test(L.kind);
  if (!floor) {
    let S;
    if (flat) { S = [-0.3, 0.26]; limb([[-0.95, 0.13], [-1.72, 0.07]], 0.15, LEGS); limb([[-1.72, 0.07], [-1.8, 0.16]], 0.09, SHOE); limb([[-0.95, 0.14], S], 0.23, SHIRT); head(-0.1, 0.42); }
    else if (high) { S = [-0.4, 1.36]; limb([[-0.42, 0.92], [-0.28, 0.48], [-0.24, 0.04]], 0.15, LEGS); limb([[-0.42, 0.92], [-0.52, 0.48], [-0.62, 0.04]], 0.15, LEGS); limb([[-0.24, 0.04], [-0.12, 0.03]], 0.09, SHOE); limb([[-0.62, 0.04], [-0.5, 0.03]], 0.09, SHOE); limb([[-0.42, 0.94], S], 0.24, SHIRT); head(-0.34, 1.64); }
    else { S = [-0.26, 0.72]; limb([[-0.62, 0.34], [-0.2, 0.42], [-0.24, 0.04]], 0.15, LEGS); limb([[-0.62, 0.34], [-0.42, 0.06], [-0.78, 0.05]], 0.15, LEGS); limb([[-0.24, 0.04], [-0.12, 0.03]], 0.09, SHOE); limb([[-0.62, 0.38], S], 0.23, SHIRT); head(-0.14, 0.98); }
    for (const to of [at(L.kind === 'sling' ? 0.42 : L.kind === 'bow' ? 0.64 : reach), at(-0.02)]) limb([S, [(S[0] + to[0]) / 2, (S[1] + to[1]) / 2 - 0.05], to], 0.08, SKIN);
  }
  // the thing itself, along the way it sets off (its own (0, 0) where what it fires starts)
  const upright = (o) => (L.spec.side ? { ...o, ...(o.p ? { p: o.p.map(([x, y, z]) => [x, z, y]) } : {}), rot: o.p ? o.rot : [0, 0, 0] } : o);   // (a bow is held up in this view, so its limbs are seen)
  const spec = { size: L.spec.size, parts: [...L.spec.parts, ...(L.spec.up || []), ...((gone ? L.spec.loose : L.spec.drawn) || [])].map(upright) };
  const memo = MADE2.get(L.spec) || MADE2.set(L.spec, {}).get(L.spec), it = (memo[gone ? 1 : 0] ||= spec), f = flatOf(it);
  if (L.spec.foot && L.kind !== 'mortar') limb([[at(L.spec.size[0] * 0.4)[0], 0.02], at(L.spec.size[0] * 0.4, -0.04)], L.spec.size[0] * 0.14, '#a87a4e'); else if (L.kind === 'mortar') limb([at(0.62), [at(0.62)[0] + 0.3, 0.02]], 0.03, '#8d949c');
  if (f) { g.save(); g.translate(0, -y0 * q); if (L.kind !== 'seat') g.rotate(L.spec.level ? -0.06 : -a); drawFlat(g, it, ((f.lo[0] + f.hi[0]) / 2) * q, -f.lo[1] * q, q); g.restore(); }
  g.restore();
}
const MADE2 = new WeakMap();

/** a snooker table side on: the green of its bed, its rail, its turned legs, the floor it is on */
function snookerBed(g, a, b, y, y1, k) {
  const q = Math.max(9, Math.min(20, k * 0.1)); g.fillStyle = '#6b2f2c'; g.fillRect(a, y, b - a, y1 - y); g.fillStyle = '#5a2c1a'; for (let x = Math.ceil(a / 170) * 170 + 40; x < b; x += 170) g.fillRect(x, y + q, 16, y1 - y); g.fillRect(a, y + 4, b - a, q * 1.6); g.fillStyle = '#7a4128'; g.fillRect(a, y + 4, b - a, 3); g.fillStyle = '#23915b'; g.fillRect(a, y, b - a, 5);
}
/* (what a slope is made of, kept: its outline is found once) */
const MADE = new Map();
const slopeSpec = (s) => {
  if (!s?.to || !['slope', 'ramp'].includes(s.piece)) return null; const L = Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]), deg = (Math.atan2(Math.abs(s.to[1] - s.from[1]), Math.abs(s.to[0] - s.from[0])) * 180) / Math.PI, key = `${s.is}|${L.toFixed(3)}|${deg.toFixed(2)}`;
  if (!MADE.has(key)) { if (MADE.size > 60) MADE.clear(); const o = { L, deg, wide: 0.4 }; MADE.set(key, slopeParts(s.is, o) || slideParts(s.is, o)); } return MADE.get(key);
};

function paint(g, w, h, view, res, t, P, { tMax = Infinity, broken = null } = {}) {
  const { X, Y, k } = view, E = env();
  const surfaces = (res?.compiled?.world?.surfaces || []).filter((u) => [u.x1, u.y1, u.x2, u.y2].every(fin));
  const set = res?.scene?.set || [];
  // the sky, to the ground's highest point; the ground fills below it
  const where = whereOf(res, set);
  if (where === 'moon' || where === 'mars' || where === 'space') otherSky(g, w, h, where);
  else if (where === 'room') { const y0 = Math.max(...surfaces.filter((u) => !u.behind && Math.abs(u.x2 - u.x1) > 1e-6 && Math.abs(u.x1) < 1e5).map((u) => Y(Math.min(u.y1, u.y2))), h * 0.5); interior(g, 0, 0, w, Math.min(h, y0)); }
  else skyscape(g, 0, 0, w, h, { seed: 5 });
  const room = where === 'room' ? roomKind([res?.words || '', ...(res?.compiled?.shapes || []).map((s) => s.is || '')].join(' ')) : null, floorY = Y(Math.min(0, ...surfaces.filter((u) => !u.behind && Math.abs(u.x1) < 1e5).flatMap((u) => [u.y1, u.y2])));
  if (room) backWall(g, room, w, floorY, k);
  const xa = X.inv ? X.inv(-20) : -Infinity, xb = X.inv ? X.inv(w + 20) : Infinity;
  // (the land goes on past the course's first and last pieces, to the panel's edges: level, as it was)
  const shapes = res?.compiled?.shapes || [];
  const shapeOf = (u) => shapes.find((q) => q.id === String(u.id || '').split('.')[0].replace(/~$/, '')), pieceOf = (u) => shapeOf(u)?.piece, sayOf = (u) => `${u.what || ''} ${shapeOf(u)?.is || ''}`.toLowerCase();
  // (stood on a table, a branch, a roof: that, on the ground there, and no cliff)
  const lowest = Math.min(...surfaces.filter((u) => !u.behind && Math.abs(u.x2 - u.x1) > 1e-6).flatMap((u) => [u.y1, u.y2])), stands = [];
  // (a wall's or a box's own faces are drawn with it, not as land)
  const real = surfaces.filter((u) => !u.behind && pieceOf(u) !== 'box');
  // (the ground goes on under a wall or a box: the same as the ground before it)
  for (const q of shapes) if (q.piece === 'box' && q.from && fin(q.length)) {
    const before = real.find((u) => Math.abs(Math.max(u.x1, u.x2) - q.from[0]) < 1e-6 && Math.abs(u.y2 - u.y1) < 1e-9);
    real.push({ ...(before || {}), id: `${before?.id || 'ground'}~`, x1: q.from[0] - 0.01, y1: q.from[1], x2: q.from[0] + q.length + 0.01, y2: q.from[1], water: false });
  }
  // (and from the foot of what it is thrown off to the wall or the box: nothing is missing there but a word for it)
  { const flat = real.filter((u) => Math.abs(u.x2 - u.x1) > 1e-6).map((u) => [Math.min(u.x1, u.x2), Math.max(u.x1, u.x2), u]).sort((a, b) => a[0] - b[0]); let end = flat[0]?.[1];
    for (const [a, b, u] of flat.slice(1)) { if (a > end + 0.02 && u.id?.endsWith('~') && !shapes.some((q) => q.piece === 'gap' || (q.piece === 'water' && q.from?.[0] < a && q.from?.[0] >= end - 1e-6))) real.push({ ...u, id: 'ground~', x1: end, x2: a, y1: u.y1, y2: u.y1, water: false }); end = Math.max(end, b); } }
  const left = real.reduce((a, u) => (!a || Math.min(u.x1, u.x2) < Math.min(a.x1, a.x2) ? u : a), null);
  const right = real.reduce((a, u) => (!a || Math.max(u.x1, u.x2) > Math.max(a.x1, a.x2) ? u : a), null);
  const ext = [];
  if (left && Math.min(left.x1, left.x2) > xa) { const y = left.x1 <= left.x2 ? left.y1 : left.y2, x = Math.min(left.x1, left.x2); ext.push({ ...left, x1: xa - 50, y1: y, x2: x, y2: y }); }
  if (right && Math.max(right.x1, right.x2) < xb) { const y = right.x1 <= right.x2 ? right.y2 : right.y1, x = Math.max(right.x1, right.x2); ext.push({ ...right, x1: x, y1: y, x2: xb + 50, y2: y }); }
  // (down a plank, a conveyor, a bannister, a slide: that, standing on the level its foot is on, and no bank of earth)
  const made = [];
  for (const q of shapes) { const spec = carriesOn(q, shapes) ? null : slopeSpec(q); if (!spec) continue; const up = q.to[1] > q.from[1], foot = up ? q.from : q.to, topX = up ? q.to[0] : q.from[0]; made.push({ q, spec, up, foot });
    for (const u of [...real, ...ext]) if (shapeOf(u) === q || (up ? Math.min(u.x1, u.x2) >= topX - 1e-6 : Math.max(u.x1, u.x2) <= topX + 1e-6) && Math.abs(Math.max(u.y1, u.y2) - Math.max(q.from[1], q.to[1])) < 1e-6 && ext.includes(u)) { const i = real.indexOf(u), v = { ...u, y1: foot[1], y2: foot[1], id: '~', what: spec.kind === 'dune' ? 'sand' : '' }; if (i >= 0) real[i] = v; else ext[ext.indexOf(u)] = v; } }
  // (at the foot of a slipway, the water)
  for (const m of made) if (m.spec.kind === 'slipway') for (const L of [real, ext]) L.forEach((u, i) => { if ((m.up ? Math.max(u.x1, u.x2) <= m.foot[0] + 1e-6 : Math.min(u.x1, u.x2) >= m.foot[0] - 1e-6)) L[i] = { ...u, water: true }; });
  const vis = [...real, ...ext].filter((u) => Math.max(u.x1, u.x2) >= xa && Math.min(u.x1, u.x2) <= xb);
  const at = (u, x) => u.y1 + ((u.y2 - u.y1) * (x - u.x1)) / ((u.x2 - u.x1) || 1);
  // the land: each stretch down to the bottom of the panel — rock under a drop, earth under the rest
  for (const u of vis) {
    if (u.water || where === 'space') continue;
    const ua = Math.max(Math.min(u.x1, u.x2), xa), ub = Math.min(Math.max(u.x1, u.x2), xb);
    if (Math.abs(u.x2 - u.x1) < 1e-9) continue;   // (a sheer face: drawn with what it is the face of)
    const pa = X(ua), pb = X(ub); let ya = Y(at(u, ua)), yb = Y(at(u, ub));
    if (['cliff', 'drop'].includes(pieceOf(u)) && u.y1 - lowest > 1e-6) { const what = sayOf(u); if (vantageOf(shapeOf(u)?.is) || libraryStand(shapeOf(u)?.is) || /\b(tree|branch|bough|table|desk|bench|worktop|counter|stand|stool|chair|shelf|shelves|bookcase|bookshelf|cupboard|wardrobe|fridge|bed|building|house|flats?|tower|roof|rooftop|office|hotel|school|skyscraper|balcony|window|storey|castle)\b/.test(what) && !/cliff/.test(shapeOf(u)?.is || '')) { if (!u.id?.endsWith('+')) { if (!stands.some((q) => q.y === u.y1)) stands.push({ what, is: shapeOf(u)?.is, x: X(Math.max(u.x1, u.x2)), y: u.y1, Y: ya }); else { const q = stands.find((z) => z.y === u.y1); q.x = Math.max(q.x, X(Math.min(Math.max(u.x1, u.x2), xb))); } } ya = yb = Y(lowest); } }
    g.save(); g.beginPath(); g.moveTo(pa, ya); g.lineTo(pb, yb); g.lineTo(pb, h + 2); g.lineTo(pa, h + 2); g.closePath(); g.clip();
    const top = Math.min(ya, yb);
    const high = ['cliff', 'drop'].includes(pieceOf(u)) && top < Y(lowest) - 1;   // (a cliff's top, a tower's, a roof's: rock beneath it)
    if (where === 'moon' || where === 'mars') regolith(g, pa, pb, top, h + 2, where);
    else if (room === 'games' && !high) snookerBed(g, pa, pb, top, h + 2, k);
    else if (where === 'room' && !high) floorboards(g, pa, pb, top, h + 2, {});
    else if (where === 'sand' && !high) sandGround(g, pa, pb, top, h + 2, {});
    else if (high) stone(g, pa, top, pb - pa, h - top + 2, { seed: 23, course: 14 });
    else {
      const earth = g.createLinearGradient(0, top, 0, h);
      earth.addColorStop(0, E.night ? '#3d3628' : '#8a6f4d'); earth.addColorStop(1, E.night ? '#221d15' : '#5a4632');
      g.fillStyle = earth; g.fillRect(pa, top, pb - pa, h - top + 2);
    }
    g.restore();
    // its surface: a strip along the top, as it is
    if (['moon', 'mars', 'room', 'sand'].includes(where) && !high) continue;
    const kind2 = where === 'ice' ? 'ice' : where === 'snow' ? 'snow' : surfaceOf(set, sayOf(u));
    g.save(); g.translate(pa, ya); g.rotate(Math.atan2(yb - ya, pb - pa));
    const L = Math.hypot(pb - pa, yb - ya);
    if (kind2 === 'cobbles') { g.fillStyle = '#6f6c68'; g.fillRect(0, -1, L, 13); const q = rng(12); for (let row = 0; row < 2; row++) for (let x = row * 5; x < L; x += 11) { const v = 128 + q() * 40; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.beginPath(); g.ellipse(x + 5, 2.5 + row * 6, 5, 2.8, 0, 0, Math.PI * 2); g.fill(); } }
    else if (kind2 === 'runway' || kind2 === 'road') {
      tarmac(g, 0, L, 0, { depth: 14 });
      g.fillStyle = 'rgba(255,255,255,0.9)';
      const dash = kind2 === 'runway' ? 30 : 18, gap = kind2 === 'runway' ? 20 : 14;
      for (let x = ((-X(0)) % (dash + gap) + dash + gap) % (dash + gap); x < L; x += dash + gap) g.fillRect(x, 5, dash, 2.5);
    } else if (kind2 === 'rail') railBed(g, 0, L, 0, {});
    else if (kind2 === 'snow' || kind2 === 'ice') { g.fillStyle = kind2 === 'ice' ? '#d8eef8' : '#f4f7fb'; g.fillRect(0, -1, L, 9); g.fillStyle = 'rgba(120,150,180,0.35)'; g.fillRect(0, 7, L, 2); }
    else if (kind2 === 'track') { g.fillStyle = '#b5452f'; g.fillRect(0, -1, L, 10); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(0, 3, L, 1.5); }
    else if (kind2 === 'floor') { g.fillStyle = '#b98b5a'; g.fillRect(0, -1, L, 9); }
    else grass(g, 0, L, 0, 12, {});
    g.restore();
  }
  for (const m of made) place(g, m.spec, X(m.foot[0]), Y(m.foot[1]), k, k, { flip: !m.up, under: ['slipway', 'slide'].includes(m.spec.kind) });
  // (a loading ramp leans on the back of its lorry)
  for (const m of made) if (m.spec.stand) { const v = vantageOf(m.spec.stand), top = m.up ? m.q.to : m.q.from, q = ((top[1] - m.foot[1]) * k) / v.top; place(g, v, X(top[0]), Y(m.foot[1]), k, q, { flip: m.up }); }
  for (const q of stands) standIn(g, q.what, Math.min(q.x, w + 40), q.Y, Y(lowest), k, q.is);
  // the sheer faces: a cliff's rock, a wall's
  for (const u of vis) {
    if (stands.length) break;
    if (u.water || Math.abs(u.x2 - u.x1) > 1e-9) continue;
    const yt = Math.max(u.y1, u.y2), yb = Math.min(u.y1, u.y2), px = X(u.x1);
    g.fillStyle = E.night ? 'rgba(0,0,0,0.25)' : 'rgba(40,30,20,0.25)'; g.fillRect(px - 2, Y(yt), 4, Y(yb) - Y(yt));
  }
  // the water: the sea, a river, a pool — to the bottom of the panel
  for (const u of vis) {
    if (!u.water) continue;
    const ua = Math.max(Math.min(u.x1, u.x2), xa), ub = Math.min(Math.max(u.x1, u.x2), xb);
    water(g, X(ua), X(ub), Y(at(u, ua)), h + 2, { phase: t * 0.8 });
  }
  // what stands on the course: a wall, a box, a building (as rock or brick)
  for (const s of res?.compiled?.shapes || []) {
    if (s.piece !== 'box' || !fin(s.height) || !fin(s.length)) continue;
    const x0 = s.from[0], y0 = s.from[1];
    if (obstacleOf(s.is).how === 'building' && s.height * k > 40) { front(g, X(x0), Y(y0 + s.height), Math.max(X(x0 + s.length) - X(x0), Math.min(170, s.height * k * 0.7)), s.height * k, k); continue; }
    if (obstacle(g, String(s.is || ''), X(x0), Y(y0), s.length, s.height, k, P)) continue;
    // brick, course on course, never too small to see
    const bw = Math.max(12, X(x0 + s.length) - X(x0)), bh = Math.max(26, Y(y0) - Y(y0 + s.height)), bx = X(x0), by = Y(y0) - bh;
    g.save(); g.fillStyle = E.night ? '#7a4535' : '#a5573f'; g.fillRect(bx, by, bw, bh);
    g.strokeStyle = E.night ? 'rgba(20,12,10,0.55)' : 'rgba(235,220,200,0.7)'; g.lineWidth = 1;
    const c = Math.max(4, Math.min(9, bh / 6));
    for (let y = by + c, r = 0; y < by + bh; y += c, r++) { g.beginPath(); g.moveTo(bx, y); g.lineTo(bx + bw, y); g.stroke(); for (let x = bx + (r % 2 ? c : c * 2); x < bx + bw; x += c * 2.2) { g.beginPath(); g.moveTo(x, y - c); g.lineTo(x, y); g.stroke(); } }
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.5; g.strokeRect(bx, by, bw, bh); g.restore();
  }
  launcher2(g, res, t, X, Y, k);
  for (const q of broken?.panes || []) drawPane(g, q, t, X, Y, k);
  // every thing, where the engine has it now
  const things = new Map((res?.scene?.things || []).map((x) => [x.id, x]));
  const bodies = res?.run?.bodies || {};
  // (the big ones first, so a ball in a car's window is drawn over the car)
  const facing = FACING.get(bodies) || new Map(); FACING.set(bodies, facing);
  const said = String(res?.words || '').toLowerCase(), named = (id) => { const is = String(things.get(id)?.is || id); if (/^(?:crossbow )?bolt$/i.test(is) && /crossbow/.test(said)) return 'arrow'; return /broom/.test(said) && /witch|wizard|warlock|sorcer/i.test(is) ? 'witch' : is; };
  const order = Object.keys(bodies).map((id) => ({ id, ...kindOf(named(id), things.get(id)?.look), board: /skateboard/.test(`${id} ${named(id)} ${Object.keys(bodies).length === 1 ? said : ''}`.toLowerCase()) })).sort((a, b) => b.size - a.size);
  // (a train alone is as long as it reads best; two a long way apart on one line are short enough to be seen to be apart)
  const trainMin = (() => { const x = order.filter((o) => o.kind === 'train').map((o) => { try { return bodies[o.id].at(0).p[0]; } catch { return null; } }).filter(fin); return x.length > 1 ? clamp(Math.abs(x[0] - x[1]) * k * 0.3, 44, 120) : 120; })();
  // (two that collide touch when they do, and do not pass through each other: js/scene/beside.js — by the lengths they are drawn)
  const long = (o) => { const f = o.kind === 'object' && o.spec ? flatOf(o.spec) : null; return f ? (f.hi[0] - f.lo[0]) * (clamp(o.size * k, 30, 420) / o.size) : ['car', 'lorry', 'motorcycle', 'cyclist'].includes(o.kind) || VEHICLES[o.kind] ? clamp(o.size * k, 48, 500) : o.kind === 'animal' ? clamp(o.size * k, 34, 420) : o.kind === 'person' ? clamp(o.size * k, 44, 300) * 0.4 : o.kind === 'train' ? (trainMin < 120 ? clamp(o.size * k, trainMin, 500) : null) : clamp(o.size * k, 14, 300); };
  const beside = order.length > 1 ? besideOf(res?.run, (id) => { const o = order.find((q) => q.id === id), L = o && long(o); return L == null ? null : L / 2 / k; }) : {};
  // (as in 3D: a vehicle that stops short of something has its front at the engine's point, and one something comes off the back of has its tail there)
  const endsOf = (id) => { try { return [bodies[id].at(0).p, bodies[id].at(tMax).p]; } catch { return null; } };
  for (const o of order) if (order.length > 1 && beside[o.id] == null && (VEHICLES[o.kind] || ['car', 'lorry', 'motorcycle', 'cyclist'].includes(o.kind) || (o.kind === 'train' && trainMin < 120))) {
    const [a, z] = endsOf(o.id) || [], go = a && z ? z[0] - a[0] : 0, dir = Math.sign(go); if (!dir || Math.abs(go) < 0.2) continue; const half = long(o) / 2 / k, rest = order.filter((q) => q.id !== o.id).map((q) => [...(endsOf(q.id) || []), long(q) / 2 / k]).filter((e) => e[0] && e[1]);
    if (rest.some(([p, q]) => Math.abs(q[0] - p[0]) < 1e-6 && Math.abs(p[1] - a[1]) < 0.5 && (p[0] - z[0]) * dir > 0.05)) beside[o.id] = -half * dir;
    else if (/\b(?:off|from|out of) (?:the|its|his|her) (?:back|rear|tailgate)\b|\bback of (?:a|the)\b/.test(said) && rest.some(([p]) => Math.abs(p[0] - a[0]) < 0.05)) beside[o.id] = (half + (rest.find(([p]) => Math.abs(p[0] - a[0]) < 0.05)[2] || 0)) * dir;
  }
  for (const q of broken?.panes || []) { const o = order.find((x) => x.id === q.by); if (o && beside[o.id] == null && (VEHICLES[o.kind] || ['car', 'lorry', 'motorcycle', 'cyclist', 'train'].includes(o.kind))) beside[o.id] = (-Math.sign(q.v) * long(o)) / 2 / k; }   // (its front is what meets the wall)
  // (two coming towards each other meet front to front, and do not run into one another: as in 3D)
  if (order.length === 2 && order.every((o) => beside[o.id] == null && long(o) && (['car', 'lorry', 'motorcycle', 'cyclist', 'train'].includes(o.kind) || VEHICLES[o.kind]))) {
    const e = order.map((o) => ({ id: o.id, h: long(o) / 2 / k, a: endsOf(o.id)?.[0], v: (() => { try { return bodies[o.id].at(0).v[0]; } catch { return 0; } })() })).filter((q) => q.a).sort((p, q) => p.a[0] - q.a[0]);
    if (e.length === 2 && e[0].v > 0 && e[1].v < 0 && Math.abs(e[0].a[1] - e[1].a[1]) < 0.5) { beside[e[0].id] = -e[0].h; beside[e[1].id] = e[1].h; }
  }
  for (const o of order) {
    const cart = /\b(?:and|with|pulling|drawing|towing) (?:an? |its |the )?(?:\w+ )?(?:cart|carriage|wagon|trap)\b/i.test(named(o.id)) && ['horse', 'animal'].includes(o.kind) ? objectOf('cart') : null;
    const blow = o.kind === 'person' ? null : broken?.blows[o.id];
    if (blow && t > blow.t + 1e-6) { const f = flatOf(blow.spec), L = Math.max(f.hi[0] - f.lo[0], f.hi[1] - f.lo[1]); drawBroken(g, blow.spec, blow, t - blow.t, X, Y, clamp((o.kind === 'object' ? L : Math.max(o.size, L)) * k, 30, 300) / L, k); continue; }
    let s; try { s = bodies[o.id].at(Math.min(t, broken?.crash ? broken.crash.t : Infinity, broken?.panes.length ? Math.max(tMax, broken.goes(o.id)) : tMax)); } catch { s = null; }
    if (s?.p && beside[o.id]) s = { ...s, p: [s.p[0] + beside[o.id], ...s.p.slice(1)] };
    if (!s?.p || !s.p.every(fin)) continue;
    const seg = (bodies[o.id].segs || []).find((q) => t >= q.t0 - 1e-9 && t < q.t1 + 1e-9);
    if (o.kind === 'stream') { streamIn(g, bodies[o.id], Math.min(t, tMax), X, Y, k); continue; }
    if (cart) { const d = Math.sign(s.v?.[0] || 0) || facing.get(o.id)?.dir || 1, q = Math.max(k, 24 / cart.size[1]); place(g, cart, X(s.p[0]) - d * (cart.size[0] * 0.5 + 0.15) * q, Y(s.p[1]), q, q, { flip: d < 0 }); }
    if (o.kind === 'person' && made.some((m) => ['slide', 'bannister'].includes(m.spec.kind) && s.p[0] >= Math.min(m.q.from[0], m.q.to[0]) - 1e-6 && s.p[0] <= Math.max(m.q.from[0], m.q.to[0]) + 1e-6)) { const m = made[0], d = Math.sign(m.foot[0] - (m.up ? m.q.to : m.q.from)[0]); seated(g, X(s.p[0]), Y(s.p[1]), Math.max(38, o.size * k), d, Math.atan2(Math.abs(m.q.to[1] - m.q.from[1]), Math.abs(m.q.to[0] - m.q.from[0]))); continue; }
    drawThing(g, { ...o, flying: seg?.kind === 'fly', stands: vis.some((u) => s.p[0] >= Math.min(u.x1, u.x2) - 1e-6 && s.p[0] <= Math.max(u.x1, u.x2) + 1e-6 && Math.abs(at(u, s.p[0]) - s.p[1]) < 0.05) }, s, X, Y, k, P, things.get(o.id), t, facing, trainMin);
  }
  if (broken?.crash) drawCrash(g, broken.crash, t, X, Y, k);
}

/** water from a hose: every drop follows the one path, so the stream is that path, as far as the first has got */
function streamIn(g, body, t, X, Y, k) {
  const f = (body.segs || []).find((q) => q.kind === 'fly'); if (!f) return;
  const t1 = Math.min(t, f.t1), N = 60, P = []; for (let i = 0; i <= N; i++) { const q = body.at(f.t0 + ((t1 - f.t0) * i) / N); if (q?.p?.every(fin)) P.push([X(q.p[0]), Y(q.p[1])]); }
  if (P.length < 2) return; const w = clamp(0.35 * k, 5, 16);
  g.save(); g.lineCap = 'round'; for (const [c, m] of [['rgba(70,150,210,0.55)', 1], ['rgba(190,228,246,0.9)', 0.5]]) for (let i = 1; i < P.length; i++) { g.strokeStyle = c; g.lineWidth = w * m * (0.55 + (0.75 * i) / N); g.beginPath(); g.moveTo(...P[i - 1]); g.lineTo(...P[i]); g.stroke(); }
  g.restore();
}

// (the way each was last facing, so a thing that stops keeps its heading — per scene, per thing)
const FACING = new WeakMap();

function drawThing(g, o, s, X, Y, k, P, thing, t, facing, trainMin = 120) {
  const px = X(s.p[0]), py = Y(s.p[1]);
  const vx = s.v?.[0] ?? 0, vy = s.v?.[1] ?? 0, sp = Math.hypot(vx, vy);
  const was = facing.get(o.id) || { dir: 1, ang: o.kind === 'rocket' ? Math.PI / 2 : 0 };   // (a rocket on its pad stands up)
  const turns = ['animal', 'person', 'dog', 'bird', 'horse', 'cyclist', 'ball'].includes(o.kind) || PROPS[o.kind];
  const dir = Math.abs(vx) > 0.05 && (turns || !facing.has(o.id)) ? Math.sign(vx) : was.dir;
  // its pitch: along its velocity when moving (a plane climbing, a car down a ramp), else as it was
  const ang = sp > 0.3 ? Math.atan2(vy * dir * Math.sign(vx || dir), Math.abs(vx)) : was.ang;
  facing.set(o.id, { dir, ang });
  const gone = Math.abs(s.p[0]) * k;
  // drawn to scale where it can be, never too small to see
  const size = (min, max = 600) => clamp(o.size * k, min, max);
  const { kind } = o;
  // (upright whatever it does: a person, a lift, a balloon; the rest pitched along the way they go)
  const upright = (['object', 'animal'].includes(kind) && (o.flying || Math.abs(vx) < 0.05)) || ['person', 'dog', 'lift', 'balloon', 'helicopter'].includes(kind);
  g.save(); g.translate(px, py); if (!upright) g.rotate(-ang * dir); g.scale(dir, 1);
  if (kind === 'plane' || kind === 'helicopter' || kind === 'drone' || kind === 'bird') {
    const L = size(kind === 'plane' ? 70 : kind === 'helicopter' ? 60 : 30, 360);
    CARRIER_ART[kind](g, 0, 0, L, P, { phase: t * 1.3 });
  } else if (VEHICLES[kind]) {
    const L = size(48, 400);
    VEHICLES[kind].draw(g, L / 2, 0, L, P, { phase: phaseFor('car', L, gone), airborne: s.p[1] > 0.05 && Math.abs(vy) > 0.05 });
  } else if (['car', 'lorry', 'train', 'cyclist', 'motorcycle'].includes(kind)) {
    const L = size(kind === 'train' ? trainMin : 48, 500);
    drawFigure(g, kind, L / 2, 0, L, P, { dir: 1, phase: phaseFor(kind, L, gone), brake: false, airborne: s.p[1] > 0.05 && Math.abs(vy) > 0.05 });
  } else if (kind === 'person' || kind === 'dog') {
    const L = size(kind === 'dog' ? 22 : 44, 300);
    if (kind === 'dog') dog(g, 0, 0, L, P, { dir: 1, phase: gone * 0.05, still: sp < 0.2 });
    else if (o.board) { const S = objectOf('skateboard'), f = flatOf(S), k2 = (L * 0.62) / (f.hi[0] - f.lo[0]); g.rotate(-ang); drawFlat(g, S, 0, 0, k2); drawFigure(g, 'runner', 0, -(f.hi[1] - f.lo[1]) * k2, L, P, { dir: 1, still: true, phase: 0, airborne: false }); }
    else drawFigure(g, 'runner', 0, 0, L, P, { dir: 1, still: sp < 0.2, phase: phaseFor('runner', L, gone * 0.35), airborne: Math.abs(vy) > 0.05 });
  } else if (kind === 'animal') {
    const L = size(34, 420); if (o.stands) softShadow(g, 0, 1, L * 0.45, 5, 0.7);
    o.it.draw(g, 0, 0, L, { swing: sp > 0.2 && o.stands && !o.board ? (gone / k) * 2.6 / Math.max(0.15, o.it.top * 0.45) : 0 });
  } else if (kind === 'object') {
    const k2 = clamp(o.size * k, 30, 420) / o.size; if (o.stands) softShadow(g, 0, 1, (o.spec ? flatOf(o.spec).hi[0] - flatOf(o.spec).lo[0] : o.size) * k2 * 0.5, 4, 0.6);
    drawFlat(g, o.spec, 0, 0, k2);
  } else if (kind === 'box') {
    const L = size(22, 200), H = L * 0.8;
    softShadow(g, 0, 1, L * 0.55, L * 0.08, 0.7);
    g.fillStyle = '#b07a45'; g.strokeStyle = '#6b4523'; g.lineWidth = 2;
    g.fillRect(-L / 2, -H, L, H); g.strokeRect(-L / 2, -H, L, H);
    g.beginPath(); g.moveTo(-L / 2, -H); g.lineTo(L / 2, 0); g.moveTo(-L / 2, 0); g.lineTo(L / 2, -H); g.stroke();
  } else if (kind === 'rocket') {
    const L = size(46, 300), R = L * 0.13;
    g.fillStyle = '#e9ecef'; g.strokeStyle = '#4b5563'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(L * 0.5, 0); g.quadraticCurveTo(L * 0.32, -R, L * 0.2, -R); g.lineTo(-L * 0.5, -R); g.lineTo(-L * 0.5, R); g.lineTo(L * 0.2, R); g.quadraticCurveTo(L * 0.32, R, L * 0.5, 0); g.fill(); g.stroke();
    g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(-L * 0.3, -R); g.lineTo(-L * 0.5, -R * 2.1); g.lineTo(-L * 0.5, -R); g.fill(); g.beginPath(); g.moveTo(-L * 0.3, R); g.lineTo(-L * 0.5, R * 2.1); g.lineTo(-L * 0.5, R); g.fill();
    if (sp > 0.2) { const fl = g.createLinearGradient(-L * 0.5, 0, -L * 0.95, 0); fl.addColorStop(0, 'rgba(255,200,80,0.95)'); fl.addColorStop(1, 'rgba(255,90,30,0)'); g.fillStyle = fl; g.beginPath(); g.moveTo(-L * 0.5, -R * 0.8); g.lineTo(-L * (0.85 + 0.08 * Math.sin(t * 40)), 0); g.lineTo(-L * 0.5, R * 0.8); g.fill(); }
  } else if (kind === 'lift') {
    const L = size(34, 200), H = L * 1.1;
    g.strokeStyle = '#6b7280'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -H); g.lineTo(0, -H - 2000); g.stroke();
    g.fillStyle = '#cbd5e1'; g.strokeStyle = '#475569'; g.fillRect(-L / 2, -H, L, H); g.strokeRect(-L / 2, -H, L, H);
    g.fillStyle = '#94a3b8'; g.fillRect(-1, -H, 2, H);
  } else if (kind === 'balloon') {
    const R = size(40, 260) / 2;
    g.fillStyle = '#8b5a2b'; g.fillRect(-R * 0.22, -R * 0.35, R * 0.44, R * 0.35);
    g.strokeStyle = '#5b4636'; g.lineWidth = 1; g.beginPath(); g.moveTo(-R * 0.22, -R * 0.35); g.lineTo(-R * 0.5, -R * 1.2); g.moveTo(R * 0.22, -R * 0.35); g.lineTo(R * 0.5, -R * 1.2); g.stroke();
    const bg = g.createRadialGradient(-R * 0.3, -R * 2.1, R * 0.2, 0, -R * 1.9, R); bg.addColorStop(0, '#ffcf6e'); bg.addColorStop(1, '#d9480f');
    g.fillStyle = bg; g.beginPath(); g.ellipse(0, -R * 1.9, R * 0.85, R, 0, 0, Math.PI * 2); g.fill();
  } else {
    // something small and thrown: as itself if the app has it, else a ball — never smaller than can be seen
    const R = clamp(o.size * k / 2, 7, 60);
    if (PROPS[kind]) drawProp(g, kind, 0, 0, R, t * 6);
    else { const bg = g.createRadialGradient(-R * 0.35, -R * 0.35, R * 0.1, 0, 0, R); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, P.ball || '#d0d4da'); g.fillStyle = bg; g.strokeStyle = P.ink || '#222'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill(); g.stroke(); }
  }
  g.restore();
}
