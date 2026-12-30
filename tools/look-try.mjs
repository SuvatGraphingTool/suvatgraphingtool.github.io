// look-try.mjs — ask a model for objects as parts (js/scene/look.js), as the Worker does, and keep what passes.
//   node tools/look-try.mjs --model gemini-3.5-flash-lite --out looks.json "samovar" "space hopper"
// then see them:  node tools/objects-sheet.mjs --look looks.json --out looks.png
import fs from 'node:fs';
import { ask } from './drawbench/ask.mjs';
import { LOOK_PROMPT, lookFrom } from '../js/scene/look.js';
import { parseReply } from '../js/scene/reader.js';
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const model = arg('model', 'gemini-3.5-flash-lite'), out = arg('out', '/tmp/looks.json'), gap = +arg('gap', 3) * 1000;
const skip = new Set(); process.argv.forEach((a, i) => { if (/^--/.test(a)) { skip.add(i); skip.add(i + 1); } });
const names = process.argv.slice(2).filter((_, i) => !skip.has(i + 2)), got = {};
await Promise.all(names.map(async (n, i) => {
  await new Promise((r) => setTimeout(r, i * gap)); const t0 = Date.now();
  try { const x = parseReply(await ask(model, `${LOOK_PROMPT}\n\nBuild: ${n}`, { json: true, temperature: 0.3, tries: 3 })), s = lookFrom(x); if (s) got[n] = s; console.log(n, s ? `${s.parts.length} parts, ${s.size.join(' × ')} m` : `rejected ${JSON.stringify(x)?.slice(0, 120)}`, `${((Date.now() - t0) / 1000).toFixed(1)} s`); } catch (e) { console.log(n, 'failed', e.message.slice(0, 120)); }
}));
fs.writeFileSync(out, JSON.stringify(got));
