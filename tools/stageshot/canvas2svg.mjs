// canvas2svg.mjs — a recording CanvasRenderingContext2D that writes SVG, and
// the few page globals a stage reads: enough of both to draw any kit's stage
// in node, with no browser. Text is measured by rule of thumb, so a label's
// box is near, not exact; gradients, clips, dashes and transforms are real.
// See shot.mjs.
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const n2 = (x) => (Math.round(x * 100) / 100).toString();

export function installDom(theme = 'dark') {
  const css = fs.readFileSync(`${ROOT}/css/tokens.css`, 'utf8');
  const vars = {};
  const grab = (re) => { for (const m of css.matchAll(re)) for (const d of m[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].trim(); };
  grab(/^:root\s*\{([^}]*)\}/gm);
  if (theme === 'light') grab(/^:root\[data-theme='light'\]\s*\{([^}]*)\}/gm);
  const resolve = (v, depth = 0) => (depth > 5 ? v : v.replace(/var\((--[\w-]+)(?:,\s*([^)]+))?\)/g, (_, k, fb) => resolve(vars[k] ?? fb ?? '', depth + 1)));
  globalThis.document = { documentElement: { dataset: { theme }, nodeType: 1, lang: 'en', dir: 'ltr', getAttribute: () => null }, createElement: () => makeCanvas(10, 10), fonts: { ready: Promise.resolve() } };
  globalThis.getComputedStyle = () => ({ getPropertyValue: (k) => (vars[k] ? resolve(vars[k]) : '') });
  globalThis.window = globalThis;
  globalThis.devicePixelRatio = 1;
  globalThis.matchMedia = (q) => ({ matches: /max-width:\s*560px/.test(q) && globalThis.__w < 560, addEventListener() {}, addListener() {} });
  return vars;
}

class Grad { constructor(kind, a) { this.kind = kind; this.a = a; this.stops = []; } addColorStop(o, c) { this.stops.push([o, c]); } }

