// setups-asked.js — a motion the engine knows, asked about in another way: what falls on somebody's head and not on the
// ground, how high a level throw is by the time it has gone so far, the widest gap a ramp will clear; and two small
// arrangements, a speed held against a limit and a man on the ground keeping a bucket up over a pulley.

import { bodyIn } from './setups-line.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), RAD = Math.PI / 180;
const E = (says, vars, f, what, roots) => ({ says, vars, f, what, ...(roots ? { roots } : {}) }), F = (of, sym, dir, kind = 'force') => ({ of, sym, kind, dir });
const WORDED = /\btwice\b|\bdoubles?d?\b|\bhalf\b|per ?cent|%|proportional|\bgraph\b|show that|\bin terms of\b|\befficien/, not = (s) => new RegExp(`${WORDED.source}|\\b(?:${s})`);
export const AFTER = /\b(?:moves?|goes|go|travels?|slides?|carr(?:y|ies)) (?:off |on |away )?(?:together )?(?:with (?:a )?(?:common |combined )?(?:speed|velocity) (?:of )?|at )[\d.]|\b(?:common|combined|final) (?:speed|velocity) (?:is |of |afterwards is )[\d.]/, BEFORE = /(?:speed|velocity|how fast)[^.]*\b(?:bullet|pellet|dart|arrow|first|before|initial\w*|was)\b|\b(?:initial|original) (?:speed|velocity)/;
const asked = (t) => t.split(/(?<=[.?])\s/).filter((s) => /find|calculate|how|what|work out|determine|is (?:it|he|she|the)/.test(s)).join(' ') || t, FOLK = '(builder|man|woman|boy|girl|person|worker|workman|teacher|student|policeman|pedestrian|passer-by|gardener|child|footballer|giant)';

