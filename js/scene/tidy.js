// tidy.js — a question said plainly before any rule reads it: how to give the answer is taken off (its "3" is no
// quantity), the value of g is noted, a question put before its story is put after it, and one kind of quantity is
// said in one unit. What is worked out is not changed by any of this: the same question asked in another order, or
// with its answer wanted to three figures, has the same answer (test/tidy.test.mjs holds it to that).

const NUM = '(?:\\d+|one|two|three|four|five|a|an)', FIG = '(?:significant(?: figures?| digits?)?|sig(?:nificant)?\\.? ?figs?\\.?|s\\.? ?f\\.?|decimal(?: places?)?|d\\.? ?p\\.?)(?![a-z])';
// ("Give your answer correct to 3 significant figures." "(to 2 d.p.)" ", to the nearest metre")
const FORMAT = [
  new RegExp(`(^|[.?!]?\\s+)(?:please )?(?:give|write|state|express|leave|round|quote|show) (?:all )?(?:your |the |each )?(?:final )?(?:answers?|results?|it|them)(?: (?:correct|accurate|rounded(?: off)?))? to (?:an appropriate|a suitable|${NUM}) (?:degree of accuracy|number of ${FIG}|${FIG})\\.?`, 'gi'),
  new RegExp(`(^|[.?!]\\s+)(?:please )?(?:give|write|state|express|round|quote) (?:your |the |each )?(?:final )?(?:answers?|it)(?: (?:correct|accurate|rounded(?: off)?))? to the nearest (?:whole number|integer|tenth|hundredth|[\\d.]* ?[a-z/]+)\\.?`, 'gi'),
  new RegExp(`(^|[.?!]\\s+)(?:show|include) (?:all )?(?:your |the )?(?:full )?working(?: out)?(?: clearly)?\\.?`, 'gi'),
];
const INLINE = new RegExp(`,?\\s*\\(?\\b(?:(?:giving|give) your answer )?(?:(?:correct|accurate|rounded)(?: off)? )?to ${NUM} ${FIG}\\)?`, 'gi');
const GRAVITY = /(^|[.?!]\s+)\(?(?:(?:take|taking|use|using|assume|let)(?: that)?(?: the)?(?: (?:value of|acceleration due to gravity(?:,)?))?\s+)?g\s*(?:=|is|as|to be)\s*(\d+(?:\.\d+)?)\s*(?:m\s*\/\s*s\s*(?:\/\s*s|\^?\(?2\)?|²)?|m\s*s\s*(?:\^?\(?[-−]2\)?|⁻²)|N\s*\/\s*kg|N\s*kg\s*(?:\^?\(?[-−]1\)?|⁻¹))?\s*\)?\s*(?:\.(?!\d)|$)/i;

const ASKS = /^(?:(?:please )?(?:find|calculate|work out|determine|what|how|where|when|with what|at what|by how|through what|for how|in what|on what|state|estimate|deduce)\b)/i, parts = (s) => s.split(/(?<=[.?!])\s+(?=["'(]?[A-Z])/);
/** the question first and its story after it, put the other way round */
function storyFirst(s) {
  const p = parts(s); if (p.length < 2 || !ASKS.test(p[0]) || p.slice(1).some((q) => ASKS.test(q) || /\?$/.test(q))) return s;
  const last = p.at(-1); return [...p.slice(1, -1), /[.?!]$/.test(last) ? last : `${last}.`, p[0]].join(' ');
}
const N1 = '(?<![\\d.^×−-])(\\d+(?:\\.\\d+)?)\\s*', put = (x) => String(+x.toPrecision(12)), END = '(?![\\w/^²³⁻¹·-])';
/** one unit to a kind, where the words mix them (all: every one of them said in the engine's own) */
export function oneUnit(s, all = false) {
  const has = (u) => all || new RegExp(`${N1}${u}${END}`).test(s); let t = s;
  if (has('kg') && has('(?:g|grams?)')) t = t.replace(new RegExp(`${N1}(?:g|grams?)${END}`, 'g'), (m, x) => `${put(x / 1000)} kg`);
  if (has('(?:m|metres?|meters?)') && has('(?:cm|centimetres?)')) t = t.replace(new RegExp(`${N1}(?:cm|centimetres?)${END}`, 'g'), (m, x) => `${put(x / 100)} m`);
  if (has('km/h') && (has('m/s') || (/\d ?kg\b/.test(t) && !/\bin km\/h\b/.test(t)))) t = t.replace(new RegExp(`${N1}km/h${END}`, 'g'), (m, x) => `${put(x / 3.6)} m/s`);
  // (a thousand grams and over is said in kilograms, a metre and over in metres)
  t = t.replace(new RegExp(`${N1}(?:g|grams?)${END}`, 'g'), (m, x) => (all || x >= 1000 ? `${put(x / 1000)} kg` : m)).replace(new RegExp(`${N1}(?:cm|centimetres?)${END}`, 'g'), (m, x) => (all || x >= 400 ? `${put(x / 100)} m` : m));
  if (all) t = t.replace(new RegExp(`${N1}kN${END}`, 'g'), (m, x) => `${put(x * 1000)} N`);
  return t;
}
/** { text, g }: the words made plain, and the g they give (null where they give none in a sentence of its own) */
export function tidied(words) {
  // (gravity on two worlds: each its own, and neither the g of the whole question)
  if ((String(words).match(/\bg\s*(?:=|is)\s*\d/g) || []).length === 2 && /\bweigh/.test(words)) words = String(words).replace(/,? ?\(?\b(?:where |with )?(?:the value of )?g\s*(?:=|is)\s*(\d+(?:\.\d+)?)\s*(?:N\s*\/\s*kg|m\s*\/\s*s(?:\^2|²))\)?/g, ' with gravity $1 m/s²');
  let s = String(words || '').trim(), g = null;
  for (const re of FORMAT) s = s.replace(re, (m, lead) => (/[.?!]/.test(lead) ? lead.trim() + ' ' : '')); s = s.replace(INLINE, '');
  s = s.replace(GRAVITY, (m, lead, v) => { g = +v; return lead.trim() ? `${lead.trim()} ` : ''; });
  s = s.replace(/\s+([.?,])/g, '$1').replace(/\?\s*\.(?!\.)/g, '?').replace(/([^.])\.\s+\.(?!\.)/g, '$1.').replace(/\s+/g, ' ').trim();
  return { text: oneUnit(storyFirst(s)), g };
}
