// units.js — UNITS AS PEOPLE TYPE THEM. A keyboard has no superscripts: an acceleration arrives as m/s^2, ms^-2, ms-2, m/s2,
// m/s/s, and out of a PDF as "m s–2" with a dash for its minus. All of them are said again in the one spelling the readers
// know (js/scene/setups.js). Only what follows a number is touched, so that "v = 3t^2" stays the algebra it is.

const N0 = '(?:\\d[\\d.,]*\\d|\\d)(?:\\s*(?:×|x)\\s*10\\s*\\^?\\s*[-−]?\\d+)?', NUM = `(${N0})[ \u00a0]*`, MINUS = '[-−–—‐‑⁻]', S = '[ \\u00a0]*', DOT = '[ \\u00a0.·⋅]*';
const pow = (n) => `${S}(?:\\^|\\*\\*)?${S}[({]?${S}${n}${S}[)}]?`, neg = (d, sup) => pow(`(?:${MINUS}${S}(?:${d}|${sup})|⁻${sup})`);
const PER = `${S}(?:/|\\bper\\b)${S}`, SEC = '(?:seconds?|secs?|s)', HOUR = '(?:hours?|hrs?|h)', M = '(?:metres?|meters?|m)', KM = '(?:kilomet(?:re|er)s?|kms?)', CM = '(?:centimet(?:re|er)s?|cms?)', MM = '(?:millimet(?:re|er)s?|mms?)';
const TWO = `(?:${S}(?:\\^|\\*\\*)?${S}[({]?2[)}]?(?![\\d.]*\\d)|${S}²)`, END = '(?![A-Za-z\\d])';
const rule = (body, to, flags = 'gi') => [new RegExp(NUM + body, flags), (m, n) => `${n} ${to}`];
// (and a rate with no number of its own: "in ms-1", "(2i - 3j) m s–2")
const rate = (body, to) => [new RegExp(`(${N0}|\\)|\\bin(?= )|\\bt(?= )|[²³⁴])[ \u00a0]*${body}`, 'gi'), (m, n) => `${n} ${to}`];
// a length for each second, once or twice: m, km, cm, mm
const each = (L, l) => [
  rate(`${L}(?:${PER}${SEC}${PER}${SEC}|${PER}${SEC}${TWO}|${PER}${SEC}${S}squared|${DOT}s${neg('2', '²')}|${S}ps${TWO})${END}`, `${l}/s²`),
  rate(`${L}(?:${PER}${SEC}|${DOT}s${neg('1', '¹')}|ps)${END}`, `${l}/s`)];
const RULES = [
  [new RegExp(`${NUM}(?:°|deg(?:rees?|s)?\\b|º|˚|∘|\\^${S}(?:o\\b|∘|\\\\circ\\b))`, 'gi'), (m, n) => `${n}°`], 
  ...each(KM, 'km'), ...each(CM, 'cm'), ...each(MM, 'mm'), ...each(M, 'm'),
  rule(`(?:${KM}(?:${PER}${HOUR}|${DOT}h${neg('1', '¹')})|kmp?h|kph)${END}`, 'km/h'), rule(`(?:miles?(?:${PER}|${S}an${S})${HOUR}|mi${S}/${S}h|mph)${END}`, 'mph'),
  rule(`(?:kg|kilograms?)(?:${PER}${M}|${DOT}m)(?:${pow('3')}|${S}³|${S}cubed|${neg('3', '³')})${END}`, 'kg/m³'), rule(`(?:g|grams?)(?:${PER}${CM}|${DOT}cm)(?:${pow('3')}|${S}³|${S}cubed|${neg('3', '³')})${END}`, 'g/cm³'),
  rule(`N(?:${PER}m|${DOT}m)(?:${pow('2')}|${S}²|${neg('2', '²')})${END}`, 'Pa', 'g'), rule(`(?:newtons?${PER}${M}|N(?:/${S}m|${DOT}m${neg('1', '¹')}))${END}`, 'N/m'), rule(`(?:kilonewtons?${PER}${M}|kN(?:/${S}m|${DOT}m${neg('1', '¹')}))${END}`, 'kN/m'),
  rule(`(?:newtons?${PER}(?:kg|kilograms?)|N(?:/${S}kg|${DOT}kg${neg('1', '¹')}))${END}`, 'N/kg'),
  rule(`rad(?:ian)?s?(?:${PER}${SEC}|${DOT}s${neg('1', '¹')})${END}`, 'rad/s'),
  rule(`${CM}(?:${pow('2')}|${S}²|${S}squared)${END}`, 'cm²'), rule(`${CM}(?:${pow('3')}|${S}³|${S}cubed)${END}`, 'cm³'), rule(`${M}(?:${S}\\^${S}2|²|${S}squared)${END}`, 'm²'), rule(`${M}(?:${S}\\^${S}3|³|${S}cubed)${END}`, 'm³'),
  rule(`(?:newton[- ]?met(?:re|er)s?)${END}`, 'N m'), rule(`(?:newton[- ]?seconds?)${END}`, 'N s'),
  // (capitals and short forms: Kg, kgs, Newtons, KN, a lower-case n; 4j alone is a vector, not an energy)
  rule(`(?:kilogram(?:me)?s?|kilos?|kgs?)${END}`, 'kg'), rule(`(?:kilonewtons?|kns?)${END}`, 'kN'), rule(`(?:newtons?|n)${END}(?!${S}[=+*])`, 'N'), rule(`(?:kilojoules?|kj)${END}`, 'kJ'), rule(`joules?${END}`, 'J'), rule(`(?:kilowatts?|kw)${END}`, 'kW'), rule(`(?:watts?|w)${END}`, 'W'), rule(`(?:grammes?|gms?)${END}`, 'g'),
  rule(`(?:hours?|hrs?)${END}`, 'hours'), rule(`(?:minutes?|mins?)${END}`, 'minutes'), rule(`(?:seconds?|secs?)${END}`, 'seconds'), rule(`${CM}${END}`, 'cm'), rule(`${KM}${END}`, 'km'), rule(`${MM}${END}`, 'mm'), rule(`(?:metres?|meters?)${END}`, 'metres'),
];

