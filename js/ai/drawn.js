// drawn.js — Ask Suvat's way to draw anything: the question read into a scene
// (js/scene/reader.js, through the reader Worker's POST /scene), run on the
// step-by-step engine, and opened in 3D on a screen of its own (#screen-drawn).
//
// Ask Suvat sends a question here when the app's own pieces cannot run it, or
// when it is the kind they draw wrongly (a throw from a moving vehicle: the
// thrown thing has the vehicle's speed too, which only the scene engine keeps).
// Nothing here calculates: every number shown is the engine's (rule 4), and
// every number the question did not give is said, as assumed.

import { read } from '../scene/reader.js';
import { M, num, mathHTML } from '../notation.js';
import { valueSrc, symbolSrc } from '../render/sketch2d.js';
import { READER } from './capture.js';
import { esc } from './readout.js';

const SCENE = READER.replace(/\/extract$/, '/scene');
const $ = (id) => document.getElementById(id);

/** the model, through the Worker: the reader's turn in, its reply (as text) out */
async function viaWorker(_prompt, ctx, signal) {
  const res = await fetch(SCENE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ctx), signal });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) throw new Error(body.message || `The reader said ${res.status}.`);
  return JSON.stringify(body.reply);
}

// a thing thrown, dropped or jumping in or off something moving: the app's own
// pieces lose the vehicle's speed, so these go to the scene engine
const VEHICLE = /\b(car|bus|coach|train|tram|lorry|truck|van|taxi|boat|ship|ferry|yacht|plane|aeroplane|airplane|jet|helicopter|drone|balloon|lift|elevator|skateboard|cart|trolley|bike|bicycle|motorbike|scooter|sledge|sled|escalator|conveyor|truck)s?\b/i;
const MOVING = /\b(moving|travell?ing|driving|going|flying|sailing|riding|speeding|accelerating|at \d|doing \d|cruis)/i;
export function wantsScene(words) {
  const w = String(words || '');
  return VEHICLE.test(w) && MOVING.test(w);
}

const UNIT = { m: ' m', s: ' s', 'm s^-1': M` m s^-1`, 'm s^-2': M` m s^-2`, 'N m^-1': M` N m^-1`, N: ' N', J: ' J', kg: ' kg', '°': '°', '': '' };
// (a tiny or a huge value as a power of ten: a proton's mass is never "0")
const value = (v, u) => {
  if (!Number.isFinite(v)) return esc(String(v ?? ''));
  const a = Math.abs(v);
  if (v !== 0 && (a < 1e-3 || a >= 1e6)) { try { return mathHTML(`${valueSrc(v)}${u && u !== '°' ? ` [${u}]` : u || ''}`); } catch { /* as below */ } }
  return num(+(+v).toPrecision(4), 3, { trim: true }) + (UNIT[u] ?? (u ? (() => { try { return mathHTML(` [${u}]`); } catch { return ` ${esc(u)}`; } })() : ''));
};
const askWords = (a) => {
  // a sketch's ask: its name in words, or its symbol set as maths
  if (a.ask?.sym) { const s = symbolSrc(a.ask.sym); const w = a.ask.q && a.ask.q !== a.ask.sym ? a.ask.q : s ? null : a.ask.sym; return { html: w ? esc(w.charAt(0).toUpperCase() + w.slice(1)) : mathHTML(s) }; }
  const q = a.ask?.q === 'found' ? `${a.ask.path} (found from what was given)` : `${a.ask?.q || ''}${a.ask?.thing ? ` of the ${a.ask.thing}` : ''}`;
  return q.charAt(0).toUpperCase() + q.slice(1);
};

/**
 * Read a question into a scene and run it.
 * @returns {Promise<{ ok: true, title, html, scene } | { ok: false, reason }>}
 */
export async function readScene(words, { signal } = {}) {
  let r;
  try { r = await read(words, (p, ctx) => viaWorker(p, ctx, signal), { repairs: 2 }); }
  catch (e) { return { ok: false, reason: String(e?.message || e) }; }
  if (!r?.ok || !r.result || !(r.reply?.scene || r.reply?.sketch)) return { ok: false, reason: (r?.errors || []).map((e) => e.hint).join(' ') || 'It could not be read.' };
  const res = r.result, title = r.reply.restate || words;
  // what the engine found, then what it took that the question did not give
  const say = (a) => { const w = askWords(a); return typeof w === 'string' ? esc(w) : w.html; };
  const found = (res.answers || []).map((a) => (a.value == null
    ? `<li>${say(a)}: ${esc(a.why || 'not reached')}</li>`
    : `<li>${say(a)}: <b>${value(a.value, a.unit)}</b>${a.also?.length ? ` (or ${a.also.map((v) => value(v, a.unit)).join(', ')})` : ''}</li>`)).join('');
  // a sketch says how it was found: each law, in the order it was used
  const how = res.sketch && res.steps?.length ? `<p class="ro-note">Found with ${[...new Set(res.steps.flatMap((s) => String(s.says).split(';  ')))].map((src) => { try { return mathHTML(src); } catch { return esc(src); } }).join(', ')}.</p>` : '';
  const took = [...(res.assumed || []).map((a) => esc(a)),
    ...(r.invented || []).map((x) => `${esc(x.path)} = ${esc(String(x.value))}, which the question does not give`)];
  const html = `<p class="ro-eyebrow">Drawn for your question${res.sketch ? '' : ', in 3D'}</p><h3 class="ro-name">${esc(title)}</h3>`
    + (found ? `<div class="ro-engine" data-ok="true"><ul class="dr-found">${found}</ul></div>` : '') + how
    + (took.length ? `<p class="ro-note">What I took, as the question does not say: ${took.join('; ')}.</p>` : '');
  return { ok: true, title, html, scene: r.reply.scene, sketch: res.sketch ? res : null };
}

/**
 * The screen a drawn scene fills: opened on a scene, with its controls wired once.
 * @param go(step)  the app's own screen switch
 */
export function createDrawn({ go }) {
  let shown = null, on = true, opening = 0;
  const setPlay = () => { $('dr-play').textContent = on ? 'Pause' : 'Play'; };
  $('dr-back').addEventListener('click', () => { shown?.pause?.(); go('chat'); });
  $('dr-play').addEventListener('click', () => { on = !on; on ? shown?.play?.() : shown?.pause?.(); setPlay(); });
  $('dr-again').addEventListener('click', () => { shown?.seek?.(0); shown?.play?.(); on = true; setPlay(); });
  $('dr-view').addEventListener('click', () => shown?.resetView?.());
  /** open a scene read by readScene */
  async function open(d) {
    const my = ++opening;
    shown?.destroy?.(); shown = null;
    const stage = $('dr-stage');
    stage.replaceChildren();
    $('dr-title').textContent = d.title || '';
    go('drawn');
    // a sketch on its own stage; a course scene in 3D (three.js and the sets loaded only now, the first time one is asked for)
    let s;
    if (d.sketch) { const { openSketch } = await import('../render/sketch2d.js'); s = openSketch(d.sketch, stage, { title: d.title }); }
    else { const { openScene } = await import('../render/scene3d.js'); s = await openScene({ scene: d.scene, title: d.title }, stage); }
    if (my !== opening) { s?.destroy?.(); return; }
    if (!s.ok) { const p = document.createElement('p'); p.className = 'why'; p.textContent = s.reason; stage.append(p); return; }
    shown = s; on = true; setPlay();
  }
  /** leaving the screen: the scene stops, so it costs nothing behind another */
  function leave() { shown?.pause?.(); on = false; setPlay(); }
  return { open, leave };
}