/* ── said another way: the same question in the words the readers know ── */
export const otherwise = (s) => s
  // (into the water, and stopped by it: going down, so its weight is with it and not against it)
  .replace(/\b(?:enters?|hits?|plunges? into|dives? into|strikes?) (?:the )?(water|sea|pool|lake|swimming pool) at (?=[\d.]+ ?m ?\/ ?s(?:[^.]|[.](?=[0-9]))*\b(?:rest|stops?|stopped)\b)/i, 'falls into the $1 at ').replace(/^(?=[^]*falls into the (?:water|sea|pool|lake))([^]*)\b(average )?upwards? (force|push)\b/i, '$1$2$3')
  .replace(/\b(?:dives?|jumps?|leaps?|hops?) (?:from rest )?(off|from) (an?|the) (?=(?:[\d.]+ ?m(?:etres?)?(?: high)? )?(?:diving )?board\b)(?![^]*m ?\/ ?s)/gi, 'steps off $2 ')
  .replace(/\band (?:the|its|a) splash is (?:seen|heard) (?:after )?([\d.]+ ?(?:s|seconds?))(?: later)?(?=[.,](?:[^]*\b(?:ignor|neglect)\w*[^.]*\bsound\b))/i, 'and hits the water after $1').replace(/\band (?:the|its|a) splash is seen (?:after )?([\d.]+ ?(?:s|seconds?))(?: later)?/i, 'and hits the water after $1').replace(/[,.]? ?\b(?:ignoring|neglecting|ignore|neglect) the time (?:taken )?(?:for|by|it takes) (?:the )?sound[^.?]*?(?=[,.?])/i, (m, i, all) => (/hits the water after/.test(all) ? '' : m))
  .replace(/\bhow far (?:short of|before|from|ahead of) (?:the|its) (?:target|island|village|camp|drop zone) (?:must|should|does|is|will) (?:it|she|he|the [a-z]+(?: [a-z]+)?) (?:be |to be )?(?:released|dropped|let go|drop it|release it)\b/i, 'How far horizontally does it travel before it lands').replace(/\bat what (?:horizontal )?distance (?:from|before) the target (?:must|should) (?:it|the [a-z]+(?: [a-z]+)?) be (?:released|dropped)\b/i, 'How far horizontally does it travel before it lands').replace(/\b((?:plane|aeroplane|aircraft|helicopter|bomber|drone))((?:[^.]|[.](?=[0-9]))*?)\b(?<!horizontally )(at [\d.]+ ?m ?\/ ?s)(?! horizontally)(?=(?:[^.]|[.](?=[0-9]))*\bdrops\b(?:[^.]|[.](?=[0-9]))*\bfrom [\d.]+ ?m\b)(?![^]*(?:climb|div|°))/i, '$1$2$3 horizontally').replace(/\b(drops an? (?:[a-z]+ ){1,3})from ([\d.]+ ?m\b)(?= *[.,])(?=[^]*horizontally does it travel)/i, '$1from a height of $2')
  .replace(/(?=[^]*\bpulley\b)^[^]*$/i, (all) => all.replace(/\bin the first second\b/i, 'in the first 1 s'))
  .replace(/\babove a height of ([\d.]+ ?m\b)(?=[^]*)/i, (m, d, i, all) => (/\bhow long\b|\btime\b/i.test(all) && /upwards?|straight up/i.test(all) ? `more than ${d} up` : m))
  // (up is up; a stalk holds what a string holds; what a cable can stand is the most it can pull)
  .replace(/\b(jumps?|leaps?|hops?|springs?) vertically at\b/gi, '$1 vertically upwards at')
  .replace(/\b(?:the |a |an |its )?((?:[a-z]+ )?(?:cable|rope|chain|string|wire|cord))(?: of (?:a|the) (?:lift|elevator|crane))? can (?:stand|bear|take|withstand|support|hold)(?: a tension of| a force of| a pull of| up to| at most| a maximum of| a maximum tension of| no more than)? ([\d.]+ ?k?N)\b(?: before (?:it )?(?:breaks|snaps))?/gi, 'The maximum tension in the $1 is $2')
  // (a rope pulled both ways by two teams is a tug of war, whether or not it says so; one thing pulled left and right goes the stronger way)
  .replace(/^(?![^]*tug[- ]of[- ]war)(?=[^]*\bteams?\b)(?=[^]*\brope\b)(?=[^]*\bpull)/i, 'In a tug of war: ')
  .replace(/\b(?:is |are )?(?:pulled|pushed) (?:to the )?(left|right|forwards?|backwards?|east|west)(?:wards)? (?:with|by) (?:a force of )?([\d.]+) ?N and (?:pulled |pushed )?(?:to the )?(left|right|forwards?|backwards?|east|west)(?:wards)? (?:with|by) (?:a force of )?([\d.]+) ?N\b/gi, (m, d1, f1, d2, f2) => (d1.toLowerCase() === d2.toLowerCase() || f1 === f2 ? m : `is pushed with a force of ${Math.max(+f1, +f2)} N against a resistance of ${Math.min(+f1, +f2)} N`))
  .replace(/^(?:two )?forces of ([\d.]+) ?N and ([\d.]+) ?N act in opposite directions on (an? [^.]*?)\./i, (m, f1, f2, on) => (f1 === f2 ? m : `${on[0].toUpperCase()}${on.slice(1)} is pushed with a force of ${Math.max(+f1, +f2)} N against a resistance of ${Math.min(+f1, +f2)} N.`))
  // (who pushes, and how heavy they are, is nothing to do with how what they push speeds up)
  .replace(/^(an? [a-z]+(?: [a-z]+)?) of mass [\d.]+ ?kg (?=(?:pushes|pulls|drags|shoves) an? ([a-z]+)[^.]*\bof mass\b[^]*\bacceleration of the \2\b)/i, '$1 ')
  .replace(/(?=[^]*\b(?:horizontal|vertical) components? of the (?:tension|pull|force)\b)(?![^]*\b(?:weight|accelerat|friction|reaction|speed)\b)^[^]*$/i, (all) => all.replace(/ of mass [\d.]+ ?kg\b/i, ''))
  // (off something moving and on to ice: what matters is how fast they are sliding)
  .replace(/\b(?:jumps?|falls?|steps?|slips?) (?:out of|off|from) an? (?:moving )?[a-z]+(?: [a-z]+)? at ([\d.]+ ?m ?\/ ?s) and lands on (?:the )?ice\b/i, 'slides on ice at $1')
  .replace(/\bknocks (an?|the) ([\d.]+ ?k?g [a-z]+(?: [a-z]+)?) (?:forwards?|away|off) at ([\d.]+ ?m ?\/ ?s)/gi, 'hits $1 stationary $2 which moves off at $3')
  .replace(/\bthrown (?:straight |directly )?(?:at|towards) (her|him|them|it) at (?=[\d.]+ ?m ?\/ ?s)/gi, 'moving towards $1 at ')
  .replace(/\bgoes from ([\d.]+ ?m ?\/ ?s) towards (?:her|him|them|the [a-z]+) to ([\d.]+ ?m ?\/ ?s) (?:away from|in the opposite direction|back)(?: (?:her|him|them|the [a-z]+))?/gi, 'arrives at $1 and rebounds at $2')
  .replace(/\bpedals\b(?= at )/gi, 'travels').replace(/\b(?:freewheels|coasts|glides) to (?:a stop|rest|a halt)\b/gi, 'slows to a stop')
  .replace(/\buses ([\d.]+ ?[kM]?J) of energy (to travel|to move|in travelling|travelling|over|in moving|moving)(?=[^]*\bforce\b)(?![^]*\b(?:efficien|heat|wasted)\w*)/i, 'does $1 of work $2')
  // (the least friction that will hold it is the friction it is about to slip with)
  .replace(/^([^]*?)\b(?:rests|is at rest|stays at rest|sits|lies|is placed|stands) on an? (?:rough )?(slope|plane|ramp|hill|roof|board)((?:[^.]|[.](?=[0-9]))*)\.([^]*?)\b(?:smallest|least|minimum|lowest) (?:possible )?(?:value of (?:the )?)?coefficient of friction\b[^]*$/i, '$1rests on a rough $2$3 and is on the point of slipping. Find the coefficient of friction.')
  // (a side by a side is an area)
  .replace(/^(?=[^]*\bpressure\b)[^]*$/i, (all) => all.replace(/\b(?:measuring|measures|that is|which is|of|is)? ?([\d.]+) ?(cm|m) (?:by|x|×) ([\d.]+) ?\2\b(?! ?(?:by|x|×))/i, (m, a, u, b) => ` of area ${+(+a * +b).toPrecision(6)} ${u}²`));

