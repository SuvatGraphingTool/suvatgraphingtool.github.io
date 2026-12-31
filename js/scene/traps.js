// traps.js — the small words that change which number a number is. "Of diameter 3 m" is not a radius of 3 m, "speeds up by
// 6 m/s" is not "to 6 m/s", and two lengths of a 50 m pool are 100 m. Said over, before anything is read, in the words the
// laws (js/scene/setups.js) are written for; what the student asked for is never touched.

const N = '\\d[\\d.]*', LEN = '(?:km|cm|mm|m|metres?|meters?|centimetres?)\\b', V = `(${N}) ?(m ?\\/ ?s|m ?s ?(?:\\^?-1|⁻¹)|km ?\\/ ?h|mph)(?! ?(?:\\^?2|²|\\/))`;
const re = (s, f = 'gi') => new RegExp(s, f), tidy = (x) => String(+Number(x).toPrecision(10));
const TURNING = /\b(?:goes|going|moves?|moving|runs?|running|rides?|drives?|driven|travels?|travelling|walks?|cycles?|flies|swings?|whirled|swung) (?:(?:a)?round|in an? (?:horizontal |vertical )?circle)|\b(?:once (?:every|in)|rpm|revs?|revolutions?|turns?|turning|spins?|spinning|rotat\w*|circular|circle|rim|orbit\w*|rad ?\/ ?s|merry-go-round|roundabout|carousel|one lap)\b/i;
/** what is asked: from the first word that asks to the end */
const askOf = (s) => { const i = s.search(/\b(?:find|calculate|work out|determine|what|how|state|show|estimate)\b/i); return i < 0 ? s : s.slice(i); };

/** a circle told by how wide it is, or how far round, told by its radius */
function byRadius(s) {
  const ask = askOf(s); if (!/\b(?:diameter|circumference)\b/i.test(s) || !TURNING.test(s) || /\b(?:diameter|circumference|radius|cross-?section|wire|pipe|density|volume|area)\b/i.test(ask) || /\b(?:pipe|wire|density|volume|area|radius)\b/i.test(s)) return s;
  const to = { diameter: 0.5, circumference: 1 / (2 * Math.PI) }, k = (w) => to[w.toLowerCase()];
  return s.replace(re(`\\b(an?|the) (${N})[ -]?(${LEN})[ -](diameter|circumference) ([a-z]+(?:-[a-z]+)*)`), (m, d, n, u, w, what) => `${/^an$/i.test(d) ? 'a' : d} ${what} of radius ${tidy(n * k(w))} ${u}`)
    .replace(re(`\\b(${N}) ?(${LEN}) (?:in|of) (diameter|circumference)\\b`), (m, n, u, w) => `of radius ${tidy(n * k(w))} ${u}`)
    .replace(re(`\\b(diameter|circumference)((?: is| of|,| =)*) (${N}) ?(${LEN})`), (m, w, mid, n, u) => `radius${mid} ${tidy(n * k(w))} ${u}`).replace(/\bof of radius\b/g, 'of radius');
}

/** a speed that changes BY so much, from one that is told, goes TO their sum or their difference */
function byHowMuch(s) {
  const UP = '(?:increases?|increased|speeds? up|sped up|accelerates?|rises?|gains?)', DN = '(?:slows?(?: down)?|slowed(?: down)?|decelerates?|brakes?|reduces?|reduced|decreases?|decreased|drops?|falls?|loses?)', OF = '(?: (?:its|her|his|their|the) (?:speed|velocity))?';
  const to = (a, b, dn) => +tidy(dn ? a - b : +a + +b), unit = (u) => u.replace(/ /g, '');
  let t = s.replace(re(`\\b(?:(${UP})|(${DN}))${OF}((?: uniformly| steadily)?) from ${V}((?: uniformly| steadily)?) by ${V}`), (m, up, dn, a1, x, u1, a2, d, u2) => (unit(u1) !== unit(u2) || (dn && +d > +x) ? m : `${dn ? 'slows down' : 'speeds up'}${a1 || a2} from ${x} ${u1} to ${to(x, d, dn)} ${u1}`));
  if (t !== s || (s.match(re(V)) || []).length !== 2) return t;
  return s.replace(re(`${V}((?:[^.]|[.](?=[0-9])){0,60}?)\\b(?:(${UP})|(${DN}))${OF}((?: uniformly| steadily)?) by ${V}`), (m, x, u1, mid, up, dn, a, d, u2) => (unit(u1) !== unit(u2) || (dn && +d > +x) || /\b(?:wind|current|relative)\b/i.test(mid) ? m : `${x} ${u1}${mid}${dn ? 'slows down' : 'speeds up'}${a} to ${to(x, d, dn)} ${u1}`));
}

