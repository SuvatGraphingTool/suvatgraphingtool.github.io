// hurried.js — a question typed the way a message is typed, said over as a book would say it.
//
// "a bullet of mass 10g goes into a 2kg block of wood at 300m/s and gets stuck, how fast does the block move". The laws
// (js/scene/setups.js) are written for a book's sentences, and looked at the words as they stand first; only when that
// comes to nothing is the question put through here and looked at again, so nothing read before can come out differently.
//
// hurried(words) → the same question in fuller words. It adds no number, and what it takes for granted (a start from
// rest, a throw that leaves level) is what the question leaves the reader to suppose.

import { spellRight } from './spelling.js';
import { lettersAlone } from './setups-short.js';

const COUNTS = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six' }, MANY = { two: 2, three: 3, four: 4, five: 5, six: 6 };
const SHORT = { dont: "don't", doesnt: "doesn't", didnt: "didn't", isnt: "isn't", wasnt: "wasn't", arent: "aren't", wont: "won't", cant: "can't", whats: 'what is', wheres: 'where is', hows: 'how is', thats: 'that is', kid: 'child', kids: 'children', theres: 'there is', theyre: 'they are', shes: 'she is', hes: 'he is', u: 'you', ur: 'your', til: 'until', till: 'until', cos: 'because', rite: 'right', ryt: 'right', wen: 'when', wat: 'what' };
// (a number before a thing there are several of is a count, unless what follows it is a unit)
const UNITY = /^(?:secs?|seconds|mins|minutes|hours|hrs|days|years|met(?:re|er)s|km\w*|kilo\w*|centi\w*|milli\w*|cms|mms|miles|feet|inches|yards|grams|gram\w*|tonnes|tons|kgs|newtons|joules|watts|pascals|degrees|radians|revs|revolutions|turns|rotations|times|lots|points|marks|moles|litres|knots|amps|volts|hertz|oscillations|cycles|swings|percent\w*|units|ms)$/i;
const NOT_THINGS = /^(?:m|s|g|n|j|w|kg|km|cm|mm|ms|mph|kmh|kph|of|and|at|in|to|from|or|is|was|which|then)\b/i;
const SLOPE = '(?:slope|hill|ramp|incline|plane|slide|chute|track|piste|roof)', DEG = '[\\d.]+ ?(?:°|degrees?)', KG = '[\\d.]+ ?(?:kg|g|tonnes?)', V = '[\\d.]+ ?(?:m ?\\/ ?s|m ?s ?(?:\\^?-1|⁻¹)|km\\/h|mph)', LEN = '[\\d.]+ ?(?:cm|km|m)\\b';
const re = (s, f = 'gi') => new RegExp(s, f), cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** the small words: contractions with no apostrophe, counts in figures, a question run on after a comma */
const words = (s) => s.replace(/\b([a-z]+)\b(?!['’]|\s*=)/gi, (m) => { const w = SHORT[m.toLowerCase()]; return w ? (/^[A-Z]/.test(m) ? cap(w) : w) : m; })
  .replace(/(^|[^\d.,/^=+×*−-])\b([2-6]) (?=((?:[a-z]+ ){0,2}?)([a-z]{2,}s|people|men|women|children|mice|sheep|geese)\b)/gi, (m, pre, n, mid, noun) => (UNITY.test(noun) || (mid && UNITY.test(mid.trim().split(' ')[0])) || NOT_THINGS.test(mid || noun) ? m : `${pre}${COUNTS[n]} `))
  .replace(/,? (?:and )?(?:doesn't|does not) bounce\b/gi, '')
  .replace(/,\s+(what|how|find|work out|calculate|when|where)\b/gi, (m, w) => `. ${cap(w)}`);

/** no friction, said other ways, is a smooth slope; and what "goes down" one slides down it */
const slopes = (s) => s.replace(/\bfriction-?less\b/gi, 'smooth')
  .replace(re(`\\b(an?|the|its) ((?:${DEG} )?${SLOPE})((?: (?:at|of|inclined at|sloping at) (?:an angle of )?${DEG}(?: to the horizontal)?)?),? (?:with no|without(?: any)?|that has no|which has no|and (?:there is )?no) friction\\b`), (m, d, w, at) => `${/^an$/i.test(d) ? 'a' : d} smooth ${w}${at}`)
  .replace(re(`\\b(?:goes|skis|sledges|zooms|whizzes|shoots|travels|moves) down (?=(?:an?|the) (?:smooth |rough )?(?:${DEG} )?${SLOPE})`), 'slides down ')
  .replace(/^how (fast|far) is (an?|the) ([a-z]+(?: [a-z]+)?) (?:going|moving|travelling) after (?:sliding|going|rolling) ([\d.]+ ?m) (down [^.?]+)[.?]?$/i, (m, f, d, w, x, on) => `${cap(d)} ${w} slides ${on}. How ${f} is it going after ${x}?`)
  .replace(re(`\\bslides down (an?|the) (smooth |rough )?(${DEG}) (${SLOPE}) (?:at|with(?: a| an)?(?: initial)?(?: speed of)?|starting at) (${V})`), (m, d, w, a, on, v) => `slides down ${d} ${w || ''}${on} at ${a} to the horizontal with initial speed ${v}`)
  // (how long it takes to slide so far, with no speed said anywhere: from rest)
  .replace(/^(?=[^]*\b(?:how long|time)\b)(?![^]*(?:\brest\b|released|m ?\/ ?s|m ?s ?(?:-1|\^|⁻)|speed|push|pull))([^]*?\b(?:slides|rolls|glides)) down\b/i, '$1 from rest down')
  .replace(re(`(\\bslides? [^]*${V}[^]*?)\\bhow long (?:does it take|will it take|it takes)(?: for it)? to\\b`), '$1Find the time it takes to');

/** three crates pushed along together are one load of all their mass */
const together = (s) => (/\bbetween\b|\bcontact\b|string|rope|coupl|tow/i.test(s) ? s : s.replace(re(`\\b(pushes|pulls|drags|slides|pushing|pulling) (two|three|four|five|six) ([a-z]+(?: [a-z]+)?),? each (?:of mass|with (?:a )?mass(?: of)?|weighing|having (?:a )?mass of) ([\\d.]+) ?(kg|g|tonnes?)`), (m, does, n, w, x, u) => `${does} ${/^(?:crates|boxes)$/i.test(w) ? 'a pile of crates of mass' : `${w} of total mass`} ${+(MANY[n.toLowerCase()] * x).toFixed(6)} ${u}`));

/** one goes into another and stays there */
const stuck = (s) => s
  .replace(re(`\\b(?:goes|flies|crashes|smashes|slams|is fired|is shot|hits|strikes)(?: into| in)? (an?|the) (${KG}) ([a-z]+(?: of [a-z]+)?) at (${V}),? (?:and|then) (?:(?:it )?(?:gets?|becomes?|is|stays|ends up) (?:stuck|embedded|lodged)|(?:embeds|lodges|sticks)(?: itself)?)(?: in(?:side)?(?: it)?)?\\b`), (m, d, kg, w, v) => `moving at ${v} embeds itself in a stationary ${w} of mass ${kg}`)
  .replace(re(`\\b(?:hits|strikes|goes into) (an?|the) (?:stationary )?(${KG}) ([a-z]+(?: of [a-z]+)?),? (?:and|then) (?:(?:it )?(?:gets?|becomes?|is|stays) (?:stuck|embedded|lodged)|(?:embeds|lodges|sticks)(?: itself)?)(?: in(?:side)?(?: it)?)?\\b`), (m, d, kg, w) => `embeds itself in a stationary ${w} of mass ${kg}`)
  .replace(re(`\\b(embeds(?: itself)?|lodges|gets stuck|sticks) in(?:to|side)? (an?|the) (?:stationary )?(${KG}) ([a-z]+(?: of [a-z]+)?)`), (m, does, d, kg, w) => `embeds itself in a stationary ${w} of mass ${kg}`);

/** a throw off something with a height and no angle leaves level */
const levelOff = (s) => (/°|degree|angle|upwards?|downwards?|horizontal/i.test(s) ? s : s
  .replace(re(`\\b(flicked|pushed|knocked|kicked|thrown|rolled|hit|fired|launched|slides|driven|drives|shoots|flies|runs) off (?=(?:an?|the) )`), '$1 horizontally off ')
  .replace(re(`\\b(an?|the) (${LEN}) (?:high )?(table|desk|shelf|bench|cliff|building|wall|roof|bridge|tower|counter|worktop|ledge|balcony)\\b`), (m, d, h, w) => `${d} ${w} ${h} high`));

/** "brakes from 30m/s to 0": to rest */
const toRest = (s) => s.replace(re(`\\b(from ${V}) (?:down )?to (?:0|zero|nothing|a stop|a halt)(?: ?m ?\\/ ?s)?(?=[ ,.?!]|$)`), '$1 to rest');

/** how high a jump, and how a pin leaves; a record "turning at" is one that turns at */
const jumps = (s) => s.replace(re(`\\b(jumps|leaps|springs|hops) (${LEN}) (?:high|up|into the air|in the air)\\b`), '$1 to a height of $2').replace(/\bwhich (?:flies|shoots|goes|bounces|rolls) (?:off|away|forwards?)(?= at)/gi, 'which moves off').replace(/\b(record|disc|wheel|roundabout|turntable|carousel|fan|merry-go-round)((?: of radius [\d.]+ ?c?m)?) (?:turning|spinning|rotating|going round) at\b/gi, '$1$2 which turns at')
  .replace(re(`\\b(hits|strikes) (an?|the) (?:stationary )?(${KG}) ([a-z]+)(?=[ ,.])`), '$1 $2 $4 of mass $3')
  .replace(re(`\\b(hits|strikes) an? (?:stationary )?([a-z]+) of mass (${KG}) (?:which|that|and it) moves off at (${V})`), '$1 a stationary $2 of mass $3. The $2 moves off at $4').replace(/\b(going|moving|travelling) after(?=\s*(?:[?.!]|$))/gi, '$1 afterwards').replace(/(\d)(rpm)\b/gi, '$1 $2');

/** "when t = 0 its velocity is 2 m/s and 5 seconds later it is 12 m/s in the same direction": from the one to the other in the time */
const atTimes = (s) => { if (/opposite|perpendicular|[ij] ?[+-]|[+-] ?\d*[ij]\b|kg.*kg/i.test(s)) return s; const HAS = '(?:has (?:a )?(?:velocity|speed)(?: of)?|(?:its|the) (?:velocity|speed) is|is (?:moving|travelling)(?: at| with (?:velocity|speed))?(?: of)?|(?:velocity|speed) (?:is|of))', S1 = '(\\d[\\d.]*) ?(?:s\\b|seconds?|secs?)?';
  return s.replace(re(`\\b(?:when|at) (?:time )?t ?= ?0(?: ?s\\b)?,? (?:[a-z]+ ){0,2}?${HAS} (${V}),? and (?:(?:when|at) (?:time )?t ?= ?${S1}|${S1} (?:later|afterwards)),? (?:[a-z]+ ){0,2}?(?:${HAS}|it is|this is|is) (${V})(?: in the same direction)?`), (m, a, t1, t2, b) => `It speeds up from ${a} to ${b} in ${t1 || t2} seconds`); };

/** something swung down through a height, and what it is like where it hits */
const swungInto = (s) => (/\b(?:swings?|swung)\b/i.test(s) ? s.replace(re(`\\bswings (?:down )?from rest through (?:a )?(?:vertical )?(?:drop|height|distance) of (${LEN})(?: (?:and|before it|to) (?:hits?|strikes?|hitting) an? [a-z]+)?`), 'swings from rest and falls through a vertical height of $1').replace(/\b(?:when|as|just before|just as) it (?:hits|strikes) (?:the|a) (?:wall|building|house|tower|car|ground|target)\b/gi, 'at the lowest point') : s);

/** what stands high enough to drop from, with its height said after it; a wall said by its height; sideways is horizontally */
const heights = (s) => s.replace(re(`\\b(drops|dropped|falls|lets go of|knocks|knocked)((?: [a-z]+){0,4}) (?:from|off) (?:the top of )?(an?|the) ((?:[a-z]+ ){0,2}[a-z]+),? (${LEN}) (high|tall)\\b`), (m, does, what, d, w, h, hi) => `${/^knock/i.test(does) && !/m ?\/ ?s/.test(s) ? (/s$/i.test(does) ? 'drops' : 'dropped') : does}${what} ${/m ?\/ ?s/.test(s) ? `from the top of ${d} ${w} ${h} ${hi}` : `from a height of ${h} off ${d} ${w}`}`).replace(re(`\\b(an?|the) (${LEN})[- ]high (wall|table|cliff|desk|shelf|building|roof|bridge|tower|ledge|fence|bench|counter)\\b`), (m, d, h, w) => `${/^an$/i.test(d) ? 'a' : d} ${w} ${h} high`).replace(/\bsideways\b/gi, 'horizontally').replace(re(`\\bgoing (${V}) horizontally`), 'at $1 horizontally').replace(re(`\\bleaves (an?|the) ((?:[a-z]+ )?[a-z]+ ${LEN} high),? horizontally(?= at)`), 'jumps horizontally off $1 $2').replace(/(^|[.?!] |, )what speed does it (hit|land|strike)/gi, '$1at what speed does it $2');

/** straight at a wall and straight back is what "at right angles" says of it */
const headOn = (s) => s.replace(/\b((?:hits|strikes) (?:an?|the) (?:[a-z]+ ){0,2}wall) (?:at right[- ]angles|normally|perpendicularly|head[- ]on),?(?= and)/gi, '$1').replace(/\b(bounces|rebounds) straight back\b/gi, '$1 back').replace(/\b(size|magnitude) of the impulse on it\b/gi, 'impulse on it');

const swings = (s) => s.replace(/\bswing ([\d.]+ ?m) long\b/gi, 'swing of length $1').replace(/\b(?:gets|is) let go(?: of)? from\b/gi, 'is released from').replace(/\bis let go(?: of)? (?=at|when)/gi, 'is released ')
  .replace(re(`\\b((?:swing|rope|pendulum|string)\\b[^]*?\\breleased (?:from|at) (?:an angle of )?${DEG})(?! (?:to|from|with))`), '$1 to the vertical');

const journeys = (s) => s.replace(/\b([\d.]+ ?k?m) (north|south|east|west)\b/gi, '$1 due $2').replace(/\band then\b/gi, 'then').replace(/\bfrom where (?:it|he|she|they) (?:started|began|set off)\b/gi, 'from its starting point');

/** "at a steady speed" says only that the force is the weight, where the height and the time are given */
const steady = (s) => (/\bpower\b/i.test(s) && /\b(?:lifts?|raises?|raising|hoists?|heaves?|winch(?:es)?)\b/i.test(s) && !re(V).test(s) ? s.replace(/,? at (?:a )?(?:steady|constant|uniform) (?:speed|rate|velocity)\b/gi, '').replace(/\ba load of (?=[\d.]+ ?kg)/gi, 'a load of mass ') : s);

/** "my dog runs at 8 m/s and the postman …": any dog */
const mine = (s) => s.replace(/\b(?:my|his|her|our|their) (?=(?:dog|cat|brother|sister|friend|dad|mum|car|bike)\b)/gi, 'a ').replace(/\ban? ([\d.]+ ?m) head ?start\b/gi, 'a head start of $1');

/** what a mechanics student writes short: "ke", "mu", "accel", "w/", "avg", a time in "mins" */
const shorthand = (s) => s.replace(/^\s*(?:f ?= ?ma|suvat|physics|mechanics|maths|quick)(?: question| problem| q)?\s*[:,-]\s*/i, '').replace(/\bw\/(?!\w)\s*/gi, 'with ').replace(/\bw\/o\b/gi, 'without')
  .replace(/\bk\.?e\.?(?=\W|$)/gi, 'kinetic energy').replace(/\bg\.?p\.?e\.?(?=\W|$)/gi, 'gravitational potential energy').replace(/\baccel\b\.?/gi, 'acceleration').replace(/\bdecel\b\.?/gi, 'deceleration').replace(/\bavg\b\.?/gi, 'average').replace(/\bapprox\b\.?/gi, 'approximately')
  .replace(/(?:\bmu\b|μ)\s*(?:=|is|of|being)\s*(?=0?\.\d)/gi, 'the coefficient of friction is ').replace(/\bwith the coefficient of friction is\b/gi, 'with coefficient of friction')
  // (friction 80N, a friction of 80N: said as a force, and an acceleration with its unit left off)
  .replace(/\b(?:with|there is|against)(?: a)? (friction|resistance|drag|air resistance)(?: force)? (?:of )?([\d.]+ ?k?N)\b/gi, 'against a $1 force of $2')
  .replace(/\b((?:ac|de)celerat(?:es|ing|ed)(?: (?:upwards?|downwards?|up|down|uniformly|steadily))?) at (\d+(?:\.\d+)?)(?=\s*(?:[,.?!](?!\d)|$|and\b))/gi, '$1 at $2 m/s^2');

/** a question as a list: "block on a slope, 35 degrees, mass 4kg, smooth": one thing, and what is said of it in any order */
const listed = (s) => s.replace(re(`^\\s*(?:an? |the )?([a-z]+(?: [a-z]+)?) (?:sits |is |sliding |slides |sat )?(on|down) an? (smooth |rough )?(${SLOPE})((?:, *(?:(?:at |angle )?${DEG}|(?:mass )?${KG}|smooth|rough|no friction|from rest|released from rest)){2,4})(?=[.,])`), (m, w, on, how, where, list) => {
  const deg = re(DEG, 'i').exec(list)?.[0], kg = re(KG, 'i').exec(list)?.[0], face = (how || '').trim() || (/smooth|no friction/i.test(list) ? 'smooth' : /rough/i.test(list) ? 'rough' : ''); return deg ? `A ${w}${kg ? ` of mass ${kg}` : ''} ${on === 'down' || face === 'smooth' ? 'slides down' : 'is on'} a ${face ? `${face} ` : ''}${where} at ${deg} to the horizontal${/rest/i.test(list) ? ' from rest' : ''}` : m; });

/** left on a smooth slope with nothing to hold it, and asked how it accelerates: it slides down */
const letSlide = (s) => (/\baccelerat/i.test(s) && !/string|rope|force|push|pull|held|up the|\bup a\b/i.test(s) ? s.replace(re(`\\b(?:is|sits|rests|lies|is placed|is put) on (?=(?:an?|the) smooth ${SLOPE})`), 'slides down ') : s);

/** what an egg, a phone or a cake does at the bottom is hit the ground */
const splat = (s) => s.replace(/\b(when|until|till|before|as) (it|he|she|they) (?:splats?|smashes|crashes|lands?|hits|reaches the (?:floor|ground|bottom)|touches down)(?=\s*(?:[,.?!]|$))/gi, '$1 $2 hits the ground')
  .replace(re(`\\b(falls|drops|slips|tumbles|is knocked|gets knocked) (off|from) (an?|the) (${LEN})(?: high| tall)? ([a-z]+)\\b`), '$1 $2 $3 $5 $4 high')
  .replace(re(`\\b(?:falls|drops|slips|tumbles|rolls|is dropped|is knocked|gets knocked) (?:off|from)(?: the top of)? (an?|the) ([a-z]+(?: [a-z]+)?) (?:(?:that is |which is |at |of )?(?:a )?(?:height (?:of )?)?(${LEN}) ?(?:high|tall|(?:above|off) the (?:ground|floor))?)`), 'falls from a height of $3 off $1 $2')
  .replace(/\bhow fast (?:does|will|did) (it|he|she|the [a-z]+) (?:land|hit(?: the (?:ground|floor))?)\b/gi, 'how fast is $1 going when it hits the ground');

export const hurried = (s) => { const l = lettersAlone(s); return l !== s ? l : [spellRight, shorthand, words, listed, slopes, letSlide, splat, together, stuck, levelOff, toRest, headOn, jumps, atTimes, swungInto, heights, swings, journeys, steady, mine].reduce((t, f) => f(t), String(s)); };
