// ruler.js — the stage for the ruler-drop test, and the rig the student
// works it with: a hand above that lets a metre rule go without warning,
// and the student's own hand below it, which catches it.
//
// A school laboratory, close in. The student's forearm rests on the end of a
// bench with finger and thumb open at the rule's zero; a second hand holds
// the rule by its top. The rule carries its own scale in centimetres and,
// stuck beside it, a paper strip marked in seconds — the same fall read as a
// time, its marks further and further apart because the distance goes as the
// square of the time. Where the rule is caught is read off at the fingers.
//
// STARTED AND STOPPED BY HAND. "Ready" starts a wait of a random length, so
// the drop cannot be anticipated; the press that follows it is the catch, and
// it is timed from the event itself. That time is the only thing the rig
// hands on: the engine (js/core/ruler.js) turns it into the reading on the
// rule, and from then on every number is worked from that reading, as it
// would be from a real one (rule 4).

import { env, softShadow } from './scenery.js';
import { labWall, labBench } from './bench.js';
import { pulse } from './effects.js';
import { fitCanvas, palette, clamp, labels, arrow, withAlpha, unview, cssVar, hudBoxes, noteMover } from './util.js';
import { readingAt } from '../core/ruler.js';
import { T, num } from '../notation.js';

const TAU = Math.PI * 2;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const cm = (x) => num(x, 1);

/* ── the rig ───────────────────────────────────────────────────────────
   armed    waiting for "Ready"
   waiting  the hand above is about to let go, at a moment not known
   early    a press before it dropped: a guess, and said so
   live     falling, in real seconds, until it is caught or has gone through
   caught   stopped at the reading it was caught at
   missed   it went right through
   shown    not waiting: a typed reading being played, or an instant being looked at */
export const rig = { phase: 'shown', wait: 0, t0: 0, at: 0, byHand: true, btn: null, hot: null };
const WAITING = new Set(['armed', 'waiting', 'early', 'live']);
/** Is the student's turn still to come? (The working is for a catch, not for one that has not happened.) */
export const pending = () => WAITING.has(rig.phase);

function ready() { rig.phase = 'waiting'; rig.wait = 1.2 + Math.random() * 2.3; }
function tooSoon() { rig.phase = 'early'; rig.at = now(); }
function grab(ctx, stamp) {
  const f = ctx.solved?.f;
  if (!f) return;
  // the event's own time where the browser gives one on the page's clock
  const when = typeof stamp === 'number' && Math.abs(stamp - now()) < 400 ? stamp : now();
  const t = Math.max(0.001, (when - rig.t0) / 1000);
  if (t >= f.tAll) return;                       // already through: the clock will say so
  // read off the rule as it would be: to the millimetre
  const reading = Math.max(0.1, Math.round(readingAt(t, f.g) * 10) / 10);
  rig.phase = 'caught'; rig.at = now();
  ctx.set({ s: Math.min(reading, f.Lcm) });
  ctx.finish();
}

