#!/usr/bin/env node
// build-site.mjs — pack a COPY of the site for the network, at deploy time.
//
//   node scripts/build-site.mjs <dir>      <dir> holds a copy of the repo; it is changed in place
//
// The repo itself still has no build step: `node dev-server.mjs` serves the
// source as it stands, and every test runs against the source. But served
// that way to a student, the page is some 285 requests (272 modules and 8
// stylesheets) which a browser re-checks one by one every ten minutes. This
// packs the copy that goes live into one script, one stylesheet and the
// Arabic strings as a chunk of their own, still fetched only in Arabic.
//
// What it does to <dir>:
//   b/app-<hash>.js    js/app.js and everything it imports, minified
//   b/c-<hash>.js      what is imported on demand (js/i18n/ar.js, svgsafe.js)
//   b/site-<hash>.css  the eight stylesheets, in their order, minified
//   b/icons.json       beside the bundle, where import.meta.url now points
//   index.html         the modulepreload hints dropped; the links repointed
//
// esbuild is fetched by npx, pinned. If any step fails this exits non-zero
// and the deploy stops with the previous site still up.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ESBUILD = 'esbuild@0.25.12';
const dir = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !fs.existsSync(path.join(dir, 'index.html'))) { console.error('usage: build-site.mjs <dir with a copy of the site>'); process.exit(2); }
const esbuild = (args, input) => execFileSync('npx', ['--yes', ESBUILD, ...args], { cwd: dir, input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'], maxBuffer: 64 << 20 });

// ── the scripts
esbuild(['js/app.js', '--bundle', '--format=esm', '--splitting', '--minify', '--charset=utf8', '--target=es2022', '--log-level=warning',
  '--outdir=b', '--entry-names=app-[hash]', '--chunk-names=c-[hash]', '--metafile=b/meta.json']);
const meta = JSON.parse(fs.readFileSync(path.join(dir, 'b/meta.json'), 'utf8'));
fs.rmSync(path.join(dir, 'b/meta.json'));
const app = Object.entries(meta.outputs).find(([, o]) => o.entryPoint === 'js/app.js')?.[0];
if (!app) throw new Error('esbuild wrote no entry for js/app.js');
fs.copyFileSync(path.join(dir, 'js/compose/icons.json'), path.join(dir, 'b/icons.json'));

// ── the stylesheets, in the order index.html names them
let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const sheets = [...html.matchAll(/<link rel="stylesheet" href="\.\/(css\/[\w.-]+\.css)">\n/g)];
if (sheets.length < 2) throw new Error('index.html names no local stylesheets');
const css = esbuild(['--loader=css', '--minify', '--charset=utf8'], sheets.map((m) => fs.readFileSync(path.join(dir, m[1]), 'utf8')).join('\n'));
const cssName = `b/site-${crypto.createHash('sha256').update(css).digest('hex').slice(0, 8).toUpperCase()}.css`;
fs.writeFileSync(path.join(dir, cssName), css);

// ── index.html: one script, one stylesheet, no hints for modules nobody fetches
const before = html.length;
html = html.replace(/<link rel="modulepreload" href="[^"]+">\n/g, '');
sheets.forEach((m, i) => { html = html.replace(m[0], i ? '' : `<link rel="stylesheet" href="./${cssName}">\n<link rel="modulepreload" href="./${app}">\n`); });
html = html.replace("add('modulepreload', './js/i18n/ar.js');", '');
const tag = '<script type="module" src="./js/app.js"></script>';
if (!html.includes(tag)) throw new Error('index.html has no app.js script tag to repoint');
html = html.replace(tag, `<script type="module" src="./${app}"></script>`);
// the kits, and what draws a question in 3D, come on demand, as chunks: js/kits/held.js asks early for what these lists name,
// so each names its chunks and not the hundreds of files they were made from (which would all be fetched, and none of them used)
const chunkOf = (entry) => { const f = Object.entries(meta.outputs).find(([, o]) => o.entryPoint === entry)?.[0]; if (!f) throw new Error(`esbuild wrote no chunk for ${entry}`); return f; };
const closure = (f, into) => { if (into.has(f)) return into; into.add(f); for (const i of meta.outputs[f]?.imports || []) if (i.kind === 'import-statement') closure(i.path, into); return into; };
const withApp = closure(app, new Set());
const { SCENE, places } = await import(path.join(dir, 'tools/modulepreload.mjs'));
for (const [id, entries] of [['kit-modules', ['js/kits/index.js']], ['scene-modules', [...SCENE, ...places()]]]) {
  const wants = new Set(); for (const e of entries) closure(chunkOf(e), wants);
  const list = new RegExp(`(<script type="application/json" id="${id}">)[^<]*(</script>)`);
  if (!list.test(html)) throw new Error(`index.html has no list "${id}" to repoint`);
  html = html.replace(list, (_, a, b) => `${a}${JSON.stringify([...wants].filter((f) => !withApp.has(f)))}${b}`);
}
if (/modulepreload" href="\.\/js\//.test(html) || /href="\.\/css\/(?!rtl)/.test(html)) throw new Error('index.html still points at the unpacked files');
fs.writeFileSync(path.join(dir, 'index.html'), html);

const kb = (f) => `${Math.round(fs.statSync(path.join(dir, f)).size / 1024)} kB`;
console.log(`packed: ${app} ${kb(app)}, ${cssName} ${kb(cssName)}, index.html ${Math.round(before / 1024)} → ${Math.round(html.length / 1024)} kB`);
