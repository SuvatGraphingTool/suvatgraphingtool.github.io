// agree.test.mjs — a question handed from its sketch to one of the app's kits (js/scene/tokit.js) must come out with the
// same numbers: every value the laws found for what was asked is looked for in the motion the kit solved. Two ropes at
// 40° and 60° to the horizontal were once handed over as 50° and 30°, and the kit's tensions were not the answer's.
import { setupFrom } from '../js/scene/setups.js';
import { solveSketch } from '../js/scene/sketch.js';
import { kitFor } from '../js/scene/tokit.js';
import { KITS } from '../js/kits/index.js';
import { byId } from '../js/scenarios.js';
import fs from 'node:fs';

const run = (id, b) => { const K = KITS[byId(id)?.kit]; try { const r = K.solve(K.read({ g: 9.8, ...b })); return r?.ok ? r : null; } catch { return null; } };
const leaves = (o, d = 0, out = []) => { if (typeof o === 'number' && Number.isFinite(o)) out.push(o); else if (o && typeof o === 'object' && d < 5) for (const v of Object.values(o)) leaves(v, d + 1, out); return out; };
const SAME = [1, 1000, 1 / 1000, 3.6, 180 / Math.PI, Math.PI / 180];   // (kW, km/h and degrees are the same number said another way)
// the questions of the other tests, and a few more whose angles or directions could be taken the wrong way round
const said = ['setups', 'fourth', 'cast'].flatMap((f) => [...fs.readFileSync(new URL(`./${f}.test.mjs`, import.meta.url), 'utf8').matchAll(/'((?:[^'\\\n]|\\.){50,})'/g)].map((m) => m[1].replace(/\\'/g, "'")));
const MORE = [
  'A chandelier of mass 25 kg hangs from two chains at 40° and 60° to the horizontal. Find the tension in each chain.',
  'A lamp of mass 4 kg hangs from two strings at 25° and 50° to the vertical. Find the tension in each string.',
  'A traffic light of mass 20 kg hangs from two cables at 30° and 45° to the horizontal. Find the tension in each cable.',
  'A gorilla of mass 150 kg and a wardrobe of mass 90 kg are attached to the ends of a rope over a smooth pulley. Find the acceleration and the tension.',
];
// (asked for, and not something the kit works out: the reply still says it)
const BESIDE = new Set(['pulley_lands: speed as it lands', 'full_power: greatest speed']);
let ok = 0, bad = 0, handed = 0;
for (const q of new Set([...said, ...MORE])) {
  const s = setupFrom(q), r = s && solveSketch(s.sketch || s); if (!r?.ok) continue;
  const k = kitFor(r, { text: q, runs: (i, b) => !!run(i, b) }); if (!k) continue; handed++; const L = leaves(run(k.library, k.boxes));
  for (const a of r.answers || []) {
    const x = a.value; if (typeof x !== 'number' || BESIDE.has(`${r.setup}: ${a.ask?.q}`)) continue;
    if (L.some((y) => SAME.some((c) => Math.abs(Math.abs(y * c) - Math.abs(x)) <= 0.004 * Math.max(1e-6, Math.abs(x))))) ok++; else { bad++; console.log(`✗ ${r.setup} → ${k.library}: ${a.ask?.q} is ${x}, and the kit has no such number — ${q}`); }
  }
}
// the two worked by hand: T1 = W cos 60° / sin 100°, T2 = W cos 40° / sin 100°
{ const r = solveSketch((setupFrom(MORE[0]).sketch || setupFrom(MORE[0]))), f = run(...Object.values((({ library, boxes }) => ({ library, boxes }))(kitFor(r, { text: MORE[0], runs: () => true })))).f, W = 245, d = Math.PI / 180, T1 = (W * Math.cos(60 * d)) / Math.sin(100 * d), T2 = (W * Math.cos(40 * d)) / Math.sin(100 * d); if (Math.abs(f.T1 - T1) < 0.1 && Math.abs(f.T2 - T2) < 0.1) ok++; else { bad++; console.log('✗ the chandelier by hand', T1, T2, f.T1, f.T2); } }
if (handed < 25) { bad++; console.log(`✗ only ${handed} questions reached a kit`); }
console.log(`${ok} passed, ${bad} failed (${handed} questions handed to a kit)`); process.exit(bad ? 1 : 0);
