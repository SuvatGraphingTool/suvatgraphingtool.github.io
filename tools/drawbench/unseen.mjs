// unseen.mjs — questions nobody tuned for, each with its answer worked by hand: does the whole road from the words to
// the 3D scene get there?   node tools/drawbench/unseen.mjs --model gemini-3.5-flash-lite [--ids 1,2] [--conc 3]
//        [--set unseen] [--replay out.json]   (--replay: the replies kept from an earlier run, solved again; no calls)
// For each: did it run, is every answer right, what is drawn and where. The scenes go to <out>.scenes.json, which
// tools/peek3d.mjs --file draws.
import fs from 'node:fs';
import { ask } from './ask.mjs';
import { read } from '../../js/scene/reader.js';
import { sceneLike } from '../../js/scene/like3d.js';
import { calculusFrom } from '../../js/scene/tokit.js';
import { KITS } from '../../js/kits/index.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const model = arg('model', 'gemini-3.5-flash-lite'), conc = +arg('conc', 3), set = arg('set', 'unseen'), out = arg('out', `/tmp/${set}`), old = arg('replay') ? JSON.parse(fs.readFileSync(arg('replay'), 'utf8')) : null;
const all = JSON.parse(fs.readFileSync(`design/research/prompts/${set}.json`, 'utf8')).map((q, i) => ({ ...q, id: i + 1 }));
const ids = arg('ids')?.split(',').map(Number), todo = all.filter((q) => (!ids || ids.includes(q.id)) && (!old || old.some((o) => o.id === q.id && o.replies?.length)));
const near = (a, b) => Math.abs(Math.abs(a) - Math.abs(b)) <= (b === 0 ? 0.006 : 0.021 * Math.abs(b));
const got = [], scenes = {};
// (the free tier counts tokens by the minute: calls set off --gap seconds apart, and a refused one waits a minute, twice)
const gap = +arg('gap', 5) * 1000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let slot = 0;
async function paced(p) {
  for (let i = 0; ; i++) {
    const wait = Math.max(0, slot - Date.now()); slot = Math.max(slot, Date.now()) + gap; await sleep(wait);
    try { return await ask(model, p, { json: !model.startsWith('@cf/'), temperature: 0.2, tries: 1 }); }
    catch (e) { if (i >= 3 || /PerDay|daily/i.test(e.message) || !/429|503|fetch failed/.test(e.message)) throw e; slot = Math.max(slot, Date.now() + (/503/.test(e.message) ? 8000 : 40000)); }
  }
}
async function one(q) {
  const replies = [], kept = old?.find((o) => o.id === q.id)?.replies || [];
  let k = 0, r;
  // (a formula in t goes to the calculus kit from the words, as the page does it: every number that kit found counts)
  const pre = calculusFrom(q.text), f = pre && KITS.calculus.solve(KITS.calculus.read({ g: 9.8, ...pre.boxes }));
  if (f?.ok) {
    const at = (t) => [t, (f.S || []).reduce((a, c, i) => a + c * t ** i, 0), (f.V || []).reduce((a, c, i) => a + c * t ** i, 0)], all = [...(f.rest || []).flatMap(at), ...(pre.boxes.tAsk ? at(pre.boxes.tAsk) : []), ...Object.values(f).flat()].filter(Number.isFinite);
    got.push({ id: q.id, kind: q.kind, text: q.text, want: q.want, replies: ['{}'], ok: true, got: all.slice(0, 8), right: q.want.every((w) => all.some((v) => near(v, w))), drawn: 'kit: variable-acceleration' }); return;
  }
  try {
    r = await read(q.text, async (p) => { const a = old ? kept[Math.min(k++, kept.length - 1)] : await paced(p); replies.push(a); return a; });
  } catch (e) { r = { ok: false, err: e.message }; }
  const res = r.result || {}, vals = (res.answers || []).flatMap((a) => [a.value, a.v, ...(Array.isArray(a.value) ? a.value : [])]).filter(Number.isFinite), row = { id: q.id, kind: q.kind, text: q.text, want: q.want, got: vals, replies, ok: !!r.ok, why: r.err || r.errors || r.log?.at(-1)?.errors, assumed: res.assumed };
  row.right = row.ok && q.want.every((w) => vals.some((v) => near(v, w)));
  const scene = r.reply?.scene;
  if (row.ok && scene) try { const L = sceneLike(res, { title: q.text }), P = L.scene.plan; row.drawn = `${L.bodies.map((b) => `${b.noun || b.key}:${b.family}`).join(' ')} | ${P?.room?.home || (P?.building ? 'building' : L.scene.backdrop)}${P?.room?.stand || P?.stand ? ` off ${(P.room?.stand || P.stand).what}` : ''}`; row.parcel = L.bodies.some((b) => b.family === 'parcel'); } catch (e) { row.drawn = `3D: ${e.message}`; }
  if (scene) scenes[`q${String(q.id).padStart(2, '0')}`] = { title: q.text, scene };
  row.sketch = !!(r.sketch || r.reply?.sketch); row.keys = Object.keys(r).join();
  got.push(row);
}
const line = [...todo]; await Promise.all(Array.from({ length: conc }, async () => { while (line.length) await one(line.shift()); }));
got.sort((a, b) => a.id - b.id);
fs.writeFileSync(`${out}.json`, JSON.stringify(got, null, 1)); fs.writeFileSync(`${out}.scenes.json`, JSON.stringify(scenes));
for (const r of got) console.log(`${r.right ? 'RIGHT' : r.ok ? 'WRONG' : 'FAIL '} ${r.id} [${r.kind}] ${r.text.slice(0, 62)}… want ${r.want} got ${r.got.map((v) => +v.toPrecision(4))} ${r.drawn || ''}${r.ok ? '' : ` ${JSON.stringify(r.why)?.slice(0, 160)}`}`);
console.log(`${got.filter((r) => r.right).length} right, ${got.filter((r) => r.ok && !r.right).length} wrong, ${got.filter((r) => !r.ok).length} failed, of ${got.length}`);