/** falls on somebody, so tall, stood under it: how long that takes, how fast it is by then */
export function ontoHead(raw, taker) {
  const t = raw.toLowerCase().replace(/\s+/g, ' '), ask = asked(t), who = new RegExp(`\\b${FOLK}\\b(?:[^.]|[.](?=[0-9])){0,12}? [\\d.]+ ?m tall\\b`).exec(t); if (!who || !/\b(?:drops?|dropped|falls?|knocked|slips?|toppl\w*)\b/.test(t) || !/below|beneath|under\w*|onto|towards|on (?:his|her|their|the)|head\b|move/.test(t) || /m\/s|thrown|mass of the|force|energy|°|resist|horizontal/.test(t) || /\b(?:reach|hit|land on|strike)\w* the (?:ground|floor|pavement)/.test(ask)) return null;
  const q = taker(raw), tall = q.take('length', /[a-z] $|of $/) , rest = q.take('length'); q.take('mass'); let [h, H] = [tall, rest]; if (!(h > 0) || !(H > 0) || q.left()) return null; if (h > H) [h, H] = [H, h]; if (h > 3 || H < h + 0.5) return null;
  const what = /\b(brick|flower ?pot|plant ?pot|slate|tile|hammer|spanner|bucket|apple|coconut|conker|ball|stone|rock|icicle|acorn|snowball|piano|anvil|roof tile|vase|egg|tomato|water balloon|book)\b/.exec(t)?.[1] || bodyIn(t, 'stone'), id = what.replace(/ /g, '_'), man = who[1];
  const asks = [/how long|\btime\b/.test(ask) && { q: 'time' }, /speed|velocity|how fast/.test(ask) && { q: 'speed' }].filter(Boolean); if (!asks.length) return null;
  return { setup: 'onto_head', scene: { course: [{ piece: 'cliff', height: H, is: /scaffold/.test(t) ? 'building' : /\b(balcony|window|roof|building|tower|bridge|cliff|tree)\b/.exec(t)?.[1] || 'building' }, { piece: 'box', id: 'under', is: man, height: h, length: 0.5, gap: 0 }, { piece: 'ground', is: 'pavement' }], things: [{ id, is: what, start: { at: 'cliff.edge' } }], asks: asks.map((a) => ({ ...a, thing: id, at: 'lands' })) } };
}

