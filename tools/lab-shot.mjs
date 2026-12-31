#!/usr/bin/env node
// lab-shot.mjs — one of the older experiments' 3D stages (js/render/world3d.js), drawn in node with no browser, as the page draws it.
//   node tools/lab-shot.mjs <solver, as in js/core/labs.js LAB_SOLVERS> --at 0,50%,end [--set v=6] [--yaw d --pitch d --zoom k] [--wide|--close] [--size 1000x626] [--out f.png]
// The textures the page paints on canvases are painted by rsvg here, once, and kept in ~/.cache/wonders/raw. Needs what tools/wonder-shot.mjs needs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const ROOT = path.resolve(import.meta.dirname, '..'), HOME = path.join(os.homedir(), '.cache/wonders'), RAW = path.join(HOME, 'raw'), rq = createRequire(path.join(HOME, 'gl/x.js')); fs.mkdirSync(RAW, { recursive: true });
const createGL = rq('gl'), { PNG } = rq('pngjs'), arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; }, has = (k) => process.argv.includes(`--${k}`);
const id = process.argv[2], [W, H] = arg('size', '1000x626').split('x').map(Number), SS = +arg('ss', 1), out = arg('out', path.join(HOME, `lab-${id}.png`));
const dom = await import(`${ROOT}/tools/stageshot/canvas2svg.mjs`); dom.installDom('dark'); globalThis.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 0); globalThis.devicePixelRatio = SS;
const THREE = await import(`${ROOT}/vendor/three/three.module.min.js`), { LAB_SOLVERS } = await import(`${ROOT}/js/core/labs.js`), { make } = await import(`${ROOT}/js/render/world3d.js`);
// (WebGL 1 cannot ask a texture its size: the bones' texture is 12 across for the person's 19)
THREE.ShaderChunk.skinning_pars_vertex = `#ifdef USE_SKINNING
uniform mat4 bindMatrix; uniform mat4 bindMatrixInverse; uniform highp sampler2D boneTexture;
mat4 getBoneMatrix( const in float i ) { float j = i * 4.0, x = mod( j, 12.0 ), y = floor( j / 12.0 ), d = 1.0 / 12.0; y = d * ( y + 0.5 );
  return mat4( texture2D( boneTexture, vec2( d * ( x + 0.5 ), y ) ), texture2D( boneTexture, vec2( d * ( x + 1.5 ), y ) ), texture2D( boneTexture, vec2( d * ( x + 2.5 ), y ) ), texture2D( boneTexture, vec2( d * ( x + 3.5 ), y ) ) ); }
#endif`;
const gl = createGL(W * SS, H * SS, { preserveDrawingBuffer: true, antialias: false }), ge = gl.getExtension.bind(gl);
gl.getExtension = (n) => (n === 'OES_texture_half_float' ? { HALF_FLOAT_OES: gl.FLOAT } : n === 'OES_texture_half_float_linear' ? ge('OES_texture_float_linear') : /WEBGL_color_buffer_float|EXT_color_buffer/.test(n) ? {} : ge(n));
const canvas = { width: W * SS, height: H * SS, style: {}, addEventListener() {}, removeEventListener() {} };
const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false }); renderer.debug.checkShaderErrors = true;

