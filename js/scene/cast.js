// cast.js — who is who in a joined or a colliding pair, read from the question's own words.
//
// "A monkey of mass 12 kg and a bunch of bananas of mass 9 kg hang from the two ends of a rope": the laws only need two
// masses, and so did the picture, which drew two grey weights. Here each mass is given back its name, so that both views
// draw a monkey and a bunch of bananas (js/render/castart.js does the drawing, js/render/hoist3d.js the place).
//
// castOf(words, can) → [{ kg, noun }] in the order said. can(noun): whether there is a picture of it; the longest part of
// the phrase that has one is taken. castFor(words, { A: 12, B: 9 }, can) → { A: 'monkey', B: 'bunch of bananas' }, or null.
//
// It names; it works nothing out. The state at the foot (setCast, castNow) is what the open kit is drawn with.

const UNIT = { kg: 1, kilogram: 1, kilograms: 1, g: 0.001, gram: 0.001, grams: 0.001, tonne: 1000, tonnes: 1000, t: 1000 };
const NUM = '(\\d[\\d,]*(?:\\.\\d+)?|\\.\\d+)\\s*(kg|kilograms?|grams?|g|tonnes?|t)\\b';
/** words that name no particular thing: it stays a weight or a block */
const PLAIN = /^(?:particles?|mass(?:es)?|body|bodies|objects?|loads?|weights?|blocks?|things?|items?|systems?|one|other|it|they|each|both|first|second|third|total|combined|uniform|light|end|string|rope|pulley|thing|which|that|and)$/;
const DROP = /^(?:a|an|the|another|one|two|its|his|her|their|this|that|some|both|each|of|small|large|big|heavy|light|little|smooth|rough|uniform|identical|moving|stationary|empty|full|loaded|running|sleeping|hungry|angry|fat|tiny|huge|giant|old|young|hanging|freely|suspended|smaller|larger|heavier|lighter|second|wooden|metal|steel|toy(?= [a-z]))\s+/;