/** level from so high: how high it is when it has gone so far along */
export function levelHeight(raw, taker) {
  const t = raw.toLowerCase().replace(/\s+/g, ' '), ask = asked(t); if (!/\bhorizontally\b/.test(t) || !/how high|\bheight\b/.test(ask) || /°|force|energy|bounc|slope|resist|two |another|how far|how long|speed|clear|m high\b(?=[^]*\bnet\b)/.test(ask) || !/\b(?:served|hit|thrown|throws?|fired|kicked|struck|projected|rolls|launched|shot|serves?|hits?)\b/.test(t)) return null;
  const q = taker(raw), u = q.take('speed'), h = q.take('length', /(?:height of|from|at) $/), d = q.take('length'); q.take('mass'); if (!(u > 0) || !(h > 0) || !(d > 0) || q.left() || !/\b(?:away|travelled|gone|moved|along|from)\b/.test(t) || h - 4.9 * (d / u) ** 2 <= 0.05) return null;
  const who = bodyIn(t, 'ball'), id = who.replace(/ /g, '_'); return { setup: 'level_height', scene: { playTo: 'asked', course: [{ piece: 'ground', is: /tennis|\bnet\b|served/.test(t) ? 'court' : 'grass' }], things: [{ id, is: who, start: { at: 'ground.start', height: h }, launch: { speed: u, angle: 0 } }], asks: [{ q: 'height', thing: id, at: { distance: d }, from: 'ground' }] } };
}

/** one let fall from a height and another thrown up to meet it, both at once: when, and how high */
export function dropMeetsThrow(raw, taker) {
  const t = raw.toLowerCase().replace(/\s+/g, ' '), ask = asked(t); if (!/\b(?:same (?:instant|time|moment)|simultaneously|at once|instant)\b/.test(t) || !/\b(?:dropped|released|falls?|let (?:go|fall))\b/.test(t) || !/\b(?:thrown|projected|fired|kicked)\b[^.]*\b(?:up|upwards?)\b/.test(t) || !/\bmeet|\bpass|\bcollide|same height/.test(ask) || /°|horizontal|mass|force|slope|later|resist|how fast|speed (?:of each|when)|bounc/.test(t)) return null;
  const q = taker(raw), h = q.take('length'), u = q.take('speed'); if (!(h > 0) || !(u > 0) || q.left() || !(h / u < (2 * u) / 9.8)) return null; const is = /\bstone/.test(t) ? 'stone' : bodyIn(t, 'ball').replace(/s$/, ''), A = 'first', B = 'second', place = /\b(cliff|tower|building|bridge)\b/.exec(t)?.[1];
  const asks = [/\bwhen\b|how long|\btime\b/.test(ask) && { q: 'time' }, /how high|\bheight\b|\bwhere\b|how far (?:above|from)/.test(ask) && { q: 'height', from: 'ground' }].filter(Boolean); if (!asks.length) return null; void place;
  return { setup: 'drop_meets_throw', scene: { playTo: 'asked', course: [{ piece: 'ground', is: 'grass' }], things: [{ id: A, is, start: { air: h } }, { id: B, is, start: { at: 'ground.start' }, launch: { speed: u, dir: 'up' } }], asks: asks.map((a) => ({ ...a, thing: A, with: B, at: 'meet' })) } };
}

/** off a ramp so fast: the widest gap it clears, to somewhere as high as the ramp's lip */
export function widestGap(raw, taker, g = 9.8) {
  const t = raw.toLowerCase().replace(/\s+/g, ' '), ask = asked(t); if (!/\bramp\b/.test(t) || !/\b(?:gap|river|canyon|jump|ravine|gorge)\b/.test(ask) || !/widest|furthest|farthest|longest|greatest|maximum|how (?:wide|far|long)|biggest|largest/.test(ask) || !/same (?:height|level)|\blevel\b/.test(t) || /lower|below|higher|mass|force|resist|energy|buses|cars\b/.test(t)) return null;
  const q = taker(raw), th = q.take('angle'), u = q.take('speed'); if (!(th > 0 && th < 80) || !(u > 0) || q.left()) return null; const who = /motorbike|motorcycl|stunt rider/.test(t) ? 'motorbike' : /skateboard/.test(t) ? 'skateboarder' : /\bbmx|cyclist|bicycle|\bbike\b/.test(t) ? 'cyclist' : bodyIn(t, 'car'), R = (u * u * Math.sin(2 * th * RAD)) / g;
  return { setup: 'widest_gap', scene: { course: [{ piece: 'ramp', angle: th }, { piece: 'gap', length: R * (1 - 1e-6), ...(/\b(river|canyon|ravine|gorge)\b/.test(t) ? { is: /\b(river|canyon|ravine|gorge)\b/.exec(t)[1] } : {}) }, { piece: 'ground' }], things: [{ id: who, is: who, start: { at: 'ramp.lip' }, launch: { speed: u, angle: th } }], asks: [{ q: 'distance', thing: who, at: 'lands' }] } };
}

