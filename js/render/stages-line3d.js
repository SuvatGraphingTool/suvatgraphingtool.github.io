// stages-line3d.js — how the arrangements of js/scene/setups-line.js are stood up. Those that are one body moving along
// something (the level, a slope, straight up, a swing) ARE a course, so the course engine draws them, with its places, its
// riders and its wheels, run on the numbers the laws found: lineCourse(). The forces the laws found are laid over it, each
// where it acts: withForces(). The rest have a stage of their own here.
//
// Every number shown is the sketch's (rule 4). What the question does not say — how fast a thing was going, how long a
// slope is — is chosen to be watched, and then no speed and no length is written beside it.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';
import { objectOf } from '../scene/objects.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2, RAD = Math.PI / 180;
const n3 = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true }), said = (s, x, u) => quantityText(s, x, u);
const INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };
const VEHICLE = /\b(car|van|lorry|truck|bus|coach|taxi|motorbike|motorcycle|cyclist|bicycle|tractor|ambulance|scooter|vehicle)\b/, RAIL = /\b(train|tram|locomotive|railway)\b/, AFLOAT = /\b(\w*boat|ship|submarine|ferry|yacht|barge|canoe|kayak|dinghy|raft|jet ?ski|swimmer)\b/;

/** a pull up a slope (js/scene/setups.js names its letters another way), as the one body going up it that it is */
export function asLine(res, words, name) {
  // (an engine at its power, a load pushed up a ramp: the one body too, its driving force the push)
  const of = (s) => (res.values || []).find((q) => q.sym === s && fin(q.value))?.value;
  if (res.setup === 'both_pull') return { ...res, setup: 'level', pullers: of('n'), values: res.values.filter((q) => !['n', 'p'].includes(q.sym)) };
  if (/^engine_|^full_power/.test(res.setup)) { const m = of('m'), g = of('g') || 9.8, hill = res.setup === 'engine_hill', keep = res.values.filter((q) => !['P', 'v', 'D', 'V'].includes(q.sym) && !(q.sym === 'a' && !fin(of('v')))); return { ...res, setup: hill ? 'slope_up' : 'level', as: { P: 'D' }, power: of('P'), values: [...keep, { sym: 'P', value: of('D') }, { sym: 'u', value: of('v') ?? of('V') }, ...(fin(of('a')) && fin(of('v')) ? [] : [{ sym: 'a', value: 0 }]), ...(hill && fin(m) ? [{ sym: 'W', value: m * g }] : [])] }; }
  // (one relation, one body: it moves as it says, its energy or its work written over it)
  if (res.setup === 'engine_force') return { ...res, setup: 'level', as: { P: 'D' }, power: of('P'), values: [{ sym: 'P', value: of('D'), given: true }, { sym: 'u', value: of('v'), given: true }, { sym: 'a', value: 0 }] };
  if (res.setup === 'given_impulse' || res.setup === 'push_time') { const hit = res.setup === 'given_impulse', u = hit ? of('u') : 0, v1 = hit ? of('v') : null; return { ...res, setup: 'level', notes: [['I', of('I'), 'N s'], ...(hit ? [] : [['t', of('t'), 's']])], ...(hit ? {} : { as: { P: 'F' } }), values: hit ? [{ sym: 'm', value: of('m'), given: true }, { sym: 'u', value: v1, given: true }, { sym: 'a', value: 0 }, { sym: 't', value: Math.min(5, 14 / Math.max(v1, 0.1)) }] : [{ sym: 'P', value: of('F'), given: true }, { sym: 'a', value: 0 }] }; }
  if (res.setup === 'skids') { const u = of('v'), a = -7; return { ...res, setup: 'level', quiet: true, notes: [['Work', of('E'), 'J']], values: [{ sym: 'm', value: of('m'), given: true }, { sym: 'u', value: u, given: true }, { sym: 'a', value: a, assumed: true }] }; }
  if (['moving_energy', 'work_along', 'work_speeds', 'steady_pace', 'wheel_along'].includes(res.setup)) {
    const told = (k) => (res.values || []).some((q) => q.sym === k && q.given) || (res.asks || res.answers || []).some((q) => (q.ask?.sym ?? q.sym) === k), NOTE = { moving_energy: [['Ek', 'E_k', 'J'], ['p', 'p', 'kg m s^-1']], work_along: [['E', 'Work', 'J'], ['P', 'P', 'W']], work_speeds: [['E', 'Work', 'J']], wheel_along: [['r', 'r', 'm']] }[res.setup] || [], notes = NOTE.filter(([k]) => fin(of(k)) && told(k)).map(([k, s, u]) => [s, of(k), u]), val = (o) => Object.entries(o).filter(([, x]) => fin(x)).map(([sym, value]) => ({ sym, value, given: true })), u0 = of('u'), v0 = of('v');
    const wee = /ball|bullet|pellet|puck|dart|arrow|bee|mouse|snail|marble/.test(res.things?.[0]?.is || '') ? 3 : 18;
    return { ...res, setup: 'level', notes, ...(res.setup === 'work_along' ? { as: { P: 'F' } } : {}), values: val(res.setup === 'work_along' ? { P: of('F'), s: of('s'), a: 0, ...(fin(of('t')) ? { t: of('t'), u: of('s') / of('t') } : {}) } : res.setup === 'work_speeds' ? { m: of('m'), u: u0, v: v0, t: 4, a: (v0 - u0) / 4 } : { m: of('m'), u: v0, v: v0, a: 0, s: of('s'), t: of('t') ?? (fin(of('s')) ? of('s') / v0 : Math.min(5, wee / v0)) }) };
  }
  if (res.setup === 'up_a_ramp') { const h = of('h'), L = of('L'); return { ...res, setup: 'slope_up', tall: h, values: [...res.values.filter((q) => !['h', 'L', 'E'].includes(q.sym)), { sym: 'theta', value: Math.asin(h / L) / RAD }, { sym: 's', value: L }, { sym: 'a', value: 0 }] }; }
  if (res.setup === 'three_posts') { const d1 = of('d1'), d2 = of('d2'); return { ...res, setup: 'level', posts: [[0, 'A'], [d1, 'B'], [d1 + d2, 'C']], values: [{ sym: 'u', value: of('u'), given: true }, { sym: 'a', value: of('a') }, { sym: 's', value: d1 + d2 }, { sym: 't', value: of('t1') + of('t2') }] }; }
  if (res.setup === 'last_second') { const T0 = of('T'); return { ...res, setup: 'level', last: of('d'), values: [{ sym: 'u', value: of('u'), given: true }, { sym: 'a', value: -of('a') }, { sym: 't', value: T0 }, { sym: 's', value: of('D') }] }; }
  if (res.setup === 'level_push') return { ...res, setup: 'slope_up', flat: true, still: Math.abs(of('a')) < 1e-9 && /equilibrium|at rest|held|stationary/.test(words) };
  if (res.setup === 'hold_on_slope') return { ...res, setup: 'slope_up', helps: true, still: true, values: [...res.values.filter((q) => q.sym !== 'R'), { sym: 'N', value: of('R') }, { sym: 'a', value: 0 }] , as: { N: 'R', ...(/tension|rope|string|cable|chain/.test(words) ? { P: 'T' } : {}) } };
  if (res.setup === 'net_up') return { ...res, setup: 'upward', as: { P: 'F' } };
  if (res.setup !== 'slope_pull') return res; const a = (res.values || []).find((q) => q.sym === 'a')?.value; if (!fin(a) || (Math.abs(a) < 1e-9 && !/\b(steady|constant|uniform)\b/.test(words))) return res;
  const as = { T: 'P', R: 'N' }; return { ...res, setup: 'slope_up', things: [{ ...res.things[0], is: name || res.things[0]?.is || 'block' }], values: res.values.map((q) => ({ ...q, sym: as[q.sym] || q.sym })) };
}

