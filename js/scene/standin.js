// standin.js — a question no rule reads because of one word in it: "a hovercraft brakes", "a zookeeper walks". What the
// thing is called does not change the mechanics, so the question is tried with an everyday word of the same kind (a car, a
// man, a stone), and what is read has its own name put back. Only a kind that is certain is stood in for: somebody, a road
// vehicle, a solid thing. A feather or a balloon is never a stone.

import { isPerson } from './people.js';

const DRIVES = /^(?:hovercraft|steamroller|ambulance|taxi|cab|minibus|coach|limousine|limo|pickup|jeep|tank|bulldozer|digger|forklift|buggy|go-?kart|kart|milk float|combine|snowplough|snowmobile|quad|campervan|motorhome|camper|racing car|sports car|fire engine|police car|tanker|juggernaut|minivan|scooter|moped|tram|trolleybus|rickshaw|chariot|carriage|batmobile|tuk-?tuk|segway|unicycle|tricycle|hearse|dumper|tractor|lorry|truck|van|bus|suv|hatchback|saloon|convertible|locomotive|steam train|monorail)$/;
const SOLID = /^(?:teapot|kettle|mug|cup|plate|bowl|vase|jug|jar|bottle|can|tin|saucepan|pan|pot|flowerpot|spoon|fork|knife|hammer|spanner|wrench|screwdriver|chisel|bolt|nut|nail|anvil|brick|tile|slate|boulder|pebble|rock|marble|coin|penny|key|keys|ring|watch|phone|mobile|laptop|camera|torch|lantern|lamp|book|dictionary|pencil|pen|ruler|rubber|calculator|radio|television|telly|toaster|microwave|fridge|sofa|chair|stool|piano|guitar|trumpet|drumstick|bell|statue|gargoyle|trophy|helmet|boot|shoe|trainer|wellington|coconut|apple|orange|lemon|melon|watermelon|pumpkin|potato|turnip|carrot|cabbage|onion|egg|cake|pie|loaf|bun|sandwich|sausage|cheese|haggis|dumbbell|kettlebell|suitcase|briefcase|toolbox|lunchbox|parcel|package|crate|barrel|cannonball|snowball|conker|acorn|skull|bone|meteorite|dice|domino|snow globe|doll|robot|sack|sandbag|bucket|spade|shovel|axe|sword|shield|bead|puck|cricket ball|golf ball|tennis ball|rugby ball|bowling ball)$/;
const PARTS = /^(?:slope|hill|ramp|road|track|table|floor|ground|wall|roof|cliff|tower|building|bridge|window|balcony|well|river|lake|sea|pool|platform|shelf|desk|bench|speed|force|mass|weight|angle|distance|height|time|end|edge|top|bottom|side|point|moment|surface|plane|line|direction|resistance|friction|tension|acceleration|velocity|energy|power|driving|engine|driver|passenger|rest|start|stop|straight|horizontal|vertical|smooth|rough|light|constant|steady|uniform|total|average|same|other|first|second|third|net|goal|target|bar|tow|string|rope|cable|pulley|spring|car|man|stone|ball|box|block|crate|particle|runner|cyclist|woman|boy|girl|child|person)s?$/;

/** the question with one unfamiliar noun stood in for: [{ text, name, by }], the likeliest first */
export function standIns(words) {
  const t = String(words), out = [], seen = new Set();
  for (const m of t.matchAll(/\b(?:an?|the|one|his|her|its|another) ((?:[a-z][a-z-]+ )?)([a-z][a-z-]+)\b/gi)) {
    for (const w of [`${m[1]}${m[2]}`.trim(), m[2], m[1].trim()]) {
      const n = w.toLowerCase(); if (!n || seen.has(n) || PARTS.test(n)) continue; seen.add(n);
      const by = DRIVES.test(n) ? ['car', 'van', 'lorry'] : /ist$|rider$/.test(n) && /cycl|scooter|moped|bike/.test(n) ? ['cyclist'] : isPerson(n) ? ['man', 'woman', 'boy'] : SOLID.test(n) ? ['stone', 'box', 'ball'] : null;
      const one = by?.find((b) => !new RegExp(`\\b${b}s?\\b`, 'i').test(t)); if (one) out.push({ text: t.replace(new RegExp(`\\b([Aa])n? ${n}\\b`, 'g'), (x, a) => `${a} ${one}`).replace(new RegExp(`\\b${n}\\b`, 'gi'), one).replace(new RegExp(`\\b${n}s\\b`, 'gi'), `${one}s`), name: n, by: one });
    }
    if (out.length >= 4) break;
  }
  return out;
}
/** a road vehicle read as the plain car a rule falls back on, though the words never say car: given its own name */
export function ownName(read, words) {
  const t = String(words).toLowerCase(); if (!read?.scene?.things?.some((q) => q.is === 'car') || /\bcars?\b/.test(t)) return read;
  const name = [...t.matchAll(/\b(?:an?|the|one|his|her|its) ([a-z-]+ )?([a-z][a-z-]+)\b/g)].flatMap((m) => [`${m[1] || ''}${m[2]}`, m[2], (m[1] || '').trim()]).find((w) => DRIVES.test(w)); return name ? named(read, { name, by: 'car' }) : read;
}
/** what was read, with the thing's own name put back wherever it is called by the other's */
export function named(read, { name, by }) {
  const word = new RegExp(`\\b${by}\\b`, 'g'), put = (x) => (typeof x === 'string' ? x.replace(word, name) : Array.isArray(x) ? x.map(put) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === 'setup' || k === 'law' || k === 'piece' ? v : put(v)])) : x);
  return put(read);
}
