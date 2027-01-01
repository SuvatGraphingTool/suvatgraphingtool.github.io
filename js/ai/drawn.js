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
import { flightsOf, readingOf } from '../scene/flight2d.js';
import { defaultSet } from '../scene/set.js';
import { applyEdit } from '../scene/patch.js';
import { solve } from '../scene/ir.js';
import { READER } from './capture.js';
import { esc } from './readout.js';
import { hintScene } from '../kits/held.js';
import * as veil from '../render/veil3d.js';
import { askedIn } from '../scene/units.js';
import { kitFor, calculusFrom } from '../scene/tokit.js';
import { setupFrom } from '../scene/setups.js';
import { solveSketch } from '../scene/sketch.js';

// the app's kits, for a sketch one of them can move (set by createDrawn)
let kitRuns = null, kitOpen = null, kitRead = null;

const SCENE = READER.replace(/\/extract$/, '/scene');
const $ = (id) => document.getElementById(id);

/** the model, through the Worker: the reader's turn in, its reply (as text) out */
async function viaWorker(_prompt, ctx, signal) {
  const res = await fetch(SCENE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ctx, (k, v) => (k === 'look' ? undefined : v)), signal });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) throw new Error(body.message || `The reader said ${res.status}.`);
  return JSON.stringify(body.reply);
}

// a thing thrown, dropped or jumping in or off something moving: the app's own
// pieces lose the vehicle's speed, so these go to the scene engine
const VEHICLE = /\b(car|bus|coach|train|tram|lorry|truck|van|taxi|boat|ship|ferry|yacht|plane|aeroplane|airplane|jet|helicopter|drone|balloon|lift|elevator|skateboard|cart|trolley|bike|bicycle|motorbike|scooter|sledge|sled|escalator|conveyor|truck)s?\b/i;
// (a vehicle with something leaving it, landing in it or falling off it: "a board is thrown off a car")
const LEAVES = /\b(throw|throws|thrown|threw|toss|tossed|lob|lobs|lobbed|drop|drops|dropped|falls?|fell|jumps?|jumped|launch|launched|fires?|fired|shoots?|shot|lets? go|released?|out of|off (the|a|an|its|his|her)|window|roof)\b/i;
export function wantsScene(words) {
  const w = String(words || '');
  // (a vehicle on its own — a car braking, a train accelerating — is the app's own road card, with its graphs)
  return (VEHICLE.test(w) && LEAVES.test(w)) || FLIES.test(w);
}
// (a plane landing or taking off: a glide path and a runway, which only the scene engine has)
const FLIES = /\b(plane|aeroplane|airplane|jet|aircraft|airliner|glider)s?\b[^.?!]*\b(lands?|landing|landed|touch(es|ed)? down|takes? off|taking off|took off|lift(s|ed)? off|approach(es|ing)?)\b|\b(landing|take-?off)\b[^.?!]*\b(plane|aeroplane|airplane|jet|aircraft)\b/i;

/* WHAT IS BEING ASKED NOW. A chat is many messages; the reader is shown the last one
   alone, unless it plainly leans on what came before ("now make it 30 m/s", "same
   but off a bridge", "what if it was thrown up?"). Sent the whole chat, a truck on a
   highway inherited the cliff and the car's 6 m/s of the question before it. */
