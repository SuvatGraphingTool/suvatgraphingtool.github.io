// board.js — the whiteboard: describe any motion, and a board is built for it.
//
// A board in the sense of Miro: an endless dotted canvas you pan and zoom,
// with frames on it you can drag about. Each description the student sends
// becomes one more cluster of frames, laid out below the last, and the view
// flies to it. The frames are the app's own ready-made pieces, not drawings:
//
//   scene    the stage — js/render/scene.js, the road, the plate, or the
//            parachute's own sky (js/render/drop.js) — playing on a clock
//   graph-*  the displacement, velocity and acceleration graphs the stage
//            draws (js/render/graphs.js), sharing that clock
//   given    the values read from the description, every one editable
//   answers  what the engine worked out from them
//   working  the engine's own worked solution
//   notes    sticky notes the model wrote: assumptions, the idea, a hint
//
// THE MODEL LAYS OUT; THE ENGINE CALCULATES. The reader (board mode) says
// which situation it is, what was given and which frames to put up; every
// number on the board comes from js/core/ through js/board/blueprint.js.
// Change a value on the given sticky and the cluster is solved again, here,
// in the time it takes to type — no second request to the model.
//
// IT TALKS (29 Dec). Not every message is a build: a hello, a thank-you or a
// question is answered in words (js/board/talk.js sorts them, and answers the
// small talk itself, with no call to the reader). Suvat's replies run as
// subtitles just above the box, the whole chat is a click away, and the box
// can be spoken into and the replies read aloud (js/board/voice.js, the
// browser's own free speech). Only a motion draws a box, and a click on its
// stage enlarges it into the real scenario, on the app's own stage.

import { solveBoard } from './blueprint.js';
import { givenHTML, answersHTML, workingHTML, noteHTML } from './frames.js';
import { createInk } from './ink.js';
import { intent, settle, builtReply, own } from './talk.js';
import { listen, speak, hush, isSpeaking, canListen, canSpeak } from './voice.js';
import { readText, READER } from '../ai/capture.js';
import { t } from '../i18n.js';
import { esc, inertHTML } from '../ai/readout.js';
import * as scene from '../render/scene.js';
import * as exhibit from '../render/exhibit.js';
import * as roadStage from '../render/road.js';
import { descentPanes } from '../render/drop.js';
import { drawGraph, graphSpecs } from '../render/graphs.js';
import { palette, fmt, clamp } from '../render/util.js';
import { M } from '../notation.js';

const $ = (id) => document.getElementById(id);
const RATE = 0.75;                       // the stage's own playback speed
const GAP = 24, PAD = 28, HEAD = 64;     // between frames, inside a cluster, its title
const Z_MIN = 0.2, Z_MAX = 2.5;
const HISTORY_MAX = 6;
/* KEPT IN THIS BROWSER, AND NOWHERE ELSE. What is saved is what the board
   was built FROM — each cluster's blueprint, the values changed on it, and
   where its frames were dragged — never anything the engine worked out. A
   reload solves every cluster again, so a saved board can never disagree
   with the engine that draws it (rule 4). */
const STORE = 'suvat-board-v1';
const KEEP = 24;                         // the newest clusters, and no more
const SHOW = { path: true, velocity: true, apex: true, range: true, grid: false, ruler: true,
               components: true, ticks: false, acceleration: false };

/* What each frame is called and how big it starts. Heights of the HTML ones
   are measured once they are in the page. */
const SPEC = {
  scene:     { title: 'The motion',          w: 720, h: 430 },
  given:     { title: 'Given',               w: 380 },
  answers:   { title: 'The engine works out', w: 380 },
  // The graph names itself on the canvas, so its frame is just a handle.
  'graph-s': { title: 'Graph', say: 'Displacement against time', w: 440, h: 280, canvas: 'g-s' },
  'graph-v': { title: 'Graph', say: 'Velocity against time',     w: 440, h: 280, canvas: 'g-v' },
  'graph-a': { title: 'Graph', say: 'Acceleration against time', w: 440, h: 280, canvas: 'g-a' },
  working:   { title: 'Worked solution',     w: 600 },
  note:      { title: 'Note',                w: 250 },
};
/* The rows a cluster is packed in: the picture with what was given and what
   came out, then the graphs, then the working and the notes. */
const ROWS = [['scene', 'given', 'answers'], ['graph-s', 'graph-v', 'graph-a'], ['working', 'notes']];

/**
 * @param o.open(x)  put this reading on the main stage, as Ask Suvat's
 *                   "Show me the flight" does
 */
/* THE 3D SCENE, WHEN THERE IS ONE. A box clicked on the board opens its
   motion as a scene. Until js/render/ offers a 3D one, that is the app's own
   stage (the `open` callback). Once it does, whoever wires it (js/app.js)
   hands it over here:

     setSceneOpener((reading, { object, scenario, container }) => cleanup)

   reading    the flat reading, with the student's edits on the board put in
   object     the engine's answer for it (js/board/blueprint.js solveObject):
              its trajectory, its solved values — every number already worked
   container  a full-screen element to draw the scene in
   cleanup    optional: a function (or a promise of one) called when the
              student goes back to the board

   If the opener throws or rejects, the board falls back to the app's stage. */
let sceneOpener = null;
export function setSceneOpener(fn) { sceneOpener = typeof fn === 'function' ? fn : null; }

/** Where the board is kept: this browser, unless it is given a store of its own (js/board/boards.js). */
const LOCAL = {
  get() { try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch { return null; } },
  set(v) { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch { /* storage shut */ } },
};

/**
 * @param o.open(x)    a frame's "Open on the stage": the box enlarged into its scenario
 * @param o.back()     the way back to the board from there
 * @param o.store      { board: {get,set}, ink: {get,set} } — where this board is kept
 * @param o.changed()  told after every change is kept, so the account can hear
 */
