// wonder.js — the stage of the experiments beyond SUVAT (js/wonders.js), and the hand the student works them with.
//
// Each is a person doing one thing: holding a ball to their nose, pulling their arms in, taking a rope round a post.
// The student takes hold of the same thing on the picture (f.control), and lets go, or presses, to set it off. The 3D
// (js/render/wonder3d) is fetched the first time it is wanted; until it is here, wherever there is no WebGL, and
// whenever the student asks for 2D, the same scene is drawn flat from the side. What is said over the picture is said
// once for both (js/render/wonder2d): each says where a point of the scene is on the screen. Nothing is worked out here (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, unview, hudBoxes, cssVar, noteMover } from './util.js';
import { T, num } from '../notation.js';
import { ownWords } from './standin.js';
import { lang, translateText } from '../i18n.js';
import { VIEW } from './wonder2d/index.js';

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const FONT = () => cssVar('--font', 'Inter, system-ui, sans-serif');
/* armed: set and waiting. auto: about to go by itself. running. done. shown: an instant being looked at. */
export const rig = { phase: 'shown', wait: 0, at: 0, view: '3d', cam: { yaw: 0, pitch: 0, zoom: 1 }, wide: null, camFor: null, drag: null, grab: null, hot: null, hits: { chips: [], view: null, wide: null, nums: null, handle: null }, card: false };
let three = null, asked = false, failed = false;
function stage3() {
  if (!asked && typeof document !== 'undefined' && typeof window !== 'undefined') {
    asked = true;
    import('./wonder3d/stage.js').then((m) => m.make()).then((s) => { three = s; window.dispatchEvent(new Event('resize')); }).catch((e) => { failed = true; console.error('wonder3d', e); window.dispatchEvent(new Event('resize')); });
  }
  return three;
}
/** Give the stage its 3D (tools/wonder-shot.mjs, which draws it with no browser). */
export function useStage(s) { three = s; asked = true; }
/** Is the place still on its way? (The veil an experiment opens behind says so.) */
const onWay = () => rig.view === '3d' && !failed && asked && (!three || (!!rig.now && !three.has(rig.now)));
/* On a slow line nobody is kept at the door: after five seconds the experiment opens flat, and its 3D takes over once it is here. */
const PATIENCE = 5000; let waitingFor = null, waitingSince = 0;
export const coming = () => { if (!onWay()) { waitingFor = null; return false; } const id = rig.now || 'stage'; if (waitingFor !== id) { waitingFor = id; waitingSince = now(); } return now() - waitingSince < PATIENCE; };
export const pending = () => rig.phase === 'armed' || rig.phase === 'auto';
const busy = () => rig.phase === 'running' || rig.phase === 'auto';
const inRect = (r, x, y) => !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const onHandle = (x, y) => { const h = rig.hits.handle; return !!h && Math.hypot(x - h.x, y - h.y) < h.r; };
function begin(ctx) { rig.phase = 'running'; rig.rest = rig.last || null; ctx.start(); }

