// whose.js — of two bodies in one question, which one a number is said of: the one in front or the one pulled behind it
/* which of two is the one in front and which is pulled behind it: what each is called, for the numbers said of it */
const HAULED = /caravan|trailer|horse ?box|barge|sledge|sled|sleigh|cart|wagon|plough|log|carriage|glider|trolley|boat/, HAULS = /car|van|lorry|truck|tractor|bus|jeep|locomotive|engine|train|tug|horse|pony|dog|motorbike|quad bike/;
export function inTow(t) { const has = new RegExp(`\\b(?:${HAULED.source})\\b`).test(t), sorted = has ? { back: HAULED, front: HAULS } : null; if (sorted) return sorted; const m = new RegExp(`\\b(${HAULS.source})\\b[^.]{0,40}?\\b(?:is|being) (?:towed|pulled|dragged|hauled)[^.]{0,30}? by (?:an?|the) (?:[a-z-]+ )?(${HAULS.source})\\b`).exec(t), a = new RegExp(`\\b(?:tows?|towing|pulls?|pulling|drags?|hauls?|hauling) (?:an?|the|another|its|two|\\d) (?:[a-z-]+ ){0,2}?(${HAULS.source})\\b`).exec(t)?.[1]; return m && m[1] !== m[2] ? { back: new RegExp(m[1]), front: new RegExp(m[2]) } : a && HAULS.test(a) && !new RegExp(`^\\W*(?:an?|the) (?:[a-z-]+ )?${a}\\b`).test(t) ? { back: new RegExp(a), front: new RegExp(HAULS.source.split('|').filter((w) => w !== a).join('|')) } : { back: /(?!)/, front: /(?!)/ }; }
/** 'front', 'back' or null: "800 kg trailer", "300 N on the caravan", "the resistance on the caravan is 300 N", "a car of mass 1200 kg" */
export function whose(n, front, back) {
  const V = `(${back.source}|${front.source})`, is = (w) => (!w ? null : back.test(w) ? 'back' : 'front'), post = n.post.replace(/^[a-z]+\b\s*/, ''), own = n.pre.split(/[\d]|[.;](?!\d)/).at(-1);
  const here = n.kind === 'mass' ? new RegExp(`^(?:[a-z-]+ )?${V}\\b`).exec(post)?.[1] : new RegExp(`^(?:(?:acts?|acting) )?(?:on|to|for) (?:the |a )?${V}\\b(?! (?:and|&) (?:the )?${V})`).exec(post)?.[1]; if (here && !(n.kind === 'mass' && /^(?:and|is|with)\b/.test(post))) return is(here);
  const all = [...own.matchAll(new RegExp(`\\b${V}\\b`, 'g'))]; if (all.length > 1 && /^ (?:and|&) (?:the |a |its )?$/.test(own.slice(all.at(-2).index + all.at(-2)[0].length, all.at(-1).index))) return null; return all.length ? is(all.at(-1)[1]) : null;
}

const PLAIN = /^(?:and|is|are|on|at|from|sits?|sat|with|whose|who|which|stands?|respectively|each|of|in|the|a|an|to|one|other|masses|weights|children|kids|has|have|balances?|balanced|it|where|do|does|they|he|she|them|how|what|if|when|so|must|should|lighter|heavier)$/;
/** what each number at ws (where a weight or a mass is said) belongs to, by the word it is called by; null where the words next to it do not say */
export const ownersOf = (t, ws) => ws.map((i) => {
  const x = /^[\d.]+\s*(?:kg|n|newtons?)\b[ -]?((?:[a-z-]+ ?){0,3})/.exec(t.slice(i))?.[1].trim().split(' ') || [], k = x.findIndex((q) => PLAIN.test(q)), y = (k < 0 ? x : x.slice(0, k)).filter(Boolean); if (y.length) return y.at(-1);
  const own = /\b([a-z-]+),? (?:(?:who|which|that|whose|of|with|has|is|weighs|weighing|a|its|her|his|total|mass|weight|being) ?)+\(?$/.exec(t.slice(0, i))?.[1] || /\b([a-z-]+) \($/.exec(t.slice(0, i))?.[1]; return own && !PLAIN.test(own) ? own : null;
});
/** the two of them by name, each beside its own number: [{ name, value }]; a name the words leave out is looked for at the head of its sentence */
export function namedLoads(words) {
  const t = String(words || '').toLowerCase(), hits = [...t.matchAll(/\d[\d.]*\s*(?:n\b|newtons?|kg)/g)], ws = hits.map((m) => m.index), own = ownersOf(t, ws);
  return hits.map((m, i) => ({ value: parseFloat(m[0]), name: own[i] || /(?:^|[.?;] )(?:an?|the) ([a-z]+) (?:sits|is|stands|balances)\b(?:[^.?;]|[.](?=\d))*$/.exec(t.slice(0, m.index))?.[1] || null }));
}
/** two loads either side of a pivot, their weights at ws[0] and ws[1] in the words: which of them (0 or 1) the words at `at` place; null where they do not say */
export function placedOne(t, ws, at) {
  if (ws.length !== 2 || !(at >= 0)) return null;
  const w = ws.map((i) => +/^[\d.]+/.exec(t.slice(i))[0]), own = ownersOf(t, ws);
  // (told apart by what each is called, or by which is the heavier; "one ... the other" goes by the order)
  const names = [0, 1].map((k) => [own[0] && own[1] && own[0] !== own[1] ? `\\b${own[k].replace(/[^a-z-]/g, '')}\\b` : null, w[0] !== w[1] ? ((w[k] > w[1 - k]) ? '\\b(?:heavier|bigger|larger|older)\\b' : '\\b(?:lighter|smaller|younger)\\b') : null].filter(Boolean).join('|'));
  const last = (s, k) => { if (!names[k]) return -1; let i = -1; for (const m of s.matchAll(new RegExp(names[k], 'g'))) i = m.index; return i; };
  const from = Math.max(...[...t.slice(0, at).matchAll(/[.?;](?=\s)/g)].map((m) => m.index), 0), near = [0, 1].map((k) => last(t.slice(from, at), k)); if (near[0] !== near[1]) return near[0] > near[1] ? 0 : 1;
  const ask = t.split(/(?<=[.?;])\s/).filter((s) => /\b(?:how far|where|find|calculate|work out|what)\b/.test(s)).join(' '), who = [0, 1].map((k) => last(ask, k) >= 0); return who[0] === who[1] ? null : who[0] ? 1 : 0;
}
