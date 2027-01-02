// setups-stages.js — ONE MOTION AND THEN ANOTHER, read from the words with no model asked: down a roof and off its edge,
// down a track and off a ramp, over a pulley until the string breaks, the second and third bounce, off a tray carried
// across a room, several things off one table one after another. Asked last, of a question nothing else has read: a
// reader that knows one stage gives the second stage the first one's "from rest" and answers 0 m. And ordinary ways of
// saying what the other setups already know (`otherWords`). Every number finds its place or nothing is read.

import { bodyIn } from './setups-line.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), RAD = Math.PI / 180, root = (x) => (x >= 0 ? [Math.sqrt(x)] : []);
const E = (says, vars, f, what, roots) => ({ says, vars, f, what, ...(roots ? { roots } : {}) }), F = (of, sym, dir, kind = 'force') => ({ of, sym, kind, dir });
const asked = (t) => t.slice(Math.max(0, t.search(/\b(?:find|calculate|what|when|how|determine|work out|show)\b/)));
const id = (n) => n.replace(/[^a-z]+/g, '_'), COUNT = { two: 2, three: 3, four: 4, five: 5, six: 6 }, NTH = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
const TOP = 'table|desk|worktop|work surface|counter|shelf|bench|sideboard|window ?sill|mantelpiece|cupboard|wall|ledge|bed|tray';
const FALL = /\b(?:falls?|fell|falling|drops?|dropped|dropping|slips?|slides? off|slid|rolls? off|topples?|tumbles?|knocked|let go|released?)\b/;
// (what a sentence has falling or thrown, when the first noun in it is a person)
const DROPPED = /\b(?:carrying|holding|holds|carries|with|balancing|drops?|dropping|lets? go of|releases?|loses) (?:an?|the|her|his|their|its) ((?:[a-z]+ )?[a-z]+?)(?= (?:on|in|at|from|and|as|when|while|which|off|over|onto|of|slips|falls|straight|vertically|[\d])|[.,])/;

/* ── the same question in the words the other setups know ─────────────────────────────────────────────────────── */
/** other ways of saying it, for a question nothing could read as it stood; no number is ever changed */
export function otherWords(words) {
  let s = String(words || '').replace(/\s+/g, ' ').trim(); const was = s;
  s = s.replace(/^(?:please )?(?:can you |could you )?(?:draw|sketch|plot|show|graph|illustrate)(?: me)? (?:(?:an?|the) (?:(?:velocity|speed|displacement|distance|height|v|s|a)[- –]?(?:time|t) )?(?:graphs?|picture|diagram|sketch|scene) (?:of|for|showing) )?(?=(?:an?|the|my|some) )/i, '');
  // "A mug falling off a 0.9 m high desk.": a sentence
  s = s.replace(/^(An?|The) ((?:[a-z]+ ){0,2}?[a-z]+) (falling|dropping|slipping|rolling|sliding) (off|from|down)\b/i, (m, a, n, v, o) => `${a} ${n} ${{ falling: 'falls', dropping: 'falls', slipping: 'falls', rolling: 'rolls', sliding: 'slides' }[v.toLowerCase()]} ${o}`).replace(/^(a|the) /, (m) => m.replace(/^./, (c) => c.toUpperCase()));
  // knocked, nudged, brushed off and falling from rest: it falls
  s = s.replace(/\b(?:is|gets|was) (?:accidentally |gently |just )?(?:nudged|knocked|bumped|brushed|tipped|pushed) off (?:the edge of )?((?:an?|the|her|his) (?:[^.]|[.](?=[0-9]))*?)(?: and (?:then )?(?:falls|drops)(?: straight down| vertically)?(?: from rest)?)(?=[.,](?![0-9]))/i, 'falls off $1');
  s = s.replace(/\boff the (?:edge|end|side) of (an?|the)\b/gi, 'off $1');
  s = s.replace(/^((?:An?|The) (?:[a-z]+ ){1,3}?)(?:pulls away from|leaves|moves off from|sets off from) (?:an?|the|its) (?:bus |taxi |tram )?(?:stop|station|kerb|lights|traffic lights|depot|junction|platform) and (?=(?:accelerates|speeds up)\b)/i, '$1');
  // leaping from one thing to another at the same level: over level ground
  s = s.replace(/\b(leaps|jumps|hops|springs) from (?:an?|the|one) [a-z ]+? (at [\d.]+ ?m\/s[^.]*?) and lands on (?:another|a second|the next|the other) [a-z ]+? at the same (?:level|height)/i, '$1 from level ground $2').replace(/\bhow far apart (?:are|were|must) (?:the )?(?:two )?[a-z ]+?(?= and\b|[?.])/i, 'how far does it go');
  s = s.replace(/\b(?:topples|tumbles|drops)(?= (?:off|from) (?:an?|the) )/gi, 'falls');
  // (out of a balloon going up, a helicopter: let go from it)
  s = s.replace(/ (?:when|as) (an? (?:[a-z]+ ){0,2}?[a-z]+) (?:falls|drops|tumbles|is dropped|slips) (?:out of|off|from|over the side of) (?:it|the (?:basket|balloon|helicopter|drone))(?: at| from| when it is at)? a height of /i, '. It drops $1 from a height of ');
  // the words people throw things with, and land with
  s = s.replace(/\b(?:flung|hurled|chucked|lobbed|slung|pitched)\b/gi, 'thrown').replace(/\b(?:flings|hurls|chucks|lobs|slings)\b/gi, 'throws').replace(/\b(?:draw|sketch|plot)(?: (?:its|the|a))? (?:path|trajectory|motion|flight|picture|(?:(?:velocity|speed|displacement|distance|height|v|s)[- –]?(?:time|t) )?graph)(?: of (?:it|this|the motion))?,? (?:and|then) (?:(?:give|find|say|state|work out) )?/gi, 'find ');
  s = s.replace(/\b(ice shelf|ledge|rock|outcrop|ice floe|iceberg|harbour wall|sea wall|river ?bank)(?= [\d.]+ ?m (?:high|above|up))/gi, 'cliff').replace(/\b(?:before (?:it|he|she|they) (?:enters?|reach(?:es)?|lands? in)|(?:on|until) (?:entering|reaching)) the (water|sea|ground)\b/gi, 'it takes to hit the $1').replace(/\bhorizontal distance (?:that )?(it|he|she|they) covers?\b/gi, 'horizontal distance $1 travels');
  s = s.replace(/^(?:a |an |the )?([a-z]+(?: [a-z]+)?) (falls|drops|slides|rolls|slips) (off|from) (?:an? |the )?([a-z]+) ([\d.]+) ?m (?:high|up|tall)\b/i, (m, a, v, o, place, h) => `A ${a} ${v.toLowerCase()} ${o.toLowerCase()} a ${place} ${h} m high`).replace(/ high, (find|give|show|what|how)\b/i, (m, w) => ` high. ${w[0].toUpperCase()}${w.slice(1)}`).replace(/\bFind give\b/i, 'Find');
  return s === was ? null : s;
}

