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
/** the same words however they are written: a unit by its sign, one word for "find", a stop at the end, and nothing that is only scenery */
const TIDE = /\b(?:smooth|rough|light|uniform|friction\w*|resist\w*|rest|stop\w*|start\w*|begins?|move\w*|moving|slid\w*|roll\w*|fall\w*|drop\w*|catch\w*|miss\w*|hits?|land\w*|collid\w*|stick\w*|join\w*|together|apart|string|rope|cable|wire|chain|spring|pulley|slope|hill|ramp|incline\w*|floor|ground|table|wall|water|air|wind|gravity|ignore\w*|neglect\w*|negligible|steady|constant|equal|same|opposite|direction|towards|away|north|south|east|west|up|down|upwards|downwards|vertical\w*|horizontal\w*|straight|level|speed|velocity|accelerat\w*|decelerat\w*|brak\w*|force|mass|weigh\w*|tension|energy|power|work|height|distance|time|balance\w*|equilibrium|first|second|half|twice|double|both|each|no|not|never|then|after|before|when|until|while|engine|full|empty|closed|open)\b/i;
function noScenery(s) {
  const p = parts(s); if (p.length < 2) return s; const kept = p.filter((q, i) => { if ((!/^It /.test(q) && /^(?:It|Its|He|His|She|Her|They|Their)\b/.test(p[i + 1] || '')) || /\d|\?/.test(q) || ASKS.test(q) || TIDE.test(q)) return true; if (/^(?:It is|It was|The weather is|The sun) /.test(q) && !/^It is (?:an?|the) [a-z]+ (?:of|that|which)/.test(q)) return !/\b(?:day|night|morning|afternoon|evening|sunny|weather|warm|cold|raining|shining|summer|winter|spring|autumn)\b/.test(q);
    // (somebody spoken of here and never again)
    const rest = p.filter((x, j) => j !== i).join(' ').toLowerCase(), who = q.toLowerCase().match(/[a-z]{3,}/g) || []; return /\b(?:it|he|she|they|his|her|its|their|them|him)\b/i.test(q) || who.some((w) => !/^(?:the|and|for|with|from|has|was|are|his|her|its|this|that|very|into|out|who)$/.test(w) && new RegExp(`\\b${w}`).test(rest)); });
  return kept.length && kept.length < p.length ? kept.join(' ') : s;
}
function oneWay(s) {
  let t = s.replace(/(\d) ?(?:metres?|meters?)\b(?! ?(?:per|\/|squared|cubed))/g, '$1 m').replace(/(\d) ?(?:seconds?|secs?)\b(?! ?(?:per|\/|later than))/g, '$1 s').replace(/(\d) ?(?:kilograms?|kilos?)\b(?! ?(?:per|\/))/g, '$1 kg').replace(/(\d) ?(?:Newtons?|newtons?)\b(?! ?(?:per|\/|m))/g, '$1 N')
    .replace(/(^|[.?!:;,] |\band )(?:Please )?(?:Work out|Calculate|Determine|Compute|Deduce)\b(?! (?:whether|if))/g, '$1Find').replace(/(^|[.?!:;,] |\band )(?:please )?(?:work out|calculate|determine|compute)\b(?! (?:whether|if))/g, '$1find');
  if (!/[.?!]$/.test(t)) { const last = parts(t).at(-1); t += /^(?:what|how|where|when|which|does|do|is|will|can|with what|at what|by how|through what|for how|in what|on what|after how)\b/i.test(last) ? '?' : '.'; }
  return t;
}
/** { text, g }: the words made plain, and the g they give (null where they give none in a sentence of its own) */
// (how hard things fall where they are, when the question says where and not how hard: as a book's data page has it, and said as taken)
const ON = { moon: ['the Moon', 1.6], mars: ['Mars', 3.7], jupiter: ['Jupiter', 25], venus: ['Venus', 8.9], mercury: ['Mercury', 3.7], saturn: ['Saturn', 10.4], uranus: ['Uranus', 8.9], neptune: ['Neptune', 11.2], pluto: ['Pluto', 0.6], titan: ['Titan', 1.4] };
const PULL = '(?:the )?(?:force of |strength of |value of )?(?:gravity|gravitational field strength|acceleration (?:due to gravity|of free fall))', GU = '(?:N ?\\/ ?kg|N kg(?:\\^?-1|⁻¹)|m ?\\/ ?s(?:\\^2|²)|m s(?:\\^?-2|⁻²))', PART = { half: 0.5, third: 1 / 3, quarter: 0.25, fifth: 0.2, sixth: 1 / 6, eighth: 0.125, tenth: 0.1 };
export function gravityOn(words) {
  const s = String(words); if (/\bearth\b|gravit|free fall|\bg\b ?(?:=|is|on\b)|\bfind g\b|orbit|satellite|\b(?:mass|radius) of (?:the )?(?:moon|mars|jupiter|venus|mercury|saturn|uranus|neptune|pluto|titan)\b/i.test(s)) return null;
  const all = [...s.matchAll(/\b(?:on|above|over|near) (?:the )?(?:surface of |planet )?(?:the )?(moon|mars|jupiter|venus|mercury|saturn|uranus|neptune|pluto|titan)\b(?!['’])/gi)].map((m) => m[1].toLowerCase()), one = [...new Set(all)];
  return one.length === 1 ? { on: ON[one[0]][0], g: ON[one[0]][1] } : null;
}
/** "where gravity is 3.7 N/kg", "gravity there is one sixth of the Earth's": g, said the one way */
function gSaid(s) {
  if ((s.match(new RegExp(GU, 'g')) || []).length > 1) return s;
  let t = s.replace(new RegExp(`\\bwhere ${PULL}(?: there)? is (?:only |about )?([\\d.]+) ?(${GU})`, 'i'), 'where g = $1 $2').replace(new RegExp(`(^|[.] )${PULL} (?:on|at|near) (?:the surface of )?(?:the )?(moon|mars|jupiter|venus|mercury|saturn|uranus|neptune|pluto|titan|planet) is (?:only |about )?([\\d.]+) ?(${GU})[.](?= \\S)`, 'i'), '$1Take g = $3 $4.');
  if (/\d ?(?:N|kg)\b[^.?]*\bon (?:the )?earth\b/i.test(s) || /\bg ?(?:=|is) ?\d/.test(t)) return t;
  return t.replace(/(^|[.] )(?:The )?(?:moon|mars|jupiter|venus|mercury|gravity|gravitational field strength|acceleration due to gravity)[^.?]*? is (?:only |about )?(?:(?:a|an|one)[- ])?(half|third|quarter|fifth|sixth|eighth|tenth) (?:of )?(?:(?:that|it is|what it is) (?:on |of )?)?(?:the )?earth(?:['’]s(?: gravity)?)?[.](?= \S)/i, (m, a, w) => (/gravit/i.test(m) ? `${a}Take g = ${+(9.8 * PART[w.toLowerCase()]).toFixed(4)} m/s².` : m));
}
export function tidied(words) {
  words = gSaid(String(words || ''));
  // (gravity on two worlds: each its own, and neither the g of the whole question)
  if ((String(words).match(/\bg\s*(?:=|is)\s*\d/g) || []).length === 2 && /\bweigh/.test(words)) words = String(words).replace(/,? ?\(?\b(?:where |with )?(?:the value of )?g\s*(?:=|is)\s*(\d+(?:\.\d+)?)\s*(?:N\s*\/\s*kg|m\s*\/\s*s(?:\^2|²))\)?/g, ' with gravity $1 m/s²');
  let s = String(words || '').trim(), g = null;
  for (const re of FORMAT) s = s.replace(re, (m, lead) => (/[.?!]/.test(lead) ? lead.trim() + ' ' : '')); s = s.replace(INLINE, '');
  s = s.replace(GRAVITY, (m, lead, v) => { g = +v; return lead.trim() ? `${lead.trim()} ` : ''; });
  s = s.replace(/\s+([.?,])/g, '$1').replace(/\?\s*\.(?!\.)/g, '?').replace(/([^.])\.\s+\.(?!\.)/g, '$1.').replace(/\s+/g, ' ').trim();
  return { text: oneUnit(storyFirst(noScenery(oneWay(s)))), g };
}
