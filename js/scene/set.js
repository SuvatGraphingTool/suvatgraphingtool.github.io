// scene/set.js — the SET: what the place is, as parameters, beside the physics.
//
// The course (js/scene/ir.js) is what the motion touches: the ground, the cliff edge, the
// water. The set is everything a person drawing the scene would put round it, and how it
// looks: a highway of three lanes with a central barrier, a road 3 m wide, a runway with its
// threshold markings, a lighthouse on the headland. The engine never reads it (rule 4): no
// piece of the set changes a number. Every piece has its parameters, each with a unit, a
// default, a range — so "the road is 3 m wide" is one value changed, and nothing else.
//
// set: [{ kind, along?: [from, to] (m, along the course), side?: 'near'|'far'|'both'|'under',
//         at?: [x, y, z] (m), ...its own parameters }]
// A kind not in the registry is an ASSEMBLY: parts made of shapes, at real sizes.

const fin = (x) => typeof x === 'number' && Number.isFinite(x);

// p(unit, default, min, max) — a number; e(choices, default) — one of a list; b(default) — yes or no
const p = (unit, d, min, max) => ({ type: 'number', unit, default: d, min, max });
const e = (choices, d) => ({ type: 'enum', choices, default: d ?? choices[0] });
const b = (d) => ({ type: 'bool', default: d });
const COMMON = { along: { type: 'span' }, side: e(['near', 'far', 'both', 'under', 'behind', 'ahead'], 'far'), at: { type: 'point' }, colour: { type: 'colour' }, label: { type: 'text' } };