export function createBoard({ open, back = null, store = null, changed = null } = {}) {
  const vp = $('bd-vp'), world = $('bd-world');
  const form = $('bd-form'), text = $('bd-text'), send = $('bd-send');
  const cam = { x: 0, y: 0, z: 1 };
  const keep = store?.board || LOCAL;
  // the student's own drawing, on the same camera (js/board/ink.js)
  const ink = createInk({ vp, cam, store: store?.ink, changed });
  let fly = null;                        // the camera's way to a cluster, while it goes
  const clusters = [];
  const history = [];
  let busy = null, active = false, last = 0, raf = 0;

  /* ── the camera ──────────────────────────────────────────────────────── */
  /* THE CANVASES ARE DRAWN AT THE SIZE THEY ARE SEEN. Each one sizes its
     backing store from its box on screen (fitCanvas in js/render/util.js),
     which is the zoomed box — so a zoom repaints them rather than stretching
     pixels, the lines stay sharp, and every label is still drawn at its own
     size in screen pixels, which is what the 13 px floor measures. */
  let paintedZ = 1;
  function place() {
    // whatever else goes wrong, the board stays on the screen
    if (![cam.x, cam.y, cam.z].every(Number.isFinite)) { Object.assign(cam, { x: 0, y: 0, z: 1 }); fly = null; }
    if (Math.abs(cam.z - paintedZ) > 1e-4) { paintedZ = cam.z; for (const c of clusters) c.dirty = true; wake(); }
    world.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.z})`;
    const s = 24 * cam.z;
    vp.style.backgroundSize = `${s}px ${s}px`;
    vp.style.backgroundPosition = `${cam.x}px ${cam.y}px`;
    $('bd-zoom').textContent = `${Math.round(cam.z * 100)}%`;
    ink.render();
  }
  function zoomAt(k, px, py) {
    const z = clamp(cam.z * k, Z_MIN, Z_MAX);
    cam.x = px - ((px - cam.x) / cam.z) * z;
    cam.y = py - ((py - cam.y) / cam.z) * z;
    cam.z = z; fly = null; place();
  }
  /* A cluster is framed by its width, top first, at its own size where it
     fits — never blown up past 100%, and never shrunk to fit its height, so
     the text on it opens at the size it was set (rule 3). Pan down for the
     rest, as on any board. */
  function frameOn(box, { now = false } = {}) {
    const r = vp.getBoundingClientRect();
    const z = clamp(Math.min(1, (r.width - 32) / box.w), Z_MIN, 1);
    const want = { z, x: (r.width - box.w * z) / 2 - box.x * z, y: 68 - box.y * z };   // under the view tools
    if (![want.x, want.y, want.z].every(Number.isFinite)) return;
    if (now) { Object.assign(cam, want); fly = null; place(); } else fly = want;
    wake();
  }
  function fitAll() {
    if (!clusters.length) { Object.assign(cam, { x: 0, y: 0, z: 1 }); place(); return; }
    const xs = clusters.map((c) => c.x), ys = clusters.map((c) => c.y);
    const x0 = Math.min(...xs), y0 = Math.min(...ys);
    const x1 = Math.max(...clusters.map((c) => c.x + c.w)), y1 = Math.max(...clusters.map((c) => c.y + c.h));
    const r = vp.getBoundingClientRect();
    const z = clamp(Math.min(1, (r.width - 48) / (x1 - x0), (r.height - 150) / (y1 - y0)), Z_MIN, 1);
    fly = { z, x: (r.width - (x1 - x0) * z) / 2 - x0 * z, y: 24 - y0 * z };
    if (![fly.x, fly.y, fly.z].every(Number.isFinite)) fly = null;
    wake();
  }

  /* Dragging the empty board pans it; the wheel pans too, and pinching —
     or the wheel with Ctrl — zooms where the pointer is. */
  let drag = null;
  const touches = new Map();           // two fingers on the board are a pinch
  let pinch = null;
  const spread = () => { const [a, b] = [...touches.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  vp.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2) {
        if (drag?.el) drag.el.dataset.drag = 'false';
        drag = null; pinch = spread(); fly = null; return;
      }
    }
    if (e.button !== 0 && e.button !== 1) return;
    const head = e.target.closest('.bd-ch');
    if (head) {
      const el = head.closest('.bd-frame, .bd-cluster');
      const item = el.classList.contains('bd-cluster') ? clusterOf(el) : frameOf(el);
      if (!item) return;
      drag = { kind: 'move', item, el, sx: e.clientX, sy: e.clientY, x0: item.x, y0: item.y };
      el.dataset.drag = 'true';
      bringToFront(el);
    } else if (e.target === vp || e.target === world || e.target.classList.contains('bd-cluster')
               || e.button === 1) {
      drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, x0: cam.x, y0: cam.y };
      vp.dataset.pan = 'true';
    } else return;
    fly = null;
    vp.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  vp.addEventListener('pointermove', (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && touches.size === 2) {
      const now = spread(), r = vp.getBoundingClientRect();
      cam.x += now.x - pinch.x; cam.y += now.y - pinch.y;
      zoomAt(now.d / (pinch.d || 1), now.x - r.left, now.y - r.top);
      pinch = now; return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (drag.kind === 'pan') { cam.x = drag.x0 + dx; cam.y = drag.y0 + dy; place(); return; }
    drag.item.x = drag.x0 + dx / cam.z; drag.item.y = drag.y0 + dy / cam.z;
    drag.el.style.left = `${drag.item.x}px`; drag.el.style.top = `${drag.item.y}px`;
  });
  const end = (e) => {
    touches.delete(e.pointerId);
    if (touches.size < 2) pinch = null;
    if (drag?.el) drag.el.dataset.drag = 'false';
    if (drag) save();
    drag = null; vp.dataset.pan = 'false';
  };
  vp.addEventListener('pointerup', end);
  vp.addEventListener('pointercancel', end);
  vp.addEventListener('wheel', (e) => {
    // A frame that scrolls (a long worked solution) keeps its own wheel.
    const scroller = e.target.closest('.bd-fb');
    if (scroller && !e.ctrlKey && scroller.scrollHeight > scroller.clientHeight + 1) return;
    e.preventDefault();
    const r = vp.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
    else { cam.x -= e.deltaX; cam.y -= e.deltaY; fly = null; place(); }
    save();
  }, { passive: false });

  $('bd-in').addEventListener('click', () => { const r = vp.getBoundingClientRect(); zoomAt(1.2, r.width / 2, r.height / 2); });
  $('bd-out').addEventListener('click', () => { const r = vp.getBoundingClientRect(); zoomAt(1 / 1.2, r.width / 2, r.height / 2); });
  $('bd-zoom').addEventListener('click', () => { const r = vp.getBoundingClientRect(); zoomAt(1 / cam.z, r.width / 2, r.height / 2); });
  $('bd-fit').addEventListener('click', () => { fitAll(); save(); });
  for (const id of ['bd-in', 'bd-out', 'bd-zoom']) $(id).addEventListener('click', save);
  $('bd-clear').addEventListener('click', () => {
    if (!clusters.length) return;
    empty();
    save();
  });
  /** Nothing on the board, and the view back at the start. */
  function empty() {
    for (const c of clusters) c.el.remove();
    clusters.length = 0; history.length = 0;
    $('bd-empty').hidden = false;
    Object.assign(cam, { x: 0, y: 0, z: 1 }); place();
  }

  let top = 10;
  const bringToFront = (el) => { el.style.zIndex = String(++top); };
  const clusterOf = (el) => clusters.find((c) => c.el === el);
  const frameOf = (el) => { for (const c of clusters) { const f = c.frames.find((x) => x.el === el); if (f) return f; } return null; };

  /* ── a card ─────────────────────────────────────────────────────────── */
  /* ONE CARD PER MOTION (29 Dec: the board "looks very bad… doesn't have a
     taste to it"). It used to be eight loose boxes, which on a laptop
     stacked into one long column. Now each motion is one composed card:

       header   what kind of motion it is, its name, the sentence it was read as
       hero     the stage itself, playing — click it to open the full scenario
       stats    the engine's answers, as a calm row of figures
       tabs     Values · Graphs · Working · Notes, one at a time

     The pieces inside are the same frames as before — the engine's answers,
     the editable values, the graphs on one clock — only laid out with care.
     The card moves by its header; nothing inside it is dragged about. */
  const PANELS = [['given', 'Values'], ['graphs', 'Graphs'], ['working', 'Working'], ['notes', 'Notes']];
  const panelOf = (kind) => (kind === 'given' ? 'given' : kind.startsWith('graph') ? 'graphs' : kind === 'working' ? 'working' : kind === 'note' ? 'notes' : null);
  /** How wide a card is: room for the drawing rail on the left, and never so wide the text spreads thin. */
  function cardW() {
    const vw = vp.getBoundingClientRect().width || Math.max(320, (document.documentElement.clientWidth || 1024) - 240);
    return Math.round(clamp(vw - 2 * 76, 320, 1000));
  }

  function nextSpot() {
    if (!clusters.length) return { x: 0, y: 0 };
    const lowest = clusters.reduce((a, c) => (c.y + c.h > a.y + a.h ? c : a));
    return { x: lowest.x, y: lowest.y + lowest.h + 72 };
  }

  /** A card with nothing in it yet: its words, and the shapes of what is coming. */
  function sketch(words, at = nextSpot()) {
    const el = document.createElement('section');
    el.className = 'bd-cluster';
    el.dataset.state = 'building';
    el.style.left = `${at.x}px`; el.style.top = `${at.y}px`;
    el.innerHTML = `<header class="bd-ch"><span class="bd-ce"></span><span class="bd-ct">${esc(t('Building the board…'))}</span>
        <span class="bd-cq">${esc(words)}</span></header>
      <div class="bd-ghosts" aria-hidden="true"><i class="g-hero"></i><i></i><i></i><i></i></div>`;
    world.append(el);
    const w = cardW();
    const c = { el, x: at.x, y: at.y, w, h: 0, frames: [], board: null, bp: null,
                edits: [], t: 0, playing: false, dirty: true, tab: null };
    el.style.width = `${w}px`;
    clusters.push(c);
    measure(c);
    $('bd-empty').hidden = true;
    if (!sketch.quiet) frameOn(c);
    return c;
  }
  /** A card's size, as it stands: what the camera frames and the next card goes under. */
  function measure(c) {
    c.w = c.el.offsetWidth || c.w; c.h = c.el.offsetHeight || c.h || 600;
  }
  const sized = typeof ResizeObserver === 'function'
    ? new ResizeObserver((es) => { for (const e of es) { const c = clusterOf(e.target); if (c) measure(c); } }) : null;

  /** A box sketched for a motion that turned out to be talk: gone, and the view back where it was. */
  function unsketch(c) {
    sized?.unobserve(c.el);
    c.el.remove();
    const i = clusters.indexOf(c);
    if (i >= 0) clusters.splice(i, 1);
    if (!clusters.length) { $('bd-empty').hidden = false; Object.assign(cam, { x: 0, y: 0, z: 1 }); fly = null; place(); }
    else frameOn(clusters.at(-1));
  }

  /** The model's blueprint, solved and composed as a card. */
  function build(c, bp, kept = null) {
    c.bp = bp;
    c.edits = kept?.edits || bp.objects.map(() => ({ given: {}, descent: {} }));
    c.board = solveBoard(bp, c.edits);
    c.el.dataset.state = 'built';
    c.el.querySelector('.bd-ghosts')?.remove();
    c.el.querySelector('.bd-ct').textContent = bp.title;
    c.el.querySelector('.bd-cq').innerHTML = esc(bp.summary);

    // One stage per object — except that a second launch beside the first
    // is flown on the FIRST stage, as the app's own second objects are, so
    // the two can be compared at one scale on one clock.
    const objs = c.board.objects;
    c.merge = objs.length > 1 && isLaunch(objs[0]) && isLaunch(objs[1]) && !objs[0].second ? 1 : -1;
    c.el.dataset.many = String(objs.length > 1);
    const named = objs.find((o) => o.scenario)?.scenario;
    c.el.querySelector('.bd-ce').textContent = named ? named.name : '';

    const want = new Set(bp.frames);
    const list = [];
    objs.forEach((o, i) => {
      const tag = objs.length > 1 ? ` · ${o.label}` : '';
      if (want.has('scene') && i !== c.merge) list.push(frame(c, 'scene', i, tag));
      list.push(frame(c, 'given', i, tag));
      list.push(frame(c, 'answers', i, tag));
      for (const g of ['graph-s', 'graph-v', 'graph-a']) if (want.has(g)) list.push(frame(c, g, i, tag));
      if (want.has('working')) list.push(frame(c, 'working', i, tag));
    });
    if (want.has('notes')) bp.notes.forEach((n, j) => list.push(frame(c, 'note', 0, '', n, j)));
    c.frames = list;

    // the card's body: the stage, the figures, and the tabs over the rest
    const body = document.createElement('div');
    body.className = 'bd-cbody';
    const hero = document.createElement('div'); hero.className = 'bd-hero';
    const stats = document.createElement('div'); stats.className = 'bd-stats';
    const tabs = document.createElement('div'); tabs.className = 'bd-tabs'; tabs.setAttribute('role', 'tablist');
    const panels = document.createElement('div'); panels.className = 'bd-panels';
    const has = new Set(list.map((f) => panelOf(f.kind)).filter(Boolean));
    for (const [id, label] of PANELS) {
      if (!has.has(id)) continue;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bd-tab'; b.dataset.tab = id; b.setAttribute('role', 'tab');
      b.textContent = t(label);
      tabs.append(b);
      const p = document.createElement('div');
      p.className = `bd-panel bd-panel-${id}`; p.dataset.panel = id; p.setAttribute('role', 'tabpanel');
      panels.append(p);
    }
    for (const f of list) {
      if (f.kind === 'scene') hero.append(f.el);
      else if (f.kind === 'answers') stats.append(f.el);
      else panels.querySelector(`[data-panel="${panelOf(f.kind)}"]`)?.append(f.el);
    }
    body.append(hero, stats, tabs, panels);
    c.el.append(body);
    tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { showTab(c, b.dataset.tab); save(); } });
    showTab(c, has.has(kept?.tab) ? kept.tab : has.has('graphs') ? 'graphs' : 'given');

    fill(c);
    layout(c);
    sized?.observe(c.el);
    if (kept) { c.t = 0; c.playing = false; return; }
    // The pieces arrive one after another, which is what makes it read as
    // being built rather than as a page that loaded.
    [hero, stats, tabs, panels].forEach((el, j) => { el.style.animationDelay = `${j * 70}ms`; el.dataset.in = 'true'; });
    c.playing = objs.some((o) => o.ok);
    c.t = 0;
    frameOn(c);
    save();
  }
  const isLaunch = (o) => o.ok && o.scenario && !o.scenario.road && !o.scenario.descent;

  /** One tab of a card on show: the others hidden, and its graphs drawn now they have a size. */
  function showTab(c, id) {
    c.tab = id;
    for (const b of c.el.querySelectorAll('.bd-tab')) b.setAttribute('aria-selected', String(b.dataset.tab === id));
    for (const p of c.el.querySelectorAll('.bd-panel')) p.hidden = p.dataset.panel !== id;
    measure(c);
    c.dirty = true; wake();
  }

  function frame(c, kind, obj, tag = '', note = '', j = 0) {
    const s = SPEC[kind];
    const el = document.createElement('article');
    el.className = `bd-frame bd-${kind.startsWith('graph') ? 'graph' : kind}`;
    el.dataset.kind = kind;
    // (a stage that flies two objects together is the motion, not one of them)
    const title = kind === 'note' ? (['Assumption', 'The idea', 'A hint', 'Note'][j] || 'Note')
      : kind === 'scene' && c.merge > 0 ? s.title
        : kind.startsWith('graph') && tag ? tag.slice(3) : s.title + tag;
    let body = '';
    if (kind === 'scene') {
      body = `<div class="bd-stage"><canvas aria-label="The motion, animated"></canvas>
          <p class="bd-stage-need" hidden></p>
          <button type="button" class="bd-expand" title="${esc(t('Open the scenario'))}">${EXPAND}<span>${esc(t('Open the scenario'))}</span></button></div>
        <div class="bd-bar">
          <button type="button" class="bd-play" aria-label="Play">${PLAY}</button>
          <input type="range" class="bd-scrub" min="0" max="1" step="0.001" value="0" aria-label="Time">
          <span class="bd-t"></span>
        </div>`;
    } else if (kind.startsWith('graph')) {
      body = `<canvas aria-label="${esc(s.say)}"></canvas>`;
    } else if (kind === 'note') body = noteHTML(note);
    el.innerHTML = `<header class="bd-fh"><h3>${esc(title)}</h3></header><div class="bd-fb">${body}</div>`;
    const f = { el, kind, obj, x: 0, y: 0, w: s.w, h: s.h || 0, cluster: c };
    if (kind === 'scene') wireScene(c, f);
    if (kind.startsWith('graph')) wireGraph(c, f);
    if (kind === 'given') wireGiven(c, f);
    return f;
  }

  /** The frames' contents, from the engine's answer for this card. */
  function fill(c) {
    for (const f of c.frames) {
      const o = c.board.objects[f.obj];
      const body = f.el.querySelector('.bd-fb');
      if (f.kind === 'given' && !f.el.contains(document.activeElement)) body.innerHTML = givenHTML(o, f.obj, editedKeys(c, f.obj));
      if (f.kind === 'answers') body.innerHTML = answersHTML(o);
      if (f.kind === 'working') body.innerHTML = workingHTML(o);
      if (f.kind === 'scene') {
        const need = f.el.querySelector('.bd-stage-need');
        need.hidden = o.ok;
        if (!o.ok) need.innerHTML = esc(o.reason || '');
        f.el.querySelector('.bd-expand').hidden = !o.ok;
        f.el.dataset.runs = String(!!o.ok);
      }
    }
    c.dirty = true;
  }
  const editedKeys = (c, i) => new Set([...Object.keys(c.edits[i].given), ...Object.keys(c.edits[i].descent),
                                         ...(c.edits[i].theta !== undefined ? ['theta'] : []),
                                         ...(c.edits[i].h !== undefined ? ['h'] : [])]);

  /* The card is as wide as the screen allows, up to a comfortable measure,
     so a laptop opens on it at 100% and its text at the size it was set
     (rule 3). The stage takes a cinema shape inside it. */
  function layout(c) {
    const W = cardW();
    c.el.style.width = `${W}px`;
    c.el.style.height = '';
    const stageH = Math.round(clamp(W * 0.5, 260, 470));
    for (const f of c.frames) if (f.kind === 'scene') { f.h = stageH; f.el.querySelector('.bd-stage').style.height = `${stageH}px`; }
    measure(c);
  }

  /* ── what each frame does ───────────────────────────────────────────── */
  function wireScene(c, f) {
    f.cam = scene.createCamera();
    const play = f.el.querySelector('.bd-play'), scrub = f.el.querySelector('.bd-scrub');
    play.addEventListener('click', () => {
      if (!c.playing && c.t >= c.board.tMax - 1e-6) c.t = 0;
      c.playing = !c.playing; wake();
    });
    scrub.addEventListener('input', () => { c.playing = false; c.t = Number(scrub.value) * c.board.tMax; c.dirty = true; wake(); });
    // THE BOX ENLARGES INTO THE SCENARIO: a click on the stage, its Open
    // button, or "Open on the stage" — the real scenario, on the app's stage.
    f.el.querySelector('.bd-expand').addEventListener('click', () => enlarge(c, f));
    f.el.querySelector('.bd-stage canvas').addEventListener('click', () => enlarge(c, f));
  }
  function wireGraph(c, f) {
    // A press on a graph puts the clock at that instant, on every frame.
    const cv = f.el.querySelector('canvas');
    const at = (e) => {
      const r = cv.getBoundingClientRect();
      const k = clamp((e.clientX - r.left - 52) / (r.width - 68), 0, 1);   // the graph's own margins
      c.playing = false; c.t = k * c.board.tMax; c.dirty = true; wake();
    };
    cv.addEventListener('pointerdown', (e) => { e.stopPropagation(); at(e); cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => { if (e.buttons) at(e); });
  }
  function wireGiven(c, f) {
    let timer = 0;
    f.el.addEventListener('input', (e) => {
      const inp = e.target.closest('input[data-k]');
      if (!inp) return;
      clearTimeout(timer);
      timer = setTimeout(() => change(c, Number(inp.dataset.obj), inp.dataset.k, inp.value), 220);
    });
    f.el.addEventListener('focusout', () => setTimeout(() => { if (!f.el.contains(document.activeElement)) fill(c); }, 0));
  }

  /** A value changed on the board: solved again, here, by the engine. */
  function change(c, i, k, raw) {
    const s = String(raw).trim().replace(/[−–]/g, '-');
    const v = s === '' ? null : Number(s);
    if (v !== null && !isFinite(v)) return;
    const e = c.edits[i];
    if (k === 'theta' || k === 'h') e[k] = v;
    else if (['tOpen', 'aChute', 'vTerm'].includes(k)) { if (v === null) delete e.descent[k]; else e.descent[k] = v; }
    else e.given[k] = v;
    c.board = solveBoard(c.bp, c.edits);
    for (const f of c.frames) if (f.kind === 'scene') f.cam.fit = true;
    c.t = Math.min(c.t, c.board.tMax);
    fill(c);
    // The given sticky is redrawn too — what is tagged "changed" — but not
    // the box being typed in, which keeps its caret.
    for (const f of c.frames) {
      if (f.kind !== 'given') continue;
      for (const inp of f.el.querySelectorAll('input[data-k]')) {
        const how = inp.parentElement.querySelector('.bd-how');
        if (Number(inp.dataset.obj) === i && inp.dataset.k === k) { how.dataset.how = 'yours'; how.textContent = 'changed'; }
      }
    }
    wake();
    save();
  }

  /** The reading this object started as, with the board's edits put back in. */
  function readingWithEdits(c, i) {
    const x = { ...c.bp.objects[i].x }, e = c.edits[i];
    const KEY = { g: c.board.objects[i].scenario?.road ? 'a' : 'g' };
    for (const [k, v] of Object.entries(e.given)) {
      const key = KEY[k] || k;
      if (v == null) delete x[key]; else x[key] = v;
    }
    if (e.theta !== undefined) {
      delete x.ratioFn; delete x.ratioNum; delete x.ratioDen;
      if (e.theta == null) delete x.angleDegrees;
      else { x.angleDegrees = Math.abs(e.theta); x.belowHorizontal = e.theta < 0; }
    }
    if (e.h !== undefined) { if (e.h == null) delete x.h; else x.h = e.h; }
    for (const [k, v] of Object.entries(e.descent)) x[k] = v;
    return x;
  }

  /* ── the clock, and the drawing ─────────────────────────────────────── */
  function wake() { if (active && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0;
    if (!active) return;
    // NEVER BACKWARDS. A frame's timestamp can be older than the clock read when it was
    // asked for, by seconds after the page has been idle, and e to the power of a large
    // positive number sent the camera to infinity and the zoom to "NaN%".
    const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
    let more = false;
    if (fly) {
      const k = 1 - Math.exp(-dt * 9);
      cam.x += (fly.x - cam.x) * k; cam.y += (fly.y - cam.y) * k; cam.z += (fly.z - cam.z) * k;
      if (Math.abs(fly.x - cam.x) + Math.abs(fly.y - cam.y) < 0.5 && Math.abs(fly.z - cam.z) < 0.002) {
        Object.assign(cam, fly); fly = null;
      }
      place(); more = true;
    }
    for (const c of clusters) {
      if (!c.board) continue;
      if (c.playing) {
        c.t += dt * RATE;
        if (c.t >= c.board.tMax) { c.t = c.board.tMax; c.playing = false; }
        c.dirty = true;
      }
      if (c.dirty && visible(c)) { paint(c); c.dirty = false; }
      if (c.playing) more = true;
    }
    if (more) raf = requestAnimationFrame(tick);
  }
  function visible(c) {
    const r = vp.getBoundingClientRect();
    const x0 = cam.x + c.x * cam.z, y0 = cam.y + c.y * cam.z;
    return x0 < r.width && y0 < r.height && x0 + c.w * cam.z > 0 && y0 + c.h * cam.z > 0;
  }

  function paint(c) {
    const P = palette();
    const objs = c.board.objects;
    for (const f of c.frames) {
      const o = objs[f.obj];
      if (f.kind === 'scene') paintScene(c, f, o);
      else if (f.kind.startsWith('graph')) {
        if (!f.el.offsetParent) continue;     // on a tab not shown: drawn when it is
        const cv = f.el.querySelector('canvas');
        if (!o.ok) { drawEmpty(cv); continue; }
        const t = Math.min(c.t, o.traj.tMax);
        if (o.scenario.descent) {
          // The parachute draws its own three graphs: one line per phase,
          // with the phase boundaries named. They are the panes of its window.
          const id = { 'graph-s': 'st', 'graph-v': 'vt', 'graph-a': 'at' }[f.kind];
          const pane = descentOf(f, o).find((p) => p.id === id) || descentOf(f, o)[1 + ['graph-v', 'graph-s', 'graph-a'].indexOf(f.kind)];
          if (pane) { f.view ||= pane.nav.create(); pane.draw(cv, f.view, { f: o.traj, t, pre: null, fired: true }); }
          continue;
        }
        const spec = graphSpecs(o.traj, t, P).find((s) => s.canvas === SPEC[f.kind].canvas);
        if (spec) drawGraph(cv, spec);
      }
    }
  }
  function paintScene(c, f, o) {
    const cv = f.el.querySelector('canvas');
    const scrub = f.el.querySelector('.bd-scrub');
    scrub.value = c.board.tMax ? c.t / c.board.tMax : 0;
    f.el.querySelector('.bd-t').innerHTML = M`t = ${fmt(c.t, 2)} [s]`;
    f.el.querySelector('.bd-play').innerHTML = c.playing ? PAUSE : PLAY;
    f.el.querySelector('.bd-play').setAttribute('aria-label', c.playing ? 'Pause' : 'Play');
    if (!o.ok) { drawEmpty(cv); return; }
    const t = Math.min(c.t, o.traj.tMax);
    const sc = o.scenario;
    if (sc.descent) {
      const pane = descentOf(f, o)[0];
      f.view ||= pane.nav.create();
      pane.draw(cv, f.view, { f: o.traj, t, pre: null, fired: true });
      return;
    }
    const other = c.merge > 0 && f.obj === 0 ? c.board.objects[c.merge] : null;
    const second = other?.ok ? other.traj : o.second;
    const opts = { traj: o.traj, second, ghost: null, t, show: SHOW, fired: true,
                   verdict: o.verdict, overview: false, hoverMark: null, markers: o.markers || {},
                   scenario: sc, secondLabel: other ? other.label : sc.second?.label, resolve: null, hover: null };
    // The stage frames the whole flight every time it is drawn, as the main
    // stage does until somebody pans it.
    f.cam.fit = true; f.cam.placed = false;
    if (sc.road) roadStage.render(cv, f.cam, opts);
    else if (sc.plate) exhibit.render(cv, f.cam, opts);
    else scene.render(cv, f.cam, opts);
  }
  function descentOf(f, o) {
    if (f.panesFor !== o.traj) { f.panes = descentPanes(o.traj); f.panesFor = o.traj; f.view = null; }
    return f.panes;
  }
  function drawEmpty(cv) {
    const P = palette();
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = P.card; g.fillRect(0, 0, cv.width, cv.height);
  }

  /* ── the conversation ───────────────────────────────────────────────── */
  /* What the student says is sorted first (js/board/talk.js): small talk and
     commands are answered here and cost nothing; a motion sketches its box at
     once; anything else goes to the reader with no box drawn, and comes back
     as a board or as words. Words never draw a box. */
  const subs = $('bd-subs'), subYou = $('bd-sub-you'), sub = $('bd-sub');
  const log = $('bd-log'), logList = $('bd-log-list');
  const chatBtn = $('bd-chat'), loud = $('bd-speak'), mic = $('bd-mic');
  const TALK = 'suvat-board-talk-v1', TALK_MAX = 40, VOICE = 'suvat-board-voice-v1';
  const talk = (() => { try { const v = JSON.parse(localStorage.getItem(TALK) || '[]'); return Array.isArray(v) ? v.filter((l) => l && typeof l.html === 'string') : []; } catch { return []; } })();
  let voiceOn = (() => { try { return localStorage.getItem(VOICE) === 'on'; } catch { return false; } })();
  let listening = null, builtOnce = false, fading = 0;
  mic.hidden = !canListen;
  loud.hidden = !canSpeak;

  /** One line of the chat, kept (the newest TALK_MAX) and shown in the log. */
  function note(who, html) {
    talk.push({ who, html });
    while (talk.length > TALK_MAX) talk.shift();
    try { localStorage.setItem(TALK, JSON.stringify(talk)); } catch { /* storage shut */ }
    if (!log.hidden) paintLog();
  }
  function paintLog() {
    logList.innerHTML = talk.length
      ? talk.map((l) => `<li data-who="${l.who === 'you' ? 'you' : 'suvat'}"><b>${esc(l.who === 'you' ? t('You') : 'Suvat')}</b><span>${inertHTML(l.html)}</span></li>`).join('')
      : `<li class="bd-log-none">${esc(t('Nothing said yet. Say hello, or describe a motion.'))}</li>`;
    logList.scrollTop = logList.scrollHeight;
  }
  function showLog(on) {
    log.hidden = !on;
    chatBtn.setAttribute('aria-pressed', String(on));
    chatBtn.setAttribute('aria-label', on ? t('Hide the chat') : t('Show the chat'));
    if (on) { paintLog(); subs.hidden = true; }
  }
  chatBtn.addEventListener('click', () => showLog(log.hidden));
  $('bd-log-x').addEventListener('click', () => { showLog(false); text.focus(); });

  /** What the student said: the faint line of the subtitles, and the log. */
  function youSaid(words) {
    subYou.textContent = words;
    note('you', esc(words));
  }
  /** Suvat is thinking: the subtitles say so while the reader reads. */
  function thinking() {
    clearTimeout(fading);
    sub.innerHTML = '<span class="bd-dots" aria-label="Thinking"><i></i><i></i><i></i></span>';
    subs.dataset.state = 'thinking'; subs.dataset.fade = 'false';
    subs.hidden = !log.hidden;
  }
  /** Suvat's reply: as subtitles above the box, in the log, and aloud when asked. */
  function says(reply, { voice = voiceOn } = {}) {
    clearTimeout(fading);
    sub.innerHTML = reply.html;
    subs.dataset.state = 'said'; subs.dataset.fade = 'false';
    subs.hidden = !log.hidden;
    note('suvat', reply.html);
    const later = () => {
      // left up long enough to read twice, then it fades; the log keeps it
      const words = sub.textContent.split(/\s+/).length;
      fading = setTimeout(() => { subs.dataset.fade = 'true'; }, Math.max(8000, words * 600));
    };
    if (voice && canSpeak) { subs.dataset.speaking = 'true'; speak(reply.say, { end: () => { subs.dataset.speaking = 'false'; later(); } }); }
    else later();
  }
  subs.addEventListener('click', () => { if (isSpeaking()) hush(); subs.dataset.speaking = 'false'; });

  /** A command said to the board, done on the board. */
  function act(what, voice) {
    if (what === 'clear') { empty(); save(); says(own('Board cleared.'), { voice }); return; }
    if (what === 'fit') { fitAll(); save(); says(own('Here’s the whole board.'), { voice }); return; }
    // open: the newest box that runs, enlarged into its scenario
    for (let i = clusters.length - 1; i >= 0; i--) {
      const c = clusters[i];
      const f = c.board && c.frames.find((x) => x.kind === 'scene' && c.board.objects[x.obj]?.ok);
      if (f) { says(own('Opening it as a full scenario.'), { voice }); enlarge(c, f); return; }
    }
    says(own('Nothing on the board runs yet. Fill in the missing numbers first.'), { voice });
  }

  /** One message, typed or spoken. */
  async function submit({ spoken = false } = {}) {
    const words = text.value.trim();
    if (busy || !words) return;
    hush();
    text.value = ''; sync();
    const voice = voiceOn || spoken;
    youSaid(words);
    const what = intent(words, { hasBoard: clusters.some((c) => c.bp) });
    if (what.kind === 'chat') { says(what.reply, { voice }); return; }
    if (what.kind === 'command') { act(what.act, voice); return; }
    // A motion sketches its box while the reader reads; a question does not.
    const c = what.kind === 'motion' ? sketch(words) : null;
    thinking();
    busy = new AbortController(); sync();
    const res = await readText(READER, words, { history: [...history], mode: 'board', signal: busy.signal });
    const stopped = busy.signal.aborted;
    busy = null; sync();
    if (stopped) { if (c) unsketch(c); says(own('Stopped.'), { voice: false }); return; }
    const out = settle(res);
    if (out.kind === 'build') {
      history.push({ role: 'user', text: words }, { role: 'model', text: JSON.stringify(res.extraction) });
      while (history.length > HISTORY_MAX) history.shift();
      const box = c || sketch(words);
      build(box, out.bp);
      says(builtReply(out.bp, box.board, { first: !builtOnce }), { voice });
      builtOnce = true;
      return;
    }
    // Words, not a board: the box sketched for it goes, and the reply is said.
    if (c) unsketch(c);
    if (out.kind === 'chat') {
      history.push({ role: 'user', text: words }, { role: 'model', text: JSON.stringify(res.extraction) });
      while (history.length > HISTORY_MAX) history.shift();
    }
    says(out.reply, { voice });
  }

  /* ── the voice ──────────────────────────────────────────────────────── */
  mic.addEventListener('click', () => {
    if (listening) { listening.stop(); return; }
    if (busy) return;
    hush();
    listening = listen({
      heard: (s) => { text.value = s; sync(); },
      done: (s) => {
        listening = null; sync();
        if (s) { text.value = s; submit({ spoken: true }); } else text.focus();
      },
      error: (code) => {
        listening = null; sync();
        says(own(code === 'not-allowed' || code === 'service-not-allowed'
          ? 'The microphone is blocked. Allow it for this site, or type instead.'
          : code === 'no-speech' ? 'I didn’t hear anything. Press the microphone and try again.'
            : 'I couldn’t hear that. Try again, or type instead.'), { voice: false });
      },
    });
    sync();
  });
  loud.addEventListener('click', () => {
    if (isSpeaking()) { hush(); subs.dataset.speaking = 'false'; }
    voiceOn = !voiceOn;
    try { localStorage.setItem(VOICE, voiceOn ? 'on' : 'off'); } catch { /* storage shut */ }
    sync();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && active && isSpeaking()) { hush(); subs.dataset.speaking = 'false'; } });

  /* ── a box, enlarged into its scenario ──────────────────────────────── */
  /* The stage on the board grows to fill the screen, and the app's own
     stage takes over under it with the same reading — the real pre-built
     scenario, playing, with every control it has. A button brings the
     student back to the board. */
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const appEl = $('app');
  const backBtn = document.createElement('button');
  backBtn.type = 'button'; backBtn.className = 'bd-back'; backBtn.hidden = true;
  backBtn.innerHTML = `${BACK}<span>${esc(t('Back to the whiteboard'))}</span>`;
  document.body.append(backBtn);
  backBtn.addEventListener('click', () => { backBtn.hidden = true; back?.(); });
  const onStage = () => ['flight', 'values'].includes(appEl?.dataset.step);
  /* In the top bar, just before its Display button — the one place on the
     stage's screen with nothing under it at any width. */
  function placeBack() {
    if (backBtn.hidden) return;
    const o = $('options-btn'), r = o && !o.hidden ? o.getBoundingClientRect() : null;
    const rtl = document.dir === 'rtl';
    backBtn.style.left = backBtn.style.right = '';
    if (r?.width) {
      backBtn.style.top = `${r.top + (r.height - backBtn.offsetHeight) / 2}px`;
      if (rtl) backBtn.style.left = `${r.right + 10}px`; else backBtn.style.right = `${innerWidth - r.left + 10}px`;
    } else { backBtn.style.top = '9px'; backBtn.style[rtl ? 'left' : 'right'] = '16px'; }
  }
  const showBack = (on) => { backBtn.hidden = !on; placeBack(); };
  if (appEl) new MutationObserver(() => { if (!onStage()) backBtn.hidden = true; else requestAnimationFrame(placeBack); }).observe(appEl, { attributes: true, attributeFilter: ['data-step'] });
  addEventListener('resize', placeBack);

  /** The 3D scene, full-screen over the board, with the way back. */
  function theatre(x, o) {
    const el = document.createElement('div');
    el.className = 'bd-theatre';
    el.innerHTML = `<div class="bd-theatre-stage"></div>
      <button type="button" class="bd-theatre-back">${BACK}<span>${esc(t('Back to the whiteboard'))}</span></button>`;
    document.body.append(el);
    let cleanup = null, gone = false;
    const close = () => {
      if (gone) return; gone = true;
      removeEventListener('keydown', esc_);
      try { cleanup?.(); } catch { /* the scene's own tidying */ }
      el.remove();
      text.focus({ preventScroll: true });
    };
    const esc_ = (e) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', esc_);
    el.querySelector('.bd-theatre-back').addEventListener('click', close);
    const fallBack = () => { close(); open?.(x); showBack(onStage()); };
    try {
      Promise.resolve(sceneOpener(x, { object: o, scenario: o.scenario, container: el.querySelector('.bd-theatre-stage') }))
        .then((fn) => { if (typeof fn === 'function') { if (gone) fn(); else cleanup = fn; } }, fallBack);
    } catch { fallBack(); }
  }

  function enlarge(c, f) {
    const o = c.board?.objects[f.obj];
    if (!o?.ok || (!open && !sceneOpener)) return;
    const x = readingWithEdits(c, f.obj);
    const go = () => (sceneOpener ? theatre(x, o) : (open(x), showBack(onStage())));
    const from = (f.el.querySelector('.bd-stage') || f.el).getBoundingClientRect();
    if (calm() || !from.width) { go(); return; }
    const ghost = document.createElement('div');
    ghost.className = 'bd-grow';
    try { ghost.style.backgroundImage = `url(${f.el.querySelector('.bd-stage canvas').toDataURL()})`; } catch { /* a canvas that will not say */ }
    const box = (r) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    Object.assign(ghost.style, box(from));
    document.body.append(ghost);
    const ease = 'cubic-bezier(.2,.8,.2,1)';
    // A timer backs each step up: where the page's animations are held (a
    // tab in the background), the stage still opens and the ghost still goes.
    let opened = false;
    const arrive = () => {
      if (opened) return;
      opened = true;
      go();
      const fade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: ease, fill: 'forwards' });
      fade.finished.then(() => ghost.remove(), () => ghost.remove());
      setTimeout(() => ghost.remove(), 700);
    };
    ghost.animate([{ ...box(from), borderRadius: '12px' },
                   { left: '0px', top: '0px', width: `${innerWidth}px`, height: `${innerHeight}px`, borderRadius: '0px' }],
                  { duration: 460, easing: ease, fill: 'forwards' })
      .finished.then(arrive, arrive);
    setTimeout(arrive, 900);
  }

  /* ── keeping it ──────────────────────────────────────────────────────── */
  let saving = 0;
  function save() {
    clearTimeout(saving);
    saving = setTimeout(() => { keep.set(snapshot()); changed?.(); }, 300);
  }
  function snapshot() {
    const built = clusters.filter((c) => c.bp).slice(-KEEP);
    return {
      cam: { x: cam.x, y: cam.y, z: cam.z }, history,
      clusters: built.map((c) => ({
        x: c.x, y: c.y, w: c.w, h: c.h, bp: c.bp, edits: c.edits, tab: c.tab,
        frames: c.frames.map((f) => ({ kind: f.kind, x: f.x, y: f.y, h: f.h || 0 })),
      })),
    };
  }
  /** What was left on the board last time, solved again by the engine. */
  function restore() {
    const data = keep.get();
    if (!data || !Array.isArray(data.clusters)) { $('bd-empty').hidden = clusters.length > 0; return; }
    sketch.quiet = true;
    for (const k of data.clusters) {
      // One saved cluster that no longer builds — an older shape, a hand
      // edit — is left behind rather than taking the rest of the board with it.
      try {
        if (!k?.bp?.ok || !Array.isArray(k.bp.objects)) continue;
        const c = sketch('', { x: Number(k.x) || 0, y: Number(k.y) || 0 });
        try { build(c, k.bp, k); } catch { c.el.remove(); clusters.splice(clusters.indexOf(c), 1); }
      } catch {}
    }
    sketch.quiet = false;
    if (Array.isArray(data.history)) history.push(...data.history.filter((h) => typeof h?.text === 'string').slice(-HISTORY_MAX));
    if (data.cam && [data.cam.x, data.cam.y, data.cam.z].every(Number.isFinite) && Math.abs(data.cam.x) < 1e7 && Math.abs(data.cam.y) < 1e7) {
      Object.assign(cam, { x: data.cam.x, y: data.cam.y, z: clamp(data.cam.z, Z_MIN, Z_MAX) });
    }
    if (!clusters.length) $('bd-empty').hidden = false;
  }
  function sync() {
    send.dataset.state = busy ? 'busy' : 'send';
    send.disabled = !busy && !text.value.trim();
    send.setAttribute('aria-label', busy ? t('Stop') : t('Send to Suvat'));
    form.dataset.busy = String(!!busy);
    form.dataset.listening = String(!!listening);
    mic.setAttribute('aria-pressed', String(!!listening));
    mic.setAttribute('aria-label', listening ? t('Stop listening') : t('Speak to Suvat'));
    loud.setAttribute('aria-pressed', String(voiceOn));
    loud.setAttribute('aria-label', voiceOn ? t('Stop reading replies aloud') : t('Read replies aloud'));
    text.style.height = 'auto';
    text.style.height = `${Math.min(text.scrollHeight, 140)}px`;
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
  send.addEventListener('click', (e) => { if (busy) { e.preventDefault(); busy.abort(); } });
  text.addEventListener('input', () => { if (!listening && isSpeaking()) hush(); sync(); });
  text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } });
  for (const b of document.querySelectorAll('.bd-chip')) {
    b.addEventListener('click', () => { text.value = b.textContent.trim(); sync(); submit(); });
  }
  addEventListener('resize', () => { for (const c of clusters) c.dirty = true; wake(); });
  restore();
  sync(); place();

  return {
    /** The board is on screen: start drawing. */
    show() { active = true; ink.show(); for (const c of clusters) c.dirty = true; wake(); requestAnimationFrame(() => text.focus()); },
    /** It is not: stop. */
    hide() { active = false; ink.hide(); listening?.stop(); hush(); },
    /** Build a board from a blueprint without asking the model — for tests and replays. */
    build(x, words = '') {
      if (words) youSaid(words);
      const out = settle({ ok: true, extraction: x });
      if (out.kind !== 'build') { says(out.reply); return; }
      const c = sketch(words); build(c, out.bp);
      says(builtReply(out.bp, c.board, { first: !builtOnce })); builtOnce = true;
    },
    /** Say something to the board, as if it were typed: for tests and replays. */
    say(words, { spoken = false } = {}) { text.value = String(words || ''); sync(); return submit({ spoken }); },
    /** Fly to the nth cluster. */
    focus(n) { const c = clusters.at(n); if (c) frameOn(c, { now: true }); },
    redraw() { for (const c of clusters) c.dirty = true; wake(); ink.render(); },
    /** Keep what is on the board now, at once — before another board is put up. */
    flush() { clearTimeout(saving); keep.set(snapshot()); ink.flush(); },
    /** Put up the board the store now holds: another of the student's boards. */
    load() {
      clearTimeout(saving);
      busy?.abort();
      empty();
      restore();
      ink.load();
      place();
      for (const c of clusters) c.dirty = true;
      wake();
    },
  };
}

const EXPAND = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const BACK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z" fill="currentColor"/></svg>';