/** the course a sketch's one body runs along, on the sketch's own numbers: { scene, bare: true when its speeds were chosen here } or null */
export function lineCourse(res, words) {
  const v = (s) => (res.values || []).find((q) => q.sym === s && fin(q.value))?.value, is = res.things?.[0]?.is || 'block', g = v('g') || 9.8, m = v('m'), given = (s) => (res.values || []).some((q) => q.sym === s && fin(q.value) && !q.assumed && (s !== 'm' || q.given !== false)), thing = { id: is, is, ...(given('m') ? { mass: m } : {}) };
  if (res.setup === 'steady_run') return lineCourse({ ...res, setup: 'level' }, words);
  if (res.setup === 'lowest_point') { const L = v('L'), c = 1 - v('v') ** 2 / (2 * g * L); if (!(c >= 0 && c < 0.9994)) return null; return lineCourse({ ...res, setup: 'swing_down', values: [...res.values, { sym: 'theta', value: Math.acos(c) / RAD }] }, words); }
  if (res.setup === 'rolls_down') { const h = v('h'), th = 20, way = lineCourse({ ...res, setup: 'slope_down', values: [...res.values.filter((q) => q.sym !== 'v'), { sym: 'theta', value: th }, { sym: 'a', value: (g * Math.sin(th * RAD)) / (1 + v('c')) }, { sym: 's', value: h / Math.sin(th * RAD) }, { sym: 'u', value: 0 }] }, words); if (way) { way.tall = h; way.long = false; } return way; }
  if (res.setup === 'swing_down') { const L = v('L'), th = v('theta'); if (![L, th].every(fin) || !(th > 2 && th <= 90)) return null; return { scene: { g, course: [{ piece: 'ground' }], things: [{ ...thing, start: { hangs: 'rope' }, story: [{ do: 'swing', on: 'rope', until: 'turn' }] }], links: [{ id: 'rope', is: /rod/.test(words) ? 'rod' : 'string', length: L, angle: -th, holds: is }], asks: [{ q: 'speed', thing: is, at: 'bottom' }] }, bare: false }; }
  if (is === 'light' || (res.setup === 'downward' && /parachut/.test(words) && !/unopened|free ?fall|before/.test(words) && v('R') > 0)) return null; const a = v('a'); if (!['level', 'slope_down', 'slope_up', 'upward', 'downward', 'tilt_slip'].includes(res.setup)) return null;
  // how it goes: the speeds and the time the question fixes; else ones that can be watched
  const big = /plane|aircraft|\bjet\b|airliner/.test(is) || VEHICLE.test(is) || RAIL.test(is) || AFLOAT.test(is), room = res.setup === 'upward' || res.setup === 'downward' ? (Math.max(...(objectOf(is)?.size || [2])) < 0.8 ? 2.4 : 6) : /cycl|scooter|bike/.test(is) && !/motor/.test(is) ? 11 : big ? 32 : 4; let u = v('u'), t = v('t'), bare = false; const w = v('v'), s0 = v('s');
  if (res.setup !== 'tilt_slip' && !fin(a)) return null;
  if (fin(a) && Math.abs(a) < 1e-9) { if (!(u > 0)) { u = /\bhover/.test(words) || res.still ? 0.02 : big ? 9 : 1.6; bare = true; } if (!(t > 0)) t = s0 > 0 ? s0 / u : clamp(room / u, 3, 6); }
  else if (fin(a) && a < 0) { if (!(u > 0)) { bare = true; u = Math.min(3 * -a, Math.sqrt(2 * -a * room)); } if (!(t > 0)) t = u / -a; }
  else if (fin(a)) { if (!fin(u)) { bare = !fin(w); u = 0; } if (!(t > 0)) t = s0 > 0 ? (Math.sqrt(u * u + 2 * a * s0) - u) / a : fin(w) && w > u ? (w - u) / a : (bare = bare || !given('u') && !/rest|released/.test(words), Math.min(5, (Math.sqrt(u * u + 2 * a * room) - u) / a)); }
  const s = fin(a) ? u * t + 0.5 * a * t * t : 0, stops = fin(a) && a < 0 && Math.abs(u + a * t) < 1e-6 * Math.max(1, u);
  const asks = [{ q: 'speed', thing: is, at: 'end' }], drive = { do: 'drive', accel: a, until: stops ? 'stops' : { time: t } };
  if (res.setup === 'level') {
    const icy = /\b(ice|icy|rink|puck|curling|frozen)\b/.test(words), snow = /\b(snow\w*|sledge|sled|sleigh|toboggan|ski\w*)\b/.test(words), table = /\btable\b/.test(words), on = AFLOAT.test(is) ? { piece: 'water' } : { piece: 'ground', ...(/\b(aeroplane|airplane|aircraft|plane|jet|airliner|glider)\b/.test(is) ? { is: 'runway' } : RAIL.test(is) ? { is: 'railway' } : VEHICLE.test(is) ? { is: 'road' } : icy ? { is: 'ice' } : snow ? { is: 'snow' } : table ? { is: 'table' } : /\b(floor|warehouse|corridor|carpet|kitchen|hospital|gym)\b/.test(words) ? { is: 'floor' } : {}) };
    return { scene: { g, course: [on], things: [{ ...thing, ...(on.is === 'runway' ? { start: { at: 'ground.start' } } : {}), moves: { speed: u }, story: [drive] }], asks }, bare };
  }
  if (res.setup === 'upward' || res.setup === 'downward') {
    // (off the ground, or coming down to it: a load on a cable has a stage of its own)
    if (/\b(crane|hoist|winch|cable|rope|chain)\b/.test(words) || /\b(submarine|under ?water|sea ?bed|scuba)\b/.test(words)) return null; const up = res.setup === 'upward';
    return { scene: { g, course: [{ piece: 'ground', ...(/drone|balloon|helicopter|rocket|bird|\bbee\b|kite/.test(is) ? { is: 'grass' } : {}) }], things: [{ ...thing, ...(up ? (/\bhover/.test(words) ? { start: { air: big ? 9 : /dragon|helicopter/.test(is) ? 5.2 : 1.1 } } : {}) : { start: { air: Math.max(big || /balloon|helicopter|drone/.test(is) ? 12 : 7, Math.abs(s) * 1.3) } }), moves: { speed: u, dir: up ? 'up' : 'down' }, story: [{ ...drive, dir: up ? 'up' : 'down' }] }], asks }, bare };
  }
  const th = v('theta'); if (!(th > 0.3 && th < 80)) return null; const down = res.setup !== 'slope_up', kind = /\b(roof|slide|ski|piste|hill|ramp|board|plank)\b/.exec(words)?.[1], icy = /\b(ice|icy|snow\w*|ski\w*|piste|sledge|toboggan|penguin)\b/.test(words) && !/block of ice/.test(words);
  const named = icy ? 'icy slope' : VEHICLE.test(is) ? 'hill' : kind === 'ski' || kind === 'piste' ? 'snow' : kind || 'slope';
  if (res.setup === 'tilt_slip') return { scene: { g, course: [{ piece: 'slope', angle: th, length: 2.4, mu: Math.tan(th * RAD), is: 'board' }], things: [{ ...thing, start: { at: 'slope.top', along: 0.8 }, launch: { speed: 0.12 } }], asks: [{ q: 'speed', thing: is, at: { distance: 0.4 } }] }, bare: true, told: v('mu') };
  // down (or up) the slope with everything against it, or with it, as one coefficient: the engine's slide, at the acceleration the laws found
  const gs = g * Math.sin(th * RAD), gc = g * Math.cos(th * RAD), mu = down ? (gs - a) / gc : (-a - gs) / gc, told = v('mu') > 1e-9 || /\b(smooth|frictionless)\b/.test(words) ? v('mu') : undefined, L = s0 > 0 ? s0 : Math.max(s, /cycl|scooter/.test(is) ? 9 : big ? 20 : 3);
  if (down && mu > -1e-9) return { scene: { g, course: [{ piece: 'slope', angle: th, length: +L.toPrecision(6) * (s0 > 0 ? 1 : 1.12), mu: Math.max(0, mu), is: named }, ...(s0 > 0 ? [] : [])], things: [{ ...thing, start: { at: 'slope.top' }, ...(u > 0 ? { launch: { speed: u } } : {}) }], asks: [{ q: 'speed', thing: is, at: 'bottom' }] }, bare, told, long: s0 > 0 };
  if (!down && mu > -1e-9) return { scene: { g, course: [{ piece: 'ramp', angle: th, length: +(L * (s0 > 0 ? 1.15 : 1.25)).toPrecision(6), mu: Math.max(0, mu), is: named }], things: [{ ...thing, start: { at: 'ramp.bottom' }, launch: { speed: u } }], asks: [{ q: 'speed', thing: is, at: { distance: +(s * 0.98).toPrecision(6) } }] }, bare, told };
  return { scene: { g, course: [{ piece: 'ramp', angle: th, length: +(L * 1.15).toPrecision(6), is: named }], things: [{ ...thing, start: { at: 'ramp.bottom', ...(res.still ? { along: L * 0.45 } : {}) }, story: [{ do: 'drive', accel: a, angle: th, until: { time: t } }], moves: { speed: u, angle: th } }], asks }, bare, told };
}