/** the words, every unit after a number in the one spelling */
// (a momentum's unit, first: its kg would be read as a mass)
const MOMENTUM = /(\d)\s*(?:kg|kilogram(?:me)?s?)[\s·.]*(?:met(?:re|er)s? per second|m\s*(?:\/\s*s|s\s*(?:\^?\s*\(?[-−–]\s*1\)?|⁻¹)))(?![\d^²])/gi;
export const inUnits = (text) => RULES.reduce((t, [re, to]) => t.replace(re, to), String(text).replace(MOMENTUM, '$1 kg m/s'));

/* THE UNIT AN ANSWER IS ASKED FOR IN. The engine works in metres, seconds, kilograms and newtons; "in km/h", "in centimetres" or
   "how many minutes" is the question's own choice, and its answer is said in that as well. */
const WANTED = [
  [/km\s*(?:\/\s*h\b|h\s*(?:\^?[-−]1|⁻¹))|kmp?h\b|kph\b|kilomet(?:re|er)s? (?:per|an) hour/, 'm s^-1', 3.6, 'km h^-1'], [/mph\b|miles? (?:per|an) hour/, 'm s^-1', 1 / 0.44704, 'mph'],
  [/km\s*(?:\/\s*s\b|s\s*(?:\^?[-−]1|⁻¹))|kilomet(?:re|er)s? per second/, 'm s^-1', 1e-3, 'km s^-1'], [/cm\s*(?:\/\s*s\b|s\s*(?:\^?[-−]1|⁻¹))|centimet(?:re|er)s? per second/, 'm s^-1', 100, 'cm s^-1'],
  [/cm\b(?!\s*(?:\/|s|²|³|\^))|centimet(?:re|er)s?\b(?! per)/, 'm', 100, 'cm'], [/mm\b(?!\s*(?:\/|s|²|³|\^))|millimet(?:re|er)s?\b(?! per)/, 'm', 1000, 'mm'], [/km\b(?!\s*(?:\/|h|s|²|³|\^))|kilomet(?:re|er)s?\b(?! (?:per|an))/, 'm', 1e-3, 'km'],
  [/minutes?\b|mins?\b/, 's', 1 / 60, 'min'], [/hours?\b/, 's', 1 / 3600, 'h'], [/milliseconds?\b|ms\b(?!\s*(?:\^|[-−⁻]))/, 's', 1000, 'ms'],
  [/grams?\b|g\b/, 'kg', 1000, 'g'], [/tonnes?\b/, 'kg', 1e-3, 't'], [/kilonewtons?\b|kn\b/, 'N', 1e-3, 'kN'], [/(?:milli|Milli)newtons?\b|mN\b/, 'N', 1000, 'mN', ''], [/(?:mega|Mega)newtons?\b|MN\b/, 'N', 1e-6, 'MN', ''],
  [/kilojoules?\b|kj\b/, 'J', 1e-3, 'kJ'], [/(?:mega|Mega)joules?\b|MJ\b/, 'J', 1e-6, 'MJ', ''], [/(?:milli|Milli)joules?\b|mJ\b/, 'J', 1000, 'mJ', ''], [/kilowatts?\b|kw\b/, 'W', 1e-3, 'kW'], [/kilopascals?\b|kpa\b/, 'Pa', 1e-3, 'kPa'],
];
/** @returns {{ value: number, unit: string } | null} the answer in the unit the question asks for, where that is not the engine's own */
export function askedIn(text, value, unit) {
  const t = String(text || '').replace(/[ \n\u00a0]+/g, ' '), i = t.search(/\b(?:find|calculate|what|how|determine|work out|express|give|state)\b/i); if (i < 0 || !Number.isFinite(value)) return null;
  for (const m of t.slice(i).matchAll(/(?:\bin(?: the unit)? |\bhow many |,? ?\()(?=[a-z])/gi)) for (const [re, from, k, to, flag = 'i'] of WANTED) {
    if (from !== unit) continue; const f = new RegExp(`^(?:${re.source})(?=[\\s.,;:?!)]|$)`, flag).exec(t.slice(i + m.index + m[0].length)); if (f) return { value: value * k, unit: to }; }
  return null;
}
