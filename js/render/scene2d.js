// scene2d.js — a drawn scene in 2D, side on: the place and the things in it, as the app's own 2D has
// always drawn them. The sky; the course as what it is (a runway with its markings, a road, grass, a cliff
// of rock, the sea, a ramp, a wall); and every thing in the run drawn as itself — the plane pitched along
// its velocity, the car on its wheels, the person, the ball — where the engine has it at that moment.
//
// It paints only. Every position and every velocity is read from the engine's run (rule 4); the place is
// read from the compiled course and the scene's set. Labels and arrows are the studio's (js/render/studio.js).

import { skyscape, grass, tarmac, water, railBed, stone, softShadow, env, inDaylight } from './scenery.js';
import { drawFigure, phaseFor, dog } from './figures.js';
import { CARRIER_ART } from './carriers.js';
import { VEHICLES } from './vehicles.js';
import { PROPS, drawProp } from './props.js';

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
  [/\bsnowboard/, 'snowboarder', 1.8], [/\b(skier|ski)\b/, 'skier', 1.8], [/\bsnowmobile\b/, 'snowmobile', 3], [/\bhorse\b/, 'horse', 2.4],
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
export function kindOf(words = '') {
  const w = String(words).toLowerCase();
  for (const [re, kind, size] of KINDS) if (re.test(w)) return { kind, size };
  return { kind: 'ball', size: /\b(stone|rock|pebble)\b/.test(w) ? 0.1 : 0.22 };
}