/** the forces the laws found, on the body as it goes: each from the side it acts on, the biggest the longest */
export function withForces(out, res, C, arrowAt, { words = '', figureOf, makeObjects } = {}) {
  const v = (s) => (res.values || []).find((q) => q.sym === s && fin(q.value))?.value, b = out.bodies[0], set = res.setup, spare = (s) => (res.values || []).find((q) => q.sym === s)?.assumed, massless = !!spare('m');
  const th = set === 'slope_down' || set === 'tilt_slip' ? -v('theta') * RAD : set === 'slope_up' ? v('theta') * RAD : 0, along = [Math.cos(th), Math.sin(th)], out1 = [-Math.sin(th), Math.cos(th)], z = b.size?.r || 0.4, up = (b.size?.lift ?? 0.4), B = out.scene.box, tall = B ? Math.min(B.yHi - B.yLo, (B.xHi - B.xLo) * 0.62) : 3, half = Math.max(b.size?.r || 0.3, 0.2);
  const m = v('m'), g = v('g') || 9.8, W = v('W') ?? (fin(m) && fin(v('N')) || set === 'swing_down' ? m * g : null), N = v('N'), P = v('P'), R = v('R'), F = v('F'), a = v('a'), T1 = v('T'), F0 = Math.max(...[W, N, P, R, F, T1].filter(fin).map(Math.abs), 1e-9), reach = clamp(Math.max(tall * 0.3, B ? (B.xHi - B.xLo) * 0.055 : 0), 0.7, Math.max(1.1, half * 3)), len = (f) => reach * (0.5 + (0.5 * Math.abs(f)) / F0);
  const word = (s, f, u = 'N') => said(res.as?.[s] || s, Math.abs(f), u), known = (s) => fin(v(s)) && Math.abs(v(s)) > 1e-9;
  out.scene.noVel = out.scene.noVel || C.bare; if (fin(res.power)) { const old = out.scene.marks; out.scene.marks = (t) => { const p = b.pos(t); return [...(old?.(t) || []), { x: p.x, y: p.y + (b.size?.top || 1) + tall * 0.2, z: 0, label: said('P', res.power, 'W'), small: true }]; }; } if (res.notes?.length) { const old = out.scene.marks; out.scene.marks = (t) => { const p = b.pos(t); return [...(old?.(t) || []), ...res.notes.map(([s, x, u], i) => ({ x: p.x, y: p.y + (b.size?.top || 1) + tall * (0.2 + 0.11 * i), z: 0, label: /^[A-Z][a-z]/.test(s) ? `${s} ${said('', x, u).replace(/^[^\d−-]*/, '')}` : said(s, x, u), small: true }))]; }; } if (C.bare) out.scene.ruler = false; b.accelAt = null;
  // the posts it passes, each with its letter; or where its last second begins
  if (res.posts && out.scene.build) { const build0 = out.scene.build, x0 = b.pos(0).x, h = clamp(half * 1.5, 1, 3), old = out.scene.marks, zb = -Math.max(b.size?.w || 0, half * 0.7) - 1.6; out.scene.build = (c) => { build0(c); for (const [d] of res.posts) { const K = c.P, p = K.mesh(new c.THREE.CylinderGeometry(0.06, 0.07, h, 18), K.paint(0xf2efe6)), q = K.mesh(new c.THREE.CylinderGeometry(0.075, 0.075, h * 0.2, 18), K.paint(0xc8322c)); p.position.set(x0 + d, h / 2, zb); q.position.set(x0 + d, h * 0.86, zb); c.add(p, q); } }; out.scene.marks = (t) => [...(old?.(t) || []), ...res.posts.map(([d, s]) => ({ x: x0 + d, y: h + 0.35, z: zb, label: s }))]; }
  if (fin(res.last)) { const old = out.scene.marks, p1 = b.pos(out.tMax - 1); out.scene.marks = (t) => [...(old?.(t) || []), ...(t >= out.tMax - 1 ? [{ x: (p1.x + b.pos(out.tMax).x) / 2, y: 0.1, z: (b.size?.r || 1) + 0.6, label: T`${n3(res.last)} [m] ${'in the last second'}` }] : [])]; }
  // those who pull it, ahead of it, each on a line of their own
  if (set === 'level' && res.pullers > 0 && out.scene.build) {
    const build0 = out.scene.build, who = /\b(dog|husky|huskies|horse|ox|oxen|reindeer|pony|ponies|elephant|camel|donkey|tug|child|man|men|boy|girl|student|sailor)\w*\b/.exec(words)?.[1] || 'person', one = { huskies: 'husky', oxen: 'ox', ponies: 'pony', men: 'man' }[who] || who, n = Math.min(8, Math.round(res.pullers));
    out.scene.build = (c) => { build0(c); for (let i = 0; i < n; i++) { const f = figureOf(c, makeObjects(c.THREE, c.TEX), one === 'husky' ? 'dog' : one), g = new c.THREE.Group(), cd = new c.THREE.Mesh(new c.THREE.CylinderGeometry(0.012, 0.012, 1, 6), c.P.M.cord), side = n === 1 ? 0 : i % 2 ? 0.45 : -0.45, gap = (b.size?.r || 0.5) + 1.3 + Math.floor(i / 2) * (f.L + 0.6), Y = f.person ? 1.0 : f.h * 0.6; g.add(f.o); c.add(g, cd); const up3 = new c.THREE.Vector3(0, 1, 0); c.live((t, d, now) => { const p = b.pos(t), s = p.x - b.pos(0).x; g.position.set(p.x + gap, p.y, (p.z || 0) + side); f.step?.(s); if (f.person) f.live({ act: t > 0 && t < out.tMax ? 'run' : 'stand', dist: (s / f.h) * 0.55, now }); else f.live?.({ act: 'run', dist: s, now }); const A = new c.THREE.Vector3(p.x + (b.size?.r || 0.5) * 0.9, p.y + Math.min(0.3, up), p.z || 0), Z = new c.THREE.Vector3(p.x + gap - (f.person ? 0.1 : f.L * 0.2), p.y + Y, (p.z || 0) + side), D = Z.clone().sub(A); cd.position.copy(A).add(Z).multiplyScalar(0.5); cd.scale.y = D.length(); cd.quaternion.setFromUnitVectors(up3, D.normalize()); }); } };
    if (B) B.xHi += 1.8;
  }
  // whoever pushes it, behind it with their hands on it
  if ((set === 'level' || set === 'slope_up') && !res.flat && P > 0 && /\bpush/.test(words) && !VEHICLE.test(b.noun) && !AFLOAT.test(b.noun) && b.family !== 'person' && !((b.size?.top || 1) < 0.25) && out.scene.build) {
    const build0 = out.scene.build, who = /\b(girl|boy|child|woman|nurse|farmer|student|shopper|robot|elephant|gorilla)\b(?=[^.]{0,30}push(?:es|ing))/.exec(words)?.[1] || 'person';
    out.scene.build = (c) => { build0(c); const f = figureOf(c, makeObjects(c.THREE, c.TEX), who), g = new c.THREE.Group(); g.add(f.o); c.add(g); g.rotation.z = th * 0.0; c.live((t, d, now) => { const p = b.pos(t), back = (b.size?.r || 0.4) + (f.person ? 0.5 : f.L / 2), s = p.x - b.pos(0).x; g.position.set(p.x - along[0] * back, p.y - along[1] * back, p.z || 0); if (f.person) f.live({ act: t > 0 && t < out.tMax ? 'run' : 'stand', dist: (s / f.h) * 0.55, now, pose: { sN: 1.3, sF: 1.3, eN: 0.12, eF: 0.12, aN: 0.04, aF: 0.04, lean: 0.24 } }); else { f.step?.(s); f.live?.({ now }); } }); };
    if (B) B.xLo -= 0.9;
  }
  // (held up in the air, or going straight up: room for what holds it and what pulls it down)
  if ((set === 'upward' || set === 'downward') && B) { const p0 = b.pos(0).y, p1 = b.pos(out.tMax).y; B.yHi = Math.max(B.yHi, Math.max(p0, p1) + up + reach * 1.9); B.yLo = Math.max(0, Math.min(B.yLo, Math.min(p0, p1) + up - reach * 1.25)); if (/\bhover/.test(words) && fin(a) && Math.abs(a) < 1e-9) { B.xLo = Math.min(B.xLo, -half * 1.6 - 0.8); B.xHi = Math.max(B.xHi, half * 1.6 + 0.8); B.yLo = 0; out.scene.cam = { fit: true, frame: 1.06, yaw: 14, pitch: 6, fov: 38, lookY: 0.5, lim: 70 }; } }
  out.scene.forces = (t) => {
    const p = b.pos(t), q = [], y = p.y + up, x = p.x, zz = (p.z || 0) + Math.min(half, 1.2), at = (dx, dy, ux, uy, f, label, hue) => q.push({ ...arrowAt(x + dx, y + dy, ux, uy, f, label, { z: zz, hue }) });
    if (set === 'swing_down') { const low = Math.abs(p.y - Math.min(b.pos(out.tMax / 2).y)) < 0.02 * tall; if (low && known('T') && !massless) at(0, 0.2, 0, 1, len(T1), word('T', T1)); if (low && !massless) at(0, 0, 0, -1, len(W), T`${n3(W)} [N]`); return q; }
    if (set === 'tilt_slip') { const L0 = reach * 0.8; at(0, 0, 0, -1, L0, 'Weight'); at(out1[0] * 0.05, out1[1] * 0.05, out1[0], out1[1], L0 * 0.85, 'R'); at(-along[0] * half, -along[1] * half, -along[0], -along[1], L0 * 0.55, 'Friction'); return q; }
    // (on the level with no friction to find, the weight and the push of the ground say nothing of the motion)
    const plain = set === 'level' && !known('F') && !(res.answers || []).some((q) => q.ask?.sym === 'N');
    if (!massless && fin(W) && !plain) at(0, 0, 0, -1, len(W), T`${n3(W)} [N]`);
    if (set === 'upward' || set === 'downward') { if (known('P')) at(0, up * 0.6, 0, 1, len(P), word('P', P)); if (known('R')) at(half * 0.6, set === 'upward' ? -up * 0.5 : up * 0.5, 0, set === 'upward' ? -1 : 1, len(R), word('R', R)); }
    else {
      if (known('N') && !massless && !plain) at(out1[0] * up * 0.5, out1[1] * up * 0.5, out1[0], out1[1], len(N), word('N', N)); const k = half * 0.9;
      if (known('P') && res.flat) at(-along[0] * k - len(P) - 0.05, -along[1] * k * 0.4, 1, 0, len(P), word('P', P)); else if (known('P')) at(along[0] * k, along[1] * k, along[0], along[1], len(P), word('P', P)); const back = (f, s, dy) => at(-along[0] * k + out1[0] * dy, -along[1] * k + out1[1] * dy, -along[0], -along[1], len(f), word(s, f));
      if (known('R')) back(R, 'R', 0); if (known('F') && !massless && res.helps) at(along[0] * k - out1[0] * up * 0.75, along[1] * k - out1[1] * up * 0.75, along[0], along[1], len(F), word('F', F)); else if (known('F') && !massless) back(F, 'F', -up * 0.75);
    }
    if (fin(a) && Math.abs(a) > 1e-9 && !res.quiet) { const s = Math.sign(a), ver = set === 'upward' ? [0, 1] : set === 'downward' ? [0, -1] : along; at(ver[0] ? -out1[0] * 0 + out1[0] * (up + Math.min(reach * 0.34, 0.8)) : -half - reach * 0.35, ver[0] ? out1[1] * (up + Math.min(reach * 0.34, 0.8)) : 0, ver[0] * s, ver[1] * s, reach * 0.55, said('a', Math.abs(a), 'm s^-2'), 'acc'); }
    return q;
  };
  return out;
}