export const hand = {
  reset(ctx, why) {
    const typed = ctx.values.s != null;
    // a reading typed on the values screen is played as it is; one the hand made is tried again
    if ((why === 'launch' && typed) || (why === 'replay' && !rig.byHand)) { rig.byHand = false; rig.phase = 'shown'; return false; }
    rig.byHand = true; rig.phase = 'armed'; rig.hot = null;
    if (typed) ctx.set({ s: undefined });        // the whole rule is there to fall again
    return true;
  },
  pointer(kind, x, y, e, ctx) {
    const b = rig.btn;
    const onBtn = b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    if (rig.phase === 'armed') {
      if (kind === 'move') { const hot = onBtn ? 'btn' : null; if (hot !== rig.hot) { rig.hot = hot; return onBtn ? 'pointer' : 'grab'; } return false; }
      if (kind === 'down' && onBtn) { ready(); return 'default'; }
      return false;
    }
    if (kind !== 'down') return rig.phase === 'waiting' || rig.phase === 'live';
    if (rig.phase === 'waiting') { tooSoon(); return 'default'; }
    if (rig.phase === 'live') { grab(ctx, e?.timeStamp); return 'default'; }
    return false;
  },
  /** Space and the play button: ready, then the catch. */
  press(ctx) {
    if (rig.phase === 'armed') { ready(); return true; }
    if (rig.phase === 'waiting') { tooSoon(); return true; }
    if (rig.phase === 'live') { grab(ctx, now()); return true; }
    if (rig.phase === 'early') return true;
    return false;
  },
  step(dt, ctx) {
    if (rig.phase === 'waiting') {
      rig.wait -= dt;
      if (rig.wait <= 0) { rig.phase = 'live'; rig.t0 = now(); ctx.start(); }
      return true;
    }
    if (rig.phase === 'early') { if (now() - rig.at > 1700) rig.phase = 'armed'; return true; }
    if (rig.phase === 'live') { if (!ctx.playing) { rig.phase = 'missed'; rig.at = now(); } return true; }
    if (rig.phase === 'armed') return true;      // the prompt breathes
    return (rig.phase === 'caught' || rig.phase === 'missed') && now() - rig.at < 900;
  },
  live: () => rig.phase === 'live',
  look() { if (WAITING.has(rig.phase)) rig.phase = 'shown'; },
};

/* ── the two hands ─────────────────────────────────────────────────────
   Side on: the forefinger passes behind the rule and the thumb in front of
   it, so each hand is drawn in two passes with the rule between them. Local
   coordinates: the pinch at the origin, the arm away along −x; `dir` −1 puts
   the arm to the left, +1 to the right; `rot` turns the whole hand (a quarter
   turn: an arm reaching down from above). `grip` 0 open … 1 closed. */
const SKIN = ['#f0c29c', '#d99f76', '#b97c55'];
function limb(g, pts, r, fill) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(40,20,10,0.35)'; g.lineWidth = r * 2 + 2;
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.stroke();
  g.strokeStyle = fill; g.lineWidth = r * 2;
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.stroke();
}
function handBack(g, x, y, S, dir, sleeve, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(-dir, 1);
  const sk = g.createLinearGradient(0, -S * 0.3, 0, S * 0.7); sk.addColorStop(0, SKIN[0]); sk.addColorStop(1, SKIN[1]);
  // the forearm and its cuff
  limb(g, [[-S * 2.6, S * 0.3], [-S * 1.0, S * 0.26]], S * 0.27, sk);
  const cg = g.createLinearGradient(0, -S * 0.1, 0, S * 0.7); cg.addColorStop(0, sleeve[0]); cg.addColorStop(1, sleeve[1]);
  g.fillStyle = cg; g.beginPath(); g.roundRect(-S * 3.4, -S * 0.06, S * 2.1, S * 0.74, S * 0.12); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-S * 1.42, -S * 0.06, S * 0.12, S * 0.74);
  // the forefinger, out behind the rule
  limb(g, [[-S * 0.5, 0], [S * 0.36, -S * 0.01]], S * 0.105, sk);
  // the fist: the other three fingers curled under
  g.fillStyle = sk; g.strokeStyle = 'rgba(40,20,10,0.35)'; g.lineWidth = 1;
  g.beginPath(); g.roundRect(-S * 1.08, -S * 0.14, S * 0.92, S * 0.76, S * 0.24); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(120,70,40,0.45)'; g.lineWidth = 1.2;
  for (const yy of [0.2, 0.36, 0.5]) { g.beginPath(); g.arc(-S * 0.2, S * yy, S * 0.09, -Math.PI / 2, Math.PI / 2); g.stroke(); }
  g.restore();
}
function handFront(g, x, y, S, dir, grip, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(-dir, 1);
  const sk = g.createLinearGradient(0, -S * 0.2, 0, S * 0.7); sk.addColorStop(0, SKIN[0]); sk.addColorStop(1, SKIN[1]);
  // the thumb: hanging open below the forefinger, or pressed onto the rule under it
  const tipX = S * (0.02 + 0.2 * grip), tipY = S * (0.5 - 0.34 * grip);
  limb(g, [[-S * 0.62, S * 0.34], [-S * 0.22, S * (0.42 - 0.2 * grip)], [tipX, tipY]], S * 0.115, sk);
  g.fillStyle = 'rgba(255,240,228,0.75)';
  g.beginPath(); g.ellipse(tipX - S * 0.03, tipY - S * 0.02, S * 0.06, S * 0.045, -0.5 + grip * 0.4, 0, TAU); g.fill();
  g.restore();
}

