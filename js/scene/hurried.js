// hurried.js — a question typed the way a message is typed, said over as a book would say it.
//
// "a bullet of mass 10g goes into a 2kg block of wood at 300m/s and gets stuck, how fast does the block move". The laws
// (js/scene/setups.js) are written for a book's sentences, and looked at the words as they stand first; only when that
// comes to nothing is the question put through here and looked at again, so nothing read before can come out differently.
//
// hurried(words) → the same question in fuller words. It adds no number, and what it takes for granted (a start from
// rest, a throw that leaves level) is what the question leaves the reader to suppose.

const COUNTS = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six' }, MANY = { two: 2, three: 3, four: 4, five: 5, six: 6 };
const SHORT = { dont: "don't", doesnt: "doesn't", didnt: "didn't", isnt: "isn't", wasnt: "wasn't", arent: "aren't", wont: "won't", cant: "can't", whats: 'what is', wheres: 'where is', hows: 'how is', thats: 'that is', kid: 'child', kids: 'children', theres: 'there is', theyre: 'they are', shes: 'she is', hes: 'he is', u: 'you', ur: 'your', til: 'until', till: 'until', cos: 'because' };
// (a number before a thing there are several of is a count, unless what follows it is a unit)
const UNITY = /^(?:secs?|seconds|mins|minutes|hours|hrs|days|years|met(?:re|er)s|km\w*|kilo\w*|centi\w*|milli\w*|cms|mms|miles|feet|inches|yards|grams|gram\w*|tonnes|tons|kgs|newtons|joules|watts|pascals|degrees|radians|revs|revolutions|turns|rotations|times|lots|points|marks|moles|litres|knots|amps|volts|hertz|oscillations|cycles|swings|percent\w*|units|ms)$/i;
const NOT_THINGS = /^(?:m|s|g|n|j|w|kg|km|cm|mm|ms|mph|kmh|kph|of|and|at|in|to|from|or|is|was|which|then)\b/i;
const SLOPE = '(?:slope|hill|ramp|incline|plane|slide|chute|track|piste|roof)', DEG = '[\\d.]+ ?(?:°|degrees?)', KG = '[\\d.]+ ?(?:kg|g|tonnes?)', V = '[\\d.]+ ?(?:m ?\\/ ?s|m ?s ?(?:\\^?-1|⁻¹)|km\\/h|mph)', LEN = '[\\d.]+ ?(?:cm|km|m)\\b';
const re = (s, f = 'gi') => new RegExp(s, f), cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** the small words: contractions with no apostrophe, counts in figures, a question run on after a comma */
const words = (s) => s.replace(/\b([a-z]+)\b(?!['’])/gi, (m) => { const w = SHORT[m.toLowerCase()]; return w ? (/^[A-Z]/.test(m) ? cap(w) : w) : m; })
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

const swings = (s) => s.replace(/\bswing ([\d.]+ ?m) long\b/gi, 'swing of length $1').replace(/\b(?:gets|is) let go(?: of)? from\b/gi, 'is released from').replace(/\bis let go(?: of)? (?=at|when)/gi, 'is released ')
  .replace(re(`\\b((?:swing|rope|pendulum|string)\\b[^]*?\\breleased (?:from|at) (?:an angle of )?${DEG})(?! (?:to|from|with))`), '$1 to the vertical');

const journeys = (s) => s.replace(/\b([\d.]+ ?k?m) (north|south|east|west)\b/gi, '$1 due $2').replace(/\band then\b/gi, 'then').replace(/\bfrom where (?:it|he|she|they) (?:started|began|set off)\b/gi, 'from its starting point');

/** "at a steady speed" says only that the force is the weight, where the height and the time are given */
const steady = (s) => (/\bpower\b/i.test(s) && /\b(?:lifts?|raises?|hoists?)\b/i.test(s) && !re(V).test(s) ? s.replace(/,? at (?:a )?(?:steady|constant|uniform) (?:speed|rate|velocity)\b/gi, '').replace(/\ba load of (?=[\d.]+ ?kg)/gi, 'a load of mass ') : s);

/** "my dog runs at 8 m/s and the postman …": any dog */
const mine = (s) => s.replace(/\b(?:my|his|her|our|their) (?=(?:dog|cat|brother|sister|friend|dad|mum|car|bike)\b)/gi, 'a ').replace(/\ban? ([\d.]+ ?m) head ?start\b/gi, 'a head start of $1');

export const hurried = (s) => [words, slopes, together, stuck, levelOff, swings, journeys, steady, mine].reduce((t, f) => f(t), String(s));