/* ── a load on a crane's cable, up or down ── */
export function onCable(X, climb) {
  const { v, words, arrowAt } = X; if (!/\b(crane|hoist|winch|cable|rope|chain)\b/.test(words) || !fin(v('a'))) return null;
  const up = X.res.setup === 'upward', a = v('a'), u = v('u'), t0 = v('t'), s = v('s'), t = t0 > 0 ? t0 : 4, h = s > 0 ? s : Math.abs(a) > 1e-9 ? clamp((u || 0) * t + 0.5 * a * t * t, 1.5, 12) : clamp((u || 1) * t, 1.5, 12), dt = clamp(t, 3, 7);
  const out = climb({ ...X, v: (k, of) => (k === 'h' ? h : k === 't' ? dt : k === 'P' ? undefined : v(k, of)) }); if (!out) return null;
  // the same rise, at the speed the laws give at each moment; and downwards, the film of it run back
  const s0 = u || 0, whole = s0 * t + 0.5 * a * t * t, part = (q) => { const x = clamp(q / dt, 0, 1), y = Math.abs(whole) > 1e-9 ? (s0 * x * t + 0.5 * a * (x * t) ** 2) / whole : x; return clamp(up ? y : 1 - y, 0, 1) * dt; }, b0 = out.bodies[0], pos0 = b0.pos, build0 = out.scene.build, W = v('W'), P = v('P'), R = v('R'), big = Math.max(W || 0, P || 0, 1e-9);
  b0.pos = (q) => pos0(part(q)); b0.vel = () => ({ x: 0, y: up ? 1 : -1 }); out.scene.build = (c) => build0(Object.create(c, { live: { value: (f) => c.live((q, d, n) => f(part(q), d, n)) } })); out.scene.marks = () => (s > 0 ? [{ x: -1.2, y: 0.05, label: up ? 'start' : 'end', small: true }, { x: -1.2, y: h, label: T`${n3(s)} [m]` }] : []);
  out.scene.forces = (q) => { const y = b0.pos(q).y, L = (f) => 0.5 + (1.1 * f) / big, o = [arrowAt(0.8, y + 0.7, 0, -1, L(W), T`${n3(W)} [N]`, { z: 0.8 }), arrowAt(0.8, y + 0.95, 0, 1, L(P), said('T', P, 'N'), { z: 0.8 })]; if (R > 1e-9) o.push(arrowAt(-0.8, y + 0.6, 0, up ? -1 : 1, L(R), said('R', R, 'N'), { z: 0.8 })); if (Math.abs(a) > 1e-9) o.push(arrowAt(-0.9, y + 0.5, 0, Math.sign(a) * (up ? 1 : -1), 0.8, said('a', Math.abs(a), 'm s^-2'), { z: 0.8, hue: 'acc' })); return o; };
  return out;
}

