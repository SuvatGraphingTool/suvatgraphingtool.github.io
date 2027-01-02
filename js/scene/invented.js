// invented.js — numbers in a scene that the question never gave.
//
// The reader is told to leave out what the question does not say (the engine then takes a
// sensible value and says so). The bench showed it often does not: a spring of 500 N/m in a
// question with no stiffness, a throw of 10 m/s in one with no speed. Those answers run, and they
// are wrong. So every number in a scene must be traceable to the question: as written, in another
// unit, as the sum or difference of two of its numbers, or as an angle from a ratio of two.

import { numbersOf } from './setups.js';

const KEYS = new Set(['speed', 'accel', 'height', 'length', 'depth', 'angle', 'mass', 'k', 'e', 'mu', 'air', 'compressed', 'along', 'value', 'time', 'distance', 'heard', 'when', 'above', 'clear', 'gap', 'g']);
const UNITS = [1, 0.44704, 1 / 3.6, 0.3048, 0.0254, 0.01, 0.001, 1000, 1609.344, 0.9144, 60, 1 / 60, 3600, 0.45359237];
// numbers a question may use without saying them — each only for its own quantity (10 is g, never a throw's speed)
const FREE = [0, 1];
const FREE_FOR = { g: [9.8, 9.81, 10, 1.6, 1.62, 3.71, 3.7, 24.8], angle: [90, 180, -90], e: [1], c: [340, 343, 330] };
const words = { half: 0.5, quarter: 0.25, third: 1 / 3, once: 1, twice: 2, double: 2, triple: 3, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000 };

/** the numbers a question gives (with fractions like 3/4, and a few written as words) */
export function numbersIn(text) {
  // (powers of ten as a student types them: 1.6 × 10⁻¹⁹, 1.6x10^-19, 1.6 * 10^(-19))
  const sup = (x) => x.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, (c) => '0123456789-'['⁰¹²³⁴⁵⁶⁷⁸⁹⁻'.indexOf(c)]);
  const out = [];
  for (const m of String(text).matchAll(/(\d+(?:\.\d+)?)\s*(?:[x×*]|times)\s*10\s*(?:\^\s*\(?\s*([−-]?\d+)\s*\)?|([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+))/gi)) {
    const e = Number(sup(m[2] ?? m[3]).replace('−', '-'));
    if (Number.isFinite(e)) out.push(Number(m[1]) * 10 ** e);
  }
  const t = String(text).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, ' ').replace(/(\d),(\d{3})/g, '$1$2');
  for (const m of t.matchAll(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/g)) out.push(Number(m[1]) / Number(m[2]));
  for (const m of t.matchAll(/\d*\.?\d+(?:e-?\d+)?/gi)) out.push(Number(m[0]));
  for (const [w, v] of Object.entries(words)) if (new RegExp(`\\b${w}`, 'i').test(t)) out.push(v);   // (halfway, thirty-five)
  // Arabic-Indic digits
  for (const m of t.matchAll(/[٠-٩]+(?:[٫.][٠-٩]+)?/g)) out.push(Number(m[0].replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫', '.')));
  return [...new Set(out.filter(Number.isFinite))];
}

/** every number the question allows, in any of its forms */
function allowed(text) {
  const base = numbersIn(text), C = new Set(FREE);
  if (/\bg\s*=\s*10\b|\bg = 10\b/i.test(text)) C.add(10);
  const add = (x) => { if (Number.isFinite(x)) { C.add(x); C.add(-x); } };
  for (const n of base) for (const u of UNITS) add(n * u);
  for (const a of base) for (const b of base) {
    add(a + b); add(a - b); add(a * b);
    if (b) { add(a / b); const r = a / b; if (Math.abs(r) <= 1) { add(Math.asin(r) * 180 / Math.PI); add(Math.acos(r) * 180 / Math.PI); } add(Math.atan(r) * 180 / Math.PI); }
  }
  for (const n of base) { add(90 - n); add(Math.sqrt(Math.abs(n))); add(n / 100); }   // (an angle from the vertical; a percentage)
  return [...C];
}

// sizes that only set the picture, never the answer: how high a pivot hangs, how thick a wall or a post is, how far the ground runs
const SCENERY = (path, k, o) =>
  (/^links/.test(path) && (k === 'above' || k === 'clear')) ||
  (o.piece === 'box' && (k === 'length' || (k === 'height' && /wall|post|pole|tree|fence/i.test(o.is || '')))) ||
  (o.piece === 'ground' && k === 'length');

/** a repair note for each invented number */
export const inventedErrors = (list) => list.map((x) => ({
  code: 'invented', path: x.path,
  hint: `${x.value} is not in the question. Leave it out: the engine takes a standard value and says so. Never work a number out yourself either (a time, a height, a speed): say the moment instead ("until": "stops", "at": "top").`,
}));

/**
 * The numbers in a scene that cannot be traced to the question, each with its path.
 * @returns {{ path: string, value: number }[]}
 */
export function invented(text, scene) {
  const C = allowed(text), out = [];
  const close = (a, b) => Math.abs(a - b) <= Math.max(0.006 * Math.abs(b), 0.006);
  const near = (x, k) => C.some((c) => close(c, x)) || (FREE_FOR[k] || []).some((c) => close(c, x));
  const walk = (o, path) => {
    if (Array.isArray(o)) { o.forEach((v, i) => walk(v, `${path}[${i}]`)); return; }
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      const p = path ? `${path}.${k}` : k;
      if (typeof v === 'number' && KEYS.has(k)) { if (!near(v, k) && !SCENERY(p, k, o)) out.push({ path: p, value: v }); }
      else if (k === 'until' && typeof v === 'number') { if (!near(v, k)) out.push({ path: p, value: v }); }
      else if (typeof v === 'object') walk(v, p);
    }
  };
  walk({ course: scene?.course, things: scene?.things, links: scene?.links, given: scene?.given, g: scene?.g }, '');
  return out;
}

