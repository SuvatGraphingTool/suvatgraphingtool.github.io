// sketch2d.js — the stage for a SKETCH (js/scene/sketch.js): a question that is not a
// motion along a course, drawn as a student draws it on paper, then played.
//
// Each thing where it is (on a table, on a slope, over a pulley, in a field), every
// arrow on it — forces in ink (forces have no hue), velocity and acceleration in
// their own (rule 2) — each labelled with the value the laws found, and what moves
// moving: along a line from u with a, or round a circle of radius r at speed v.
// Nothing here calculates beyond placing what was solved on the screen (rule 4);
// no text is under 13 px (rule 3); every quantity is set as maths (rule 1).

import { mathText } from '../notation.js';

const TAU = Math.PI * 2, D2R = Math.PI / 180;
const css = (name, fb) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb;

/** a number as maths source: 4 significant figures, or a power of ten when it is tiny or huge */
export function valueSrc(x) {
  if (!Number.isFinite(x)) return '';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a < 1e-3 || a >= 1e6) {
    const e = Math.floor(Math.log10(a)), m = +(x / 10 ** e).toPrecision(3);
    return `${m} * 10^${e}`;
  }
  return String(+(x * (1 + 1e-13)).toPrecision(4));   // (a half that came out a hair under: 1.5625 is 1.563, not 1.562)
}
const GREEK = new Set(['mu', 'theta', 'omega', 'lambda', 'rho', 'alpha', 'beta', 'phi']);
/** a symbol as maths source, if it is one a student writes ("F", "m_1", "mu"); else null (said in words) */
export function symbolSrc(sym) {
  const s = String(sym || '');
  if (/^[A-Za-z]$/.test(s) || GREEK.has(s)) return s;
  const m = /^([A-Za-z]|mu|theta|omega|lambda)_?(\d|[a-z])$/.exec(s) || /^([RTFNv])_?([A-E])$/.exec(s);   // (and the reaction at A)
  return m ? `${m[1]}_${m[2]}` : null;
}
/** "T = 36.75 N", set as maths; a symbol no student writes is said in words */
export function quantityText(sym, value, unit, say) {
  const v = Number.isFinite(value) ? `${valueSrc(value)}${unit === '°' ? '°' : unit ? ` [${unit}]` : ''}` : '';
  const s = symbolSrc(sym);
  try {
    if (s) return mathText(v ? `${s} = ${v}` : s);
    return `${say || sym}${v ? `: ${mathText(v)}` : ''}`;
  } catch { return `${say || sym}${Number.isFinite(value) ? `: ${value}` : ''}`; }
}

/**
 * Open a solved sketch in `container`.
 * @param result  solveSketch's answer
 * @returns {{ ok: true, play, pause, seek, resetView, destroy }}
 */