/* ── round a level circle: whirled on a string from a hand, or going round on its own feet or wheels ── */
export function roundLevel({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects, turntable, bend }) {
  const r = v('r'), sp = v('v'), w = v('omega'), Fc = v('F'); if (![r, sp, w].every(fin) || !(r > 0)) return null;
  if (/\b(turntable|record player|roundabout|merry-go-round|carousel|disc|platform)\b/.test(words)) return turntable({ words, v, things, F: Fc }); const noun = things[0]?.is || 'ball', strung = /\b(string|rope|cable|chain|whirl\w*|swung|swings?|yo-?yo|hammer|conker|lasso)\b/.test(words);
  if (!strung && r >= 6 && /\b(car|lorry|motorbike|bus|van)\b/.test(noun)) return bend({ res, words, v });
  const small = !strung && (r < 1 || /\btoy|marble|model\b/.test(words)); let tall = 0.6;
  const R = clamp(r, 0.8, strung ? 1.7 : 4), slow = Math.min(1, 3.4 / w), W = w * slow, turns = Math.max(1, Math.round((5 * W) / TAU)), tMax = (turns * TAU) / W, y = strung ? 1.55 : 0, P = (t) => { const q = 0.9 - W * clamp(t, 0, tMax); return { x: R * Math.cos(q), y, z: R * Math.sin(q), q }; };
  return like('round-level', tMax, [mover('A', '', tMax, P, (t) => { const q = P(t).q; return { x: sp * Math.sin(q), y: 0, z: -sp * Math.cos(q) }; }, { zAt: (t) => P(t).z, size: { lift: 0.2, r: 0.3, top: 0.5 } })], {
    backdrop: small ? 'room' : 'field', mood: 'day', ruler: false, ink: INK, ...(small ? { room: { home: 'living', x0: -3, x1: 3, back: -2.6, front: 4, h: 2.7, stand: null } } : {}), box: { xLo: -R - 0.7, xHi: R + 0.7, yLo: 0, yHi: strung ? 2.5 : 2 }, cam: { fit: true, frame: 1.12, yaw: 12, pitch: 24, fov: 38, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, noun, { kg: v('m') }), g = new THREE.Group(), k = strung ? clamp(0.3 / Math.max(f.h, f.L), 1, 4) : Math.min(1, (R * 0.9) / Math.max(f.L, 0.1)); f.o.scale.multiplyScalar(k); if (strung) f.o.position.y = -f.h * k * 0.5; g.add(f.o); c.add(g); tall = f.h * k; if (!small) c.add(K.country(0, 18, { back: 10, trees: 28, seed: 14 }));
      const ring = K.mesh(new THREE.TorusGeometry(R, 0.012, 8, 120).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })); ring.position.y = y || 0.02; ring.castShadow = false; c.add(ring);
      const p0 = strung ? figureOf(c, O, 'person') : null, cd = strung ? K.cord(0.007) : null; if (p0) c.add(p0.o, cd.o);
      c.live((t, d, now) => { const p = P(t), dist = W * R * t; g.position.set(p.x, p.y, p.z); g.rotation.y = -p.q + Math.PI / 2; f.step?.(dist); f.spin ? f.spin(dist) : f.roll?.(dist); if (f.person) f.live({ act: 'run', dist: (dist / f.h) * 0.55, now }); else f.live?.({ now }); if (p0) { p0.o.rotation.y = -p.q; p0.o.position.set(-0.24 * Math.cos(p.q), 0, -0.24 * Math.sin(p.q)); p0.live({ act: 'stand', now, pose: { sN: 1.75, sF: 0.2, eN: 0.1, eF: 0.3, aN: 0.05, aF: 0.1 } }); cd.set({ x: 0.36 * Math.cos(p.q), y: y - 0.12, z: 0.36 * Math.sin(p.q) }, { x: p.x, y: p.y, z: p.z }); } });
    },
    forces: (t) => { const p = P(t), yy = p.y + (strung ? 0.02 : tall * 0.6), c = Math.cos(p.q), s = Math.sin(p.q); return [arrowAt(p.x, yy, -c, 0, R * 0.6, fin(Fc) && fin(v('m')) ? said('F', Fc, 'N') : said('a', v('a'), 'm s^-2'), { z: p.z, dz: -s, ...(fin(Fc) && fin(v('m')) ? {} : { hue: 'acc' }) }), { ...arrowAt(p.x, yy, s, 0, R * 0.6, said('v', sp, 'm s^-1'), { z: p.z, dz: -c, hue: 'vel' }) }]; },
    marks: (t) => { const p = P(t); return [{ x: p.x * 0.5, y: y + 0.03, z: p.z * 0.5, label: T`${n3(r)} [m]`, small: true }]; },
  });
}

/* ── round the Earth ── */
export function roundEarth({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const r = v('r'), sp = v('v'); if (![r, sp].every(fin)) return null; const E = 1.7, R = clamp((E * r) / 6.371e6, E * 1.22, 4.6), tMax = 9, tilt = 0.32, noun = things[0]?.is || 'satellite', P = (t) => { const q = 0.7 - (TAU * clamp(t, 0, tMax)) / tMax, x = R * Math.cos(q), z = R * Math.sin(q); return { x, y: 3.4 - z * Math.sin(tilt), z: z * Math.cos(tilt), q }; };
  return like('round-earth', tMax, [mover('A', '', tMax, P, () => ({ x: sp, y: 0 }), { zAt: (t) => P(t).z, size: { lift: 0, r: 0.3, top: 0.3 } })], {
    backdrop: 'hill', mood: 'moon', ruler: false, ink: { text: '#ffffff', halo: 'rgba(8,12,24,0.85)' }, box: { xLo: -R - 0.6, xHi: R + 0.6, yLo: 3.4 - E - 0.4, yHi: 3.4 + E + 0.5 }, cam: { fit: true, frame: 1.05, yaw: 0, pitch: 8, fov: 38, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), e = O.build(objectOf('earth')), bx = new THREE.Box3().setFromObject(e), z = bx.getSize(new THREE.Vector3()), q = new THREE.Group(); e.position.sub(bx.getCenter(new THREE.Vector3())); q.add(e); { const w = /\b(mars|moon|venus|jupiter|saturn|mercury|sun|neptune|uranus)\b/.exec(words)?.[1], col = { mars: [0xc1603a, 0xa04a2c], moon: [0xb9b9b4, 0x97978f], venus: [0xe3c98a, 0xcfae66], jupiter: [0xd9b48c, 0xb07f58], saturn: [0xe4cf98, 0xc9ad6c], mercury: [0xa49a90, 0x857b72], sun: [0xffc640, 0xffa51f], neptune: [0x3f66d8, 0x2f4fb4], uranus: [0x8fd3da, 0x74bcc6] }[w]; if (col && !/\bearth\b/.test(words)) { e.visible = false; const s = Math.max(z.x, z.z) / 2, rn = K.rng(9), b = K.mesh(new THREE.SphereGeometry(s, 64, 44), w === 'sun' ? new THREE.MeshBasicMaterial({ color: col[0] }) : K.matt(col[0], { roughness: 1 })); q.add(b); if (/jupiter|saturn|venus|neptune|uranus/.test(w)) for (const a of [-0.7, -0.4, -0.12, 0.2, 0.5, 0.8]) { const t = K.mesh(new THREE.SphereGeometry(s * 1.003, 64, 6, 0, TAU, Math.PI / 2 - a, 0.13), K.matt(col[1], { roughness: 1 }), false); q.add(t); } else if (w !== 'sun') for (let i = 0; i < 26; i++) { const u = 2 * rn() - 1, f = TAU * rn(), k = Math.sqrt(1 - u * u), r = s * (0.05 + 0.16 * rn()), d = K.mesh(new THREE.SphereGeometry(r, 18, 12), K.matt(col[1], { roughness: 1 }), false), n = new THREE.Vector3(k * Math.cos(f), u, k * Math.sin(f)); d.scale.z = 0.06; d.position.copy(n).multiplyScalar(s * 1.0); d.lookAt(n.multiplyScalar(3 * s)); q.add(d); } if (w === 'mars') for (const y of [1, -1]) { const p = K.mesh(new THREE.SphereGeometry(s * 1.005, 40, 10, 0, TAU, y > 0 ? 0 : Math.PI - 0.3, 0.3), K.matt(0xf4efe6), false); q.add(p); } if (w === 'saturn') { const r = K.mesh(new THREE.RingGeometry(s * 1.18, s * 1.42, 90), new THREE.MeshStandardMaterial({ color: 0xd8c08a, side: THREE.DoubleSide, roughness: 1 }), false); r.rotation.x = Math.PI / 2; q.add(r); } } } q.scale.setScalar((2 * E) / Math.max(z.x, z.z)); q.position.y = 3.4; q.rotation.z = -0.4; c.add(q);
      const halo = K.mesh(new THREE.SphereGeometry(E * 1.035, 48, 32), new THREE.MeshBasicMaterial({ color: 0x7fb8ff, transparent: true, opacity: 0.16, side: THREE.BackSide, depthWrite: false }), false); halo.position.y = 3.4; c.add(halo);
      const st = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 420), M = new THREE.Matrix4(), rnd = K.rng(17); for (let i = 0; i < 420; i++) { const s = 0.035 + 0.06 * rnd(); M.makeScale(s, s, s); M.setPosition((rnd() - 0.5) * 120, (rnd() - 0.35) * 70, -38 - rnd() * 14); st.setMatrixAt(i, M); } c.add(st);
      const pts = Array.from({ length: 161 }, (_, i) => { const p = P((i / 160) * tMax); return new THREE.Vector3(p.x, p.y, p.z); }), path = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.012, 6), new THREE.MeshBasicMaterial({ color: 0x9ad7c8, transparent: true, opacity: 0.75 }), false); c.add(path);
      const f = figureOf(c, O, noun), g = new THREE.Group(), s = 0.62 / Math.max(f.h, f.L); f.o.position.y = -f.h / 2; g.add(f.o); g.scale.setScalar(s); c.add(g); c.live((t) => { const p = P(t); g.position.set(p.x, p.y, p.z); g.rotation.y = -p.q; q.rotation.y = 0.05 * t; });
    },
    forces: (t) => { const p = P(t), q = p.q, d = [Math.sin(q), Math.cos(q) * Math.sin(tilt), -Math.cos(q) * Math.cos(tilt)], i = [-Math.cos(q), Math.sin(q) * Math.sin(tilt), -Math.sin(q) * Math.cos(tilt)], hid = p.z < 0 && Math.hypot(p.x, p.y - 3.4) < E; return hid ? [] : [{ ...arrowAt(p.x, p.y, d[0], d[1], 1.1, said('v', sp, 'm s^-1'), { z: p.z, dz: d[2], hue: 'vel' }) }, arrowAt(p.x, p.y, i[0], i[1], 0.85, 'Gravity', { z: p.z, dz: i[2] })]; },
    marks: () => [],
  });
}