/** The rule: timber, a centimetre scale up its right edge and a paper strip of seconds up its left.
    Its zero is at (x, y0); it is L m long at k px to the metre. `fine` adds the half centimetres (the lens). */
function rule(g, x, y0, f, k, rw, E, fine = false) {
  const len = f.L * k, top = y0 - len, sw = Math.max(58, rw * 1.25);
  g.save();
  // the paper strip, taped on
  g.fillStyle = E.night ? '#d9d4c8' : '#fbf9f2';
  g.fillRect(x - rw / 2 - sw, top, sw, len);
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.strokeRect(x - rw / 2 - sw + 0.5, top + 0.5, sw - 1, len - 1);
  g.fillStyle = 'rgba(232,220,160,0.75)';
  for (const fr of [0.12, 0.5, 0.88]) g.fillRect(x - rw / 2 - 7, y0 - len * fr - 5, 14, 10);
  // the rule itself
  const wg = g.createLinearGradient(x - rw / 2, 0, x + rw / 2, 0);
  wg.addColorStop(0, '#e9c877'); wg.addColorStop(0.5, '#f3d98f'); wg.addColorStop(1, '#cfa652');
  g.fillStyle = wg; g.fillRect(x - rw / 2, top, rw, len);
  g.strokeStyle = 'rgba(70,45,10,0.55)'; g.strokeRect(x - rw / 2 + 0.5, top + 0.5, rw - 1, len - 1);
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - rw / 2 + 1, top + 1, 2, len - 2);
  // centimetres, up from zero
  g.strokeStyle = '#2a1d08'; g.fillStyle = '#2a1d08';
  g.font = `700 ${fine ? 15 : 13}px ${cssVar('--font', 'system-ui, sans-serif')}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  // as fine as there is room for: half centimetres in the lens, every centimetre, or only the fives
  const step = k * 0.01, every = fine ? 5 : 10, inc = fine ? (step >= 9 ? 0.5 : 1) : step >= 3.5 ? 1 : 5;
  for (let c = 0; c <= f.Lcm + 1e-9; c += inc) {
    const yy = y0 - c * step, whole = Number.isInteger(c), big = whole && c % every === 0, mid = whole && c % 5 === 0;
    g.lineWidth = big ? 1.6 : 1;
    g.beginPath(); g.moveTo(x + rw / 2, yy); g.lineTo(x + rw / 2 - (big ? rw * 0.42 : mid ? rw * 0.32 : whole ? rw * 0.2 : rw * 0.11), yy); g.stroke();
    if (big && c > 0 && c < f.Lcm) g.fillText(String(c), x - rw / 2 + (fine ? 8 : 4), yy);
  }
  // seconds, on the strip: where the rule has got to after each twentieth of a second
  g.fillStyle = '#2b2b33'; g.strokeStyle = '#2b2b33'; g.textAlign = 'right';
  g.font = `700 ${fine ? 14 : 13}px ${cssVar('--font', 'system-ui, sans-serif')}`;
  for (let i = 1; i * 0.05 < f.tAll + 1e-9; i++) {
    const tt = i * 0.05, yy = y0 - (readingAt(tt, f.g) / 100) * k;
    if (yy < top + 8) break;
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - rw / 2, yy); g.lineTo(x - rw / 2 - 8, yy); g.stroke();
    // the first marks crowd together: only those with room are named
    const prev = y0 - (readingAt(tt - 0.05, f.g) / 100) * k;
    if (prev - yy >= 15) g.fillText(`${num(tt, 2)} s`, x - rw / 2 - 12, yy);
  }
  g.restore();
}

/** Both hands and the rule between them, the fingers at (x, y), k px to the metre. */
function hands(g, x, y, k, f, fallen, grip, lift, E, fine = false) {
  const rw = clamp(k * 0.07, 30, 120), S = clamp(k * 0.12, 38, 190);
  // the hand above reaches down to the rule's top, and lifts clear as it lets go
  const hx = x + S * 0.02, hy = y - f.L * k + S * 0.22 - lift * S * 0.8, Q = Math.PI / 2;
  handBack(g, hx, hy, S, -1, E.night ? ['#d9dde3', '#aab0b9'] : ['#ffffff', '#d6dae0'], Q);
  handBack(g, x, y, S, -1, E.night ? ['#2f4d7c', '#1f3558'] : ['#3b62a0', '#294a7e']);
  rule(g, x, y + fallen * k, f, k, rw, E, fine);
  handFront(g, hx, hy, S, -1, 1 - lift, Q);
  handFront(g, x, y, S, -1, grip);
  return { rw, S };
}

/** The lens: what is at the fingers, enlarged M times, in a brass ring at (x, y). */
function lens(g, x, y, R, M, from, k, f, fallen, grip, lift, E, P, done) {
  g.save();
  // the two lines that say what it is looking at
  g.strokeStyle = withAlpha(P.ink, 0.35); g.lineWidth = 1.2;
  const a = Math.atan2(from.y - y, from.x - x);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(from.x, from.y); g.lineTo(x + Math.cos(a + s * 1.25) * R, y + Math.sin(a + s * 1.25) * R); g.stroke(); }
  g.beginPath(); g.arc(from.x, from.y, R / M, 0, TAU); g.stroke();
  g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 22; g.shadowOffsetY = 8;
  g.fillStyle = E.night ? '#2f2c34' : '#d2d0c1'; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
  g.shadowColor = 'transparent';
  g.beginPath(); g.arc(x, y, R, 0, TAU); g.clip();
  hands(g, x - R * 0.12, y + R * 0.2, k * M, f, fallen, grip, lift, E, true);
  if (done) { g.strokeStyle = P.mark; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - R, y + R * 0.2); g.lineTo(x + R, y + R * 0.2); g.stroke(); }
  // the glass
  const gl = g.createLinearGradient(x - R, y - R, x + R, y + R);
  gl.addColorStop(0, 'rgba(255,255,255,0.20)'); gl.addColorStop(0.45, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(0,0,0,0.12)');
  g.fillStyle = gl; g.fillRect(x - R, y - R, 2 * R, 2 * R);
  g.restore();
  g.save();
  const rg = g.createLinearGradient(x - R, y - R, x + R, y + R); rg.addColorStop(0, '#f1d590'); rg.addColorStop(0.5, '#b88a3a'); rg.addColorStop(1, '#7a5a20');
  g.strokeStyle = rg; g.lineWidth = 6; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, R + 3, 0, TAU); g.stroke();
  g.restore();
}

function pill(g, x, y, text, hot) {
  g.save();
  g.font = `700 16px ${cssVar('--font', 'system-ui, sans-serif')}`;
  const tw = g.measureText(text).width, w = tw + 44, h = 42;
  const ink = cssVar('--ink', '#f4f1ee'), paper = cssVar('--surface', '#131210');
  g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 14; g.shadowOffsetY = 4;
  g.fillStyle = ink; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill();
  g.shadowColor = 'transparent';
  if (hot) { g.strokeStyle = withAlpha(cssVar('--accent', '#ff7a3d'), 0.9); g.lineWidth = 2.5; g.stroke(); }
  g.fillStyle = paper; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 1);
  g.restore();
  return { x: x - w / 2, y: y - h / 2, w, h };
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'ruler') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), L = labels(), E = env(), phone = w < 520;
  const waitingNow = rig.phase === 'armed' || rig.phase === 'waiting' || rig.phase === 'early';
  const t = fired && !waitingNow ? clamp(tRaw, 0, f.tMax) : 0;
  const HUD = hudBoxes(w, 2);
  for (const b of HUD) L.reserve(b);

  // ── the frame: the rule above the fingers, and room below for all of it to go through
  const top = phone ? 96 : 84, bottom = h - (phone ? 18 : 22);
  const span = 2 * f.L + 0.3;                              // metres: rule, the fall, the hand above
  const k = (bottom - top) / span;
  const cx = Math.round(w * (phone ? 0.56 : 0.5));
  const fy = top + (f.L + 0.22) * k;                       // the fingers: where the zero starts
  const fallen = f.fallen(t) * k;
  const zeroY = fy + fallen;                               // the rule's zero, now
  const rw = clamp(k * 0.07, 30, 46);
  const S = clamp(k * 0.12, 38, 64);

  // ── the room
  const benchTop = fy + S * 0.56, edge = cx - rw / 2 - (phone ? 46 : 78);
  labWall(g, w, h + 40, h + 40, {
    window: phone ? null : { x: 54, y: Math.max(96, fy - f.L * k), w: Math.min(190, edge - 150), h: Math.min(170, f.L * k * 0.62) },
  });
  labBench(g, -20, edge, benchTop, h + 60);
  softShadow(g, edge - S * 0.6, benchTop + 1, S * 1.6, 5, 0.7);

  // ── the two hands and the rule: the one above holds it by its top, then is simply not there
  const let0 = rig.phase === 'live' || rig.phase === 'caught' || rig.phase === 'missed' || (rig.phase === 'shown' && t > 0);
  const lift = let0 ? Math.min(1, (rig.phase === 'shown' ? t : (now() - rig.t0) / 1000) / 0.18) : 0;
  const grip = rig.phase === 'caught' || (rig.phase === 'shown' && f.caught && t >= f.tMax - 1e-9) ? 1
    : rig.phase === 'early' ? Math.max(0, 1 - (now() - rig.at) / 500) : 0;
  hands(g, cx, fy, k, f, f.fallen(t), grip, lift, E);

  // ── what it has done: how far it has fallen, and how fast it is going
  if (t > 1e-6) {
    const ax = cx + rw / 2 + (phone ? 22 : 40);
    if (fallen > 12) {
      arrow(g, ax, fy, ax, zeroY, { color: P.disp, width: 2.6, head: 9 });
      g.save(); g.strokeStyle = withAlpha(P.disp, 0.55); g.lineWidth = 1.2; g.setLineDash([3, 4]);
      g.beginPath(); g.moveTo(cx + rw / 2, fy); g.lineTo(ax + 8, fy); g.moveTo(cx + rw / 2, zeroY); g.lineTo(ax + 8, zeroY); g.stroke(); g.restore();
      if (t < f.tMax - 1e-9 || !f.caught) L.add(T`s = ${cm(f.fallen(t) * 100)} [cm]`, ax + 12, (fy + zeroY) / 2, { color: P.disp, size: 14, weight: 700, pri: 8 });
    }
    const moving = t < f.tMax - 1e-9 || !f.caught;
    if (moving) {
      const vl = clamp((f.speed(t) / (f.g * f.tAll)) * k * 0.3, 0, k * 0.3);
      if (vl > 10) {
        arrow(g, cx - rw / 2 - 14, zeroY + 8, cx - rw / 2 - 14, zeroY + 8 + vl, { color: P.vel, width: 2.6, head: 9 });
        L.add(T`v = ${num(f.speed(t), 2)} [m s^-1]`, cx - rw / 2 - 26, zeroY + 12 + vl / 2, { color: P.vel, size: 13, weight: 700, align: 'right', pri: 6 });
      }
    }
  }

  // (where the lens goes: its place decides where the result is written)
  const done0 = rig.phase === 'caught' || (rig.phase === 'shown' && f.caught && t >= f.tMax - 1e-9);
  const R = phone ? 0 : clamp(Math.min(w - cx - rw / 2 - 120, h * 0.42) / 2, 70, 124);
  const lx = cx + rw / 2 + (w - cx - rw / 2) * 0.5 + 10, ly = Math.max(HUD[1].h + R + 26, fy - f.L * k * 0.55);

  // ── the reading, where it stopped
  const done = rig.phase === 'caught' || (rig.phase === 'shown' && f.caught && t >= f.tMax - 1e-9);
  if (done) {
    const age = rig.phase === 'caught' ? (now() - rig.at) / 1000 : 9;
    pulse(g, cx, fy, age, 0.7, P.mark, { radius: 54 });
    g.save(); g.strokeStyle = P.mark; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - rw / 2 - 4, fy); g.lineTo(cx + rw / 2 + 12, fy); g.stroke(); g.restore();
    // under the lens that shows it, or beside the fingers where there is no lens
    const big = R >= 70 && lx + R < w - 12, rx0 = big ? lx : cx + rw / 2 + 30, ry0 = big ? ly + R + 46 : fy - 34;
    L.add(T`"caught at" ${cm(f.scm)} [cm]`, rx0, ry0, { color: P.mark, size: 16, weight: 800, pri: 10, align: big ? 'center' : 'left' });
    L.add(T`t = ${num(f.t, 3)} [s]`, rx0, ry0 + 24, { color: P.ink, size: 16, weight: 800, pri: 10, align: big ? 'center' : 'left' });
  }
  if ((rig.phase === 'missed' || (rig.phase === 'shown' && !f.caught)) && t >= f.tMax - 1e-9) {
    const big = R >= 70 && lx + R < w - 12, rx0 = big ? lx : cx + rw / 2 + 30, ry0 = big ? ly + R + 46 : fy - 34;
    L.add('It went right through', rx0, ry0, { color: P.mark, size: 16, weight: 800, pri: 10, align: big ? 'center' : 'left' });
    L.add(T`"slower than" ${num(f.tAll, 3)} [s]`, rx0, ry0 + 24, { color: P.ink, size: 15, weight: 700, pri: 10, align: big ? 'center' : 'left' });
  }

  // ── the lens: the reading at the fingers, large enough to read
  if (R >= 70 && lx + R < w - 12) {
    lens(g, lx, ly, R, 2.7, { x: cx, y: fy }, k, f, f.fallen(t), grip, lift, E, P, done0);
    L.reserve({ x: lx - R - 6, y: ly - R - 6, w: 2 * R + 12, h: 2 * R + 12 });
    L.add('at your fingers, enlarged', lx, ly + R + 18, { color: P.muted, size: 13, weight: 600, align: 'center', pri: 4 });
  }

  // ── the student's turn
  rig.btn = null;
  const py = phone ? Math.min(h - 46, fy + S * 2.3) : Math.min(h - 62, Math.max(ly + R + 92, fy + S * 1.5)), px = phone ? w / 2 : lx;
  if (rig.phase === 'armed') {
    const bob = Math.sin(now() / 300) * 3;
    rig.btn = pill(g, px, py + bob, 'Ready', rig.hot === 'btn');
    L.add('Press Ready, then catch it the moment it drops', px, py - 42, { color: P.ink, size: 14, weight: 700, align: 'center', pri: 9 });
    L.add('click, tap or press Space', px, py + 40, { color: P.muted, size: 13, weight: 600, align: 'center', pri: 5 });
  } else if (rig.phase === 'waiting') {
    L.add('Wait for it…', px, py, { color: P.ink, size: 18, weight: 800, align: 'center', pri: 9 });
  } else if (rig.phase === 'early') {
    L.add('Too soon', px, py - 12, { color: P.mark, size: 18, weight: 800, align: 'center', pri: 9 });
    L.add('It had not been let go: that was a guess', px, py + 14, { color: P.ink, size: 14, weight: 700, align: 'center', pri: 9 });
  } else if (!waitingNow && rig.phase !== 'live') {
    // only once the student's part is over is the rule something to resolve
    noteMover(g, cx, zeroY - 14, 26, { strong: true });
  }

  L.draw(g, w, h);
  unview(g);
  return null;
}
