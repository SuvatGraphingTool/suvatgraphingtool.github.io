// units.test.mjs — units as people type them (js/scene/units.js): every spelling comes out as the one the readers know, the
// algebra beside them is left alone, and a question typed on a keyboard gets the answer the same question gets set in print.
//   node test/units.test.mjs
import fs from 'node:fs';
import { inUnits, askedIn } from '../js/scene/units.js';
import { setupFrom } from '../js/scene/setups.js';
import { solveSketch } from '../js/scene/sketch.js';
import { solve } from '../js/scene/ir.js';

let pass = 0, fail = 0; const check = (what, ok, more = '') => { if (ok) pass++; else { fail++; console.log(`✗ ${what} ${more}`); } };
const T = {'m/s²':['m/s^2','m/s²','m/s2','m s^-2','ms^-2','ms-2','m s-2','m s⁻²','ms⁻²','m/s/s','m per second squared','metres per second squared','meters per second per second','m/s ^2','m/s**2','mps2','m s–2','m s −2','m.s-2','m·s⁻²','m s^{-2}','m/s^{2}','m s^(-2)','ms^−2'],
  'm/s':['m/s','ms^-1','ms-1','m s-1','m s⁻¹','metres per second','meters per second','mps','m/sec','m.s-1','m s–1','m s^{-1}','M/S','m per s','metres/second'],
  'km/h':['km/h','kph','km per hour','kmh','km/hr','kilometres per hour','km h^-1','km h-1','kmph','km h⁻¹'],mph:['mph','miles per hour','miles an hour'],
kg:['kg','kilograms','kgs','Kg','KG','kilos'],N:['N','newtons','Newtons','n'],kN:['kN','KN','kilonewtons'],
  'kg/m³':['kg/m^3','kg m^-3','kg/m3','kg per metre cubed','kg m⁻³'],Pa:['N/m^2','N m^-2','N m⁻²'],'N/m':['N/m','N m^-1','Nm^-1','N m⁻¹','Nm-1'],'rad/s':['rad/s','rad s^-1','rad s⁻¹','radians per second'],'m²':['m^2','m²','metres squared'],'cm²':['cm^2','cm2'],'N/kg':['N/kg','N kg^-1'],
m:['m'],s:['s'],'N m':['N m'],'N s':['N s'],Nm:['Nm'],ms:['ms']};

for (const [want, list] of Object.entries(T)) for (const u of list) for (const end of ['.', ' and', ', then 3 kg']) { const g = inUnits(`at 12.5 ${u.trimStart()}${end}`).replace('12.5°', '12.5 °'); check(`${JSON.stringify(u)} is ${want}`, g === `at 12.5 ${want}${end}`, g); }
for (const s of ['v = 3t^2 - 4t + 2, where t is in seconds', 's = 2t^3 m', 'A ball of mass m moves 3 m in 2 s', 'x = 5 sin 2t', '1.5 x 10^3 kg', 'F = (3i + 4j) N', '2m from A']) check(`left alone: ${s}`, inUnits(s) === s, inUnits(s));

const run = (q) => { const s = setupFrom(q); if (!s) return 'none'; const r = s.scene ? solve(s.scene) : solveSketch(s.sketch); return `${s.setup} ${(r.answers || []).map((a) => (+a.value).toPrecision(5)).join(',')}`; };
const src = fs.readFileSync(new URL('./line.test.mjs', import.meta.url), 'utf8'), qs = [...src.matchAll(/^\s*\[("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'), '/gm)].map((m) => (m[1][0] === '"' ? JSON.parse(m[1]) : m[1].slice(1, -1).replace(/\\'/g, "'")));
const WAYS = { caret: [['m/s²', 'm/s^2'], ['m s⁻²', 'm s^-2'], ['m s⁻¹', 'm s^-1'], [/(?<![ckm])m\/s(?!\^|2)/g, 'ms^-1'], ['kg/m³', 'kg/m^3']], plain: [['m/s²', 'ms-2'], ['m s⁻²', 'ms-2'], ['m s⁻¹', 'ms-1'], ['m/s^2', 'ms-2'], [/(?<![ckm])m\/s(?!2)/g, 'ms-1'], ['kg/m³', 'kg/m3']], pdf: [['m/s²', 'm s–2'], ['m/s^2', 'm s–2'], [/(?<![ckm])m\/s(?!2)/g, 'm s–1']], words: [['m/s²', 'metres per second squared'], ['m/s^2', 'metres per second squared'], [/(?<![ckm])m\/s(?!2)/g, 'metres per second'], [/(\d) kg\b/g, '$1 kilograms'], [/(\d) N\b(?!\/)/g, '$1 newtons'], ['°', ' degrees']], glued: [[/(\d) (m|kg|N|s|kN|cm|km|g|J|W|kW|tonnes)\b/g, '$1$2']] };
check('there are questions to retype', qs.length > 200, qs.length);
// (PART=1/3: the first of three shares of the questions, so that they can be run side by side; on its own, all of them)
const [part, parts] = (process.env.PART || '1/1').split('/').map(Number);
for (const [way, list] of Object.entries(WAYS)) for (const q of qs.filter((_, i) => i % parts === part - 1)) { const r = list.reduce((t, [a, b]) => t.replaceAll(a, b), q); if (r === q || /\b[suvatfm] ?= ?[-−?\d]/i.test(q)) continue;   // ("a=3 s=10": the s is a letter there, and no unit)
  const x = run(q), y = run(r); check(`${way}: ${r.slice(0, 80)}`, x === y, `${x} → ${y}`); }
// the unit the question asks for its answer in
for (const [q, v, u, want] of [['Find her average speed in km/h.', 10, 'm s^-1', '36 km h^-1'], ['Calculate the speed in kilometres per hour.', 10, 'm s^-1', '36 km h^-1'], ['A bus moves at 20 km/h. Find its speed in m/s.', 5, 'm s^-1', null],
  ['How far does it go, in centimetres?', 0.25, 'm', '25 cm'], ['Find the extension in cm.', 0.25, 'm', '25 cm'], ['Find the speed in cm/s.', 0.25, 'm s^-1', '25 cm s^-1'], ['Find the speed in cm s-1.', 0.25, 'm', null], ['How many minutes does it take?', 90, 's', '1.5 min'],
  ['Find the force in kN.', 2500, 'N', '2.5 kN'], ['Find the force in MN.', 2500000, 'N', '2.5 MN'], ['Find the force in mN.', 0.0025, 'N', '2.5 mN'], ['Give the energy in kJ.', 4200, 'J', '4.2 kJ'], ['Find the mass in grams.', 0.25, 'kg', '250 g'], ['Find the tension in the rope.', 20, 'N', null],
  ['It moves in minutes. Find the time taken.', 90, 's', null], ['Find the speed in ms-1.', 3, 's', null], ['Find the time taken (in hours).', 5400, 's', '1.5 h'], ['Find how far it falls in 3 minutes.', 90, 's', null]]) {
  const r = askedIn(q, v, u), got = r ? `${+r.value.toPrecision(6)} ${r.unit}` : null; check(`asked in: ${q}`, got === want, `${got} not ${want}`); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