/* ── a hose and whoever holds it: the water one way, its push the other ── */
export function hosing({ words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const F1 = v('F'), sp = v('v'), q = v('q'); if (![F1, sp].every(fin)) return null; const tMax = 5, hx = 0.62, hy = 1.12, up = 0.22, V = 9, wallX = 7.2, pt = (s) => ({ x: hx + V * Math.cos(up) * s, y: hy + V * Math.sin(up) * s - 4.9 * s * s }), sEnd = wallX / (V * Math.cos(up)), fire = /\bfire|hose\b/.test(words);
  return like('hosing', tMax, [mover('A', '', tMax, () => ({ x: hx, y: hy }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.2, top: 0.6 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -2.6, xHi: 6, yLo: 0, yHi: 3.2 }, cam: { fit: true, frame: 1.05, yaw: 16, pitch: 8, fov: 38, lookY: 0.45, lim: 65 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), who = figureOf(c, O, fire ? 'firefighter' : 'person'), red = K.paint(0xc0332b), brass = K.M.brass; c.add(who.o, K.country(0, 26, { back: 12, trees: 32, seed: 23 })); const yard = K.rounded(40, 0.04, 7, 0.01, K.M.concrete); yard.position.y = -0.018; c.add(yard);
      const nz = K.mesh(new THREE.CylinderGeometry(0.028, 0.05, 0.42, 20), brass); nz.position.set(hx - 0.2, hy - 0.045, 0.02); nz.rotation.z = -Math.PI / 2 + up; c.add(nz);
      const hose = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[hx - 0.4, hy - 0.09, 0.02], [0.02, 0.92, 0.24], [-0.4, 0.4, 0.3], [-0.9, 0.06, 0.25], [-1.6, 0.05, -0.35], [-2.6, 0.05, 0.3], [-4.4, 0.05, -0.8], [-7, 0.05, -1.4]].map((p) => new THREE.Vector3(...p))), 120, 0.045, 12), red); c.add(hose);
      if (fire) { const e = O.build(objectOf('fire engine')); e.position.set(-6.2, 0, -3.4); e.rotation.y = 0.25; c.add(e); }
      const water = new THREE.MeshStandardMaterial({ color: 0xbfe3f2, roughness: 0.15, transparent: true, opacity: 0.82 }), core = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const p = pt((i / 23) * sEnd * 0.8); return new THREE.Vector3(p.x, p.y, 0.02); })), 60, 0.03, 8), water, false); c.add(core);
      const n = 260, dr = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), water, n), M = new THREE.Matrix4(), rnd = K.rng(5), sd = Array.from({ length: n }, () => [rnd(), rnd() - 0.5, rnd() - 0.5, 0.5 + rnd()]); c.add(dr);
      c.live((t, d, now) => { who.live({ act: 'stand', now, pose: { sN: 1.05, sF: 0.75, eN: 0.35, eF: 0.75, lean: 0.16, hN: 0.35, hF: -0.35, kN: 0.35, kF: 0.12, aN: 0.02, aF: 0.02 } }); sd.forEach(([a, b, e, s], i) => { const q1 = (a + t * 1.4) % 1, p = pt(q1 * sEnd * 1.25), w = 0.03 + 0.34 * q1 * q1; if (p.y < 0.03) p.y = 0.03; M.makeScale(s, s, s); M.setPosition(p.x, Math.max(0.03, p.y + b * w), 0.02 + e * w); dr.setMatrixAt(i, M); }); dr.instanceMatrix.needsUpdate = true; });
    },
    forces: () => [arrowAt(hx - 0.42, hy + 0.14, -Math.cos(up), -Math.sin(up) * 0.3, 1.3, said('F', F1, 'N'), { z: 0.3 }), { ...arrowAt(hx + 0.35, hy + 0.42, Math.cos(up), 0, 1.6, said('v', sp, 'm s^-1'), { z: 0.2, hue: 'vel' }) }],
    marks: () => (fin(q) ? [{ x: 3.4, y: 0.35, z: 0.9, label: T`${n3(q)} [kg s^-1]` }] : []),
  });
}

/* ── the same spring twice: with nothing on it, and with its load ── */
export function springPair({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const L = v('L'), D = v('D'), x = v('x'), F1 = v('F'); if (![L, D, x].every(fin) || !(D > L)) return null; const k = Math.min(0.95 / D, 5), l = L * k, d = D * k, top = 2.15, tMax = 4, xs = [-0.55, 0.55], sAt = (t) => (t < 0.7 ? 0 : 1 - Math.exp(-2.2 * (t - 0.7)) * Math.cos(9 * (t - 0.7))), lenAt = (t) => l + (d - l) * (t >= tMax - 0.02 ? 1 : sAt(t)), noun = things[0]?.is || 'load';
  return like('spring-pair', tMax, [mover('A', '', tMax, (t) => ({ x: xs[1], y: top - lenAt(t) }), () => ({ x: 0, y: 0 }), { size: { lift: -0.1, r: 0.12, top: 0.05 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, ink: INK, room: { x0: -2.4, x1: 2.4 }, box: { xLo: -1.25, xHi: 1.45, yLo: 0.5, yHi: top + 0.25 }, cam: { fit: true, frame: 1.08, yaw: 10, pitch: 4, fov: 36, lookY: 0.52, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), bench = 0.78; c.add(K.bench(-1.7, 1.7, bench, 0.8)); const pole = K.mesh(new THREE.CylinderGeometry(0.02, 0.02, top - bench + 0.1, 16), K.M.steel), foot = K.rounded(0.44, 0.04, 0.3, 0.01, K.M.iron), arm = K.mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.5, 14).rotateZ(Math.PI / 2), K.M.steel); pole.position.set(0, (top + bench + 0.1) / 2, -0.1); foot.position.set(0, bench + 0.02, -0.08); arm.position.set(0, top + 0.016, 0); const boss = K.rounded(0.07, 0.07, 0.14, 0.01, K.M.iron); boss.position.set(0, top + 0.016, -0.05); c.add(pole, foot, arm, boss);
      const coil = () => { const n = 16, pts = Array.from({ length: n * 20 + 1 }, (_, i) => { const u = i / (n * 20), a = u * n * TAU, e = Math.min(1, u * 14, (1 - u) * 14); return new THREE.Vector3(0.05 * e * Math.cos(a), -u, 0.05 * e * Math.sin(a)); }); return K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 760, 0.0065, 7), K.M.satin); }, A = coil(), B = coil(); A.position.set(xs[0], top, 0); B.position.set(xs[1], top, 0); A.scale.y = l; c.add(A, B);
      const f = figureOf(c, O, /load|spring/.test(noun) ? 'load' : noun, { kg: v('m') || 1 }), s = clamp(0.26 / Math.max(f.h, f.L), 0.05, 4), g = new THREE.Group(); f.o.scale.multiplyScalar(s); f.o.position.y = -f.h * s; g.add(f.o); c.add(g); c.live((t) => { B.scale.y = lenAt(t); g.position.set(xs[1], top - lenAt(t), 0); });
      for (const [yy, x0, x1] of [[top - l, xs[0] - 0.1, xs[1] + 0.35], [top - d, xs[1] - 0.12, xs[1] + 0.35]]) for (let q = x0; q < x1; q += 0.06) { const m = K.mesh(new THREE.BoxGeometry(0.032, 0.004, 0.004), new THREE.MeshBasicMaterial({ color: 0x3a3f46 }), false); m.position.set(q, yy, 0.09); c.add(m); }
    },
    forces: (t) => (fin(F1) ? [arrowAt(xs[1] - 0.12, top - lenAt(t), 0, 1, 0.42, said('F', F1, 'N'), { z: 0.12 }), arrowAt(xs[1] + 0.02, top - lenAt(t) - 0.2, 0, -1, 0.42, T`${n3(F1)} [N]`, { z: 0.2 })] : []),
    marks: () => [{ x: xs[0] + 0.12, y: top - l / 2, z: 0.05, label: T`${n3(L)} [m]`, small: true }, { x: xs[1] + 0.3, y: top - (l + d) / 2, z: 0.05, label: said('x', x, 'm'), small: true }, { x: xs[1] + 0.3, y: top - l * 0.4, z: 0.05, label: T`${n3(D)} [m]`, small: true }],
  });
}