export const ASKED = {
  before_joining: { what: 'a mass m1 at u meets m2 at rest and they go on together at V: how fast the first was going', letters: { m1: ['kg', 'mass of the one moving'], m2: ['kg', 'mass of the one at rest'], u: ['m s^-1', 'speed before'], V: ['m s^-1', 'speed together, after'] }, eqs: [E('m_1 u = (m_1 + m_2)V', ['m1', 'u', 'm2', 'V'], (q) => q.m1 * q.u - (q.m1 + q.m2) * q.V, 'momentum: only the first was moving')],
    has: /\b(?:sticks?|stuck|coalesce\w*|embeds?|embedded|lodges?|couples?|coupled|joins?|together|grabs?)\b/, not: not('°|height|swings?|rises?|friction|slope|slides?|energy|restitution|third|opposite|towards each|impulse|time\\b'), read: ({ q, t, ask }) => {
      if (q.count('mass') !== 2 || q.count('speed') !== 1 || !AFTER.test(t) || !BEFORE.test(ask)) return null; const a = q.next('mass'), b = q.next('mass'), V = q.take('speed'), still = /\bat rest\b|stationary|standing still|\bstill\b/; if (!still.test(t)) return null; const near = (n) => still.test(n.post.slice(0, 40)) || /(?:stationary|resting) (?:[a-z]+ ){0,4}$/.test(n.pre), first = near(a) && !near(b), [m1, m2] = first ? [b.v, a.v] : [a.v, b.v], noun = (w, d) => (new RegExp(`\\b(${w})\\b`).exec(t) || [, d])[1];
      return { given: { m1, m2, V }, asks: ['u'], things: [['A', noun('bullet|pellet|dart|arrow|truck|wagon|carriage|trolley|car|ball|skater|lorry|particle', 'block'), 'floor'], ['B', noun('block|target|truck|wagon|carriage|trolley|car|ball|skater|lorry|particle', 'block'), 'floor']], arrows: [F('A', 'u', 'right', 'velocity')] }; } },

  within_limit: { what: 'a distance s in a time t: a speed v, held against a limit V', letters: { s: ['m', 'distance'], t: ['s', 'time'], V: ['m s^-1', 'the speed limit'], v: ['m s^-1', 'its speed'], x: ['m s^-1', 'over the limit by'], n: ['m s^-1', 'under the limit by'] }, eqs: [E('v = s/t', ['v', 's', 't'], (q) => q.v * q.t - q.s, 'its average speed'), E('x = v - V', ['x', 'v', 'V'], (q) => q.x - q.v + q.V, 'how much too fast'), E('n = V - v', ['n', 'V', 'v'], (q) => q.n - q.V + q.v, 'how much in hand')],
    has: /\bspeed limit\b/, not: not('accelerat\\w*|brak\\w*|mass|force|energy|skid\\w*|stops?\\b|slows'), read: ({ q, t, ask }) => {
      if (!/speeding|break(?:ing)? the|over the|exceed\w*|within|too fast|faster than/.test(ask) || q.count('speed') !== 1 || q.count('length') !== 1 || q.count('time') !== 1) return null; const V = q.take('speed'), s = q.take('length'), T = q.take('time'); if (!(V > 0 && s > 0 && T > 0)) return null;
      return { given: { V, s, t: T }, asks: ['v', s / T > V ? 'x' : 'n'], things: [['A', (/\b(car|van|lorry|truck|bus|motorbike|taxi|coach|driver|motorist|motorcyclist)\b/.exec(t) || [, 'car'])[1].replace(/driver|motorist/, 'car').replace('motorcyclist', 'motorbike'), 'road']], arrows: [F('A', 'v', 'right', 'velocity')] }; } },

  holds_up: { what: 'somebody of mass M on the ground holds a rope over a smooth pulley with a mass m hung still on its other end: the ground pushes up with R', letters: { M: ['kg', 'mass of whoever holds it'], m: ['kg', 'mass hung on the rope'], g: ['m s^-2', 'gravity'], T: ['N', 'tension'], R: ['N', 'push of the ground'] }, eqs: [E('T = mg', ['T', 'm', 'g'], (q) => q.T - q.m * q.g, 'the rope holds the load still'), E('R + T = Mg', ['R', 'T', 'M', 'g'], (q) => q.R + q.T - q.M * q.g, 'the rope pulls up on whoever holds it, and so does the ground')],
    has: /\bpulley\b/, not: not('°|accelerat\\w*|table|slope|plane|m\\/s|let go|lets go|released|climb\\w*|third|two pulleys|sits|chair|cradle|speed|constant'), read: ({ q, t, ask }) => {
      if (!new RegExp(`\\b${FOLK}\\b`).test(t) || !/\bhold(?:s|ing)\b/.test(t) || !/\bground\b|\bfloor\b/.test(t) || !/reaction|force|push|tension/.test(ask) || q.count('mass') !== 2) return null; const who = new RegExp(`\\b${FOLK}\\b`).exec(t)[1], M = q.take('mass', new RegExp(`\\b${who}\\b[^.\\d]{0,14}$`)) ?? (() => { const all = [q.next('mass'), q.next('mass')], i = all.findIndex((n) => new RegExp(`^ ?(?:[a-z]+ )?${who}\\b`).test(n.post)); return i < 0 ? undefined : [all[i].v, all[1 - i].v]; })();
      const [A, B] = Array.isArray(M) ? M : [M, q.take('mass')]; if (!(A > 0) || !(B > 0) || B >= A) return null;
      return { given: { M: A, m: B }, asks: [/reaction|push|floor|ground/.test(ask) && 'R', /tension/.test(ask) && 'T'].filter(Boolean), things: [['A', who, 'floor'], ['B', (/\b(bucket|sack|crate|box|barrel|basket|load|block|weight|bag|parcel|bale)\b/.exec(t) || [, 'load'])[1], 'string']], arrows: [F('A', 'R', 'up'), F('A', 'T', 'up'), F('B', 'T', 'up')] }; } },
};

