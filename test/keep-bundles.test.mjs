// keep-bundles.test.mjs — a page cached before a deploy still finds every file it names.
// The live site is stood in for. Run: node test/keep-bundles.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { keepBundles, liveGenerations, KEEP } from '../scripts/keep-bundles.mjs';

let pass = 0, fail = 0;
const ok = (c, label) => (c ? (pass++, console.log(`  ok   ${label}`)) : (fail++, console.log(`  FAIL ${label}`)));

/** a stand-in site: path → body (string or object for JSON); anything else 404s */
const site = (files) => async (url) => {
  const p = new URL(url).pathname.replace(/^\//, '');
  const body = files[p];
  if (body == null) return { ok: false, status: 404, text: async () => '', json: async () => { throw new Error('404'); }, arrayBuffer: async () => new ArrayBuffer(0) };
  const s = typeof body === 'string' ? body : JSON.stringify(body);
  return { ok: true, status: 200, text: async () => s, json: async () => JSON.parse(s), arrayBuffer: async () => new TextEncoder().encode(s).buffer };
};
const packed = (names) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'keep-'));
  fs.mkdirSync(path.join(dir, 'b'));
  for (const n of [...names, 'icons.json']) fs.writeFileSync(path.join(dir, 'b', n), `new ${n}`);
  return dir;
};
const ORIGIN = 'https://site.test/';
const quiet = () => {};

console.log('\nKeep the bundles a cached page still asks for');
{
  // the first time: no gen.json yet — found from the live page and the chunks its bundle imports
  const live = site({
    '': '<link rel="stylesheet" href="./b/site-AAAA1111.css">\n<script type="module" src="./b/app-OLD11111.js"></script>',
    'b/app-OLD11111.js': 'import{a}from"./c-CHUNK111.js";const x=()=>import("./c-LAZY1111.js")',
    'b/c-CHUNK111.js': 'export const a=1;import"./c-DEEP1111.js"',
    'b/c-LAZY1111.js': 'lazy', 'b/c-DEEP1111.js': 'deep', 'b/site-AAAA1111.css': 'css',
  });
  const gens = await liveGenerations(ORIGIN, { fetch: live });
  ok(gens.length === 1 && ['app-OLD11111.js', 'c-CHUNK111.js', 'c-LAZY1111.js', 'c-DEEP1111.js', 'site-AAAA1111.css'].every((f) => gens[0].includes(f)), 'the first time, the live page\'s bundle, stylesheet and every chunk it reaches are found');
  const dir = packed(['app-NEW22222.js', 'c-CHUNK222.js', 'site-BBBB2222.css']);
  const r = await keepBundles(dir, ORIGIN, { fetch: live, log: quiet });
  const inB = fs.readdirSync(path.join(dir, 'b'));
  ok(['app-OLD11111.js', 'c-DEEP1111.js', 'site-AAAA1111.css', 'app-NEW22222.js'].every((f) => inB.includes(f)) && fs.readFileSync(path.join(dir, 'b/app-OLD11111.js'), 'utf8').startsWith('import'), 'the old files go up beside the new ones, as they were');
  const g = JSON.parse(fs.readFileSync(path.join(dir, 'b/gen.json'), 'utf8')).gens;
  ok(g.length === 2 && g[0].includes('app-NEW22222.js') && g[1].includes('app-OLD11111.js') && !g[0].includes('icons.json'), 'gen.json lists this deploy first, then the one before');
  ok(r.missing.length === 0, 'nothing was missing');
}
{
  // later deploys: gen.json is read; only the last KEEP earlier generations are carried
  const g0 = ['app-GEN00000.js'], g1 = ['app-GEN11111.js'], g2 = ['app-GEN22222.js'];
  const files = { 'b/gen.json': { gens: [g0, g1, g2] } };
  for (const f of [...g0, ...g1, ...g2]) files[`b/${f}`] = `body ${f}`;
  const dir = packed(['app-NOW00000.js']);
  await keepBundles(dir, ORIGIN, { fetch: site(files), log: quiet });
  const inB = fs.readdirSync(path.join(dir, 'b'));
  ok(KEEP === 2 && inB.includes('app-GEN00000.js') && inB.includes('app-GEN11111.js') && !inB.includes('app-GEN22222.js'), `the last ${KEEP} deploys are kept, and older ones let go`);
  const g = JSON.parse(fs.readFileSync(path.join(dir, 'b/gen.json'), 'utf8')).gens;
  ok(g.length === 3 && g[0][0] === 'app-NOW00000.js' && g[2][0] === 'app-GEN11111.js', 'the list moves on by one');
}
{
  // a hostile or broken gen.json names only packed files, never a path; a dead network stops nothing
  const files = { 'b/gen.json': { gens: [['../../etc/passwd', 'app-OK000000.js', 'index.html', 'c-MISSING00.js']] }, 'b/app-OK000000.js': 'ok' };
  const dir = packed(['app-NOW11111.js']);
  const r = await keepBundles(dir, ORIGIN, { fetch: site(files), log: quiet });
  const inB = fs.readdirSync(path.join(dir, 'b'));
  ok(inB.includes('app-OK000000.js') && !inB.some((f) => /passwd|index/.test(f)) && !fs.existsSync(path.join(dir, 'etc')), 'a name that is not a packed file is never fetched or written');
  const g = JSON.parse(fs.readFileSync(path.join(dir, 'b/gen.json'), 'utf8')).gens;
  ok(r.missing.includes('c-MISSING00.js') && !g.flat().includes('c-MISSING00.js'), 'a file that could not be fetched is said, and not listed as carried');
  const down = await keepBundles(packed(['app-NOW22222.js']), ORIGIN, { fetch: async () => { throw new Error('offline'); }, log: quiet });
  ok(down.kept.length === 0 && down.gens.length === 1, 'with the live site out of reach, this deploy goes up on its own');
}
console.log(`\n${pass} passed, ${fail} failed\n`);
if (fail) process.exit(1);