/* ── a rod on its pivot, a load hung from the short end ── */
export function onPivot({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const L = v('L'), d = v('d'), m = v('m'), M = v('M'), R = v('R'), g = v('g') || 9.8; if (![L, d, m, M].every(fin) || !(d > 0 && d < L)) return null; const k = 3.4 / L, l = 3.4, a = d * k, y = 1.35, W1 = m * g, W2 = M * g, big = Math.max(W1, W2, R || 0), len = (f) => 0.25 + (0.5 * f) / big, tMax = 4;
  return like('on-pivot', tMax, [mover('A', '', tMax, () => ({ x: l / 2 - a, y }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.3, top: 0.1 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, ink: INK, room: { x0: -a - 1.6, x1: l - a + 1.6 }, box: { xLo: -a - 0.45, xHi: l - a + 0.4, yLo: 0.2, yHi: y + 1 }, cam: { fit: true, frame: 1.08, yaw: 12, pitch: 6, fov: 36, lookY: 0.52, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), sh = new THREE.Shape([[-0.2, 0], [0.2, 0], [0.012, 0.36], [-0.012, 0.36]].map((p) => new THREE.Vector2(...p))), w = K.mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false }), K.paint(0xc8322c)), st = K.rounded(0.62, y - 0.045 - 0.36, 0.5, 0.02, K.M.darkWood); st.position.y = (y - 0.405) / 2; w.position.set(0, y - 0.405, -0.12); c.add(st, w);
      const rod = K.rounded(l, 0.09, 0.13, 0.012, K.M.oak); rod.position.set(l / 2 - a, 0, 0); const arm = new THREE.Group(); arm.add(rod); for (const x of [-a, l - a]) { const cp = K.rounded(0.05, 0.1, 0.14, 0.01, K.M.brass); cp.position.x = x; arm.add(cp); }
      const f = figureOf(c, O, 'load', { kg: M }), s = clamp(0.32 / Math.max(f.h, f.L), 0.1, 3), q = new THREE.Group(), cd = K.mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 8), K.M.cord); f.o.scale.multiplyScalar(s); f.o.position.y = -0.34 - f.h * s; cd.position.y = -0.17; q.add(cd, f.o); q.position.set(-a + 0.03, 0, 0); arm.position.y = y; c.add(arm); arm.add(q); c.live((t) => { const e = t < tMax * 0.75 ? 0.03 * Math.sin(3 * t) * Math.exp(-1.1 * t) : 0; arm.rotation.z = e; q.rotation.z = -e; });
    },
    forces: () => [arrowAt(0, y + 0.06, 0, 1, len(R ?? W1 + W2), fin(R) ? said('R', R, 'N') : 'R', { z: 0.2 }), arrowAt(l / 2 - a, y, 0, -1, len(W1), T`${n3(W1)} [N]`, { z: 0.2 }), arrowAt(-a + 0.03, y - 0.5, 0, -1, len(W2), T`${n3(W2)} [N]`, { z: 0.3 })],
    marks: () => [{ x: -a / 2, y: y + 0.12, z: 0.1, label: T`${n3(d)} [m]`, small: true }, { x: (l / 2 - a) / 2, y: y + 0.12, z: 0.1, label: T`${n3(L / 2 - d)} [m]`, small: true }, { x: -a, y: y + 0.05, z: 0.1, label: 'A', small: true }],
  });
}