export function openSketch(result, container, { title = '' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', title ? `A sketch: ${title}` : 'A sketch of the question');
  container.append(canvas);
  const g = canvas.getContext('2d');
  const things = result.things || [], arrows = result.arrows || [], motion = result.motion || [];
  const mo = new Map(motion.map((m) => [m.of, m]));
  const on = (t) => String(t?.on || '').toLowerCase();
  const pulley = things.length === 2 && things.every((t) => on(t) === 'string');
  const slope = things.find((t) => on(t) === 'slope');
  const space = !!result.field || things.some((t) => on(t) === 'space');
  // how long the motion really lasts (a circle: one turn; a line: its own "for", else 2.5 s), and the
  // play's pace: a proton's turn of a ten-millionth of a second is played over four, and the clock says so
  const real = Math.max(1e-30, ...motion.map((m) => (m.kind === 'circle' ? (2 * Math.PI * m.r) / Math.abs(m.v) : m.for || 2.5)).filter(Number.isFinite), 1e-30);
  const T = motion.some((m) => m.kind === 'circle') ? 4 : Math.max(1.5, Math.min(6, real));
  const pace = real / T;   // real seconds per second played
  const play = { on: true, t: 0, last: performance.now() };
  let raf = 0, W = 0, H = 0, dpr = 1;

  const fit = () => {
    const r = container.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1); W = Math.max(320, r.width); H = Math.max(260, r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  };
  const ro = new ResizeObserver(() => { fit(); draw(); }); ro.observe(container); fit();

  const ink = () => css('--ink', '#17181b');
  const COL = { force: () => '#1d1f24', impulse: () => '#1d1f24', momentum: () => '#1d1f24', velocity: () => css('--vel', '#e0633f'), acceleration: () => css('--acc', '#7c5cd6'), displacement: () => css('--disp', '#2aa58f') };

  function text(s, x, y, { size = 15, color = '#1d1f24', align = 'left', weight = 700, halo = true } = {}) {
    g.font = `${weight} ${Math.max(13, size)}px Inter, system-ui, sans-serif`;
    g.textAlign = align; g.textBaseline = 'middle';
    if (halo) { g.lineWidth = 4; g.strokeStyle = 'rgba(250,248,243,0.92)'; g.lineJoin = 'round'; g.strokeText(s, x, y); }
    else if (halo === false && space) { const w = g.measureText(s).width, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; g.fillStyle = 'rgba(20,24,38,0.82)'; g.fillRect(x0 - 5, y - size * 0.7, w + 10, size * 1.4); }
    g.fillStyle = color; g.fillText(s, x, y);
  }
  function arrow(x0, y0, x1, y1, color, width = 3) {
    const a = Math.atan2(y1 - y0, x1 - x0), h = 11 + width;
    g.strokeStyle = color; g.fillStyle = color; g.lineWidth = width; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - Math.cos(a) * h * 0.7, y1 - Math.sin(a) * h * 0.7); g.stroke();
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - Math.cos(a - 0.42) * h, y1 - Math.sin(a - 0.42) * h); g.lineTo(x1 - Math.cos(a + 0.42) * h, y1 - Math.sin(a + 0.42) * h); g.closePath(); g.fill();
  }
  function body(x, y, s, label, tilt = 0) {
    g.save(); g.translate(x, y); g.rotate(-tilt);
    const gr = g.createLinearGradient(0, -s, 0, 0); gr.addColorStop(0, '#f0c66a'); gr.addColorStop(1, '#c9932f');
    g.shadowColor = 'rgba(0,0,0,0.22)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
    g.fillStyle = gr; g.beginPath(); g.roundRect(-s / 2, -s, s, s, 8); g.fill();
    g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(80,50,10,0.55)'; g.lineWidth = 1.5; g.stroke();
    g.restore();
    if (label) text(label, x, y - s - 16, { size: 14, align: 'center' });
  }

  // where each thing sits at rest, and which way "along" its motion is on screen
  function layout() {
    const P = new Map();
    const s = Math.max(46, Math.min(84, Math.min(W, H) * 0.11));
    if (pulley) {
      const cx = W / 2, wy = H * 0.18, wr = Math.max(34, Math.min(W * 0.1, 72));
      P.set(things[0].id, { x: cx - wr, y: H * 0.66, s }); P.set(things[1].id, { x: cx + wr, y: H * 0.66, s });
      return { P, s, wheel: { x: cx, y: wy, r: wr } };
    }
    if (slope) {
      const th = (Number(slope.angle) || 30) * D2R, L = Math.min(W * 0.62, (H * 0.6) / Math.max(0.2, Math.sin(th)));
      const x0 = W / 2 - (L * Math.cos(th)) / 2, y0 = H * 0.82;
      P.set(slope.id, { x: x0 + L * 0.35 * Math.cos(th), y: y0 - L * 0.35 * Math.sin(th), s, tilt: th });
      things.filter((t) => t !== slope).forEach((t, i) => P.set(t.id, { x: W * (0.2 + 0.25 * i), y: H * 0.3, s }));
      return { P, s, incline: { x0, y0, L, th } };
    }
    const n = things.length;
    things.forEach((t, i) => P.set(t.id, { x: W * (n === 1 ? (space ? 0.5 : 0.32) : 0.25 + (0.5 * i) / Math.max(1, n - 1)), y: space ? H * 0.58 : H * 0.66, s }));
    return { P, s };
  }

  // where a thing is at time t, from its motion: pixels off its rest point
  function offset(id, t, L) {
    const m = mo.get(id);
    if (!m || m.kind === 'still') return { dx: 0, dy: 0 };
    if (m.kind === 'circle') {
      const R = Math.min(W, H) * 0.26, w = (m.v / m.r) * (m.dir || 1), ang = w * t * pace;
      // round a centre above it: it starts at the bottom, moving the way its velocity points
      return { dx: R * Math.sin(ang), dy: -R * (1 - Math.cos(ang)), R };
    }
    // along a line: s = ut + ½at², fitted so the whole play fills about a third of the stage
    const tr = t * pace, TR = T * pace;
    const sEnd = Math.abs(m.u * TR + 0.5 * m.a * TR * TR) || 1, k = (Math.min(W, H) * (L.wheel ? 0.18 : 0.3)) / sEnd;
    const sNow = (m.u * tr + 0.5 * m.a * tr * tr) * k, d = (m.dir ?? 0) * D2R;
    if (L.incline && things.find((x) => x.id === id) === slope) { const th = L.incline.th; return { dx: Math.cos(th) * sNow * Math.sign(Math.cos(d - th) || 1), dy: -Math.sin(th) * sNow * Math.sign(Math.cos(d - th) || 1) }; }
    return { dx: Math.cos(d) * sNow, dy: -Math.sin(d) * sNow };
  }

  function draw() {
    const t = play.t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // paper
    const bg = g.createLinearGradient(0, 0, 0, H);
    if (space) { bg.addColorStop(0, '#20263a'); bg.addColorStop(1, '#141826'); } else { bg.addColorStop(0, '#f6f2e9'); bg.addColorStop(1, '#e7dfcf'); }
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const L = layout(), dark = space;
    const lab = (s, x, y, o = {}) => text(s, x, y, { ...o, color: o.color || (dark ? '#f3efe6' : '#1d1f24'), halo: dark ? false : o.halo !== false });
    // the field: crosses into the page, dots out of it, lines across it
    if (result.field) {
      const f = result.field, step = 54, c = dark ? 'rgba(220,226,255,0.45)' : 'rgba(40,40,60,0.35)';
      g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 2;
      for (let x = step / 2; x < W; x += step) for (let y = step / 2; y < H; y += step) {
        if (f.dir === 'into') { g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y - 5); g.lineTo(x - 5, y + 5); g.stroke(); }
        else if (f.dir === 'out') { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
      }
      if (!['into', 'out'].includes(f.dir)) { const a = ({ up: 90, down: 270, left: 180, right: 0 })[f.dir] ?? 0; for (let i = 1; i < 6; i++) { const x = (W * i) / 6; arrow(x - Math.cos(a * D2R) * H * 0.4, H / 2 + Math.sin(a * D2R) * H * 0.4, x + Math.cos(a * D2R) * H * 0.4, H / 2 - Math.sin(a * D2R) * H * 0.4, c, 1.6); } }
      const fv = result.values?.find((v) => v.sym === (f.sym || 'B'));
      lab(`${f.kind} field${f.dir === 'into' ? ', into the page' : f.dir === 'out' ? ', out of the page' : ''}${fv ? `: ${quantityText(fv.sym, fv.value, fv.unit)}` : ''}`, 18, 24, { size: 14 });
    }
    // what the things stand on
    if (L.incline) {
      const { x0, y0, L: len, th } = L.incline;
      g.fillStyle = '#b99566'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + len * Math.cos(th), y0 - len * Math.sin(th)); g.lineTo(x0 + len * Math.cos(th), y0); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(60,40,15,0.6)'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = '#1d1f24'; g.lineWidth = 1.6; g.beginPath(); g.arc(x0, y0, 46, -th, 0); g.stroke();
      lab(mathText(`${valueSrc(th / D2R)}°`), x0 + 62, y0 - 14, { size: 14 });
    } else if (!space && !pulley) {
      const yG = H * 0.66 + 1, tbl = things.some((x) => on(x) === 'table');
      g.fillStyle = tbl ? '#a77a4a' : '#cfc5b2'; g.fillRect(W * 0.08, yG, W * 0.84, tbl ? 16 : 10);
      if (tbl) { g.fillRect(W * 0.12, yG + 16, 12, H - yG); g.fillRect(W * 0.88 - 12, yG + 16, 12, H - yG); }
    }
    if (L.wheel) {
      const { x, y, r } = L.wheel;
      g.fillStyle = '#5e6470'; g.fillRect(x - 5, 0, 10, y);
      g.fillStyle = '#9aa1ad'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#5e6470'; g.beginPath(); g.arc(x, y, r * 0.25, 0, TAU); g.fill();
    }
    // each thing, where its motion has it now, its arrows on it
    const fMax = Math.max(1e-30, ...arrows.filter((a) => a.kind === 'force' && Number.isFinite(a.value)).map((a) => Math.abs(a.value)));
    for (const th of things) {
      if (th === slope && !L.P.has(th.id)) continue;
      const p = L.P.get(th.id); if (!p) continue;
      const o = offset(th.id, t, L), x = p.x + o.dx, y = p.y + o.dy;
      // a circle's path, faint, under it
      const m = mo.get(th.id);
      if (m?.kind === 'circle' && o.R) { g.setLineDash([6, 7]); g.strokeStyle = dark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.3)'; g.lineWidth = 1.6; g.beginPath(); g.arc(p.x, p.y - o.R, o.R, 0, TAU); g.stroke(); g.setLineDash([]);
        const rv = result.values?.find((v) => v.sym === 'r' && (v.of === th.id || !v.of)); if (rv) { g.strokeStyle = dark ? '#f3efe6' : '#1d1f24'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(p.x, p.y - o.R); g.lineTo(p.x + o.R * Math.cos(-0.6), p.y - o.R + o.R * Math.sin(-0.6)); g.stroke(); lab(quantityText('r', rv.value, rv.unit), p.x + o.R * 0.42 + 8, p.y - o.R - o.R * 0.28 - 16, { size: 14 }); } }
      if (L.wheel) { g.strokeStyle = '#3a3d44'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y - p.s); g.lineTo(x, L.wheel.y); g.stroke(); }
      if (space) { g.fillStyle = '#ffcf6b'; g.shadowColor = '#ffcf6b'; g.shadowBlur = 18; g.beginPath(); g.arc(x, y - p.s * 0.3, p.s * 0.22, 0, TAU); g.fill(); g.shadowBlur = 0; lab(th.is || th.id, x, y - p.s * 0.3 + p.s * 0.22 + 18, { size: 14, align: 'center' }); }
      else body(x, y, p.s, th.is || th.id, p.tilt || 0);
      // the arrows, from its middle: forces to one scale, the rest a fixed length
      const cy = space ? y - p.s * 0.3 : y - p.s / 2;
      // on a circle, the velocity is along it and the force towards its centre, wherever it is
      const turn = m?.kind === 'circle' ? (m.v / m.r) * (m.dir || 1) * t * pace : 0;
      const mine = arrows.filter((a) => a.of === th.id);
      mine.forEach((a, i) => {
        if (a.angle == null) return;
        const ang = (a.angle * D2R) + turn;
        const room = Math.max(60, Math.min(130, Math.min(W, H) * 0.24));
        const len = a.kind === 'force' ? (Number.isFinite(a.value) ? room * (0.4 + 0.6 * Math.abs(a.value) / fMax) : room * 0.6) : room * 0.55;
        const ux = Math.cos(ang), uy = -Math.sin(ang), start = (space ? p.s * 0.24 : p.s * 0.55);
        // a velocity or an acceleration runs beside a force the same way, never on top of it
        const same = a.kind !== 'force' && mine.some((b) => b.kind === 'force' && b.angle != null && Math.abs(((b.angle - a.angle) % 360 + 540) % 360 - 180) < 25);
        const side = same ? 18 : 0, px = -uy * side, py = ux * side;
        const x0 = x + ux * start + px, y0 = cy + uy * start + py, x1 = x0 + ux * len, y1 = y0 + uy * len;
        const col = (dark && a.kind === 'force') ? '#f3efe6' : COL[a.kind]?.() || '#1d1f24';
        g.save(); if (a.kind === 'acceleration') g.setLineDash([]); arrow(x0, y0, x1, y1, col, a.kind === 'force' ? 3 : 2.6); g.restore();
        const lx = x1 + ux * 16 + px * 0.8, ly = y1 + uy * 16 + py * 0.8 + (Math.abs(uy) < 0.3 && !same ? (i % 2 ? 14 : -14) : 0);
        lab(quantityText(a.sym, a.value, a.unit, a.say), lx, ly, { size: 14, align: ux > 0.3 ? 'left' : ux < -0.3 ? 'right' : 'center', color: a.kind === 'force' ? undefined : col });
      });
    }
    // the clock
    // (nothing here moves: no clock)
    const tReal = t * pace;
    if (motion.length) lab(mathText(`t = ${valueSrc(Math.abs(pace - 1) < 1e-9 ? +t.toFixed(2) : +tReal.toPrecision(2))} [s]`) + (Math.abs(pace - 1) < 1e-9 ? '' : pace < 1 ? ', slowed down' : ', sped up'), W - 18, H - 22, { size: 14, align: 'right' });
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - play.last) / 1000); play.last = now;
    if (play.on) { play.t += dt; if (play.t > T) { play.t = T; play.on = false; setTimeout(() => { play.t = 0; play.on = true; }, 1200); } }
    draw();
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return {
    ok: true,
    play: () => { play.on = true; play.last = performance.now(); },
    pause: () => { play.on = false; },
    seek: (s) => { play.t = Math.max(0, Math.min(T, s)); draw(); },
    resetView: () => {},
    destroy: () => { cancelAnimationFrame(raf); ro.disconnect(); canvas.remove(); },
  };
}