/** every set piece there is, with what can be said about it */
export const PIECES = {
  // roads and the ways things travel
  road:      { what: 'a two-way road', params: { width: p('m', 7.3, 2, 40), lanes: p('', 2, 1, 8), surface: e(['tarmac', 'concrete', 'gravel', 'dirt', 'cobbles', 'snow']), markings: e(['centre', 'lanes', 'none', 'double yellow']), kerb: b(true), pavement: b(true), verge: e(['grass', 'none', 'gravel']), lamps: b(true) } },
  street:    { what: 'a town street with houses', params: { width: p('m', 6.5, 3, 20), houses: b(true), parkedCars: b(true), pavement: b(true), lamps: b(true) } },
  highway:   { what: 'a dual carriageway or motorway', params: { lanes: p('', 3, 1, 6), laneWidth: p('m', 3.65, 2.5, 4.5), centralBarrier: b(true), hardShoulder: b(true), crashBarrier: b(true), signs: b(true), lighting: b(true), traffic: e(['none', 'light', 'busy'], 'light') } },
  runway:    { what: 'an airport runway', params: { width: p('m', 45, 18, 80), length: p('m', 2500, 300, 5000), markings: e(['full', 'threshold', 'none'], 'full'), lights: b(true), taxiway: b(true), terminal: b(true), windsock: b(true) } },
  railway:   { what: 'a railway line', params: { tracks: p('', 2, 1, 6), gauge: p('m', 1.435, 0.6, 1.7), overhead: b(false), fence: b(true), platform: b(false) } },
  track:     { what: 'a running track', params: { lanes: p('', 8, 1, 10), laneWidth: p('m', 1.22, 1, 1.5), colour: { type: 'colour', default: '#b5452f' } } },
  path:      { what: 'a footpath', params: { width: p('m', 2, 0.5, 6), surface: e(['gravel', 'tarmac', 'dirt', 'boards']) } },
  bridge:    { what: 'a bridge', params: { span: p('m', 40, 3, 2000), height: p('m', 12, 1, 300), deck: e(['road', 'rail', 'foot']), style: e(['beam', 'arch', 'suspension', 'truss']), railing: b(true) } },
  // ground and water
  field:     { what: 'open grassland or farmland', params: { crop: e(['grass', 'wheat', 'ploughed', 'meadow']), hedges: b(true), trees: p('', 6, 0, 200) } },
  park:      { what: 'a park', params: { trees: p('', 12, 0, 200), benches: b(true), paths: b(true), pond: b(false) } },
  sea:       { what: 'the sea', params: { waves: e(['calm', 'choppy', 'rough'], 'calm'), boats: p('', 3, 0, 30), stacks: b(true), headland: b(true) } },
  beach:     { what: 'a beach', params: { width: p('m', 30, 5, 300), sand: e(['golden', 'pale', 'shingle']), umbrellas: b(false) } },
  river:     { what: 'a river', params: { width: p('m', 20, 2, 2000), flow: e(['still', 'slow', 'fast']), banks: e(['grass', 'stone', 'reeds']), trees: b(true) } },
  lake:      { what: 'a lake or pond', params: { width: p('m', 80, 3, 5000), reeds: b(true) } },
  snow:      { what: 'snow-covered ground', params: { depth: p('m', 0.4, 0, 5), trees: p('', 10, 0, 200), tracks: b(true) } },
  ice:       { what: 'an ice rink or frozen lake', params: { width: p('m', 30, 5, 200), boards: b(true), markings: b(true) } },
  desert:    { what: 'desert', params: { dunes: b(true), cacti: b(false) } },
  hill:      { what: 'a hill', params: { height: p('m', 30, 2, 1000), trees: p('', 6, 0, 200) } },
  mountain:  { what: 'mountains behind', params: { height: p('m', 800, 100, 9000), snowCap: b(true) } },
  // built things
  building:  { what: 'a building', params: { height: p('m', 12, 2, 830), width: p('m', 15, 2, 300), depth: p('m', 12, 2, 300), floors: p('', 4, 1, 160), style: e(['office', 'flats', 'house', 'warehouse', 'school', 'hangar', 'barn']), windows: b(true) } },
  house:     { what: 'a house', params: { height: p('m', 8, 3, 20), width: p('m', 9, 4, 30), garden: b(true) } },
  tower:     { what: 'a tower', params: { height: p('m', 40, 3, 600), radius: p('m', 4, 0.5, 60), style: e(['stone', 'lighthouse', 'control', 'water', 'radio', 'church']) } },
  wall:      { what: 'a wall', params: { height: p('m', 2, 0.2, 30), thickness: p('m', 0.3, 0.05, 5), length: p('m', 10, 0.5, 500), material: e(['brick', 'stone', 'concrete', 'wood']) } },
  fence:     { what: 'a fence', params: { height: p('m', 1.2, 0.3, 5), style: e(['post and wire', 'picket', 'panel', 'chain link']) } },
  hedge:     { what: 'a hedge', params: { height: p('m', 1.6, 0.5, 5), gate: b(false) } },
  carpark:   { what: 'a car park', params: { spaces: p('', 20, 1, 500), cars: p('', 8, 0, 500) } },
  station:   { what: 'a railway station platform', params: { length: p('m', 120, 10, 500), canopy: b(true), people: p('', 6, 0, 200) } },
  // indoors
  room:      { what: 'a room', params: { width: p('m', 5, 2, 50), depth: p('m', 4, 2, 50), height: p('m', 2.6, 2, 15), floor: e(['wood', 'carpet', 'tiles', 'concrete']), window: b(true) } },
  lab:       { what: 'a school laboratory', params: { benches: p('', 3, 1, 12), stools: b(true), board: b(true) } },
  gym:       { what: 'a sports hall', params: { width: p('m', 18, 8, 60), height: p('m', 7, 4, 20), markings: b(true) } },
  table:     { what: 'a table', params: { height: p('m', 0.75, 0.3, 1.5), width: p('m', 1.6, 0.4, 6), depth: p('m', 0.8, 0.3, 3), material: e(['wood', 'metal', 'lab'], 'wood') } },
  // sky and time
  sky:       { what: 'the sky and the light', params: { time: e(['day', 'morning', 'evening', 'sunset', 'night']), weather: e(['clear', 'cloudy', 'overcast', 'rain', 'snow', 'fog']), wind: e(['still', 'breezy', 'windy']) } },
  // anything else, made of shapes
  assembly:  { what: 'anything else, built from shapes', params: { name: { type: 'text' }, parts: { type: 'parts' } } },
  trees:     { what: 'a line or clump of trees', params: { count: p('', 8, 1, 200), kind: e(['oak', 'pine', 'palm', 'birch', 'spruce', 'mixed']), height: p('m', 12, 2, 60) } },
  crowd:     { what: 'people watching', params: { count: p('', 20, 1, 500) } },
};

const SHAPES = new Set(['box', 'cylinder', 'sphere', 'cone', 'wedge', 'torus', 'capsule', 'plane']);