/* ── over the top of a hump-backed bridge ── */
export function overHump({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const r = v('r'), sp = v('v') ?? v('V'), m = v('m'), Rn = v('R'), g = v('g') || 9.8; if (!(r > 0) || !(sp > 0)) return null; const Rr = clamp(r, 16, 34), half = 0.42, noun = things[0]?.is || 'car', rise = Rr * (1 - Math.cos(half)), H = rise + 0.5, tMax = clamp((2 * half * Rr) / sp, 2.6, 6), ph = (t) => -half + (2 * half * clamp(t, 0, tMax)) / tMax, P = (a, up = 0) => ({ x: (Rr + up) * Math.sin(a), y: H - Rr + (Rr + up) * Math.cos(a) }), xe = Rr * Math.sin(half), W = fin(m) ? m * g : null, big = Math.max(W || 1, Rn || 0);
  return like('over-hump', tMax, [mover('A', '', tMax, (t) => P(ph(t)), (t) => ({ x: sp * Math.cos(ph(t)), y: -sp * Math.sin(ph(t)) }), { size: { lift: 0.7, r: 2.2, top: 1.6 } })], {
    backdrop: 'hill', mood: 'day', ruler: false, ink: INK, box: { xLo: -xe * 0.95, xHi: xe * 0.95, yLo: -1, yHi: H + 4.6 }, cam: { fit: true, frame: 1.02, yaw: 16, pitch: 7, fov: 40, lookY: 0.42, lim: 75 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), wide = 6.4, stone = K.matt(0xa79c88, { roughness: 1 }), dark = K.matt(0x8c8170, { roughness: 1 }), arc = (up, n = 60, a0 = -half, a1 = half) => Array.from({ length: n + 1 }, (_, i) => { const p = P(a0 + ((a1 - a0) * i) / n, up); return new THREE.Vector2(p.x, p.y); });
      const gr = K.mesh(new THREE.PlaneGeometry(1400, 1400), c.grass(150, 150), false); gr.rotation.x = -Math.PI / 2; gr.position.y = -0.04; gr.receiveShadow = true; c.add(gr); const riv = K.mesh(new THREE.PlaneGeometry(8.4, 300).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x3f86a3, roughness: 0.12, clearcoat: 1 }), false); riv.position.y = 0.02; c.add(riv); for (const x of [-4.6, 4.6]) { const b = K.rounded(1.2, 0.25, 300, 0.1, K.matt(0x9a8560, { roughness: 1 })); b.position.set(x, 0, 0); c.add(b); }
      // the bridge: its two faces with an arch through them, the road over it, a parapet either side
      const face = new THREE.Shape(); face.moveTo(-xe, -0.1); for (const p of arc(-0.08)) face.lineTo(p.x, p.y); face.lineTo(xe, -0.1); face.closePath(); const w0 = 3.6, h0 = Math.min(H - 0.75, 3), hole = new THREE.Path(); hole.moveTo(-w0, -0.09); for (let i = 0; i <= 30; i++) { const a = Math.PI - (i / 30) * Math.PI; hole.lineTo(w0 * Math.cos(a), h0 * Math.sin(a)); } hole.closePath(); face.holes.push(hole); const body = K.mesh(new THREE.ExtrudeGeometry(face, { depth: wide, bevelEnabled: false, curveSegments: 40 }), stone); body.position.z = -wide / 2; c.add(body);
      for (const z of [wide / 2 + 0.02, -wide / 2 - 0.02]) for (let i = 0; i <= 18; i++) { const a = Math.PI - (i / 18) * Math.PI, q = K.rounded(0.55, 0.5, 0.12, 0.03, i % 2 ? dark : stone); q.position.set((w0 + 0.22) * Math.cos(a), (h0 + 0.22) * Math.sin(a), z); q.rotation.z = a; c.add(q); }
      const strip = (up, z0, z1, mat, a0 = -half, a1 = half, y = 0) => { const pts = arc(up, 60, a0, a1), geo = new THREE.BufferGeometry(), pos = [], idx = []; pts.forEach((p, i) => { pos.push(p.x, p.y + y, z0, p.x, p.y + y, z1); if (i) { const b = i * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); } }); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const q = K.mesh(geo, mat, false); q.material.side = THREE.DoubleSide; q.receiveShadow = true; c.add(q); };
      strip(0, -wide / 2 + 0.35, wide / 2 - 0.35, K.matt(0x55585c, { roughness: 0.9 })); for (let i = 0; i < 9; i++) { const a = -half + 0.04 + (i / 9) * 2 * half; strip(0.02, -0.07, 0.07, K.matt(0xf1efe4), a, a + 0.045); }
      for (const z of [-wide / 2 + 0.17, wide / 2 - 0.17]) { const s = new THREE.Shape(); arc(-0.05).forEach((p, i) => (i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y))); arc(z > 0 ? 0.42 : 0.75).reverse().forEach((p) => s.lineTo(p.x, p.y)); s.closePath(); const q = K.mesh(new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: false }), dark); q.position.z = z - 0.16; c.add(q); }
      for (const s of [-1, 1]) { const rd = K.mesh(new THREE.PlaneGeometry(90, wide - 0.7).rotateX(-Math.PI / 2), K.matt(0x55585c, { roughness: 0.9 }), false), e = P(s * half); rd.position.set(s * (xe + 44), 0.03, 0); c.add(rd); const bank = K.mesh(new THREE.BoxGeometry(e.y > 0.1 ? 5 : 0.1, 0.05, wide - 0.7), K.matt(0x55585c, { roughness: 0.9 })); bank.position.set(s * (xe + 2.3), e.y / 2, 0); bank.rotation.z = -s * Math.atan2(e.y, 4.6); c.add(bank); }
      const tr = K.country(0, 40, { back: 14, trees: 40, seed: 12 }); c.add(tr); const f = figureOf(c, O, noun), q = new THREE.Group(); q.add(f.o); q.position.z = 0; c.add(q); c.live((t, d, now) => { const a = ph(t), p = P(a); q.position.set(p.x, p.y + 0.02, 0); q.rotation.z = -a; const s = Rr * a; f.spin ? f.spin(s) : f.roll?.(s); f.live?.({ act: 'stand', now }); });
    },
    forces: (t) => { const a = ph(t), p = P(a, 0.7), near = Math.abs(a) < 0.09, L = (x) => 1.1 + (1.6 * x) / big, o = [{ ...arrowAt(p.x + 2.4 * Math.cos(a), p.y - 2.4 * Math.sin(a), Math.cos(a), -Math.sin(a), 2.2, said('v', sp, 'm s^-1'), { z: 1.2, hue: 'vel' }) }]; if (fin(W)) o.push(arrowAt(p.x, p.y, 0, -1, L(W) * 0.75, T`${n3(W)} [N]`, { z: 1.4 })); if (near && fin(Rn)) o.push(arrowAt(p.x, p.y + 0.8, 0, 1, L(Rn), said('R', Rn, 'N'), { z: 1.4 })); return o; },
    marks: () => [{ x: 0, y: H - 0.5, z: 3.5, label: T`r = ${n3(r)} [m]`, small: true }],
  });
}

/* ── down off a wall and brought to rest on bent knees ── */
export function bentKnees({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const h = v('h'), d = v('d'), m = v('m'), vl = v('v'), F1 = v('F'), g = v('g') || 9.8; if (![h, d, m, vl, F1].every(fin)) return null; const H = clamp(h, 0.7, 6), t0 = 0.9, tf = Math.sqrt((2 * h) / g), ts = (2 * d) / vl, slow = clamp(0.9 / ts, 1, 6), tl = t0 + tf, tMax = tl + ts * slow + 1.5, noun = things[0]?.is || 'person', edge = -0.45;
  const fall = (t) => (t < t0 ? 0 : t < tl ? 0.5 * g * (t - t0) ** 2 : h), dip = (t) => { const q = clamp((t - tl) / slow, 0, ts); return t < tl ? 0 : vl * q - (0.5 * vl * q * q) / ts; }, feet = (t) => Math.max(0, H - (fall(t) * H) / h), x = (t) => edge - 0.15 + 0.95 * clamp((t - t0 + 0.25) / (tf + 0.25), 0, 1);
  return like('bent-knees', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: feet(t) }), (t) => ({ x: 0, y: t < t0 || t > tl ? 0 : -g * (t - t0) }), { size: { lift: 0.9, r: 0.3, top: 1.9 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -2.1, xHi: 2.6, yLo: 0, yHi: H + 2.1 }, cam: { fit: true, frame: 1.05, yaw: 18, pitch: 6, fov: 38, lookY: 0.48, lim: 65 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), W = K.rounded(1.1, H, 2.6, 0.03, K.matt(0xa9634c, { roughness: 1 })), cap = K.rounded(1.24, 0.09, 2.74, 0.02, K.M.concrete), jn = K.matt(0xd9cbb8, { roughness: 1 }), rows = Math.floor(H / 0.16), im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.105, 0.012, 2.605), jn, rows), M4 = new THREE.Matrix4(); W.position.set(edge - 0.55, H / 2 - 0.045, -0.85); cap.position.set(edge - 0.55, H - 0.045, -0.85); for (let i = 0; i < rows; i++) im.setMatrixAt(i, M4.makeTranslation(edge - 0.55, (i + 1) * 0.16 - 0.05, -0.85)); c.add(W, cap, im, K.country(0, 24, { back: 11, trees: 30, seed: 29 }));
      const f = figureOf(c, O, noun), q = new THREE.Group(); q.add(f.o); c.add(q); c.live((t, dn, now) => { const u = dip(t) / Math.max(d, 1e-9), bend = Math.acos(clamp(1 - (u * Math.min(d, 0.38 * f.h)) / (0.47 * f.h), -1, 1)), air = t >= t0 && t < tl; q.position.set(x(t), feet(t) - (t >= tl ? 0.47 * f.h * (1 - Math.cos(bend)) : 0), 0); if (f.person) f.live({ act: 'stand', now, pose: air ? { hN: 0.35, hF: 0.2, kN: 0.45, kF: 0.4, sN: 1.5, sF: 1.3, eN: 0.3, eF: 0.3, aN: 0.5, aF: 0.5, lean: 0.06 } : { hN: bend * 1.02, hF: bend * 0.98, kN: 2 * bend, kF: 2 * bend, sN: 0.1 + bend, sF: 0.1 + bend, eN: 0.3, eF: 0.3, aN: 0.12, aF: 0.12, lean: 0.32 * bend } }); });
    },
    forces: (t) => { const y = feet(t), W = m * g, L = (f) => 0.4 + (1.1 * f) / Math.max(F1, W), o = [arrowAt(x(t) + 0.02, y + 0.95 - dip(t) * 0.8, 0, -1, L(W), T`${n3(W)} [N]`, { z: 0.35 })]; if (t >= tl) o.push(arrowAt(x(t) + 0.42, 0.05, 0, 1, L(F1), said('F', F1, 'N'), { z: 0.35 })); else if (t > t0 + 0.6 * tf) o.push({ ...arrowAt(x(t) + 0.45, y + 0.9, 0, -1, 0.85, t > tl - 0.06 ? said('v', vl, 'm s^-1') : 'v', { z: 0.35, hue: 'vel' }) }); return o; },
    marks: () => [{ x: edge - 1.35, y: H, z: 0.5, label: T`${n3(h)} [m]` }],
  });
}