/* ── two stages ───────────────────────────────────────────────────────────────────────────────────────────────── */
const landsOn = (t) => (/\b(?:sea|lake|river|water|pool)\b/.test(t) ? { piece: 'water' } : { piece: 'ground', is: /\bfloor\b/.test(t) ? 'floor' : /\bsnow\b/.test(t) ? 'snow' : /\broad|pavement\b/.test(t) ? 'road' : 'grass' });
const ok = (setup, scene) => (scene.asks.length ? { setup, scene } : null);

/** down a roof, a chute, a slope, and off the end of it, so high above the ground */
function offTheSlope(raw, t, ask, taker) {
  if (!/\b(?:roof|slope|chute|ramp|slide|incline|hill|plane)\b/.test(t) || !/\b(?:leaves?|off|over|reaches) (?:the |its )?(?:lower |bottom )?(?:edge|end|roof|chute|ramp|gutter|lip|slope)\b/.test(t) || !/\bfrom rest\b|\breleased\b|\blet go\b|\bstarts? (?:at|from) rest\b/.test(t) || /\bup(?:wards)?\b|pulley|spring|string|resist\w* (?:force )?of|another|second|loop|circle|vertical (?:height|drop|distance)|above the horizontal|launch|take-?off|climb/.test(t)) return null;
  const q = taker(raw), th = q.take('angle'), mu = q.take(null, /friction|μ|\bmu\b/), h = q.take('length', /(?:height of|drop of)\s*$/) ?? q.take('length', /^m(?:etres)?\b (?:vertically )?(?:above|high|up|from) (?:the |level )?(?:\w+ )?(?:ground|floor|yard|lawn|road|pavement|water|snow|sea)?/, 'post'), L = q.take('length'); q.take('mass');
  if (!(th > 0 && th < 80) || !(h > 0) || !(L > 0) || q.left() || (mu === undefined && /\brough\b|friction/.test(t) && !/smooth|no friction/.test(t))) return null; if (fin(mu) && Math.tan(th * RAD) <= mu) return null;
  const who = bodyIn(t, 'block'), me = id(who), is = /\b(roof|chute|slide|ramp)\b/.exec(t)?.[1] || 'slope', hits = /(?:hits?|strikes?|lands?|reach(?:es)?)(?: on| in)?(?: the)? (?:ground|floor|water|road|snow|pavement)|\blands?\b|landing|impact/;
  const speeds = ask.split(/,|\band\b|[.?;]/).filter((p) => /speed|how fast|velocity/.test(p)), asks = [];
  for (const p of speeds) asks.push({ q: 'speed', thing: me, at: hits.test(p) && !/\bleav|\bedge\b|\bend\b|\bbottom\b/.test(p) ? 'lands' : 'bottom' });
  if (/how far|distance|\bwhere\b/.test(ask)) asks.push({ q: 'distance', thing: me, at: 'lands', from: 'cliff.edge', along: 'ground' }); if (/how long|\btime\b/.test(ask)) return null;   // (which time, of the slide or the fall, is for a reader that can tell)
  return ok('off_the_slope', { course: [{ piece: 'slope', angle: th, length: L, ...(mu > 0 ? { mu } : {}), is }, { piece: 'cliff', height: h, is: is === 'slope' ? 'edge' : is }, landsOn(t)], things: [{ id: me, is: who, start: { at: 'slope.top' } }], asks });
}

/** down a smooth track through a height H and off a ramp at an angle, its lip so high above where they land: the speed at
    the lip comes from H alone, whatever way the track goes */
function offTheRamp(raw, t, ask, taker) {
  if (!/\b(?:track|slope|run|hill|ramp|slide|piste)\b/.test(t) || !/\bsmooth|no friction|frictionless\b/.test(t) || !/\b(?:take-?off|launch\w*|leaves|leaving|ramp|lip)\b/.test(t) || !/\bfrom rest\b/.test(t) || !/\b(?:vertical (?:height|drop|distance)|descends? (?:through )?|drops? (?:through )?|falls? (?:through )?)/.test(t) || /friction (?:is|of)|resist|string|spring|loop|circle/.test(t)) return null;
  const q = taker(raw), th = q.take('angle'), H = q.take('length', /(?:vertical (?:height|drop|distance) of|descends?(?: through)?(?: a height of)?|drops?(?: through)?(?: a height of)?|height of)\s*$/), h = q.take('length', /^m(?:etres)?\b (?:vertically )?(?:above|high|up)\b/, 'post'); q.take('mass');
  if (!(th > 0 && th < 80) || !(H > 0) || !(h > 0) || q.left()) return null;
  const who = bodyIn(t, 'skier'), me = id(who), rise = Math.min(1, H * 0.06), asks = [];
  if (/take-?off|leav|launch|end of the ramp|speed|how fast/.test(ask) && /speed|how fast|velocity/.test(ask)) asks.push({ q: 'speed', thing: me, at: 'leaves' }); if (/how far|distance|\brange\b|where/.test(ask)) asks.push({ q: 'distance', thing: me, at: 'lands', from: 'ramp.lip', along: 'ground' }); if (/how long|\btime\b/.test(ask)) return null;
  // (the lip is H below the start: the slope goes down that and as much again as the ramp rises)
  return ok('off_the_ramp', { course: [{ piece: 'slope', angle: 32, height: +(H + rise).toFixed(4) }, { piece: 'ramp', angle: th, height: +rise.toFixed(4) }, { piece: 'drop', height: h }, landsOn(t)], things: [{ id: me, is: who, start: { at: 'slope.top' } }], asks, ...(/ski|snow|sledg|toboggan/.test(t) ? { set: [{ kind: 'snow' }] } : {}) });
}