export function makeCanvas(w, h) {
  globalThis.__w = w;
  const out = [], defs = [];
  let id = 0;
  let m = [1, 0, 0, 1, 0, 0];
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const S = { fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', globalAlpha: 1, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', dash: [], open: 0,
    shadowBlur: 0, shadowColor: '', shadowOffsetX: 0, shadowOffsetY: 0, globalCompositeOperation: 'source-over', lineDashOffset: 0, filter: 'none', letterSpacing: '0px', direction: 'ltr', imageSmoothingEnabled: true };
  const stack = [];
  let path = '';
  const tr = () => `transform="matrix(${m.map(n2).join(' ')})"`;
  const paint = (v) => {
    if (v instanceof Grad) {
      const gid = `g${++id}`;
      const stops = v.stops.map(([o, c]) => `<stop offset="${o}" stop-color="${esc(c)}"/>`).join('');
      if (v.kind === 'lin') defs.push(`<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${v.a[0]}" y1="${v.a[1]}" x2="${v.a[2]}" y2="${v.a[3]}">${stops}</linearGradient>`);
      else defs.push(`<radialGradient id="${gid}" gradientUnits="userSpaceOnUse" fx="${v.a[0]}" fy="${v.a[1]}" cx="${v.a[3]}" cy="${v.a[4]}" r="${Math.max(v.a[5], 0.01)}">${stops}</radialGradient>`);
      return `url(#${gid})`;
    }
    return esc(v);
  };
  const strokeAttrs = () => `fill="none" stroke="${paint(S.strokeStyle)}" stroke-width="${S.lineWidth}" stroke-linecap="${S.lineCap}" stroke-linejoin="${S.lineJoin}"${S.dash.length ? ` stroke-dasharray="${S.dash.join(' ')}"` : ''} opacity="${S.globalAlpha}"`;
  const fontAttrs = () => {
    const f = /(?:(italic)\s+)?(?:(\d{3}|bold|normal)\s+)?([\d.]+)px\s+(.*)/.exec(S.font) || [];
    return { size: +f[3] || 10, weight: f[2] || '400', italic: !!f[1] };
  };
  const textW = (s, size, weight) => { let wsum = 0; for (const ch of String(s)) wsum += /[il.,:;'’|!]/.test(ch) ? 0.28 : /[ ftrjI()\[\]°⁻¹²·]/.test(ch) ? 0.36 : /[mwMW—]/.test(ch) ? 0.86 : /[A-Z0-9]/.test(ch) ? 0.64 : 0.55; return wsum * size * (+weight >= 600 || weight === 'bold' ? 1.06 : 1); };
  const text = (s, x, y, stroke) => {
    if (globalThis.__tr && /[A-Za-z]/.test(s)) s = globalThis.__tr(s);
    const { size, weight, italic } = fontAttrs();
    const anchor = { start: 'start', left: 'start', center: 'middle', right: 'end', end: 'end' }[S.textAlign] || 'start';
    const dy = { middle: size * 0.35, top: size * 0.8, hanging: size * 0.8, bottom: -size * 0.2, alphabetic: 0, ideographic: -size * 0.2 }[S.textBaseline] ?? 0;
    const att = stroke ? strokeAttrs() : `fill="${paint(S.fillStyle)}" opacity="${S.globalAlpha}"`;
    out.push(`<text x="${n2(x)}" y="${n2(y + dy)}" font-family="Noto Sans, sans-serif" font-size="${size}" font-weight="${weight === 'bold' ? 700 : weight}"${italic ? ' font-style="italic"' : ''} text-anchor="${anchor}" ${att} ${tr()}>${esc(s)}</text>`);
  };
  const ctx = {
    canvas: null, _dpr: 1,
    save() { stack.push({ ...S, dash: [...S.dash], m: [...m] }); S.open = 0; },
    restore() { for (let i = 0; i < S.open; i++) out.push('</g>'); const p = stack.pop(); if (!p) { S.open = 0; return; } m = p.m; delete p.m; Object.assign(S, p); },
    translate(x, y) { m = mul(m, [1, 0, 0, 1, x, y]); }, scale(x, y) { m = mul(m, [x, 0, 0, y, 0, 0]); },
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); m = mul(m, [c, s, -s, c, 0, 0]); },
    transform(a, b, c, d, e, f) { m = mul(m, [a, b, c, d, e, f]); }, setTransform(a, b, c, d, e, f) { m = typeof a === 'object' ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b, c, d, e, f]; }, resetTransform() { m = [1, 0, 0, 1, 0, 0]; },
    getTransform() { return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }; },
    beginPath() { path = ''; }, closePath() { path += 'Z'; },
    moveTo(x, y) { path += `M${n2(x)} ${n2(y)}`; }, lineTo(x, y) { path += `${path ? 'L' : 'M'}${n2(x)} ${n2(y)}`; },
    quadraticCurveTo(a, b, x, y) { path += `Q${n2(a)} ${n2(b)} ${n2(x)} ${n2(y)}`; }, bezierCurveTo(a, b, c, d, x, y) { path += `C${n2(a)} ${n2(b)} ${n2(c)} ${n2(d)} ${n2(x)} ${n2(y)}`; },
    rect(x, y, w2, h2) { path += `M${n2(x)} ${n2(y)}h${n2(w2)}v${n2(h2)}h${n2(-w2)}Z`; },
    roundRect(x, y, w2, h2, r = 0) { r = Math.max(0, Math.min(Array.isArray(r) ? r[0] : r, Math.abs(w2) / 2, Math.abs(h2) / 2)); path += `M${n2(x + r)} ${n2(y)}h${n2(w2 - 2 * r)}a${n2(r)} ${n2(r)} 0 0 1 ${n2(r)} ${n2(r)}v${n2(h2 - 2 * r)}a${n2(r)} ${n2(r)} 0 0 1 ${n2(-r)} ${n2(r)}h${n2(-(w2 - 2 * r))}a${n2(r)} ${n2(r)} 0 0 1 ${n2(-r)} ${n2(-r)}v${n2(-(h2 - 2 * r))}a${n2(r)} ${n2(r)} 0 0 1 ${n2(r)} ${n2(-r)}Z`; },
    arc(x, y, r, a0, a1, ccw = false) { ctx.ellipse(x, y, r, r, 0, a0, a1, ccw); },
    ellipse(x, y, rx, ry, rot, a0, a1, ccw = false) {
      rx = Math.abs(rx); ry = Math.abs(ry);
      let da = a1 - a0; const TAU = Math.PI * 2;
      if (!ccw) { if (da >= TAU) da = TAU; else { da %= TAU; if (da < 0) da += TAU; } } else { if (da <= -TAU) da = -TAU; else { da %= TAU; if (da > 0) da -= TAU; } }
      const pt = (a) => { const cx = Math.cos(a) * rx, cy = Math.sin(a) * ry; return [x + cx * Math.cos(rot) - cy * Math.sin(rot), y + cx * Math.sin(rot) + cy * Math.cos(rot)]; };
      const steps = Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 2 - 1e-6)));
      const [sx, sy] = pt(a0); path += `${path && !/Z$/.test(path) ? 'L' : 'M'}${n2(sx)} ${n2(sy)}`;
      for (let i = 1; i <= steps; i++) { const [ex, ey] = pt(a0 + (da * i) / steps); path += `A${n2(rx)} ${n2(ry)} ${n2((rot * 180) / Math.PI)} 0 ${da > 0 ? 1 : 0} ${n2(ex)} ${n2(ey)}`; }
    },
    arcTo(x1, y1, x2, y2) { path += `L${n2(x1)} ${n2(y1)}L${n2(x2)} ${n2(y2)}`; },
    fill(rule) { if (path) out.push(`<path d="${path}" fill="${paint(S.fillStyle)}" opacity="${S.globalAlpha}"${rule === 'evenodd' ? ' fill-rule="evenodd"' : ''} ${tr()}/>`); },
    stroke() { if (path) out.push(`<path d="${path}" ${strokeAttrs()} ${tr()}/>`); },
    clip() { const cid = `c${++id}`; defs.push(`<clipPath id="${cid}"><path d="${path}" ${tr()}/></clipPath>`); out.push(`<g clip-path="url(#${cid})">`); S.open++; },
    fillRect(x, y, w2, h2) { out.push(`<rect x="${n2(Math.min(x, x + w2))}" y="${n2(Math.min(y, y + h2))}" width="${n2(Math.abs(w2))}" height="${n2(Math.abs(h2))}" fill="${paint(S.fillStyle)}" opacity="${S.globalAlpha}" ${tr()}/>`); },
    strokeRect(x, y, w2, h2) { out.push(`<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w2)}" height="${n2(h2)}" ${strokeAttrs()} ${tr()}/>`); },
    clearRect() {},
    fillText(s, x, y) { text(s, x, y, false); }, strokeText(s, x, y) { text(s, x, y, true); },
    measureText(s) { const { size, weight } = fontAttrs(); const wd = textW(s, size, weight); return { width: wd, actualBoundingBoxAscent: size * 0.75, actualBoundingBoxDescent: size * 0.22, actualBoundingBoxLeft: 0, actualBoundingBoxRight: wd }; },
    setLineDash(d) { S.dash = [...d]; }, getLineDash() { return [...S.dash]; },
    createLinearGradient(...a) { return new Grad('lin', a); }, createRadialGradient(...a) { return new Grad('rad', a); },
    createPattern() { return '#888'; }, drawImage() {}, isPointInPath() { return false; },
  };
  for (const k of Object.keys(S)) if (k !== 'dash' && k !== 'open') Object.defineProperty(ctx, k, { get: () => S[k], set: (v) => { S[k] = v; } });
  const canvas = { width: w, height: h, style: {}, dataset: {}, _view: null, getBoundingClientRect: () => ({ width: w, height: h, left: 0, top: 0, right: w, bottom: h }), getContext: () => ctx, addEventListener() {}, clientWidth: w, clientHeight: h,
    svg() { while (stack.length) ctx.restore(); for (let i = 0; i < S.open; i++) out.push('</g>'); S.open = 0; return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs.join('')}</defs>${out.join('\n')}</svg>`; },
    reset() { out.length = 0; defs.length = 0; path = ''; m = [1, 0, 0, 1, 0, 0]; stack.length = 0; S.open = 0; } };
  ctx.canvas = canvas;
  return canvas;
}