export const hand = {
  reset(ctx, why) {
    const f = ctx.solved?.f; if (!f) return false;
    if (f.id !== rig.camFor) { rig.camFor = f.id; rig.cam = { yaw: 0, pitch: 0, zoom: 1 }; rig.wide = null; }
    rig.drag = rig.grab = null;
    if (why === 'launch') { rig.phase = 'auto'; rig.wait = 0.7; return true; }
    rig.phase = 'armed'; return true;
  },
  pointer(kind, x, y, e, ctx) {
    // (a pointer left where it set the thing going is not asking to resolve what comes under it: it says nothing until it is moved)
    rig.last = { x, y }; if (rig.rest && kind !== 'up' && Math.hypot(x - rig.rest.x, y - rig.rest.y) > 14) rig.rest = null;
    const f = ctx.solved?.f; if (!f) return false; const C = f.control;
    if (kind === 'down') {
      if (inRect(rig.hits.view, x, y)) { if (rig.flat && three?.has(f.wonder)) { rig.flat = false; return 'pointer'; } rig.view = rig.view === '3d' ? '2d' : '3d'; return 'pointer'; }
      if (inRect(rig.hits.wide, x, y)) { rig.wide = rig.wide === true ? null : true; return 'pointer'; }
      if (inRect(rig.hits.nums, x, y)) { rig.card = !rig.card; return 'pointer'; }
      const c = !busy() && rig.hits.chips.find((q) => inRect(q, x, y));
      if (c) { ctx.set({ [c.key]: c.v }); rig.phase = 'armed'; return 'pointer'; }
      if (C && (rig.phase === 'armed' || C.live) && onHandle(x, y)) { rig.drag = { x, y, moved: false, v: f[C.key] }; return 'grabbing'; }
      if (rig.view === '3d' && three) { rig.grab = { x, y, yaw: rig.cam.yaw, pitch: rig.cam.pitch, moved: false }; return 'grabbing'; }
      if (rig.phase === 'armed') { begin(ctx); return 'default'; }
      return false;
    }
    if (rig.drag) {
      if (kind === 'move') {
        if (Math.hypot(x - rig.drag.x, y - rig.drag.y) > 5) rig.drag.moved = true;
        const p = rig.drag.moved && rig.inv?.(x, y, C); if (p) { const v = C.drag ? C.drag(p.x, p.y, p.z || 0) : VIEW[f.wonder].drag(p, f); if (v !== f[C.key]) ctx.set({ [C.key]: v }); }
        return 'grabbing';
      }
      const d = rig.drag; rig.drag = null;
      if (rig.phase === 'armed' && (C.letGo || !d.moved)) begin(ctx);
      return 'grab';
    }
    if (rig.grab) {
      const G = rig.grab, dx = x - G.x, dy = y - G.y;
      if (kind === 'move') { if (Math.abs(dx) + Math.abs(dy) > 6) G.moved = true; if (G.moved) { rig.cam.yaw = clamp(G.yaw + dx * 0.25, -75, 75); rig.cam.pitch = clamp(G.pitch + dy * 0.18, -14, 40); } return 'grabbing'; }
      rig.grab = null; if (!G.moved && rig.phase === 'armed') begin(ctx); return 'grab';
    }
    if (kind === 'move') {
      const hot = onHandle(x, y) && (rig.phase === 'armed' || C?.live) ? 'handle' : rig.hits.chips.some((q) => inRect(q, x, y)) || inRect(rig.hits.view, x, y) || inRect(rig.hits.wide, x, y) || inRect(rig.hits.nums, x, y) ? 'chip' : null;
      if (hot !== rig.hot) { rig.hot = hot; return hot === 'handle' ? 'grab' : hot ? 'pointer' : 'default'; }
    }
    return false;
  },
  press(ctx) { if (rig.phase === 'armed' && !rig.drag) { begin(ctx); return true; } return rig.phase === 'auto'; },
  step(dt, ctx) {
    const f = ctx.solved?.f; if (!f) return false;
    if (rig.phase === 'auto') { rig.wait -= dt; if (rig.wait <= 0) begin(ctx); return true; }
    if (rig.phase === 'running') { if (!ctx.playing && ctx.t >= f.tMax - 1e-9) { rig.phase = 'done'; rig.at = now(); } return true; }
    return rig.phase === 'armed' || !!rig.grab || !!rig.drag || (rig.phase === 'done' && now() - rig.at < 4000);
  },
  look() { if (pending()) rig.phase = 'shown'; },
};