/** something carried along by somebody walking, running or riding, and let fall: it keeps their speed */
function offTheTray(raw, t, ask, taker) {
  const m = /\b(waiter|waitress|runner|jogger|girl|boy|man|woman|child|student|teacher|cyclist|skater|skateboarder|athlete|person|chef|nurse|postman|postwoman|walker|hiker|sprinter|robot|referee|farmer|clown)\b(?:[^.]|[.](?=[0-9]))*?\b(?:walk|run|jog|cycl|rid|skat|strid|stroll|hurr|sprint|mov|glid|travel|roll)\w*\b/.exec(t); if (!m || !FALL.test(t) || /\bthrow|\bthrew|\btoss|force|accelerat|°|\bup\b|stairs|escalator|slope|catch|bounc/.test(t)) return null;
  const q = taker(raw), v = q.take('speed'), h = q.take('length'); q.take('mass'); if (!(v > 0) || !(h > 0) || h > 4 || q.left()) return null;
  const who = (DROPPED.exec(t)?.[1] || /\bthe ([a-z]+) (?:slips|falls|drops)\b/.exec(t)?.[1] || 'ball').replace(/^(?:full|empty|small|large|heavy|hot|cold) /, ''), me = id(who), host = id(m[1]); if (me === host) return null;
  const from = /from (?:him|her|them|the (?:waiter|runner|person|cyclist|walker|girl|boy|man|woman))|behind|from where (?:he|she|they)/.test(ask), asks = [/how far|distance|where/.test(ask) && (from ? { q: 'distance', thing: me, with: host, at: 'lands' } : { q: 'distance', thing: me, at: 'lands', along: 'ground' }), /how long|\btime\b/.test(ask) && { q: 'time', thing: me, at: 'lands' }, /speed|velocity|how fast/.test(ask) && { q: 'speed', thing: me, at: 'lands' }, /\bangle\b|direction/.test(ask) && { q: 'angle', thing: me, at: 'lands' }].filter(Boolean);
  const g = landsOn(t); if (/restaurant|caf[eé]|kitchen|room|hall|corridor|office|shop|school/.test(t)) g.is = 'floor'; else if (g.is === 'grass') g.is = 'road';
  return ok('off_the_tray', { course: [g], things: [{ id: host, is: m[1], moves: { speed: v } }, { id: me, is: who, start: { in: host, spot: 'window', height: h } }], asks });
}

/** dropped, and bouncing with the same e every time: the nth bounce's height, the time it lands the nth time */
function nthBounce(raw, t, ask, taker) {
  if (!/\bbounc|\brebound/.test(t) || !/\b(?:second|third|fourth|fifth|2nd|3rd|4th)\b/.test(t) || !/\b(?:dropped|falls|released|let go|drops)\b/.test(t) || /°|horizontal(?:ly)? (?:at|with)|speed of|\bwall\b|stairs|another|two balls|mass.*mass|energy/.test(t)) return null;
  const q = taker(raw), h = q.take('length'), e = q.take(null, /restitution|\be\b\s*(?:=|is)?\s*$/); q.take('mass'); if (!(h > 0) || !(e > 0 && e < 1) || q.left()) return null;
  const who = bodyIn(t, 'ball'), me = id(who), asks = [], nth = (s) => +(/\b([2-5])(?:nd|rd|th)\b/.exec(s)?.[1] ?? NTH[/\b(first|second|third|fourth|fifth)\b/.exec(s)?.[1]]);
  for (const p of ask.split(/\band\b(?! (?:then|so)\b)|[,;.?]/)) { const n = nth(p); if (!n) { if (/height|how high|\btime\b|how long|speed|how fast/.test(p)) return null; continue; }
    if (/height|how high|rises?|reach/.test(p) && !/\btime\b|how long/.test(p)) asks.push({ q: 'max height', thing: me, afterBounce: n }); else if (/\btime\b|how long|when/.test(p)) asks.push({ q: 'time', thing: me, at: 'lands', n }); else if (/speed|how fast/.test(p)) asks.push({ q: 'speed', thing: me, at: 'lands', n: /\bleav|rebound|\bafter\b|\boff\b/.test(p) ? n + 1 : n });   // (as fast up from one bounce as down to the next)
    else return null; }
  if (!asks.length) return null; const most = Math.max(...asks.map((a) => a.afterBounce || a.n));
  return ok('nth_bounce', { course: [landsOn(t.replace(/\bhard\b/, 'floor'))], things: [{ id: me, is: who, start: { air: h }, e, bounces: most + 1 }], asks });
}