const FOLLOW = /^\s*(and|also|now|then|what if|what about|how about|same|instead|again|make it|change|but|so|it|its|it's|this|that|try|with|without|if|ok(ay)?,? (now|so|and|make|what|same|then|but))\b/i;
const LEANS = /\b(the same|same (but|again|thing|question)|again|instead|this time|that one|as before)\b/i;
const GREETING = /^(\s*(hi+|hey+|hello+|hiya|yo+|sup|wsp|wassup|what'?s up|wh?at'?s good|how are (you|u)|how r u|good (morning|afternoon|evening)|thanks?( you)?|thx|ty|ok(ay)?|cool|nice|lol|bye|bro|mate|man|suvat)\b[\s,!.?]*)+$/i;
export const isGreeting = (w) => GREETING.test(String(w || ''));
// a change to the scene drawn now: "make the road 3 m wide", "at night", "two lanes", "faster", "on a runway instead"
const EDIT = /\b(make|change|set|put|turn|swap|replace|remove|add|take (away|out)|wider|narrower|longer|shorter|taller|higher|lower|bigger|smaller|faster|slower|heavier|lighter|instead|rather|at night|in the (rain|snow|fog|dark)|lanes?|\d+(\.\d+)?\s*(m|metres?|meters?|km|cm)\s*(wide|long|high|tall|deep|across))\b/i;
export const looksLikeEdit = (w) => !isGreeting(w) && (FOLLOW.test(String(w || '')) || LEANS.test(String(w || '')) || EDIT.test(String(w || '')));
/** the words to read as the question: the last message, and what came before it only when it leans on it */
export function questionFrom(said) {
  const list = (Array.isArray(said) ? said : [said]).map((t) => String(t || '').trim()).filter(Boolean);
  const last = list.at(-1) || '';
  if (list.length < 2 || !(FOLLOW.test(last) || LEANS.test(last))) return last;
  // the question it leans on: the last earlier one that was not small talk
  const before = list.slice(0, -1).filter((t) => !isGreeting(t)).at(-1);
  return before ? `${before}\n${last}` : last;
}

/* what the reader put in that the question does not give, said in words (never a path like course[0].height) */
const KEY_WORDS = { speed: ['speed', 'm/s'], height: ['height', 'm'], length: ['length', 'm'], depth: ['depth', 'm'], angle: ['angle', '°'], mass: ['mass', 'kg'], time: ['time', 's'], accel: ['acceleration', 'm/s²'], distance: ['distance', 'm'], k: ['stiffness', 'N/m'], e: ['coefficient of restitution', ''], mu: ['coefficient of friction', ''], g: ['g', 'm/s²'] };
function sayTaken(scene, path, value) {
  const m = /^(course|things)\[(\d+)\](.*)$/.exec(path || '');
  const key = String(path || '').split('.').pop().replace(/\[\d+\]$/, '');
  const [word, unit] = KEY_WORDS[key] || [key, ''];
  let whose = '';
  if (m) { const o = scene?.[m[1]]?.[+m[2]]; const name = o?.is || o?.piece || o?.id || ''; whose = name ? `the ${name}’s ` : ''; if (/launch/.test(m[3])) whose += 'launch '; }
  const v = Number.isFinite(value) ? +(+value).toPrecision(4) : value;
  return `${whose}${word}, ${v}${unit === '°' ? '°' : unit ? ` ${unit}` : ''}`;
}

const UNIT = { m: ' m', s: ' s', 'm s^-1': M` m s^-1`, 'm s^-2': M` m s^-2`, 'N m^-1': M` N m^-1`, N: ' N', J: ' J', kg: ' kg', '°': '°', '': '' };
// (a tiny or a huge value as a power of ten: a proton's mass is never "0")
const value = (v, u) => {
  if (!Number.isFinite(v)) return esc(String(v ?? ''));
  const a = Math.abs(v);
  if (v !== 0 && (a < 1e-3 || a >= 1e6)) { try { return mathHTML(`${valueSrc(v)}${u && u !== '°' ? ` [${u}]` : u || ''}`); } catch { /* as below */ } }
  return num(+(+v).toPrecision(4), 3, { trim: true }) + (UNIT[u] ?? (u ? (() => { try { return mathHTML(` [${u}]`); } catch { return ` ${esc(u)}`; } })() : ''));
};
// so much times a letter the question gave ("masses m and 2m": T = 6.53m N)
const timesValue = (v, L, u) => {
  const unit = UNIT[u] ?? (u ? (() => { try { return mathHTML(` [${u}]`); } catch { return ` ${esc(u)}`; } })() : '');
  let letter; try { letter = mathHTML(String(L)); } catch { letter = `<i>${esc(L)}</i>`; }
  return `${num(+(+v).toPrecision(4), 3, { trim: true })}${letter}${unit}`;
};
// in the unit the question asks for, the engine's own beside it
const inTheirs = (a, text) => { const w = askedIn(text, a.value, a.unit); return w ? `${value(w.value, w.unit)}</b> (${value(a.value, a.unit)})<b>` : value(a.value, a.unit); };
// when an answer is taken, in words: "as it leaves the ground", "after 3 s"
const WHEN = { lands: 'when it lands', top: 'at the top', highest: 'at the top', end: 'at the end', collision: 'when it hits', bounce: 'as it bounces', stops: 'when it stops', 'lifts off': 'as it leaves the ground', release: 'as it is let go', start: 'at the start', meet: 'when they meet' };
const whenWords = (at) => {
  if (!at) return '';
  if (typeof at === 'string') return WHEN[at] ? `, ${WHEN[at]}` : '';
  if (Number.isFinite(at.time)) return `, after ${+(+at.time).toPrecision(4)} s`;
  if (Number.isFinite(at.distance)) return `, ${+(+at.distance).toPrecision(4)} m along`;
  if (Number.isFinite(at.height)) return at.height <= 0.05 && at.dir === 'up' ? ', as it leaves the ground' : `, at a height of ${+(+at.height).toPrecision(4)} m`;
  return '';
};
const askWords = (a) => {
  // a sketch's ask: its name in words, or its symbol set as maths
  if (a.ask?.sym) { const s = symbolSrc(a.ask.sym); const w = a.ask.q && a.ask.q !== a.ask.sym ? a.ask.q : s ? null : a.ask.sym; return { html: w ? esc(w.charAt(0).toUpperCase() + w.slice(1)) : mathHTML(s) }; }
  const q = a.ask?.q === 'found' ? `${a.ask.path} (found from what was given)` : `${a.ask?.q || ''}${a.ask?.thing ? ` of the ${a.ask.thing}` : ''}${whenWords(a.ask?.at)}`;
  return q.charAt(0).toUpperCase() + q.slice(1);
};

/** can these words be drawn by the scene engine alone: read whole with no model asked, and no kit of the app's to stand on?
    (js/scene/setups.js reads them, js/scene/tokit.js would hand some to a kit) */
export function drawsAlone(words) {
  try {
    if (calculusFrom(words)) return false;
    const s = setupFrom(words); if (!s) return false; if (s.scene) return true;
    const res = solveSketch(s.sketch); return !!res?.ok && !kitFor(res, { text: words, runs: () => true });
  } catch { return false; }
}

/**
 * Read a question into a scene and run it.
 * @returns {Promise<{ ok: true, title, html, scene } | { ok: false, reason }>}
 */
export async function readScene(words, { signal, base, picks } = {}) {
  // a motion given as a formula in t is read from the words themselves, no model asked: the calculus kit,
  // moving, with its graphs — and the chat says what that kit's engine found (js/scene/tokit.js)
  const pre = !base && calculusFrom(words);
  if (pre && kitRead && kitRuns?.(pre.library, pre.boxes)) {
    const r0 = kitRead({ ...pre, summary: '' });
    if (r0?.ok && r0.html) return { ok: true, title: words, html: r0.html, kit: pre, sketch: null, flight: null, result: null, base: null, text: words, invented: [], mine: [] };
  }
  let r;
  try { r = await read(words, (p, ctx) => viaWorker(p, ctx, signal), { repairs: 2, picks, base: base?.scene ? base : undefined }); }
  catch (e) { return { ok: false, reason: String(e?.message || e) }; }
  if (r?.chat) return { ok: false, chat: r.chat };
  if (!r?.ok || !r.result || !(r.reply?.scene || r.reply?.sketch)) return { ok: false, reason: (r?.errors || []).map((e) => e.hint).join(' ') || 'It could not be read.' };
  const text = r.reply.edited && base?.text ? `${base.text}\n${words}`.slice(-1800) : words;
  return present({ restate: r.reply.restate || words, scene: r.reply.scene, result: r.result, invented: r.invented || [], edited: !!r.reply.edited, text });
}

// a value it took, as a button: pressed, it can be changed, and the engine runs the scene again (no AI call)
const UNIT_OF = { 'm/s': 'm s^-1', 'm/s²': 'm s^-2', kg: 'kg', m: 'm', s: 's', '°': '°', N: 'N', 'N/m': 'N m^-1' };
const pill = (f, words) => `<button type="button" class="dr-pill" data-path="${esc(f.path)}" data-value="${esc(String(f.value))}" title="Change it, and it is worked out again">${esc(words)}: <b>${value(+f.value, UNIT_OF[f.unit] ?? f.unit ?? '')}</b></button>`;

/**
 * What a read scene says, and everything the screen needs to draw it. Built from the engine's own result,
 * so a value changed on a pill is drawn again from here with no AI call.
 */
function present({ restate, scene, result: res, invented = [], edited = false, text, changed = null, mine = [] }) {
  const title = restate;
  // what the engine found, then what it took that the question did not give
  const say = (a) => { const w = askWords(a); return typeof w === 'string' ? esc(w) : w.html; };
  const found = (res.answers || []).map((a) => (a.value == null
    ? `<li>${say(a)}: ${esc(a.why || 'not reached')}</li>`
    : `<li>${say(a)}: <b>${a.times ? timesValue(a.value, a.times, a.unit) : inTheirs(a, text || restate)}</b>${a.also?.length ? ` (or ${a.also.map((v) => value(v, a.unit)).join(', ')})` : ''}</li>`)).join('');
  // a sketch says how it was found: each law, in the order it was used
  const how = res.sketch && res.steps?.length ? `<p class="ro-note">Found with ${[...new Set(res.steps.flatMap((s) => String(s.says).split(';  ')))].map((src) => { try { return mathHTML(src); } catch { return esc(src); } }).join(', ')}.</p>` : '';
  // the values it took: those with a place in the scene as pills to change, the rest said in words
  // (the values the student changed stay as pills too, theirs now)
  const fills = res.sketch ? [] : [...mine.map((f) => ({ ...f, word: `${f.word} (yours)` })), ...(res.fills || []).filter((f) => !mine.some((q) => q.path === f.path))];
  const filled = new Set(fills.map((f) => f.text));
  const inv = res.sketch ? [] : invented.filter((x) => Number.isFinite(+x.value) && !fills.some((f) => f.path === x.path));
  const pills = [...fills.map((f) => pill(f, f.word || f.path)), ...inv.map((x) => pill({ path: x.path, value: x.value }, sayTaken(scene, x.path, null).replace(/, $/, '').replace(/, null.*$/, '')))];
  const said = [...(res.assumed || []).filter((a) => !filled.has(a)).map((a) => esc(a)),
    ...(res.sketch ? invented.map((x) => esc(sayTaken(scene, x.path, x.value))) : [])];
  const html = `<p class="ro-eyebrow">${changed ? `Worked out again with ${changed}` : edited ? 'Changed, and drawn again' : `Drawn for your question${', in 3D'}`}</p><h3 class="ro-name">${esc(title)}</h3>`
    + (found ? `<div class="ro-engine" data-ok="true"><ul class="dr-found">${found}</ul></div>` : '') + how
    + (pills.length ? `<div class="dr-took"><p class="dr-took-h">What I took, as the question does not say — press one to change it:</p><div class="dr-pills">${pills.join('')}</div></div>` : '')
    + (said.length ? `<p class="ro-note">${pills.length ? 'Also' : 'What I took, as the question does not say'}: ${said.join('; ')}.</p>` : '');
  // the projectile, for the app's own 2D flight: the one the question asks about, else the first that flies
  let flight = null;
  if (!res.sketch) {
    const fl = flightsOf(res), asked = new Set((res.answers || []).map((a) => a.ask?.thing).filter(Boolean));
    flight = readingOf(fl.find((f) => asked.has(f.id)) || fl[0], { title: '' });
  }
  // what the next follow-up changes: this scene, and the words it was drawn for (an edit keeps the first question's)
  // (with its set written out — the place it was drawn in — so "make the road 3 m wide" has a road to change)
  const next = res.sketch ? null : { text, scene: { ...scene, set: scene.set?.length ? scene.set : defaultSet(scene, text) }, restate: title };
  // a sketch the app has a moving kit for: handed to it (js/scene/tokit.js)
  const kit = res.sketch ? kitFor(res, { text, runs: kitRuns }) : null;
  return { ok: true, title, html, scene, sketch: res.sketch ? res : null, flight, kit: kit && { ...kit, summary: title }, result: res.sketch ? null : res, base: next, edited, invented, text, mine };
}

/**
 * A value on a pill changed: the same scene with it set, run again by the engine — no AI call.
 * @returns the drawn scene as readScene gives it, or { ok: false, reason }
 */
export function rerun(d, path, v) {
  const x = Number(v);
  if (!Number.isFinite(x)) return { ok: false, reason: 'That is not a number.' };
  const ed = applyEdit(d.scene, [{ op: 'set', path, value: x }]);
  if (!ed.ok) return { ok: false, reason: ed.errors.map((e) => e.hint).join(' ') };
  const scene = ed.scene;
  const res = solve(scene);
  if (!res.ok) return { ok: false, reason: (res.errors || []).map((e) => e.hint).join(' ') || 'It does not run with that value.' };
  const was = (d.mine || []).find((q) => q.path === path), f = (d.result?.fills || []).find((q) => q.path === path);
  const word = was?.word || f?.word || sayTaken(d.scene, path, null).replace(/, null.*$/, '');
  const unit = was?.unit ?? f?.unit ?? '';
  const mine = [...(d.mine || []).filter((q) => q.path !== path), { path, value: x, unit, word }];
  // (a value now given is no longer invented)
  return present({ restate: d.title, scene, result: res, invented: (d.invented || []).filter((q) => q.path !== path), text: d.text, mine,
    changed: `${esc(word)} ${value(x, UNIT_OF[unit] ?? unit)}` });
}

/**
 * The screen a drawn scene fills: opened on a scene, with its controls wired once.
 * @param go(step)  the app's own screen switch
 */
export function createDrawn({ go, flight, runs, kit, read: readKit }) {
  kitRuns = runs || null; kitOpen = kit || null; kitRead = readKit || null;
  let shown = null, on = true, opening = 0, last = null, studio = null;
  // the side panel: the same motion in 2D and every graph of it, beside the 3D (js/render/studio.js)
  // two things beside it, each on its own button: the scene in 2D, and the graphs; the panel is open while either is
  const show = { two: true, graphs: true };
  const sideOn = (v) => {
    if (v != null) show.two = show.graphs = !!v;
    const side = $('dr-side'); side.dataset.two = show.two ? 'on' : 'off'; side.dataset.graphs = show.graphs ? 'on' : 'off';
    $('dr-2d-btn').setAttribute('aria-pressed', String(show.two)); $('dr-graphs-btn').setAttribute('aria-pressed', String(show.graphs));
    $('dr-body').dataset.side = show.two || show.graphs ? 'on' : 'off';
    window.dispatchEvent(new Event('resize'));
  };
  $('dr-2d-btn').addEventListener('click', () => { show.two = !show.two; sideOn(); });
  $('dr-graphs-btn').addEventListener('click', () => { show.graphs = !show.graphs; sideOn(); });
  // THE SAME PROJECTILE IN 2D: the app's own flight, with its resolve and its graphs (js/scene/flight2d.js)
  $('dr-2d').addEventListener('click', () => {
    if (!last) return;
    shown?.pause?.(); on = false; setPlay();
    if (last.back2d) last.back2d(); else if (last.flight) flight?.(last.flight);
  });
  const setPlay = () => { $('dr-play').textContent = on ? 'Pause' : 'Play'; };
  $('dr-back').addEventListener('click', () => { shown?.pause?.(); go('chat'); });
  $('dr-play').addEventListener('click', () => { on = !on; on ? shown?.play?.() : shown?.pause?.(); setPlay(); });
  $('dr-again').addEventListener('click', () => { shown?.seek?.(0); shown?.play?.(); on = true; setPlay(); });
  $('dr-view').addEventListener('click', () => shown?.resetView?.());
  /** open a scene read by readScene: the veil goes up at once, and stays up while its files come; one that cannot come says so */
  async function open(d) {
    hintScene();
    const work = draw(d), stage = $('dr-stage'); veil.label(d.title || ''); veil.hold(work, stage);
    try { return await work; } catch (e) {
      console.error('drawing a scene', e); if (last !== d) return;
      const p = document.createElement('p'), b = document.createElement('button'); p.className = 'why'; p.textContent = 'That did not load. Check the connection and try again. '; b.type = 'button'; b.className = 'btn'; b.textContent = 'Try again'; b.addEventListener('click', () => open(d)); p.append(b); stage.replaceChildren(p);
    }
  }
  async function draw(d) {
    const my = ++opening;
    shown?.destroy?.(); shown = null; studio?.destroy(); studio = null;
    $('dr-2d-btn').hidden = $('dr-graphs-btn').hidden = true; sideOn(false);
    const stage = $('dr-stage');
    stage.replaceChildren();
    $('dr-title').textContent = d.title || '';
    last = d;
    $('dr-2d').hidden = !(d.back2d || (d.flight && flight));
    go('drawn');
    // a sketch on its own stage; a course scene in 3D (three.js and the sets loaded only now, the first time one is asked for)
    let s;
    // (a pulley, a collision, a car at full power: the app's own kit, moving, in 3D — the sketch where that cannot be)
    if (d.kit) {
      // (what it is joined to what is drawn as what the question calls it: js/scene/cast.js)
      const cast = d.kit.masses ? await import('../render/castart.js').then((A) => A.castArt(d.text, d.kit.masses)).catch(() => null) : null;
      if (my !== opening) return;
      if (kitOpen?.({ ...d.kit, cast })) return;
    }
    if (d.sketch) {
      // (stood up in 3D, with the sketch itself beside it as the 2D; the sketch alone where 3D cannot be)
      const [{ openSketch }, { openScene }] = await Promise.all([import('../render/sketch2d.js'), import('../render/scene3d.js')]);
      s = await openScene({ sketch: d.sketch, title: d.title, text: d.text }, stage).catch((e) => { console.error('sketch in 3D', e); return null; });
      if (my !== opening) { s?.destroy?.(); return; }
      if (s?.ok) {
        const side = $('dr-side'), box = document.createElement('div'); box.className = 'st-sketch'; side.replaceChildren(box);
        $('dr-2d-btn').hidden = false; show.two = true; show.graphs = false; sideOn();
        // (the same stage, side on; the plain sketch where a stage has none)
        const flat = s.side?.(box) || openSketch(d.sketch, box, { title: d.title });
        studio = { setTime() {}, destroy() { flat.destroy?.(); box.remove(); } };
      } else { stage.replaceChildren(); s = openSketch(d.sketch, stage, { title: d.title }); }
    }
    else {
      const { openScene } = await import('../render/scene3d.js');
      s = await openScene({ scene: d.scene, title: d.title }, stage, { onTime: (t) => studio?.setTime(t) });
      // the studio, on the scene the 3D solved: its projectile in 2D, its graphs
      if (s?.ok && my === opening) {
        const [{ createStudio }, M, { solve }] = await Promise.all([import('../render/studio.js'), import('../scene/motion.js'), import('../scene/ir.js')]);
        // (the engine's own run of the scene: the reader's, or run again — the same numbers either way)
        let res = d.result;
        if (!res?.run) { try { res = solve(d.scene); } catch { res = null; } }
        const list = res?.ok ? M.movers(res) : [], main = list[0];
        const m = main && M.motionOf(res, main.id);
        if (m && my === opening) {
          const others = list.slice(1).map((o) => M.motionOf(res, o.id)).filter(Boolean);
          studio = createStudio($('dr-side'), m, { name: main.is, others, surfaces: res.compiled?.world?.surfaces || [], res: { ...res, words: d.text || '', scene: { ...(res.scene || d.scene), set: (res.scene || d.scene)?.set?.length ? (res.scene || d.scene).set : d.base?.scene?.set || defaultSet(d.scene, d.text || '') } }, seek: (t) => { s.pause(); s.seek(t); on = false; setPlay(); } });
          $('dr-2d-btn').hidden = $('dr-graphs-btn').hidden = false; sideOn(true);
        }
      }
    }
    if (my !== opening) { s?.destroy?.(); return; }
    if (!s.ok) { const p = document.createElement('p'); p.className = 'why'; p.textContent = s.reason; stage.append(p); return; }
    shown = s; on = true; setPlay();
  }
  /** leaving the screen: the scene stops, so it costs nothing behind another */
  function leave() { shown?.pause?.(); on = false; setPlay(); }
  /** back to the scene last drawn, as it was */
  function resume() { if (!last) return false; go('drawn'); shown?.play?.(); on = true; setPlay(); return true; }
  return { open, leave, resume };
}