export function chip(g, x, y, text, on) {
  g.save(); g.font = `600 14px ${FONT()}`;
  const w = g.measureText(text).width + 26, h = 34, ink = cssVar('--ink', '#f4f1ee'), paper = cssVar('--surface', '#131210');
  g.fillStyle = on ? ink : withAlpha(paper, 0.78); g.beginPath(); g.roundRect(x, y - h / 2, w, h, h / 2); g.fill(); g.strokeStyle = withAlpha(ink, on ? 0 : 0.35); g.lineWidth = 1.4; g.stroke();
  g.fillStyle = on ? paper : ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + w / 2, y + 1); g.restore(); return { x, y: y - h / 2, w, h };
}
const said = (c, i) => c.words?.[i] || (c.unit === '°' ? T`${num(c.values[i], 1, { trim: true })}°` : T`${num(c.values[i], 2, { trim: true })} [${c.unit || ''}]`);

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o; if (!f?.wonder) return null;
  // (while it is gone back over, beside or under the words, the choices wait, and what the words' own bars say is not said twice in a small picture)
  const { ctx: g, w, h } = fitCanvas(canvas), telling = canvas.closest?.('.canvas-wrap')?.dataset.recap === 'on', card = w < 520 ? rig.card && !telling : !telling || w > 900, P = palette(), L = labels(), kept = [], keep = L.reserve, phone = w < 520, armed = pending(); L.reserve = (b) => { kept.push(b); keep(b); };
  const t = fired && !armed ? clamp(tRaw, 0, f.tMax) : 0, done = fired && !armed && t >= f.tMax - 1e-9, since = done && rig.phase === 'done' ? (now() - rig.at) / 1000 : done ? 9 : 0;
  const HUD = hudBoxes(w, phone ? 2 : Math.min(3, f.units.length)); for (const b of HUD) L.reserve(b);
  let D = null;
  if (typeof window !== 'undefined' && window.__cam3d) { Object.assign(rig.cam, window.__cam3d.cam || {}); if ('wide' in window.__cam3d) rig.wide = window.__cam3d.wide; }
  rig.now = f.wonder; if (rig.view === '3d' && stage3() && !three.has(f.wonder)) three.ready(f.wonder).then(() => window.dispatchEvent(new Event('resize'))).catch((e) => { failed = true; console.error('wonder3d', e); });
  // (one that set off flat is seen through flat, its ending too: the 3D comes in at the next go, or when it is asked for)
  const here = !!three?.has(f.wonder); if (pending()) rig.flat = false; else if (rig.phase === 'running' && rig.view === '3d' && !here) rig.flat = true;
  if (rig.view === '3d' && here && !rig.flat) { try { D = three.draw({ f, t, now: now(), w: Math.round(w), h: Math.round(h), armed, held: !!rig.drag, done, since, cam: rig.cam, wide: rig.wide, sink: phone && h > 300 ? Math.round(h * 0.09) : 0 }); } catch (e) { console.error('wonder3d', e); three = null; failed = true; } }
  let at, inv, dark = true;
  if (D) {
    g.drawImage(D.canvas, 0, 0, w, h);
    const vg = g.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.55, w / 2, h * 0.55, Math.max(w, h) * 0.8); vg.addColorStop(0, 'rgba(6,8,14,0)'); vg.addColorStop(1, 'rgba(6,8,14,0.34)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
    at = (x, y, z = 0) => D.project(x, y, z); inv = (x, y) => D.toPlane(x, y, D.plane?.p, D.plane?.n);
  } else {
    // flat, from the side, at one true scale
    const B = VIEW[f.wonder].box(f), top = phone ? 196 : 120, low = h - (phone ? 84 : 96), k = Math.min((w - 40) / (B.x1 - B.x0), (low - top) / (B.y1 - B.y0)), X = (x) => w / 2 + (x - (B.x0 + B.x1) / 2) * k, Y = (y) => low - (y - B.y0) * k;
    at = (x, y) => ({ x: X(x), y: Y(y), s: k, seen: true }); inv = (x, y) => ({ x: (x - w / 2) / k + (B.x0 + B.x1) / 2, y: (low - y) / k + B.y0, z: 0 });
    VIEW[f.wonder].flat(g, f, t, { X, Y, k, w, h, P, armed, done, held: !!rig.drag, now: now() }); dark = true;
  }
  rig.inv = inv;
  const S = { at, w, h, P, L, armed, done, since, phone, flat: !D, held: !!rig.drag, reach: D?.reach, now: now(), ink: '#ffffff', FORCE: '#bef264', arrow, num, T, FONT: FONT(), noteMover: rig.rest ? () => {} : noteMover, HUD, cardX: (W, left = null) => (!card ? -9999 : left !== null && !phone ? left : w - W - (phone ? 10 : 16)) };
  VIEW[f.wonder].over(g, f, t, S);

  // ── what the student takes hold of: a ring that breathes on it, until it is taken
  rig.hits.handle = null; const C = f.control;
  if (C && (armed || (C.live && !done))) {
    const p = (D ? D.grip?.() : VIEW[f.wonder].grip?.(f, S)) || C.at?.(t), q = p ? at(p.x, p.y, p.z) : { seen: false };
    if (q.seen) {
      const r0 = Math.max(C.r ? C.r * q.s : 0, 17), b = 0.5 + 0.5 * Math.sin(now() / 330), on = rig.drag || rig.hot === 'handle';
      g.save(); g.lineWidth = on ? 3.4 : 2.6; g.strokeStyle = `rgba(255,255,255,${on ? 1 : 0.62 + 0.3 * b})`; g.beginPath(); g.arc(q.x, q.y, r0 + (on ? 3 : 4 + 4 * b), 0, Math.PI * 2); g.stroke();
      if (!on) { g.strokeStyle = `rgba(255,255,255,${0.34 * (1 - b)})`; g.lineWidth = 2; g.beginPath(); g.arc(q.x, q.y, r0 + 9 + 9 * b, 0, Math.PI * 2); g.stroke(); }
      g.restore(); rig.hits.handle = { x: q.x, y: q.y, r: Math.max(r0 + 16, 34) };
    }
  }
  // ── the choices
  rig.hits.chips = []; let lowest = 0;
  if (!busy() && !telling) {
    const x0 = phone ? 12 : HUD[0].w + 30; let x = x0, cy = phone ? 164 : 34;
    for (const c of f.ui?.chips || []) {
      if (!phone && c.name) { g.save(); g.font = `600 13px ${FONT()}`; const tw = g.measureText(c.name).width; g.fillStyle = 'rgba(12,14,20,0.62)'; g.beginPath(); g.roundRect(x - 9, cy - 13, tw + 18, 26, 13); g.fill(); g.fillStyle = '#e9e9ee'; g.textBaseline = 'middle'; g.fillText(c.name, x, cy + 1); g.restore(); x += tw + 18; }
      c.values.forEach((v, i) => {
        g.save(); g.font = `600 14px ${FONT()}`; const need = g.measureText(said(c, i)).width + 26; g.restore();
        const right = cy < 90 && !phone ? w - 300 : w - 10; if (x > x0 && x + need > right) { x = x0; cy += 42; }
        const r = chip(g, x, cy, said(c, i), Math.abs((f[c.key] ?? c.values[0]) - v) < 1e-9); rig.hits.chips.push({ ...r, key: c.key, v }); x += r.w + 8;
      });
      x = x0; cy += 42;
    }
    for (const c of rig.hits.chips) { L.reserve(c); lowest = Math.max(lowest, c.y + c.h); }
  }
  // ── 2D or 3D; the whole scene or where the camera likes
  const cy = phone ? h - 26 : h - 40; rig.hits.view = failed ? null : chip(g, 14, cy, D ? '2D' : rig.view === '3d' && !here ? '3D is loading' : '3D', false);
  rig.hits.wide = D && !phone ? chip(g, rig.hits.view.x + rig.hits.view.w + 8, cy, rig.wide === true ? 'Follow' : 'Wide view', false) : null;
  rig.hits.nums = phone && !telling && rig.hits.view ? chip(g, rig.hits.view.x + rig.hits.view.w + 8, cy, 'Numbers', rig.card) : null;
  for (const r of [rig.hits.view, rig.hits.wide, rig.hits.nums]) if (r) L.reserve(r);
  // What is asked and what happened are never left out for want of room: they go in the middle, or in the middle of what the
  // cards leave; if one line will not go there, along the foot of the picture; and on two lines only if it must.
  // (on a phone it is said on the floor in front of the scene, the top being the page's own)
  const y0 = phone && !card && h > 300 ? h - 102 : Math.max(phone ? 206 : 84, lowest + 30), dy = phone ? (card ? 22 : 30) : 25; let under = 0;
  const free = (y, bh) => { let a = 8, b = w - 8; for (const q of kept) if (q.y < y + bh / 2 && q.y + q.h > y - bh / 2) { if (q.x + q.w / 2 > w / 2) b = Math.min(b, q.x - 8); else a = Math.max(a, q.x + q.w + 8); } return [a, b]; };
  const say = (s, y, size, wt, c = '#ffffff', pri = 10) => {
    const bh = size + 10, wide = (x) => { g.save(); g.font = `${wt} ${size}px ${FONT()}`; const q = g.measureText(x).width + 14; g.restore(); return q; }, words = (s = lang() === 'ar' ? translateText(String(ownWords(s))) : String(ownWords(s))).split(' '); y = Math.max(y, under);
    const put = (y1) => { const [a, b] = free(y1, bh), tw = wide(s); if (tw > b - a) return false; L.add(s, clamp(w / 2, a + tw / 2, b - tw / 2), y1, { color: c, size, weight: wt, align: 'center', pri: pri + 1 }); kept.push({ x: a, y: y1 - size / 2, w: b - a, h: size }); return true; };
    if (put(y)) { under = y + dy; return; } if (!phone && put(h - 40)) return;
    let two = [s]; if (words.length > 3) { let best = Infinity; for (let i = 1; i < words.length; i++) { const q = [words.slice(0, i).join(' '), words.slice(i).join(' ')], m = Math.max(...q.map(wide)); if (m < best) { best = m; two = q; } } }
    for (let d = 0; d <= 160; d += 20) for (const lines of [[s], two]) {
      const at = lines.map((x, i) => { const yy = y + d + i * (size + 12), [a, b] = free(yy, bh), tw = wide(x); return tw > b - a ? null : [clamp(w / 2, a + tw / 2, b - tw / 2), yy]; }); if (at.some((q) => !q)) continue;
      const x = lines.length > 1 ? (Math.min(...at.map((q) => q[0])) + Math.max(...at.map((q) => q[0]))) / 2 : at[0][0]; lines.forEach((l, i) => L.add(l, x, at[i][1], { color: c, size, weight: wt, align: 'center', pri: pri + 1 - i * 0.1 })); under = at.at(-1)[1] + dy; return;
    }
    L.add(s, w / 2, y, { color: c, size, weight: wt, align: 'center', pri });
  };
  if (rig.phase === 'armed' && !rig.drag) {
    say(f.ui?.prompt || 'Start it', y0, phone ? 16 : 19, 800);
    say(`${C ? `${C.hint}, ` : ''}${C?.letGo ? 'and let go' : phone ? 'then tap to start' : 'then click to start'}`, y0 + dy, 14, 600, '#e6e6ea', 9);
  } else if (rig.drag && C?.say) say(C.say(f), y0, phone ? 16 : 19, 800);
  // (the card has it as its heading, once the card is open)
  if (done && since > 0.15 && !(telling && !phone)) say(f.title, y0, phone ? 17 : 22, 800, '#ffe08a');
  if (coming()) say('Setting up the 3D…', h - 40, 14, 600);
  void dark; L.draw(g, w, h); unview(g); return null;
}