/** ridden level off a platform over a row of something that reaches so far out: how far past it */
function overTheRow(raw, t, ask, taker) {
  const row = /\b(?:row|line) of (?:[a-z]+ )?(cars|buses|lorries|vans|trucks|barrels|crates|motorbikes|taxis|tractors|hay bales|people)\b/.exec(t)?.[1]; if (!row || !/\b(?:beyond|past|clear of|from the (?:end|last))\b/.test(ask) || !/\bhorizontally\b/.test(t) || /°|accelerat|ramp\b/.test(t)) return null;
  const q = taker(raw), u = q.take('speed'), d = q.take('length', /(?:stretch\w*|extend\w*|reach\w*|long|length of|row of [a-z ]+?)\s*(?:out )?(?:for )?$/) ?? q.take('length', /^m(?:etres)?\b (?:long|from the (?:foot|base))/, 'post'), h = q.take('length'); q.take('mass'); if (!(u > 0) || !(h > 0) || !(d > 0) || q.left() || !(u * Math.sqrt((2 * h) / 9.8) > d)) return null;
  const who = /\bmotor ?(?:bike|cycle)\b/.test(t) ? 'motorbike' : bodyIn(t, 'car'), me = id(who), tall = Math.min({ buses: 3, lorries: 3, trucks: 3 }[row] || 1.4, h * 0.6);
  return ok('over_the_row', { course: [{ piece: 'cliff', height: h, is: 'platform' }, { piece: 'box', is: row, gap: 0, length: d, height: +tall.toFixed(3) }, { piece: 'ground', is: 'road' }], things: [{ id: me, is: who, start: { at: 'cliff.edge' }, launch: { speed: u, angle: 0 } }], asks: [{ q: 'distance', thing: me, at: 'lands', from: 'box.far', along: 'ground' }] });
}

/** one dropped, another thrown down after it from the same place, both landing together: how fast the second was thrown */
function thrownToCatchUp(raw, t, ask, taker) {
  if (!/\bdropped|falls from rest|released from rest\b/.test(t) || !/\bsecond\b|\banother\b/.test(t) || !/\blater\b|\bafter\b/.test(t) || !/\bthrown (?:vertically |straight )?down/.test(t) || !/\b(?:same (?:instant|time|moment)|together|simultaneously)\b/.test(t) || !/speed|how fast|velocity/.test(ask) || /°|bounc|string/.test(t)) return null;
  const q = taker(raw), h = q.take('length'), w = q.take('time'); if (!(h > 0) || !(w > 0) || q.left() || w >= Math.sqrt((2 * h) / 9.8)) return null;
  const who = bodyIn(t, 'stone').replace(/^(?:second|first|another) /, ''), at = /\b(tower|cliff|bridge|building|window|balcony|roof|crane|well)\b/.exec(t)?.[1] || 'tower', a = `${id(who)}_1`, b = `${id(who)}_2`;
  return ok('thrown_to_catch_up', { course: [{ piece: 'cliff', height: h, is: at }, landsOn(t)], things: [{ id: a, is: who, start: { at: 'cliff.edge' }, launch: { speed: 0, dir: 'down' } }, { id: b, is: who, start: { at: 'cliff.edge', when: w }, launch: { speed: '?', dir: 'down' } }], given: [{ thing: b, at: 'lands', same: a }], asks: [{ q: 'speed', thing: b, at: 'release' }] });
}

/** "3 cups fall off a table one after another": as many as it says, one after the other */
function oneAfterAnother(raw, t, ask, taker) {
  const m = new RegExp(`^(?:the )?(two|three|four|five|six|[2-6]) ((?:[a-z]+ )?[a-z]+?)(?:s|es)? (?:fall|drop|roll|slide|slip|are (?:dropped|knocked|pushed)|tumble|topple)\\b[^.]*?\\b(?:off|from) (?:an?|the) (?:[\\d.]+ ?m high )?(?:\\w+ )?(${TOP})\\b`).exec(t); if (!m || !/one after (?:another|the other)|one by one|in turn|one at a time/.test(t) || /m\/s|mass|force|°|bounc/.test(t)) return null;
  const n = COUNT[m[1]] || +m[1], q = taker(raw); if (/^[2-6]$/.test(m[1])) q.take(null); const gap = q.take('time'), h = q.take('length'); if (q.left()) return null; const who = m[2].replace(/(?:ch|sh|x|ss)e$/, (s) => s.slice(0, -1)), dt = gap ?? 0.5, H = h ?? 0.8, things = [];
  for (let i = 0; i < n; i++) things.push({ id: `${id(who)}_${i + 1}`, is: who, start: { at: 'cliff.edge', ...(i ? { when: +(i * dt).toFixed(4) } : {}) }, launch: { speed: +(0.3 + 0.12 * i).toFixed(2), angle: 0 } });
  const fills = [...(h == null ? [{ path: 'course[0].height', value: H, unit: 'm', word: `height of the ${m[3]}`, text: `the ${m[3]} is ${H} m high (not given)` }] : []), ...(gap == null && n > 1 ? [{ path: 'things[1].start.when', value: dt, unit: 's', word: 'time between them', text: `they leave ${dt} s apart (not given)` }] : []), { path: 'things[0].launch.speed', value: 0.3, unit: 'm/s', word: 'speed off the edge', text: 'each only just goes over the edge, at under 1 m/s (not given)' }];
  return ok('one_after_another', { course: [{ piece: 'cliff', height: H, is: m[3] }, { piece: 'ground', is: 'floor' }], things, fills, asks: [{ q: 'time', thing: things[0].id, at: 'lands', from: 'release' }, { q: 'speed', thing: things[0].id, at: 'lands' }].filter((a, i) => (i ? /speed|fast/.test(ask) : true)) });
}