/** down a smooth slope so long and so high: how fast at the bottom, how long it takes */
export function downSmooth(raw, taker) {
  const t = raw.toLowerCase().replace(/\s+/g, ' '), ask = asked(t); if (!/\b(?:smooth|frictionless|no friction|without friction|friction (?:is negligible|can be ignored)|ignor\w* friction|neglect\w* friction)\b/.test(t) || !/\b(slope|ramp|slide|incline|hill|plank|board|chute)\b/.test(t) || !/\b(?:slides?|slid|rolls?|released|goes|runs?|sledges?|let go)\b/.test(t) || !/\bdown\b|released|let go|\bfrom the top\b/.test(t) || !/speed|velocity|how fast|how long|\btime\b/.test(ask) || /°|rough|\bup the\b|then|force|curved|rolls? without|string|pulley|spring|resist|energy|leaves|lands|thrown/.test(t)) return null;
  const q = taker(raw), high = /(?:vertical )?height(?: of)? $|(?:top|end)(?: [a-z]+)* is $|high $|\brise of $|drops? (?:of )?$/, a = q.next('length'), b = q.next('length'); if (!a || !b || q.count('length') > 2) return null;
  const tall = (x) => high.test(x.pre) || /^\w+ (?:high|above|higher|tall|vertical)/.test(x.post), h = tall(a) ? a.v : tall(b) ? b.v : NaN, L = tall(a) ? b.v : a.v; q.take('mass'); const u = q.take('speed') ?? 0; if (!(h > 0) || !(L > h) || q.left()) return null;
  const who = bodyIn(t, 'block'), id = who.replace(/ /g, '_'), at = { distance: L }, asks = [/speed|velocity|how fast/.test(ask) && { q: 'speed', thing: id, at }, /how long|\btime\b/.test(ask) && { q: 'time', thing: id, at }].filter(Boolean);
  return { setup: 'down_smooth', scene: { course: [{ piece: 'slope', length: L, height: h }], things: [{ id, is: who, start: { at: 'slope.top' }, ...(u > 0 ? { launch: { speed: u } } : {}) }], asks } };
}