/** two lengths of a 50 m pool, five laps of a 400 m track: so far in all */
const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, twenty: 20 };
const lengths = (s) => (/\b(?:displacement|velocity|each lap|one lap|circle|radius|centre|center|centripetal)\b/i.test(s) ? s : s.replace(re(`\\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|\\d{1,2}) (?:full |complete )?(?:lengths|laps|circuits)(?: of| round| around)+ an? (${N})[ -]?(m|km|metre|meter)\\b(?: long)?(?: [a-z]+){0,2}? (pool|track|circuit|course|field|loop)\\b`), (m, n, L, u, w) => `${tidy((COUNT[n.toLowerCase()] || +n) * L)} ${/^k/i.test(u) ? 'km' : 'm'} in a ${w}`));

/** @param {string} s the question, its units already plain */
export const untrapped = (s) => lengths(byHowMuch(byRadius(s)));

/** a weight said where a mass is wanted: what it is the weight of, by its mass (tried only when nothing else has come of it) */
export const weighed = (s, g = 9.8) => (/\bmass\b|\bkg\b/i.test(s) ? s : s.replace(re(`\\b(?:of weight|weighing|which weighs|that weighs) (${N}) ?(?:N|newtons?)\\b`), (m, w) => `of mass ${tidy(w / g)} kg`));

/** what a rule turns away, by whole words: "propeller" has no rope in it, nor "coefficient" an efficiency, nor "through" anything
 * rough. A hit that begins inside one of these is no hit, and the next is looked for. (A word that is properly made of the
 * other, a tightrope or an aeroplane, still counts.) */
const UNLUCKY = /^(?:coefficients?|propell[eo]rs?|propel\w*|proper\w*|europe\w*|through\w*|brought|thorough\w*|extensions?|produc\w*|erod\w*|trampolin\w*|cramp\w*|chang\w*|exchang\w*|suitable|stable|unstable|notable|portable|adjustable|inflatable|comfortable|struck|reach\w*|beach\w*|teach\w*|returns?|trolleys?|trolls?|strolls?|altogether|brackets?|barrows?|wheelbarrows?|narrow\w*|along|alongside|belong\w*|impulses?|fireworks?|trailers?|brothers?|mothers?)$/, ALL = new WeakMap();
export function refuses(rule, t) {
  const m0 = rule.exec(t); if (!m0) return false; if (rule.global) return true; let g = ALL.get(rule); if (!g) ALL.set(rule, (g = new RegExp(rule.source, `${rule.flags}g`))); g.lastIndex = 0;
  for (let m; (m = g.exec(t));) { if (!m[0]) return true; const i = m.index, inside = i > 0 && /[a-z]/i.test(t[i - 1]) && /[a-z]/i.test(t[i]); if (!inside) return true; let a = i, b = i; while (a > 0 && /[a-z]/i.test(t[a - 1])) a--; while (b < t.length && /[a-z]/i.test(t[b])) b++; if (!UNLUCKY.test(t.slice(a, b).toLowerCase())) return true; g.lastIndex = Math.max(b, i + 1); }
  return false;
}