/** two things off the same edge at once, each level and at its own speed: how long, and how far apart they land */
function twoOffOneEdge(raw, t, ask, taker) {
  const m = new RegExp(`^(?:two|2) ((?:[a-z]+ )?[a-z]+?)(?:s|es)? (?:slide|roll|fall|are (?:pushed|rolled|knocked|slid|thrown)|leave|go|shoot|run)\\b[^.]*?\\b(${TOP}|cliff|roof|platform|balcony|building|bridge|pier|stage)\\b`).exec(t); if (!m || !/\b(?:same (?:moment|time|instant)|together|at once|simultaneously)\b/.test(t) || !/\bhorizontal(?:ly)?\b|\b(?:slide|roll|slid|rolled|pushed)\b/.test(t) || /°|mass|friction|bounc|towards each other|opposite/.test(t)) return null;
  const q = taker(raw), h = q.take('length'), u = q.take('speed'), v = q.take('speed'); if (/^2/.test(t)) q.take(null); if (!(h > 0) || !(u > 0) || !(v > 0) || u === v || q.left()) return null;
  const who = m[1].replace(/^(?:small|identical|similar|equal) /, ''), [a, b] = u > v ? [u, v] : [v, u], one = `${id(who)}_1`, two = `${id(who)}_2`, asks = [/how long|\btime\b/.test(ask) && { q: 'time', thing: one, at: 'lands' }, /apart|between/.test(ask) && { q: 'distance', thing: one, with: two, at: 'lands' }].filter(Boolean);
  if (/speed|how fast|velocity/.test(ask) || (/how far|distance/.test(ask) && !/apart|between/.test(ask))) return null;
  return ok('two_off_one_edge', { course: [{ piece: 'cliff', height: h, is: m[2] }, h < 3 && !/cliff|pier|bridge/.test(m[2]) ? { piece: 'ground', is: 'floor' } : landsOn(t)], things: [{ id: one, is: who, start: { at: 'cliff.edge' }, launch: { speed: a, angle: 0 } }, { id: two, is: who, start: { at: 'cliff.edge' }, launch: { speed: b, angle: 0 } }], asks });
}

/** read one of them, or null */
export function stagesFrom(words, taker) {
  const raw = String(words || '').replace(/\s+/g, ' ').trim(), t = raw.toLowerCase(), ask = asked(t); if (raw.length < 20 || raw.length > 700 || /\([bcd]\)/.test(t)) return null;
  for (const f of [offTheSlope, offTheRamp, offTheTray, nthBounce, overTheRow, thrownToCatchUp, oneAfterAnother, twoOffOneEdge]) { let r = null; try { r = f(raw, t, ask, taker); } catch { r = null; } if (r) return r; }
  return null;
}

