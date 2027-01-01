// clarify.js — "a car is moving": where? and is there anything more to it, or is it just moving? A short sentence that leaves
// out where, or how, is asked about before it is drawn: two questions at most, each with answers to tap, a typed answer as
// good as a tapped one, and "just draw it" always there. What comes out is one full sentence the rules read and the engine
// works out, and every number in it that the student did not give is said to be a pick. No model is asked. No DOM.

const fin = Number.isFinite, has = (re, t) => re.test(t);
const KINDS = [   // what it is, how fast that usually goes (m/s), its mass (kg), what it goes along
  ['rocket', /\b(?:space ?)?(?:rocket|missile)|firework(?: rocket)?\b/], ['bomb', /\b(?:bomb|grenade)\b/], ['balloon', /\b(?:party |helium |toy )?balloon\b/],
  ['plane', /\b(?:aero|air)?plane\b|\bjet\b(?! ?ski)|\bairliner\b/, 200], ['window', /\b(?:window|window ?pane|pane of glass|glass door)\b/],
  ['train', /\b(?:train|tram|locomotive)\b/, 30, 200000, 'track'], ['bike', /\b(?:bike|bicycle|cyclist|scooter|skateboard(?:er)?)\b/, 5, 80], ['bus', /\b(?:bus|coach)\b/, 12, 10000],
  ['lorry', /\b(?:lorry|truck|fire engine|tractor)\b/, 12, 8000], ['motorbike', /\b(?:motorbike|motorcycle|motorcyclist|moped)\b/, 15, 250], ['car', /\b(?:car|taxi|van|ambulance|jeep|ferrari|lamborghini|tesla)\b/, 13, 1200],
  ['boat', /\b(?:boat|ship|ferry|yacht|canoe|kayak|speedboat|jet ?ski)\b/, 5], ['person', /\b(?:man|woman|boy|girl|person|student|child|kid|runner|sprinter|jogger|athlete)\b/, 4], ['animal', /\b(?:dog|cat|horse|cheetah|lion|tiger|elephant|rabbit|fox|cow|sheep|ostrich|wolf|bear|kangaroo)\b/, 6],
  ['fragile', /\b(?:(?:wine |drinking )?glass|vase|plate|bowl|mug|cup|teacup|bottle|egg|phone|jar|light ?bulb|mirror|melon|watermelon|tomato|teapot|plant pot|flower ?pot)\b/],
  ['box', /\b(?:box|crate|block|sledge|parcel|suitcase|trolley)\b/, 4], ['ball', /\b(?:(?:foot|basket|cricket |tennis |golf |rugby |snooker |bowling |base|snow)?ball|stone|rock|pebble|brick|arrow|dart|frisbee|javelin|coin|apple|orange|potato|hammer|boulder|marble)\b/, 12],
];
const KMH = (v) => { const n = parseFloat(v); return /mph/.test(v) ? n * 0.44704 : /km/.test(v) ? n / 3.6 : n; };
const GROUND = ['car', 'bus', 'lorry', 'motorbike', 'bike', 'train'], SPEEDS = { cheetah: 25, horse: 12, cat: 8, elephant: 6, football: 15, arrow: 40, ferrari: 30, scooter: 4, skateboarder: 4, tram: 12, snowball: 12 };
const WHERE = [
  ['window', /\b(?:through|at|into|hits?|breaks?|smash\w*|shatter\w*) (?:a|the|my|his|her|someone's)? ?(?:window|glass door|pane)/], ['wall', /\b(?:into|through|hits?|against|smash\w*) (?:a|the)? ?(?:brick )?wall\b/],
  ['top', /\b(?:highest point|at the top|mid-?air|in the air|in the sky)\b/], ['lands', /\b(?:hits? the ground|lands on|on the ground|on impact|when it lands)\b/],
  ['table', /\b(?:off|from) (?:a|the|my) (?:table|desk|shelf|worktop|counter)\b/], ['sill', /\b(?:out of|from|off) (?:a|the|my) (?:window|balcony)\b/], ['cliff', /\b(?:off|over|from) (?:a|the) (?:top of (?:a|the) )?(?:cliff|edge|tower|building|roof|bridge)\b/],
  ['bend', /\b(?:round|around) (?:a|the) (?:bend|corner|roundabout|track)\b|\bin a circle\b|\b(?:a )?bend\b/], ['bridge', /\bover (?:a|the) (?:hump(?:-?backed)? ?)?(?:bridge|hump|hill)\b/],
  ['up', /\buphill\b|\bup (?:a|the) (?:steep )?(?:hill|slope|ramp|mountain|road)\b/], ['down', /\bdownhill\b|\bdown (?:a|the) (?:steep )?(?:hill|slope|ramp|mountain|plank)\b/],
  ['angle', /\bat an angle\b|\bthrough the air\b|\bacross (?:a|the) (?:field|pitch|park)\b/], ['straightup', /\bstraight up\b|\bupwards?\b|\binto the air\b|\bvertically\b/], ['drop', /\bdropped\b|\bstraight down\b/],
  ['takeoff', /\btak(?:es?|ing) off\b|\brunway\b/], ['landing', /\bland(?:s|ing)\b/], ['drops', /\bdrop(?:s|ping) (?:a|an|the|some) \w+/], ['cruise', /\bcruis\w+\b|\blevel\b/],
  ['headon', /\bhead-?on\b|\btowards each other\b/], ['road', /\b(?:along|on|down) (?:a|the) (?:(?:straight|flat|level) )*(?:road|street|motorway|track|path|floor|field|beach|river|lake|sea|ground|runway|line)\b|\bin a straight line\b|\bstraight\b|\bmotorway\b|\bforwards?\b|\balong the (?:road|ground|floor)\b/],
];
const HOW = [['brake', /\b(?:brak\w+|slow\w*(?: down)?|stop\w*|decelerat\w+)\b/], ['faster', /\b(?:speed(?:s|ing)? up|accelerat\w+|faster|from rest|sets? off|pulls? away|picks? up speed)\b/], ['steady', /\b(?:steady|steadily|constant(?: speed)?|same speed|just moving|normally|nothing else)\b/]];
const VERB = /\b(?:mov(?:es?|ing)|driv(?:es?|ing)|go(?:es|ing)?|travel(?:s|ling|ing)?|fl(?:y|ies|ying)|thrown|throw(?:s|ing)?|kick(?:s|ed|ing)?|launch(?:es|ed|ing)?|fired|fall(?:s|ing)?|drop(?:s|ped|ping)?|roll(?:s|ing)?|slid(?:es?|ing)|runs?|running|walks?|walking|jump(?:s|ing)?|cycl(?:es|ing)|sail(?:s|ing)?|explod(?:es|ing)|pops?|popping|shatter(?:s|ed|ing)?|break(?:s|ing)?|smash(?:es|ed|ing)?|crash(?:es|ed|ing)?|collid(?:es?|ing)|brak(?:es?|ing)|accelerat(?:es|ing)|speed(?:s|ing)|stop(?:s|ping)?|slow(?:s|ing)?|tak(?:es|ing) off|land(?:s|ing)?|cruis(?:es|ing)|gallop(?:s|ing)?|hit(?:s|ting)?|blows? up|goes off)\b/;
const FILLER = /\b(?:a|an|the|my|some|is|are|was|being|been|gets?|it|its|it's|that|which|and|then|just|so|very|really|please|of|in|on|at|to|with|up|down|off|by|speed|fast|quickly|slowly|high|away|along|about|around|two|cars|someone|somebody|me|i|want|lets|let's|say|imagine|there|for|you|can|could|draw|show|make|animate|picture|scene|ok|okay|yes|yeah|no|maybe|um|m|s|kg|floor|ground|road|air|toy|red|blue|big|small|old|hill|steep|doing|radius|tall|long|length|slope|angle|height|distance|moving|deep|apart|each|both|above|below|horizontal|horizontally|roughly|like|probably)\b/g;
const JUST = /\b(?:just (?:draw|do|show|make|moving|go|pick)|you (?:pick|choose|decide)|pick (?:for me|one|any)|any(?:thing|where)?|whatever|idk|i do ?n[o']?t know|dunno|don't mind|no (?:more )?details?|nothing else|nope|no|up to you|surprise me)\b/;

const clean = (w) => String(w || '').toLowerCase().replace(/[’]/g, "'").replace(/−/g, '-').replace(/\s+/g, ' ').replace(/[.!]+$/, '').trim();
const lead = (t) => t.replace(/^(?:hi|hey|ok|okay|so|please|um)[, ]+/, '').replace(/^(?:(?:can|could|would) (?:you|u) (?:please )?)?(?:draw|show|make|animate|give|do|picture|simulate|imagine)(?: me)?(?: a (?:picture|scene|video|animation) of)? /, '').replace(/^i (?:want|would like|need) (?:to see )?/, '').replace(/^there(?:'s| is) /, '').replace(/\bplease\b/, '').trim();

/** the numbers said, by their units → the sentence with them taken out */
function amounts(t, s, bare) {
  let r = t; const take = (re, k) => { const m = re.exec(r); if (!m) return; r = r.replace(m[0], ' '); s[k] = m[1] + (k === 'v' ? ` ${/mph|miles/.test(m[0]) ? 'mph' : /k/.test(m[0].slice(m[1].length)) ? 'km/h' : 'm/s'}` : ''); }, N = '(\\d+(?:\\.\\d+)?)';
  take(new RegExp(`${N} ?(?:m ?/ ?s ?(?:\\^ ?2|²)|m ?s ?(?:\\^ ?-2|⁻²))`), 'a'); take(new RegExp(`${N} ?(?:mph|miles (?:per|an) hour|km ?/ ?h|kmh|kph|kilometres (?:per|an) hour|m ?/ ?s|ms(?:\\^?-1|⁻¹)?|metres (?:per|a) second)`), 'v');
  take(new RegExp(`${N} ?(?:°|degrees?|deg)`), 'angle'); take(new RegExp(`${N} ?(?:kg|kilograms?|kilos?)\\b`), 'm'); take(new RegExp(`${N} ?(?:m|metres?|meters?)\\b`), 'h'); take(new RegExp(`${N} ?(?:s|secs?|seconds?)\\b`), 't');
  if (bare) take(new RegExp(`^(?:about |at )?${N}$`), 'v'); return r;
}
/** what the words say: put into the state; `rest` is what no list here knows */
function hear(s, words, reply = false) {
  let t = ` ${reply ? clean(words) : lead(clean(words))} `; t = ` ${amounts(t.trim(), s, reply && s.stage === 2)} `;
  for (const [k, re] of WHERE) if (re.test(t) && (!s.where || reply)) { s.where = k; t = t.replace(re, ' '); break; }
  for (const [k, re] of HOW) if (re.test(t)) { s.how = k; t = t.replace(new RegExp(re.source, 'g'), ' '); break; }
  return t;
}

/** A sentence that leaves too much out to be drawn as meant: what it does say, or null. */
export function vague(words) {
  const t = lead(clean(words)); if (!t || t.length > 90 || t.split(' ').length > 15 || /[?;:=\n]/.test(String(words).replace(/\?\s*$/, '')) || /\b(?:how|what|why|when|which|find|calculate|explain|define|work out)\b/.test(t)) return null;
  const two = /\b(?:two|2) (?:cars|trains|lorries|trucks|vans|buses)\b|\bcar crash\b|\b(?:a|one) car (?:hits|crashes into|smashes into|runs into) (?:a|another|the other) (?:\w+ )?car\b/.exec(t)?.[0];
  let first = null; for (const [k, re, v, m, along] of KINDS) { const x = re.exec(t); if (x && (!first || x.index < first.x.index)) first = { k, x, v, m, along }; }
  if (!two && !first) return null;
  const verb = VERB.exec(t), s = { kind: two ? 'crash' : first.k, noun: two ? 'two cars' : first.x[0], stage: 0 };
  // (a window something goes through is that thing's sentence; a thing on its own, with no verb, is asked about too)
  if (!two && first.k === 'window' && !/shatter|break|smash|broke/.test(t)) return null;
  if (!two && !verb && !new RegExp(`^(?:(?:a|an|the|my|one) )?(?:(?:red|blue|big|small|fast|old|toy) )?${first.x[0]}$`).test(t)) return null;
  if (two && !/crash|collid|smash|hits|runs into/.test(t)) return null;
  s.said = lead(clean(words)); const rest = hear(s, words).replace(two || first.x[0], ' ').replace(new RegExp(VERB.source, 'g'), ' ').replace(FILLER, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  if (rest || (s.t && !s.v)) return null;
  s.verb = verb?.[0] || ''; if (s.how && !s.where && GROUND.includes(s.kind)) s.where = 'road'; if (!two) { s.v0 = SPEEDS[s.noun] ?? (/walk/.test(s.verb) ? 1.5 : first.v); s.m0 = first.m; }
  if (/shatter|smash|break|broke/.test(t) && s.kind !== 'window') s.breaks = true; if (/fall|drop/.test(s.verb) && ['ball', 'box'].includes(s.kind)) s.kind = 'falls';
  if (s.kind === 'ball' && /roll|slid|mov/.test(s.verb)) s.kind = 'rolls'; if (s.kind === 'balloon' && !/pop|burst|explod/.test(t)) return null; if (s.kind === 'bomb' && /drop|fall/.test(t)) s.where ||= 'lands';
  if (s.kind === 'person' && /jump/.test(s.verb)) s.where ||= 'straightup'; if (s.kind === 'ball' && /hit|smash|break|shatter/.test(s.verb) && !s.where) s.where = null;
  if (s.kind === 'rocket' && /explod|blow|goes off|burst/.test(t)) s.where = 'top'; if (s.kind === 'plane' && s.where === 'road') s.where = null;
  return PLACES[s.kind] ? s : null;
}

/* where it can be, by kind: [what the button says, the key] — the first is what "just draw it" takes */
const DRIVES = [['Along a straight road', 'road'], ['Up a hill', 'up'], ['Down a hill', 'down'], ['Round a bend', 'bend'], ['Over a bridge', 'bridge'], ['Off a cliff', 'cliff'], ['Into a wall', 'wall']];
const PLACES = {
  ...Object.fromEntries(GROUND.map((k) => [k, k === 'train' ? [['Along a straight track', 'road'], ['Up a hill', 'up'], ['Into a wall', 'wall']] : k === 'bike' ? DRIVES.slice(0, 6) : DRIVES])),
  boat: [['Across a lake', 'road']], person: [['Along the ground', 'road'], ['Straight up, a jump', 'straightup'], ['Off a cliff', 'cliff']], animal: [['Along the ground', 'road'], ['Straight up, a jump', 'straightup'], ['Off a cliff', 'cliff']],
  ball: [['Through the air, at an angle', 'angle'], ['Straight up', 'straightup'], ['Off a cliff', 'cliff'], ['Through a window', 'window'], ['Just dropped', 'drop']],
  rolls: [['Along the floor', 'road'], ['Down a slope', 'down']], box: [['Across the floor', 'road'], ['Down a slope', 'down']],
  falls: [['Out of someone’s hand', 'drop'], ['Off a table', 'table'], ['Out of a window', 'sill'], ['Off a cliff', 'cliff']], fragile: [['Off a table', 'table'], ['Out of someone’s hand', 'drop'], ['Out of a window', 'sill']],
  plane: [['Cruising, high up', 'cruise'], ['Taking off', 'takeoff'], ['Landing', 'landing'], ['Dropping a crate', 'drops']], rocket: [['Straight up, engine on', 'straightup'], ['Up, then it explodes', 'top']],
  window: [['A stone', 'stone'], ['A football', 'football'], ['A brick', 'brick'], ['A cricket ball', 'cricket ball']], crash: [['Head-on', 'headon']],
  bomb: [['When it hits the ground', 'lands'], ['High in the air', 'top']], balloon: [['On its way up', 'up']],
};
const ASKS = { window: 'What goes through it?', fragile: 'Where does it fall from?', falls: 'Where does it fall from?', plane: 'What is the plane doing?', rocket: 'Which way, and what happens to it?', bomb: 'When does it go off?', ball: 'Where is it going?' };
const pick = (s, k, value, unit, word) => { if (s[k] != null) return +s[k]; s.picks.push({ value, unit, word }); return value; };
const art = (w) => `${/^[aeiou]/.test(w) ? 'An' : 'A'} ${w}`;

/** the whole sentence, and the numbers in it that are picks */
export function sentence(state) {
  const s = { ...state, picks: [] }, A = art(s.noun), w = s.where || PLACES[s.kind][0][1], given = !!s.v, road = s.kind === 'train' ? 'along a straight track' : ['person', 'animal'].includes(s.kind) ? 'along a straight path' : 'along a straight road';
  const v = (d, word = 'speed') => { if (given) return s.v; s.picks.push({ value: d, unit: 'm/s', word }); return `${d} m/s`; }, h = (d, word) => pick(s, 'h', d, 'm', word), angle = (d, word) => pick(s, 'angle', d, '°', word), m = () => pick(s, 'm', s.m0 || 70, 'kg', 'mass'), T = (d) => pick(s, 't', d, 's', 'time'), acc = (d, word) => pick(s, 'a', d, 'm/s²', word);
  const end = s.breaks || (s.kind === 'fragile' && s.end !== 'whole') ? ' and smashes' : '';
  const text = (() => {
    if (GROUND.includes(s.kind) || ['person', 'animal', 'boat'].includes(s.kind)) {
      if (w === 'up') return `${A} of mass ${m()} kg travels up a hill inclined at ${angle(s.kind === 'train' ? 2 : 10, 'slope')}° to the horizontal at a constant speed of ${v(s.v0)}. The resistance to motion is ${(s.picks.push({ value: s.kind === 'train' ? 8000 : s.kind === 'bike' ? 20 : 400, unit: 'N', word: 'resistance' }), s.picks.at(-1).value)} N. Find the driving force.`;
      if (w === 'down') return `${A} rolls down a slope of ${angle(10, 'slope')}° that is ${h(60, 'length')} m long ${given ? `with an initial speed of ${s.v}` : 'from rest'}. How fast is it going at the bottom?`;
      if (w === 'bend') return `${A} of mass ${m()} kg goes round a flat bend of radius ${h(Math.max(50, Math.ceil((given ? KMH(s.v) : 0) ** 2 / 50) * 10), 'radius')} m at ${v(Math.min(s.v0, 13))}. What friction force is needed?`;
      if (w === 'bridge') return `${A} of mass ${m()} kg drives over a hump-backed bridge of radius ${h(Math.max(40, Math.ceil((given ? KMH(s.v) : 0) ** 2 / 50) * 10), 'radius')} m at ${v(Math.min(s.v0, 13))}. What is the normal reaction at the top?`;
      if (w === 'cliff') return `${A} ${s.kind === 'person' || s.kind === 'animal' ? 'runs' : 'drives'} off a cliff ${h(20, 'height')} m high at ${v(s.v0)}. How far from the foot of the cliff does it land?`;
      if (w === 'wall') return `${A} travelling at ${v(s.v0)} smashes through a brick wall ${h(30, 'distance')} m away. How long does it take to reach the wall?`;
      if (w === 'straightup') return `${A} jumps straight up at ${v(3)}. How high does it go?`;
      const way = s.kind === 'boat' ? '' : ` ${road}`, go = s.kind === 'person' || s.kind === 'animal' ? /walk/.test(s.verb) ? 'walks' : 'runs' : 'moves';
      if (s.how === 'brake') return `${A} travelling at ${v(s.v0)} slows down at ${acc(s.kind === 'train' ? 1 : s.kind === 'boat' ? 0.5 : s.v0 > 9 ? 5 : 2, 'deceleration')} m/s² until it stops. How far does it go before it stops?`;
      if (s.how === 'faster') return given ? `${A} moving at ${s.v} accelerates at ${acc(s.kind === 'train' ? 0.5 : 2, 'acceleration')} m/s² for ${T(6)} s. How fast is it going at the end?` : `${A} starts from rest and accelerates at ${acc(['train', 'boat'].includes(s.kind) ? 0.5 : ['person', 'bike'].includes(s.kind) ? 1 : 2, 'acceleration')} m/s²${way} for ${T(6)} s. How fast is it going at the end?`;
      return `${A} ${go}${way} at a constant speed of ${v(s.v0)} for ${T(6)} s. How far does it go?`;
    }
    if (s.kind === 'ball') {
      if (w === 'straightup') return `${A} is thrown straight up at ${v(s.v0)} from a height of ${h(1.5, 'height it leaves the hand')} m. How high does it go?`;
      if (w === 'cliff') return `${A} is thrown horizontally at ${v(s.v0)} from the top of a cliff ${h(20, 'height')} m high. How far from the foot of the cliff does it land?`;
      if (w === 'window') return `${A} is thrown at ${v(s.v0)} through a window ${h(5, 'distance')} m away and shatters it. How long does it take to reach the window?`;
      if (w !== 'drop' && w !== 'table' && w !== 'sill') return /kick/.test(s.verb) ? `${A} is kicked from the ground at ${v(s.v0)} at ${angle(35, 'angle')}° above the horizontal. How far does it go before it lands?` : `${A} is thrown at ${v(s.v0)} at ${angle(45, 'angle')}° above the horizontal from a height of ${h(1.5, 'height it leaves the hand')} m. How far does it go?`;
    }
    if (['ball', 'falls', 'fragile'].includes(s.kind)) {
      if (w === 'table') return `${A} falls off a table ${h(0.8, 'height')} m high${end}${end ? ' on the floor' : ''}. How fast is it going when it hits the floor?`;
      if (w === 'sill') return `${A} falls from a window ${h(6, 'height')} m above the ground${end}. How fast is it going when it hits the ground?`;
      if (w === 'cliff') return `${A} is dropped from the top of a cliff ${h(20, 'height')} m high${end}. How long does it take to reach the ground?`;
      return `${A} is dropped from a height of ${h(2, 'height')} m${end}. How long does it take to reach the ground?`;
    }
    if (s.kind === 'rolls' || s.kind === 'box') {
      if (w === 'down') return `${A} ${s.kind === 'box' ? 'slides' : 'rolls'} down a ${s.kind === 'box' ? 'smooth ' : ''}slope of ${angle(s.kind === 'box' ? 30 : 20, 'slope')}° that is ${h(10, 'length')} m long from rest. How fast is it going at the bottom?`;
      return s.kind === 'box' ? `${A} is pushed across a rough floor at ${v(4)} and is brought to rest by friction. The coefficient of friction is ${(s.picks.push({ value: 0.3, unit: '', word: 'coefficient of friction' }), 0.3)}. How far does it slide?` : `${A} rolls along the ground at ${v(5)} and slows down at ${acc(1, 'deceleration')} m/s² until it stops. How far does it roll?`;
    }
    if (s.kind === 'plane') {
      if (w === 'takeoff') return `${A} accelerates from rest at ${acc(2.5, 'acceleration')} m/s² to its take-off speed of ${v(75, 'take-off speed')}. How far along the runway does it go?`;
      if (w === 'landing') return `${A} lands at ${v(70, 'landing speed')} and decelerates at ${acc(2, 'deceleration')} m/s². How far does it travel before it stops?`;
      if (w === 'drops') return `${A} flying horizontally at ${v(100)} at a height of ${h(500, 'height')} m drops a crate. How far ahead does the crate land?`;
      return `${A} is flying horizontally at ${v(200)} at a height of ${h(3000, 'height')} m. How far does it go in ${T(10)} s?`;
    }
    if (s.kind === 'rocket') return w === 'top' ? `${A} is launched straight up at ${v(30, 'launch speed')} and explodes at its highest point. How high does it get?` : `${A} rises from rest with an acceleration of ${acc(5, 'acceleration')} m/s² for ${T(10)} s. How high is it then?`;
    if (s.kind === 'bomb') return w === 'top' ? `${A} is launched straight up at ${v(30, 'launch speed')} and explodes at its highest point. How high does it get?` : `${A} is dropped from ${h(50, 'height')} m and explodes when it hits the ground. How long does it take to fall?`;
    if (s.kind === 'balloon') return `${A} rises at ${v(1)} and pops after ${T(3)} s. How high does it get?`;
    if (s.kind === 'window') return `${art(['window'].includes(w) ? 'stone' : w)} is thrown at ${v(SPEEDS[w] || (w === 'brick' ? 8 : 12))} through a window ${h(5, 'distance')} m away and shatters it. How long does it take to reach the window?`;
    if (s.kind === 'crash') { s.picks.push({ value: 15, unit: 'm/s', word: 'speed of the first car' }, { value: 10, unit: 'm/s', word: 'speed of the second car' }); return `Two cars are ${h(100, 'distance apart')} m apart and drive towards each other at ${given ? s.v : '15 m/s'} and 10 m/s and crash head-on. How long is it before they meet?`; }
    return null;
  })();
  if (given && s.kind === 'crash') s.picks = s.picks.filter((p) => p.word !== 'speed of the first car');
  return { text, picks: s.picks };
}

const MORE = {   // what the second question offers, by what is known: [what the button says, how]
  road: [['Just moving, steady speed', 'steady'], ['Speeding up', 'faster'], ['Braking to a stop', 'brake']],
};
/** the next thing to ask, or the sentence to draw. → { ask, chips: [{ label, state }] } | { draw: { text, picks } } */
export function next(s) {
  const places = PLACES[s.kind];
  if (s.stage === 0) {
    const s1 = { ...s, stage: 1 }; if (!s.where && places.length > 1) { const verb = /^(?:driv|fly|flies|run|walk|roll|slid|sail|cycl)/.exec(s.verb || '') ? { d: 'driving', f: 'flying', r: /^roll/.test(s.verb) ? 'rolling' : 'running', w: 'walking', s: /^sail/.test(s.verb) ? 'sailing' : 'sliding', c: 'cycling' }[s.verb[0]] : 'moving';
      return { ask: ASKS[s.kind] || `Where is it ${verb}?`, state: s1, chips: [...places.map(([label, where]) => ({ label, state: { ...s1, where } })), { label: 'You pick', state: { ...s1, where: places[0][1], how: s.how || 'steady', stage: 3 } }] }; }
    return next({ ...s1, where: s.where || places[0][1] });
  }
  if (s.stage === 1) {
    const s2 = { ...s, where: s.where || places[0][1], stage: 2 }, moves = (GROUND.includes(s.kind) || ['person', 'animal', 'boat'].includes(s.kind)) && s2.where === 'road';
    if ((moves && s.how && s.v) || (!moves && (s.v || (s.h && ['falls', 'fragile', 'bomb'].includes(s.kind))))) return { draw: sentence(s2) };
    const p = sentence(s2).picks.filter((q) => !['N', 'kg', ''].includes(q.unit)), mine = p.map((q) => q.word).map((x) => x.replace(/ of the (?:first|second) car$/, '')).filter((x, i, l) => l.indexOf(x) === i).slice(0, 2).join(' or ');
    if (moves && !s.how) return { ask: `Any other details, or is it just moving? Type a speed if you have one.`, state: s2, chips: MORE.road.map(([label, how]) => ({ label, state: { ...s2, how } })) };
    return mine ? { ask: `Any other details? Type the ${mine} if you know it, or I’ll pick.`, state: s2, chips: [{ label: 'Just draw it', state: { ...s2, stage: 3 } }] } : { draw: sentence(s2) };
  }
  return { draw: sentence(s) };
}
/** what was typed in answer: the state with it in, or null where it is a new sentence, or says more than these lists know */
export function answered(s, words) {
  const t = clean(words); if (!t || t.length > 90 || /\?/.test(words)) return null; if (JUST.test(t) && t.split(' ').length < 7 && !/\d/.test(t)) return { ...s, where: s.where || PLACES[s.kind][0][1], how: s.how || 'steady', stage: 3 };
  const n = { ...s, where: s.where }, was = JSON.stringify(n); let rest = hear(n, words, true);
  const chip = s.stage === 1 && !/\d/.test(t) && PLACES[s.kind].find(([label, k]) => { const l = clean(label); return l === t || k === t || (/^(?:up|down|off)$/.test(t) && new RegExp(`\\b${t}\\b`).test(l)) || l.split(/[ ,]+/).some((x) => x.length > 3 && !/along|straight|then|just|when|someone/.test(x) && new RegExp(`\\b${x}`).test(t)); });
  if (chip && n.where === s.where) { n.where = chip[1]; for (const x of clean(chip[0]).split(/[ ,]+/)) rest = rest.replace(new RegExp(`\\b${x}\\w*`, 'g'), ' '); }
  if (n.where && !PLACES[s.kind].some(([, k]) => k === n.where)) return null;
  rest = rest.replace(s.noun, ' ').replace(new RegExp(VERB.source, 'g'), ' ').replace(FILLER, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  return rest || JSON.stringify(n) === was ? null : n;
}

/* ── a statement with its numbers, and nothing asked: what it can be asked */
const ENDS = ['How long does it take to reach the ground?', 'How far does it go?', 'How fast is it going at the end?', 'How high does it go?'];
/** the sentence with a question put to it, the first that reads; null where it has one, or has no number */
export function finished(words, reads) {
  const t = String(words || '').trim(); if (!/\d/.test(t) || t.length > 300 || /\?|\b(?:find|calculate|how|what|work out|determine|show that)\b/i.test(t)) return null;
  for (const e of ENDS) { const q = `${t.replace(/[.!\s]+$/, '')}. ${e}`; if (reads(q)) return q; } return null;
}

/** put on a reading: the numbers in it that the student did not give, said to be picks (and, in a scene, changeable) */
export function markPicks(setup, picks = []) {
  const near = (a, b) => fin(a) && Math.abs(Math.abs(a) - b) < 1e-9 * Math.max(1, b), seen = new Set();
  for (const p of picks) {
    const text = `${p.word}: ${p.value}${p.unit === '°' ? '°' : p.unit ? ` ${p.unit}` : ''} is my pick`;
    if (setup.sketch) { const U = { 'm/s': 'm s^-1', 'm/s²': 'm s^-2', '': '' }[p.unit] ?? p.unit, q = setup.sketch.quantities.find((x) => !x.assumed && near(x.value, p.value) && (x.unit || '') === U) || setup.sketch.quantities.find((x) => !x.assumed && near(x.value, p.value)); if (q) q.assumed = 'my pick, as you did not say'; continue; }
    const S = setup.scene; let path = null; const go = (o, at) => { if (path || !o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { const n = Array.isArray(o) ? `${at}[${k}]` : at ? `${at}.${k}` : k; if (/^(?:fills|took|asks)/.test(n)) continue; if (near(v, p.value) && !seen.has(n)) { path = n; return; } go(v, n); } };
    go(S, ''); S.fills ||= []; if (path && !S.fills.some((f) => f.path === path)) { seen.add(path); S.fills.push({ path, value: p.value, unit: p.unit, word: p.word, text }); } else if (!path) (S.took ||= []).push(text);
  }
  return setup;
}