/** the longest part of a phrase there is a picture of: "large wooden crate of apples" → "crate of apples", "crate" */
export function pictured(phrase, can) {
  let p = String(phrase || '').toLowerCase().replace(/[^a-z\s'-]/g, ' ').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 6 && !PLAIN.test(p) && !can(p) && DROP.test(p); i++) p = p.replace(DROP, '');
  p = p.replace(/ (?:floating|away|off|forwards?|backwards?|drifting)$/, ''); if (!p || PLAIN.test(p)) return null;
  if (/^blocks? of (?:wood|ice|stone|metal|steel|concrete)$/.test(p) && can(p)) return p;
  const [head, ...of] = p.split(/ (?:of|full of|containing|carrying|with) /), hs = head.split(' ');
  while (hs.length > 1 && /^[a-z]$/.test(hs.at(-1))) hs.pop();   // (particle P)
  // (a traffic light is not a light one)
  if (PLAIN.test(hs.at(-1))) return hs.length > 1 && hs.at(-1) === 'light' && can(hs.join(' ')) ? hs.join(' ') : null;
  for (let i = 0; i < hs.length; i++) {
    const h = hs.slice(i).join(' '); if (PLAIN.test(h)) return null;
    for (const q of [of.length ? `${h} of ${of.join(' of ')}` : null, h, h.replace(/s$/, '')]) if (q && q.length > 1 && can(q)) return q;
  }
  return null;
}

/** every mass the words give, with what it is the mass of */
export function castOf(words, can) {
  // ("weighs 40 N" names it as well as its mass would)
  const t = String(words || '').toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, ' ').replace(/\b(?:weighs|weighing|of weight|has (?:a )?weight(?: of)?|with weight) ([\d.]+) ?n\b/g, (m, x) => `of mass ${+x / 9.8} kg`), out = [];
  const cut = (p) => p.replace(/\b(?:is|are|was|and|on|onto|in|at|to|by|with|from|which|that|who|has|have|hits?|strikes?|collides?|hangs?|hanging|rests?|resting|sits?|sitting|lies|lying|connected|joined|attached|tied|moves?|moving|travel\w*|thrown|kicked|rolled|rolling|flying|coming|catches|catching|initially|going|drifting|floating|running|runs?|climbs?|sliding|slides?|jumps?|leaps?|steps?|dives?|stands?|standing|starts?|falls?|falling|tows?|pulls?|raises?|lifts(?= a)|carries|carrying(?= a)|horizontally|vertically|along|up|down|over|through|towards?|each|respectively)\b.*$/, '').trim();
  const nameBefore = (i) => {
    // "… a monkey of mass", "the safe has a mass of", "the monkey's mass is", "a monkey, mass": what is left once the mass is taken off the end
    const s = t.slice(Math.max(0, i - 110), i), m = /^(.*?)[\s,(:]*(?:'s)?\s*(?:\b(?:of|with|has|have|had|having|is of|and its|whose|weighs?|weighing)\s+)*(?:(?:a|the|total|combined|its)\s+)*(?:\b(?:mass(?:es)?|weigh(?:s|ing)?)\b)?\s*(?:of|is|are|=|:)?\s*$/.exec(s);
    // ("over a pulley at the edge of the table to a mass of 2 kg": a mass, and nothing said of what)
    if (/\b(?:to|by|at|on|onto|from|over|supports?|carr(?:y|ies)|holds?|and)\s+(?:a|another)\s+(?:second |hanging |smaller |larger |lighter |heavier )?mass (?:of )?$/.test(s)) return null;
    if (!m) return null; const body = m[1].replace(/\b(?:freely )?(?:hanging|suspended|stationary) (?=[a-z])/g, '').replace(/(?:,|\s(?:which|who|that))\s*$/, '').replace(/\s[a-z]$/, '').split(/[.;:]\s/).at(-1);
    const said = [...body.matchAll(/\b(?:a|an|the|another|two|his|her|their)\s+((?:(?!(?:a|an|the|another|two|his|her|their)\b)[a-z][a-z'-]*\s*)+)/g)].map((q) => q[1].trim());
    const last = said.at(-1); if (!last) { const w = cut(body.trim().split(' ').slice(-2).join(' ')); return w ? [w] : null; }
    // (only a phrase that runs right up to the mass is what the mass is of)
    const names = said.slice(0, -1).map(cut).filter(Boolean); return [...names, ...last.split(/ and /).map(cut)].filter(Boolean);
  };
  let lastNames = null, lastEnd = -1;
  // ("a 2 kg block of wood": named after its mass, and by a word that is no particular thing: not whatever was named before it)
  const PLAINLY = /^(?:[a-z]+ ){0,2}?(?:blocks?|particles?|mass(?:es)?|loads?|weights?|body|object)\b/;
  for (const m of t.matchAll(new RegExp(NUM, 'g'))) {
    const kg = +m[1].replace(/,/g, '') * (UNIT[m[2]] || 1), i = m.index, end = i + m[0].length;
    let noun = null, plain = false;
    // "a 200 kg piano"
    const post = /^\s+((?:[a-z][a-z'-]*\s?){1,3})/.exec(t.slice(end)); if (post && !/^(?:and|is|are|hangs?|rests?|sits?|stands?|slides?|moves?|moving|travel\w*|on|in|at|to|by|with|from|which|that|who|connected|joined|attached|lies|has|have|each|respectively|tows?|pulls?|per|over|when|runs?|climbs?|push(?:es)?|shoves?|hits?|strikes?|throws?|kicks?|catch(?:es)?|holds?|carr(?:y|ies)|jumps?|leaps?|steps?|walks?|drops?|falls?|collides?|bumps?|crashes)\b/.test(post[1])) { const of = /^((?:[a-z]+ )?blocks? of (?:wood|ice|stone|metal|steel|concrete))\b/.exec(post[1])?.[1]; noun = of && can(of) ? of : pictured(cut(post[1]), can); plain = !noun && PLAINLY.test(post[1]); }
    if (!noun && !plain && !/(?:^|\s)(?:an?|his|her|their|another)\s+$/.test(t.slice(0, i))) {
      const names = nameBefore(i);
      // "of masses 200 kg and 250 kg": the second takes the first's name, or the second of two names
      if (/^\s*(?:and|,|, and)\s*$/.test(t.slice(lastEnd, i)) && lastNames) noun = pictured(lastNames[1] ?? lastNames[0], can);
      else if (names) { const two = /masses/.test(t.slice(Math.max(0, i - 20), i)) ? names.slice(-2) : names.slice(-1); noun = pictured(two[0], can); lastNames = two; }
      // "Its mass is 0.3 kg": what the sentence before was about
      if (!noun && /\b(?:its|his|her|their)\s+(?:total |combined )?mass (?:is|of|=)?\s*$/.test(t.slice(0, i))) for (const q of t.slice(0, i).matchAll(/\b(?:a|an|the)\s+((?:[a-z-]+\s+){0,2}[a-z-]+)/g)) { const p = pictured(cut(q[1]), can); if (p) { noun = p; break; } }
    }
    out.push({ kg, noun }); lastEnd = end;
  }
  // ("Two ice skaters … One has mass 50 kg and the other has mass 80 kg": both are what the two are)
  // ("the 50 kg skater moves off": said again by its mass, the first of that mass is one too)
  for (const o of out) if (!o.noun) o.noun = out.find((q) => q !== o && q.noun && q.kg === o.kg)?.noun || null;
  if (out.length > 1 && out.some((o) => !o.noun)) { const two = /\btwo\s+((?:[a-z-]+\s+){0,2}?[a-z-]+s)\b/.exec(t), n = two && (pictured(two[1], can) || pictured(two[1].split(' ').at(-1).replace(/s$/, ''), can)), n1 = n && n.replace(/(?<!s)s$/, ''); if (n1 && !out.some((o) => o.noun && !n1.endsWith(o.noun) && !o.noun.endsWith(n1) && !new RegExp(`^${n1}s?\\b`).test(o.noun))) for (const o of out) o.noun = n1; }
  // ("two ice skaters of mass 60 kg and 75 kg": each of them is one skater)
  if (/\b(?:two|2)\b/.test(t)) for (const o of out) if (/[a-z]{3}(?<!s)s$/.test(o.noun || '') && new RegExp(`\\b(?:two|2)\\b[^.]*\\b${o.noun}\\b`).test(t)) { const one = pictured(o.noun.slice(0, -1), can); if (one) o.noun = one; }
  return out;
}

/** a name for each body, by its mass; null when none of them has one */
export function castFor(words, masses, can) {
  const list = castOf(words, can), used = new Set(), out = {};
  for (const [id, kg] of Object.entries(masses)) {
    const i = list.findIndex((q, j) => !used.has(j) && Math.abs(q.kg - kg) <= 1e-6 * Math.max(1, kg)); if (i < 0) continue;
    used.add(i); if (list[i].noun) out[id] = list[i].noun;
  }
  // ("hits another at rest": another of the same)
  const ids = Object.keys(masses), one = ids.find((k) => out[k]), other = ids.find((k) => !out[k]); if (ids.length === 2 && one && other && /\banother (?:one\b|at rest|which|that|just like|identical|the same|stationary(?! [a-z]))|\b(?:an?|the|second) (?:identical|equal|similar) (?:ball|sphere|one|car|truck|trolley|puck|marble|particle|block|disc|coin)\b/i.test(words)) out[other] = out[one];
  // (two light trolleys run into each other in a laboratory, not in a car park)
  const all = Object.values(out); if (all.length === 2 && all.every((n) => n === 'trolley') && Object.values(masses).every((kg) => kg < 9) && !/shopping|supermarket|\bshops?\b|\bstore\b|airport|luggage|\bstation\b|car park|hospital/i.test(words)) for (const id of Object.keys(out)) out[id] = 'dynamics trolley';
  // (… and one pulled along by a string over a pulley is one of those too)
  if (/pulley/i.test(words) && !/shopping|supermarket|\bmine\b/i.test(words)) for (const [id, n] of Object.entries(out)) if (n === 'trolley' && masses[id] < 9) out[id] = 'dynamics trolley';
  return all.length ? out : null;
}

/* ── what the open kit is drawn with ── */
let now = null;
/** names by body, and the art that draws them: { names, figure(c, noun, o), flat(g, noun, x, y, w, o) }; null puts the kit's own back */
export function setCast(c) { now = c || null; }
export const castNow = () => now;