// every canvas the page would have painted: written out as a drawing, turned into pixels all together, and put in its place
const extra = new Set(), CT = THREE.CanvasTexture; const done = new WeakMap(), size2 = (n) => 2 ** Math.round(Math.log2(Math.max(n, 1)));
function paint(scene) {
  const T = new Set(); scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const v of Object.values(m)) if (v?.isTexture) T.add(v); }); for (const u of extra) T.add(u); if (scene.background?.isTexture) T.add(scene.background);
  const todo = [], jobs = []; for (const t of T) { const c = t.image; if (c?.lab && !t.isDataTexture) { t.isDataTexture = true; t.isCanvasTexture = false; t.flipY = false; t.unpackAlignment = 1; t.needsUpdate = true; } if (!c?.svg) continue; let d = done.get(c); if (!d) { const s = c.svg(), h = crypto.createHash('md5').update(s).digest('hex'), f = path.join(RAW, `tex-${h}`); d = { f, w: size2(c.width), h: size2(c.height) }; done.set(c, d); if (!fs.existsSync(`${f}.rgba`)) { fs.writeFileSync(`${f}.svg`, s); jobs.push([`${f}.svg`, `${f}.rgba`, d.w, d.h]); } } todo.push([t, d]); }
  if (jobs.length) { const half = Math.ceil(jobs.length / 3), py = `import sys, json, gi\ngi.require_version('Rsvg','2.0')\ngi.require_version('GdkPixbuf','2.0')\nfrom gi.repository import Rsvg, GdkPixbuf\nfor s, d, w, h in json.loads(sys.argv[1]):\n    p = Rsvg.Handle.new_from_file(s).get_pixbuf().scale_simple(w, h, GdkPixbuf.InterpType.BILINEAR)\n    p = p if p.get_has_alpha() else p.add_alpha(False, 0, 0, 0)\n    b = p.get_pixels(); r = p.get_rowstride(); open(d, 'wb').write(b''.join(b[y*r:y*r+w*4] for y in range(h)))`; for (let i = 0; i < jobs.length; i += half) execFileSync('python3', ['-c', py, JSON.stringify(jobs.slice(i, i + half))]); }
  for (const [t, d] of todo) { d.px ||= new Uint8Array(fs.readFileSync(`${d.f}.rgba`)); const flip = t.flipY; let px = d.px; if (flip) { d.up ||= (() => { const u = new Uint8Array(px.length), r = d.w * 4; for (let y = 0; y < d.h; y++) u.set(px.subarray(y * r, y * r + r), (d.h - 1 - y) * r); return u; })(); px = d.up; } t.isDataTexture = true; t.isCanvasTexture = false; t.flipY = false; t.image = { data: px, width: d.w, height: d.h, lab: true }; t.unpackAlignment = 1; t.needsUpdate = true; }
}
const draw0 = renderer.render.bind(renderer); renderer.render = (scene, cam) => { paint(scene); return draw0(scene, cam); };
const set = Object.fromEntries((arg('set', '') || '').split(',').filter(Boolean).map((x) => { const [k, v] = x.split('='); return [k, +v]; })), t0 = performance.now(), w3 = await make({ renderer, env: true, get: async (p) => { const b = fs.readFileSync(path.join(ROOT, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } }), r = LAB_SOLVERS[id]({ g: 9.81, ...set }); if (!r.ok) { console.error(r.reason); process.exit(1); }
const f = r.f, B = f.scene.box, k = Math.min((W - 80) / (B.xHi - B.xLo), (H - 150) / (B.yHi - B.yLo)), ats = arg('at', '0').split(','), cols = Math.min(+arg('cols', 2), ats.length), rows = Math.ceil(ats.length / cols), sheet = new PNG({ width: W * cols, height: H * rows });
const frame = (t, end) => ({ f, t, done: end, k, w: W, h: H, now: 1000 + t * 1000, mark: '#2fbf71', cam: { yaw: +arg('yaw', 0), pitch: +arg('pitch', 0), zoom: +arg('zoom', 1) }, wide: has('wide') ? true : has('close') ? false : null });
await w3.prepare(frame(0, false), () => {}, async () => {});
for (const [i, a] of ats.entries()) {
  const t = a === 'end' ? f.tMax : a.endsWith('%') ? (parseFloat(a) / 100) * f.tMax : parseFloat(a); w3.draw(frame(t, a === 'end'));
  const px = new Uint8Array(W * SS * H * SS * 4); gl.readPixels(0, 0, W * SS, H * SS, gl.RGBA, gl.UNSIGNED_BYTE, px); const ox = (i % cols) * W, oy = Math.floor(i / cols) * H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) { let s = 0; for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) s += px[(((H - 1 - y) * SS + dy) * W * SS + x * SS + dx) * 4 + c]; sheet.data[((oy + y) * W * cols + ox + x) * 4 + c] = c === 3 ? 255 : s / (SS * SS); }
}
fs.writeFileSync(out, PNG.sync.write(sheet)); console.log(out, `${Math.round(performance.now() - t0)} ms`, 'tMax', f.tMax.toFixed(2), 'err', gl.getError()); process.exit(0);
