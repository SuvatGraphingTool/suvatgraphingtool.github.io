// shot.mjs — draw one frame of a kit's stage to a PNG, with no browser.
//
//   node tools/stageshot/shot.mjs <kit> <name> '<json>'
//
// The json: { values, w, h, theme: 'dark'|'light', lang: 'ar', why, rate, tFrac, scale, steps }.
// `steps` work the kit's hand before the frame is drawn, in order:
//   { pointer: [kind, x, y] }   { press: true }   { step: dt, n }   { t }   { end: true }   { rig: {...} }
// The picture goes to $OUT (or the system's temp folder) as <name>.svg and
// <name>.png; the PNG needs python3 with gi's Rsvg and GdkPixbuf (svg2png.py).
// It draws the canvas only: the readouts and cards over a stage are the page's.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { installDom, makeCanvas } from './canvas2svg.mjs';
const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = process.env.OUT || os.tmpdir();
const [kitName, outName, json = '{}'] = process.argv.slice(2);
const o = JSON.parse(json);
installDom(o.theme || 'dark');
if (o.lang === 'ar') { const { useDictionary } = await import(`${ROOT}/js/i18n.js`); const { default: AR, GENERIC } = await import(`${ROOT}/js/i18n/ar.js`); useDictionary('ar', AR, GENERIC); globalThis.__tr = (await import(`${ROOT}/js/i18n.js`)).translateText; document.documentElement.lang = 'ar'; }
const { KITS } = await import(`${ROOT}/js/kits/index.js`);
const K = KITS[kitName];
const boxes = { ...(o.values || {}) };
if (!o.values) { const { EXPERIMENTS } = await import(`${ROOT}/js/experiments.js`); Object.assign(boxes, EXPERIMENTS.find((e) => e.kit === kitName)?.example || {}); }
let started = 0;
const ctx = { get values() { return { ...boxes }; }, get solved() { return K.solve(K.read(boxes)); }, t: 0, playing: false, rate: o.rate ?? 1,
  set(v) { for (const [k, x] of Object.entries(v)) { if (x == null) delete boxes[k]; else boxes[k] = x; } return true; }, start() { started++; ctx.playing = true; }, finish() {}, redraw() {} };
const stage = await import(`${ROOT}/js/render/${o.stage || (kitName.startsWith('lab-') ? 'lab' : kitName)}.js`);
const canvas = makeCanvas(o.w || 1100, o.h || 640);
const draw = (t) => { canvas.reset(); const s = ctx.solved; if (!s.ok) throw new Error(s.reason); K.render(canvas, null, { traj: s.f, t, fired: true, playing: ctx.playing, solved: s }); };
if (o.reset !== false) K.hand.reset(ctx, o.why || 'card');
draw(0);                                  // one frame, so the rig has its hit boxes and its map
for (const st of o.steps || []) {
  if (st.pointer) K.hand.pointer(...st.pointer, null, ctx);
  if (st.press) K.hand.press(ctx);
  if (st.step) { for (let i = 0; i < (st.n || 1); i++) K.hand.step(st.step, ctx); }
  if (st.t != null) ctx.t = st.t;
  if (st.end) { ctx.t = ctx.solved.f.tMax; ctx.playing = false; K.hand.step(0.016, ctx); }
  if (st.rig) Object.assign(stage.rig, st.rig);
  if (st.draw) draw(ctx.t);
}
draw(o.tFrac != null ? ctx.solved.f.tMax * o.tFrac : ctx.t);
fs.writeFileSync(path.join(OUT, `${outName}.svg`), canvas.svg());
execFileSync('python3', [path.join(import.meta.dirname, 'svg2png.py'), path.join(OUT, `${outName}.svg`), path.join(OUT, `${outName}.png`), String(o.scale || 1)]);
console.log('wrote', path.join(OUT, `${outName}.png`), 'phase', stage.rig?.phase, 'started', started, 'values', JSON.stringify(boxes), 'verdict', ctx.solved.verdict);