/**
 * The numbers in a sketch (js/scene/sketch.js) the question does not give and the sketch
 * does not say it assumed: an assumed value carries its reason, and is shown as assumed.
 */
export function inventedInSketch(text, sk) {
  const C = allowed(text), out = [];
  const close = (a, b) => Math.abs(a - b) <= Math.max(0.006 * Math.abs(b), 1e-300) || Math.abs(a - b) <= 0.006 && Math.abs(b) > 1e-3;
  const near = (x, k) => C.some((c) => close(c, x)) || (FREE_FOR[k] || []).some((c) => close(c, x));
  (sk?.quantities || []).forEach((q, i) => {
    if (!q || typeof q.value !== 'number' || q.assumed) return;
    if (!near(q.value, q.sym === 'g' ? 'g' : q.sym === 'theta' ? 'angle' : q.sym)) out.push({ path: `sketch.quantities[${i}]`, value: q.value });
  });
  if (typeof sk?.g === 'number' && !near(sk.g, 'g')) out.push({ path: 'sketch.g', value: sk.g });
  return out;
}

/**
 * The numbers the question gives that a reply has no place for: "brakes to rest in 5 s" drawn with no 5 in it is
 * somebody else's motion. In any unit, and an angle from either axis. Masses are left out (they often do not matter), and so is g.
 * @returns {{ value: number, kind: string, near: string }[]}
 */
export function forgotten(text, reply) {
  // (what each number of the reply is of, by the letter or the word it is under, so that two of the same sort may add up to one of the question's)
  const have = [], sort = (k) => (/speed|^[uvwUV]\d?$/.test(k) ? 'speed' : /accel|^a\d?$|^g$/.test(k) ? 'acc' : /time|until|when|^[tT]\d?$/.test(k) ? 'time' : /height|length|distance|along|air|depth|gap|width|level|line|range|^[sdhxlLrHD]\d?$/.test(k) ? 'length' : k);
  const walk = (o, k = '') => { if (typeof o === 'number') have.push({ x: Math.abs(o), k: sort(k) }); else if (typeof o === 'string') { if (/^[^a-z]*\d/i.test(o) || /[+*/-]/.test(o)) for (const m of o.matchAll(/\d+(?:\.\d+)?/g)) have.push({ x: +m[0], k: sort(k) }); } else if (Array.isArray(o)) for (const v of o) walk(v, k); else if (o && typeof o === 'object') for (const [q, v] of Object.entries(o)) if (!['restate', 'say', 'id', 'name', 'set'].includes(q)) walk(v, q === 'value' ? String(o.sym || k) : q); };
  walk(reply?.scene || reply?.sketch || {});
  const close = (a, b) => Math.abs(a - b) <= 0.011 * Math.max(Math.abs(b), 1e-9), out = [];
  for (const n of numbersOf(String(text))) {
    if (!n.kind || n.kind === 'mass' || (n.kind === 'acc' && /\bg\s*(?:=|is|as|to be)\s*$/.test(n.pre)) || n.v === 0) continue;
    const forms = [n.v, ...(n.kind === 'angle' ? [90 - n.v, 180 - n.v, 360 - n.v] : []), ...(n.raw != null ? [n.raw] : [])], sums = have.length < 24 ? have.flatMap((a, i) => have.flatMap((b, j) => (i !== j && a.k === b.k && a.k === n.kind ? [a.x + b.x, Math.abs(a.x - b.x)] : []))) : [];
    if (![...have.map((q) => q.x), ...sums].some((h) => forms.some((f) => close(h, Math.abs(f)))) && !out.some((q) => q.value === n.v)) out.push({ value: n.raw ?? n.v, kind: n.kind, near: `${n.pre.split(/\s+/).slice(-5).join(' ')}${n.raw ?? n.v} ${n.post.split(/[\s.]+/)[0]}`.trim() });
  }
  return out;
}

/* (words the first reader writes to be read: a number there has been said again, not given a place) */
const PROSE = new Set(['summary', 'title', 'notes', 'name', 'message', 'understood', 'confidence', 'hint', 'figure', 'thing', 'things', 'who', 'label', 'answer']);
/**
 * The numbers the question gives that the first reader's answer (a ready-made scene with its boxes filled) leaves out.
 * It knows one motion at a time: of a crate that slides down a roof and then falls, it keeps the fall; of a bike that
 * leaves a ramp 12 m from a row of cars, it has no place for the 12 m. What it then works out is a different question's.
 */
export function unplaced(text, reading) {
  const bare = (o) => Array.isArray(o) ? o.map(bare) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => !PROSE.has(k)).map(([k, v]) => [k.replace(/^[A-Z]\./, ''), v]).map(([k, v], i, all) => [all.findIndex(([q]) => q === k) === i ? k : `${k}${i}`, bare(v)]))
    : typeof o === 'string' ? o.match(/\d+(?:\.\d+)?/g)?.map(Number) || null : o;
  return forgotten(text, { scene: { what: bare(reading || {}) } });
}