/* ── two that are equations ───────────────────────────────────────────────────────────────────────────────────── */
export const STAGED = {
  string_breaks: { what: 'masses m1 (lighter) and m2 over a smooth pulley from rest: acceleration a; after a time t, speed v, the string breaks and the lighter goes on up a further h', letters: { m1: ['kg', 'lighter mass'], m2: ['kg', 'heavier mass'], g: ['m s^-2', 'gravity'], a: ['m s^-2', 'acceleration'], T: ['N', 'tension'], t: ['s', 'time until it breaks'], v: ['m s^-1', 'speed as it breaks'], h: ['m', 'further height it rises'] }, eqs: [
    E('m_2 g - T = m_2 a', ['m2', 'g', 'T', 'a'], (q) => q.m2 * q.g - q.T - q.m2 * q.a, 'the heavier one, going down'), E('T - m_1 g = m_1 a', ['T', 'm1', 'g', 'a'], (q) => q.T - q.m1 * q.g - q.m1 * q.a, 'the lighter one, going up'), E('v = at', ['v', 'a', 't'], (q) => q.v - q.a * q.t, 'from rest until the string breaks'), E('v^2 = 2gh', ['v', 'g', 'h'], (q) => q.v * q.v - 2 * q.g * q.h, 'the string gone: only gravity on it until it stops', { v: (q) => root(2 * q.g * q.h) })],
  has: /\bpulley\b/, not: /slope|incline|table|rough|friction|third|hits? the (?:ground|floor)|reaches the (?:ground|floor)|two pulleys|hang\w* (?:over|off)|°/, read: ({ q, t, ask }) => {
    if (!/\b(?:string|rope|cable|cord) (?:breaks|snaps|is cut)\b|\bcut\b/.test(t) || !/from rest/.test(t) || q.count('mass') < 2 || q.count('time') !== 1) return null; const a = q.take('mass'), b = q.take('mass'), T = q.take('time'); if (a === b) return null;
    const lo = Math.min(a, b); if (q.count('mass')) { if (q.take('mass') !== lo) return null; }   // ("the 3 kg block": said again)
    const asks = [/accelerat/.test(ask) && 'a', /tension/.test(ask) && 'T', /speed|velocity|how fast/.test(ask) && 'v', /height|how high|how far|distance/.test(ask) && 'h'].filter(Boolean); if (!asks.length || (asks.includes('h') && !/\b(?:further|more|extra|before it (?:stops|comes))\b/.test(ask))) return null;
    return { given: { m1: lo, m2: Math.max(a, b), t: T }, of: { m1: 'A', m2: 'B' }, asks, things: [['A', bodyIn(t, 'block').replace(/s$/, ''), 'string'], ['B', bodyIn(t, 'block').replace(/s$/, ''), 'string']], arrows: [F('A', 'T', 'up'), F('B', 'T', 'up'), F('B', 'a', 'down', 'acceleration')] }; } },

  leaves_ball: { what: 'from rest at the top of the outside of a smooth ball of radius r: it leaves the surface at theta from the top, h above the centre, at a speed v', letters: { r: ['m', 'radius'], g: ['m s^-2', 'gravity'], theta: ['°', 'angle from the top'], h: ['m', 'height above the centre'], v: ['m s^-1', 'speed as it leaves'] }, eqs: [
    E('h = (2/3)r', ['h', 'r'], (q) => 3 * q.h - 2 * q.r, 'energy, v^2 = 2g(r - h), put into the weight’s part towards the centre being all there is, v^2 = gh'), E('v^2 = gh', ['v', 'g', 'h'], (q) => q.v * q.v - q.g * q.h, 'where the surface stops pushing', { v: (q) => root(q.g * q.h) }), E('cos(theta) = h/r', ['theta', 'h', 'r'], (q) => Math.cos(q.theta * RAD) - q.h / q.r, 'how far round', { theta: (q) => [Math.acos(q.h / q.r) / RAD] })],
  has: /\b(?:sphere|hemisphere|dome|globe|ball|cylinder|igloo)\b/, not: /rough|friction|string|inside|initial speed|projected|given a speed|m\/s\b|angular|collid|two|rolls without/, read: ({ q, t, ask }) => {
    if (!/\b(?:top|highest point)\b/.test(t) || !/\bsmooth|ic[ey]|frictionless\b/.test(t) || !/\b(?:leaves?|loses? contact|comes? off|lifts? off|stops? touching)\b/.test(t) || !/\bradius\b|\bdiameter\b/.test(t) || !/from rest|slight(?:ly)?|tiny|gentl[ey]|released/.test(t)) return null; const d = q.take('length'); q.take('mass'); if (!(d > 0)) return null; const r = /\bdiameter\b/.test(t) && !/\bradius\b/.test(t) ? d / 2 : d;
    const asks = [/height|how high|how far above/.test(ask) && 'h', /speed|velocity|how fast/.test(ask) && 'v', /\bangle\b/.test(ask) && 'theta'].filter(Boolean); if (/above the (?:ground|floor|base|table)/.test(ask) && !/\bhemispher|\bdome\b|\bigloo\b/.test(t)) return null;   // (half a ball stands on its centre)
    return asks.length ? { given: { r }, asks, things: [['A', bodyIn(t, 'bead'), 'floor'], ['B', /\b(hemisphere|dome|igloo|cylinder|globe)\b/.exec(t)?.[1] || 'sphere', 'floor']], arrows: [F('A', 'v', -48, 'velocity')] } : null; } },

  pulley_rise: { what: 'two loads over a smooth pulley, the heavier m2 let go h above the floor, where it stays: speed v as it lands; the lighter rises H in all', letters: { m1: ['kg', 'lighter mass'], m2: ['kg', 'heavier mass'], g: ['m s^-2', 'gravity'], a: ['m s^-2', 'acceleration'], T: ['N', 'tension'], h: ['m', 'height it falls'], v: ['m s^-1', 'speed as it lands'], H: ['m', 'greatest height above its start'] }, eqs: [
    E('m_2 g - T = m_2 a', ['m2', 'g', 'T', 'a'], (q) => q.m2 * q.g - q.T - q.m2 * q.a, 'the heavier one, going down'), E('T - m_1 g = m_1 a', ['m1', 'g', 'T', 'a'], (q) => q.T - q.m1 * q.g - q.m1 * q.a, 'the lighter one, going up'), E('v^2 = 2ah', ['v', 'a', 'h'], (q) => q.v * q.v - 2 * q.a * q.h, 'from rest, to the floor', { v: (q) => root(2 * q.a * q.h) }), E('v^2 = 2g(H - h)', ['v', 'g', 'H', 'h'], (q) => q.v * q.v - 2 * q.g * (q.H - q.h), 'the string slack, it coasts on up')],
  has: /\bpulley\b/, not: /table|slope|incline|plane|two pulleys|third|rough|resistance|reaches the pulley|breaks|snaps/, read: ({ q, t, ask }) => {
    if (!/\b(?:greatest|maximum) height\b/.test(ask) || !/above (?:its|the) (?:starting|start|initial|first|original)|above where it (?:started|began)/.test(ask) || !/\b(?:ground|floor)\b/.test(t) || /°/.test(t)) return null; const a = q.take('mass'), b = q.take('mass'), h = q.take('length'); if (!(a > 0) || !(b > 0) || a === b || !(h > 0)) return null;
    while (q.count('mass')) { const m = q.take('mass'); if (m !== a && m !== b) return null; } const is = bodyIn(t, 'block').replace(/s$/, '');
    return { given: { m1: Math.min(a, b), m2: Math.max(a, b), h }, of: { m1: 'A', m2: 'B' }, asks: [/accelerat/.test(ask) && 'a', /tension/.test(ask) && 'T', /speed|velocity|how fast/.test(ask) && 'v', 'H'].filter(Boolean), things: [['A', is, 'string'], ['B', is, 'string']], arrows: [F('A', 'T', 'up'), F('B', 'T', 'up'), F('B', 'a', 'down', 'acceleration')] }; } },

  falls_then_steady: { what: 'falls freely from rest for t1, then comes down the rest of h at a steady speed v: time t2 for that, T in all', letters: { h: ['m', 'height'], g: ['m s^-2', 'gravity'], t1: ['s', 'time falling freely'], d: ['m', 'fallen freely'], w: ['m s^-1', 'speed as the parachute opens'], v: ['m s^-1', 'steady speed'], t2: ['s', 'time at the steady speed'], T: ['s', 'time in all'] }, eqs: [
    E('w = g t_1', ['w', 'g', 't1'], (q) => q.w - q.g * q.t1, 'falling freely from rest'), E('d = (1/2)g t_1^2', ['d', 'g', 't1'], (q) => q.d - 0.5 * q.g * q.t1 ** 2, 'how far that is'), E('h - d = v t_2', ['h', 'd', 'v', 't2'], (q) => q.h - q.d - q.v * q.t2, 'the rest, at a steady speed'), E('T = t_1 + t_2', ['T', 't1', 't2'], (q) => q.T - q.t1 - q.t2, 'the two together')],
  has: /\bparachut|skydiv|canopy\b/, not: /force|mass|resist|°|horizontal|decelerat\w* (?:at|of)|m\/s²|two|deploy\w* at a height/, read: ({ q, t, ask }) => {
    if (!/fall\w* freely|free ?fall|freely under gravity|drops freely/.test(t) || !/immediately|at once|instantly|straight away/.test(t)) return null; const h = q.take('length'), t1 = q.take('time'), v = q.take('speed'); if (!(h > 0) || !(t1 > 0) || !(v > 0) || h <= 4.9 * t1 * t1) return null;
    const asks = [/(?:total|whole) time|time of (?:the|her|his) descent|how long (?:does|is) the (?:whole |entire )?(?:descent|jump|fall)|time (?:taken )?to (?:reach|land)/.test(ask) && 'T', /(?:speed|how fast)[^.]*(?:when|as|before|opens)/.test(ask) && 'w', /how far|distance/.test(ask) && 'd'].filter(Boolean);
    return asks.length ? { given: { h, t1, v }, asks, things: [['A', 'parachutist', 'air']], arrows: [F('A', 'v', 'down', 'velocity')] } : null; } },

  hit_then_slides: { what: 'a mass m1 at u meets m2 at rest head on, coefficient of restitution e (or they go on together); m2 goes off at v and slides d on a rough level, mu, to a stop', letters: { m1: ['kg', 'mass'], m2: ['kg', 'mass'], u: ['m s^-1', 'speed before'], e: ['', 'coefficient of restitution'], w: ['m s^-1', 'velocity of the first after'], v: ['m s^-1', 'speed of the second after'], mu: ['', 'coefficient of friction'], g: ['m s^-2', 'gravity'], a: ['m s^-2', 'deceleration'], d: ['m', 'distance it slides'] }, eqs: [
    E('m_1 u = m_1 w + m_2 v', ['m1', 'u', 'w', 'm2', 'v'], (q) => q.m1 * q.u - q.m1 * q.w - q.m2 * q.v, 'momentum is kept'), E('v - w = e u', ['v', 'w', 'e', 'u'], (q) => q.v - q.w - q.e * q.u, 'speed apart is e × speed together'), E('a = mu g', ['a', 'mu', 'g'], (q) => q.a - q.mu * q.g, 'only friction on it after'), E('v^2 = 2ad', ['v', 'a', 'd'], (q) => q.v * q.v - 2 * q.a * q.d, 'until it stops', { v: (q) => root(2 * q.a * q.d) })],
  has: /restitution/, not: /slope|incline|°|wall|third|bounce|dropped|string|impulse|towards each other|opposite/, read: ({ q, t, ask, raw }) => {
    if (!/\b(?:rough|friction)\b/.test(t) || !/\b(?:stationary|at rest)\b/.test(t) || !/slid|stop|comes to rest/.test(t) || q.count('mass') !== 2 || q.count('speed') !== 1) return null; const m1 = q.take('mass'), m2 = q.take('mass'), u = q.take('speed'), e = q.take(null, /restitution[^.\d]*$/), mu = q.take(null, /friction[^.\d]*$/); if (!(e >= 0 && e <= 1) || !(mu > 0)) return null;
    const asks = [/speed|velocity|how fast/.test(ask) && 'v', /distance|how far/.test(ask) && 'd'].filter(Boolean); if (!asks.length) return null;
    const n = [...t.matchAll(/\b(?:an?|the) (?:stationary |identical |second )?([a-z]+(?: [a-z]+)?) (?:of mass|which|sliding|moving|at rest)/g)].map((m) => m[1].replace(/^(?:stationary|smooth) /, ''));
    return { given: { m1, m2, u, e, mu }, of: { m1: 'A', m2: 'B' }, asks, things: [['A', n[0] || 'block', 'floor'], ['B', n[1] || 'block', 'floor']], arrows: [F('A', 'u', 'right', 'velocity'), F('B', 'v', 'right', 'velocity')] }; } },

  falls_in_lift: { what: 'something let go from the ceiling of a lift, h above its floor, the lift going up with acceleration a (negative: downwards): time t to the floor', letters: { h: ['m', 'height of the ceiling'], g: ['m s^-2', 'gravity'], a: ['m s^-2', 'acceleration of the lift'], b: ['m s^-2', 'acceleration towards the floor'], t: ['s', 'time'] }, eqs: [
    E('b = g + a', ['b', 'g', 'a'], (q) => q.b - q.g - q.a, 'it falls, and the floor comes up to meet it'), E('h = (1/2)b t^2', ['h', 'b', 't'], (q) => q.h - 0.5 * q.b * q.t ** 2, 'they start together, neither moving past the other')],
  has: /\b(?:lift|elevator)\b/, not: /mass|force|tension|reaction|thrown|m\/s\b(?!²|\^)|steady|constant (?:speed|velocity)/, read: ({ q, t, ask }) => {
    if (!/\b(?:ceiling|roof|top)\b/.test(t) || !/\b(?:drops?|falls?|comes? loose|works? loose|released|dropped)\b/.test(t) || !/how long|\btime\b/.test(ask) || !/accelerat/.test(t)) return null; const h = q.take('length'), a0 = q.take('acc'); if (!(h > 0) || !(a0 > 0)) return null;
    const a = /\b(?:down|downwards?)\b/.test(t) ? -a0 : a0; if (a <= -9.7) return null; const who = /\b(bolt|screw|nut|coin|lamp|light bulb|bulb|tile|panel|ball|key|nail|washer)\b/.exec(t)?.[1] || 'bolt';
    return { given: { h, a }, asks: ['t'], things: [['A', who, 'air'], ['B', 'lift', 'floor']], arrows: [F('A', 'g', 'down', 'acceleration'), F('B', 'a', a < 0 ? 'down' : 'up', 'acceleration')] }; } },

  pushed_up_level: { what: 'a mass m on a rough slope at theta, a level force P into it, on the point of moving up: friction F at its limit, down the slope', letters: { m: ['kg', 'mass'], g: ['m s^-2', 'gravity'], theta: ['°', 'slope'], mu: ['', 'coefficient of friction'], N: ['N', 'normal reaction'], F: ['N', 'friction'], P: ['N', 'level force'] }, eqs: [
    E('N cos(theta) = mg + F sin(theta)', ['N', 'theta', 'm', 'g', 'F'], (q) => q.N * Math.cos(q.theta * RAD) - q.m * q.g - q.F * Math.sin(q.theta * RAD), 'straight up and down'), E('P = N sin(theta) + F cos(theta)', ['P', 'N', 'theta', 'F'], (q) => q.P - q.N * Math.sin(q.theta * RAD) - q.F * Math.cos(q.theta * RAD), 'across'), E('F = mu N', ['F', 'mu', 'N'], (q) => q.F - q.mu * q.N, 'friction at its limit')],
  has: /\bhorizontal force\b|\bforce[^.]* (?:horizontally|which is horizontal|is horizontal)\b/, not: /down the (?:plane|slope)|string|pulley|smooth|accelerat|rope|least|sliding down|parallel/, read: ({ q, t, ask }) => {
    if (!/point of (?:moving|sliding|slipping) up|just (?:moves?|starts?[^.]*|about to move) up/.test(t) || !/slope|plane|incline|ramp/.test(t)) return null; const m = q.take('mass'), theta = q.take('angle'), mu = q.take(null, /friction|μ|\bmu\b/) ?? q.take(null); if (!(m > 0) || !(theta > 0) || !(mu > 0) || mu * Math.tan(theta * RAD) >= 1) return null;
    const asks = [/reaction/.test(ask) && 'N', /force|\bp\b/.test(ask) && 'P'].filter(Boolean); return asks.length ? { given: { m, theta, mu }, asks, things: [['A', bodyIn(t, 'block'), 'slope', theta]], arrows: [F('A', 'P', 'right'), F('A', 'F', 180 + theta), F('A', 'N', 90 + theta)] } : null; } },

  lands_and_slides: { what: 'off a ledge level at u, down h to the level, x along; then, as fast along as before, it slides D to a stop at a', letters: { u: ['m s^-1', 'speed along'], h: ['m', 'drop'], g: ['m s^-2', 'gravity'], t: ['s', 'time in the air'], x: ['m', 'distance from the ledge'], D: ['m', 'distance it slides'], a: ['m s^-2', 'deceleration'] }, eqs: [
    E('h = (1/2)g t^2', ['h', 'g', 't'], (q) => q.h - 0.5 * q.g * q.t ** 2, 'falling'), E('x = ut', ['x', 'u', 't'], (q) => q.x - q.u * q.t, 'along, at a steady speed'), E('u^2 = 2aD', ['u', 'a', 'D'], (q) => q.u * q.u - 2 * q.a * q.D, 'slowing to a stop', { u: (q) => root(2 * q.a * q.D) })],
  has: /\bhorizontally\b/, not: /°|mass|friction|bounc|force|restitution|from rest/, read: ({ q, t, ask }) => {
    if (!/\b(?:ledge|cliff|platform|bank|edge|dune|roof|ramp|dock)\b/.test(t) || !/\b(?:slides?|skids?|brakes?|slows?|comes?) (?:to (?:a stop|rest|a halt)|down)?/.test(t) || !/\b(?:stop|rest|halt)\b/.test(t) || !/horizontal speed|same speed along|speed along/.test(t)) return null; const u = q.take('speed'), D = q.take('length', /(?:further|another|next|in|over|slides?|skids?)\s*$/), h = q.take('length'); if (!(u > 0) || !(h > 0) || !(D > 0)) return null;
    const asks = [/\btime\b|how long/.test(ask) && 't', /how far|distance/.test(ask) && 'x', /decelerat/.test(ask) && 'a'].filter(Boolean); return asks.length ? { given: { u, h, D }, asks, things: [['A', bodyIn(t, 'car'), 'air']], arrows: [F('A', 'u', 'right', 'velocity')] } : null; } },
};

