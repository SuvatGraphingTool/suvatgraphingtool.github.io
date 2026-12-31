// recap.test.mjs — the going-over an experiment ends on (js/recap.js), run
// against a page made of plain objects: that it opens on the first beat, waits
// through to the punchline, steps and jumps, moves the stage's clock to each
// beat's instant, and gives every experiment's beats a bar and a row.
// Run with: node test/recap.test.mjs

import { initRecap } from '../js/recap.js';
import { EXPERIMENTS } from '../js/experiments.js';
import { KITS } from '../js/kits/index.js';

let pass = 0, fail = 0;
const ok = (c, label, more = '') => (c ? (pass++, console.log(`  ok   ${label}`)) : (fail++, console.log(`  FAIL ${label}${more ? `\n         ${more}` : ''}`)));

/* a page of plain objects: enough of an element for recap.js */
const els = new Map(), listeners = new Map();
const wrap = { dataset: {} };
function el(id) {
  if (els.has(id)) return els.get(id);
  let html = '';
  const e = { id, hidden: false, disabled: false, open: false, dataset: {}, style: {}, attrs: {}, children: [],
    get innerHTML() { return html; },
    set innerHTML(v) { html = v; e.children = [...String(v).matchAll(/class="rbar" data-col="(\d+)"/g)].map((m) => { const bar = { style: {} }, val = { innerHTML: '' }; return { dataset: { col: m[1] }, bar, val, querySelector: (q) => (q === 'i' ? bar : val) }; }); },
    setAttribute(k, v) { e.attrs[k] = v; }, closest: () => wrap,
    addEventListener(type, fn) { listeners.set(`${id}:${type}`, fn); },
    click() { listeners.get(`${id}:click`)?.({ target: { closest: () => null } }); } };
  els.set(id, e); return e;
}
const $ = el;
let clock = 0, frames = [], timers = [];
globalThis.performance = { now: () => clock };
globalThis.requestAnimationFrame = (fn) => { frames.push(fn); return frames.length; };
globalThis.cancelAnimationFrame = () => { frames = []; };
globalThis.setTimeout = (fn) => { timers.push(fn); return timers.length; };
globalThis.clearTimeout = () => { timers = []; };
/** Let the page's time pass: every frame and timer that is waiting, until none is. */
function settle(max = 400) { for (let i = 0; i < max && (frames.length || timers.length); i++) { clock += 400; const f = frames; frames = []; for (const fn of f) fn(clock); const t = timers; timers = []; for (const fn of t) fn(); } }

let t = 0, again = 0, opened = 0;
const recap = initRecap({ $, getTime: () => t, setTime: (x) => { t = x; }, onOpen: () => { opened++; }, onClose: () => {}, again: () => { again++; } });

console.log('\nThe going-over');
{
  const K = KITS.cart, r = K.solve(K.read({ v: 1.2, u: 3.2, g: 9.81 })), d = { ...K.recap(r), title: 'Back in the funnel.', punch: 'Fire the ball up. The cart catches it.' };
  recap.open(d);
  ok(recap.isOpen() && wrap.dataset.recap === 'on' && opened === 1 && t === 0, 'it opens beside the stage, on the first beat, with the clock at the start');
  ok($('recap-beat').innerHTML.includes('At the gate') && $('recap-punch').hidden === true && $('recap-bars').children.length === 3, 'the first beat is said, the punchline is kept back, and there is a bar for each column');
  settle();
  ok(t === 0 && $('recap-punch').hidden === true, 'left alone it stays on the first step: nothing moves on by itself');
  for (let n = 1; n < d.beats.length; n++) { $('recap-next').click(); settle(); }
  ok(Math.abs(t - r.f.tMax) < 1e-9 && $('recap-punch').hidden === false && $('recap-punch').innerHTML.includes('The cart catches it') && $('recap-next').hidden && !$('recap-again').hidden, 'pressed through by hand, it ends on the punchline with Try again');
  ok($('recap-bars').children[0].bar.style.width === $('recap-bars').children[1].bar.style.width && parseFloat($('recap-bars').children[0].bar.style.width) > 90, 'the ball’s bar and the cart’s are the same length: they went the same distance');
  $('recap-back').click(); settle();
  ok(Math.abs(t - r.f.tMax / 2) < 1e-9 && $('recap-beat').innerHTML.includes('At the top') && $('recap-punch').hidden, 'Back goes to the beat before, and moves the stage to its instant');
  listeners.get('recap:click')({ target: { closest: () => ({ dataset: { beat: '0' } }) } }); settle();
  ok(t === 0 && $('recap-back').disabled, 'a press on a row or a dot jumps to that beat');
  $('recap-next').click(); $('recap-next').click(); settle();
  ok(Math.abs(t - r.f.tMax) < 1e-9, 'Next steps on, to the last');
  $('recap-again').click();
  ok(!recap.isOpen() && again === 1 && wrap.dataset.recap === undefined, 'Try again closes it and hands the stage back');
  recap.open(d); recap.close();
  ok(!recap.isOpen() && $('recap').hidden, 'and it can simply be closed');
}

console.log('\nEvery experiment has one');
for (const e of EXPERIMENTS) {
  if (e.id === 'arms-in') continue;      // (held back: it is being made again without a person)
  const K = KITS[e.kit], r = K.solve(K.read(e.example)), d = K.recap(r);
  let threw = null;
  try { recap.open({ ...d, title: d.title || 'x', punch: e.claim }); settle(); recap.close(); } catch (err) { threw = err; }
  ok(!threw && (e.kit.startsWith('wonder-') ? !!d.because && !d.beats.some((b) => b.row) : d.units?.length === d.cols.length - 1 && d.beats.every((b) => b.nums?.length === d.units.length && b.nums.every(Number.isFinite))), `${e.id}: plays through, ${e.kit.startsWith('wonder-') ? 'and ends on why' : 'with a number for every bar'} (${d.beats.length} beats)`, threw?.message);
}

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
