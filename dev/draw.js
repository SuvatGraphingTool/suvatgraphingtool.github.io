// dev/draw.js — draw anything, end to end: a typed question → the reader's Worker (POST /scene) →
// a scene description → the engine (js/scene/ir.js), mended with the model if the engine cannot run it →
// the 3D stage (js/render/scene3d.js openScene). Every number on show is the engine's (rule 4).
//
//   /dev/draw.html?q=a ball is thrown out of the window of a moving car
//   A scene description pasted as JSON (or {"scene": …}) is drawn as it is.

import { read, parseReply } from '../js/scene/reader.js';
import { openScene } from '../js/render/scene3d.js';
import { openSketch } from '../js/render/sketch2d.js';
import { M, num } from '../js/notation.js';

const SCENE_URL = 'https://suvat-reader.suvatgraphingtool.workers.dev/scene';
const $ = (id) => document.getElementById(id);
let shown = null, busy = false;

async function viaWorker(prompt, ctx) {
  const res = await fetch(SCENE_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ctx) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) throw new Error(body.message || `The reader said ${res.status}.`);
  log(`read by ${body.model}`);
  return JSON.stringify(body.reply);
}

function log(t) { const li = document.createElement('li'); li.textContent = t; $('log').append(li); }
function li(ul, html) { const x = document.createElement('li'); x.innerHTML = html; ul.append(x); }
function esc(x) { return String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
const UNIT = { m: ' m', s: ' s', 'm s^-1': M` m s^-1`, 'm s^-2': M` m s^-2`, 'N m^-1': M` N m^-1`, '°': '°', '': '' };
const value = (v, u) => (Number.isFinite(v) ? num(+(+v).toPrecision(4), 3, { trim: true }) : esc(String(v ?? ''))) + (UNIT[u] ?? (u ? ` ${esc(u)}` : ''));

async function draw(text) {
  if (busy) return;
  busy = true; $('go').disabled = true;
  for (const id of ['answers', 'assumed', 'log']) $(id).replaceChildren();
  $('restate').textContent = ''; $('source').textContent = ''; $('controls').hidden = true;
  shown?.destroy?.(); shown = null; $('stage').replaceChildren();
  $('prompt').textContent = text;
  try {
    // pasted JSON is drawn as it is; words go to the reader
    const pasted = /^\s*\{/.test(text) ? parseReply(text) : null;
    const reply = pasted ? (pasted.scene || pasted.sketch ? pasted : { scene: pasted }) : null;
    let r;
    if (reply) { log('drawn as pasted, no model asked'); r = await read(text, async () => JSON.stringify(reply), { repairs: 0 }); }
    else { log('asking the reader…'); r = await read(text, viaWorker, { repairs: 2 }); }
    if (r.rounds) log(`mended ${r.rounds} time${r.rounds > 1 ? 's' : ''} after the engine said no`);
    const last = r.reply || {};
    $('restate').textContent = last.restate || '';
    $('source').textContent = JSON.stringify(last.scene ?? last.sketch ?? last, null, 1);
    if (!r.ok) { why(`The engine could not run it: ${(r.errors || []).map((e) => e.hint).join(' ')}`); return; }
    const res = r.result;
    for (const a of res.answers) {
      const q = a.ask.sym ? `${a.ask.q}${a.ask.thing ? ` of the ${a.ask.thing}` : ''}` : a.ask.q === 'found' ? `${a.ask.path} (found from what was given)` : `${a.ask.q}${a.ask.thing ? ` of the ${a.ask.thing}` : ''}${a.ask.at ? `, ${typeof a.ask.at === 'string' ? a.ask.at : JSON.stringify(a.ask.at)}` : ''}`;
      if (a.value == null && a.why) { li($('answers'), `${esc(q)}: ${esc(a.why)}`); continue; }
      li($('answers'), `${esc(q)}: ${value(a.value, a.unit)}${a.also?.length ? ` (or ${a.also.map((v) => value(v, a.unit)).join(', ')})` : ''}`);
    }
    for (const a of res.assumed || []) li($('assumed'), esc(a));
    // (numbers the model put in that the question never gave: still in the scene, so said plainly)
    for (const x of r.invented || []) li($('assumed'), `${esc(x.path)} = ${esc(String(x.value))}: the reader put this in, the question does not give it`);
    if (!$('answers').children.length) li($('answers'), 'Nothing asked.');
    if (!$('assumed').children.length) li($('assumed'), 'Nothing: every number was given.');
    if (res.sketch) for (const st of res.steps || []) log(`${st.law}: ${st.says}`);
    const s = res.sketch ? openSketch(res, $('stage'), { title: last.restate || text }) : await openScene({ scene: last.scene, title: last.restate || text }, $('stage'));
    if (!s.ok) { why(s.reason); return; }
    shown = s; $('controls').hidden = false;
  } catch (e) {
    why(String(e.message || e));
  } finally { busy = false; $('go').disabled = false; }
}
function why(t) { const p = document.createElement('p'); p.className = 'why'; p.textContent = t; $('stage').append(p); }

let on = true;
$('play').addEventListener('click', () => { on = !on; on ? shown?.play() : shown?.pause(); $('play').textContent = on ? 'Pause' : 'Play'; });
$('again').addEventListener('click', () => { shown?.seek(0); shown?.play(); on = true; $('play').textContent = 'Pause'; });
$('view').addEventListener('click', () => shown?.resetView());
$('ask').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('q').value.trim();
  if (!q) return;
  history.replaceState(null, '', `?q=${encodeURIComponent(q.slice(0, 600))}`);
  draw(q);
});
$('q').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('ask').requestSubmit(); } });
const q0 = new URLSearchParams(location.search).get('q');
if (q0) { $('q').value = q0; draw(q0); }