/* ── names ────────────────────────────────────────────────────────────────────────────────────────────────────── */
const NOT_NAME = /^(?:on|in|at|up|it|its|and|then|of|off|to|from|which|that|there|down|is|one|another|second|first|both|each|same|when|stack|pile|set|pair|number|kind|piece)$/, TAIL = / (?:of|on|in|at|from|which|that|is|are|and|then|compresses|compress|slides|falls|moves|rests|stands|hangs|travels|starts|leaves|hits|lies|sits|rolls|was|when|as|with|by|has|have|having)$/;
const CARRIED = /\b(?:throws?|tosses|drops?|releases?|lets? go of|hurls?|flings?|kicks?|lobs?|launches|fires|catches|pushes) (?:an?|the|his|her|their|its|some) ((?:[a-z-]+ ){0,2}?[a-z-]+?)(?= (?:of|at|straight|vertically|horizontally|up|upwards|down|off|out|from|with|into|over|onto|in|on|to|and|so|as|when|which)\b|[.,?]|$)/;
/** what a thing is called, put right where the words ran on ("block compresses", "parcel of") or are no name ("on") */
export function namesRight(s, words) {
  const t = ` ${String(words || '').toLowerCase().replace(/\s+/g, ' ')}`;
  for (const q of (s?.scene || s?.sketch)?.things || []) {
    let n = String(q.is || '').trim(); while (TAIL.test(n)) n = n.replace(TAIL, '').trim();
    // (a picnic basket, called a picnic; or a stone, where the words say what is let go)
    const held = CARRIED.exec(t)?.[1]; if (held && n && held.startsWith(`${n} `) && !NOT_NAME.test(held.split(' ').at(-1))) n = held;
    const fell = / (?:when|as) an? ((?:[a-z]+ ){0,2}?[a-z]+) (?:is dropped|is released|falls|drops|slips) (?:from|out of|off) (?:it|the)\b/.exec(t)?.[1]; if (n === 'stone' && fell && !/\bstone\b/.test(t)) n = fell;
    if (!n || NOT_NAME.test(n)) { const m = CARRIED.exec(t)?.[1]; n = m && !NOT_NAME.test(m) ? m : 'ball'; } q.is = n;
  }
  // (a stack of cups, called a stone for want of a name: cups)
  const one = (s?.scene || s?.sketch)?.things, many = /\b(?:stack|pile|tower|set|box|bag|tray|bunch|pair) of ((?:[a-z]+ )?[a-z]+)\b(?= (?:is|are|falls?|drops?|slides?|slips?|rolls?))/.exec(t)?.[1];
  if (one?.length === 1 && many && /^(?:stone|ball|particle|object)$/.test(one[0].is) && !new RegExp(`\\b${one[0].is}s?\\b`).test(t)) one[0].is = `${/\b(stack|pile|tower|set|box|bag|tray|bunch|pair) of/.exec(t)[1]} of ${many}`;
  return s;
}
