#!/usr/bin/env node
// keep-bundles.mjs — carry the live site's packed files into the next deploy.
//
//   node scripts/keep-bundles.mjs <dir> <live origin>     after build-site.mjs has packed <dir>
//
// WHY. The packed files are named by their hash (b/app-<hash>.js, b/c-<hash>.js,
// b/site-<hash>.css), and each deploy used to replace b/ wholesale. But a page
// is cached — github.io serves index.html with max-age=600, and an edge may hand
// out the old page for a while after a deploy — and that old page asks for the
// old bundle. Gone, it 404s, and the app never starts: Ask Suvat's Enter just
// types a new line. Seen live on 30 Dec, three deploys inside ten minutes.
//
// WHAT. b/gen.json lists the packed files of each deploy, newest first. This
// reads the live site's (or, the first time, finds them from its index.html and
// the chunks its bundle imports), downloads the last KEEP generations into <dir>/b
// beside the new files, and writes the new list. So a page up to KEEP deploys old
// still finds every file it names.
//
// A network failure is said and the deploy goes on: a missing old file is the
// bug as it was, never a reason to keep the new site down.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const KEEP = 2;                                        // older deploys kept, besides this one
const NAME = /^(app|c|site)-[A-Z0-9]{6,16}\.(js|css)$/;       // (a packed file's own name: never a path)
const MAX_FILES = 200, MAX_BYTES = 8 << 20;   // (files in one deploy's crawl, and the size of any one)

/** the packed files a bundle names: its chunks, by their "./c-<hash>.js" */
const namedIn = (text) => [...String(text).matchAll(/["'`(]\.\/((?:app|c)-[A-Z0-9]{6,16}\.js)["'`)]/g)].map((m) => m[1]);

/** this deploy's packed files, as build-site.mjs left them */
export function packedIn(dir) {
  return fs.readdirSync(path.join(dir, 'b')).filter((f) => NAME.test(f)).sort();
}

/**
 * The live site's generations, newest first: from its b/gen.json, or found from its page.
 * @returns {Promise<string[][]>}
 */
export async function liveGenerations(origin, { fetch = globalThis.fetch } = {}) {
  const get = async (p) => { const r = await fetch(new URL(p, origin)); return r.ok ? r : null; };
  const listed = await get('b/gen.json').then((r) => r?.json()).catch(() => null);
  if (Array.isArray(listed?.gens) && listed.gens.every((g) => Array.isArray(g))) {
    return listed.gens.map((g) => g.filter((f) => typeof f === 'string' && NAME.test(f)));
  }
  // the first time: what the live page names, and every chunk its bundle reaches
  const html = await get('').then((r) => r?.text()).catch(() => null);
  if (!html) return [];
  const found = new Set([...html.matchAll(/["']\.\/b\/([\w.-]+)["']/g)].map((m) => m[1]).filter((f) => NAME.test(f)));
  const queue = [...found].filter((f) => f.endsWith('.js'));
  while (queue.length && found.size < MAX_FILES) {
    const f = queue.shift();
    const text = await get(`b/${f}`).then((r) => r?.text()).catch(() => null);
    for (const c of namedIn(text || '')) if (!found.has(c)) { found.add(c); queue.push(c); }
  }
  return found.size ? [[...found].sort()] : [];
}

/**
 * Carry the live site's last KEEP generations into dir/b, and write dir/b/gen.json.
 * @returns {Promise<{ kept: string[], missing: string[], gens: string[][] }>}
 */
export async function keepBundles(dir, origin, { fetch = globalThis.fetch, log = console.log } = {}) {
  const now = packedIn(dir);
  let old = [];
  try { old = (await liveGenerations(origin, { fetch })).slice(0, KEEP); }
  catch (e) { log(`keep-bundles: could not read the live site (${e.message}); only this deploy's files go up`); }
  const kept = [], missing = [];
  const want = [...new Set(old.flat())].filter((f) => !now.includes(f)).slice(0, MAX_FILES * KEEP);
  for (const f of want) {
    try {
      const r = await fetch(new URL(`b/${f}`, origin));
      if (!r.ok) { missing.push(f); continue; }
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > MAX_BYTES) { missing.push(f); continue; }
      fs.writeFileSync(path.join(dir, 'b', f), buf);
      kept.push(f);
    } catch { missing.push(f); }
  }
  // (a generation lists only what this deploy really carries, so the next one never asks for a file that is not there)
  const here = new Set([...now, ...kept]);
  const gens = [now, ...old.map((g) => g.filter((f) => here.has(f)))].filter((g) => g.length);
  fs.writeFileSync(path.join(dir, 'b', 'gen.json'), JSON.stringify({ gens }));
  log(`keep-bundles: ${now.length} new, ${kept.length} kept from ${old.length} earlier deploy(s)${missing.length ? `, ${missing.length} could not be fetched: ${missing.join(' ')}` : ''}`);
  return { kept, missing, gens };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [dir, origin] = process.argv.slice(2);
  if (!dir || !origin || !fs.existsSync(path.join(dir, 'b'))) { console.error('usage: keep-bundles.mjs <packed dir> <live origin>'); process.exit(2); }
  await keepBundles(path.resolve(dir), origin.endsWith('/') ? origin : `${origin}/`);
}