/* ── the place: the ground's surface, from the set ── */
function surfaceOf(set = [], what = '') {
  const kinds = new Set((set || []).map((s) => s?.kind));
  if (/runway/.test(what) || kinds.has('runway')) return 'runway';
  if (/rail/.test(what) || kinds.has('railway')) return 'rail';
  if (/road|street|tarmac|motorway|highway|car park/.test(what) || ['road', 'street', 'highway', 'carpark', 'bridge'].some((k) => kinds.has(k))) return 'road';
  if (/snow|ski/.test(what) || ['ski', 'snow', 'slope'].some((k) => kinds.has(k))) return 'snow';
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

function paint(g, w, h, view, res, t, P, { tMax = Infinity } = {}) {
  const { X, Y, k } = view, E = env();
  const surfaces = (res?.compiled?.world?.surfaces || []).filter((u) => [u.x1, u.y1, u.x2, u.y2].every(fin));
  const set = res?.scene?.set || [];
  // the sky, to the ground's highest point; the ground fills below it
  skyscape(g, 0, 0, w, h, { seed: 5 });
  const xa = X.inv ? X.inv(-20) : -Infinity, xb = X.inv ? X.inv(w + 20) : Infinity;
  // (the land goes on past the course's first and last pieces, to the panel's edges: level, as it was)
  const shapes = res?.compiled?.shapes || [];
  const pieceOf = (u) => shapes.find((q) => q.id === String(u.id || '').split('.')[0])?.piece;
  // (a wall's or a box's own faces are drawn with it, not as land)
  const real = surfaces.filter((u) => !u.behind && pieceOf(u) !== 'box');
  // (the ground goes on under a wall or a box: the same as the ground before it)
  for (const q of shapes) if (q.piece === 'box' && q.from && fin(q.length)) {
    const before = real.find((u) => Math.abs(Math.max(u.x1, u.x2) - q.from[0]) < 1e-6 && Math.abs(u.y2 - u.y1) < 1e-9);
    real.push({ ...(before || {}), id: `${before?.id || 'ground'}~`, x1: q.from[0] - 0.01, y1: q.from[1], x2: q.from[0] + q.length + 0.01, y2: q.from[1], water: false });
  }
  const left = real.reduce((a, u) => (!a || Math.min(u.x1, u.x2) < Math.min(a.x1, a.x2) ? u : a), null);
  const right = real.reduce((a, u) => (!a || Math.max(u.x1, u.x2) > Math.max(a.x1, a.x2) ? u : a), null);
  const ext = [];
  if (left && Math.min(left.x1, left.x2) > xa) { const y = left.x1 <= left.x2 ? left.y1 : left.y2, x = Math.min(left.x1, left.x2); ext.push({ ...left, x1: xa - 50, y1: y, x2: x, y2: y }); }
  if (right && Math.max(right.x1, right.x2) < xb) { const y = right.x1 <= right.x2 ? right.y2 : right.y1, x = Math.max(right.x1, right.x2); ext.push({ ...right, x1: x, y1: y, x2: xb + 50, y2: y }); }
  const vis = [...real, ...ext].filter((u) => Math.max(u.x1, u.x2) >= xa && Math.min(u.x1, u.x2) <= xb);
  const at = (u, x) => u.y1 + ((u.y2 - u.y1) * (x - u.x1)) / ((u.x2 - u.x1) || 1);
  // the land: each stretch down to the bottom of the panel — rock under a drop, earth under the rest
  for (const u of vis) {
    if (u.water) continue;
    const ua = Math.max(Math.min(u.x1, u.x2), xa), ub = Math.min(Math.max(u.x1, u.x2), xb);
    if (Math.abs(u.x2 - u.x1) < 1e-9) continue;   // (a sheer face: drawn with what it is the face of)
    const pa = X(ua), pb = X(ub), ya = Y(at(u, ua)), yb = Y(at(u, ub));
    g.save(); g.beginPath(); g.moveTo(pa, ya); g.lineTo(pb, yb); g.lineTo(pb, h + 2); g.lineTo(pa, h + 2); g.closePath(); g.clip();
    const top = Math.min(ya, yb), kind = surfaceOf(set, u.what || '');
    const high = ['cliff', 'drop'].includes(pieceOf(u));   // (a cliff's top, a tower's, a roof's: rock beneath it)
    if (high) stone(g, pa, top, pb - pa, h - top + 2, { seed: 23, course: 14 });
    else {
      const earth = g.createLinearGradient(0, top, 0, h);
      earth.addColorStop(0, E.night ? '#3d3628' : '#8a6f4d'); earth.addColorStop(1, E.night ? '#221d15' : '#5a4632');
      g.fillStyle = earth; g.fillRect(pa, top, pb - pa, h - top + 2);
    }
    g.restore();
    // its surface: a strip along the top, as it is
    const kind2 = surfaceOf(set, u.what || '');
    g.save(); g.translate(pa, ya); g.rotate(Math.atan2(yb - ya, pb - pa));
    const L = Math.hypot(pb - pa, yb - ya);
    if (kind2 === 'runway' || kind2 === 'road') {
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
  // the sheer faces: a cliff's rock, a wall's
  for (const u of vis) {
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
    // brick, course on course, never too small to see
    const bw = Math.max(12, X(x0 + s.length) - X(x0)), bh = Math.max(26, Y(y0) - Y(y0 + s.height)), bx = X(x0), by = Y(y0) - bh;
    g.save(); g.fillStyle = E.night ? '#7a4535' : '#a5573f'; g.fillRect(bx, by, bw, bh);
    g.strokeStyle = E.night ? 'rgba(20,12,10,0.55)' : 'rgba(235,220,200,0.7)'; g.lineWidth = 1;
    const c = Math.max(4, Math.min(9, bh / 6));
    for (let y = by + c, r = 0; y < by + bh; y += c, r++) { g.beginPath(); g.moveTo(bx, y); g.lineTo(bx + bw, y); g.stroke(); for (let x = bx + (r % 2 ? c : c * 2); x < bx + bw; x += c * 2.2) { g.beginPath(); g.moveTo(x, y - c); g.lineTo(x, y); g.stroke(); } }
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.5; g.strokeRect(bx, by, bw, bh); g.restore();
  }
  // every thing, where the engine has it now
  const things = new Map((res?.scene?.things || []).map((x) => [x.id, x]));
  const bodies = res?.run?.bodies || {};
  // (the big ones first, so a ball in a car's window is drawn over the car)
  const facing = FACING.get(bodies) || new Map(); FACING.set(bodies, facing);
  const order = Object.keys(bodies).map((id) => ({ id, ...kindOf(things.get(id)?.is || id) })).sort((a, b) => b.size - a.size);
  for (const o of order) {
    let s; try { s = bodies[o.id].at(Math.min(t, tMax)); } catch { s = null; }
    if (!s?.p || !s.p.every(fin)) continue;
    drawThing(g, o, s, X, Y, k, P, things.get(o.id), t, facing);
  }
}

// (the way each was last facing, so a thing that stops keeps its heading — per scene, per thing)
const FACING = new WeakMap();

function drawThing(g, o, s, X, Y, k, P, thing, t, facing) {
  const px = X(s.p[0]), py = Y(s.p[1]);
  const vx = s.v?.[0] ?? 0, vy = s.v?.[1] ?? 0, sp = Math.hypot(vx, vy);
  const was = facing.get(o.id) || { dir: 1, ang: o.kind === 'rocket' ? Math.PI / 2 : 0 };   // (a rocket on its pad stands up)
  const turns = ['person', 'dog', 'bird', 'horse', 'cyclist', 'ball'].includes(o.kind) || PROPS[o.kind];
  const dir = Math.abs(vx) > 0.05 && (turns || !facing.has(o.id)) ? Math.sign(vx) : was.dir;
  // its pitch: along its velocity when moving (a plane climbing, a car down a ramp), else as it was
  const ang = sp > 0.3 ? Math.atan2(vy * dir * Math.sign(vx || dir), Math.abs(vx)) : was.ang;
  facing.set(o.id, { dir, ang });
  const gone = Math.abs(s.p[0]) * k;
  // drawn to scale where it can be, never too small to see
  const size = (min, max = 600) => clamp(o.size * k, min, max);
  const { kind } = o;
  // (upright whatever it does: a person, a lift, a balloon; the rest pitched along the way they go)
  const upright = ['person', 'dog', 'lift', 'balloon', 'helicopter'].includes(kind);
  g.save(); g.translate(px, py); if (!upright) g.rotate(-ang * dir); g.scale(dir, 1);
  if (kind === 'plane' || kind === 'helicopter' || kind === 'drone' || kind === 'bird') {
    const L = size(kind === 'plane' ? 70 : kind === 'helicopter' ? 60 : 30, 360);
    CARRIER_ART[kind](g, 0, 0, L, P, { phase: t * 1.3 });
  } else if (VEHICLES[kind]) {
    const L = size(48, 400);
    VEHICLES[kind].draw(g, L / 2, 0, L, P, { phase: phaseFor('car', L, gone), airborne: s.p[1] > 0.05 && Math.abs(vy) > 0.05 });
  } else if (['car', 'lorry', 'train', 'cyclist', 'motorcycle'].includes(kind)) {
    const L = size(kind === 'train' ? 120 : 48, 500);
    drawFigure(g, kind, L / 2, 0, L, P, { dir: 1, phase: phaseFor(kind, L, gone), brake: false, airborne: s.p[1] > 0.05 && Math.abs(vy) > 0.05 });
  } else if (kind === 'person' || kind === 'dog') {
    const L = size(kind === 'dog' ? 22 : 44, 300);
    if (kind === 'dog') dog(g, 0, 0, L, P, { dir: 1, phase: gone * 0.05, still: sp < 0.2 });
    else drawFigure(g, 'runner', 0, 0, L, P, { dir: 1, still: sp < 0.2, phase: phaseFor('runner', L, gone * 0.35), airborne: Math.abs(vy) > 0.05 });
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