/** real sizes, metres: what each thing is, unless the question says otherwise (length, width, height) */
export const SIZES = {
  car: [4.5, 1.8, 1.5], taxi: [4.6, 1.8, 1.5], van: [5.3, 2, 2.3], jeep: [4.4, 1.9, 1.8], bus: [12, 2.55, 3.1], coach: [12.5, 2.55, 3.6], lorry: [12, 2.5, 3.8], truck: [9, 2.5, 3.6],
  train: [20, 2.8, 3.9], tram: [30, 2.65, 3.4], bicycle: [1.8, 0.6, 1.1], motorbike: [2.1, 0.8, 1.2], skateboard: [0.8, 0.2, 0.12], scooter: [1.1, 0.4, 1.1],
  plane: [37.6, 35.8, 11.8], aeroplane: [37.6, 35.8, 11.8], jet: [37.6, 35.8, 11.8], glider: [7, 15, 1.5], helicopter: [17, 3, 4.4], drone: [0.35, 0.35, 0.1], 'hot-air balloon': [18, 18, 25], balloon: [18, 18, 25],
  boat: [6, 2.2, 1.5], ship: [180, 28, 40], yacht: [12, 4, 16], ferry: [120, 24, 30], canoe: [4.5, 0.8, 0.4],
  person: [0.5, 0.35, 1.75], man: [0.5, 0.35, 1.78], woman: [0.5, 0.35, 1.64], child: [0.4, 0.3, 1.3], skier: [1.7, 0.5, 1.75], goat: [1.3, 0.4, 0.8], horse: [2.4, 0.6, 1.6], dog: [0.9, 0.3, 0.6], monkey: [0.6, 0.3, 0.6],
  ball: [0.22, 0.22, 0.22], football: [0.22, 0.22, 0.22], 'tennis ball': [0.067, 0.067, 0.067], 'cricket ball': [0.072, 0.072, 0.072], 'golf ball': [0.043, 0.043, 0.043], basketball: [0.24, 0.24, 0.24],
  stone: [0.08, 0.08, 0.06], rock: [0.4, 0.4, 0.35], apple: [0.08, 0.08, 0.08], phone: [0.15, 0.075, 0.008], bowl: [0.18, 0.18, 0.07], board: [1.2, 0.3, 0.02], plank: [2.4, 0.2, 0.05], brick: [0.215, 0.1, 0.065],
  parcel: [0.4, 0.3, 0.25], box: [0.5, 0.5, 0.5], crate: [1.2, 1, 1], bullet: [0.03, 0.009, 0.009], arrow: [0.75, 0.01, 0.01], javelin: [2.6, 0.03, 0.03], dart: [0.15, 0.01, 0.01], rocket: [1.5, 0.15, 0.15],
  crane: [12, 4, 40], cliff: [0, 0, 40], well: [1.4, 1.4, 20], tree: [6, 6, 14], lamp: [0.3, 0.3, 8], lighthouse: [8, 8, 30], house: [9, 8, 8],
  lane: [0, 3.65, 0], road: [0, 7.3, 0], runway: [2500, 45, 0], pitch: [105, 68, 0], tennis_court: [23.77, 10.97, 0], basketball_court: [28, 15, 0],
};
/** typical masses, kg: what a thing weighs when the question does not say (each use is said, as assumed) */
export const MASSES = {
  'propeller plane': 1100, 'propellor plane': 1100, 'prop plane': 1100, 'small plane': 1100, 'light plane': 1100, 'light aircraft': 1100, cessna: 1100, glider: 400, plane: 70000, aeroplane: 70000, airplane: 70000, jet: 70000, airliner: 70000, 'fighter jet': 15000, helicopter: 3000, drone: 1.5,
  car: 1500, taxi: 1500, van: 2500, jeep: 2000, bus: 12000, coach: 13000, lorry: 20000, truck: 12000, tractor: 4000, train: 400000, tram: 40000, locomotive: 100000,
  bicycle: 15, bike: 15, cyclist: 85, motorbike: 200, motorcycle: 200, scooter: 100, skateboard: 3, skateboarder: 65, sledge: 10, sled: 10, boat: 800, ship: 50000000, yacht: 8000, canoe: 25, rocket: 500,
  person: 70, man: 75, woman: 62, child: 30, student: 65, runner: 65, skier: 75, diver: 70, parachutist: 80, skydiver: 80, horse: 500, dog: 25,
  ball: 0.45, football: 0.43, 'tennis ball': 0.057, 'cricket ball': 0.16, 'golf ball': 0.046, basketball: 0.62, stone: 0.2, rock: 5, brick: 2.5, apple: 0.1, phone: 0.2, bowl: 0.4, box: 5, crate: 30, parcel: 2, block: 2, trolley: 20, cart: 20, bullet: 0.01, arrow: 0.03, javelin: 0.8, particle: 1,
};
/** a thing's typical mass, by its name, its last word, or a word in it ("propeller plane" before "plane") */
export function massOf(noun) {
  const n = String(noun || '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!n) return null;
  if (MASSES[n] != null) return MASSES[n];
  const keys = Object.keys(MASSES).sort((a, b) => b.length - a.length);
  const hit = keys.find((k) => new RegExp(`\\b${k}s?\\b`).test(n));
  return hit ? MASSES[hit] : null;
}

/** a noun's real size, by its own name or the last word of it ("red sports car" → car) */
export function sizeOf(noun) {
  const n = String(noun || '').toLowerCase().trim();
  if (SIZES[n]) return SIZES[n];
  const words = n.split(/\s+/);
  for (let i = words.length - 1; i >= 0; i--) { const w = words[i].replace(/s$/, ''); if (SIZES[w]) return SIZES[w]; if (SIZES[words[i]]) return SIZES[words[i]]; }
  return null;
}

/* ── what a scene's set is when the reader gives none: common sense from what moves ── */
const VEHICLE_ROAD = /\b(car|taxi|van|jeep|bus|coach|lorry|truck|motorbike|bicycle|bike|scooter)\b/i;
export function defaultSet(scene, words = '') {
  const all = `${words} ${(scene?.things || []).map((t) => t.is || '').join(' ')} ${(scene?.course || []).map((c) => `${c.piece} ${c.is || ''}`).join(' ')}`;
  const has = (re) => re.test(all);
  const out = [];
  if (has(/\b(motorway|highway|dual carriageway|freeway|interstate|autobahn)\b/i)) out.push({ kind: 'highway' });
  else if (has(/\b(runway|airport|airfield|lands?|landing|takes? off|take-?off)\b/i) && has(/\b(plane|aeroplane|airplane|jet|aircraft|glider)\b/i)) out.push({ kind: 'runway' });
  else if (has(/\b(train|tram|locomotive|railway|rails?)\b/i)) out.push({ kind: 'railway' });
  else if (has(/\b(street|town|city)\b/i)) out.push({ kind: 'street' });
  else if (has(VEHICLE_ROAD)) out.push({ kind: 'road' });
  if (has(/\b(sea|ocean|harbour|harbor)\b/i) || (scene?.course || []).some((c) => c.piece === 'water' && !/river|lake|pond|pool/i.test(c.is || ''))) out.push({ kind: 'sea' });
  if (has(/\b(river|stream)\b/i)) out.push({ kind: 'river' });
  if (has(/\b(lake|pond)\b/i)) out.push({ kind: 'lake' });
  if (has(/(?<!\b(?:jet|water)[- ]?)\b(ski|skier|snow|sledge|sled)\b/i)) out.push({ kind: 'snow' });
  if (has(/\b(ice|frozen|rink)\b/i)) out.push({ kind: 'ice' });
  if (has(/\b(lab|laboratory|bench|trolley|air track)\b/i)) out.push({ kind: 'lab' });
  else if (has(/\b(room|classroom|ceiling|indoors|table|desk)\b/i)) out.push({ kind: 'room' });
  if (has(/\b(track|race|runner|sprinter|athlete)\b/i) && !has(/\btrain\b/i)) out.push({ kind: 'track' });
  if (has(/\b(night|dark|midnight)\b/i)) out.push({ kind: 'sky', time: 'night' });
  else if (has(/\b(sunset|dusk|evening)\b/i)) out.push({ kind: 'sky', time: 'sunset' });
  if (!out.some((s) => GROUNDS.has(s.kind))) out.push({ kind: 'field' });
  return out;
}

/* ── checking a set: unknown kinds, unknown or impossible values, each with a hint to mend it ── */
export function checkSet(set) {
  const errors = [];
  const err = (path, hint, code = 'set') => errors.push({ code, path, hint });
  if (set == null) return errors;
  if (!Array.isArray(set)) { err('set', 'The set is a list of pieces: [{"kind": …}].'); return errors; }
  set.forEach((s, i) => {
    const at = `set[${i}]`;
    if (!s || typeof s !== 'object') { err(at, 'Each piece is an object with a "kind".'); return; }
    const P = PIECES[s.kind];
    if (!P) { err(`${at}.kind`, `There is no set piece “${s.kind}”. Use one of ${Object.keys(PIECES).join(', ')} — or "assembly", built from parts.`); return; }
    for (const [k, v] of Object.entries(s)) {
      if (k === 'kind') continue;
      const d = P.params[k] || COMMON[k];
      if (!d) { err(`${at}.${k}`, `A ${s.kind} has no “${k}”. It has: ${Object.keys(P.params).join(', ')}.`); continue; }
      if (d.type === 'number') {
        if (!fin(v)) err(`${at}.${k}`, `${k} is a number, in ${d.unit || 'units'}.`);
        else if (v < d.min || v > d.max) err(`${at}.${k}`, `A ${s.kind}'s ${k} of ${v}${d.unit ? ` ${d.unit}` : ''} is out of range: ${d.min}–${d.max}.`);
      } else if (d.type === 'enum' && !d.choices.includes(v)) err(`${at}.${k}`, `${k} is one of ${d.choices.join(', ')}.`);
      else if (d.type === 'bool' && typeof v !== 'boolean') err(`${at}.${k}`, `${k} is true or false.`);
      else if (d.type === 'span' && !(Array.isArray(v) && v.length === 2 && v.every(fin) && v[1] > v[0])) err(`${at}.${k}`, '"along" is [from, to] in metres, from before to after.');
      else if (d.type === 'point' && !(Array.isArray(v) && v.length === 3 && v.every(fin))) err(`${at}.${k}`, '"at" is [along, up, across] in metres.');
      else if (d.type === 'colour' && !/^#[0-9a-f]{6}$/i.test(String(v))) err(`${at}.${k}`, 'A colour is #rrggbb.');
      else if (d.type === 'parts') {
        if (!Array.isArray(v) || !v.length || v.length > 40) { err(`${at}.parts`, 'An assembly has 1–40 parts.'); continue; }
        v.forEach((q, j) => {
          const pa = `${at}.parts[${j}]`;
          if (!q || !SHAPES.has(q.shape)) err(`${pa}.shape`, `A part's shape is one of ${[...SHAPES].join(', ')}.`);
          if (!(Array.isArray(q?.size) && q.size.length === 3 && q.size.every((x) => fin(x) && x > 0 && x <= 1000))) err(`${pa}.size`, 'A part\'s size is [length, height, width] in metres, each over 0.');
          if (q?.at != null && !(Array.isArray(q.at) && q.at.length === 3 && q.at.every(fin))) err(`${pa}.at`, 'A part\'s "at" is [along, up, across] in metres, from the assembly\'s own point.');
          if (q?.colour != null && !/^#[0-9a-f]{6}$/i.test(String(q.colour))) err(`${pa}.colour`, 'A colour is #rrggbb.');
        });
      }
    }
  });
  return errors;
}

/** each piece complete: every parameter it has, its default where it was not said */
// (the kinds that ARE the place: a set naming none of them — only the sky, say — still stands somewhere)
export const GROUNDS = new Set(['road', 'street', 'highway', 'runway', 'railway', 'track', 'path', 'field', 'park', 'sea', 'beach', 'river', 'lake', 'snow', 'ice', 'desert', 'room', 'lab', 'gym']);
export function normaliseSet(scene, words = '') {
  const own = Array.isArray(scene?.set) ? scene.set.filter((x) => x && PIECES[x.kind]) : [];
  const auto = defaultSet(scene, words);
  const given = !own.length ? auto : own.some((x) => GROUNDS.has(x.kind)) ? own : [...auto.filter((x) => GROUNDS.has(x.kind)), ...own];
  return given.filter((s) => s && PIECES[s.kind]).map((s) => {
    const P = PIECES[s.kind], out = { kind: s.kind };
    for (const [k, d] of Object.entries(P.params)) out[k] = s[k] !== undefined ? s[k] : d.default;
    for (const k of Object.keys(COMMON)) if (s[k] !== undefined) out[k] = s[k];
    if (out.side === undefined) out.side = COMMON.side.default;
    return out;
  });
}

/** the registry, said for the reader's prompt: each kind, what it is, its parameters */
export function setLines() {
  return Object.entries(PIECES).map(([k, P]) => `  ${k}: ${P.what} — ${Object.entries(P.params).map(([n, d]) => d.type === 'number' ? `${n} (${d.unit || 'count'}, ${d.default})` : d.type === 'enum' ? `${n} (${d.choices.join('|')})` : d.type === 'bool' ? `${n} (yes/no)` : n).join(', ')}`).join('\n');
}
